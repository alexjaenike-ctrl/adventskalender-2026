// Liefert alle Kästchen, die eine Strecke von (x0,y0) nach (x1,y1) betritt – in Reihenfolge
// und immer über eine Kante verbunden (nie nur über eine Ecke). Das ist wichtig:
// So kann keine Linie "diagonal durch eine Lücke" schlüpfen, und das Füllen bleibt dicht.
export function traceCells(x0: number, y0: number, x1: number, y1: number, visit: (cx: number, cy: number) => boolean | void): void {
  let cx = Math.floor(x0), cy = Math.floor(y0);
  const ex = Math.floor(x1), ey = Math.floor(y1);
  if (cx === ex && cy === ey) return;
  const dx = x1 - x0, dy = y1 - y0;
  const stepX = dx > 0 ? 1 : -1, stepY = dy > 0 ? 1 : -1;
  const tDeltaX = dx !== 0 ? Math.abs(1 / dx) : Infinity;
  const tDeltaY = dy !== 0 ? Math.abs(1 / dy) : Infinity;
  let tMaxX = dx !== 0 ? (dx > 0 ? cx + 1 - x0 : x0 - cx) * tDeltaX : Infinity;
  let tMaxY = dy !== 0 ? (dy > 0 ? cy + 1 - y0 : y0 - cy) * tDeltaY : Infinity;
  for (let guard = 0; guard < 10000; guard++) {
    if (tMaxX <= tMaxY) { cx += stepX; tMaxX += tDeltaX; }
    else { cy += stepY; tMaxY += tDeltaY; }
    if (visit(cx, cy) === false) return;
    if (cx === ex && cy === ey) return;
  }
}
