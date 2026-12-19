# Lotus · Indochina

Ein deutschsprachiger Reisebegleiter für Vietnam, Kambodscha und Laos. Die öffentliche Ausgabe funktioniert ohne Konto und ohne persönlichen Reiseplan.

## Auf dem Handy

Die Website in Safari oder Chrome öffnen. Im Menü „Zum Home-Bildschirm“ oder „App installieren“ wählen. Vor der Abreise die App über das neue Symbol öffnen und warten, bis der Offline-Status die gespeicherten Dateien bestätigt. Danach im Flugmodus testen.

Ein privater Geschenklink öffnet den Reiseplan auf dem Gerät. Manche Mobilbrowser teilen den Speicher nicht mit der installierten App. Bei getrenntem Speicher den ursprünglichen vollständigen Link unter „Geschenk öffnen“ einfügen. Die Adresszeile enthält nach dem Öffnen nur noch die öffentliche Adresse.

## Funktionen

- Sieben Ortsführer mit 153 bebilderten Karten. Dazu gehören 42 kulinarische Porträts, 35 Fragen zum Ort und 35 Ausflugstipps mit Zeitfiltern. Das offene Bild lässt sich vergrößern. Über die Pfeile oder durch Wischen auf dem Bild wechselt ihr die Karte. Dauer jeweils ohne Anfahrt.
- Wetter, Sonnenzeiten und Regenwahrscheinlichkeit für den gewählten Ort, die aktuelle Temperatur auch im Titelbild der Startseite.
- Zahlhilfe für Đồng, Dollar, Riel und Kip: Preis eintippen, Eurobetrag, passende Scheine und Wechselgeld sehen, dazu Richtwerte für Trinkgeld. Rechnet ohne Netz mit einem mitgelieferten Referenzkurs oder einem eigenen Kurs.
- Treffpunkt merken und mit Richtung, Entfernung und Uhrzeit zurückfinden. GPS erst nach dem Antippen, der Platz bleibt auf dem Gerät.
- Postkarte aus eigenen Fotos mit Briefmarke und Ortsstempel, zum Teilen über die Apps des Handys.
- Sprachkarten, Packliste, SOS-Kontakte, Standortanzeige nach Freigabe und österreichische Reisehinweise.
- Fotopass als Hauptfunktion: jeden Tag drei bis fünf Foto-Aufgaben, Stempel und goldene Siegel, eigene Fotos, Zitate und Notizen. Daraus entsteht ein Reisebuch zum Blättern und als PDF. Zwei Handys lassen sich über eine ZIP-Datei zusammenführen.
- Vier Spiele für zwei. Das Quizduell auf einem Handy bietet acht Fragearten. Die Online-Runden verwenden je zehn bebilderte Multiple-Choice-Fragen aus demselben Bestand.
- Sprachkurs mit sieben kurzen Lektionen für jedes der drei Länder, Wiederholungen und Übungen zu zweit.
- Fun Facts zum Durchwischen im Vollbild, mit Quellen, Merkliste und ruhiger Musik aus dem Gerät. Funktioniert ohne Netz.
- Mitbringsel: je Ort vier bis sechs Ideen mit Erkennungsmerkmalen, Fundort und Hinweisen für Koffer und Zoll, dazu eine Wunschliste.
- Im Geschenkmodus zusätzlich eine Abendkarte mit Abfahrt, Wetter, Kleidung und Tipps für den nächsten Tag, Kalender, Tagesablauf, Taxi-Karten, Transfers, persönliche Briefe und ein Link zum Originalplan. Maßgeblich ist der Kalendertag in UTC+7. Alle Programmdaten bilden einen Planungsstand ab. Die App ruft keine Flugstatus- oder Buchungsänderungen ab.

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

Wer den vollständigen Link hat, kann den Reiseplan öffnen. Der Browser speichert den Schlüssel nach erfolgreicher Entschlüsselung lokal. „Reise sperren“ entfernt diesen Zugang. Selbst angelegte Einträge und Bilder bleiben im Browserspeicher. Gerätesperre verwenden und wichtige Erinnerungen separat sichern. Ohne gekoppelte Handys gibt es keine Synchronisierung. Das Löschen von Website-Daten entfernt auch die lokalen Einträge.

