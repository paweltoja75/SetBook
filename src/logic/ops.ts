import type { AppState, IdeaId, ExerciseLog, PlanDay, PlanExercise, SetEntry, Workout } from '../types';
import { getExercise, getPlan, getState, migrateLegacy, replaceState, freshState, todayStr, uid, update, STORAGE_KEY } from '../store';
import { getIdea, ideaDay, type Idea } from '../data/ideas';
import { migrateCreatine } from './creatine';
import { applyBudget, comparableHistory } from './training';
import { copySupersets, link, supersetsAllowed } from './superset';
import { autoBackup, cancelNotifications, N_REST, N_WORKOUT, notifyOngoing, scheduleReminders, N_REMIND } from '../native';

const emptySet = (type: SetEntry['type'] = 'work'): SetEntry => ({ id: uid(), type, done: false });

export function makeLog(pe: Pick<PlanExercise, 'exerciseId' | 'sets' | 'repMin' | 'repMax'>): ExerciseLog {
  return { id: uid(), exerciseId: pe.exerciseId, sets: Array.from({ length: pe.sets }, () => emptySet()), target: { sets: pe.sets, repMin: pe.repMin, repMax: pe.repMax } };
}

/** Start treningu z dnia planu. Serie są PUSTE: podpowiedzi to tylko placeholdery, nic nie jest zapisywane z góry. */
export function startWorkout(planId: string | undefined, day: PlanDay | undefined, minutes: number, light = false, idea?: Idea, variant = false): string {
  const id = uid();
  update(st => {
    // „Słabszy dzień” (pomysł z NeuroMove): tylko obowiązkowe ćwiczenia i o jedną serię mniej
    const exs = (day ? applyBudget(day.exercises, light ? 60 : minutes) : []).map(e => light ? { ...e, sets: Math.max(2, e.sets - 1) } : e);
    const w: Workout = {
      id, date: todayStr(), name: day ? day.name + (light ? ' (lżej)' : '') : 'Wolny trening', planId, dayId: idea ? undefined : day?.id, idea: idea?.id, ...(variant ? { variant } : {}), ...(light ? { tags: ['weak' as const] } : {}),
      startedAt: Date.now(), exercises: exs.map(makeLog)
    };
    if (idea?.pair) {
      const [a, b] = idea.pair.map(x => w.exercises.find(e => e.exerciseId === x));
      if (a && b) link(w, a.id, b.id);
    } else if (supersetsAllowed(w)) {
      const prev = st.workouts.filter(x => x.finishedAt && x.planId === planId && x.dayId === day?.id && day).sort((a, b) => (b.finishedAt || 0) - (a.finishedAt || 0))[0];
      if (prev) copySupersets(prev, w);
    }
    st.workouts.push(w);
    st.activeWorkoutId = id;
  });
  const plan = planId ? getPlan(planId) : undefined;
  notifyOngoing((day?.name || 'Trening') + ' trwa', (plan?.name || 'GainForm') + ' · dotknij, aby wrócić');
  return id;
}

/** Jeden dzień z dowolnego planu, bez zmiany planu głównego. Gdy to nie jest plan główny ani domowy, trening ma osobne podpowiedzi. */
export function startPlanDay(planId: string, day: PlanDay) {
  const st = getState();
  startWorkout(planId, day, Infinity, false, undefined, planId !== st.activePlanId && planId !== st.settings.homePlanId);
}

/** Start dodatku z pomysłów. Bez planId i dayId, więc nie przesuwa rotacji własnego planu. */
export function startIdea(id: IdeaId) {
  const idea = getIdea(id);
  if (idea) startWorkout(undefined, ideaDay(idea), Infinity, false, idea);
}

export function activeWorkout(st: AppState = getState()): Workout | undefined {
  return st.activeWorkoutId ? st.workouts.find(w => w.id === st.activeWorkoutId) : undefined;
}

export function editWorkout(id: string, fn: (w: Workout) => void) {
  update(st => { const w = st.workouts.find(x => x.id === id); if (w) fn(w); });
}

export function addSet(wid: string, logId: string, type: SetEntry['type'] = 'work') {
  editWorkout(wid, w => { const l = w.exercises.find(e => e.id === logId); if (l) l.sets.push(emptySet(type)); });
}

/** Ostatnia sesja ćwiczenia: serie do podpowiedzi (placeholdery) w kolejnych wierszach. */
export function lastSets(st: AppState, exerciseId: string, excludeId?: string): SetEntry[] {
  const h = comparableHistory(st, exerciseId, excludeId);
  return h[0]?.sets || [];
}

/** Zakończenie: puste lub niezaliczone serie są usuwane, więc w historii zostaje tylko to, co naprawdę zrobiłeś. */
export function finishWorkout(id: string): Workout | undefined {
  let out: Workout | undefined;
  update(st => {
    const w = st.workouts.find(x => x.id === id);
    if (!w) return;
    w.exercises.forEach(e => { e.sets = e.sets.filter(s => s.done); });
    w.exercises = w.exercises.filter(e => e.sets.length);
    w.finishedAt = Date.now();
    w.minutes = Math.max(1, Math.round((w.finishedAt - (w.startedAt || w.finishedAt)) / 60000));
    if (!w.exercises.length) st.workouts = st.workouts.filter(x => x.id !== id);
    st.activeWorkoutId = undefined;
    out = w.exercises.length ? structuredClone(w) : undefined;
  });
  cancelNotifications([N_WORKOUT, N_REST]);
  backupNow();
  return out;
}

