import { missionXp } from './missions';
import type { AppState, Workout } from '../types';
import { finishedWorkouts, getExercise, parseDate, todayStr } from '../store';
import { bestMetric, best1RM, workoutTonnage, isCounted } from './training';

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
export interface WorkoutFacts { workout: Workout; tonnage: number; sets: number; prs: { exerciseId: string; from: number; to: number }[] }

export function workoutFacts(st: AppState): WorkoutFacts[] {
  const best = new Map<string, number>();
  return finishedWorkouts(st).slice().sort((a, b) => a.date.localeCompare(b.date) || (a.finishedAt || 0) - (b.finishedAt || 0)).map(w => {
    const prs: WorkoutFacts['prs'] = [];
    let sets = 0;
    w.exercises.forEach(el => {
      const ex = getExercise(el.exerciseId, st);
      sets += el.sets.filter(s => s.done).length;
      const m = bestMetric(ex, el.sets);
      if (!m && ex.kind !== 'assisted') return;
      const prev = best.get(el.exerciseId);
      if (prev !== undefined && m > prev) prs.push({ exerciseId: el.exerciseId, from: prev, to: m });
      if (prev === undefined || m > prev) best.set(el.exerciseId, m);
    });
    return { workout: w, tonnage: workoutTonnage(w, st), sets, prs };
  });
}

// ---------- XP ----------
export function questXp(st: AppState): number {
  let xp = 0;
  Object.values(st.questLog).forEach(day => {
    st.quests.forEach(q => { if ((day[q.id] || 0) >= q.target) xp += q.xp; });
  });
  return xp;
}

export function workoutXp(f: WorkoutFacts): number {
  return 100 + f.sets * 5 + Math.round(f.tonnage / 100) + f.prs.length * 50 + (f.workout.minutes ? 10 : 0);
}

export const xpForLevel = (lvl: number) => 250 + (lvl - 1) * 125;
export const RANKS = ['Nowicjusz', 'Brąz', 'Srebro', 'Złoto', 'Platyna', 'Diament', 'Mistrz', 'Legenda'];

export interface Streak { current: number; best: number; thisWeek: number; target: number; weekDays: { date: string; done: boolean; today: boolean }[]; frozenWeeks: string[] }

export function streakInfo(st: AppState, now = new Date()): Streak {
  const target = Math.max(1, st.settings.weeklyTarget || 3);
  const perWeek = new Map<string, number>();
  const dates = new Set<string>();
  finishedWorkouts(st).forEach(w => { dates.add(w.date); });
  dates.forEach(d => { const k = weekKey(parseDate(d)); perWeek.set(k, (perWeek.get(k) || 0) + 1); });
  const frozen = new Set(st.game.freezeUsedWeeks);
  const thisKey = weekKey(now);
  let cur = 0, best = 0, run = 0;
  const sorted = Array.from(dates).sort();
  if (sorted.length) {
    const c = mondayOf(parseDate(sorted[0]));
    while (c <= now) {
      const k = weekKey(c);
      const ok = (perWeek.get(k) || 0) >= target || frozen.has(k);
      if (ok) { run++; best = Math.max(best, run); } else if (k !== thisKey) run = 0;
      c.setDate(c.getDate() + 7);
    }
    cur = run;
  }
  const mon = mondayOf(now);
  const weekDays = Array.from({ length: 7 }, (_, i) => { const d = new Date(mon); d.setDate(mon.getDate() + i); const ds = todayStr(d); return { date: ds, done: dates.has(ds), today: ds === todayStr(now) }; });
  return { current: cur, best, thisWeek: perWeek.get(thisKey) || 0, target, weekDays, frozenWeeks: Array.from(frozen) };
}

