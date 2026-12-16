# Projekt-Notizen

Dieses Repository enthält mehrere Handyspiele als Web-Apps (GitHub Pages, Branch `main`, Wurzelordner):

- **Wurzelordner** (`index.html`, `engine.js`, `ui.js` …): „Dynasty 26“ (Football-Spiel, nicht anfassen, außer der Nutzer bittet darum)
- **`revier-src/`**: Quellcode von **Revier** (TypeScript + Vite + Canvas)
- **`revier/`**: fertig gebaute Version von Revier. Wird von `npm run build` erzeugt, **nie von Hand bearbeiten**
- **`wurzelwacht-src/`**: Quellcode von **Wurzelwacht** (Tower Defense, TypeScript + Vite + Canvas), siehe unten
- **`wurzelwacht/`**: fertig gebaute Version von Wurzelwacht, **nie von Hand bearbeiten**

Der Nutzer kann nicht programmieren: Alles auf Deutsch und einfach erklären, technische Entscheidungen selbst treffen.

---

# Revier (Arbeitstitel)

Ein Handyspiel im Hochformat: Man steuert ein kleines Tier, das ständig läuft, und erobert in 60 Sekunden möglichst viel Fläche. Eigene Namen und Grafiken, nichts aus bestehenden Spielen kopieren.

## Spielregeln

- Man startet in einem kleinen eigenen Revier. Wer es verlässt, zieht eine Linie hinter sich her.
- Zurück im eigenen Revier gehört einem die ganze umschlossene Fläche, auch wenn sie vorher einem Gegner gehörte. Die Schleife wird dabei gedanklich vom Linienende zum Linienanfang geschlossen, damit Löcher, die Gegner ins eigene Revier gebissen haben, die Eroberung nicht kaputt machen (früherer Fehler: „nur kleine Flächen“).
- **Wer in eine fremde Linie läuft, ist matsch** (Wunsch des Nutzers, ersetzt die ursprüngliche Regel). Das gilt für alle, auch für den Spieler. Linien sind also Wände für alle anderen.
  - Läuft ein Gegner in meine Linie: Er fliegt raus, sein Revier wird frei, ich bekomme 500 Bonuspunkte („Matsch!“). Er startet nach 3 Sekunden neu.
  - Laufe ich in eine Gegnerlinie: Meine Runde ist vorbei, der Gegner bekommt den Rauswurf. Die Punkte bis dahin zählen.
  - Über die eigene Linie laufen beendet die Runde ebenfalls. Die letzten 3 Kästchen zählen beim engen Wenden nicht (`selfGraceCells`).
  - Verliert man sein ganzes Revier an einen Gegner, ist die Runde ebenfalls vorbei.
- Der Kartenrand ist eine Wand, an der man entlanggleitet.
- 5 Computergegner: Moos (vorsichtig), Kiesel (gierig), Funke (angriffslustig), Nebel (vorsichtig), Zack (gierig). Angriffslustige laufen auf fremdes Revier zu und schneiden anderen den Weg ab.
- **Level mit Zielen:** Jedes Level hat ein Flächenziel in % der Karte (Level 1: 5 %, 2 Gegner … Level 5: 10 %, 5 Gegner, danach +1 % pro Level bis 30 %, Gegner ab Level 6 etwas schneller). Gezählt wird die größte Fläche während der Runde.
  - Sterne: ★ = Ziel, ★★ = Ziel × 1,4, ★★★ = Ziel × 1,8. Ab 1 Stern wird das nächste Level frei.
  - Jedes Level hat eine feste Startaufstellung (fester Startwert).
- **Punkte** = eroberte Fläche (ohne Start-Revier) × 10 + 500 pro Rauswurf + Schätze.
- **Extras (Einkreisen):** Gegenstände bekommt, wer ihr Kästchen erobert (auch Gegner!). Schatz 200/500/1000 Punkte je nach Entfernung vom Start, Blitz (4 s ×1,45 schneller), Schild (rettet einmal: bei eigener Linie läuft man weiter, bei fremder Linie wird diese Linie zerschnitten), Eis (alle anderen 3 s halb so schnell). Blitz/Eis/Schild liegen nicht direkt am Start. 7 zu Beginn, höchstens 9, alle 5 s ein neues.
- **Tageskarte:** Startwert aus dem Datum, 5 Gegner, 3 Versuche pro Tag, bester zählt, Serie (🔥 Tage hintereinander).
- **Erfolge:** 18 Stück (`progress.ts`), z. B. erster Matsch, 10 Schätze, 25 % Fläche, Level 20, Tagesserie.
- **Tiere & Farben (rein optisch):** Fuchs frei, Hase/Maus/Igel/Frosch/Bär über gesammelte Sterne (3/7/12/18/25); 10 Farben über Runden, Rauswürfe, Schätze, Tageskarte, Level, Erfolge. Ist eine Gegnerfarbe zu ähnlich, bekommt der Gegner eine Ersatzfarbe.
- Beim allerersten Start erscheint automatisch „So geht's“.
- **Ranglisten (lokal):** Rangliste der Runde (alle Tiere nach Fläche) auf dem Endbildschirm, Bestenliste der 10 besten eigenen Runden, Rekord, Sterne pro Level.

