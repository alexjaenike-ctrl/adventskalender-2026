// Lokale Speicherung (nur auf diesem Gerät): Rekord, Bestenliste, Sterne, Freischaltungen,
// Erfolge, Tageskarte. Funktioniert auch, wenn der Speicher gesperrt ist (dann nur bis zum Schließen).
import { ACHIEVEMENTS, ANIMALS, COLORS, isMet, type Achievement, type ProgressState, type RunFacts, type Stats } from "./progress";
import type { Kind } from "./roster";

const KEY = "revier.v1";
export const DAILY_ATTEMPTS = 3;

export interface Run { score: number; percent: number; level: number; stars: number; date: string; daily?: boolean }
interface LevelStat { stars: number; best: number }
interface Saved {
  best: number;
  runs: Run[];                          // letzte Runden (neueste zuerst)
  top: Run[];                           // Bestenliste: die 10 besten Runden
  levels: Record<string, LevelStat>;    // Sterne und Bestwert je Level
  unlocked: number;                     // höchstes spielbares Level
  stats: Stats;
  achievements: string[];
  look: { kind: Kind; color: string };  // gewähltes Tier und Farbe
  daily: { date: string; attempts: number; best: number; days: Record<string, number> };
}

function emptyStats(): Stats { return { rounds: 0, kills: 0, treasures: 0, items: 0, survived: 0, bestPct: 0, bestScore: 0, types: {} }; }
function empty(): Saved {
  return {
    best: 0, runs: [], top: [], levels: {}, unlocked: 1, stats: emptyStats(), achievements: [],
    look: { kind: "fuchs", color: "#ff8a2a" }, daily: { date: "", attempts: 0, best: 0, days: {} },
  };
}

function load(): Saved {
  try {
    const raw = typeof localStorage !== "undefined" ? localStorage.getItem(KEY) : null;
    if (raw) {
      const d = { ...empty(), ...JSON.parse(raw) } as Saved;
      d.stats = { ...emptyStats(), ...d.stats };
      // Runden aus Etappe 1 hatten noch kein Level
      d.runs = d.runs.map(r => ({ ...r, level: r.level ?? 0, stars: r.stars ?? 0 }));
      if (!d.top.length) d.top = [...d.runs].sort((a, b) => b.score - a.score).slice(0, 10);
      if (!d.stats.rounds && d.runs.length) d.stats.rounds = d.runs.length;
      return d;
    }
  } catch { /* kein Speicher verfügbar */ }
  return empty();
}
let data = load();

function persist(): void {
  try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* egal */ }
}

