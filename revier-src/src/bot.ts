// COMPUTERGEGNER
// Regel: Wer in eine fremde Linie läuft, ist matsch. Für die Gegner sind fremde Linien also Wände.
// Jeder Gegner macht Ausflüge: raus aus dem Revier, ein Stück zur Seite, und wieder heim.
// Ist die Linie zu lang oder wird es eng, kehrt er per Wegsuche heim – um alle Linien herum.
//   vorsichtig:     kleine Ausflüge, kehrt früh um
//   gierig:         große Bögen
//   angriffslustig: läuft auf fremdes Revier zu und schneidet anderen den Weg ab,
//                   damit sie in seine Linie laufen
import { BOT_STYLES, CONFIG, type BotStyle } from "./config";
import type { Player, World } from "./world";

type Mode = "home" | "out" | "return" | "cutoff";
interface Pt { x: number; y: number }

export class BotBrain {
  readonly style: BotStyle;
  mode: Mode = "home";
  private waypoints: Pt[] = [];
  private target: Pt | null = null;
  private thinkTimer = 0;
  private cutoffTime = 0;
  private cooldown = 0;

  constructor(style: BotStyle) { this.style = style; }

  reset(): void { this.mode = "home"; this.waypoints = []; this.target = null; this.thinkTimer = 0; this.cutoffTime = 0; this.cooldown = 0; }

  think(world: World, p: Player, dt: number): void {
    const s = BOT_STYLES[this.style];
    const onHome = world.owner[world.idx(Math.floor(p.x), Math.floor(p.y))] === p.id;
    this.cooldown -= dt;

    // Daheim und ohne Linie: neuen Ausflug planen
    if (onHome && p.trail.length === 0 && this.mode !== "out") this.plan(world, p);

    this.thinkTimer -= dt;
    if (this.thinkTimer <= 0) {
      this.thinkTimer = 0.1;
      if (p.trail.length > 0 && this.mode !== "return" && this.mode !== "cutoff") {
        if (p.trail.length > s.maxTrail || this.foreignTrailNear(world, p, s.dangerRadius)) this.mode = "return";
      }
      // Angriffslustig: einem anderen Tier vor die Nase laufen
      if (s.huntRadius > 0 && this.mode !== "return" && this.cooldown <= 0 && p.trail.length < s.maxTrail * 0.6) {
        const victim = this.findVictim(world, p, s.huntRadius);
        if (victim) {
          this.mode = "cutoff";
          this.cutoffTime = 1.4;
          this.cooldown = 4;
          this.target = { x: victim.x + Math.cos(victim.angle) * 3.5, y: victim.y + Math.sin(victim.angle) * 3.5 };
        }
      }
      if (this.mode === "cutoff") {
        this.cutoffTime -= 0.1;
        if (this.cutoffTime <= 0) this.mode = p.trail.length > 0 ? "return" : "home";
      }
      if (this.mode === "return") {
        const t = this.pathTo(world, p, i => world.owner[i] === p.id);
        this.target = t;
        if (!t) this.target = null; // eingesperrt: einfach sicher weiterlaufen und hoffen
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

    const desired = this.target ? Math.atan2(this.target.y - p.y, this.target.x - p.x) : p.angle;
    const safe = this.safeAngle(world, p, desired);
    if (safe === null) {
      // Alles voraus ist gefährlich: Heimweg neu suchen
      if (this.mode === "out" || this.mode === "cutoff") this.mode = "return";
      p.targetAngle = desired;
    } else p.targetAngle = safe;
  }

  private plan(world: World, p: Player): void {
    const s = BOT_STYLES[this.style];
    const rng = world.rng;
    // Mittelpunkt des eigenen Reviers – grob von ihm weg nach außen laufen
    let sx = 0, sy = 0, n = 0;
    for (let i = 0; i < world.owner.length; i++) if (world.owner[i] === p.id) { sx += i % world.w; sy += Math.floor(i / world.w); n++; }
    const mx = n ? sx / n + 0.5 : p.x, my = n ? sy / n + 0.5 : p.y;
    let dir = Math.hypot(p.x - mx, p.y - my) > 0.8 ? Math.atan2(p.y - my, p.x - mx) : rng.range(-Math.PI, Math.PI);
    dir += rng.range(-0.7, 0.7);
    // Angriffslustige laufen oft auf ein anderes Tier zu, um ihm Revier abzunehmen
    if (this.style === "angriffslustig" && rng.next() < 0.6) {
      let best: Player | null = null, bestD = Infinity;
      for (const o of world.players) {
        if (o === p || !o.alive) continue;
        const d = Math.hypot(o.x - p.x, o.y - p.y) * (o.isHuman ? 0.7 : 1);
        if (d < bestD) { bestD = d; best = o; }
      }
      if (best && bestD < 30) dir = Math.atan2(best.y - p.y, best.x - p.x) + rng.range(-0.4, 0.4);
    }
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

  /** Liegt eine fremde Linie gefährlich nah vor dem Kopf? */
  private foreignTrailNear(world: World, p: Player, radius: number): boolean {
    const r = Math.ceil(radius);
    const cx = Math.floor(p.x), cy = Math.floor(p.y);
    for (let y = cy - r; y <= cy + r; y++) for (let x = cx - r; x <= cx + r; x++) {
      if (!world.inMap(x, y)) continue;
      const t = world.trail[world.idx(x, y)];
      if (t !== 0 && t !== p.id && Math.hypot(x + 0.5 - p.x, y + 0.5 - p.y) <= radius) return true;
    }
    return false;
  }

  /** Ein anderes Tier mit offener Linie in der Nähe, dem man den Weg abschneiden kann. */
  private findVictim(world: World, p: Player, radius: number): Player | null {
    let best: Player | null = null, bestD = Infinity;
    for (const o of world.players) {
      if (o === p || !o.alive || o.trail.length < 3) continue;
      const d = Math.hypot(o.x - p.x, o.y - p.y) * (o.isHuman ? 0.8 : 1);
      if (d < radius && d < bestD) { bestD = d; best = o; }
    }
    return best;
  }

  private blocked: Uint8Array | null = null;
  private prev: Int32Array | null = null;
  private queue: Int32Array | null = null;

  /**
   * Wegsuche (Breitensuche im Raster) zum nächsten Zielkästchen, ohne eine Linie zu berühren.
   * Zuerst mit einem Kästchen Sicherheitsabstand, notfalls ohne. Liefert einen Punkt
   * ein Stück voraus auf dem Weg, damit das Tier weich lenkt.
   */
  private pathTo(world: World, p: Player, goal: (i: number) => boolean): Pt | null {
    return this.bfs(world, p, goal, true) ?? this.bfs(world, p, goal, false);
  }

  private bfs(world: World, p: Player, goal: (i: number) => boolean, keepDistance: boolean): Pt | null {
    const w = world.w, h = world.h, n = w * h;
    if (!this.blocked || this.blocked.length !== n) {
      this.blocked = new Uint8Array(n); this.prev = new Int32Array(n); this.queue = new Int32Array(n);
    }
    const blocked = this.blocked, prev = this.prev!, queue = this.queue!;
    blocked.fill(0); prev.fill(-1);
    const block = (c: number) => {
      blocked[c] = 1;
      if (!keepDistance) return;
      const x = c % w, y = (c - x) / w;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const xx = x + dx, yy = y + dy;
        if (xx >= 0 && yy >= 0 && xx < w && yy < h) blocked[yy * w + xx] = 1;
      }
    };
    // Eigene Linie (ohne die letzten paar Kästchen) und alle fremden Linien sind Wände
    const grace = CONFIG.player.selfGraceCells + 1;
    for (let k = 0; k < p.trail.length - grace; k++) block(p.trail[k]);
    for (const o of world.players) if (o !== p && o.alive) for (const c of o.trail) block(c);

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
        if (blocked[m] && !(goal(m) && world.trail[m] === 0)) continue;
        prev[m] = c; queue[tail++] = m;
      }
    }
    if (found < 0) return null;
    const path: number[] = [];
    for (let c = found; c !== start; c = prev[c]) path.push(c);
    path.reverse();
    const pick = path[Math.min(1, path.length - 1)];
    return { x: (pick % w) + 0.5, y: Math.floor(pick / w) + 0.5 };
  }

