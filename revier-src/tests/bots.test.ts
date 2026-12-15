import { describe, expect, it } from "vitest";
import { World, type DeathCause } from "../src/world";
import type { BotStyle } from "../src/config";

const STYLES: BotStyle[] = ["vorsichtig", "gierig", "angriffslustig", "vorsichtig", "gierig"];

function simulate(seed: number) {
  const world = new World({ width: 80, height: 80, seed, duration: 60 });
  const spots = [[15, 15], [65, 62], [20, 60], [60, 18], [40, 40]];
  STYLES.forEach((st, k) => world.addPlayer({ name: st + k, color: "#08f", style: st, x: spots[k][0] + 0.5, y: spots[k][1] + 0.5 }));
  const deaths: Record<DeathCause, number> = { self: 0, crash: 0, territory: 0 };
  let captures = 0;
  for (let t = 0; t < 60; t += 1 / 60) {
    world.step(1 / 60);
    for (const e of world.drainEvents()) {
      if (e.type === "capture") captures++;
      if (e.type === "death") deaths[e.cause]++;
    }
  }
  return { world, deaths, captures };
}

describe("Computergegner", () => {
  it("erobern selbstständig Fläche und laufen kaum in Linien", () => {
    let self = 0, crash = 0, captures = 0, cells = 0;
    for (let seed = 1; seed <= 10; seed++) {
      const r = simulate(seed);
      self += r.deaths.self; crash += r.deaths.crash; captures += r.captures;
      cells += r.world.players.reduce((s, p) => s + p.cells, 0);
    }
    expect(captures).toBeGreaterThan(10 * 15);
    expect(self).toBeLessThanOrEqual(3);   // 5 Gegner × 10 Runden: höchstens ganz selten
    expect(crash).toBeLessThanOrEqual(30); // passiert, oft weil ein Angriffslustiger jemandem den Weg abschneidet
    expect(cells / 10).toBeGreaterThan(300);
  });
});
