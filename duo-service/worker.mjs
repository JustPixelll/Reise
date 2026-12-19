// Lotus two-device relay. The application encrypts every record before upload.
// D1 is the sole source of truth. R2 keys are unique and never overwritten.
const APP = 'https://appassets.androidplatform.net';
const MAX_DATA = 9 * 1024 * 1024;
const MAX_ROOM = 1024 ** 3;
const INLINE = 32768;
const PAIR_MS = 15 * 60 * 1000;
const SEEN_MS = 15000;
const encoder = new TextEncoder();
const capability = /^[A-Za-z0-9_-]{43}$/;
const roomId = /^[A-Za-z0-9_-]{22}$/;
const recordKey = /^[A-Za-z0-9._-]{1,120}$/;
const operations = new Set(['join','status','confirm','leave','get','put','list']);

class Problem extends Error {
  constructor(status, code) { super(code); this.status = status; }
}
function requireValue(test, status = 400, code = 'invalid') {
  if (!test) throw new Problem(status, code);
}
const is = (value, format) => typeof value === 'string' && format.test(value);
const stmt = (db, sql, ...args) => db.prepare(sql).bind(...args);

function encode(bytes) {
  let s = '';
  for (let i = 0; i < bytes.length; i += 24576)
    s += btoa(String.fromCharCode(...bytes.subarray(i, i + 24576)));
  return s.replaceAll('+','-').replaceAll('/','_').replace(/=+$/, '');
}
function decode(s) {
  const bytes = new Uint8Array(Math.floor(s.length * 3 / 4));
  for (let i = 0; i < s.length; i += 32768) {
    const part = atob(s.slice(i, i+32768).replaceAll('-','+').replaceAll('_','/'));
    for (let j = 0; j < part.length; j++) bytes[i*3/4+j] = part.charCodeAt(j);
  }
  return bytes;
}
const randomId = () => encode(crypto.getRandomValues(new Uint8Array(16)));
async function digest(value) {
  return encode(new Uint8Array(await crypto.subtle.digest('SHA-256', encoder.encode(value))));
}
function matches(actual, expected) {
  if (!is(expected, capability)) return false;
  return crypto.subtle.timingSafeEqual
    ? crypto.subtle.timingSafeEqual(encoder.encode(actual), encoder.encode(expected))
    : actual === expected;
}
async function checkPublicKey(pub) {
  requireValue(is(pub, /^[A-Za-z0-9_-]{87}$/));
  const raw = decode(pub);
  requireValue(raw[0] === 4 && encode(raw) === pub);
  try {
    await crypto.subtle.importKey('raw', raw, {name:'ECDH', namedCurve:'P-256'}, false, []);
  } catch { throw new Problem(400, 'invalid'); }
}

async function bodyOf(request, limit) {
  requireValue(/^application\/json(?:\s*;|$)/i.test(request.headers.get('Content-Type') || ''));
  requireValue(request.body && Number(request.headers.get('Content-Length') || 0) <= limit);
  const reader = request.body.getReader();
  const utf8 = new TextDecoder('utf-8', {fatal:true});
  let bytes = 0, text = '';
  try {
    for (;;) {
      const {value, done} = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > limit) { await reader.cancel(); throw new Error(); }
      text += utf8.decode(value, {stream:true});
    }
    const result = JSON.parse(text + utf8.decode());
    requireValue(result && typeof result === 'object' && !Array.isArray(result));
    return result;
  } catch { throw new Problem(400, 'invalid'); }
}

