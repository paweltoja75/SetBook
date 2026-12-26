import type { AppState, Workout, SetEntry, SetType, PlanExercise, Plan, PlanDay } from '../types';
import { getExercise, finishedWorkouts, parseDate, todayStr } from '../store';
import type { Exercise, Muscle } from '../data/exercises';
import { bwShare, fairLoad, hasLanes, laneOf, wathan, type Lane } from './strength';

export const e1rm = (w: number, reps: number) => (w <= 0 || reps <= 0) ? 0 : reps === 1 ? w : Math.round(w * (1 + reps / 30) * 10) / 10;
export const fmt = (n: number | undefined, d = 1) => n === undefined || isNaN(n) ? '–' : (Math.round(n * 10 ** d) / 10 ** d).toString().replace('.', ',');
export const fmtTon = (kg: number) => kg >= 1000 ? fmt(kg / 1000, 1) + ' t' : Math.round(kg) + ' kg';
export const isCounted = (s: SetEntry) => s.done && s.type !== 'warmup';
/** Nieudana próba: zatwierdzone 0 powtórzeń. Zostaje w historii i objętości, ale nigdy nie jest rekordem. */
export const isFailed = (s: SetEntry) => s.done && s.reps === 0;
/** Czy serię można zapisać: zwraca wartości do zapisania albo komunikat, czego brakuje. Zero powtórzeń = nieudane podejście pod maksa. */
export function checkSet(ex: Exercise, s: SetEntry): { set: Partial<SetEntry>; error?: undefined } | { error: string; set?: undefined } {
  if (ex.kind === 'time') return s.sec ? { set: { sec: s.sec, w: s.w || undefined } } : { error: 'Wpisz czas serii' };
  if (ex.kind === 'cardio') return s.sec || s.km ? { set: { sec: s.sec, km: s.km } } : { error: 'Wpisz minuty lub kilometry' };
  if (s.reps === undefined) return { error: 'Wpisz liczbę powtórzeń' };
  if (s.reps === 0 && (s.type === 'warmup' || s.type === 'drop')) return { error: 'Zero powtórzeń możesz zapisać tylko jako próbę maksa (M)' };
  if (ex.kind === 'weight' && s.w === undefined) return { error: 'Wpisz ciężar' };
  return { set: { reps: s.reps, w: s.w ?? (ex.kind === 'bodyweight' ? undefined : 0), type: s.reps === 0 ? 'max' : s.type } };
}
/** Seria, z której można liczyć wynik (rekord, najlepszy ciężar). */
export const isScored = (s: SetEntry) => isCounted(s) && !isFailed(s);

export function setTonnage(ex: Exercise, s: SetEntry, bw: number) {
  // Tonaż = ciężar zewnętrzny × powtórzenia (jak w starej wersji i w Strong/Hevy); masa ciała się nie dolicza.
  void bw;
  if (!s.done || ex.kind === 'time' || ex.kind === 'cardio' || ex.kind === 'assisted') return 0;
  return (s.w || 0) * (s.reps || 0);
}

export function workoutTonnage(w: Workout, st: AppState) {
  const bw = st.profile.weight || 75;
  return w.exercises.reduce((t, el) => { const ex = getExercise(el.exerciseId, st); return t + el.sets.reduce((a, s) => a + setTonnage(ex, s, bw), 0); }, 0);
}

export interface ExerciseSession { date: string; workoutId: string; sets: SetEntry[]; idea?: boolean } // idea: dodatek spoza własnego planu

/** Dodatek z pomysłów albo jednorazowy wariant: ma osobne podpowiedzi, żeby nie zmieniać ciężarów we własnym planie. */
export const isExtra = (w?: Workout) => !!(w?.idea || w?.variant);

