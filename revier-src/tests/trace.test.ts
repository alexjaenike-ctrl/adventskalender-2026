import { describe, expect, it } from "vitest";
import { traceCells } from "../src/trace";

describe("Kästchen entlang einer Strecke", () => {
  it("geht bei schrägen Bewegungen immer über Kanten, nie über Ecken", () => {
    const cells: [number, number][] = [];
    traceCells(0.5, 0.5, 6.3, 4.8, (x, y) => { cells.push([x, y]); });
    let prev: [number, number] = [0, 0];
    for (const c of cells) {
      expect(Math.abs(c[0] - prev[0]) + Math.abs(c[1] - prev[1])).toBe(1);
      prev = c;
    }
    expect(prev).toEqual([6, 4]);
  });

  it("auch genau durch eine Ecke", () => {
    const cells: [number, number][] = [];
    traceCells(0.5, 0.5, 1.5, 1.5, (x, y) => { cells.push([x, y]); });
    expect(cells.length).toBe(2);
    expect(cells[1]).toEqual([1, 1]);
  });
});
