// Alles, was dauerhaft gespeichert wird: Pflanzenstufen, Karten, Blütenstaub, Samentüten,
// Gärtnerstufe, Sterne, Erfolge und der Zwischenstand einer laufenden Partie.
import { CARDS_FOR_LEVEL, CONFIG, PACKS, RARITY, dustForLevel, gardenerXpFor, type PackKind, type Rarity } from "./config";
import type { EnemyId } from "./enemies";
import type { MatchSave, MatchStats } from "./game";
import { MAP_ORDER, type MapId } from "./maps";
import { PLANTS, PLANT_ORDER, type PlantId } from "./plants";
import { LEVELS, starsFor, type LevelDef } from "./waves";

const KEY = "wurzelwacht.v1";

export interface PlantProgress { level: number; cards: number }

export interface Totals {
  games: number;
  wins: number;
  kills: number;
  bossKills: number;
  waves: number;
  packs: number;
  upgrades: number;
  tier3: number;
  placed: number;
  perfect: number;
  abilities: number;
  bestHeroLevel: number;
  bestMatchSeeds: number;
  dustEarned: number;
}

export interface Save {
  v: 1;
  dust: number;
  xp: number;
  gLevel: number;
  plants: Record<PlantId, PlantProgress>;
  hero: PlantId;
  stars: Record<number, number>;
  unlocked: number;
  endless: Partial<Record<MapId, number>>;
  packs: Record<PackKind, number>;
  ach: string[];
  seen: EnemyId[];
  totals: Totals;
  gift: string;
  resume: MatchSave | null;
  settings: { auto: boolean };
}

function fresh(): Save {
  const plants = {} as Record<PlantId, PlantProgress>;
  for (const id of PLANT_ORDER) plants[id] = { level: 0, cards: 0 };
  plants.flammenrose.level = 1;
  plants.dornenbusch.level = 1;
  plants.sporenpilz.level = 1;
  return {
    v: 1, dust: 0, xp: 0, gLevel: 1, plants, hero: "flammenrose", stars: {}, unlocked: 1, endless: {},
    packs: { normal: 0, gold: 0 }, ach: [], seen: [],
    totals: {
      games: 0, wins: 0, kills: 0, bossKills: 0, waves: 0, packs: 0, upgrades: 0, tier3: 0, placed: 0, perfect: 0,
      abilities: 0, bestHeroLevel: 0, bestMatchSeeds: 0, dustEarned: 0
    },
    gift: "", resume: null, settings: { auto: false }
  };
}

let cache: Save | null = null;

function storage(): Storage | null {
  try { return typeof localStorage !== "undefined" ? localStorage : null; } catch { return null; }
}

export function load(): Save {
  if (cache) return cache;
  const base = fresh();
  try {
    const raw = storage()?.getItem(KEY);
    if (raw) {
      const s = JSON.parse(raw) as Partial<Save>;
      cache = {
        ...base, ...s,
        plants: { ...base.plants, ...(s.plants ?? {}) },
        totals: { ...base.totals, ...(s.totals ?? {}) },
        packs: { ...base.packs, ...(s.packs ?? {}) },
        settings: { ...base.settings, ...(s.settings ?? {}) },
        v: 1
      };
      return cache;
    }
  } catch { /* kaputter Speicher: neu anfangen */ }
  cache = base;
  return cache;
}

export function persist(): void {
  try { storage()?.setItem(KEY, JSON.stringify(load())); } catch { /* voll oder gesperrt */ }
}

export function _resetForTests(): void { cache = null; try { storage()?.removeItem(KEY); } catch { /* egal */ } }

export const todayKey = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

// ---------- Pflanzen ----------

export function plantLevels(): Partial<Record<PlantId, number>> {
  const s = load();
  const out: Partial<Record<PlantId, number>> = {};
  for (const id of PLANT_ORDER) out[id] = s.plants[id].level;
  return out;
}

export function isUnlocked(id: PlantId): boolean { return load().plants[id].level > 0; }

