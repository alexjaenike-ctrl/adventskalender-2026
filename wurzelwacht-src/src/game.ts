// Spiellogik ohne Grafik: Schädlinge laufen, Pflanzen schießen, Wellen, Geld, Leben.
import { CONFIG } from "./config";
import { ENEMIES, type DmgType, type EnemyDef, type EnemyId } from "./enemies";
import { MAPS, type MapDef } from "./maps";
import { Path, type Pt } from "./path";
import { PLANTS, canUpgrade, computeStats, spentOn, type PlantDef, type PlantId, type Stats } from "./plants";
import { makeWave, type LevelDef } from "./waves";

export type TargetMode = "erster" | "letzter" | "stärkster" | "nächster";
export const TARGET_MODES: TargetMode[] = ["erster", "letzter", "stärkster", "nächster"];

export interface Enemy {
  uid: number;
  id: EnemyId;
  def: EnemyDef;
  path: number;
  d: number;
  x: number;
  y: number;
  angle: number;
  hp: number;
  maxHp: number;
  speedNow: number;
  slowT: number;
  slowMul: number;
  freezeT: number;
  stunT: number;
  dotT: number;
  dotDps: number;
  dotType: DmgType;
  revealT: number;
  summonT: number;
  hitT: number;
  alive: boolean;
}

export interface Plant {
  uid: number;
  id: PlantId;
  def: PlantDef;
  x: number;
  y: number;
  r: number;
  tiers: [number, number];
  target: TargetMode;
  cooldown: number;
  angle: number;
  stats: Stats;
  kills: number;
  damage: number;
  spent: number;
  shots: number;
  /** Zeit seit dem letzten Angriff (für die Animation) */
  fireT: number;
  hero: boolean;
}

export type ProjKind = "dorn" | "feuer" | "eis" | "spore";

export interface Projectile {
  kind: ProjKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  hits: number[];
  pierceLeft: number;
  from: Plant;
  s: Stats;
  // Bogenwurf
  sx: number;
  sy: number;
  tx: number;
  ty: number;
  t: number;
  dur: number;
}

export type GameEvent =
  | { type: "kill"; x: number; y: number; id: EnemyId; reward: number; boss: boolean }
  | { type: "leak"; amount: number; x: number; y: number }
  | { type: "waveStart"; wave: number }
  | { type: "waveEnd"; wave: number; bonus: number; income: number }
  | { type: "heroLevel"; level: number }
  | { type: "win" }
  | { type: "lose" }
  | { type: "boom"; x: number; y: number; r: number; color: string }
  | { type: "zap"; pts: Pt[] }
  | { type: "pulse"; x: number; y: number; r: number; color: string }
  | { type: "bite"; x: number; y: number }
  | { type: "snipe"; x1: number; y1: number; x2: number; y2: number; big: boolean }
  | { type: "ability"; id: string; x: number; y: number; r: number }
  | { type: "newEnemy"; id: EnemyId };

export interface MatchStats {
  kills: number;
  bossKills: number;
  leaked: number;
  seedsEarned: number;
  upgrades: number;
  tier3: number;
  placed: number;
  abilities: number;
}

export interface PlantSave { id: PlantId; x: number; y: number; tiers: [number, number]; target: TargetMode; kills: number; damage: number }

export interface MatchSave {
  level: number;
  map: string;
  wave: number;
  seeds: number;
  lives: number;
  heroXp: number;
  abilityCd: number[];
  plants: PlantSave[];
  stats: MatchStats;
}

export interface GameOptions {
  hero: PlantId;
  plantLevels: Partial<Record<PlantId, number>>;
  startSeeds?: number;
  seenEnemies?: Iterable<EnemyId>;
}

interface Spawn { t: number; id: EnemyId; path: number; hp: number }

