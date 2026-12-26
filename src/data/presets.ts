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
    description: 'Tylko masa ciała: bez drążka, krzesła i gum, wystarczy kawałek podłogi. 30–40 min. Za trudne pompki? Zamień je na pompki na kolanach.',
    preset: true,
    days: [
      { id: 'H1', name: 'Bez sprzętu: całe ciało', exercises: [ex('squat_bw', 4, 15, 25, 'req', 60), ex('pushup', 4, 8, 20, 'req', 75), ex('glute_bridge', 3, 15, 20, 'req', 45), ex('superman_arch', 3, 10, 15, 'req', 45), ex('plank', 3, 30, 60, 'req', 45), ex('burpee', 3, 8, 12, 'opt', 75)] },
      { id: 'H2', name: 'Bez sprzętu: góra i brzuch', exercises: [ex('pushup', 4, 8, 20, 'req', 75), ex('pike_pushup', 3, 6, 12, 'req', 75), ex('pushup_close', 3, 8, 15, 'req', 75), ex('superman', 3, 20, 40, 'req', 45), ex('dead_bug', 3, 8, 12, 'req', 45), ex('side_plank', 3, 20, 45, 'opt', 30), ex('pushup_shoulder_tap', 3, 6, 12, 'opt', 60)] },
      { id: 'H3', name: 'Bez sprzętu: nogi i kondycja', exercises: [ex('lunge_reverse_bw', 4, 10, 15, 'req', 60), ex('glute_bridge_single', 3, 8, 15, 'req', 45), ex('lunge_side_bw', 3, 8, 12, 'req', 60), ex('calf_single', 3, 12, 20, 'req', 30), ex('hollow_hold', 3, 15, 40, 'req', 45), ex('mountain_climber', 3, 20, 40, 'opt', 45), ex('jump_squat', 3, 8, 12, 'opt', 75)] }
    ]
  },
  // ---------- warianty z rozszerzonej bazy (3.21.0) ----------
  {
    id: 'preset_cali_start', name: 'Kalistenika od zera', preset: true,
    description: 'Pierwsze podciągnięcia, dipy i pompki. Gdy zrobisz górny zakres we wszystkich seriach, weź trudniejszy wariant.',
    days: [
      { id: 'S1', name: 'Start: ciągnięcie', exercises: [ex('pullup_negative', 4, 3, 5, 'req', 150), ex('australian_row', 4, 8, 12, 'req', 90), ex('active_hang', 3, 15, 30, 'req', 60), ex('knee_raise_hang', 3, 8, 12, 'req', 60), ex('hollow_hold', 3, 15, 30, 'opt', 60)] },
      { id: 'S2', name: 'Start: pchanie i nogi', exercises: [ex('dips_negative', 4, 3, 5, 'req', 150), ex('pushup', 4, 6, 15, 'req', 90), ex('dips_support_hold', 3, 15, 30, 'req', 60), ex('squat_bw', 3, 15, 25, 'req', 60), ex('lunge_reverse_bw', 3, 10, 15, 'opt', 60), ex('plank', 3, 20, 45, 'opt', 60)] }
    ]
  },
  {
    id: 'preset_muscle_up', name: 'Droga do muscle up', preset: true,
    description: 'Dla kogoś, kto robi co najmniej 3×5 czystych podciągnięć i 3×5 dipów. 2 razy w tygodniu, z dniem przerwy pomiędzy.',
    days: [
      { id: 'M1', name: 'Muscle up: siła ciągnięcia', exercises: [ex('pullup_explosive', 5, 3, 5, 'req', 180), ex('muscle_up_negative', 3, 2, 4, 'req', 180), ex('pullup', 3, 5, 8, 'req', 150), ex('dips_bar', 3, 5, 10, 'req', 120), ex('leg_raise_hang', 3, 6, 12, 'opt', 75), ex('dead_hang_false_grip', 3, 10, 20, 'opt', 60)] },
      { id: 'M2', name: 'Muscle up: przejście', exercises: [ex('muscle_up_band', 5, 2, 4, 'req', 180), ex('muscle_up_transition', 3, 5, 8, 'req', 120), ex('dips_chest', 4, 6, 10, 'req', 120), ex('pullup_chest_bar', 3, 3, 6, 'req', 150), ex('muscle_up', 3, 1, 3, 'opt', 180), ex('hollow_hold', 3, 20, 40, 'opt', 60)] }
    ]
  },
  {
    id: 'preset_levers', name: 'Front lever, back lever i flaga', preset: true,
    description: 'Statyka na drążku. Krótkie, czyste serie i długie przerwy. Wybieraj wariant, który utrzymasz 5–15 s.',
    days: [
      { id: 'F1', name: 'Dźwignie: front lever', exercises: [ex('front_lever_tuck', 5, 8, 15, 'req', 150), ex('front_lever_negative', 3, 3, 5, 'req', 150), ex('front_lever_row_tuck', 3, 4, 8, 'req', 150), ex('pullup', 3, 5, 10, 'req', 120), ex('dragon_flag_negative', 3, 4, 8, 'opt', 90)] },
      { id: 'F2', name: 'Dźwignie: back lever i flaga', exercises: [ex('skin_the_cat', 3, 3, 6, 'req', 120), ex('back_lever_tuck', 5, 8, 15, 'req', 150), ex('human_flag_tuck', 4, 5, 10, 'req', 150), ex('dips_chest', 3, 6, 12, 'req', 120), ex('side_plank_star', 3, 15, 30, 'opt', 60)] }
    ]
  },
  {
    id: 'preset_planche', name: 'Planche i stanie na rękach', preset: true,
    description: 'Pchanie i równowaga, na podłodze albo na paraletkach. Zacznij od rozgrzania nadgarstków.',
    days: [
      { id: 'P1', name: 'Planche', exercises: [ex('planche_lean', 5, 10, 20, 'req', 120), ex('planche_tuck', 5, 5, 12, 'req', 150), ex('pseudo_planche_pu', 3, 5, 10, 'req', 120), ex('dips_chest', 3, 6, 12, 'req', 120), ex('l_sit', 3, 10, 20, 'opt', 75)] },
      { id: 'P2', name: 'Stanie na rękach', exercises: [ex('handstand_wall', 5, 20, 45, 'req', 90), ex('handstand_kick', 3, 5, 10, 'req', 90), ex('pike_pushup_elevated', 4, 5, 10, 'req', 120), ex('handstand_shrug', 3, 8, 12, 'req', 75), ex('hspu_negative', 3, 2, 5, 'opt', 150), ex('hollow_hold', 3, 20, 40, 'opt', 60)] }
    ]
  },
  {
    id: 'preset_rings', name: 'Kółka gimnastyczne', preset: true,
    description: 'Całe ciało na samych kółkach. Kółka są niestabilne, więc zacznij od łatwiejszych wariantów niż na drążku.',
    days: [
      { id: 'K1', name: 'Kółka: ciągnięcie', exercises: [ex('pullup_rings', 4, 4, 8, 'req', 150), ex('rings_row_elevated', 3, 8, 12, 'req', 90), ex('rings_curl', 3, 8, 12, 'req', 75), ex('rings_face_pull', 3, 10, 15, 'req', 60), ex('rings_leg_curl', 3, 8, 12, 'opt', 75)] },
      { id: 'K2', name: 'Kółka: pchanie', exercises: [ex('dips_support_rings', 4, 10, 25, 'req', 90), ex('pushup_rings', 4, 6, 12, 'req', 120), ex('dips_rings', 3, 3, 8, 'req', 150), ex('rings_triceps_ext', 3, 8, 12, 'req', 75), ex('ab_wheel_rings', 3, 6, 12, 'req', 75), ex('bulgarian_rings', 3, 8, 12, 'opt', 90)] }
    ]
  },
  {
    id: 'preset_street', name: 'Kalistenika z ciężarem', preset: true,
    description: 'Podciąganie i dipy z dodatkowymi kilogramami plus przysiad, jak w street liftingu.',
    days: [
      { id: 'W1', name: 'Z ciężarem: podciąganie', exercises: [ex('pullup_weighted', 5, 3, 5, 'req', 180), ex('chinup_weighted', 3, 5, 8, 'req', 150), ex('squat', 4, 4, 6, 'req', 180), ex('australian_row_elevated', 3, 8, 12, 'opt', 90), ex('leg_raise_hang', 3, 8, 12, 'opt', 75)] },
      { id: 'W2', name: 'Z ciężarem: dipy', exercises: [ex('dips_weighted', 5, 3, 5, 'req', 180), ex('pushup_weighted', 3, 6, 10, 'req', 120), ex('muscle_up', 4, 1, 3, 'req', 180), ex('pike_pushup', 3, 6, 10, 'opt', 120), ex('l_sit', 3, 10, 20, 'opt', 75)] }
    ]
  },
  {
    id: 'preset_paralettes', name: 'Paraletki', preset: true,
    description: 'Góra ciała i brzuch na paraletkach. Mieści się w domu, 40–50 min.',
    days: [
      { id: 'R1', name: 'Paraletki: siła', exercises: [ex('pushup_paralettes', 4, 6, 12, 'req', 120), ex('pike_pushup_paralettes', 4, 5, 10, 'req', 120), ex('l_sit_tuck', 4, 10, 25, 'req', 75), ex('pushup_shoot', 3, 5, 10, 'req', 90), ex('l_sit_leg_lift', 3, 8, 15, 'opt', 60)] },
      { id: 'R2', name: 'Paraletki: statyka', exercises: [ex('planche_tuck', 5, 5, 12, 'req', 150), ex('l_sit', 4, 8, 20, 'req', 90), ex('pseudo_planche_paralettes', 3, 5, 8, 'req', 120), ex('handstand_wall', 4, 20, 40, 'req', 90), ex('l_sit_pass', 3, 4, 8, 'opt', 90)] }
    ]
  },
  {
    id: 'preset_planks', name: 'Planki i brzuch', preset: true,
    description: 'Krótki trening brzucha bez sprzętu, 20–25 min.',
    days: [
      { id: 'B1', name: 'Planki', exercises: [ex('plank_rkc', 3, 10, 20, 'req', 45), ex('side_plank', 3, 20, 45, 'req', 30), ex('hollow_hold', 3, 15, 40, 'req', 45), ex('plank_saw', 3, 8, 12, 'req', 45), ex('leg_raise_lying', 3, 8, 15, 'req', 45), ex('side_plank_copenhagen', 2, 10, 20, 'opt', 45)] }
    ]
  },
  {
    id: 'preset_split5', name: 'Split kulturystyczny (5× w tygodniu)', preset: true,
    description: 'Każda partia osobno, dużo serii na masę: klatka, plecy, nogi, barki, ramiona.',
    days: [
      { id: 'K', name: 'Klatka', exercises: [ex('bench_bb', 4, 6, 10, 'req', 150), ex('bench_incline_db', 3, 8, 12), ex('dips_chest', 3, 8, 12), ex('cable_fly', 3, 12, 15, 'req', 75), ex('pec_deck', 2, 12, 15, 'opt', 60)] },
      { id: 'P', name: 'Plecy', exercises: [ex('pullup', 4, 6, 10, 'req', 150), ex('row_bb', 4, 8, 10), ex('lat_pulldown_neutral', 3, 10, 12, 'req', 90), ex('row_cable_one', 3, 10, 12, 'req', 75), ex('pullover_cable', 2, 12, 15, 'opt', 60)] },
      { id: 'N', name: 'Nogi', exercises: [ex('squat', 4, 6, 10, 'req', 180), ex('rdl', 3, 8, 10), ex('leg_press', 3, 10, 15), ex('leg_curl_seated', 3, 10, 15, 'req', 75), ex('leg_ext', 3, 12, 15, 'opt', 60), ex('calf_standing', 4, 10, 15, 'req', 60)] },
      { id: 'BA', name: 'Barki', exercises: [ex('ohp_db_seated', 4, 8, 10), ex('lateral_db', 4, 12, 15, 'req', 60), ex('rear_delt_incline', 3, 12, 15, 'req', 60), ex('face_pull', 3, 12, 15, 'req', 60), ex('shrug_db', 3, 10, 15, 'opt', 75)] },
      { id: 'R', name: 'Ramiona', exercises: [ex('curl_ez', 3, 8, 12, 'req', 75), ex('skullcrusher', 3, 8, 12, 'req', 75), ex('curl_incline', 3, 10, 12, 'req', 75), ex('overhead_ext_cable', 3, 10, 15, 'req', 75), ex('curl_hammer', 3, 10, 12, 'req', 60), ex('pushdown_v', 2, 12, 15, 'opt', 60)] }
    ]
  },
  {
    id: 'preset_arms', name: 'Ramiona i barki', preset: true,
    description: 'Jeden dzień na biceps, triceps i barki, gdy chcesz je podgonić.',
    days: [
      { id: 'RB', name: 'Ramiona i barki', exercises: [ex('ohp_db_seated', 3, 8, 10), ex('chinup_close', 3, 6, 10), ex('bench_close_bb', 3, 6, 10), ex('curl_bayesian', 3, 10, 15, 'req', 60), ex('overhead_ext_cable', 3, 10, 15, 'req', 60), ex('lateral_cable', 3, 12, 20, 'req', 60), ex('curl_hammer_rope', 2, 10, 15, 'opt', 60), ex('reverse_curl_ez', 2, 12, 15, 'opt', 60)] }
    ]
  },
  {
    id: 'preset_glutes', name: 'Nogi i pośladki', preset: true,
    description: 'Dwa dni dołu: raz mocniej czworogłowe, raz pośladki i tył uda.',
    days: [
      { id: 'G1', name: 'Dół: czworogłowe', exercises: [ex('hack_squat', 4, 6, 10, 'req', 150), ex('leg_press', 3, 10, 15), ex('lunge_walk', 3, 10, 12), ex('leg_ext', 3, 12, 15, 'req', 60), ex('calf_seated', 4, 12, 15, 'req', 60), ex('adductor_m', 2, 12, 15, 'opt', 60)] },
      { id: 'G2', name: 'Dół: pośladki', exercises: [ex('hip_thrust', 4, 6, 10, 'req', 150), ex('rdl_db', 3, 8, 12), ex('bulgarian', 3, 8, 12), ex('leg_curl_lying', 3, 10, 15, 'req', 75), ex('abductor_m', 3, 12, 20, 'req', 60), ex('glute_kickback_cable', 2, 12, 15, 'opt', 60)] }
    ]
  },
  {
    id: 'preset_machines', name: 'Maszyny i wyciągi', preset: true,
    description: 'Całe ciało bez wolnych ciężarów. Dobre na powrót po przerwie albo spokojniejszy tydzień.',
    days: [
      { id: 'X1', name: 'Maszyny 1', exercises: [ex('leg_press', 3, 10, 15), ex('chest_press_m', 3, 8, 12), ex('lat_pulldown', 3, 8, 12), ex('shoulder_press_m', 3, 8, 12), ex('leg_curl_seated', 3, 10, 15, 'req', 75), ex('crunch_m', 3, 12, 15, 'opt', 60)] },
      { id: 'X2', name: 'Maszyny 2', exercises: [ex('hack_squat', 3, 8, 12), ex('row_m_chest', 3, 8, 12), ex('incline_press_m', 3, 8, 12), ex('hip_thrust_m', 3, 10, 12), ex('lateral_m', 3, 12, 15, 'req', 60), ex('triceps_m', 2, 12, 15, 'opt', 60), ex('curl_m', 2, 12, 15, 'opt', 60)] }
    ]
  },
  {
    id: 'preset_dumbbells', name: 'Same hantle', preset: true,
    description: 'Całe ciało z hantlami i ławką, na siłowni albo w domu.',
    days: [
      { id: 'H1', name: 'Hantle 1', exercises: [ex('squat_db', 4, 8, 12), ex('bench_db', 4, 8, 12), ex('row_db', 4, 8, 12), ex('lateral_db', 3, 12, 15, 'req', 60), ex('curl_db_alt', 2, 10, 12, 'opt', 60)] },
      { id: 'H2', name: 'Hantle 2', exercises: [ex('rdl_db', 4, 8, 12), ex('ohp_db', 3, 8, 12), ex('row_db_two', 3, 8, 12), ex('lunge_reverse_db', 3, 10, 12), ex('overhead_ext_db', 2, 10, 15, 'opt', 60), ex('farmers_suitcase', 2, 30, 45, 'opt', 60)] }
    ]
  },
  // ---------- według sprzętu (3.22.0) ----------
  {
    id: 'preset_bands', name: 'Same gumy', preset: true,
    description: 'Całe ciało z gumami oporowymi. Dobre też na wyjazd.',
    days: [
      { id: 'E1', name: 'Gumy 1', exercises: [ex('squat_band', 4, 12, 20, 'req', 75), ex('row_band', 4, 12, 20, 'req', 60), ex('bench_band', 4, 12, 20, 'req', 60), ex('band_lateral', 3, 12, 20, 'req', 45), ex('curl_band', 3, 12, 20, 'opt', 45)] },
      { id: 'E2', name: 'Gumy 2', exercises: [ex('lat_pulldown_band', 4, 12, 20, 'req', 60), ex('ohp_band', 3, 10, 15, 'req', 75), ex('band_walk_side', 3, 12, 20, 'req', 45), ex('glute_bridge', 3, 15, 20, 'req', 45), ex('overhead_ext_band', 3, 12, 20, 'opt', 45), ex('fly_band', 3, 12, 20, 'opt', 45)] }
    ]
  },
  {
    id: 'preset_bar_only', name: 'Sam drążek', preset: true,
    description: 'Drążek w drzwiach i podłoga. Nie podciągniesz się jeszcze? Zacznij od programu „Kalistenika od zera”.',
    days: [
      { id: 'J1', name: 'Drążek 1', exercises: [ex('pullup', 4, 5, 10, 'req', 150), ex('pushup', 4, 10, 20, 'req', 90), ex('squat_bw', 3, 15, 25, 'req', 60), ex('leg_raise_hang', 3, 6, 12, 'req', 75), ex('dead_hang', 2, 20, 60, 'opt', 60)] },
      { id: 'J2', name: 'Drążek 2', exercises: [ex('chinup', 4, 5, 10, 'req', 150), ex('pike_pushup', 3, 6, 12, 'req', 90), ex('lunge_bw', 3, 10, 15, 'req', 60), ex('knee_raise_hang', 3, 8, 15, 'req', 60), ex('pullup_top_hold', 3, 10, 20, 'opt', 75)] }
    ]
  },
  {
    id: 'preset_kettlebell', name: 'Sam kettlebell', preset: true,
    description: 'Jeden kettlebell i trochę miejsca. Siła i kondycja w 35–45 min.',
    days: [
      { id: 'Q1', name: 'Kettlebell 1', exercises: [ex('squat_goblet', 4, 8, 12, 'req', 90), ex('row_kb', 4, 8, 12, 'req', 75), ex('ohp_kb', 3, 6, 10, 'req', 90), ex('kb_swing', 4, 12, 20, 'req', 75), ex('kb_halo_shoulder', 2, 8, 10, 'opt', 45)] },
      { id: 'Q2', name: 'Kettlebell 2', exercises: [ex('deadlift_kb', 4, 8, 12, 'req', 90), ex('kb_clean_press', 3, 5, 8, 'req', 90), ex('rdl_kb', 3, 10, 12, 'req', 75), ex('pushup', 3, 8, 20, 'req', 75), ex('turkish_getup', 3, 1, 3, 'opt', 90)] }
    ]
  },
  {
    id: 'preset_barbell', name: 'Sztanga, stojak i ławka', preset: true,
    description: 'Domowa siłownia bez maszyn i wyciągów. Ustaw zabezpieczenia w stojaku, jeśli ćwiczysz bez asekuracji.',
    days: [
      { id: 'V1', name: 'Sztanga 1', exercises: [ex('squat', 4, 5, 8, 'req', 180), ex('bench_bb', 4, 5, 8, 'req', 150), ex('row_bb', 4, 6, 10, 'req', 120), ex('curl_bb', 3, 8, 12, 'opt', 75)] },
      { id: 'V2', name: 'Sztanga 2', exercises: [ex('deadlift', 3, 4, 6, 'req', 180), ex('ohp', 4, 5, 8, 'req', 150), ex('hip_thrust', 3, 8, 12, 'req', 120), ex('bench_close_bb', 3, 6, 10, 'opt', 120), ex('shrug_bb', 3, 10, 15, 'opt', 75)] }
    ]
  },
  // ---------- gdy coś boli (3.22.0): dzień wzmacniający problem i dzień, który go oszczędza ----------
  {
    id: 'preset_pain_knee', name: 'Kolana', preset: true,
    description: 'Mocniejsze uda i pośladki odciążają kolana. Na razie ostrożnie z głębokim przysiadem, skokami i długimi wykrokami.',
    days: [
      { id: 'T1', name: 'Kolana: w domu', exercises: [ex('quad_leg_raise_lying', 3, 10, 15, 'req', 45), ex('glute_bridge', 3, 12, 20, 'req', 45), ex('abductor_side_lying', 3, 12, 20, 'req', 45), ex('sit_to_stand', 3, 8, 15, 'req', 60), ex('step_down_bw', 2, 6, 10, 'opt', 60)] },
      { id: 'T2', name: 'Kolana: na siłowni', exercises: [ex('leg_press', 3, 12, 15, 'req', 90), ex('hip_thrust_m', 3, 10, 15, 'req', 90), ex('leg_curl_seated', 3, 10, 15, 'req', 75), ex('abductor_m', 3, 12, 20, 'req', 60), ex('calf_seated', 3, 12, 15, 'opt', 60)] }
    ]
  },
  {
    id: 'preset_pain_hip', name: 'Biodra', preset: true,
    description: 'Pośladki, boki bioder i równowaga. Rób ruch w zakresie bez bólu, bez głębokiego zginania biodra na siłę.',
    days: [
      { id: 'T1', name: 'Biodra: w domu', exercises: [ex('glute_bridge', 3, 12, 20, 'req', 45), ex('abductor_side_lying', 3, 10, 15, 'req', 45), ex('plank_bird_dog', 3, 8, 12, 'req', 45), ex('single_leg_balance', 3, 20, 40, 'req', 30), ex('hip_flexor_stretch', 2, 30, 45, 'opt', 30)] },
      { id: 'T2', name: 'Biodra: na siłowni', exercises: [ex('hip_thrust_m', 3, 10, 15, 'req', 90), ex('leg_curl_seated', 3, 10, 15, 'req', 75), ex('abductor_m', 3, 12, 20, 'req', 60), ex('leg_ext', 3, 12, 15, 'req', 60), ex('pallof', 3, 10, 12, 'opt', 60)] }
    ]
  },
  {
    id: 'preset_pain_back', name: 'Dolne plecy (lędźwie)', preset: true,
    description: 'Stabilny tułów i mocne pośladki. Na razie ostrożnie z ciężkim martwym ciągiem, wiosłowaniem w opadzie i skrętami z ciężarem.',
    days: [
      { id: 'T1', name: 'Plecy: w domu', exercises: [ex('cat_cow', 2, 8, 12, 'req', 30), ex('plank_bird_dog', 3, 6, 10, 'req', 45), ex('side_plank_knee', 3, 10, 30, 'req', 45), ex('dead_bug', 3, 6, 10, 'req', 45), ex('glute_bridge', 3, 10, 15, 'req', 45)] },
      { id: 'T2', name: 'Plecy: na siłowni', exercises: [ex('row_m_chest', 3, 10, 12, 'req', 90), ex('chest_press_m', 3, 10, 12, 'req', 90), ex('lat_pulldown', 3, 10, 12, 'req', 90), ex('leg_curl_seated', 3, 10, 15, 'req', 75), ex('pallof', 3, 8, 12, 'req', 60), ex('hip_thrust_m', 3, 10, 15, 'opt', 90)] }
    ]
  },
  {
    id: 'preset_pain_shoulder', name: 'Barki', preset: true,
    description: 'Łopatki i małe mięśnie barku. Na razie ostrożnie z wyciskaniem nad głowę, głębokimi dipami i ruchami zza karku.',
    days: [
      { id: 'T1', name: 'Barki: w domu z gumą', exercises: [ex('wall_slide_arms', 2, 8, 12, 'req', 30), ex('rotation_ext_band', 3, 12, 15, 'req', 45), ex('row_band', 3, 12, 15, 'req', 60), ex('band_pull_apart', 3, 12, 20, 'req', 45), ex('pushup_wall', 3, 8, 15, 'opt', 60)] },
      { id: 'T2', name: 'Barki: na siłowni', exercises: [ex('row_m_chest', 3, 10, 12, 'req', 90), ex('leg_press', 3, 10, 15, 'req', 90), ex('face_pull', 3, 12, 15, 'req', 60), ex('rotation_ext_cable', 3, 12, 15, 'req', 45), ex('leg_curl_seated', 3, 10, 15, 'req', 75), ex('bench_db_neutral', 3, 10, 12, 'opt', 90)] }
    ]
  },
  {
    id: 'preset_pain_elbow', name: 'Łokcie', preset: true,
    description: 'Przedramiona wzmacniasz powoli i lekko (np. łokieć tenisisty). Na razie ostrożnie z podciąganiem, mocnym chwytem i ciężkim bicepsem.',
    days: [
      { id: 'T1', name: 'Łokcie: wzmocnienie', exercises: [ex('wrist_isometric', 4, 20, 40, 'req', 45), ex('wrist_curl_reverse', 3, 12, 15, 'req', 60), ex('wrist_curl_pronation', 3, 10, 12, 'req', 60), ex('finger_ext_band', 3, 15, 20, 'req', 45), ex('band_pull_apart', 2, 12, 15, 'opt', 45)] },
      { id: 'T2', name: 'Łokcie: trening bez mocnego chwytu', exercises: [ex('leg_press', 3, 10, 15, 'req', 90), ex('leg_ext', 3, 12, 15, 'req', 60), ex('leg_curl_seated', 3, 10, 15, 'req', 75), ex('lateral_m', 3, 12, 15, 'req', 60), ex('plank', 3, 20, 45, 'req', 45), ex('hip_thrust_m', 3, 10, 15, 'opt', 90)] }
    ]
  },
  {
    id: 'preset_pain_wrist', name: 'Nadgarstki i dłonie', preset: true,
    description: 'Lekkie wzmacnianie i trening bez opierania się na dłoniach. Pompki rób później na uchwytach, z prostym nadgarstkiem.',
    days: [
      { id: 'T1', name: 'Nadgarstki: wzmocnienie', exercises: [ex('wrist_isometric', 3, 15, 30, 'req', 45), ex('wrist_curl_db', 3, 12, 15, 'req', 60), ex('wrist_curl_reverse', 3, 12, 15, 'req', 60), ex('finger_ext_band', 3, 15, 20, 'req', 45), ex('gripper', 2, 10, 15, 'opt', 45)] },
      { id: 'T2', name: 'Nadgarstki: trening bez nacisku na dłonie', exercises: [ex('squat_bw', 3, 12, 20, 'req', 60), ex('lunge_reverse_bw', 3, 8, 12, 'req', 60), ex('glute_bridge', 3, 12, 20, 'req', 45), ex('plank', 3, 20, 45, 'req', 45), ex('crunch_reverse', 3, 8, 15, 'req', 45), ex('calf_single', 3, 10, 15, 'opt', 30)] }
    ]
  },
  {
    id: 'preset_pain_neck', name: 'Szyja i kark', preset: true,
    description: 'Dla karku spiętego od siedzenia. Ruch wolny i lekki. Na razie ostrożnie ze szrugsami i ciężarem nad głową.',
    days: [
      { id: 'T1', name: 'Szyja: w domu', exercises: [ex('neck_chin_tuck', 3, 8, 12, 'req', 30), ex('neck_isometric', 4, 5, 10, 'req', 30), ex('wall_slide_arms', 3, 8, 12, 'req', 45), ex('band_pull_apart', 3, 12, 20, 'req', 45), ex('row_band', 3, 12, 15, 'opt', 60)] },
      { id: 'T2', name: 'Szyja: na siłowni', exercises: [ex('row_m_chest', 3, 10, 12, 'req', 90), ex('chest_press_m', 3, 10, 12, 'req', 90), ex('leg_press', 3, 10, 15, 'req', 90), ex('face_pull', 3, 12, 15, 'req', 60), ex('pallof', 3, 10, 12, 'opt', 60)] }
    ]
  },
  {
    id: 'preset_pain_ankle', name: 'Kostki, stopy i Achilles', preset: true,
    description: 'Łydki, stopy i równowaga. Na razie ostrożnie z bieganiem i skokami. Po świeżym skręceniu najpierw lekarz.',
    days: [
      { id: 'T1', name: 'Kostki: w domu', exercises: [ex('ankle_circles', 2, 10, 15, 'req', 30), ex('towel_scrunch', 2, 10, 15, 'req', 30), ex('calf_tibialis', 3, 10, 20, 'req', 45), ex('single_leg_balance', 3, 20, 40, 'req', 30), ex('calf_slow', 3, 8, 12, 'opt', 60)] },
      { id: 'T2', name: 'Kostki: na siłowni', exercises: [ex('leg_ext', 3, 12, 15, 'req', 60), ex('leg_curl_seated', 3, 10, 15, 'req', 75), ex('calf_seated', 3, 12, 15, 'req', 60), ex('lat_pulldown', 3, 10, 12, 'req', 90), ex('chest_press_m', 3, 10, 12, 'req', 90)] }
    ]
  },
  {
    id: 'preset_pain_no_arm', name: 'Ręka wyłączona z treningu', preset: true,
    description: 'Nogi i brzuch bez używania rąk, np. przy bólu lub kontuzji ręki. Po urazie zacznij dopiero za zgodą lekarza.',
    days: [
      { id: 'T1', name: 'Bez rąk: w domu', exercises: [ex('squat_bw', 4, 12, 20, 'req', 60), ex('lunge_reverse_bw', 3, 8, 12, 'req', 60), ex('glute_bridge_single', 3, 8, 15, 'req', 45), ex('crunch_reverse', 3, 8, 15, 'req', 45), ex('calf_single', 3, 12, 20, 'opt', 30)] },
      { id: 'T2', name: 'Bez rąk: na siłowni', exercises: [ex('leg_press', 4, 10, 15, 'req', 90), ex('leg_ext', 3, 12, 15, 'req', 60), ex('leg_curl_seated', 3, 10, 15, 'req', 75), ex('abductor_m', 3, 12, 20, 'req', 60), ex('calf_seated', 3, 12, 15, 'opt', 60)] }
    ]
  },
  {
    id: 'preset_pain_no_leg', name: 'Noga wyłączona z treningu', preset: true,
    description: 'Góra ciała na siedząco i leżąco, np. przy bólu lub kontuzji nogi. Po urazie zacznij dopiero za zgodą lekarza.',
    days: [
      { id: 'T1', name: 'Bez nóg: hantle', exercises: [ex('floor_bench_db', 4, 8, 12, 'req', 90), ex('ohp_db_seated', 3, 8, 12, 'req', 90), ex('row_db_chest', 4, 8, 12, 'req', 90), ex('lateral_db_seated', 3, 12, 15, 'req', 60), ex('curl_db_seated', 2, 10, 12, 'opt', 60)] },
      { id: 'T2', name: 'Bez nóg: maszyny', exercises: [ex('chest_press_m', 4, 8, 12, 'req', 90), ex('lat_pulldown', 4, 8, 12, 'req', 90), ex('shoulder_press_m', 3, 8, 12, 'req', 90), ex('row_m_chest', 3, 8, 12, 'req', 90), ex('curl_m', 2, 10, 15, 'opt', 60), ex('triceps_m', 2, 10, 15, 'opt', 60)] }
    ]
  },
  {
    id: 'preset_easy_start', name: 'Spokojny start', preset: true,
    description: 'Po długiej przerwie, przy dużej wadze albo w starszym wieku. Bez skoków i klękania na siłę, krzesło i ściana pod ręką.',
    days: [
      { id: 'T1', name: 'Spokojny start 1', exercises: [ex('sit_to_stand', 3, 6, 12, 'req', 75), ex('pushup_wall', 3, 8, 15, 'req', 60), ex('glute_bridge', 3, 8, 15, 'req', 60), ex('knee_ext_chair', 2, 8, 12, 'req', 45), ex('single_leg_balance', 2, 10, 30, 'opt', 30)] },
      { id: 'T2', name: 'Spokojny start 2', exercises: [ex('step_up_bw', 3, 6, 10, 'req', 75), ex('pushup_incline', 3, 5, 12, 'req', 75), ex('abductor_side_lying', 2, 8, 15, 'req', 45), ex('dead_bug', 2, 6, 10, 'req', 45), ex('wall_slide_arms', 2, 8, 12, 'opt', 30)] }
    ]
  }
];

