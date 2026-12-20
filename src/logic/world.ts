// Ranking świata: darmowe API FitnessVolt Strength Standards (CC BY 4.0, wymaga widocznego linku).
// Dane: OpenPowerlifting (wyniki z zawodów, domena publiczna) i Symmetric Strength (wyniki z siłowni).
import { Capacitor, CapacitorHttp } from '@capacitor/core';

const API = 'https://fitnessvolt.com/wp-json/fvss/v1';

/** Na telefonie zapytanie idzie natywnie (bez ograniczeń CORS przeglądarki). */
async function postJson(url: string, body: unknown): Promise<Record<string, unknown> | null> {
  if (Capacitor.isNativePlatform()) {
    const r = await CapacitorHttp.post({ url, headers: { 'Content-Type': 'application/json' }, data: body });
    if (r.status < 200 || r.status >= 300) return null;
    return (typeof r.data === 'string' ? JSON.parse(r.data) : r.data) as Record<string, unknown>;
  }
  const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  return res.ok ? await res.json() as Record<string, unknown> : null;
}
export const WORLD_LIFTS: { id: string; api: string; name: string }[] = [
  { id: 'squat', api: 'squat', name: 'Przysiad' },
  { id: 'bench_bb', api: 'bench-press', name: 'Wyciskanie leżąc' },
  { id: 'deadlift', api: 'deadlift', name: 'Martwy ciąg' }
];

export interface WorldCohort { percentile?: number; tier?: string; sample?: number }
export interface WorldResult { lift: string; e1rm: number; gym: WorldCohort; verified: WorldCohort }
export interface WorldRanking { at: number; key: string; results: WorldResult[]; attribution: { text: string; url: string } }

const CACHE = 'gainform_world_rank';

function cohort(o: unknown): WorldCohort {
  if (!o || typeof o !== 'object') return {};
  const r = o as Record<string, unknown>;
  const num = (...k: string[]) => { for (const x of k) { const v = r[x]; if (typeof v === 'number') return v; if (typeof v === 'string' && v.trim() !== '' && !isNaN(Number(v))) return Number(v); } return undefined; };
  const str = (...k: string[]) => { for (const x of k) { const v = r[x]; if (typeof v === 'string') return v; if (v && typeof v === 'object' && typeof (v as Record<string, unknown>).label === 'string') return (v as Record<string, string>).label; } return undefined; };
  const PL: Record<string, string> = { beginner: 'Początkujący', novice: 'Nowicjusz', intermediate: 'Średni', advanced: 'Zaawansowany', elite: 'Elita' };
  const t = str('tier', 'level', 'label');
  return { tier: t ? PL[t.toLowerCase()] || t : undefined, percentile: num('percentile', 'pct', 'rank_percentile'), sample: num('sample_size', 'n', 'samples', 'count') };
}

export function cachedWorld(key: string): WorldRanking | null {
  try { const c = JSON.parse(localStorage.getItem(CACHE) || 'null') as WorldRanking | null; return c && c.key === key ? c : null; } catch { return null; }
}

/** Pobiera percentyle dla najlepszych 1RM. Bez internetu zwraca null (aplikacja działa dalej offline). */
export async function fetchWorld(best: Record<string, number>, bw: number, sex: 'm' | 'k', age?: number): Promise<WorldRanking | null> {
  const key = JSON.stringify([WORLD_LIFTS.map(l => Math.round(best[l.id] || 0)), Math.round(bw), sex, age]);
  const cached = cachedWorld(key);
  if (cached && Date.now() - cached.at < 24 * 3600e3) return cached;
  const results: WorldResult[] = [];
  let attribution = { text: 'Powered by FitnessVolt Strength Standards', url: 'https://fitnessvolt.com/strength-standards/' };
  for (const l of WORLD_LIFTS) {
    const w = Math.round((best[l.id] || 0) * 10) / 10;
    if (!w) continue;
    try {
      const j = await postJson(API + '/percentile', { lift: l.api, weight: w, reps: 1, bodyweight: bw, sex: sex === 'k' ? 'female' : 'male', unit: 'kg', ...(age ? { age } : {}) });
      if (!j) continue;
      const d = (j.data && typeof j.data === 'object' ? j.data : j) as Record<string, unknown>;
      results.push({ lift: l.id, e1rm: w, gym: cohort(d.gym), verified: cohort(d.verified) });
      const a = (j.attribution || d.attribution) as Record<string, string> | undefined;
      if (a && typeof a.text === 'string') {
        const m = typeof a.html === 'string' ? a.html.match(/href="([^"]+)"/) : null;
        attribution = { text: a.text.replace(/\s*\(https?:[^)]*\)/, ''), url: typeof a.url === 'string' ? a.url : m ? m[1] : attribution.url };
      }
    } catch { return cached; }
  }
  if (!results.length) return cached;
  const out: WorldRanking = { at: Date.now(), key, results, attribution };
  localStorage.setItem(CACHE, JSON.stringify(out));
  return out;
}
