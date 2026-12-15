// ─────────────────────────────────────────────────────────────
//  EINSTELLUNGEN – hier lässt sich das Spiel leicht anpassen.
//  Längen und Tempo sind in "Kästchen" (Feldern des Rasters) angegeben.
// ─────────────────────────────────────────────────────────────

export const CONFIG = {
  round: {
    durationSec: 60,        // Rundenzeit in Sekunden
    endScreenDelaySec: 1.1, // kurze Pause nach dem Aus, bevor die Auswertung kommt
  },
  map: {
    width: 80,              // Kartenbreite in Kästchen
    height: 80,             // Kartenhöhe in Kästchen
  },
  player: {
    speed: 6.5,             // Kästchen pro Sekunde
    turnRate: 8,            // wie schnell das Tier lenkt (Bogenmaß pro Sekunde, 6.28 = volle Drehung)
    startRadius: 3.2,       // Größe des Start-Reviers (Radius in Kästchen)
    selfGraceCells: 3,      // die letzten paar Kästchen der eigenen Linie lösen beim Umdrehen noch kein Aus aus
  },
  bots: {
    speed: 6.0,             // Grundtempo der Gegner (wird in höheren Leveln etwas schneller)
    respawnSec: 3,          // Wartezeit bis zum Neustart nach dem Rauswurf
    minSpawnDistance: 14,   // so weit weg vom Spieler tauchen Gegner wieder auf
  },
  score: {
    perCell: 10,            // Punkte pro erobertem Kästchen
    killBonus: 500,         // Bonuspunkte für jeden rausgeworfenen Gegner
  },
  items: {
    startCount: 7,          // so viele Extras liegen zu Rundenbeginn auf der Karte
    maxCount: 9,            // höchstens so viele gleichzeitig
    respawnSec: 5,          // alle paar Sekunden kommt ein neues dazu
    minDistToPlayers: 5,    // Abstand zu den Tieren beim Erscheinen
    weights: { schatz: 50, blitz: 18, schild: 14, eis: 18 }, // wie oft welches Extra kommt
    // Wertvolles liegt weiter weg: 0 = beim Startpunkt, 1 = weitester Kartenwinkel
    minDist: { schatz: 0, blitz: 0.25, eis: 0.25, schild: 0.45 },
    treasure: [             // Schatzwert je nach Entfernung
      { upTo: 0.35, value: 200 },
      { upTo: 0.65, value: 500 },
      { upTo: 9,    value: 1000 },
    ],
    boostSec: 4,            // Blitz: so lange schneller …
    boostFactor: 1.45,      // … und zwar um diesen Faktor
    iceSec: 3,              // Eis: so lange sind alle anderen langsamer …
    iceFactor: 0.5,         // … und zwar halb so schnell
  },
  view: {
    cellsAcross: 19,        // so viele Kästchen sieht man in der Breite
    maxPixelRatio: 2,       // Bildschärfe nach oben begrenzen (spart Akku auf sehr scharfen Displays)
  },
  input: {
    deadZonePx: 8,          // so weit muss der Finger mindestens ziehen
    stickRadiusPx: 46,      // danach wandert der "Ankerpunkt" mit dem Finger mit
  },
} as const;

// LEVEL: Jedes Level hat ein Flächenziel (in % der Karte) und eine Anzahl Gegner.
// Sterne: ★ = Ziel erreicht, ★★ = Ziel × 1,4, ★★★ = Ziel × 1,8 (größte Fläche während der Runde zählt).
export const LEVELS = {
  first: [
    { goal: 5,  bots: 2 },  // Level 1
    { goal: 7,  bots: 3 },  // Level 2
    { goal: 8,  bots: 3 },  // Level 3
    { goal: 9,  bots: 4 },  // Level 4
    { goal: 10, bots: 5 },  // Level 5
  ],
  goalStep: 1,              // danach: Ziel +1 % pro Level …
  maxGoal: 30,              // … bis höchstens 30 %
  botSpeedStep: 0.02,       // Gegner ab Level 6 pro Level 2 % schneller …
  maxBotSpeedBonus: 0.2,    // … bis höchstens 20 % schneller
  starFactors: [1, 1.4, 1.8],
};

// Die Persönlichkeiten der Computergegner
export type BotStyle = "vorsichtig" | "gierig" | "angriffslustig";

export const BOT_STYLES: Record<BotStyle, {
  outMin: number; outMax: number;     // wie weit der Gegner aus seinem Revier läuft
  sideMin: number; sideMax: number;   // wie breit sein Bogen wird
  maxTrail: number;                   // ab dieser Linienlänge kehrt er sicher um
  dangerRadius: number;               // so nah darf eine fremde Linie kommen, bevor er lieber heimkehrt
  huntRadius: number;                 // in diesem Abstand schneidet er anderen den Weg ab (0 = nie)
}> = {
  vorsichtig:     { outMin: 3, outMax: 6,  sideMin: 3, sideMax: 6,  maxTrail: 26, dangerRadius: 7, huntRadius: 0 },
  gierig:         { outMin: 6, outMax: 12, sideMin: 5, sideMax: 11, maxTrail: 60, dangerRadius: 3, huntRadius: 0 },
  angriffslustig: { outMin: 4, outMax: 9,  sideMin: 3, sideMax: 7,  maxTrail: 40, dangerRadius: 2, huntRadius: 9 },
};