export class Game {
  readonly map: MapDef;
  readonly paths: Path[];
  readonly W = CONFIG.world.w;
  readonly H = CONFIG.world.h;
  seeds: number;
  lives: number = CONFIG.lives;
  readonly maxLives: number = CONFIG.lives;
  wave = 0;
  waveActive = false;
  over: "" | "win" | "lose" = "";
  time = 0;
  enemies: Enemy[] = [];
  plants: Plant[] = [];
  projectiles: Projectile[] = [];
  heroXp = 0;
  heroLevel = 1;
  abilityCd: number[] = [];
  globalSlow = 1;
  stats: MatchStats = { kills: 0, bossKills: 0, leaked: 0, seedsEarned: 0, upgrades: 0, tier3: 0, placed: 0, abilities: 0 };
  readonly seen: Set<EnemyId>;
  private events: GameEvent[] = [];
  private queue: Spawn[] = [];
  private spawnClock = 0;
  private waveHp = 1;
  private uid = 1;
  private pathTurn = 0;

  constructor(readonly level: LevelDef, readonly opts: GameOptions) {
    this.map = MAPS[level.map];
    this.paths = this.map.paths.map(p => new Path(p));
    this.seeds = opts.startSeeds ?? CONFIG.startSeeds;
    this.seen = new Set(opts.seenEnemies ?? []);
    const heroDef = PLANTS[opts.hero];
    this.abilityCd = (heroDef.hero?.abilities ?? []).map(() => 0);
  }

  get heroDef(): PlantDef { return PLANTS[this.opts.hero]; }
  get hero(): Plant | undefined { return this.plants.find(p => p.hero); }
  get totalWaves(): number { return this.level.waves; }

  drainEvents(): GameEvent[] {
    const e = this.events;
    this.events = [];
    return e;
  }

  // ---------- Pflanzen setzen, verbessern, verkaufen ----------

  radiusOf(id: PlantId): number { return PLANTS[id].hero ? CONFIG.heroRadius : CONFIG.plantRadius; }

  /** "" = geht, sonst ein Grund */
  placeProblem(id: PlantId, x: number, y: number): string {
    const def = PLANTS[id];
    if (def.hero && (id !== this.opts.hero || this.hero)) return "Nur eine Hauptpflanze";
    if (!def.hero && !this.hero) return "Erst die Hauptpflanze setzen";
    if (def.cost > this.seeds) return "Zu wenig Samen";
    const r = this.radiusOf(id);
    if (x < r || y < r || x > this.W - r || y > this.H - r) return "Zu nah am Rand";
    for (const p of this.paths) if (p.distTo(x, y) < CONFIG.pathWidth / 2 + r - 3) return "Nicht auf den Weg";
    for (const c of this.map.water) if (Math.hypot(x - c.x, y - c.y) < c.r + r - 4) return "Nicht ins Wasser";
    for (const c of this.map.rocks) if (Math.hypot(x - c.x, y - c.y) < c.r + r - 2) return "Da liegt ein Stein";
    for (const p of this.plants) if (Math.hypot(x - p.x, y - p.y) < p.r + r - 4) return "Zu nah an einer Pflanze";
    return "";
  }

  place(id: PlantId, x: number, y: number, free = false): Plant | null {
    if (!free && this.placeProblem(id, x, y)) return null;
    const def = PLANTS[id];
    if (!free) this.seeds -= def.cost;
    const plant: Plant = {
      uid: this.uid++, id, def, x, y, r: this.radiusOf(id), tiers: [0, 0], target: "erster", cooldown: 0.2, angle: -Math.PI / 2,
      stats: computeStats(id, [0, 0], 1, 1), kills: 0, damage: 0, spent: def.cost, shots: 0, fireT: 9, hero: !!def.hero
    };
    this.plants.push(plant);
    this.stats.placed++;
    this.refreshStats();
    return plant;
  }

  upgradeCost(p: Plant, path: 0 | 1): number | null {
    if (p.hero || !canUpgrade(p.tiers, path)) return null;
    return p.def.paths[path][p.tiers[path]].cost;
  }

