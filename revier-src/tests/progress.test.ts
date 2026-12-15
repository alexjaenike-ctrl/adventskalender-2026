import { describe, expect, it } from "vitest";
import { saveRun, getDaily, streak, getLook, setLook, getAchievements, _resetForTests, DAILY_ATTEMPTS } from "../src/storage";

const base = { score: 1000, percent: 6, level: 1, stars: 1, kills: 0, treasures: 0, types: [], survived: false };

describe("Fortschritt", () => {
  it("schaltet Farben und Tiere frei und meldet sie einmal", () => {
    _resetForTests();
    const r1 = saveRun({ ...base });
    expect(r1.newAchievements.map(a => a.id)).toContain("erste");
    saveRun({ ...base });
    const r3 = saveRun({ ...base, level: 2, stars: 2 }); // 3. Runde → Kirschrot; 3 Sterne → Hase
    expect(r3.newUnlocks).toEqual(expect.arrayContaining(["Kirschrot", "Hase"]));
    const r4 = saveRun({ ...base });
    expect(r4.newUnlocks).not.toContain("Kirschrot");
  });

  it("gesperrte Tiere und Farben lassen sich nicht auswählen", () => {
    _resetForTests();
    setLook("baer", "#d9a400");
    expect(getLook()).toEqual({ kind: "fuchs", color: "#ff8a2a" });
  });

  it("Erfolge aus einer Runde: Matsch-Meister, Schatzsucher, alle Extras", () => {
    _resetForTests();
    const r = saveRun({ ...base, kills: 3, treasures: 1, types: ["schatz", "blitz", "schild", "eis"], survived: true });
    const ids = r.newAchievements.map(a => a.id);
    expect(ids).toEqual(expect.arrayContaining(["matsch1", "matsch3", "schatz1", "alleextras", "ueberlebt"]));
    expect(getAchievements()).toEqual(expect.arrayContaining(ids));
  });
});

describe("Tageskarte", () => {
  it("hat 3 Versuche pro Tag, der beste zählt, und zählt die Serie", () => {
    _resetForTests();
    const d = () => ({ ...base, level: 0, daily: true });
    saveRun({ ...d(), score: 500 }, "2026-12-13");
    saveRun({ ...d(), score: 800 }, "2026-12-14");
    saveRun({ ...d(), score: 300 }, "2026-12-15");
    saveRun({ ...d(), score: 900 }, "2026-12-15");
    const info = getDaily("2026-12-15");
    expect(info.attemptsLeft).toBe(DAILY_ATTEMPTS - 2);
    expect(info.best).toBe(900);
    expect(streak("2026-12-15")).toBe(3);
    expect(getDaily("2026-12-16").attemptsLeft).toBe(DAILY_ATTEMPTS);
    expect(streak("2026-12-16")).toBe(3);  // heute noch nicht gespielt: Serie läuft weiter
    expect(streak("2026-12-18")).toBe(0);  // einen Tag verpasst: Serie vorbei
  });
});
