# Projekt-Notizen

Dieses Repository enthält mehrere Handyspiele als Web-Apps (GitHub Pages, Branch `main`, Wurzelordner):

- **Wurzelordner** (`index.html`, `engine.js`, `ui.js` …): „Dynasty 26“ (Football-Spiel, nicht anfassen, außer der Nutzer bittet darum)
- **`revier-src/`**: Quellcode von **Revier** (TypeScript + Vite + Canvas)
- **`revier/`**: fertig gebaute Version von Revier. Wird von `npm run build` erzeugt, **nie von Hand bearbeiten**

Der Nutzer kann nicht programmieren: Alles auf Deutsch und einfach erklären, technische Entscheidungen selbst treffen.

---

# Revier (Arbeitstitel)

Ein Handyspiel im Hochformat: Man steuert ein kleines Tier, das ständig läuft, und erobert in 60 Sekunden möglichst viel Fläche. Eigene Namen und Grafiken, nichts aus bestehenden Spielen kopieren.

## Spielregeln

- Man startet in einem kleinen eigenen Revier. Wer es verlässt, zieht eine Linie hinter sich her.
- Zurück im eigenen Revier gehört einem die ganze umschlossene Fläche, auch wenn sie vorher einem Gegner gehörte.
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
- **Punkte** = eroberte Fläche (ohne Start-Revier) × 10 + 500 pro Rauswurf (später + Schätze).
- **Ranglisten (lokal):** Rangliste der Runde (alle Tiere nach Fläche) auf dem Endbildschirm, Bestenliste der 10 besten eigenen Runden, Rekord, Sterne pro Level.

### Geplant (noch nicht gebaut)
- **Einkreisen:** Gegenstände auf der Karte bekommt man nur, wenn man sie umschließt: Schatz (Extrapunkte), Blitz (4 s schneller), Schild (schützt die Linie einmal), Eis (Gegner 3 s langsamer). Wertvolles liegt weiter weg.
- **Tageskarte:** jeden Tag für alle dieselbe Karte, 3 Versuche, der beste zählt.
- **Online-Rangliste** (Nutzer hat sich für „erst lokal“ entschieden).
- **Freischalten:** neue Tiere und Farben durch Spielen, rein optisch.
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
| `src/storage.ts` | Rekord, Bestenliste (Top 10), Sterne und freigeschaltete Level im Gerätespeicher |
| `tests/` | Automatische Tests (Flächenfüllen, Linienberührung, Wand, Gegner, Level, Speicher) |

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
| 2 | Einkreisen von Schätzen und Extras (5 Gegner sind schon da) | offen |
| 3 | Tageskarte, Tiere und Farben (Rekorde/Bestenliste schon da) | offen |
| 4 | Töne, Effekte, kurze Anleitung, Feinschliff | offen |
| 5 | Online-Rangliste (z. B. Supabase), vorher Konto/Kosten erklären | offen |

### Bekannte Punkte für später
- Fuchs-Zeichnung und App-Symbol sind noch schlicht (Feinschliff in Etappe 4).
- Ab Level 2 ist der angriffslustige Funke dabei, ab Level 4/5 alle fünf.
- Sehr kleine Handys (iPhone SE): Startbildschirm muss ein Stück gescrollt werden.