### Geplant (noch nicht gebaut)
- **Rangliste:** erst lokal, später online (Tagesliste + ewige Bestenliste, nur Spitznamen, jeder ändert nur den eigenen Eintrag, unmögliche Punktzahlen werden abgelehnt, offline spielbar).
- Keine Werbung, keine Käufe, keine Wartezeiten. Ton und Vibration abschaltbar. Keine geheimen Schlüssel im Code.

## Steuerung

Finger irgendwo auflegen und ziehen: Die Richtung vom Auflegepunkt zum Finger ist die Laufrichtung. Zieht man weiter als 46 px, wandert der Auflegepunkt mit (schnelles Umlenken). Am Computer: Pfeiltasten/WASD, Enter startet neu.

## Technik

| Datei | Inhalt |
|---|---|
| `src/config.ts` | **Alle Stellschrauben**: Tempo, Rundenzeit, Kartengröße, Punkte, Gegner-Persönlichkeiten |
| `src/world.ts` | Spiellogik ohne Grafik: Bewegung, Linien, Erobern, Rauswerfen, Neustart der Gegner |
| `src/fill.ts` | Flächenfüllen: Flut von außen, alles Nicht-Erreichte ist eingeschlossen |
| `src/trace.ts` | Kästchen entlang einer Bewegung, immer über Kanten verbunden (Linien bleiben dicht) |
| `src/bot.ts` | Computergegner: Ausflüge planen, Weg abschneiden, Heimweg per Wegsuche um alle Linien, Lenkbogen vorausberechnen |
| `src/levels.ts` | Level-Ziele, Gegnerzahl, Sterne |
| `src/render.ts` | Zeichnen auf Canvas: Karte, Reviere, Linien, Tiere, Effekte, Minikarte |
| `src/input.ts` | Wisch-Steuerung und Tastatur |
| `src/main.ts` | Spielschleife (feste 60 Schritte/s), Bildschirme, Anzeige |
| `src/roster.ts` | Namen, Farben und Tierarten |
| `src/progress.ts` | Tiere, Farben, Erfolge und ihre Bedingungen |
| `src/storage.ts` | Gerätespeicher (`revier.v1`): Rekord, Bestenliste, Sterne, Level, Statistik, Erfolge, Aussehen, Tageskarte |
| `tests/` | Automatische Tests (Flächenfüllen, Linienberührung, Wand, Gegner, Level, Speicher, Extras, Fortschritt) |

- Die Karte ist intern ein Raster (`owner` = wem gehört das Kästchen, `trail` = wessen Linie liegt dort). Die Tiere bewegen sich mit Kommazahlen-Positionen, das Bild wird zwischen zwei Rechenschritten weich überblendet.
- Zufall läuft über einen Startwert (`Rng`), damit später die Tageskarte für alle gleich ist.
- PWA über `vite-plugin-pwa`: installierbar, offline spielbar.

## Befehle (im Ordner `revier-src/`)

```
npm install      # einmalig
npm test         # automatische Tests
npm run dev      # Entwicklungs-Server
npm run build    # Typprüfung + fertige Version nach ../revier
```

Nach jeder Änderung: `npm test` und `npm run build`, dann `revier/` mit einchecken (GitHub Pages zeigt den Ordner direkt an).

## Veröffentlichung

GitHub Pages zeigt den Branch `main` an. Link zum Spiel: https://alexjaenike-ctrl.github.io/adventskalender-2026/revier/
Entwickelt wird auf einem `claude/…`-Branch. Auf `main` kommt es erst, wenn der Nutzer zustimmt (Merge).

## Stand