  upgrade(p: Plant, path: 0 | 1): boolean {
    const cost = this.upgradeCost(p, path);
    if (cost === null || cost > this.seeds) return false;
    this.seeds -= cost;
    p.tiers[path]++;
    p.spent += cost;
    this.stats.upgrades++;
    if (p.tiers[path] === 3) this.stats.tier3++;
    this.refreshStats();
    return true;
  }

  sellValue(p: Plant): number { return Math.floor(p.spent * CONFIG.sellRefund); }

  sell(p: Plant): boolean {
    if (p.hero) return false;
    this.seeds += this.sellValue(p);
    this.plants = this.plants.filter(q => q !== p);
    this.refreshStats();
    return true;
  }

  private levelOf(id: PlantId): number { return this.opts.plantLevels[id] ?? 1; }

  refreshStats(): void {
    for (const p of this.plants) p.stats = computeStats(p.id, p.tiers, this.heroLevel, this.levelOf(p.id));
    let gs = 1;
    const auras = this.plants.filter(p => p.stats.auraRadius > 0).map(p => ({ p, s: { ...p.stats } }));
    for (const p of this.plants) {
      gs = Math.min(gs, p.stats.globalSlow);
      let rate = 1, dmg = 1, range = 1;
      for (const a of auras) {
        if (a.p === p || Math.hypot(a.p.x - p.x, a.p.y - p.y) > a.s.auraRadius) continue;
        rate = Math.max(rate, a.s.auraRate);
        dmg = Math.max(dmg, a.s.auraDmg);
        range = Math.max(range, a.s.auraRange);
      }
      p.stats.rate *= rate;
      p.stats.dmg *= dmg;
      p.stats.bigDmg *= dmg;
      if (p.stats.range < 9000) p.stats.range *= range;
    }
    this.globalSlow = gs;
  }

  // ---------- Wellen ----------

  startWave(): boolean {
    if (this.waveActive || this.over || this.wave >= this.level.waves) return false;
    this.wave++;
    const w = makeWave(this.wave);
    this.waveHp = w.hpMul * this.level.hpMul;
    this.queue = [];
    for (const gr of w.groups) {
      for (let k = 0; k < gr.count; k++) {
        this.queue.push({ t: gr.delay + k * gr.gap, id: gr.id, path: this.pathTurn++ % this.paths.length, hp: gr.hp ?? 1 });
      }
      if (!this.seen.has(gr.id)) {
        this.seen.add(gr.id);
        this.events.push({ type: "newEnemy", id: gr.id });
      }
    }
    this.queue.sort((a, b) => a.t - b.t);
    this.spawnClock = 0;
    this.waveActive = true;
    this.events.push({ type: "waveStart", wave: this.wave });
    return true;
  }

  /** Was die nächste Welle bringt (für die Vorschau) */
  nextWavePreview(): { id: EnemyId; count: number }[] {
    if (this.wave >= this.level.waves) return [];
    const w = makeWave(this.wave + 1);
    const m = new Map<EnemyId, number>();
    for (const gr of w.groups) m.set(gr.id, (m.get(gr.id) ?? 0) + gr.count);
    return [...m].map(([id, count]) => ({ id, count }));
  }

  private spawn(id: EnemyId, path: number, d: number, hpMul: number): Enemy {
    const def = ENEMIES[id];
    const pos = this.paths[path].at(d);
    const hp = Math.max(1, def.hp * hpMul);
    const e: Enemy = {
      uid: this.uid++, id, def, path, d, x: pos.x, y: pos.y, angle: pos.angle, hp, maxHp: hp, speedNow: def.speed,
      slowT: 0, slowMul: 1, freezeT: 0, stunT: 0, dotT: 0, dotDps: 0, dotType: "feuer", revealT: 0, summonT: 0, hitT: 0, alive: true
    };
    this.enemies.push(e);
    return e;
  }

  // ---------- Ablauf ----------

