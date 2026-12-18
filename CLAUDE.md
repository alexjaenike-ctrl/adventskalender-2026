# Projekt-Notizen

Dieses Repository enthält mehrere Handyspiele als Web-Apps (GitHub Pages, Branch `main`, Wurzelordner):

- **Wurzelordner** (`index.html`, `sets26.js`, `data.js`, `engine.js`, `ui.js` …): „Touchdown-Album“ (reines NFL-Kartensammelspiel). Wunsch des Nutzers: 1:1 wie die echten NFL-Kartenserien 2026 (echte Checklisten, Parallels, Inserts, Relics, Autos, Box-Arten, Karten pro Pack, Quoten, Ladenpreise × 100 = Taler), aber mit eigenen Namen, ohne Marken: Serie 26 (Vorbild Flagship), Chrom 26 (Vorbild Chrome), Holiday 26. `sets26.js` wird mit `tools/album26/` (parse.py → build.py) aus den Checklisten-Seiten erzeugt, nicht von Hand ändern; dort stehen auch Umbenennungen, Kartenwerte und Beliebtheit. Jede Version (Basis/Parallel) eines Teilsets ist ein eigenes Set, alle Versionen = Master-Set; dazu Team-Sets je Serie. Versiegelte Packs, Karte für Karte aufdecken, Marktwerte, Händler, Level, Aufgaben, Adventskalender. Nicht anfassen, außer der Nutzer bittet darum. Spielstand `touchdown-album-v4` (übernimmt v3: Basis-/Chrom-Karten bleiben, Rest zum alten Wert ausgezahlt, Packs erstattet). Boxen sind im Schnitt weniger wert als ihr Preis (wie in echt). Einmalige Belohnungen (Sets, Team-Sets, Erfolge) klein halten, sonst schaukelt sich das Kaufen auf. Beim Ändern von Preisen/Belohnungen das Tempo simulieren (sehr aktiver Spieler heute: Serie-Basis-Set nach ~1 Woche, Chrom-Basis nach Monaten, Parallels/Master-Sets langfristig).
- **`dynasty/`**: Archiv des alten Football-Spiels „Dynasty 26“ (eigener Service Worker, Spielstand `dynasty26-v1`). Nur auf Wunsch ändern.
- **`revier-src/`**: Quellcode von **Revier** (TypeScript + Vite + Canvas)
- **`revier/`**: fertig gebaute Version von Revier. Wird von `npm run build` erzeugt, **nie von Hand bearbeiten**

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
