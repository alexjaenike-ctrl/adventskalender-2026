// FLÄCHEN EROBERN
// Das Revier ist ein Raster: owner[i] = Nummer des Besitzers (0 = frei).
// Kommt ein Spieler mit seiner Linie zurück, wird die Linie zu Revier. Dann "fluten" wir
// von außen alles, was NICHT ihm gehört. Was die Flut nicht erreicht, ist eingeschlossen
// und gehört ab jetzt ihm – egal, wem es vorher gehörte.

export interface CaptureResult {
  cells: number[];       // neu eroberte Kästchen (inklusive der Linie selbst)
  prevOwners: number[];  // wem sie vorher gehörten (0 = frei)
}

export function captureArea(owner: Uint8Array, w: number, h: number, id: number, trail: readonly number[]): CaptureResult {
  const cells: number[] = [];
  const prevOwners: number[] = [];
  for (const c of trail) {
    if (owner[c] !== id) { cells.push(c); prevOwners.push(owner[c]); owner[c] = id; }
  }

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
    return gx >= 0 && gy >= 0 && gx < w && gy < h && owner[gy * w + gx] === id;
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
  for (let ly = 1; ly < lh - 1; ly++) {
    for (let lx = 1; lx < lw - 1; lx++) {
      if (seen[ly * lw + lx]) continue;
      const g = (ly + oy) * w + (lx + ox);
      if (owner[g] !== id) { cells.push(g); prevOwners.push(owner[g]); owner[g] = id; }
    }
  }
  return { cells, prevOwners };
}
