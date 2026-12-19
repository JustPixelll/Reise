// Prüft Inhalte, Zeichnungen und Sammlungen der Mitbringsel. Läuft über test.cjs mit, oder einzeln mit Node 20+.
const fs = require('node:fs'), vm = require('node:vm'), path = require('node:path'), assert = require('node:assert/strict');
const lies = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const env = { HTMLElement: class {}, customElements: { get() {}, define() {} }, addEventListener() {}, dispatchEvent() {}, Event: class {}, CustomEvent: class {}, console };
env.window = env;
vm.createContext(env);
for (const f of ['extras.js', 'claude/module.js', 'claude/mitbringsel.js']) vm.runInContext(lies(f), env, { filename: f });

const { dinge, sammlungen, zoll, nicht, ding, bilder } = env.REISE_MITBRINGSEL;
const orte = [...env.REISE_MODULE.orte], motive = env.REISE_MODULE.test.MOTIVE;
const land = id => ({ siemreap: 'kh', luang: 'la' })[ding(id).ort] || 'vn';
const alle = Object.values(dinge).flat();
assert.equal(Object.keys(dinge).sort().join(), orte.slice().sort().join());
assert.ok(Object.keys(nicht).every(o => orte.includes(o)));
assert.equal(new Set(alle.map(d => d.id)).size, alle.length, 'ids eindeutig');
for (const ort of orte) {
  assert.ok(dinge[ort].length >= 4 && dinge[ort].length <= 6, ort + ': überschaubar bleiben');
  for (const d of dinge[ort]) {
    assert.ok(d.id.startsWith(ort + '-'), d.id);
    assert.ok(bilder[d.bild] || motive[d.bild], d.id + ' Zeichnung');
    for (const feld of ['name', 'titel', 'art', 'text', 'achte', 'wo', 'heim']) assert.ok(d[feld] && d[feld].trim(), d.id + ' ' + feld);
    assert.ok(d.titel.length <= 48 && d.text.length <= 420, d.id + ' ist zu lang');
    if (d.quelle) assert.ok(d.quelle[0] && /^https:\/\//.test(d.quelle[1]), d.id + ' Quelle');
  }
}
for (const s of sammlungen) assert.equal(s.dinge.map(land).sort().join(), 'kh,la,vn', s.id + ': aus jedem Land ein Stück');
assert.ok(zoll.quellen.every(([t, u]) => t && u.startsWith('https://')));
console.log('OK · Mitbringsel, ' + alle.length + ' Ideen.');
