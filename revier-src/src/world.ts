// DIE SPIELWELT – reine Spiellogik ohne Grafik. Dadurch kann sie automatisch getestet werden.
import { CONFIG, type BotStyle } from "./config";
import { captureArea } from "./fill";
import { traceCells } from "./trace";
import { Rng } from "./rng";
import { BotBrain } from "./bot";

// self = über eigene Linie, crash = in eine fremde Linie gelaufen, territory = ganzes Revier verloren
export type DeathCause = "self" | "crash" | "territory";

export type ItemType = "schatz" | "blitz" | "schild" | "eis";
export interface Item { id: number; type: ItemType; cell: number; x: number; y: number; value: number; born: number }

export interface Player {
  id: number;              // 1, 2, 3 … (0 heißt im Raster "frei")
  name: string;
  color: string;
  isHuman: boolean;
  style: BotStyle | null;
  x: number; y: number;    // Position in Kästchen (Kommazahlen für flüssige Bewegung)
  prevX: number; prevY: number;
  angle: number;           // Laufrichtung
  targetAngle: number;     // gewünschte Richtung (vom Finger oder vom Computer)
  speed: number;
  alive: boolean;
  respawnIn: number;       // Sekunden bis zum Neustart
  trail: number[];         // Kästchen der offenen Linie, in Reihenfolge
  trailPts: { x: number; y: number }[]; // Punkte für eine weich gezeichnete Linie
  cells: number;           // Größe des Reviers
  startCells: number;
  kills: number;
  bestCells: number;
  brain: BotBrain | null;
  glideSign: number;
  boostT: number;          // Blitz: verbleibende Sekunden
  slowT: number;           // Eis: verbleibende Sekunden
  shield: number;          // Schild: 1 = schützt einmal
  treasure: number;        // Punkte aus Schätzen
  treasures: number;       // Anzahl eingesammelter Schätze
  itemsTaken: number;      // Anzahl aller eingesammelten Extras
}

export type WorldEvent =
  | { type: "capture"; playerId: number; cells: number[]; gained: number }
  | { type: "death"; playerId: number; killerId: number; cause: DeathCause; x: number; y: number }
  | { type: "respawn"; playerId: number }
  | { type: "item"; playerId: number; item: Item }
  | { type: "shield"; playerId: number; cutId: number; x: number; y: number };

export interface PlayerSpec {
  name: string;
  color: string;
  isHuman?: boolean;
  style?: BotStyle | null;
  x: number; y: number;
  angle?: number;
  speed?: number;
  radius?: number;
}

export class World {
  readonly w: number;
  readonly h: number;
  readonly owner: Uint8Array;     // wem gehört das Kästchen? 0 = frei
  readonly trail: Uint8Array;     // wessen offene Linie liegt hier? 0 = keine
  readonly trailIdx: Int32Array;  // an welcher Stelle der Linie liegt das Kästchen?
  readonly players: Player[] = [];
  readonly rng: Rng;
  time = 0;
  readonly duration: number;
  over = false;
  overReason: "time" | DeathCause | null = null;
  overKiller = 0;
  events: WorldEvent[] = [];
  revision = 0; // steigt bei jeder Änderung des Reviers (für die Minikarte)
  readonly items: Item[] = [];
  private readonly itemsOn: boolean;
  private itemsStarted = false;
  private itemTimer = 0;
  private itemId = 0;
  private ref = { x: 0, y: 0 }; // Startpunkt des Spielers: Wertvolles liegt weit davon weg

  constructor(opts: { width?: number; height?: number; seed?: number; duration?: number; items?: boolean } = {}) {
    this.w = opts.width ?? CONFIG.map.width;
    this.h = opts.height ?? CONFIG.map.height;
    this.owner = new Uint8Array(this.w * this.h);
    this.trail = new Uint8Array(this.w * this.h);
    this.trailIdx = new Int32Array(this.w * this.h);
    this.rng = new Rng(opts.seed ?? 12345);
    this.duration = opts.duration ?? CONFIG.round.durationSec;
    this.itemsOn = opts.items ?? false;
    this.ref = { x: this.w / 2, y: this.h / 2 };
  }

