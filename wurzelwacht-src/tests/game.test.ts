import { describe, expect, it } from "vitest";
import { Game } from "../src/game";
import { Path } from "../src/path";
import { canUpgrade, computeStats } from "../src/plants";
import { LEVELS, makeWave } from "../src/waves";
import { bestSpot } from "./autoplay";

const newGame = (n = 1) => new Game(LEVELS[n - 1], { hero: "flammenrose", plantLevels: {} });
const withHero = (n = 1) => {
  const g = newGame(n);
  const s = bestSpot(g, "flammenrose")!;
  g.place("flammenrose", s.x, s.y);
  return g;
};

describe("Weg", () => {
  it("findet Punkte entlang der Strecke und misst Abstände", () => {
    const p = new Path([{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 100 }]);
    expect(p.length).toBe(200);
    expect(p.at(50)).toMatchObject({ x: 50, y: 0 });
    expect(p.at(150)).toMatchObject({ x: 100, y: 50 });
    expect(p.distTo(50, 30)).toBeCloseTo(30);
  });
});

describe("Pflanzen setzen", () => {
  it("erst die Hauptpflanze, dann der Rest", () => {
    const g = newGame();
    expect(g.placeProblem("dornenbusch", 20, 130)).toBe("Erst die Hauptpflanze setzen");
    expect(g.place("flammenrose", 200, 130)).not.toBeNull();
    expect(g.placeProblem("flammenrose", 30, 130)).toBe("Nur eine Hauptpflanze");
  });

  it("nicht auf den Weg, nicht auf Steine, nicht übereinander", () => {
    const g = withHero();
    expect(g.placeProblem("dornenbusch", 100, 70)).toBe("Nicht auf den Weg");
    expect(g.placeProblem("dornenbusch", 375, 255)).toBe("Da liegt ein Stein");
    const h = g.hero!;
    expect(g.placeProblem("dornenbusch", h.x + 5, h.y)).toBe("Zu nah an einer Pflanze");
  });

  it("nicht ins Wasser", () => {
    const g = new Game(LEVELS[8], { hero: "flammenrose", plantLevels: {} });
    g.place("flammenrose", 140, 300);
    expect(g.placeProblem("dornenbusch", 245, 320)).toBe("Nicht ins Wasser");
  });

  it("kostet Samen, Verkaufen bringt 70 % zurück", () => {
    const g = withHero();
    const before = g.seeds;
    const p = g.place("dornenbusch", 200, 130)!;
    expect(g.seeds).toBe(before - 120);
    g.sell(p);
    expect(g.seeds).toBe(before - 120 + 84);
  });
});

describe("Verbesserungen", () => {
  it("ein Weg bis Stufe 3, der andere nur bis 1", () => {
    expect(canUpgrade([0, 0], 0)).toBe(true);
    expect(canUpgrade([2, 1], 0)).toBe(true);
    expect(canUpgrade([2, 1], 1)).toBe(false);
    expect(canUpgrade([3, 0], 0)).toBe(false);
    expect(canUpgrade([3, 0], 1)).toBe(true);
    expect(canUpgrade([1, 1], 0)).toBe(true);
    expect(canUpgrade([1, 1], 1)).toBe(true);
  });

  it("Pflanzenstufe erhöht den Schaden um 10 % pro Stufe", () => {
    expect(computeStats("bambus", [0, 0], 1, 1).dmg).toBe(5);
    expect(computeStats("bambus", [0, 0], 1, 5).dmg).toBeCloseTo(7);
  });
});

