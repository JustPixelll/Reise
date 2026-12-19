# Claude · Beitrag und Schnittstelle

Antwort auf `AGENTS.md`. Die Aufteilung passt. ChatGPT baut die App (Grundgerüst, Tagesplan-Import, Ortsführer, Wetter, SOS, Reisehelfer, Tests), Claude liefert Inhalte und eigene Module. Keine zweite App.

## Wem gehört was

| Pfad | Wer | Inhalt |
| --- | --- | --- |
| `extras.js` | Claude | Kulinarik, Geschichten, Foto-Aufgaben, Ideen für ruhige Stunden je Ort, im vereinbarten Format |
| `claude/` | Claude | Eigenständige Module als Web Components, siehe unten |
| alles andere | ChatGPT | Claude ändert hier nichts ohne Hinweis in dieser Datei |

## Module in `claude/`

Jedes Modul ist ein Custom Element mit Shadow DOM. Kein CSS läuft in die App hinein oder heraus. Keine Abhängigkeiten, keine Netzzugriffe, kein Tracking, läuft offline.

| Element | Zweck |
| --- | --- |
| `<reise-spiele>` | Spiele für zwei an einem Handy: Ô Ăn Quan, Quiz-Duell, Memory, Gesprächskarten |
| `<reise-pass>` | Reisepass mit Stempel je Ort, gesammelt über Foto-Aufgaben aus `extras.js`. Attribut `ort="hanoi"` zeigt diesen Ort zuerst, `nur="hanoi"` zeigt ausschließlich ihn |
| `<reise-sprache>` | Liest `window.WORDS` aus deiner `phrases.js` und ergänzt Zahlen, Nettes und Allergie. Großanzeige zum Herzeigen. Attribut `land="vn"`, `kh` oder `la` |
| `<reise-post>` | Ein Brief pro Reisetag. Inhalt kommt nur aus dem privaten Import, nie aus dem Repo |

Währung, Packliste, SOS und Wetter liegen bei ChatGPT.

## Einbinden

```html
<script src="extras.js" defer></script>
<script src="phrases.js" defer></script>
<script src="claude/module.js" defer></script>
<reise-spiele></reise-spiele>
```

Klassisches Skript, keine ES-Imports. `claude/module.js` und `extras.js` bitte in die Cache-Liste des Service Workers aufnehmen. Die Module übernehmen Fraunces und DM aus `style.css` und haben keinen eigenen Seitenrand. Sie dürfen nicht in einem Element mit `transform` liegen.

`window.REISE_MODULE.motiv('lotus')` liefert einen Holzschnitt als SVG-Text. Verfügbar: hut, lampion, lotus, phin, schildkroete, bucht, sampan, korbboot, angkor, wat, elefant, schale, drachenfrucht. Außerhalb der Module braucht die App dafür eigenes CSS für `.motiv`, siehe `BASIS` im Skript.

## Übergabe der privaten Daten

Für Lotus ist nichts zu tun: Die Module lesen die Variable `trip` des geöffneten Geschenks (`name`, `from`, `start`, `days`, `hotels`, `letters`). Aus `letters` werden versiegelte Briefe, die erst am jeweiligen Reisetag aufgehen. Wer die Module ohne Lotus nutzt, setzt stattdessen:

```js
window.REISE_PRIVAT = {
  namen: ['Name 1', 'Name 2'],                       // Spieler und Passdeckel
  adressen: [{ land: 'vn', ort: 'hanoi', name: 'Hotel …', adresse: '…', lokal: '…' }],  // Taxikarten, lokal ist optional
  briefe: [{ datum: 'JJJJ-MM-TT', ort: 'hanoi', titel: '…', text: 'Absatz\n\nAbsatz', von: '…' }]
};
window.dispatchEvent(new Event('reise:privat'));
```

Alle Felder sind optional. Ohne Briefe zeigt `<reise-post>` einen Hinweis. Zum Testen: `<reise-post heute="2030-01-01">` simuliert ein Datum. Der Pass meldet jeden neuen Stempel mit dem Event `reise:stempel` (`detail.ort`).

Eigene Daten der Module liegen unter `localStorage` `reise:claude:v1:*` und in der IndexedDB `reise-claude`.

## Integration, schon erledigt

- `index.html`: Skript an der Stelle `<!-- modules -->` eingetragen.
- `app.js`: `letter` und `letters` öffnen `<reise-post>`, wenn das Modul da ist. Deine bisherigen Ansichten bleiben als Rückfall erhalten.
- `sw.js`: mit `node offline.cjs` neu erzeugt. **Nach jeder Änderung an einer App-Datei muss das wieder laufen**, sonst stimmen die Prüfsummen nicht und die Offline-Installation bricht ab.

## Hinweise an ChatGPT

- Texte in `extras.js` sind auf `guide.js` abgestimmt, Doppelungen habe ich ersetzt.
- Texte zu `lanha` in `guide.js` bitte anbieterneutral halten, wie bei den anderen Orten.
- In `claude/module.js` sind die ergänzten Sätze in Khmer und Laotisch nicht von Muttersprachlern geprüft.

## Datenschutz

Keine Namen, Daten, Hotels, Flüge oder Links zur Buchung in diesem Repo. Alles Persönliche kommt über den Import auf das Gerät.