  /**
   * Prüft Richtungen rund um die Wunschrichtung. Für jede wird der echte Bogen, den das Tier
   * beim Lenken läuft, ein kurzes Stück vorausberechnet. Gewählt wird die erste Richtung,
   * deren Bogen in keine Linie führt.
   */
  private safeAngle(world: World, p: Player, desired: number): number | null {
    const offsets = [0, 0.4, -0.4, 0.8, -0.8, 1.2, -1.2, 1.7, -1.7, 2.3, -2.3, Math.PI];
    for (const off of offsets) {
      const a = desired + off;
      if (this.arcSafe(world, p, a)) return a;
    }
    return null;
  }

  private arcSafe(world: World, p: Player, target: number): boolean {
    const dt = 1 / 30, steps = 16; // gut eine halbe Sekunde voraus
    let x = p.x, y = p.y, ang = p.angle;
    const maxTurn = CONFIG.player.turnRate * dt;
    const startCell = world.idx(Math.floor(x), Math.floor(y));
    const sp = world.speedOf(p);
    for (let k = 0; k < steps; k++) {
      const diff = Math.atan2(Math.sin(target - ang), Math.cos(target - ang));
      ang += Math.max(-maxTurn, Math.min(maxTurn, diff));
      x = Math.min(world.w - 0.5, Math.max(0.5, x + Math.cos(ang) * sp * dt));
      y = Math.min(world.h - 0.5, Math.max(0.5, y + Math.sin(ang) * sp * dt));
      const i = world.idx(Math.floor(x), Math.floor(y));
      if (i === startCell) continue;
      // Wer schon heim ins eigene Revier kommt, ist sicher
      if (world.owner[i] === p.id && world.trail[i] === 0) return true;
      const t = world.trail[i];
      if (t === 0) continue;
      if (t !== p.id) return false;
      if (p.trail.length - world.trailIdx[i] > CONFIG.player.selfGraceCells) return false;
    }
    return true;
  }
}
