import { missionXp } from './missions';
import type { AppState, SetEntry, Workout } from '../types';
import { finishedWorkouts, getExercise, parseDate, todayStr } from '../store';
import { BADGES, badgeState, type BadgeState } from '../data/badges';
import { lifeStats, type Stats } from './stats';
import { bestSets, best1RM, setScore, workoutTonnage, isCounted } from './training';

// ---------- tygodnie ----------
export function weekKey(d: Date): string {
  const t = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  t.setDate(t.getDate() + 3 - ((t.getDay() + 6) % 7));
  const y = t.getFullYear();
  const w1 = new Date(y, 0, 4);
  const n = 1 + Math.round(((t.getTime() - w1.getTime()) / 864e5 - 3 + ((w1.getDay() + 6) % 7)) / 7);
  return y + '-W' + String(n).padStart(2, '0');
}
export function mondayOf(d: Date): Date { const m = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12); m.setDate(m.getDate() - ((m.getDay() + 6) % 7)); return m; }

// ---------- rekordy w kolejności chronologicznej ----------
export interface WorkoutFacts { workout: Workout; tonnage: number; sets: number; prs: { exerciseId: string; from: SetEntry; to: SetEntry }[] }

export function workoutFacts(st: AppState): WorkoutFacts[] {
  const best = new Map<string, SetEntry>();
  return finishedWorkouts(st).slice().sort((a, b) => a.date.localeCompare(b.date) || (a.finishedAt || 0) - (b.finishedAt || 0)).map(w => {
    const prs: WorkoutFacts['prs'] = [];
    let sets = 0;
    w.exercises.forEach(el => {
      const ex = getExercise(el.exerciseId, st);
      sets += el.sets.filter(s => s.done).length;
      // Serie z dodatkowym ciężarem i bez mają osobne rekordy.
      Object.entries(bestSets(ex, el.sets)).forEach(([lane, m]) => {
        if (!setScore(ex, m) && ex.kind !== 'assisted') return;
        const key = el.exerciseId + '|' + lane, prev = best.get(key);
        if (prev && setScore(ex, m) <= setScore(ex, prev)) return;
        if (prev) prs.push({ exerciseId: el.exerciseId, from: prev, to: m });
        best.set(key, m);
      });
    });
    return { workout: w, tonnage: workoutTonnage(w, st), sets, prs };
  });
}

// ---------- XP (tylko trening, cała kariera) ----------
export function workoutXp(f: WorkoutFacts): number {
  return 100 + f.sets * 5 + Math.round(f.tonnage / 100) + f.prs.length * 50;
}

/** Każdy kolejny poziom wymaga więcej: ok. 25 treningów do LV 10, ok. 100 do LV 25. */
export const xpForLevel = (lvl: number) => 400 + (lvl - 1) * 100;
export const RANKS = ['Nowicjusz', 'Brąz', 'Srebro', 'Złoto', 'Platyna', 'Diament', 'Mistrz', 'Legenda'];

// ---------- seria dni (ognik) ----------
export type DayState = 'done' | 'rest' | 'freeze' | 'miss' | 'future' | 'risk' | 'none';
export interface Streak {
  current: number; best: number; thisWeek: number; target: number; maxRest: number;
  freezes: number; frozenDays: string[]; today: 'done' | 'rest' | 'risk' | 'none'; restLeft: number;
  weekDays: { date: string; state: DayState; today: boolean }[];
}

/** Ile dni przerwy z rzędu mieści się w planie przy danym celu treningów na tydzień. */
export function maxRestFor(target: number): number {
  if (target >= 6) return 1;
  if (target >= 4) return 2;
  return Math.ceil(7 / target) - 1;
}

/**
 * Seria = dni z rzędu, w których trzymasz plan. Dzień treningowy zalicza dzień, a odpoczynek też,
 * dopóki przerwa nie jest dłuższa, niż pozwala plan (np. przy 3 treningach w tygodniu: 2 dni).
 * Za dłuższą przerwę automatycznie idzie zamrożenie (1 na miesiąc, max 2 w zapasie), a bez niego seria spada do zera.
 * Liczone zawsze od nowa z historii, więc nie da się go rozjechać.
 */
