import type { AppState, FriendCard } from '../types';
import { finishedWorkouts, getExercise, uid } from '../store';
import { best1RM, isCounted } from './training';
import { computeGame, weekKey, workoutXp, type GameSummary } from './game';
import { parseDate } from '../store';

// Szacunkowe normy siłowe (1RM jako wielokrotność masy ciała; podciąganie w powtórzeniach),
// zgodne z popularnymi tabelami norm. Progi: Początkujący, Nowicjusz, Średni, Zaawansowany, Elita.
export const LEVELS = ['Początkujący', 'Nowicjusz', 'Średni', 'Zaawansowany', 'Elita'];
const PCT = [5, 20, 50, 80, 95];
interface Std { id: string; name: string; reps?: boolean; m: number[]; k: number[] }
export const STANDARDS: Std[] = [
  { id: 'squat', name: 'Przysiad', m: [0.75, 1.25, 1.5, 2.0, 2.5], k: [0.5, 0.75, 1.25, 1.5, 2.0] },
  { id: 'bench_bb', name: 'Wyciskanie leżąc', m: [0.5, 0.75, 1.0, 1.5, 2.0], k: [0.25, 0.5, 0.75, 1.0, 1.5] },
  { id: 'deadlift', name: 'Martwy ciąg', m: [1.0, 1.5, 2.0, 2.5, 3.0], k: [0.5, 1.0, 1.25, 1.75, 2.5] },
  { id: 'ohp', name: 'Wyciskanie nad głowę', m: [0.35, 0.55, 0.75, 1.0, 1.3], k: [0.2, 0.35, 0.5, 0.75, 1.0] },
  { id: 'pullup', name: 'Podciąganie (powt.)', reps: true, m: [1, 5, 10, 18, 25], k: [0, 1, 4, 9, 15] }
];

export interface StrengthRow { id: string; name: string; value: number; unit: string; level: string; levelIdx: number; pct: number; next?: { level: string; need: number } }

function percentile(v: number, th: number[]): number {
  if (v <= 0) return 0;
  if (v <= th[0]) return Math.round(PCT[0] * v / th[0]);
  for (let i = 1; i < th.length; i++) {
    if (v <= th[i]) return Math.round(PCT[i - 1] + (PCT[i] - PCT[i - 1]) * (v - th[i - 1]) / (th[i] - th[i - 1]));
  }
  return Math.min(99, Math.round(95 + 4 * Math.min(1, (v - th[4]) / th[4])));
}

/** Najlepsze wyniki: 1RM (kg) dla ciężarów, max powtórzeń dla podciągania z masą ciała. */
export function bests(st: AppState): Record<string, number> {
  const bw = st.profile.weight || 75;
  const out: Record<string, number> = {};
  finishedWorkouts(st).forEach(w => w.exercises.forEach(el => {
    const ex = getExercise(el.exerciseId, st);
    if (el.exerciseId === 'pullup' || el.exerciseId === 'pullup_weighted') {
      const reps = Math.max(0, ...el.sets.filter(isCounted).filter(s => !s.w).map(s => s.reps || 0));
      out.pullup = Math.max(out.pullup || 0, reps);
      return;
    }
    out[el.exerciseId] = Math.max(out[el.exerciseId] || 0, best1RM(ex, el.sets, bw));
  }));
  return out;
}

export function strengthTable(st: AppState): { rows: StrengthRow[]; score: number } {
  const bw = st.profile.weight || 75;
  const b = bests(st);
  const rows = STANDARDS.map(s => {
    const th = st.profile.sex === 'k' ? s.k : s.m;
    const value = Math.round((b[s.id] || 0) * 10) / 10;
    const ratio = s.reps ? value : value / bw;
    const pct = percentile(ratio, th);
    let levelIdx = -1;
    th.forEach((t, i) => { if (ratio >= t && value > 0) levelIdx = i; });
    const ni = levelIdx + 1;
    const next = ni < th.length ? { level: LEVELS[ni], need: s.reps ? th[ni] : Math.round(th[ni] * bw * 2) / 2 } : undefined;
    return { id: s.id, name: s.name, value, unit: s.reps ? 'powt.' : 'kg', level: levelIdx < 0 ? 'Brak' : LEVELS[levelIdx], levelIdx, pct, next };
  });
  const scored = rows.filter(r => r.value > 0);
  const score = scored.length ? Math.round(scored.reduce((s, r) => s + r.pct, 0) / scored.length) : 0;
  return { rows, score };
}

// ---------- liga ze znajomymi (kody) ----------
export function weekStats(st: AppState, g: GameSummary, now = new Date()) {
  const wk = weekKey(now);
  const f = g.facts.filter(x => weekKey(parseDate(x.workout.date)) === wk);
  let questXp = 0;
  Object.entries(st.questLog).forEach(([d, day]) => {
    if (weekKey(parseDate(d)) !== wk) return;
    st.quests.forEach(q => { if ((day[q.id] || 0) >= q.target) questXp += q.xp; });
  });
  return { week: wk, weekXp: f.reduce((s, x) => s + workoutXp(x), 0) + questXp, weekSessions: new Set(f.map(x => x.workout.date)).size, weekTonnage: Math.round(f.reduce((s, x) => s + x.tonnage, 0)) };
}

export function myCard(st: AppState): FriendCard {
  const g = computeGame(st);
  const w = weekStats(st, g);
  const b = bests(st);
  const best: Record<string, number> = {};
  ['squat', 'bench_bb', 'deadlift', 'ohp', 'pullup'].forEach(k => { if (b[k]) best[k] = Math.round(b[k] * 10) / 10; });
  let id = localStorage.getItem('setbook_device_id');
  if (!id) { id = uid(); localStorage.setItem('setbook_device_id', id); }
  return {
    v: 1, id, name: st.profile.name || 'Zawodnik', at: Date.now(), ...w,
    level: g.level, xp: g.xp, streak: g.streak.current, sessions: g.sessions, prs: g.prs, tonnage: Math.round(g.totalTonnage), cls: g.cls.name,
    best, strength: strengthTable(st).score
  };
}

const b64 = (s: string) => btoa(String.fromCharCode(...new TextEncoder().encode(s)));
const unb64 = (s: string) => new TextDecoder().decode(Uint8Array.from(atob(s), c => c.charCodeAt(0)));

export function encodeCard(c: FriendCard): string { return 'GAINFORM-LIGA:' + b64(JSON.stringify(c)); }

export function decodeCard(text: string): FriendCard | null {
  const m = text.match(/(?:GAINFORM|SETBOOK)-LIGA:([A-Za-z0-9+/=]+)/);
  if (!m) return null;
  try {
    const c = JSON.parse(unb64(m[1])) as FriendCard;
    if (c.v !== 1 || typeof c.name !== 'string' || typeof c.xp !== 'number') return null;
    return c;
  } catch { return null; }
}
