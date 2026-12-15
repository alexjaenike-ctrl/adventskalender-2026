import { describe, expect, it } from "vitest";
import { World } from "../src/world";

describe("Computergegner", () => {
  it("erobern selbstständig Fläche und laufen kaum in die eigene Linie", () => {
    let selfDeaths = 0, captures = 0, totalCells = 0;
    for (let seed = 1; seed <= 10; seed++) {
      const world = new World({ width: 80, height: 80, seed, duration: 60 });
      world.addPlayer({ name: "A", color: "#08f", style: "vorsichtig", x: 15.5, y: 15.5 });
      world.addPlayer({ name: "B", color: "#0a0", style: "gierig", x: 65.5, y: 62.5 });
      world.addPlayer({ name: "C", color: "#a0a", style: "angriffslustig", x: 20.5, y: 60.5 });
      for (let t = 0; t < 60; t += 1 / 60) {
        world.step(1 / 60);
        for (const e of world.drainEvents()) {
          if (e.type === "capture") captures++;
          if (e.type === "death" && e.cause === "self") selfDeaths++;
        }
      }
      totalCells += world.players.reduce((s, p) => s + p.cells, 0);
    }
    expect(captures).toBeGreaterThan(10 * 8);
    expect(selfDeaths).toBeLessThanOrEqual(2); // höchstens ganz selten in 10 Runden
    expect(totalCells / 10).toBeGreaterThan(150);
  });
});
