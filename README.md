# Touchdown-Album – NFL-Karten sammeln

Ein reines Sammelspiel als Handy-App (PWA): Boxen kaufen, Packs öffnen, Sets mastern. Ohne Minispiele und ohne Football-Matches. Zuerst angeboten wird dein Lieblingsteam (die Kansas City Chiefs).

**Nachgebaut wie die echten NFL-Kartenserien 2026** – mit eigenen Namen, aber den gleichen Mengen: echte Checklisten (Spieler, Kartennummern, Rookies), alle Parallels, Inserts, Relics und Autogramme, die echten Box-Arten, die gleiche Kartenzahl pro Pack, die veröffentlichten Quoten und die Ladenpreise (1 Dollar = 100 Taler).

| Serie | Vorbild | Teilsets | Karten | Set-Versionen |
|---|---|---|---|---|
| 📘 Serie 26 | die große Jahres-Serie auf Papier | 65 | 3.904 | 450 |
| 💿 Chrom 26 | die Chrom-Serie mit Refraktor-Leiter | 53 | 1.577 | 573 |
| 🎄 Holiday 26 | die Weihnachts-Serie | 15 | 763 | 98 |

- **📦 Boxen** (Preis in Taler, * = Ladenpreis geschätzt):
  - Serie 26: Hobby-Pack 650 (12 Karten), Fat Pack 999* (36), Hanger 1.499 (59), Value-Blaster 2.499 (6 × 12), Mega 4.999 (12 × 15), Hobby 12.999 (20 × 12 + Silberpack × 5, 1 Auto oder Relic), Jumbo 26.999 (10 × 40 + Silberpack, 1 Auto + 1 Relic); Team-Set 1.000.
  - Chrom 26: Hanger 1.999 (14), Value-Blaster 3.499* (7 × 4), Mega 7.999 (6 × 7), Hobby 44.999 (20 × 4, 1 Auto), Jumbo 79.999 (12 × 11, 2 Autos), Breaker's Delight 59.999* (1 × 12, 2 Autos).
  - Holiday 26: Mega 2.999 (10 × 10).
  - Wie in echt ist eine Box im Schnitt meist weniger wert als ihr Preis. Jede Box zeigt alle Quoten, Ø-Inhalt und Garantien.
- **🗃️ Versiegelte Packs:** Eine Box liegt als Stapel versiegelter Packs bereit. Ein Pack deckt man Karte für Karte auf (Treffer am Ende, wie im echten Pack, mit „Walkout“ für große Karten), oder man öffnet alle auf einmal.
- **📒 Sets mastern:** Jedes Teilset gibt es in mehreren Versionen (Basis und jede Parallel). Jede Version ist ein eigenes Set, alle zusammen ergeben das 🏆 Master-Set. Dazu Team-Sets (alle Basiskarten eines Teams pro Serie).
- **🪙 Marktwerte:** Jede Karte hat einen Wert nach Spieler (Star, Rookie), Seltenheit und Auflage. Seriennummern: die 1 und die letzte Nummer +50 %, jede 1/1 gibt es nur einmal.
- **🎁 Gratis:** Alle 3 Stunden ein Hobby-Pack (bis zu 3 gespeichert), Tagesgeschenk mit Serie, 3 Tagesaufgaben, Level-Belohnungen, Adventskalender.
- **🤝 Händler:** Täglich 6 Einzelkarten zum Marktwert + 25 % (mindestens 100). Verkaufen: ab 1.000 Taler 80 % des Werts, darunter 30 % (Ramsch).
- **⭐ Sammler-Level, 🏅 32 Erfolge, 🃏 Sammlung** mit Filtern, Karten-Detail mit 3D-Neigung, Vitrine.

Das alte Football-Spiel **Dynasty 26** liegt weiter unter [`dynasty/`](dynasty/) (Link im Menü ☰).

Fan-Projekt ohne offizielle Logos, Marken- oder Produktnamen. Checklisten und Quoten nach den veröffentlichten Angaben zu den Serien 2026, Kartenwerte geschätzt. Es gibt kein echtes Geld und keine Käufe.

**Installieren:** Seite auf dem Handy öffnen →
- iPhone (Safari): Teilen → „Zum Home-Bildschirm“
- Android (Chrome): Menü → „App installieren“

Läuft nach dem ersten Öffnen auch offline. Der Spielstand wird nur auf dem eigenen Gerät gespeichert (Sichern und Laden über das Menü).

Dateien: `index.html`, `style.css`, `sets26.js` (Checklisten, Parallels, Quoten – erzeugt mit `tools/album26/`), `data.js` (Teams, Serien, Boxen, Werte, Aufgaben, Kalender, Erfolge), `engine.js` (Sammel-Logik ohne Grafik), `ui.js` (Oberfläche), `sw.js` (Offline-Cache).
