import { describe, expect, it } from "vitest";
import { LEVELS, endlessLevel } from "../src/waves";
import { autoplay } from "./autoplay";

describe("Balance", () => {
  it("die Hauptpflanze trägt einen allein durch die ersten Level", () => {
    for (const n of [1, 2]) {
      const r = autoplay(LEVELS[n - 1], []);
      expect(r.won, `Level ${n}: ${JSON.stringify(r)}`).toBe(true);
    }
  });

  it("allein reicht es aber nicht für alles", () => {
    const r = autoplay(LEVELS[7], []);
    expect(r.won).toBe(false);
  });

  it("mit ein paar Pflanzen sind die ersten Karten schaffbar", () => {
    const buy = ["dornenbusch", "sporenpilz"] as const;
    for (const n of [3, 5, 8]) {
      const r = autoplay(LEVELS[n - 1], [...buy]);
      expect(r.won, `Level ${n}: ${JSON.stringify(r)}`).toBe(true);
    }
  });

  it("späte Level sind mit allen Pflanzen schaffbar", () => {
    const buy = ["dornenbusch", "sporenpilz", "bambus", "frostlilie", "blitzdistel", "nektarbluete"] as const;
    const levels = { dornenbusch: 5, sporenpilz: 5, bambus: 4, frostlilie: 4, blitzdistel: 3, nektarbluete: 3, flammenrose: 5 };
    for (const n of [12, 16]) {
      const r = autoplay(LEVELS[n - 1], [...buy], { levels });
      expect(r.won, `Level ${n}: ${JSON.stringify(r)}`).toBe(true);
    }
  });

  it("Endlos geht irgendwann zu Ende", () => {
    const r = autoplay(endlessLevel("gemuesebeet"), ["dornenbusch", "sporenpilz", "bambus", "frostlilie"], { maxWaves: 120 });
    expect(r.won, JSON.stringify(r)).toBe(false);
    expect(r.wave).toBeGreaterThan(15);
    expect(r.wave).toBeLessThan(120);
  });
});
