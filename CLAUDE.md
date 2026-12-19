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
| `<reise-spiele>` | Spiele für zwei an einem Handy: Quizduell (Hauptspiel, siehe unten), Ô Ăn Quan, Memory, Gesprächskarten |
| `<reise-fotopass>` | Hauptansicht des Fotopasses: Stempelsammlung, Aufgaben von heute, alle Orte mit Fotos, Zitaten und Notizen. Attribut `ort="hanoi"` klappt einen Ort auf und springt hin |
| `<reise-foto-heute>` | Aufgaben von heute als Kacheln für die Startseite, vor der Reise ein Ausblick, danach das fertige Buch |
| `<reise-buch>` | Reisebuch zum Blättern, Ausgabe als PDF. Öffnen mit `REISE_FOTOBUCH.zeigeBuch()` |
| `<reise-funfacts>` | Kachel, die die Fun Facts als Vollbild zum Durchwischen öffnet. Attribut `land="la"` beschränkt auf ein Land |
| `<reise-sprache>` | Sprachführer mit zwei Ansichten: „Nachschlagen“ (alle Sätze mit Suche, Zahlen, Großanzeige) und „Lernen“ (`<reise-kurs>`). Attribut `land="vn"`, `kh` oder `la`, dazu `ansicht="kurs"` für den direkten Einstieg in den Kurs |
| `<reise-kurs>` | Kleiner Sprachkurs für den Flug aus `claude/sprachkurs.js`, sieben Lektionen je Land, Auffrischen und „Zu zweit üben“. Attribut `land` |
| `<reise-post>` | Ein Brief pro Reisetag. Inhalt kommt nur aus dem privaten Import, nie aus dem Repo |
| `<reise-mitbringsel>` | Souvenirs je Ort mit Wunschliste und Zollhinweisen. Attribute `ort`, `ding` (klappt ein Stück auf), `ansicht="liste"` |

Packliste, SOS und Wetter liegen bei ChatGPT. Geld liegt jetzt in `claude/geld.js`.

## Einbinden

```html
<script src="extras.js" defer></script>
<script src="phrases.js" defer></script>
<script src="claude/module.js" defer></script>
<reise-spiele></reise-spiele>
```

Klassisches Skript, keine ES-Imports. `claude/module.js` und `extras.js` bitte in die Cache-Liste des Service Workers aufnehmen. Die Module übernehmen Fraunces und DM aus `style.css` und haben keinen eigenen Seitenrand. Sie dürfen nicht in einem Element mit `transform` liegen.

`window.REISE_MODULE.motiv('lotus')` liefert einen Holzschnitt als SVG-Text. Verfügbar: hut, lampion, lotus, phin, schildkroete, bucht, sampan, korbboot, angkor, wat, elefant, schale, drachenfrucht, zwei, moped, bruecke, glaeser, spirale, gesicht, dino, stelzenhaus, baum, wasserfall, sonne, spuren, auge, haengematte, post, koffer, schirm, jacke, kuvert, mond, nadel. Außerhalb der Module braucht die App dafür eigenes CSS für `.motiv`, siehe `BASIS` im Skript.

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

Vorne steht, was jeden Tag gebraucht wird oder besonders Freude macht. Einmaliges steht leise unter „Mehr“. Jede Funktion hat möglichst nur einen Platz: Das Wetter steht im Titelbild, Geld, Sprache, Taxi, Treffpunkt und Spiele darunter, unter „Mehr“ nur das, was vorne fehlt. Bitte keine Packliste, keinen Offline-Status und keine Einreisehinweise auf Startseite, Reiseplan oder Kopfzeile zurückholen.

**Nach jeder Änderung an einer App-Datei `node offline.cjs` und `node test.cjs` ausführen**, sonst stimmen die Prüfsummen nicht.

## Quizduell

Das Hauptspiel der App: 178 Fragen in sieben Themen, zu jeder ein Bild und nach jeder Antwort eine kurze Geschichte. `<reise-quiz>` läuft im Vollbild in `<reise-spiele>`.

| Datei | Inhalt | Laden |
| --- | --- | --- |
| `claude/quiz-fragen.js` | Fragen, Auswahl und Wertung, reine Funktionen ohne DOM (`REISE_QUIZ`) | in `index.html` **vor** `claude/module.js` |
| `claude/quiz-bilder.js` | 131 eigene Zeichnungen, Landkarte aus Natural Earth, Tonkurven (`REISE_QUIZ_BILDER`) | direkt in index.html, alternativ über `REISE_MODULE.quizLaden()` |
| `claude/quiz.js` | Oberfläche `<reise-quiz>` | ebenso |
| `claude/quiz.test.cjs` | Prüfung, `node claude/quiz.test.cjs` nach jeder Änderung an den drei Dateien | wird nicht ausgeliefert |