  step(dt: number): void {
    if (this.over) return;
    this.time += dt;
    for (let i = 0; i < this.abilityCd.length; i++) this.abilityCd[i] = Math.max(0, this.abilityCd[i] - dt);

    if (this.waveActive) {
      this.spawnClock += dt;
      while (this.queue.length && this.queue[0].t <= this.spawnClock) {
        const s = this.queue.shift()!;
        this.spawn(s.id, s.path, 0, this.waveHp * s.hp);
      }
    }

    this.moveEnemies(dt);
    if (this.over) return;
    for (const p of this.plants) this.plantAct(p, dt);
    this.moveProjectiles(dt);
    this.enemies = this.enemies.filter(e => e.alive);

    if (this.waveActive && this.queue.length === 0 && this.enemies.length === 0) this.endWave();
  }

  private endWave(): void {
    this.waveActive = false;
    this.projectiles = [];
    const bonus = CONFIG.waveBonus(this.wave);
    const income = this.plants.reduce((s, p) => s + p.stats.income, 0);
    this.seeds += bonus + income;
    this.stats.seedsEarned += bonus + income;
    this.gainXp(CONFIG.heroWaveXp * this.wave);
    this.events.push({ type: "waveEnd", wave: this.wave, bonus, income });
    if (this.wave >= this.level.waves) {
      this.over = "win";
      this.events.push({ type: "win" });
    }
  }

  private moveEnemies(dt: number): void {
    for (const e of this.enemies) {
      if (!e.alive) continue;
      e.hitT = Math.max(0, e.hitT - dt);
      e.revealT = Math.max(0, e.revealT - dt);
      if (e.dotT > 0) {
        e.dotT -= dt;
        this.hurt(e, e.dotDps * dt, e.dotType, null, true);
        if (!e.alive) continue;
      }
      let mul = this.globalSlow;
      if (e.slowT > 0) { e.slowT -= dt; mul *= e.slowMul; }
      if (e.freezeT > 0) { e.freezeT -= dt; mul = 0; }
      if (e.stunT > 0) { e.stunT -= dt; mul = 0; }
      e.speedNow = e.def.speed * mul;
      e.d += e.speedNow * dt;
      const path = this.paths[e.path];
      if (e.d >= path.length) {
        e.alive = false;
        this.lives = Math.max(0, this.lives - e.def.leak);
        this.stats.leaked += e.def.leak;
        this.events.push({ type: "leak", amount: e.def.leak, x: e.x, y: e.y });
        if (this.lives <= 0) {
          this.over = "lose";
          this.events.push({ type: "lose" });
          return;
        }
        continue;
      }
      const pos = path.at(e.d);
      e.x = pos.x;
      e.y = pos.y;
      e.angle = pos.angle;
      if (e.def.summon) {
        e.summonT += dt;
        if (e.summonT >= e.def.summon.every) {
          e.summonT = 0;
          for (let k = 0; k < e.def.summon.count; k++) this.spawn(e.def.summon.id, e.path, Math.max(0, e.d - 10 - k * 14), this.waveHp);
        }
      }
    }
  }

  private progress(e: Enemy): number { return e.d / this.paths[e.path].length; }

  private canSee(p: Plant, e: Enemy): boolean {
    if (!e.alive) return false;
    if (e.def.camo && !p.stats.camo && e.revealT <= 0) return false;
    if (e.def.flying && !p.stats.hitsAir) return false;
    return true;
  }

  private inRange(p: Plant, e: Enemy, range = p.stats.range): boolean {
    const dx = e.x - p.x, dy = e.y - p.y, r = range + e.def.radius;
    return dx * dx + dy * dy <= r * r;
  }

