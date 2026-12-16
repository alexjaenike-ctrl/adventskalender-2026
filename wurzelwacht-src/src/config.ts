// Alle wichtigen Stellschrauben an einem Ort.

export const CONFIG = {
  world: { w: 400, h: 600 },
  step: 1 / 60,
  maxSpeed: 3,
  startSeeds: 260,
  lives: 100,
  /** Bonus-Samen am Ende jeder Welle */
  waveBonus: (wave: number) => 35 + wave * 5,
  sellRefund: 0.7,
  plantRadius: 14,
  heroRadius: 18,
  pathWidth: 30,
  /** Erfahrung, die die Hauptpflanze bis zu Stufe 2, 3 … 10 im Spiel braucht (Summe) */
  heroXp: [0, 20, 60, 130, 230, 370, 560, 800, 1100, 1500],
  /** Erfahrung pro Wellenende (× Wellennummer) */
  heroWaveXp: 5,
  /** Erfahrung pro besiegtem Schädling (Bosse mehr) */
  heroKillXp: 1,
  heroBossXp: 25,
  /** Schadens-Bonus pro Pflanzenstufe (dauerhaft, außerhalb des Spiels gesteigert) */
  plantLevelDmg: 0.1,
  maxPlantLevel: 10
} as const;

export type Rarity = "gewoehnlich" | "selten" | "episch" | "legendaer";

export const RARITY: Record<Rarity, { name: string; color: string; weight: number; cardFactor: number; order: number }> = {
  gewoehnlich: { name: "Gewöhnlich", color: "#8ea4ad", weight: 62, cardFactor: 1, order: 0 },
  selten: { name: "Selten", color: "#3f8cff", weight: 27, cardFactor: 0.6, order: 1 },
  episch: { name: "Episch", color: "#a64dff", weight: 9, cardFactor: 0.35, order: 2 },
  legendaer: { name: "Legendär", color: "#ffad0d", weight: 2, cardFactor: 0.2, order: 3 }
};

/** Karten, die eine gewöhnliche Pflanze braucht, um von Stufe i auf i+1 zu steigen (Index = jetzige Stufe) */
export const CARDS_FOR_LEVEL = [0, 2, 4, 8, 14, 22, 32, 45, 60, 80];
export const dustForLevel = (level: number) => Math.round((60 * Math.pow(level, 1.7)) / 10) * 10;

export const PACKS = {
  normal: { name: "Samentüte", cards: 4, price: 400 },
  gold: { name: "Goldene Samentüte", cards: 6, price: 1200 }
} as const;
export type PackKind = keyof typeof PACKS;

/** Gärtner-Erfahrung, die man von Stufe L auf L+1 braucht */
export const gardenerXpFor = (level: number) => 150 + 50 * level;