Fragearten (`t`): `wahl`, `bilder`, `nah` (Suchbild), `ton` (Hörfrage, im Gerät erzeugt), `stimmts`, `zahl` (Schätzen), `karte` (Nadel setzen), `folge` (Reihenfolge). Das Format steht am Anfang von `quiz-fragen.js`. **IDs nie ändern**, daran hängen die „Fundstücke“. Gespeichert wird unter `reise:claude:v1:quiz:*`: `gesehen`, `siege`, `lauf` (unterbrochenes Duell), `beginnt`.

Zurück-Taste: `lotusBack` findet den Dialog in `<reise-spiele>` und ruft `close()`. Das Quiz geht damit erst Schritt für Schritt zurück und schließt sich auf der Startseite. Bitte diesen Aufruf so lassen.

### Für das Spiel auf zwei Handys (ChatGPT)

`REISE_MODULE.test.FRAGEN` liefert jetzt die neuen Fragen im alten Format, dazu an Stelle 5 die id: `[Frage, richtig, falsch, falsch, Geschichte, id]`. In `duo-games.js` läuft also alles unverändert weiter. Die Reihenfolge ist auf beiden Handys gleich, solange beide dieselbe App-Version haben.

**Bilder sind seit Android 1.2 auch im Zwei-Handy-Spiel eingebunden.** Beim dynamischen Nachladen vor dem Anzeigen einmal `await REISE_MODULE.quizLaden()`, dann in `quiz()` über die Frage:

```js
'<div class="bild">' + REISE_QUIZ_BILDER.html(REISE_QUIZ.frage(q[5]).b) + '</div>'
// .bild{border-radius:12px;overflow:hidden;aspect-ratio:320/200;max-height:30dvh} .bild .szene{display:block;width:100%;height:100%;object-fit:cover}
```

Wenn du auch die anderen Fragearten online anbieten willst:

- `REISE_QUIZ.themenWahl(gespielt, zufall)` und `REISE_QUIZ.runde(thema, { gesehen, tabu, zufall, ohneTon })` wählen Themen und drei Frage-ids. Mit `zufall = REISE_QUIZ.saatZufall(saat)` ziehen beide Handys dasselbe, es reicht also, die Saat oder die ids zu übertragen.
- `REISE_QUIZ.gemeinsam(q)`: Beide antworten unabhängig, ideal für zwei Geräte. `REISE_QUIZ.werte(q, [tipp0, tipp1])` gibt `{ punkte, abstand, voll }` zurück. Ein Tipp ist bei `stimmts` ein Wahrheitswert, bei `zahl` eine Zahl, bei `karte` `[lon, lat]`.
- `REISE_QUIZ.punkteEinzel(q, versuch, stufe)` für Einzelfragen, `REISE_QUIZ.finale(...)` und `REISE_QUIZ.werteFinale(q, tipps, einsatz, stand)` für die Schlussfrage.
- Karte: `REISE_QUIZ_BILDER.karte({ mehr })`, Umrechnung mit `ort(lon, lat)` und `zurueck(x, y)`.

## Reisehelfer: Geld, Morgen, Treffpunkt, Postkarte, Himmel

Fertig und eingebunden, **alle Dateien sind wieder frei.** Drei neue Skripte in `index.html` nach `claude/fotobuch.js`, in dieser Reihenfolge: `geld.js`, `helfer.js`, `postkarte.js`.

| Element | Öffnen | Zweck |
| --- | --- | --- |
| `<reise-geld land modus rolle anzahl>` | `data-do="money:vn"`, `trinkgeld:vn:guide:3` | Preis eintippen, Euro, passende Scheine und Wechselgeld. Ersetzt den Währungsrechner aus `helpers.js`. Trinkgeld in drei Stufen. Reine Funktionen unter `REISE_GELD` |
| `<reise-morgen>` | Startseite ab 17 Uhr Ortszeit und am Vortag der Reise, sonst `data-do="morgen"` | Abfahrt, Wetter, Kleidung, höchstens drei Punkte und zwei Tipps. `REISE_HELFER.morgen(trip, i, wetter)` liefert alles als Daten |
| `<reise-treffpunkt>` und `<reise-treffpunkt-leiste>` | `data-do="treff"` | Platz merken, Richtung und Entfernung, Uhrzeit, Foto. Der Streifen erscheint auf der Startseite, solange ein Treffpunkt offen ist |
| `<reise-himmel>` | Startseite am 24.12. | Vollmond an Heiligabend, dazu die Foto-Aufgabe `himmel:ort` |
| `<reise-postkarte>` | `data-do="postkarte"` oder `REISE_FOTOBUCH.postkarte(fotoId)` | Ansichtskarte als JPEG, geteilt über `datei(…, 'teilen')` |

- In Kambodscha rechnet die Zahlhilfe wie die Geschäfte mit 4.000 Riel je Dollar. Ohne Netz gilt der mitgelieferte Referenzkurs in `geld.js`.
- Die Startseite lädt das Wetter jetzt von selbst über `Live.weather` (Zwischenspeicher wie bisher). Der Datenschutztext ist angepasst.
- Wer Erinnerungen einschaltet, bekommt um 9 Uhr die Foto-Aufgaben und um 19 Uhr den Ausblick auf morgen. Format und `ziel: 'foto'` sind gleich geblieben, `lotusZiel` entscheidet nach der Uhrzeit.
- `claude/helfer.test.cjs` läuft über `test.cjs` mit.