  private pickTargets(p: Plant, n: number, mode: TargetMode = p.target): Enemy[] {
    const list = this.enemies.filter(e => this.canSee(p, e) && this.inRange(p, e));
    if (list.length === 0) return list;
    const score = (e: Enemy): number => {
      switch (mode) {
        case "erster": return this.progress(e);
        case "letzter": return -this.progress(e);
        case "stärkster": return (e.def.boss ? 1e6 : 0) + e.hp;
        case "nächster": return -Math.hypot(e.x - p.x, e.y - p.y);
      }
    };
    if (n === 1) {
      let best = list[0], bs = score(best);
      for (const e of list) { const s = score(e); if (s > bs) { bs = s; best = e; } }
      return [best];
    }
    return list.sort((a, b) => score(b) - score(a)).slice(0, n);
  }

  /** Wo ist der Schädling in t Sekunden? (zum Vorhalten) */
  private predict(e: Enemy, t: number): Pt {
    const pos = this.paths[e.path].at(Math.min(this.paths[e.path].length, e.d + e.speedNow * t));
    return { x: pos.x, y: pos.y };
  }

  private plantAct(p: Plant, dt: number): void {
    p.fireT += dt;
    const s = p.stats;
    if (s.rate <= 0) return;
    p.cooldown -= dt;
    if (p.cooldown > 0) return;
    const kind = p.def.attack;

    if (kind === "puls") {
      const hit = this.enemies.filter(e => e.alive && this.inRange(p, e));
      if (hit.length === 0) return;
      for (const e of hit.slice(0, s.pierce)) {
        if (s.camo) e.revealT = 3;
        this.applyEffects(e, s);
        if (s.dmg > 0) this.hurt(e, s.dmg, s.type, p, s.armorPierce);
      }
      this.events.push({ type: "pulse", x: p.x, y: p.y, r: s.range, color: "#bfe9ff" });
      this.fired(p);
      return;
    }

    const targets = this.pickTargets(p, kind === "biss" ? s.targets : 1);
    if (targets.length === 0) return;
    const t = targets[0];
    p.angle = Math.atan2(t.y - p.y, t.x - p.x);

    switch (kind) {
      case "geschoss": {
        const dist = Math.hypot(t.x - p.x, t.y - p.y);
        const aim = this.predict(t, dist / s.projSpeed);
        const base = Math.atan2(aim.y - p.y, aim.x - p.x);
        p.angle = base;
        const projKind: ProjKind = p.id === "flammenrose" ? "feuer" : p.id === "eisorchidee" ? "eis" : "dorn";
        for (let i = 0; i < s.shots; i++) {
          const a = s.ring ? base + (i * Math.PI * 2) / s.shots : base + (s.shots > 1 ? (i / (s.shots - 1) - 0.5) * s.spread : 0);
          this.projectiles.push({
            kind: projKind, x: p.x, y: p.y, vx: Math.cos(a) * s.projSpeed, vy: Math.sin(a) * s.projSpeed,
            life: (s.range + 60) / s.projSpeed, hits: [], pierceLeft: s.splash > 0 ? 1 : s.pierce, from: p, s,
            sx: 0, sy: 0, tx: 0, ty: 0, t: 0, dur: 0
          });
        }
        break;
      }
      case "bogen": {
        const dist = Math.hypot(t.x - p.x, t.y - p.y);
        const dur = Math.max(0.35, dist / s.projSpeed);
        const aim = this.predict(t, dur);
        for (let i = 0; i < s.shots; i++) {
          const off = s.shots > 1 ? (i / (s.shots - 1) - 0.5) * 2 : 0;
          const ox = Math.cos(p.angle + Math.PI / 2) * off * 26, oy = Math.sin(p.angle + Math.PI / 2) * off * 26;
          this.projectiles.push({
            kind: "spore", x: p.x, y: p.y, vx: 0, vy: 0, life: dur + 1, hits: [], pierceLeft: s.pierce, from: p, s,
            sx: p.x, sy: p.y, tx: aim.x + ox, ty: aim.y + oy, t: 0, dur
          });
        }
        break;
      }
      case "sofort": {
        this.hurt(t, s.dmg, s.type, p, s.armorPierce);
        this.applyEffects(t, s);
        this.events.push({ type: "snipe", x1: p.x, y1: p.y, x2: t.x, y2: t.y, big: s.dmg >= 20 });
        break;
      }
      case "kette": {
        const pts: Pt[] = [{ x: p.x, y: p.y }];
        const done = new Set<number>();
        let cur: Enemy | undefined = t;
        for (let k = 0; k <= s.chain && cur; k++) {
          done.add(cur.uid);
          pts.push({ x: cur.x, y: cur.y });
          const from: Enemy = cur;
          this.hurt(from, s.dmg, s.type, p, true);
          this.applyEffects(from, s);
          let next: Enemy | undefined, nd = s.chainRange;
          for (const e of this.enemies) {
            if (!e.alive || done.has(e.uid)) continue;
            const d = Math.hypot(e.x - from.x, e.y - from.y);
            if (d < nd) { nd = d; next = e; }
          }
          cur = next;
        }
        this.events.push({ type: "zap", pts });
        if (s.bigEvery > 0 && (p.shots + 1) % s.bigEvery === 0) {
          const big = this.pickTargets(p, 1, "stärkster")[0];
          if (big) {
            this.events.push({ type: "snipe", x1: big.x, y1: big.y - 120, x2: big.x, y2: big.y, big: true });
            this.events.push({ type: "boom", x: big.x, y: big.y, r: 30, color: "#d7c2ff" });
            this.hurt(big, s.bigDmg, "blitz", p, true);
          }
        }
        break;
      }
      case "biss": {
        for (const e of targets) {
          if (s.devour > 0 && !e.def.boss && e.hp <= s.devour) this.hurt(e, e.hp + 1, "biss", p, true);
          else this.hurt(e, s.dmg, s.type, p, s.armorPierce);
          this.events.push({ type: "bite", x: e.x, y: e.y });
        }
        break;
      }
      case "keine":
        return;
    }
    this.fired(p);
  }

