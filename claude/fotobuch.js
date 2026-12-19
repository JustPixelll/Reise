/*
 * Fotopass von Claude: <reise-fotopass>, <reise-foto-heute> und das Reisebuch.
 * Jeden Tag Foto-Aufgaben, daraus Stempel, Siegel und am Ende ein fertiges Buch als PDF.
 * Braucht claude/module.js. Keine Abhängigkeiten, keine Netzzugriffe. Bilder bleiben auf dem Gerät.
 * Android-Anbindung (Galerie, Mitteilungen, Teilen): siehe CLAUDE.md und claude/android/.
 */
(() => {
  'use strict';
  const { Basis, ORTE, MOTIVE, INK, store, esc, ruhig, tagHeute, datumLang, datumKurz, privat, namen, hatNamen, bild, bildSvg, stempel } = window.REISE_MODULE.intern;

  /* ---------- Foto-Aufgaben ----------
   * Drei Arten: „ort“ (aus extras.js), „zwei“ (immer ein Bild von den Reisenden) und „blick“ (ein kleiner Augenblick).
   * Jede Aufgabe ist [Titel, Text, Motiv]. Die Reihenfolge folgt den Tagen an einem Ort. */

  const POSE = ['Eure Pose', 'Sucht euch eine Pose aus und macht sie an jedem Ort. Im Reisebuch stehen alle Bilder nebeneinander.', 'zwei'];
  const ZWEI = {
    hanoi: [['Hockerparade', 'Ihr zwei auf den kleinsten Hockern, die ihr findet.', 'schale'], ['Gut behütet', 'Ihr zwei mit einem Nón lá auf dem Kopf.', 'hut']],
    lanha: [['Fahrtwindfrisur', 'Ihr zwei an Deck, ganz ohne Kamm.', 'zwei'], ['Anstoßen', 'Zwei Gläser, zwei Hände, eine Bucht.', 'glaeser']],
    cantho: [['Unbekanntes Obst', 'Ihr zwei mit einer Frucht, deren Namen ihr nicht kennt.', 'drachenfrucht'], ['Beide an Bord', 'Ihr zwei auf einem Boot. Jemand anderer drückt ab.', 'sampan']],
    saigon: [['Spiegelbild', 'Ihr zwei, gespiegelt in einem Schaufenster.', 'zwei'], ['Süße Pause', 'Ihr zwei mit einem Cà phê sữa đá.', 'phin'], ['Fein gemacht', 'Ihr zwei vor dem Abendessen, herausgeputzt.', 'zwei']],
    muine: [['Zwei Schatten', 'Eure Schatten im Sand, so lang wie möglich.', 'sonne'], ['Vier Füße, ein Meer', 'Dazu braucht es keine Gesichter.', 'spuren'], ['Selbstauslöser', 'Ihr zwei im Sprung. Drei Versuche sind erlaubt.', 'zwei'], ['Ihr zwei mit Hut', 'Je größer der Hut, desto besser.', 'hut']],
    siemreap: [['Im Türrahmen', 'Ihr zwei in einem steinernen Tor.', 'angkor'], ['Klein daneben', 'Ihr zwei neben einem Baum, der größer ist als euer Haus.', 'baum'], ['Landpartie', 'Ihr zwei, unterwegs zwischen Reis und Palmen.', 'zwei']],
    luang: [['Mekong im Rücken', 'Ihr zwei, und hinter euch nur Fluss.', 'sampan'], ['Noch nicht ganz wach', 'Ihr zwei beim Frühstück, ungekämmt.', 'phin'], ['Abschiedsbild', 'Ihr zwei am letzten Tag, so gut gelaunt wie möglich.', 'wat']]
  };
  const BLICK = {
    hanoi: [['Das allererste Bild', 'Euer erster Blick auf Vietnam. Er darf ruhig müde aussehen.', 'lampion'], ['Rot des Tages', 'Das kräftigste Rot, das euch heute begegnet.', 'lampion'], ['Ein Tisch voll', 'Alles, was heute auf eurem Tisch gelandet ist.', 'schale']],
    lanha: [['Zimmer mit Aussicht', 'Der Blick aus eurem Fenster, gleich nach dem Aufwachen.', 'bucht'], ['Das stillste Bild', 'Wasser, so ruhig wie ihr es heute erlebt habt.', 'bucht'], ['Bis bald, Bucht', 'Ein Abschiedsbild vom Wasser aus.', 'bucht']],
    cantho: [['Erster Bissen', 'Etwas, das ihr heute zum ersten Mal kostet. Vor dem Bissen fotografieren.', 'schale'], ['Geschickte Hände', 'Zwei Hände bei der Arbeit. Vorher freundlich fragen.', 'sampan'], ['Marktfarben', 'Die kräftigste Farbe vom Markt.', 'drachenfrucht']],
    saigon: [['Die Stadt geht an', 'Der Moment, in dem überall die Lichter angehen.', 'lampion'], ['Schönes Durcheinander', 'Das beste Chaos des Tages.', 'moped'], ['Balkonsuche', 'Ein Dach, ein Balkon oder eine Treppe, die euch gefällt.', 'post'], ['Letzter Blick', 'Saigon aus dem Autofenster.', 'moped']],
    muine: [['Erster Blick aufs Meer', 'So hat es ausgesehen, als ihr angekommen seid.', 'sonne'], ['Himmel vor dem Abendessen', 'Immer zur selben Zeit, jeden Tag anders.', 'sonne'], ['Das habt ihr nicht getan', 'Ein Beweisfoto vom Faulenzen.', 'haengematte'], ['Fundstück', 'Etwas, das ihr am Strand gefunden habt.', 'spuren'], ['Abschied vom Strand', 'Noch einmal die Füße ins Wasser.', 'spuren']],
    siemreap: [['Angekommen', 'Das Erste, was euch an Kambodscha auffällt.', 'elefant'], ['Echtes Lächeln', 'Ein Lächeln aus Fleisch und Blut. Vorher fragen.', 'gesicht'], ['Das Grün des Tages', 'Reisfeld, Palme oder Curry, ihr entscheidet.', 'baum'], ['Leben am Wasser', 'Etwas, das hier ganz selbstverständlich schwimmt.', 'sampan']],
    luang: [['Etwas Orangefarbenes', 'In dieser Stadt müsst ihr nicht lange suchen. Zu den Mönchen bitte Abstand halten.', 'wat'], ['Der leiseste Ort', 'Dort, wo ihr heute geflüstert habt.', 'lotus'], ['Ein Dach zum Verlieben', 'Je weiter es nach unten reicht, desto besser.', 'wat'], ['Das Frühstück, das ihr vermissen werdet', 'Ein letztes Mal, schön angerichtet.', 'schale'],
      ['Muster vom Nachtmarkt', 'Der Stoff, bei dem ihr fast schwach geworden wärt.', 'lampion'], ['Nur am Mekong', 'Etwas, das es so nur an diesem Fluss gibt.', 'sampan'], ['Blick von oben', 'Die Stadt oder der Fluss, von einem Platz weiter oben.', 'sonne'], ['Das letzte Essen', 'Selbst gekocht oder selbst ausgesucht.', 'schale']]
  };
  /* Reserve für längere Aufenthalte */
  const MEHR_ZWEI = [['Ihr zwei, heute', 'Ein Bild von euch beiden, egal wo.', 'zwei'], ['Nur die Hände', 'Eure Hände und das, was sie gerade halten.', 'glaeser'], ['Von hinten', 'Ihr zwei von hinten, mit Blick auf etwas Schönes.', 'sonne']];
  const MEHR_BLICK = [['Kleinigkeit', 'Etwas, das kleiner ist als eure Hand.', 'lotus'], ['Darüber habt ihr gelacht', 'Eine Erklärung ist nicht nötig.', 'elefant'], ['Das zeigt ihr zuerst', 'Ein Bild, ohne lange nachzudenken.', 'bucht'], ['Das Geräusch des Tages', 'Fotografiert, was man hier hört.', 'lampion']];
  const WEIHNACHTSMOND = ['Mond an Heiligabend', 'Heute Abend geht der Vollmond auf, so nah wie seit 2018 nicht mehr. Am schönsten knapp über dem Horizont, im Nordosten.', 'mond'];
  const MOND_TAG = '2026-12-24';
  const SCHLUSS = ['Das letzte Bild', 'Kurz bevor es nach Hause geht.', 'lotus'];
  /* Welche Orts-Aufgabe an welchem Aufenthaltstag gefragt ist. Am Anreisetag bleibt es ruhig. */
  const VERTEILT = {
    hanoi: [[1], [2, 3, 4]], lanha: [[1, 3], [2, 4]], cantho: [[], [4, 1, 2, 3]], saigon: [[4], [1, 2], [3]],
    muine: [[2], [1], [3], [4]], siemreap: [[], [1, 2, 3], [], [4]], luang: [[3], [], [1, 2, 4]]
  };
  const MOTIV_ORT = {
    'hanoi-1': 'moped', 'hanoi-2': 'bruecke', 'hanoi-3': 'phin', 'hanoi-4': 'hut', 'lanha-1': 'schildkroete', 'lanha-2': 'bucht', 'lanha-3': 'zwei', 'lanha-4': 'baum',
    'cantho-1': 'sampan', 'cantho-2': 'auge', 'cantho-3': 'bruecke', 'cantho-4': 'schale', 'saigon-1': 'post', 'saigon-2': 'spirale', 'saigon-3': 'moped', 'saigon-4': 'glaeser',
    'muine-1': 'spuren', 'muine-2': 'korbboot', 'muine-3': 'drachenfrucht', 'muine-4': 'haengematte', 'siemreap-1': 'angkor', 'siemreap-2': 'gesicht', 'siemreap-3': 'dino', 'siemreap-4': 'stelzenhaus',
    'luang-1': 'baum', 'luang-2': 'wasserfall', 'luang-3': 'lampion', 'luang-4': 'sonne'
  };
  const STEMPEL_AB = 2, SIEGEL_AB = 6;

  const aus = (liste, mehr, nr) => /^\d{1,2}$/.test(nr) ? liste[nr] || mehr[(nr - liste.length) % mehr.length] : null;
  /** Löst eine Aufgaben-Nummer wie „aufgabe:hanoi-1“, „zwei:luang:0“ oder „station:muine“ auf. */
  function aufgabe(id) {
    const [art, rest, nr] = String(id || '').split(':');
    const fertig = (ort, kind, w) => w && { id, ort, art: kind, titel: w[0], text: w[1], motiv: w[2] };
    if (art === 'station' && ZWEI[rest]) return fertig(rest, 'zwei', POSE);
    if (art === 'himmel') return ZWEI[rest] ? fertig(rest, 'blick', WEIHNACHTSMOND) : null;
    if (art === 'zwei') return ZWEI[rest] ? fertig(rest, 'zwei', aus(ZWEI[rest], MEHR_ZWEI, nr)) : null;
    if (art === 'blick') return BLICK[rest] ? fertig(rest, 'blick', nr === 'ende' ? SCHLUSS : aus(BLICK[rest], MEHR_BLICK, nr)) : null;
    if (art === 'aufgabe') {
      const ort = rest.split('-')[0], e = ((window.REISE_EXTRAS || {})[ort] || []).find(x => x.id === rest);
      return e ? fertig(ort, 'ort', [e.title, e.body, MOTIV_ORT[rest] || 'lotus']) : null;
    }
    return null;
  }
  /** Aufgaben eines Aufenthaltstages. k: wievielter Tag am Ort, n: Tage am Ort insgesamt. */
  function tagesliste(ort, k, n, letzter) {
    const ids = [k ? 'zwei:' + ort + ':' + (k - 1) : 'station:' + ort];
    VERTEILT[ort].forEach((liste, i) => { if (Math.min(i, n - 1) === k) liste.forEach(q => ids.push('aufgabe:' + ort + '-' + q)); });
    if (letzter) ids.push('blick:' + ort + ':ende');
    else if (ids.length < 4) ids.push('blick:' + ort + ':' + k);
    if (ids.length < 3) ids.push('blick:' + ort + ':' + (n + k));
    return ids.map(aufgabe).filter(Boolean);
  }

  /* ---------- Reisetage ---------- */

  const plus = (iso, n) => new Date(Date.parse(iso + 'T00:00Z') + n * 864e5).toISOString().slice(0, 10);
  function reise() {
    let t = null;
    try { t = trip; } catch { /* ohne Lotus */ } // eslint-disable-line no-undef
    return t && Array.isArray(t.days) && t.days.length && /^\d{4}-\d\d-\d\d$/.test(t.start) ? t : null;
  }
  const programm = d => (d.events || []).map(e => String(e[1] || '')).filter(n => n && !/\bVN ?\d|transfer|abholung|check-?(in|out)|flughafen|ausschiff|frühstück/i.test(n));
  /** Alle Tage des Fotopasses. Ohne geöffnete Reise ist jeder Ort ein einziger langer Tag. */
  function tage(bilder = [], zitate = []) {
    const t = reise();
    if (!t) return ORTE.map((o, i) => ({ tag: 'ort:' + o.id, ort: o.id, titel: o.name, nr: i + 1, datum: '', programm: [], aufgaben: ['station:' + o.id, 'aufgabe:' + o.id + '-1', 'aufgabe:' + o.id + '-2', 'aufgabe:' + o.id + '-3', 'aufgabe:' + o.id + '-4', 'zwei:' + o.id + ':0', 'blick:' + o.id + ':0'].map(aufgabe).filter(Boolean) }));
    const anzahl = {}, lauf = {};
    t.days.forEach(d => { anzahl[d.id] = (anzahl[d.id] || 0) + 1; });
    const liste = t.days.map((d, i) => {
      const k = lauf[d.id] = (lauf[d.id] ?? -1) + 1;
      const tag = plus(t.start, i), aufgaben = tagesliste(d.id, k, anzahl[d.id], i === t.days.length - 1);
      if (tag === MOND_TAG) aufgaben.splice(1, 0, aufgabe('himmel:' + d.id));
      return { tag, ort: d.id, titel: d.title || '', nr: i + 1, datum: tag, programm: programm(d), aufgaben };
    });
    const bekannt = new Set(liste.map(d => d.tag));
    const erster = liste[0], letzter = liste[liste.length - 1];
    for (const tag of new Set(bilder.concat(zitate).map(b => b.tag))) {
      if (bekannt.has(tag) || !/^\d{4}/.test(tag)) continue;
      const vorher = tag < erster.tag;
      liste.push({ tag, ort: vorher ? erster.ort : letzter.ort, titel: vorher ? 'Anreise' : 'Heimreise', nr: 0, datum: tag, programm: [], aufgaben: [] });
    }
    return liste.sort((a, b) => a.tag.localeCompare(b.tag));
  }
  function heute() {
    const t = reise();
    if (!t) return 'ort:' + store.get('fotoOrt', 'hanoi');
    return tagHeute();
  }
  const imPlan = tag => tage().some(d => d.tag === tag);
  const ortVon = id => ORTE.find(o => o.id === id) || ORTE[0];
  const wann = d => d.datum ? datumLang(d.datum) : ortVon(d.ort).lokal;
  const notiz = d => {
    try { return String(JSON.parse(localStorage.getItem('lotus:note:' + (d.datum || d.ort))) || '').trim(); } catch { return ''; }
  };

  /* ---------- Speicher ---------- */

  const uhr7 = ms => new Date(ms + 7 * 36e5).toISOString().slice(0, 19);
  const neueId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

  const lager = {
    bilder: [], zitate: [], geloescht: [], bereit: false, offen: null, urls: new Map(),
    db() {
      return this.offen ||= new Promise((ok, nein) => {
        const r = indexedDB.open('reise-fotobuch', 1);
        r.onupgradeneeded = () => {
          r.result.createObjectStore('bilder', { keyPath: 'id' });
          r.result.createObjectStore('gross');
          r.result.createObjectStore('zitate', { keyPath: 'id' });
          r.result.createObjectStore('geloescht', { keyPath: 'id' });
        };
        r.onsuccess = () => ok(r.result);
        r.onerror = () => { this.offen = null; nein(r.error); };
      });
    },
    async tu(stores, modus, fn) {
      const db = await this.db();
      return new Promise((ok, nein) => {
        const t = db.transaction(stores, modus);
        const r = fn(...stores.map(s => t.objectStore(s)));
        t.oncomplete = () => ok(r && r.result);
        t.onerror = t.onabort = () => nein(t.error || new Error('Speichern abgebrochen'));
      });
    },
    async lade() {
      if (this.bereit) return;
      this.bilder = await this.tu(['bilder'], 'readonly', s => s.getAll());
      this.zitate = await this.tu(['zitate'], 'readonly', s => s.getAll());
      this.geloescht = await this.tu(['geloescht'], 'readonly', s => s.getAll());
      this.ordne();
      this.bereit = true;
    },
    ordne() {
      this.bilder.sort((a, b) => a.tag.localeCompare(b.tag) || a.wann.localeCompare(b.wann) || a.id.localeCompare(b.id));
      this.zitate.sort((a, b) => a.zeit - b.zeit);
    },
    klein(b) {
      if (!this.urls.has(b.id)) this.urls.set(b.id, URL.createObjectURL(b.klein));
      return this.urls.get(b.id);
    },
    gross(id) { return this.tu(['gross'], 'readonly', s => s.get(id)); },
    /* geaendert: Zeit der letzten Änderung in ms. Beim Abgleich zweier Handys gewinnt der neuere Stand. */
    async legBild(b, blob) {
      b.geaendert ||= Date.now();
      await this.tu(['bilder', 'gross'], 'readwrite', (m, g) => { m.put(b); g.put(blob, b.id); });
      this.bilder.push(b); this.ordne();
    },
    async aendere(b, zeit = Date.now()) {
      // Das andere Handy kann während des Bearbeitens das Bild samt Original entfernen.
      b.geaendert = zeit;
      await this.tu(['bilder'], 'readwrite', s => {
        const r = s.get(b.id);
        r.onsuccess = () => { if (r.result) s.put(b); };
      });
      this.ordne(); melde();
    },
    async merkeWeg(id, art, zeit = Date.now()) {
      const g = { id, art, zeit };
      await this.tu(['geloescht'], 'readwrite', s => s.put(g));
      this.geloescht = this.geloescht.filter(x => x.id !== id).concat(g);
    },
    async weg(b, zeit) {
      await this.tu(['bilder', 'gross'], 'readwrite', (m, g) => { m.delete(b.id); g.delete(b.id); });
      await this.merkeWeg(b.id, 'bild', zeit);
      this.bilder = this.bilder.filter(x => x.id !== b.id); melde();
    },
    async legZitat(z, zeit = Date.now()) {
      z.geaendert = zeit;
      await this.tu(['zitate'], 'readwrite', s => s.put(z));
      this.zitate = this.zitate.filter(x => x.id !== z.id).concat(z); this.ordne(); melde();
    },
    async wegZitat(z, zeit) {
      await this.tu(['zitate'], 'readwrite', s => s.delete(z.id));
      await this.merkeWeg(z.id, 'zitat', zeit);
      this.zitate = this.zitate.filter(x => x.id !== z.id); melde();
    }
  };
  /** Gelöste Aufgaben, Stempeldatum und Siegel ergeben sich allein aus den Fotos. So passt es auch nach dem Zusammenlegen zweier Handys. */
  function stand(ort) {
    const erste = new Map();
    for (const b of lager.bilder) {
      const a = b.auftrag && aufgabe(b.auftrag);
      if (a && a.ort === ort && (!erste.has(a.id) || b.tag < erste.get(a.id))) erste.set(a.id, b.tag);
    }
    const daten = [...erste.values()].sort(), d = daten[STEMPEL_AB - 1];
    return { n: daten.length, stempel: d ? (/^\d{4}/.test(d) ? d : tagHeute()) : '', siegel: daten.length >= SIEGEL_AB };
  }
  const alleStempel = () => Object.fromEntries(ORTE.map(o => [o.id, stand(o.id).stempel]).filter(x => x[1]));

  let abgleich = false; // true, solange Daten vom anderen Handy ankommen
  function melde() {
    if (abgleich === 'still') return;
    planeErinnerungen();
    dispatchEvent(new CustomEvent('reise:fotobuch', { detail: { quelle: abgleich ? 'abgleich' : 'lokal' } }));
  }

  /* ---------- Bilder aufnehmen ---------- */

  /** Aufnahmezeit aus den EXIF-Daten eines JPEG, als Ortszeit „JJJJ-MM-TTThh:mm:ss“. */
  function exifZeit(puffer) {
    try {
      const v = new DataView(puffer);
      if (v.getUint16(0) !== 0xFFD8) return null;
      let p = 2;
      while (p + 4 < v.byteLength) {
        const marke = v.getUint16(p), laenge = v.getUint16(p + 2);
        if ((marke & 0xFF00) !== 0xFF00 || marke === 0xFFDA) return null;
        if (marke === 0xFFE1 && v.getUint32(p + 4) === 0x45786966) {
          const t = p + 10, klein = v.getUint16(t) === 0x4949;
          const u16 = o => v.getUint16(o, klein), u32 = o => v.getUint32(o, klein);
          const lies = (ifd, gesucht) => {
            for (let i = 0, n = u16(ifd); i < n; i++) if (u16(ifd + 2 + i * 12) === gesucht) return ifd + 2 + i * 12;
            return 0;
          };
          const text = e => {
            let s = '';
            for (let i = 0, o = t + u32(e + 8); i < 19; i++) s += String.fromCharCode(v.getUint8(o + i));
            const m = s.match(/^(\d{4}):(\d\d):(\d\d) (\d\d:\d\d:\d\d)$/);
            return m && m[1] > '1990' ? m[1] + '-' + m[2] + '-' + m[3] + 'T' + m[4] : null;
          };
          const ifd0 = t + u32(t + 4), zeiger = lies(ifd0, 0x8769);
          const e = zeiger && lies(t + u32(zeiger + 8), 0x9003);
          if (e) return text(e);
          const a = lies(ifd0, 0x0132);
          return a ? text(a) : null;
        }
        p += 2 + laenge;
      }
    } catch { /* unvollständige Daten */ }
    return null;
  }

  function namensZeit(name) {
    const m = String(name || '').match(/(?:^|[^\d])(20\d\d)[-_.]?([01]\d)[-_.]?([0-3]\d)(?:[-_. T]?([0-2]\d)[-_.:]?([0-5]\d)[-_.:]?([0-5]\d))?/);
    if (!m || +m[2] < 1 || +m[2] > 12 || +m[3] < 1 || +m[3] > 31) return null;
    return m[1] + '-' + m[2] + '-' + m[3] + 'T' + (m[4] ? m[4] + ':' + m[5] + ':' + m[6] : '12:00:00');
  }

  async function fingerabdruck(datei) {
    try {
      const teil = new Uint8Array(await datei.slice(0, 1 << 20).arrayBuffer());
      const h = new Uint8Array(await crypto.subtle.digest('SHA-256', teil));
      return datei.size + ':' + [...h.slice(0, 10)].map(x => x.toString(16).padStart(2, '0')).join('');
    } catch { return ''; }
  }

  async function verkleinere(datei) {
    const url = URL.createObjectURL(datei);
    try {
      const img = new Image();
      img.src = url;
      await img.decode();
      const mach = async (lang, guete) => {
        const f = Math.min(1, lang / Math.max(img.naturalWidth, img.naturalHeight));
        const c = document.createElement('canvas');
        c.width = Math.max(1, Math.round(img.naturalWidth * f)); c.height = Math.max(1, Math.round(img.naturalHeight * f));
        const x = c.getContext('2d');
        x.imageSmoothingQuality = 'high';
        x.drawImage(img, 0, 0, c.width, c.height);
        const blob = await new Promise((ok, nein) => c.toBlob(b => b ? ok(b) : nein(new Error('leer')), 'image/jpeg', guete));
        const mass = [c.width, c.height];
        c.width = c.height = 0;
        return [blob, mass];
      };
      const [gross, [b, h]] = await mach(2048, .86);
      const [klein] = await mach(560, .78);
      return { gross, klein, b, h };
    } finally { URL.revokeObjectURL(url); }
  }

  /**
   * Nimmt Bilddateien ins Tagebuch auf.
   * opt.tag: fester Tag. Sonst entscheidet das Aufnahmedatum, ersatzweise heute.
   */
  async function nimm(dateien, opt = {}, fortschritt = () => {}) {
    await lager.lade();
    const e = { neu: [], doppelt: 0, fehler: 0, ohneDatum: 0, voll: false };
    const t = reise(), jetzt = uhr7(Date.now());
    const von = t && plus(t.start, -4), bis = t && plus(t.start, t.days.length + 3);
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
    let i = 0;
    for (const datei of dateien) {
      fortschritt(++i, dateien.length);
      const fp = await fingerabdruck(datei);
      if (fp && lager.bilder.some(b => b.fp === fp)) { e.doppelt++; continue; }
      let teile;
      try { teile = await verkleinere(datei); } catch { e.fehler++; continue; }
      let zeit = opt.kamera ? jetzt : exifZeit(await datei.slice(0, 262144).arrayBuffer().catch(() => new ArrayBuffer(0))) || namensZeit(datei.name);
      if (!zeit && datei.lastModified && Date.now() - datei.lastModified > 3e5) zeit = uhr7(datei.lastModified);
      const passt = zeit && (!t || (zeit.slice(0, 10) >= von && zeit.slice(0, 10) <= bis));
      const tag = opt.tag || (t && passt ? zeit.slice(0, 10) : opt.ersatz || heute());
      if (!opt.tag && !opt.ersatz && !opt.auftrag && !opt.kamera && t && !passt) e.ohneDatum++;
      // Beide Handys erkennen dasselbe Original auch bei unabhängiger Offline-Auswahl.
      const basis = fp && 'f' + fp.replace(':', 'x');
      const id = basis && !lager.geloescht.some(g => g.id === basis) ? basis : neueId();
      const b = { id, tag, wann: passt ? zeit : (/^\d/.test(tag) ? tag : jetzt.slice(0, 10)) + 'T23:00:00', b: teile.b, h: teile.h, g: teile.gross.size, klein: teile.klein, text: opt.text || '', wer: '', stern: false, auftrag: !e.neu.length ? opt.auftrag || '' : '', fp };
      try { await lager.legBild(b, teile.gross); e.neu.push(b); }
      catch { e.voll = true; break; }
    }
    melde();
    return e;
  }

  function bericht(e) {
    const n = e.neu.length, s = [];
    if (n) s.push(n === 1 ? 'Ein Foto ist im Fotopass.' : n + ' Fotos sind im Fotopass.');
    if (e.ohneDatum) s.push((e.ohneDatum === 1 ? 'Bei einem fehlte' : 'Bei ' + e.ohneDatum + ' fehlte') + ' ein passendes Datum, sie liegen bei heute. Antippen, um den Tag zu ändern.');
    if (e.doppelt) s.push(e.doppelt === 1 ? 'Ein Bild war schon da.' : e.doppelt + ' Bilder waren schon da.');
    if (e.fehler) s.push((e.fehler === 1 ? 'Ein Bild' : e.fehler + ' Bilder') + ' konnte die App nicht lesen. Meist hilft es, das Bild in der Galerie als JPEG zu speichern.');
    if (e.voll) s.push('Der Speicher ist voll. Gebt am Handy Platz frei und versucht es noch einmal.');
    return s.join(' ');
  }

  /* ---------- Android-Brücke, sonst Browser ---------- */

  const droid = () => window.LotusAndroid;
  const kann = k => { try { return !!JSON.parse(droid().faehigkeiten())[k]; } catch { return false; } };
  const base64 = blob => new Promise((ok, nein) => {
    const r = new FileReader();
    r.onload = () => ok(r.result.slice(r.result.indexOf(',') + 1));
    r.onerror = () => nein(r.error);
    r.readAsDataURL(blob);
  });

  /** Datei sichern oder teilen. Rückgabe: 'geteilt', 'gesichert' oder 'abgebrochen'. */
  async function datei(blob, name, aktion = 'teilen') {
    if (kann('dateien')) {
      const id = droid().dateiBeginn(name, blob.type || 'application/octet-stream');
      if (!id) throw new Error('Speichern nicht möglich');
      const teil = 393216; // durch 3 teilbar, damit die Base64-Stücke zusammenpassen
      for (let p = 0; p < blob.size; p += teil) if (droid().dateiTeil(id, await base64(blob.slice(p, p + teil))) === false) throw new Error('Speichern abgebrochen');
      if (droid().dateiEnde(id, aktion) === false) throw new Error('Speichern abgebrochen');
      return aktion === 'teilen' ? 'geteilt' : 'gesichert';
    }
    if (droid()) throw Object.assign(new Error('Dateien lassen sich in Lotus ab Android 10 speichern und teilen.'), {code:'androidVersion'});
    const f = new File([blob], name, { type: blob.type });
    if (aktion === 'teilen' && navigator.canShare && navigator.canShare({ files: [f] })) {
      try { await navigator.share({ files: [f] }); return 'geteilt'; }
      catch (e) { if (e.name === 'AbortError') return 'abgebrochen'; }
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name;
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    return 'gesichert';
  }
  window.lotusDatei = datei;

  /* Mitteilungen erst, wenn jemand sie ausdrücklich einschaltet. */
  const erinnernAn = () => store.get('fotoBereit', false) && store.get('fotoErinnern', true);
  let geplant = null;
  function planeErinnerungen(gewollt) {
    const t = reise();
    if (!t || !lager.bereit || !store.get('fotoBereit', false) || !kann('erinnerungen')) return;
    const liste = [];
    if (erinnernAn()) {
      const um = (tag, zeit) => Date.parse(tag + 'T' + zeit + ':00+07:00');
      for (const d of tage()) {
        const offen = d.aufgaben.filter(a => !lager.bilder.some(b => b.auftrag === a.id));
        if (!d.nr) continue;
        if (offen.length) liste.push({ zeit: um(d.tag, '09:00'), titel: 'Heute im Fotopass: ' + ortVon(d.ort).name, text: offen.map(a => a.titel).join(', ') + '.', ziel: 'foto' });
        const ohne = !lager.bilder.some(b => b.tag === d.tag), m = window.REISE_HELFER && window.REISE_HELFER.morgen(t, d.nr, null);
        if (m) liste.push({ zeit: um(d.tag, '19:00'), titel: 'Morgen' + (m.start ? ' um ' + m.start[0] : '') + ': ' + (m.start ? m.start[1] : m.titel).slice(0, 90), text: (m.punkte.length ? m.punkte[0][1] : 'Wetter, Kleidung und Tipps für morgen.') + (ohne ? ' Und heute fehlt noch ein Foto.' : ''), ziel: 'foto' });
        else if (ohne) liste.push({ zeit: um(d.tag, '19:00'), titel: 'Heute fehlt noch ein Foto', text: offen[0] ? offen[0].titel + ': ' + offen[0].text : 'Ein Bild für euer Reisebuch.', ziel: 'foto' });
      }
      liste.push({ zeit: um(plus(t.start, t.days.length), '17:00'), titel: 'Euer Reisebuch ist fertig', text: 'Fehlende Fotos nachreichen, blättern und als PDF teilen.', ziel: 'foto' });
    }
    const json = JSON.stringify(liste.filter(x => x.zeit > Date.now()).sort((a, b) => a.zeit - b.zeit).slice(0, 60));
    if (json === geplant && !gewollt) return;
    geplant = json;
    try { droid().erinnerungen(json); } catch { /* Brücke nicht erreichbar */ }
  }

  /* Im Browser legt die Kamera nichts in der Galerie ab. Auf Android hilft ein Download, in der APK macht das die Brücke. */
  async function inGalerie(f) {
    if (kann('kameraInGalerie') || !/Android/.test(navigator.userAgent)) return;
    const a = document.createElement('a');
    a.href = URL.createObjectURL(f);
    a.download = 'Lotus_' + uhr7(Date.now()).replace(/[-:]/g, '').replace('T', '_') + '.jpg';
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  }

  const KNOEPFE = (a = {}) => '<div class="zwei"><label class="voll rot">Kamera<input class="sr" type="file" accept="image/*" capture="environment" data-kamera="' + esc(JSON.stringify(a)) + '"></label><label class="leer">Galerie<input class="sr" type="file" accept="image/*" multiple data-galerie="' + esc(JSON.stringify(a)) + '"></label></div>';
  const KREUZ = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6 18 18M18 6 6 18"/></svg>';
  const PFEIL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5 8 12l7 7"/></svg>';
  const HAKEN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>';
  const STERN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 14.7 8.7 21 9.5 16.4 13.8 17.6 20 12 17 6.4 20 7.6 13.8 3 9.5 9.3 8.7Z"/></svg>';
  const ortsbild = id => (id === 'lanha' ? 'bucht' : id) + '.webp';
  const zuAufgabe = id => lager.bilder.find(b => b.auftrag === id);
  const zahl = n => ['null', 'eine', 'zwei', 'drei', 'vier', 'fünf', 'sechs'][n] || n;

  function sage(el, text) {
    if (!text) return;
    el.wurzel.querySelector('.zettelchen')?.remove();
    const p = document.createElement('p');
    p.className = 'zettelchen'; p.setAttribute('role', 'status'); p.textContent = text;
    ([...el.wurzel.querySelectorAll('dialog[open]')].pop() || el.wurzel).append(p);
    setTimeout(() => p.remove(), 3200 + text.length * 45);
  }

  /** Aufgaben als Kacheln: offen mit Holzschnitt, gelöst mit dem eigenen Foto. */
  const kacheln = liste => '<div class="kacheln">' + liste.map(a => {
    const b = zuAufgabe(a.id);
    return b ? '<button class="kachel da" data-b="' + b.id + '" aria-label="Gelöst: ' + esc(a.titel) + '. Foto öffnen"><img alt="" src="' + lager.klein(b) + '"><span class="hk">' + HAKEN + '</span><span class="name">' + esc(a.titel) + '</span></button>'
      : '<button class="kachel art-' + a.art + '" data-auf="' + a.id + '">' + bildSvg(a.motiv) + '<span class="name">' + esc(a.titel) + '</span></button>';
  }).join('') + '</div>';

  const GEMEINSAM = `
    progress{width:100%;height:10px;accent-color:var(--rot);margin-top:14px}
    .zettelchen{position:fixed;left:16px;right:16px;bottom:calc(86px + env(safe-area-inset-bottom));z-index:9;max-width:520px;margin:0 auto;padding:14px 18px;border-radius:8px;background:var(--kohle);color:#fff}
    .blatt .text{margin-top:8px}
    .kacheln{display:grid;grid-template-columns:1fr 1fr;gap:10px}
    .kachel{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:space-between;gap:8px;min-height:166px;padding:16px 12px 14px;border-radius:12px;background:#f1e6cc;overflow:hidden;text-align:center}
    .art-zwei{background:#f3d8cc}.art-blick{background:#dfe9dc}
    .kachel svg.holz{width:88px}
    .kachel .name{font:400 19px/1.18 var(--titel);letter-spacing:-.01em;color:var(--kohle);text-wrap:balance}
    .kacheln .kachel:last-child:nth-child(odd){grid-column:1/-1;flex-direction:row;justify-content:center;gap:22px;min-height:118px}
    .kacheln .kachel:last-child:nth-child(odd) .name{font-size:22px}
    .kachel.da{justify-content:flex-end;padding:0}
    .kachel.da img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
    .kachel.da .name,.kacheln .kachel.da:last-child:nth-child(odd) .name{position:relative;width:100%;align-self:flex-end;padding:34px 12px 12px;color:#fff;font-size:18px;background:linear-gradient(transparent,rgba(20,16,12,.8))}
    .hk{position:absolute;right:9px;top:9px;width:32px;height:32px;display:grid;place-items:center;border-radius:50%;background:var(--petrol);color:#fff;box-shadow:0 0 0 2px #fff}
    .hk svg{width:19px;height:19px}
    .auftrag svg.holz{width:150px;margin:4px auto 16px}
    .auftrag h3{font-size:31px;text-align:center}.auftrag>p{text-align:center;font-size:19px}
    .feld{display:block;margin-top:16px;font-weight:700}
    textarea,input[type=text],select{display:block;width:100%;margin-top:6px;padding:12px 14px;border:1.5px solid #b9b09e;border-radius:6px;background:#fffdf7;color:var(--kohle);font:400 17px/1.4 var(--lauf)}
    textarea{resize:vertical;min-height:84px}
    .wer{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}
    .wer button{min-height:44px;padding:8px 16px;border:1.5px solid #b9b09e;border-radius:22px}
    .wer button[aria-pressed=true]{background:var(--petrol);border-color:var(--petrol);color:#fff}
    .einzel{width:100vw;height:100dvh;background:var(--papier);overflow:auto}
    .schau{position:relative;background:var(--kohle);display:grid;place-items:center;height:min(56dvh,118vw);padding-top:env(safe-area-inset-top)}
    .schau img{max-width:100%;max-height:100%;object-fit:contain;min-height:0}
    .schau button{position:absolute;width:48px;height:48px;display:grid;place-items:center;color:#fff;background:rgba(30,25,20,.6);border-radius:50%}
    .schau svg{width:24px;height:24px}.schau .x{right:12px;top:calc(12px + env(safe-area-inset-top))}.schau .l{left:10px;top:50%;margin-top:-24px}.schau .r{right:10px;top:50%;margin-top:-24px;transform:scaleX(-1)}
    .einzel .unten{max-width:560px;margin:0 auto;padding:18px 20px calc(30px + env(safe-area-inset-bottom))}
    .einzel .voll{margin-top:22px}
    .stern{display:flex;align-items:center;gap:12px;width:100%;min-height:52px;margin-top:8px}
    .stern svg{width:32px;height:32px;fill:none;stroke:var(--kohle);stroke-width:1.5}.stern[aria-pressed=true] svg{fill:var(--gelb)}
    .feier{width:100vw;height:100dvh;background:#fffdf7}
    .feier[open]{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:24px;text-align:center}
    .feier .st{will-change:transform,opacity;width:min(78vw,360px);aspect-ratio:1;color:var(--tinte);transform:rotate(-8deg);animation:stempeln .5s .35s cubic-bezier(.2,.9,.3,1.15) both}
    .feier .st svg{width:100%;height:100%}
    .feier .gold{width:min(60vw,260px);padding:34px;border-radius:50%;background:var(--gelb);box-shadow:inset 0 0 0 8px #fffdf7,inset 0 0 0 11px var(--gelb),0 0 0 8px var(--gelb);margin-bottom:26px}
    .feier h3{font-size:38px}.feier p{max-width:26em}.feier .voll{max-width:320px;margin-top:18px}
    @keyframes stempeln{0%{transform:rotate(-20deg) scale(2.4);opacity:0}55%{opacity:1}72%{transform:rotate(-8deg) scale(.94)}}
  `;

  class FotoBasis extends Basis {
    connectedCallback() {
      this.frisch = () => this.zeige();
      addEventListener('reise:fotobuch', this.frisch);
      super.connectedCallback();
      if (!lager.bereit) lager.lade().then(() => { planeErinnerungen(); if (this.isConnected) this.zeige(); }).catch(() => { this.fehler = true; if (this.isConnected) this.zeige(); });
    }
    disconnectedCallback() {
      removeEventListener('reise:fotobuch', this.frisch);
      super.disconnectedCallback();
    }
    /** Kamera- und Galerieknöpfe, Kacheln und Bilder in einem Bereich beleben. */
    belebe(wurzel, danach = () => {}) {
      wurzel.querySelectorAll('[data-kamera],[data-galerie]').forEach(el => el.addEventListener('change', async () => {
        const liste = [...el.files], kamera = 'kamera' in el.dataset;
        if (!liste.length) return;
        const opt = JSON.parse(kamera ? el.dataset.kamera : el.dataset.galerie);
        if (kamera) inGalerie(liste[0]);
        el.value = '';
        danach(await this.nimm(liste, { ...opt, kamera }));
      }));
      wurzel.querySelectorAll('[data-auf]').forEach(el => el.addEventListener('click', () => this.aufgabe(el.dataset.auf, danach)));
      wurzel.querySelectorAll('[data-b]').forEach(el => el.addEventListener('click', () => this.oeffne(el.dataset.b)));
    }
    async nimm(liste, opt) {
      const vorher = ORTE.map(o => stand(o.id));
      const d = this.dialog('<h3>' + (liste.length === 1 ? 'Das Foto kommt' : 'Die Fotos kommen') + ' in den Fotopass</h3><p class="lauf" aria-live="polite"></p><progress max="' + liste.length + '" value="0"></progress>');
      d.dataset.fest = '1';
      d.addEventListener('cancel', x => x.preventDefault());
      const e = await nimm(liste, opt, (i, n) => { d.querySelector('.lauf').textContent = 'Foto ' + i + ' von ' + n; d.querySelector('progress').value = i; }).catch(() => ({ neu: [], doppelt: 0, fehler: 0, ohneDatum: 0, voll: true }));
      d.close();
      if (!this.pruefe(vorher) || e.doppelt || e.fehler || e.ohneDatum || e.voll) sage(this, bericht(e));
      return e;
    }
    /** Neuer Stempel oder neues Siegel? Dann wird gefeiert. */
    pruefe(vorher) {
      const i = ORTE.findIndex((o, k) => { const s = stand(o.id); return (s.stempel && !vorher[k].stempel) || (s.siegel && !vorher[k].siegel); });
      if (i < 0) return false;
      const o = ORTE[i], s = stand(o.id), gold = s.siegel && !vorher[i].siegel;
      const d = this.dialog('<div class="' + (gold ? 'gold' : 'st') + '">' + (gold ? bildSvg('lotus') : stempel(o, s.stempel)) + '</div><h3>' + (gold ? 'Goldenes Siegel' : 'Gestempelt') + '</h3><p>' + (gold ? zahl(SIEGEL_AB)[0].toUpperCase() + zahl(SIEGEL_AB).slice(1) + ' Aufgaben in ' + o.name + ' gelöst. Mehr Entdecker geht nicht.' : o.name + ' gehört jetzt zu eurer Sammlung.') + '</p><button class="voll" data-zu>Weiter</button>', 'feier');
      d.style.setProperty('--tinte', INK[o.id]);
      if (navigator.vibrate) navigator.vibrate(40);
      return true;
    }
    aufgabe(id, danach = () => {}) {
      const a = aufgabe(id);
      if (!a) return;
      const plan = tage().find(d => d.aufgaben.some(x => x.id === id));
      const opt = reise() ? { auftrag: id, ersatz: plan && plan.tag <= heute() ? plan.tag : undefined } : { auftrag: id, tag: 'ort:' + a.ort };
      const d = this.dialog(bildSvg(a.motiv) + '<h3>' + esc(a.titel) + '</h3><p>' + esc(a.text) + '</p>' + KNOEPFE(opt) + '<button class="text" data-zu style="justify-content:center;width:100%">Später</button>', 'blatt auftrag');
      this.belebe(d, e => { if (e.neu.length) { d.close(); danach(e); } });
    }

    wer(d, start, setzen) {
      const box = d.querySelector('.wer'), feld = d.querySelector('[data-wer]');
      const zeig = () => box.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.textContent === feld.value));
      feld.value = start;
      box.querySelectorAll('button').forEach(b => b.addEventListener('click', () => { feld.value = feld.value === b.textContent ? '' : b.textContent; zeig(); setzen(feld.value); }));
      feld.addEventListener('input', () => { zeig(); setzen(feld.value.trim()); });
      zeig();
    }
    werHtml() {
      return (hatNamen() ? '<div class="wer">' + namen().map(n => '<button type="button">' + esc(n) + '</button>').join('') + '</div>' : '<div class="wer"></div>') + '<input type="text" data-wer maxlength="60" aria-label="Wer hat es gesagt?" placeholder="Wer hat es gesagt?">';
    }
    zitat(z) {
      const d = this.dialog('<h3>' + (z.neu ? 'Zitat festhalten' : 'Zitat ändern') + '</h3><p class="leise">Ein Satz, über den ihr in zehn Jahren noch lacht.</p><textarea maxlength="400" aria-label="Zitat"></textarea>' + this.werHtml() + '<button class="voll" data-ok>Speichern</button>' + (z.neu ? '' : '<button class="text" data-weg>Zitat löschen</button>'));
      const t = d.querySelector('textarea');
      let wer = z.wer;
      t.value = z.text; t.focus();
      this.wer(d, wer, w => { wer = w; });
      d.querySelector('[data-ok]').addEventListener('click', async () => {
        const text = t.value.trim().replace(/^[„“"]+|[„“"]+$/g, '');
        if (!text) { t.focus(); return; }
        const { neu, ...rein } = z;
        try { await lager.legZitat({ ...rein, text, wer }); d.close(); } catch { sage(this, 'Das Zitat konnte nicht gespeichert werden. Bitte Speicherplatz prüfen.'); }
      });
      d.querySelector('[data-weg]')?.addEventListener('click', async () => { await lager.wegZitat(z); d.close(); });
    }

    oeffne(id) {
      const b = lager.bilder.find(x => x.id === id);
      if (!b) return;
      const alle = tage(lager.bilder, lager.zitate), i = lager.bilder.indexOf(b), ort = (alle.find(x => x.tag === b.tag) || alle[0]).ort;
      const jetzt = aufgabe(b.auftrag), orte = [...new Set([ort, jetzt && jetzt.ort].filter(Boolean))];
      const frei = alle.filter(x => orte.includes(x.ort)).flatMap(x => x.aufgaben).filter(a => a.id === b.auftrag || !zuAufgabe(a.id));
      const d = this.dialog('<div class="schau"><img alt=""><button class="x" data-zu aria-label="Schließen">' + KREUZ + '</button>' + (i ? '<button class="l" data-geh="-1" aria-label="Voriges Foto">' + PFEIL + '</button>' : '') + (i < lager.bilder.length - 1 ? '<button class="r" data-geh="1" aria-label="Nächstes Foto">' + PFEIL + '</button>' : '') + '</div><div class="unten">' +
        '<label class="feld">Zitat oder Bildtext, wenn ihr mögt<textarea maxlength="300" placeholder="Was wurde in diesem Moment gesagt?"></textarea></label>' + this.werHtml() +
        '<button class="stern" aria-pressed="' + b.stern + '">' + STERN + '<span>Höhepunkt: groß ins Reisebuch</span></button>' +
        '<label class="feld">Löst die Aufgabe<select data-auftrag><option value="">Keine, einfach ein schönes Foto</option>' + frei.map(a => '<option value="' + a.id + '"' + (a.id === b.auftrag ? ' selected' : '') + '>' + esc(a.titel) + '</option>').join('') + '</select></label>' +
        '<label class="feld">Gehört zu<select data-tag>' + alle.map(x => '<option value="' + x.tag + '"' + (x.tag === b.tag ? ' selected' : '') + '>' + esc((x.datum ? datumKurz(x.datum) + ' ' : '') + ortVon(x.ort).name + (x.nr ? '' : ', ' + x.titel)) + '</option>').join('') + '</select></label>' +
        '<button class="voll" data-zu>Fertig</button>' + (window.REISE_FOTOBUCH.postkarte ? '<button class="leer" data-karte style="margin-top:10px">Als Postkarte verschicken</button>' : '') + '<button class="text" data-weg>Aus dem Fotopass nehmen</button></div>', 'einzel');
      d.querySelector('[data-karte]')?.addEventListener('click', async () => { if (offen) await sichere(); window.REISE_FOTOBUCH.postkarte(id); });
      const img = d.querySelector('img');
      img.src = lager.klein(b);
      let url = '';
      lager.gross(id).then(g => { if (g && d.open) { url = URL.createObjectURL(g); img.src = url; } }).catch(() => {});
      const t = d.querySelector('textarea');
      let offen = 0;
      const sichere = () => { clearTimeout(offen); offen = 0; b.text = t.value.trim(); return lager.aendere(b).catch(() => sage(this, 'Änderung konnte nicht gespeichert werden.')); };
      const bald = () => { clearTimeout(offen); offen = setTimeout(sichere, 500); };
      t.value = b.text;
      t.addEventListener('input', bald);
      this.wer(d, b.wer, w => { b.wer = w; bald(); });
      d.querySelector('.stern').addEventListener('click', e => { b.stern = !b.stern; e.currentTarget.setAttribute('aria-pressed', b.stern); bald(); });
      d.querySelector('[data-tag]').addEventListener('change', e => { b.tag = e.target.value; sichere(); });
      d.querySelector('[data-auftrag]').addEventListener('change', async e => { const vorher = ORTE.map(o => stand(o.id)); b.auftrag = e.target.value; await sichere(); this.pruefe(vorher); });
      d.querySelector('[data-weg]').addEventListener('click', () => {
        const f = this.dialog('<h3>Aus dem Fotopass nehmen?</h3><p>In der Galerie bleibt das Original erhalten.</p><button class="voll rot" data-ja>Herausnehmen</button><button class="text" data-zu>Behalten</button>');
        f.querySelector('[data-ja]').addEventListener('click', async () => { clearTimeout(offen); offen = 0; f.close(); d.close(); await lager.weg(b); });
      });
      const geh = r => { const n = lager.bilder[lager.bilder.indexOf(b) + r]; if (n) { d.close(); this.oeffne(n.id); } };
      d.querySelectorAll('[data-geh]').forEach(x => x.addEventListener('click', () => geh(+x.dataset.geh)));
      let x0 = null;
      const schau = d.querySelector('.schau');
      schau.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; }, { passive: true });
      schau.addEventListener('touchend', e => { const w = e.changedTouches[0].clientX - x0; if (Math.abs(w) > 60) geh(w < 0 ? 1 : -1); });
      d.addEventListener('close', () => { if (offen) sichere(); if (url) URL.revokeObjectURL(url); });
    }
  }
  function zumFotopass(ort) { try { go(ort ? 'pass:' + ort : 'nav:diary'); } catch { /* ohne Lotus */ } } // eslint-disable-line no-undef
  function schalteErinnerung(an) { store.set('fotoErinnern', an); store.set('fotoBereit', true); planeErinnerungen(true); }

  /* ---------- <reise-foto-heute>: die Aufgaben von heute ---------- */

  class FotoHeute extends FotoBasis {
    static stil = GEMEINSAM + `
      .heute{margin:8px 0 30px}
      .kopf{align-items:baseline;min-height:0;margin-bottom:14px}.kopf h2{font-size:28px}
      .kopf span{flex:none;color:var(--leise)}
      .weiter{display:flex;justify-content:space-between;gap:0 18px;flex-wrap:wrap;margin-top:8px}
      .karte{display:grid;grid-template-columns:96px 1fr;gap:4px 18px;align-items:center;padding:22px 18px 18px;border-radius:14px;background:#f1e6cc}
      .karte>svg{grid-row:1/3}.karte h2{font-size:26px;align-self:end}.karte p{align-self:start}
      .karte .voll,.karte .text{grid-column:1/-1;margin-top:14px}.karte .text{margin-top:4px;justify-content:center}
    `;
    zeige() {
      if (!lager.bereit) { this.male(''); return; }
      const t = reise(), h = heute(), solo = this.hasAttribute('nackt');
      const karte = (motiv, titel, text, knopf) => '<section class="heute"><div class="karte">' + bildSvg(motiv) + '<h2>' + titel + '</h2><p>' + text + '</p>' + knopf + '</div></section>';
      let html = '';
      if (!t) html = solo ? '' : karte('zwei', 'Fotopass', 'Foto-Aufgaben an sieben Orten. Zwei gelöste Aufgaben bringen einen Stempel, am Ende entsteht euer Reisebuch.', '<button class="voll rot" data-pass>Fotopass öffnen</button>');
      else if (h < t.start) html = karte('zwei', 'Euer Fotopass', 'Ab ' + datumLang(t.start) + ' warten jeden Tag neue Foto-Aufgaben auf euch. Am Ende wird daraus ein Reisebuch.', (kann('erinnerungen') && !erinnernAn() ? '<button class="voll rot" data-erinnern>Morgens und abends erinnern</button>' : '') + (solo ? '' : '<button class="text" data-pass>Fotopass ansehen</button>'));
      else if (h > plus(t.start, t.days.length - 1)) html = karte('lotus', 'Euer Reisebuch ist fertig', lager.bilder.length + ' Fotos aus ' + t.days.length + ' Tagen. Nachreichen könnt ihr jederzeit.', '<button class="voll rot" data-buch>Reisebuch ansehen</button>' + (solo ? '' : '<button class="text" data-pass>Zum Fotopass</button>'));
      else {
        const d = tage().find(x => x.tag === h), n = d.aufgaben.filter(a => zuAufgabe(a.id)).length;
        html = '<section class="heute"><div class="kopf"><h2>Heute im Fotopass</h2><span>' + n + ' von ' + d.aufgaben.length + '</span></div>' + kacheln(d.aufgaben) +
          '<div class="weiter"><button class="text" data-frei>Anderes Foto hinzufügen</button>' + (solo ? '' : '<button class="text" data-pass>Zum Fotopass</button>') + '</div></section>';
      }
      this.male(html);
      this.belebe(this.buehne);
      this.beiKlick('[data-pass]', () => zumFotopass());
      this.beiKlick('[data-buch]', () => zeigeBuch());
      this.beiKlick('[data-erinnern]', () => { schalteErinnerung(true); this.zeige(); });
      this.beiKlick('[data-frei]', () => this.frei());
    }
    frei() {
      const d = this.dialog('<h3>Noch ein Foto</h3><p>Es muss keine Aufgabe sein. Alles, was ihr behalten wollt, darf hinein.</p>' + KNOEPFE());
      this.belebe(d, () => d.close());
    }
  }

  /* ---------- Einladung, einmal am Tag ---------- */

  class Einladung extends FotoBasis {
    static stil = GEMEINSAM + `
      :host{display:contents}
      .blatt .spaeter{display:flex;justify-content:center;width:100%;margin-top:6px}
      .blatt>p{margin-bottom:16px}
    `;
    zeige() { /* zeichnet nur Dialoge */ }
    async einladen(sofort) {
      await lager.lade().catch(() => {});
      const t = reise(), h = heute();
      if (!lager.bereit || !t || !imPlan(h)) { if (sofort) zumFotopass(); return; }
      const d = tage().find(x => x.tag === h), offen = d.aufgaben.filter(a => !zuAufgabe(a.id));
      if (sofort && !offen.length) { zumFotopass(); return; }
      if (!sofort && (window.lotusJustWelcomed === h || !offen.length || store.get('fotoGefragt', '') === h || offenerDialog() || uhr7(Date.now()).slice(11, 13) < '08')) return;
      store.set('fotoGefragt', h);
      const neu = !tage().some(x => x.ort === d.ort && x.tag < h);
      const dlg = this.dialog('<h3>' + (neu ? 'Willkommen in ' + ortVon(d.ort).name : 'Heute im Fotopass') + '</h3><p>' + (neu ? 'Hier warten neue Aufgaben auf euch.' : 'Welche Aufgabe nehmt ihr euch zuerst vor?') + '</p>' + kacheln(d.aufgaben) +
        (kann('erinnerungen') && !erinnernAn() ? '<button class="text spaeter" data-erinnern>Morgens und abends erinnern</button>' : '') + '<button class="text spaeter" data-zu>Später</button>');
      dlg.querySelector('[data-erinnern]')?.addEventListener('click', e => { schalteErinnerung(true); e.currentTarget.textContent = 'Erinnerungen sind eingeschaltet'; e.currentTarget.disabled = true; });
      this.belebe(dlg, () => { dlg.close(); zumFotopass(); });
    }
  }
  const offenerDialog = () => document.querySelector('dialog[open]') || [...document.querySelectorAll('*')].some(e => e.shadowRoot && e.shadowRoot.querySelector('dialog[open]'));

  /* ---------- <reise-fotopass> ---------- */

  let aufgeklappt = null;

  class Fotopass extends FotoBasis {
    static observedAttributes = ['ort'];
    attributeChangedCallback() { if (this.isConnected) this.zeige(); }
    static stil = GEMEINSAM + `
      .deckel{position:relative;padding:26px 16px 22px 26px;border-radius:6px 16px 16px 6px;background:var(--petrol);color:#eec873;text-align:center;box-shadow:inset 10px 0 0 #0b3031,inset 12px 0 0 #2b5a59}
      .deckel h2{font-size:38px;color:#f6dc9d}.deckel p{margin-top:4px;color:#e9dcb9}
      .sammlung{display:grid;grid-template-columns:repeat(7,1fr);gap:5px;margin-top:20px}
      .sammlung button{aspect-ratio:1;border-radius:50%;border:1.5px solid rgba(238,200,115,.45);color:rgba(238,200,115,.55);padding:16%}
      .sammlung button.da{background:#eec873;border-color:#eec873;color:var(--petrol)}
      .sammlung svg{display:block;width:100%;height:100%}.sammlung .l{stroke-width:3.4}
      .knoepfe{margin:14px 0 26px}
      .ort{margin-top:18px;border:1px solid var(--linie);border-radius:14px;background:#fffdf7;overflow:hidden}
      .bild{position:relative;display:block;width:100%;height:148px;color:#fff;background:var(--petrol)}
      .bild img{display:block;width:100%;height:100%;object-fit:cover;object-position:50% 45%}
      .bild span{position:absolute;left:18px;right:60px;bottom:14px}
      .bild::after{content:"";position:absolute;inset:0;background:linear-gradient(transparent 25%,rgba(9,38,38,.82))}
      .bild span,.bild>svg{z-index:1}
      .bild b{display:block;font:400 31px/1.1 var(--titel);letter-spacing:-.02em}
      .bild>svg{position:absolute;right:16px;bottom:18px;width:26px;height:26px;transform:rotate(-90deg);transition:transform .2s}.bild[aria-expanded=true]>svg{transform:rotate(90deg)}
      .spaeter .bild img{filter:saturate(.35) brightness(.9)}
      .stand{display:grid;grid-template-columns:1fr 136px;gap:10px;align-items:center;padding:14px 14px 14px 18px;min-height:150px}
      .stand small{display:block;margin-top:6px;font-size:16px;color:var(--leise)}
      .platz{position:relative;display:block;width:136px;height:136px;color:#b9ae9a;transform:rotate(var(--dreh))}
      .platz>svg{width:100%;height:100%}.platz.da{color:var(--tinte)}
      .siegel{position:absolute;right:-2px;bottom:-2px;width:46px;height:46px;border-radius:50%;background:var(--gelb);padding:8px;color:var(--kohle)}.siegel svg{display:block;width:100%;height:100%}
      .tag{padding:20px 18px 18px;border-top:1px solid var(--linie)}
      .wann{display:block;color:var(--leise)}
      .tag h4{font-size:24px;margin:2px 0 12px}
      .bilder{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:12px}
      .bilder button{position:relative;height:140px;flex:var(--v) 1 calc(var(--v) * 112px);max-width:calc(var(--v) * 240px);background:#e9dfc8;border-radius:3px;overflow:hidden}
      .bilder img{display:block;width:100%;height:100%;object-fit:cover}
      .bilder .st{position:absolute;right:7px;top:7px;width:26px;height:26px;fill:var(--gelb);stroke:var(--kohle);stroke-width:1.3}
      .bilder .za{position:absolute;left:0;right:0;bottom:0;padding:22px 9px 7px;color:#fff;font-size:14px;line-height:1.3;background:linear-gradient(transparent,rgba(20,16,12,.78));text-align:left}.za span{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
      .offen li{border-top:1px solid var(--linie)}
      .offen button{display:grid;grid-template-columns:52px 1fr;gap:16px;align-items:center;width:100%;padding:11px 0}
      .offen strong{display:block;font-weight:700}.offen span span{display:block;color:var(--leise);font-size:16px;line-height:1.4}
      .zitat{display:block;width:100%;margin:16px 0;padding-left:16px;border-left:4px solid var(--gelb);font:400 22px/1.35 var(--titel)}
      .zitat small{display:block;margin-top:4px;font:400 16px/1.4 var(--lauf);color:var(--leise)}
      .notiz{margin:14px 0;white-space:pre-line}
      .mehr{display:flex;flex-wrap:wrap;gap:0 24px;margin-top:6px}
      .fuss{margin-top:34px;padding-top:22px;border-top:2px solid var(--kohle)}
      .fuss p{margin:8px 0 14px}
      .schalter{display:flex;align-items:center;gap:12px;min-height:48px;margin-top:12px}
      .schalter input{width:22px;height:22px;accent-color:var(--petrol)}
      [disabled]{opacity:.45}
    `;

    zeige() {
      if (this.fehler) { this.male('<p>Dieses Gerät lässt gerade keinen Bildspeicher zu. Gebt Speicherplatz frei und öffnet die App neu.</p>'); return; }
      if (!lager.bereit) { this.male(''); return; }
      const t = reise(), h = heute(), alle = tage(lager.bilder, lager.zitate), n = lager.bilder.length;
      const gruppen = [];
      for (const d of alle) { const g = gruppen[gruppen.length - 1]; if (g && g.ort === d.ort) g.tage.push(d); else gruppen.push({ ort: d.ort, tage: [d] }); }
      const wunsch = this.getAttribute('ort');
      if (!aufgeklappt) aufgeklappt = new Set([(gruppen.find(g => g.ort === wunsch) || (t && gruppen.find(g => g.tage.some(d => d.tag === h))) || gruppen[0]).ort]);
      if (wunsch && wunsch !== this.gezeigt) aufgeklappt.add(wunsch);

      const tagHtml = d => {
        const bl = lager.bilder.filter(b => b.tag === d.tag), zi = lager.zitate.filter(z => z.tag === d.tag), no = notiz(d);
        const kuenftig = t && d.tag > h, offen = kuenftig ? [] : d.aufgaben.filter(a => !zuAufgabe(a.id));
        return '<div class="tag">' + (t ? '<span class="wann">' + (d.nr ? 'Tag ' + d.nr + ', ' : '') + wann(d) + '</span><h4>' + esc(d.titel) + '</h4>' : '') +
          (bl.length ? '<div class="bilder">' + bl.map(b => { const x = b.text || (aufgabe(b.auftrag) || {}).titel || ''; return '<button data-b="' + b.id + '" style="--v:' + Math.min(2.2, Math.max(.6, b.b / b.h)).toFixed(2) + '" aria-label="Foto öffnen' + (x ? ': ' + esc(x) : '') + '"><img loading="lazy" alt="" src="' + lager.klein(b) + '">' + (x ? '<span class="za"><span>' + esc(x) + '</span></span>' : '') + (b.stern ? '<span class="st">' + STERN + '</span>' : '') + '</button>'; }).join('') + '</div>' : '') +
          zi.map(z => '<button class="zitat" data-z="' + z.id + '">„' + esc(z.text) + '“' + (z.wer ? '<small>' + esc(z.wer) + '</small>' : '') + '</button>').join('') +
          (no ? '<p class="notiz">' + esc(no) + '</p>' : '') +
          (offen.length ? '<ul class="offen">' + offen.map(a => '<li><button data-auf="' + a.id + '">' + bildSvg(a.motiv) + '<span><strong>' + esc(a.titel) + '</strong><span>' + esc(a.text) + '</span></span></button></li>').join('') + '</ul>' : '') +
          (kuenftig ? '<p class="leise">Die Aufgaben für diesen Tag zeigen sich am Morgen.</p>'
            : '<div class="mehr"><button class="text" data-plus="' + d.tag + '">Foto hinzufügen</button><button class="text" data-neuzitat="' + d.tag + '">Zitat</button>' + (d.nr ? '<button class="text" data-notiz="' + (d.nr - 1) + '">Notiz</button>' : '') + '</div>') + '</div>';
      };
      const ortHtml = g => {
        const o = ortVon(g.ort), s = stand(g.ort), i = ORTE.indexOf(o), auf = aufgeklappt.has(g.ort), kommt = t && g.tage[0].tag > h && !s.n;
        const summe = new Set(g.tage.flatMap(d => d.aufgaben.map(a => a.id))).size;
        const text = kommt ? 'Ab ' + datumLang(g.tage[0].tag) + '.' : s.siegel ? 'Goldenes Siegel. Alles entdeckt, was zählt.' : s.stempel ? 'Gestempelt. Noch ' + zahl(SIEGEL_AB - s.n) + (SIEGEL_AB - s.n === 1 ? ' Aufgabe' : ' Aufgaben') + ' bis zum goldenen Siegel.' : s.n ? 'Noch ein Foto bis zum Stempel.' : 'Zwei gelöste Aufgaben, und ihr bekommt den Stempel.';
        return '<section class="ort' + (kommt ? ' spaeter' : '') + '" data-ort="' + g.ort + '"><button class="bild" data-klapp="' + g.ort + '" aria-expanded="' + auf + '"><img alt="" src="' + ortsbild(g.ort) + '"><span><b>' + o.name + '</b>' + (t ? zeitraum(g.tage[0].tag, g.tage[g.tage.length - 1].tag) : o.lokal) + '</span>' + PFEIL + '</button>' +
          '<div class="stand"><div><p>' + text + '</p>' + (kommt ? '' : '<small>' + s.n + ' von ' + Math.max(summe, s.n) + ' Aufgaben gelöst</small>') + '</div><span class="platz' + (s.stempel ? ' da' : '') + '" style="--tinte:' + INK[g.ort] + ';--dreh:' + [-9, 7, -5, 8, -11, 5, -7][i] + 'deg">' + stempel(o, s.stempel, { leer: !s.stempel }) + (s.siegel ? '<span class="siegel"><svg viewBox="-2 -2 106 104">' + bild('lotus', true) + '</svg></span>' : '') + '</span></div>' +
          (auf ? g.tage.map(tagHtml).join('') : '') + '</section>';
      };
      const st = alleStempel(), gestempelt = Object.keys(st).length;
      this.male('<div class="deckel"><h2>Fotopass</h2><p>' + (hatNamen() ? esc(namen().join(' und ')) : 'für Entdecker') + '</p><div class="sammlung">' + ORTE.map(o => '<button data-zeig="' + o.id + '" class="' + (st[o.id] ? 'da' : '') + '" aria-label="' + o.name + (st[o.id] ? ', gestempelt' : ', noch ohne Stempel') + '"><svg viewBox="-2 -2 106 104">' + bild(o.motiv, true) + '</svg></button>').join('') + '</div><p style="margin-top:14px">' + (n === 1 ? 'Ein Foto' : n + ' Fotos') + ', ' + gestempelt + ' von 7 Stempeln</p></div>' +
        '<div class="zwei knoepfe"><button class="voll rot" data-buch' + (n ? '' : ' disabled') + '>Reisebuch</button><label class="leer">Nachreichen<input class="sr" type="file" accept="image/*" multiple data-galerie="{}"></label></div>' +
        '<reise-foto-heute nackt></reise-foto-heute><h2>Eure Orte</h2>' + gruppen.map(ortHtml).join('') +
        '<section class="fuss"><h3>Zwei Handys, ein Fotopass</h3>' + (window.LotusDuo && window.LotusDuo.setup ? (window.LotusDuo.state()?.paired ? '<p>Beide Handys tragen zu diesem Fotopass bei.</p><button class="voll" data-duo>Verbindung ansehen</button>' : '<p>Koppelt eure Handys einmal, um den Fotopass zu teilen.</p><button class="voll" data-duo>Handys koppeln</button>') + '<p>Ohne Internet geht es auch mit einer Datei:</p>' : '<p>Ihr fotografiert beide? Schickt die Fotos vom einen Handy ans andere. Dort entsteht das gemeinsame Reisebuch.</p>') + '<div class="zwei"><button class="leer" data-aus' + (n || lager.zitate.length ? '' : ' disabled') + '>Verschicken</button><label class="leer">Übernehmen<input class="sr" type="file" accept=".zip,application/zip" data-ein></label></div>' +
        (kann('erinnerungen') ? '<label class="schalter"><input type="checkbox" data-erinnern' + (erinnernAn() ? ' checked' : '') + '>Morgens an die Aufgaben erinnern, abends an den nächsten Tag</label>' : '') + '</section>');
      this.belebe(this.buehne);
      this.beiKlick('[data-klapp]', el => {
        const id = el.dataset.klapp;
        if (!aufgeklappt.delete(id)) aufgeklappt.add(id);
        this.zeige();
        this.$('[data-klapp="' + id + '"]').focus({ preventScroll: true });
      });
      this.beiKlick('[data-zeig]', el => { aufgeklappt.add(el.dataset.zeig); this.zeige(); this.springe(el.dataset.zeig); });
      this.beiKlick('[data-z]', el => this.zitat(lager.zitate.find(z => z.id === el.dataset.z)));
      this.beiKlick('[data-neuzitat]', el => this.zitat({ id: neueId(), tag: el.dataset.neuzitat, text: '', wer: '', zeit: Date.now(), neu: true }));
      this.beiKlick('[data-plus]', el => {
        const d = this.dialog('<h3>Foto hinzufügen</h3><p>Ein neues aufnehmen oder aus der Galerie nachreichen, gern auch mehrere auf einmal.</p>' + KNOEPFE({ tag: el.dataset.plus }));
        this.belebe(d, () => d.close());
      });
      this.beiKlick('[data-notiz]', el => { try { go('note:' + el.dataset.notiz); } catch { /* ohne Lotus */ } }); // eslint-disable-line no-undef
      this.beiKlick('[data-buch]', () => zeigeBuch());
      this.beiKlick('[data-aus]', () => this.verschicke());
      this.beiKlick('[data-duo]', () => window.LotusDuo.setup());
      this.$('[data-ein]').addEventListener('change', e => { const f = e.target.files[0]; e.target.value = ''; if (f) this.uebernimm(f); });
      this.$('[data-erinnern]')?.addEventListener('change', e => schalteErinnerung(e.target.checked));
      if (wunsch && wunsch !== this.gezeigt) { this.gezeigt = wunsch; requestAnimationFrame(() => this.springe(wunsch)); }
    }
    springe(ort) { this.$('[data-ort="' + ort + '"]')?.scrollIntoView({ block: 'start', behavior: ruhig() ? 'auto' : 'smooth' }); }

    async verschicke() {
      const pakete = teileAuf(), d = this.dialog('<h3>Fotopass verschicken</h3><p>' + (pakete.length > 1 ? 'Es sind viele Fotos, deshalb gibt es ' + pakete.length + ' Dateien. Verschickt jede einzeln.' : 'Verschickt die Datei zum Beispiel über WhatsApp als Dokument. Am anderen Handy im Fotopass auf „Übernehmen“ tippen.') + '</p>' +
        pakete.map((p, i) => '<button class="voll" data-p="' + i + '">' + (pakete.length > 1 ? 'Teil ' + (i + 1) + ' mit ' + p.length + ' Fotos' : 'Datei erstellen und teilen') + '</button>').join('') + '<p class="lauf" aria-live="polite"></p>');
      d.querySelectorAll('[data-p]').forEach(k => k.addEventListener('click', async () => {
        const l = d.querySelector('.lauf'), i = +k.dataset.p;
        d.querySelectorAll('[data-p]').forEach(x => { x.disabled = true; });
        try {
          const blob = await packe(pakete[i], n => { l.textContent = 'Foto ' + n + ' von ' + pakete[i].length; });
          const wie = await datei(blob, 'Fotopass' + (pakete.length > 1 ? '-Teil-' + (i + 1) : '') + '.zip', 'teilen');
          l.textContent = wie === 'gesichert' ? 'Die Datei liegt bei den Downloads.' : wie === 'abgebrochen' ? '' : 'Teil bereit.';
          if (pakete.length === 1 && wie === 'geteilt') d.close();
        } catch (e) { l.textContent = e.code === 'androidVersion' ? e.message : 'Die Datei konnte nicht erstellt werden. Bitte Speicherplatz prüfen.'; }
        d.querySelectorAll('[data-p]').forEach(x => { x.disabled = false; });
      }));
    }

    async uebernimm(f) {
      const d = this.dialog('<h3>Fotos werden übernommen</h3><p class="lauf" aria-live="polite"></p><progress value="0"></progress>');
      d.dataset.fest = '1';
      d.addEventListener('cancel', x => x.preventDefault());
      try {
        const e = await entpacke(f, (i, n) => { d.querySelector('.lauf').textContent = 'Foto ' + i + ' von ' + n; const p = d.querySelector('progress'); p.max = n; p.value = i; });
        d.close();
        sage(this, e.neu || e.zitate ? e.neu + (e.neu === 1 ? ' Foto' : ' Fotos') + ' und ' + e.zitate + (e.zitate === 1 ? ' Zitat' : ' Zitate') + ' übernommen.' : 'Alles aus dieser Datei war schon da.');
      } catch (x) {
        d.close();
        sage(this, x && x.message === 'format' ? 'Das ist keine Fotopass-Datei. Gesucht ist eine ZIP-Datei, die am anderen Handy mit „Verschicken“ erstellt wurde.' : 'Das Übernehmen hat nicht geklappt. Bitte Speicherplatz prüfen und noch einmal versuchen.');
      }
    }
  }
  const zeitraum = (a, b) => a === b ? kurz(a) : (a.slice(0, 7) === b.slice(0, 7) ? +a.slice(8) + '.' : kurz(a)) + ' bis ' + kurz(b);
  const kurz = iso => new Date(iso + 'T12:00Z').toLocaleDateString('de-AT', { day: 'numeric', month: 'long', timeZone: 'UTC' });

  /* ---------- Ein Fotopass von Handy zu Handy ----------
   * Eine gewöhnliche ZIP-Datei ohne Komprimierung: fotopass.json, bilder/<id>.jpg, klein/<id>.jpg */

  const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  const crc32 = u => { let c = 0xFFFFFFFF; for (let i = 0; i < u.length; i++) c = CRC[(c ^ u[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
  async function zip(dateien) {
    const teile = [], verz = [], enc = new TextEncoder();
    let p = 0;
    for (const [name, blob] of dateien) {
      const b = await blob(), n = enc.encode(name), c = crc32(new Uint8Array(await b.arrayBuffer()));
      const kopf = (sig, mehr) => { const v = new DataView(new ArrayBuffer(sig === 0x02014b50 ? 46 : 30)); v.setUint32(0, sig, true); const o = mehr ? 2 : 0; if (mehr) v.setUint16(4, 20, true); v.setUint16(4 + o, 20, true); v.setUint16(6 + o, 0x800, true); v.setUint16(12 + o, 0x5B93, true); v.setUint32(14 + o, c, true); v.setUint32(18 + o, b.size, true); v.setUint32(22 + o, b.size, true); v.setUint16(26 + o, n.length, true); if (mehr) v.setUint32(42, p, true); return v.buffer; };
      verz.push(kopf(0x02014b50, true), n);
      teile.push(kopf(0x04034b50, false), n, b);
      p += 30 + n.length + b.size;
    }
    const gr = verz.reduce((s, x) => s + x.byteLength, 0), e = new DataView(new ArrayBuffer(22));
    e.setUint32(0, 0x06054b50, true); e.setUint16(8, dateien.length, true); e.setUint16(10, dateien.length, true); e.setUint32(12, gr, true); e.setUint32(16, p, true);
    return new Blob([...teile, ...verz, e.buffer], { type: 'application/zip' });
  }
  async function unzip(f) {
    const ab = Math.max(0, f.size - 65557), v = new DataView(await f.slice(ab).arrayBuffer());
    let e = v.byteLength - 22;
    while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--;
    if (e < 0) throw new Error('format');
    const n = v.getUint16(e + 10, true), gr = v.getUint32(e + 12, true), p0 = v.getUint32(e + 16, true);
    const d = new DataView(await f.slice(p0, p0 + gr).arrayBuffer()), aus = new Map();
    for (let i = 0, p = 0; i < n; i++) {
      if (p + 46 > d.byteLength || d.getUint32(p, true) !== 0x02014b50 || d.getUint16(p + 10, true) !== 0) throw new Error('format');
      const l = d.getUint16(p + 28, true), groesse = d.getUint32(p + 24, true), ort = d.getUint32(p + 42, true);
      const name = new TextDecoder().decode(new Uint8Array(d.buffer, p + 46, l));
      const k = new DataView(await f.slice(ort, ort + 30).arrayBuffer()), start = ort + 30 + k.getUint16(26, true) + k.getUint16(28, true);
      if (start + groesse > f.size) throw new Error('format');
      aus.set(name, f.slice(start, start + groesse));
      p += 46 + l + d.getUint16(p + 30, true) + d.getUint16(p + 32, true);
    }
    return aus;
  }

  /** Höchstens rund 180 MB je Datei, damit Teilen und Übernehmen auch auf älteren Handys klappt. */
  function teileAuf(grenze = 1.8e8) {
    const aus = [[]];
    let s = 0;
    for (const b of lager.bilder) {
      const g = (b.g || 9e5) + b.klein.size;
      if (s + g > grenze && aus[aus.length - 1].length) { aus.push([]); s = 0; }
      aus[aus.length - 1].push(b); s += g;
    }
    return aus;
  }
  async function packe(bilder = lager.bilder, fortschritt = () => {}) {
    const kopf = { version: 1, bilder: bilder.map(({ klein, ...m }) => m), zitate: lager.zitate, notizen: {} };
    for (const d of tage()) { const n = notiz(d); if (n) kopf.notizen[d.datum || d.ort] = n; }
    let i = 0;
    return zip([['fotopass.json', async () => new Blob([JSON.stringify(kopf)])], ...bilder.flatMap(b => [
      ['bilder/' + b.id + '.jpg', async () => { fortschritt(++i); return await lager.gross(b.id) || b.klein; }], ['klein/' + b.id + '.jpg', async () => b.klein]])]);
  }

  const sauber = tag => /^(\d{4}-\d\d-\d\d|ort:(hanoi|lanha|cantho|saigon|muine|siemreap|luang))$/.test(tag) ? tag : heute();

  const reinesBild = m => m && /^[a-z0-9]{6,40}$/.test(m.id) ? {
    id: m.id, tag: sauber(m.tag), wann: String(m.wann || '').slice(0, 19), b: Math.max(1, +m.b || 1), h: Math.max(1, +m.h || 1), g: +m.g || 0,
    text: String(m.text || '').slice(0, 300), wer: String(m.wer || '').slice(0, 60), stern: !!m.stern, auftrag: aufgabe(m.auftrag) ? m.auftrag : '',
    fp: /^[0-9a-f:]{0,60}$/.test(m.fp || '') ? m.fp || '' : '', geaendert: Math.min(+m.geaendert || 1, Date.now() + 864e5)
  } : null;

  /**
   * Übernimmt Daten vom anderen Handy. Mehrfaches Übernehmen ist harmlos, der neuere Stand gewinnt.
   * paket.bilder: Metadaten wie aus liste(). hol(id, 'gross' | 'klein') liefert das Bild als Blob, nur für noch unbekannte Fotos.
   */
  async function uebernimm(paket, hol, fortschritt = () => {}) {
    await lager.lade();
    const e = { neu: 0, geaendert: 0, geloescht: 0, zitate: 0, fehlend: [] }, jpeg = async b => new Blob([await b.arrayBuffer()], { type: 'image/jpeg' });
    abgleich = 'still';
    try {
      for (const g of paket.geloescht || []) {
        if (!g || !/^[a-z0-9]{3,40}$/.test(g.id)) continue;
        const zeit = Math.min(+g.zeit || 0, Date.now() + 864e5), b = lager.bilder.find(x => x.id === g.id), z = lager.zitate.find(x => x.id === g.id);
        if (b && (b.geaendert || 0) <= zeit) { await lager.weg(b, zeit); e.geloescht++; }
        else if (z && (z.geaendert || 0) <= zeit) { await lager.wegZitat(z, zeit); e.geloescht++; }
        else if (!b && !z && !lager.geloescht.some(x => x.id === g.id && x.zeit >= zeit)) await lager.merkeWeg(g.id, g.art === 'zitat' ? 'zitat' : 'bild', zeit);
      }
      const weg = new Map(lager.geloescht.map(g => [g.id, g.zeit]));
      let i = 0;
      for (const roh of paket.bilder || []) {
        fortschritt(++i, paket.bilder.length);
        const m = reinesBild(roh);
        if (!m || (weg.get(m.id) || 0) >= m.geaendert) continue;
        const da = lager.bilder.find(b => b.id === m.id);
        if (da) {
          if (m.geaendert < (da.geaendert || 0) || (!paket.vorrang && m.geaendert === da.geaendert)) continue;
          for (const k of ['tag', 'text', 'wer', 'stern', 'auftrag']) da[k] = m[k];
          await lager.aendere(da, m.geaendert); e.geaendert++;
          continue;
        }
        if (!paket.duo && m.fp && lager.bilder.some(b => b.fp === m.fp)) continue;
        const g = await hol(m.id, 'gross'), k = g && await hol(m.id, 'klein');
        if (!g || !k) { e.fehlend.push(m.id); continue; }
        await lager.legBild({ ...m, g: g.size, klein: await jpeg(k) }, await jpeg(g));
        e.neu++;
      }
      for (const q of paket.zitate || []) {
        if (!q || !q.text || !/^[a-z0-9]{3,40}$/.test(q.id)) continue;
        const zeit = Math.min(+q.geaendert || 1, Date.now() + 864e5), da = lager.zitate.find(x => x.id === q.id);
        if ((weg.get(q.id) || 0) >= zeit || (da && (da.geaendert > zeit || (!paket.vorrang && da.geaendert === zeit)))) continue;
        await lager.legZitat({ id: q.id, tag: sauber(q.tag), text: String(q.text).slice(0, 400), wer: String(q.wer || '').slice(0, 60), zeit: +q.zeit || 0 }, zeit);
        e.zitate++;
      }
    } finally { abgleich = true; melde(); abgleich = false; }
    return e;
  }
  /** Alles außer den Bilddaten, als einfache Kopie. */
  async function liste() {
    await lager.lade();
    return { version: 1, bilder: lager.bilder.map(({ klein, ...m }) => ({ ...m })), zitate: lager.zitate.map(z => ({ ...z })), geloescht: lager.geloescht.map(g => ({ ...g })) };
  }

  async function entpacke(f, fortschritt = () => {}) {
    const z = await unzip(f);
    if (!z.has('fotopass.json')) throw new Error('format');
    let kopf;
    try { kopf = JSON.parse(await z.get('fotopass.json').text()); } catch { throw new Error('format'); }
    const e = await uebernimm({ bilder: kopf.bilder, zitate: kopf.zitate }, async (id, art) => z.get((art === 'gross' ? 'bilder/' : 'klein/') + id + '.jpg'), fortschritt);
    for (const [k, n] of Object.entries(kopf.notizen || {})) {
      if (!/^[\w-]+$/.test(k)) continue;
      const alt = notiz({ datum: k });
      if (alt.includes(String(n))) continue;
      try { localStorage.setItem('lotus:note:' + k, JSON.stringify(String(n).includes(alt) ? n : alt + '\n\n' + n)); } catch { /* Notiz bleibt in der Datei */ }
    }
    melde();
    return e;
  }

  /* ---------- Das Reisebuch: erst planen, dann zeichnen ----------
   * Jede Seite ist 1240 × 1754 Einheiten groß, also A4. Anzeige und PDF nutzen dieselbe Zeichnung. */

  const S = { b: 1240, h: 1754, r: 92 };
  const FARBE = { papier: '#fbfaf6', sand: '#f0e6d0', petrol: '#103f40', rot: '#b7472c', gelb: '#e2a93a', kohle: '#241f1b', leise: '#6b625a', hell: '#fffaf0' };
  const verh = b => b.b / b.h;

  /** Teilt lange Notizen an Absätzen oder Satzenden, damit nichts verloren geht. */
  function stuecke(text, max = 1250) {
    const aus = [];
    let rest = text.trim();
    while (rest) {
      let n = rest.length, kosten = 0;
      for (let i = 0; i < rest.length; i++) { kosten += rest[i] === '\n' ? 45 : 1; if (kosten > max) { n = i; break; } }
      if (n < rest.length) {
        const t = rest.slice(0, n), g = Math.max(t.lastIndexOf('\n'), t.lastIndexOf('. ') + 1, t.lastIndexOf('! ') + 1, t.lastIndexOf('? ') + 1);
        n = g > n * .5 ? g : t.lastIndexOf(' ') > 0 ? t.lastIndexOf(' ') : n;
      }
      aus.push(rest.slice(0, n).trim()); rest = rest.slice(n).trim();
    }
    return aus;
  }

  /** Reine Planung ohne Zeichenfläche, damit sie sich testen lässt. */
  function plane({ bilder, zitate, tageListe, notizen = {}, stempel: st = {}, titel = '', leute = '', nurAuswahl = false }) {
    const seiten = [];
    const wahl = nurAuswahl ? bilder.filter(b => b.stern || b.text || b.auftrag) : bilder;
    const sterne = wahl.filter(b => b.stern);
    const titelbild = sterne.find(b => verh(b) < 1.2) || sterne[0] || wahl.find(b => b.auftrag.startsWith('station:')) || wahl.find(b => verh(b) < 1) || wahl[0] || null;
    const inhalt = d => wahl.some(b => b.tag === d.tag) || zitate.some(z => z.tag === d.tag) || notizen[d.tag];

    const gruppen = [];
    for (const d of tageListe) {
      const g = gruppen[gruppen.length - 1];
      if (g && g.ort === d.ort) g.tage.push(d); else gruppen.push({ ort: d.ort, tage: [d] });
    }
    const voll = gruppen.filter(g => g.tage.some(inhalt) || st[g.ort]);
    const daten = tageListe.filter(d => d.datum).map(d => d.datum);
    seiten.push({ art: 'titel', bild: titelbild, titel, leute, von: daten[0] || '', bis: daten[daten.length - 1] || '' });
    if (voll.length > 1) seiten.push({
      art: 'weg',
      orte: gruppen.map(g => ({ ort: g.ort, von: g.tage[0].datum, bis: g.tage[g.tage.length - 1].datum, n: wahl.filter(b => g.tage.some(d => d.tag === b.tag)).length })),
      zahlen: { bilder: wahl.length, tage: daten.length, orte: new Set(gruppen.map(g => g.ort)).size, stempel: Object.keys(st).length, zitate: zitate.length + wahl.filter(b => b.text).length }
    });

    for (const g of voll) {
      const eigene = wahl.filter(b => g.tage.some(d => d.tag === b.tag));
      const pose = eigene.find(b => b.auftrag === 'station:' + g.ort);
      const held = pose || eigene.find(b => b.stern && !b.text) || (eigene.length > 2 && eigene.find(b => !b.text && verh(b) > .6)) || null;
      seiten.push({ art: 'kapitel', ort: g.ort, von: g.tage[0].datum, bis: g.tage[g.tage.length - 1].datum, bild: held, stempel: st[g.ort] || '' });
      for (const d of g.tage) {
        if (!inhalt(d)) continue;
        const text = String(notizen[d.tag] || '');
        const worte = zitate.filter(z => z.tag === d.tag);
        const rest = eigene.filter(b => b.tag === d.tag && b !== held);
        const gross = rest.filter(b => b.stern || b.text.length > 60);
        const normal = rest.filter(b => !gross.includes(b));
        const texte = stuecke(text), laenge = text.length + (text.match(/\n/g) || []).length * 40;
        const platz = texte.length > 1 ? 0 : Math.max(0, 5 - Math.ceil(laenge / 300) - worte.slice(0, 2).length);
        const erste = normal.slice(0, normal.length - platz === 1 && platz > 2 ? platz - 1 : platz);
        if (text || worte.length || erste.length) seiten.push({ art: 'tag', kopf: d, text: texte[0] || '', worte: worte.slice(0, 2), bilder: erste });
        texte.slice(1).forEach(t => seiten.push({ art: 'tag', weiter: d, text: t, worte: [], bilder: [] }));
        const uebrig = normal.slice(erste.length);
        if (uebrig.length) {
          const proSeite = uebrig.length > 15 ? 8 : 5, n = Math.ceil(uebrig.length / proSeite);
          for (let i = 0, p = 0; i < n; i++) {
            const k = Math.ceil((uebrig.length - p) / (n - i)), kopf = !i && !(text || worte.length || erste.length);
            seiten.push({ art: 'tag', [kopf ? 'kopf' : 'weiter']: d, text: '', worte: [], bilder: uebrig.slice(p, p + k) });
            p += k;
          }
        }
        for (let i = 2; i < worte.length; i += 4) seiten.push({ art: 'worte', weiter: d, worte: worte.slice(i, i + 4) });
        gross.forEach((b, i) => seiten.push({ art: 'gross', bild: b, tag: d }));
      }
    }

    const posen = ORTE.map(o => wahl.find(b => b.auftrag === 'station:' + o.id)).filter(Boolean);
    if (posen.length > 1) seiten.push({ art: 'pose', bilder: posen });
    const best = (sterne.length >= 3 ? sterne : wahl.filter(b => b.text || /^(zwei|station):/.test(b.auftrag))).slice();
    if (best.length >= 3) {
      const n = Math.min(9, best.length), w = [];
      for (let i = 0; i < n; i++) w.push(best[Math.floor(i * best.length / n)]);
      seiten.push({ art: 'best', bilder: w });
    }
    if (Object.keys(st).length) seiten.push({ art: 'stempel', stempel: st });
    if (seiten.length > 1) seiten.push({ art: 'ende', leute, n: wahl.length, tage: daten.length });
    return seiten;
  }

  /** Ordnet Bilder in Zeilen an, sodass ein Feld möglichst ohne Beschnitt gefüllt wird. */
  function zeilen(v, breite, hoehe, luecke) {
    const n = v.length;
    if (!n) return [];
    let best = null;
    for (let m = 0; m < 1 << (n - 1); m++) {
      const z = [[0]];
      for (let i = 1; i < n; i++) if (m >> (i - 1) & 1) z.push([i]); else z[z.length - 1].push(i);
      if (z.some(r => r.length > 4)) continue;
      const hs = z.map(r => (breite - luecke * (r.length - 1)) / r.reduce((s, i) => s + v[i], 0));
      const frei = hoehe - luecke * (z.length - 1), summe = hs.reduce((a, b) => a + b, 0);
      const f = frei / summe;
      let note = Math.abs(Math.log(f));
      const hm = Math.max(...hs), hn = Math.min(...hs);
      note += Math.max(0, Math.log(hm / hn) - .7) * .35;
      if (hn * f < 210) note += .6;
      if (!best || note < best.note) best = { note, z, hs, f };
    }
    // Höchstens ein Viertel beschneiden, sonst lieber Papier zeigen.
    const f = Math.min(1.34, Math.max(.74, best.f));
    let y = 0;
    const eng = Math.min(1, (hoehe - luecke * (best.z.length - 1)) / best.hs.reduce((a, b) => a + b * f, 0));
    return best.z.map((r, k) => {
      const h = best.hs[k] * f * eng, sv = r.reduce((s, i) => s + v[i], 0), b = breite - luecke * (r.length - 1);
      let x = 0;
      const felder = r.map(i => { const w = b * v[i] / sv, q = { i, x, y, b: w, h }; x += w + luecke; return q; });
      y += h + luecke;
      return felder;
    });
  }

  /* Zeichnen */

  const TITEL = 'Fraunces,Georgia,serif', LAUF = 'DM,system-ui,Roboto,sans-serif';
  const bildCache = new Map();
  function svgBild(svg) {
    if (!bildCache.has(svg)) bildCache.set(svg, (async () => {
      const i = new Image();
      i.src = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
      await i.decode();
      return i;
    })());
    return bildCache.get(svg);
  }
  const STIL = '.l{fill:none;stroke:#241f1b;stroke-width:2.3;stroke-linecap:round;stroke-linejoin:round}.a{fill:#103f40}.b{fill:#b7472c}.c{fill:#e2a93a}.d{fill:#6f9a7c}.e{fill:#fffdf7}.g{fill:#e3a08c}.k{fill:#241f1b;stroke:none}.l .rot{stroke:#b7472c;stroke-width:3}.l .hell{stroke:#fffdf7}.papierk{fill:#fffdf7}';
  const motivBild = (id, farbe) => svgBild('<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600" viewBox="-3 -3 108 108"><style>' +
    (farbe ? '.l{fill:none;stroke:' + farbe + ';stroke-width:2.3;stroke-linecap:round;stroke-linejoin:round}.k{fill:' + farbe + ';stroke:none}.papierk{fill:none}' : STIL) + '</style>' + bild(id, !!farbe) + '</svg>');
  const stempelBild = (o, datum, farbe) => svgBild('<svg xmlns="http://www.w3.org/2000/svg" width="800" height="800" viewBox="0 0 200 200" color="' + farbe + '"><style>.l{fill:none;stroke:currentColor;stroke-width:2.5;stroke-linecap:round;stroke-linejoin:round}.k{fill:currentColor;stroke:none}.papierk{fill:none}</style>' + stempel(o, datum, { roh: true }).replace('<svg ', '<svg width="200" height="200" ') + '</svg>');

  function umbruch(x, text, breite) {
    const aus = [];
    for (const absatz of String(text).split('\n')) {
      let z = '';
      for (let w of absatz.split(/\s+/)) {
        while (x.measureText(w).width > breite && w.length > 1) {
          let n = w.length;
          while (n > 1 && x.measureText(w.slice(0, n)).width > breite) n--;
          if (z) { aus.push(z); z = ''; }
          aus.push(w.slice(0, n)); w = w.slice(n);
        }
        const p = z ? z + ' ' + w : w;
        if (x.measureText(p).width > breite && z) { aus.push(z); z = w; } else z = p;
      }
      aus.push(z);
    }
    return aus;
  }
  const schrift = (x, px, art = LAUF, dick = 400) => { x.font = dick + ' ' + px + 'px ' + art; };
  function zeile(x, text, px, art, breite, kleinst = 24) {
    schrift(x, px, art);
    while (px > kleinst && x.measureText(text).width > breite) schrift(x, px -= 2, art);
    return px;
  }
  function absatz(x, text, bx, by, breite, px, hoch, { art = LAUF, farbe = FARBE.kohle, max = 99 } = {}) {
    schrift(x, px, art); x.fillStyle = farbe;
    let z = umbruch(x, text, breite);
    if (z.length > max) { z = z.slice(0, max); let e = z[max - 1]; while (e && x.measureText(e + ' …').width > breite) e = e.slice(0, -1); z[max - 1] = e.trimEnd() + ' …'; }
    z.forEach((t, i) => x.fillText(t, bx, by + i * hoch));
    return by + z.length * hoch;
  }
  async function foto(x, b, bx, by, bw, bh) {
    x.fillStyle = FARBE.sand; x.fillRect(bx, by, bw, bh);
    const blob = b && (await lager.gross(b.id).catch(() => null) || b.klein);
    if (!blob) return;
    const u = URL.createObjectURL(blob);
    try {
      const i = new Image(); i.src = u; await i.decode();
      const f = Math.max(bw / i.naturalWidth, bh / i.naturalHeight), w = bw / f, h = bh / f;
      x.imageSmoothingQuality = 'high';
      x.drawImage(i, (i.naturalWidth - w) / 2, (i.naturalHeight - h) * .42, w, h, bx, by, bw, bh);
    } catch { /* defektes Bild bleibt als Fläche */ } finally { URL.revokeObjectURL(u); }
  }
  const spanne = (a, b) => {
    if (!a) return '';
    const f = (iso, o) => new Date(iso + 'T12:00Z').toLocaleDateString('de-AT', { ...o, timeZone: 'UTC' });
    if (a === b) return f(a, { day: 'numeric', month: 'long', year: 'numeric' });
    if (a.slice(0, 7) === b.slice(0, 7)) return +a.slice(8) + '. bis ' + f(b, { day: 'numeric', month: 'long', year: 'numeric' });
    const jahr = a.slice(0, 4) !== b.slice(0, 4);
    return f(a, { day: 'numeric', month: 'long', ...(jahr ? { year: 'numeric' } : {}) }) + ' bis ' + f(b, { day: 'numeric', month: 'long', year: 'numeric' });
  };
  const bildtext = b => {
    if (b.text) return { t: '„' + b.text + '“', w: b.wer };
    const a = b.auftrag && !b.auftrag.startsWith('station:') && aufgabe(b.auftrag);
    return a ? { t: a.titel, w: '' } : null;
  };

  async function bilderFeld(x, bilder, bx, by, bw, bh) {
    const luecke = 18, texte = bilder.map(bildtext), v = bilder.map(b => Math.min(2.4, Math.max(.5, verh(b))));
    const hoehen = (r, felder) => Math.max(0, ...felder.map(f => {
      const t = texte[f.i];
      if (!t) return 0;
      schrift(x, 29);
      return Math.min(5, umbruch(x, t.t + (t.w ? ' ' + t.w : ''), f.b).length) * 38 + 24;
    }));
    let plan = zeilen(v, bw, bh, luecke), extra = plan.map((f, r) => hoehen(r, f));
    const summe = extra.reduce((a, b) => a + b, 0);
    if (summe) { plan = zeilen(v, bw, bh - summe, luecke); extra = plan.map((f, r) => hoehen(r, f)); }
    let schub = 0;
    for (let r = 0; r < plan.length; r++) {
      for (const f of plan[r]) {
        await foto(x, bilder[f.i], bx + f.x, by + f.y + schub, f.b, f.h);
        const t = texte[f.i];
        if (t) absatz(x, t.t + (t.w ? ' ' + t.w : ''), bx + f.x, by + f.y + schub + f.h + 38, f.b, 29, 38, { farbe: FARBE.leise, max: 5 });
      }
      schub += extra[r];
    }
  }

  function zitatBlock(x, text, wer, bx, by, breite, px, farbe = FARBE.petrol, strich = FARBE.gelb) {
    schrift(x, px, TITEL);
    const n = umbruch(x, '„' + text + '“', breite - 40).length, h = n * px * 1.3 + (wer ? 46 : 0);
    x.fillStyle = strich; x.fillRect(bx, by, 7, h - px * .12);
    let y = absatz(x, '„' + text + '“', bx + 40, by + px * .92, breite - 40, px, px * 1.3, { art: TITEL, farbe });
    if (wer) { schrift(x, 32); x.fillStyle = farbe === FARBE.petrol ? FARBE.leise : farbe; x.fillText(wer, bx + 40, y - px * .92 + 34); }
    return by + h;
  }

  async function zeichne(x, s, nr) {
    const { b: B, h: H, r: R } = S;
    x.textAlign = 'left'; x.textBaseline = 'alphabetic';
    x.fillStyle = FARBE.papier; x.fillRect(0, 0, B, H);
    const fuss = (text, farbe = FARBE.leise) => {
      schrift(x, 26); x.fillStyle = farbe; x.fillText(text, R, H - 56);
      x.textAlign = 'right'; x.fillText(String(nr), B - R, H - 56); x.textAlign = 'left';
    };

    if (s.art === 'titel') {
      x.fillStyle = FARBE.petrol; x.fillRect(0, 0, B, H);
      if (s.bild) await foto(x, s.bild, 0, 0, B, 1180);
      else { x.fillStyle = FARBE.sand; x.fillRect(0, 0, B, 1180); x.drawImage(await motivBild('bucht'), B / 2 - 400, 190, 800, 800); }
      x.drawImage(await motivBild('lotus', FARBE.gelb), B - R - 150, 1245, 150, 150);
      schrift(x, 108, TITEL);
      let px = 108, z;
      while ((z = umbruch(x, s.titel, B - 2 * R - 190)).length > 3 || z.some(t => x.measureText(t).width > B - 2 * R - 190)) { px -= 4; schrift(x, px, TITEL); if (px < 50) break; }
      x.fillStyle = FARBE.hell;
      z.forEach((t, i) => x.fillText(t, R, 1180 + 135 + i * px * 1.08));
      schrift(x, 34); x.fillStyle = '#d9e4dd';
      if (s.leute) x.fillText(s.leute, R, H - 138);
      if (s.von) x.fillText(spanne(s.von, s.bis), R, H - 88);
      return;
    }

    if (s.art === 'weg') {
      schrift(x, 96, TITEL); x.fillStyle = FARBE.petrol; x.fillText('Unser Weg', R, 190);
      const lon = { hanoi: 105.85, lanha: 107.08, cantho: 105.78, saigon: 106.7, muine: 108.2, siemreap: 103.86, luang: 102.14 };
      const oben = 330, unten = 1390, n = s.orte.length;
      const p = s.orte.map((o, i) => ({ ...o, x: 250 + (lon[o.ort] - 102.1) / 6.1 * 560, y: oben + (unten - oben) * (n > 1 ? i / (n - 1) : 0) }));
      x.strokeStyle = FARBE.rot; x.lineWidth = 6; x.lineCap = 'round'; x.setLineDash([2, 18]);
      x.beginPath(); x.moveTo(p[0].x, p[0].y);
      for (let i = 1; i < n; i++) { const m = (p[i - 1].y + p[i].y) / 2; x.bezierCurveTo(p[i - 1].x, m, p[i].x, m, p[i].x, p[i].y); }
      x.stroke(); x.setLineDash([]);
      for (const o of p) {
        x.fillStyle = FARBE.papier; x.beginPath(); x.arc(o.x, o.y, 78, 0, 7); x.fill();
        x.drawImage(await motivBild(ortVon(o.ort).motiv), o.x - 66, o.y - 66, 132, 132);
        const links = o.x > 640;
        x.textAlign = links ? 'right' : 'left';
        const tx = links ? o.x - 100 : o.x + 100;
        schrift(x, 48, TITEL); x.fillStyle = FARBE.petrol; x.fillText(ortVon(o.ort).name, tx, o.y - 2);
        schrift(x, 27); x.fillStyle = FARBE.leise;
        x.fillText([o.von && (o.von === o.bis ? datumKurz(o.von).slice(0, 6) : datumKurz(o.von).slice(0, 6) + ' bis ' + datumKurz(o.bis).slice(0, 6)), o.n && (o.n === 1 ? '1 Bild' : o.n + ' Bilder')].filter(Boolean).join(', '), tx, o.y + 40);
        x.textAlign = 'left';
      }
      const z = s.zahlen, w = [[z.tage, 'Tage'], [z.orte, 'Orte'], [z.bilder, 'Bilder'], [z.zitate, 'Zitate'], [z.stempel, 'Stempel']].filter(q => q[0]), sp = (B - 2 * R) / w.length;
      w.forEach(([a, t], i) => {
        schrift(x, 72, TITEL); x.fillStyle = FARBE.rot; x.fillText(String(a), R + i * sp, 1580);
        schrift(x, 28); x.fillStyle = FARBE.leise; x.fillText(a === 1 ? { Tage: 'Tag', Orte: 'Ort', Bilder: 'Bild', Zitate: 'Zitat' }[t] || t : t, R + i * sp, 1622);
      });
      return;
    }

    if (s.art === 'kapitel') {
      const o = ortVon(s.ort), oben = 560;
      x.fillStyle = INK[s.ort]; x.fillRect(0, 0, B, s.bild ? oben : H);
      x.fillStyle = FARBE.hell;
      zeile(x, o.name, 138, TITEL, s.stempel ? 640 : B - 2 * R);
      x.fillText(o.name, R - 4, 320);
      schrift(x, 34); x.globalAlpha = .86;
      x.fillText(o.lokal === o.name.toUpperCase() ? o.land : o.lokal + ', ' + o.land, R, 386);
      if (s.von) x.fillText(spanne(s.von, s.bis), R, 438);
      x.globalAlpha = 1;
      if (s.stempel) { x.save(); x.translate(B - R - 150, 290); x.rotate(.13); x.drawImage(await stempelBild(o, s.stempel, FARBE.hell), -185, -185, 370, 370); x.restore(); }
      if (s.bild) {
        const t = bildtext(s.bild), unten = t ? 210 : 0;
        await foto(x, s.bild, 0, oben, B, H - oben - unten);
        if (t) { x.fillStyle = FARBE.papier; x.fillRect(0, H - unten, B, unten); absatz(x, t.t + (t.w ? ' ' + t.w : ''), R, H - unten + 72, B - 2 * R, 36, 48, { art: TITEL, farbe: FARBE.petrol, max: 3 }); }
      } else x.drawImage(await motivBild(o.motiv, FARBE.hell), B / 2 - 330, 730, 660, 660);
      return;
    }

    if (s.art === 'tag') {
      let y = R + 10;
      const d = s.kopf || s.weiter;
      if (s.kopf) {
        schrift(x, 32); x.fillStyle = FARBE.leise; x.fillText(d.datum ? datumLang(d.datum) : ortVon(d.ort).lokal, R, y + 26);
        schrift(x, 62, TITEL); x.fillStyle = FARBE.petrol;
        y = absatz(x, d.titel || ortVon(d.ort).name, R, y + 106, B - 2 * R, 68, 76, { art: TITEL, farbe: FARBE.petrol, max: 2 }) - 10;
        if (d.programm && d.programm.length) y = absatz(x, d.programm.join(', '), R, y + 18, B - 2 * R - 40, 30, 42, { farbe: FARBE.leise, max: 2 }) - 6;
      }
      if (s.text) y = absatz(x, s.text, R, y + 30, B - 2 * R - 40, 34, 50) - 4;
      for (const z of s.worte) y = zitatBlock(x, z.text, z.wer, R, y + 22, B - 2 * R, z.text.length > 180 ? 38 : 48) + 10;
      if (s.kopf) y += 22;
      if (s.bilder.length) await bilderFeld(x, s.bilder, R, y, B - 2 * R, H - y - 130);
      else if (y < 800) x.drawImage(await motivBild(ortVon(d.ort).motiv), B / 2 - 190, 1000, 380, 380);
      fuss(ortVon(d.ort).name);
      return;
    }

    if (s.art === 'worte') {
      let y = 190;
      for (const z of s.worte) y = zitatBlock(x, z.text, z.wer, R, y, B - 2 * R, 46) + 80;
      fuss(ortVon(s.weiter.ort).name);
      return;
    }

    if (s.art === 'gross') {
      const t = s.bild.text ? bildtext(s.bild) : null, v = verh(s.bild);
      if (!t && v < .95) { await foto(x, s.bild, 0, 0, B, H); return; }
      const grenze = t ? (s.bild.text.length > 160 ? 1060 : 1240) : 1500;
      const h = Math.min(grenze, Math.max(760, B / v));
      let px = 64, zh = 0;
      if (t) {
        const hoch = () => { schrift(x, px, TITEL); return umbruch(x, t.t, B - 2 * R - 40).length * px * 1.3 + (t.w ? 46 : 0); };
        while (hoch() > H - h - 250 && px > 30) px -= 2;
        zh = hoch() + 74;
      }
      const luft = (H - 110 - h - zh) / 2, oben = luft > 90 ? luft : 0;
      await foto(x, s.bild, 0, oben, B, h);
      if (t) zitatBlock(x, s.bild.text, s.bild.wer, R, oben + h + 74, B - 2 * R, px);
      fuss(s.tag.datum ? datumLang(s.tag.datum) + ', ' + ortVon(s.tag.ort).name : ortVon(s.tag.ort).name);
      return;
    }

    if (s.art === 'pose' || s.art === 'best') {
      const pose = s.art === 'pose';
      x.fillStyle = FARBE.sand; x.fillRect(0, 0, B, H);
      schrift(x, 84, TITEL); x.fillStyle = FARBE.petrol;
      x.fillText(pose ? ['', '', 'Zwei', 'Drei', 'Vier', 'Fünf', 'Sechs', 'Sieben'][s.bilder.length] + ' Orte, eine Pose' : 'Eure Höhepunkte', R, 200);
      const bw = B - 2 * R;
      if (pose) {
        const n = s.bilder.length, sp = n < 3 ? n : n < 5 ? 2 : 3, rz = Math.ceil(n / sp), g = 22, oben = 280, h = Math.min(640, (H - oben - 130) / rz - 60);
        for (let i = 0; i < n; i++) {
          const r = Math.floor(i / sp), inR = r === rz - 1 ? n - r * sp : sp, w = (bw - g * (sp - 1)) / sp, bx = R + (i % sp) * (w + g) + (bw - inR * w - (inR - 1) * g) / 2, by = oben + r * (h + 70);
          await foto(x, s.bilder[i], bx, by, w, h);
          schrift(x, 28); x.fillStyle = FARBE.kohle; x.fillText(ortVon(s.bilder[i].auftrag.slice(8)).name, bx, by + h + 40);
        }
      } else {
        const plan = zeilen(s.bilder.map(b => Math.min(2.4, Math.max(.5, verh(b)))), bw, H - 280 - 130, 18);
        for (const r of plan) for (const f of r) await foto(x, s.bilder[f.i], R + f.x, 280 + f.y, f.b, f.h);
      }
      return;
    }

    if (s.art === 'stempel') {
      schrift(x, 84, TITEL); x.fillStyle = FARBE.petrol; x.fillText('Gestempelt', R, 200);
      const da = ORTE.filter(o => s.stempel[o.id]), wenig = da.length < 5, g = wenig ? 500 : 410;
      const platz = wenig ? [[390, 530], [850, 800], [390, 1090], [860, 1370]] : [[320, 450], [880, 470], [590, 780], [300, 1080], [940, 1030], [600, 1400], [980, 1440]];
      for (const [i, o] of da.entries()) {
        x.save(); x.translate(...platz[i]); x.rotate([-9, 7, -5, 8, -11, 5, -7][i] * Math.PI / 180);
        x.drawImage(await stempelBild(o, s.stempel[o.id], INK[o.id]), -g / 2, -g / 2, g, g); x.restore();
      }
      return;
    }

    if (s.art === 'ende') {
      x.fillStyle = FARBE.petrol; x.fillRect(0, 0, B, H);
      x.drawImage(await motivBild('lotus', FARBE.gelb), B / 2 - 190, 470, 380, 380);
      x.textAlign = 'center'; x.fillStyle = FARBE.hell;
      schrift(x, 76, TITEL); x.fillText('Bis zur nächsten Reise', B / 2, 1010);
      schrift(x, 34); x.fillStyle = '#d9e4dd';
      if (s.leute) x.fillText(s.leute, B / 2, 1086);
      x.textAlign = 'left';
    }
  }

  /* ---------- PDF aus Seitenbildern ---------- */

  async function pdf(jpegs, masse, titel) {
    const enc = new TextEncoder(), teile = [], orte = [0];
    let p = 0;
    const leg = t => { const u = typeof t === 'string' ? enc.encode(t) : t; teile.push(u); p += u.length ?? u.size; };
    const obj = (nr, t) => { orte[nr] = p; leg(nr + ' 0 obj\n' + t + '\nendobj\n'); };
    const hex = [...titel].map(c => { const u = c.codePointAt(0); return u > 65535 ? '' : u.toString(16).padStart(4, '0'); }).join('');
    leg('%PDF-1.4\n'); leg(new Uint8Array([37, 226, 227, 207, 211, 10]));
    const n = jpegs.length;
    obj(1, '<</Type/Catalog/Pages 2 0 R>>');
    obj(2, '<</Type/Pages/Count ' + n + '/Kids[' + jpegs.map((_, i) => (4 + i * 3) + ' 0 R').join(' ') + ']>>');
    obj(3, '<</Title<FEFF' + hex + '>/Producer(Lotus)>>');
    jpegs.forEach((j, i) => {
      const a = 4 + i * 3, inhalt = 'q 595.28 0 0 841.89 0 0 cm /I Do Q';
      obj(a, '<</Type/Page/Parent 2 0 R/MediaBox[0 0 595.28 841.89]/Resources<</XObject<</I ' + (a + 2) + ' 0 R>>>>/Contents ' + (a + 1) + ' 0 R>>');
      obj(a + 1, '<</Length ' + inhalt.length + '>>\nstream\n' + inhalt + '\nendstream');
      orte[a + 2] = p;
      leg((a + 2) + ' 0 obj\n<</Type/XObject/Subtype/Image/Width ' + masse[0] + '/Height ' + masse[1] + '/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ' + j.size + '>>\nstream\n');
      teile.push(j); p += j.size;
      leg('\nendstream\nendobj\n');
    });
    const start = p, m = orte.length;
    leg('xref\n0 ' + m + '\n0000000000 65535 f \n' + orte.slice(1).map(o => String(o).padStart(10, '0') + ' 00000 n \n').join('') + 'trailer\n<</Size ' + m + '/Root 1 0 R/Info 3 0 R>>\nstartxref\n' + start + '\n%%EOF');
    return new Blob(teile, { type: 'application/pdf' });
  }

  const schriften = () => Promise.all(['400 40px Fraunces', '400 30px DM', '700 30px DM'].map(f => document.fonts.load(f, 'Hạ Long äöü').catch(() => {})));
  function material() {
    const t = reise(), liste = tage(lager.bilder, lager.zitate), notizen = {};
    for (const d of liste) { const n = notiz(d); if (n) notizen[d.tag] = n; }
    return {
      bilder: lager.bilder, zitate: lager.zitate, tageListe: t ? liste : liste.filter(d => lager.bilder.some(b => b.tag === d.tag) || lager.zitate.some(z => z.tag === d.tag) || notizen[d.tag]),
      notizen, stempel: alleStempel(),
      titel: store.get('buchTitel', '') || 'Vietnam, Kambodscha und Laos', leute: hatNamen() ? namen().join(' und ') : '', nurAuswahl: store.get('buchAuswahl', false)
    };
  }
  async function seitenBild(s, nr, breite, guete = .88) {
    const c = document.createElement('canvas'), f = breite / S.b;
    c.width = Math.round(breite); c.height = Math.round(S.h * f);
    const x = c.getContext('2d'); x.scale(c.width / S.b, c.height / S.h);
    await zeichne(x, s, nr);
    const b = await new Promise((ok, nein) => c.toBlob(q => q ? ok(q) : nein(new Error('leer')), 'image/jpeg', guete));
    const m = [c.width, c.height];
    c.width = c.height = 0;
    return [b, m];
  }
  async function bauePdf(seiten, titel, fortschritt = () => {}) {
    await schriften();
    const j = [];
    let m;
    for (let i = 0; i < seiten.length; i++) { fortschritt(i + 1, seiten.length); const [b, mm] = await seitenBild(seiten[i], i + 1, 1654); j.push(b); m = mm; await new Promise(r => setTimeout(r)); }
    return pdf(j, m, titel);
  }

  /* ---------- Blättern ---------- */

  class Reisebuch extends FotoBasis {
    static stil = GEMEINSAM + `
      :host{display:contents}
      .buch{width:100vw;height:100dvh;background:#2b2621;color:#fff}
      .buch[open]{display:flex;flex-direction:column}
      .leiste{display:flex;align-items:center;gap:8px;padding:calc(8px + env(safe-area-inset-top)) 10px 8px 16px}
      .leiste b{flex:1;font:400 22px/1.2 var(--titel)}
      .leiste button{min-width:48px;min-height:48px;padding:0 12px;display:grid;place-items:center;font-weight:700}
      .leiste svg{width:24px;height:24px}
      .band{flex:1;min-height:0;display:flex;overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:none;outline:none}
      .band::-webkit-scrollbar{display:none}
      .blattplatz{flex:0 0 100vw;display:grid;place-items:center;scroll-snap-align:center;scroll-snap-stop:always;padding:4px 12px}
      .blattplatz canvas{display:block;background:#fbfaf6;box-shadow:0 6px 26px rgba(0,0,0,.45);width:min(calc(100vw - 24px),calc((100dvh - 190px) / 1.4145));aspect-ratio:1240/1754}
      .unten{padding:8px 16px calc(14px + env(safe-area-inset-bottom));text-align:center}
      .unten .voll{max-width:520px;margin:8px auto 0}
      .feld{display:block;font-weight:700;margin-top:14px}.feld input{display:block;width:100%;margin-top:6px;padding:12px 14px;border:1.5px solid #b9b09e;border-radius:6px;background:#fffdf7;font:400 17px/1.4 var(--lauf);color:var(--kohle)}
      .wahl{display:flex;align-items:flex-start;gap:12px;margin-top:18px}.wahl input{flex:none;width:24px;height:24px;accent-color:var(--petrol)}
    `;
    zeige() {}
    async oeffne() {
      await lager.lade().catch(() => {});
      await schriften();
      const d = this.dialog('<div class="leiste"><b></b><button data-einst>Anpassen</button><button data-zu aria-label="Reisebuch schließen"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6 18 18M18 6 6 18"/></svg></button></div><div class="band" tabindex="0"></div><div class="unten"><span data-nr aria-live="polite"></span><button class="voll rot" data-pdf>Als PDF teilen oder sichern</button></div>', 'buch');
      this.d = d;
      const band = d.querySelector('.band');
      band.addEventListener('scroll', () => this.nummer(), { passive: true });
      band.addEventListener('keydown', e => { const r = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (r) { e.preventDefault(); band.scrollBy({ left: r * band.clientWidth, behavior: ruhig() ? 'auto' : 'smooth' }); } });
      d.querySelector('[data-einst]').addEventListener('click', () => this.einstellen());
      d.querySelector('[data-pdf]').addEventListener('click', () => this.ausgeben());
      d.addEventListener('close', () => { this.seher?.disconnect(); this.remove(); });
      this.setze();
      band.focus({ preventScroll: true });
    }
    setze() {
      const m = material(), band = this.d.querySelector('.band');
      this.titel = m.titel; this.seiten = plane(m);
      this.d.querySelector('.leiste b').textContent = 'Reisebuch';
      band.innerHTML = this.seiten.map((_, i) => '<div class="blattplatz" data-i="' + i + '"><canvas role="img" aria-label="Seite ' + (i + 1) + '"></canvas></div>').join('');
      this.seher?.disconnect();
      const b = Math.min(1240, Math.round(band.clientWidth * Math.min(2.5, devicePixelRatio || 1)));
      let kette = Promise.resolve();
      this.seher = new IntersectionObserver(es => es.forEach(e => {
        const c = e.target.firstElementChild, i = +e.target.dataset.i;
        if (!e.isIntersecting) { if (c.dataset.da) { delete c.dataset.da; c.width = c.height = 1; } return; }
        if (c.dataset.da) return;
        c.dataset.da = '1';
        kette = kette.then(async () => {
          if (!c.dataset.da || !c.isConnected) return;
          c.width = b; c.height = Math.round(b * S.h / S.b);
          const x = c.getContext('2d'); x.scale(c.width / S.b, c.height / S.h);
          await zeichne(x, this.seiten[i], i + 1);
        }).catch(() => {});
      }), { root: band, rootMargin: '0px 120% 0px 120%' });
      [...band.children].forEach(k => this.seher.observe(k));
      band.scrollLeft = 0;
      this.nummer();
    }
    nummer() {
      const band = this.d.querySelector('.band');
      this.i = Math.round(band.scrollLeft / Math.max(1, band.clientWidth));
      this.d.querySelector('[data-nr]').textContent = 'Seite ' + (this.i + 1) + ' von ' + this.seiten.length;
    }
    einstellen() {
      const d = this.dialog('<h3>Reisebuch anpassen</h3><label class="feld">Titel<input type="text" maxlength="60"></label><label class="wahl"><input type="checkbox"><span>Nur ausgewählte Fotos: Höhepunkte, gelöste Aufgaben und Fotos mit Text</span></label><button class="voll" data-ok>Übernehmen</button>');
      const t = d.querySelector('input[type=text]'), w = d.querySelector('[type=checkbox]');
      t.value = this.titel; w.checked = store.get('buchAuswahl', false);
      d.querySelector('[data-ok]').addEventListener('click', () => { store.set('buchTitel', t.value.trim()); store.set('buchAuswahl', w.checked); d.close(); this.setze(); });
    }
    ausgeben() {
      const d = this.dialog('<h3>Reisebuch weitergeben</h3><p>' + this.seiten.length + ' Seiten im Format A4. Das PDF lässt sich verschicken, ausdrucken oder als Fotobuch binden lassen.</p><button class="voll rot" data-a="teilen">PDF teilen</button><button class="leer" data-a="sichern" style="margin-top:10px">PDF am Handy sichern</button><button class="text" data-a="seite">Nur diese Seite als Bild teilen</button>');
      d.querySelectorAll('[data-a]').forEach(b => b.addEventListener('click', async () => {
        const a = b.dataset.a, i = this.i;
        d.close();
        const l = this.dialog('<h3>' + (a === 'seite' ? 'Seite wird vorbereitet' : 'PDF wird erstellt') + '</h3><p class="lauf" aria-live="polite">Einen Moment, bitte.</p><progress max="' + this.seiten.length + '" value="0"></progress>');
        l.addEventListener('cancel', e => e.preventDefault());
        try {
          let wie;
          if (a === 'seite') { await schriften(); const [j] = await seitenBild(this.seiten[i], i + 1, 1654, .92); l.close(); wie = await datei(j, 'Reisebuch-Seite-' + (i + 1) + '.jpg', 'teilen'); }
          else {
            const blob = await bauePdf(this.seiten, this.titel, (k, n) => { l.querySelector('.lauf').textContent = 'Seite ' + k + ' von ' + n; l.querySelector('progress').value = k; });
            l.close();
            wie = await datei(blob, 'Unser-Reisebuch.pdf', a);
          }
          if (wie === 'gesichert') sage(this, a === 'seite' ? 'Die Seite ist gespeichert.' : 'Das PDF liegt bei den Downloads.');
        } catch (e) { l.close(); sage(this, e.code === 'androidVersion' ? e.message : 'Das hat nicht geklappt. Bitte Speicherplatz prüfen und noch einmal versuchen.'); }
      }));
    }
  }

  function zeigeBuch() {
    const e = document.createElement('reise-buch');
    document.body.append(e);
    return e.oeffne();
  }

  /* ---------- Anmelden ---------- */

  for (const [name, klasse] of [['reise-foto-heute', FotoHeute], ['reise-foto-einladung', Einladung], ['reise-fotopass', Fotopass], ['reise-buch', Reisebuch]])
    if (!customElements.get(name)) customElements.define(name, klasse);

  let gast = null;
  const einladen = sofort => gastgeber().einladen(sofort);
  /** Von der Android-Hülle nach dem Antippen einer Mitteilung. */
  window.lotusZiel = z => {
    if (z === 'buch') return zeigeBuch();
    try {
      if (z === 'treffpunkt') return go('treff'); // eslint-disable-line no-undef
      if (window.REISE_HELFER && uhr7(Date.now()).slice(11, 13) >= '18' && window.REISE_HELFER.faellig() >= 0) return go('nav:home'); // eslint-disable-line no-undef
    } catch { /* ohne Lotus */ }
    return einladen(true);
  };
  const gastgeber = () => {
    if (!gast) { gast = document.createElement('reise-foto-einladung'); document.body.append(gast); }
    return gast;
  };

  window.REISE_FOTOBUCH = { nimm, datei, inGalerie,
    daten: { liste, uebernimm, bild: async id => { await lager.lade(); return lager.gross(id); }, klein: async id => { await lager.lade(); return (lager.bilder.find(b => b.id === id) || {}).klein || null; } },
    zeigeBuch, einladen, aufgabe: async id => { await lager.lade().catch(() => {}); const b = zuAufgabe(id); return b ? gastgeber().oeffne(b.id) : gastgeber().aufgabe(id, () => { try { go('nav:home'); } catch { /* ohne Lotus */ } }); }, // eslint-disable-line no-undef
    intern: { lager, tage, reise, datei, foto, motivBild, stempelBild, absatz, umbruch, schrift, schriften, zeile, ortsbild, FARBE, TITEL },
    test: { aufgabe, tagesliste, stand, exifZeit, namensZeit, stuecke, plane, zeilen, pdf, packe, entpacke, tage, lager, bauePdf, material, zip, unzip, IDS: () => [...Object.keys(ZWEI).map(o => 'station:' + o), ...Object.entries(ZWEI).flatMap(([o, l]) => l.map((_, i) => 'zwei:' + o + ':' + i)), ...Object.entries(BLICK).flatMap(([o, l]) => l.map((_, i) => 'blick:' + o + ':' + i)), ...Object.keys(MOTIV_ORT).map(k => 'aufgabe:' + k)] } };

  if (typeof document !== 'undefined' && document.addEventListener) {
    const schau = () => setTimeout(() => { if (!document.hidden) einladen(false); }, 2500);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) schau(); });
    addEventListener('reise:privat', schau);
    setInterval(() => { if (!document.hidden) einladen(false); }, 60000);
  }
})();
