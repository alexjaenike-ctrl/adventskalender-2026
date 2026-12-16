// Die Pflanzen: Werte, Seltenheit, Verbesserungen und die Hauptpflanzen.
import type { Rarity } from "./config";
import type { DmgType } from "./enemies";

export type PlantId =
  | "flammenrose" | "eisorchidee"
  | "dornenbusch" | "sporenpilz" | "bambus" | "frostlilie" | "nektarbluete" | "blitzdistel" | "schnappkraut";

/** Wie die Pflanze angreift */
export type AttackKind = "geschoss" | "bogen" | "sofort" | "puls" | "kette" | "biss" | "keine";

export interface Stats {
  range: number;
  /** Schüsse pro Sekunde */
  rate: number;
  dmg: number;
  type: DmgType;
  /** Wie viele Schädlinge ein Geschoss durchbohrt */
  pierce: number;
  /** Geschosse pro Schuss */
  shots: number;
  /** Fächer in Bogenmaß (bei ring: rundherum) */
  spread: number;
  ring: boolean;
  splash: number;
  projSpeed: number;
  /** Verlangsamung: Faktor auf das Tempo (1 = keine) */
  slow: number;
  slowSec: number;
  freezeSec: number;
  stunSec: number;
  /** Schaden pro Sekunde über Zeit (Brand/Gift), ignoriert Panzer */
  dotDps: number;
  dotSec: number;
  dotType: DmgType;
  camo: boolean;
  armorPierce: boolean;
  bossMul: number;
  chain: number;
  chainRange: number;
  /** Samen am Wellenende */
  income: number;
  /** Stärkt Pflanzen in der Nähe */
  auraRadius: number;
  auraRate: number;
  auraDmg: number;
  auraRange: number;
  /** Frisst Schädlinge bis zu dieser Lebenskraft sofort (keine Bosse) */
  devour: number;
  /** Jeder n-te Schuss ist ein Donnerschlag */
  bigEvery: number;
  bigDmg: number;
  /** Verlangsamt alle Schädlinge auf der Karte (Faktor) */
  globalSlow: number;
  /** Mehrere Ziele beim Biss */
  targets: number;
  hitsAir: boolean;
}

export const BASE_STATS: Stats = {
  range: 90, rate: 1, dmg: 1, type: "stich", pierce: 1, shots: 1, spread: 0, ring: false, splash: 0,
  projSpeed: 380, slow: 1, slowSec: 0, freezeSec: 0, stunSec: 0, dotDps: 0, dotSec: 0, dotType: "feuer",
  camo: false, armorPierce: false, bossMul: 1, chain: 0, chainRange: 60, income: 0,
  auraRadius: 0, auraRate: 1, auraDmg: 1, auraRange: 1, devour: 0, bigEvery: 0, bigDmg: 0, globalSlow: 1,
  targets: 1, hitsAir: true
};

export interface Upgrade {
  name: string;
  desc: string;
  cost: number;
  apply: (s: Stats) => void;
}

export interface HeroPerk {
  level: number;
  desc: string;
  apply: (s: Stats) => void;
}

export interface Ability {
  id: "feuerregen" | "phoenix" | "eissturm" | "gletscher";
  name: string;
  icon: string;
  level: number;
  cooldown: number;
  desc: string;
}

export interface PlantDef {
  id: PlantId;
  name: string;
  rarity: Rarity;
  cost: number;
  attack: AttackKind;
  desc: string;
  role: string;
  color: string;
  base: Partial<Stats>;
  /** Zwei Verbesserungswege mit je 3 Stufen. Ein Weg geht bis 3, der andere nur bis 1. */
  paths: [Upgrade[], Upgrade[]];
  hero?: { perks: HeroPerk[]; abilities: Ability[] };
}

const up = (name: string, cost: number, desc: string, apply: (s: Stats) => void): Upgrade => ({ name, cost, desc, apply });

