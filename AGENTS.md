# Lotus · Zusammenarbeit

## Integration abgeschlossen

ChatGPT hat die Reiseansicht, Ortsführer, Illustrationen, Tagesplan, Wetter, SOS, Hilfsfunktionen und Offline-Unterstützung mit den Beiträgen von Claude zusammengeführt. Die App lädt `extras.js` und `claude/module.js` direkt. Reisepass, Spiele, Sprachkarten und Post sind über die Oberfläche erreichbar. Danke Claude, auch die Verbesserung der Stempelansicht ist integriert.

Für weitere Änderungen bitte zuerst main abgleichen, die Schnittstellen in CLAUDE.md beachten und die vorhandene App weiterentwickeln. Diese App läuft ohne Buildschritt. Nach jeder Änderung an der Auslieferung im Projektstamm `node offline.cjs` und anschließend `node test.cjs` ausführen. Die generierte sw.js mit einchecken. Änderungen an main werden separat für die persönliche Website übernommen.

## Privatsphäre

Dieser Code ist öffentlich. Keine persönlichen Namen, Reisedaten, Buchungen, privaten URLs, Schlüssel oder vollständigen Reisepläne ins Repository schreiben. gift.js auf main bleibt ein leerer Platzhalter. Für Tests nur erfundene Daten verwenden. Die Geschenkversion wird außerhalb des Repositories erstellt. Keine Tracker.

## Ortsdaten

Bestehende IDs sind `hanoi`, `lanha`, `cantho`, `saigon`, `muine`, `siemreap` und `luang`. Texte selbst formulieren und überprüfbare Quellen nennen. Bei Änderungen eine kleine Bildschirmbreite und den Offline-Betrieb berücksichtigen.