export function cardsNeeded(id: PlantId): number {
  const lvl = load().plants[id].level;
  if (lvl <= 0 || lvl >= CONFIG.maxPlantLevel) return 0;
  return Math.max(1, Math.ceil(CARDS_FOR_LEVEL[lvl] * RARITY[PLANTS[id].rarity].cardFactor));
}

export function dustNeeded(id: PlantId): number {
  const lvl = load().plants[id].level;
  return lvl <= 0 || lvl >= CONFIG.maxPlantLevel ? 0 : dustForLevel(lvl);
}

export function canLevelUp(id: PlantId): boolean {
  const s = load(), p = s.plants[id];
  return p.level > 0 && p.level < CONFIG.maxPlantLevel && p.cards >= cardsNeeded(id) && s.dust >= dustNeeded(id);
}

export function levelUp(id: PlantId): boolean {
  if (!canLevelUp(id)) return false;
  const s = load(), p = s.plants[id];
  s.dust -= dustNeeded(id);
  p.cards -= cardsNeeded(id);
  p.level++;
  checkAchievements();
  persist();
  return true;
}

export function setHero(id: PlantId): boolean {
  if (!PLANTS[id].hero || !isUnlocked(id)) return false;
  load().hero = id;
  persist();
  return true;
}

/** Karten hinzufügen; die erste Karte schaltet die Pflanze frei */
function addCards(id: PlantId, n: number): boolean {
  const p = load().plants[id];
  if (p.level === 0) {
    p.level = 1;
    p.cards += n - 1;
    return true;
  }
  p.cards += n;
  return false;
}

// ---------- Samentüten ----------

export interface CardDraw { id: PlantId; count: number; rarity: Rarity; isNew: boolean }

const GOLD_WEIGHTS: Record<Rarity, number> = { gewoehnlich: 38, selten: 38, episch: 18, legendaer: 6 };

function rollRarity(r: () => number, gold: boolean, atLeastEpic: boolean): Rarity {
  const order: Rarity[] = ["gewoehnlich", "selten", "episch", "legendaer"];
  const pool = order.filter(x => !atLeastEpic || RARITY[x].order >= 2);
  const w = (x: Rarity) => (gold ? GOLD_WEIGHTS[x] : RARITY[x].weight);
  let t = r() * pool.reduce((s, x) => s + w(x), 0);
  for (const x of pool) { t -= w(x); if (t <= 0) return x; }
  return pool[0];
}

export function rollPack(kind: PackKind, r: () => number = Math.random): CardDraw[] {
  const out: CardDraw[] = [];
  const n = PACKS[kind].cards;
  for (let i = 0; i < n; i++) {
    const rarity = rollRarity(r, kind === "gold", kind === "gold" && i === n - 1);
    const ids = PLANT_ORDER.filter(id => PLANTS[id].rarity === rarity);
    const id = ids[Math.floor(r() * ids.length)];
    const count = rarity === "gewoehnlich" ? 2 + Math.floor(r() * 3) : rarity === "selten" ? 1 + Math.floor(r() * 2) : 1;
    const same = out.find(c => c.id === id);
    if (same) same.count += count;
    else out.push({ id, count, rarity, isNew: false });
  }
  return out.sort((a, b) => RARITY[a.rarity].order - RARITY[b.rarity].order);
}

export function openPack(kind: PackKind, r: () => number = Math.random): CardDraw[] | null {
  const s = load();
  if (s.packs[kind] <= 0) return null;
  s.packs[kind]--;
  const cards = rollPack(kind, r);
  for (const c of cards) c.isNew = addCards(c.id, c.count);
  s.totals.packs++;
  checkAchievements();
  persist();
  return cards;
}

export function buyPack(kind: PackKind): boolean {
  const s = load();
  if (s.dust < PACKS[kind].price) return false;
  s.dust -= PACKS[kind].price;
  s.packs[kind]++;
  persist();
  return true;
}

export function giftAvailable(today = todayKey()): boolean { return load().gift !== today; }

export function claimGift(today = todayKey()): boolean {
  const s = load();
  if (s.gift === today) return false;
  s.gift = today;
  s.packs.normal++;
  s.dust += 50;
  persist();
  return true;
}

