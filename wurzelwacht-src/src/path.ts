// Weg-Geometrie: Position nach zurückgelegter Strecke, Abstand eines Punktes zum Weg.

export interface Pt { x: number; y: number }

export function segDist(px: number, py: number, ax: number, ay: number, bx: number, by: number): number {
  const dx = bx - ax, dy = by - ay;
  const len2 = dx * dx + dy * dy;
  let t = len2 > 0 ? ((px - ax) * dx + (py - ay) * dy) / len2 : 0;
  t = Math.max(0, Math.min(1, t));
  const cx = ax + dx * t - px, cy = ay + dy * t - py;
  return Math.sqrt(cx * cx + cy * cy);
}

export class Path {
  readonly cum: number[] = [0];
  readonly length: number;

  constructor(readonly pts: Pt[]) {
    let sum = 0;
    for (let i = 1; i < pts.length; i++) {
      sum += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
      this.cum.push(sum);
    }
    this.length = sum;
  }

  /** Punkt und Richtung nach der Strecke d */
  at(d: number): { x: number; y: number; angle: number } {
    const pts = this.pts;
    if (d <= 0) return { x: pts[0].x, y: pts[0].y, angle: Math.atan2(pts[1].y - pts[0].y, pts[1].x - pts[0].x) };
    let i = 1;
    while (i < pts.length - 1 && this.cum[i] < d) i++;
    const a = pts[i - 1], b = pts[i];
    const segLen = this.cum[i] - this.cum[i - 1];
    const t = segLen > 0 ? Math.min(1, (d - this.cum[i - 1]) / segLen) : 0;
    return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, angle: Math.atan2(b.y - a.y, b.x - a.x) };
  }

  distTo(x: number, y: number): number {
    let best = Infinity;
    for (let i = 1; i < this.pts.length; i++) {
      const a = this.pts[i - 1], b = this.pts[i];
      best = Math.min(best, segDist(x, y, a.x, a.y, b.x, b.y));
    }
    return best;
  }
}
