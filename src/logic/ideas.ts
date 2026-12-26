// Pomysły treningowe: co zaproponować dziś i na jakim etapie cyklu 5×5 / 5×3 są główne boje. Tylko odczyt danych.
import type { AppState, IdeaId, PlanExercise } from '../types';
import type { Muscle } from '../data/exercises';
import { finishedWorkouts, getExercise, getPlan, parseDate, todayStr } from '../store';
import { getIdea, IDEA_WEEK } from '../data/ideas';
import { exerciseHistory, fmt, isFailed, recoveryMap, workingSets, type ExerciseSession } from './training';

export const weekdayIdx = (d = new Date()) => (d.getDay() + 6) % 7; // 0 = poniedziałek

/** Daty zrobionych pomysłów w bieżącym tygodniu (pn–nd). */
export function ideasDoneThisWeek(st: AppState, now = new Date()): { id: IdeaId; day: number }[] {
  const mon = new Date(now); mon.setDate(mon.getDate() - weekdayIdx(now));
  const from = todayStr(mon), to = todayStr(now);
  return finishedWorkouts(st).filter(w => w.idea && w.date >= from && w.date <= to).map(w => ({ id: w.idea!, day: weekdayIdx(parseDate(w.date)) }));
}

/** Krótki chwyt w środę dochodzi dopiero po 4 tygodniach od pierwszego treningu chwytu. */
export function gripMiniReady(st: AppState, now = new Date()): boolean {
  const first = finishedWorkouts(st).filter(w => w.idea === 'grip').map(w => w.date).sort()[0];
  return !!first && now.getTime() - parseDate(first).getTime() >= 27.5 * 864e5;
}

export interface TodayIdea { ideas: IdeaId[]; title: string; text: string }

const HEAVY: Partial<Record<IdeaId, Muscle[]>> = { legs: ['czworoglowe', 'dwuglowe'], upper: ['klatka', 'barki'] };

export function todayIdea(st: AppState, now = new Date()): TodayIdea {
  const today = todayStr(now), di = weekdayIdx(now);
  const done = finishedWorkouts(st).filter(w => w.date === today);
  const slot: IdeaId[] = [...IDEA_WEEK[di].ideas];
  const none = (text: string): TodayIdea => ({ ideas: [], title: 'Pomysły treningowe', text });
  if (!slot.length) return none('Dziś bez dodatków, liczy się Twój plan. Następna sugestia w poniedziałek: core i chwyt.');
  if (di === 2 && gripMiniReady(st, now)) slot.push('gripMini');
  if (done.some(w => !w.idea)) return none('Trening na dziś zrobiony, dodatek nie jest potrzebny.');
  const left = slot.filter(id => !done.some(w => w.idea === id));
  if (!left.length) return none('Dzisiejsza sugestia zrobiona ✓');
  const rec = recoveryMap(st, now.getTime());
  if (left.some(id => (HEAVY[id] || []).some(m => rec[m] < 60))) {
    if (done.some(w => w.idea === 'core')) return none('Mięśnie jeszcze się regenerują. Na dziś wystarczy.');
    return { ideas: ['core'], title: 'Sugestia na dziś: Core w domu', text: `${getIdea(left[0])!.short}: mięśnie jeszcze się regenerują, więc lepiej coś lekkiego.` };
  }
  const names = left.map(id => getIdea(id)!.name);
  return { ideas: left, title: 'Sugestia na dziś: ' + names.join(' + '), text: 'Dodatek, jeśli masz siłę i czas. Twój plan zostaje bez zmian.' };
}

// ---------- cykl 5×5 / 5×3 ----------
export interface CycleStatus { exerciseId: string; stage: '5×5' | '5×3' | '3×5' | 'start'; w?: number; stalled: boolean; text: string }

const down25 = (w: number) => Math.floor(w / 2.5 + 1e-9) * 2.5;

/** Etap cyklu z ostatnich dwóch sesji własnego planu. Dodatki i dni „lżej” się nie liczą. */
export function cycleFor(st: AppState, exerciseId: string): CycleStatus {
  const light = new Set(st.workouts.filter(w => w.name.endsWith('(lżej)')).map(w => w.id));
  const hist = exerciseHistory(st, exerciseId).filter(h => !h.idea && !light.has(h.workoutId))
    .map(h => read(h, exerciseId)).filter((x): x is NonNullable<typeof x> => !!x);
  const [a, b] = hist;
  if (!a) return { exerciseId, stage: 'start', stalled: false, text: 'Brak treningów. Zacznij od 5×5.' };
  const kg = (n: number) => fmt(n, 2) + ' kg';
  const again = !a.hit && !!b && !b.hit && b.w === a.w && b.triple === a.triple;
  if (a.triple) {
    if (a.hit) return { exerciseId, stage: '5×3', w: a.w, stalled: false, text: `5×3 na ${kg(a.w)} zrobione. Następnie 5×3 na ${kg(a.w + 2.5)}.` };
    if (again) return { exerciseId, stage: '5×3', w: a.w, stalled: true, text: `Dwa razy niepełne 5×3 na ${kg(a.w)}. Wróć do 5×5 na ${kg(down25(a.w * 0.9))}.` };
    return { exerciseId, stage: '5×3', w: a.w, stalled: false, text: `Niepełne 5×3 na ${kg(a.w)}. Powtórz ten sam ciężar.` };
  }
  const scheme = a.need === 3 ? '3×5' : '5×5';
  if (a.hit) return { exerciseId, stage: scheme, w: a.w, stalled: false, text: `${scheme} na ${kg(a.w)} zrobione. Następnie ${kg(a.w + 2.5)}.` };
  if (again) return { exerciseId, stage: scheme, w: a.w, stalled: true, text: `Zastój: dwa razy niepełne ${scheme} na ${kg(a.w)}. Pomysł: ten sam ciężar, ale 5×3, i dalej +2,5 kg.` };
  return { exerciseId, stage: scheme, w: a.w, stalled: false, text: `Niepełne ${scheme} na ${kg(a.w)}. Powtórz ten sam ciężar.` };
}

function read(h: ExerciseSession, exerciseId: string) {
  const { w, sets } = workingSets(h.sets.filter(s => s.type !== 'max' && !isFailed(s)));
  if (!sets.length || !w) return undefined;
  const reps = sets.map(s => s.reps || 0);
  if (Math.min(...reps) >= 6) return undefined; // lżejsza praca na więcej powtórzeń, np. 3×8 w wolnym treningu
  // Same trójki (co najmniej 3 serie, żadna powyżej 3 powtórzeń) to etap 5×3, a nie nieudane 5×5.
  const triple = sets.length >= 3 && Math.max(...reps) <= 3 && reps.filter(r => r === 3).length >= 2;
  const need = !triple && exerciseId === 'deadlift' && w >= 100 ? 3 : 5;
  const goal = triple ? 3 : 5;
  return { w, triple, need, hit: reps.filter(r => r >= goal).length >= need };
}

/** Ćwiczenia 5×5 z głównego planu. */
export function cycleLifts(st: AppState): string[] {
  const plan = getPlan(st.activePlanId, st);
  const is5 = (e: PlanExercise) => e.sets === 5 && e.repMin === 5 && e.repMax === 5 && getExercise(e.exerciseId, st).kind === 'weight';
  return Array.from(new Set((plan?.days || []).flatMap(d => d.exercises.filter(is5).map(e => e.exerciseId))));
}
