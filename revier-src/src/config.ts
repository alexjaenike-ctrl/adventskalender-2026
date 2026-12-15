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
    count: 2,               // Anzahl Computergegner (Etappe 1: 2)
    speed: 6.0,
    respawnSec: 3,          // Wartezeit bis zum Neustart nach dem Rauswurf
    minSpawnDistance: 14,   // so weit weg vom Spieler tauchen Gegner wieder auf
  },
  score: {
    perCell: 10,            // Punkte pro erobertem Kästchen
    killBonus: 500,         // Bonuspunkte für jeden rausgeworfenen Gegner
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

// Die Persönlichkeiten der Computergegner
export type BotStyle = "vorsichtig" | "gierig" | "angriffslustig";

export const BOT_STYLES: Record<BotStyle, {
  outMin: number; outMax: number;     // wie weit der Gegner aus seinem Revier läuft
  sideMin: number; sideMax: number;   // wie breit sein Bogen wird
  maxTrail: number;                   // ab dieser Linienlänge kehrt er sicher um
  dangerRadius: number;               // so nah darf ein anderes Tier an seine Linie, bevor er heimkehrt
  huntRadius: number;                 // in diesem Abstand jagt er fremde Linien (0 = nie)
}> = {
  vorsichtig:     { outMin: 3, outMax: 6,  sideMin: 3, sideMax: 6,  maxTrail: 26, dangerRadius: 7, huntRadius: 0 },
  gierig:         { outMin: 6, outMax: 12, sideMin: 5, sideMax: 11, maxTrail: 60, dangerRadius: 4, huntRadius: 2.5 },
  angriffslustig: { outMin: 4, outMax: 8,  sideMin: 3, sideMax: 7,  maxTrail: 34, dangerRadius: 5, huntRadius: 7 },
};