/** Wywoływane przy starcie: zużywa zamrożenie za nieudany poprzedni tydzień i przyznaje nowe co miesiąc. */
export function maintainStreak(st: AppState, now = new Date()) {
  const month = todayStr(now).slice(0, 7);
  if (st.game.lastFreezeGrantMonth !== month) {
    st.game.freezes = Math.min(2, st.game.freezes + 1);
    st.game.lastFreezeGrantMonth = month;
  }
  const prev = new Date(now); prev.setDate(prev.getDate() - 7);
  const prevKey = weekKey(prev);
  const before = new Date(now); before.setDate(before.getDate() - 14);
  const s = streakInfo(st, now);
  const perPrev = finishedWorkouts(st).filter(w => weekKey(parseDate(w.date)) === prevKey).map(w => w.date);
  const prevOk = new Set(perPrev).size >= s.target;
  const hadStreak = streakInfo(st, before).current > 0;
  if (!prevOk && hadStreak && st.game.freezes > 0 && !st.game.freezeUsedWeeks.includes(prevKey) && finishedWorkouts(st).length > 0) {
    st.game.freezes--;
    st.game.freezeUsedWeeks.push(prevKey);
    return prevKey;
  }
  return null;
}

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
    { key: 'DYS', name: 'Dyscyplina', value: c(questRate * 99 + streak.current * 3), hint: 'Zadania dnia i seria tygodni' },
    { key: 'POS', name: 'Postęp', value: c(prRecent * 8), hint: 'Rekordy z ostatnich 4 tygodni' }
  ];
}

// ---------- odznaki ----------
export interface Badge { id: string; name: string; desc: string; icon: string; hidden?: boolean; tier: 1 | 2 | 3; progress: (c: BadgeCtx) => [number, number] }
export interface BadgeCtx { sessions: number; tonnage: number; prs: number; bestStreak: number; level: number; questDays: number; earlyBird: number; nightOwl: number; best: Record<string, number>; bw: number; maxSessionTon: number; perfectWeeks: number; calisthenics: number; longest: number; exercisesUsed: number }

