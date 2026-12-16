import { beforeEach, describe, expect, it } from "vitest";
import * as M from "../src/meta";
import { LEVELS, endlessLevel } from "../src/waves";
import type { MatchStats } from "../src/game";

const stats = (o: Partial<MatchStats> = {}): MatchStats => ({
  kills: 100, bossKills: 0, leaked: 0, seedsEarned: 1000, upgrades: 3, tier3: 0, placed: 4, abilities: 0, ...o
});
const win = (n: number, lives = 100) =>
  M.finishMatch({ level: LEVELS[n - 1], won: true, wave: LEVELS[n - 1].waves, lives, maxLives: 100, heroLevel: 5, stats: stats(), seen: [] });

describe("Fortschritt", () => {
  beforeEach(() => M._resetForTests());

  it("Start: Flammenrose (legendär) + zwei gewöhnliche Pflanzen", () => {
    expect(M.isUnlocked("flammenrose")).toBe(true);
    expect(M.isUnlocked("dornenbusch")).toBe(true);
    expect(M.isUnlocked("bambus")).toBe(false);
    expect(M.load().hero).toBe("flammenrose");
  });

  it("Level schaffen: Sterne, Belohnung, nächstes Level frei, sichere Pflanze", () => {
    const r = win(2, 100);
    expect(r.stars).toBe(3);
    expect(r.firstClear).toBe(true);
    expect(r.unlockedNext).toBe(true);
    expect(r.plant).toBe("frostlilie");
    expect(r.plantWasNew).toBe(true);
    expect(M.isUnlocked("frostlilie")).toBe(true);
    expect(M.load().packs.normal).toBeGreaterThanOrEqual(1);
    expect(M.load().unlocked).toBe(3);
    const again = win(2, 50);
    expect(again.firstClear).toBe(false);
    expect(M.load().stars[2]).toBe(3);
  });

  it("Samentüte öffnen gibt Karten und schaltet Neues frei", () => {
    const s = M.load();
    s.packs.gold = 1;
    let i = 0;
    const seq = [0.99, 0.0, 0.5, 0.2, 0.9, 0.1, 0.3, 0.7, 0.4, 0.6, 0.8, 0.05, 0.95, 0.15, 0.25, 0.35, 0.45, 0.55];
    const cards = M.openPack("gold", () => seq[i++ % seq.length])!;
    expect(cards.length).toBeLessThanOrEqual(6);
    expect(cards.reduce((n, c) => n + c.count, 0)).toBeGreaterThanOrEqual(6);
    expect(["episch", "legendaer"]).toContain(cards[cards.length - 1].rarity);
    expect(s.packs.gold).toBe(0);
    expect(M.openPack("gold")).toBeNull();
    for (const c of cards) expect(M.isUnlocked(c.id)).toBe(true);
  });

  it("Pflanzenstufe kostet Karten und Blütenstaub", () => {
    const s = M.load();
    expect(M.canLevelUp("dornenbusch")).toBe(false);
    s.plants.dornenbusch.cards = M.cardsNeeded("dornenbusch");
    s.dust = M.dustNeeded("dornenbusch");
    expect(M.levelUp("dornenbusch")).toBe(true);
    expect(s.plants.dornenbusch.level).toBe(2);
    expect(s.dust).toBe(0);
    // seltenere Pflanzen brauchen weniger Karten
    s.plants.blitzdistel.level = 3;
    s.plants.dornenbusch.level = 3;
    expect(M.cardsNeeded("blitzdistel")).toBeLessThan(M.cardsNeeded("dornenbusch"));
  });

  it("Gärtnerstufe steigt und bringt Tüten", () => {
    for (let n = 1; n <= 6; n++) win(n);
    expect(M.gardener().level).toBeGreaterThan(1);
    expect(M.startSeeds()).toBeGreaterThan(260);
  });

  it("Erfolge werden einmal ausgezahlt", () => {
    const r = win(1);
    expect(r.achievements.map(a => a.id)).toContain("ernte");
    expect(r.achievements.map(a => a.id)).toContain("perfekt");
    const r2 = win(1);
    expect(r2.achievements.map(a => a.id)).not.toContain("ernte");
  });

  it("Endlos-Rekord und Tagesgeschenk", () => {
    expect(M.endlessUnlocked("gemuesebeet")).toBe(false);
    for (let n = 1; n <= 8; n++) win(n);
    expect(M.endlessUnlocked("gemuesebeet")).toBe(true);
    const r = M.finishMatch({ level: endlessLevel("gemuesebeet"), won: false, wave: 31, lives: 0, maxLives: 100, heroLevel: 10, stats: stats(), seen: [] });
    expect(r.endlessRecord).toBe(true);
    expect(M.load().endless.gemuesebeet).toBe(30);
    expect(M.claimGift("2026-12-16")).toBe(true);
    expect(M.claimGift("2026-12-16")).toBe(false);
    expect(M.giftAvailable("2026-12-17")).toBe(true);
  });

  it("Hauptpflanze wechseln nur, wenn freigeschaltet", () => {
    expect(M.setHero("eisorchidee")).toBe(false);
    M.load().plants.eisorchidee.level = 1;
    expect(M.setHero("eisorchidee")).toBe(true);
    expect(M.setHero("bambus")).toBe(false);
  });
});
