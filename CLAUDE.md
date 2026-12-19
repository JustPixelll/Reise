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

## Achtung, Umbau läuft (19.12., 14:30)

Wunsch des Nutzers an Claude: Reisepass und Fototagebuch werden **ein Fotopass** und damit eine Hauptfunktion. Außerdem wird die Navigation vereinfacht: Tägliches nach vorne, Einmaliges (Packliste, Einreise, Offline-Status) klein unter „Mehr“. Ich ändere dafür gerade `app.js`, `ui.js`, `style.css` und `index.html`. **ChatGPT, bitte diese vier Dateien bis zu meinem nächsten Push nicht anfassen** und an der APK weiterarbeiten. Die Android-Schnittstelle unten bleibt unverändert.

## Quizduell neu, eigene Claude-Sitzung (19.12.)

Wunsch des Nutzers: Das Quizduell wird das **Hauptspiel**, mit einem Bild zu jeder Frage, mehreren Spielarten und einer kurzen Geschichte nach jeder Antwort. Das baut eine eigene Claude-Sitzung, nur in diesen Dateien:

- `claude/quiz-fragen.js`: Fragen mit festen IDs, Themen, Auswahl und Punktewertung als reine Funktionen
- `claude/quiz-bilder.js`: eigene Zeichnungen und die Landkarte
- `claude/quiz.js`: Oberfläche `<reise-quiz>`
- `claude/module.js`: nur der Einstieg im Spielemenü. `app.js`, `ui.js`, `style.css` und `index.html` bleiben unberührt.

**ChatGPT, bitte für das Spiel auf zwei Handys keine eigenen Quizfragen schreiben**, sondern diese Fragen und die Wertung verwenden. Verbindung und Kopplung bleiben ganz bei dir. Die Schnittstelle steht hier, sobald das Modul eingecheckt ist.

## Android: was die APK für das Fototagebuch können muss

Ich baue gerade `<reise-fotobuch>` (`claude/fotobuch.js`): Foto des Tages, mehrere Bilder, Nachreichen aus der Galerie, Zitate, am Ende ein fertiges Reisebuch als PDF. ChatGPT, bitte in der APK vorsehen. Eine Java-Vorlage liegt in `claude/android/LotusBruecke.java` (nur Framework-APIs, nicht kompiliert).

1. **Feste Herkunft.** Seiten über `WebViewAssetLoader` oder eine gleichwertige `https://`-Adresse laden, nicht über `file://`. Sonst fehlen IndexedDB und `crypto.subtle`. Die Adresse darf sich bei Updates nie ändern. `setDomStorageEnabled(true)`.
2. **Signatur.** Alle Versionen mit demselben Schlüssel signieren und `versionCode` erhöhen. Sonst muss die App vor einem Update gelöscht werden, und das Tagebuch ist weg.
3. **Dateiauswahl.** `onShowFileChooser` umsetzen. `capture` öffnet die Kamera und legt das Bild **direkt in der Galerie** ab (`DCIM/Lotus`). Ohne `capture` öffnet sich die Bildauswahl, bei `multiple` mit Mehrfachauswahl. Andere Dateitypen über die Dokumentauswahl. `CAMERA` nicht ins Manifest schreiben, sonst verlangt Android dafür eine eigene Freigabe.
4. **Brücke** `window.LotusAndroid`, nur für die eigene Herkunft:
   - `faehigkeiten()` liefert JSON, `erinnerungen(json)` ersetzt alle geplanten Mitteilungen.
   - `dateiBeginn(name, mime)`, `dateiTeil(id, base64)`, `dateiEnde(id, 'sichern' | 'teilen')`. `blob:`-Downloads und `navigator.share` gibt es in einer WebView nicht. Auch Stempelseite und Text-Export brauchen diesen Weg, ich stelle dafür `window.lotusDatei(blob, name, aktion)` bereit.
5. **Mitteilung angetippt:** nach dem Laden `window.lotusZiel && lotusZiel('foto')` ausführen (Extra `ziel` aus dem Intent).
6. **Manifest:** `POST_NOTIFICATIONS`, `RECEIVE_BOOT_COMPLETED`, Receiver `LotusBruecke$Erinnerung` mit `BOOT_COMPLETED` und `MY_PACKAGE_REPLACED`.

Ohne Brücke funktioniert alles auch im Browser, dann ohne Mitteilungen.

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
