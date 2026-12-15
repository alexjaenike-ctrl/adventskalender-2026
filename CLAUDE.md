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
- Berührt jemand die eigene offene Linie (auch man selbst), ist die Runde vorbei. Die Punkte bis dahin zählen.
  - Die letzten 3 Kästchen der eigenen Linie zählen beim engen Wenden nicht (`selfGraceCells`).
  - Verliert man sein ganzes Revier an einen Gegner, ist die Runde ebenfalls vorbei.
- Wer die Linie eines Gegners kreuzt, wirft ihn raus: Sein Revier wird frei, man bekommt Bonuspunkte. Er startet nach 3 Sekunden neu.
- Der Kartenrand ist eine Wand, an der man entlanggleitet.
- Computergegner: vorsichtige, gierige und angriffslustige (Ziel: 5 Stück).
- **Punkte** = eroberte Fläche (ohne Start-Revier) × 10 + 500 pro Rauswurf (später + Schätze).
- **Platz** = Rang nach Reviergröße am Rundenende.

### Geplant (noch nicht gebaut)
- **Einkreisen:** Gegenstände auf der Karte bekommt man nur, wenn man sie umschließt: Schatz (Extrapunkte), Blitz (4 s schneller), Schild (schützt die Linie einmal), Eis (Gegner 3 s langsamer). Wertvolles liegt weiter weg.
- **Tageskarte:** jeden Tag für alle dieselbe Karte, 3 Versuche, der beste zählt.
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
| `src/bot.ts` | Computergegner: Ausflüge planen, Gefahr erkennen, Heimweg per Wegsuche um die eigene Linie |
| `src/render.ts` | Zeichnen auf Canvas: Karte, Reviere, Linien, Tiere, Effekte, Minikarte |
| `src/input.ts` | Wisch-Steuerung und Tastatur |
| `src/main.ts` | Spielschleife (feste 60 Schritte/s), Bildschirme, Anzeige |
| `src/roster.ts` | Namen, Farben und Tierarten |
| `src/storage.ts` | Rekord und letzte Runden im Gerätespeicher |
| `tests/` | Automatische Tests (Flächenfüllen, Linienberührung, Wand, Gegner) |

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
| 1 | Steuerung, Linie, Flächen erobern, 2 einfache Gegner, 60-s-Runde, Punkte, Endbildschirm mit „Nochmal“, lokaler Rekord | ✅ fertig, wartet auf Test durch den Nutzer |
| 2 | Alle 5 Gegner mit eigenem Verhalten, Einkreisen von Schätzen und Extras | offen |
| 3 | Rekorde, Tageskarte, Tiere und Farben | offen |
| 4 | Töne, Effekte, kurze Anleitung, Feinschliff | offen |
| 5 | Online-Rangliste (z. B. Supabase), vorher Konto/Kosten erklären | offen |

### Bekannte Punkte für später
- Fuchs-Zeichnung und App-Symbol sind noch schlicht (Feinschliff in Etappe 4).
- Gegner der Etappe 1: Moos (vorsichtig) und Kiesel (gierig). Die Persönlichkeit „angriffslustig“ ist schon angelegt, kommt aber erst in Etappe 2 ins Spiel.
