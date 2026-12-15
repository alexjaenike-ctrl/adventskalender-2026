// COMPUTERGEGNER
// Jeder Gegner macht kleine Ausflüge: raus aus dem Revier, ein Stück zur Seite, und wieder heim.
// Wird es gefährlich (anderes Tier nah an seiner Linie) oder die Linie zu lang, kehrt er um.
// Je nach Persönlichkeit sind die Ausflüge klein (vorsichtig) oder groß (gierig),
// und manche jagen fremde Linien (angriffslustig).
import { BOT_STYLES, CONFIG, type BotStyle } from "./config";
import type { Player, World } from "./world";

type Mode = "home" | "out" | "return" | "hunt";
interface Pt { x: number; y: number }

export class BotBrain {
  readonly style: BotStyle;
  mode: Mode = "home";
  private waypoints: Pt[] = [];
  private target: Pt | null = null;
  private thinkTimer = 0;
  private huntCell = -1;

  constructor(style: BotStyle) { this.style = style; }

  reset(): void { this.mode = "home"; this.waypoints = []; this.target = null; this.thinkTimer = 0; this.huntCell = -1; }

  think(world: World, p: Player, dt: number): void {
    const s = BOT_STYLES[this.style];
    const cx = Math.floor(p.x), cy = Math.floor(p.y);
    const onHome = world.owner[world.idx(cx, cy)] === p.id;

    // Daheim und ohne Linie: neuen Ausflug planen
    if (onHome && p.trail.length === 0 && (this.mode === "return" || this.mode === "home" || this.mode === "hunt")) {
      this.plan(world, p);
    }

    this.thinkTimer -= dt;
    if (this.thinkTimer <= 0) {
      this.thinkTimer = 0.1;
      if (p.trail.length > 0) {
        if (this.mode !== "return" && (p.trail.length > s.maxTrail || this.inDanger(world, p, s.dangerRadius))) {
          this.mode = "return";
        }
        if (this.mode === "return") this.target = this.pathTo(world, p, i => world.owner[i] === p.id);
      }
      // Fremde Linie in Reichweite? Angreifen!
      if (s.huntRadius > 0 && this.mode !== "return" && p.trail.length < s.maxTrail / 2) {
        const c = this.findEnemyTrail(world, p, s.huntRadius);
        if (c >= 0) { this.mode = "hunt"; this.huntCell = c; }
      }
      if (this.mode === "hunt") {
        if (this.huntCell < 0 || world.trail[this.huntCell] === 0 || world.trail[this.huntCell] === p.id) {
          this.mode = p.trail.length > 0 ? "return" : "home";
          this.huntCell = -1;
          if (this.mode === "return") this.target = this.pathTo(world, p, i => world.owner[i] === p.id);
        } else {
          const hc = this.huntCell;
          this.target = this.pathTo(world, p, i => i === hc);
        }
      }
    }

    // Wegpunkte abarbeiten
    if (this.mode === "out") {
      const wp = this.waypoints[0];
      if (!wp) { this.mode = "return"; this.target = this.pathTo(world, p, i => world.owner[i] === p.id); }
      else {
        this.target = wp;
        if (Math.hypot(wp.x - p.x, wp.y - p.y) < 0.8) this.waypoints.shift();
      }
    }

    if (this.target) {
      const desired = Math.atan2(this.target.y - p.y, this.target.x - p.x);
      p.targetAngle = this.avoidOwnTrail(world, p, desired);
    }
  }

  private plan(world: World, p: Player): void {
    const s = BOT_STYLES[this.style];
    const rng = world.rng;
    // Mittelpunkt des Reviers – wir laufen grob von ihm weg nach außen
    let sx = 0, sy = 0, n = 0;
    for (let i = 0; i < world.owner.length; i++) if (world.owner[i] === p.id) { sx += i % world.w; sy += Math.floor(i / world.w); n++; }
    const mx = n ? sx / n + 0.5 : p.x, my = n ? sy / n + 0.5 : p.y;
    let dir = Math.hypot(p.x - mx, p.y - my) > 0.8 ? Math.atan2(p.y - my, p.x - mx) : rng.range(-Math.PI, Math.PI);
    dir += rng.range(-0.7, 0.7);
    // Von der Wand weg drehen, wenn sie zu nah ist
    const margin = 4;
    const lookX = p.x + Math.cos(dir) * 8, lookY = p.y + Math.sin(dir) * 8;
    if (lookX < margin || lookX > world.w - margin || lookY < margin || lookY > world.h - margin) {
      dir = Math.atan2(world.h / 2 - p.y, world.w / 2 - p.x) + rng.range(-0.6, 0.6);
    }
    const ux = Math.cos(dir), uy = Math.sin(dir);
    // Bis zum Rand des eigenen Reviers laufen
    let ex = p.x, ey = p.y;
    for (let k = 0; k < 40; k++) {
      const tx = Math.floor(ex), ty = Math.floor(ey);
      if (!world.inMap(tx, ty) || world.owner[world.idx(tx, ty)] !== p.id) break;
      ex += ux; ey += uy;
    }
    const L1 = rng.range(s.outMin, s.outMax);
    const L2 = rng.range(s.sideMin, s.sideMax) * (rng.next() < 0.5 ? -1 : 1);
    const clamp = (q: Pt): Pt => ({ x: Math.min(world.w - 1.5, Math.max(1.5, q.x)), y: Math.min(world.h - 1.5, Math.max(1.5, q.y)) });
    const A = clamp({ x: ex + ux * L1, y: ey + uy * L1 });
    const B = clamp({ x: A.x - uy * L2, y: A.y + ux * L2 });
    const C = clamp({ x: B.x - ux * L1 * 0.5, y: B.y - uy * L1 * 0.5 });
    this.waypoints = [A, B, C];
    this.mode = "out";
    this.target = A;
  }