const B = (id: string, name: string, desc: string, icon: string, tier: 1 | 2 | 3, progress: Badge['progress'], hidden = false): Badge => ({ id, name, desc, icon, tier, progress, hidden });
export const BADGES: Badge[] = [
  B('first', 'Pierwszy krok', 'Ukończ pierwszy trening', '🥇', 1, c => [c.sessions, 1]),
  B('s10', 'Rozgrzany', '10 treningów', '🔥', 1, c => [c.sessions, 10]),
  B('s25', 'Bywalec', '25 treningów', '🏋️', 2, c => [c.sessions, 25]),
  B('s50', 'Stały gość', '50 treningów', '🏟️', 2, c => [c.sessions, 50]),
  B('s100', 'Setka', '100 treningów', '💯', 3, c => [c.sessions, 100]),
  B('s250', 'Żelazny', '250 treningów', '⚙️', 3, c => [c.sessions, 250]),
  B('w2', '2 tygodnie z rzędu', 'Seria 2 tygodni', '📅', 1, c => [c.bestStreak, 2]),
  B('w4', 'Miesiąc w formie', 'Seria 4 tygodni', '🗓️', 1, c => [c.bestStreak, 4]),
  B('w8', '8 tygodni', 'Seria 8 tygodni', '⚡', 2, c => [c.bestStreak, 8]),
  B('w12', 'Kwartał', 'Seria 12 tygodni', '🌙', 2, c => [c.bestStreak, 12]),
  B('w26', 'Pół roku', 'Seria 26 tygodni', '☀️', 3, c => [c.bestStreak, 26]),
  B('w52', 'Rok bez wymówek', 'Seria 52 tygodni', '👑', 3, c => [c.bestStreak, 52]),
  B('t10', '10 ton', 'Łączny tonaż 10 t', '🧱', 1, c => [Math.floor(c.tonnage / 1000), 10]),
  B('t50', '50 ton', 'Łączny tonaż 50 t', '🚛', 2, c => [Math.floor(c.tonnage / 1000), 50]),
  B('t100', '100 ton', 'Łączny tonaż 100 t', '🚂', 2, c => [Math.floor(c.tonnage / 1000), 100]),
  B('t500', '500 ton', 'Łączny tonaż 500 t', '🏗️', 3, c => [Math.floor(c.tonnage / 1000), 500]),
  B('t1000', 'Tysiąc ton', 'Łączny tonaż 1000 t', '🌋', 3, c => [Math.floor(c.tonnage / 1000), 1000]),
  B('pr1', 'Nowy rekord', 'Pobij pierwszy rekord', '🏆', 1, c => [c.prs, 1]),
  B('pr10', 'Łowca rekordów', '10 rekordów', '🎯', 2, c => [c.prs, 10]),
  B('pr50', 'Maszyna do rekordów', '50 rekordów', '🚀', 3, c => [c.prs, 50]),
  B('sq1x', 'Przysiad = masa ciała', '1RM przysiadu równe Twojej wadze', '🦵', 1, c => [Math.round(c.best.squat || 0), Math.round(c.bw)]),
  B('sq15x', 'Przysiad 1,5× masa ciała', '1RM przysiadu 1,5× Twojej wagi', '🦵', 2, c => [Math.round(c.best.squat || 0), Math.round(c.bw * 1.5)]),
  B('bp1x', 'Wyciskanie = masa ciała', '1RM wyciskania równe Twojej wadze', '🛏️', 2, c => [Math.round(c.best.bench_bb || 0), Math.round(c.bw)]),
  B('bp100', 'Klub 100 kg', 'Wyciśnij 100 kg (1RM)', '💥', 3, c => [Math.round(c.best.bench_bb || 0), 100]),
  B('dl2x', 'Martwy 2× masa ciała', '1RM martwego ciągu 2× Twojej wagi', '⛓️', 3, c => [Math.round(c.best.deadlift || 0), Math.round(c.bw * 2)]),
  B('ohp07', 'Barki ze stali', 'OHP 0,7× masa ciała', '🗿', 2, c => [Math.round(c.best.ohp || 0), Math.round(c.bw * 0.7)]),
  B('l5', 'Poziom 5', 'Osiągnij poziom 5', '⭐', 1, c => [c.level, 5]),
  B('l10', 'Poziom 10', 'Osiągnij poziom 10', '🌟', 2, c => [c.level, 10]),
  B('l25', 'Poziom 25', 'Osiągnij poziom 25', '💫', 3, c => [c.level, 25]),
  B('q7', 'Dobre nawyki', '7 dni z kompletem zadań dnia', '✅', 1, c => [c.questDays, 7]),
  B('q30', 'Mistrz nawyków', '30 dni z kompletem zadań dnia', '🧠', 2, c => [c.questDays, 30]),
  B('cali50', 'Kalistenik', '50 serii z masą ciała', '🤸', 1, c => [c.calisthenics, 50]),
  B('variety', 'Odkrywca', 'Wykonaj 25 różnych ćwiczeń', '🧭', 1, c => [c.exercisesUsed, 25]),
  B('perfect4', 'Perfekcjonista', '4 tygodnie z celem tygodniowym', '💎', 2, c => [c.perfectWeeks, 4]),
  B('early', 'Ranny ptaszek', 'Trening zaczęty przed 7:00', '🌅', 1, c => [c.earlyBird, 1], true),
  B('night', 'Nocny marek', 'Trening zaczęty po 22:00', '🦉', 1, c => [c.nightOwl, 1], true),
  B('monster', 'Potwór', 'Ponad 10 t w jednym treningu', '👹', 2, c => [Math.floor(c.maxSessionTon / 1000), 10], true),
  B('marathon', 'Maraton', 'Trening dłuższy niż 2 godziny', '⏳', 1, c => [c.longest, 120], true)
];

