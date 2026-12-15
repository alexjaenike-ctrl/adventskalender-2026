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
  return { owner, trail: inWalkOrder(trail, w), w, h };
}
/** Sortiert die Linienkästchen in Laufrichtung (wie im Spiel), beginnend an einem Ende. */
function inWalkOrder(cells: number[], w: number): number[] {
  const set = new Set(cells);
  const nb = (c: number) => [c - 1, c + 1, c - w, c + w].filter(n => set.has(n) && (n % w === c % w || Math.floor(n / w) === Math.floor(c / w)));
  const start = cells.find(c => nb(c).length <= 1) ?? cells[0];
  const out: number[] = [];
  const used = new Set<number>();
  let cur: number | undefined = start;
  while (cur !== undefined) {
    out.push(cur); used.add(cur);
    cur = nb(cur).find(n => !used.has(n));
  }
  // Kästchen, die so nicht erreicht wurden (nur bei Verzweigungen in Testkarten), hinten anhängen
  for (const c of cells) if (!used.has(c)) out.push(c);
  return out;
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
    // Diese Testkarte hat eine Verzweigung (gibt es im Spiel nicht), daher ohne Schleifen-Schließen
    const res = captureArea(m.owner, m.w, m.h, 1, m.trail, false);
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

  it("zählt die ganze Schleife, auch wenn ein Gegner ein Loch ins eigene Revier gebissen hat", () => {
    // Ich (1) laufe eine große Schleife von links nach rechts. Unten links hat Gegner 4
    // ein Stück meines Reviers erobert – dort führt ein "Loch" nach draußen.
    const m = parse([
      "...........",
      ".*********.",
      ".*.......*.",
      ".*.......*.",
      ".*.......1.",
      ".*....1111.",
      ".1444411111",
      ".444441111.",
      "...........",
    ]);
    const res = captureArea(m.owner, m.w, m.h, 1, m.trail);
    // Das ganze Innere der Schleife (Zeilen 2–4) gehört jetzt mir
    for (let y = 2; y <= 4; y++) for (let x = 2; x <= 8; x++) expect(m.owner[y * m.w + x]).toBe(1);
    expect(res.cells.length).toBeGreaterThan(20);
    // Gegner-Revier unterhalb der Schleife bleibt beim Gegner
    expect(m.owner[7 * m.w + 2]).toBe(4);
  });

  it("ohne Schließen wäre in diesem Fall nichts eingeschlossen (so war der Fehler)", () => {
    const m = parse([
      "...........",
      ".*********.",
      ".*.......*.",
      ".*.......*.",
      ".*.......1.",
      ".*....1111.",
      ".1444411111",
      ".444441111.",
      "...........",
    ]);
    const res = captureArea(m.owner, m.w, m.h, 1, m.trail, false);
    expect(res.cells.length).toBe(m.trail.length);
  });
});