  private inDanger(world: World, p: Player, radius: number): boolean {
    for (const o of world.players) {
      if (o === p || !o.alive) continue;
      if (Math.hypot(o.x - p.x, o.y - p.y) < radius) return true;
      for (let k = 0; k < p.trail.length; k += 3) {
        const c = p.trail[k];
        const tx = (c % world.w) + 0.5, ty = Math.floor(c / world.w) + 0.5;
        if (Math.hypot(o.x - tx, o.y - ty) < radius * 0.8) return true;
      }
    }
    return false;
  }

  private blocked: Uint8Array | null = null;
  private prev: Int32Array | null = null;
  private queue: Int32Array | null = null;

  /**
   * Wegsuche (Breitensuche im Raster) zum nächsten Zielkästchen, ohne die eigene Linie zu berühren.
   * Zuerst mit einem Kästchen Sicherheitsabstand zur Linie, notfalls ohne. Liefert einen Punkt
   * ein Stück voraus auf dem Weg, damit das Tier weich lenkt.
   */
  private pathTo(world: World, p: Player, goal: (i: number) => boolean): Pt | null {
    return this.bfs(world, p, goal, true) ?? this.bfs(world, p, goal, false) ?? this.target;
  }

  private bfs(world: World, p: Player, goal: (i: number) => boolean, keepDistance: boolean): Pt | null {
    const w = world.w, h = world.h, n = w * h;
    if (!this.blocked || this.blocked.length !== n) {
      this.blocked = new Uint8Array(n); this.prev = new Int32Array(n); this.queue = new Int32Array(n);
    }
    const blocked = this.blocked, prev = this.prev!, queue = this.queue!;
    blocked.fill(0); prev.fill(-1);
    const grace = CONFIG.player.selfGraceCells + 1;
    const len = p.trail.length;
    for (let k = 0; k < len - grace; k++) {
      const c = p.trail[k];
      blocked[c] = 1;
      if (keepDistance) {
        const x = c % w, y = (c - x) / w;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
          const xx = x + dx, yy = y + dy;
          if (xx >= 0 && yy >= 0 && xx < w && yy < h) blocked[yy * w + xx] = 1;
        }
      }
    }
    const start = world.idx(Math.floor(p.x), Math.floor(p.y));
    blocked[start] = 0;
    let head = 0, tail = 0;
    queue[tail++] = start; prev[start] = start;
    let found = -1;
    while (head < tail) {
      const c = queue[head++];
      if (c !== start && goal(c)) { found = c; break; }
      const x = c % w;
      const nb = [x > 0 ? c - 1 : -1, x < w - 1 ? c + 1 : -1, c - w, c + w];
      for (const m of nb) {
        if (m < 0 || m >= n || prev[m] !== -1) continue;
        if (blocked[m] && !(goal(m) && world.trail[m] !== p.id)) continue;
        prev[m] = c; queue[tail++] = m;
      }
    }
    if (found < 0) return null;
    // Weg zurückverfolgen und einen Punkt 2 Kästchen voraus wählen
    const path: number[] = [];
    for (let c = found; c !== start; c = prev[c]) path.push(c);
    path.reverse();
    const pick = path[Math.min(1, path.length - 1)];
    return { x: (pick % w) + 0.5, y: Math.floor(pick / w) + 0.5 };
  }

  private findEnemyTrail(world: World, p: Player, radius: number): number {
    const r = Math.ceil(radius);
    const cx = Math.floor(p.x), cy = Math.floor(p.y);
    let best = -1, bestD = Infinity;
    for (let y = cy - r; y <= cy + r; y++) for (let x = cx - r; x <= cx + r; x++) {
      if (!world.inMap(x, y)) continue;
      const i = world.idx(x, y);
      const t = world.trail[i];
      if (t === 0 || t === p.id) continue;
      const d = Math.hypot(x + 0.5 - p.x, y + 0.5 - p.y);
      if (d <= radius && d < bestD) { bestD = d; best = i; }
    }
    return best;
  }

  /** Prüft ein paar Richtungen und wählt die erste, die nicht in die eigene Linie führt. */
  private avoidOwnTrail(world: World, p: Player, desired: number): number {
    const offsets = [0, 0.45, -0.45, 0.9, -0.9, 1.4, -1.4];
    for (const off of offsets) {
      const a = desired + off;
      let safe = true;
      for (const d of [0.7, 1.4, 2.1]) {
        const x = Math.floor(p.x + Math.cos(a) * d), y = Math.floor(p.y + Math.sin(a) * d);
        if (!world.inMap(x, y)) continue;
        const i = world.idx(x, y);
        if (world.trail[i] === p.id && p.trail.length - world.trailIdx[i] > CONFIG.player.selfGraceCells) { safe = false; break; }
      }
      if (safe) return a;
    }
    return desired;
  }
}