export interface GameSummary {
  xp: number; level: number; xpInLevel: number; xpNeed: number; rank: string; rankTier: number;
  facts: WorkoutFacts[]; streak: Streak; attrs: Attr[]; cls: PlayerClass; badges: { badge: Badge; cur: number; max: number; done: boolean }[];
  totalTonnage: number; sessions: number; prs: number; season: Season; missionsDone: number; prsByWorkout: Map<string, number>;
}

export interface Season { month: string; label: string; daysLeft: number; sessions: number; goal: number; xp: number; tier: string }

const MONTHS = ['Styczeń', 'Luty', 'Marzec', 'Kwiecień', 'Maj', 'Czerwiec', 'Lipiec', 'Sierpień', 'Wrzesień', 'Październik', 'Listopad', 'Grudzień'];

export function computeGame(st: AppState, now = new Date()): GameSummary {
  const facts = workoutFacts(st);
  const streak = streakInfo(st, now);
  const prsByWorkout = new Map(facts.map(f => [f.workout.id, f.prs.length]));
  const mis = missionXp(st, prsByWorkout);
  let xp = facts.reduce((s, f) => s + workoutXp(f), 0) + questXp(st) + streak.best * 40 + mis.xp;
  let level = 1, rest = xp;
  while (rest >= xpForLevel(level)) { rest -= xpForLevel(level); level++; }
  const bw = st.profile.weight || 75;
  const best: Record<string, number> = {};
  let calisthenics = 0; const used = new Set<string>();
  finishedWorkouts(st).forEach(w => w.exercises.forEach(el => {
    const ex = getExercise(el.exerciseId, st);
    used.add(el.exerciseId);
    best[el.exerciseId] = Math.max(best[el.exerciseId] || 0, best1RM(ex, el.sets, bw));
    if (ex.kind === 'bodyweight' || ex.kind === 'weighted_bw') calisthenics += el.sets.filter(isCounted).length;
  }));
  const active = st.quests.filter(q => q.active);
  const questDays = Object.values(st.questLog).filter(d => active.length > 0 && active.every(q => (d[q.id] || 0) >= q.target)).length;
  const perWeek = new Map<string, Set<string>>();
  facts.forEach(f => { const k = weekKey(parseDate(f.workout.date)); if (!perWeek.has(k)) perWeek.set(k, new Set()); perWeek.get(k)!.add(f.workout.date); });
  const perfectWeeks = Array.from(perWeek.values()).filter(s => s.size >= streak.target).length;
  const hourOf = (w: Workout) => w.startedAt ? new Date(w.startedAt).getHours() : 12;
  const ctx: BadgeCtx = {
    sessions: facts.length, tonnage: facts.reduce((s, f) => s + f.tonnage, 0), prs: facts.reduce((s, f) => s + f.prs.length, 0),
    bestStreak: streak.best, level, questDays, best, bw, calisthenics, exercisesUsed: used.size, perfectWeeks,
    earlyBird: facts.filter(f => !f.workout.legacy && hourOf(f.workout) < 7).length,
    nightOwl: facts.filter(f => !f.workout.legacy && hourOf(f.workout) >= 22).length,
    maxSessionTon: Math.max(0, ...facts.map(f => f.tonnage)), longest: Math.max(0, ...facts.map(f => f.workout.minutes || 0))
  };
  const badges = BADGES.map(b => { const [cur, max] = b.progress(ctx); return { badge: b, cur, max, done: max > 0 && cur >= max }; });
  xp += badges.filter(b => b.done).reduce((s, b) => s + b.badge.tier * 50, 0);
  level = 1; rest = xp;
  while (rest >= xpForLevel(level)) { rest -= xpForLevel(level); level++; }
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
    facts, streak, attrs: attributes(st, facts, streak), cls: playerClass(st), badges,
    totalTonnage: ctx.tonnage, sessions: facts.length, prs: ctx.prs, season, missionsDone: mis.done, prsByWorkout
  };
}
