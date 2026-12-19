'use strict';
// Prüft Fragen, Bilder, Auswahl und Wertung des Quizduells. Aufruf: node claude/quiz.test.cjs
const fs = require('node:fs'), vm = require('node:vm'), path = require('node:path'), assert = require('node:assert/strict');
const env = { HTMLElement: class {}, customElements: { get() {}, define() {} }, console };
env.window = env;
vm.createContext(env);
for (const f of ['module.js', 'quiz-fragen.js', 'quiz-bilder.js']) vm.runInContext(fs.readFileSync(path.join(__dirname, f), 'utf8'), env, { filename: f });
new vm.Script(fs.readFileSync(path.join(__dirname, 'quiz.js'), 'utf8'));
const Q = env.REISE_QUIZ, B = env.REISE_QUIZ_BILDER, themen = Q.themen.map(t => t.id), FOTOS = ['hanoi', 'lanha', 'cantho', 'saigon', 'muine', 'siemreap', 'luang'];
const bildDa = id => id.startsWith('wort:') || (id.startsWith('foto:') ? FOTOS.includes(id.slice(5)) : B.ids.includes(id));

assert.equal(new Set(Q.fragen.map(q => q.id)).size, Q.fragen.length, 'ids doppelt');
for (const q of Q.fragen) {
  assert.ok(themen.includes(q.th) && q.f && q.m && q.w, q.id);
  assert.ok(q.f.length <= 175 && q.w.length <= 300, 'zu lang: ' + q.id);
  assert.ok(bildDa(q.b) && (!q.z || bildDa(q.z)), 'Bild fehlt: ' + q.id);
  assert.ok(!/[–—]/.test(q.f + q.w + (q.v || '')), 'Gedankenstrich: ' + q.id);
  if (['wahl', 'nah'].includes(q.t)) assert.ok(q.a.length === 3 && new Set(q.a).size === 3, q.id);
  if (q.t === 'nah') assert.ok(FOTOS.includes(q.foto) && q.x > 0 && q.x < 1 && q.y > 0 && q.y < 1, q.id);
  if (q.t === 'bilder') assert.ok(q.a.length === 4 && q.a.every(a => bildDa(a[0]) && a[1]), q.id);
  if (q.t === 'ton') assert.ok(q.a[0] === q.ton && q.a.every(a => B.toene[a]), q.id);
  if (q.t === 'stimmts') assert.equal(typeof q.r, 'boolean', q.id);
  if (q.t === 'zahl') assert.ok(q.von < q.r && q.r < q.bis && q.e, q.id);
  if (q.t === 'zahl') assert.ok(Math.abs((q.r - q.von) % q.s) < 1e-9 || Math.abs((q.r - q.von) % q.s - q.s) < 1e-9, 'Regler trifft die Lösung nicht: ' + q.id);
  if (q.t === 'karte') { const [x, y] = B.ort(q.lon, q.lat), [lo, la] = B.zurueck(x, y); assert.ok(x > 0 && x < B.KARTE.w && y > 0 && y < B.KARTE.h && Math.abs(lo - q.lon) < 1e-6 && Math.abs(la - q.lat) < 1e-6, q.id); }
  if (q.t === 'folge') assert.ok(q.a.length === 4 && (!q.d || q.d.length === 4), q.id);
}
for (const id of B.ids) assert.ok(!/NaN|undefined/.test(B.svg(id)), 'Zeichnung defekt: ' + id);

// Viele Duelle hintereinander: keine Wiederholung, solange es Ungesehenes gibt, pro Runde höchstens ein Bild doppelt
for (let saat = 1; saat <= 40; saat++) {
  const z = Q.saatZufall(saat), gesehen = [];
  for (let d = 0; d < 6; d++) {
    const tabu = [], gespielt = [];
    for (let r = 0; r < 6; r++) {
      const wahl = Q.themenWahl(gespielt, z);
      assert.equal(new Set(wahl).size, 3);
      const t = wahl[Math.floor(z() * 3)], ids = Q.runde(t, { gesehen, tabu, zufall: z, ohneTon: saat % 2 === 0 });
      gespielt.push(t);
      assert.ok(ids.length === 3 && new Set(ids).size === 3 && ids.every(i => !tabu.includes(i)));
      assert.ok(ids.some(i => Q.gemeinsam(Q.frage(i))), 'keine gemeinsame Frage in ' + t);
      if (saat % 2 === 0) assert.ok(ids.every(i => Q.frage(i).t !== 'ton'));
      tabu.push(...ids); gesehen.push(...ids);
    }
    const f = Q.frage(Q.finale({ gesehen, tabu, zufall: z }));
    assert.ok(f.t === 'zahl' && !tabu.includes(f.id));
    if (!d) assert.equal(new Set(gesehen).size, gesehen.length);
    gesehen.push(f.id);
  }
}
assert.deepEqual(Q.runde('natur', { zufall: Q.saatZufall(7) }), Q.runde('natur', { zufall: Q.saatZufall(7) }), 'gleiche Saat, gleiche Runde');
const plain = x => JSON.parse(JSON.stringify(x));
assert.deepEqual(plain(Q.werte(Q.frage('landmark'), [460, 300]).punkte), [3, 0]);
assert.deepEqual(plain(Q.werte(Q.frage('landmark'), [361, 561]).punkte), [2, 2]);
assert.deepEqual(plain(Q.werte(Q.frage('posteiffel'), [false, true]).punkte), [1, 0]);
assert.deepEqual(plain(Q.werteFinale(Q.frage('landmark'), [400, 300], [3, 2], [5, 1]).punkte), [3, -1]);
assert.ok(Math.abs(Q.km([105.85, 21.03], [106.7, 10.78]) - 1143) < 5);
assert.ok(Q.einfach.length > 60 && Q.einfach.every(e => e.length === 6 && e.every(x => typeof x === 'string' && x) && Q.frage(e[5])), 'einfaches Format');
const n = k => Q.fragen.filter(q => q.t === k).length;
console.log('OK · ' + Q.fragen.length + ' Fragen: ' + ['wahl', 'stimmts', 'karte', 'zahl', 'nah', 'bilder', 'folge', 'ton'].map(k => n(k) + ' ' + k).join(', ') + ' · ' + B.ids.length + ' Zeichnungen');