export function exerciseHistory(st: AppState, exerciseId: string, beforeDate?: string, excludeWorkoutId?: string): ExerciseSession[] {
  const out: ExerciseSession[] = [];
  const ws = finishedWorkouts(st).slice().sort((a, b) => b.date.localeCompare(a.date) || (b.finishedAt || 0) - (a.finishedAt || 0));
  for (const w of ws) {
    if (beforeDate && w.date > beforeDate) continue;
    if (excludeWorkoutId && w.id === excludeWorkoutId) continue;
    for (const el of w.exercises) {
      if (el.exerciseId !== exerciseId) continue;
      const sets = el.sets.filter(s => s.done);
      if (sets.length) out.push({ date: w.date, workoutId: w.id, sets, idea: isExtra(w) });
    }
  }
  return out;
}

/**
 * Sesje do porównania z bieżącym treningiem. Dodatki (Workout.idea) są celowo lżejsze, więc nie mogą zaniżać podpowiedzi
 * we własnym planie, i odwrotnie. Gdy jest tylko historia drugiego rodzaju, lepsza taka niż żadna.
 */
export function comparableHistory(st: AppState, exerciseId: string, workoutId?: string): ExerciseSession[] {
  const idea = isExtra(st.workouts.find(w => w.id === workoutId));
  const all = exerciseHistory(st, exerciseId, undefined, workoutId);
  const same = all.filter(h => !!h.idea === idea);
  return same.length ? same : all;
}

/** Wynik serii do porównywania rekordów w obrębie jednego toru (laneOf). Z dodatkowym ciężarem: najpierw kilogramy, przy tych samych powtórzenia. */
export function setScore(ex: Exercise, s: SetEntry): number {
  const n = (ex.kind === 'time' ? s.sec : s.reps) || 0;
  if (hasLanes(ex)) return s.w ? s.w + Math.min(n, 999) / 1000 : n;
  if (ex.kind === 'weight') return s.w || 0;
  if (ex.kind === 'assisted') return -(s.w || 0);
  return s.km || 0;
}

export type Bests = Partial<Record<Lane, SetEntry>>;
/** Najlepsze serie, osobno z dodatkowym ciężarem i bez. Rozgrzewka i nieudane próby się nie liczą. */
export function bestSets(ex: Exercise, sets: SetEntry[]): Bests {
  const out: Bests = {};
  sets.filter(isScored).forEach(s => { const k = laneOf(ex, s), b = out[k]; if (!b || setScore(ex, s) > setScore(ex, b)) out[k] = s; });
  return out;
}

export function best1RM(ex: Exercise, sets: SetEntry[], bw: number) {
  return Math.max(0, ...sets.filter(isCounted).map(s => e1rm(fairLoad(ex, s, bw), s.reps || 0)));
}

/** Siła z sesji w kg (szacowany ciężar na 1 powtórzenie). Przy masie ciała liczy się część masy, którą podnosisz, i dodatkowy ciężar. */
export function strengthKg(ex: Exercise, sets: SetEntry[], bw: number): number {
  if (ex.kind === 'weight') return best1RM(ex, sets, bw);
  if (!bwShare(ex)) return 0;
  return Math.max(0, ...sets.filter(isScored).map(s => wathan(fairLoad(ex, s, bw), s.reps || 0)));
}