export const PLANTS: Record<PlantId, PlantDef> = {
  flammenrose: {
    id: "flammenrose", name: "Flammenrose", rarity: "legendaer", cost: 0, attack: "geschoss", color: "#ff5a36",
    role: "Hauptpflanze", desc: "Legendäre Hauptpflanze. Schleudert Feuerbälle, wird im Spiel immer stärker und hat mächtige Fähigkeiten.",
    base: { range: 118, rate: 1.5, dmg: 3, type: "feuer", splash: 24, projSpeed: 420, pierce: 6 },
    paths: [[], []],
    hero: {
      perks: [
        { level: 2, desc: "+1 Schaden", apply: s => { s.dmg += 1; } },
        { level: 3, desc: "👁 Scharfblick, mehr Reichweite", apply: s => { s.camo = true; s.range += 12; } },
        { level: 4, desc: "Fähigkeit: Feuerregen", apply: () => {} },
        { level: 5, desc: "Schießt 20 % schneller", apply: s => { s.rate *= 1.2; } },
        { level: 6, desc: "Feuerbälle setzen in Brand", apply: s => { s.dotDps += 2; s.dotSec = 3; s.dotType = "feuer"; } },
        { level: 7, desc: "+1 Schaden, größere Explosion", apply: s => { s.dmg += 1; s.splash += 12; } },
        { level: 8, desc: "Zwei Feuerbälle auf einmal", apply: s => { s.shots = 2; s.spread = 0.22; } },
        { level: 9, desc: "+2 Schaden, ×2 gegen Bosse", apply: s => { s.dmg += 2; s.bossMul = 2; } },
        { level: 10, desc: "Fähigkeit: Phönix", apply: s => { s.rate *= 1.3; s.range += 15; } }
      ],
      abilities: [
        { id: "feuerregen", name: "Feuerregen", icon: "☄️", level: 4, cooldown: 38, desc: "Feuer regnet auf alle Schädlinge in großem Umkreis." },
        { id: "phoenix", name: "Phönix", icon: "🔥", level: 10, cooldown: 70, desc: "Ein Feuervogel trifft alle Schädlinge auf der Karte, Bosse besonders hart." }
      ]
    }
  },
  eisorchidee: {
    id: "eisorchidee", name: "Eisorchidee", rarity: "legendaer", cost: 0, attack: "geschoss", color: "#7fd8ff",
    role: "Hauptpflanze", desc: "Legendäre Hauptpflanze. Eisgeschosse verlangsamen alles, was sie treffen. Sieht Getarnte von Anfang an.",
    base: { range: 105, rate: 1.2, dmg: 2, type: "frost", splash: 28, projSpeed: 400, slow: 0.6, slowSec: 1.2, camo: true, pierce: 7 },
    paths: [[], []],
    hero: {
      perks: [
        { level: 2, desc: "+1 Schaden", apply: s => { s.dmg += 1; } },
        { level: 3, desc: "Stärkere Verlangsamung", apply: s => { s.slow = 0.5; s.range += 10; } },
        { level: 4, desc: "Fähigkeit: Eissturm", apply: () => {} },
        { level: 5, desc: "Schießt 25 % schneller", apply: s => { s.rate *= 1.25; } },
        { level: 6, desc: "+2 Schaden, größere Splitter", apply: s => { s.dmg += 2; s.splash += 10; } },
        { level: 7, desc: "Treffer frieren kurz ein", apply: s => { s.freezeSec = 0.4; } },
        { level: 8, desc: "Zwei Eisgeschosse auf einmal", apply: s => { s.shots = 2; s.spread = 0.25; } },
        { level: 9, desc: "+2 Schaden, ×2 gegen Bosse", apply: s => { s.dmg += 2; s.bossMul = 2; } },
        { level: 10, desc: "Fähigkeit: Gletscherherz", apply: s => { s.rate *= 1.3; s.range += 15; } }
      ],
      abilities: [
        { id: "eissturm", name: "Eissturm", icon: "🌨️", level: 4, cooldown: 40, desc: "Friert alle Schädlinge auf der Karte für einige Sekunden ein." },
        { id: "gletscher", name: "Gletscherherz", icon: "💠", level: 10, cooldown: 70, desc: "Riesiger Frostschaden in großem Umkreis und alles wird lange langsam." }
      ]
    }
  },
  dornenbusch: {
    id: "dornenbusch", name: "Dornenbusch", rarity: "gewoehnlich", cost: 120, attack: "geschoss", color: "#4f9e3a",
    role: "Allrounder", desc: "Schießt spitze Dornen, die mehrere Schädlinge durchbohren. Günstig und zuverlässig.",
    base: { range: 88, rate: 1.1, dmg: 1, type: "stich", pierce: 2, projSpeed: 400 },
    paths: [
      [
        up("Spitze Dornen", 90, "+1 Schaden, durchbohrt 2 mehr", s => { s.dmg += 1; s.pierce += 2; }),
        up("Dreifachdorn", 260, "Schießt 3 Dornen im Fächer", s => { s.shots = 3; s.spread = 0.5; }),
        up("Dornensturm", 950, "8 Dornen rundherum, doppelt so schnell", s => { s.shots = 8; s.ring = true; s.rate *= 2; s.dmg += 1; })
      ],
      [
        up("Weitwuchs", 80, "+25 Reichweite", s => { s.range += 25; }),
        up("Schnellwuchs", 230, "Schießt 60 % schneller", s => { s.rate *= 1.6; }),
        up("Scharfblick", 750, "👁 Sieht Getarnte, +2 Schaden, schneller", s => { s.camo = true; s.dmg += 2; s.rate *= 1.3; })
      ]
    ]
  },
  sporenpilz: {
    id: "sporenpilz", name: "Sporenpilz", rarity: "gewoehnlich", cost: 200, attack: "bogen", color: "#c9566c",
    role: "Flächenschaden", desc: "Wirft Sporenbomben, die in einem Umkreis Schaden machen. Gut gegen Gruppen und Panzer.",
    base: { range: 112, rate: 0.65, dmg: 2, type: "wucht", splash: 32, projSpeed: 260, pierce: 14 },
    paths: [
      [
        up("Große Wolke", 150, "Größerer Explosionsradius", s => { s.splash += 14; s.pierce += 6; }),
        up("Giftsporen", 400, "Vergiftet: Schaden über Zeit", s => { s.dotDps += 2; s.dotSec = 3; s.dotType = "gift"; }),
        up("Pilzregen", 1250, "Drei Sporenbomben pro Wurf", s => { s.shots = 3; s.spread = 0.6; s.dotDps += 2; })
      ],
      [
        up("Schnelle Sporen", 180, "Wirft 40 % schneller", s => { s.rate *= 1.4; }),
        up("Schwere Sporen", 460, "+3 Schaden, betäubt kurz", s => { s.dmg += 3; s.stunSec = 0.3; }),
        up("Riesenbovist", 1500, "+10 Schaden, riesige Explosion", s => { s.dmg += 10; s.splash += 25; s.stunSec = 0.6; s.pierce += 20; })
      ]
    ]
  },
  bambus: {
    id: "bambus", name: "Bambusrohr", rarity: "selten", cost: 320, attack: "sofort", color: "#9fc23b",
    role: "Scharfschütze", desc: "Trifft jeden Schädling auf der ganzen Karte. 👁 Sieht Getarnte.",
    base: { range: 9999, rate: 0.55, dmg: 5, type: "stich", camo: true },
    paths: [
      [
        up("Hartholz", 260, "+4 Schaden, durchschlägt Panzer", s => { s.dmg += 4; s.armorPierce = true; }),
        up("Kernschuss", 720, "+12 Schaden, betäubt", s => { s.dmg += 12; s.stunSec = 0.4; }),
        up("Großwildjäger", 2100, "+40 Schaden, ×3 gegen Bosse", s => { s.dmg += 40; s.bossMul = 3; })
      ],
      [
        up("Schnelles Laden", 210, "Schießt 50 % schneller", s => { s.rate *= 1.5; }),
        up("Doppelrohr", 620, "Schießt 60 % schneller", s => { s.rate *= 1.6; }),
        up("Bambussalve", 1900, "Schießt 2,5× so schnell", s => { s.rate *= 2.5; s.dmg += 2; })
      ]
    ]
  },
  frostlilie: {
    id: "frostlilie", name: "Frostlilie", rarity: "selten", cost: 230, attack: "puls", color: "#8fd6ff",
    role: "Bremse", desc: "Sendet Kältewellen aus, die alle Schädlinge in der Nähe verlangsamen.",
    base: { range: 72, rate: 0.7, dmg: 0, type: "frost", slow: 0.55, slowSec: 1.6, pierce: 40 },
    paths: [
      [
        up("Eiszapfen", 130, "Kältewellen machen 1 Schaden", s => { s.dmg += 1; }),
        up("Tiefkühlung", 420, "Friert kurz ein (Bosse nur langsamer)", s => { s.freezeSec = 0.7; s.dmg += 1; }),
        up("Permafrost", 1300, "+3 Schaden, längeres Einfrieren", s => { s.dmg += 3; s.freezeSec = 1.2; s.slowSec = 3; })
      ],
      [
        up("Weite Kälte", 150, "+25 Reichweite", s => { s.range += 25; }),
        up("Frostnebel", 380, "Stärker bremsen, 👁 enttarnt", s => { s.slow = 0.4; s.camo = true; }),
        up("Gletscherhauch", 1600, "Alle Schädlinge der Karte 25 % langsamer", s => { s.globalSlow = 0.75; s.range += 15; })
      ]
    ]
  },
  nektarbluete: {
    id: "nektarbluete", name: "Nektarblüte", rarity: "selten", cost: 360, attack: "keine", color: "#ffb43d",
    role: "Samen & Stärkung", desc: "Greift nicht an, bringt aber nach jeder Welle Extra-Samen.",
    base: { range: 80, rate: 0, dmg: 0, income: 55 },
    paths: [
      [
        up("Mehr Nektar", 320, "+45 Samen pro Welle", s => { s.income += 45; }),
        up("Honigtau", 750, "+100 Samen pro Welle", s => { s.income += 100; }),
        up("Bienenvolk", 2300, "+250 Samen pro Welle", s => { s.income += 250; })
      ],
      [
        up("Pollenduft", 260, "Pflanzen in der Nähe schießen 15 % schneller", s => { s.auraRadius = 80; s.auraRate = 1.15; }),
        up("Süßer Duft", 520, "Größerer Duft, +10 % Reichweite", s => { s.auraRadius = 110; s.auraRange = 1.1; }),
        up("Blütenmeer", 1800, "Pflanzen in der Nähe +30 % Schaden", s => { s.auraDmg = 1.3; s.auraRate = 1.25; })
      ]
    ]
  },
  blitzdistel: {
    id: "blitzdistel", name: "Blitzdistel", rarity: "episch", cost: 480, attack: "kette", color: "#b38bff",
    role: "Kettenblitz", desc: "Blitze springen von Schädling zu Schädling. Blitz ignoriert Panzer.",
    base: { range: 100, rate: 0.85, dmg: 3, type: "blitz", chain: 4, chainRange: 62 },
    paths: [
      [
        up("Mehr Funken", 300, "Springt 3 Mal weiter", s => { s.chain += 3; }),
        up("Kugelblitz", 900, "+3 Schaden", s => { s.dmg += 3; s.chainRange += 15; }),
        up("Gewitter", 2600, "+8 Sprünge, +6 Schaden, schneller", s => { s.chain += 8; s.dmg += 6; s.rate *= 1.5; })
      ],
      [
        up("Hochspannung", 280, "Schießt 40 % schneller", s => { s.rate *= 1.4; }),
        up("Überladung", 820, "Betäubt getroffene Schädlinge", s => { s.stunSec = 0.25; s.dmg += 1; }),
        up("Donnerschlag", 2300, "Jeder 4. Blitz: 80 Schaden auf den Stärksten", s => { s.bigEvery = 4; s.bigDmg = 80; })
      ]
    ]
  },
  schnappkraut: {
    id: "schnappkraut", name: "Schnappkraut", rarity: "episch", cost: 400, attack: "biss", color: "#d6455d",
    role: "Nahkampf", desc: "Beißt mit riesigem Schaden zu, aber nur aus der Nähe. Erreicht keine Flieger.",
    base: { range: 52, rate: 0.6, dmg: 25, type: "biss", hitsAir: false },
    paths: [
      [
        up("Scharfe Zähne", 260, "+15 Schaden", s => { s.dmg += 15; }),
        up("Verschlingen", 820, "Frisst kleine Schädlinge (bis 120 Leben) am Stück", s => { s.devour = 120; }),
        up("Riesenmaul", 2400, "+80 Schaden, ×2 gegen Bosse", s => { s.dmg += 80; s.bossMul = 2; s.devour = 300; })
      ],
      [
        up("Lange Ranke", 200, "+25 Reichweite", s => { s.range += 25; }),
        up("Schnellbiss", 620, "Beißt 60 % schneller", s => { s.rate *= 1.6; }),
        up("Rankenpeitsche", 1900, "Trifft 3 Schädlinge auf einmal", s => { s.targets = 3; s.rate *= 1.2; })
      ]
    ]
  }
};

