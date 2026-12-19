/*
 * Reisehelfer von Claude: <reise-morgen> <reise-treffpunkt> <reise-himmel>
 * Abendkarte für den nächsten Tag, Treffpunkt merken und zurückfinden, Vollmond an Heiligabend.
 * Alles läuft offline. Das Wetter kommt aus Live.weather(), ohne Netz gelten übliche Werte für die Jahreszeit.
 */
(() => {
  'use strict';

  const { Basis, ORTE, MOTIVE, store, esc, bildSvg, tagHeute, datumLang } = window.REISE_MODULE.intern;

  /* ---------- Weitere Holzschnitte ---------- */

  const KOFFER = 'M16 32H84V84H16Z', SCHIRM = 'M10 52Q14 16 50 14Q86 16 90 52Q80 44 70 52Q60 44 50 52Q40 44 30 52Q20 44 10 52Z';
  const JACKE = 'M34 16 14 30 8 68 22 72 26 50V88H74V50L78 72 92 68 86 30 66 16 50 30Z', NADEL = 'M50 8Q78 8 78 36Q78 56 50 82Q22 56 22 36Q22 8 50 8Z';
  Object.assign(MOTIVE, {
    koffer: { name: 'Koffer', text: '', f: '<path class="b" d="' + KOFFER + '"/><path class="c" d="M28 32H38V84H28ZM62 32H72V84H62Z"/>', l: '<path d="' + KOFFER + 'M36 32V20H64V32M28 32V84M38 32V84M62 32V84M72 32V84M24 84V91M76 84V91"/>' },
    schirm: { name: 'Regenschirm', text: '', f: '<path class="b" d="' + SCHIRM + '"/>', l: '<path d="' + SCHIRM + 'M50 52V82Q50 92 41 92Q33 92 33 84M50 14V7M50 14Q32 30 30 52M50 14Q68 30 70 52M18 64 14 74M84 64 80 74M24 76 20 86"/>' },
    jacke: { name: 'Jacke', text: '', f: '<path class="d" d="' + JACKE + '"/><path class="c" d="M34 16 50 30 66 16 60 10H40Z"/>', l: '<path d="' + JACKE + 'M34 16 40 10H60L66 16M50 30V88M34 16 40 40 50 30 60 40 66 16M33 66H42M58 66H67"/>' },
    kuvert: { name: 'Lì xì', text: 'Das rote Kuvert bringt Glück. Zu Neujahr steckt Geld darin.', f: '<path class="b" d="M10 26H90V82H10Z"/><path class="c" d="M10 26 50 58 90 26Z"/>', l: '<path d="M10 26H90V82H10ZM10 26 50 58 90 26M10 82 37 49M90 82 63 49"/><circle class="k" cx="50" cy="44" r="4"/>' },
    mond: { name: 'Vollmond', text: '', f: '<circle class="c" cx="50" cy="40" r="31"/><path class="a" d="M2 76Q16 58 30 76ZM66 76Q82 54 98 76Z"/>', l: '<circle cx="50" cy="40" r="31"/><path class="wasser" d="M2 76Q16 58 30 76M66 76Q82 54 98 76M2 76H98M34 84H66M40 92H60M14 84H24M76 84H88"/><path d="M33 36Q38 41 43 36M57 36Q62 41 67 36M42 49Q50 56 58 49"/>' },
    nadel: { name: 'Treffpunkt', text: '', f: '<path class="b" d="' + NADEL + '"/><circle class="e" cx="50" cy="36" r="12"/>', l: '<path d="' + NADEL + 'M34 80Q14 84 22 91Q50 98 78 91Q86 84 66 80"/><circle cx="50" cy="36" r="12"/>' }
  });

  /* ---------- Reise ---------- */

  const reise = () => {
    let t = null;
    try { t = trip; } catch { /* ohne Lotus */ } // eslint-disable-line no-undef
    return t && Array.isArray(t.days) && t.days.length && /^\d{4}-\d\d-\d\d$/.test(t.start) ? t : null;
  };
  const tu = befehl => { try { go(befehl); } catch { /* ohne Lotus */ } }; // eslint-disable-line no-undef
  const plus = (iso, n) => new Date(Date.parse(iso + 'T00:00Z') + n * 864e5).toISOString().slice(0, 10);
  const ortVon = id => ORTE.find(o => o.id === id) || ORTE[0];
  const landVon = id => id === 'siemreap' ? 'kh' : id === 'luang' ? 'la' : 'vn';
  const jetzt7 = () => new Date(Date.now() + 7 * 36e5).toISOString().slice(11, 16);
  const heuteNr = t => Math.round((Date.parse(tagHeute()) - Date.parse(t.start)) / 864e5);

  /* ---------- Morgen ---------- */

  /* Übliche Tiefst- und Höchstwerte von Ende Dezember bis Anfang Jänner, falls keine Vorhersage da ist */
  const KLIMA = { hanoi: [15, 22], lanha: [15, 21], cantho: [23, 31], saigon: [23, 32], muine: [22, 29], siemreap: [22, 30], luang: [15, 27] };

  const FLUG = /\bVN ?\d|\bflug\b|flughafen|abflug/i;
  const FREI = /\bVN ?\d|transfer|abholung|check-?(in|out)|flughafen|ausschiff|frühstück|freizeit|zur freien/i;
  const REGELN = [
    ['almosen', /almosen|tak bat/i, 'wat', 'Beim Almosengang leise sein, Abstand halten und ohne Blitz fotografieren.'],
    ['tempel', /angkor|tempel|pagode|\bwat\b|kloster|mausoleum|bayon|ta prohm|königspalast|stupa|almosen/i, 'angkor', 'Für die Tempel Knie und Schultern bedecken. Schuhe anziehen, die schnell ausgehen.'],
    ['wasser', /kajak|schwimm|baden|wasserfall|kuang ?si|schnorchel/i, 'wasserfall', 'Badesachen gleich drunterziehen, Handtuch und ein trockenes Shirt einpacken.'],
    ['tunnel', /tunnel|c[uủ] chi/i, 'spuren', 'Geschlossene Schuhe und Kleidung, die staubig werden darf.'],
    ['duenen', /düne/i, 'sonne', 'Sonnenbrille und ein Tuch gegen den Sand.'],
    ['kochen', /kochkurs|kochschule|selbst kochen|kochen/i, 'schale', 'Beim Frühstück Platz lassen, morgen kocht ihr selbst.']
  ];

  /** Die Abendkarte als reine Daten. i: Nummer von morgen (0 ist der erste Reisetag), w: Vorhersage { min, max, rain } oder null. */
  function morgen(t, i, w) {
    const d = t.days[i];
    if (!d) return null;
    const heute = t.days[i - 1], danach = t.days[i + 1], letzter = i === t.days.length - 1;
    const ev = (d.events || []).map(e => [String(e[0] || ''), String(e[1] || ''), String(e[2] || '')]);
    const text = [d.title, ...ev.map(e => e[1] + ' ' + e[2])].join(' . ');
    const mitZeit = ev.filter(e => /^\d{1,2}[:.]\d\d/.test(e[0])).map(e => [e[0].match(/^\d{1,2}[:.]\d\d/)[0].replace('.', ':').padStart(5, '0'), e[1]]);
    const start = mitZeit.sort((a, b) => a[0].localeCompare(b[0]))[0] || null;
    const umzug = !!heute && heute.id !== d.id, flug = FLUG.test(text);
    const [min, max] = w ? [w.min, w.max] : KLIMA[d.id] || [20, 30];

    const p = [];
    if (start && start[0] < '07:15') p.push(['phin', 'Wecker stellen. Los geht es schon um ' + start[0] + '.']);
    if (umzug || letzter) p.push(['koffer', 'Koffer heute packen.' + (flug ? ' Pass, Medikamente und Powerbank gehören ins Handgepäck.' : '')]);
    for (const [, regel, motiv, satz] of REGELN) if (regel.test(text)) p.push([motiv, satz]);
    if (w && w.rain >= 50) p.push(['schirm', 'Regenjacke mitnehmen, die Regenwahrscheinlichkeit liegt bei ' + w.rain + ' %.']);
    if (min <= 17) p.push(['jacke', 'Eine Jacke einpacken, in der Früh hat es nur etwa ' + Math.round(min) + ' Grad.']);
    else if (max >= 30) p.push(['hut', 'Hut, Sonnencreme und Wasser mitnehmen. Tagsüber wird es heiß.']);

    const tipps = [], land = landVon(d.id), vorher = heute && landVon(heute.id);
    if (i === 0) tipps.push({ text: 'Für die Einreise: ausgedrucktes Visum und der QR-Code der Vietnam-Anmeldung als Screenshot.', tu: 'entry', knopf: 'Einreise ansehen' });
    if (vorher === 'vn' && land !== 'vn') tipps.push({ text: 'Letzter Abend in Vietnam. Übrige Đồng noch ausgeben oder tauschen, im Ausland nimmt sie kaum jemand.' });
    if (vorher === 'kh' && land !== 'kh') tipps.push({ text: 'Letzter Abend in Kambodscha. Übrige Riel noch ausgeben, außerhalb lassen sie sich nicht tauschen.' });
    if (vorher === 'la' && (land !== 'la' || letzter)) tipps.push({ text: 'Übrige Kip vor dem Abflug ausgeben oder tauschen. Für die Ausreise aus Laos ist wieder eine Online-Registrierung nötig.', tu: 'entry', knopf: 'Einreise und Ausreise' });
    if (vorher && vorher !== land && land === 'kh') tipps.push({ text: 'Für Kambodscha den QR-Code der e-Arrival als Screenshot und saubere Dollarscheine ohne Risse einstecken.', tu: 'entry', knopf: 'Einreise ansehen' });
    if (vorher && vorher !== land && land === 'la') tipps.push({ text: 'Für Laos heute die Online-Registrierung ausfüllen und den QR-Code als Screenshot sichern.', tu: 'entry', knopf: 'Einreise ansehen' });
    if (i === 1 && land === 'vn') tipps.push({ text: 'Der 20.000er und der 500.000er sind beide blau. Übt einmal mit der Zahlhilfe.', tu: 'money:vn', knopf: 'Zahlhilfe öffnen' });

    // Trinkgeld: am Abend vor dem letzten Tag an einem Ort, damit das Kuvert rechtzeitig fertig ist.
    let geld = null;
    if (!danach || danach.id !== d.id) {
      let von = i;
      while (von > 0 && t.days[von - 1].id === d.id) von--;
      const tage = t.days.slice(von, i + 1), gefuehrt = tage.filter(x => (x.events || []).some(e => e[1] && !FREI.test(String(e[1])))).length;
      if (d.id === 'lanha') geld = { rolle: 'crew', n: Math.max(1, tage.length - (danach && (danach.events || []).some(e => /ausschiff/i.test(e[1])) ? 0 : 1)) };
      else if (gefuehrt) geld = { rolle: 'guide', n: gefuehrt };
      if (geld) {
        geld.land = land;
        geld.text = d.id === 'lanha' ? 'Bald geht es von Bord. Heute ein Kuvert für die Crew herrichten?' : 'Morgen ist euer letzter ' + (letzter ? 'Reisetag' : 'Tag in ' + ortVon(d.id).name) + '. Heute ein Kuvert für den Guide herrichten?';
      }
    }
    return { nr: i, tag: plus(t.start, i), ort: d.id, titel: d.title || '', start, punkte: p.slice(0, 3), tipps: tipps.slice(0, 2), geld, wetter: w, min: Math.round(min), max: Math.round(max) };
  }

  /** Nummer des Tages, auf den die Karte gerade vorausschaut, oder -1. Vor der Reise am Vortag, sonst ab 17 Uhr Ortszeit. */
  function faellig(t = reise()) {
    if (!t) return -1;
    const h = heuteNr(t);
    if (h === -1) return 0;
    return h >= 0 && h + 1 < t.days.length && jetzt7() >= '17:00' ? h + 1 : -1;
  }

  const zustand = c => { try { return weatherLabel(c); } catch { return ''; } }; // eslint-disable-line no-undef

  class Morgen extends Basis {
    static stil = `
      .karte{position:relative;margin:0 0 26px;padding:22px 20px 20px;border-radius:16px;background:#0f3436;color:#f3ecd9;overflow:hidden}
      .karte>svg.holz{position:absolute;right:16px;top:16px;width:76px}.karte>svg .wasser{stroke:#9dbab1}.karte>svg .a{fill:#3d6b68}
      .wann{color:#f2cf86;font-weight:600;padding-right:84px}
      h2{color:#fffaf0;font-size:29px;margin:4px 84px 0 0}
      .los{display:flex;align-items:baseline;gap:12px;margin-top:16px}.los b{font:400 34px/1 var(--titel);color:#fffaf0;font-variant-numeric:tabular-nums}
      .luft{margin-top:8px;color:#cfdcd4}
      ul{margin-top:16px;border-top:1px solid #335657}
      li{display:grid;grid-template-columns:44px 1fr;gap:14px;align-items:center;padding:11px 0;border-bottom:1px solid #335657}
      li>span:first-child{display:block;padding:5px;border-radius:9px;background:#f1e6cc}
      .tipp{margin-top:16px;padding-left:14px;border-left:4px solid var(--gelb)}
      .tipp button,.ganz{color:#f2cf86}
      .geld{display:grid;grid-template-columns:52px 1fr;gap:14px;align-items:center;width:100%;margin-top:18px;padding:14px;border-radius:10px;background:#f1e6cc;color:var(--kohle)}
      .geld strong{display:block;color:var(--rot)}
      .blank{padding:6px 0 20px}
    `;
    connectedCallback() {
      super.connectedCallback();
      this.uhr = setInterval(() => { if (this.stand !== faellig()) this.zeige(); }, 60000);
    }
    disconnectedCallback() { super.disconnectedCallback(); clearInterval(this.uhr); }
    /** Attribut „immer“: auch tagsüber, für den Aufruf unter „Mehr“. */
    nummer() {
      const t = reise(), f = faellig(t);
      if (!t || f >= 0 || !this.hasAttribute('immer')) return f;
      const h = heuteNr(t);
      return h < -1 ? 0 : h + 1 < t.days.length ? h + 1 : -1;
    }
    zeige() {
      const t = reise(), i = this.nummer();
      this.stand = faellig(t);
      if (i < 0) { this.male(this.hasAttribute('immer') ? '<p class="blank">' + (t ? 'Morgen steht nichts mehr auf dem Plan. Kommt gut nach Hause.' : 'Sobald eure Reise geöffnet ist, steht hier jeden Abend, was morgen wichtig wird.') + '</p>' : ''); return; }
      const ort = t.days[i].id, tag = plus(t.start, i);
      this.male(this.html(morgen(t, i, this.wetter && this.wetter.tag === tag ? this.wetter : null)));
      this.beiKlick('[data-tu]', el => { const b = el.dataset.tu; if (b.startsWith('day:') || b.startsWith('nav:')) tu('close'); tu(b); });
      if (this.gefragt === tag || !window.Live) return;
      this.gefragt = tag;
      let l = null;
      try { l = locs[ort]; } catch { /* ohne Lotus */ } // eslint-disable-line no-undef
      if (l) Live.weather(l[2], l[3]).then(r => {
        const x = r.days.find(d => d.date === tag);
        if (x) { this.wetter = { tag, min: x.min, max: x.max, rain: x.rain, code: x.code }; if (this.isConnected) this.zeige(); }
      }).catch(() => {});
    }
    html(m) {
      const ist = m.tag === plus(tagHeute(), 1), w = m.wetter;
      return '<section class="karte">' + bildSvg('mond') + '<p class="wann">' + (ist ? 'Morgen, ' + datumLang(m.tag).split(',')[0] : datumLang(m.tag)) + '</p><h2>' + esc(m.titel || ortVon(m.ort).name) + '</h2>' +
        (m.start ? '<p class="los"><b>' + m.start[0] + '</b><span>' + esc(m.start[1]) + '</span></p>' : '') +
        '<p class="luft">' + (w ? (zustand(w.code) ? zustand(w.code) + ', ' : '') + m.min + ' bis ' + m.max + ' Grad' + (w.rain >= 30 ? ', Regen ' + w.rain + ' %' : '') : 'Um diese Zeit meist ' + m.min + ' bis ' + m.max + ' Grad') + '</p>' +
        (m.punkte.length ? '<ul>' + m.punkte.map(([b, s]) => '<li><span>' + bildSvg(b) + '</span><span>' + esc(s) + '</span></li>').join('') + '</ul>' : '') +
        m.tipps.map(x => '<div class="tipp"><p>' + esc(x.text) + '</p>' + (x.tu ? '<button class="text" data-tu="' + x.tu + '">' + x.knopf + '</button>' : '') + '</div>').join('') +
        (m.geld ? '<button class="geld" data-tu="trinkgeld:' + m.geld.land + ':' + m.geld.rolle + ':' + m.geld.n + '"><span>' + bildSvg('kuvert') + '</span><span><strong>Trinkgeld</strong>' + esc(m.geld.text) + '</span></button>' : '') +
        '<button class="text ganz" data-tu="day:' + m.nr + '" style="margin-top:12px">Den ganzen Tag ansehen</button></section>';
    }
  }

  /* ---------- Treffpunkt ---------- */

  const R = Math.PI / 180;
  function strecke(a, b) {
    const dLat = (b.lat - a.lat) * R, dLon = (b.lon - a.lon) * R;
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * R) * Math.cos(b.lat * R) * Math.sin(dLon / 2) ** 2;
    const y = Math.sin(dLon) * Math.cos(b.lat * R), x = Math.cos(a.lat * R) * Math.sin(b.lat * R) - Math.sin(a.lat * R) * Math.cos(b.lat * R) * Math.cos(dLon);
    return { m: 12742000 * Math.asin(Math.min(1, Math.sqrt(h))), grad: (Math.atan2(y, x) / R + 360) % 360 };
  }
  const HIMMEL = ['Norden', 'Nordosten', 'Osten', 'Südosten', 'Süden', 'Südwesten', 'Westen', 'Nordwesten'];
  const richtung = g => HIMMEL[Math.round(g / 45) % 8];
  const weite = m => m < 1000 ? Math.max(10, Math.round(m / 10) * 10) + ' m' : (m / 1000).toFixed(m < 9950 ? 1 : 0).replace('.', ',') + ' km';
  /* Umwege eingerechnet: 30 % länger als die Luftlinie, gemütliche 70 m in der Minute */
  const gehzeit = m => Math.max(1, Math.round(m * 1.3 / 70));
  /** Blickrichtung aus den Lagesensoren, auch wenn das Handy aufrecht gehalten wird. */
  function kompass(alpha, beta, gamma) {
    if (Math.abs(beta) < 35 && Math.abs(gamma) < 35) return (360 - alpha) % 360;
    const x = beta * R, y = gamma * R, z = alpha * R;
    const vx = -Math.cos(z) * Math.sin(y) - Math.sin(z) * Math.sin(x) * Math.cos(y), vy = -Math.sin(z) * Math.sin(y) + Math.cos(z) * Math.sin(x) * Math.cos(y);
    return (Math.atan2(vx, vy) / R + 360) % 360;
  }
  const uhrzeit = ms => new Date(ms + 7 * 36e5).toISOString().slice(11, 16);
  const dauer = min => min < 60 ? min + (min === 1 ? ' Minute' : ' Minuten') : Math.floor(min / 60) + ' Std.' + (min % 60 ? ' ' + min % 60 + ' Min.' : '');
  const punktLesen = () => { const p = store.get('treffpunkt', null); return p && Number.isFinite(p.lat) && Date.now() - p.seit < 2 * 864e5 ? p : null; };
  function punktSetzen(p) {
    store.set('treffpunkt', p);
    // Wenn die Android-Hülle das kann, kommt die Erinnerung auch bei geschlossener App. null löscht sie.
    try { window.LotusAndroid?.treffpunkt?.(p && p.um ? JSON.stringify({ zeit: p.um - 10 * 6e4, titel: 'Zeit für den Treffpunkt', text: 'Um ' + uhrzeit(p.um) + ' geht es weiter. Antippen für den Weg zurück.', ziel: 'treffpunkt' }) : ''); } catch { /* Hülle ohne diese Funktion */ }
    dispatchEvent(new Event('reise:treffpunkt'));
  }

  async function kleinesBild(datei) {
    const u = URL.createObjectURL(datei);
    try {
      const i = new Image(); i.src = u; await i.decode();
      const f = Math.min(1, 900 / Math.max(i.naturalWidth, i.naturalHeight)), c = document.createElement('canvas');
      c.width = Math.round(i.naturalWidth * f); c.height = Math.round(i.naturalHeight * f);
      c.getContext('2d').drawImage(i, 0, 0, c.width, c.height);
      return c.toDataURL('image/jpeg', .7);
    } finally { URL.revokeObjectURL(u); }
  }

  class Treffpunkt extends Basis {
    static stil = `
      .buehne{max-width:520px;margin:0 auto;padding:4px 0 12px}
      .anfang{text-align:center}.anfang svg.holz{width:132px;margin:6px auto 14px}.anfang h3{font-size:27px;margin-bottom:10px}.anfang .voll{margin-top:22px;min-height:60px;font-size:19px}
      .meldung{margin-top:14px;padding:2px 0 2px 14px;border-left:4px solid var(--gelb);text-align:left}
      .rose{position:relative;width:min(62vw,236px);aspect-ratio:1;margin:8px auto 4px;border-radius:50%;background:#f1e6cc;display:grid;place-items:center}
      .rose::before{content:"";position:absolute;inset:9px;border-radius:50%;border:1.5px dashed #b9a98a}
      .rose svg{width:62%;transition:transform .25s linear}.rose .n{position:absolute;top:12px;font-weight:700;color:var(--leise)}
      .rose.da svg{width:56%}
      .weit{text-align:center}.weit b{display:block;font:400 44px/1.1 var(--titel);color:var(--petrol);font-variant-numeric:tabular-nums}.weit span{color:var(--leise)}
      .wann{margin-top:18px;padding:16px;border-radius:12px;background:var(--petrol);color:#fff;text-align:center}.wann b{display:block;font:400 28px/1.2 var(--titel)}.wann.spaet{background:var(--rot)}
      h4{margin:22px 0 10px}
      .wahl{display:flex;flex-wrap:wrap;gap:8px}.wahl button,.wahl label{display:flex;align-items:center;min-height:46px;padding:8px 15px;border:1.5px solid #b9b09e;border-radius:23px;background:#fffdf7}
      .wahl [aria-pressed=true]{background:var(--petrol);border-color:var(--petrol);color:#fff;font-weight:600}
      .wahl input{border:0;background:none;font:inherit;color:inherit;width:112px;margin-left:8px;min-height:30px}
      .foto{display:block;width:100%;max-height:44dvh;object-fit:cover;border-radius:12px;margin-top:18px}
      .tun{display:grid;gap:10px;margin-top:20px}a.leer,a.voll{text-decoration:none}.tun .text{justify-content:center}
    `;
    connectedCallback() {
      super.connectedCallback();
      this.takt = setInterval(() => this.zeit(), 5000);
      this.dreh = e => {
        if (e.alpha === null || (!e.absolute && e.type !== 'deviceorientationabsolute')) return;
        this.blick = (kompass(e.alpha, e.beta || 0, e.gamma || 0) + ((screen.orientation || {}).angle || 0)) % 360; this.kompassDa = true; this.pfeil();
      };
      addEventListener('deviceorientationabsolute', this.dreh);
    }
    disconnectedCallback() {
      super.disconnectedCallback();
      clearInterval(this.takt); removeEventListener('deviceorientationabsolute', this.dreh); this.halt();
    }
    halt() { this.stopFix?.(); if (this.wache !== undefined) navigator.geolocation.clearWatch(this.wache); this.wache = undefined; }

    zeige() {
      this.warDa = undefined;
      const p = punktLesen();
      if (!p) {
        this.halt();
        this.male('<div class="anfang">' + bildSvg('nadel') + '<h3>„In einer Stunde wieder hier“</h3><p>Merkt euch den Platz, bevor ihr losgeht. Die App zeigt euch dann Richtung und Weg zurück, auch ohne Internet.</p><button class="voll rot" data-merk>Diesen Platz merken</button><p class="meldung" role="status" hidden></p></div>');
        this.beiKlick('[data-merk]', el => this.merke(el));
        return;
      }
      const min = p.um ? Math.round((p.um - p.seit) / 6e4) : 0, ziel = p.lat.toFixed(6) + ',' + p.lon.toFixed(6);
      const text = 'Unser Treffpunkt' + (p.um ? ' um ' + uhrzeit(p.um) + ' Uhr' : '') + ': https://www.google.com/maps/search/?api=1&query=' + ziel;
      this.male('<div class="rose"><span class="n">N</span><svg viewBox="0 0 100 100" aria-hidden="true"><path d="M50 4 82 88 50 70 18 88Z" fill="var(--rot)" stroke="var(--kohle)" stroke-width="3" stroke-linejoin="round"/></svg></div><p class="weit" aria-live="polite"><b>…</b><span>Standort wird gesucht</span></p>' +
        '<div class="wann" hidden></div>' +
        '<h4>Wann trefft ihr euch?</h4><div class="wahl">' + [[30, '30 Min.'], [45, '45 Min.'], [60, '1 Std.'], [90, '1½ Std.'], [120, '2 Std.']].map(([m, n]) => '<button aria-pressed="' + (m === min) + '" data-min="' + m + '">' + n + '</button>').join('') + '<label>um<input type="time" aria-label="Uhrzeit" value="' + (p.um ? uhrzeit(p.um) : '') + '"></label></div>' +
        (p.bild ? '<img class="foto" alt="Foto vom Treffpunkt" src="' + p.bild + '">' : '') +
        '<div class="tun"><a class="voll" target="_blank" rel="noopener noreferrer" href="https://www.google.com/maps/dir/?api=1&travelmode=walking&destination=' + ziel + '">Weg in Google Maps</a>' +
        '<label class="leer">' + (p.bild ? 'Foto ersetzen' : 'Foto vom Platz machen') + '<input class="sr" type="file" accept="image/*" capture="environment"></label>' +
        '<a class="leer" target="_blank" rel="noopener noreferrer" href="https://wa.me/?text=' + encodeURIComponent(text) + '">Platz per WhatsApp schicken</a>' +
        '<button class="text" data-weg>Treffpunkt löschen</button></div>');
      this.beiKlick('[data-min]', el => { const q = punktLesen(); punktSetzen({ ...q, um: +el.dataset.min === min ? null : q.seit + el.dataset.min * 6e4 }); this.zeige(); });
      this.$('input[type=time]').addEventListener('change', e => {
        if (!/^\d\d:\d\d$/.test(e.target.value)) return;
        let um = Date.parse(tagHeute() + 'T' + e.target.value + ':00+07:00');
        if (um < Date.now() - 6e4) um += 864e5;
        punktSetzen({ ...punktLesen(), um }); this.zeige();
      });
      this.$('input[type=file]').addEventListener('change', async e => {
        const f = e.target.files[0];
        if (!f) return;
        try {
          const bild = await kleinesBild(f), q = punktLesen();
          if (!q || q.seit !== p.seit || !this.isConnected) return;
          punktSetzen({ ...q, bild });
        } catch { /* Bild unlesbar, der Platz bleibt gemerkt */ }
        this.zeige();
      });
      this.beiKlick('[data-weg]', () => { punktSetzen(null); this.zeige(); });
      this.zeit(); this.suche(); this.pfeil();
    }

    async merke(el) {
      const meldung = this.$('.meldung');
      el.disabled = true; el.textContent = 'Platz wird bestimmt …'; meldung.hidden = true;
      const fehler = t => { el.disabled = false; el.textContent = 'Noch einmal versuchen'; meldung.textContent = t; meldung.hidden = false; };
      if (!navigator.geolocation) return fehler('Dieses Gerät gibt keinen Standort weiter.');
      // Bis zu 12 Sekunden lang die genaueste Messung nehmen, bei guter Genauigkeit sofort.
      let beste = null, fertig = false, w, t;
      const stop = () => {
        if (fertig) return;
        fertig = true;
        clearTimeout(t);
        if (w !== undefined) navigator.geolocation.clearWatch(w);
        this.stopFix = null;
      };
      this.stopFix = stop;
      const ende = () => {
        if (fertig) return;
        stop();
        if (!this.isConnected) return;
        if (!beste) return fehler('Kein GPS-Signal. Geht kurz ins Freie, weg von hohen Mauern, und versucht es noch einmal.');
        this.ort = { lat: beste.latitude, lon: beste.longitude, genau: beste.accuracy };
        punktSetzen({ lat: beste.latitude, lon: beste.longitude, genau: beste.accuracy, seit: Date.now(), um: null, bild: '' });
        if (navigator.vibrate) navigator.vibrate(40);
        if (this.isConnected) this.zeige();
      };
      t = setTimeout(ende, 12000);
      w = navigator.geolocation.watchPosition(({ coords: c }) => { if (fertig || !this.isConnected) return; if (!beste || c.accuracy < beste.accuracy) beste = c; if (c.accuracy <= 20) ende(); }, e => {
        if (e.code === 1 && !fertig) { stop(); if (this.isConnected) fehler('Die App darf den Standort noch nicht sehen. Öffnet am Handy Einstellungen, Apps, Lotus, Berechtigungen, und erlaubt den Standort.'); }
      }, { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 });
      if (fertig && w !== undefined) navigator.geolocation.clearWatch(w);
    }

    suche() {
      if (this.wache !== undefined || !navigator.geolocation) return;
      this.wache = navigator.geolocation.watchPosition(({ coords: c }) => {
        this.ort = { lat: c.latitude, lon: c.longitude, genau: c.accuracy };
        this.kurs = c.speed > .7 && Number.isFinite(c.heading) ? c.heading : null;
        this.pfeil();
      }, e => { if (!this.ort) { const s = this.$('.weit span'); if (s) { this.$('.weit b').textContent = 'Kein Signal'; s.textContent = e.code === 1 ? 'Die App darf den Standort nicht sehen.' : 'Geht kurz ins Freie oder öffnet Google Maps.'; } } }, { enableHighAccuracy: true, maximumAge: 5000 });
    }

    pfeil() {
      const p = punktLesen(), rose = this.$('.rose');
      if (!p || !rose || !this.ort) return;
      const { m, grad } = strecke(this.ort, p), da = m < Math.max(20, Math.min(45, this.ort.genau || 0));
      const nord = this.kompassDa ? this.blick : this.kurs ?? null, svg = rose.querySelector('svg');
      rose.classList.toggle('da', da);
      rose.querySelector('.n').hidden = nord !== null || da;
      const neu = ((grad - (nord || 0)) % 360 + 360) % 360, alt = this.winkel || 0;
      this.winkel = alt + ((neu - alt) % 360 + 540) % 360 - 180;
      svg.style.transform = da ? 'none' : 'rotate(' + this.winkel.toFixed(1) + 'deg)';
      if (da !== this.warDa) {
        this.warDa = da;
        svg.innerHTML = da ? '<path d="M14 54 40 80 88 24" fill="none" stroke="#3f6651" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"/>' : '<path d="M50 4 82 88 50 70 18 88Z" fill="var(--rot)" stroke="var(--kohle)" stroke-width="3" stroke-linejoin="round"/>';
      }
      this.weit = m;
      this.$('.weit b').textContent = da ? 'Ihr seid da' : weite(m);
      this.$('.weit span').textContent = da ? 'Der Treffpunkt ist ganz nah.' : 'im ' + richtung(grad) + ', etwa ' + dauer(gehzeit(m)) + ' zu Fuß' + (nord === null ? '. Oben ist Norden.' : '') + (this.ort.genau > 60 ? ' GPS ist gerade ungenau.' : '');
      this.zeit();
    }

    zeit() {
      const p = punktLesen(), box = this.$('.wann');
      if (!p || !box) return;
      box.hidden = !p.um;
      if (!p.um) return;
      const min = Math.round((p.um - Date.now()) / 6e4), weg = this.weit > 45 ? gehzeit(this.weit) : 0;
      box.classList.toggle('spaet', min <= weg);
      box.innerHTML = '<b>' + (min > 0 ? 'Noch ' + dauer(min) : min > -60 ? 'Es ist so weit' : 'Vorbei') + '</b>' + (weg && min > weg ? 'Spätestens um ' + uhrzeit(p.um - weg * 6e4) + ' losgehen, Treffen um ' + uhrzeit(p.um) : 'Treffen um ' + uhrzeit(p.um));
    }
  }

  /** Streifen auf der Startseite, solange ein Treffpunkt offen ist. */
  class TreffpunktLeiste extends Basis {
    static stil = `
      button{display:grid;grid-template-columns:40px 1fr auto;gap:14px;align-items:center;width:100%;margin:0 0 22px;padding:12px 16px;border-radius:14px;background:#f3d8cc}
      b{display:block;font:400 21px/1.2 var(--titel);color:var(--petrol)}span span{display:block;color:#5c4a41}
    `;
    connectedCallback() { super.connectedCallback(); addEventListener('reise:treffpunkt', this.neu); this.takt = setInterval(this.neu, 20000); }
    disconnectedCallback() { super.disconnectedCallback(); removeEventListener('reise:treffpunkt', this.neu); clearInterval(this.takt); }
    zeige() {
      const p = punktLesen(), min = p && p.um ? Math.round((p.um - Date.now()) / 6e4) : 0;
      if (!p || (p.um && min < -60) || (!p.um && Date.now() - p.seit > 6 * 36e5)) { this.male(''); return; }
      this.male('<button data-auf>' + bildSvg('nadel') + '<span><b>' + (p.um ? 'Treffpunkt um ' + uhrzeit(p.um) : 'Treffpunkt gemerkt') + '</b><span>' + (p.um ? (min > 0 ? 'Noch ' + dauer(min) : 'Es ist so weit') : 'Weg zurück anzeigen') + '</span></span><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg></button>');
      this.beiKlick('[data-auf]', () => tu('treff'));
    }
  }

  /* ---------- Himmel ----------
   * Vollmond am 24.12.2026 um 08:28 Uhr Ortszeit, der erdnächste seit Jänner 2018. Sonnenuntergang und Mondaufgang
   * sind für die sieben Orte berechnet (Meeus, vereinfacht) und auf fünf Minuten gerundet. */
  const MOND = { tag: '2026-12-24', zeiten: { hanoi: ['17:20', '17:35'], lanha: ['17:20', '17:30'], cantho: ['17:45', '18:00'], saigon: ['17:40', '17:55'], muine: ['17:30', '17:50'], siemreap: ['17:45', '18:05'], luang: ['17:40', '17:55'] } };

  class Himmel extends Basis {
    static stil = `
      .karte{display:grid;grid-template-columns:1fr 112px;gap:6px 16px;align-items:center;margin:0 0 26px;padding:22px 20px;border-radius:16px;background:#0f3436;color:#e9e3d0}
      .karte svg.holz{width:112px;grid-row:1/3;grid-column:2}.karte .wasser{stroke:#9dbab1}.karte .a{fill:#3d6b68}h2{color:#fffaf0;font-size:28px}.wann{color:#f2cf86;font-weight:600}
      .karte>p{grid-column:1/-1}.karte button{grid-column:1/-1;background:#f2cf86;color:var(--kohle);margin-top:10px}
    `;
    zeige() {
      const t = reise(), i = t ? heuteNr(t) : -1, d = t && t.days[i];
      if (!d || tagHeute() !== MOND.tag) { this.male(''); return; }
      const z = MOND.zeiten[d.id];
      this.male('<section class="karte"><p class="wann" style="grid-column:1">Heute ist Heiligabend</p><h2>Ein Vollmond für euch</h2>' + bildSvg('mond') +
        '<p>So nah war der Vollmond seit 2018 nicht mehr. In ' + ortVon(d.id).name + ' geht um ' + z[0] + ' die Sonne unter, gegen ' + z[1] + ' steigt im Nordosten der Mond auf. Jetzt fehlt nur noch ein wolkenfreier Himmel.</p>' +
        (window.REISE_FOTOBUCH ? '<button class="voll" data-foto>Weihnachtsmond fotografieren</button>' : '') + '</section>');
      this.beiKlick('[data-foto]', () => window.REISE_FOTOBUCH.aufgabe('himmel:' + d.id));
    }
  }

  for (const [name, klasse] of [['reise-morgen', Morgen], ['reise-treffpunkt', Treffpunkt], ['reise-treffpunkt-leiste', TreffpunktLeiste], ['reise-himmel', Himmel]])
    if (!customElements.get(name)) customElements.define(name, klasse);
  window.REISE_HELFER = { morgen, faellig, MOND, test: { strecke, richtung, weite, gehzeit, kompass, dauer, uhrzeit, KLIMA } };
})();