export interface StrengthSeries { points: { date: string; y: number }[]; unit: string; note: string }
/** Wykres ćwiczenia od najstarszej sesji. Przy masie ciała tor 'kg' to serie z ciężarem (siła), 'main' bez ciężaru (powtórzenia). */
export function strengthSeries(st: AppState, exerciseId: string, lane: Lane = 'main'): StrengthSeries {
  const ex = getExercise(exerciseId, st);
  const bw = st.profile.weight || 75;
  const h = exerciseHistory(st, exerciseId).map(x => ({ date: x.date, sets: x.sets.filter(s => isScored(s) && laneOf(ex, s) === lane) })).filter(x => x.sets.length).reverse();
  const make = (y: (sets: SetEntry[]) => number, unit: string, note: string) => ({ points: h.map(x => ({ date: x.date, y: y(x.sets) })).filter(p => p.y > 0), unit, note });
  const top = (sets: SetEntry[]) => Math.max(...sets.map(s => setScore(ex, s)));
  if (ex.kind === 'weight') return make(s => best1RM(ex, s, bw), ' kg', 'Szacowany 1RM (kg) z najlepszej serii');
  if (ex.kind === 'assisted') return make(s => strengthKg(ex, s, bw), ' kg', 'Masa ciała minus odciążenie, przeliczone na 1 powtórzenie');
  if (ex.kind === 'time' && lane === 'kg') return bwShare(ex)
    ? make(s => Math.max(...s.map(x => fairLoad(ex, x, bw))), ' kg', 'Najcięższa seria: masa ciała + dodatkowy ciężar')
    : make(s => Math.max(...s.map(x => x.w || 0)), ' kg', 'Największy ciężar w sesji');
  if (ex.kind === 'time') return make(top, ' s', 'Najdłuższa seria bez dodatkowego ciężaru');
  if (hasLanes(ex) && lane === 'main') return make(top, '', 'Najwięcej powtórzeń bez dodatkowego ciężaru');
  if (hasLanes(ex)) return bwShare(ex) ? make(s => strengthKg(ex, s, bw), ' kg', 'Masa ciała + dodatkowy ciężar, przeliczone na 1 powtórzenie') : make(s => Math.max(...s.map(x => x.w || 0)), ' kg', 'Największy ciężar w sesji');
  return make(top, ' km', 'Najlepszy wynik w sesji');
}

export function personalBest(st: AppState, exerciseId: string, excludeWorkoutId?: string): Bests {
  return bestSets(getExercise(exerciseId, st), exerciseHistory(st, exerciseId, undefined, excludeWorkoutId).reverse().flatMap(h => h.sets));
}

/** Rekord w tekście: ciężar, czas albo dystans; przy masie ciała cała seria, np. „15 powt.” lub „+20×5”. */
export function recordLabel(ex: Exercise, s: SetEntry | undefined): string {
  if (!s) return '–';
  if (ex.kind === 'weight') return fmt(s.w || 0) + ' kg';
  if (ex.kind === 'assisted') return '−' + fmt(s.w || 0) + ' kg';
  if (ex.kind === 'cardio') return fmt(s.km || 0) + ' km';
  return setLabel(ex, s);
}
export const recordsLabel = (ex: Exercise, b: Bests) => [b.kg, b.main].filter(s => !!s).map(s => recordLabel(ex, s)).join(' · ') || '–';

export function setLabel(ex: Exercise, s: SetEntry): string {
  if (ex.kind === 'time') return (s.w ? '+' + fmt(s.w) + ' kg × ' : '') + (s.sec || 0) + ' s';
  if (ex.kind === 'cardio') return (s.sec ? Math.round(s.sec / 60) + ' min' : '') + (s.km ? ' ' + fmt(s.km) + ' km' : '');
  if (hasLanes(ex)) return s.w ? '+' + fmt(s.w) + '×' + (s.reps || 0) : (s.reps || 0) + ' powt.';
  const w = ex.kind === 'assisted' ? '−' + fmt(s.w || 0) : fmt(s.w || 0);
  return w + '×' + (s.reps || 0);
}

/** Litera typu serii przed wynikiem w historii: R rozgrzewka, D drop set, U do upadku, M test maksa. */
export const SET_LETTER: Record<SetType, string> = { warmup: 'R', work: '', drop: 'D', failure: 'U', max: 'M' };
export const taggedSetLabel = (ex: Exercise, s: SetEntry) => (SET_LETTER[s.type] ? SET_LETTER[s.type] + ' ' : '') + setLabel(ex, s) + (isFailed(s) ? ' ✗' : '');

