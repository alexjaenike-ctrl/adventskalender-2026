import { describe, expect, it } from "vitest";
import { captureArea } from "../src/fill";

// Hilfsfunktion: Karte aus Text. "." frei, Ziffern = Besitzer, "*" = Linie von Spieler 1
function parse(rows: string[]) {
  const h = rows.length, w = rows[0].length;
  const owner = new Uint8Array(w * h);
  const trail: number[] = [];
  rows.forEach((r, y) => [...r].forEach((ch, x) => {
    if (ch === "*") trail.push(y * w + x);
    else if (ch !== ".") owner[y * w + x] = Number(ch);
  }));
  return { owner, trail, w, h };
}
function show(owner: Uint8Array, w: number) {
  const out: string[] = [];
  for (let i = 0; i < owner.length; i += w) out.push([...owner.slice(i, i + w)].map(v => (v ? String(v) : ".")).join(""));
  return out;
}

describe("Flächen erobern", () => {
  it("füllt das Innere einer geschlossenen Schleife", () => {
    const m = parse([
      ".......",
      ".11111.",
      ".*...*.",
      ".*...*.",
      ".*****.",
      ".......",
    ]);
    const res = captureArea(m.owner, m.w, m.h, 1, m.trail);
    expect(show(m.owner, m.w)).toEqual([
      ".......",
      ".11111.",
      ".11111.",
      ".11111.",
      ".11111.",
      ".......",
    ]);
    expect(res.cells.length).toBe(9 + 6); // 9 Linienkästchen + 6 eingeschlossene
  });

  it("erobert nichts außerhalb, wenn nichts eingeschlossen ist", () => {
    const m = parse([
      "......",
      ".11...",
      ".11**.",
      "......",
    ]);
    const res = captureArea(m.owner, m.w, m.h, 1, m.trail);
    expect(res.cells.length).toBe(2);
    expect(show(m.owner, m.w)).toEqual(["......", ".11...", ".1111.", "......"]);
  });

  it("schließt auch Flächen ein, die am Kartenrand liegen", () => {
    const m = parse([
      "111111",
      "*....*",
      "*....*",
      "******",
    ]);
    captureArea(m.owner, m.w, m.h, 1, m.trail);
    expect(show(m.owner, m.w).every(r => r === "111111")).toBe(true);
  });

  it("übernimmt eingeschlossenes Gegner-Revier und meldet den Vorbesitzer", () => {
    const m = parse([
      "1111111",
      "*.....*",
      "*.222.*",
      "*.....*",
      "*******",
    ]);
    const res = captureArea(m.owner, m.w, m.h, 1, m.trail);
    expect(m.owner.includes(2)).toBe(false);
    expect(res.prevOwners.filter(o => o === 2).length).toBe(3);
  });

  it("füllt nicht durch eine diagonale Lücke hindurch – die Flut kommt durch", () => {
    // Linie mit Ecken-Lücke: kein echter Einschluss (Flut fließt über die Kante unten rechts weiter)
    const m = parse([
      "11111",
      "1...1",
      "1....",
      "11111",
    ]);
    const res = captureArea(m.owner, m.w, m.h, 1, m.trail);
    expect(res.cells.length).toBe(0);
  });

  it("füllt mehrere getrennte Taschen gleichzeitig", () => {
    const m = parse([
      "1111111",
      "*..*..*",
      "*******",
    ]);
    const res = captureArea(m.owner, m.w, m.h, 1, m.trail);
    expect(res.cells.length).toBe(10 + 4); // 10 Linienkästchen + 4 eingeschlossene
    expect(show(m.owner, m.w).every(r => r === "1111111")).toBe(true);
  });

  it("lässt fremdes Revier außerhalb der Schleife in Ruhe", () => {
    const m = parse([
      "1111.22",
      "*..*.22",
      "****.22",
    ]);
    captureArea(m.owner, m.w, m.h, 1, m.trail);
    expect(show(m.owner, m.w)).toEqual(["1111.22", "1111.22", "1111.22"]);
  });
});
