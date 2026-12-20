import type { Plan, PlanExercise, Quest } from '../types';

const ex = (exerciseId: string, sets: number, repMin: number, repMax: number, priority: 'req' | 'opt' = 'req', restSec?: number): PlanExercise =>
  ({ exerciseId, sets, repMin, repMax, priority, restSec });

export const PRESET_PLANS: Plan[] = [
  {
    id: 'preset_ab',
    name: 'Plan A/B: Siła • Masa • Progres',
    description: 'Dwa treningi siłowe na zmianę (A-B-A, B-A-B). 60 min = obowiązkowe, 75 min = +1 opcjonalne, 90 min = wszystko.',
    preset: true,
    days: [
      { id: 'A', name: 'Trening A', exercises: [
        ex('squat', 5, 5, 5, 'req', 180), ex('bench_bb', 5, 5, 5, 'req', 180), ex('pullup', 4, 5, 8, 'req', 150), ex('ohp', 3, 8, 8, 'req', 120),
        ex('row_tbar', 3, 8, 10, 'opt'), ex('curl_db', 3, 8, 10, 'opt', 75), ex('pushdown_rope', 3, 10, 12, 'opt', 75)
      ] },
      { id: 'B', name: 'Trening B', exercises: [
        ex('deadlift', 5, 5, 5, 'req', 180), ex('pullup', 4, 5, 8, 'req', 150), ex('bench_incline_db', 3, 8, 10, 'req', 120),
        ex('row_tbar', 3, 8, 10, 'opt'), ex('dips_chest', 3, 8, 12, 'opt'), ex('lateral_db', 3, 12, 15, 'opt', 60),
        ex('curl_db', 3, 10, 10, 'opt', 75), ex('pushdown_rope', 3, 10, 12, 'opt', 75)
      ] }
    ]
  },
  {
    id: 'preset_fbw',
    name: 'FBW dla początkujących (3× w tygodniu)',
    description: 'Całe ciało na każdym treningu. Najlepszy start: proste ruchy, szybki postęp.',
    preset: true,
    days: [
      { id: 'A', name: 'FBW A', exercises: [ex('squat_goblet', 3, 8, 12), ex('bench_db', 3, 8, 12), ex('lat_pulldown', 3, 8, 12), ex('rdl_db', 3, 10, 12), ex('plank', 3, 30, 45)] },
      { id: 'B', name: 'FBW B', exercises: [ex('leg_press', 3, 10, 12), ex('ohp_db_seated', 3, 8, 12), ex('row_cable', 3, 10, 12), ex('hip_thrust', 3, 10, 12), ex('crunch_cable', 3, 12, 15)] }
    ]
  },
  {
    id: 'preset_ul',
    name: 'Góra / Dół (4× w tygodniu)',
    description: 'Dwa treningi góry i dwa dołu. Dobry balans siły i masy dla średnio zaawansowanych.',
    preset: true,
    days: [
      { id: 'U1', name: 'Góra 1 (siła)', exercises: [ex('bench_bb', 4, 4, 6), ex('row_bb', 4, 6, 8), ex('ohp', 3, 6, 8), ex('pullup', 3, 6, 10), ex('curl_ez', 2, 8, 12, 'opt'), ex('skullcrusher', 2, 8, 12, 'opt')] },
      { id: 'L1', name: 'Dół 1 (siła)', exercises: [ex('squat', 4, 4, 6), ex('rdl', 3, 6, 8), ex('leg_press', 3, 8, 12), ex('leg_curl_seated', 3, 10, 12), ex('calf_standing', 4, 10, 15, 'opt')] },
      { id: 'U2', name: 'Góra 2 (masa)', exercises: [ex('bench_incline_db', 4, 8, 12), ex('lat_pulldown', 4, 8, 12), ex('lateral_db', 4, 12, 15), ex('row_db', 3, 10, 12), ex('curl_incline', 3, 10, 12, 'opt'), ex('pushdown_rope', 3, 10, 15, 'opt')] },
      { id: 'L2', name: 'Dół 2 (masa)', exercises: [ex('deadlift', 3, 4, 6), ex('bulgarian', 3, 8, 12), ex('hip_thrust', 3, 8, 12), ex('leg_ext', 3, 12, 15), ex('leg_raise_hang', 3, 10, 15, 'opt')] }
    ]
  },
  {
    id: 'preset_ppl',
    name: 'Push / Pull / Legs',
    description: 'Pchanie, przyciąganie, nogi. 3 lub 6 treningów w tygodniu.',
    preset: true,
    days: [
      { id: 'PU', name: 'Push', exercises: [ex('bench_bb', 4, 5, 8), ex('ohp_db_seated', 3, 8, 10), ex('bench_incline_db', 3, 8, 12), ex('lateral_cable', 3, 12, 15), ex('pushdown_rope', 3, 10, 12), ex('overhead_ext_cable', 2, 10, 12, 'opt')] },
      { id: 'PL', name: 'Pull', exercises: [ex('pullup_weighted', 4, 5, 8), ex('row_bb', 3, 6, 10), ex('lat_pulldown_close', 3, 10, 12), ex('face_pull', 3, 12, 15), ex('curl_bb', 3, 8, 12), ex('curl_hammer', 2, 10, 12, 'opt')] },
      { id: 'LG', name: 'Legs', exercises: [ex('squat', 4, 5, 8), ex('rdl', 3, 8, 10), ex('leg_press', 3, 10, 12), ex('leg_curl_lying', 3, 10, 12), ex('calf_standing', 4, 10, 15), ex('crunch_cable', 3, 12, 15, 'opt')] }
    ]
  },
  {
    id: 'preset_cali',
    name: 'Kalistenika: drążek i poręcze',
    description: 'Trening z masą ciała na drążku, poręczach i podłodze. Progresja przez powtórzenia i trudniejsze warianty.',
    preset: true,
    days: [
      { id: 'C1', name: 'Kalistenika: ciągnięcie', exercises: [ex('pullup', 4, 5, 10), ex('chinup', 3, 6, 10), ex('australian_row', 3, 10, 15), ex('leg_raise_hang', 3, 8, 12), ex('dead_hang', 2, 30, 60, 'opt')] },
      { id: 'C2', name: 'Kalistenika: pchanie', exercises: [ex('dips_chest', 4, 6, 12), ex('pike_pushup', 3, 6, 10), ex('pushup', 3, 12, 20), ex('pushup_diamond', 3, 8, 15, 'opt'), ex('l_sit', 3, 10, 20, 'opt')] },
      { id: 'C3', name: 'Kalistenika: nogi i brzuch', exercises: [ex('bulgarian', 3, 8, 12), ex('pistol', 3, 3, 8, 'opt'), ex('nordic_curl', 3, 3, 6, 'opt'), ex('calf_bw', 3, 15, 25), ex('hollow_hold', 3, 20, 40)] }
    ]
  },
  {
    id: 'preset_home_ab',
    name: 'Dom A/B: drążek, poręcze, sztanga łamana, gumy',
    description: 'Domowa wersja planu A/B pod sprzęt: drążek 3w1 z poręczami, podstawka do pompek z uchwytami, sztanga łamana z 2×5 kg i gumy. Ciężar do pompek, dipów, podciągania i przysiadów: 5 lub 10 kg (2×5) w plecaku albo zawieszone na gumie przy kolanach, bez pasa.',
    preset: true,
    days: [
      { id: 'HA', name: 'Dom A', exercises: [
        ex('squat_backpack', 4, 8, 12, 'req', 120), ex('pushup_handles', 4, 8, 15, 'req', 120), ex('pullup_plate_band', 4, 5, 8, 'req', 150), ex('ez_ohp', 3, 8, 12, 'req', 90),
        ex('ez_row', 3, 8, 12, 'opt', 90), ex('curl_ez', 3, 8, 12, 'opt', 75), ex('band_pushdown', 3, 12, 15, 'opt', 60), ex('captain_chair', 3, 10, 15, 'opt', 60), ex('band_chest_stretch', 2, 30, 45, 'opt', 30)
      ] },
      { id: 'HB', name: 'Dom B', exercises: [
        ex('ez_rdl', 4, 8, 12, 'req', 120), ex('pullup_neutral', 4, 5, 10, 'req', 150), ex('pushup_handles_decline', 3, 8, 12, 'req', 90), ex('dips_weighted', 3, 6, 10, 'req', 120),
        ex('ez_row', 3, 8, 12, 'opt', 90), ex('band_lateral', 3, 12, 20, 'opt', 60), ex('curl_ez', 3, 10, 12, 'opt', 75), ex('ez_overhead_ext', 3, 10, 12, 'opt', 75),
        ex('bulgarian_backpack', 3, 8, 10, 'opt', 90), ex('band_chest_stretch', 2, 30, 45, 'opt', 30)
      ] }
    ]
  },
  {
    id: 'preset_home',
    name: 'Dom bez sprzętu',
    description: 'Krótki trening w domu, 30–40 min. Na dni bez siłowni.',
    preset: true,
    days: [
      { id: 'H1', name: 'Dom', exercises: [ex('pushup', 4, 10, 20), ex('squat_bw', 4, 15, 25), ex('pullup', 3, 5, 12, 'opt'), ex('lunge_bw', 3, 10, 15), ex('plank', 3, 30, 60), ex('burpee', 3, 10, 15, 'opt')] }
    ]
  }
];

export const DEFAULT_QUESTS: Quest[] = [
  { id: 'water', title: 'Wypij wodę', icon: '💧', target: 2.5, unit: 'l', step: 0.25, xp: 15, active: true },
  { id: 'protein', title: 'Zjedz białko', icon: '🥩', target: 130, unit: 'g', step: 10, xp: 20, active: true },
  { id: 'sleep', title: 'Prześpij się', icon: '🌙', target: 7, unit: 'h', step: 0.5, xp: 20, active: true },
  { id: 'steps', title: 'Zrób kroki', icon: '👟', target: 8000, unit: 'kroków', step: 1000, xp: 15, active: true },
  { id: 'calm', title: 'Wycisz głowę', icon: '🧘', target: 5, unit: 'min', step: 1, xp: 10, active: true },
  { id: 'stretch', title: 'Rozciąganie / mobilność', icon: '🧘', target: 10, unit: 'min', step: 5, xp: 10, active: false },
  { id: 'creatine', title: 'Kreatyna', icon: '💊', target: 1, unit: 'porcja', step: 1, xp: 5, active: false }
];
