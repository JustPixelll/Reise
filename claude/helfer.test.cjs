// Prüft Zahlhilfe, Abendkarte und Treffpunkt. Läuft über test.cjs mit, nur erfundene Reisedaten.
const fs = require('node:fs'), vm = require('node:vm'), path = require('node:path'), assert = require('node:assert/strict');
const env = { setTimeout, Blob, URL, Event: class {}, CustomEvent: class {}, HTMLElement: class {}, customElements: { get() {}, define() {} }, addEventListener() {}, dispatchEvent() {}, console, crypto: {} };
env.window = env;
vm.createContext(env);
for (const f of ['../extras.js', 'module.js', 'fotobuch.js', 'geld.js', 'helfer.js', 'postkarte.js']) vm.runInContext(fs.readFileSync(path.join(__dirname, f), 'utf8'), env, { filename: f });

/* ---------- Geld ---------- */
const { zerlege, zahle, lese, STAND, SCHEIN } = env.REISE_GELD.test, { GELD, ROLLEN, trinkgeld } = env.REISE_GELD;
const summe = (teile, w) => teile.filter(t => t[0] === w).reduce((s, t) => s + t[1] * t[2], 0);
for (const w of ['VND', 'LAK']) for (let n = 0; n < 4000; n++) {
  const preis = 1 + Math.floor(Math.random() * (n % 2 ? 900000 : 9000000)), z = zahle(preis, w);
  assert.equal(summe(z.passend, w), Math.ceil(preis / 1000) * 1000);
  for (const a of z.angebote) {
    assert.ok(a.betrag > preis, w + preis);
    assert.equal(summe(a.zurueck, w), a.betrag - z.rund, w + ' ' + preis + ' ' + a.betrag);
    assert.ok(zerlege(a.betrag, GELD[w].noten).reduce((s, t) => s + t[1], 0) <= Math.max(2, Math.ceil(preis / GELD[w].noten[0])));
  }
  assert.ok(z.angebote.length || z.rund % GELD[w].noten[0] === 0, 'Angebot fehlt ' + w + preis);
}
for (let cent = 1; cent < 30000; cent += 7) {
  const z = zahle(cent, 'USD');
  assert.equal(summe(z.passend, 'USD') * 4000 + summe(z.passend, 'KHR'), z.rund);
  assert.ok(z.rund >= cent * 40 && z.rund - cent * 40 < 100);
  for (const a of z.angebote) assert.equal(summe(a.zurueck, 'USD') * 4000 + summe(a.zurueck, 'KHR'), a.betrag * 4000 - z.rund);
}
for (let riel = 100; riel < 400000; riel += 1300) for (const a of zahle(riel, 'KHR').angebote)
  assert.equal(summe(a.zurueck, 'USD') * 4000 + summe(a.zurueck, 'KHR'), a.betrag * (a.w === 'USD' ? 4000 : 1) - Math.ceil(riel / 100) * 100);
// Bekannte Fälle: 85 heißt 85.000, aus 7,50 $ und einem Zehner werden 2 $ und 2.000 Riel
assert.equal(lese('85', 'VND'), 85000); assert.equal(lese('85000', 'VND'), 85000); assert.equal(lese('50', 'LAK'), 50000); assert.equal(lese('500', 'KHR'), 500);
assert.equal(lese('7,5', 'USD'), 750); assert.equal(lese('7,05', 'USD'), 705); assert.equal(lese('', 'VND'), 0); assert.equal(lese(',', 'USD'), 0);
const zehner = zahle(750, 'USD').angebote.find(a => a.betrag === 10);
assert.deepEqual(JSON.parse(JSON.stringify(zehner.zurueck)), [['USD', 1, 2], ['KHR', 2000, 1]]);
assert.deepEqual(JSON.parse(JSON.stringify(zahle(85000, 'VND').angebote[0].zurueck)), [['VND', 10000, 1], ['VND', 5000, 1]]);
assert.deepEqual(JSON.parse(JSON.stringify(zahle(0, 'VND'))), { passend: [], angebote: [] });
assert.ok(Object.keys(GELD.VND.noten).length === Object.keys(SCHEIN.VND).length);
for (const w of ['VND', 'KHR', 'LAK', 'USD']) assert.ok(STAND.rates[w] > 0);
for (const [k, r] of Object.entries(ROLLEN)) for (const land of ['vn', 'kh', 'la']) for (let n = 1; n <= 14; n++) {
  if (!r[land]) continue;
  const b = [0, 1, 2].map(s => trinkgeld(land, k, n, s)), w = { vn: 'VND', kh: 'USD', la: 'LAK' }[land];
  assert.ok(b[0] > 0 && b[0] <= b[1] && b[1] <= b[2], k + land + n);
  for (const x of b) assert.equal(zerlege(x, GELD[w].noten).reduce((s, t) => s + t[0] * t[1], 0), x);
  const euro = b[1] / STAND.rates[w] / n;
  if (k === 'guide') assert.ok(euro > 8 && euro < 18, land + euro);
}

