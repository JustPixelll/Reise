# Lotus · Indochina

Ein deutschsprachiger Reisebegleiter für Vietnam, Kambodscha und Laos. Die öffentliche Ausgabe funktioniert ohne Konto und ohne persönlichen Reiseplan.

## Auf dem Handy

Die Website in Safari oder Chrome öffnen. Im Menü „Zum Home-Bildschirm“ oder „App installieren“ wählen. Vor der Abreise die App über das neue Symbol öffnen und warten, bis der Offline-Status die gespeicherten Dateien bestätigt. Danach im Flugmodus testen.

Ein privater Geschenklink öffnet den Reiseplan auf dem Gerät. Manche Mobilbrowser teilen den Speicher nicht mit der installierten App. Bei getrenntem Speicher den ursprünglichen vollständigen Link unter „Geschenk öffnen“ einfügen. Die Adresszeile enthält nach dem Öffnen nur noch die öffentliche Adresse.

## Funktionen

- Sieben Ortsführer mit Illustrationen, Zeitfiltern, Merkliste und Quellen. Angegebene Dauer ohne Anfahrt.
- Wetter, Sonnenzeiten und Regenwahrscheinlichkeit für den gewählten Ort, Euro-Umrechnung mit manueller Kursoption.
- Sprachkarten, Packliste, SOS-Kontakte, Standortanzeige nach Freigabe und österreichische Reisehinweise.
- Reisepass mit 28 Fotoaufgaben, Stempeln, lokalen Bildern, vier Spielen und Tagebuch mit Text-Export.
- Im Geschenkmodus zusätzlich Kalender, Tagesablauf, Taxi-Karten, Transfers, persönliche Briefe und ein Link zum Originalplan. Maßgeblich ist der Kalendertag in UTC+7. Alle Programmdaten bilden einen Planungsstand ab. Die App ruft keine Flugstatus- oder Buchungsänderungen ab.

## Lokal starten und prüfen

Keine Paketinstallation nötig. Ein lokaler HTTP-Server genügt.

```sh
python3 -m http.server 8080
```

Unter http://localhost:8080/ öffnen. Die Web-App benötigt zum zuverlässigen Offline-Betrieb HTTPS oder localhost. Nach Änderungen an Inhalten oder Code die Prüfsummen aktualisieren. Dafür wird Node.js ab Version 20 verwendet.

```sh
node offline.cjs
node test.cjs
```

Die Tests prüfen die JS-Syntax, Inhalte, Brettspielpunkte, Ver- und Entschlüsselung einer synthetischen Testreise sowie den Service Worker mit simuliertem Cache und abgeschaltetem Netzwerk im Stammverzeichnis und unter /Reise/. Manuell prüfen, ob der Offline-Status nach dem ersten Aufruf erscheint. Bei einem Versionswechsel alle alten Tabs und das App-Fenster schließen, dann neu öffnen.

## Persönliche Ausgabe erstellen

Die Datei gift.js im Repository ist absichtlich leer bis auf den Standardwert. Der verteilte persönliche Build verwendet stattdessen ein AES-256-GCM-Paket. Die private Quelldatei und der Schlüssel müssen außerhalb des Projekts und des veröffentlichten Verzeichnisses liegen. Die öffentliche App zunächst in ein separates Ausgabeverzeichnis kopieren, die beiden folgenden Schritte **nur in der separaten Kopie** ausführen.

```sh
node seal.cjs ../trip.private.json ./gift.js ../key.private
node offline.cjs
```

Ein vorhandener Schlüssel wird für Updates wiederverwendet. Der Inhalt von key.private kommt nur hinter `#gift=` an die endgültige HTTPS-Adresse. In der persönlichen Ausgabe dürfen ausschließlich die neu erzeugte gift.js und der passende sw.js die entsprechenden öffentlichen Dateien ersetzen. Der Schlüssel gehört weder in das Repository noch in die Einstellungen des Webservers. Bei Verlust des Links einen neuen Schlüssel erzeugen und die Reise neu ausgeben. Die vorhandenen Kopien auf Geräten bleiben davon unberührt.

Die private JSON-Datei enthält start (ISO-Tag), name (zwei Vornamen, getrennt durch „ & “), from, greeting, url, hotels, days und letters. Je Ort aus ui.js einen Hotel-Eintrag mit name, address, tel und url vorsehen. days enthält in Kalenderreihenfolge Objekte mit id, title, note und events. Ein Event ist ein Array aus Zeitbezeichnung, Titel, Beschreibung und optionaler Kartensuche. letters enthält pro Tag genau einen Text in derselben Reihenfolge. Die öffentliche Ausgabe nie mit privaten Datensätzen testen.

## Datenschutz und Grenzen

Wer den vollständigen Link hat, kann den Reiseplan öffnen. Der Browser speichert den Schlüssel nach erfolgreicher Entschlüsselung lokal. „Reise sperren“ entfernt diesen Zugang. Selbst angelegte Einträge und Bilder bleiben im Browserspeicher. Gerätesperre verwenden und wichtige Erinnerungen separat sichern. Es gibt keine automatische Synchronisierung. Das Löschen von Website-Daten entfernt auch die lokalen Einträge.

Die App lädt keine Schriftarten oder Bibliotheken von Drittanbietern. Wetter und Kurse werden auf Anforderung über [Open-Meteo](https://open-meteo.com/) unter [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) und [ExchangeRate-API](https://www.exchangerate-api.com/) abgerufen. Bei Ausfall wird, sofern vorhanden, der letzte Stand gekennzeichnet angezeigt. Eingetippte Geldbeträge bleiben lokal. Kartenlinks, Standortfreigabe und Telefonate werden durch die Nutzenden ausgelöst. Die Sprachausgabe ist vom Gerät und den verfügbaren Stimmen abhängig.

Reisehinweise und Notrufnummern haben einen ausgewiesenen Stand. Bei Änderungen die verlinkten Behördenquellen erneut prüfen. Die Umschriften sind Näherungen. Die zusätzlichen Übersetzungen in Khmer und Lao wurden nicht muttersprachlich geprüft.

## Mitwirkung

Siehe [AGENTS.md](AGENTS.md) und [CLAUDE.md](CLAUDE.md). Die Ortsillustrationen sind eigens erstellte Reiseplakatmotive. Die Schriftarten Fraunces und DM Sans stehen unter der SIL Open Font License, siehe die beiden beiliegenden Lizenztexte.