  get human(): Player | undefined { return this.players.find(p => p.isHuman); }
  get timeLeft(): number { return Math.max(0, this.duration - this.time); }

  addPlayer(spec: PlayerSpec): Player {
    const isHuman = spec.isHuman ?? false;
    const p: Player = {
      id: this.players.length + 1,
      name: spec.name, color: spec.color, isHuman,
      style: spec.style ?? null,
      x: spec.x, y: spec.y, prevX: spec.x, prevY: spec.y,
      angle: spec.angle ?? -Math.PI / 2, targetAngle: spec.angle ?? -Math.PI / 2,
      speed: spec.speed ?? (isHuman ? CONFIG.player.speed : CONFIG.bots.speed),
      alive: true, respawnIn: 0,
      trail: [], trailPts: [],
      cells: 0, startCells: 0, kills: 0, bestCells: 0,
      brain: null, glideSign: 1,
      boostT: 0, slowT: 0, shield: 0, treasure: 0, treasures: 0, itemsTaken: 0,
    };
    this.players.push(p);
    if (isHuman) this.ref = { x: spec.x, y: spec.y };
    if (!isHuman && spec.style) p.brain = new BotBrain(spec.style);
    this.claimCircle(p, spec.x, spec.y, spec.radius ?? CONFIG.player.startRadius);
    p.startCells = p.cells;
    p.bestCells = p.cells;
    return p;
  }

  idx(x: number, y: number): number { return y * this.w + x; }
  inMap(x: number, y: number): boolean { return x >= 0 && y >= 0 && x < this.w && y < this.h; }