  private fired(p: Plant): void {
    p.cooldown += 1 / p.stats.rate;
    if (p.cooldown < 0) p.cooldown = 0;
    p.shots++;
    p.fireT = 0;
  }

  private moveProjectiles(dt: number): void {
    const keep: Projectile[] = [];
    for (const pr of this.projectiles) {
      pr.life -= dt;
      if (pr.kind === "spore") {
        pr.t += dt;
        const k = Math.min(1, pr.t / pr.dur);
        pr.x = pr.sx + (pr.tx - pr.sx) * k;
        pr.y = pr.sy + (pr.ty - pr.sy) * k;
        if (k >= 1) { this.explode(pr, pr.x, pr.y); continue; }
        keep.push(pr);
        continue;
      }
      pr.x += pr.vx * dt;
      pr.y += pr.vy * dt;
      if (pr.life <= 0 || pr.x < -30 || pr.y < -30 || pr.x > this.W + 30 || pr.y > this.H + 30) continue;
      let gone = false;
      for (const e of this.enemies) {
        if (!e.alive || pr.hits.includes(e.uid)) continue;
        if (e.def.flying && !pr.s.hitsAir) continue;
        const r = e.def.radius + 4;
        const dx = e.x - pr.x, dy = e.y - pr.y;
        if (dx * dx + dy * dy > r * r) continue;
        if (pr.s.splash > 0) { this.explode(pr, pr.x, pr.y); gone = true; break; }
        pr.hits.push(e.uid);
        this.hurt(e, pr.s.dmg, pr.s.type, pr.from, pr.s.armorPierce);
        this.applyEffects(e, pr.s);
        if (--pr.pierceLeft <= 0) { gone = true; break; }
      }
      if (!gone) keep.push(pr);
    }
    this.projectiles = keep;
  }

