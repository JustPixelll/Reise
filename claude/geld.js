/*
 * Zahlhilfe von Claude: <reise-geld>
 * Preis eintippen, Eurobetrag, passende Scheine und Wechselgeld sehen. Dazu Trinkgeld für Guide, Fahrer und Crew.
 * Rechnet ohne Netz. Frische Kurse kommen aus Live.rates(), sonst gilt der mitgelieferte Stand.
 * Attribute: land="vn|kh|la", modus="preis|euro|trinkgeld", rolle="guide|fahrer|crew|koffer|zimmer", anzahl="3"
 */
(() => {
  'use strict';

  const { Basis, store, esc } = window.REISE_MODULE.intern;

  /* ---------- Geld ---------- */

  const LAENDER = { vn: 'Vietnam', kh: 'Kambodscha', la: 'Laos' };
  /* Referenzkurse je Euro, falls noch nie welche geladen wurden. Quelle: open.er-api.com */
  const STAND = { date: '2026-12-18', rates: { VND: 27957.53, KHR: 4358.32, LAK: 24015.48, USD: 1.07139 } };
  /* In Kambodschas Geschäften wird ein Dollar mit 4.000 Riel verrechnet, nicht mit dem Tageskurs. */
  const RIEL = 4000;

  const GELD = {
    VND: { kurz: '₫', name: 'Đồng', noten: [500000, 200000, 100000, 50000, 20000, 10000, 5000, 2000, 1000] },
    USD: { kurz: '$', name: 'Dollar', noten: [100, 50, 20, 10, 5, 1] },
    KHR: { kurz: 'Riel', name: 'Riel', noten: [50000, 20000, 10000, 5000, 2000, 1000, 500, 100] },
    LAK: { kurz: 'Kip', name: 'Kip', noten: [100000, 50000, 20000, 10000, 5000, 2000, 1000] }
  };
  const WAEHRUNG = { vn: 'VND', la: 'LAK' };

  /* Farbe und Länge in mm. Nur Vietnams Scheine sind in ihrer echten Farbe gezeichnet. */
  const SCHEIN = {
    VND: {
      500000: ['#2b98a6', 152, 'Hồ Chí Minhs Geburtshaus in Kim Liên'], 200000: ['#bf5738', 148, 'eine Felsinsel in der Hạ-Long-Bucht'], 100000: ['#4f8f57', 144, 'der Literaturtempel in Hanoi'],
      50000: ['#b96f94', 140, 'ein Pavillon am Parfümfluss in Huế'], 20000: ['#3b6fb3', 136, 'die Japanische Brücke in Hội An'], 10000: ['#b08a3a', 132, 'eine Bohrinsel'],
      5000: ['#5d7899', 134], 2000: ['#9b7768', 134], 1000: ['#9a8751', 134]
    },
    USD: ['#5f7a63', 156], KHR: ['#a0763f', 146], LAK: ['#7a6a8c', 150]
  };

  const punkt = n => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, '.');
  const dollar = cent => cent % 100 ? punkt(Math.floor(cent / 100)) + ',' + String(cent % 100).padStart(2, '0') : punkt(cent / 100);
  const euro = e => e < 9.995 ? e.toFixed(2).replace('.', ',') : punkt(e);

  /** Betrag in möglichst wenige Scheine zerlegen. Rückgabe: [[Schein, Anzahl], …] */
  function zerlege(betrag, noten) {
    const aus = [];
    let rest = Math.round(betrag);
    for (const n of noten) {
      const k = Math.floor(rest / n);
      if (k) { aus.push([n, k]); rest -= k * n; }
    }
    return aus;
  }
  const anzahl = teile => teile.reduce((s, t) => s + t[1], 0);

  /** Womit man realistisch zahlt, wenn es nicht passend geht: ein oder zwei Scheine, bei hohen Beträgen so viele wie nötig. Aufsteigend. */
  function angebote(preis, noten) {
    const aus = new Set(), hoechstens = Math.max(2, Math.ceil(preis / noten[0]));
    for (const n of noten) {
      const b = Math.ceil(preis / n) * n;
      if (b > preis && anzahl(zerlege(b, noten)) <= hoechstens) aus.add(b);
    }
    return [...aus].sort((a, b) => a - b).slice(0, 4);
  }

  /** Tippt jemand 85, sind in Vietnam und Laos 85.000 gemeint. Kleinere Beträge gibt es dort praktisch nicht. */
  const lese = (text, waehrung) => {
    if (waehrung === 'USD' || waehrung === 'EUR') return Math.round(parseFloat(String(text || '0').replace(',', '.')) * 100) || 0; // Cent
    const n = parseInt(text || '0', 10) || 0;
    return waehrung !== 'KHR' && n > 0 && n < 1000 ? n * 1000 : n;
  };

  /**
   * Alles zu einem Preis. waehrung: VND, LAK, USD (Preis in Cent) oder KHR.
   * Rückgabe: { passend: [[w, schein, n]], angebote: [{ w, betrag, zurueck: [[w, schein, n]], riel }] }
   */
  function zahle(preis, waehrung) {
    const mit = (w, teile) => teile.map(([n, k]) => [w, n, k]);
    if (!(preis > 0)) return { passend: [], angebote: [] };
    if (waehrung === 'VND' || waehrung === 'LAK') {
      const rund = Math.ceil(preis / 1000) * 1000, noten = GELD[waehrung].noten;
      return { rund, passend: mit(waehrung, zerlege(rund, noten)), angebote: angebote(rund, noten).map(b => ({ w: waehrung, betrag: b, rest: b - rund, zurueck: mit(waehrung, zerlege(b - rund, noten)) })) };
    }
    // Kambodscha: gerechnet wird in Riel, ganze Dollar kommen als Dollar zurück, der Rest als Riel.
    const inRiel = Math.ceil((waehrung === 'USD' ? preis * RIEL / 100 : preis) / 100) * 100;
    const gemischt = r => [...mit('USD', zerlege(Math.floor(r / RIEL), GELD.USD.noten)), ...mit('KHR', zerlege(r % RIEL, GELD.KHR.noten))];
    const aus = angebote(inRiel / RIEL, GELD.USD.noten).map(b => ({ w: 'USD', betrag: b, rest: b * RIEL - inRiel, zurueck: gemischt(b * RIEL - inRiel), riel: b * RIEL - inRiel }));
    if (waehrung === 'KHR') aus.unshift(...angebote(inRiel, GELD.KHR.noten).slice(0, 2).map(b => ({ w: 'KHR', betrag: b, rest: b - inRiel, zurueck: mit('KHR', zerlege(b - inRiel, GELD.KHR.noten)) })));
    return { rund: inRiel, passend: waehrung === 'USD' ? gemischt(inRiel) : mit('KHR', zerlege(inRiel, GELD.KHR.noten)), angebote: aus.slice(0, 4) };
  }

  /* ---------- Trinkgeld ----------
   * Drei Stufen je Tag, Nacht oder Koffer, immer für beide zusammen. Vietnam in Đồng, Kambodscha in Dollar, Laos in Kip.
   * Die Empfehlungen der Veranstalter gehen weit auseinander, die Stufen liegen in der Mitte. */
  const ROLLEN = {
    guide: { name: 'Guide', je: ['Tag', 'Tage'], vn: [250000, 350000, 500000], kh: [10, 15, 20], la: [150000, 250000, 350000] },
    fahrer: { name: 'Fahrer', je: ['Tag', 'Tage'], vn: [120000, 170000, 250000], kh: [5, 7, 10], la: [80000, 120000, 170000] },
    crew: { name: 'Schiffscrew', je: ['Nacht', 'Nächte'], vn: [400000, 550000, 800000] },
    koffer: { name: 'Koffer', je: ['Koffer', 'Koffer'], vn: [20000, 30000, 50000], kh: [1, 1, 2], la: [10000, 20000, 30000] },
    zimmer: { name: 'Zimmer', je: ['Nacht', 'Nächte'], vn: [30000, 50000, 70000], kh: [1, 2, 3], la: [20000, 30000, 50000] }
  };
  const STUFEN = ['Gut', 'Sehr gut', 'Unvergesslich'];
  /** Runder Gesamtbetrag, der sich mit wenigen Scheinen geben lässt. */
  function trinkgeld(land, rolle, n, stufe = 1) {
    const satz = (ROLLEN[rolle] || ROLLEN.guide)[land];
    if (!satz) return 0;
    const roh = satz[stufe] * n;
    if (land === 'kh') return roh;
    const schritt = roh >= 1000000 ? 100000 : roh >= 300000 ? 50000 : 10000;
    return Math.round(roh / schritt) * schritt;
  }
  const QUELLEN = [
    ['Vietnam Tourism · Trinkgeld', 'https://vietnamtourism.com/en/tipping-in-vietnam-2026-when-it-s-insulting-when-it-s-expected'],
    ['Lonely Planet · Trinkgeld in Asien', 'https://www.lonelyplanet.com/articles/tipping-customs-asia'],
    ['Legend Travel · Vietnam, Kambodscha, Laos', 'https://www.legendtravelgroup.com/a/tipping-customs-in-vietnam-cambodia-laos-thailand-the-complete-southeast-asia-guide'],
    ['Adventure Life · Laos', 'https://adventure-life.com/laos/articles/laos-faqs']
  ];

  const GUT = {
    vn: ['Auf Karten steht oft nur 85 oder 85K. Gemeint sind 85.000 Đồng.', 'Sagt den Betrag laut, wenn ihr einen 500.000er gebt, und zählt das Wechselgeld gleich nach.', 'Vor dem Heimflug ausgeben oder zurücktauschen. Außerhalb Vietnams nimmt Đồng kaum jemand.'],
    kh: ['Preise stehen oft in Dollar. Kleines Wechselgeld kommt in Riel, gerechnet mit 4.000 Riel je Dollar.', 'Eingerissene oder bemalte Dollarscheine werden oft abgelehnt. Schaut auch das Wechselgeld an.', 'Riel vor der Ausreise ausgeben, zu Hause lassen sie sich nicht tauschen.'],
    la: ['50K auf der Karte heißt 50.000 Kip.', 'Kip vor dem Abflug ausgeben oder am Flughafen tauschen. Im Ausland sind sie nichts wert.']
  };

  /* ---------- Anzeige ---------- */

  const WEG = '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 5H21V19H8L2 12ZM11.5 9.5l5 5M16.5 9.5l-5 5"/></svg>';

  const wert = (w, n) => w === 'USD' ? n + ' $' : punkt(n);
  function scheinHtml(w, n) {
    const [farbe, mm] = w === 'VND' ? SCHEIN.VND[n] : SCHEIN[w];
    return '<span class="schein" style="--f:' + farbe + ';--mm:' + mm + '"><b>' + wert(w, n) + '</b><i>' + (w === 'USD' ? 'US' : GELD[w].kurz) + '</i></span>';
  }
  const scheineHtml = teile => '<div class="scheine" role="img" aria-label="' + teile.map(([w, n, k]) => k + ' mal ' + wert(w, n) + (w === 'USD' ? '' : ' ' + GELD[w].name)).join(', ') + '">' +
    teile.map(([w, n, k]) => k > 4 ? '<span class="viele"><em>' + k + ' ×</em>' + scheinHtml(w, n) + '</span>' : scheinHtml(w, n).repeat(k)).join('') + '</div>';
  const summe = (w, b) => w === 'USD' ? punkt(b) + ' $' : punkt(b) + ' ' + GELD[w].kurz;
  const zurueckText = a => {
    const d = a.zurueck.filter(t => t[0] === 'USD').reduce((s, t) => s + t[1] * t[2], 0), r = a.zurueck.filter(t => t[0] !== 'USD').reduce((s, t) => s + t[1] * t[2], 0);
    return [d && punkt(d) + ' $', r && punkt(r) + ' ' + GELD[a.w === 'USD' ? 'KHR' : a.w].kurz].filter(Boolean).join(' und ');
  };

  class Geld extends Basis {
    static observedAttributes = ['land', 'modus', 'rolle', 'anzahl'];
    static stil = `
      .buehne{max-width:560px;margin:0 auto;padding:0 0 10px}
      .laender{display:grid;grid-template-columns:1fr 1.25fr 1fr;border-bottom:2px solid var(--kohle)}
      .laender button{min-height:48px;text-align:center;white-space:nowrap;font:400 clamp(15.5px,4.6vw,18px)/1.2 var(--titel);color:var(--leise);border-radius:8px 8px 0 0}
      .laender button[aria-selected=true]{background:var(--kohle);color:#fff}
      .modus{display:grid;grid-template-columns:repeat(3,1fr);gap:4px;margin-top:12px;padding:4px;border-radius:8px;background:#ece7db}
      .modus button{min-height:44px;border-radius:6px;text-align:center;font-weight:600;color:var(--leise)}
      .modus button[aria-selected=true]{background:#fff;color:var(--petrol);box-shadow:0 1px 3px #241f1b26}
      .anzeige{position:relative;min-height:116px;padding:14px 48px 8px;text-align:center}
      .betrag{font:400 clamp(38px,12vw,54px)/1.1 var(--titel);letter-spacing:-.03em;color:var(--petrol);font-variant-numeric:tabular-nums;white-space:nowrap}
      .betrag small{font-size:.5em;letter-spacing:0}.betrag.leer0{color:#b9b09e}
      .euro{margin-top:4px;font-size:21px;font-weight:700;color:var(--rot)}.euro.hinweis{font-size:17px;font-weight:400;color:var(--leise)}
      .loesch{position:absolute;right:0;top:16px;width:44px;height:44px;display:grid;place-items:center;color:var(--leise)}
      .inwas{display:flex;justify-content:center;gap:8px;margin-top:10px}
      .inwas button,.wahl button{min-height:44px;padding:8px 16px;border:1.5px solid #b9b09e;border-radius:22px;background:#fffdf7;text-align:center;white-space:nowrap}
      .inwas [aria-pressed=true],.wahl [aria-pressed=true]{background:var(--petrol);border-color:var(--petrol);color:#fff;font-weight:600}
      .tasten{display:grid;grid-template-columns:repeat(3,1fr);gap:7px}
      .tasten button{min-height:52px;border-radius:8px;background:#f1ebdd;font:400 25px/1 var(--titel);text-align:center;display:grid;place-items:center}
      .tasten button:active{background:#e2d8c1}
      section{margin-top:22px}section h3{font-size:22px;margin-bottom:10px}
      .scheine{display:flex;flex-wrap:wrap;gap:8px}
      .schein{position:relative;flex:none;display:flex;align-items:center;justify-content:space-between;gap:4px;width:calc(var(--mm)*.75px);height:48px;padding:0 8px;border-radius:4px;color:#fff;overflow:hidden;
        background:radial-gradient(circle at calc(100% - 17px) 50%,rgba(255,255,255,.24) 0 13px,transparent 13.5px),repeating-radial-gradient(circle at calc(100% - 17px) 50%,rgba(255,255,255,.13) 0 1px,transparent 1px 5px),var(--f);box-shadow:inset 0 0 0 1.5px rgba(255,255,255,.42),0 1px 3px rgba(36,31,27,.3)}
      .schein b{font:700 16px/1 var(--lauf);letter-spacing:-.01em;text-shadow:0 1px 1px rgba(0,0,0,.3)}.schein i{font:700 12px/1 var(--lauf);opacity:.92;min-width:18px;text-align:center}
      .viele{display:flex;align-items:center;gap:7px}.viele em{font:700 18px/1 var(--lauf)}
      .wahl{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:14px}
      .zurueck{margin-bottom:10px}.zurueck b{color:var(--petrol)}
      .acht{margin-top:16px;padding:2px 0 2px 14px;border-left:4px solid var(--gelb)}
      .rollen{display:flex;flex-wrap:wrap;gap:8px;margin-top:18px}.rollen button{flex:1 1 auto;padding:8px 12px}
      .zaehler{display:grid;grid-template-columns:56px 1fr 56px;align-items:center;margin-top:18px;text-align:center}
      .zaehler button{width:56px;height:56px;border-radius:50%;border:1.5px solid var(--petrol);color:var(--petrol);font:400 30px/1 var(--titel);text-align:center}.zaehler button[disabled]{opacity:.3}
      .zaehler b{font:400 27px/1.2 var(--titel);color:var(--petrol)}
      .stufen{display:grid;grid-template-columns:1fr 1fr 1.25fr;gap:8px;margin-top:18px}.stufen button{padding:8px 4px}
      .tipp .betrag{font-size:clamp(34px,10.5vw,46px);text-align:center;margin-top:20px}.tipp .euro{text-align:center;margin-bottom:16px}.tipp .scheine{justify-content:center}
      .regeln{margin-top:22px}.regeln li{padding-left:16px;border-left:4px solid var(--gelb)}.regeln li+li{margin-top:12px}
      details{margin-top:16px;border-top:1px solid var(--linie)}summary{min-height:52px;display:flex;align-items:center;cursor:pointer;font-weight:600;color:var(--petrol)}
      summary::after{content:"";width:9px;height:9px;margin:0 6px 4px auto;border:solid currentColor;border-width:0 2px 2px 0;transform:rotate(45deg)}details[open] summary::after{transform:rotate(-135deg);margin-bottom:-4px}summary::-webkit-details-marker{display:none}
      .alle li{display:grid;grid-template-columns:120px 1fr;gap:14px;align-items:center;padding:9px 0}.alle span span{display:block;color:var(--leise);font-size:16px;line-height:1.35}
      .kurs input{display:block;width:100%;margin:8px 0 12px;padding:12px 14px;border:1.5px solid #b9b09e;border-radius:6px;background:#fffdf7;font:400 17px/1.4 var(--lauf);color:var(--kohle)}
      .kurs label{display:block;font-weight:600;margin-top:12px}details a{color:var(--petrol);display:inline-block;padding:7px 0}
      @media(max-width:350px){.schein{width:calc(var(--mm)*.64px)}.tasten button{min-height:48px}.modus button{font-size:15px}}
    `;

    get land() { const a = this.getAttribute('land'); return this._land || (LAENDER[a] ? a : 'vn'); }
    get modus() { const a = this.getAttribute('modus'); return this._modus || (['euro', 'trinkgeld'].includes(a) ? a : 'preis'); }
    /** Währung, in der gerade getippt wird. */
    get waehrung() { return this.modus === 'euro' ? 'EUR' : this.land === 'kh' ? (store.get('geld:kh', 'USD') === 'KHR' ? 'KHR' : 'USD') : WAEHRUNG[this.land]; }
    attributeChangedCallback() { this._land = this._modus = this._rolle = this._n = null; if (this.isConnected) this.zeige(); }
    connectedCallback() {
      super.connectedCallback();
      if (!window.Live) return;
      Live.rates().then(r => { this.kurse = r; if (this.isConnected) this.rechne(); }).catch(() => {});
    }
    kurs(w) {
      const eigen = +store.get('kurs:' + w, 0);
      return eigen > 0 ? eigen : (this.kurse || STAND).rates[w];
    }
    inEuro(b, w) { return w === 'USD' ? b / 100 / this.kurs('USD') : w === 'KHR' ? b / RIEL / this.kurs('USD') : b / this.kurs(w); }

    zeige() {
      const land = this.land, modus = this.modus;
      if (this.eingabe === undefined) this.eingabe = '';
      this.male('<div class="laender" role="tablist" aria-label="Land">' + Object.entries(LAENDER).map(([k, v]) => '<button role="tab" aria-selected="' + (k === land) + '" data-l="' + k + '">' + v + '</button>').join('') + '</div>' +
        '<div class="modus" role="tablist" aria-label="Was wollt ihr wissen?">' + [['preis', 'Preis'], ['euro', 'Euro'], ['trinkgeld', 'Trinkgeld']].map(([k, v]) => '<button role="tab" aria-selected="' + (k === modus) + '" data-m="' + k + '">' + v + '</button>').join('') + '</div>' +
        (modus === 'trinkgeld' ? '<div class="tipp"></div>' : this.rechnerHtml()) +
        '<details class="alle"><summary>Die Scheine im Überblick</summary><ul>' + this.ueberblick() + '</ul>' + (land === 'la' ? '' : '<a href="' + (land === 'vn' ? 'https://www.vietnamtourism.com/en/the-vietnamese-dong-explained-notes-zeros-and-how-not-to-overpay' : 'https://en.wikipedia.org/wiki/Cambodian_riel') + '" target="_blank" rel="noopener noreferrer">Quelle</a>') + '</details>' +
        '<details class="kurs"><summary>Wechselkurs</summary><div></div></details>');
      this.beiKlick('[data-l]', el => { this._land = el.dataset.l; this.eingabe = ''; this._rolle = null; this.zeige(); });
      this.beiKlick('[data-m]', el => { this._modus = el.dataset.m; this.eingabe = ''; this.zeige(); });
      this.beiKlick('[data-inwas]', el => { store.set('geld:kh', el.dataset.inwas); this.eingabe = ''; this.zeige(); });
      this.beiKlick('[data-t]', el => this.taste(el.dataset.t));
      this.rechne();
    }

    rechnerHtml() {
      const w = this.waehrung, komma = w === 'USD' || w === 'EUR';
      return (this.land === 'kh' && this.modus === 'preis' ? '<div class="inwas" role="group" aria-label="Der Preis steht in">' + [['USD', 'Preis in Dollar'], ['KHR', 'Preis in Riel']].map(([k, v]) => '<button aria-pressed="' + (w === k) + '" data-inwas="' + k + '">' + v + '</button>').join('') + '</div>' : '') +
        '<div class="anzeige" aria-live="polite"><p class="betrag"></p><p class="euro"></p><button class="loesch" data-t="C" aria-label="Alles löschen" hidden><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6 18 18M18 6 6 18"/></svg></button></div>' +
        '<div class="tasten">' + ['1', '2', '3', '4', '5', '6', '7', '8', '9', komma ? ',' : '000', '0', 'W'].map(t => '<button data-t="' + t + '"' + (t === 'W' ? ' aria-label="Letzte Ziffer löschen"' : t === '000' ? ' aria-label="Drei Nullen"' : '') + '>' + (t === 'W' ? WEG : t) + '</button>').join('') + '</div><div class="ergebnis"></div>';
    }

    taste(t) {
      const komma = this.waehrung === 'USD' || this.waehrung === 'EUR';
      let e = this.eingabe;
      if (t === 'C') e = '';
      else if (t === 'W') e = e.slice(0, -1);
      else if (t === ',') { if (!e.includes(',')) e = (e || '0') + ','; }
      else if (t === '000') { if (e && e !== '0') e += '000'; }
      else if (!(komma && /,\d\d$/.test(e))) e = e === '0' ? t : e + t;
      if (e.replace(/,.*/, '').length <= (komma ? 5 : 8)) this.eingabe = e;
      this.gibt = null;
      this.rechne();
    }

    rechne() {
      if (!this.buehne.firstChild) return;
      this.zeigeKurs();
      if (this.modus === 'trinkgeld') { this.zeigeTrinkgeld(); return; }
      const w = this.waehrung, b = lese(this.eingabe, w), land = this.land, $b = this.$('.betrag'), $e = this.$('.euro'), aus = this.$('.ergebnis');
      const zeichen = w === 'EUR' ? '€' : GELD[w].kurz, roh = this.eingabe;
      $b.innerHTML = (w === 'USD' || w === 'EUR' ? esc(roh.replace(/^\d+/, x => punkt(+x)) || '0') : punkt(b)) + ' <small>' + zeichen + '</small>';
      $b.classList.toggle('leer0', !b);
      $e.classList.toggle('hinweis', !b);
      this.$('.loesch').hidden = !roh;
      if (!b) {
        $e.textContent = w === 'EUR' ? 'Wie viel Euro wollt ihr umrechnen?' : w === 'USD' || w === 'KHR' ? 'Was soll es kosten?' : 'Was soll es kosten? 85 reicht für 85.000.';
        aus.innerHTML = '<ul class="regeln">' + GUT[land].map(t => '<li>' + esc(t) + '</li>').join('') + '</ul>';
        return;
      }
      if (w === 'EUR') {
        const e = b / 100;
        $e.textContent = land === 'kh' ? 'etwa ' + punkt(e * this.kurs('USD')) + ' $ oder ' + punkt(Math.round(e * this.kurs('USD') * RIEL / 1000) * 1000) + ' Riel' : 'etwa ' + punkt(Math.round(e * this.kurs(w === 'EUR' ? WAEHRUNG[land] : w) / 1000) * 1000) + ' ' + GELD[WAEHRUNG[land]].kurz;
        aus.innerHTML = '<p class="leise" style="margin-top:16px">Der Automat rundet auf seine Scheine und rechnet meist eine Gebühr dazu. Bietet er an, gleich in Euro abzurechnen, lehnt das ab. Der Kurs eurer Bank ist fast immer besser.</p>';
        return;
      }
      const e = this.inEuro(b, w), z = zahle(b, w);
      $e.textContent = 'etwa ' + euro(e) + ' €';
      const a = z.angebote.find(x => x.w + x.betrag === this.gibt) || z.angebote[0];
      const blau = w === 'VND' && [...z.passend, ...(a ? [[a.w, a.betrag, 1], ...a.zurueck] : [])].some(t => t[1] === 20000 || t[1] === 500000);
      aus.innerHTML = (e > 250 ? '<p class="acht">Das sind über 250 Euro. Stimmt die Zahl der Nullen?</p>' : '') +
        '<section><h3>Passend zahlen</h3>' + scheineHtml(z.passend) + '</section>' +
        (a ? '<section><h3>Oder ihr gebt</h3><div class="wahl">' + z.angebote.map(x => '<button aria-pressed="' + (x === a) + '" data-gibt="' + x.w + x.betrag + '">' + summe(x.w, x.betrag) + '</button>').join('') + '</div>' +
          '<p class="zurueck">Dann bekommt ihr <b>' + zurueckText(a) + '</b> zurück.' + (a.w === 'USD' && a.zurueck.some(t => t[0] === 'USD') ? ' Oder alles in Riel: ' + punkt(a.riel) + '.' : '') + '</p>' + scheineHtml(a.zurueck) + '</section>' : '') +
        (blau ? '<p class="acht">20.000 und 500.000 sind beide blau. Zählt vor dem Zahlen die Nullen.</p>' : '');
      this.beiKlick('[data-gibt]', el => { this.gibt = el.dataset.gibt; this.rechne(); });
    }

    ueberblick() {
      const zeile = (w, n, text) => '<li>' + scheinHtml(w, n) + '<span>' + text + '</span></li>';
      const land = this.land, w = WAEHRUNG[land];
      const e = (n, x) => 'etwa ' + euro(this.inEuro(x === 'USD' ? n * 100 : n, x)) + ' €';
      if (land === 'kh') return [100, 50, 20, 10, 5, 1].map(n => zeile('USD', n, e(n, 'USD'))).join('') + GELD.KHR.noten.slice(0, 6).map(n => zeile('KHR', n, e(n, 'KHR'))).join('') + '<li style="display:block" class="leise">Die Zeichnungen zeigen nur den Wert, nicht die echten Farben.</li>';
      if (land === 'la') return GELD.LAK.noten.map(n => zeile(w, n, e(n, w))).join('') + '<li style="display:block" class="leise">Die Zeichnungen zeigen nur den Wert, nicht die echten Farben.</li>';
      return GELD.VND.noten.map(n => zeile(w, n, e(n, w) + (SCHEIN.VND[n][2] ? '<span>Hinten: ' + esc(SCHEIN.VND[n][2]) + '</span>' : ''))).join('');
    }

    zeigeKurs() {
      const box = this.$('.kurs div');
      if (!box || box.contains(this.wurzel.activeElement)) return;
      const w = this.land === 'kh' ? 'USD' : WAEHRUNG[this.land], k = this.kurse || STAND, eigen = +store.get('kurs:' + w, 0);
      const datum = new Date(k.date + 'T12:00Z').toLocaleDateString('de-AT', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
      const zahl = n => w === 'USD' ? n.toFixed(3).replace('.', ',') : punkt(n);
      box.innerHTML = '<p>1 Euro sind ' + zahl(this.kurs(w)) + ' ' + GELD[w].name + '. ' + (eigen ? 'Das ist euer eigener Kurs.' : 'Referenzkurs vom ' + datum + ', ohne Gebühren.') + '</p>' +
        '<label>Eigener Kurs je Euro, zum Beispiel vom Geldwechsel<input inputmode="decimal" maxlength="12" value="' + (eigen ? zahl(eigen) : '') + '"></label>' +
        '<button class="leer" data-neu>Kurs aus dem Netz holen</button><p><a href="https://www.exchangerate-api.com" target="_blank" rel="noopener noreferrer">Rates By Exchange Rate API</a></p>';
      box.querySelector('input').addEventListener('change', e => {
        const n = parseFloat(w === 'USD' ? e.target.value.replace(',', '.') : e.target.value.replace(/[.\s]/g, '').replace(',', '.'));
        const basis = (this.kurse || STAND).rates[w];
        store.set('kurs:' + w, n > basis / 2 && n < basis * 2 ? n : 0);
        e.target.blur(); this.zeige(); this.$('.kurs').open = true;
      });
      box.querySelector('[data-neu]').addEventListener('click', async e => {
        const el = e.currentTarget;
        el.textContent = 'Wird geladen …'; el.disabled = true;
        try { this.kurse = await Live.rates({ refresh: true }); store.set('kurs:' + w, 0); el.textContent = this.kurse.stale ? 'Gerade kein Netz' : 'Kurs ist aktuell'; }
        catch { el.textContent = 'Gerade kein Netz'; }
        setTimeout(() => { if (this.isConnected) this.rechne(); }, 1600);
      });
    }

    zeigeTrinkgeld() {
      const land = this.land, da = Object.keys(ROLLEN).filter(k => ROLLEN[k][land]), wunsch = this._rolle || this.getAttribute('rolle');
      const rolle = da.includes(wunsch) ? wunsch : 'guide', r = ROLLEN[rolle];
      const n = this._n || Math.min(14, Math.max(1, +this.getAttribute('anzahl') || 1)), s = this._stufe ?? 1;
      const b = trinkgeld(land, rolle, n, s), w = land === 'kh' ? 'USD' : WAEHRUNG[land];
      this.$('.tipp').innerHTML = '<div class="rollen wahl" role="group" aria-label="Für wen?">' + da.map(k => '<button aria-pressed="' + (k === rolle) + '" data-r="' + k + '">' + ROLLEN[k].name + '</button>').join('') + '</div>' +
        '<div class="zaehler"><button data-n="-1" aria-label="Weniger"' + (n < 2 ? ' disabled' : '') + '>−</button><b aria-live="polite">' + n + ' ' + r.je[n === 1 ? 0 : 1] + '</b><button data-n="1" aria-label="Mehr"' + (n > 13 ? ' disabled' : '') + '>+</button></div>' +
        '<div class="stufen wahl" role="group" aria-label="Wie war es?">' + STUFEN.map((t, i) => '<button aria-pressed="' + (i === s) + '" data-s="' + i + '">' + t + '</button>').join('') + '</div>' +
        '<p class="betrag">' + punkt(b) + ' <small>' + GELD[w].kurz + '</small></p><p class="euro">etwa ' + euro(this.inEuro(w === 'USD' ? b * 100 : b, w)) + ' €, von euch beiden zusammen</p>' + scheineHtml(zerlege(b, GELD[w].noten).map(([x, k]) => [w, x, k])) +
        '<ul class="regeln"><li>Trinkgeld ist freiwillig. Empfiehlt eure Reiseleitung etwas anderes, gilt das.</li>' +
        (rolle === 'guide' || rolle === 'fahrer' ? '<li>Am letzten gemeinsamen Tag geben, jedem sein eigenes Kuvert, am besten mit beiden Händen.</li>' : '') +
        (rolle === 'crew' ? '<li>Fragt an der Rezeption, ob es schon im Preis steckt. Sonst gibt es meist eine gemeinsame Box für die ganze Crew.</li>' : '') +
        (land === 'kh' ? '<li>Nehmt saubere Dollarscheine ohne Risse.</li>' : '') + '</ul>' +
        '<details><summary>Quellen</summary>' + QUELLEN.map(([t, u]) => '<a href="' + u + '" target="_blank" rel="noopener noreferrer">' + esc(t) + '</a>').join('<br>') + '</details>';
      this.beiKlick('[data-r]', el => { this._rolle = el.dataset.r; this._n = null; this.removeAttribute('anzahl'); this.rechne(); });
      this.beiKlick('[data-n]', el => { this._rolle = rolle; this._n = n + +el.dataset.n; this.rechne(); });
      this.beiKlick('[data-s]', el => { this._stufe = +el.dataset.s; this.rechne(); });
    }
  }

  if (!customElements.get('reise-geld')) customElements.define('reise-geld', Geld);
  window.REISE_GELD = { trinkgeld, GELD, ROLLEN, test: { zerlege, angebote, zahle, lese, punkt, euro, dollar, STAND, SCHEIN } };
})();
