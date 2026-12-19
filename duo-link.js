/* Private, opt-in two-device link. The server sees opaque records, their keys and timing.
 * Only the two local devices hold the non-exportable ECDH private keys. Both people
 * compare the same six digits in person before either device can share a record.
 */
(() => {
  'use strict';
  const limits = { sealed: 9 * 1024 * 1024, key: 120 };
  const b64 = /^[A-Za-z0-9_-]+$/;
  const curve = { name: 'ECDH', namedCurve: 'P-256' };
  const utf8 = new TextEncoder();
  const fail = code => { throw Object.assign(new Error(code), { code }); };
  const valid = (ok, code = 'invalid') => { if (!ok) fail(code); };
  const number = n => Number.isSafeInteger(n) && n >= 0;
  const recordKey = (s, min = 1) => typeof s === 'string' && s.length >= min &&
    s.length <= limits.key && /^[A-Za-z0-9._-]*$/.test(s);
  const bytes = n => crypto.getRandomValues(new Uint8Array(n));

  // 24 KiB is divisible by 3. Only the last base64 fragment can have padding.
  function encode(input) {
    const data = new Uint8Array(input);
    let s = '';
    for (let i = 0; i < data.length; i += 24576)
      s += btoa(String.fromCharCode(...data.subarray(i, i + 24576)));
    return s.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  function decode(s) {
    valid(typeof s === 'string' && s.length <= limits.sealed && b64.test(s) && s.length % 4 !== 1);
    const raw = atob(s.replace(/-/g, '+').replace(/_/g, '/'));
    const out = new Uint8Array(raw.length);
    for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
    return out;
  }

  let db, slot, endpoint, access, session = null, secret = null;
  let online = false, error = null, lastView = '', initError = null;
  function state() {
    const names = String(window.LOTUS_LOCAL?.name || '').split(' & ').map(s => s.trim());
    const active = session?.room ? session : null;
    return {
      paired: Boolean(active?.paired), online, role: active?.role ?? null,
      names: names.length === 2 && names.every(Boolean) ? names : ['Person 1', 'Person 2'],
      seen: active?.seen || 0, now: active?.now || 0,
      room: active?.room || null, peer: active?.peer || null,
      confirmed: Boolean(active?.confirmed), expires: active?.expires || 0,
      code: active?.code || '', error
    };
  }
  function notify() {
    const detail = state(), fingerprint = JSON.stringify(detail);
    if (fingerprint === lastView) return;
    lastView = fingerprint;
    window.dispatchEvent(new CustomEvent('lotus:duo', { detail }));
  }

  function storage(mode, fn) {
    return new Promise((resolve, reject) => {
      const tx = db.transaction('devices', mode);
      const request = fn(tx.objectStore('devices'));
      tx.oncomplete = () => resolve(request.result);
      tx.onabort = tx.onerror = () => reject(new Error('storage'));
    });
  }
  async function save(next, key = null) {
    try {
      await storage('readwrite', store => next ? store.put(next, slot) : store.delete(slot));
    } catch { fail('storage'); }
    session = next;
    secret = key;
  }

  async function generate(role) {
    const keys = await crypto.subtle.generateKey(curve, false, ['deriveKey']);
    const pub = encode(await crypto.subtle.exportKey('raw', keys.publicKey));
    return { role, pub, privateKey: keys.privateKey, token: encode(bytes(32)), room: null };
  }

  async function material(device) {
    if (!device.peer) return { code: '', key: null };
    try {
      const raw = decode(device.peer);
      valid(raw.length === 65 && raw[0] === 4 && encode(raw) === device.peer && device.peer !== device.pub);
      const peerKey = await crypto.subtle.importKey('raw', raw, curve, false, []);
      const key = await crypto.subtle.deriveKey({ name: 'ECDH', public: peerKey }, device.privateKey,
        { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
      const order = device.role === 0 ? [device.pub, device.peer] : [device.peer, device.pub];
      const digest = await crypto.subtle.digest('SHA-256', utf8.encode(
        JSON.stringify(['lotus-duo-v1', device.room, ...order])));
      const code = String(new DataView(digest).getUint32(0) % 1000000).padStart(6, '0');
      return { key, code };
    } catch { fail('mismatch'); }
  }

  async function init() {
    try {
      const config = window.LOTUS_DUO_CONFIG;
      valid(config && typeof config.access === 'string' && config.access.length === 43 &&
        b64.test(config.access) && typeof config.url === 'string', 'disabled');
      const target = new URL(config.url);
      valid(target.protocol === 'https:' && !target.username && !target.password &&
        !target.hash && !target.search, 'disabled');
      endpoint = target.href.replace(/\/+$/, '') + '/v1/';
      access = config.access;
      valid(window.crypto?.subtle && window.indexedDB, 'unsupported');
      // Bind saved credentials to exactly this backend and private build.
      slot = encode(await crypto.subtle.digest('SHA-256', utf8.encode(endpoint + ':' + access)));
      db = await new Promise((resolve, reject) => {
        const open = indexedDB.open('lotus-duo', 1);
        open.onupgradeneeded = () => open.result.createObjectStore('devices');
        open.onsuccess = () => resolve(open.result);
        open.onerror = open.onblocked = () => reject(new Error('storage'));
      });
      const stored = await storage('readonly', store => store.get(slot));
      if (stored) {
        valid(stored.privateKey?.type === 'private' && stored.privateKey.extractable === false &&
          stored.privateKey.algorithm?.name === 'ECDH' && [0, 1].includes(stored.role), 'storage');
        const { key, code } = await material(stored);
        valid(!stored.paired || (key && stored.confirmed && stored.accepted), 'storage');
        session = { ...stored, code };
        secret = key;
      }
    } catch (e) {
      initError = error = typeof e.code === 'string' ? e.code : 'storage';
    }
    notify();
    return state();
  }

  async function post(action, args = {}, probeToken = null) {
    const cancel = new AbortController();
    const photo = (action === 'put' || action === 'get') && args.key?.startsWith('book.');
    const timer = setTimeout(() => cancel.abort(), photo ? 180000 : 15000);
    try {
      let response, raw;
      try {
        response = await fetch(endpoint + action, {
          method: 'POST', credentials: 'omit', cache: 'no-store', redirect: 'error',
          referrerPolicy: 'no-referrer', signal: cancel.signal,
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...args, access, token: probeToken || session.token })
        });
        raw = await response.text();
      } catch {
        online = false;
        fail('offline');
      }
      online = true;
      let body;
      valid(raw.length < limits.sealed + 65536, 'too_large');
      try { body = JSON.parse(raw); } catch { fail('response'); }
      valid(body && typeof body === 'object' && !Array.isArray(body), 'response');
      if (!response.ok) {
        if (response.status === 401 && body.error === 'unpaired') {
          // A fresh test identity must have no access. Never assign or reset a real seat.
          if (probeToken) return {available:true};
          await save(null);
          fail('unpaired');
        }
        const code = body.error;
        fail(typeof code === 'string' && /^[a-z][a-z0-9_-]{0,40}$/.test(code) &&
          code !== 'unpaired' ? code : 'response');
      }
      return body;
    } finally { clearTimeout(timer); }
  }

  // Never update a pinned room, role or public key on the strength of a server response.
  async function accept(reply) {
    const { role, room, peer, confirmed, paired, expires, now, seen } = reply;
    valid(typeof room === 'string' && room.length > 0 && room.length <= 160 &&
      (peer === null || (typeof peer === 'string' && peer.length === 87)) &&
      typeof confirmed === 'boolean' && typeof paired === 'boolean' &&
      number(expires) && number(now) && number(seen), 'response');
    valid(role === session.role && (!session.room || room === session.room) &&
      (!session.peer || peer === session.peer) && (!session.paired || paired) &&
      (!confirmed || (peer && session.accepted)) && (!paired || confirmed), 'mismatch');
    const next = { ...session, role, room, peer, confirmed, paired, expires, now, seen };
    if (session.peer === peer && secret) await save(next, secret);
    else {
      const { key, code } = await material(next);
      await save({ ...next, code }, key);
    }
  }

  // Read-only service check. Two ephemeral identities exercise the actual key
  // exchange and Android WebView's key storage. Neither sends a join request.
  async function check() {
    valid(!session?.room, 'occupied');
    if (!navigator.onLine) fail('offline');
    const [a,b] = await Promise.all([generate(0),generate(1)]);
    const room = encode(bytes(24)), scratch = 'check:' + slot;
    let restored;
    try {
      await storage('readwrite', st => st.put(a.privateKey, scratch));
      restored = await storage('readonly', st => st.get(scratch));
    } catch { fail('storage'); }
    finally { await storage('readwrite', st => st.delete(scratch)); }
    valid(restored && restored.type === 'private' && !restored.extractable, 'storage');
    const [left,right] = await Promise.all([
      material({...a,privateKey:restored,peer:b.pub,room}),
      material({...b,peer:a.pub,room})
    ]);
    valid(left.code === right.code, 'mismatch');
    const input=bytes(256), options={name:'AES-GCM',iv:bytes(12)};
    const sealed=await crypto.subtle.encrypt(options,left.key,input);
    const plain=new Uint8Array(await crypto.subtle.decrypt(options,right.key,sealed));
    valid(input.every((v,i)=>plain[i]===v),'decrypt');
    const answer=await post('status',{},a.token);
    valid(answer.available===true,'response');
    return {checked:true};
  }

  async function join(role) {
    valid(role === 0 || role === 1);
    if (session?.room) {
      valid(role === session.role, 'occupied');
      return status();
    }
    // Persist before the request so a timeout can retry the same device identity.
    if (!session) await save(await generate(role));
    else if (role !== session.role) await save({ ...session, role });
    try {
      await accept(await post('join', { role, pub: session.pub }));
    } catch (e) {
      // The first join might have succeeded even if its response was lost.
      if (!['offline','response','unavailable'].includes(e.code) || !navigator.onLine) throw e;
      try { await status(); } catch { throw e; }
    }
  }

  async function status() {
    valid(session, 'unpaired');
    await accept(await post('status'));
  }

  async function confirm(snapshot) {
    valid(session?.peer && session.code && snapshot.room === session.room &&
      snapshot.peer === session.peer && snapshot.code === session.code, 'mismatch');
    // Record local consent even if the acknowledgement is lost on the network.
    await save({ ...session, accepted: true }, secret);
    await accept(await post('confirm', { room: session.room, peer: session.peer }));
  }

  async function leave() {
    if (!session) return;
    if (!session.room) await status();
    const reply = await post('leave', { room: session.room });
    valid(reply.ok === true, 'response');
    await save(null);
  }

  function requirePair() {
    valid(session?.paired && session.confirmed && session.accepted && secret, 'unpaired');
  }
  function params(key, iv) {
    return { name: 'AES-GCM', iv, tagLength: 128,
      additionalData: utf8.encode(JSON.stringify(['lotus-duo-v1', session.room, key])) };
  }
  async function put(key, version, value) {
    requirePair();
    valid(recordKey(key) && number(version) && value && typeof value === 'object');
    let plain;
    try { plain = utf8.encode(JSON.stringify(value)); } catch { fail('invalid'); }
    valid(plain.length + 28 <= limits.sealed * 3 / 4, 'too_large');
    const iv = bytes(12);
    const sealed = await crypto.subtle.encrypt(params(key, iv), secret, plain);
    const packet = new Uint8Array(iv.length + sealed.byteLength);
    packet.set(iv);
    packet.set(new Uint8Array(sealed), iv.length);
    const reply = await post('put', { room: session.room, key, version, data: encode(packet) });
    valid(number(reply.version) && reply.version > version && number(reply.now), 'response');
    return { version: reply.version, now: reply.now };
  }
  async function get(key) {
    requirePair();
    valid(recordKey(key));
    const { version, data, now } = await post('get', { room: session.room, key });
    valid(number(version) && number(now), 'response');
    if (!version && data === null) return { version, now, value: null };
    valid(version > 0 && typeof data === 'string' && data.length >= 40, 'response');
    let value;
    try {
      const packet = decode(data);
      const plain = await crypto.subtle.decrypt(params(key, packet.subarray(0, 12)), secret, packet.subarray(12));
      value = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(plain));
      valid(value && typeof value === 'object');
    } catch { fail('decrypt'); }
    return { version, now, value };
  }
  async function list(prefix, after) {
    requirePair();
    valid(recordKey(prefix, 0) && number(after));
    const { items, more } = await post('list', { room: session.room, prefix, after });
    valid(Array.isArray(items) && items.length <= 200 && typeof more === 'boolean' &&
      (!more || items.length), 'response');
    const clean = items.map(item => {
      valid(item && recordKey(item.key) && item.key.startsWith(prefix) &&
        number(item.version) && item.version > after, 'response');
      after = item.version;
      return { key: item.key, version: item.version };
    });
    return { items: clean, more };
  }

  // Serialise operations to avoid racing a late response with leave or a new pairing.
  const ready = Promise.resolve().then(init);
  let tail = ready;
  function run(fn) {
    const pending = tail.then(async () => {
      try {
        if (initError) fail(initError);
        const result = await fn();
        error = null;
        return result ?? state();
      } catch (e) {
        error = typeof e.code === 'string' ? e.code : 'invalid';
        fail(error);
      } finally { notify(); }
    });
    tail = pending.catch(() => {});
    return pending;
  }
  window.addEventListener('offline', () => { online = false; notify(); });
  window.LotusDuo = {
    ready, state, check: () => run(check),
    join: role => run(() => join(role)),
    status: () => run(status),
    confirm: () => { const snapshot = state(); return run(() => confirm(snapshot)); },
    leave: () => run(leave),
    get: key => run(() => get(key)),
    put: (key, version, value) => run(() => put(key, version, value)),
    list: (prefix, after = 0) => run(() => list(prefix, after))
  };
})();