/** Ostatnia zaliczona seria robocza przed serią i: jej ciężar przejmuje kolejna seria. Drop set bierze ciężar tylko z wcześniejszego drop setu. */
export function previousSet(sets: SetEntry[], i: number): SetEntry | undefined {
  const drop = sets[i].type === 'drop';
  return sets.slice(0, i).reverse().find(x => isScored(x) && x.type !== 'max' && (x.type === 'drop') === drop);
}

/** Podpowiedź do testu maksa: o krok więcej niż dotychczasowy rekord. */
export function maxAttempt(ex: Exercise, best: SetEntry | undefined, step: number): Pick<SetEntry, 'w' | 'reps' | 'sec'> {
  if (ex.kind === 'cardio') return {};
  if (ex.kind === 'time') return { w: best?.w, sec: best ? (best.sec || 0) + 5 : undefined };
  if (hasLanes(ex) && !best?.w) return { reps: best ? (best.reps || 0) + 1 : undefined };
  if (ex.kind === 'assisted') return { w: best ? Math.max(0, (best.w || 0) - step) : undefined, reps: 1 };
  return { w: best ? (best.w || 0) + step : undefined, reps: 1 };
}

// ---------- silnik progresji ----------
export interface Suggestion { w?: number; reps?: number; sec?: number; kind: 'up' | 'same' | 'down' | 'reps' | 'new'; text: string }

export function increment(ex: Exercise): number {
  if (ex.equip === 'sztanga' || ex.equip === 'smith') return ex.compound && (ex.muscle === 'czworoglowe' || ex.muscle === 'plecy' || ex.muscle === 'posladki' || ex.muscle === 'dwuglowe') ? 5 : 2.5;
  if (ex.equip === 'hantle' || ex.equip === 'kettlebell') return 2;
  if (ex.equip === 'maszyna' || ex.equip === 'wyciag') return ex.compound ? 5 : 2.5;
  return 2.5;
}

export function workingSets(sets: SetEntry[]): { w: number; sets: SetEntry[] } {
  const work = sets.filter(s => s.type === 'work' || s.type === 'failure');
  const cnt = new Map<number, number>();
  work.forEach(s => cnt.set(s.w || 0, (cnt.get(s.w || 0) || 0) + 1));
  let bw = 0, bc = 0;
  cnt.forEach((c, w) => { if (c > bc || (c === bc && w > bw)) { bw = w; bc = c; } });
  return { w: bw, sets: work.filter(s => (s.w || 0) === bw) };
}

/** Podpowiedź w dodatku robionym w pojedynkę: start lżej niż we własnym planie, potem małe kroki z zapasem 2–3 powtórzeń. */
function suggestIdea(ex: Exercise, pe: Pick<PlanExercise, 'sets' | 'repMin' | 'repMax'>, hist: ExerciseSession[]): Suggestion | undefined {
  if (ex.kind !== 'weight') return undefined;
  const last = hist.map(h => ({ ...h, sets: h.sets.filter(s => s.type !== 'max' && !isFailed(s)) })).find(h => workingSets(h.sets).sets.length);
  if (!last) return undefined;
  const { w, sets } = workingSets(last.sets);
  const fixed = pe.repMin === pe.repMax; // 3×8 zamiast 5×5
  if (!last.idea) {
    const nw = Math.round(w * (fixed ? 0.8 : 0.9) / 2.5) * 2.5;
    return nw > 0 ? { w: nw, reps: pe.repMin, kind: 'new', text: 'Lżej niż w Twoim planie (' + fmt(w, 2) + ' kg). Zostaw 2–3 powtórzenia w zapasie' } : undefined;
  }
  if (!fixed) return undefined;
  const rir = Math.min(9, ...sets.map(s => s.rir ?? 9));
  const full = sets.length >= pe.sets && sets.every(s => (s.reps || 0) >= pe.repMax);
  if (!full || rir === 0) return { w: Math.max(0, w - 2.5), reps: pe.repMax, kind: 'down', text: '−2,5 kg: ostatnio ' + (full ? 'bez zapasu' : 'niepełne serie') + ' na ' + fmt(w, 2) + ' kg' };
  if (rir === 1) return { w, reps: pe.repMax, kind: 'same', text: 'Ten sam ciężar: ostatnio został 1 w zapasie' };
  return { w: w + 2.5, reps: pe.repMax, kind: 'up', text: '+2,5 kg, jeśli ostatnio zostały 2–3 w zapasie. Jak został 1, zostań na ' + fmt(w, 2) + ' kg' };
}