// One D1 transaction serializes competing claims for the two seats. Neither
// confirmations nor ordinary requests extend a room's initial pairing window.
async function session(db, op, b, scope, device, now) {
  const commands = [];
  const add = (sql, ...args) => commands.push(stmt(db, sql, ...args));
  if (op === 'join') {
    requireValue(b.role === 0 || b.role === 1);
    await checkPublicKey(b.pub);
    add('DELETE FROM rooms WHERE scope=? AND expires>0 AND expires<=?', scope, now);
    add('INSERT OR IGNORE INTO rooms(scope,room,expires) VALUES (?,?,?)',
      scope, randomId(), now + PAIR_MS);
    add(`INSERT OR IGNORE INTO devices(room,role,device,pub,seen)
         SELECT room,?,?,?,? FROM rooms WHERE scope=?`, b.role, device, b.pub, now, scope);
  }
  if (op === 'confirm') {
    requireValue(is(b.room, roomId) && is(b.peer, /^[A-Za-z0-9_-]{87}$/));
    add(`UPDATE devices SET confirmed=1 WHERE device=? AND room=?
          AND EXISTS (SELECT 1 FROM rooms WHERE room=? AND scope=? AND (expires=0 OR expires>?))
          AND EXISTS (SELECT 1 FROM devices WHERE room=? AND device<>? AND pub=?)`,
      device, b.room, b.room, scope, now, b.room, device, b.peer);
    add(`UPDATE rooms SET expires=0 WHERE scope=? AND room=? AND expires>?
          AND (SELECT count(*) FROM devices WHERE room=? AND confirmed=1)=2`,
      scope, b.room, now, b.room);
  }
  add(`UPDATE devices SET seen=? WHERE device=? AND seen<=?
       AND room=(SELECT room FROM rooms WHERE scope=? AND (expires=0 OR expires>?))`,
    now, device, now - SEEN_MS, scope, now);
  add(`SELECT r.room,r.expires,d.role,d.confirmed,d.seen,d.pub,d.device= ? AS mine
       FROM rooms r JOIN devices d ON d.room=r.room
       WHERE r.scope=? AND (r.expires=0 OR r.expires>?)`, device, scope, now);
  const batch = await db.batch(commands);
  const rows = batch[batch.length - 1].results;
  const mine = rows.find(row => row.mine);
  const peer = rows.find(row => !row.mine);
  if (op === 'join') {
    requireValue(mine, 409, rows.length === 2 ? 'full' : 'occupied');
    requireValue(mine.pub === b.pub && mine.role === b.role, 409, 'occupied');
  }
  requireValue(mine && (op === 'join' || op === 'status' || mine.room === b.room), 401, 'unpaired');
  if (op === 'confirm') requireValue(peer && peer.pub === b.peer);
  return {room:mine.room, role:mine.role, peer:peer?.pub ?? null, confirmed:!!mine.confirmed,
    paired:mine.expires === 0, expires:mine.expires, now, seen:peer?.seen ?? 0};
}

// Orphans remain eligible for retry if R2 deletion fails. Provisional objects
// carry a grace period so interrupted uploads can be reclaimed later.
async function drain(env, now, untilEmpty = false) {
  const db = env.DB;
  do {
    const {results} = await stmt(db,
      'SELECT object_key FROM cleanup WHERE due<=? ORDER BY due LIMIT 80', now).all();
    if (!results.length) return;
    const keys = results.map(row => row.object_key);
    await env.BUCKET.delete(keys);
    await stmt(db, 'DELETE FROM cleanup WHERE object_key IN (' + keys.map(()=>'?').join(',') + ')', ...keys).run();
    if (keys.length < 80) break;
  } while (untilEmpty);
}

async function leave(env, room, scope, device, now) {
  const authorized = `SELECT room FROM rooms WHERE room=? AND scope=?
    AND EXISTS (SELECT 1 FROM devices WHERE room=? AND device=?)`;
  const args = [room,scope,room,device];
  const [,deleted] = await env.DB.batch([
    stmt(env.DB, `INSERT OR REPLACE INTO cleanup(object_key,due)
      SELECT object_key,? FROM records WHERE object_key IS NOT NULL AND room IN (${authorized})`,
      now, ...args),
    stmt(env.DB, `DELETE FROM rooms WHERE room IN (${authorized}) RETURNING room`, ...args)
  ]);
  requireValue(deleted.results.length, 401, 'unpaired');
  await drain(env, now, true).catch(()=>{});
  return {ok:true};
}

async function put(env, b, now) {
  const {room, key, version, data} = b;
  requireValue(Number.isSafeInteger(version) && version >= 0);
  requireValue(typeof data === 'string' && data.length <= MAX_DATA && data.length % 4 !== 1 &&
    /^[A-Za-z0-9_-]+$/.test(data));
  const db = env.DB;
  const old = await stmt(db,'SELECT version,object_key FROM records WHERE room=? AND name=?',
    room, key).first();
  requireValue((old?.version || 0) === version, 409, 'conflict');
  const bytes = Math.floor(data.length * 3 / 4);
  const object = data.length > INLINE ? room + '/' + randomId() : null;
  if (object) {
    await stmt(db, 'INSERT INTO cleanup(object_key,due) VALUES (?,?)', object, now + 3600000).run();
    const result = await env.BUCKET.put(object, decode(data));
    if (!result) throw new Problem(503,'unavailable');
  }

  // REPLACE allocates a fresh autoincrement ID. The version check, quota and
  // pointer switch are one operation even if another device won during upload.
  const statements = [stmt(db, `INSERT OR REPLACE INTO records(room,name,inline_data,object_key,bytes)
    SELECT ?,?,?,?,? WHERE EXISTS (SELECT 1 FROM rooms WHERE room=? AND expires=0)
      AND ?=coalesce((SELECT version FROM records WHERE room=? AND name=?),0)
      AND ?+coalesce((SELECT sum(bytes) FROM records WHERE room=? AND name<>?),0)<=?
      AND (?<>0 OR (SELECT count(*) FROM records WHERE room=?)<20000)
    RETURNING version`, room,key,object ? null : data,object,bytes,room,version,room,key,
    bytes,room,key,MAX_ROOM,version,room)];
  if (object) statements.push(stmt(db,`DELETE FROM cleanup WHERE object_key=?
    AND EXISTS (SELECT 1 FROM records WHERE object_key=?)`, object,object));
  if (old?.object_key) statements.push(stmt(db,`INSERT OR IGNORE INTO cleanup(object_key,due)
    SELECT ?,? WHERE NOT EXISTS (SELECT 1 FROM records WHERE object_key=?)`,
    old.object_key,now,old.object_key));
  const [write] = await db.batch(statements);
  const saved = write.results[0];
  if (!saved && object)
    await stmt(db,'UPDATE cleanup SET due=? WHERE object_key=?',now,object).run();
  if (object || old?.object_key) await drain(env,now).catch(()=>{});
  if (!saved) {
    const current = await stmt(db, `SELECT coalesce((SELECT version FROM records
      WHERE room=? AND name=?),0) AS v FROM rooms WHERE room=?`, room,key,room).first();
    requireValue(current,401,'unpaired');
    requireValue(current.v === version,409,'conflict');
    throw new Problem(413,'quota');
  }
  return {version:saved.version,now};
}

