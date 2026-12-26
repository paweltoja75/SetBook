import { useSyncExternalStore } from 'react';
import type { AppState, Workout, ExerciseLog, SetEntry, Plan } from './types';
import { PRESET_PLANS, DEFAULT_QUESTS } from './data/presets';
import { migrateCreatine } from './logic/creatine';
import { EXERCISES, LEGACY_NAME_MAP, builtinExercise, type Exercise } from './data/exercises';

export const STORAGE_KEY = 'setbook_v3';
export const LEGACY_KEY = 'dziennik_treningowy_v2';

export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

export function todayStr(d = new Date()): string {
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}
export function parseDate(s: string): Date {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d, 12);
}

function defaultState(): AppState {
  return {
    version: 3,
    onboarded: false,
    profile: { name: '', sex: 'm', goal: 'sila', experience: 'sredni', daysPerWeek: 3, minutes: 75, place: 'silownia', activity: 'mieszana', equipment: ['sztanga', 'hantle', 'maszyna', 'wyciag', 'drazek'], injuries: [], priorities: [], diet: 'brak' },
    settings: { restSec: 120, autoRest: true, vibrate: true, remindersOn: true, reminderTime: '17:00', waterBar: true, waterRemind: true, waterEveryH: 2, waterFrom: '09:00', waterTo: '21:00', creatineBar: true, creatineRemind: true, creatineFrom: '10:00', creatineG: 5, weeklyTarget: 3, showRir: false, compact: false },
    workouts: [],
    plans: PRESET_PLANS.map(p => structuredClone(p)),
    activePlanId: 'preset_ab',
    customExercises: [],
    quests: DEFAULT_QUESTS.map(q => ({ ...q })),
    questLog: {},
    body: [],
    game: { freezes: 1, freezeUsedWeeks: [], seenBadges: [] },
    friends: [],
    meals: [],
    tools: [],
    journal: [],
    health: { connected: false }
  };
}

// ---------- przeniesienie danych ze starej wersji (dziennik_treningowy_v2) ----------
interface LegacyRow { w?: number | string; r?: number | string; done?: boolean; type?: string }
interface LegacyLog { planId?: string; mainLift?: string; notes?: string; workoutMinutes?: number; startedAt?: number; finishedAt?: number; entries?: Record<string, { _name: string; rows?: LegacyRow[] }> }
interface LegacyState { logs?: Record<string, LegacyLog>; customPlans?: { id: string; name: string; exercises: { name: string; sets?: number; targetReps?: number }[] }[]; profile?: Record<string, unknown>; settings?: Record<string, unknown> }

export function migrateLegacy(legacy: LegacyState, base: AppState): { state: AppState; days: number } {
  const st = base;
  const custom = new Map(st.customExercises.map(e => [e.name, e]));
  const findOrCreate = (name: string): string => {
    const mapped = LEGACY_NAME_MAP[name];
    if (mapped) return mapped;
    const exact = EXERCISES.find(e => e.name.toLowerCase() === name.toLowerCase());
    if (exact) return exact.id;
    let c = custom.get(name);
    if (!c) {
      c = { id: 'custom_' + uid(), name, muscle: 'calosc', secondary: [], equip: 'inne', kind: 'weight', level: 1, compound: false, custom: true };
      custom.set(name, c);
      st.customExercises.push(c);
    }
    return c.id;
  };
  const planNames: Record<string, string> = {};
  (legacy.customPlans || []).forEach(cp => { planNames[cp.id] = cp.name; });
  let days = 0;
  const existing = new Set(st.workouts.map(w => w.date + '|' + w.name));
  Object.keys(legacy.logs || {}).sort().forEach(date => {
    const l = legacy.logs![date];
    const exercises: ExerciseLog[] = [];
    Object.values(l.entries || {}).forEach(ent => {
      const sets: SetEntry[] = (ent.rows || [])
        .filter(r => r.done && Number(r.r) > 0)
        .map(r => ({ id: uid(), w: Number(r.w) || 0, reps: Number(r.r) || 0, type: r.type === 'warm' ? 'warmup' : r.type === 'drop' ? 'drop' : 'work', done: true }));
      if (sets.length) exercises.push({ id: uid(), exerciseId: findOrCreate(ent._name), sets });
    });
    if (!exercises.length) return;
    const name = l.planId === 'A' ? 'Trening A' : l.planId === 'B' ? 'Trening B' : (planNames[l.planId || ''] || 'Trening');
    if (existing.has(date + '|' + name)) return;
    const w: Workout = {
      id: uid(), date, name, exercises, notes: l.notes || '', legacy: true,
      planId: (l.planId === 'A' || l.planId === 'B') ? 'preset_ab' : undefined,
      dayId: (l.planId === 'A' || l.planId === 'B') ? l.planId : undefined,
      minutes: typeof l.workoutMinutes === 'number' ? l.workoutMinutes : undefined,
      startedAt: l.startedAt, finishedAt: l.finishedAt || parseDate(date).getTime()
    };
    st.workouts.push(w);
    days++;
  });
  st.workouts.sort((a, b) => a.date.localeCompare(b.date));
  // własne plany ze starej wersji
  (legacy.customPlans || []).forEach(cp => {
    const id = 'legacy_' + cp.id;
    if (st.plans.some(p => p.id === id)) return;
    st.plans.push({ id, name: cp.name, days: [{ id: 'D1', name: cp.name, exercises: cp.exercises.map(e => ({ exerciseId: findOrCreate(e.name), sets: e.sets || 3, repMin: e.targetReps || 8, repMax: e.targetReps || 8, priority: 'req' as const })) }] });
  });
  const p = legacy.profile || {};
  if (p.weight) st.profile.weight = Number(p.weight);
  if (p.height) st.profile.height = Number(p.height);
  if (p.age) st.profile.age = Number(p.age);
  if (p.sex === 'k' || p.sex === 'f') st.profile.sex = 'k';
  if (typeof p.name === 'string' && p.name) st.profile.name = p.name;
  return { state: st, days };
}