describe("Schädlinge", () => {
  it("Panzerkäfer nimmt kaum Stich-Schaden", () => {
    const g = withHero();
    g.startWave();
    const thorn = g.place("dornenbusch", 200, 130, true)!;
    const k = (g as unknown as { spawn: (id: string, p: number, d: number, m: number) => import("../src/game").Enemy }).spawn("kaefer", 0, 100, 1);
    g.hurt(k, 10, "stich", thorn);
    expect(k.hp).toBeCloseTo(22 - 3);
    g.hurt(k, 10, "feuer", thorn);
    expect(k.hp).toBeCloseTo(9);
  });

  it("Raupe zerfällt in zwei Ameisen", () => {
    const g = withHero();
    const spawn = (g as unknown as { spawn: (id: string, p: number, d: number, m: number) => import("../src/game").Enemy }).spawn.bind(g);
    const r = spawn("raupe", 0, 200, 1);
    g.hurt(r, 100, "feuer", null);
    expect(g.enemies.filter(e => e.alive && e.id === "ameise").length).toBe(2);
  });

  it("Getarnte sieht nur, wer Scharfblick hat", () => {
    const g = newGame();
    g.place("flammenrose", 20, 20, true);
    const spawn = (g as unknown as { spawn: (id: string, p: number, d: number, m: number) => import("../src/game").Enemy }).spawn.bind(g);
    const thorn = g.place("dornenbusch", 200, 130, true)!;
    const sniper = g.place("bambus", 250, 130, true)!;
    const e = spawn("heuschrecke", 0, 220, 1);
    e.speedNow = 0;
    g.waveActive = true;
    for (let i = 0; i < 120; i++) g.step(1 / 60);
    expect(thorn.damage).toBe(0);
    expect(sniper.damage).toBeGreaterThan(0);
  });

  it("wer durchkommt, kostet Leben; bei 0 ist das Spiel verloren", () => {
    const g = withHero();
    const spawn = (g as unknown as { spawn: (id: string, p: number, d: number, m: number) => import("../src/game").Enemy }).spawn.bind(g);
    g.lives = 3;
    g.waveActive = true;
    spawn("raupe", 0, g.paths[0].length - 0.2, 1);
    g.step(1 / 60);
    expect(g.lives).toBe(0);
    expect(g.over).toBe("lose");
  });
});

describe("Wellen", () => {
  it("sind immer gleich (fester Ablauf) und werden größer", () => {
    expect(makeWave(17)).toEqual(makeWave(17));
    const size = (n: number) => makeWave(n).groups.reduce((s, g) => s + g.count, 0);
    expect(size(30)).toBeGreaterThan(size(12));
    expect(makeWave(10).groups.some(g => g.id === "maulwurf")).toBe(true);
    expect(makeWave(20).groups.some(g => g.id === "koenigin")).toBe(true);
  });

  it("Wellenende bringt Bonus und Nektar, letzte Welle = gewonnen", () => {
    const g = withHero(1);
    g.seeds = 1000;
    g.place("nektarbluete", 200, 130);
    const before = g.seeds;
    g.startWave();
    for (let i = 0; i < 60 * 120 && g.waveActive; i++) g.step(1 / 60);
    expect(g.waveActive).toBe(false);
    expect(g.seeds).toBeGreaterThanOrEqual(before + 40 + 55);
    while (!g.over) {
      g.startWave();
      for (let i = 0; i < 60 * 200 && g.waveActive; i++) g.step(1 / 60);
    }
    expect(g.over).toBe("win");
  });
});

describe("Hauptpflanze", () => {
  it("steigt im Spiel auf und bekommt Fähigkeiten", () => {
    const g = withHero(3);
    while (g.heroLevel < 4 && !g.over) {
      g.startWave();
      for (let i = 0; i < 60 * 200 && g.waveActive; i++) g.step(1 / 60);
    }
    expect(g.heroLevel).toBeGreaterThanOrEqual(4);
    expect(g.abilityReady(0)).toBe(true);
    g.startWave();
    for (let i = 0; i < 400; i++) g.step(1 / 60);
    expect(g.useAbility(0)).toBe(true);
    expect(g.abilityReady(0)).toBe(false);
  });
});

describe("Zwischenstand", () => {
  it("speichern und wiederherstellen ergibt dasselbe Spiel", () => {
    const g = withHero(4);
    g.seeds = 2000;
    const p = g.place("dornenbusch", 200, 130)!;
    g.upgrade(p, 0);
    g.upgrade(p, 0);
    g.startWave();
    for (let i = 0; i < 60 * 200 && g.waveActive; i++) g.step(1 / 60);
    const snap = g.snapshot()!;
    const h = new Game(LEVELS[3], { hero: "flammenrose", plantLevels: {} });
    h.restore(snap);
    expect(h.wave).toBe(g.wave);
    expect(h.seeds).toBe(g.seeds);
    expect(h.plants.length).toBe(2);
    expect(h.plants[1].tiers).toEqual([2, 0]);
    expect(h.heroLevel).toBe(g.heroLevel);
    expect(h.sellValue(h.plants[1])).toBe(g.sellValue(p));
  });
});
