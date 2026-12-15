import { describe, expect, it } from "vitest";
import { levelInfo, starsFor } from "../src/levels";
import { saveRun, getLevelStats, getUnlocked, getTopRuns, _resetForTests } from "../src/storage";

describe("Level", () => {
  it("werden schwerer: höheres Ziel, mehr Gegner", () => {
    const l1 = levelInfo(1), l5 = levelInfo(5), l20 = levelInfo(20), l999 = levelInfo(999);
    expect(l1.bots).toBe(2);
    expect(l5.bots).toBe(5);
    expect(l5.goal).toBeGreaterThan(l1.goal);
    expect(l20.goal).toBeGreaterThan(l5.goal);
    expect(l20.botSpeed).toBeGreaterThan(l5.botSpeed);
    expect(l999.goal).toBeLessThanOrEqual(30);
  });
  it("vergeben 0 bis 3 Sterne", () => {
    expect(starsFor(4.9, 5)).toBe(0);
    expect(starsFor(5, 5)).toBe(1);
    expect(starsFor(7, 5)).toBe(2);
    expect(starsFor(9, 5)).toBe(3);
  });
});

describe("Speicher und Bestenliste", () => {
  it("schaltet das nächste Level frei, merkt Sterne und sortiert die Bestenliste", () => {
    _resetForTests();
    expect(getUnlocked()).toBe(1);
    saveRun({ score: 300, percent: 3, level: 1, stars: 0 });
    expect(getUnlocked()).toBe(1);
    saveRun({ score: 900, percent: 6, level: 1, stars: 1 });
    expect(getUnlocked()).toBe(2);
    saveRun({ score: 500, percent: 5.5, level: 1, stars: 1 });
    expect(getLevelStats(1)).toMatchObject({ stars: 1, best: 900 });
    expect(getTopRuns().map(r => r.score)).toEqual([900, 500, 300]);
  });
});