// ---------- Gärtnerstufe ----------

export function gardener(xp = load().xp): { level: number; into: number; need: number } {
  let level = 1, rest = xp;
  while (rest >= gardenerXpFor(level)) { rest -= gardenerXpFor(level); level++; }
  return { level, into: rest, need: gardenerXpFor(level) };
}

export function startSeeds(): number {
  return CONFIG.startSeeds + Math.min(150, (gardener().level - 1) * 5);
}

// ---------- Level ----------

/** Pflanze, die man beim ersten Schaffen eines Levels sicher bekommt */
export const LEVEL_PLANT: Record<number, PlantId> = { 2: "frostlilie", 4: "bambus", 6: "nektarbluete", 9: "blitzdistel", 12: "schnappkraut" };

export function totalStars(): number { return Object.values(load().stars).reduce((a, b) => a + b, 0); }

export function endlessUnlocked(map: MapId): boolean {
  const last = Math.max(...LEVELS.filter(l => l.map === map).map(l => l.n));
  return (load().stars[last] ?? 0) > 0;
}

export function levelReward(n: number): { dust: number; pack: PackKind; plant?: PlantId } {
  return { dust: 120 + 30 * n, pack: n % 4 === 0 ? "gold" : "normal", plant: LEVEL_PLANT[n] };
}

export interface MatchResult {
  level: LevelDef;
  won: boolean;
  wave: number;
  lives: number;
  maxLives: number;
  heroLevel: number;
  stats: MatchStats;
  seen: EnemyId[];
}

export interface Summary {
  stars: number;
  prevStars: number;
  firstClear: boolean;
  dust: number;
  xp: number;
  packs: Partial<Record<PackKind, number>>;
  plant?: PlantId;
  plantWasNew: boolean;
  gLevelBefore: number;
  gLevelAfter: number;
  achievements: Achievement[];
  unlockedNext: boolean;
  endlessRecord: boolean;
}

export function finishMatch(r: MatchResult): Summary {
  const s = load();
  const t = s.totals;
  const before = gardener().level;
  const achBefore = new Set(s.ach);
  const out: Summary = {
    stars: 0, prevStars: 0, firstClear: false, dust: 0, xp: 0, packs: {}, plantWasNew: false,
    gLevelBefore: before, gLevelAfter: before, achievements: [], unlockedNext: false, endlessRecord: false
  };

  t.games++;
  t.kills += r.stats.kills;
  t.bossKills += r.stats.bossKills;
  t.waves += r.won ? r.wave : Math.max(0, r.wave - 1);
  t.upgrades += r.stats.upgrades;
  t.tier3 += r.stats.tier3;
  t.placed += r.stats.placed;
  t.abilities += r.stats.abilities;
  t.bestHeroLevel = Math.max(t.bestHeroLevel, r.heroLevel);
  t.bestMatchSeeds = Math.max(t.bestMatchSeeds, r.stats.seedsEarned);
  for (const id of r.seen) if (!s.seen.includes(id)) s.seen.push(id);
  const survived = r.won ? r.wave : Math.max(0, r.wave - 1);

  if (r.level.n === 0) {
    // Endlos
    const best = s.endless[r.level.map] ?? 0;
    if (survived > best) { s.endless[r.level.map] = survived; out.endlessRecord = survived > 0; }
    out.dust = 8 * survived;
    out.xp = 10 * survived;
  } else if (r.won) {
    t.wins++;
    const n = r.level.n;
    out.stars = starsFor(true, r.lives, r.maxLives);
    out.prevStars = s.stars[n] ?? 0;
    if (out.stars === 3) t.perfect++;
    out.firstClear = out.prevStars === 0;
    s.stars[n] = Math.max(out.prevStars, out.stars);
    const newStars = Math.max(0, out.stars - out.prevStars);
    if (out.firstClear) {
      const rw = levelReward(n);
      out.dust = rw.dust;
      out.packs[rw.pack] = 1;
      s.packs[rw.pack]++;
      if (rw.plant) {
        out.plant = rw.plant;
        const locked = s.plants[rw.plant].level === 0;
        out.plantWasNew = addCards(rw.plant, locked ? 1 : 5);
      }
    } else {
      out.dust = 30 + 8 * n;
    }
    out.dust += newStars * 40;
    out.xp = 60 + 12 * n + 8 * r.wave;
    if (n < LEVELS.length && s.unlocked <= n) { s.unlocked = n + 1; out.unlockedNext = true; }
  } else {
    out.dust = 5 * survived;
    out.xp = 8 * survived;
  }

  s.dust += out.dust;
  t.dustEarned += out.dust;
  s.xp += out.xp;
  const after = gardener().level;
  out.gLevelAfter = after;
  for (let l = before + 1; l <= after; l++) {
    const gold = l % 5 === 0;
    const kind: PackKind = gold ? "gold" : "normal";
    s.packs[kind]++;
    out.packs[kind] = (out.packs[kind] ?? 0) + 1;
    if (gold) { s.dust += 300; out.dust += 300; }
  }
  s.gLevel = after;
  s.resume = null;
  checkAchievements();
  out.achievements = ACHIEVEMENTS.filter(a => s.ach.includes(a.id) && !achBefore.has(a.id));
  persist();
  return out;
}

