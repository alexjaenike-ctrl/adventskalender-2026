// Lokale Speicherung (nur auf diesem Gerät): Rekord, Bestenliste, Sterne pro Level.
// Funktioniert auch, wenn der Speicher gesperrt ist (dann nur bis zum Schließen).
const KEY = "revier.v1";

export interface Run { score: number; percent: number; level: number; stars: number; date: string }
interface LevelStat { stars: number; best: number }
interface Saved {
  best: number;
  runs: Run[];                          // letzte Runden (neueste zuerst)
  top: Run[];                           // Bestenliste: die 10 besten Runden
  levels: Record<string, LevelStat>;    // Sterne und Bestwert je Level
  unlocked: number;                     // höchstes spielbares Level
}

function empty(): Saved { return { best: 0, runs: [], top: [], levels: {}, unlocked: 1 }; }

function load(): Saved {
  try {
    const raw = typeof localStorage !== "undefined" ? localStorage.getItem(KEY) : null;
    if (raw) {
      const d = { ...empty(), ...JSON.parse(raw) } as Saved;
      // Runden aus Etappe 1 hatten noch kein Level
      d.runs = d.runs.map(r => ({ ...r, level: r.level ?? 0, stars: r.stars ?? 0 }));
      if (!d.top.length) d.top = [...d.runs].sort((a, b) => b.score - a.score).slice(0, 10);
      return d;
    }
  } catch { /* kein Speicher verfügbar */ }
  return empty();
}
let data = load();

function persist(): void {
  try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* egal */ }
}

export function getBest(): number { return data.best; }
export function getUnlocked(): number { return data.unlocked; }
export function getLevelStats(level: number): LevelStat { return data.levels[level] ?? { stars: 0, best: 0 }; }
export function getTopRuns(): Run[] { return data.top; }

export interface SaveResult { isRecord: boolean; topPlace: number | null; unlockedNext: boolean; newStars: number }

/** Speichert eine Runde und wertet sie aus. */
export function saveRun(r: Omit<Run, "date">): SaveResult {
  const run: Run = { ...r, date: new Date().toISOString() };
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
  if (r.level > 0) {
    const st = getLevelStats(r.level);
    newStars = Math.max(0, r.stars - st.stars);
    data.levels[r.level] = { stars: Math.max(st.stars, r.stars), best: Math.max(st.best, r.score) };
    if (r.stars >= 1 && data.unlocked <= r.level) { data.unlocked = r.level + 1; unlockedNext = true; }
  }
  persist();
  return { isRecord, topPlace, unlockedNext, newStars };
}

/** Nur für die automatischen Tests. */
export function _resetForTests(): void { data = empty(); }