| Etappe | Inhalt | Status |
|---|---|---|
| 1 | Steuerung, Linie, Flächen erobern, 2 einfache Gegner, 60-s-Runde, Punkte, Endbildschirm mit „Nochmal“, lokaler Rekord | ✅ fertig |
| 1b | Nutzerwunsch: neue Matsch-Regel, alle 5 Gegner, Level mit Zielen und Sternen, lokale Ranglisten | ✅ fertig, wartet auf Test durch den Nutzer |
| 1c | Flächen-Fehler behoben (Schleife schließen) | ✅ fertig |
| 2 | Einkreisen von Schätzen und Extras | ✅ fertig, wartet auf Test |
| 3 | Tageskarte, Tiere und Farben, Erfolge | ✅ fertig, wartet auf Test |
| 4 | Töne + Vibration (abschaltbar), Feinschliff (Anleitung ist schon da) | offen |
| 5 | Online-Rangliste (z. B. Supabase), vorher Konto/Kosten erklären | offen |

### Bekannte Punkte für später
- Fuchs-Zeichnung und App-Symbol sind noch schlicht (Feinschliff in Etappe 4).
- Ab Level 2 ist der angriffslustige Funke dabei, ab Level 4/5 alle fünf.
- Sehr kleine Handys (iPhone SE): Startbildschirm muss ein Stück gescrollt werden.

---

# Wurzelwacht (Tower Defense)

Wunsch des Nutzers: ein „geiles Tower-Defense-Spiel“ in der Art moderner Tower-Defense-Spiele, ein wenig wie Pflanzen gegen Untote, aber **keine Affen, keine Ballons, keine Zombies**, nichts kopiert. Sehr langfristig: Erfolge, Weiterentwicklung, Seltenheiten. Zu Beginn eine **legendäre Hauptpflanze, die einen durch die ersten Level trägt**.

Thema: Pflanzen verteidigen einen Garten gegen **Schädlinge**, die einen Weg entlangkrabbeln. Hochformat, Karte oben (Welt 400 × 600), Laden unten.

## Spielregeln

- Schädlinge laufen den Weg entlang. Wer durchkommt, kostet Leben (100 zu Beginn). Bei 0 ist das Level verloren.
- Zuerst setzt man die **Hauptpflanze** (gratis, nur eine). Sie steigt im Spiel durch besiegte Schädlinge und geschaffte Wellen von Stufe 1 bis 10 auf. Ab Stufe 4 und 10 gibt es Fähigkeiten mit Abklingzeit (runde Knöpfe links).
  - **Flammenrose** (Start, legendär): Feuerbälle mit Flächenschaden, ab Stufe 3 Scharfblick. Fähigkeiten: Feuerregen, Phönix.
  - **Eisorchidee** (legendär, aus Samentüten): bremst, sieht Getarnte. Fähigkeiten: Eissturm, Gletscherherz.