export function streakInfo(st: AppState, now = new Date()): Streak {
  const target = Math.max(1, st.settings.weeklyTarget || 3);
  const maxRest = maxRestFor(target);
  const dates = new Set<string>();
  finishedWorkouts(st).forEach(w => { dates.add(w.date); });
  const todayS = todayStr(now);
  const states = new Map<string, DayState>();
  const frozenDays: string[] = [];
  let run = 0, best = 0, gap = 0, bank = 1, active = false;
  const sorted = Array.from(dates).sort();
  let todayState: Streak['today'] = 'none';
  if (sorted.length) {
    const c = parseDate(sorted[0]);
    let lastMonth = todayStr(c).slice(0, 7);
    for (;;) {
      const ds = todayStr(c);
      if (ds > todayS) break;
      const month = ds.slice(0, 7);
      if (month !== lastMonth) { bank = Math.min(2, bank + 1); lastMonth = month; }
      const isToday = ds === todayS;
      if (dates.has(ds)) { run++; gap = 0; active = true; states.set(ds, 'done'); if (isToday) todayState = 'done'; }
      else if (!active) states.set(ds, 'none');
      else if (gap + 1 <= maxRest) { gap++; if (isToday) { todayState = 'rest'; run++; } else run++; states.set(ds, 'rest'); }
      else if (isToday) { todayState = 'risk'; states.set(ds, 'risk'); }
      else if (bank > 0) { bank--; run++; frozenDays.push(ds); states.set(ds, 'freeze'); }
      else { run = 0; gap = 0; active = false; states.set(ds, 'miss'); }
      best = Math.max(best, run);
      c.setDate(c.getDate() + 1);
    }
  }
  const restLeft = todayState === 'done' ? maxRest : Math.max(0, maxRest - gap);
  const mon = mondayOf(now);
  let thisWeek = 0;
  const weekDays = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(mon); d.setDate(mon.getDate() + i); const ds = todayStr(d);
    if (dates.has(ds)) thisWeek++;
    return { date: ds, state: (ds > todayS ? 'future' : states.get(ds) || 'none') as DayState, today: ds === todayS };
  });
  return { current: run, best, thisWeek, target, maxRest, freezes: bank, frozenDays, today: todayState, restLeft, weekDays };
}

export const dni = (n: number) => n === 1 ? 'dzień' : 'dni';

// ---------- typ zawodnika ----------
export interface PlayerClass { name: string; icon: string; why: string }
export function playerClass(st: AppState): PlayerClass {
  const ws = finishedWorkouts(st);
  if (ws.length < 3) return { name: 'Rekrut', icon: '🛡️', why: 'Zrób 3 treningi, a aplikacja rozpozna Twój styl.' };
  let low = 0, mid = 0, high = 0, bwSets = 0, all = 0, cardio = 0;
  ws.forEach(w => w.exercises.forEach(el => {
    const ex = getExercise(el.exerciseId, st);
    el.sets.filter(isCounted).forEach(s => {
      all++;
      if (ex.kind === 'cardio' || ex.kind === 'time') { cardio++; return; }
      if (ex.kind === 'bodyweight' || ex.kind === 'weighted_bw' || ex.kind === 'assisted') bwSets++;
      const r = s.reps || 0;
      if (r <= 6) low++; else if (r <= 12) mid++; else high++;
    });
  }));
  if (!all) return { name: 'Rekrut', icon: '🛡️', why: 'Brak zaliczonych serii.' };
  const pct = (n: number) => Math.round(n / all * 100);
  if (bwSets / all > 0.5) return { name: 'Kalistenik', icon: '🤸', why: `${pct(bwSets)}% serii z masą ciała.` };
  if (cardio / all > 0.4) return { name: 'Wytrwały', icon: '🏃', why: `${pct(cardio)}% pracy to wytrzymałość i czas.` };
  if (low / all > 0.45) return { name: 'Siłacz', icon: '🏋️', why: `${pct(low)}% serii w zakresie 1–6 powtórzeń: budujesz czystą siłę.` };
  if (mid / all > 0.5) return { name: 'Kulturysta', icon: '💪', why: `${pct(mid)}% serii w zakresie 7–12 powtórzeń: idealnie pod masę.` };
  if (high / all > 0.4) return { name: 'Wytrzymały', icon: '🔥', why: `${pct(high)}% serii powyżej 12 powtórzeń.` };
  return { name: 'Wszechstronny', icon: '⚔️', why: `Mieszasz zakresy: ${pct(low)}% siłowych, ${pct(mid)}% masowych, ${pct(high)}% wytrzymałościowych.` };
}

// ---------- statystyki 0–99 ----------
export interface Attr { key: string; name: string; value: number; hint: string }
export function attributes(st: AppState, facts: WorkoutFacts[], streak: Streak): Attr[] {
  const bw = st.profile.weight || 75;
  const best: Record<string, number> = {};
  finishedWorkouts(st).forEach(w => w.exercises.forEach(el => {
    const ex = getExercise(el.exerciseId, st);
    best[el.exerciseId] = Math.max(best[el.exerciseId] || 0, best1RM(ex, el.sets, bw));
  }));
  const big = ['squat', 'bench_bb', 'deadlift', 'ohp'].reduce((s, id) => s + (best[id] || 0), 0);
  const cutoff = new Date(); cutoff.setDate(cutoff.getDate() - 28);
  const cs = todayStr(cutoff);
  const recent = facts.filter(f => f.workout.date >= cs);
  const avgTon = recent.length ? recent.reduce((s, f) => s + f.tonnage, 0) / recent.length : 0;
  const days = Object.keys(st.questLog).filter(d => d >= cs);
  const active = st.quests.filter(q => q.active);
  const questRate = days.length && active.length ? days.reduce((s, d) => s + active.filter(q => (st.questLog[d][q.id] || 0) >= q.target).length, 0) / (28 * active.length) : 0;
  const prRecent = recent.reduce((s, f) => s + f.prs.length, 0);
  const c = (v: number) => Math.max(1, Math.min(99, Math.round(v)));
  return [
    { key: 'SIŁ', name: 'Siła', value: c(big / bw * 12), hint: 'Suma 1RM: przysiad, wyciskanie, martwy, OHP względem masy ciała' },
    { key: 'WYT', name: 'Wytrzymałość', value: c(avgTon / 80), hint: 'Średni tonaż treningu z 4 tygodni' },
    { key: 'REG', name: 'Regularność', value: c(recent.length / (streak.target * 4) * 99), hint: 'Treningi w 4 tygodniach względem celu' },
    { key: 'DYS', name: 'Dyscyplina', value: c(Math.min(60, streak.current * 2) + questRate * 39), hint: 'Seria dni trzymania planu i nawyki z zadań dnia' },
    { key: 'POS', name: 'Postęp', value: c(prRecent * 8), hint: 'Rekordy z ostatnich 4 tygodni' }
  ];
}