async function dispatch(request, env, op) {
  const b = await bodyOf(request, op === 'put' ? MAX_DATA + 4096 : 4096);
  requireValue(is(b.access, capability),403,'forbidden');
  const scope = await digest(b.access);
  requireValue(matches(scope,env.ACCESS_HASH) || matches(scope,env.TEST_HASH),403,'forbidden');
  requireValue(is(b.token,capability) && b.token !== b.access);
  const device = await digest(b.token), now = Date.now();
  if (!['join','status'].includes(op)) requireValue(is(b.room,roomId));
  const info = await session(env.DB, op, b, scope, device, now);
  if (op === 'leave') return leave(env,info.room,scope,device,now);
  if (['join','confirm','status'].includes(op)) {
    if (op === 'join') await drain(env,now).catch(()=>{});
    return info;
  }
  requireValue(info.paired,401,'unpaired');
  if (op === 'list') {
    const {prefix, after = 0} = b;
    requireValue((prefix === '' || is(prefix,recordKey)) && Number.isSafeInteger(after) && after>=0);
    const {results} = await stmt(env.DB, `SELECT name AS key,version FROM records
      WHERE room=? AND version>? AND substr(name,1,length(?))=? ORDER BY version LIMIT 201`,
      b.room,after,prefix,prefix).all();
    return {items:results.slice(0,200), more:results.length > 200};
  }
  requireValue(is(b.key,recordKey));
  if (op === 'put') return put(env,b,now);
  const row = await stmt(env.DB, `SELECT version,inline_data,object_key FROM records
    WHERE room=? AND name=?`, b.room,b.key).first();
  if (!row) return {version:0,data:null,now};
  let data = row.inline_data;
  if (row.object_key) {
    const object = await env.BUCKET.get(row.object_key);
    requireValue(object,503,'unavailable');
    data = encode(new Uint8Array(await object.arrayBuffer()));
  }
  return {version:row.version,data,now};
}

export default {
  async fetch(request, env) {
    const headers = new Headers({'Cache-Control':'no-store','Vary':'Origin',
      'X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'});
    try {
      const url = new URL(request.url);
      const origin = request.headers.get('Origin');
      requireValue(url.protocol === 'https:' && (origin === null || origin === APP),403,'forbidden');
      if (origin === APP) headers.set('Access-Control-Allow-Origin',APP);
      if (request.method === 'GET' && url.pathname === '/')
        return new Response('Lotus · Zu zweit\n\nÖffnet Lotus auf beiden Handys und wählt „Zu zweit“. Der Abgleich erfolgt direkt über die App.', {headers});
      const op = url.pathname.slice(4);
      requireValue(url.pathname.startsWith('/v1/') && operations.has(op) && !url.search,404,'missing');
      if (request.method === 'OPTIONS') {
        headers.set('Access-Control-Allow-Headers','Content-Type');
        headers.set('Access-Control-Allow-Methods','POST');
        headers.set('Access-Control-Max-Age','600');
        return new Response(null,{status:204,headers});
      }
      requireValue(request.method === 'POST',405,'method');
      return Response.json(await dispatch(request, env, op), {headers});
    } catch (e) {
      const known = e instanceof Problem;
      return Response.json({error:known ? e.message : 'unavailable'},
        {status:known ? e.status : 503, headers});
    }
  }
};
