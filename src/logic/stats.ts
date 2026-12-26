// Liczniki z całej historii: treningi, nawyki, narzędzia, dieta. Z nich korzystają odznaki i motywy.
import type { AppState, DayTag, ToolKind, Workout } from '../types';
import { finishedWorkouts, getExercise, parseDate, todayStr } from '../store';
import { isCounted, isFailed } from './training';
import type { WorkoutFacts } from './game';
import { EXTRAS } from '../data/extras';

export interface Stats {
  sessions: number; tonnage: number; hard: number; sets: number; reps: number; minutes: number; exercises: number; missions: number;
  failure: number; drops: number; supersets: number; maxTests: number; prs: number; ratio: Record<'squat' | 'bench_bb' | 'deadlift' | 'ohp', number>; big3: number;
  muscle: Record<string, number>; pullReps: number; pushReps: number; dipReps: number; bwSets: number; holdMin: number; cardioKm: number;
  bestStreak: number; perfectWeeks: number; level: number; bestSeason: number; months: number; friends: number;
  tags: Record<DayTag, number>; weekend: number; monday: number; early: number; night: number; maxTon: number; marathons: number; comebacks: number;
  holidays: number; friday13: number; doubleDays: number; maxMuscles: number; idealDays: number;
  waterDays: number; liters: number; waterRun: number; sleepNights: number; sleepRun: number; steps: number; steps10: number; stepsBest: number;
  tool: Record<ToolKind, number>; journalDays: number; calmRun: number;
  proteinDays: number; meals: number; fullMealDays: number; weighIns: number; creatineDays: number;
  questDays: number; extras: number; extra: Record<string, number>;
}

/** Mocny trening: dużo serii roboczych albo duży tonaż. */
export const HARD_SETS = 25, HARD_KG = 8000;
const SLEEP_H = 7;
const EXTRA_ID = new Map(EXTRAS.map(e => [e.title, e.id]));

/** Najdłuższy ciąg kolejnych dni na liście dat RRRR-MM-DD. */
export function longestRun(dates: Iterable<string>): number {
  let best = 0, run = 0, prev = '';
  Array.from(new Set(dates)).sort().forEach(d => {
    if (prev) { const n = parseDate(prev); n.setDate(n.getDate() + 1); run = todayStr(n) === d ? run + 1 : 1; } else run = 1;
    prev = d; best = Math.max(best, run);
  });
  return best;
}

interface Base { facts: WorkoutFacts[]; best: Record<string, number>; bw: number; bestStreak: number; perfectWeeks: number; level: number; missions: number; bestSeason: number }

