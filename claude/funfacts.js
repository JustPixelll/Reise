/*
 * Fun Facts zum Durchwischen von Claude: <reise-funfacts> und window.lotusFunfacts()
 * Ein klassisches Skript ohne Abhängigkeiten, ohne Build, ohne Netzzugriff, ohne Audiodateien.
 * Schnittstelle und Einbindung: siehe CLAUDE.md, Abschnitt „Fun Facts“
 *
 * Inhalt: window.REISE_FUNFACTS (funfacts-texte.js), dazu facts aus GUIDE und
 * Geschichte/Kulinarik aus REISE_EXTRAS. Fehlt eine Quelle, läuft der Rest weiter.
 */
(() => {
  'use strict';

  /* ---------- Werkzeug ---------- */

  const SCHLUESSEL = 'reise:claude:v1:funfacts';
  let gedaechtnis = null;
  const stand = () => {
    if (gedaechtnis) return gedaechtnis;
    let s = null;
    try { s = JSON.parse(localStorage.getItem(SCHLUESSEL)); } catch { /* Privatmodus oder defekter Eintrag */ }
    const liste = v => Array.isArray(v) ? v.filter(x => typeof x === 'string') : [];
    gedaechtnis = { gesehen: liste(s?.gesehen), gemerkt: liste(s?.gemerkt), musik: typeof s?.musik === 'boolean' ? s.musik : null };
    return gedaechtnis;
  };
  const sichern = () => { try { localStorage.setItem(SCHLUESSEL, JSON.stringify(stand())); } catch { /* bleibt im Speicher */ } };

  const esc = value => String(value ?? '').replace(/[&<>"']/g, c =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const ruhig = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const mische = list => {
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };

  const LAND = { vn: 'Vietnam', kh: 'Kambodscha', la: 'Laos' };
  const ORT = {
    hanoi: ['Hanoi', 'vn', 'hanoi.webp'], lanha: ['Lan-Hạ-Bucht', 'vn', 'bucht.webp'], cantho: ['Cần Thơ', 'vn', 'cantho.webp'],
    saigon: ['Saigon', 'vn', 'saigon.webp'], muine: ['Mũi Né', 'vn', 'muine.webp'], siemreap: ['Siem Reap', 'kh', 'siemreap.webp'],
    luang: ['Luang Prabang', 'la', 'luang.webp']
  };

  /* ---------- Karten sammeln ---------- */

  /* Die vorhandenen Texte haben kein Bildfeld. Ein passendes Wort entscheidet, sonst das Ortsbild. */
  const MOTIV_WORTE = [
    [/kaffee|cà phê/i, 'phin'], [/drachenfrucht/i, 'drachenfrucht'], [/korbboot|nussschale/i, 'korbboot'],
    [/schwert|schildkröte/i, 'schildkroete'], [/am Mast|vom Boot|neun drachen/i, 'sampan'], [/elefanten/i, 'elefant'],
    [/Buddha|statue/i, 'wat'], [/Tempel, der falsch/i, 'angkor'], [/dinosaurier/i, 'dino'], [/auf so hohen Stelzen/i, 'stelzenhaus']
  ];
  function karten() {
    const alle = [];
    for (const f of window.REISE_FUNFACTS || []) if (LAND[f.land]) alle.push({ ...f });
    for (const id of Object.keys(ORT)) {
      const land = ORT[id][1];
      (window.GUIDE?.[id]?.facts || []).forEach((text, i) => alle.push({ id: 'g-' + id + '-' + i, land, ort: id, text, schnitt: i }));
      (window.REISE_EXTRAS?.[id] || []).filter(e => e.kind === 'Geschichte' || e.kind === 'Kulinarik').forEach((e, i) => {
        const treffer = MOTIV_WORTE.find(([r]) => r.test(e.title + ' ' + e.body));
        alle.push({
          id: 'x-' + id + '-' + e.title, land, ort: id, titel: e.title, text: e.body, quelle: e.source, schnitt: i + 1,
          motiv: treffer ? treffer[1] : e.kind === 'Kulinarik' ? 'schale' : undefined
        });
      });
    }
    return alle;
  }

  /* Blöcke je Land: höchstens alle paar Karten wechselt das Land, also auch die Musik.
   * Innerhalb eines Blocks folgt nie zweimal dasselbe Bild, wenn es sich vermeiden lässt. */
  const BLOCK = 6;
  const gesicht = k => k.zahl ? 'zahl' : k.motiv || k.bild || k.ort;
  /* Neue Länderfakten gleichmäßig zwischen die bekannten Ortstexte streuen, ein neuer macht den Anfang */
  function streue(liste) {
    const anteil = (teil, ab) => mische(teil).map((k, i, a) => [(i + ab) / a.length, k]);
    const alt = k => /^[gx]-/.test(k.id);
    return [...anteil(liste.filter(k => !alt(k)), 0.2), ...anteil(liste.filter(alt), 0.8)].sort((a, b) => a[0] - b[0]).map(x => x[1]);
  }
  function ordne(liste, zuerst) {
    const bloecke = [];
    for (const land of Object.keys(LAND)) {
      const rest = streue(liste.filter(k => k.land === land));
      const reihe = [];
      while (rest.length) {
        const vor = reihe.length ? gesicht(reihe[reihe.length - 1]) : '';
        const i = Math.max(0, rest.findIndex(k => gesicht(k) !== vor));
        reihe.push(...rest.splice(i, 1));
      }
      const n = Math.max(1, Math.round(reihe.length / BLOCK));
      for (let b = 0; b < n; b++) {
        bloecke.push({ land, platz: (b + 0.5 + (Math.random() - 0.5) * 0.3) / n, karten: reihe.slice(Math.round(b * reihe.length / n), Math.round((b + 1) * reihe.length / n)) });
      }
    }
    bloecke.sort((a, b) => a.platz - b.platz);
    const i = bloecke.findIndex(b => b.land === zuerst && b.karten.length);
    if (i > 0) bloecke.unshift(...bloecke.splice(i, 1));
    return bloecke.flatMap(b => b.karten);
  }

  /* Unterwegs beginnt der Stapel mit dem Land, in dem man gerade ist. Vor der Reise mit Vietnam. */
  function hier() {
    const heute = new Date(Date.now() + 7 * 36e5).toISOString().slice(0, 10);
    const tage = (window.REISE_PRIVAT?.briefe || []).filter(b => b && ORT[b.ort] && b.datum);
    const letzter = tage.filter(b => b.datum <= heute).pop();
    return letzter ? ORT[letzter.ort][1] : 'vn';
  }

  /* ---------- Musik ----------
   * Alles wird live erzeugt, es gibt keine Audiodateien. Ein leiser Grundton läuft durch, darüber spielt
   * ein Instrument des Landes: gezupfte Zither (đàn tranh), Holzstabspiel (roneat), Mundorgel (khaen).
   * Alle drei teilen Grundton und Tempo. Gewechselt wird nie mitten im Stück, sondern nur zwischen zwei
   * Phrasen, frühestens nach MIN_SPIEL Sekunden und nur, wenn man im neuen Land auch stehen bleibt.
   */
  const SCHLAG = 0.5, MIN_SPIEL = 24, VERWEILEN = 4;
  const GRUND = 146.83; // D3
  const ton = cent => GRUND * 2 ** (cent / 1200);
  const LEITER = {
    vn: [0, 200, 500, 700, 900],   // D E G A H, hell
    kh: [0, 171, 343, 686, 857],   // fünf von sieben gleich großen Schritten, wie ein roneat gestimmt ist
    la: [0, 300, 500, 700, 1000]   // D F G A C, weich
  };
  const stufe = (land, s) => ton(LEITER[land][((s % 5) + 5) % 5] + 1200 * Math.floor(s / 5));
  /* Eigene kleine Melodien: [Stufe, Länge in Schlägen], null ist Pause. */
  const PHRASEN = {
    vn: [
      [[7, 2], [8, 1], [7, 1], [5, 2], [4, 2], [5, 4]],
      [[10, 3], [9, 1], [8, 2], [7, 2], [5, 1], [7, 1], [8, 4]],
      [[5, 1], [7, 1], [8, 2], [10, 2], [9, 2], [8, 1], [7, 1], [5, 4]],
      [[4, 2], [5, 2], [7, 3], [5, 1], [4, 1], [3, 1], [2, 4]],
      [[12, 2], [10, 2], [9, 1], [10, 1], [8, 2], [7, 5]]
    ],
    kh: [
      [[5, 1], [7, 1], [8, 1], [7, 1], [5, 1], [4, 1], [5, 3]],
      [[8, 1], [9, 1], [10, 2], [9, 1], [8, 1], [7, 1], [8, 4]],
      [[7, 2], [5, 1], [7, 1], [8, 2], [7, 1], [5, 1], [4, 4]],
      [[10, 1], [9, 1], [8, 1], [7, 1], [8, 2], [5, 2], [7, 4]],
      [[4, 1], [5, 1], [7, 1], [5, 1], [4, 1], [3, 1], [5, 4]]
    ],
    la: [
      [[5, 2], [7, 1], [8, 1], [7, 3], [5, 1], [4, 4]],
      [[8, 3], [7, 1], [5, 2], [7, 2], [5, 5]],
      [[4, 1], [5, 1], [7, 2], [8, 2], [9, 1], [8, 1], [7, 4]],
      [[10, 2], [9, 1], [8, 1], [7, 2], [5, 2], [7, 4]]
    ]
  };

  class Klang {
    constructor(ctx) {
      this.ctx = ctx;
      this.land = null;
      this.ziel = null;
      this.zeit = 0;
      this.seit = 0;
      this.letzte = -1;
      this.saiten = new Map();
      const g = wert => { const n = ctx.createGain(); n.gain.value = wert; return n; };
      this.ausgang = g(0);
      const presse = ctx.createDynamicsCompressor();
      presse.threshold.value = -20; presse.ratio.value = 3; presse.attack.value = 0.01; presse.release.value = 0.3;
      this.ausgang.connect(presse); presse.connect(ctx.destination);
      this.solo = g(1.1); this.solo.connect(this.ausgang);
      const raum = ctx.createConvolver(), nass = g(0.5);
      raum.buffer = this.hall(); this.solo.connect(raum); raum.connect(nass); nass.connect(this.ausgang);
      this.grundton();
    }

    hall() {
      const { ctx } = this, n = Math.floor(ctx.sampleRate * 2.6), b = ctx.createBuffer(2, n, ctx.sampleRate);
      for (let c = 0; c < 2; c++) {
        const d = b.getChannelData(c);
        let tief = 0;
        for (let i = 0; i < n; i++) {
          const t = i / n;
          tief += (Math.random() * 2 - 1 - tief) * (0.5 - 0.38 * t); // hinten dunkler
          d[i] = tief * (1 - t) ** 3.2;
        }
      }
      return b;
    }

    grundton() {
      const { ctx } = this, weich = ctx.createBiquadFilter();
      weich.type = 'lowpass'; weich.frequency.value = 900;
      weich.connect(this.ausgang);
      [[0.5, 0.014, 0.053], [0.75, 0.011, 0.071], [1, 0.016, 0.043], [1.5, 0.01, 0.061], [2, 0.007, 0.083]].forEach(([f, laut, tempo], i) => {
        const o = ctx.createOscillator(), v = ctx.createGain(), l = ctx.createOscillator(), lv = ctx.createGain();
        o.type = 'triangle'; o.frequency.value = GRUND * f; o.detune.value = i % 2 ? 4 : -3;
        v.gain.value = laut; l.frequency.value = tempo; lv.gain.value = laut * 0.55;
        l.connect(lv); lv.connect(v.gain); o.connect(v); v.connect(weich);
        o.start(); l.start();
      });
    }

    /* Gezupfte Saite nach Karplus und Strong, einmal je Ton berechnet */
    saite(f) {
      const schon = this.saiten.get(f);
      if (schon) return schon;
      const { ctx } = this, sr = ctx.sampleRate, hell = 0.32, periode = sr / f, N = Math.floor(periode - hell);
      const n = Math.floor(sr * 2.8), b = ctx.createBuffer(1, n, sr), d = b.getChannelData(0);
      const daempfung = 0.001 ** (1 / (f * 5));
      const zupf = new Float32Array(N);
      let glatt = 0;
      for (let i = 0; i < N; i++) { glatt += (Math.random() * 2 - 1 - glatt) * 0.12; zupf[i] = glatt; }
      const stelle = Math.max(1, Math.floor(N * 0.34));
      for (let i = 0; i < n; i++) {
        if (i < N) d[i] = zupf[i] - zupf[(i + N - stelle) % N];
        else d[i] = daempfung * ((1 - hell) * d[i - N] + hell * d[Math.max(0, i - N - 1)]);
      }
      let max = 0;
      for (let i = 0; i < n; i++) max = Math.max(max, Math.abs(d[i]));
      for (let i = 0; i < n; i++) d[i] *= Math.min(1, i / 60) * Math.min(1, (n - i) / 4000) / max;
      const s = { b, stimmung: f / (sr / (N + hell)) };
      this.saiten.set(f, s);
      return s;
    }

    huelle(laut, seite) {
      const v = this.ctx.createGain();
      v.gain.value = laut;
      if (this.ctx.createStereoPanner) {
        const p = this.ctx.createStereoPanner();
        p.pan.value = seite; v.connect(p); p.connect(this.solo);
      } else v.connect(this.solo);
      return v;
    }

    vn(t, s, dauer, laut = 1) {
      const { ctx } = this, { b, stimmung } = this.saite(stufe('vn', s)), q = ctx.createBufferSource();
      q.buffer = b;
      q.playbackRate.setValueAtTime(stimmung, t);
      if (dauer >= 2) { // linke Hand: lang gehaltene Töne leicht ziehen und beben lassen
        const beben = ctx.createOscillator(), tiefe = ctx.createGain();
        beben.frequency.value = 5; tiefe.gain.setValueAtTime(0, t); tiefe.gain.linearRampToValueAtTime(stimmung * 0.006, t + 0.6);
        beben.connect(tiefe); tiefe.connect(q.playbackRate); beben.start(t); beben.stop(t + 3);
      }
      q.connect(this.huelle(0.36 * laut, Math.sin(s * 1.7) * 0.35));
      q.start(t);
    }

    kh(t, s, dauer, laut = 1) {
      const { ctx } = this;
      for (const [okt, seite, staerke] of [[s, 0.3, 1], [s - 5, -0.3, 0.7]]) { // beide Hände in Oktaven
        const f = stufe('kh', okt), v = this.huelle(1, seite);
        for (const [m, l, d] of [[1, 0.25, 0.8], [3.93, 0.06, 0.18], [9.4, 0.02, 0.05]]) {
          const o = ctx.createOscillator(), h = ctx.createGain();
          o.frequency.value = f * m;
          h.gain.setValueAtTime(0, t);
          h.gain.linearRampToValueAtTime(l * laut * staerke, t + 0.004);
          h.gain.exponentialRampToValueAtTime(0.0001, t + d);
          o.connect(h); h.connect(v); o.start(t); o.stop(t + d + 0.02);
        }
      }
    }

    la(t, s, dauer, laut = 1) {
      const { ctx } = this, lang = dauer * SCHLAG, weich = ctx.createBiquadFilter();
      weich.type = 'lowpass'; weich.frequency.value = 1500; weich.Q.value = 0.4;
      weich.connect(this.huelle(1, 0));
      // Eine khaen klingt nie allein: Melodie, Oktave darunter und ein liegender Ton
      for (const [f, l] of [[stufe('la', s), 0.068], [stufe('la', s - 5), 0.044], [ton(1200), 0.026], [ton(700), 0.021]]) {
        for (const schwebung of [-4, 5]) {
          const o = ctx.createOscillator(), h = ctx.createGain(), ende = t + lang;
          o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = schwebung;
          h.gain.setValueAtTime(0, t);
          h.gain.linearRampToValueAtTime(l * laut, t + 0.09);
          h.gain.setTargetAtTime(l * laut * 0.72, t + 0.12, 0.3);
          h.gain.setTargetAtTime(0, ende - 0.06, 0.07);
          o.connect(h); h.connect(weich); o.start(t); o.stop(ende + 0.6);
        }
      }
    }

    /* Plant Phrasen bis zum Zeitpunkt „bis“. Nur hier, zwischen zwei Phrasen, darf das Land wechseln. */
    plane(bis) {
      while (this.zeit < bis) {
        if (!this.land || (this.ziel !== this.land && this.zeit - this.seit >= MIN_SPIEL)) {
          if (this.land) this.zeit += SCHLAG * 2; // kurz ausklingen lassen
          this.land = this.ziel || 'vn';
          this.seit = this.zeit;
          this.letzte = -1;
        }
        const { land } = this, liste = PHRASEN[land];
        let n = Math.floor(Math.random() * liste.length);
        if (n === this.letzte) n = (n + 1) % liste.length;
        this.letzte = n;
        let t = this.zeit;
        if (land === 'vn' && Math.random() < 0.3) { // das typische Streichen über alle Saiten
          for (let i = 0; i < 6; i++) this.vn(t + i * 0.055, 12 - i, 1, 0.3);
          t += SCHLAG * 2;
        }
        liste[n].forEach(([s, dauer], i) => {
          this[land](t + Math.random() * 0.012, s, dauer, (i ? 0.78 : 0.95) + Math.random() * 0.12);
          t += dauer * SCHLAG;
        });
        this.zeit = t + SCHLAG * (2 + 2 * Math.floor(Math.random() * 3));
      }
    }

    an(land) {
      const { ctx } = this;
      clearTimeout(this.pause);
      this.ziel = land;
      if (ctx.state !== 'running') ctx.resume().catch(() => {});
      this.zeit = Math.max(this.zeit, ctx.currentTime + 0.25);
      this.ausgang.gain.cancelScheduledValues(ctx.currentTime);
      this.ausgang.gain.setTargetAtTime(0.9, ctx.currentTime, 0.7);
      if (!this.takt) this.takt = setInterval(() => this.plane(ctx.currentTime + 1), 300);
      this.plane(ctx.currentTime + 1);
    }

    aus() {
      const { ctx } = this;
      clearInterval(this.takt); this.takt = 0;
      clearTimeout(this.pause);
      this.ausgang.gain.cancelScheduledValues(ctx.currentTime);
      this.ausgang.gain.setTargetAtTime(0, ctx.currentTime, 0.12);
      this.pause = setTimeout(() => { if (!this.takt) ctx.suspend().catch(() => {}); }, 700);
    }
  }

  /* ---------- Gestaltung ---------- */

  /* Farbe = Land, passend zur Musik: Petrol, Tempelrot, Indigo. Dunkel genug für die Nachtkabine. */
  const STIL = `
    :host{--petrol:#103f40;--rot:#b7472c;--gelb:#e2a93a;--gruen:#6f9a7c;--rosa:#e3a08c;--kohle:#241f1b;--papier:#fdf6e6;--licht:#ffda99;
      --titel:Fraunces,Georgia,"Times New Roman",serif;--lauf:DM,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;
      font:400 18px/1.5 var(--lauf);letter-spacing:normal;-webkit-text-size-adjust:100%;-webkit-tap-highlight-color:transparent}
    *,*::before,*::after{box-sizing:border-box}
    h2,p{margin:0}
    button,a,select{font:inherit;color:inherit;-webkit-tap-highlight-color:transparent;touch-action:manipulation}
    button{background:none;border:0;padding:0;cursor:pointer;text-align:inherit}
    :focus-visible{outline:3px solid var(--gelb);outline-offset:3px}
    svg{display:block;flex:none}
    .i{width:21px;height:21px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
    .motiv .l{fill:none;stroke:var(--kohle);stroke-width:2.3;stroke-linecap:round;stroke-linejoin:round}
    .motiv .a{fill:var(--petrol)}.motiv .b{fill:var(--rot)}.motiv .c{fill:var(--gelb)}.motiv .d{fill:var(--gruen)}.motiv .e{fill:#fffdf7}.motiv .g{fill:var(--rosa)}
    .motiv .k{fill:var(--kohle);stroke:none}.motiv .rot{stroke:var(--rot);stroke-width:3}.motiv .hell{stroke:#fffdf7}.motiv .papierk{fill:#fffdf7}
    .motiv .papier{fill:none}
    @media (prefers-reduced-motion:reduce){*,*::before,*::after{animation:none!important;transition:none!important}}
  `;

  const STIL_KACHEL = `
    :host{display:block}:host([hidden]){display:none}
    .kachel{display:grid;grid-template-columns:1fr clamp(88px,26%,128px);align-items:center;gap:16px;width:100%;margin:0 0 30px;padding:18px 18px 18px 22px;border-radius:18px;overflow:hidden;background:var(--petrol);color:#fbfaf6}
    .klein{font-size:13px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:var(--licht)}
    strong{display:block;margin:6px 0 10px;font:400 24px/1.18 var(--titel);letter-spacing:-.025em;text-wrap:balance}
    .los{display:inline-flex;align-items:center;gap:8px;font-size:16px;font-weight:700;color:var(--licht)}
    .scheibe{aspect-ratio:1;border-radius:50%;background:var(--papier);padding:17%}
    .scheibe svg{width:100%;height:auto;overflow:visible}
  `;

  const STIL_FEED = `
    dialog{position:fixed;inset:0;width:100%;height:100%;max-width:none;max-height:none;margin:0;padding:0;border:0;background:#0b2c2d;color:#fffaf0;overflow:hidden}
    dialog::backdrop{background:#0b2c2d}
    .oben{position:absolute;z-index:3;top:0;left:0;right:0;display:flex;align-items:center;gap:10px;padding:calc(10px + env(safe-area-inset-top)) calc(14px + env(safe-area-inset-right)) 10px calc(14px + env(safe-area-inset-left));pointer-events:none}
    .oben>*{pointer-events:auto}
    .knopf{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:46px;min-width:46px;border-radius:99px;background:rgba(9,36,37,.82);color:#fffaf0;font-size:16px;font-weight:700}
    .musik{margin-left:auto;padding:0 17px 0 14px}
    .musik[aria-pressed=true]{background:var(--licht);color:#3b2506}
    .wahl{position:relative;display:inline-flex;align-items:center}
    .wahl select{appearance:none;border:0;min-height:46px;padding:0 38px 0 18px;border-radius:99px;background:rgba(9,36,37,.82);font-size:16px;font-weight:700;cursor:pointer;max-width:46vw;text-overflow:ellipsis}
    .wahl option{color:#241f1b;background:#fff}
    .wahl svg{position:absolute;right:14px;width:16px;height:16px;pointer-events:none}
    .stapel{height:100%;overflow-y:scroll;scroll-snap-type:y mandatory;overscroll-behavior:contain;scrollbar-width:none;outline:none}
    .stapel::-webkit-scrollbar{display:none}
    .karte{--grund:#103f40;position:relative;height:100%;scroll-snap-align:start;scroll-snap-stop:always;display:flex;flex-direction:column;overflow:hidden;background:var(--grund)}
    .kh{--grund:#6e2417}.la{--grund:#2a2f5c}
    .bild{position:relative;flex:1 1 0;min-height:0;display:grid;place-items:center;overflow:hidden}
    .bild img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
    .foto .bild::after{content:"";position:absolute;inset:auto 0 -1px;height:26%;background:linear-gradient(transparent,var(--grund))}
    .text{flex:none;width:100%;max-width:640px;margin:0 auto;padding:18px calc(24px + env(safe-area-inset-right)) calc(16px + env(safe-area-inset-bottom)) calc(24px + env(safe-area-inset-left))}
    .wo{font-size:15px;font-weight:700;color:var(--licht)}
    h2{margin:7px 0 10px;font:400 clamp(28px,7.9vw,36px)/1.1 var(--titel);letter-spacing:-.03em;text-wrap:balance}
    .text p.satz{font-size:18.5px;line-height:1.5;text-wrap:pretty;color:#fdf4e4}
    .ohne p.satz{font:400 clamp(22px,6.1vw,27px)/1.32 var(--titel);letter-spacing:-.018em;margin-top:8px}
    .fuss{display:flex;align-items:center;flex-wrap:wrap;gap:4px 22px;margin-top:12px}
    .fuss>*{display:inline-flex;align-items:center;gap:8px;min-height:46px;font-size:16px;font-weight:700;color:var(--licht);text-decoration:none}
    .fuss a{font-weight:400;color:#f3e6cf;text-decoration:underline;text-decoration-thickness:1px;text-underline-offset:4px}
    .fuss [aria-pressed=true] svg{fill:currentColor}

    /* Holzschnitt auf einer Sonnenscheibe: erst die Linie, dann rutscht die Farbe ins Bild */
    .scheibe{position:relative;width:min(66vw,40vh,380px);aspect-ratio:1;border-radius:50%;background:var(--papier);padding:calc(min(66vw,40vh,380px)*.13);margin-top:calc(44px + env(safe-area-inset-top))}
    .scheibe svg{width:100%;height:auto;overflow:visible}
    .scheibe .f{opacity:0;translate:-9px -7px;transition:opacity .5s ease .25s,translate .7s cubic-bezier(.2,.9,.3,1) .25s}
    .aktiv .scheibe .f{opacity:1;translate:0 0}
    .ziffer .bild{overflow:visible}
    .text{position:relative}
    .ziffer .bild::before{content:"";position:absolute;width:min(86vw,46vh);aspect-ratio:1;border-radius:50%;background:rgba(255,236,200,.085);margin-top:calc(44px + env(safe-area-inset-top));translate:0 16%;transition:translate 1.1s cubic-bezier(.2,.8,.3,1)}
    .ziffer.aktiv .bild::before{translate:0 0}
    .zahl{position:relative;display:grid;justify-items:center;margin-top:calc(44px + env(safe-area-inset-top));font:400 min(var(--breit),25vh)/.92 var(--titel);letter-spacing:-.055em;white-space:nowrap;color:var(--gelb);font-variant-numeric:lining-nums}
    .zahl b{font-weight:400}
    .zahl span{font-size:.36em;line-height:1.2;letter-spacing:-.03em;color:var(--licht)}
    .foto img{transition:scale 14s linear}
    .foto.aktiv img{scale:1.07}

    .start .fuss,.ende .fuss{gap:10px;margin:20px 0 8px}
    .gross{justify-content:center;padding:0 22px;min-height:54px!important;border-radius:99px;border:1.5px solid rgba(255,218,153,.6)}
    .gross.voll{background:var(--licht);border-color:var(--licht);color:#3b2506!important}
    .pfeil{position:absolute;z-index:2;left:50%;bottom:calc(10px + env(safe-area-inset-bottom));translate:-50% 0;color:var(--licht);pointer-events:none;opacity:0;transition:opacity .3s}
    .wink .pfeil{opacity:1;animation:wink 1.5s ease-in-out infinite}
    .wink .text{padding-bottom:calc(46px + env(safe-area-inset-bottom))}
    @keyframes wink{50%{translate:-50% -9px}}

    @media (min-aspect-ratio:1/1){
      .karte{flex-direction:row}
      .bild{flex:1 1 50%}
      .text{flex:1 1 50%;margin:auto 0;max-width:600px;max-height:100%;overflow:auto;padding:64px calc(40px + env(safe-area-inset-right)) 24px 40px}
      .ohne .text{padding-top:64px}
      .foto .bild::after{inset:0 -1px 0 auto;width:22%;height:auto;background:linear-gradient(90deg,transparent,var(--grund))}
      .scheibe{width:min(36vw,62vh,460px);padding:calc(min(36vw,62vh,460px)*.13);margin-top:0}
      .ziffer .bild::before{width:min(44vw,78vh);margin-top:0}
      .zahl{margin-top:0;font-size:min(calc(var(--breit)*.46),36vh)}
      h2{font-size:clamp(26px,3.4vw,44px)}
      .ohne p.satz{font-size:clamp(20px,2.3vw,30px)}
    }
    @media (min-aspect-ratio:1/1) and (min-width:1000px) and (min-height:600px){
      .text p.satz{font-size:21px}.ohne p.satz{font-size:clamp(24px,2.5vw,32px)}.wo{font-size:17px}
    }
    @media (max-height:620px) and (max-aspect-ratio:1/1){
      h2{font-size:26px}.text p.satz{font-size:17px}.ohne p.satz{font-size:21px}.text{padding-top:12px}
    }
  `;

  const symbol = (pfad, klasse = '') => '<svg class="i ' + klasse + '" viewBox="0 0 24 24" aria-hidden="true"><path d="' + pfad + '"/></svg>';
  const ZEICHEN = {
    zu: 'M6 6 18 18M6 18 18 6', herz: 'M12 20.5C9 17.8 3 14 3 8.6A4.9 4.9 0 0 1 12 6a4.9 4.9 0 0 1 9 2.6c0 5.4-6 9.2-9 11.9Z',
    note: 'M9 18V6l11-2.5V16M9 18a2.8 2.8 0 1 1-5.6 0A2.8 2.8 0 0 1 9 18ZM20 16a2.8 2.8 0 1 1-5.6 0A2.8 2.8 0 0 1 20 16Z',
    hoch: 'M5 15l7-7 7 7', runter: 'M6 9l6 6 6-6', weiter: 'M9 5l7 7-7 7', ort: 'M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0ZM15 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z'
  };
  /* „84 Mio.“ wird zu einer großen Zahl mit kleiner Einheit darunter, so groß, wie die Breite es erlaubt */
  function zahlHtml(z) {
    const i = z.lastIndexOf(' '), gross = i > 0 ? z.slice(0, i) : z, einheit = i > 0 ? z.slice(i + 1) : '';
    const breite = [...gross].reduce((n, c) => n + (/[.,\s]/.test(c) ? 0.45 : 1), 0);
    return '<div class="zahl" style="--breit:' + Math.min(50, 128 / breite).toFixed(1) + 'vw"><b>' + esc(gross) + '</b>' + (einheit ? '<span>' + esc(einheit) + '</span>' : '') + '</div>';
  }
  const schnitt = k => window.REISE_MODULE?.motiv?.(k);
  const SCHNITTE = ['18% 50%', '50% 50%', '84% 50%'];

  function karteHtml(k) {
    const holz = !k.zahl && k.motiv && schnitt(k.motiv);
    const art = k.zahl ? 'ziffer' : holz ? 'holzschnitt' : 'foto';
    const ort = ORT[k.bild || k.ort] || ORT[{ vn: 'lanha', kh: 'siemreap', la: 'luang' }[k.land]];
    const bild = k.zahl ? zahlHtml(k.zahl)
      : holz ? '<div class="scheibe">' + holz + '</div>'
        : '<img src="' + ort[2] + '" alt="" loading="lazy" decoding="async" style="object-position:' + SCHNITTE[(k.schnitt ?? k.id.length) % 3] + '">';
    const gemerkt = stand().gemerkt.includes(k.id);
    return '<section class="karte ' + k.land + ' ' + art + (k.titel ? '' : ' ohne') + '" data-id="' + esc(k.id) + '" data-land="' + k.land + '">' +
      '<div class="bild">' + bild + '</div><div class="text"><p class="wo">' + LAND[k.land] + (k.ort ? ' · ' + ORT[k.ort][0] : '') + '</p>' +
      (k.titel ? '<h2>' + esc(k.titel) + '</h2>' : '') + '<p class="satz">' + esc(k.text) + '</p>' +
      '<div class="fuss"><button type="button" data-merken aria-pressed="' + gemerkt + '">' + symbol(ZEICHEN.herz) + '<span>' + (gemerkt ? 'Gemerkt' : 'Merken') + '</span></button>' +
      (k.ort ? '<button type="button" data-ort="' + k.ort + '" aria-label="Zum Ortsführer ' + ORT[k.ort][0] + '">' + symbol(ZEICHEN.ort) + ORT[k.ort][0] + '</button>' : '') +
      (/^https:\/\//.test(k.quelle || '') ? '<a href="' + esc(k.quelle) + '" target="_blank" rel="noopener noreferrer">Quelle</a>' : '') +
      '</div></div></section>';
  }

  /* ---------- Vollbild zum Durchwischen ---------- */

  class Feed extends HTMLElement {
    constructor() {
      super();
      this.wurzel = this.attachShadow({ mode: 'open' });
      this.wurzel.innerHTML = '<style>' + STIL + STIL_FEED + '</style><dialog aria-label="Fun Facts">' +
        '<div class="oben"><button type="button" class="knopf" data-zu aria-label="Schließen">' + symbol(ZEICHEN.zu) + '</button>' +
        '<label class="wahl"><select aria-label="Auswahl"></select>' + symbol(ZEICHEN.runter) + '</label>' +
        '<button type="button" class="knopf musik" data-musik aria-pressed="false">' + symbol(ZEICHEN.note) + '<span>Musik</span></button></div>' +
        '<div class="stapel" tabindex="0" autofocus></div></dialog>';
      this.d = this.wurzel.querySelector('dialog');
      this.stapel = this.wurzel.querySelector('.stapel');
      this.filter = this.wurzel.querySelector('select');
      this.offen = false;
      this.klingt = false;
      this.d.addEventListener('cancel', e => { e.preventDefault(); this.schliessen(); });
      this.d.addEventListener('close', () => { if (this.offen) this.zu(); });
      this.d.addEventListener('click', e => this.klick(e));
      this.filter.addEventListener('change', () => this.fuelle());
      this.stapel.addEventListener('keydown', e => {
        const r = { ArrowDown: 1, PageDown: 1, ' ': 1, ArrowUp: -1, PageUp: -1 }[e.key];
        if (!r || e.target !== this.stapel) return;
        e.preventDefault();
        this.stapel.scrollBy({ top: r * this.stapel.clientHeight, behavior: ruhig() ? 'auto' : 'smooth' });
      });
      // Vor der App registriert und mit capture: Ihr eigener Verlauf merkt vom Vollbild nichts.
      addEventListener('popstate', e => {
        if (!this.offen && !this.geht) return;
        e.stopImmediatePropagation();
        if (this.offen) this.zu();
        const danach = this.geht; this.geht = null;
        if (typeof danach === 'function') danach();
      }, true);
      document.addEventListener('visibilitychange', () => {
        if (!this.klang) return;
        if (document.hidden) this.klang.aus(); else if (this.offen && this.klingt) this.klang.an(this.klang.ziel);
      });
    }

    oeffnen({ land, ort, zuerst } = {}) {
      if (this.offen) return;
      if (!this.isConnected) document.body.append(this);
      this.rueck = document.activeElement;
      this.offen = true;
      this.alle = karten();
      this.optionen(land || (ort && ORT[ort] ? 'ort:' + ort : 'alle'));
      document.documentElement.style.overflow = 'hidden';
      this.d.showModal();
      this.imVerlauf = false;
      try { history.pushState({ ...(history.state || {}), funfacts: true }, ''); this.imVerlauf = true; } catch { /* eingebettet oder file: */ }
      // Zurück-Taste der Android-App
      const vorher = this.androidVorher = window.lotusBack;
      window.lotusBack = this.androidZurueck = () => this.offen ? (this.schliessen(), true) : !!vorher?.();
      this.fuelle(zuerst);
      if (stand().musik) this.musik(true);
    }

    schliessen(danach) {
      if (!this.offen) return;
      const verlauf = this.imVerlauf;
      this.zu();
      if (verlauf) { this.geht = danach || true; history.back(); } else if (danach) danach();
    }

    zu() {
      this.offen = false;
      this.waechter?.disconnect();
      clearTimeout(this.sehen); clearTimeout(this.horchen);
      this.klang?.aus();
      this.klingt = false;
      if (window.lotusBack === this.androidZurueck) window.lotusBack = this.androidVorher;
      if (this.d.open) this.d.close();
      this.stapel.replaceChildren();
      document.documentElement.style.overflow = '';
      this.rueck?.focus?.({ preventScroll: true });
      dispatchEvent(new CustomEvent('reise:funfacts', { detail: { offen: false } }));
    }

    optionen(wert) {
      const n = stand().gemerkt.filter(id => this.alle.some(k => k.id === id)).length;
      const ort = wert.startsWith('ort:') ? wert.slice(4) : null;
      const liste = [['alle', 'Alle Länder'], ...Object.entries(LAND)];
      if (ort) liste.push([wert, ORT[ort][0]]);
      if (n || wert === 'gemerkt') liste.push(['gemerkt', 'Gemerkt (' + n + ')']);
      this.filter.innerHTML = liste.map(([v, t]) => '<option value="' + v + '"' + (v === wert ? ' selected' : '') + '>' + esc(t) + '</option>').join('');
    }

    fuelle(zuerst) {
      const s = stand(), wert = this.filter.value, gesehen = new Set(s.gesehen);
      let liste;
      if (wert === 'gemerkt') liste = s.gemerkt.map(id => this.alle.find(k => k.id === id)).filter(Boolean).reverse();
      else {
        const pool = this.alle.filter(k => wert === 'alle' || (wert.startsWith('ort:') ? k.ort === wert.slice(4) : k.land === wert));
        const vorne = pool.filter(k => k.id === zuerst); // die Karte, mit der die Kachel geworben hat
        const neu = pool.filter(k => !gesehen.has(k.id) && k.id !== zuerst), start = vorne[0]?.land || (LAND[wert] ? wert : hier());
        // Neues zuerst, schon Gesehenes danach. So ist beim nächsten Öffnen immer etwas Neues oben.
        liste = [...vorne, ...ordne(neu, start), ...ordne(pool.filter(k => gesehen.has(k.id) && k.id !== zuerst))];
      }
      this.liste = liste;
      const erstes = s.musik === null && wert === 'alle';
      const ende = wert === 'gemerkt'
        ? ['Das sind eure Lieblinge', 'Mit dem Herz kommen weitere dazu.', 'Alle Karten ansehen']
        : ['Einmal ganz durch', 'Mehr Karten gibt es hier nicht. Ihr wisst jetzt vermutlich mehr als der Reiseführer.', 'Neu mischen'];
      this.stapel.innerHTML = (erstes ? '<section class="karte foto start" data-land="vn"><div class="bild"><img src="bucht.webp" alt="" style="object-position:72% 50%"></div><div class="text">' +
        '<h2>Einfach durchwischen</h2><p class="satz">' + this.alle.length + ' kleine Geschichten über Vietnam, Kambodscha und Laos. Gut für den Flug, die Hängematte und jede Werbepause.</p>' +
        '<div class="fuss"><button type="button" class="gross voll" data-los="1">' + symbol(ZEICHEN.note) + 'Mit Musik</button><button type="button" class="gross" data-los="0">Ohne Musik</button></div></div></section>' : '') +
        liste.map(karteHtml).join('') +
        '<section class="karte foto ende"><div class="bild"><img src="muine.webp" alt="" loading="lazy" style="object-position:30% 50%"></div><div class="text"><h2>' + ende[0] + '</h2><p class="satz">' + ende[1] + '</p>' +
        '<div class="fuss"><button type="button" class="gross voll" data-neu>' + ende[2] + '</button></div></div></section>' +
        '';
      const erste = this.stapel.firstElementChild;
      if (!erstes && liste.length > 1) {
        erste.classList.add('wink');
        erste.insertAdjacentHTML('beforeend', '<div class="pfeil">' + symbol(ZEICHEN.hoch) + '</div>');
      }
      this.stapel.scrollTop = 0;
      this.waechter?.disconnect();
      this.waechter = new IntersectionObserver(es => es.forEach(e => {
        if (e.isIntersecting) this.zeigt(e.target); else e.target.classList.remove('aktiv');
      }), { root: this.stapel, threshold: 0.6 });
      for (const k of this.stapel.children) this.waechter.observe(k);
      this.stapel.focus({ preventScroll: true });
    }

    zeigt(karte) {
      karte.classList.add('aktiv');
      this.aktuell = karte;
      const { id, land } = karte.dataset;
      clearTimeout(this.sehen); clearTimeout(this.horchen);
      if (id) this.sehen = setTimeout(() => {
        const s = stand();
        if (!s.gesehen.includes(id)) { s.gesehen.push(id); sichern(); }
      }, 1200);
      // Wer nur weiterwischt, ändert an der Musik nichts.
      if (land && this.klang && this.klingt) this.horchen = setTimeout(() => { this.klang.ziel = land; }, VERWEILEN * 1000);
    }

    musik(an) {
      const knopf = this.wurzel.querySelector('[data-musik]');
      if (an && !this.klang) {
        try {
          // Auf dem iPhone: mit anderem Ton mischen und den Stummschalter beachten
          if (navigator.audioSession) navigator.audioSession.type = 'ambient';
          this.klang = new Klang(new (window.AudioContext || window.webkitAudioContext)());
        } catch { an = false; }
      }
      this.klingt = an;
      knopf.setAttribute('aria-pressed', String(an));
      knopf.querySelector('span').textContent = an ? 'Musik an' : 'Musik';
      if (an) this.klang.an(this.aktuell?.dataset.land || hier()); else this.klang?.aus();
    }

    klick(e) {
      const el = e.target.closest('button');
      if (!el) return;
      const s = stand();
      if ('zu' in el.dataset) this.schliessen();
      else if ('musik' in el.dataset) { this.musik(!this.klingt); s.musik = this.klingt; sichern(); }
      else if ('los' in el.dataset) {
        s.musik = el.dataset.los === '1'; sichern();
        this.musik(s.musik);
        this.stapel.scrollBy({ top: this.stapel.clientHeight, behavior: ruhig() ? 'auto' : 'smooth' });
      } else if ('neu' in el.dataset) {
        if (this.filter.value === 'gemerkt') this.filter.value = 'alle';
        else { const weg = new Set(this.liste.map(k => k.id)); s.gesehen = s.gesehen.filter(id => !weg.has(id)); sichern(); }
        this.fuelle();
      } else if ('merken' in el.dataset) {
        const { id } = el.closest('.karte').dataset, war = s.gemerkt.includes(id);
        s.gemerkt = war ? s.gemerkt.filter(x => x !== id) : [...s.gemerkt, id];
        sichern();
        el.setAttribute('aria-pressed', String(!war));
        el.querySelector('span').textContent = war ? 'Merken' : 'Gemerkt';
        this.optionen(this.filter.value);
      } else if (el.dataset.ort) {
        const ort = el.dataset.ort;
        this.schliessen(() => {
          // data-do ist die Befehlsschnittstelle der App. Ohne App bleibt das Event.
          const b = document.createElement('button');
          b.dataset.do = 'explore:' + ort; b.hidden = true;
          document.body.append(b); b.click(); b.remove();
          dispatchEvent(new CustomEvent('reise:ort', { detail: { ort } }));
        });
      }
    }
  }

  /* ---------- <reise-funfacts>: Kachel, die das Vollbild öffnet ---------- */

  let feed = null;
  const oeffnen = wahl => { (feed ||= document.createElement('reise-funfacts-feed')).oeffnen(wahl); };

  class Kachel extends HTMLElement {
    constructor() {
      super();
      this.wurzel = this.attachShadow({ mode: 'open' });
      this.neu = e => { if (!e?.detail?.offen) this.zeige(); };
    }
    connectedCallback() { addEventListener('reise:funfacts', this.neu); this.zeige(); }
    disconnectedCallback() { removeEventListener('reise:funfacts', this.neu); }
    zeige() {
      const land = this.getAttribute('land'), gesehen = new Set(stand().gesehen);
      const pool = karten().filter(k => k.titel && !k.zahl && !/^[gx]-/.test(k.id) && (!land || k.land === land));
      const k = mische(pool.filter(x => !gesehen.has(x.id)))[0] || mische(pool)[0];
      if (!k) { this.hidden = true; return; }
      const holz = schnitt(k.motiv || { vn: 'lampion', kh: 'angkor', la: 'elefant' }[k.land]) || '';
      this.wurzel.innerHTML = '<style>' + STIL + STIL_KACHEL + '</style><button type="button" class="kachel"><span><span class="klein">Fun Facts</span><strong>' + esc(k.titel) + '</strong>' +
        '<span class="los">Durchwischen ' + symbol(ZEICHEN.weiter) + '</span></span><span class="scheibe">' + holz + '</span></button>';
      this.wurzel.querySelector('button').addEventListener('click', () => oeffnen({ land, zuerst: k.id }));
    }
  }

  /* ---------- Anmelden ---------- */

  if (!customElements.get('reise-funfacts')) {
    customElements.define('reise-funfacts-feed', Feed);
    customElements.define('reise-funfacts', Kachel);
    // Jeder Knopf der App mit data-do="funfacts", "funfacts:la" oder "funfacts:hanoi" öffnet das Vollbild.
    if (typeof document !== 'undefined') document.addEventListener('click', e => {
      const el = e.target.closest?.('[data-do^="funfacts"]');
      if (!el) return;
      const ziel = el.dataset.do.split(':')[1];
      oeffnen(LAND[ziel] ? { land: ziel } : ORT[ziel] ? { ort: ziel } : {});
    });
  }
  window.lotusFunfacts = oeffnen;
  window.REISE_FUNFACTS_TEST = { karten, ordne, Klang, PHRASEN, ORT, LAND, BLOCK };
})();