  private explode(pr: Projectile, x: number, y: number): void {
    const s = pr.s;
    let n = 0;
    for (const e of this.enemies) {
      if (!e.alive) continue;
      const r = s.splash + e.def.radius;
      if ((e.x - x) ** 2 + (e.y - y) ** 2 > r * r) continue;
      this.hurt(e, s.dmg, s.type, pr.from, s.armorPierce);
      this.applyEffects(e, s);
      if (++n >= s.pierce) break;
    }
    const color = pr.kind === "feuer" ? "#ff8a2a" : pr.kind === "eis" ? "#bfeaff" : "#b6d96a";
    this.events.push({ type: "boom", x, y, r: s.splash, color });
  }

  private applyEffects(e: Enemy, s: Stats): void {
    if (!e.alive) return;
    const boss = !!e.def.boss;
    if (s.slow < 1) {
      e.slowMul = e.slowT > 0 ? Math.min(e.slowMul, s.slow) : s.slow;
      e.slowT = Math.max(e.slowT, s.slowSec);
    }
    if (s.freezeSec > 0) {
      if (boss) { e.slowMul = Math.min(e.slowT > 0 ? e.slowMul : 1, 0.6); e.slowT = Math.max(e.slowT, s.freezeSec); }
      else e.freezeT = Math.max(e.freezeT, s.freezeSec);
    }
    if (s.stunSec > 0) e.stunT = Math.max(e.stunT, boss ? s.stunSec * 0.3 : s.stunSec);
    if (s.dotDps > 0) {
      e.dotDps = Math.max(e.dotT > 0 ? e.dotDps : 0, s.dotDps);
      e.dotT = Math.max(e.dotT, s.dotSec);
      e.dotType = s.dotType;
    }
  }

  /** Schaden austeilen */
  hurt(e: Enemy, amount: number, type: DmgType, src: Plant | null, ignoreArmor = false): void {
    if (!e.alive || amount <= 0) return;
    let a = amount;
    if (!ignoreArmor) a *= e.def.armor?.[type] ?? 1;
    if (e.def.boss && src) a *= src.stats.bossMul;
    const dealt = Math.min(a, e.hp);
    e.hp -= a;
    e.hitT = 0.1;
    if (src) src.damage += dealt;
    if (e.hp <= 0.0001) this.kill(e, src);
  }

  private kill(e: Enemy, src: Plant | null): void {
    e.alive = false;
    this.seeds += e.def.reward;
    this.stats.seedsEarned += e.def.reward;
    this.stats.kills++;
    if (e.def.boss) this.stats.bossKills++;
    if (src) src.kills++;
    this.gainXp(e.def.boss ? CONFIG.heroBossXp : CONFIG.heroKillXp);
    this.events.push({ type: "kill", x: e.x, y: e.y, id: e.id, reward: e.def.reward, boss: !!e.def.boss });
    if (e.def.boss) this.events.push({ type: "boom", x: e.x, y: e.y, r: 50, color: "#ffd25a" });
    const split = e.def.splitInto;
    if (split) {
      for (let k = 0; k < split.count; k++) {
        const c = this.spawn(split.id, e.path, Math.max(0, e.d - k * 9), this.waveHp);
        c.slowT = e.slowT; c.slowMul = e.slowMul;
      }
    }
  }

  // ---------- Hauptpflanze ----------

  private gainXp(xp: number): void {
    if (!this.hero) return;
    this.heroXp += xp;
    const table = CONFIG.heroXp;
    let lvl = 1;
    while (lvl < table.length && this.heroXp >= table[lvl]) lvl++;
    if (lvl > this.heroLevel) {
      this.heroLevel = lvl;
      this.refreshStats();
      this.events.push({ type: "heroLevel", level: lvl });
    }
  }

  /** Fortschritt bis zur nächsten Stufe (0–1) */
  heroProgress(): number {
    const t = CONFIG.heroXp;
    if (this.heroLevel >= t.length) return 1;
    const a = t[this.heroLevel - 1], b = t[this.heroLevel];
    return Math.max(0, Math.min(1, (this.heroXp - a) / (b - a)));
  }

  abilityReady(i: number): boolean {
    const ab = this.heroDef.hero?.abilities[i];
    return !!ab && !!this.hero && this.heroLevel >= ab.level && this.abilityCd[i] <= 0 && !this.over;
  }

