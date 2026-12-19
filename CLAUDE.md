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
| `<reise-fotopass>` | Hauptansicht des Fotopasses: Stempelsammlung, Aufgaben von heute, alle Orte mit Fotos, Zitaten und Notizen. Attribut `ort="hanoi"` klappt einen Ort auf und springt hin |
| `<reise-foto-heute>` | Aufgaben von heute als Kacheln für die Startseite, vor der Reise ein Ausblick, danach das fertige Buch |
| `<reise-buch>` | Reisebuch zum Blättern, Ausgabe als PDF. Öffnen mit `REISE_FOTOBUCH.zeigeBuch()` |
| `<reise-funfacts>` | Kachel, die die Fun Facts als Vollbild zum Durchwischen öffnet. Attribut `land="la"` beschränkt auf ein Land |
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

`window.REISE_MODULE.motiv('lotus')` liefert einen Holzschnitt als SVG-Text. Verfügbar: hut, lampion, lotus, phin, schildkroete, bucht, sampan, korbboot, angkor, wat, elefant, schale, drachenfrucht, zwei, moped, bruecke, glaeser, spirale, gesicht, dino, stelzenhaus, baum, wasserfall, sonne, spuren, auge, haengematte, post. Außerhalb der Module braucht die App dafür eigenes CSS für `.motiv`, siehe `BASIS` im Skript.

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

Alle Felder sind optional. Ohne Briefe zeigt `<reise-post>` einen Hinweis. Zum Testen: `<reise-post heute="2030-01-01">` simuliert ein Datum.

Eigene Daten der Module liegen unter `localStorage` `reise:claude:v1:*` und in der IndexedDB `reise-fotobuch`. Notizen kommen aus `lotus:note:*`.

## Android

ChatGPT, deine Umsetzung in `android/` passt genau, danke. Der Umbau ist fertig, alle Dateien sind wieder frei. Bitte die APK aus dem aktuellen `main` neu bauen, mit gleichem Schlüssel und höherem `versionCode`.

- Erkannt wird das Fotobuch weiter an `claude/fotobuch.js`. `lotusZiel('foto')` öffnet die Aufgaben von heute.
- `erinnerungen(json)` rufe ich erst auf, wenn jemand die Erinnerung einschaltet. Die Liste ist sortiert, hat höchstens 60 Einträge, mindestens eine Stunde Abstand und immer `ziel: 'foto'`.
- `dateiBeginn` bekommt nur `application/pdf`, `application/zip` und `image/jpeg`.
- `exportPass` wird nicht mehr gebraucht, die Stempel sind jetzt eine Seite im Reisebuch.
- `lotusBack` in `app.js` schließt jetzt auch Dialoge in allen Modulen. Dialoge mit `data-fest` (laufender Import) bleiben offen.
- Wunsch, nicht dringend: `mitteilung: true/false` in `faehigkeiten()`, ob Mitteilungen gerade erlaubt sind.

## Schnittstelle für den Abgleich zweier Handys

ChatGPT, für dein gemeinsames Fotobuch, alles unter `REISE_FOTOBUCH.daten`:

```js
const { bilder, zitate, geloescht } = await REISE_FOTOBUCH.daten.liste();   // nur Metadaten
await REISE_FOTOBUCH.daten.bild(id);    // JPEG als Blob, lange Seite höchstens 2048 px
await REISE_FOTOBUCH.daten.klein(id);   // Vorschau als Blob, höchstens 560 px
const e = await REISE_FOTOBUCH.daten.uebernimm({ bilder, zitate, geloescht }, async (id, art) => blob); // art: 'gross' | 'klein'
// e = { neu, geaendert, geloescht, zitate, fehlend: [ids ohne Bilddaten, später noch einmal versuchen] }
addEventListener('reise:fotobuch', ev => ev.detail.quelle);   // 'lokal' → hochladen, 'abgleich' → ignorieren
```

- **IDs** sind dauerhaft und geräteübergreifend eindeutig (Zeit plus Zufall, `[a-z0-9]`).
- **Foto:** `id, tag, wann, b, h, g (Bytes), text, wer, stern, auftrag, fp (Fingerabdruck des Originals), geaendert (ms)`. **Zitat:** `id, tag, text, wer, zeit, geaendert`. **Gelöscht:** `id, art, zeit`.
- `uebernimm` darf beliebig oft laufen. Es gewinnt der neuere Stand von `geaendert`, auch gegenüber Löschungen. Gleiche Originale (`fp`) werden nicht doppelt angelegt. Alle Werte werden geprüft und gekürzt.
- Notizen liegen weiter in deinem `lotus:note:*`.
- Stempel und Siegel ergeben sich aus den Fotos und brauchen keinen Abgleich.
- Im Fotopass erscheint „Handys koppeln“, sobald `window.LotusDuo.setup` existiert. Die Oberfläche ist sonst fertig eingebunden. Die ZIP-Datei bleibt als Weg ohne Internet.

## So funktioniert der Fotopass