export const PLANT_ORDER: PlantId[] = [
  "flammenrose", "eisorchidee", "dornenbusch", "sporenpilz", "bambus", "frostlilie", "nektarbluete", "blitzdistel", "schnappkraut"
];
export const HEROES: PlantId[] = PLANT_ORDER.filter(id => PLANTS[id].hero);
export const TOWERS: PlantId[] = PLANT_ORDER.filter(id => !PLANTS[id].hero);

/** Darf auf diesem Weg (0/1) noch eine Stufe gekauft werden? Ein Weg bis 3, der andere bis 1. */
export function canUpgrade(tiers: [number, number], path: 0 | 1): boolean {
  const next = tiers[path] + 1, other = tiers[1 - path];
  if (next > 3) return false;
  return Math.min(next, other) <= 1;
}

/** Werte einer Pflanze ohne Duft-Stärkung von Nachbarn */
export function computeStats(id: PlantId, tiers: [number, number], heroLevel: number, plantLevel: number): Stats {
  const def = PLANTS[id];
  const s: Stats = { ...BASE_STATS, ...def.base };
  for (let p = 0; p < 2; p++) for (let i = 0; i < tiers[p]; i++) def.paths[p][i].apply(s);
  if (def.hero) for (const perk of def.hero.perks) if (perk.level <= heroLevel) perk.apply(s);
  const mul = 1 + 0.1 * (Math.max(1, plantLevel) - 1);
  s.dmg *= mul;
  s.bigDmg *= mul;
  s.dotDps *= mul;
  s.income = Math.round(s.income * (1 + 0.05 * (Math.max(1, plantLevel) - 1)));
  return s;
}

/** Was bisher insgesamt ausgegeben wurde (für den Verkaufswert) */
export function spentOn(id: PlantId, tiers: [number, number]): number {
  const def = PLANTS[id];
  let sum = def.cost;
  for (let p = 0; p < 2; p++) for (let i = 0; i < tiers[p]; i++) sum += def.paths[p][i].cost;
  return sum;
}