export function lifeStats(st: AppState, base: Base): Stats {
  const { facts, best, bw } = base;
  const s: Stats = {
    sessions: facts.length, tonnage: 0, hard: 0, sets: 0, reps: 0, minutes: 0, exercises: 0, missions: base.missions, failure: 0, drops: 0, supersets: 0, maxTests: 0, prs: 0,
    ratio: { squat: (best.squat || 0) / bw, bench_bb: (best.bench_bb || 0) / bw, deadlift: (best.deadlift || 0) / bw, ohp: (best.ohp || 0) / bw },
    big3: (best.squat || 0) + (best.bench_bb || 0) + (best.deadlift || 0),
    muscle: {}, pullReps: 0, pushReps: 0, dipReps: 0, bwSets: 0, holdMin: 0, cardioKm: 0,
    bestStreak: base.bestStreak, perfectWeeks: base.perfectWeeks, level: base.level, bestSeason: base.bestSeason, months: 0, friends: st.friends.length,
    tags: { rain: 0, weak: 0, frost: 0, heat: 0 }, weekend: 0, monday: 0, early: 0, night: 0, maxTon: 0, marathons: 0, comebacks: 0,
    holidays: 0, friday13: 0, doubleDays: 0, maxMuscles: 0, idealDays: 0,
    waterDays: 0, liters: 0, waterRun: 0, sleepNights: 0, sleepRun: 0, steps: 0, steps10: 0, stepsBest: 0,
    tool: { meditate: 0, breath: 0, focus: 0, stretch: 0 }, journalDays: 0, calmRun: 0,
    proteinDays: 0, meals: 0, fullMealDays: 0, weighIns: new Set(st.body.map(x => x.date)).size, creatineDays: 0, questDays: 0, extras: 0, extra: {}
  };
  const used = new Set<string>(), months = new Set<string>(), perDay = new Map<string, number>();
  const tonnage = new Map(facts.map(f => [f.workout.id, f.tonnage]));
  const hour = (w: Workout) => w.legacy || !w.startedAt ? 12 : new Date(w.startedAt).getHours();
  finishedWorkouts(st).forEach(w => {
    const ton = tonnage.get(w.id) || 0, worked = new Set<string>();
    let sets = 0;
    w.exercises.forEach(el => {
      const ex = getExercise(el.exerciseId, st), done = el.sets.filter(isCounted);
      if (!done.length) return;
      used.add(el.exerciseId); sets += done.length;
      s.muscle[ex.muscle] = (s.muscle[ex.muscle] || 0) + done.length;
      if (ex.muscle !== 'calosc') worked.add(ex.muscle);
      const reps = done.reduce((a, x) => a + (x.reps || 0), 0);
      if (ex.kind === 'cardio') s.cardioKm += done.reduce((a, x) => a + (x.km || 0), 0);
      else if (ex.kind === 'time') s.holdMin += done.reduce((a, x) => a + (x.sec || 0), 0) / 60;
      else s.reps += reps;
      if (ex.kind === 'bodyweight' || ex.kind === 'weighted_bw') s.bwSets += done.length;
      if (/^(pullup|chinup)/.test(el.exerciseId)) s.pullReps += reps;
      if (/pushup/.test(el.exerciseId)) s.pushReps += reps;
      if (/^(bench_)?dips/.test(el.exerciseId)) s.dipReps += reps;
      done.forEach(x => { if (x.type === 'failure') s.failure++; if (x.type === 'drop') s.drops++; if (x.type === 'max' && !isFailed(x)) s.maxTests++; });
    });
    s.sets += sets; s.tonnage += ton; s.minutes += w.minutes || 0;
    if (sets >= HARD_SETS || ton >= HARD_KG) s.hard++;
    if (w.exercises.some(e => e.superset)) s.supersets++;
    (w.tags || []).forEach(t => { s.tags[t]++; });
    s.maxTon = Math.max(s.maxTon, ton); s.maxMuscles = Math.max(s.maxMuscles, worked.size);
    if ((w.minutes || 0) > 120) s.marathons++;
    if (hour(w) < 7 && hour(w) >= 3) s.early++;
    if (hour(w) >= 22 || hour(w) < 3) s.night++;
    const d = parseDate(w.date), wd = d.getDay();
    if (wd === 0 || wd === 6) s.weekend++;
    if (wd === 1) s.monday++;
    if (wd === 5 && d.getDate() === 13) s.friday13++;
    if (/-(12-(24|25|26|31)|01-01)$/.test(w.date)) s.holidays++;
    months.add(w.date.slice(0, 7)); perDay.set(w.date, (perDay.get(w.date) || 0) + 1);
  });
  s.exercises = used.size; s.months = months.size; s.prs = facts.reduce((a, f) => a + f.prs.length, 0);
  s.doubleDays = Array.from(perDay.values()).filter(n => n > 1).length;
  const days = Array.from(perDay.keys()).sort();
  days.forEach((d, i) => { if (i && (parseDate(d).getTime() - parseDate(days[i - 1]).getTime()) / 864e5 > 10.5) s.comebacks++; });

  // narzędzia i dziennik
  const calm = new Set<string>();
  (st.tools || []).forEach(t => { s.tool[t.tool] = (s.tool[t.tool] || 0) + t.min; if (t.tool === 'meditate' || t.tool === 'breath') calm.add(t.date); });
  s.calmRun = longestRun(calm);
  s.journalDays = new Set((st.journal || []).map(j => j.date)).size;

  // zadania dnia
  const target = (id: string, def: number) => st.quests.find(q => q.id === id)?.target || def;
  const water = target('water', 2.5), protein = target('protein', 130), creatine = target('creatine', 1);
  const active = st.quests.filter(q => q.active), wet: string[] = [], slept: string[] = [];
  Object.entries(st.questLog).forEach(([d, l]) => {
    s.liters += l.water || 0; s.steps += l.steps || 0; s.stepsBest = Math.max(s.stepsBest, l.steps || 0);
    if ((l.water || 0) >= water) wet.push(d);
    if ((l.sleep || 0) >= SLEEP_H) slept.push(d);
    if ((l.steps || 0) >= 10000) s.steps10++;
    if ((l.protein || 0) >= protein) s.proteinDays++;
    if ((l.creatine || 0) >= creatine) s.creatineDays++;
    if (active.length && active.every(q => (l[q.id] || 0) >= q.target)) { s.questDays++; if (perDay.has(d) && calm.has(d)) s.idealDays++; }
  });
  s.waterDays = wet.length; s.waterRun = longestRun(wet); s.sleepNights = slept.length; s.sleepRun = longestRun(slept);

  // dieta i dodatkowe zadania
  const mealDays = new Map<string, number>();
  (st.meals || []).forEach(m => mealDays.set(m.date, (mealDays.get(m.date) || 0) + 1));
  s.meals = (st.meals || []).length; s.fullMealDays = Array.from(mealDays.values()).filter(n => n >= 3).length;
  (st.extras || []).forEach(x => { s.extras++; const id = EXTRA_ID.get(x.title) || x.title; s.extra[id] = (s.extra[id] || 0) + 1; });
  return s;
}