// ── Datum (Ortszeit) ───────────────────────────────────────
export function todayKey(now = new Date()): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}`;
}
function dayBefore(key: string): string {
  const [y, m, d] = key.split("-").map(Number);
  return todayKey(new Date(y, m - 1, d - 1));
}

// ── Abfragen ───────────────────────────────────────────────
export function getBest(): number { return data.best; }
export function getUnlocked(): number { return data.unlocked; }
export function getLevelStats(level: number): LevelStat { return data.levels[level] ?? { stars: 0, best: 0 }; }
export function getTopRuns(): Run[] { return data.top; }
export function getLook(): { kind: Kind; color: string } { return data.look; }
export function getAchievements(): string[] { return data.achievements; }
export function totalStars(): number { return Object.values(data.levels).reduce((a, l) => a + l.stars, 0); }

export function streak(today = todayKey()): number {
  let k = data.daily.days[today] !== undefined ? today : dayBefore(today);
  let n = 0;
  while (data.daily.days[k] !== undefined) { n++; k = dayBefore(k); }
  return n;
}

export function getDaily(today = todayKey()): { attemptsLeft: number; best: number; streak: number } {
  const same = data.daily.date === today;
  return { attemptsLeft: DAILY_ATTEMPTS - (same ? data.daily.attempts : 0), best: same ? data.daily.best : 0, streak: streak(today) };
}

export function progressState(): ProgressState {
  return {
    stats: data.stats, totalStars: totalStars(), unlockedLevel: data.unlocked,
    dailyDays: Object.keys(data.daily.days).length, streak: streak(), achievements: data.achievements.length,
  };
}

export function setLook(kind: Kind, color: string): void {
  const s = progressState();
  const a = ANIMALS.find(x => x.kind === kind), c = COLORS.find(x => x.color === color);
  if (a && isMet(s, a.need)) data.look.kind = kind;
  if (c && isMet(s, c.need)) data.look.color = color;
  persist();
}

export interface SaveResult {
  isRecord: boolean; topPlace: number | null; unlockedNext: boolean; newStars: number;
  newAchievements: Achievement[]; newUnlocks: string[];
}

/** Speichert eine Runde und wertet sie aus. */
export function saveRun(r: Omit<Run, "date"> & Partial<RunFacts>, today = todayKey()): SaveResult {
  const before = progressState();
  const unlockedBefore = new Set([...ANIMALS.filter(a => isMet(before, a.need)).map(a => a.name), ...COLORS.filter(c => isMet(before, c.need)).map(c => c.name)]);

  const run: Run = { score: r.score, percent: r.percent, level: r.level, stars: r.stars, daily: r.daily || undefined, date: new Date().toISOString() };
  const isRecord = run.score > data.best;
  if (isRecord) data.best = run.score;
  data.runs.unshift(run);
  data.runs = data.runs.slice(0, 50);

  // Bestenliste: einsortieren, nur die besten 10 behalten
  let topPlace: number | null = null;
  if (run.score > 0) {
    data.top.push(run);
    data.top.sort((a, b) => b.score - a.score);
    data.top = data.top.slice(0, 10);
    const i = data.top.indexOf(run);
    topPlace = i >= 0 ? i + 1 : null;
  }

  // Sterne und Freischalten
  let unlockedNext = false, newStars = 0;
  if (r.level > 0 && !r.daily) {
    const st = getLevelStats(r.level);
    newStars = Math.max(0, r.stars - st.stars);
    data.levels[r.level] = { stars: Math.max(st.stars, r.stars), best: Math.max(st.best, r.score) };
    if (r.stars >= 1 && data.unlocked <= r.level) { data.unlocked = r.level + 1; unlockedNext = true; }
  }

  // Statistik
  const s = data.stats;
  s.rounds++;
  s.kills += r.kills ?? 0;
  s.treasures += r.treasures ?? 0;
  for (const t of r.types ?? []) { s.items++; s.types[t] = (s.types[t] ?? 0) + 1; }
  if (r.survived) s.survived++;
  s.bestPct = Math.max(s.bestPct, r.percent);
  s.bestScore = Math.max(s.bestScore, r.score);

  // Tageskarte
  if (r.daily) {
    if (data.daily.date !== today) data.daily = { ...data.daily, date: today, attempts: 0, best: 0 };
    data.daily.attempts++;
    data.daily.best = Math.max(data.daily.best, r.score);
    data.daily.days[today] = data.daily.best;
  }

  // Erfolge (zweimal prüfen: Erfolge können weitere Erfolge freischalten, z. B. über die Anzahl)
  const facts: RunFacts = {
    score: r.score, percent: r.percent, stars: r.stars, kills: r.kills ?? 0, treasures: r.treasures ?? 0,
    types: r.types ?? [], survived: r.survived ?? false, daily: r.daily ?? false,
  };
  const newAchievements: Achievement[] = [];
  for (let pass = 0; pass < 2; pass++) {
    const st = progressState();
    for (const a of ACHIEVEMENTS) {
      if (data.achievements.includes(a.id) || !a.check(st, facts)) continue;
      data.achievements.push(a.id);
      newAchievements.push(a);
    }
  }

  const after = progressState();
  const newUnlocks = [...ANIMALS.filter(a => isMet(after, a.need)).map(a => a.name), ...COLORS.filter(c => isMet(after, c.need)).map(c => c.name)]
    .filter(n => !unlockedBefore.has(n));

  persist();
  return { isRecord, topPlace, unlockedNext, newStars, newAchievements, newUnlocks };
}

/** Nur für die automatischen Tests. */
export function _resetForTests(): void { data = empty(); }