/* ---------- Abendkarte ---------- */
const M = env.REISE_HELFER, E = (zeit, name, text = '') => [zeit, name, text, ''];
const t = { start: '2026-03-01', days: [
  { id: 'hanoi', title: 'Ankunft', events: [E('10:00', 'Flughafen-Transfer')] },
  { id: 'hanoi', title: 'Stadt', events: [E('09:00', 'Literaturtempel'), E('08:15–09:00', 'Abholung im Hotel')] },
  { id: 'lanha', title: 'Bucht', events: [E('08:00', 'Transfer zum Hafen'), E('15:00', 'Kajak')] },
  { id: 'lanha', title: 'Insel', events: [E('09:00', 'Radtour')] },
  { id: 'siemreap', title: 'Flug', events: [E('10:30', 'Ausschiffung'), E('16:00', 'VN 123')] },
  { id: 'siemreap', title: 'Angkor', events: [E('5:00', 'Sonnenaufgang in Angkor')] },
  { id: 'luang', title: 'Nach Laos', events: [E('Nachmittag', 'Transfer')] },
  { id: 'luang', title: 'Abschied', events: [E('05:30', 'Almosengang'), E('18:00', 'VN 456')] }] };
const karten = t.days.map((_, i) => M.morgen(t, i, null)), alles = k => [...k.punkte.map(p => p[1]), ...k.tipps.map(x => x.text)].join(' ');
assert.equal(M.morgen(t, 8, null), null);
for (const k of karten) { assert.ok(k.punkte.length <= 3 && k.tipps.length <= 2); for (const [motiv] of k.punkte) assert.ok(env.REISE_MODULE.test.MOTIVE[motiv], motiv); }
assert.match(alles(karten[0]), /QR-Code der Vietnam-Anmeldung/);
assert.deepEqual([...karten[1].start], ['08:15', 'Abholung im Hotel']);
assert.match(alles(karten[1]), /Knie und Schultern/); assert.match(alles(karten[1]), /beide blau/);
assert.equal(karten[1].geld.rolle, 'guide'); assert.equal(karten[1].geld.n, 1);
assert.match(alles(karten[2]), /Koffer heute packen/); assert.match(alles(karten[2]), /Badesachen/);
assert.equal(karten[3].geld.rolle, 'crew'); assert.equal(karten[3].geld.n, 2);
assert.match(alles(karten[4]), /Letzter Abend in Vietnam/); assert.match(alles(karten[4]), /e-Arrival/); assert.match(alles(karten[4]), /Handgepäck/);
assert.equal(karten[5].start[0], '05:00'); assert.match(alles(karten[5]), /Wecker/); assert.equal(karten[5].geld.land, 'kh');
assert.match(alles(karten[6]), /Riel/); assert.match(alles(karten[6]), /Laos heute die Online-Registrierung/); assert.equal(karten[6].start, null);
assert.match(alles(karten[7]), /Almosengang/); assert.match(alles(karten[7]), /Kip/); assert.match(karten[7].geld.text, /letzter Reisetag/);
assert.match(alles(M.morgen(t, 1, { min: 12, max: 18, rain: 80 })), /Regenjacke/);

/* ---------- Treffpunkt ---------- */
const H = M.test, a = { lat: 21.0285, lon: 105.8542 };
assert.ok(Math.abs(H.strecke(a, { lat: a.lat + .001, lon: a.lon }).m - 111.2) < .5);
for (const [dLat, dLon, r] of [[1, 0, 'Norden'], [0, 1, 'Osten'], [-1, 0, 'Süden'], [0, -1, 'Westen'], [1, 1, 'Nordosten'], [-1, -1, 'Südwesten']]) assert.equal(H.richtung(H.strecke(a, { lat: a.lat + dLat * .002, lon: a.lon + dLon * .002 }).grad), r);
assert.equal(H.weite(4), '10 m'); assert.equal(H.weite(243), '240 m'); assert.equal(H.weite(1234), '1,2 km'); assert.equal(H.dauer(95), '1 Std. 35 Min.'); assert.equal(H.dauer(1), '1 Minute');
assert.equal(Math.round(H.kompass(270, 0, 0)), 90); assert.equal(Math.round(H.kompass(270, 80, 0)), 90); assert.equal(Math.round(H.kompass(0, 80, 0)) % 360, 0);

/* ---------- Postkarte und Himmel ---------- */
for (const o of env.REISE_MODULE.orte) {
  assert.ok(env.REISE_POSTKARTE.TEXTE[o].length >= 3 && env.REISE_POSTKARTE.TEXTE[o].every(x => x.length <= 120));
  assert.ok(M.MOND.zeiten[o]); assert.equal(env.REISE_FOTOBUCH.test.aufgabe('himmel:' + o).titel, 'Mond an Heiligabend');
}
console.log('OK · Zahlhilfe, Trinkgeld, Abendkarte, Treffpunkt, Postkarte');
