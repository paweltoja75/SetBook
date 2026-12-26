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
  }
];

/** Grupy gotowych programów w zakładce Plany. */
export const PRESET_GROUPS: { name: string; ids: string[] }[] = [
  { name: '🤸 Kalistenika', ids: ['preset_cali_start', 'preset_cali', 'preset_muscle_up', 'preset_levers', 'preset_planche', 'preset_rings', 'preset_street'] },
  { name: '🏋️ Siłownia i kulturystyka', ids: ['preset_ab', 'preset_fbw', 'preset_ul', 'preset_ppl', 'preset_split5', 'preset_arms', 'preset_glutes', 'preset_machines', 'preset_dumbbells'] },
  { name: '🏠 Dom', ids: ['preset_home_ab', 'preset_home', 'preset_paralettes', 'preset_planks'] }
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
