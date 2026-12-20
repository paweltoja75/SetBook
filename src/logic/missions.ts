// Misje tygodnia (pomysł z LamboCoin): co tydzień 3 zadania z nagrodą XP, losowane z ziarna tygodnia,
// więc są takie same po ponownym uruchomieniu i dają się policzyć wstecz z historii treningów.
import type { AppState } from '../types';
import { finishedWorkouts, getExercise, parseDate } from '../store';
import { isCounted, setTonnage } from './training';
import { weekKey } from './game';

export interface Mission { id: string; title: string; icon: string; goal: number; unit: string; xp: number }
export interface MissionProgress extends Mission { cur: number; done: boolean }

type Tpl = { id: string; icon: string; title: (g: number) => string; unit: string; goals: number[]; xp: number[]; measure: (c: WeekCtx) => number };
interface WeekCtx { sessions: number; sets: number; tonnage: number; pullReps: number; pushReps: number; legSets: number; questDays: number; prs: number; early: number; exercises: number }

const TPL: Tpl[] = [
  { id: 'sets', icon: '🔁', title: g => `Zrób ${g} serii roboczych`, unit: 'serii', goals: [30, 45, 60], xp: [80, 130, 180], measure: c => c.sets },
  { id: 'ton', icon: '🏗️', title: g => `Podnieś łącznie ${g / 1000} t`, unit: 'kg', goals: [8000, 15000, 25000], xp: [80, 140, 200], measure: c => c.tonnage },
  { id: 'pull', icon: '🧗', title: g => `${g} powtórzeń podciągania`, unit: 'powt.', goals: [40, 70, 100], xp: [70, 120, 170], measure: c => c.pullReps },
  { id: 'push', icon: '🙌', title: g => `${g} pompek lub dipów`, unit: 'powt.', goals: [50, 100, 150], xp: [60, 110, 160], measure: c => c.pushReps },
  { id: 'legs', icon: '🦵', title: g => `${g} serii na nogi`, unit: 'serii', goals: [8, 12, 18], xp: [70, 110, 160], measure: c => c.legSets },
  { id: 'quests', icon: '✅', title: g => `Komplet zadań dnia ${g} razy`, unit: 'dni', goals: [3, 5, 7], xp: [70, 120, 200], measure: c => c.questDays },
  { id: 'pr', icon: '🏆', title: g => g === 1 ? 'Pobij rekord' : `Pobij ${g} rekordy`, unit: 'rekordy', goals: [1, 2, 3], xp: [80, 140, 200], measure: c => c.prs },
  { id: 'early', icon: '🌅', title: () => 'Trening przed 10:00', unit: 'trening', goals: [1, 1, 2], xp: [60, 60, 120], measure: c => c.early },
  { id: 'variety', icon: '🧭', title: g => `${g} różnych ćwiczeń w tygodniu`, unit: 'ćwiczeń', goals: [8, 12, 16], xp: [60, 100, 140], measure: c => c.exercises }
];

function rng(seed: string) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) { h ^= seed.charCodeAt(i); h = Math.imul(h, 16777619); }
  return () => { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return ((h >>> 0) % 10000) / 10000; };
}

/** Trzy misje na dany tydzień; trudność rośnie z liczbą treningów w tygodniu, jaką masz za cel. */
export function missionsFor(week: string, target: number): (Mission & { tpl: Tpl })[] {
  const r = rng('gainform-' + week);
  const pool = TPL.slice();
  const tier = target >= 5 ? 2 : target >= 4 ? 1 : 0;
  const out: (Mission & { tpl: Tpl })[] = [];
  while (out.length < 3 && pool.length) {
    const t = pool.splice(Math.floor(r() * pool.length), 1)[0];
    const tt = Math.min(2, Math.max(0, tier + (r() < 0.3 ? 1 : 0)));
    out.push({ id: t.id, title: t.title(t.goals[tt]), icon: t.icon, goal: t.goals[tt], unit: t.unit, xp: t.xp[tt], tpl: t });
  }
  return out;
}

function weekCtx(st: AppState, week: string, prsByWorkout: Map<string, number>): WeekCtx {
  const bw = st.profile.weight || 75;
  const ws = finishedWorkouts(st).filter(w => weekKey(parseDate(w.date)) === week);
  const c: WeekCtx = { sessions: new Set(ws.map(w => w.date)).size, sets: 0, tonnage: 0, pullReps: 0, pushReps: 0, legSets: 0, questDays: 0, prs: 0, early: 0, exercises: 0 };
  const used = new Set<string>();
  ws.forEach(w => {
    c.prs += prsByWorkout.get(w.id) || 0;
    if (!w.legacy && w.startedAt && new Date(w.startedAt).getHours() < 10) c.early++;
    w.exercises.forEach(el => {
      const ex = getExercise(el.exerciseId, st);
      const sets = el.sets.filter(isCounted);
      if (sets.length) used.add(el.exerciseId);
      c.sets += sets.length;
      c.tonnage += sets.reduce((s, x) => s + setTonnage(ex, x, bw), 0);
      const reps = sets.reduce((s, x) => s + (x.reps || 0), 0);
      if (/pullup|chinup|podciag/.test(el.exerciseId) || (ex.equip === 'drazek' && ex.muscle === 'plecy')) c.pullReps += reps;
      if (/pushup|dips/.test(el.exerciseId)) c.pushReps += reps;
      if (['czworoglowe', 'dwuglowe', 'posladki', 'lydki'].includes(ex.muscle)) c.legSets += sets.length;
    });
  });
  c.exercises = used.size;
  const active = st.quests.filter(q => q.active);
  c.questDays = Object.entries(st.questLog).filter(([d, day]) => weekKey(parseDate(d)) === week && active.length > 0 && active.every(q => (day[q.id] || 0) >= q.target)).length;
  return c;
}

export function missionProgress(st: AppState, week: string, prsByWorkout: Map<string, number>): MissionProgress[] {
  const c = weekCtx(st, week, prsByWorkout);
  return missionsFor(week, st.settings.weeklyTarget || 3).map(({ tpl, ...m }) => { const cur = Math.round(tpl.measure(c)); return { ...m, cur, done: cur >= m.goal }; });
}

/** XP ze wszystkich ukończonych misji (każdy tydzień z aktywnością). */
export function missionXp(st: AppState, prsByWorkout: Map<string, number>): { xp: number; done: number } {
  const weeks = new Set<string>();
  finishedWorkouts(st).forEach(w => weeks.add(weekKey(parseDate(w.date))));
  Object.keys(st.questLog).forEach(d => weeks.add(weekKey(parseDate(d))));
  let xp = 0, done = 0;
  weeks.forEach(wk => missionProgress(st, wk, prsByWorkout).forEach(m => { if (m.done) { xp += m.xp; done++; } }));
  return { xp, done };
}