/** Grupy gotowych programów w zakładce Plany. */
export const PRESET_GROUPS: { name: string; ids: string[]; note?: string }[] = [
  { name: '🎒 Na to, co masz: dom i sprzęt', ids: ['preset_home', 'preset_bands', 'preset_bar_only', 'preset_home_ab', 'preset_paralettes', 'preset_dumbbells', 'preset_kettlebell', 'preset_barbell', 'preset_machines', 'preset_planks'] },
  {
    name: '🩹 Gdy coś boli', ids: ['preset_pain_knee', 'preset_pain_hip', 'preset_pain_back', 'preset_pain_shoulder', 'preset_pain_elbow', 'preset_pain_wrist', 'preset_pain_neck', 'preset_pain_ankle', 'preset_pain_no_arm', 'preset_pain_no_leg', 'preset_easy_start'],
    note: 'To ogólne propozycje, nie leczenie. Lekki dyskomfort, który mija w ok. 30 minut, jest w porządku. Gdy ból rośnie albo zostaje, przerwij i skróć ruch. Idź do lekarza lub fizjoterapeuty po urazie, przy opuchliźnie, gorączce, drętwieniu lub słabnącej sile. Drętwienie krocza albo nagły kłopot z oddawaniem moczu przy bólu pleców to pilna sprawa: jedź na SOR.'
  },
  { name: '🤸 Kalistenika', ids: ['preset_cali_start', 'preset_cali', 'preset_muscle_up', 'preset_levers', 'preset_planche', 'preset_rings', 'preset_street'] },
  { name: '🏋️ Siłownia i kulturystyka', ids: ['preset_ab', 'preset_fbw', 'preset_ul', 'preset_ppl', 'preset_split5', 'preset_arms', 'preset_glutes'] }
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