export function suggest(st: AppState, pe: Pick<PlanExercise, 'exerciseId' | 'sets' | 'repMin' | 'repMax'>, excludeWorkoutId?: string, lane?: Lane): Suggestion {
  const ex = getExercise(pe.exerciseId, st);
  // lane: gdy sam wybierzesz „Bez ciężaru” albo „Z ciężarem”, porównujemy tylko z takimi seriami
  const all = comparableHistory(st, pe.exerciseId, excludeWorkoutId).map(h => lane ? { ...h, sets: h.sets.filter(s => laneOf(ex, s) === lane) } : h).filter(h => h.sets.length);
  if (st.workouts.find(w => w.id === excludeWorkoutId)?.idea) {
    const s = suggestIdea(ex, pe, all);
    if (s) return s;
  }
  // Pierwszy raz w wariancie: ciężar z własnego planu przeliczony na zakres powtórzeń wariantu, z zapasem.
  if (st.workouts.find(w => w.id === excludeWorkoutId)?.variant && ex.kind === 'weight' && all.length && !all[0].idea) {
    const rm = best1RM(ex, workingSets(all[0].sets).sets, 0), step = ex.equip === 'hantle' ? 2 : 2.5;
    const w = Math.floor(rm * 0.9 / (1 + pe.repMax / 30) / step) * step;
    if (w > 0) return { w, reps: pe.repMax, kind: 'new', text: 'Z Twojego planu, przeliczone na ' + pe.repMax + ' powt.: zacznij od ' + fmt(w) + ' kg' };
  }
  // Test maksa to jednorazowa próba, nie seria robocza, więc nie ustala ciężaru na kolejne treningi.
  const hist = ex.kind === 'cardio' ? all : all.map(h => ({ ...h, sets: h.sets.filter(s => s.type !== 'max' && !isFailed(s)) })).filter(h => h.sets.some(isCounted));
  if (!hist.length) {
    const rm = ex.kind === 'weight' ? Math.max(0, ...all.map(h => best1RM(ex, h.sets, 0))) : 0;
    if (rm > 0) {
      const w = Math.floor(rm * 0.9 / (1 + pe.repMax / 30) / 2.5) * 2.5;
      if (w > 0) return { w, reps: pe.repMax, kind: 'new', text: 'Z Twojego maksa (' + fmt(rm) + ' kg): zacznij od ' + fmt(w) + ' kg' };
    }
    if (ex.kind === 'time') return { sec: pe.repMin, kind: 'new', text: 'Pierwszy raz: zacznij od ' + pe.repMin + ' s' };
    if (ex.kind === 'bodyweight') return { reps: pe.repMin, kind: 'new', text: 'Pierwszy raz: ' + pe.repMin + '–' + pe.repMax + ' powt.' };
    return { reps: pe.repMax, kind: 'new', text: 'Pierwszy raz: dobierz ciężar na ' + pe.repMax + ' powt. z zapasem 2' };
  }
  const last = hist[0];
  if (ex.kind === 'time') {
    const best = Math.max(...last.sets.map(s => s.sec || 0));
    const next = best >= pe.repMax ? best + 5 : best + 5;
    return { sec: next, kind: 'reps', text: 'Ostatnio ' + best + ' s → spróbuj ' + next + ' s' };
  }
  if (ex.kind === 'cardio') return { kind: 'same', text: 'Ostatnio: ' + last.sets.map(s => setLabel(ex, s)).join(', ') };
  if (ex.kind === 'bodyweight') {
    const work = last.sets.filter(isCounted);
    const allTop = work.length >= pe.sets && work.every(s => (s.reps || 0) >= pe.repMax);
    const best = Math.max(0, ...work.map(s => s.reps || 0));
    if (allTop) return { reps: pe.repMax, kind: 'up', text: 'Wszystkie serie na ' + pe.repMax + ': czas na trudniejszy wariant lub dociążenie' };
    return { reps: Math.min(pe.repMax, best + 1), kind: 'reps', text: '+1 powtórzenie względem ostatniego razu (' + best + ')' };
  }
  const { w, sets } = workingSets(last.sets);
  const inc = increment(ex);
  const allTop = sets.length >= pe.sets && sets.every(s => (s.reps || 0) >= pe.repMax);
  const failed = sets.some(s => (s.reps || 0) < pe.repMin);
  let failedBefore = false;
  if (hist[1]) {
    const prev = workingSets(hist[1].sets);
    failedBefore = prev.w === w && prev.sets.some(s => (s.reps || 0) < pe.repMin);
  }
  const lowRir = sets.some(s => s.rir !== undefined && s.rir <= 0);
  const highRir = sets.length > 0 && sets.every(s => s.rir !== undefined && s.rir >= 3);
  if (ex.kind === 'assisted') {
    if (allTop) return { w: Math.max(0, w - inc), reps: pe.repMin, kind: 'up', text: 'Mniej odciążenia: −' + fmt(inc) + ' kg' };
    return { w, reps: pe.repMax, kind: 'same', text: 'To samo odciążenie, dobij do ' + pe.sets + '×' + pe.repMax };
  }
  if (allTop || highRir) {
    const nw = Math.round((w + inc) / 0.5) * 0.5;
    return { w: nw, reps: pe.repMin, kind: 'up', text: '+' + fmt(inc) + ' kg: ostatnio ' + sets.length + '×' + pe.repMax + ' na ' + fmt(w) + ' kg' + (highRir ? ' z dużym zapasem' : '') };
  }
  if (failed && (failedBefore || lowRir)) {
    const nw = Math.max(0, Math.round(w * 0.9 / 2.5) * 2.5);
    return { w: nw, reps: pe.repMax, kind: 'down', text: 'Lżej o 10%: dwa razy poniżej ' + pe.repMin + ' powt.' };
  }
  const best = Math.max(0, ...sets.map(s => s.reps || 0));
  return { w, reps: Math.min(pe.repMax, Math.max(pe.repMin, best)), kind: 'same', text: 'Ten sam ciężar: dobij do ' + pe.sets + '×' + pe.repMax };
}

