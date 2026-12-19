/*
 * <reise-quiz>: das Quizduell für zwei an einem Handy.
 * Braucht claude/module.js (Grundgerüst), claude/quiz-fragen.js und claude/quiz-bilder.js.
 * Wird von <reise-spiele> bei Bedarf geladen, siehe REISE_MODULE.quizLaden().
 * Gespeichert wird nur auf dem Gerät: gesehene Fragen, Siege und das laufende Duell.
 */
(() => {
  'use strict';
  const { Basis, store, esc, mische, namen, ZURUECK } = window.REISE_MODULE.intern;
  const Q = window.REISE_QUIZ, B = window.REISE_QUIZ_BILDER;

  const bild = (id, titel = '') => B.html(id, esc(titel));
  const thema = id => Q.themen.find(t => t.id === id);
  const zahl = (n, s = 1) => n.toLocaleString('de-AT', { maximumFractionDigits: s < 1 ? 1 : 0 });
  const punkteWort = n => n === 1 ? '1 Punkt' : n + ' Punkte';
  const HAKEN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>';
  const ORT = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21Z"/><circle cx="12" cy="9.5" r="2.5"/></svg>';
  const KLANG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5ZM15.5 9a4.2 4.2 0 0 1 0 6M18.2 6.5a8 8 0 0 1 0 11"/></svg>';

  /* Kleine Stimme für die Tonfragen: eine gesummte Silbe „ma“ entlang der Tonkurve */
  let klang;
  function singe(id, ctx = klang || (klang = new (window.AudioContext || window.webkitAudioContext)()), ab = ctx.currentTime + .06) {
    if (ctx === klang && ctx.state === 'suspended') ctx.resume();
    const t = B.toene[id], dauer = t.kurz ? .34 : .78, hz = v => 165 * Math.pow(2, v * .95);
    const osz = ctx.createOscillator(), laut = ctx.createGain(), summe = ctx.createGain();
    osz.type = 'sawtooth';
    const k = t.k.filter(Boolean), zeit = v => ab + .07 + v * dauer;
    const kurve = new Float32Array(48).map((_, i) => {
      const x = i / 47 * k[k.length - 1][0] / (t.kurz ? .45 : 1) * (t.kurz ? .45 : 1);
      let j = k.findIndex(p => p[0] >= x); if (j < 1) j = 1;
      const a = k[j - 1], b = k[j], u = Math.min(1, Math.max(0, (x - a[0]) / (b[0] - a[0] || 1))), w = u * u * (3 - 2 * u);
      return hz(a[1] + (b[1] - a[1]) * (t.k.includes(null) ? u : w));
    });
    osz.frequency.setValueAtTime(kurve[0], ab);
    osz.frequency.setValueCurveAtTime(kurve, ab + .07, dauer);
    [[250, 780, 5, 1], [900, 1250, 7, .55], [2300, 2650, 9, .18]].forEach(([m, a, guete, g]) => {
      const bp = ctx.createBiquadFilter(), v = ctx.createGain();
      bp.type = 'bandpass'; bp.Q.value = guete; v.gain.value = g * 2.4;
      bp.frequency.setValueAtTime(m, ab); bp.frequency.setValueAtTime(m, ab + .07); bp.frequency.linearRampToValueAtTime(a, ab + .14);
      osz.connect(bp); bp.connect(v); v.connect(summe);
    });
    const ende = ab + .07 + dauer;
    laut.gain.setValueAtTime(0, ab); laut.gain.linearRampToValueAtTime(.45, ab + .04); laut.gain.linearRampToValueAtTime(.9, ab + .14);
    if (t.k.includes(null)) { laut.gain.setValueAtTime(.9, zeit(.4)); laut.gain.linearRampToValueAtTime(0, zeit(.44)); laut.gain.setValueAtTime(0, zeit(.53)); laut.gain.linearRampToValueAtTime(.95, zeit(.57)); }
    laut.gain.setValueAtTime(.9, ende - (t.kurz ? .02 : .12)); laut.gain.linearRampToValueAtTime(0, ende);
    summe.connect(laut); laut.connect(ctx.destination);
    osz.start(ab); osz.stop(ende + .05);
    return ende - ab;
  }

  class Quiz extends Basis {
    static stil = `
      .buehne{max-width:620px;margin:0 auto;padding:4px 0 0;display:flex;flex-direction:column;min-height:calc(100dvh - env(safe-area-inset-top))}
      .buehne>*{flex:none}.buehne>.feld{flex:1 0 auto;display:flex;flex-direction:column}.feld>.leiste,.buehne>.leiste{margin-top:auto}
      :host{--s0:var(--rot);--s1:var(--petrol)}
      .szene{display:block;width:100%;height:100%;object-fit:cover}
      .rahmen{position:relative;overflow:hidden;border-radius:12px;background:#e9dfc8;aspect-ratio:320/200;max-height:33dvh;width:100%}
      .rahmen>.szene{position:absolute;inset:0}
      .rahmen.flach{max-height:21dvh}
      .kopf{margin-bottom:6px}
      .kopf h2{font-size:26px}
      /* Punktestand */
      .stand{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:10px}
      .spieler{display:flex;align-items:center;gap:8px;min-height:48px;padding:4px 12px;border-radius:8px;border:1.5px solid var(--linie);transition:background .25s,color .25s,border-color .25s;min-width:0}
      .spieler b{flex:1;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
      .spieler output{font:400 29px/1 var(--titel);font-variant-numeric:tabular-nums}
      .spieler.s0{color:var(--s0)}.spieler.s1{color:var(--s1)}
      .spieler.dran{background:var(--s0);border-color:var(--s0);color:#fff}.spieler.s1.dran{background:var(--s1);border-color:var(--s1)}
      .spieler output.plus{animation:plus .6s cubic-bezier(.2,.9,.3,1.4)}
      @keyframes plus{40%{transform:scale(1.5)}}
      .lage{display:flex;align-items:center;gap:6px;min-height:48px;margin:0 0 2px;font-size:15px;color:var(--leise)}
      .lage .zu{margin-left:-12px}
      .lage b{flex:1;color:var(--kohle);font-weight:700}
      .lage i{width:9px;height:9px;border-radius:50%;border:1.5px solid var(--kohle)}.lage i.da{background:var(--kohle)}
      .lage span{display:flex;gap:5px}
      /* Frage */
      .frage{font:400 22px/1.28 var(--titel);letter-spacing:-.015em;margin:13px 0 13px;color:var(--kohle);text-wrap:pretty}
      .frage.lang{font-size:20px}
      .frage.klein{font:400 16px/1.4 var(--lauf);letter-spacing:0;color:var(--leise);margin:11px 0 2px}
      .loesung:first-child{margin-top:11px}
      .hinweis{min-height:24px;margin:-6px 0 12px;font-size:16px;line-height:1.4;color:var(--leise)}
      .hinweis b.f0{color:var(--s0)}.hinweis b.f1{color:var(--s1)}
      .antworten{display:grid;gap:9px}
      .antworten button{display:flex;align-items:center;min-height:54px;padding:10px 15px;border:1.5px solid var(--kohle);border-radius:8px;background:#fffdf7;font-weight:500;line-height:1.3}
      .antworten .nein{color:var(--leise);border-color:var(--linie);background:none;text-decoration:line-through}
      .ruettel{animation:ruettel .38s}
      @keyframes ruettel{25%{transform:translateX(-7px)}50%{transform:translateX(6px)}75%{transform:translateX(-3px)}}
      .vier{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px}
      .vier button,.drei button{position:relative;border-radius:10px;overflow:hidden;box-shadow:inset 0 0 0 1.5px var(--kohle);aspect-ratio:320/214;background:#e9dfc8}
      .vier button::after,.drei button::after{content:"";position:absolute;inset:0;border-radius:10px;box-shadow:inset 0 0 0 2px var(--kohle)}
      .vier .nein,.drei .nein{opacity:.28}
      .drei{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:9px}
      .drei button{aspect-ratio:1}
      .spiel-ton{display:flex;align-items:center;justify-content:center;gap:12px;width:100%;min-height:62px;margin:4px 0 14px;border-radius:8px;background:var(--petrol);color:#fff;font-weight:700}
      .spiel-ton svg{width:26px;height:26px}
      .spiel-ton.an{background:var(--rot)}
      .nahbild .szene{transform-origin:0 0;transition:transform .7s cubic-bezier(.3,.7,.2,1)}
      .weiterweg{display:flex;justify-content:space-between;align-items:center;gap:12px;margin:8px 0 0}
      .weiterweg small{font-size:15px;color:var(--leise)}
      /* Beide tippen */
      .beide{display:grid;gap:9px}
      .tipper{display:grid;grid-template-columns:minmax(0,1fr) 1fr 1fr;gap:8px;align-items:center}
      .tipper b{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.tipper.s0 b{color:var(--s0)}.tipper.s1 b{color:var(--s1)}
      .tipper button{min-height:54px;border:1.5px solid currentColor;border-radius:8px;text-align:center;font-weight:700}
      .tipper.s0 button{color:var(--s0)}.tipper.s1 button{color:var(--s1)}
      .tipper .fertig{grid-column:2/4;min-height:54px;display:flex;align-items:center;justify-content:center;gap:8px;border-radius:8px;color:#fff;font-weight:700}
      .tipper.s0 .fertig{background:var(--s0)}.tipper.s1 .fertig{background:var(--s1)}
      .fertig svg{width:20px;height:20px}
      .regler{padding:12px 14px 14px;border-radius:12px;background:#fffdf7;border:1.5px solid var(--farbe)}
      .regler output{display:block;text-align:center;font:400 42px/1.1 var(--titel);color:var(--farbe);font-variant-numeric:tabular-nums}
      .regler output small{font:500 17px/1 var(--lauf);margin-left:6px}
      .regler div{display:grid;grid-template-columns:48px 1fr 48px;gap:8px;align-items:center}
      .regler div button{height:48px;border-radius:50%;border:1.5px solid var(--farbe);color:var(--farbe);font:400 28px/1 var(--lauf);text-align:center}
      input[type=range]{-webkit-appearance:none;appearance:none;width:100%;height:48px;margin:0;background:none;touch-action:pan-y}
      input[type=range]::-webkit-slider-runnable-track{height:8px;border-radius:4px;background:var(--linie)}
      input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;width:34px;height:34px;margin-top:-13px;border-radius:50%;background:var(--farbe);border:4px solid #fffdf7;box-shadow:0 0 0 1.5px var(--farbe)}
      input[type=range]::-moz-range-track{height:8px;border-radius:4px;background:var(--linie)}
      input[type=range]::-moz-range-thumb{width:28px;height:28px;border-radius:50%;background:var(--farbe);border:4px solid #fffdf7}
      .skala{position:relative;height:104px;margin:16px 22px 10px}
      .skala::before{content:"";position:absolute;left:-8px;right:-8px;top:50px;height:6px;border-radius:3px;background:var(--linie)}
      .marke{position:absolute;top:0;width:0;transition:left .9s cubic-bezier(.2,.8,.2,1)}
      .marke i{position:absolute;left:-7px;top:46px;width:14px;height:14px;border-radius:50%;background:currentColor;box-shadow:0 0 0 3px var(--papier)}
      .marke span{position:absolute;white-space:nowrap;font-weight:700;font-size:15px;line-height:1.15;transform:translateX(-50%)}
      .marke.l span{transform:translateX(-14px)}.marke.r span{transform:translateX(calc(-100% + 14px))}
      .marke.s0{color:var(--s0)}.marke.s1{color:var(--s1)}
      .marke.s0 span,.marke.s1 span{top:70px}.marke.tief span{top:88px}
      .marke.wahr{color:#3f6651}.marke.wahr i{left:-10px;top:43px;width:20px;height:20px}.marke.wahr span{top:10px;font:400 25px/1 var(--titel)}
      /* Karte */
      .karte{position:relative;display:block;width:min(100%,calc(46dvh * .676));margin:0 auto;border-radius:12px;overflow:hidden;box-shadow:0 0 0 1.5px var(--kohle);cursor:crosshair;touch-action:manipulation}
      .karte svg{display:block;width:100%;height:auto}
      .karte.offen{cursor:default;width:min(100%,calc(38dvh * .676))}
      .nadel{animation:fall .4s cubic-bezier(.3,1.5,.5,1)}
      @keyframes fall{from{transform:translateY(-34px);opacity:0}}
      .linie{stroke-dasharray:4 4}
      .daneben{display:flex;justify-content:center;gap:22px;margin:10px 0 0}.daneben b.f0{color:var(--s0)}.daneben b.f1{color:var(--s1)}
      /* Reihenfolge */
      .folge{display:grid;gap:8px;margin-bottom:10px}.folge:first-child{margin-top:12px}.frage~.feld .folge:first-child{margin-top:0}
      .folge li{display:flex;align-items:center;gap:12px;min-height:46px;padding:6px 12px;border-radius:8px;border:1.5px dashed var(--linie);color:var(--leise)}
      .folge li b{font:400 22px/1 var(--titel);width:18px}
      .folge li.da{border-style:solid;border-color:currentColor;background:#fffdf7}.folge li.da span{color:var(--kohle);flex:1;font-weight:600}
      .folge li.s0{color:var(--s0)}.folge li.s1{color:var(--s1)}.folge li small{font-size:15px;color:var(--leise)}
      .paar{display:grid;grid-template-columns:1fr 1fr;gap:8px}
      .paar button{min-height:54px;padding:8px 12px;border:1.5px solid var(--kohle);border-radius:8px;background:#fffdf7;font-weight:500;line-height:1.25}
      /* Auflösung */
      .urteil{display:flex;align-items:center;gap:10px;margin:10px 0 0;font-weight:700;line-height:1.35}
      .urteil svg{flex:none;width:30px;height:30px;padding:5px;border-radius:50%;background:var(--gruen);color:#0d2221}
      .loesung{font:400 25px/1.2 var(--titel);letter-spacing:-.015em;color:var(--petrol);margin:2px 0 0}
      .fund{margin:12px 0 0;padding:14px 16px 15px;border-radius:12px;background:#f3ead6;animation:auf .45s cubic-bezier(.2,.8,.2,1)}
      @keyframes auf{from{transform:translateY(16px);opacity:0}}
      .fund h3{font-size:22px;margin-bottom:6px}
      .fund p{line-height:1.5}
      .vorort{display:grid;grid-template-columns:22px 1fr;gap:9px;margin-top:12px;padding-top:12px;border-top:1.5px solid #dccfae}
      .vorort svg{width:22px;height:22px;color:var(--rot)}
      .leiste{position:sticky;bottom:0;z-index:2;padding:16px 0 calc(14px + env(safe-area-inset-bottom));background:linear-gradient(rgba(251,250,246,0),var(--papier) 14px)}
      .voll.s0{background:var(--s0)}.voll.s1{background:var(--s1)}.voll[disabled]{background:var(--linie);color:var(--leise)}
      .voll,.leer{border-radius:8px}
      /* Themenwahl */
      .themen{display:grid;gap:10px}
      .themen button{display:grid;grid-template-columns:40% 1fr;gap:15px;align-items:center;border-radius:12px;overflow:hidden;background:#fffdf7;box-shadow:inset 0 0 0 1.5px var(--kohle);--h:clamp(104px,17dvh,150px);min-height:var(--h);padding:0 12px 0 0}
      .themen button>span:first-child{display:block;height:var(--h);position:relative}
      .themen strong{display:block;font:400 21px/1.15 var(--titel);color:var(--petrol)}
      .themen em{font-style:normal;font-size:15px;color:var(--leise);display:block;margin-top:4px}
      .ansage{font:400 27px/1.18 var(--titel);letter-spacing:-.02em;margin:12px 0 14px;color:var(--petrol);text-wrap:balance}
      .ansage.s0{color:var(--s0)}
      /* Startseite */
      .buehne>.album{margin-bottom:22px}.ende{padding-top:14px}
      .held{position:relative;border-radius:14px;overflow:hidden;background:var(--petrol);color:#fff}
      .mosaik{display:grid;grid-template-columns:repeat(3,1fr)}
      .mosaik span{display:block;aspect-ratio:320/214;overflow:hidden}
      .held .worte{padding:17px 18px 19px}
      .held h2{color:#fff;font-size:33px}
      .held p{margin-top:5px;color:#dbe6e0}
      .wahl{display:grid;gap:10px;margin:14px 0 8px}
      .wahl .voll,.wahl .leer{flex-direction:column;min-height:60px}
      .wahl small{font-weight:400;font-size:15px;opacity:.86}
      .siege{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:12px;padding:12px 0;border-top:1px solid var(--linie);border-bottom:1px solid var(--linie);margin-top:14px}
      .siege div{font-weight:700;color:var(--s0);min-width:0;overflow:hidden;text-overflow:ellipsis}.siege div:last-child{text-align:right;color:var(--s1)}
      .siege output{font:400 31px/1 var(--titel);white-space:nowrap;color:var(--kohle)}
      .album{display:grid;grid-template-columns:1fr auto;gap:4px 12px;width:100%;padding:15px 0;align-items:center}
      .album strong{font:400 21px/1.2 var(--titel);color:var(--petrol)}
      .balken{grid-column:1/3;height:8px;border-radius:4px;background:var(--linie);overflow:hidden}.balken i{display:block;height:100%;background:var(--gelb);border-radius:4px}
      /* Einsatz */
      .einsatz{display:grid;gap:12px;margin-top:6px}
      .einsatz>div{display:grid;grid-template-columns:minmax(0,1fr) repeat(3,56px);gap:8px;align-items:center}
      .einsatz b{overflow:hidden;text-overflow:ellipsis}
      .einsatz button{height:56px;border-radius:50%;border:1.5px solid currentColor;text-align:center;font:400 25px/1 var(--titel)}
      .einsatz .s0,.einsatz .s0 b{color:var(--s0)}.einsatz .s1,.einsatz .s1 b{color:var(--s1)}
      .einsatz button[aria-pressed=true]{color:#fff}.einsatz .s0 button[aria-pressed=true]{background:var(--s0)}.einsatz .s1 button[aria-pressed=true]{background:var(--s1)}
      /* Ergebnis und Sammlung */
      .ende{text-align:center}.ende .rahmen{margin-bottom:16px}.ende h2{font-size:34px}
      .ende .zahlen{font:400 54px/1.1 var(--titel);margin:8px 0 2px;font-variant-numeric:tabular-nums}.zahlen span:first-child{color:var(--s0)}.zahlen span:last-child{color:var(--s1)}
      .gelernt{text-align:left;margin:18px 0 4px}.gelernt h3{margin-bottom:8px}
      .gelernt button{display:grid;grid-template-columns:76px 1fr;gap:13px;align-items:center;width:100%;padding:8px 0;border-top:1px solid var(--linie)}
      .gelernt button span{display:block;height:50px;border-radius:7px;overflow:hidden}
      .chips{display:flex;gap:7px;overflow-x:auto;margin:4px -2px 14px;padding:2px;scrollbar-width:none}.chips::-webkit-scrollbar{display:none}
      .chips button{flex:none;min-height:44px;padding:8px 14px;border:1.5px solid var(--linie);border-radius:22px;font-weight:600;font-size:15px}
      .chips button[aria-pressed=true]{background:var(--petrol);border-color:var(--petrol);color:#fff}
      .raster{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px 10px;align-items:start;margin-bottom:24px}
      .raster button{display:block;width:100%}.raster .kachel{display:block;aspect-ratio:320/200;border-radius:9px;overflow:hidden;background:#efe8d8}
      .raster b{display:block;margin-top:6px;font-weight:600;font-size:15px;line-height:1.3}
      .raster .offen{display:grid;place-items:center;aspect-ratio:320/200;border-radius:9px;border:1.5px dashed var(--linie);font:400 31px/1 var(--titel);color:#b9ad95}
      .blatt .rahmen{margin:-2px 0 14px}.blatt .fund{background:none;padding:0;margin:0}
      @media (max-height:720px){.rahmen{max-height:27dvh}.rahmen.flach{max-height:17dvh}.frage,.frage.lang{font-size:19px;margin:10px 0 10px}.frage.klein{font-size:15px;margin:9px 0 0}.loesung{font-size:22px}.karte{width:min(100%,calc(43dvh * .676))}.antworten button{min-height:50px;padding:8px 14px}.regler output{font-size:34px}.ansage{font-size:24px}}
      @media (min-width:560px){.raster{grid-template-columns:repeat(3,minmax(0,1fr))}.frage{font-size:25px}}
    `;

    zeige() { this.start(); }
    nachOben() { const d = this.closest('dialog'); if (d) d.scrollTop = 0; else super.nachOben(); }
    /* Ein Schritt zurück. false heißt: Wir sind schon auf der Startseite. */
    zurueck() {
      const innen = this.$('dialog[open]');
      if (innen) { innen.close(); return true; }
      if (this.seite === 'start') return false;
      if (this.l) { this.sichere(); this.l = null; }
      this.start(); this.nachOben();
      return true;
    }
    get gesehen() { return store.get('quiz:gesehen', []); }
    merke(id) {
      const g = this.gesehen, neu = !g.includes(id);
      store.set('quiz:gesehen', g.filter(x => x !== id).concat(id));
      return neu;
    }
    sichere() { store.set('quiz:lauf', this.l || null); }

    /* ---------- Startseite ---------- */
    start() {
      this.seite = 'start';
      const n = namen(), siege = store.get('quiz:siege', [0, 0]), offen = store.get('quiz:lauf', null), hat = this.gesehen.filter(id => Q.frage(id)).length;
      this.male('<div class="lage"><button class="zu" data-zurueck aria-label="Zurück zu allen Spielen">' + ZURUECK + '</button><b>Alle Spiele</b></div>' +
        '<div class="held"><div class="mosaik">' + ['cyclo', 'langur', 'pho', 'karpfen', 'foto:siemreap', 'hahn'].map(i => '<span>' + bild(i) + '</span>').join('') + '</div>' +
        '<div class="worte"><h2>Quizduell</h2><p>Kuriose, köstliche und königliche Fakten über Vietnam, Kambodscha und Laos. Ihr gegeneinander, ein Handy.</p></div></div>' +
        '<div class="wahl">' + (offen ? '<button class="voll rot" data-weiter>Weiterspielen<small>Es steht ' + offen.punkte.join(' : ') + ', Runde ' + Math.min(offen.r + 1, offen.runden) + ' von ' + offen.runden + '</small></button>' : '') +
        '<button class="' + (offen ? 'leer' : 'voll rot') + '" data-neu="6">Großes Duell<small>6 Runden, rund 20 Minuten</small></button>' +
        '<button class="leer" data-neu="3">Kurzes Duell<small>3 Runden, rund 10 Minuten</small></button></div>' +
        '<button class="text" data-regeln>So wird gespielt</button>' +
        (siege[0] + siege[1] ? '<div class="siege"><div>' + esc(n[0]) + '</div><output aria-label="Gewonnene Duelle">' + siege[0] + ' : ' + siege[1] + '</output><div>' + esc(n[1]) + '</div></div>' : '') +
        '<button class="album" data-album><strong>Eure Fundstücke</strong><span>' + hat + ' von ' + Q.fragen.length + '</span><span class="balken"><i style="width:' + (hat / Q.fragen.length * 100).toFixed(1) + '%"></i></span></button>');
      this.beiKlick('[data-zurueck]', () => this.dispatchEvent(new CustomEvent('reise:quiz-zu', { bubbles: true, composed: true })));
      this.beiKlick('[data-weiter]', () => { this.l = offen; this.weiter(); });
      this.beiKlick('[data-neu]', el => this.neuesDuell(+el.dataset.neu));
      this.beiKlick('[data-album]', () => this.album());
      this.beiKlick('[data-regeln]', () => this.dialog('<h3>So wird gespielt</h3><ul><li>Ein Handy, zwei Köpfe. Wer zurückliegt, sucht das Thema aus.</li><li>Zuerst bekommt jeder eine eigene Frage. Richtig bringt 2 Punkte. Wer danebenliegt, überlässt dem anderen die Chance auf 1 Punkt.</li><li>Dann kommt eine für beide: schätzen, auf der Karte suchen, sortieren oder entscheiden, ob geflunkert wird. Wer näher dran ist, punktet.</li><li>Zum Schluss setzt jeder 1 bis 3 Punkte auf eine Schätzfrage. Da kann noch alles kippen.</li><li>Jede Geschichte landet bei euren Fundstücken.</li></ul><button class="voll" data-zu>Alles klar</button>'));
    }

    neuesDuell(runden) {
      const beginnt = store.get('quiz:beginnt', 0);
      store.set('quiz:beginnt', 1 - beginnt);
      this.l = { runden, r: 0, punkte: [0, 0], themen: [], waehlt: beginnt, dran: beginnt, fragen: [], i: 0, tabu: [], neu: 0, finale: null, einsatz: null, ohneTon: false, angebot: null };
      this.sichere();
      this.weiter();
    }

    /* Wohin als Nächstes? Funktioniert auch nach dem Wiederöffnen. */
    weiter() {
      this.seite = 'duell';
      const l = this.l;
      if (l.fragen.length && l.i >= l.fragen.length) {
        l.r++; l.fragen = []; l.i = 0; l.angebot = null;
        l.waehlt = l.punkte[0] === l.punkte[1] ? 1 - l.waehlt : l.punkte[0] < l.punkte[1] ? 0 : 1;
      }
      this.sichere();
      if (l.fragen.length) this.frage(Q.frage(l.fragen[l.i]));
      else if (l.r < l.runden) this.themenwahl();
      else this.schluss();
      this.nachOben();
    }

    /* ---------- Bausteine ---------- */
    stand(dran) {
      const n = namen(), p = this.l.punkte;
      return '<div class="stand">' + [0, 1].map(s => '<div class="spieler s' + s + (dran === s || dran === 2 ? ' dran' : '') + '"><b>' + esc(n[s]) + '</b><output>' + p[s] + '</output></div>').join('') + '</div>';
    }
    setzeStand(dran, plus = [0, 0]) {
      this.$$('.spieler').forEach((el, s) => {
        el.classList.toggle('dran', dran === s || dran === 2);
        const o = el.querySelector('output');
        o.textContent = this.l.punkte[s];
        if (plus[s] > 0) { o.classList.remove('plus'); void o.offsetWidth; o.classList.add('plus'); }
      });
    }
    lage(text, i) {
      return '<div class="lage"><button class="zu" data-pause aria-label="Duell unterbrechen">' + ZURUECK + '</button><b>' + text + '</b>' +
        (i === undefined ? '' : '<span role="img" aria-label="Frage ' + (i + 1) + ' von ' + this.l.fragen.length + '">' + this.l.fragen.map((_, k) => '<i class="' + (k <= i ? 'da' : '') + '"></i>').join('') + '</span>') + '</div>';
    }
    pause() { this.beiKlick('[data-pause]', () => this.zurueck()); }
    wer(s) { return '<b class="f' + s + '">' + esc(namen()[s]) + '</b>'; }
    hinweis(html) { const h = this.$('.hinweis'); if (h) h.innerHTML = '<span>' + html + '</span>'; }

    /* ---------- Themenwahl ---------- */
    themenwahl() {
      const l = this.l, n = namen();
      if (!l.angebot) { l.angebot = Q.themenWahl(l.themen); this.sichere(); }
      this.male(this.lage('Runde ' + (l.r + 1) + ' von ' + l.runden) + this.stand(l.waehlt) + '<p class="ansage s' + l.waehlt + '">' + esc(n[l.waehlt]) + ', such ein Thema aus!</p><div class="themen">' +
        l.angebot.map(id => { const t = thema(id); return '<button data-t="' + id + '"><span>' + bild(t.b) + '</span><span><strong>' + esc(t.name) + '</strong><em>' + esc(t.text) + '</em></span></button>'; }).join('') + '</div>');
      this.pause();
      this.beiKlick('[data-t]', el => {
        l.themen.push(el.dataset.t);
        l.fragen = Q.runde(el.dataset.t, { gesehen: this.gesehen, tabu: l.tabu, ohneTon: l.ohneTon });
        l.tabu.push(...l.fragen); l.i = 0; l.dran = l.waehlt;
        this.weiter();
      });
    }

    /* ---------- Fragen ---------- */
    frage(q) {
      const l = this.l, beide = Q.gemeinsam(q) && q.t !== 'folge';
      this.q = q;
      const kopf = l.finale ? 'Schlussfrage' : thema(q.th).name;
      const oben = q.t === 'karte' ? '' : q.t === 'nah' ? '<div class="rahmen nahbild">' + bild('foto:' + q.foto) + '</div>'
        : q.t === 'bilder' ? '' : '<div class="rahmen">' + bild(q.t === 'ton' ? 'ohr' : q.b) + '</div>';
      this.male(this.lage(esc(kopf), l.finale ? undefined : l.i) + this.stand(beide ? 2 : l.dran) + '<div class="bildplatz">' + oben + '</div><p class="frage' + (q.f.length > 105 ? ' lang' : '') + '">' + esc(q.f) + '</p><p class="hinweis" aria-live="polite"></p><div class="feld"></div>');
      this.pause();
      this[q.t === 'nah' ? 'fNah' : 'f' + q.t[0].toUpperCase() + q.t.slice(1)](q);
    }

    /* Antworten mit zweiter Chance für den anderen. knoepfe: CSS-Auswahl, richtig ist data-a="0" */
    einzel(q, knoepfe, stufe = () => 0) {
      const l = this.l;
      let versuch = 0, dran = l.dran, zu = false;
      this.hinweis(this.wer(dran) + ' ist dran. Richtig bringt ' + punkteWort(Q.punkteEinzel(q, 0, stufe())) + '.');
      this.beiKlick(knoepfe, el => {
        if (zu || el.disabled) return;
        el.disabled = true;
        if (el.dataset.a === '0') {
          zu = true;
          const p = [0, 0]; p[dran] = Q.punkteEinzel(q, versuch, stufe());
          this.loese(q, p, esc(namen()[dran]) + ' hat es gewusst: ' + punkteWort(p[dran]));
          return;
        }
        el.classList.add('nein', 'ruettel');
        if (versuch) { zu = true; this.loese(q, [0, 0], 'Diesmal wusste es keiner.'); return; }
        versuch = 1; dran = 1 - dran;
        this.setzeStand(dran);
        this.hinweis('Leider nein. ' + this.wer(dran) + ' kann sich noch 1 Punkt holen.');
        if (this.naeher) this.naeher(true);
      });
      return { versuch: () => versuch };
    }

    fWahl(q) {
      this.$('.feld').innerHTML = '<div class="antworten">' + mische([0, 1, 2]).map(i => '<button data-a="' + i + '">' + esc(q.a[i]) + '</button>').join('') + '</div>';
      this.einzel(q, '[data-a]');
    }
    fBilder(q) {
      this.$('.feld').innerHTML = '<div class="vier">' + mische(q.a.map((_, i) => i)).map((i, k) => '<button data-a="' + i + '" aria-label="Bild ' + (k + 1) + '">' + bild(q.a[i][0]) + '</button>').join('') + '</div>';
      this.einzel(q, '[data-a]');
    }
    fNah(q) {
      const STUFEN = [6.5, 3.4, 1.9];
      let stufe = 0;
      const b = this.$('.nahbild .szene');
      const stelle = s => { const v = (p, s) => Math.min(0, Math.max(1 - s, .5 - p * s)) * 100; b.style.transform = 'translate(' + v(q.x, s) + '%,' + v(q.y, s) + '%) scale(' + s + ')'; };
      b.style.transition = 'none'; stelle(STUFEN[0]); void b.offsetWidth; b.style.transition = '';
      this.ganz = () => { b.style.transform = 'none'; };
      this.$('.feld').innerHTML = '<div class="antworten">' + mische([0, 1, 2]).map(i => '<button data-a="' + i + '">' + esc(q.a[i]) + '</button>').join('') + '</div><div class="weiterweg"><button class="text" data-weg>Weiter weg, bitte</button><small>kostet 1 Punkt</small></div>';
      let spiel;
      this.naeher = gratis => {
        if (stufe < 2) { stufe++; stelle(STUFEN[stufe]); }
        if (gratis || stufe === 2) { const w = this.$('.weiterweg'); if (w) w.remove(); }
        if (!gratis && !spiel.versuch()) this.hinweis(this.wer(this.l.dran) + ' ist dran. Jetzt gibt es noch ' + punkteWort(3 - stufe) + '.');
      };
      spiel = this.einzel(q, '[data-a]', () => stufe);
      this.beiKlick('[data-weg]', () => this.naeher(false));
    }
    fTon(q) {
      this.$('.feld').innerHTML = '<button class="spiel-ton" data-ton>' + KLANG + '<span>Anhören</span></button><div class="drei">' + mische([0, 1, 2]).map((i, k) => '<button data-a="' + i + '" aria-label="Linie ' + (k + 1) + '">' + bild('ton-' + q.a[i]) + '</button>').join('') + '</div><button class="text" data-ohne>Gerade kein Ton möglich? Andere Frage</button>';
      this.beiKlick('[data-ton]', async el => {
        if (el.classList.contains('an')) return;
        el.classList.add('an');
        try { singe(q.ton); await new Promise(r => setTimeout(r, 1150)); singe(q.ton); await new Promise(r => setTimeout(r, 1000)); } catch { this.hinweis('Auf diesem Gerät klappt die Tonausgabe nicht. Nehmt eine andere Frage.'); }
        el.classList.remove('an');
      });
      this.beiKlick('[data-ohne]', () => {
        const l = this.l; l.ohneTon = true;
        const neu = Q.runde(q.th, { gesehen: this.gesehen, tabu: l.tabu, ohneTon: true }).find(id => !Q.gemeinsam(Q.frage(id)));
        if (neu) { l.fragen[l.i] = neu; l.tabu.push(neu); }
        this.weiter();
      });
      this.einzel(q, '[data-a]');
    }

    fStimmts(q) {
      const n = namen(), tipps = [null, null];
      this.$('.feld').innerHTML = '<div class="beide">' + [0, 1].map(s => '<div class="tipper s' + s + '"><b>' + esc(n[s]) + '</b><button data-s="' + s + '" data-w="1">Stimmt</button><button data-s="' + s + '" data-w="0">Geflunkert</button></div>').join('') + '</div>';
      this.hinweis('Ihr entscheidet beide. Wer richtigliegt, bekommt 1 Punkt.');
      this.beiKlick('[data-s]', el => {
        const s = +el.dataset.s;
        if (tipps[s] !== null) return;
        tipps[s] = el.dataset.w === '1';
        const zeile = el.parentNode;
        zeile.querySelectorAll('button').forEach(b => b.remove());
        zeile.insertAdjacentHTML('beforeend', '<span class="fertig">' + HAKEN + 'Verdeckt getippt</span>');
        if (tipps.includes(null)) { this.hinweis('Jetzt noch ' + this.wer(1 - s) + '.'); return; }
        const e = Q.werte(q, tipps), [a, b] = e.punkte;
        this.loese(q, e.punkte, a && b ? 'Ihr wusstet es beide.' : a || b ? esc(n[a ? 0 : 1]) + ' lag richtig: 1 Punkt' : 'Da seid ihr beide hereingefallen.');
      });
    }

    /* Schätzen: verdeckt nacheinander, dann gemeinsam auflösen */
    fZahl(q) {
      const l = this.l, n = namen(), tipps = [null, null], erster = l.dran;
      const runde = s => {
        const mitte = Math.round((q.von + q.bis) / 2 / q.s) * q.s;
        this.setzeStand(s);
        this.$('.feld').innerHTML = '<div class="regler" style="--farbe:var(--s' + s + ')"><output></output><div><button data-d="-1" aria-label="Weniger">−</button><input type="range" min="' + q.von + '" max="' + q.bis + '" step="' + q.s + '" value="' + mitte + '" aria-label="Schätzung von ' + esc(n[s]) + '"><button data-d="1" aria-label="Mehr">+</button></div></div><div class="leiste"><button class="voll s' + s + '" data-fest>Tipp festlegen</button></div>';
        const r = this.$('input'), zeig = () => { this.$('.regler output').innerHTML = zahl(+r.value, q.s) + '<small>' + esc(q.e) + '</small>'; };
        zeig();
        r.addEventListener('input', zeig);
        this.beiKlick('[data-d]', el => { r.value = +r.value + el.dataset.d * q.s; zeig(); });
        this.hinweis(tipps[1 - s] === null ? this.wer(s) + ' schätzt zuerst. Der Tipp bleibt geheim.' : 'Der erste Tipp liegt verdeckt. Jetzt schätzt ' + this.wer(s) + '.');
        this.beiKlick('[data-fest]', () => {
          tipps[s] = +r.value;
          if (tipps[1 - s] === null) { runde(1 - s); return; }
          this.zeigeZahl(q, tipps);
        });
      };
      runde(erster);
    }
    zeigeZahl(q, tipps) {
      const l = this.l, n = namen(), e = l.finale ? Q.werteFinale(q, tipps, l.einsatz, l.punkte) : Q.werte(q, tipps);
      const ort = v => (v - q.von) / (q.bis - q.von) * 100, seite = v => ort(v) < 18 ? ' l' : ort(v) > 82 ? ' r' : '';
      const nah = Math.abs(ort(tipps[0]) - ort(tipps[1])) < 36;
      const skala = '<div class="skala"><div class="marke wahr' + seite(q.r) + '" style="left:' + ort(q.von) + '%" data-l="' + ort(q.r) + '"><i></i><span>' + zahl(q.r, q.s) + ' ' + esc(q.e) + '</span></div>' +
        [0, 1].map(s => '<div class="marke s' + s + seite(tipps[s]) + (s && nah ? ' tief' : '') + '" style="left:' + ort(tipps[s]) + '%"><i></i><span>' + esc(n[s]) + ' ' + zahl(tipps[s], q.s) + '</span></div>').join('') + '</div>';
      const a = e.abstand, gleich = Math.abs(a[0] - a[1]) < 1e-9, s = a[0] < a[1] ? 0 : 1;
      const voll = e.voll[s] ? ' Volltreffer!' : '';
      const text = l.finale ? (gleich ? 'Gleich nah dran! Beide gewinnen ihren Einsatz.' : esc(n[s]) + ' ist näher dran und gewinnt ' + punkteWort(l.einsatz[s]) + '.') : gleich ? 'Gleich nah dran: Punkte für beide.' + voll : esc(n[s]) + ' ist näher dran: ' + punkteWort(e.punkte[s]) + '.' + voll;
      this.loese(q, e.punkte, text, skala);
      const w = this.$('.marke.wahr');
      if (w) requestAnimationFrame(() => requestAnimationFrame(() => { w.style.left = w.dataset.l + '%'; }));
    }

    fKarte(q) {
      const n = namen(), tipps = [null, null];
      const nadel = (p, s) => { const [x, y] = B.ort(p[0], p[1]), c = s === 2 ? B.f.m : s ? B.f.a : B.f.b; return '<g transform="translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ')"><g class="nadel">' + (s === 2 ? '<circle r="9" fill="' + c + '" stroke="#fffdf7" stroke-width="3"/><path d="m-4 0 3 3 5-6" fill="none" stroke="#fffdf7" stroke-width="2.4"/>' : '<path d="M0 0C-3-9-10-13-10-21a10 10 0 0 1 20 0C10-13 3-9 0 0Z" fill="' + c + '" stroke="#fffdf7" stroke-width="2"/><circle cy="-21" r="3.6" fill="#fffdf7"/>') + '</g></g>'; };
      const runde = s => {
        let p = null;
        this.setzeStand(s);
        this.$('.feld').innerHTML = '<div class="karte" role="application" aria-label="Landkarte, antippen setzt die Nadel">' + B.karte({ mehr: '<g class="nadeln"></g>' }) + '</div><div class="leiste"><button class="voll s' + s + '" data-fest disabled>Tippt auf die Karte</button></div>';
        this.hinweis(tipps[1 - s] === null ? this.wer(s) + ' sucht zuerst. Nur der nähere Tipp bringt Punkte.' : 'Der erste Tipp liegt verdeckt. Jetzt sucht ' + this.wer(s) + '.');
        const svg = this.$('.karte svg');
        svg.addEventListener('click', ev => {
          const r = svg.getBoundingClientRect();
          p = B.zurueck((ev.clientX - r.left) / r.width * B.KARTE.w, (ev.clientY - r.top) / r.height * B.KARTE.h);
          this.$('.nadeln').innerHTML = nadel(p, s);
          const f = this.$('[data-fest]'); f.disabled = false; f.textContent = 'Nadel festlegen';
        });
        this.beiKlick('[data-fest]', () => {
          if (!p) return;
          tipps[s] = p;
          if (tipps[1 - s] === null) { runde(1 - s); return; }
          const e = Q.werte(q, tipps), ziel = B.ort(q.lon, q.lat), a = e.abstand, gleich = e.punkte[0] && e.punkte[1], w = a[0] < a[1] ? 0 : 1;
          const striche = tipps.map((t, i) => { const o = B.ort(...t); return '<path class="linie" d="M' + o.map(v => v.toFixed(1)).join(' ') + 'L' + ziel.map(v => v.toFixed(1)).join(' ') + '" stroke="' + (i ? B.f.a : B.f.b) + '" stroke-width="2.5" fill="none"/>'; }).join('');
          const links = ziel[0] > B.KARTE.w * .62;
          const name = '<text x="' + (ziel[0] + (links ? -14 : 14)).toFixed(1) + '" y="' + (ziel[1] + 5).toFixed(1) + '" font-size="15" text-anchor="' + (links ? 'end' : 'start') + '" style="font-family:var(--lauf);font-weight:700;paint-order:stroke" stroke="#fffdf7" stroke-width="4" fill="#241f1b">' + esc(q.ort) + '</text>';
          this.loese(q, e.punkte, gleich ? 'Gleich nah dran: Punkte für beide.' : esc(n[w]) + ' ist näher dran: ' + punkteWort(e.punkte[w]) + '.' + (e.voll[w] ? ' Volltreffer!' : ''),
            '<p class="daneben">' + [0, 1].map(i => '<span>' + this.wer(i) + ' ' + zahl(Math.round(a[i])) + ' km</span>').join('') + '</p>',
            '<div class="karte offen">' + B.karte({ namen: false, mehr: striche + tipps.map(nadel).join('') + nadel([q.lon, q.lat], 2) + name }) + '</div>');
        });
      };
      runde(this.l.dran);
    }

    fFolge(q) {
      const l = this.l, n = namen(), p = [0, 0], liegt = [];
      let dran = l.dran;
      const rest = mische(q.a.map((_, i) => i));
      const male = () => {
        this.$('.feld').innerHTML = '<ol class="folge">' + q.a.slice(0, liegt.length + 1).map((_, i) => liegt[i] === undefined ? '<li><b>' + (i + 1) + '</b>' + (i ? 'Und dann?' : 'Womit geht es los?') + '</li>' : '<li class="da s' + liegt[i] + '"><b>' + (i + 1) + '</b><span>' + esc(q.a[i]) + '</span>' + (q.d ? '<small>' + esc(q.d[i]) + '</small>' : '') + '</li>').join('') + '</ol><div class="paar">' + rest.map(i => '<button data-i="' + i + '">' + esc(q.a[i]) + '</button>').join('') + '</div>';
        this.beiKlick('[data-i]', (el) => {
          if (+el.dataset.i !== liegt.length) {
            el.classList.add('ruettel'); setTimeout(() => el.classList.remove('ruettel'), 400);
            dran = 1 - dran; this.setzeStand(dran);
            this.hinweis('Noch nicht. Jetzt ist ' + this.wer(dran) + ' an der Reihe.');
            return;
          }
          liegt.push(dran); p[dran]++; rest.splice(rest.indexOf(+el.dataset.i), 1);
          if (rest.length === 1) {
            liegt.push(2);
            this.loese(q, p, n.map((x, s) => esc(x) + ' ' + punkteWort(p[s])).join(', '), '<ol class="folge">' + q.a.map((x, i) => '<li class="da s' + liegt[i] + '"><b>' + (i + 1) + '</b><span>' + esc(x) + '</span>' + (q.d ? '<small>' + esc(q.d[i]) + '</small>' : '') + '</li>').join('') + '</ol>');
            return;
          }
          male(); this.hinweis('Richtig! ' + this.wer(dran) + ' macht weiter.');
        });
      };
      male();
      this.hinweis(this.wer(dran) + ' beginnt. Jeder richtige Griff bringt 1 Punkt, ein falscher gibt den Zug ab.');
    }

    /* ---------- Auflösung ---------- */
    fundstueck(q) {
      return '<div class="fund"><h3>' + esc(q.m) + '</h3><p>' + esc(q.w) + '</p>' + (q.v ? '<div class="vorort">' + ORT + '<p><span class="sr">Tipp für vor Ort: </span>' + esc(q.v) + '</p></div>' : '') + '</div>';
    }
    loesungText(q) {
      if (q.t === 'stimmts') return q.r ? 'Ja, das stimmt wirklich!' : 'Geflunkert!';
      if (q.t === 'bilder') return q.a[0][1];
      return ['wahl', 'nah'].includes(q.t) ? q.a[0] : '';
    }
    loese(q, p, urteil, mehr = '', statt = '') {
      const l = this.l;
      p.forEach((v, s) => { l.punkte[s] = Math.max(0, l.punkte[s] + v); });
      if (!Q.gemeinsam(q)) l.dran = 1 - l.dran;
      if (this.merke(q.id)) l.neu++;
      (l.gespielt = l.gespielt || []).push(q.id);
      const schluss = l.finale;
      if (schluss) l.fertig = true; else l.i++;
      this.sichere();
      const ganz = this.ganz;
      this.naeher = this.ganz = null;
      this.setzeStand(-1, p);
      const platz = this.$('.bildplatz');
      if (statt) platz.innerHTML = statt;
      else if (q.t === 'nah') { if (ganz) ganz(); }
      else if (q.z || q.t === 'bilder' || q.t === 'ton') platz.innerHTML = '<div class="rahmen">' + bild(q.z || q.b) + '</div>';
      const r = platz.querySelector('.rahmen');
      if (r && q.t !== 'nah') r.classList.add('flach');
      const t = this.loesungText(q), f = this.$('.frage');
      f.className = 'frage klein';
      if (['ton', 'nah', 'bilder', 'karte', 'folge'].includes(q.t)) f.remove();
      this.$('.hinweis').remove();
      this.$('.feld').innerHTML = (t ? '<p class="loesung">' + esc(t) + '</p>' : '') + mehr + '<p class="urteil" role="status">' + (p.some(v => v > 0) ? HAKEN : '') + '<span>' + urteil + '</span></p>' + this.fundstueck(q) +
        '<div class="leiste"><button class="voll" data-weiter>' + (schluss ? 'Zum Ergebnis' : l.i >= l.fragen.length ? (l.r + 1 < l.runden ? 'Nächste Runde' : 'Zur Schlussfrage') : 'Weiter') + '</button></div>';
      this.beiKlick('[data-weiter]', () => schluss ? this.ergebnis() : this.weiter());
      this.nachOben();
    }

    /* ---------- Schlussfrage mit Einsatz ---------- */
    schluss() {
      const l = this.l, n = namen();
      if (l.fertig) { this.ergebnis(); return; }
      if (!l.finale) { l.finale = Q.finale({ gesehen: this.gesehen, tabu: l.tabu }); this.sichere(); }
      const q = Q.frage(l.finale), e = [0, 0];
      this.male(this.lage('Schlussfrage') + this.stand(2) + '<div class="rahmen">' + bild(q.b) + '</div><p class="ansage">Jetzt wird gesetzt!</p><p>Gleich kommt eine Schätzfrage aus dem Thema ' + esc(thema(q.th).name) + '. Wer näher dran ist, gewinnt seinen Einsatz. Der andere verliert ihn.</p><div class="einsatz" style="margin-top:16px">' +
        [0, 1].map(s => '<div class="s' + s + '"><b>' + esc(n[s]) + '</b>' + [1, 2, 3].map(v => '<button data-s="' + s + '" data-v="' + v + '" aria-pressed="false" aria-label="' + esc(n[s]) + ' setzt ' + v + '">' + v + '</button>').join('') + '</div>').join('') + '</div><div class="leiste"><button class="voll" data-los disabled>Zur Frage</button></div>');
      this.pause();
      this.beiKlick('[data-s]', el => {
        e[+el.dataset.s] = +el.dataset.v;
        el.parentNode.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b === el));
        this.$('[data-los]').disabled = !(e[0] && e[1]);
      });
      this.beiKlick('[data-los]', () => { l.einsatz = e; l.dran = l.punkte[0] >= l.punkte[1] ? 0 : 1; this.sichere(); this.frage(q); this.nachOben(); });
    }

    ergebnis() {
      this.seite = 'ergebnis';
      const l = this.l, n = namen(), [a, b] = l.punkte;
      const siege = store.get('quiz:siege', [0, 0]);
      if (a !== b) siege[a > b ? 0 : 1]++;
      store.set('quiz:siege', siege); store.set('quiz:lauf', null);
      const lieblinge = mische((l.gespielt || []).map(Q.frage).filter(q => q && q.t !== 'ton')).slice(0, 3);
      const text = a === b ? 'Gleich klug. Das schreit nach einer Revanche.' : Math.abs(a - b) <= 2 ? 'Knapper geht es kaum.' : Math.abs(a - b) >= 10 ? 'Der nächste Kaffee geht auf ' + n[a > b ? 1 : 0] + '.' : 'Gut gespielt, ihr zwei.';
      const bildId = a === b ? 'gruss' : a > b ? 'mai' : 'moped';
      this.male('<div class="ende"><div class="rahmen">' + bild(bildId) + '</div><h2>' + (a === b ? 'Unentschieden!' : esc(n[a > b ? 0 : 1]) + ' gewinnt!') + '</h2><p class="zahlen"><span>' + a + '</span> : <span>' + b + '</span></p><p>' + esc(text) + (l.neu ? ' ' + (l.neu === 1 ? 'Ein neues Fundstück' : l.neu + ' neue Fundstücke') + ' gesammelt.' : '') + '</p></div>' +
        '<div class="siege"><div>' + esc(n[0]) + '</div><output aria-label="Gewonnene Duelle">' + siege[0] + ' : ' + siege[1] + '</output><div>' + esc(n[1]) + '</div></div>' +
        (lieblinge.length ? '<div class="gelernt"><h3>Zum Weitererzählen</h3>' + lieblinge.map(q => '<button data-f="' + q.id + '"><span>' + bild(q.z || q.b) + '</span>' + esc(q.m) + '</button>').join('') + '</div>' : '') +
        '<div class="wahl"><button class="voll rot" data-neu="' + l.runden + '">Revanche</button><button class="leer" data-start>Zum Quizduell</button></div>');
      this.l = null;
      this.beiKlick('[data-f]', el => this.zeigeFund(el.dataset.f));
      this.beiKlick('[data-neu]', el => this.neuesDuell(+el.dataset.neu));
      this.beiKlick('[data-start]', () => { this.start(); this.nachOben(); });
      this.nachOben();
    }

    /* ---------- Fundstücke ---------- */
    zeigeFund(id) {
      const q = Q.frage(id), t = this.loesungText(q) || (q.t === 'zahl' ? zahl(q.r, q.s) + ' ' + q.e : q.t === 'karte' ? q.ort : q.t === 'folge' ? q.a.join(', ') : '');
      this.dialog('<div class="rahmen">' + bild(q.z || q.b) + '</div><p class="frage klein" style="margin-top:0">' + (q.t === 'ton' ? '' : esc(q.f)) + '</p><p class="loesung" style="margin-bottom:12px">' + esc(t) + '</p>' + this.fundstueck(q) + '<button class="voll" data-zu>Schließen</button>');
    }
    album(th) {
      this.seite = 'album';
      const g = this.gesehen, aktiv = th || (Q.themen.find(t => Q.fragen.some(q => q.th === t.id && g.includes(q.id))) || Q.themen[0]).id;
      const alle = Q.fragen.filter(q => q.th === aktiv), da = alle.filter(q => g.includes(q.id));
      this.male('<div class="kopf"><button class="zu" data-start aria-label="Zurück zum Quizduell">' + ZURUECK + '</button><h2>Eure Fundstücke</h2></div><div class="chips">' +
        Q.themen.map(t => '<button data-th="' + t.id + '" aria-pressed="' + (t.id === aktiv) + '">' + esc(t.name) + '</button>').join('') + '</div><p class="leise" style="margin-bottom:12px">' +
        (da.length ? da.length + ' von ' + alle.length + ' gefunden. Antippen und nachlesen.' : 'Hier wartet noch alles auf euch. Jede gespielte Frage legt ein Fundstück ab.') + '</p><div class="raster">' +
        da.map(q => '<button data-f="' + q.id + '"><span class="kachel">' + bild(q.z || q.b) + '</span><b>' + esc(q.m) + '</b></button>').join('') + alle.slice(da.length).map(() => '<span class="offen" aria-hidden="true">?</span>').join('') + '</div>');
      this.beiKlick('[data-start]', () => { this.start(); this.nachOben(); });
      this.beiKlick('[data-th]', el => this.album(el.dataset.th));
      this.beiKlick('[data-f]', el => this.zeigeFund(el.dataset.f));
      const chip = this.$('[aria-pressed=true]');
      if (chip) chip.parentNode.scrollLeft = Math.max(0, chip.offsetLeft - chip.parentNode.offsetLeft - 40);
      this.nachOben();
    }
  }

  if (!customElements.get('reise-quiz')) customElements.define('reise-quiz', Quiz);
  window.REISE_QUIZ.singe = singe;
})();