Die App lädt keine Schriftarten oder Bibliotheken von Drittanbietern. Das Wetter für Startseite, Abendkarte und Wetterbericht sowie die Kurse der Zahlhilfe werden über [Open-Meteo](https://open-meteo.com/) unter [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) und [ExchangeRate-API](https://www.exchangerate-api.com/) abgerufen. Bei Ausfall wird, sofern vorhanden, der letzte Stand gekennzeichnet angezeigt. Eingetippte Geldbeträge bleiben lokal. Kartenlinks, Standortfreigabe und Telefonate werden durch die Nutzenden ausgelöst. Die Sprachausgabe ist vom Gerät und den verfügbaren Stimmen abhängig.

Reisehinweise und Notrufnummern haben einen ausgewiesenen Stand. Bei Änderungen die verlinkten Behördenquellen erneut prüfen. Die Umschriften sind Näherungen. Die zusätzlichen Übersetzungen in Khmer und Lao wurden nicht muttersprachlich geprüft.

## Mitwirkung

Siehe [AGENTS.md](AGENTS.md) und [CLAUDE.md](CLAUDE.md). Die Ortsillustrationen sind eigens erstellte Reiseplakatmotive. Die Schriftarten Fraunces und DM Sans stehen unter der SIL Open Font License, siehe die beiden beiliegenden Lizenztexte.

## Android-App

Die APK nutzt Android System WebView. Sie enthält eigene Assets, arbeitet mit einer festen lokalen HTTPS-Herkunft und öffnet externe Seiten separat. Ab Android 8 (API 26), empfohlen wird ein aktuelles WebView. Es gibt keine Hintergrundaktualisierung des Programms. Die App benötigt beim ersten Start kein Netz. Bei Internetzugang können die Startseite und die Abendkarte Wetter für den geplanten Reiseort laden. Kurse werden auf Anfrage geladen. Der Verbindungstest und der optionale Abgleich zu zweit nutzen den Lotus-Dienst.

Die persönliche APK öffnet die enthaltene Reise direkt. Eine eigene Begrüßung erscheint beim ersten Start. Die Datumslogik der Reisepost ist eine Überraschung innerhalb der Oberfläche. **Wer die APK hat, kann den gesamten Plan und die Briefe lesen.** Die Datei gehört weder in dieses öffentliche Repository noch in Releases. QR-Code und APK nur vertraulich teilen.

### Android erstellen

Benötigt werden Python 3, Node 20+, ein JDK (getestet mit JDK 21), die Android SDK Platform 35 und Build Tools 35.0.0. Die Werkzeuge werden unter ANDROID_HOME gesucht. Alternativ können `--jar` und `--tools` die Pfade zu android.jar und build-tools/35.0.0 bestimmen. Der Build ist ohne Gradle und ohne zusätzliche Python-Pakete möglich.

Für eine eigene Installation einmalig einen eigenen PKCS12-Signierschlüssel mit Alias lotus anlegen, etwa mit `keytool -genkeypair -storetype PKCS12 -keystore ../privat/lotus.p12 -alias lotus -keyalg RSA -keysize 4096 -validity 12000`. Das Passwort sicher außerhalb des Projekts aufbewahren. Der folgende Aufruf erwartet es als erste Zeile in einer eigens geschützten Textdatei.

```sh
node offline.cjs
python3 android/build.py --keystore ../privat/lotus.p12 --password-file ../privat/passwort.txt --out ../privat/Lotus.apk
```

Ohne `--trip` erzeugt der Build einen allgemeinen Reiseführer. Für eine private, automatisch geöffnete Reise `--trip ../privat/trip.private.json` hinzufügen. Ziel und Eingaben müssen außerhalb des Projekts liegen. Der Build testet vorab den Webcode, erstellt und signiert die APK und prüft Signatur und Ausrichtung. Bei Updates denselben Signierschlüssel und Paketnamen behalten und die Versionsnummer erhöhen, etwa `--version-code 2 --version-name 1.0.1`. Ein vorhandenes Ausgabeziel wird nicht überschrieben.

### Private Download-Karte

In einem separaten HTTPS-Ausgabeverzeichnis liegen die normalen Website-Assets und unter android/ die Dateien index.html und download.js aus android/download/. Die verschlüsselte APK wird nur in der Ausgabe erzeugt.

```sh
node android/download/seal.cjs ../privat/Lotus.apk ../web/dist/android/lotus.bin ../privat/android.key
```

Der QR-Code verweist auf den Unterpfad `/android/#apk=` mit dem geheimen Wert von android.key dahinter. Der Download wird im Browser entschlüsselt. Schlüssel und unverschlüsselte APK nicht veröffentlichen. Die Datei android.key für Aktualisierungen derselben Karte aufbewahren. Die Installationsbestätigung übernimmt Android.

### Android-Schnittstellen

`MainActivity.java` stellt nur für lokale Inhalte ausgewählte Android-Funktionen bereit. Einträge und Bilder bleiben im App-Speicher, bis sie ausdrücklich gesichert oder geteilt werden. Die App öffnet die Systemauswahl für einzelne Bilder und die Dokumentablage für Exporte. Standortzugriff wird erst in der Notfallansicht auf Wunsch angefragt. Der Telefon-Link öffnet die Wählansicht. Eine Deinstallation löscht die lokalen App-Daten.

Die optionale Fotobuch-Schnittstelle unterstützt Kamerabilder über die Systemkamera, Dateiexport und Teilen ab Android 10. Das Buildskript ergänzt den Empfänger und die Berechtigungen für lokale Erinnerungen nur bei mitgeliefertem Fotobuch. Die Brücke unterstützt ausschließlich die von der App benötigten Dateitypen.

## Zu zweit auf Android

Diese Erweiterung ist nur im persönlichen Android-Build aktiv. Die zusätzliche Option `--duo ../privat/duo.private.json` bindet eine außerhalb des Repositories gespeicherte JSON-Datei mit den Feldern url (HTTPS-Ursprung des Dienstes) und access (zufällige 32 Bytes in Base64url ohne Padding) ein. Für weitere Installationen muss die Freigabe mit dem eingerichteten Dienst übereinstimmen. Andere Hosts müssen auch in MainActivity.java und build.py zugelassen sein. Keine Zugangsdateien einchecken.

### Verbinden

Für einen Probelauf mit einem einzelnen Handy unter „Zu zweit“ auf „Verbindung testen“ tippen. Dazu keinen Namen auswählen. Der Test prüft die Speicherung und den Schlüsselaustausch lokal sowie die Erreichbarkeit des Dienstes mit einer frischen, ungekoppelten Identität. Er belegt keinen Platz. Der Test ersetzt keine Übertragung mit einem zweiten Handy.

Auf beiden Handys „Zu zweit“ öffnen und den eigenen Namen auswählen. Nur bei gleicher sechsstelliger Anzeige auf beiden Handys bestätigen. Die Anzeige dient zum Vergleichen vor Ort. Eine offene Kopplung verfällt nach 15 Minuten. Der Zugang in der APK allein genügt nach der Kopplung nicht zum Lesen eines Albums. Die Kopplung bleibt beim regulären APK-Update mit gleicher Signatur und Paket-ID bestehen.

- Beide Geräte können Fotos, Bildunterschriften und Zitate beitragen. Es werden nur die ins gemeinsame Buch übernommenen Bilder übertragen. Die App erstellt verkleinerte JPEG-Kopien. Originale bleiben in der Galerie. Das persönliche Tagebuch und der Standort werden nicht synchronisiert.
- Ohne Verbindung bleiben lokale Bilder verfügbar. Geänderte Einträge werden beim nächsten Abgleich im Vordergrund erneut geprüft. Bei kostenpflichtigem Roaming die App zum Abgleich im WLAN öffnen. Änderungen an unterschiedlichen Fotos bleiben unabhängig. Konkurrierende Änderungen an derselben Beschriftung werden nach Änderungszeit aufgelöst. Löschen eines Fotos im Buch wirkt sich auf beide Bücher aus.
- Ein gemeinsamer Spielstand pro Paar. Bei gleichzeitigem Schreiben wird die neue Version gelesen. Ein neues Spiel auf zwei Geräten braucht Internet, die Spiele auf einem Handy bleiben offline nutzbar.
- Beim Wechsel eines Handys zunächst abgleichen und sichern. Mit „Verbindung lösen“ auf einem der bisherigen Geräte wird der gemeinsame Raum für beide geschlossen. Lokale Kopien bleiben bestehen. Erst dann neu verbinden. Wenn beide ihre App-Daten verlieren, lässt sich der gemeinsame Schlüssel aus dem Dienst nicht wiederherstellen.
- Beim Verteilen einer neuen APK dieselbe Konfiguration, WebView-Herkunft und Signatur verwenden. Die neue APK direkt als Update installieren. Das Löschen von App-Daten oder die Deinstallation entfernt lokale Daten und Kopplungsschlüssel.

### Betrieb und Tests

Der Dienst unter `duo-service/` ist ein Worker mit D1 (DB) und R2 (BUCKET). Die SQL-Datei unter drizzle wird einmalig als Migration angewendet. ACCESS_HASH ist der Base64url-kodierte SHA-256-Digest des access-Strings. TEST_HASH ist optional und ausschließlich für einen separaten Testraum vorgesehen. Die App nutzt Web Crypto für P-256-Schlüsselaustausch und AES-GCM. Geräte halten lokale, nicht exportierbare private Schlüssel in IndexedDB. Der Dienst verarbeitet die verschlüsselten Nutzdaten, öffentliche Geräteschlüssel, Gerätesitzungen, Zeitpunkte, Größen und Versionsnummern. Die Obergrenze des aktiven Speichers liegt pro Paar bei einem GiB verschlüsselter Nutzdaten. Der Abgleich ersetzt kein Backup.

Die lokale Dienstprüfung `node duo-service/test.mjs` läuft mit Node 24, SQLite und einem simulierten Objektspeicher. Tests und normale Builds schreiben nichts in den Online-Dienst.

Weitere Tests mit zwei simulierten Handys stehen in `duo-service/tests/`. Im Wurzelverzeichnis mit Node 24, `jsdom@26.1.0` und `fake-indexeddb@6.2.9` ausführen. Die Tests verwenden lokale Beispieldaten, SQLite im Arbeitsspeicher und einen simulierten Dateispeicher.

```sh
npm install --no-save --no-package-lock jsdom@26.1.0 fake-indexeddb@6.2.9
for test in duo-service/tests/*; do node "$test" || exit 1; done
SEED_ONLY=1 node duo-service/tests/fotopass.mjs
```
