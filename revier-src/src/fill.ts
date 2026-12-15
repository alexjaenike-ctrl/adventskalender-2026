// FLÄCHEN EROBERN
// Das Revier ist ein Raster: owner[i] = Nummer des Besitzers (0 = frei).
// Kommt ein Spieler mit seiner Linie zurück, wird die Linie zu Revier. Dann "fluten" wir
// von außen alles, was NICHT ihm gehört. Was die Flut nicht erreicht, ist eingeschlossen
// und gehört ab jetzt ihm – egal, wem es vorher gehörte.
//
// Schleife schließen: Zusätzlich gilt eine unsichtbare gerade Verbindung vom Ende der Linie
// zurück zu ihrem Anfang als Wand. So zählt immer die ganze gelaufene Schleife – auch wenn
// ein Gegner vorher ein Stück aus dem eigenen Revier herausgebissen hat und dort ein Loch ist.
import { traceCells } from "./trace";

export interface CaptureResult {
  cells: number[];       // neu eroberte Kästchen (inklusive der Linie selbst)
  prevOwners: number[];  // wem sie vorher gehörten (0 = frei)
}

export function captureArea(owner: Uint8Array, w: number, h: number, id: number, trail: readonly number[], closeLoop = true): CaptureResult {
  const cells: number[] = [];
  const prevOwners: number[] = [];
  for (const c of trail) {
    if (owner[c] !== id) { cells.push(c); prevOwners.push(owner[c]); owner[c] = id; }
  }

  // Unsichtbare Verbindung Ende → Anfang (Kästchen über Kanten verbunden)
  const closing: number[] = [];
  if (closeLoop && trail.length >= 2) {
    const a = trail[trail.length - 1], b = trail[0];
    const ax = a % w, ay = (a - ax) / w, bx = b % w, by = (b - bx) / w;
    traceCells(ax + 0.5, ay + 0.5, bx + 0.5, by + 0.5, (x, y) => { closing.push(y * w + x); });
  }
  const isClosing = new Uint8Array(closing.length ? w * h : 0);
  for (const c of closing) isClosing[c] = 1;

  // Rahmen um das gesamte Revier bestimmen
  let minX = w, minY = h, maxX = -1, maxY = -1;
  for (let y = 0; y < h; y++) {
    const row = y * w;
    for (let x = 0; x < w; x++) {
      if (owner[row + x] === id) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < 0) return { cells, prevOwners };

  // Lokales Raster mit einem Kästchen Rand rundherum. Der Rand gehört nie dem Spieler,
  // also erreicht die Flut von der Ecke aus den ganzen Rand.
  const ox = minX - 1, oy = minY - 1;
  const lw = maxX - minX + 3, lh = maxY - minY + 3;
  const seen = new Uint8Array(lw * lh);
  const blocked = (lx: number, ly: number) => {
    const gx = lx + ox, gy = ly + oy;
    if (gx < 0 || gy < 0 || gx >= w || gy >= h) return false;
    const g = gy * w + gx;
    return owner[g] === id || (closing.length > 0 && isClosing[g] === 1);
  };
  const stack = new Int32Array(lw * lh);
  let sp = 0;
  stack[sp++] = 0; seen[0] = 1;
  while (sp > 0) {
    const li = stack[--sp];
    const lx = li % lw, ly = (li - lx) / lw;
    // 4 Nachbarn
    if (lx > 0) { const n = li - 1; if (!seen[n] && !blocked(lx - 1, ly)) { seen[n] = 1; stack[sp++] = n; } }
    if (lx < lw - 1) { const n = li + 1; if (!seen[n] && !blocked(lx + 1, ly)) { seen[n] = 1; stack[sp++] = n; } }
    if (ly > 0) { const n = li - lw; if (!seen[n] && !blocked(lx, ly - 1)) { seen[n] = 1; stack[sp++] = n; } }
    if (ly < lh - 1) { const n = li + lw; if (!seen[n] && !blocked(lx, ly + 1)) { seen[n] = 1; stack[sp++] = n; } }
  }

  // Alles Innere, das die Flut nicht erreicht hat, ist eingeschlossen
  const inner = new Uint8Array(closing.length ? w * h : 0);
  for (let ly = 1; ly < lh - 1; ly++) {
    for (let lx = 1; lx < lw - 1; lx++) {
      if (seen[ly * lw + lx]) continue;
      const g = (ly + oy) * w + (lx + ox);
      if (owner[g] === id || (closing.length > 0 && isClosing[g])) continue;
      cells.push(g); prevOwners.push(owner[g]); owner[g] = id;
      if (closing.length) inner[g] = 1;
    }
  }
  // Die unsichtbare Verbindung selbst wird Revier, wo sie an eingeschlossene Fläche grenzt
  // oder selbst nirgends nach draußen führt
  const reached = (g: number) => {
    const gx = g % w, gy = (g - gx) / w;
    const lx = gx - ox, ly = gy - oy;
    return lx >= 0 && ly >= 0 && lx < lw && ly < lh && seen[ly * lw + lx] === 1;
  };
  const toCapture: number[] = [];
  for (const c of closing) {
    if (owner[c] === id) continue;
    const x = c % w;
    const nbs = [x > 0 ? c - 1 : -1, x < w - 1 ? c + 1 : -1, c >= w ? c - w : -1, c + w < w * h ? c + w : -1];
    const touchesInner = nbs.some(n => n >= 0 && inner[n] === 1);
    const touchesOutside = nbs.some(n => n < 0 || reached(n));
    if (touchesInner || !touchesOutside) toCapture.push(c);
  }
  for (const c of toCapture) if (owner[c] !== id) { cells.push(c); prevOwners.push(owner[c]); owner[c] = id; }
  return { cells, prevOwners };
}
