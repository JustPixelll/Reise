/*
 * Postkarte von Claude: <reise-postkarte>
 * Aus einem Foto des Fotopasses wird eine Ansichtskarte mit Briefmarke und Ortsstempel, zum Verschicken per WhatsApp.
 * Öffnen mit REISE_FOTOBUCH.postkarte() oder REISE_FOTOBUCH.postkarte(fotoId). Das Bild entsteht am Gerät.
 */
(() => {
  'use strict';

  const { Basis, ORTE, INK, MOTIVE, store, esc, namen, hatNamen, tagHeute } = window.REISE_MODULE.intern;
  const { lager, tage, reise, datei, foto, motivBild, stempelBild, absatz, umbruch, schrift, schriften, zeile, ortsbild, FARBE, TITEL } = window.REISE_FOTOBUCH.intern;

  /* ---------- Textvorschläge, einer genügt ---------- */

  const TEXTE = {
    hanoi: ['Wir haben eine Straße überquert. Es war das größte Abenteuer bisher.', 'Hier sitzt man auf Puppenstubenhockern und isst wie ein Kaiser.', 'Der Kaffee kommt mit Ei. Wir bleiben noch.'],
    lanha: ['Tausend Inseln, und wir haben nichts vor.', 'Aufgewacht, hinausgeschaut, sprachlos gewesen.', 'Heute war das Lauteste ein Vogel.'],
    cantho: ['Frühstück auf dem Fluss, mit Blick auf noch mehr Fluss.', 'Wir haben Obst gegessen, dessen Namen wir nicht aussprechen können.', 'Im Mekongdelta fährt sogar der Einkauf mit dem Boot.'],
    saigon: ['Millionen Mopeds, und alle waren vor uns da.', 'Eiskaffee kann man hier zu jeder Tageszeit rechtfertigen.', 'Die Stadt schläft nicht. Wir schon, und zwar sehr gut.'],
    muine: ['Wir tun nichts, und das sehr gründlich.', 'Sand in den Schuhen, Salz auf der Haut, kein Termin.', 'Das Meer lässt schön grüßen.'],
    siemreap: ['Diese Steine lächeln seit achthundert Jahren. Heute auch wir.', 'Wir haben uns vor einem Baum sehr klein gefühlt.', 'So früh aufgestanden sind wir zuletzt für den Flug. Es hat sich ausgezahlt.'],
    luang: ['Hier geht sogar der Fluss langsam.', 'Goldene Dächer, orange Roben, und wir dazwischen.', 'Wir haben das Wort Eile aus dem Koffer genommen.']
  };
  const IMMER = ['Es geht uns gut, das Essen ist fantastisch, und wir denken an euch.', 'Schön wäre es, wenn ihr jetzt auch da wärt.'];
  const LAND = { vn: 'VIỆT NAM', kh: 'KAMPUCHEA', la: 'LAO' };
  const landVon = id => id === 'siemreap' ? 'kh' : id === 'luang' ? 'la' : 'vn';
  const GRUND = { hanoi: '#f2cf86', lanha: '#cfe0d8', cantho: '#f3d8cc', saigon: '#f2cf86', muine: '#cfe0d8', siemreap: '#f3d8cc', luang: '#dfe9dc' };

  /* ---------- Zeichnen ---------- */

  const B = 1200, H = 1600;

  /** Briefmarke mit gezähntem Rand */
  async function marke(x, o, mx, my, b, h) {
    x.save();
    x.translate(mx, my);
    x.shadowColor = 'rgba(36,31,27,.28)'; x.shadowBlur = 14; x.shadowOffsetY = 4;
    x.fillStyle = '#fffdf7'; x.fillRect(0, 0, b, h);
    x.shadowColor = 'transparent';
    const r = 8, nx = Math.round(b / 23), ny = Math.round(h / 23);
    x.fillStyle = FARBE.hell;
    const loch = (cx, cy) => { x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill(); };
    for (let i = 0; i <= nx; i++) { loch(i * b / nx, 0); loch(i * b / nx, h); }
    for (let i = 0; i <= ny; i++) { loch(0, i * h / ny); loch(b, i * h / ny); }
    const p = 22;
    x.fillStyle = GRUND[o.id]; x.fillRect(p, p, b - 2 * p, h - 2 * p);
    const m = b - 2 * p - 34;
    x.drawImage(await motivBild(o.motiv), (b - m) / 2, p + 52, m, m);
    x.fillStyle = FARBE.petrol; x.textAlign = 'center';
    zeile(x, LAND[landVon(o.id)], 27, 'DM,system-ui,sans-serif', b - 2 * p - 20, 18);
    x.fillText(LAND[landVon(o.id)], b / 2, p + 38);
    zeile(x, o.name, 32, TITEL, b - 2 * p - 16, 20);
    x.fillText(o.name, b / 2, h - p - 16);
    x.restore();
  }

  /** k: { ort, tag, bild (Foto aus dem Fotopass) oder null, text, gruss } */
  async function zeichne(k) {
    await schriften();
    const c = document.createElement('canvas'), x = c.getContext('2d'), o = ORTE.find(q => q.id === k.ort) || ORTE[0];
    c.width = B; c.height = H;
    const R = 56, hoch = 930, unten = R + hoch + 62;
    x.fillStyle = FARBE.hell; x.fillRect(0, 0, B, H);
    if (k.bild) await foto(x, k.bild, R, R, B - 2 * R, hoch);
    else {
      const i = new Image(); i.src = ortsbild(o.id); await i.decode();
      const f = Math.max((B - 2 * R) / i.naturalWidth, hoch / i.naturalHeight), w = (B - 2 * R) / f, h = hoch / f;
      x.drawImage(i, (i.naturalWidth - w) / 2, (i.naturalHeight - h) / 2, w, h, R, R, B - 2 * R, hoch);
    }
    const g = x.createLinearGradient(0, R + hoch - 420, 0, R + hoch);
    g.addColorStop(0, 'rgba(9,30,31,0)'); g.addColorStop(1, 'rgba(9,30,31,.74)');
    x.fillStyle = g; x.fillRect(R, R + hoch - 420, B - 2 * R, 420);
    x.fillStyle = '#fffaf0'; x.textAlign = 'left'; x.textBaseline = 'alphabetic';
    const gross = zeile(x, o.name, 168, TITEL, B - 2 * R - 100, 90);
    x.fillText(o.name, R + 46, R + hoch - 54);
    schrift(x, 50, TITEL); x.fillText('Grüße aus', R + 52, R + hoch - 66 - gross * .86);

    // Rückseite gleich darunter: links die Nachricht, rechts Marke und Stempel
    const spalte = 620, platz = H - unten - 120;
    let px = 60, zeilen;
    do { schrift(x, px, TITEL); zeilen = umbruch(x, k.text, spalte).length; } while (zeilen * px * 1.36 > platz && (px -= 2) > 28);
    const y = absatz(x, k.text, R + 6, unten + px * .8, spalte, px, px * 1.36, { art: TITEL, farbe: FARBE.kohle, max: Math.floor(platz / (px * 1.36)) });
    if (k.gruss) { zeile(x, k.gruss, 38, TITEL, spalte, 26); x.fillStyle = FARBE.rot; x.fillText(k.gruss, R + 6, Math.min(H - 62, y + 26)); }
    x.fillStyle = '#d9cfba'; x.fillRect(R + spalte + 46, unten, 2, H - unten - 70);
    await marke(x, o, B - R - 284, unten - 6, 284, 348);
    x.save();
    x.translate(B - R - 330, unten + 366); x.rotate(-.2); x.globalAlpha = .86; x.globalCompositeOperation = 'multiply';
    x.drawImage(await stempelBild(o, k.tag, INK[o.id]), -138, -138, 276, 276);
    x.restore();
    return c;
  }

  /* ---------- Oberfläche ---------- */

  const KREUZ = '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6 18 18M18 6 6 18"/></svg>';

  class Postkarte extends Basis {
    static stil = `
      :host{display:contents}
      .seite{width:100vw;height:100dvh;background:var(--papier);overflow:auto}
      .innen{max-width:560px;margin:0 auto;padding:calc(8px + env(safe-area-inset-top)) 18px calc(28px + env(safe-area-inset-bottom))}
      .kopf h2{font-size:27px}.kopf .zu{margin:0 -10px 0 0}
      .fotos{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin:12px 0 26px}.fotos.orte{grid-template-columns:1fr 1fr}
      .fotos button{position:relative;aspect-ratio:1;border-radius:6px;overflow:hidden;background:#e9dfc8}.fotos.orte button{aspect-ratio:1.5}
      .fotos img{display:block;width:100%;height:100%;object-fit:cover}.fotos.orte span{position:absolute;inset:auto 0 0;padding:26px 12px 9px;color:#fff;font:400 20px/1.2 var(--titel);background:linear-gradient(transparent,rgba(9,30,31,.8))}
      .schau{display:block;width:auto;max-width:100%;height:min(58dvh,480px);aspect-ratio:3/4;margin:4px auto 16px;border-radius:5px;background:#fffaf0;box-shadow:0 5px 24px rgba(36,31,27,.24)}
      textarea,input[type=text]{display:block;width:100%;margin-top:6px;padding:12px 14px;border:1.5px solid #b9b09e;border-radius:6px;background:#fffdf7;color:var(--kohle);font:400 17px/1.4 var(--lauf)}textarea{min-height:88px;resize:vertical}
      .feld{display:block;margin-top:14px;font-weight:600}.reihe{display:flex;flex-wrap:wrap;gap:0 24px;margin-top:4px}
      .voll{margin-top:14px;min-height:58px}.meldung{margin-top:12px;text-align:center;color:var(--leise)}
    `;
    zeige() { /* zeichnet nur den Dialog */ }

    async oeffne(id) {
      await lager.lade().catch(() => {});
      const d = this.d = this.dialog('<div class="innen"></div>', 'seite');
      d.setAttribute('aria-label', 'Postkarte');
      d.addEventListener('close', () => this.remove());
      const b = id && lager.bilder.find(x => x.id === id);
      if (b) this.schreibe(this.ausFoto(b)); else this.waehle();
    }
    ausFoto(b) {
      const t = tage(lager.bilder, lager.zitate).find(x => x.tag === b.tag);
      return { bild: b, ort: t ? t.ort : 'hanoi', tag: /^\d{4}/.test(b.tag) ? b.tag : tagHeute(), text: b.text || '' };
    }
    waehle() {
      const innen = this.d.querySelector('.innen'), r = reise(), h = tagHeute();
      const hier = r && (tage().find(x => x.tag === h) || {}).ort;
      const orte = hier ? [hier, ...ORTE.map(o => o.id).filter(o => o !== hier)] : ORTE.map(o => o.id);
      innen.innerHTML = '<div class="kopf"><h2>Postkarte nach Hause</h2><button class="zu" data-zu aria-label="Schließen">' + KREUZ + '</button></div>' +
        (lager.bilder.length ? '<p>Welches Foto soll verreisen?</p><div class="fotos">' + lager.bilder.slice().reverse().slice(0, 60).map(b => '<button data-b="' + b.id + '" aria-label="Foto auswählen"><img loading="lazy" alt="" src="' + lager.klein(b) + '"></button>').join('') + '</div><p>Oder ein gezeichnetes Motiv:</p>'
          : '<p>Sobald ihr Fotos im Fotopass habt, könnt ihr sie hier verschicken. Bis dahin gibt es diese Motive.</p>') +
        '<div class="fotos orte">' + orte.map(o => '<button data-o="' + o + '"><img loading="lazy" alt="" src="' + ortsbild(o) + '"><span>' + ORTE.find(x => x.id === o).name + '</span></button>').join('') + '</div>';
      innen.querySelectorAll('[data-b]').forEach(el => el.addEventListener('click', () => {
        const b = lager.bilder.find(x => x.id === el.dataset.b);
        if (!b) return this.waehle();
        this.schreibe(this.ausFoto(b));
      }));
      innen.querySelectorAll('[data-o]').forEach(el => el.addEventListener('click', () => this.schreibe({ bild: null, ort: el.dataset.o, tag: h, text: '' })));
      this.d.scrollTop = 0;
    }
    schreibe(k) {
      const innen = this.d.querySelector('.innen'), vorschlaege = [...TEXTE[k.ort], ...IMMER];
      let nr = 0;
      k.text = k.text || vorschlaege[0];
      k.gruss = store.get('kartengruss', hatNamen() ? namen().join(' und ') : '');
      innen.innerHTML = '<div class="kopf"><h2>Postkarte nach Hause</h2><button class="zu" data-zu aria-label="Schließen">' + KREUZ + '</button></div>' +
        '<canvas class="schau" width="600" height="800" role="img" aria-label="Vorschau der Postkarte"></canvas>' +
        '<button class="voll rot" data-los>Verschicken</button><p class="meldung" role="status">Wählt danach WhatsApp und die Person aus.</p>' +
        '<label class="feld">Eure Nachricht<textarea maxlength="260"></textarea></label><div class="reihe"><button class="text" data-neu>Anderer Vorschlag</button><button class="text" data-foto>Anderes Bild</button></div>' +
        '<label class="feld">Unterschrift<input type="text" maxlength="60" placeholder="Eure Namen"></label>';
      const t = innen.querySelector('textarea'), u = innen.querySelector('input'), schau = innen.querySelector('canvas'), los = innen.querySelector('[data-los]'), meldung = innen.querySelector('.meldung');
      t.value = k.text; u.value = k.gruss;
      let lauf = 0, warte = 0;
      const male = async () => {
        const n = ++lauf, c = await zeichne(k).catch(() => null);
        if (!c || n !== lauf || !this.d.open) return;
        const x = schau.getContext('2d');
        x.imageSmoothingQuality = 'high'; x.drawImage(c, 0, 0, 600, 800); c.width = 0;
      };
      const bald = () => { clearTimeout(warte); warte = setTimeout(male, 260); };
      t.addEventListener('input', () => { k.text = t.value.trim(); bald(); });
      u.addEventListener('input', () => { k.gruss = u.value.trim(); store.set('kartengruss', k.gruss); bald(); });
      innen.querySelector('[data-neu]').addEventListener('click', () => {
        do nr = (nr + 1) % vorschlaege.length; while (vorschlaege[nr] === t.value);
        k.text = t.value = vorschlaege[nr]; male();
      });
      innen.querySelector('[data-foto]').addEventListener('click', () => this.waehle());
      los.addEventListener('click', async () => {
        los.disabled = true; meldung.textContent = 'Die Karte wird fertig gemacht …';
        try {
          const c = await zeichne(k), blob = await new Promise((ok, nein) => c.toBlob(b => b ? ok(b) : nein(new Error('leer')), 'image/jpeg', .9));
          const e = await datei(blob, 'Postkarte_' + k.ort + '_' + k.tag + '.jpg', 'teilen');
          meldung.textContent = e === 'abgebrochen' ? 'Nicht verschickt. Die Karte wartet hier.' : e === 'gesichert' ? 'Die Karte liegt bei euren Downloads.' : 'Gute Reise, kleine Karte.';
        } catch (e) { meldung.textContent = e.code === 'androidVersion' ? e.message : 'Das hat nicht geklappt. Bitte noch einmal versuchen.'; }
        los.disabled = false;
      });
      this.d.scrollTop = 0;
      male();
    }
  }

  if (!customElements.get('reise-postkarte')) customElements.define('reise-postkarte', Postkarte);
  window.REISE_FOTOBUCH.postkarte = id => {
    const e = document.createElement('reise-postkarte');
    document.body.append(e);
    return e.oeffne(id);
  };
  window.REISE_POSTKARTE = { TEXTE, zeichne, MOTIVE };
})();
