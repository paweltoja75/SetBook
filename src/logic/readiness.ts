import type { AppState, HealthDay } from '../types';
import { todayStr } from '../store';

export interface Readiness {
  score: number; label: string; tip: string; color: string;
  parts: { k: string; name: string; score: number; value: string; base?: string }[];
  baseDays: number;
}

const clamp = (x: number, a = 0, b = 100) => Math.max(a, Math.min(b, x));
function median(a: number[]) { const s = a.slice().sort((x, y) => x - y); const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; }

/** Twoja norma z ostatnich 14 dni (bez dzisiaj). Potrzeba min. 3 pomiarów. */
export function baseline(days: Record<string, HealthDay> | undefined, key: 'hrv' | 'rhr' | 'sleepH') {
  const t = todayStr();
  const v = Object.entries(days || {}).filter(([d]) => d < t).sort((a, b) => b[0].localeCompare(a[0])).slice(0, 14).map(([, x]) => x[key]).filter((x): x is number => typeof x === 'number' && x > 0);
  return v.length >= 3 ? { value: median(v), n: v.length } : undefined;
}

/**
 * Gotowość do treningu 0–100: sen względem celu, HRV i tętno spoczynkowe względem Twojej normy.
 * Spadek HRV i wzrost tętna spoczynkowego rano to klasyczne oznaki niepełnej regeneracji
 * (trening sterowany HRV: Kiviniemi 2007, Plews 2013).
 */
export function readiness(st: AppState): Readiness | null {
  const h = st.health.today;
  if (!h) return null;
  const sleepGoal = st.quests.find(q => q.id === 'sleep')?.target || 7.5;
  const parts: Readiness['parts'] = [];
  let w = 0, sum = 0;
  if (h.sleepH) {
    let s = clamp(h.sleepH / sleepGoal * 100);
    if (h.deepMin !== undefined && h.sleepH > 0 && h.deepMin / (h.sleepH * 60) < 0.1) s -= 8; // mało snu głębokiego
    s = clamp(s);
    parts.push({ k: 'sleep', name: 'Sen', score: Math.round(s), value: h.sleepH + ' h', base: 'cel ' + sleepGoal + ' h' });
    sum += s * 0.4; w += 0.4;
  }
  const bh = baseline(st.health.days, 'hrv');
  if (h.hrv && bh) {
    const s = clamp(70 + (h.hrv / bh.value - 1) * 200);
    parts.push({ k: 'hrv', name: 'HRV', score: Math.round(s), value: h.hrv + ' ms', base: 'norma ' + Math.round(bh.value) + ' ms' });
    sum += s * 0.35; w += 0.35;
  }
  const br = baseline(st.health.days, 'rhr');
  if (h.restingHr && br) {
    const s = clamp(75 - (h.restingHr - br.value) * 8);
    parts.push({ k: 'rhr', name: 'Tętno spoczynkowe', score: Math.round(s), value: h.restingHr + ' bpm', base: 'norma ' + Math.round(br.value) + ' bpm' });
    sum += s * 0.25; w += 0.25;
  }
  if (!w) return null;
  const score = Math.round(sum / w);
  const [label, tip, color] = score >= 75 ? ['Wysoka', 'Organizm jest wypoczęty. Dobry dzień na rekord.', 'var(--green)']
    : score >= 55 ? ['Dobra', 'Trenuj według planu.', 'var(--or)']
    : score >= 40 ? ['Średnia', 'Regeneracja niepełna. Rozważ słabszy dzień: same obowiązkowe ćwiczenia.', '#ffb27a']
    : ['Niska', 'Ciało jeszcze odpoczywa. Lekki trening, spacer albo odpoczynek.', '#ff5a5a'];
  return { score, label, tip, color, parts, baseDays: Math.max(bh?.n || 0, br?.n || 0) };
}
