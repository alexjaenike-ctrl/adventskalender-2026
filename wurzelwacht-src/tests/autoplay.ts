// Ein einfacher Computer-Spieler für Balance-Tests.
import { Game } from "../src/game";
import { PLANTS, type PlantId } from "../src/plants";
import type { LevelDef } from "../src/waves";

export function coverage(game: Game, x: number, y: number, range: number): number {
  let c = 0;
  for (const p of game.paths) {
    for (let d = 0; d < p.length; d += 8) {
      const q = p.at(d);
      if (Math.hypot(q.x - x, q.y - y) <= range) c++;
    }
  }
  return c;
}

export function bestSpot(game: Game, id: PlantId): { x: number; y: number } | null {
  const range = Math.min(PLANTS[id].base.range ?? 90, 160);
  let best: { x: number; y: number } | null = null, bs = -1;
  for (let y = 15; y < game.H; y += 12) {
    for (let x = 15; x < game.W; x += 12) {
      if (game.placeProblem(id, x, y)) continue;
      const c = coverage(game, x, y, range);
      if (c > bs) { bs = c; best = { x, y }; }
    }
  }
  return best;
}

export interface PlayResult { won: boolean; wave: number; lives: number; heroLevel: number; plants: number }

/** buy: welche Pflanzen der Spieler kauft (leer = nur die Hauptpflanze) */
export function autoplay(level: LevelDef, buy: PlantId[], opts: { hero?: PlantId; levels?: Partial<Record<PlantId, number>>; maxWaves?: number } = {}): PlayResult {
  const game = new Game(level, { hero: opts.hero ?? "flammenrose", plantLevels: opts.levels ?? {} });
  const spot = bestSpot(game, game.opts.hero)!;
  game.place(game.opts.hero, spot.x, spot.y);
  let turn = 0;
  const maxWaves = opts.maxWaves ?? 999;
  while (!game.over && game.wave < maxWaves) {
    // Einkaufen: abwechselnd neue Pflanze und Verbesserung
    for (let guard = 0; guard < 20 && buy.length; guard++) {
      const id = buy[turn % buy.length];
      const owned = game.plants.filter(p => !p.hero);
      const upgradable = owned
        .map(p => ({ p, path: (p.tiers[0] >= p.tiers[1] ? 0 : 1) as 0 | 1 }))
        .map(o => ({ ...o, cost: game.upgradeCost(o.p, o.path) ?? game.upgradeCost(o.p, (1 - o.path) as 0 | 1) }))
        .filter(o => o.cost !== null)
        .sort((a, b) => a.cost! - b.cost!);
      const wantNew = owned.length < 3 || owned.length < game.wave / 2;
      if (wantNew && PLANTS[id].cost <= game.seeds) {
        const s = bestSpot(game, id);
        if (s && game.place(id, s.x, s.y)) { turn++; continue; }
      }
      const u = upgradable[0];
      if (u && u.cost! <= game.seeds) {
        if (!game.upgrade(u.p, u.path)) game.upgrade(u.p, (1 - u.path) as 0 | 1);
        continue;
      }
      break;
    }
    game.startWave();
    let guard = 0;
    while (game.waveActive && !game.over && guard++ < 60 * 600) game.step(1 / 60);
  }
  return { won: game.over === "win", wave: game.wave, lives: game.lives, heroLevel: game.heroLevel, plants: game.plants.length };
}
