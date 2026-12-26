// Dopasowanie dowolnego planu do domowego sprzętu (drążek, poręcze, gumy, sztanga łamana):
// drążek 3w1 z poręczami i oparciem, podstawka do pompek z uchwytami, sztanga łamana z 2×5 kg,
// gumy oporowe i plecak na talerze (dociążenie pompek, dipów, przysiadów, podciągania).
import type { Plan } from '../types';
import { getExercise } from '../store';
import type { Muscle } from '../data/exercises';

const SWAP: Record<string, string> = {
  squat: 'squat_backpack', squat_front: 'squat_backpack', squat_goblet: 'squat_backpack', leg_press: 'squat_backpack', squat_bw: 'squat_backpack',
  bulgarian: 'bulgarian_backpack', lunge_bw: 'bulgarian_backpack',
  bench_bb: 'pushup_handles', bench_db: 'pushup_handles', chest_press_m: 'pushup_handles', pushup: 'pushup_handles', pushup_weighted: 'pushup_handles',
  bench_incline_db: 'pushup_handles_decline', bench_incline_bb: 'pushup_handles_decline', bench_incline_smith: 'pushup_handles_decline',
  dips_chest: 'dips_weighted', dips_assisted: 'dips_chest',
  ohp: 'ez_ohp', ohp_db: 'ez_ohp', lateral_db: 'band_lateral',
  deadlift: 'ez_rdl', rdl: 'ez_rdl', rdl_db: 'ez_rdl', single_leg_rdl: 'ez_rdl',
  row_tbar: 'ez_row', row_bb: 'ez_row', row_db: 'ez_row', row_cable: 'ez_row', row_m: 'ez_row', australian_row: 'ez_row',
  lat_pulldown: 'pullup', pullup_weighted: 'pullup_plate_band', chinup_weighted: 'pullup_plate_band', pullup_band: 'pullup',
  curl_db: 'curl_ez', curl_bb: 'curl_ez', curl_band: 'curl_ez',
  pushdown_rope: 'band_pushdown', skullcrusher: 'ez_overhead_ext',
  leg_raise_hang: 'captain_chair', knee_raise_hang: 'captain_chair'
};
const BY_MUSCLE: Record<Muscle, string> = {
  klatka: 'pushup_handles', plecy: 'ez_row', barki: 'ez_ohp', biceps: 'curl_ez', triceps: 'band_pushdown', przedramiona: 'dead_hang',
  brzuch: 'captain_chair', posladki: 'bulgarian_backpack', czworoglowe: 'squat_backpack', dwuglowe: 'ez_rdl', lydki: 'calf_bw',
  kaptury: 'ez_row', calosc: 'burpee'
};
const HOME_EQUIP = new Set(['drazek', 'poręcze', 'kolka', 'paraletki', 'masa', 'gumy']);

export function homeVersion(id: string): string {
  if (SWAP[id]) return SWAP[id];
  const ex = getExercise(id);
  if (HOME_EQUIP.has(ex.equip) || ex.custom) return id;
  return BY_MUSCLE[ex.muscle] || id;
}

/** Kopia planu z ćwiczeniami podmienionymi na domowe. Zwraca też liczbę podmian. */
export function adaptToHome(p: Plan, newId: string): { plan: Plan; swapped: number } {
  let swapped = 0;
  const plan: Plan = {
    ...structuredClone(p), id: newId, preset: false, name: p.name.replace(/ \(dom\)$/, '') + ' (dom)',
    description: 'Wersja domowa: drążek, poręcze, podstawka do pompek, sztanga łamana 2×5 kg, gumy i plecak na talerze.',
    days: p.days.map(d => ({ ...d, id: d.id, name: d.name, exercises: d.exercises.map(e => { const n = homeVersion(e.exerciseId); if (n !== e.exerciseId) swapped++; return { ...e, exerciseId: n }; }) }))
  };
  return { plan, swapped };
}
