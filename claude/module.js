/*
 * Reise-Module von Claude: <reise-spiele> <reise-sprache> <reise-post>, dazu Holzschnitte und Stempel
 * Ein klassisches Skript ohne Abhängigkeiten, ohne Build, ohne Netzzugriff.
 * Schnittstelle und Datenformate: siehe CLAUDE.md
 * Bildsprache: Đông-Hồ-Holzschnitt. Flächige Naturfarben, leicht verrutschter Druck, dunkle Kontur.
 */
(() => {
  'use strict';

  /* ---------- Werkzeug ---------- */

  const PREFIX = 'reise:claude:v1:';
  const memory = {};
  const store = {
    get(key, fallback) {
      try {
        const raw = localStorage.getItem(PREFIX + key);
        if (raw !== null) return JSON.parse(raw);
      } catch { /* Privatmodus oder defekter Eintrag */ }
      return key in memory ? memory[key] : fallback;
    },
    set(key, value) {
      memory[key] = value;
      try { localStorage.setItem(PREFIX + key, JSON.stringify(value)); } catch { /* bleibt im Speicher */ }
    }
  };

  const esc = value => String(value ?? '').replace(/[&<>"']/g, c =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const ruhig = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const warte = ms => new Promise(r => setTimeout(r, ruhig() ? Math.min(ms, 60) : ms));
  const mische = list => {
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  /* Kalendertag am Reiseziel (UTC+7), wie in der App */
  const tagHeute = () => new Date(Date.now() + 7 * 36e5).toISOString().slice(0, 10);
  const datumLang = iso => {
    const [y, m, d] = iso.split('-').map(Number);
    return new Date(y, m - 1, d).toLocaleDateString('de-AT', { weekday: 'long', day: 'numeric', month: 'long' });
  };
  const datumKurz = iso => iso.split('-').reverse().join('.');
  /* Private Daten: entweder window.REISE_PRIVAT oder das in Lotus geöffnete Geschenk (Variable trip).
   * Gelesen wird erst beim Anzeigen, gespeichert wird davon nichts. */
  const privat = () => {
    if (window.REISE_PRIVAT) return window.REISE_PRIVAT;
    let t = null;
    try { t = trip; } catch { /* Lotus nicht geladen */ } // eslint-disable-line no-undef
    if (!t || !Array.isArray(t.days)) return {};
    const land = id => id === 'siemreap' ? 'kh' : id === 'luang' ? 'la' : 'vn';
    return {
      namen: String(t.name || '').split(/\s*(?:,|&|\+|\bund\b)\s*/).filter(Boolean),
      adressen: Object.entries(t.hotels || {}).map(([id, h]) => ({ land: land(id), ort: id, name: h.name, adresse: h.address })),
      briefe: (t.letters || []).map((text, i) => {
        const tag = new Date(Date.parse(t.start + 'T00:00Z') + i * 864e5).toISOString().slice(0, 10);
        return { datum: tag, ort: (t.days[i] || {}).id, titel: (t.days[i] || {}).title, text, von: t.from && !String(text).trim().endsWith(t.from) ? 'Euer ' + t.from : '' };
      })
    };
  };
  const hatNamen = () => { const n = privat().namen; return Array.isArray(n) && n.length >= 2; };
  const namen = () => hatNamen() ? privat().namen.slice(0, 2).map(String) : ['Rot', 'Petrol'];

  const ORTE = [
    { id: 'hanoi', name: 'Hanoi', lokal: 'HÀ NỘI', land: 'VIỆT NAM', motiv: 'schildkroete', form: 'rund' },
    { id: 'lanha', name: 'Lan-Hạ-Bucht', lokal: 'VỊNH LAN HẠ', land: 'VIỆT NAM', motiv: 'bucht', form: 'achteck' },
    { id: 'cantho', name: 'Cần Thơ', lokal: 'CẦN THƠ', land: 'MEKONG', motiv: 'sampan', form: 'oval' },
    { id: 'saigon', name: 'Saigon', lokal: 'SÀI GÒN', land: 'VIỆT NAM', motiv: 'phin', form: 'tor' },
    { id: 'muine', name: 'Mũi Né', lokal: 'MŨI NÉ', land: 'PHAN THIẾT', motiv: 'korbboot', form: 'rund' },
    { id: 'siemreap', name: 'Siem Reap', lokal: 'SIEM REAP', land: 'KAMPUCHEA', motiv: 'angkor', form: 'tor' },
    { id: 'luang', name: 'Luang Prabang', lokal: 'LUANG PRABANG', land: 'LAO', motiv: 'wat', form: 'sechseck' }
  ];

  /* ---------- Holzschnitte ----------
   * f: Farbflächen (leicht versetzt gedruckt), l: Konturen, k: volle Flächen in Konturfarbe.
   * Klassen: a Petrol, b Rot, c Gelb, d Grün, e Papier, g Altrosa
   */
  const MOTIVE = {
    hut: {
      name: 'Nón lá', text: 'Wörtlich „Blätterhut“. Schützt vor Sonne und Regen und dient notfalls als Einkaufskorb.',
      f: '<path class="c" d="M50 20 94 66Q50 86 6 66Z"/>',
      l: '<path d="M50 20 94 66Q50 86 6 66Z"/><path d="M50 20 28 73M50 20 50 76M50 20 72 73M35 36Q50 43 65 36M20 51Q50 64 80 51"/><path class="rot" d="M24 73Q28 94 50 94Q72 94 76 73"/>'
    },
    lampion: {
      name: 'Lampion', text: 'Bambusrippen, mit Seide bespannt. Lässt sich zusammenfalten wie ein Regenschirm.',
      f: '<ellipse class="b" cx="50" cy="45" rx="33" ry="26"/><path class="c" d="M37 14h26v7H37zM37 69h26v7H37z"/>',
      l: '<ellipse cx="50" cy="45" rx="33" ry="26"/><path d="M37 14h26v7H37zM37 69h26v7H37zM50 19v52M50 14V5M44 76v16M50 76v19M56 76v16"/><ellipse cx="50" cy="45" rx="17" ry="26"/>'
    },
    lotus: {
      name: 'Lotus', text: 'Wächst aus dem Schlamm und bleibt makellos. Vietnams Nationalblume.',
      f: '<path class="g" d="M50 18Q70 44 50 72Q30 44 50 18Z"/><path class="g" d="M26 30Q52 46 50 72Q24 66 26 30ZM74 30Q48 46 50 72Q76 66 74 30Z"/><path class="b" d="M6 48Q36 46 50 72Q18 82 6 48ZM94 48Q64 46 50 72Q82 82 94 48Z"/><path class="d" d="M18 80Q50 66 82 80Q50 96 18 80Z"/>',
      l: '<path d="M18 80Q50 66 82 80Q50 96 18 80Z"/><path class="papier" d="M6 48Q36 46 50 72Q18 82 6 48ZM94 48Q64 46 50 72Q82 82 94 48Z"/><path class="papier" d="M26 30Q52 46 50 72Q24 66 26 30ZM74 30Q48 46 50 72Q76 66 74 30Z"/><path class="papier" d="M50 18Q70 44 50 72Q30 44 50 18Z"/><path d="M50 34v24M16 56Q32 58 42 68M84 56Q68 58 58 68"/>'
    },
    phin: {
      name: 'Phin', text: 'Der Filter sitzt auf dem Glas. Er tropft, so langsam er will. Warten gehört zum Rezept.',
      f: '<path class="e" d="M28 50 33 92H67L72 50Z"/><path class="k" d="M30 62 32 78H68L70 62Z"/><path class="c" d="M32 78 33 92H67L68 78Z"/><path class="a" d="M33 22H67V43H33Z"/>',
      l: '<path d="M28 50 33 92H67L72 50M20 46H80M33 43V22H67V43M30 22Q50 10 70 22M50 14V8M31 62H69M32 78H68"/><path d="M50 50v6M40 29v8M50 29v8M60 29v8"/><circle cx="50" cy="7" r="2.6"/>'
    },
    schildkroete: {
      name: 'Goldene Schildkröte', text: 'Sie holte das Zauberschwert des Kaisers in den See zurück.',
      f: '<path class="d" d="M14 66Q16 34 48 34Q78 34 82 66Z"/><path class="c" d="M80 54Q96 46 96 58Q96 68 80 66ZM20 66H34V78H20ZM62 66H76V78H62Z"/>',
      l: '<path d="M14 66Q16 34 48 34Q78 34 82 66ZM82 56Q84 50 90 50Q97 51 96 59Q95 67 82 66M20 66V76Q27 81 34 76V66M62 66V76Q69 81 76 76V66M14 64 5 69 15 70M32 37 38 50 30 66M64 37 58 50 66 66M38 50H58M38 50 22 48M58 50 74 48"/><path class="rot" d="M48 34V6M41 27H55"/><circle class="k" cx="90" cy="57" r="1.7"/><path d="M6 88Q18 83 30 88T54 88T78 88T94 87"/>'
    },
    bucht: {
      name: 'Lan-Hạ-Bucht', text: 'Juwelen einer Drachenfamilie, die zu Inseln wurden.',
      f: '<path class="d" d="M3 72Q5 38 16 30Q27 34 28 58L31 72Z"/><path class="a" d="M24 72Q28 22 43 14Q57 22 56 54L60 72Z"/><path class="d" d="M74 72Q76 48 85 44Q95 48 96 72Z"/><path class="b" d="M66 74V36Q86 46 84 74Z"/><path class="c" d="M54 77H92L86 88H61Z"/>',
      l: '<path d="M3 72Q5 38 16 30Q27 34 28 54M24 72Q28 22 43 14Q57 22 56 54L58 72M87 44Q95 50 96 72M38 30Q34 44 37 56M47 28Q50 40 47 50M13 46Q11 54 14 62"/><path class="papier" d="M66 74V36Q86 46 84 74Z"/><path d="M66 47Q78 52 84 56M66 60Q78 62 85 65M66 78V30"/><path class="papier" d="M54 77H92L86 88H61Z"/><path d="M4 80H40M12 88H48"/>'
    },
    sampan: {
      name: 'Marktboot', text: 'Was an der Stange hängt, wird darunter verkauft.',
      f: '<path class="b" d="M4 64Q50 78 96 60Q86 86 50 86Q14 86 4 64Z"/><path class="c" d="M18 67Q22 42 37 42Q52 42 55 70Q34 71 18 67Z"/><ellipse class="c" cx="74" cy="27" rx="8" ry="11"/>',
      l: '<path d="M4 64Q50 78 96 60Q86 86 50 86Q14 86 4 64Z"/><path d="M18 67Q22 42 37 42Q52 42 55 70M27 69Q29 50 38 43M42 70Q45 54 38 43"/><path d="M62 70V5L74 9V16"/><ellipse cx="74" cy="27" rx="8" ry="11"/><path d="M74 16 68 9M74 16 80 8M74 16 75 7M67 23 81 33M67 31 81 21"/><circle class="papierk" cx="86" cy="70" r="4"/><circle class="k" cx="86.5" cy="70" r="1.7"/><path d="M8 94Q18 90 28 94T48 94T68 94T88 93"/>'
    },
    korbboot: {
      name: 'Thuyền thúng', text: 'Ein Boot, das behauptet, ein Korb zu sein. Gerudert wird im Kreis.',
      f: '<circle class="c" cx="48" cy="50" r="36"/><circle class="a" cx="48" cy="50" r="25"/>',
      l: '<circle cx="48" cy="50" r="36"/><circle cx="48" cy="50" r="30"/><circle cx="48" cy="50" r="25"/><path class="hell" d="M48 25V75M23 50H73M30 32 66 68M66 32 30 68"/><circle class="hell" cx="48" cy="50" r="12"/><path class="papier" d="M60 60 87 87 92 82 65 55Z"/><path d="M60 60 35 35"/><path d="M84 84 92 76Q100 84 98 92Q90 94 84 84Z"/>'
    },
    angkor: {
      name: 'Angkor Wat', text: 'Das einzige Bauwerk dieser Reise, das es auf eine Landesflagge geschafft hat.',
      f: '<path class="c" d="M50 8Q61 24 61 48V66H39V48Q39 24 50 8Z"/><path class="c" d="M24 26Q32 38 32 52V66H16V52Q16 38 24 26ZM76 26Q84 38 84 52V66H68V52Q68 38 76 26Z"/><path class="b" d="M6 66H94V76H6Z"/><path class="a" d="M2 76H98V84H2Z"/>',
      l: '<path d="M50 8Q61 24 61 48V66M50 8Q39 24 39 48V66M24 26Q32 38 32 52V66M24 26Q16 38 16 52V66M76 26Q84 38 84 52V66M76 26Q68 38 68 52V66M6 66H94V76H6ZM2 76H98V84H2Z"/><path d="M44 24H56M41 34H59M39 44H61M19 40H29M17 49H31M71 40H81M69 49H83"/><path class="papier" d="M45 66V56Q50 50 55 56V66Z"/><path d="M14 91H44M54 91H88M30 96H70"/>'
    },
    wat: {
      name: 'Tempeldach', text: 'In Luang Prabang reichen die Dächer fast bis zum Boden, gestaffelt wie Flügel.',
      f: '<path class="b" d="M50 28Q38 56 3 70H97Q62 56 50 28Z"/><path class="b" d="M50 10Q42 32 20 42H80Q58 32 50 10Z"/><path class="c" d="M50 36Q42 56 26 68H74Q58 56 50 36Z"/><path class="e" d="M20 70H80V88H20Z"/>',
      l: '<path d="M50 10Q42 32 18 43M50 10Q58 32 82 43M50 10V3M34 37Q42 35 50 24Q58 35 66 37M41 42Q36 58 3 70L1 65M59 42Q64 58 97 70L99 65M3 70H97M50 36Q42 56 26 68M50 36Q58 56 74 68M20 70V88M80 70V88M36 70V88M64 70V88M12 88H88M8 94H92"/><path class="papier" d="M43 88V76Q50 70 57 76V88Z"/><circle cx="50" cy="57" r="4.5"/>'
    },
    elefant: {
      name: 'Elefant', text: 'Lan Xang, das alte Königreich, hieß „Land der Million Elefanten“.',
      f: '<path class="a" d="M14 82V52Q14 30 40 30H56Q62 18 76 20Q92 24 92 46V70Q92 80 85 80Q79 79 81 72L82 62Q76 66 69 62V82H57V66H34V82Z"/><path class="b" d="M28 30H52V50Q40 56 28 50Z"/>',
      l: '<path d="M14 82V52Q14 30 40 30H56Q62 18 76 20Q92 24 92 46V70Q92 80 85 80Q79 79 81 72L82 62Q76 66 69 62V82H57V66H34V82ZM14 50Q7 56 8 66"/><path class="papier" d="M28 30H52V50Q40 56 28 50Z"/><path d="M28 43Q40 49 52 43M34 36 40 41 46 36"/><path class="hell" d="M64 30Q53 34 57 50Q62 58 70 48Q73 38 64 30Z"/><circle class="papierk" cx="80" cy="36" r="2.4"/><path class="papier" d="M82 54Q87 60 80 63Z"/>'
    },
    schale: {
      name: 'Nudelsuppe', text: 'Erst die Brühe kosten, dann Limette und Chili. In dieser Reihenfolge.',
      f: '<path class="e" d="M10 48H90Q88 84 50 84Q12 84 10 48Z"/><path class="c" d="M16 48Q22 34 50 34Q78 34 84 48Z"/><path class="a" d="M12 58H88Q87 66 83 70H17Q13 66 12 58Z"/>',
      l: '<path d="M10 48H90Q88 84 50 84Q12 84 10 48ZM36 84 34 91H66L64 84M16 48Q22 34 50 34Q78 34 84 48M12 58H88M17 70H83"/><path d="M28 48Q30 40 38 40Q46 41 46 48M42 44Q50 36 58 42Q62 45 62 48"/><path class="rot" d="M58 44 92 12M65 46 97 19"/><path d="M30 26Q26 20 30 14T30 4M42 24Q38 18 42 12T42 3"/>'
    },
    drachenfrucht: {
      name: 'Drachenfrucht', text: 'Wächst auf einem Kaktus und blüht nur nachts.',
      f: '<path class="d" d="M50 2 58 18 70 8 68 24 86 22 76 36 92 44 78 50H22L8 44 24 36 14 22 32 24 30 8 42 18Z"/><ellipse class="b" cx="50" cy="56" rx="33" ry="38"/><ellipse class="e" cx="50" cy="57" rx="25" ry="30"/>',
      l: '<path d="M22 42 8 44 20 34 14 22 30 25 30 8 42 19 50 2 58 19 70 8 70 25 86 22 80 34 92 44 78 42"/><ellipse class="rotk" cx="50" cy="56" rx="33" ry="38"/><ellipse class="papier" cx="50" cy="57" rx="25" ry="30"/><g class="k"><circle cx="42" cy="42" r="1.8"/><circle cx="55" cy="38" r="1.8"/><circle cx="62" cy="50" r="1.8"/><circle cx="48" cy="52" r="1.8"/><circle cx="36" cy="56" r="1.8"/><circle cx="57" cy="62" r="1.8"/><circle cx="43" cy="66" r="1.8"/><circle cx="53" cy="75" r="1.8"/><circle cx="64" cy="70" r="1.8"/><circle cx="36" cy="72" r="1.8"/></g>'
    },
    zwei: {
      name: 'Ihr zwei', text: 'Das beste Motiv der Reise. Es ist immer dabei.',
      f: '<path class="b" d="M6 92Q6 62 29 62Q50 62 50 92Z"/><path class="a" d="M50 92Q50 60 72 60Q95 60 95 92Z"/><circle class="e" cx="29" cy="47" r="13"/><circle class="e" cx="72" cy="45" r="13"/><path class="c" d="M29 16 52 42H6Z"/><path class="g" d="M52 36Q72 26 92 36L86 30Q84 16 72 16Q60 16 58 30Z"/>',
      l: '<path d="M6 92Q6 62 29 62Q50 62 50 92M50 92Q50 60 72 60Q95 60 95 92M2 92H98M17 42Q15 61 29 61Q43 61 41 42M60 35Q57 59 72 59Q87 59 84 35M24 53Q29 57 34 53M67 51Q72 55 77 51"/><path class="papier" d="M29 16 52 42H6Z"/><path d="M29 16 21 42M29 16 37 42"/><path class="papier" d="M50 38Q72 27 94 38M58 33Q59 15 72 15Q85 15 86 33"/><circle class="k" cx="24" cy="47" r="1.6"/><circle class="k" cx="34" cy="47" r="1.6"/><circle class="k" cx="67" cy="44" r="1.6"/><circle class="k" cx="77" cy="44" r="1.6"/>'
    },
    moped: {
      name: 'Moped', text: 'Transportiert Familien, Kühlschränke und Goldfische. Manchmal gleichzeitig.',
      f: '<path class="c" d="M8 36H42V58H8Z"/><path class="b" d="M13 16H37V36H13Z"/><path class="d" d="M18 3H33V16H18Z"/><path class="a" d="M12 62H50L58 72H66L72 50H80L86 66 78 72H70L64 82H36Q34 66 12 72Z"/>',
      l: '<path d="M8 36H42V58H8ZM13 16H37V36H13ZM18 3H33V16H18ZM25 36V58M25 16V36M12 62H50L58 72H64L72 48 66 40M72 48 84 72M62 82H38M12 62V70M66 40H78M74 46H82"/><circle class="papier" cx="24" cy="82" r="12"/><circle class="papier" cx="84" cy="82" r="12"/><circle class="k" cx="24" cy="82" r="3"/><circle class="k" cx="84" cy="82" r="3"/><path d="M42 58 56 62"/>'
    },
    bruecke: {
      name: 'Rote Brücke', text: 'Sie führt in Hanoi zum Jadeberg-Tempel. Ihr Name bedeutet Morgensonne.',
      f: '<path class="b" d="M2 62Q50 22 98 62V72Q50 34 2 72Z"/><path class="a" d="M0 84H100V94H0Z"/>',
      l: '<path d="M2 62Q50 22 98 62V72Q50 34 2 72ZM4 50Q50 10 96 50M8 47V58M22 37V47M36 31V41M50 29V39M64 31V41M78 37V47M92 47V58M22 60V84M36 51V84M50 49V84M64 51V84M78 60V84"/><path d="M2 86Q14 81 26 86T50 86T74 86T98 85M10 94H36M50 94H88"/>'
    },
    glaeser: {
      name: 'Anstoßen', text: 'Một, hai, ba, dzô! Auf Laotisch heißt es Tam tschok.',
      f: '<path class="c" d="M16 46 45 37 50 74 29 81Z"/><path class="g" d="M84 46 55 37 50 74 71 81Z"/>',
      l: '<path d="M12 32 43 22 51 76 28 84ZM88 32 57 22 49 76 72 84ZM16 46 45 37M84 46 55 37M28 50 34 62M72 50 66 62"/><path class="rot" d="M50 4V12M36 7 40 14M64 7 60 14"/><path d="M20 94H80"/>'
    },
    spirale: {
      name: 'Räucherspirale', text: 'Eine große Spirale glimmt mehrere Tage lang. So lange bleibt der Wunsch in der Luft.',
      f: '<ellipse class="b" cx="50" cy="76" rx="38" ry="13"/><ellipse class="papierk" cx="50" cy="74" rx="30" ry="8"/><ellipse class="c" cx="50" cy="56" rx="27" ry="9"/><ellipse class="b" cx="50" cy="40" rx="17" ry="6"/>',
      l: '<ellipse cx="50" cy="76" rx="38" ry="13"/><ellipse cx="50" cy="74" rx="30" ry="8"/><ellipse cx="50" cy="56" rx="27" ry="9"/><ellipse cx="50" cy="55" rx="20" ry="5"/><ellipse cx="50" cy="40" rx="17" ry="6"/><ellipse cx="50" cy="28" rx="8" ry="3"/><path d="M50 4V28M42 28 12 74M58 28 88 74"/><path d="M88 78Q96 72 90 64T94 48"/>'
    },
    gesicht: {
      name: 'Bayon', text: 'Rund zweihundert steinerne Gesichter lächeln hier in alle Richtungen.',
      f: '<path class="c" d="M16 36Q18 10 50 6Q82 10 84 36V74Q80 92 50 94Q20 92 16 74Z"/><path class="d" d="M16 36Q18 10 50 6Q82 10 84 36Q50 26 16 36Z"/>',
      l: '<path d="M16 36Q18 10 50 6Q82 10 84 36V74Q80 92 50 94Q20 92 16 74ZM16 36Q50 26 84 36M30 31V12M50 29V6M70 31V12M16 52 8 48V70L16 72M84 52 92 48V70L84 72"/><path d="M24 48Q34 41 44 48M56 48Q66 41 76 48M26 54Q34 60 42 54M58 54Q66 60 74 54M46 50 42 68Q50 73 58 68L54 50M28 77Q36 74 43 77Q50 80 57 77Q64 74 72 77Q50 89 28 77Z"/>'
    },
    dino: {
      name: 'Der Stegosaurus von Ta Prohm', text: 'Seit achthundert Jahren in Stein und bis heute ungeklärt.',
      f: '<path class="d" d="M4 62Q16 62 22 52Q34 34 54 36Q74 40 80 58Q88 56 92 62Q98 70 88 72H78L76 88H66L64 74H40L38 88H28L26 70Q16 74 4 62Z"/><path class="b" d="M22 50 20 34 32 40 34 22 46 35 54 18 60 36 74 28 74 46Q62 34 46 37Q30 40 22 50Z"/>',
      l: '<path d="M4 62Q16 62 22 52Q34 34 54 36Q74 40 80 58Q88 56 92 62Q98 70 88 72H78L76 88H66L64 74H40L38 88H28L26 70Q16 74 4 62Z"/><path d="M22 51 20 34 32 41 34 22 46 35 54 18 60 37 74 28 75 48M8 64 4 54M14 62 12 52"/><circle class="k" cx="87" cy="64" r="1.8"/><path d="M40 54Q52 48 64 56M18 94H86"/>'
    },
    stelzenhaus: {
      name: 'Stelzenhaus', text: 'Am Tonlé Sap steigt das Wasser um viele Meter. Die Häuser warten schon darauf.',
      f: '<path class="c" d="M24 34H78V54H24Z"/><path class="b" d="M14 36 28 12H74L88 36Z"/><path class="a" d="M0 86H100V96H0Z"/>',
      l: '<path d="M14 36 28 12H74L88 36ZM24 36V54H78V36M18 54H84M28 54V86M44 54V86M62 54V86M76 54V86M28 70 44 54M62 54 76 70"/><path class="papier" d="M32 42H42V54H32ZM56 42H70V49H56Z"/><path d="M36 12 28 36M50 12V36M66 12 74 36M84 54 94 86M90 54 100 86M86 62H93M89 72H96"/><path d="M2 88Q14 83 26 88T50 88T74 88T98 87"/>'
    },
    baum: {
      name: 'Lebensbaum', text: 'Als Glasmosaik wächst er an der Rückwand von Wat Xieng Thong.',
      f: '<circle class="d" cx="50" cy="26" r="20"/><circle class="d" cx="24" cy="42" r="17"/><circle class="c" cx="76" cy="42" r="17"/><path class="b" d="M44 92Q50 66 46 48H54Q52 66 58 92Z"/>',
      l: '<circle cx="50" cy="26" r="20"/><circle class="papier" cx="24" cy="42" r="17"/><circle class="papier" cx="76" cy="42" r="17"/><path d="M42 92Q50 70 47 44M58 92Q51 70 53 44M47 62Q34 60 26 44M53 58Q66 58 74 44M50 46V18M50 32 42 24M50 28 58 20M26 44 18 38M74 44 82 38M20 92H80"/><circle class="k" cx="38" cy="30" r="1.8"/><circle class="k" cx="62" cy="32" r="1.8"/><circle class="k" cx="30" cy="36" r="1.8"/><circle class="k" cx="70" cy="50" r="1.8"/>'
    },
    wasserfall: {
      name: 'Kuang Si', text: 'Gelöster Kalk färbt das Wasser türkis und baut nebenbei die Becken.',
      f: '<path class="d" d="M4 6H34V40H4ZM66 6H96V40H66Z"/><path class="a" d="M34 10H66V44H34Z"/><path class="a" d="M14 50H86V66H14Z"/><path class="a" d="M4 76H96V92H4Z"/>',
      l: '<path d="M4 8Q14 2 24 8T34 12V42M96 8Q86 2 76 8T66 12V42M42 12V42M50 10V42M58 12V42M4 8V44M96 8V44"/><path d="M14 46Q50 38 86 46V62Q50 72 14 62ZM4 74Q50 64 96 74V88Q50 98 4 88Z"/><path class="hell" d="M26 55Q38 59 50 55T74 55M18 82Q34 87 50 82T82 82"/><path d="M28 66V72M44 68V74M60 68V74M74 66V72"/>'
    },
    sonne: {
      name: 'Abendsonne', text: 'In den Tropen geht sie schnell unter. Gläser also früh genug bestellen.',
      f: '<circle class="b" cx="50" cy="42" r="28"/><path class="a" d="M0 58H100V90H0Z"/><path class="c" d="M40 62H60V68H40ZM34 74H66V79H34Z"/>',
      l: '<path d="M22 46Q22 14 50 14Q78 14 78 46Q78 52 76 57M22 46Q22 52 24 57M2 57H98"/><path class="hell" d="M38 65H62M32 76H68M42 86H58"/><path class="hell" d="M8 68H20M80 70H94M10 82H22M78 84H90"/><path d="M6 22Q12 16 17 22Q22 16 28 22M76 10Q81 5 85 10Q89 5 94 10"/>'
    },
    spuren: {
      name: 'Zwei Spuren', text: 'Der Wind räumt die Dünen jede Nacht wieder auf.',
      f: '<path class="c" d="M0 60Q30 30 62 46T100 40V96H0Z"/><path class="b" d="M0 60Q30 30 62 46Q40 66 34 96H0Z"/><circle class="g" cx="80" cy="18" r="10"/>',
      l: '<path d="M0 60Q30 30 62 46T100 40M62 46Q40 66 34 96"/><circle cx="80" cy="18" r="10"/><g class="k"><ellipse cx="56" cy="90" rx="4.5" ry="6"/><ellipse cx="70" cy="84" rx="4.2" ry="5.6"/><ellipse cx="60" cy="74" rx="3.6" ry="5"/><ellipse cx="73" cy="68" rx="3.3" ry="4.5"/><ellipse cx="66" cy="60" rx="2.8" ry="3.7"/><ellipse cx="77" cy="55" rx="2.4" ry="3.2"/></g><path d="M8 72Q18 62 28 66M6 86Q14 78 22 80"/>'
    },
    auge: {
      name: 'Bootsauge', text: 'Damit das Boot den Weg findet und Flussgeister wegschauen.',
      f: '<path class="b" d="M0 24H100V80H0Z"/><path class="papierk" d="M12 54Q50 14 92 46Q62 82 12 54Z"/><circle class="a" cx="54" cy="48" r="15"/>',
      l: '<path d="M0 24H100M0 80H100M0 32H100"/><path d="M12 54Q50 14 92 46Q62 82 12 54Z"/><circle cx="54" cy="48" r="15"/><circle class="k" cx="54" cy="48" r="7"/><path d="M2 90Q14 85 26 90T50 90T74 90T98 89"/>'
    },
    haengematte: {
      name: 'Hängematte', text: 'In manchen Cafés ersetzt sie den Stuhl. Aufstehen ist freiwillig.',
      f: '<path class="c" d="M16 42Q50 92 84 42Q52 70 16 42Z"/><path class="d" d="M12 22Q0 10 2 26Q8 18 12 22Q20 4 30 14Q18 14 12 22ZM88 22Q100 10 98 26Q92 18 88 22Q80 4 70 14Q82 14 88 22Z"/>',
      l: '<path d="M12 22Q16 56 10 94M88 22Q84 56 90 94M12 22Q0 10 2 26Q8 18 12 22Q20 4 30 14Q18 14 12 22Q22 18 26 28M88 22Q100 10 98 26Q92 18 88 22Q80 4 70 14Q82 14 88 22Q78 18 74 28"/><path d="M14 42Q50 92 86 42Q52 70 14 42M30 54 34 66M50 60V76M70 54 66 66"/><path d="M4 94H96"/>'
    },
    post: {
      name: 'Hauptpost', text: 'Bis heute ein echtes Postamt. Die Karte nach Hause kommt an, nur eben später.',
      f: '<path class="c" d="M8 40H92V88H8Z"/><path class="b" d="M4 34H96V41H4Z"/><path class="c" d="M30 34Q32 10 50 10Q68 10 70 34Z"/><path class="d" d="M38 88V62Q50 48 62 62V88Z"/>',
      l: '<path d="M8 41V88M92 41V88M4 34H96V41H4ZM30 34Q32 10 50 10Q68 10 70 34M2 88H98M50 10V3"/><circle class="papier" cx="50" cy="25" r="7"/><path d="M50 21V25L53 27M38 88V62Q50 48 62 62V88M50 55V88M38 70H62M16 88V60Q22 52 28 60V88M72 88V60Q78 52 84 60V88"/>'
    }
  };

  const bild = (id, tinte) => {
    const m = MOTIVE[id];
    return '<g class="motiv' + (tinte ? ' tinte' : '') + '">' +
      (tinte ? '' : '<g class="f" transform="translate(1.8 1.6)">' + m.f + '</g>') +
      '<g class="l">' + m.l + '</g></g>';
  };
  const bildSvg = id => '<svg class="holz" viewBox="-2 -2 106 104" aria-hidden="true">' + bild(id) + '</svg>';

  /* ---------- Gemeinsame Gestaltung ---------- */

  const BASIS = `
    :host{--papier:#fbfaf6;--petrol:#103f40;--rot:#b7472c;--gelb:#e2a93a;--gruen:#6f9a7c;--rosa:#e3a08c;--kohle:#241f1b;--leise:#6b625a;--linie:#ded8cb;
      display:block;color:var(--kohle);background:var(--papier);--titel:Fraunces,Georgia,"Times New Roman",serif;--lauf:DM,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;font:400 17px/1.5 var(--lauf);letter-spacing:normal;-webkit-text-size-adjust:100%;-webkit-tap-highlight-color:transparent}
    :host{scroll-margin-top:84px}:host([hidden]),[hidden]{display:none!important}
    *,*::before,*::after{box-sizing:border-box}
    h2,h3,h4,p,ul,ol,figure{margin:0;padding:0}
    ul,ol{list-style:none}
    h2,h3,h4{font-family:var(--titel);font-weight:400;line-height:1.15;letter-spacing:-.02em;color:var(--petrol);text-wrap:balance}
    h2{font-size:30px}h3{font-size:23px}h4{font-size:19px}
    p{text-wrap:pretty}
    button{font:inherit;color:inherit;background:none;border:0;padding:0;cursor:pointer;text-align:inherit;touch-action:manipulation}
    button:focus-visible,input:focus-visible,[tabindex]:focus-visible{outline:3px solid var(--gelb);outline-offset:3px}
    button[disabled]{cursor:default}
    .voll{display:flex;align-items:center;justify-content:center;min-height:52px;width:100%;padding:12px 20px;border-radius:6px;background:var(--petrol);color:#fff;font-weight:600;text-align:center}
    .voll.rot{background:var(--rot)}
    .leer{display:flex;align-items:center;justify-content:center;min-height:48px;width:100%;padding:10px 18px;border:1.5px solid var(--petrol);border-radius:6px;color:var(--petrol);font-weight:600;text-align:center}
    .text{display:inline-flex;align-items:center;min-height:44px;color:var(--petrol);font-weight:600;text-decoration:underline;text-decoration-thickness:1px;text-underline-offset:4px}
    .leise{color:var(--leise)}
    .zwei{display:grid;grid-template-columns:1fr 1fr;gap:10px}
    label.voll,label.leer,label.text{cursor:pointer;position:relative}
    label:has(input:focus-visible){outline:3px solid var(--gelb);outline-offset:3px}
    .blatt .zwei{margin-top:20px}.blatt .zwei .voll{margin-top:0}
    @media(max-width:350px){.zwei{grid-template-columns:1fr}}
    .kopf{display:flex;align-items:center;gap:12px;min-height:52px;margin-bottom:10px}
    .kopf h2,.kopf h3{flex:1}
    .zu{flex:none;width:44px;height:44px;margin-left:-10px;display:grid;place-items:center}
    .zu svg{width:24px;height:24px}
    svg.holz{display:block;width:100%;height:auto;overflow:visible}
    .motiv .l{fill:none;stroke:var(--kohle);stroke-width:2.3;stroke-linecap:round;stroke-linejoin:round}
    .motiv .a{fill:var(--petrol)}.motiv .b{fill:var(--rot)}.motiv .c{fill:var(--gelb)}.motiv .d{fill:var(--gruen)}.motiv .e{fill:#fffdf7}.motiv .g{fill:var(--rosa)}
    .motiv .k{fill:var(--kohle);stroke:none}
    .motiv .rot{stroke:var(--rot);stroke-width:3}.motiv .hell{stroke:#fffdf7}.motiv .papierk{fill:#fffdf7}
    .tinte .l{stroke:currentColor;stroke-width:2.5}
    .tinte .rot,.tinte .hell{stroke:currentColor;stroke-width:2.5}.tinte .k{fill:currentColor}.tinte .papierk{fill:none}
    dialog{border:0;padding:0;color:inherit;background:var(--papier);max-width:none;max-height:none}
    dialog::backdrop{background:rgba(16,38,38,.62)}
    .blatt{width:min(100%,560px);margin:auto auto 0;padding:24px 22px calc(24px + env(safe-area-inset-bottom));border-radius:14px 14px 0 0;max-height:88dvh;overflow:auto}
    .blatt h3{margin-bottom:12px}.blatt p+p,.blatt ul{margin-top:12px}.blatt .voll{margin-top:22px}
    .blatt li{padding-left:22px;position:relative}.blatt li+li{margin-top:8px}
    .blatt li::before{content:"";position:absolute;left:2px;top:.55em;width:8px;height:8px;border-radius:50%;background:var(--rot)}
    .sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
    @media (prefers-reduced-motion:reduce){*,*::before,*::after{animation-duration:.01ms!important;transition-duration:.01ms!important}}
  `;
  const ZURUECK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5 8 12l7 7"/></svg>';

  class Basis extends HTMLElement {
    constructor() {
      super();
      this.wurzel = this.attachShadow({ mode: 'open' });
      this.wurzel.innerHTML = '<style>' + BASIS + (this.constructor.stil || '') + '</style><div class="buehne"></div>';
      this.buehne = this.wurzel.querySelector('.buehne');
      this.neu = () => this.zeige();
    }
    connectedCallback() {
      addEventListener('reise:privat', this.neu);
      this.zeige();
    }
    disconnectedCallback() { removeEventListener('reise:privat', this.neu); }
    $(q) { return this.wurzel.querySelector(q); }
    $$(q) { return [...this.wurzel.querySelectorAll(q)]; }
    male(html) { this.buehne.innerHTML = html; }
    beiKlick(q, fn) { this.$$(q).forEach(el => el.addEventListener('click', e => fn(el, e))); }
    nachOben() {
      const y = this.getBoundingClientRect().top;
      if (y < 80) this.scrollIntoView({ block: 'start' });
    }
    dialog(html, klasse) {
      const d = document.createElement('dialog');
      d.className = klasse || 'blatt';
      d.innerHTML = html;
      this.wurzel.append(d);
      d.addEventListener('close', () => d.remove());
      d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-zu]')) d.close(); });
      d.showModal();
      return d;
    }
  }

  /* ---------- Ô Ăn Quan: Regeln ----------
   * Felder im Uhrzeigersinn: 0 = linkes Quan-Feld, 1..5 = obere Reihe (Spieler 1, links nach rechts),
   * 6 = rechtes Quan-Feld, 7..11 = untere Reihe (Spieler 0, rechts nach links).
   */
  const QUAN_WERT = 10;
  const REIHE = [[11, 10, 9, 8, 7], [1, 2, 3, 4, 5]];
  const istQuan = i => i === 0 || i === 6;
  const oaqStart = () => ({ dan: [0, 5, 5, 5, 5, 5, 0, 5, 5, 5, 5, 5], quan: { 0: true, 6: true }, punkte: [0, 0], dran: 0, zug: 0, ende: false });
  const kopie = s => ({ ...s, dan: s.dan.slice(), quan: { ...s.quan }, punkte: s.punkte.slice() });
  const leerFeld = (s, i) => s.dan[i] === 0 && !(istQuan(i) && s.quan[i]);
  const wert = (s, i) => s.dan[i] + (istQuan(i) && s.quan[i] ? QUAN_WERT : 0);

  function oaqAuffuellen(s) {
    if (s.ende || REIHE[s.dran].some(i => s.dan[i] > 0)) return false;
    REIHE[s.dran].forEach(i => { s.dan[i] = 1; });
    s.punkte[s.dran] -= 5;
    return true;
  }

  function oaqZug(alt, feld, richtung) {
    const s = kopie(alt);
    const schritte = [];
    const w = i => (i + richtung + 12) % 12;
    let hand = s.dan[feld];
    s.dan[feld] = 0;
    schritte.push({ t: 'nimm', i: feld, hand });
    let pos = feld;
    for (let schutz = 0; schutz < 400; schutz++) {
      while (hand > 0) {
        pos = w(pos);
        s.dan[pos]++; hand--;
        schritte.push({ t: 'leg', i: pos, hand });
      }
      const n = w(pos);
      if (!leerFeld(s, n)) {
        if (istQuan(n)) break;
        hand = s.dan[n]; s.dan[n] = 0; pos = n;
        schritte.push({ t: 'nimm', i: n, hand });
        continue;
      }
      let frei = n;
      while (leerFeld(s, frei) && !leerFeld(s, w(frei))) {
        const beute = w(frei);
        const p = wert(s, beute);
        s.dan[beute] = 0;
        if (istQuan(beute)) s.quan[beute] = false;
        s.punkte[s.dran] += p;
        schritte.push({ t: 'fang', i: beute, p });
        frei = w(beute);
      }
      break;
    }
    s.zug++;
    if ((leerFeld(s, 0) && leerFeld(s, 6)) || s.zug >= 160) {
      [0, 1].forEach(sp => REIHE[sp].forEach(i => { s.punkte[sp] += s.dan[i]; s.dan[i] = 0; }));
      s.ende = true;
    } else {
      s.dran = 1 - s.dran;
      s.nachgelegt = oaqAuffuellen(s);
    }
    return { s, schritte };
  }

  const oaqZuege = s => REIHE[s.dran].filter(i => s.dan[i] > 0).flatMap(i => [[i, 1], [i, -1]]);

  function oaqDenke(s, tiefe) {
    const ich = s.dran;
    const bewerte = z => (z.punkte[ich] - z.punkte[1 - ich]);
    const suche = (z, t, a, b) => {
      if (z.ende || t === 0) return bewerte(z);
      const max = z.dran === ich;
      let best = max ? -1e9 : 1e9;
      for (const [f, r] of oaqZuege(z)) {
        const v = suche(oaqZug(z, f, r).s, t - 1, a, b);
        if (max) { best = Math.max(best, v); a = Math.max(a, v); } else { best = Math.min(best, v); b = Math.min(b, v); }
        if (b <= a) break;
      }
      return best;
    };
    let best = null, top = -1e9;
    for (const zug of mische(oaqZuege(s))) {
      const v = suche(oaqZug(s, zug[0], zug[1]).s, tiefe - 1, -1e9, 1e9);
      if (v > top) { top = v; best = zug; }
    }
    return best;
  }

  /* ---------- Quizfragen ---------- [Frage, richtige Antwort, falsch, falsch, Erklärung] */
  /* Mit claude/quiz-fragen.js kommen die Fragen von dort. Diese Liste ist nur der Rückfall. */
  const FRAGEN = window.REISE_QUIZ ? window.REISE_QUIZ.einfach : [
    ['Was bedeutet der Name Hà Nội?', 'Innerhalb der Flüsse', 'Stadt der Laternen', 'Goldener Hafen', 'Hà heißt Fluss, Nội heißt innen. Die Stadt liegt in einer Schleife des Roten Flusses.'],
    ['Wie viele Töne hat das Vietnamesische im Norden?', 'Sechs', 'Vier', 'Neun', 'Ma kann je nach Ton Geist, Mutter, aber, Grab, Pferd oder Reissetzling heißen.'],
    ['Was sitzt auf einem Hanoier Eierkaffee?', 'Aufgeschlagenes Eigelb mit Zucker und Milch', 'Ein pochiertes Ei', 'Eischnee mit Salz', 'Entstanden ist er aus Mangel an frischer Milch.'],
    ['Wer verlangte im Hoàn-Kiếm-See das Zauberschwert zurück?', 'Eine goldene Schildkröte', 'Ein Drache', 'Die Mondfee', 'Daher der Name: See des zurückgegebenen Schwertes.'],
    ['Nach welchem Land ist Vietnam der zweitgrößte Kaffeeproduzent der Welt?', 'Brasilien', 'Kolumbien', 'Äthiopien', 'Vietnam baut vor allem kräftigen Robusta an.'],
    ['Was bedeutet Áo dài, der Name der Nationaltracht?', 'Langes Hemd', 'Seidener Wind', 'Schöne Schwester', 'So nüchtern kann Eleganz heißen.'],
    ['Was heißt Nón lá wörtlich?', 'Blätterhut', 'Sonnendach', 'Reisschale', 'Er besteht wirklich aus getrockneten Blättern auf einem Bambusgerüst.'],
    ['Wie heißt fast jeder dritte Mensch in Vietnam mit Familiennamen?', 'Nguyễn', 'Trần', 'Lê', 'Deshalb spricht man einander mit dem Vornamen an.'],
    ['Was ruft man vor dem Anstoßen?', 'Một, hai, ba, dzô!', 'Xin lỗi!', 'Ngon quá!', 'Eins, zwei, drei, rein damit.'],
    ['Wo entstand das Wasserpuppentheater?', 'In überfluteten Reisfeldern', 'Am Kaiserhof von Huế', 'Auf Handelsschiffen', 'Die Bauern spielten nach der Ernte im stehenden Wasser.'],
    ['Wo stehen die Spieler beim Wasserpuppentheater?', 'Hinter einem Vorhang im Wasser', 'Auf einer Brücke darüber', 'Im Publikum', 'Hüfttief, mit langen Stangen unter der Oberfläche.'],
    ['Womit wird das schimmernde Weiß der Đông-Hồ-Holzschnitte gemacht?', 'Gemahlenen Muscheln', 'Reismehl', 'Eierschalen', 'Auch die anderen Farben kommen aus der Natur.'],
    ['Was heißt Hạ Long?', 'Herabsteigender Drache', 'Tausend Inseln', 'Stilles Wasser', 'Hanoi hieß früher Thăng Long, aufsteigender Drache.'],
    ['Aus welchem Gestein bestehen die Felsen der Lan-Hạ-Bucht?', 'Kalkstein', 'Granit', 'Lava', 'Regen und Meer haben ihn über Jahrmillionen ausgewaschen.'],
    ['Was ist ein Cát-Bà-Langur?', 'Ein sehr seltener Affe', 'Ein Segelboot', 'Eine Krabbensuppe', 'Er lebt nur auf dieser einen Inselgruppe.'],
    ['In welchem Land liegt Sơn Đoòng, die größte bekannte Höhle der Welt?', 'Vietnam', 'Laos', 'Kambodscha', 'Sie hat einen eigenen Wald und ein eigenes Wetter.'],
    ['Wie viele Drachen stecken im vietnamesischen Namen des Mekong-Deltas?', 'Neun', 'Drei', 'Zwölf', 'Cửu Long, nach den Mündungsarmen des Flusses.'],
    ['Durch wie viele Länder fließt der Mekong?', 'Sechs', 'Drei', 'Acht', 'China, Myanmar, Laos, Thailand, Kambodscha und Vietnam.'],
    ['Am Mast eines Marktboots hängt ein Palmblatt. Was bedeutet das?', 'Das Boot selbst ist zu verkaufen', 'Es gibt Kokosnüsse', 'Der Händler macht Pause', 'Alles andere an der Stange ist Ware zum Mitnehmen.'],
    ['Warum tragen viele Boote im Delta aufgemalte Augen?', 'Damit sie ihren Weg finden', 'Als Bootskennzeichen', 'Um Fische anzulocken', 'Und damit Flussgeister Abstand halten.'],
    ['Wer hat die Hauptpost von Saigon entworfen?', 'Alfred Foulhoux', 'Gustave Eiffel', 'Le Corbusier', 'Eiffel wird auf Führungen trotzdem gern genannt.'],
    ['Woher kamen die roten Ziegel der Kathedrale von Saigon?', 'Aus Marseille', 'Aus Hanoi', 'Aus Shanghai', 'Per Schiff, um die halbe Welt.'],
    ['Seit wann heißt Saigon offiziell Ho-Chi-Minh-Stadt?', 'Seit 1976', 'Seit 1954', 'Seit 1990', 'Im Alltag sagen viele weiterhin Sài Gòn.'],
    ['Woher hat Bánh xèo seinen Namen?', 'Vom Zischen in der Pfanne', 'Von einer Köchin', 'Von der gelben Farbe', 'Xèo! Genau so klingt es.'],
    ['Was war Cơm tấm ursprünglich?', 'Bruchreis, den keiner kaufen wollte', 'Ein Hofgericht', 'Eine Fastenspeise', 'Heute ist es das Leibgericht von Saigon.'],
    ['Wofür steht °N auf einer Flasche Fischsauce?', 'Für den Stickstoffgehalt, also das Eiweiß', 'Für den Alkohol', 'Für die nördliche Breite', 'Je höher die Zahl, desto kräftiger der Geschmack.'],
    ['Auf welcher Pflanze wachsen Drachenfrüchte?', 'Auf einem Kaktus', 'Auf einer Palme', 'Auf einem Strauch wie Himbeeren', 'Die Blüte öffnet sich nur nachts.'],
    ['Warum leuchten die Drachenfruchtfelder im Winter?', 'Licht bringt die Pflanzen zum Blühen', 'Um Vögel zu vertreiben', 'Für Hochzeitsfotos', 'So wird auch außerhalb der Saison geerntet.'],
    ['Welches Tier wird an der Küste von Phan Thiết als Schutzgeist verehrt?', 'Der Wal', 'Der Pelikan', 'Der Tintenfisch', 'Seeleute erzählen, dass Wale Boote in Sicherheit tragen.'],
    ['Was ist ein Thuyền thúng?', 'Ein rundes Korbboot', 'Ein Nudelgericht', 'Ein Hängemattencafé', 'Gerudert wird mit nur einem Paddel.'],
    ['Was ist auf der Flagge Kambodschas zu sehen?', 'Angkor Wat', 'Ein Elefant', 'Eine Lotusblüte', 'Nur sehr wenige Landesflaggen zeigen ein Gebäude.'],
    ['In welche Richtung blickt Angkor Wat?', 'Nach Westen', 'Nach Osten', 'Nach Süden', 'Die meisten anderen Khmer-Tempel schauen nach Osten.'],
    ['Welchem Gott war Angkor Wat zuerst geweiht?', 'Vishnu', 'Buddha', 'Ganesha', 'Später wurde daraus ein buddhistischer Tempel.'],
    ['Woran ziehen Götter und Dämonen auf dem berühmten Relief von Angkor Wat?', 'An einer Riesenschlange', 'An einem Anker', 'An einem Elefanten', 'Sie quirlen damit den Milchozean, um Unsterblichkeit zu gewinnen.'],
    ['Was blickt euch am Bayon von allen Seiten an?', 'Riesige steinerne Gesichter', 'Goldene Löwen', 'Gemalte Augen', 'Ihr halbes Lächeln nennt man das Lächeln der Khmer.'],
    ['Welcher Film machte Ta Prohm weltberühmt?', 'Tomb Raider', 'Indiana Jones', 'Apocalypse Now', 'Die Baumwurzeln brauchten keine Maske.'],
    ['Was macht der Tonlé-Sap-Fluss einmal im Jahr?', 'Er ändert seine Fließrichtung', 'Er trocknet aus', 'Er färbt sich rot', 'Der Mekong drückt in der Regenzeit zurück.'],
    ['Wofür steht das Khmer-Alphabet im Rekordbuch?', 'Für die meisten Buchstaben', 'Für die älteste Schrift', 'Für die kleinsten Zeichen', '74 sind es, einige davon werden kaum noch verwendet.'],
    ['Welche Tiere helfen in Kambodscha beim Finden von Minen?', 'Riesenhamsterratten', 'Schweine', 'Papageien', 'Sie sind zu leicht, um eine Mine auszulösen.'],
    ['Was ist ein Krama?', 'Ein kariertes Tuch für alles', 'Ein Tempeltor', 'Ein Reisgericht', 'Sonnenschutz, Tragetuch, Handtuch und Hängematte in einem.'],
    ['Wofür ist Kampot berühmt?', 'Für Pfeffer', 'Für Seide', 'Für Salzwassertee', 'Er trägt eine geschützte Herkunftsbezeichnung.'],
    ['Was ist Amok in Kambodscha?', 'Gedämpftes Curry im Bananenblatt', 'Ein Kampfsport', 'Ein Wirbelwind', 'Zart, duftig und kaum scharf.'],
    ['Wann feiern Kambodscha und Laos traditionell Neujahr?', 'Im April', 'Im Jänner', 'Im Oktober', 'Mitten in der heißesten Zeit, mit sehr viel Wasser.'],
    ['Was bedeutet Lan Xang, der alte Name von Laos?', 'Land der Million Elefanten', 'Land am großen Fluss', 'Land der Seide', 'Der weiße Schirm gehörte auch noch zum Titel.'],
    ['Welches Land Südostasiens hat als einziges keine Küste?', 'Laos', 'Kambodscha', 'Myanmar', 'Dafür hat es viel Mekong.'],
    ['Was bedeutet „bo pen njang“?', 'Macht nichts', 'Guten Appetit', 'Bitte anschnallen', 'Wahrscheinlich der nützlichste Satz in Laos.'],
    ['Wie isst man in Laos Klebreis?', 'Mit der Hand, zu Kugeln gerollt', 'Mit Stäbchen', 'Mit dem Löffel aus der Suppe', 'Danach Körbchen wieder schließen.'],
    ['Woher hat Luang Prabang seinen Namen?', 'Von einer Buddha-Statue', 'Von einem Fluss', 'Von einer Prinzessin', 'Der Phra Bang steht im ehemaligen Königspalast.'],
    ['Warum ist das Wasser am Kuang Si so türkis?', 'Wegen gelöstem Kalk', 'Wegen Algen', 'Wegen Kupfer', 'Der Kalk baut auch die Becken.'],
    ['Welche Tiere leben in der Rettungsstation am Kuang-Si-Wasserfall?', 'Kragenbären', 'Tiger', 'Elefanten', 'Sie wurden aus illegaler Haltung befreit.'],
    ['Was ist der Tak Bat?', 'Der morgendliche Almosengang', 'Ein Bootsrennen', 'Ein Nachtmarkt', 'Er findet jeden Tag bei Sonnenaufgang statt.'],
    ['Was liegt in der Ebene der Tonkrüge in Laos?', 'Tausende riesige Steingefäße', 'Alte Dampfloks', 'Salzseen', 'Wofür sie dienten, ist bis heute nicht ganz geklärt. Vermutlich für Bestattungen.'],
    ['Wie viel Zeitunterschied besteht im Winter zwischen Wien und allen drei Ländern?', 'Sechs Stunden', 'Vier Stunden', 'Acht Stunden', 'In Hanoi, Siem Reap und Luang Prabang ist es immer gleich spät.'],
    ['Wer oder was ist der Quan im Spiel Ô Ăn Quan?', 'Ein Mandarin', 'Ein Büffel', 'Ein Boot', 'Er ist zehn Steine wert.']
  ];

  const KARTEN = {
    'Von heute': [
      'Welcher Geruch von heute soll uns zu Hause wieder einfallen?', 'Was hast du heute gesehen, das ich übersehen habe?', 'Wem bist du heute begegnet, den du gern wiedersehen würdest?', 'Wann hast du heute am lautesten gelacht?', 'Was war heute anders, als du es dir vorgestellt hast?', 'Wenn der heutige Tag ein Gericht wäre, welches?', 'Welche fünf Minuten von heute würdest du wiederholen?', 'Was hat dich heute überrascht, obwohl es ganz klein war?', 'Welches Geräusch gehört zu diesem Ort?'
    ],
    'Von früher': [
      'Was war die erste Reise, an die du dich erinnern kannst?', 'Welches Essen aus deiner Kindheit kann niemand nachkochen?', 'Wo wärst du fast einmal hängen geblieben?', 'Welcher Reisefehler ist im Nachhinein deine liebste Geschichte?', 'Was hast du als Kind gesammelt?', 'Welcher Mensch hat dir beigebracht, neugierig zu sein?', 'Bei welchem Lied bist du sofort wieder zwanzig?', 'Was dachtest du bei unserer ersten Begegnung?', 'Welches Geschenk hast du nie vergessen?'
    ],
    'Von morgen': [
      'Was nehmen wir von hier mit in unseren Alltag?', 'Welche Sprache würdest du gern über Nacht können?', 'Wohin fahren wir, wenn nur noch das Los entscheidet?', 'Was möchtest du in fünf Jahren zum ersten Mal getan haben?', 'Welches Gericht von dieser Reise kochen wir als Erstes nach?', 'Wem zeigen wir die Fotos zuerst, und welches lassen wir weg?', 'Was würdest du lernen, wenn du ein Jahr Zeit hättest?', 'Was soll auf unserem nächsten leeren Nachmittag passieren?', 'Welchen Vorsatz erfinden wir, den wir sicher halten?'
    ],
    'Von gar nichts': [
      'Du darfst ein Tier mit nach Hause nehmen. Alle Regeln sind ausgesetzt. Welches?', 'Wir eröffnen hier ein Lokal. Wie heißt es, und was gibt es nur dienstags?', 'Welche Superkraft wäre im Verkehr von Hanoi am nützlichsten?', 'Beschreib mich einem Moped-Taxi in genau drei Wörtern.', 'Welcher Obststand wärst du?', 'Erfinde eine Legende für den Stein, der dir am nächsten liegt.', 'Wer von uns überlebt länger nur mit Fischsauce und warum?', 'Welche Alltagsregel schaffen wir für den Rest der Reise ab?', 'Ein Geist aus der Teekanne bietet dir einen sehr kleinen Wunsch an. Was nimmst du?'
    ]
  };

  /* ---------- Quizduell nachladen ---------- liegt neben dieser Datei in claude/ */
  const HIER = typeof document !== 'undefined' && document.currentScript ? document.currentScript.src : '';
  let quizBereit = null;
  const ladeQuiz = () => {
    if (window.REISE_QUIZ_BILDER && customElements.get('reise-quiz')) return Promise.resolve();
    if (!quizBereit) {
      quizBereit = (window.REISE_QUIZ ? [] : ['quiz-fragen.js']).concat('quiz-bilder.js', 'quiz.js').reduce((p, n) => p.then(() => new Promise((ok, nein) => {
        const s = document.createElement('script');
        s.src = new URL(n, HIER).href; s.onload = ok; s.onerror = nein;
        document.head.append(s);
      })), Promise.resolve());
      quizBereit.catch(() => { quizBereit = null; });
    }
    return quizBereit;
  };

  /* ---------- <reise-spiele> ---------- */

  class Spiele extends Basis {
    static stil = `
      .buehne{padding:4px 0 12px;max-width:620px;margin:0 auto}
      .haupt{display:block;width:100%;background:var(--petrol);color:#fff;border-radius:8px;overflow:hidden;margin:14px 0 6px}
      .haupt .szene{display:block;background:#e9dfc8;padding:18px 14px 12px}
      dialog.ganz{position:fixed;inset:0;width:100%;height:100%;border-radius:0;overflow:auto;overscroll-behavior:contain;padding:env(safe-area-inset-top) 18px 0}
      .haupt .mosaik{display:grid;grid-template-columns:repeat(3,1fr)}.haupt .mosaik span{padding:12px 20%}
      .haupt .worte{display:block;padding:16px 18px 20px}
      .haupt strong{display:block;font:400 27px/1.15 var(--titel)}
      .haupt .worte span{display:block;margin-top:6px;color:#dbe6e0}
      .wahl li+li{border-top:1px solid var(--linie)}
      .wahl button{display:grid;grid-template-columns:72px 1fr;gap:18px;align-items:center;width:100%;padding:16px 0}
      .wahl strong{display:block;font:400 22px/1.2 var(--titel)}
      .wahl span span{display:block;color:var(--leise);margin-top:3px}
      .wer{display:grid;gap:10px;margin:20px 0}
      /* Brett */
      .lager{display:flex;align-items:center;gap:12px;min-height:62px;padding:8px 14px;border-radius:6px;border:1.5px solid var(--linie);transition:background .25s,color .25s,border-color .25s}
      .lager b{font-weight:600;flex:1}
      .lager output{font:400 34px/1 var(--titel);font-variant-numeric:tabular-nums}
      .lager.dran{background:var(--rot);border-color:var(--rot);color:#fff}
      .lager.s1.dran{background:var(--petrol);border-color:var(--petrol)}
      .brett{display:grid;grid-template-columns:minmax(52px,1.15fr) repeat(5,minmax(0,1fr)) minmax(52px,1.15fr);grid-template-rows:repeat(2,104px);background:#e9dfc8;border:2.5px solid var(--kohle);border-radius:104px;margin:12px 0;overflow:hidden;position:relative}
      .feld{position:relative;display:block;width:100%;height:100%;min-width:0;border-left:2px solid var(--kohle)}
      .feld.oben{border-bottom:1px solid var(--kohle)}.feld.unten{border-top:1px solid var(--kohle)}
      .feld.q0{grid-row:1/3;grid-column:1;border:0}.feld.q6{grid-row:1/3;grid-column:7}
      .feld svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible;pointer-events:none}
      .feld i{position:absolute;left:0;right:0;text-align:center;bottom:2px;font:700 14px/1.4 var(--lauf);font-style:normal;font-variant-numeric:tabular-nums}
      .feld.oben i{bottom:auto;top:2px}
      .feld.q0 i,.feld.q6 i{right:0;left:0;text-align:center;bottom:auto;top:66%}
      .feld.frei{background:rgba(255,253,247,.62)}
      .feld.aktiv{background:var(--gelb)}.feld.beute{background:var(--rot)}
      .feld.gewaehlt{background:#fffdf7;box-shadow:inset 0 0 0 4px var(--rot)}
      .stein{stroke:var(--kohle);stroke-width:1.1}
      .pfeile{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:12px}
      .ansage{min-height:54px;margin-top:10px;display:flex;align-items:center;font:400 19px/1.35 var(--titel)}
      .zugwahl{min-height:66px}
      /* Quiz */
      .stand{display:grid;grid-template-columns:1fr 1fr;gap:10px}
      .fortschritt{display:grid;grid-auto-flow:column;gap:4px;margin:16px 0}
      .fortschritt i{height:5px;border-radius:3px;background:var(--linie)}.fortschritt i.da{background:var(--kohle)}
      .frage{font:400 26px/1.25 var(--titel);margin:18px 0;min-height:3.75em;text-wrap:balance}
      .antworten{display:grid;gap:10px}
      .antworten button{min-height:58px;padding:12px 16px;border:1.5px solid var(--kohle);border-radius:6px;background:#fffdf7;font-weight:500}
      .antworten .ja{background:var(--gruen);border-color:var(--gruen);color:#0d2221;font-weight:600}
      .antworten .nein{color:var(--leise);border-color:var(--linie);text-decoration:line-through}
      .warum{margin:16px 0;padding-left:14px;border-left:4px solid var(--gelb);min-height:3em}
      /* Memory */
      .tisch{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin:14px 0}
      .karte{position:relative;aspect-ratio:3/4;perspective:700px}
      .karte span{position:absolute;inset:0;border-radius:6px;backface-visibility:hidden;-webkit-backface-visibility:hidden;transition:transform .42s cubic-bezier(.3,.7,.3,1);display:grid;place-items:center}
      .karte .rueck{background:var(--petrol);border:4px solid #fffdf7;box-shadow:0 0 0 1.5px var(--petrol)}
      .karte .rueck svg{width:62%;color:#8db3a4}
      .karte .vorne{background:#fffdf7;box-shadow:inset 0 0 0 1.5px var(--kohle);padding:9px;transform:rotateY(180deg)}
      .karte.auf .rueck{transform:rotateY(-180deg)}.karte.auf .vorne{transform:rotateY(0)}
      .karte.p0 .vorne{box-shadow:inset 0 0 0 4px var(--rot)}.karte.p1 .vorne{box-shadow:inset 0 0 0 4px var(--petrol)}
      /* Gespräch */
      .themen{display:flex;flex-wrap:wrap;gap:8px;margin:6px 0 18px}
      .themen button{min-height:44px;padding:8px 14px;border:1.5px solid var(--linie);border-radius:22px}
      .themen button[aria-pressed=true]{border-color:var(--petrol);background:var(--petrol);color:#fff}
      .zettel{min-height:330px;display:flex;flex-direction:column;justify-content:space-between;padding:26px 24px;border-radius:8px;background:var(--rot);color:#fffaf0;margin-bottom:16px}
      .zettel.t1{background:var(--petrol)}.zettel.t2{background:#8a5a12}.zettel.t3{background:#3f6651}
      .zettel p{font:400 29px/1.25 var(--titel);text-wrap:balance}
      .zettel.neu{animation:ziehen .38s cubic-bezier(.2,.8,.3,1)}
      @keyframes ziehen{from{transform:translateY(26px) rotate(1.6deg);opacity:.2}}
      .ergebnis{text-align:center;padding:18px 0 22px}.ergebnis svg.holz{width:150px;margin:0 auto 14px}.ergebnis p{margin-top:10px}
      @media (min-width:560px){.brett{grid-template-rows:repeat(2,124px)}}
    `;

    zeige() { this.menue(); }

    kopf(titel, regeln) {
      return '<div class="kopf"><button class="zu" data-menue aria-label="Zurück zur Spieleauswahl">' + ZURUECK + '</button><h2>' + titel + '</h2>' +
        (regeln ? '<button class="text" data-regeln>Regeln</button>' : '') + '</div>';
    }
    kopfKlicks(regeln) {
      this.beiKlick('[data-menue]', () => { this.lauf = null; this.menue(); this.nachOben(); });
      if (regeln) this.beiKlick('[data-regeln]', () => this.dialog(regeln));
    }

    menue() {
      this.lauf = null;
      const zeile = (id, motiv, titel, text) => '<li><button data-spiel="' + id + '">' + bildSvg(motiv) + '<span><strong>' + titel + '</strong><span>' + text + '</span></span></button></li>';
      const feld = (farbe, motiv) => '<span style="background:' + farbe + '">' + bildSvg(motiv) + '</span>';
      this.male('<button class="haupt" data-spiel="quiz"><span class="mosaik">' + feld('#f2d79c', 'schildkroete') + feld('#cfe0d9', 'lampion') + feld('#e3a08c', 'elefant') + feld('#cfe0d9', 'schale') + feld('#e3a08c', 'angkor') + feld('#f2d79c', 'drachenfrucht') + '</span><span class="worte"><strong>Quizduell</strong><span>Kurioses, Köstliches und Königliches aus drei Ländern. Mit Bildern, Landkarte und Schätzfragen, ihr gegeneinander.</span></span></button>' +
        '<ul class="wahl">' +
        '<li><button data-spiel="oaq">' + this.brettBild().replace('0 0 324 96', '14 4 128 88') + '<span><strong>Ô Ăn Quan</strong><span>Das alte Kieselspiel der vietnamesischen Dörfer. Zu zweit oder gegen den Mandarin.</span></span></button></li>' +
        zeile('memory', 'hut', 'Paare finden', 'Sechzehn Holzschnitte von unterwegs. Zu jedem Paar gibt es eine kleine Geschichte.') +
        zeile('karten', 'phin', 'Gesprächskarten', 'Für lange Abende, kurze Flüge und den zweiten Kaffee.') + '</ul>');
      this.beiKlick('[data-spiel]', el => { this[el.dataset.spiel](); if (el.dataset.spiel !== 'quiz') this.nachOben(); });
      ladeQuiz().catch(() => { /* zweiter Versuch beim Öffnen */ });
    }

    brettBild() {
      const felder = [0, 1, 2, 3, 4].map(i => '<path d="M' + (72 + i * 36) + ' 12V84"/>').join('');
      let steine = '';
      for (let r = 0; r < 2; r++) for (let c = 0; c < 5; c++) steine += '<g transform="translate(' + (90 + c * 36) + ' ' + (30 + r * 36) + ')">' + this.kiesel(5, r * 5 + c, 7.2, 4.2) + '</g>';
      return '<svg viewBox="0 0 324 96" aria-hidden="true" style="display:block;width:100%"><g fill="none" stroke="#241f1b" stroke-width="2"><path d="M72 12H252A36 36 0 0 1 252 84H72A36 36 0 0 1 72 12ZM72 48H252M252 12V84"/>' + felder + '</g>' + steine +
        '<g transform="translate(54 48)">' + this.quanStein(13) + '</g><g transform="translate(270 48)">' + this.quanStein(13) + '</g></svg>';
    }

    kiesel(n, saat, abstand, radius) {
      const farben = ['#fffdf7', '#cdbf9f', '#8d9a92', '#b98f6a', '#5f6f70'];
      let out = '';
      const zeigen = Math.min(n, 16);
      const enger = zeigen > 12 ? 0.68 : zeigen > 7 ? 0.8 : 1;
      radius *= zeigen > 12 ? 0.8 : zeigen > 7 ? 0.9 : 1;
      for (let k = 0; k < zeigen; k++) {
        const w = k * 2.39996 + saat * 1.3, r = abstand * enger * Math.sqrt(k + (zeigen > 1 ? 0.35 : 0));
        out += '<ellipse class="stein" cx="' + (Math.cos(w) * r).toFixed(1) + '" cy="' + (Math.sin(w) * r).toFixed(1) + '" rx="' + (radius * (1 + ((k * 7 + saat) % 3) * 0.08)).toFixed(1) + '" ry="' + (radius * 0.84).toFixed(1) +
          '" transform="rotate(' + ((k * 47 + saat * 31) % 180) + ' ' + (Math.cos(w) * r).toFixed(1) + ' ' + (Math.sin(w) * r).toFixed(1) + ')" fill="' + farben[(k * 3 + saat) % 5] + '" stroke="#241f1b" stroke-width="1.1"/>';
      }
      return out;
    }
    quanStein(r) {
      return '<ellipse rx="' + r + '" ry="' + r * 1.25 + '" fill="#b7472c" stroke="#241f1b" stroke-width="2"/><path d="M' + -r * .45 + ' ' + -r * .5 + 'H' + r * .45 + 'M0 ' + -r * .5 + 'V' + r * .6 + 'M' + -r * .55 + ' ' + r * .05 + 'H' + r * .55 + '" fill="none" stroke="#fffdf7" stroke-width="2" stroke-linecap="round"/>';
    }

    /* Ô Ăn Quan */
    oaq() {
      const regeln = '<h3>So wird gespielt</h3><ul><li>Dir gehört die Reihe auf deiner Seite. Nimm alle Steine aus einem deiner Felder und wähle eine Richtung.</li><li>Lege in jedes weitere Feld einen Stein. Ist das nächste Feld danach belegt, nimmst du es auf und legst weiter. Vor einem belegten Mandarinfeld endet der Zug.</li><li>Ist das nächste Feld leer und das übernächste nicht, gehört dir alles, was dort liegt. Wiederholt sich das Muster, fängst du gleich noch einmal.</li><li>Ein Kiesel zählt 1 Punkt, ein Mandarin 10.</li><li>Ist deine Reihe leer, legst du in jedes Feld einen Stein nach. Das kostet 5 Punkte.</li><li>Sind beide Mandarinfelder leer, nimmt jeder seine restlichen Steine. Wer mehr Punkte hat, gewinnt.</li></ul><button class="voll" data-zu>Verstanden</button>';
      this.male(this.kopf('Ô Ăn Quan', true) + '<p>Zehn Dorffelder, zwei Mandarine, fünfzig Kiesel. Kinder kratzen das Brett seit Generationen einfach in den Boden.</p><div class="wer"><button class="voll rot" data-art="zwei">Zu zweit spielen</button><button class="voll" data-art="leicht">Gegen den Dorfschüler</button><button class="voll" data-art="schwer">Gegen den Mandarin</button></div><button class="text" data-regeln>Erst die Regeln lesen</button>');
      this.kopfKlicks(regeln);
      this.beiKlick('[data-art]', el => { this.oaqRegeln = regeln; this.oaqBeginn(el.dataset.art); });
    }

    oaqBeginn(art) {
      const n = namen();
      const s = oaqStart();
      const lauf = this.lauf = { art, s, wahl: null, beschaeftigt: false, namen: [n[0], art === 'zwei' ? n[1] : art === 'leicht' ? 'Dorfschüler' : 'Mandarin'] };
      const feld = (i, kl) => '<button class="feld ' + kl + '" data-f="' + i + '"></button>';
      this.male(this.kopf('Ô Ăn Quan', true) +
        '<div class="lager s1"><b>' + esc(lauf.namen[1]) + '</b><output></output></div>' +
        '<div class="brett">' + feld(0, 'q0') + REIHE[1].map(i => feld(i, 'oben')).join('') + feld(6, 'q6') + REIHE[0].map(i => feld(i, 'unten')).join('') + '</div>' +
        '<div class="lager s0"><b>' + esc(lauf.namen[0]) + '</b><output></output></div>' +
        '<p class="ansage" aria-live="polite"></p><div class="zugwahl"></div>');
      this.kopfKlicks(this.oaqRegeln);
      this.beiKlick('[data-f]', el => this.oaqTipp(+el.dataset.f));
      this.oaqMale();
      this.oaqAnsage();
    }

    oaqMale(s = this.lauf.s, marke) {
      this.$$('[data-f]').forEach(el => {
        const i = +el.dataset.f, q = istQuan(i), n = s.dan[i];
        const eigen = !this.lauf.beschaeftigt && !s.ende && REIHE[s.dran].includes(i) && n > 0 && !(this.lauf.art !== 'zwei' && s.dran === 1);
        el.classList.toggle('frei', eigen);
        el.classList.toggle('gewaehlt', this.lauf.wahl === i);
        el.classList.toggle('aktiv', !!marke && marke.i === i && marke.t !== 'fang');
        el.classList.toggle('beute', !!marke && marke.i === i && marke.t === 'fang');
        el.disabled = !eigen;
        el.setAttribute('aria-label', q ? (s.quan[i] ? 'Mandarinfeld mit Mandarin und ' : 'Mandarinfeld mit ') + n + ' Kieseln' : 'Feld mit ' + n + ' Kieseln');
        el.innerHTML = q
          ? '<svg viewBox="0 0 60 208" aria-hidden="true"><g transform="translate(31 74)">' + (s.quan[i] ? this.quanStein(17) : '') + '</g><g transform="translate(31 118)">' + this.kiesel(n, i, 7, 5) + '</g></svg><i>' + (wert(s, i) || '') + '</i>'
          : '<svg viewBox="-28 -52 56 104" aria-hidden="true">' + this.kiesel(n, i, 9.8, 7) + '</svg><i>' + (n || '') + '</i>';
      });
      [0, 1].forEach(p => {
        const l = this.$('.lager.s' + p);
        l.querySelector('output').textContent = s.punkte[p];
        l.classList.toggle('dran', !s.ende && s.dran === p);
      });
    }

    oaqAnsage(text) {
      const { s, namen: n, art } = this.lauf;
      const a = this.$('.ansage');
      if (text) { a.textContent = text; return; }
      const nach = s.nachgelegt ? ' Die Reihe war leer, fünf Steine wurden nachgelegt.' : '';
      a.textContent = art !== 'zwei' && s.dran === 1 ? n[1] + ' überlegt …' : n[s.dran] + ' ist dran. Tippe auf eines deiner hellen Felder.' + nach;
    }

    oaqTipp(i) {
      const l = this.lauf;
      if (!l || l.beschaeftigt || l.s.ende) return;
      l.wahl = l.wahl === i ? null : i;
      this.oaqMale();
      const box = this.$('.zugwahl');
      if (l.wahl === null) { box.innerHTML = ''; this.oaqAnsage(); return; }
      const oben = i < 6;
      this.oaqAnsage(l.s.dan[i] === 1 ? 'Ein Kiesel. In welche Richtung?' : l.s.dan[i] + ' Kiesel. In welche Richtung?');
      box.innerHTML = '<div class="pfeile"><button class="voll" data-r="' + (oben ? -1 : 1) + '">Nach links</button><button class="voll" data-r="' + (oben ? 1 : -1) + '">Nach rechts</button></div>';
      this.beiKlick('[data-r]', el => this.oaqSpiele(i, +el.dataset.r));
      box.scrollIntoView({ block: 'nearest' });
    }

    async oaqSpiele(feld, richtung) {
      const l = this.lauf;
      if (!l || l.beschaeftigt) return;
      l.beschaeftigt = true; l.wahl = null;
      this.$('.zugwahl').innerHTML = '';
      const wer = l.namen[l.s.dran], sp = l.s.dran;
      const { s: neu, schritte } = oaqZug(l.s, feld, richtung);
      const v = kopie(l.s);
      const tempo = schritte.length > 40 ? 110 : schritte.length > 22 ? 170 : 240;
      let beute = 0;
      for (const st of schritte) {
        if (this.lauf !== l || !this.isConnected) return;
        if (st.t === 'nimm') v.dan[st.i] = 0;
        if (st.t === 'leg') v.dan[st.i]++;
        if (st.t === 'fang') { v.dan[st.i] = 0; if (istQuan(st.i)) v.quan[st.i] = false; v.punkte[sp] += st.p; beute += st.p; }
        this.oaqMale(v, st);
        if (st.t !== 'leg') this.oaqAnsage(st.t === 'fang' ? wer + ' fängt ' + st.p + (st.p === 1 ? ' Punkt.' : ' Punkte.') : wer + ' hat ' + st.hand + (st.hand === 1 ? ' Kiesel' : ' Kiesel') + ' in der Hand.');
        await warte(st.t === 'fang' ? 900 : st.t === 'nimm' ? tempo * 1.7 : tempo);
      }
      if (this.lauf !== l) return;
      l.s = neu; l.beschaeftigt = false;
      this.oaqMale();
      if (neu.ende) { await warte(500); if (this.lauf === l) this.oaqEnde(); return; }
      this.oaqAnsage();
      if (l.art !== 'zwei' && neu.dran === 1) {
        await warte(beute ? 900 : 600);
        if (this.lauf !== l) return;
        const zug = l.art === 'leicht' ? (Math.random() < .45 ? mische(oaqZuege(neu))[0] : oaqDenke(neu, 1)) : oaqDenke(neu, 4);
        this.oaqSpiele(zug[0], zug[1]);
      }
    }

    oaqEnde() {
      const { s, namen: n, art } = this.lauf;
      const [a, b] = s.punkte;
      const titel = a === b ? 'Unentschieden' : (a > b ? n[0] : n[1]) + ' gewinnt';
      this.ergebnis('Ô Ăn Quan', 'sampan', titel, n[0] + ' ' + a + ', ' + n[1] + ' ' + b + '. Hết quan, tàn dân: Die Mandarine sind fort, das Dorf löst sich auf.', () => this.oaqBeginn(art));
    }

    ergebnis(spiel, motiv, titel, text, nochmal) {
      this.lauf = null;
      this.male(this.kopf(spiel) + '<div class="ergebnis">' + bildSvg(motiv) + '<h2>' + esc(titel) + '</h2><p>' + esc(text) + '</p></div><div class="wer"><button class="voll rot" data-noch>Noch einmal</button><button class="leer" data-menue>Anderes Spiel</button></div>');
      this.kopfKlicks();
      this.beiKlick('[data-noch]', nochmal);
      this.nachOben();
    }

    stand(dran, punkte) {
      const n = namen();
      return '<div class="stand">' + [0, 1].map(p => '<div class="lager s' + p + (dran === p ? ' dran' : '') + '"><b>' + esc(n[p]) + '</b><output>' + punkte[p] + '</output></div>').join('') + '</div>';
    }

    /* Quizduell: eigenes Modul im Vollbild, wird erst beim Öffnen geladen. Geht das schief, bleibt das einfache Quiz. */
    async quiz() {
      const platz = this.buehne.firstElementChild;
      try { await ladeQuiz(); } catch { if (platz.isConnected) this.quizEinfach(); return; }
      if (!platz.isConnected || this.$('dialog.ganz')) return;
      const d = document.createElement('dialog'), q = document.createElement('reise-quiz');
      d.className = 'ganz';
      d.setAttribute('aria-label', 'Quizduell');
      d.append(q);
      this.wurzel.append(d);
      /* Zurück-Taste und Esc gehen Schritt für Schritt: Fundstück, Duell, Startseite, Spieleauswahl */
      d.close = () => { if (!q.zurueck()) HTMLDialogElement.prototype.close.call(d); };
      d.addEventListener('cancel', e => { if (e.target === d) { e.preventDefault(); d.close(); } });
      d.addEventListener('close', e => { if (e.target === d) d.remove(); });
      q.addEventListener('reise:quiz-zu', () => HTMLDialogElement.prototype.close.call(d));
      d.showModal();
    }
    quizEinfach() {
      let gesehen = store.get('quiz', []);
      let rest = FRAGEN.map((_, i) => i).filter(i => !gesehen.includes(i));
      if (rest.length < 10) { gesehen = []; rest = FRAGEN.map((_, i) => i); }
      const runde = mische(rest).slice(0, 10);
      store.set('quiz', gesehen.concat(runde));
      this.lauf = { runde, nr: 0, punkte: [0, 0] };
      this.quizFrage();
    }

    quizFrage() {
      const l = this.lauf, f = FRAGEN[l.runde[l.nr]], n = namen();
      let dran = l.nr % 2, versuch = 0;
      const antworten = mische([1, 2, 3]);
      const male = (text, fertig) => {
        this.$('.oben').innerHTML = this.stand(fertig ? -1 : dran, l.punkte);
        this.$('.warum').textContent = text;
      };
      this.male(this.kopf('Quizduell') + '<div class="oben"></div><div class="fortschritt" role="img" aria-label="Frage ' + (l.nr + 1) + ' von 10">' + l.runde.map((_, i) => '<i class="' + (i <= l.nr ? 'da' : '') + '"></i>').join('') + '</div><p class="frage">' + esc(f[0]) + '</p><div class="antworten">' + antworten.map(a => '<button data-a="' + a + '">' + esc(f[a]) + '</button>').join('') + '</div><p class="warum" aria-live="polite"></p><div class="weiter"></div>');
      this.kopfKlicks();
      male(n[dran] + ' antwortet. Richtig bringt 2 Punkte.');
      this.beiKlick('[data-a]', el => {
        const richtig = el.dataset.a === '1';
        el.disabled = true;
        if (!richtig && versuch === 0) {
          el.classList.add('nein'); versuch = 1; dran = 1 - dran;
          male('Leider nein. ' + n[dran] + ' darf noch raten, für 1 Punkt.');
          return;
        }
        if (richtig) l.punkte[dran] += versuch ? 1 : 2; else el.classList.add('nein');
        this.$$('[data-a]').forEach(b => { b.disabled = true; if (b.dataset.a === '1') b.classList.add('ja'); });
        male(f[4], true);
        this.$('.weiter').innerHTML = '<button class="voll rot">' + (l.nr === 9 ? 'Ergebnis ansehen' : 'Nächste Frage') + '</button>';
        this.beiKlick('.weiter button', () => {
          if (++l.nr < 10) { this.quizFrage(); return; }
          const [a, b] = l.punkte;
          this.ergebnis('Quizduell', 'schildkroete', a === b ? 'Gleich klug' : n[a > b ? 0 : 1] + ' gewinnt', n[0] + ' ' + a + ', ' + n[1] + ' ' + b + (a + b >= 16 ? '. Ihr könntet hier Führungen geben.' : '. Wer verloren hat, sucht das nächste Café aus.'), () => this.quizEinfach());
        });
        this.$('.weiter button').focus({ preventScroll: true });
      });
    }

    /* Memory */
    memory() {
      const wahl = mische(Object.keys(MOTIVE)).slice(0, 8);
      const decke = mische(wahl.concat(wahl));
      const l = this.lauf = { dran: 0, punkte: [0, 0], offen: [], fest: 0, gesperrt: false };
      const n = namen();
      this.male(this.kopf('Paare finden') + '<div class="oben">' + this.stand(0, l.punkte) + '</div><div class="tisch">' + decke.map((m, i) => '<button class="karte" data-k="' + i + '" data-m="' + m + '" aria-label="Karte ' + (i + 1) + ', verdeckt"><span class="rueck"><svg viewBox="-2 -2 106 104">' + bild('lotus', true) + '</svg></span><span class="vorne">' + bildSvg(m) + '</span></button>').join('') + '</div><p class="ansage" aria-live="polite">' + esc(n[0]) + ' beginnt. Deckt zwei Karten auf.</p>');
      this.kopfKlicks();
      this.beiKlick('[data-k]', async el => {
        if (this.lauf !== l || l.gesperrt || el.classList.contains('auf')) return;
        el.classList.add('auf');
        el.setAttribute('aria-label', MOTIVE[el.dataset.m].name);
        l.offen.push(el);
        if (l.offen.length < 2) return;
        l.gesperrt = true;
        const [a, b] = l.offen;
        l.offen = [];
        if (a.dataset.m === b.dataset.m) {
          l.punkte[l.dran]++; l.fest++;
          a.classList.add('p' + l.dran); b.classList.add('p' + l.dran);
          const m = MOTIVE[a.dataset.m];
          this.$('.ansage').textContent = m.name + '. ' + m.text;
          this.$('.oben').innerHTML = this.stand(l.dran, l.punkte);
          l.gesperrt = false;
          if (l.fest === 8) {
            l.gesperrt = true;
            await warte(2600);
            if (this.lauf !== l) return;
            const [x, y] = l.punkte;
            this.ergebnis('Paare finden', 'elefant', x === y ? 'Unentschieden' : n[x > y ? 0 : 1] + ' gewinnt', n[0] + ' ' + x + ', ' + n[1] + ' ' + y + '. Ein Gedächtnis wie ein Elefant.', () => this.memory());
          }
        } else {
          await warte(1150);
          if (this.lauf !== l) return;
          [a, b].forEach(k => { k.classList.remove('auf'); k.setAttribute('aria-label', 'Karte ' + (+k.dataset.k + 1) + ', verdeckt'); });
          l.dran = 1 - l.dran; l.gesperrt = false;
          this.$('.oben').innerHTML = this.stand(l.dran, l.punkte);
          this.$('.ansage').textContent = n[l.dran] + ' ist dran.';
        }
      });
    }

    /* Gesprächskarten */
    karten() {
      const themen = Object.keys(KARTEN);
      const stapel = {};
      let t = 0;
      const zieh = () => {
        const th = themen[t];
        if (!stapel[th] || !stapel[th].length) stapel[th] = mische(KARTEN[th]);
        return stapel[th].pop();
      };
      const male = () => {
        this.$('.platz').innerHTML = '<div class="zettel neu t' + t + '"><p aria-live="polite">' + esc(zieh()) + '</p><span>' + themen[t] + '</span></div>';
        this.$$('[data-t]').forEach((b, i) => b.setAttribute('aria-pressed', i === t));
      };
      this.male(this.kopf('Gesprächskarten') + '<div class="themen">' + themen.map((x, i) => '<button data-t="' + i + '">' + x + '</button>').join('') + '</div><div class="platz"></div><button class="voll" data-neu>Nächste Karte</button>');
      this.kopfKlicks();
      this.beiKlick('[data-t]', el => { t = +el.dataset.t; male(); });
      this.beiKlick('[data-neu]', male);
      male();
    }
  }

  /* ---------- Stempel ---------- */

  let pfadNr = 0;
  const FORMEN = {
    rund: r => '<circle cx="100" cy="100" r="' + r + '"/>',
    oval: r => '<ellipse cx="100" cy="100" rx="' + r * 1.04 + '" ry="' + r * .84 + '"/>',
    achteck: r => vieleck(8, r * 1.04, 22.5),
    sechseck: r => vieleck(6, r * 1.06, 0),
    tor: r => '<path d="M' + (100 - r * .86) + ' ' + (100 + r * .9) + 'V' + (100 - r * .06) + 'A' + r * .86 + ' ' + r * .86 + ' 0 0 1 ' + (100 + r * .86) + ' ' + (100 - r * .06) + 'V' + (100 + r * .9) + 'Z"/>'
  };
  function vieleck(n, r, dreh) {
    const p = [];
    for (let i = 0; i < n; i++) {
      const w = (i * 360 / n + dreh) * Math.PI / 180;
      p.push((100 + Math.cos(w) * r).toFixed(1) + ' ' + (100 + Math.sin(w) * r).toFixed(1));
    }
    return '<path d="M' + p.join('L') + 'Z"/>';
  }

  function stempel(ort, datum, { leer = false, roh = false } = {}) {
    const id = 'sp' + (++pfadNr), form = FORMEN[ort.form];
    const flach = ort.form === 'oval', tor = ort.form === 'tor', sechs = ort.form === 'sechseck';
    if (leer) return '<svg viewBox="0 0 200 200" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.6" stroke-dasharray="5 6">' + form(92) + '</g></svg>';
    const cy = tor ? 94 : 100, rx = flach ? 70 : tor ? 55 : 64, ry = flach ? 51 : rx;
    const ux = flach ? 83 : 76, uy = flach ? 65 : 76;
    const gross = tor || flach ? 15 : ort.lokal.length > 8 ? 15.5 : 18;
    const schrift = 'font-family="system-ui,-apple-system,Segoe UI,Roboto,sans-serif" font-weight="700" fill="currentColor" text-anchor="middle"';
    const filter = roh ? '' : ' filter="url(#' + id + 'f)"';
    const oben = sechs
      ? '<text x="100" y="46" font-size="11.5" letter-spacing=".4" ' + schrift + '>' + ort.lokal + '</text>'
      : '<path id="' + id + 'o" d="M' + (100 - rx) + ' ' + cy + 'A' + rx + ' ' + ry + ' 0 0 1 ' + (100 + rx) + ' ' + cy + '" fill="none"/><text font-size="' + gross + '" letter-spacing="1.5" ' + schrift + '><textPath href="#' + id + 'o" startOffset="50%">' + ort.lokal + '</textPath></text>';
    const unten = tor || sechs
      ? '<text x="100" y="' + (tor ? 172 : 169) + '" font-size="13" letter-spacing="1.5" ' + schrift + '>' + ort.land + '</text>'
      : '<path id="' + id + 'u" d="M' + (100 - ux) + ' 100A' + ux + ' ' + uy + ' 0 0 0 ' + (100 + ux) + ' 100" fill="none"/><text font-size="12.5" letter-spacing="1.5" ' + schrift + '><textPath href="#' + id + 'u" startOffset="50%">' + ort.land + '</textPath></text>';
    const g = flach ? .56 : tor ? .62 : .64, mx = 100 - 51 * g, my = (flach ? 96 : tor ? 97 : 97) - 51 * g;
    return '<svg viewBox="0 0 200 200" role="img" aria-label="Stempel ' + ort.name + (datum ? ', ' + datumKurz(datum) : '') + '">' +
      (roh ? '' : '<filter id="' + id + 'f" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency=".55" numOctaves="2" seed="' + (ort.id.length * 7) + '" result="n"/><feColorMatrix in="n" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -7 4.9" result="m"/><feComposite in="SourceGraphic" in2="m" operator="in"/></filter>') +
      '<g' + filter + '><g fill="none" stroke="currentColor"><g stroke-width="4.5">' + form(94) + '</g><g stroke-width="1.4">' + form(86) + '</g></g>' + oben + unten +
      '<g transform="translate(' + mx + ' ' + my + ') scale(' + g + ')">' + bild(ort.motiv, true) + '</g>' +
      (datum ? '<text x="100" y="' + (flach ? 138 : tor ? 149 : sechs ? 150 : 147) + '" font-size="12.5" letter-spacing="1" ' + schrift + '>' + datumKurz(datum) + '</text>' : '') + '</g></svg>';
  }

  const INK = { hanoi: '#b7472c', lanha: '#103f40', cantho: '#8a5a12', saigon: '#b7472c', muine: '#103f40', siemreap: '#8a5a12', luang: '#3f6651' };

  /* ---------- <reise-sprache> ---------- */

  /* Ergänzungen zu phrases.js. Lautschrift nach demselben System. */
  const MEHR = {
    vn: [
      { de: 'Auf Wiedersehen!', local: 'Tạm biệt!', say: 'Tam biët', group: 'Nettes' },
      { de: 'Prost!', local: 'Một, hai, ba, dzô!', say: 'Mot, hai, ba, jo!', group: 'Nettes' },
      { de: 'Darf ich ein Foto machen?', local: 'Tôi chụp ảnh được không?', say: 'Toi tschup anj düök khong?', group: 'Nettes' },
      { de: 'Macht nichts!', local: 'Không sao!', say: 'Khong ssao', group: 'Nettes' },
      { de: 'Frohes neues Jahr!', local: 'Chúc mừng năm mới!', say: 'Tschuk müng nam möi', group: 'Nettes' },
      { de: 'Ich bin allergisch gegen Erdnüsse.', local: 'Tôi bị dị ứng đậu phộng (lạc).', say: 'Toi bi ji üng dau fong (lak)', group: 'Essen', allergie: true },
      { de: 'Einen Eiskaffee mit Milch, bitte.', local: 'Cho tôi một cà phê sữa đá ạ.', say: 'Tscho toi mot ka fe süa da a', group: 'Essen' },
      { de: 'Bitte bringen Sie mich zu dieser Adresse.', local: 'Làm ơn đưa tôi đến địa chỉ này.', say: 'Lam ön düa toi den dia tschi nai', group: 'Unterwegs' }
    ],
    kh: [
      { de: 'Auf Wiedersehen!', local: 'លាហើយ!', say: 'Lië hauj', group: 'Nettes' },
      { de: 'Prost!', local: 'ជល់កែវ!', say: 'Tschul käw!', group: 'Nettes' },
      { de: 'Darf ich ein Foto machen?', local: 'ខ្ញុំអាចថតរូបបានទេ?', say: 'Knjum atsch toot ruup baan te?', group: 'Nettes' },
      { de: 'Macht nichts!', local: 'មិនអីទេ!', say: 'Min äi te', group: 'Nettes' },
      { de: 'Frohes neues Jahr!', local: 'សួស្តីឆ្នាំថ្មី!', say: 'Ssua-sdäi tschnam tmäi', group: 'Nettes' },
      { de: 'Ich darf keine Erdnüsse essen.', local: 'ខ្ញុំមិនអាចញ៉ាំសណ្តែកដីបានទេ។', say: 'Knjum min atsch njam ssan-däk däi baan te', group: 'Essen', allergie: true },
      { de: 'Bitte bringen Sie mich zu dieser Adresse.', local: 'សូមជូនខ្ញុំទៅអាសយដ្ឋាននេះ។', say: 'Soom tschuun knjum töw a-ssai-jathaan nih', group: 'Unterwegs' }
    ],
    la: [
      { de: 'Auf Wiedersehen!', local: 'ລາກ່ອນ!', say: 'Laa kon', group: 'Nettes' },
      { de: 'Prost!', local: 'ຕຳຈອກ!', say: 'Tam tschok!', group: 'Nettes' },
      { de: 'Darf ich ein Foto machen?', local: 'ຂ້ອຍຖ່າຍຮູບໄດ້ບໍ່?', say: 'Khoi taai huup dai bo?', group: 'Nettes' },
      { de: 'Macht nichts!', local: 'ບໍ່ເປັນຫຍັງ!', say: 'Bo pen njang', group: 'Nettes' },
      { de: 'Frohes neues Jahr!', local: 'ສະບາຍດີປີໃໝ່!', say: 'Sa-bai dii pii mai', group: 'Nettes' },
      { de: 'Ich darf keine Erdnüsse essen.', local: 'ຂ້ອຍກິນຖົ່ວດິນບໍ່ໄດ້', say: 'Khoi kin tua din bo dai', group: 'Essen', allergie: true },
      { de: 'Bitte bringen Sie mich zu dieser Adresse.', local: 'ກະລຸນາພາຂ້ອຍໄປທີ່ຢູ່ນີ້', say: 'Ka-lu-naa paa khoi pai tii-juu nii', group: 'Unterwegs' }
    ]
  };
  const ZAHLEN = {
    vn: ['một', 'hai', 'ba', 'bốn', 'năm', 'sáu', 'bảy', 'tám', 'chín', 'mười', 'một trăm', 'một nghìn'].map((w, i) => ({ w, s: ['mot', 'hai', 'ba', 'bon', 'nam', 'ssau', 'bai', 'tam', 'tschin', 'müöi', 'mot tscham', 'mot ngin'][i] })),
    kh: ['មួយ', 'ពីរ', 'បី', 'បួន', 'ប្រាំ', 'ប្រាំមួយ', 'ប្រាំពីរ', 'ប្រាំបី', 'ប្រាំបួន', 'ដប់', 'មួយរយ', 'មួយពាន់'].map((w, i) => ({ w, s: ['muoi', 'pii', 'bäi', 'buon', 'pram', 'pram-muoi', 'pram-pii', 'pram-bäi', 'pram-buon', 'dop', 'muoi roi', 'muoi poan'][i], z: ['១', '២', '៣', '៤', '៥', '៦', '៧', '៨', '៩', '១០', '១០០', '១០០០'][i] })),
    la: ['ໜຶ່ງ', 'ສອງ', 'ສາມ', 'ສີ່', 'ຫ້າ', 'ຫົກ', 'ເຈັດ', 'ແປດ', 'ເກົ້າ', 'ສິບ', 'ໜຶ່ງຮ້ອຍ', 'ໜຶ່ງພັນ'].map((w, i) => ({ w, s: ['nüng', 'ssong', 'ssaam', 'ssii', 'haa', 'hok', 'tschet', 'pät', 'kao', 'ssip', 'nüng hoi', 'nüng pan'][i], z: ['໑', '໒', '໓', '໔', '໕', '໖', '໗', '໘', '໙', '໑໐', '໑໐໐', '໑໐໐໐'][i] }))
  };
  const LAENDER = { vn: 'Vietnam', kh: 'Kambodscha', la: 'Laos' };
  const SCHRIFT = 'system-ui,-apple-system,"Khmer Sangam MN","Lao Sangam MN","Noto Sans Khmer","Noto Sans Lao","Segoe UI",Roboto,sans-serif';

  /* Alle Sätze eines Landes: phrases.js, MEHR und die Ergänzungen aus claude/sprachkurs.js */
  const saetze = land => {
    const w = (window.WORDS || {})[land], kurs = window.REISE_KURS;
    return (w ? w.phrases : []).map(p => p.de === 'Wie viel kostet das?' ? { ...p, group: 'Markt' } : p)
      .concat(MEHR[land], kurs ? kurs.saetze[land] : []);
  };

  /* Sprachausgabe: in der Android-App über die Brücke, sonst über den Browser. Nur wenn es eine passende Stimme gibt. */
  const stimmenLaden = () => {
    if (window.LotusAndroid) window.LotusAndroid.startVoices();
    else if ('speechSynthesis' in window) { try { speechSynthesis.getVoices(); } catch { /* keine Stimmen */ } }
  };
  const stimme = locale => {
    if (!locale) return null;
    if (window.LotusAndroid) return window.LotusAndroid.canSpeak(locale) ? { lang: locale } : null;
    try { return speechSynthesis.getVoices().find(v => v.lang.replace('_', '-').toLowerCase().startsWith(locale.slice(0, 2))) || null; } catch { return null; }
  };
  const sprich = (text, locale) => {
    const v = stimme(locale);
    if (!v) return false;
    if (window.LotusAndroid) { window.LotusAndroid.sayPhrase(text, v.lang); return true; }
    const u = new SpeechSynthesisUtterance(text);
    u.voice = v; u.lang = v.lang; u.rate = .8;
    speechSynthesis.cancel(); speechSynthesis.speak(u);
    return true;
  };
  const still = () => { if (!window.LotusAndroid) { try { speechSynthesis.cancel(); } catch { /* nichts zu stoppen */ } } };
  /* Für die Suche: Groß- und Kleinschreibung, Umlaute und Tonzeichen spielen keine Rolle */
  const schlicht = t => String(t).toLowerCase().replace(/đ/g, 'd').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’'.,!?…]/g, '');

  class Sprache extends Basis {
    static observedAttributes = ['land', 'ansicht'];
    static stil = `
      .buehne{max-width:620px;margin:0 auto;padding:0 0 12px}
      .laender{display:grid;grid-template-columns:1fr 1.25fr 1fr;border-bottom:2px solid var(--kohle)}
      .laender button{min-height:52px;text-align:center;white-space:nowrap;font:400 clamp(15.5px,4.6vw,18px)/1.2 var(--titel);color:var(--leise);border-radius:8px 8px 0 0}
      .laender button[aria-selected=true]{background:var(--kohle);color:#fff}
      .modus{display:grid;grid-template-columns:1fr 1fr;gap:4px;margin-top:14px;padding:4px;border-radius:8px;background:#ece7db}
      .modus button{min-height:46px;border-radius:6px;text-align:center;font-weight:600;color:var(--leise)}
      .modus button[aria-selected=true]{background:#fff;color:var(--petrol);box-shadow:0 1px 3px #241f1b26}
      .suche{display:block;width:100%;min-height:50px;margin-top:14px;padding:10px 16px;border:1.5px solid #cfc8b9;border-radius:6px;background:#fff;color:inherit;font:inherit;-webkit-appearance:none;appearance:none}
      .suche::placeholder{color:var(--leise);opacity:1}
      .suche:focus-visible{outline-offset:0}.liste{margin-top:12px}.nix{padding:18px 0}
      .gruppen{display:flex;gap:0 14px;flex-wrap:wrap;margin:10px 0 6px;font-size:16px}
      .gruppen button{min-height:44px;color:var(--leise);border-bottom:3px solid transparent}
      .gruppen button[aria-pressed=true]{color:var(--kohle);font-weight:600;border-color:var(--rot)}
      .satz li+li{border-top:1px solid var(--linie)}
      .satz button{display:block;width:100%;padding:15px 0 16px}
      .satz .de{display:block;color:var(--leise)}
      .satz .lokal{display:block;font:500 25px/1.4 ${SCHRIFT};margin:3px 0 2px;overflow-wrap:anywhere}
      .satz .laut{display:block;color:var(--petrol);font-weight:600}
      .zahlen{display:grid;grid-template-columns:repeat(2,1fr);gap:0 22px;margin-top:8px}
      .zahlen li{display:grid;grid-template-columns:62px 1fr;align-items:center;gap:10px;min-height:66px;border-top:1px solid var(--linie)}
      .zahlen b{font:400 27px/1 var(--titel);font-variant-numeric:tabular-nums}
      .zahlen strong{display:block;font:500 19px/1.4 ${SCHRIFT}}
      .zahlen span span{display:block;color:var(--petrol);font-weight:600;font-size:15px}
      .sitte{margin-top:28px;padding-top:20px;border-top:2px solid var(--kohle)}
      .sitte li{margin-top:12px;padding-left:16px;border-left:4px solid var(--gelb)}
      details{margin-top:20px;color:var(--leise)}summary{min-height:44px;display:flex;align-items:center;cursor:pointer;text-decoration:underline;text-underline-offset:4px}
      details a{color:var(--petrol);display:inline-block;padding:6px 0}
      .zeig{width:100vw;height:100dvh;background:var(--petrol);color:#fff;padding:calc(20px + env(safe-area-inset-top)) 24px calc(20px + env(safe-area-inset-bottom))}
      .zeig[open]{display:flex;flex-direction:column;justify-content:space-between;gap:20px}
      .zeig .inhalt{flex:1;display:flex;flex-direction:column;justify-content:center;gap:20px;text-align:center;transition:transform .3s}
      .zeig.um .inhalt{transform:rotate(180deg)}
      .zeig .lokal{font:600 clamp(34px,11.5vw,66px)/1.35 ${SCHRIFT};overflow-wrap:anywhere;text-wrap:balance}
      .zeig .de{font:400 21px/1.35 var(--titel);color:#cfe0d8}.zeig .laut{color:#f2cf86;font-size:20px;font-weight:600}
      .zeig .tasten{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;gap:10px}
      .zeig .tasten button{min-height:54px;border:1.5px solid #7fa39a;border-radius:6px;text-align:center;font-weight:600;color:#fff}
      .zeig .warn{font-size:16px;color:#f7e3b8}
    `;

    get land() {
      const a = this.getAttribute('land');
      return this._land || (LAENDER[a] ? a : store.get('land', 'vn'));
    }
    get lernen() { return !!customElements.get('reise-kurs') && (this._ansicht || this.getAttribute('ansicht')) === 'kurs'; }
    attributeChangedCallback(name) { if (name === 'land') this._land = null; else this._ansicht = null; if (this.isConnected) this.zeige(); }
    connectedCallback() { super.connectedCallback(); stimmenLaden(); }

    zeige() {
      const land = this.land, w = (window.WORDS || {})[land] || {}, lernen = this.lernen;
      this.male('<div class="laender" role="tablist" aria-label="Land">' + Object.entries(LAENDER).map(([k, v]) => '<button role="tab" aria-selected="' + (k === land) + '" data-l="' + k + '">' + v + '</button>').join('') + '</div>' +
        (customElements.get('reise-kurs') ? '<div class="modus" role="tablist" aria-label="Ansicht"><button role="tab" aria-selected="' + !lernen + '" data-m="liste">Nachschlagen</button><button role="tab" aria-selected="' + lernen + '" data-m="kurs">Lernen</button></div>' : '') +
        /* Der Kurs liegt als normales Kind in der App. So findet die Zurück-Taste von Android auch seine Fenster. */
        (lernen ? '<slot></slot>' : '<input class="suche" type="search" aria-label="Satz suchen" placeholder="Suchen, zum Beispiel Rechnung" autocomplete="off" value="' + esc(this._suche || '') + '"><div class="liste"></div>' +
          (w.etiquette ? '<section class="sitte"><h3>So macht ihr eine gute Figur</h3><ul>' + w.etiquette.map(t => '<li>' + esc(t) + '</li>').join('') + '</ul></section>' : '') +
          (w.sources ? '<details><summary>Quellen</summary><ul>' + w.sources.concat(((window.REISE_KURS || {}).quellen || {})[land]?.map(([title, url]) => ({ title, url })) || []).map(q => '<li><a href="' + esc(q.url) + '" target="_blank" rel="noopener noreferrer">' + esc(q.title) + '</a></li>').join('') + '</ul></details>' : '')));
      this.beiKlick('[data-l]', el => { this._land = el.dataset.l; store.set('land', this._land); this.zeige(); });
      this.beiKlick('[data-m]', el => { this._ansicht = el.dataset.m; this.zeige(); });
      const kurs = this.querySelector('reise-kurs');
      if (!lernen) { kurs?.remove(); this.zeigeListe(); this.$('.suche').addEventListener('input', e => { this._suche = e.target.value; this.zeigeListe(); }); }
      else if (kurs) kurs.setAttribute('land', land);
      else { const k = document.createElement('reise-kurs'); k.setAttribute('land', land); this.append(k); }
    }

    zeigeListe() {
      const land = this.land, w = (window.WORDS || {})[land] || {}, lang = (w.locale || '').slice(0, 2);
      const alle = saetze(land), suche = schlicht(this._suche || '').trim();
      const gruppen = ['Alltag', 'Essen', 'Markt', 'Unterwegs', 'Nettes', 'Hilfe', 'Zahlen'].filter(g => g === 'Zahlen' || alle.some(p => p.group === g));
      const g = gruppen.includes(this._gruppe) ? this._gruppe : gruppen[0];
      const taxi = (privat().adressen || []).filter(a => a.land === land).map(a => ({ de: 'Bringen Sie uns bitte hierher: ' + a.name, local: a.lokal || a.adresse, say: a.lokal ? a.adresse : '', group: 'Unterwegs' }));
      const karten = suche ? taxi.concat(alle).filter(p => schlicht(p.de + ' ' + p.local + ' ' + p.say).includes(suche)) : (g === 'Unterwegs' ? taxi : []).concat(alle.filter(p => p.group === g));
      const zeile = (p, i) => '<li><button data-s="' + i + '"><span class="de">' + esc(p.de) + '</span><span class="lokal" lang="' + lang + '">' + esc(p.local) + '</span>' + (p.say ? '<span class="laut">' + esc(p.say) + '</span>' : '') + '</button></li>';
      this.$('.liste').innerHTML = (suche ? '' : '<div class="gruppen">' + gruppen.map(x => '<button aria-pressed="' + (x === g) + '" data-g="' + x + '">' + x + '</button>').join('') + '</div>') +
        (!suche && g === 'Zahlen'
          ? '<ul class="zahlen">' + ZAHLEN[land].map((z, i) => '<li><b>' + (i < 10 ? i + 1 : i === 10 ? 100 : '1000') + '</b><span><strong>' + (z.z ? z.z + '&ensp;' : '') + z.w + '</strong><span>' + z.s + '</span></span></li>').join('') + '</ul>'
          : karten.length ? '<p class="leise">Antippen, dann groß herzeigen' + (stimme(w.locale) ? ' oder vorsprechen lassen' : '') + '.</p><ul class="satz">' + karten.map(zeile).join('') + '</ul>'
            : '<p class="leise nix">Dazu gibt es hier noch keinen Satz. Versucht ein einzelnes Wort wie Wasser, links oder Arzt.</p>');
      this.beiKlick('[data-g]', el => { this._gruppe = el.dataset.g; this.zeigeListe(); });
      this.beiKlick('[data-s]', el => this.zeigeKarte(karten[+el.dataset.s], w.locale));
    }

    zeigeKarte(p, locale) {
      const v = p.say && stimme(locale);
      const d = this.dialog('<div class="inhalt"><p class="lokal" lang="' + (locale || '').slice(0, 2) + '">' + esc(p.local) + '</p>' + (p.say ? '<p class="laut">' + esc(p.say) + '</p>' : '') + '<p class="de">' + esc(p.de) + '</p>' + (p.allergie ? '<p class="warn">Bei Allergien immer auch die Reiseleitung nachfragen lassen.</p>' : '') + '</div><div class="tasten">' + (v ? '<button data-v>Vorsprechen</button>' : '') + '<button data-um>Umdrehen</button><button data-zu>Schließen</button></div>', 'zeig');
      d.querySelector('[data-um]').addEventListener('click', () => d.classList.toggle('um'));
      d.querySelector('[data-v]')?.addEventListener('click', () => sprich(p.local, locale));
    }
  }

  /* ---------- <reise-post> ---------- */

  class Post extends Basis {
    static observedAttributes = ['heute'];
    static stil = `
      .buehne{max-width:560px;margin:0 auto;padding:4px 0 12px}
      .kuvert{display:block;position:relative;width:100%;aspect-ratio:1.5;margin:18px 0 8px;perspective:900px}
      .kuvert .ruecken,.kuvert .front,.kuvert .klappe,.kuvert .blattl{position:absolute;display:block}
      .ruecken{inset:0;background:#c98f4e;border-radius:6px}
      .blattl{left:7%;right:7%;top:10%;bottom:6%;opacity:0;background:#fffdf7;border-radius:3px;transition:transform .7s .35s cubic-bezier(.3,.8,.3,1)}
      .front{inset:0;width:100%;height:100%;border-radius:6px;overflow:hidden}
      .klappe{inset:0 0 auto;height:58%;transform-origin:50% 0;transition:transform .45s ease-in}
      .klappe svg,.front svg{display:block;width:100%;height:100%}
      .siegel{position:absolute;left:50%;top:56%;width:84px;height:84px;margin:-42px 0 0 -42px;display:grid;place-items:center;border-radius:47% 53% 51% 49%/52% 48% 53% 47%;background:var(--rot);color:#f6d9c8;box-shadow:inset 0 0 0 7px #9c3820,0 3px 8px rgba(60,20,8,.35);transition:opacity .25s,transform .25s}
      .siegel svg{width:48px;height:48px}
      .kuvert.auf .klappe{transform:rotateX(178deg)}.kuvert.auf .siegel{opacity:0;transform:scale(1.25)}
      .kuvert.auf .blattl{opacity:1;transform:translateY(-34%)}
      .kuvert+p{text-align:center}
      .brief{margin:16px 0 26px;padding:30px 24px 34px;background:#fffdf7;border:1px solid var(--linie);border-radius:3px;position:relative}
      .brief .marke{float:right;width:86px;margin:-8px -4px 10px 16px;padding:7px;background:#fff;border:2px dotted #bfb39c}
      .brief time{display:block;color:var(--leise)}
      .brief h3{font-size:29px;margin:8px 0 18px}
      .brief p{font:400 19px/1.62 var(--titel)}.brief p+p{margin-top:1em}
      .brief .von{margin-top:1.5em;text-align:right;font-style:italic}
      .brief.neu{animation:heben .5s cubic-bezier(.2,.8,.3,1)}
      @keyframes heben{from{transform:translateY(34px);opacity:0}}
      .stapel{margin-top:30px}.stapel ul{margin-top:8px}
      .stapel li{border-top:1px solid var(--linie)}
      .stapel button,.stapel .warten{display:grid;grid-template-columns:44px 1fr;align-items:center;gap:14px;width:100%;min-height:64px;padding:8px 0}
      .stapel strong{display:block;font:400 19px/1.25 var(--titel)}.stapel small{display:block;font-size:15px;color:var(--leise)}
      .mini{width:44px;height:30px;border-radius:3px;background:#dcaa6c;position:relative;overflow:hidden}
      .mini::before{content:"";position:absolute;left:50%;top:-22px;width:32px;height:32px;margin-left:-16px;background:#c98f4e;transform:rotate(45deg)}
      .mini::after{content:"";position:absolute;left:50%;top:8px;width:11px;height:11px;margin-left:-5.5px;border-radius:50%;background:var(--rot)}
      .mini.offen{background:#fffdf7;border:1.5px solid var(--linie)}.mini.offen::before{background:none;border:1.5px solid var(--linie)}.mini.offen::after{display:none}
      .warten{color:var(--leise)}
      .keine{text-align:center;padding:26px 0}.keine svg{width:130px;margin:0 auto 16px}
      .keine p{margin-top:10px}
    `;

    attributeChangedCallback() { if (this.isConnected) this.zeige(); }
    get heute() { return this.getAttribute('heute') || tagHeute(); }
    briefe() {
      const b = privat().briefe;
      return (Array.isArray(b) ? b : []).filter(x => x && /^\d{4}-\d{2}-\d{2}$/.test(x.datum) && x.text).sort((x, y) => x.datum.localeCompare(y.datum));
    }

    zeige(offen) {
      const alle = this.briefe(), heute = this.heute, gelesen = store.get('post', {});
      if (!alle.length) {
        this.male('<div class="keine">' + bildSvg('lampion') + '<h2>Hier kommt Post an</h2><p>Sobald euer persönliches Reisepaket geladen ist, wartet für jeden Reisetag ein versiegelter Brief.</p></div>');
        return;
      }
      const da = alle.filter(b => b.datum <= heute), spaeter = alle.filter(b => b.datum > heute);
      const ungelesen = da.filter(b => !gelesen[b.datum]);
      const dran = (offen && alle.find(b => b.datum === offen.datum)) || (ungelesen.length ? ungelesen[ungelesen.length - 1] : da[da.length - 1]);
      const zu = dran && !gelesen[dran.datum];
      let kopf = '';
      if (!dran) kopf = this.kuvert() + '<p>Der erste Brief öffnet sich am ' + datumLang(spaeter[0].datum) + '.</p>';
      else if (zu) kopf = this.kuvert(dran) + '<p>' + (dran.datum === heute ? 'Heute ist Post gekommen.' : 'Dieser Brief wartet seit ' + datumLang(dran.datum) + '.') + '</p>';
      else kopf = this.brief(dran);
      const zeile = b => '<li><button data-b="' + b.datum + '"><span class="mini' + (gelesen[b.datum] ? ' offen' : '') + '"></span><span><strong>' + (gelesen[b.datum] ? esc(b.titel || 'Brief') : 'Noch ungeöffnet') + '</strong><small>' + datumLang(b.datum) + '</small></span></button></li>';
      const andere = da.filter(b => b !== dran).reverse();
      this.male('<h2>Post von zu Hause</h2>' + kopf +
        (andere.length ? '<section class="stapel"><h3>Schon angekommen</h3><ul>' + andere.map(zeile).join('') + '</ul></section>' : '') +
        (spaeter.length ? '<section class="stapel"><h3>Noch unterwegs</h3><ul>' + spaeter.map(b => '<li><span class="warten"><span class="mini"></span><span>Öffnet sich am ' + datumLang(b.datum) + '</span></span></li>').join('') + '</ul></section>' : ''));
      this.beiKlick('button.kuvert', el => this.oeffne(el, dran));
      this.beiKlick('[data-b]', el => { this.zeige(alle.find(b => b.datum === el.dataset.b)); this.nachOben(); });
    }

    kuvert(b) {
      const tag = b ? 'button' : 'div';
      return '<' + tag + ' class="kuvert"' + (b ? ' aria-label="Brief vom ' + datumLang(b.datum) + ' öffnen"' : '') + '><span class="ruecken"></span><span class="blattl"></span><span class="front"><svg viewBox="0 0 300 200" preserveAspectRatio="none"><path d="M0 8 150 118 300 8V200H0Z" fill="#e0b074"/><path d="M0 200 118 94M300 200 182 94" stroke="#c98f4e" stroke-width="2"/></svg></span><span class="klappe"><svg viewBox="0 0 300 116" preserveAspectRatio="none"><path d="M4 0H296Q300 0 298 5L156 112Q150 116 144 112L2 5Q0 0 4 0Z" fill="#d49e5e"/><path d="M2 5 144 112Q150 116 156 112L298 5" fill="none" stroke="#b67c3e" stroke-width="1.5"/></svg></span><span class="siegel"><svg viewBox="-2 -2 106 104">' + bild('lotus', true) + '</svg></span></' + tag + '>';
    }

    brief(b, neu) {
      const ort = ORTE.find(o => o.id === b.ort);
      return '<article class="brief' + (neu ? ' neu' : '') + '"><div class="marke">' + bildSvg(MOTIVE[b.motiv] ? b.motiv : ort ? ort.motiv : 'lotus') + '</div><time datetime="' + b.datum + '">' + datumLang(b.datum) + '</time><h3>' + esc(b.titel || 'Für euch') + '</h3>' +
        String(b.text).split(/\n+/).map(t => '<p>' + esc(t) + '</p>').join('') + (b.von ? '<p class="von">' + esc(b.von) + '</p>' : '') + '</article>';
    }

    async oeffne(el, b) {
      if (el.classList.contains('auf')) return;
      el.classList.add('auf');
      await warte(1050);
      const g = store.get('post', {});
      g[b.datum] = true;
      store.set('post', g);
      this.zeige(b);
      this.$('.brief')?.classList.add('neu');
    }
  }

  /* ---------- Anmelden ---------- */

  for (const [name, klasse] of [['reise-spiele', Spiele], ['reise-sprache', Sprache], ['reise-post', Post]]) {
    if (!customElements.get(name)) customElements.define(name, klasse);
  }
  window.REISE_MODULE = { version: 3, intern: { Basis, BASIS, ORTE, MOTIVE, INK, ZURUECK, store, esc, mische, ruhig, warte, tagHeute, datumLang, datumKurz, privat, namen, hatNamen, bild, bildSvg, stempel }, orte: ORTE.map(o => o.id), motiv: bildSvg, quizLaden: ladeQuiz,
    /* FRAGEN: einfache Auswahlfragen aus dem Quizduell, gleiches Format wie früher, dazu an Stelle 5 die id */
    test: { oaqStart, oaqZug, oaqZuege, oaqDenke, FRAGEN, KARTEN, MOTIVE } };
  /* Sprachführer und Kurs teilen sich Sätze und Stimme, siehe claude/sprachkurs.js */
  window.REISE_MODULE.sprache = { mische, SCHRIFT, LAENDER, ZAHLEN, saetze, stimme, sprich, still, stimmenLaden };
})();