// ---------- rotacja planu ----------
export function nextDay(st: AppState, plan: Plan): PlanDay {
  const last = finishedWorkouts(st).filter(w => w.planId === plan.id).sort((a, b) => b.date.localeCompare(a.date) || (b.finishedAt || 0) - (a.finishedAt || 0))[0];
  if (!last) return plan.days[0];
  const idx = plan.days.findIndex(d => d.id === last.dayId);
  return plan.days[(idx + 1) % plan.days.length] || plan.days[0];
}

/** 60 min = obowiązkowe, 75 = + jedno opcjonalne, 90+ = wszystko */
export function applyBudget(exs: PlanExercise[], minutes: number): PlanExercise[] {
  // Obowiązkowe zawsze, opcjonalne po kolei, dopóki mieszczą się w czasie.
  const req = exs.filter(e => e.priority === 'req');
  const base = req.length ? req : exs.slice(0, 4);
  const out = [...base];
  for (const e of exs) {
    if (out.includes(e)) continue;
    if (estimateMinutes([...out, e]) > minutes) break;
    out.push(e);
  }
  return exs.filter(e => out.includes(e));
}

export function estimateMinutes(exs: PlanExercise[]): number {
  return Math.round(exs.reduce((t, e) => t + e.sets * ((e.restSec || 120) / 60 + 0.8), 0) + 5);
}