  /** Gibt dem Spieler ein rundes Start-Revier (fremdes Revier darunter wird überschrieben). */
  claimCircle(p: Player, cx: number, cy: number, r: number): void {
    const x0 = Math.floor(cx - r), x1 = Math.ceil(cx + r), y0 = Math.floor(cy - r), y1 = Math.ceil(cy + r);
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      if (!this.inMap(x, y)) continue;
      const dx = x + 0.5 - cx, dy = y + 0.5 - cy;
      if (dx * dx + dy * dy > r * r) continue;
      const i = this.idx(x, y);
      const prev = this.owner[i];
      if (prev === p.id) continue;
      if (prev) this.players[prev - 1].cells--;
      this.owner[i] = p.id;
      p.cells++;
    }
    this.revision++;
  }

  /** Ein Simulationsschritt. dt in Sekunden (das Spiel rechnet mit festen 1/60 s). */
  step(dt: number): void {
    if (this.over) return;
    this.time += dt;
    if (this.itemsOn) this.updateItems(dt);
    for (const p of this.players) {
      if (p.boostT > 0) p.boostT = Math.max(0, p.boostT - dt);
      if (p.slowT > 0) p.slowT = Math.max(0, p.slowT - dt);
      if (!p.alive) {
        if (!p.isHuman) {
          p.respawnIn -= dt;
          if (p.respawnIn <= 0) this.respawn(p);
        }
        continue;
      }
      if (p.brain) p.brain.think(this, p, dt);
      this.movePlayer(p, dt);
      if (this.over) return;
    }
    if (this.time >= this.duration) this.endRound("time", 0);
  }

  private movePlayer(p: Player, dt: number): void {
    // Sanft in die gewünschte Richtung lenken
    let diff = p.targetAngle - p.angle;
    diff = Math.atan2(Math.sin(diff), Math.cos(diff));
    const maxTurn = CONFIG.player.turnRate * dt;
    p.angle += Math.max(-maxTurn, Math.min(maxTurn, diff));
    p.angle = Math.atan2(Math.sin(p.angle), Math.cos(p.angle));

    const sp = this.speedOf(p);
    let vx = Math.cos(p.angle) * sp;
    let vy = Math.sin(p.angle) * sp;
    const R = 0.5;
    const nx = p.x + vx * dt, ny = p.y + vy * dt;
    let blockX = nx < R || nx > this.w - R;
    let blockY = ny < R || ny > this.h - R;
    // Kartenrand: an der Wand entlanggleiten statt stehen bleiben
    if (blockX && !blockY) {
      if (Math.abs(vy) > 0.05 * sp) p.glideSign = Math.sign(vy);
      vx = 0; vy = p.glideSign * sp;
    } else if (blockY && !blockX) {
      if (Math.abs(vx) > 0.05 * sp) p.glideSign = Math.sign(vx);
      vy = 0; vx = p.glideSign * sp;
    } else if (blockX && blockY) {
      // In der Ecke: aus der Ecke heraus an der Wand entlang
      vx = (p.x < this.w / 2 ? 1 : -1) * sp; vy = 0;
      blockX = false;
    }
    const tx = Math.min(this.w - R, Math.max(R, blockX ? nx : p.x + vx * dt));
    const ty = Math.min(this.h - R, Math.max(R, blockY ? ny : p.y + vy * dt));

    p.prevX = p.x; p.prevY = p.y;
    const fromX = p.x, fromY = p.y;
    p.x = tx; p.y = ty;
    traceCells(fromX, fromY, tx, ty, (cx, cy) => {
      this.enterCell(p, cx, cy);
      return p.alive && !this.over;
    });
    if (p.alive && p.trail.length > 0) {
      const last = p.trailPts[p.trailPts.length - 1];
      if (!last || Math.hypot(last.x - p.x, last.y - p.y) > 0.35) p.trailPts.push({ x: p.x, y: p.y });
    }
  }

  /** Was passiert, wenn ein Tier ein neues Kästchen betritt – hier stecken die Regeln. */
  enterCell(p: Player, cx: number, cy: number): void {
    if (!this.inMap(cx, cy)) return;
    const i = this.idx(cx, cy);
    const t = this.trail[i];
    if (t !== 0) {
      if (t === p.id) {
        // Eigene Linie berührt. Die allerletzten Kästchen zählen nicht (beim engen Wenden).
        if (p.trail.length - this.trailIdx[i] > CONFIG.player.selfGraceCells) {
          if (p.shield > 0) {
            // Schild rettet einmal: einfach weiterlaufen
            p.shield--;
            this.events.push({ type: "shield", playerId: p.id, cutId: 0, x: p.x, y: p.y });
          } else {
            this.kill(p, p, "self");
            return;
          }
        }
      } else {
        const lineOwner = this.players[t - 1];
        if (p.shield > 0) {
          // Schild rettet einmal und zerschneidet dabei die fremde Linie (der andere überlebt)
          p.shield--;
          this.clearTrail(lineOwner);
          this.events.push({ type: "shield", playerId: p.id, cutId: lineOwner.id, x: p.x, y: p.y });
        } else {
          // In eine fremde Linie gelaufen: Wer reinläuft, ist matsch!
          // Der Besitzer der Linie bekommt den Rauswurf gutgeschrieben.
          this.kill(p, lineOwner, "crash");
          return;
        }
      }
    }
    if (this.owner[i] === p.id) {
      if (p.trail.length > 0) this.capture(p);
      return;
    }
    if (this.trail[i] === p.id) return; // schon Teil der eigenen Linie (Wenden)
    if (p.trail.length === 0) p.trailPts = [{ x: p.prevX, y: p.prevY }];
    this.trail[i] = p.id;
    this.trailIdx[i] = p.trail.length;
    p.trail.push(i);
  }

  private capture(p: Player): void {
    const trailCells = p.trail;
    for (const c of trailCells) if (this.trail[c] === p.id) this.trail[c] = 0;
    const res = captureArea(this.owner, this.w, this.h, p.id, trailCells);
    for (let k = 0; k < res.cells.length; k++) {
      const prev = res.prevOwners[k];
      if (prev) this.players[prev - 1].cells--;
    }
    p.cells += res.cells.length;
    if (p.cells > p.bestCells) p.bestCells = p.cells;
    p.trail = [];
    p.trailPts = [];
    this.revision++;
    this.events.push({ type: "capture", playerId: p.id, cells: res.cells, gained: res.cells.length });
    // Eingekreiste Extras einsammeln
    for (let k = this.items.length - 1; k >= 0; k--) {
      const it = this.items[k];
      if (this.owner[it.cell] !== p.id) continue;
      this.items.splice(k, 1);
      this.applyItem(p, it);
    }
    // Wer sein ganzes Revier verloren hat, ist raus
    for (const o of this.players) {
      if (o !== p && o.alive && o.cells <= 0) {
        this.kill(o, p, "territory");
        if (this.over) return;
      }
    }
  }

  private clearTrail(p: Player): void {
    for (const c of p.trail) if (this.trail[c] === p.id) this.trail[c] = 0;
    p.trail = [];
    p.trailPts = [];
  }

  kill(victim: Player, killer: Player, cause: DeathCause): void {
    if (!victim.alive) return;
    victim.alive = false;
    this.clearTrail(victim);
    victim.boostT = victim.slowT = 0;
    victim.shield = 0;
    // Sein Revier wird frei
    if (!victim.isHuman) {
      for (let i = 0; i < this.owner.length; i++) if (this.owner[i] === victim.id) this.owner[i] = 0;
      victim.cells = 0;
      victim.respawnIn = CONFIG.bots.respawnSec;
    }
    this.revision++;
    if (killer !== victim) killer.kills++;
    this.events.push({ type: "death", playerId: victim.id, killerId: killer.id, cause, x: victim.x, y: victim.y });
    if (victim.isHuman) this.endRound(cause, killer.id);
  }

  private endRound(reason: "time" | DeathCause, killerId: number): void {
    this.over = true;
    this.overReason = reason;
    this.overKiller = killerId;
  }

  /** Gegner taucht an einem freien Platz wieder auf. */
  respawn(p: Player): void {
    const r = CONFIG.player.startRadius;
    const human = this.human;
    let best: { x: number; y: number } | null = null;
    let bestScore = -Infinity;
    for (let tries = 0; tries < 80; tries++) {
      const x = this.rng.range(r + 3, this.w - r - 3);
      const y = this.rng.range(r + 3, this.h - r - 3);
      let occupied = 0;
      for (let yy = Math.floor(y - r - 2); yy <= y + r + 2; yy++)
        for (let xx = Math.floor(x - r - 2); xx <= x + r + 2; xx++) {
          if (!this.inMap(xx, yy)) continue;
          const i = this.idx(xx, yy);
          if (this.owner[i] || this.trail[i]) occupied++;
        }
      let near = 0;
      for (const o of this.players) if (o !== p && o.alive) {
        const d = Math.hypot(o.x - x, o.y - y);
        if (d < CONFIG.bots.minSpawnDistance) near += (CONFIG.bots.minSpawnDistance - d) * (o === human ? 3 : 1);
      }
      const score = -occupied * 4 - near;
      if (score > bestScore) { bestScore = score; best = { x, y }; }
      if (occupied === 0 && near === 0) break;
    }
    const pos = best!;
    p.x = p.prevX = pos.x; p.y = p.prevY = pos.y;
    p.alive = true;
    p.trail = []; p.trailPts = [];
    p.angle = p.targetAngle = this.rng.range(-Math.PI, Math.PI);
    // Fremde Linien im Start-Revier würden sonst zu Geister-Linien – also nur freie/Revier-Kästchen nehmen.
    this.claimCircle(p, pos.x, pos.y, r);
    p.startCells = p.cells;
    // Extras unter dem neuen Start-Revier verschwinden (sonst wären sie geschenkt)
    for (let k = this.items.length - 1; k >= 0; k--) if (this.owner[this.items[k].cell]) this.items.splice(k, 1);
    p.brain?.reset();
    this.events.push({ type: "respawn", playerId: p.id });
  }

  /** Punkte eines Spielers: eroberte Fläche (ohne Start-Revier) + Bonus für Rauswürfe + Schätze. */
  score(p: Player): number {
    return Math.max(0, p.cells - p.startCells) * CONFIG.score.perCell + p.kills * CONFIG.score.killBonus + p.treasure;
  }

  speedOf(p: Player): number {
    const I = CONFIG.items;
    return p.speed * (p.boostT > 0 ? I.boostFactor : 1) * (p.slowT > 0 ? I.iceFactor : 1);
  }

  // ── Extras ───────────────────────────────────────────────
  private updateItems(dt: number): void {
    const I = CONFIG.items;
    if (!this.itemsStarted) {
      this.itemsStarted = true;
      for (let k = 0; k < I.startCount; k++) this.spawnItem();
    }
    this.itemTimer += dt;
    if (this.itemTimer >= I.respawnSec) {
      this.itemTimer = 0;
      if (this.items.length < I.maxCount) this.spawnItem();
    }
  }

  /** Legt ein Extra auf ein freies Feld. Gibt es zurück (oder null, wenn kein Platz war). */
  spawnItem(type?: ItemType, at?: { x: number; y: number }): Item | null {
    const I = CONFIG.items;
    if (!type) {
      const entries = Object.entries(I.weights) as [ItemType, number][];
      let r = this.rng.next() * entries.reduce((a, [, w]) => a + w, 0);
      type = entries[entries.length - 1][0];
      for (const [t, w] of entries) { if ((r -= w) < 0) { type = t; break; } }
    }
    const far = Math.max(...[[0, 0], [this.w, 0], [0, this.h], [this.w, this.h]].map(([x, y]) => Math.hypot(x - this.ref.x, y - this.ref.y)));
    for (let tries = 0; tries < 80; tries++) {
      const x = at ? Math.floor(at.x) : this.rng.int(2, this.w - 3);
      const y = at ? Math.floor(at.y) : this.rng.int(2, this.h - 3);
      const cell = this.idx(x, y);
      const d = Math.hypot(x + 0.5 - this.ref.x, y + 0.5 - this.ref.y) / far;
      if (!at) {
        if (this.owner[cell] || this.trail[cell]) continue;
        if (this.items.some(it => Math.abs(it.x - x) + Math.abs(it.y - y) < 4)) continue;
        if (d < I.minDist[type]) continue;
        if (this.players.some(o => o.alive && Math.hypot(o.x - x, o.y - y) < I.minDistToPlayers)) continue;
      }
      const value = type === "schatz" ? (I.treasure.find(t => d <= t.upTo) ?? I.treasure[I.treasure.length - 1]).value : 0;
      const item: Item = { id: ++this.itemId, type, cell, x: x + 0.5, y: y + 0.5, value, born: this.time };
      this.items.push(item);
      return item;
    }
    return null;
  }

  private applyItem(p: Player, it: Item): void {
    const I = CONFIG.items;
    p.itemsTaken++;
    if (it.type === "schatz") { p.treasure += it.value; p.treasures++; }
    else if (it.type === "blitz") p.boostT = I.boostSec;
    else if (it.type === "schild") p.shield = 1;
    else if (it.type === "eis") for (const o of this.players) if (o !== p && o.alive) o.slowT = I.iceSec;
    this.events.push({ type: "item", playerId: p.id, item: it });
  }

  /** Platzierung nach Reviergröße (1 = größtes Revier). */
  rankOf(p: Player): number {
    return 1 + this.players.filter(o => o !== p && o.cells > p.cells).length;
  }

  drainEvents(): WorldEvent[] { const e = this.events; this.events = []; return e; }
}