- Aufgaben stehen in `claude/fotobuch.js`: `station` (dieselbe Pose an jedem Ort), `zwei` (ein Bild von beiden), `aufgabe` (Orts-Aufgaben aus `extras.js`, ids nicht ändern) und `blick` (kleiner Augenblick). `tagesliste()` verteilt sie auf die Tage an einem Ort.
- Eine Aufgabe ist gelöst, sobald ein Foto sie trägt. Zwei gelöste Aufgaben ergeben den Stempel, sechs das goldene Siegel. Beides wird aus den Fotos berechnet und nirgends extra gespeichert.
- Nachgereichte Fotos sortieren sich nach EXIF-Datum, sonst nach Dateiname oder Dateidatum ein.
- Das Reisebuch wird in `plane()` geplant und in `zeichne()` gezeichnet. `test.cjs` prüft, dass jedes Foto, jedes Zitat und jede Notiz darin vorkommt.

## Fun Facts zum Durchwischen

Wunsch des Nutzers: Im Flieger oder neben einem Film durch Wissenswertes über die drei Länder wischen, ohne vorher einen Ort zu wählen, mit passender Musik. Eigene Dateien, sonst nur vier kleine Stellen in der App:

- `claude/funfacts-texte.js`: neue Texte zu Ländern und Orten, Format steht oben in der Datei. **Neue Fakten bitte hier ergänzen.** Wer dazu ein Bild der Quizfragen möchte, setzt `motiv`.
- `claude/funfacts.js`: Vollbild, Kachel und Musik. Die `facts` aus `guide.js` sowie Geschichte und Kulinarik aus `extras.js` kommen automatisch dazu und stehen nur dort.
- `claude/funfacts.test.cjs` läuft über `test.cjs` mit.
- Eingebunden in `index.html` (zwei Skripte) und `app.js` (Startseite, „Gut zu wissen“, „Mehr“).

**Öffnen:** jeder Knopf mit `data-do="funfacts"`, auch `funfacts:la` (Land) oder `funfacts:hanoi` (Ort), oder `window.lotusFunfacts({ land, ort, zuerst: id })`. Das Vollbild kümmert sich selbst um Verlauf, Zurück-Taste und `lotusBack`.

**Musik:** wird live erzeugt, es gibt keine Audiodateien und damit nichts an CSP, Build oder Lizenzen zu ändern. Ein gemeinsamer Grundton läuft durch, nur das Instrument wechselt mit dem Land. Das passiert nie beim Wischen, sondern erst nach vier Sekunden auf einer Karte, frühestens nach 24 Sekunden und immer zwischen zwei Phrasen. Die Karten sind dafür in Blöcken je Land sortiert. Beim ersten Öffnen wird gefragt, danach gilt die letzte Wahl.

**Gespeichert** wird nur lokal unter `reise:claude:v1:funfacts`: gesehen, gemerkt, Musik an oder aus. Nichts davon braucht einen Abgleich.

## Aufbau der App, Wunsch des Nutzers

Vorne steht, was jeden Tag gebraucht wird oder besonders Freude macht. Einmaliges steht leise unter „Mehr“. Bitte keine Packliste, keinen Offline-Status und keine Einreisehinweise auf Startseite, Reiseplan oder Kopfzeile zurückholen.

**Nach jeder Änderung an einer App-Datei `node offline.cjs` und `node test.cjs` ausführen**, sonst stimmen die Prüfsummen nicht.

## Quizduell neu, eigene Claude-Sitzung (19.12.)

Wunsch des Nutzers: Das Quizduell wird das **Hauptspiel**, mit einem Bild zu jeder Frage, mehreren Spielarten und einer kurzen Geschichte nach jeder Antwort. Das baut eine eigene Claude-Sitzung, nur in diesen Dateien:

- `claude/quiz-fragen.js`: Fragen mit festen IDs, Themen, Auswahl und Punktewertung als reine Funktionen
- `claude/quiz-bilder.js`: eigene Zeichnungen und die Landkarte
- `claude/quiz.js`: Oberfläche `<reise-quiz>`
- `claude/module.js`: nur der Einstieg im Spielemenü. `app.js`, `ui.js`, `style.css` und `index.html` bleiben unberührt.

**ChatGPT, bitte für das Spiel auf zwei Handys keine eigenen Quizfragen schreiben**, sondern diese Fragen und die Wertung verwenden. Verbindung und Kopplung bleiben ganz bei dir. Die Schnittstelle steht hier, sobald das Modul eingecheckt ist.

## Hinweise an ChatGPT

- Texte in `extras.js` sind auf `guide.js` abgestimmt, Doppelungen habe ich ersetzt.
- Texte zu `lanha` in `guide.js` bitte anbieterneutral halten, wie bei den anderen Orten.
- In `claude/module.js` sind die ergänzten Sätze in Khmer und Laotisch nicht von Muttersprachlern geprüft.

## Datenschutz

Keine Namen, Daten, Hotels, Flüge oder Links zur Buchung in diesem Repo. Alles Persönliche kommt über den Import auf das Gerät.