- Weitere Pflanzen kauft man mit **Samen** (Geld im Spiel: Start 260 + Gärtnerbonus, pro besiegtem Schädling, Bonus pro Welle). Verkaufen bringt 70 % zurück.
- **Verbesserungen im Spiel:** 2 Wege mit je 3 Stufen. Ein Weg bis 3, der andere nur bis 1. Zielwahl: Erster, Letzter, Stärkster, Nächster.
- Pflanzen (Seltenheit): Dornenbusch, Sporenpilz (gewöhnlich); Bambusrohr, Frostlilie, Nektarblüte (selten); Blitzdistel, Schnappkraut (episch); Flammenrose, Eisorchidee (legendär).
- Schädlinge: Blattlaus, Ameise (schnell), Raupe (zerfällt in 2 Ameisen), Panzerkäfer (Stich macht nur 30 %), Tarnschrecke (getarnt, nur mit 👁 sichtbar), Riesenschnecke, Wespe (fliegt), Bosse: Maulwurf (Welle 10, 30 …), Käferkönigin (Welle 20, 40 …, ruft Wespen).
- Beim ersten Auftauchen eines Schädlings erklärt eine Karte, was hilft (Lexikon im Menü „So geht's“).
- **Level:** 24 Level auf 3 Karten (Gemüsebeet 1–8, Teichufer 9–16, Hinterhof 17–24 mit zwei Eingängen). Sterne: ★ geschafft, ★★ mind. 60 Leben übrig, ★★★ kein Leben verloren. Nach jeder Karte: **Endlos-Modus** mit Rekord.
- **Dauerhafter Fortschritt:**
  - **Samentüten** (normal 4 Karten, golden 6 Karten mit mind. 1 epischen). Chancen: Gewöhnlich 62 %, Selten 27 %, Episch 9 %, Legendär 2 %. Die erste Karte schaltet eine Pflanze frei.
  - **Pflanzenstufen** 1–10 mit Karten + Blütenstaub 🌼, je +10 % Schaden. Seltenere brauchen weniger Karten.
  - **Gärtnerstufe** (Erfahrung pro Partie): jede Stufe eine Samentüte, jede 5. eine goldene + 300 🌼, +5 Start-Samen pro Stufe.
  - Feste Belohnungen beim ersten Schaffen: Level 2 Frostlilie, 4 Bambus, 6 Nektarblüte, 9 Blitzdistel, 12 Schnappkraut.
  - **29 Erfolge** mit Blütenstaub-Belohnung, **Tagesgeschenk** (1 Tüte + 50 🌼 pro Tag).
- Spielstand wird nach jeder Welle gespeichert („Weiterspielen“ im Menü). Tempo ×1/×2/×3, Wellen auf Wunsch automatisch starten.
- Keine Werbung, keine Käufe, keine Wartezeiten.

## Balance (automatisch geprüft in `tests/balance.test.ts`)

Ein Computer-Spieler (`tests/autoplay.ts`) spielt die Level durch:
- Nur mit der Hauptpflanze: Level 1–7 schaffbar (sie „trägt“), ab Level 8 nicht mehr.
- Mit Dornenbusch + Sporenpilz: Karte 1 schaffbar, später wird es eng.
- Mit allen Pflanzen auf Stufe 3–5: bis etwa Level 21; die letzten Level brauchen Stufe 6+.
- Endlos endet (ab Welle 40 werden Schädlinge exponentiell zäher).

## Technik

| Datei | Inhalt |
|---|---|
| `src/config.ts` | Stellschrauben: Start-Samen, Leben, Wellenbonus, Erfahrung der Hauptpflanze, Seltenheiten, Kartenbedarf, Tütenpreise |
| `src/enemies.ts` | Schädlinge (Leben, Tempo, Belohnung, Panzer, Tarnung, Flieger, Bosse) |
| `src/plants.ts` | Pflanzen, Verbesserungswege, Hauptpflanzen-Stufen und Fähigkeiten, Werteberechnung |
| `src/maps.ts` | Karten: Wege, Wasser, Steine, Beete |
| `src/waves.ts` | Wellen (1–10 von Hand, danach berechnet) und die 24 Level |
| `src/path.ts` | Weg-Geometrie |
| `src/game.ts` | Spiellogik ohne Grafik: Wellen, Bewegung, Zielwahl, Geschosse, Schaden, Effekte, Fähigkeiten, Zwischenstand |
| `src/meta.ts` | Gerätespeicher `wurzelwacht.v1`: Pflanzenstufen, Karten, Tüten, Gärtnerstufe, Sterne, Erfolge, Endlos-Rekorde |
| `src/art.ts` | Zeichnungen der Pflanzen und Schädlinge (nur Canvas, keine Bilddateien) |
| `src/render.ts` | Garten, Figuren, Geschosse, Effekte |
| `src/main.ts` | Spielschleife (60 Schritte/s), Bildschirme, Steuerung |
| `tests/` | Logik, Fortschritt, Balance |

Befehle wie bei Revier, aber im Ordner `wurzelwacht-src/`. Link nach dem Merge: https://alexjaenike-ctrl.github.io/adventskalender-2026/wurzelwacht/
Vorschau als Claude-Artefakt (Dateien aus `wurzelwacht/`): https://claude.ai/artifact/5PriZh6b3dJWoAe9VqMg9W (slug `23958e78-e65f-49c9-98b1-0126bf0d0589`).

## Stand Wurzelwacht

| Etappe | Inhalt | Status |
|---|---|---|
| 1 | Grundspiel komplett: 3 Karten, 24 Level, Endlos, 9 Pflanzen mit Seltenheiten, 9 Schädlinge, Verbesserungen, Hauptpflanze mit Fähigkeiten, Samentüten, Pflanzenstufen, Gärtnerstufe, Erfolge, Tagesgeschenk, Speichern | ✅ fertig, wartet auf Test |
| 2 | Wunschliste: Töne, mehr Karten/Level, weitere Hauptpflanzen, Tagesaufgaben, Feinschliff | offen |
