// Die Karten (Gärten). Welt: 400 × 600 Einheiten, Hochformat.
import type { Pt } from "./path";

export type MapId = "gemuesebeet" | "teichufer" | "hinterhof";

export interface Circle { x: number; y: number; r: number }

export interface MapDef {
  id: MapId;
  name: string;
  desc: string;
  /** Ein oder mehrere Wege. Schädlinge wechseln sich ab. */
  paths: Pt[][];
  /** Wasser: hier kann man nichts pflanzen */
  water: Circle[];
  /** Steine und Kisten: hier kann man nichts pflanzen */
  rocks: Circle[];
  /** Beete zur Zierde (Gemüse), blockieren nicht */
  beds: { x: number; y: number; w: number; h: number }[];
  theme: { grass: string; grass2: string; dirt: string; dirtEdge: string };
  seed: number;
}

export const MAPS: Record<MapId, MapDef> = {
  gemuesebeet: {
    id: "gemuesebeet", name: "Gemüsebeet", desc: "Ein langer Schlängelweg durchs Beet. Perfekt zum Lernen.",
    paths: [[
      { x: -20, y: 70 }, { x: 330, y: 70 }, { x: 330, y: 190 }, { x: 70, y: 190 }, { x: 70, y: 320 },
      { x: 330, y: 320 }, { x: 330, y: 450 }, { x: 150, y: 450 }, { x: 150, y: 620 }
    ]],
    water: [],
    rocks: [{ x: 375, y: 255, r: 16 }, { x: 25, y: 400, r: 14 }],
    beds: [{ x: 110, y: 222, w: 180, h: 64 }, { x: 110, y: 352, w: 180, h: 64 }, { x: 200, y: 490, w: 150, h: 80 }],
    theme: { grass: "#7cc35a", grass2: "#72b852", dirt: "#d8b27a", dirtEdge: "#b48a52" },
    seed: 11
  },
  teichufer: {
    id: "teichufer", name: "Teichufer", desc: "Ein Teich mitten im Garten. Der Weg führt rundherum.",
    paths: [[
      { x: 200, y: -20 }, { x: 200, y: 110 }, { x: 80, y: 150 }, { x: 60, y: 300 }, { x: 110, y: 460 },
      { x: 250, y: 520 }, { x: 368, y: 440 }, { x: 375, y: 250 }, { x: 330, y: 130 }, { x: 420, y: 95 }
    ]],
    water: [{ x: 245, y: 320, r: 78 }],
    rocks: [{ x: 40, y: 50, r: 18 }, { x: 370, y: 560, r: 16 }],
    beds: [{ x: 20, y: 520, w: 70, h: 60 }],
    theme: { grass: "#6fbd62", grass2: "#64b058", dirt: "#cfae80", dirtEdge: "#a98757" },
    seed: 23
  },
  hinterhof: {
    id: "hinterhof", name: "Hinterhof", desc: "Zwei Eingänge! Die Schädlinge kommen von links und rechts.",
    paths: [
      [
        { x: -20, y: 80 }, { x: 150, y: 80 }, { x: 150, y: 200 }, { x: 60, y: 200 }, { x: 60, y: 330 },
        { x: 200, y: 390 }, { x: 200, y: 620 }
      ],
      [
        { x: 420, y: 80 }, { x: 250, y: 80 }, { x: 250, y: 200 }, { x: 340, y: 200 }, { x: 340, y: 330 },
        { x: 200, y: 390 }, { x: 200, y: 620 }
      ]
    ],
    water: [],
    rocks: [{ x: 200, y: 150, r: 20 }, { x: 105, y: 545, r: 18 }, { x: 300, y: 520, r: 16 }],
    beds: [{ x: 240, y: 440, w: 120, h: 50 }],
    theme: { grass: "#86bf5e", grass2: "#7bb355", dirt: "#c9a27a", dirtEdge: "#9f7b52" },
    seed: 37
  }
};

export const MAP_ORDER: MapId[] = ["gemuesebeet", "teichufer", "hinterhof"];
