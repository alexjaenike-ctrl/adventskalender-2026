// Wellen und Level.
import type { EnemyId } from "./enemies";
import { ENEMIES } from "./enemies";
import type { MapId } from "./maps";
import { Rng } from "./rng";

export interface Group { id: EnemyId; count: number; gap: number; delay: number; hp?: number }
export interface Wave { groups: Group[]; hpMul: number }

const g = (id: EnemyId, count: number, gap: number, delay = 0): Group => ({ id, count, gap, delay });

/** Die ersten Wellen sind von Hand gebaut, damit man in Ruhe lernt. */
const FIRST: Group[][] = [
  [g("blattlaus", 10, 0.9)],
  [g("blattlaus", 16, 0.65)],
  [g("blattlaus", 12, 0.6), g("ameise", 6, 0.8, 5)],
  [g("blattlaus", 20, 0.45), g("ameise", 8, 0.6, 4)],
  [g("raupe", 4, 1.6), g("blattlaus", 16, 0.4, 2)],
  [g("ameise", 14, 0.38), g("raupe", 6, 1.2, 3)],
  [g("kaefer", 5, 1.5), g("blattlaus", 22, 0.35, 1)],
  [g("heuschrecke", 6, 1.1), g("ameise", 12, 0.4, 3)],
  [g("kaefer", 8, 1.0), g("raupe", 8, 0.9, 2), g("ameise", 18, 0.3, 6)],
  [g("maulwurf", 1, 1, 2), g("blattlaus", 24, 0.35), g("raupe", 6, 1.0, 8)]
];

/** Ab Welle … tauchen diese Schädlinge in den berechneten Wellen auf */
const POOL: { id: EnemyId; from: number; weight: number }[] = [
  { id: "blattlaus", from: 1, weight: 2 },
  { id: "ameise", from: 3, weight: 3 },
  { id: "raupe", from: 5, weight: 3 },
  { id: "kaefer", from: 7, weight: 3 },
  { id: "heuschrecke", from: 8, weight: 2 },
  { id: "schnecke", from: 12, weight: 3 },
  { id: "wespe", from: 14, weight: 3 }
];

export const waveBudget = (n: number) => 40 + 28 * n + 3 * n * n;
export const waveHpMul = (n: number) =>
  n <= 15 ? 1 : n <= 40 ? 1 + (n - 15) * 0.07 : (1 + 25 * 0.07) * Math.pow(1.07, n - 40);

export function makeWave(n: number): Wave {
  if (n <= FIRST.length) return { groups: FIRST[n - 1].map(x => ({ ...x })), hpMul: 1 };
  const rng = new Rng(n * 977 + 13);
  const pool = POOL.filter(p => p.from <= n && (n < 25 || p.id !== "blattlaus"));
  const kinds = Math.min(pool.length, 2 + (n % 3 === 0 ? 1 : 0) + (n > 20 ? 1 : 0));
  const chosen: EnemyId[] = [];
  while (chosen.length < kinds) {
    const total = pool.reduce((s, p) => s + (chosen.includes(p.id) ? 0 : p.weight), 0);
    let r = rng.next() * total;
    for (const p of pool) {
      if (chosen.includes(p.id)) continue;
      r -= p.weight;
      if (r <= 0) { chosen.push(p.id); break; }
    }
  }
  const hpMul = waveHpMul(n);
  let budget = waveBudget(n);
  const groups: Group[] = [];
  // Bosse
  if (n % 10 === 0) {
    const tens = n / 10;
    const queens = Math.floor(tens / 2);
    const moles = tens % 2 === 1 ? Math.ceil(tens / 2) : Math.floor(tens / 4);
    if (moles > 0) groups.push(g("maulwurf", moles, 6, 2));
    if (queens > 0) groups.push(g("koenigin", queens, 9, 4));
    budget *= 0.5;
  }
  const shares = chosen.map(() => 0.5 + rng.next());
  const sum = shares.reduce((a, b) => a + b, 0);
  chosen.forEach((id, i) => {
    const hp = ENEMIES[id].hp;
    const wanted = (budget * shares[i]) / sum / hp;
    const count = Math.max(2, Math.min(70, Math.round(wanted)));
    const gap = Math.max(0.12, Math.min(1.1, 16 / count));
    groups.push({ ...g(id, count, gap, i * 2.5), hp: Math.max(1, wanted / count) });
  });
  return { groups, hpMul };
}

export interface LevelDef {
  /** 0 = Endlos */
  n: number;
  map: MapId;
  waves: number;
  hpMul: number;
  name: string;
}

const LEVEL_WAVES = [6, 8, 10, 12, 14, 16, 18, 20, 12, 15, 18, 20, 22, 25, 28, 30, 20, 24, 27, 30, 33, 36, 40, 45];
const MAP_OF = (i: number): MapId => (i < 8 ? "gemuesebeet" : i < 16 ? "teichufer" : "hinterhof");

export const LEVELS: LevelDef[] = LEVEL_WAVES.map((waves, i) => ({
  n: i + 1,
  map: MAP_OF(i),
  waves,
  hpMul: 1 + i * 0.06,
  name: `Level ${i + 1}`
}));

export function endlessLevel(map: MapId): LevelDef {
  return { n: 0, map, waves: Infinity, hpMul: 1.1, name: "Endlos" };
}

/** Sterne: 1 = geschafft, 2 = mind. 60 Leben übrig, 3 = kein Leben verloren */
export function starsFor(won: boolean, lives: number, maxLives: number): number {
  if (!won) return 0;
  if (lives >= maxLives) return 3;
  if (lives >= maxLives * 0.6) return 2;
  return 1;
}