  useAbility(i: number): boolean {
    const h = this.hero;
    const ab = this.heroDef.hero?.abilities[i];
    if (!h || !ab || !this.abilityReady(i)) return false;
    const mul = 1 + 0.1 * (this.levelOf(h.id) - 1);
    const all = this.enemies.filter(e => e.alive);
    const near = (r: number) => all.filter(e => Math.hypot(e.x - h.x, e.y - h.y) <= r + e.def.radius);
    switch (ab.id) {
      case "feuerregen":
        for (const e of near(230)) {
          this.hurt(e, (14 + 3 * this.heroLevel) * mul, "feuer", h, true);
          this.applyEffects(e, { ...h.stats, slow: 1, freezeSec: 0, stunSec: 0, dotDps: 4 * mul, dotSec: 4, dotType: "feuer" });
        }
        this.events.push({ type: "ability", id: ab.id, x: h.x, y: h.y, r: 230 });
        break;
      case "phoenix":
        for (const e of all) {
          this.hurt(e, (e.def.boss ? 500 : 70) * mul, "feuer", null, true);
          this.applyEffects(e, { ...h.stats, slow: 1, freezeSec: 0, stunSec: 0, dotDps: 8 * mul, dotSec: 4, dotType: "feuer" });
        }
        this.events.push({ type: "ability", id: ab.id, x: this.W / 2, y: this.H / 2, r: 400 });
        break;
      case "eissturm":
        for (const e of all) {
          this.hurt(e, 6 * mul, "frost", h, true);
          if (e.def.boss) { e.slowMul = 0.4; e.slowT = Math.max(e.slowT, 4); } else e.freezeT = Math.max(e.freezeT, 3);
        }
        this.events.push({ type: "ability", id: ab.id, x: this.W / 2, y: this.H / 2, r: 400 });
        break;
      case "gletscher":
        for (const e of all) {
          if (Math.hypot(e.x - h.x, e.y - h.y) <= 260) this.hurt(e, (e.def.boss ? 450 : 120) * mul, "frost", null, true);
          if (e.alive) { e.slowMul = 0.5; e.slowT = Math.max(e.slowT, 6); }
        }
        this.events.push({ type: "ability", id: ab.id, x: h.x, y: h.y, r: 260 });
        break;
    }
    this.abilityCd[i] = ab.cooldown;
    this.stats.abilities++;
    return true;
  }

  // ---------- Speichern zwischen den Wellen ----------

  snapshot(): MatchSave | null {
    if (this.waveActive || this.over) return null;
    return {
      level: this.level.n,
      map: this.level.map,
      wave: this.wave,
      seeds: this.seeds,
      lives: this.lives,
      heroXp: this.heroXp,
      abilityCd: [...this.abilityCd],
      plants: this.plants.map(p => ({ id: p.id, x: p.x, y: p.y, tiers: [...p.tiers] as [number, number], target: p.target, kills: p.kills, damage: p.damage })),
      stats: { ...this.stats }
    };
  }

  restore(s: MatchSave): void {
    this.wave = s.wave;
    this.seeds = s.seeds;
    this.lives = s.lives;
    this.stats = { ...s.stats };
    this.plants = [];
    for (const ps of s.plants) {
      const p = this.place(ps.id, ps.x, ps.y, true);
      if (!p) continue;
      p.tiers = [...ps.tiers] as [number, number];
      p.target = ps.target;
      p.kills = ps.kills;
      p.damage = ps.damage;
      p.spent = spentOn(ps.id, p.tiers);
    }
    this.stats.placed = s.stats.placed;
    this.heroXp = 0;
    this.heroLevel = 1;
    this.gainXp(s.heroXp);
    this.events = [];
    this.abilityCd = this.abilityCd.map((_, i) => s.abilityCd[i] ?? 0);
    this.refreshStats();
  }
}