export interface GameSummary {
  xp: number; level: number; xpInLevel: number; xpNeed: number; rank: string; rankTier: number;
  facts: WorkoutFacts[]; streak: Streak; attrs: Attr[]; cls: PlayerClass; badges: BadgeState[]; stats: Stats;
  totalTonnage: number; sessions: number; prs: number; season: Season; missionsDone: number; prsByWorkout: Map<string, number>;
}

export interface Season { month: string; label: string; daysLeft: number; sessions: number; goal: number; xp: number; tier: string }

const MONTHS = ['Styczeń', 'Luty', 'Marzec', 'Kwiecień', 'Maj', 'Czerwiec', 'Lipiec', 'Sierpień', 'Wrzesień', 'Październik', 'Listopad', 'Grudzień'];

export function computeGame(st: AppState, now = new Date()): GameSummary {
  const facts = workoutFacts(st);
  const streak = streakInfo(st, now);
  const prsByWorkout = new Map(facts.map(f => [f.workout.id, f.prs.length]));
  const mis = missionXp(st, prsByWorkout);
  const xp = facts.reduce((s, f) => s + workoutXp(f), 0) + mis.xp;
  let level = 1, rest = xp;
  while (rest >= xpForLevel(level)) { rest -= xpForLevel(level); level++; }
  const bw = st.profile.weight || 75;
  const best: Record<string, number> = {};
  finishedWorkouts(st).forEach(w => w.exercises.forEach(el => {
    best[el.exerciseId] = Math.max(best[el.exerciseId] || 0, best1RM(getExercise(el.exerciseId, st), el.sets, bw));
  }));
  const perWeek = new Map<string, Set<string>>();
  facts.forEach(f => { const k = weekKey(parseDate(f.workout.date)); if (!perWeek.has(k)) perWeek.set(k, new Set()); perWeek.get(k)!.add(f.workout.date); });
  const perfectWeeks = Array.from(perWeek.values()).filter(s => s.size >= streak.target).length;
  const byMonth: Record<string, number> = {};
  facts.forEach(f => { const m = f.workout.date.slice(0, 7); byMonth[m] = (byMonth[m] || 0) + workoutXp(f); });
  const stats = lifeStats(st, { facts, best, bw, bestStreak: streak.best, perfectWeeks, level, missions: mis.done, bestSeason: Math.max(0, ...Object.values(byMonth)) });
  const badges = BADGES.map(b => badgeState(b, stats));
  // sezon = bieżący miesiąc
  const month = todayStr(now).slice(0, 7);
  const monthFacts = facts.filter(f => f.workout.date.startsWith(month));
  const seasonXp = monthFacts.reduce((s, f) => s + workoutXp(f), 0);
  const end = new Date(now.getFullYear(), now.getMonth() + 1, 0);
  const tiers: [number, string][] = [[0, 'Brąz'], [800, 'Srebro'], [1800, 'Złoto'], [3200, 'Platyna'], [5000, 'Diament']];
  const season: Season = {
    month, label: MONTHS[now.getMonth()] + ' ' + now.getFullYear(), daysLeft: end.getDate() - now.getDate(),
    sessions: new Set(monthFacts.map(f => f.workout.date)).size, goal: streak.target * 4, xp: seasonXp,
    tier: tiers.filter(t => seasonXp >= t[0]).pop()![1]
  };
  const rankTier = 5 - ((level - 1) % 5);
  return {
    xp, level, xpInLevel: rest, xpNeed: xpForLevel(level), rank: RANKS[Math.min(RANKS.length - 1, Math.floor((level - 1) / 5))], rankTier,
    facts, streak, attrs: attributes(st, facts, streak), cls: playerClass(st), badges, stats,
    totalTonnage: stats.tonnage, sessions: facts.length, prs: stats.prs, season, missionsDone: mis.done, prsByWorkout
  };
}
