// Die Schädlinge.

export type DmgType = "stich" | "feuer" | "wucht" | "frost" | "blitz" | "biss" | "gift";

export const DMG_NAMES: Record<DmgType, string> = {
  stich: "Stich", feuer: "Feuer", wucht: "Wucht", frost: "Frost", blitz: "Blitz", biss: "Biss", gift: "Gift"
};

export type EnemyId =
  | "blattlaus" | "ameise" | "raupe" | "kaefer" | "heuschrecke" | "schnecke" | "wespe" | "maulwurf" | "koenigin";

export interface EnemyDef {
  id: EnemyId;
  name: string;
  hp: number;
  /** Einheiten pro Sekunde */
  speed: number;
  /** Samen beim Besiegen */
  reward: number;
  /** Leben, die man verliert, wenn er durchkommt */
  leak: number;
  radius: number;
  /** Schadensfaktor je Schadensart (fehlt = 1) */
  armor?: Partial<Record<DmgType, number>>;
  camo?: boolean;
  flying?: boolean;
  boss?: boolean;
  /** Beim Besiegen entstehen diese Schädlinge */
  splitInto?: { id: EnemyId; count: number };
  /** Ruft unterwegs Helfer */
  summon?: { id: EnemyId; every: number; count: number };
  color: string;
  tip: string;
}

export const ENEMIES: Record<EnemyId, EnemyDef> = {
  blattlaus: {
    id: "blattlaus", name: "Blattlaus", hp: 3, speed: 40, reward: 2, leak: 1, radius: 7, color: "#8fd14f",
    tip: "Klein und harmlos, kommt aber in Massen."
  },
  ameise: {
    id: "ameise", name: "Ameise", hp: 4, speed: 72, reward: 3, leak: 1, radius: 6, color: "#3b2a24",
    tip: "Sehr schnell! Stell Pflanzen an den Anfang des Weges."
  },
  raupe: {
    id: "raupe", name: "Raupe", hp: 14, speed: 28, reward: 5, leak: 3, radius: 9, color: "#5cc96b",
    splitInto: { id: "ameise", count: 2 },
    tip: "Wird sie besiegt, krabbeln zwei Ameisen heraus."
  },
  kaefer: {
    id: "kaefer", name: "Panzerkäfer", hp: 22, speed: 34, reward: 8, leak: 4, radius: 9, color: "#3a6fd8",
    armor: { stich: 0.3 },
    tip: "Harter Panzer: Dornen und Stiche machen kaum Schaden. Feuer, Sporen und Blitz helfen."
  },
  heuschrecke: {
    id: "heuschrecke", name: "Tarnschrecke", hp: 10, speed: 55, reward: 6, leak: 2, radius: 8, color: "#9bbf3a",
    camo: true,
    tip: "Getarnt! Nur Pflanzen mit 👁 Scharfblick sehen sie: Bambusrohr, Hauptpflanze ab Stufe 3."
  },
  schnecke: {
    id: "schnecke", name: "Riesenschnecke", hp: 60, speed: 18, reward: 14, leak: 6, radius: 11, color: "#c98a4b",
    armor: { stich: 0.5, wucht: 1.4 },
    tip: "Langsam, aber zäh. Ihr Haus schützt vor Stichen, Wucht trifft sie besonders."
  },
  wespe: {
    id: "wespe", name: "Wespe", hp: 12, speed: 88, reward: 7, leak: 2, radius: 8, color: "#ffcc22",
    flying: true,
    tip: "Fliegt und ist blitzschnell. Das Schnappkraut erreicht sie nicht."
  },
  maulwurf: {
    id: "maulwurf", name: "Maulwurf-Boss", hp: 600, speed: 14, reward: 150, leak: 40, radius: 22, color: "#5b4a6b",
    boss: true, armor: { stich: 0.6 }, splitInto: { id: "kaefer", count: 4 },
    tip: "Boss! Gräbt sich durch alles. Besiegt, lässt er vier Panzerkäfer frei."
  },
  koenigin: {
    id: "koenigin", name: "Käferkönigin", hp: 1500, speed: 12, reward: 300, leak: 80, radius: 24, color: "#b0306a",
    boss: true, armor: { stich: 0.5, frost: 0.6 }, summon: { id: "wespe", every: 4, count: 2 },
    tip: "Großer Boss! Ruft unterwegs immer wieder Wespen herbei."
  }
};

export const ENEMY_ORDER: EnemyId[] = [
  "blattlaus", "ameise", "raupe", "kaefer", "heuschrecke", "schnecke", "wespe", "maulwurf", "koenigin"
];