export function discardWorkout(id: string) {
  update(st => { st.workouts = st.workouts.filter(w => w.id !== id); if (st.activeWorkoutId === id) st.activeWorkoutId = undefined; });
  cancelNotifications([N_WORKOUT, N_REST]);
}

export function deleteWorkout(id: string) {
  update(st => { st.workouts = st.workouts.filter(w => w.id !== id); });
}

// ---------- kopia zapasowa ----------
export function exportJson(): string {
  const st = structuredClone(getState());
  delete st.settings.geminiKey; // klucz AI zostaje tylko w telefonie
  return JSON.stringify({ app: 'GainForm', format: 3, exportedAt: new Date().toISOString(), data: st }, null, 1);
}

export async function backupNow() {
  const ok = await autoBackup(exportJson());
  if (ok) update(st => { st.settings.lastBackupAt = Date.now(); });
}

/** Import: przyjmuje kopię GainForm 3, starą kopię (dziennik v2) lub surowy stan. Dane łączone, nic nie ginie. */
export function importText(text: string): { ok: boolean; msg: string } {
  let obj: unknown;
  try { obj = JSON.parse(text.trim()); } catch { return { ok: false, msg: 'To nie jest poprawny plik kopii (JSON).' }; }
  const o = obj as Record<string, unknown>;
  try { localStorage.setItem(STORAGE_KEY + '_przed_importem', JSON.stringify(getState())); } catch { /* brak miejsca */ }
  const data = (o && (o.app === 'GainForm' || o.app === 'SetBook') && o.data) ? o.data as Record<string, unknown> : o;
  if (data && data.version === 3 && Array.isArray(data.workouts)) {
    const incoming = data as unknown as AppState;
    const cur = getState();
    const merged: AppState = { ...freshState(), ...incoming, profile: { ...freshState().profile, ...incoming.profile }, settings: { ...freshState().settings, ...incoming.settings }, friends: incoming.friends || [] };
    const ids = new Set(merged.workouts.map(w => w.id));
    cur.workouts.forEach(w => { if (!ids.has(w.id)) merged.workouts.push(w); });
    merged.workouts.sort((a, b) => a.date.localeCompare(b.date));
    const mids = new Set((merged.meals || []).map(m => m.id));
    merged.meals = [...(merged.meals || []), ...(cur.meals || []).filter(m => !mids.has(m.id))];
    const tipIds = new Set((merged.experts?.saved || []).map(t => t.id));
    if (cur.experts) merged.experts = { ...cur.experts, ...merged.experts, saved: [...(merged.experts?.saved || []), ...cur.experts.saved.filter(t => !tipIds.has(t.id))], no: merged.experts?.no || cur.experts.no };
    // Odblokowane motywy nie giną przy wczytaniu starszej kopii.
    if (cur.game.themes || merged.game.themes) merged.game = { ...merged.game, themes: Array.from(new Set([...(merged.game.themes || []), ...(cur.game.themes || [])])) };
    if (cur.settings.geminiKey) merged.settings.geminiKey = cur.settings.geminiKey;
    merged.onboarded = true;
    migrateCreatine(merged);
    replaceState(merged);
    return { ok: true, msg: 'Wczytano kopię: ' + merged.workouts.length + ' treningów.' };
  }
  const legacy = (o && (o.logs || o.customPlans)) ? o : (o && o.data && (o.data as Record<string, unknown>).logs) ? o.data as Record<string, unknown> : null;
  if (legacy) {
    const base = structuredClone(getState());
    const { state, days } = migrateLegacy(legacy as Parameters<typeof migrateLegacy>[0], base);
    state.onboarded = true;
    replaceState(state);
    return { ok: true, msg: 'Przeniesiono ' + days + ' dni treningowych ze starej wersji.' };
  }
  return { ok: false, msg: 'Nie rozpoznano formatu kopii.' };
}

export function csvExport(st: AppState): string {
  const q = (v: string | number | undefined) => { const s = v === undefined ? '' : String(v); return /[",;\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  const rows = [['data', 'trening', 'cwiczenie', 'seria', 'typ', 'kg', 'powt', 'sek', 'rir'].join(';')];
  st.workouts.filter(w => w.finishedAt).forEach(w => w.exercises.forEach(e => e.sets.forEach((s, i) => {
    rows.push([w.date, w.name, getExercise(e.exerciseId, st).name, i + 1, s.type, s.w, s.reps, s.sec, s.rir].map(q).join(';'));
  })));
  return rows.join('\n');
}

// ---------- przypomnienia ----------
export function refreshReminders(st: AppState = getState()) {
  if (!st.settings.remindersOn) { scheduleReminders([]); return; }
  const [hh, mm] = st.settings.reminderTime.split(':').map(Number);
  const trainedToday = st.workouts.some(w => w.date === todayStr() && w.finishedAt);
  const list: { id: number; title: string; body: string; at: Date }[] = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(); d.setDate(d.getDate() + i); d.setHours(hh, mm, 0, 0);
    if (d.getTime() < Date.now() + 60000) continue;
    if (i === 0 && trainedToday) continue;
    list.push({ id: N_REMIND + i, title: 'Czas na trening 🔥', body: 'Seria czeka. Nawet krótki trening się liczy.', at: d });
  }
  scheduleReminders(list);
}