**Android ab Version 1.3** Der Treffpunkt verwendet `LotusAndroid.treffpunkt(json)` mit `{"zeit":ms,"titel":"…","text":"…","ziel":"treffpunkt"}` oder einem leeren Text zum Löschen. Die Erinnerung ist unabhängig von den Fototerminen für zehn Minuten vor der Rückkehr geplant. Android kann die Zustellung verzögern. Antippen öffnet `lotusZiel('treffpunkt')`.

## Mitbringsel, eigene Claude-Sitzung (19.12.)

Wunsch des Nutzers: nachschauen können, was es nur an diesem Ort gibt, woran man ein gutes Stück erkennt und ob es mit nach Hause darf. Nicht aufdringlich und kein eigener Hauptpunkt. Alles liegt in `claude/mitbringsel.js`: Inhalte (`DINGE`, `SAMMLUNGEN`, `ZOLL`), eigene Holzschnitte und drei Elemente.

- **Feste Einstiege:** Karte auf der Ortsseite unter „Entdecken“ (`<reise-mitbringsel-karte>`), Kachel unter „Mehr“, Verweis in der Merkliste.
- **Tagesplan:** `<reise-mitbringsel-tag>` ist nur am ersten und letzten Tag an einem Ort sichtbar. Am letzten nennt es, was auf der Liste noch fehlt, und bleibt ohne offene Wünsche unsichtbar. Bitte keinen dauerhaften Block auf der Startseite ergänzen.
- **Aufruf:** `go('mitbringsel:hanoi')`, `go('mitbringsel:hanoi:hanoi-stempel')`, `go('mitbringsel:liste')`. In `app.js` sind das die Funktion `souvenirs()`, ein `case` und je eine Stelle in `dayPanel`, `discover`, `savedList` und `more`.
- **Nicht im Fun-Facts-Feed:** Der Nutzer wollte eine Übersicht, deshalb liegen die Mitbringsel getrennt. Soll dort einmal etwas darauf verweisen, genügt der Aufruf oben.
- Die ids der Dinge nicht ändern, daran hängt die Wunschliste. Sie liegt lokal unter `reise:claude:v1:mitbringsel`, bei jeder Änderung kommt das Event `reise:mitbringsel`. Ein Abgleich zwischen zwei Handys wäre schön, ist aber nicht nötig.
- Preise sind grobe Angaben. Zollangaben gelten für Österreich, Stand Dezember 2026, Quellen stehen in der App.

## Hinweise an ChatGPT

- Texte in `extras.js` sind auf `guide.js` abgestimmt, Doppelungen habe ich ersetzt.
- Texte zu `lanha` in `guide.js` bitte anbieterneutral halten, wie bei den anderen Orten.
- In `claude/module.js` sind die ergänzten Sätze in Khmer und Laotisch nicht von Muttersprachlern geprüft.

## Datenschutz

Keine Namen, Daten, Hotels, Flüge oder Links zur Buchung in diesem Repo. Alles Persönliche kommt über den Import auf das Gerät.

## Sprachkurs, eigene Claude-Sitzung (19.12.)

Wunsch des Nutzers: ein kleines Nachschlagwerk mit den wichtigsten Sätzen und dazu ein kurzer Kurs zum Spielen im Flieger. Kein Hauptpunkt, sondern eine Draufgabe. Erreichbar über „Sprache“ und unter „Mehr“ als „Sprachkurs für den Flug“.

- `claude/sprachkurs.js` gehört dieser Sitzung: 19 zusätzliche Sätze je Land (`NEU`), Merkhilfen und Bausteine (`HILFEN`), Lektionen mit Situationen (`LEKTIONEN`) und die Oberfläche. In `claude/module.js` nur der Abschnitt `<reise-sprache>`.
- **Der deutsche Satz ist der Schlüssel.** Wer in `phrases.js` oder `MEHR` einen deutschen Text ändert, muss ihn auch in `sprachkurs.js` ändern. `test.cjs` meldet sonst, welcher Satz fehlt. Geprüft wird auch, dass die Bausteine zusammen genau den Satz und die Aussprache ergeben.
- `REISE_MODULE.sprache` stellt `saetze(land)`, `stimme(locale)`, `sprich(text, locale)` und `still()` bereit. In der APK läuft das über `startVoices`, `canSpeak` und `sayPhrase`, dort ist nichts zu ändern. Ohne passende Stimme fehlt nur der Knopf „Anhören“.
- Der Lernstand liegt lokal unter `reise:claude:v1:kurs`. Er muss beim Koppeln zweier Handys nicht abgeglichen werden.
- Die neuen Sätze in Khmer und Laotisch sind mit mehreren Sprachführern abgeglichen (Quellen in der App), aber nicht von Muttersprachlern geprüft.
