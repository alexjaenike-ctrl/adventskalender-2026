// Lokale Speicherung (nur auf diesem Gerät). Funktioniert auch, wenn der Speicher gesperrt ist.
const KEY = "revier.v1";

interface Saved { best: number; runs: { score: number; date: string; percent: number }[] }

function load(): Saved {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return { best: 0, runs: [], ...JSON.parse(raw) };
  } catch { /* kein Speicher verfügbar */ }
  return { best: 0, runs: [] };
}
let data = load();

export function getBest(): number { return data.best; }

/** Speichert eine Runde. Gibt zurück, ob es ein neuer Rekord ist. */
export function saveRun(score: number, percent: number): boolean {
  const isRecord = score > data.best;
  if (isRecord) data.best = score;
  data.runs.unshift({ score, percent, date: new Date().toISOString() });
  data.runs = data.runs.slice(0, 50);
  try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* egal */ }
  return isRecord;
}
