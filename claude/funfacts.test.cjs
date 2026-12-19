// Prüft Texte, Bilder und Reihenfolge der Fun Facts. Läuft über test.cjs mit, oder einzeln mit Node 20+.
const fs = require('node:fs'), vm = require('node:vm'), path = require('node:path'), assert = require('node:assert/strict');
const lies = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const env = { HTMLElement: class {}, customElements: { get() {}, define() {} }, addEventListener() {}, dispatchEvent() {}, Event: class {}, CustomEvent: class {}, console };
env.window = env;
vm.createContext(env);
for (const f of ['guide.js', 'extras.js', 'claude/module.js', 'claude/funfacts-texte.js', 'claude/funfacts.js']) vm.runInContext(lies(f), env, { filename: f });

const T = env.REISE_FUNFACTS_TEST, motive = env.REISE_MODULE.test.MOTIVE;
const alle = T.karten();
assert.equal(new Set(alle.map(k => k.id)).size, alle.length, 'ids eindeutig');
assert.ok(env.REISE_FUNFACTS.length >= 40);
for (const f of env.REISE_FUNFACTS) {
  assert.ok(T.LAND[f.land] && f.titel && f.text, f.id);
  assert.ok(!f.ort || T.ORT[f.ort]?.[1] === f.land, f.id + ' Ort passt zum Land');
  assert.ok(!f.bild || T.ORT[f.bild], f.id + ' Bild');
  assert.ok(f.zahl || f.motiv || f.bild || f.ort, f.id + ' braucht etwas zum Anschauen');
  assert.ok(f.titel.length <= 50 && f.text.length <= 230, f.id + ' ist zu lang für eine Karte');
  assert.ok(!f.quelle || /^https:\/\//.test(f.quelle), f.id + ' Quelle');
}
for (const k of alle) assert.ok(k.text && (!k.motiv || motive[k.motiv]), k.id + ' Motiv');
for (const id of Object.keys(T.ORT)) assert.equal(alle.filter(k => k.id.startsWith('g-' + id)).length, env.GUIDE[id].facts.length);
for (let n = 0; n < 200; n++) {
  const r = T.ordne(alle, 'la');
  assert.equal(new Set(r.map(k => k.id)).size, alle.length, 'keine Karte geht verloren');
  assert.equal(r[0].land, 'la');
  const wechsel = r.filter((k, i) => i && k.land !== r[i - 1].land).length;
  assert.ok(wechsel <= alle.length / 5, 'zu viele Länderwechsel für die Musik: ' + wechsel);
}
for (const land of Object.keys(T.LAND)) for (const p of T.PHRASEN[land]) assert.ok(p.every(([s, d]) => Number.isInteger(s) && d > 0));
console.log('OK · Fun Facts, ' + alle.length + ' Karten.');
