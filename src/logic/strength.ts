// Ciężar serii razem z masą ciała i siła z powtórzeń. Źródła wzorów są opisane w power.ts.
import type { SetEntry } from '../types';
import type { Exercise } from '../data/exercises';

// Pompki: zmierzone siły nacisku (Ebben i in. 2011). Zwis i podpór na rękach: prawie całe ciało, bez dłoni i przedramion.
// Nowsze ćwiczenia mają tę wartość przy sobie w bazie (pole bw w data/exercises.ts).
// 0 = przyrząd, w którym nie dźwigasz ciała. Sztanga, hantle, wyciągi i maszyny (kind 'weight') liczą tylko swój ciężar.
const BW_SHARE: Record<string, number> = {
  dips_chest: 0.95, dips_triceps: 0.95, dips_weighted: 0.95, dips_assisted: 0.95, gripper: 0, wrist_roller: 0,
  pushup: 0.64, pushup_wide: 0.64, pushup_diamond: 0.64, pushup_weighted: 0.64, pushup_handles: 0.64, pushup_rings: 0.64, pushup_clap: 0.64,
  pushup_knee: 0.49, pushup_incline: 0.55, pushup_decline: 0.74, pushup_handles_decline: 0.74, pushup_archer: 0.8, pseudo_planche_pu: 0.75,
  pike_pushup: 0.7, hspu_wall: 0.9, bench_dips: 0.6, triceps_ext_bw: 0.6,
  australian_row: 0.6, rings_row: 0.6, hyperext: 0.5, hyperext_w: 0.5, scap_pullup: 0.95, pullup_negative: 0.95,
  squat_bw: 0.88, squat_backpack: 0.88, jump_squat: 0.88, lunge_bw: 0.88, bulgarian_backpack: 0.88, pistol: 0.88, shrimp_squat: 0.88,
  glute_bridge: 0.5, nordic_curl: 0.6, calf_bw: 0.97,
  leg_raise_hang: 0.32, knee_raise_hang: 0.32, toes_to_bar: 0.32, leg_raise_lying: 0.32, captain_chair: 0.32, dragon_flag: 0.5, ab_wheel: 0.5, crunch: 0.3, russian_twist: 0.3
};
const DEFAULT_BY_MUSCLE: Record<string, number> = { plecy: 0.95, klatka: 0.64, triceps: 0.95, barki: 0.7, czworoglowe: 0.88, posladki: 0.5, dwuglowe: 0.6, lydki: 0.97, brzuch: 0.32 };

// Ćwiczenia na czas: jaką część ciała utrzymujesz. Zwis, podpór, wagi, planche i stanie na rękach: prawie całe ciało.
const HOLD_SHARE: [RegExp, number][] = [
  [/^side_plank/, 0.5], [/^plank_bear|^plank_reverse/, 0.6], [/^plank/, 0.64], [/^planche_lean$/, 0.75], [/^(wall_sit|squat_bw)/, 0.88],
  [/lever|planche|hang|_hold$|support|^l_sit|l_sit_|lsit|flag|handstand|cross|frog|maltese|dips_walk|shoulder_stand/, 0.95]
];
const NOT_BODY = /^(hollow|farmers|bridge)/; // przyrząd albo leżenie na podłodze: nic się nie dolicza

/** Jaka część masy ciała jest podnoszona lub utrzymywana w ćwiczeniu z masą ciała (0 = nie dotyczy). */
export function bwShare(ex: Exercise): number {
  if (ex.kind === 'time') return ex.bw ?? (NOT_BODY.test(ex.id) ? 0 : HOLD_SHARE.find(([re]) => re.test(ex.id))?.[1] ?? 0);
  if (ex.kind !== 'bodyweight' && ex.kind !== 'weighted_bw' && ex.kind !== 'assisted') return 0;
  if (ex.equip === 'gumy') return 0; // opór gumy jest nieznany
  return ex.bw ?? BW_SHARE[ex.id] ?? DEFAULT_BY_MUSCLE[ex.muscle] ?? 0.7;
}

/** Zdanie o masie ciała do opisu ćwiczenia, np. „Liczy się ok. 95% masy ciała (67 kg) i dodatkowy ciężar.” */
export function bwLine(ex: Exercise, bw?: number): string {
  const share = bwShare(ex);
  if (!share) return '';
  return `Liczy się ok. ${Math.round(share * 100)}% masy ciała` + (bw ? ` (${Math.round(bw * share)} kg)` : '') + (ex.kind === 'assisted' ? ' minus odciążenie.' : ' i dodatkowy ciężar.');
}

/** Wzór Wathana na szacowany 1RM. */
export const wathan = (load: number, reps: number) => reps <= 0 || load <= 0 ? 0 : reps === 1 ? load : 100 * load / (48.8 + 53.8 * Math.exp(-0.075 * reps));

/** Uczciwy ciężar serii w kg (zewnętrzny + część masy ciała). */
export function fairLoad(ex: Exercise, s: SetEntry, bw: number): number {
  const w = s.w || 0;
  if (ex.kind === 'weight') return w;
  const share = bwShare(ex);
  if (!share) return 0;
  return ex.kind === 'assisted' ? Math.max(0, bw * share - w) : bw * share + w;
}

/**
 * Serie z dodatkowym ciężarem i bez niego to osobne próby: pierwsza mierzy siłę, druga wytrzymałość.
 * Dlatego w ćwiczeniach z masą ciała i na czas mają osobne wykresy i rekordy ('kg' i 'main'). Pozostałe ćwiczenia mają tylko 'main'.
 */
export type Lane = 'kg' | 'main';
export const hasLanes = (ex: Exercise) => ex.kind === 'bodyweight' || ex.kind === 'weighted_bw' || ex.kind === 'time';
/** Ćwiczenia, przy których w treningu wybierasz „Bez ciężaru” albo „Z ciężarem”. */
export const canAddLoad = (ex: Exercise) => (ex.kind === 'bodyweight' && ex.equip !== 'gumy') || ex.kind === 'time';
export const laneOf = (ex: Exercise, s: SetEntry): Lane => hasLanes(ex) && s.w ? 'kg' : 'main';