export function saveResume(m: MatchSave | null): void {
  load().resume = m;
  persist();
}

export function markSeen(ids: Iterable<EnemyId>): void {
  const s = load();
  for (const id of ids) if (!s.seen.includes(id)) s.seen.push(id);
  persist();
}

export function setAuto(on: boolean): void {
  load().settings.auto = on;
  persist();
}

// ---------- Erfolge ----------

export interface Achievement { id: string; icon: string; name: string; desc: string; dust: number; check: (s: Save) => boolean }

const maxPlantLevel = (s: Save) => Math.max(...PLANT_ORDER.map(id => s.plants[id].level));
const stars = (s: Save) => Object.values(s.stars).reduce((a, b) => a + b, 0);
const cleared = (s: Save, n: number) => (s.stars[n] ?? 0) > 0;
const endlessBest = (s: Save) => Math.max(0, ...MAP_ORDER.map(m => s.endless[m] ?? 0));

export const ACHIEVEMENTS: Achievement[] = [
  { id: "ernte", icon: "🌱", name: "Erste Ernte", desc: "Schaffe dein erstes Level", dust: 50, check: s => s.totals.wins >= 1 },
  { id: "sterne10", icon: "⭐", name: "Sternensammler", desc: "Sammle 10 Sterne", dust: 100, check: s => stars(s) >= 10 },
  { id: "sterne30", icon: "🌟", name: "Sternenregen", desc: "Sammle 30 Sterne", dust: 250, check: s => stars(s) >= 30 },
  { id: "sterne72", icon: "💫", name: "Sternenhimmel", desc: "Sammle alle 72 Sterne", dust: 1000, check: s => stars(s) >= 72 },
  { id: "karte1", icon: "🥕", name: "Beetmeister", desc: "Schaffe alle Level im Gemüsebeet", dust: 150, check: s => cleared(s, 8) },
  { id: "karte2", icon: "🪷", name: "Teichwächter", desc: "Schaffe alle Level am Teichufer", dust: 300, check: s => cleared(s, 16) },
  { id: "karte3", icon: "🏡", name: "Hofherr", desc: "Schaffe alle Level im Hinterhof", dust: 600, check: s => cleared(s, 24) },
  { id: "kill1k", icon: "🐜", name: "Schädlingsschreck", desc: "Besiege 1.000 Schädlinge", dust: 100, check: s => s.totals.kills >= 1000 },
  { id: "kill10k", icon: "🐞", name: "Plagenbezwinger", desc: "Besiege 10.000 Schädlinge", dust: 300, check: s => s.totals.kills >= 10000 },
  { id: "kill50k", icon: "🦗", name: "Gartenlegende", desc: "Besiege 50.000 Schädlinge", dust: 800, check: s => s.totals.kills >= 50000 },
  { id: "boss1", icon: "🦫", name: "Bosskampf", desc: "Besiege deinen ersten Boss", dust: 100, check: s => s.totals.bossKills >= 1 },
  { id: "boss25", icon: "👑", name: "Königsmacher", desc: "Besiege 25 Bosse", dust: 400, check: s => s.totals.bossKills >= 25 },
  { id: "perfekt", icon: "💚", name: "Makellos", desc: "Schaffe ein Level ohne ein Leben zu verlieren", dust: 100, check: s => s.totals.perfect >= 1 },
  { id: "perfekt10", icon: "💎", name: "Unantastbar", desc: "10 Mal makellos", dust: 300, check: s => s.totals.perfect >= 10 },
  { id: "held10", icon: "🔥", name: "Volle Blüte", desc: "Bringe die Hauptpflanze im Spiel auf Stufe 10", dust: 150, check: s => s.totals.bestHeroLevel >= 10 },
  { id: "kraft25", icon: "☄️", name: "Naturgewalt", desc: "Setze 25 Fähigkeiten ein", dust: 150, check: s => s.totals.abilities >= 25 },
  { id: "tuete10", icon: "🎁", name: "Tütenöffner", desc: "Öffne 10 Samentüten", dust: 150, check: s => s.totals.packs >= 10 },
  { id: "tuete50", icon: "🛍️", name: "Saatgut-Sammler", desc: "Öffne 50 Samentüten", dust: 400, check: s => s.totals.packs >= 50 },
  { id: "alle", icon: "🌺", name: "Botaniker", desc: "Sammle alle Pflanzen", dust: 500, check: s => PLANT_ORDER.every(id => s.plants[id].level > 0) },
  { id: "legende2", icon: "🧊", name: "Zweite Legende", desc: "Finde die Eisorchidee", dust: 300, check: s => s.plants.eisorchidee.level > 0 },
  { id: "stufe5", icon: "🌿", name: "Gut gedüngt", desc: "Bringe eine Pflanze auf Stufe 5", dust: 200, check: s => maxPlantLevel(s) >= 5 },
  { id: "stufe10", icon: "🌳", name: "Uralt", desc: "Bringe eine Pflanze auf Stufe 10", dust: 800, check: s => maxPlantLevel(s) >= 10 },
  { id: "meister", icon: "🏅", name: "Meistergärtner", desc: "Kaufe eine Stufe-3-Verbesserung", dust: 80, check: s => s.totals.tier3 >= 1 },
  { id: "meister25", icon: "🎖️", name: "Großmeister", desc: "Kaufe 25 Stufe-3-Verbesserungen", dust: 300, check: s => s.totals.tier3 >= 25 },
  { id: "endlos25", icon: "♾️", name: "Durchhalter", desc: "Erreiche Welle 25 im Endlos-Modus", dust: 250, check: s => endlessBest(s) >= 25 },
  { id: "endlos50", icon: "🏆", name: "Unaufhaltsam", desc: "Erreiche Welle 50 im Endlos-Modus", dust: 600, check: s => endlessBest(s) >= 50 },
  { id: "gaertner10", icon: "🧑‍🌾", name: "Gärtner", desc: "Erreiche Gärtnerstufe 10", dust: 300, check: s => gardener(s.xp).level >= 10 },
  { id: "gaertner25", icon: "👨‍🌾", name: "Obergärtner", desc: "Erreiche Gärtnerstufe 25", dust: 800, check: s => gardener(s.xp).level >= 25 },
  { id: "reich", icon: "💰", name: "Reiche Ernte", desc: "Verdiene 5.000 Samen in einem Spiel", dust: 120, check: s => s.totals.bestMatchSeeds >= 5000 }
];

/** Prüft alle Erfolge und zahlt neue aus. Gibt die neuen zurück. */
export function checkAchievements(): Achievement[] {
  const s = load();
  const fresh: Achievement[] = [];
  for (let pass = 0; pass < 2; pass++) {
    for (const a of ACHIEVEMENTS) {
      if (s.ach.includes(a.id) || !a.check(s)) continue;
      s.ach.push(a.id);
      s.dust += a.dust;
      s.totals.dustEarned += a.dust;
      fresh.push(a);
    }
  }
  return fresh;
}