// ---------- objętość i regeneracja partii ----------
export const MUSCLE_RECOVERY_H: Record<Muscle, number> = {
  klatka: 60, plecy: 60, barki: 48, biceps: 48, triceps: 48, przedramiona: 36, brzuch: 36, posladki: 72,
  czworoglowe: 72, dwuglowe: 72, lydki: 36, kaptury: 48, calosc: 48
};

/** Procent regeneracji 0–100 dla każdej partii, liczony z serii z ostatnich 7 dni. */
export function recoveryMap(st: AppState, now = Date.now()): Record<Muscle, number> {
  const fatigue: Partial<Record<Muscle, number>> = {};
  finishedWorkouts(st).forEach(w => {
    const t = w.finishedAt || parseDate(w.date).getTime();
    const hours = (now - t) / 3.6e6;
    if (hours > 24 * 7 || hours < 0) return;
    w.exercises.forEach(el => {
      const ex = getExercise(el.exerciseId, st);
      const n = el.sets.filter(isCounted).length;
      if (!n) return;
      const add = (m: Muscle, f: number) => {
        const rec = MUSCLE_RECOVERY_H[m];
        const left = Math.max(0, 1 - hours / rec);
        fatigue[m] = (fatigue[m] || 0) + n * f * left * 14;
      };
      add(ex.muscle, 1);
      ex.secondary.forEach(m => add(m, 0.5));
    });
  });
  const out = {} as Record<Muscle, number>;
  (Object.keys(MUSCLE_RECOVERY_H) as Muscle[]).forEach(m => { out[m] = Math.max(0, Math.round(100 - Math.min(100, fatigue[m] || 0))); });
  return out;
}

/** Serie robocze na partię w bieżącym tygodniu (pn–nd). */
export function weeklySetsPerMuscle(st: AppState, ref = new Date()): Record<string, number> {
  const mon = new Date(ref); mon.setHours(0, 0, 0, 0); mon.setDate(mon.getDate() - ((mon.getDay() + 6) % 7));
  const from = todayStr(mon);
  const out: Record<string, number> = {};
  finishedWorkouts(st).filter(w => w.date >= from).forEach(w => w.exercises.forEach(el => {
    const ex = getExercise(el.exerciseId, st);
    const n = el.sets.filter(isCounted).length;
    out[ex.muscle] = (out[ex.muscle] || 0) + n;
    ex.secondary.forEach(m => { out[m] = (out[m] || 0) + n * 0.5; });
  }));
  return out;
}

export function platesFor(total: number, bar: number, plates = [25, 20, 15, 10, 5, 2.5, 1.25]) {
  let side = (total - bar) / 2;
  if (side < 0) return null;
  const out: number[] = [];
  plates.forEach(p => { while (side >= p - 1e-9) { out.push(p); side -= p; } });
  return { out, rest: Math.round(side * 100) / 100 };
}

export function warmupSets(workW: number, ex: Exercise): { w: number; reps: number }[] {
  if (ex.kind !== 'weight' || workW < 20) return [];
  const bar = ex.equip === 'sztanga' ? 20 : 0;
  const step = ex.equip === 'hantle' ? 2 : 2.5;
  const res: { w: number; reps: number }[] = [];
  if (bar && workW > 40) res.push({ w: bar, reps: 10 });
  [[0.4, 8], [0.6, 5], [0.8, 3], [0.9, 1]].forEach(([p, r]) => {
    const w = Math.round(workW * p / step) * step;
    if (w > (res[res.length - 1]?.w || 0) && w < workW && w >= (bar || 2)) res.push({ w, reps: r });
  });
  return workW < 50 ? res.slice(-2) : res;
}