function load(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as AppState;
      const def = defaultState();
      // uzupełnij brakujące pola po aktualizacjach
      const st: AppState = { ...def, ...parsed, profile: { ...def.profile, ...parsed.profile }, settings: { ...def.settings, ...parsed.settings }, game: { ...def.game, ...parsed.game }, health: { ...def.health, ...parsed.health } };
      DEFAULT_QUESTS.forEach(dq => { if (!st.quests.some(q => q.id === dq.id)) st.quests.push({ ...dq }); });
      PRESET_PLANS.forEach(pp => { if (!st.plans.some(p => p.id === pp.id)) st.plans.push(structuredClone(pp)); });
      // „Dom bez sprzętu” miał kiedyś podciąganie. Gotowych planów nie da się edytować, więc zapisaną kopię można bezpiecznie odświeżyć.
      st.plans = st.plans.map(p => p.id === 'preset_home' && p.preset ? structuredClone(PRESET_PLANS.find(x => x.id === p.id)!) : p);
      return migrateCreatine(st);
    }
    const legacyRaw = localStorage.getItem(LEGACY_KEY);
    if (legacyRaw && !localStorage.getItem('setbook_legacy_migrated')) {
      const { state } = migrateLegacy(JSON.parse(legacyRaw), defaultState());
      state.onboarded = true;
      localStorage.setItem('setbook_legacy_migrated', '1');
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      return state;
    }
  } catch (e) {
    console.error('Błąd odczytu danych', e);
  }
  return defaultState();
}

let state: AppState = load();
const listeners = new Set<() => void>();
let saveTimer: number | undefined;

function persist() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (e) {
    console.error('Nie udało się zapisać', e);
  }
}

export function getState(): AppState { return state; }

/** Zmiana stanu: przekaż funkcję, która modyfikuje kopię roboczą. */
export function update(fn: (draft: AppState) => void) {
  const draft = structuredClone(state);
  fn(draft);
  state = draft;
  clearTimeout(saveTimer);
  saveTimer = window.setTimeout(persist, 150);
  listeners.forEach(l => l());
}

export function replaceState(next: AppState) {
  state = next;
  persist();
  listeners.forEach(l => l());
}

export function flush() { clearTimeout(saveTimer); persist(); }
window.addEventListener('pagehide', flush);
document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); });

export function useStore<T>(sel: (s: AppState) => T): T {
  return useSyncExternalStore(cb => { listeners.add(cb); return () => listeners.delete(cb); }, () => sel(state));
}

export function freshState(): AppState { return defaultState(); }

// ---------- pomocnicze ----------
export function getExercise(id: string, st: AppState = state): Exercise {
  return builtinExercise(id) || st.customExercises.find(e => e.id === id) ||
    { id, name: 'Nieznane ćwiczenie', muscle: 'calosc', secondary: [], equip: 'inne', kind: 'weight', level: 1, compound: false };
}
export function allExercises(st: AppState = state): Exercise[] { return EXERCISES.concat(st.customExercises); }
export function getPlan(id: string, st: AppState = state): Plan | undefined { return st.plans.find(p => p.id === id); }
export function finishedWorkouts(st: AppState = state): Workout[] {
  return st.workouts.filter(w => w.finishedAt && w.exercises.some(e => e.sets.some(s => s.done)));
}
