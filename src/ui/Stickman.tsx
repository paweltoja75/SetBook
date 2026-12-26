import { useEffect, useRef } from 'react';
import type { Exercise } from '../data/exercises';

// Animowany stickman pokazujący ruch ćwiczenia. Oryginalna grafika: dwie pozy na wzorzec ruchu,
// płynnie przechodzące jedna w drugą. Współrzędne w polu 100×100, podłoga na y=95.
type P = [number, number];
interface Pose { head: P; sh: P; hip: P; el: P; ha: P; kn: P; ft: P; el2?: P; ha2?: P; kn2?: P; ft2?: P; sh2?: P }
type Gear = 'barbell-side' | 'barbell-front' | 'dumbbell' | 'dumbbells' | 'pullbar' | 'dipbars' | 'bench' | 'cable' | 'kettlebell' | 'lowbar' | 'rings' | 'pole' | 'none';
interface Pattern { a: Pose; b: Pose; gear: Gear[]; hold?: boolean; label?: string }

const stand: Pose = { head: [50, 13], sh: [50, 24], hip: [50, 54], el: [50, 40], ha: [51, 55], kn: [50, 74], ft: [50, 94] };
const front = (o: Partial<Pose> = {}): Pose => ({
  head: [50, 14], sh: [43, 25], sh2: [57, 25], hip: [50, 56], el: [38, 38], ha: [37, 52], el2: [62, 38], ha2: [63, 52],
  kn: [45, 75], ft: [44, 94], kn2: [55, 75], ft2: [56, 94], ...o
});
const mv = (p: Pose, dx: number, dy: number): Pose => {
  const o = {} as Pose;
  (Object.keys(p) as (keyof Pose)[]).forEach(k => { const v = p[k]; if (v) o[k] = [v[0] + dx, v[1] + dy]; });
  return o;
};

const PATTERNS: Record<string, Pattern> = {
  squat: {
    gear: ['barbell-side'],
    a: { head: [50, 13], sh: [50, 24], hip: [49, 53], el: [42, 30], ha: [47, 22], kn: [51, 74], ft: [49, 94] },
    b: { head: [56, 31], sh: [52, 40], hip: [36, 64], el: [44, 46], ha: [49, 38], kn: [60, 72], ft: [49, 94] }
  },
  squatBw: {
    gear: ['none'],
    a: { head: [50, 13], sh: [50, 24], hip: [49, 53], el: [58, 34], ha: [66, 30], kn: [51, 74], ft: [49, 94] },
    b: { head: [56, 31], sh: [52, 40], hip: [36, 64], el: [62, 44], ha: [72, 42], kn: [60, 72], ft: [49, 94] }
  },
  goblet: {
    gear: ['kettlebell'],
    a: { head: [50, 13], sh: [50, 24], hip: [49, 53], el: [54, 38], ha: [56, 30], kn: [51, 74], ft: [49, 94] },
    b: { head: [56, 31], sh: [52, 40], hip: [36, 64], el: [58, 52], ha: [60, 44], kn: [60, 72], ft: [49, 94] }
  },
  legpress: {
    gear: ['none'],
    a: { head: [24, 50], sh: [30, 58], hip: [44, 74], el: [36, 68], ha: [42, 76], kn: [58, 56], ft: [72, 52] },
    b: { head: [24, 50], sh: [30, 58], hip: [44, 74], el: [36, 68], ha: [42, 76], kn: [62, 64], ft: [82, 50] }
  },
  hinge: {
    gear: ['barbell-side'],
    a: { head: [50, 13], sh: [50, 24], hip: [48, 54], el: [51, 40], ha: [52, 56], kn: [50, 74], ft: [50, 94] },
    b: { head: [70, 38], sh: [63, 42], hip: [38, 56], el: [60, 60], ha: [56, 78], kn: [50, 74], ft: [50, 94] }
  },
  deadlift: {
    gear: ['barbell-side'],
    a: { head: [50, 13], sh: [50, 24], hip: [48, 54], el: [51, 40], ha: [52, 56], kn: [50, 74], ft: [50, 94] },
    b: { head: [68, 42], sh: [62, 46], hip: [38, 62], el: [59, 66], ha: [56, 85], kn: [56, 76], ft: [50, 94] }
  },
  bench: {
    gear: ['bench', 'barbell-side'],
    a: { head: [80, 61], sh: [72, 63], hip: [42, 63], el: [72, 50], ha: [72, 36], kn: [28, 70], ft: [24, 94] },
    b: { head: [80, 61], sh: [72, 63], hip: [42, 63], el: [62, 66], ha: [70, 54], kn: [28, 70], ft: [24, 94] }
  },
  fly: {
    gear: ['bench', 'dumbbell'],
    a: { head: [80, 61], sh: [72, 63], hip: [42, 63], el: [72, 48], ha: [72, 36], kn: [28, 70], ft: [24, 94] },
    b: { head: [80, 61], sh: [72, 63], hip: [42, 63], el: [64, 58], ha: [56, 64], kn: [28, 70], ft: [24, 94] }
  },
  ohp: {
    gear: ['barbell-front'],
    a: front({ el: [36, 34], ha: [39, 24], el2: [64, 34], ha2: [61, 24] }),
    b: front({ el: [37, 14], ha: [39, 3], el2: [63, 14], ha2: [61, 3] })
  },
  ohpDb: {
    gear: ['dumbbells'],
    a: front({ el: [34, 34], ha: [36, 22], el2: [66, 34], ha2: [64, 22] }),
    b: front({ el: [36, 14], ha: [39, 3], el2: [64, 14], ha2: [61, 3] })
  },
  lateral: {
    gear: ['dumbbells'],
    a: front({ el: [39, 40], ha: [40, 54], el2: [61, 40], ha2: [60, 54] }),
    b: front({ el: [32, 28], ha: [20, 27], el2: [68, 28], ha2: [80, 27] })
  },
  frontRaise: {
    gear: ['dumbbell'],
    a: { ...stand, el: [52, 40], ha: [54, 55] },
    b: { ...stand, el: [62, 26], ha: [76, 24] }
  },
  shrug: {
    gear: ['dumbbells'],
    a: front(),
    b: front({ sh: [43, 21], sh2: [57, 21], el: [38, 34], ha: [37, 48], el2: [62, 34], ha2: [63, 48] })
  },
  row: {
    gear: ['barbell-side'],
    a: { head: [72, 37], sh: [64, 42], hip: [40, 55], el: [64, 58], ha: [63, 72], kn: [48, 74], ft: [47, 94] },
    b: { head: [72, 37], sh: [64, 42], hip: [40, 55], el: [52, 46], ha: [58, 58], kn: [48, 74], ft: [47, 94] }
  },
  rowCable: {
    gear: ['cable'],
    a: { head: [40, 46], sh: [40, 56], hip: [36, 82], el: [52, 64], ha: [64, 66], kn: [56, 78], ft: [72, 88] },
    b: { head: [36, 46], sh: [37, 56], hip: [36, 82], el: [28, 64], ha: [44, 66], kn: [56, 78], ft: [72, 88] }
  },
  pullup: {
    gear: ['pullbar'],
    a: front({ head: [50, 26], sh: [43, 34], sh2: [57, 34], el: [37, 20], ha: [36, 7], el2: [63, 20], ha2: [64, 7], hip: [50, 62], kn: [47, 78], ft: [46, 94], kn2: [53, 78], ft2: [54, 94] }),
    b: front({ head: [50, 6], sh: [43, 16], sh2: [57, 16], el: [32, 20], ha: [36, 7], el2: [68, 20], ha2: [64, 7], hip: [50, 44], kn: [47, 60], ft: [46, 76], kn2: [53, 60], ft2: [54, 76] })
  },
  pulldown: {
    gear: ['cable'],
    a: front({ el: [36, 12], ha: [34, 2], el2: [64, 12], ha2: [66, 2], hip: [50, 60], kn: [40, 64], ft: [40, 84], kn2: [60, 64], ft2: [60, 84] }),
    b: front({ el: [32, 30], ha: [34, 20], el2: [68, 30], ha2: [66, 20], hip: [50, 60], kn: [40, 64], ft: [40, 84], kn2: [60, 64], ft2: [60, 84] })
  },
  dip: {
    gear: ['dipbars'],
    a: front({ head: [50, 14], sh: [43, 25], sh2: [57, 25], el: [36, 34], ha: [33, 44], el2: [64, 34], ha2: [67, 44], hip: [50, 54], kn: [48, 70], ft: [50, 84], kn2: [52, 70], ft2: [54, 84] }),
    b: front({ head: [50, 28], sh: [43, 38], sh2: [57, 38], el: [30, 32], ha: [33, 44], el2: [70, 32], ha2: [67, 44], hip: [50, 66], kn: [48, 80], ft: [50, 92], kn2: [52, 80], ft2: [54, 92] })
  },
  burpee: {
    gear: ['none'],
    a: { head: [64, 56], sh: [58, 62], hip: [42, 70], el: [62, 78], ha: [66, 93], kn: [56, 72], ft: [44, 93] },
    b: { head: [80, 60], sh: [72, 64], hip: [44, 74], el: [72, 78], ha: [72, 93], kn: [30, 84], ft: [16, 93] }
  },
  pushup: {
    gear: ['none'],
    a: { head: [80, 60], sh: [72, 64], hip: [44, 74], el: [72, 78], ha: [72, 93], kn: [30, 84], ft: [16, 93] },
    b: { head: [82, 80], sh: [72, 83], hip: [44, 86], el: [60, 80], ha: [72, 93], kn: [30, 90], ft: [16, 93] }
  },
  curl: {
    gear: ['dumbbell'],
    a: { ...stand, el: [51, 40], ha: [53, 56] },
    b: { ...stand, el: [51, 40], ha: [58, 27] }
  },
  pushdown: {
    gear: ['cable'],
    a: { ...stand, el: [53, 39], ha: [62, 30] },
    b: { ...stand, el: [53, 39], ha: [56, 56] }
  },
  overheadExt: {
    gear: ['dumbbell'],
    a: { ...stand, el: [56, 8], ha: [44, 18] },
    b: { ...stand, el: [56, 8], ha: [58, -4] }
  },
  lunge: {
    gear: ['dumbbells'],
    a: { ...stand, kn2: [50, 74], ft2: [50, 94] },
    b: { head: [50, 26], sh: [50, 37], hip: [49, 66], el: [50, 52], ha: [51, 66], kn: [66, 72], ft: [66, 94], kn2: [40, 88], ft2: [28, 93] }
  },
  hipThrust: {
    gear: ['bench', 'barbell-side'],
    a: { head: [82, 56], sh: [76, 62], hip: [52, 86], el: [62, 78], ha: [54, 80], kn: [34, 72], ft: [28, 93] },
    b: { head: [82, 56], sh: [76, 62], hip: [52, 66], el: [62, 64], ha: [54, 62], kn: [34, 66], ft: [28, 93] }
  },
  legExt: {
    gear: ['none'],
    a: { head: [40, 34], sh: [40, 45], hip: [40, 72], el: [44, 58], ha: [48, 70], kn: [62, 72], ft: [64, 92] },
    b: { head: [40, 34], sh: [40, 45], hip: [40, 72], el: [44, 58], ha: [48, 70], kn: [62, 72], ft: [84, 70] }
  },
  legCurl: {
    gear: ['none'],
    a: { head: [84, 76], sh: [76, 80], hip: [50, 80], el: [80, 88], ha: [86, 92], kn: [28, 80], ft: [8, 80] },
    b: { head: [84, 76], sh: [76, 80], hip: [50, 80], el: [80, 88], ha: [86, 92], kn: [28, 80], ft: [24, 60] }
  },
  calf: {
    gear: ['none'],
    a: stand,
    b: { ...mv(stand, 0, -5), ft: [50, 92] }
  },
  plank: {
    gear: ['none'], hold: true,
    a: { head: [80, 70], sh: [72, 74], hip: [44, 79], el: [72, 93], ha: [80, 93], kn: [30, 86], ft: [16, 93] },
    b: { head: [80, 69], sh: [72, 73], hip: [44, 77], el: [72, 93], ha: [80, 93], kn: [30, 85], ft: [16, 93] }
  },
  crunch: {
    gear: ['none'],
    a: { head: [80, 88], sh: [72, 90], hip: [44, 90], el: [78, 80], ha: [82, 86], kn: [32, 74], ft: [22, 92] },
    b: { head: [66, 64], sh: [62, 72], hip: [44, 90], el: [66, 60], ha: [70, 64], kn: [32, 74], ft: [22, 92] }
  },
  legRaise: {
    gear: ['pullbar'],
    a: { head: [50, 26], sh: [50, 34], hip: [50, 62], el: [50, 20], ha: [50, 7], kn: [50, 78], ft: [50, 94] },
    b: { head: [50, 26], sh: [50, 34], hip: [50, 62], el: [50, 20], ha: [50, 7], kn: [64, 62], ft: [80, 60] }
  },
  bridge: {
    gear: ['none'],
    a: { head: [84, 88], sh: [76, 90], hip: [52, 90], el: [66, 92], ha: [58, 93], kn: [34, 74], ft: [28, 93] },
    b: { head: [84, 88], sh: [76, 90], hip: [52, 72], el: [66, 92], ha: [58, 93], kn: [34, 70], ft: [28, 93] }
  },
  hyperext: {
    gear: ['none'],
    a: { head: [70, 74], sh: [64, 68], hip: [44, 54], el: [66, 60], ha: [62, 60], kn: [30, 66], ft: [18, 76] },
    b: { head: [74, 44], sh: [66, 48], hip: [44, 54], el: [64, 42], ha: [62, 42], kn: [30, 66], ft: [18, 76] }
  },
  run: {
    gear: ['none'],
    a: { head: [52, 13], sh: [51, 24], hip: [49, 54], el: [40, 36], ha: [44, 46], kn: [62, 66], ft: [58, 86], el2: [60, 38], ha2: [68, 30], kn2: [44, 74], ft2: [30, 84] },
    b: { head: [52, 13], sh: [51, 24], hip: [49, 54], el: [60, 38], ha: [68, 30], kn: [44, 74], ft: [30, 84], el2: [40, 36], ha2: [44, 46], kn2: [62, 66], ft2: [58, 86] }
  },
  swing: {
    gear: ['kettlebell'],
    a: { head: [68, 40], sh: [62, 44], hip: [40, 58], el: [54, 60], ha: [46, 74], kn: [48, 76], ft: [48, 94] },
    b: { head: [50, 13], sh: [50, 24], hip: [48, 54], el: [62, 30], ha: [74, 26], kn: [50, 74], ft: [50, 94] }
  },
  hang: {
    gear: ['pullbar'], hold: true,
    a: front({ head: [50, 26], sh: [43, 34], sh2: [57, 34], el: [38, 20], ha: [36, 7], el2: [62, 20], ha2: [64, 7], hip: [50, 62], kn: [47, 78], ft: [46, 94], kn2: [53, 78], ft2: [54, 94] }),
    b: front({ head: [50, 27], sh: [43, 35], sh2: [57, 35], el: [38, 21], ha: [36, 7], el2: [62, 21], ha2: [64, 7], hip: [50, 63], kn: [47, 79], ft: [46, 94], kn2: [53, 79], ft2: [54, 94] })
  }
};

// Kalistenika: pozycje, których nie da się pokazać wzorcem z siłowni.
const lever: Pose = { head: [79, 39], sh: [68, 38], hip: [42, 38], el: [61, 23], ha: [54, 7], kn: [24, 38], ft: [6, 38] };
const planche: Pose = { head: [80, 58], sh: [69, 62], hip: [43, 62], el: [65, 78], ha: [60, 93], kn: [25, 62], ft: [7, 62] };
const handstand: Pose = { head: [54, 78], sh: [50, 68], hip: [50, 39], el: [50, 81], ha: [50, 93], kn: [50, 20], ft: [50, 1] };
const lsit: Pose = { head: [40, 38], sh: [40, 49], hip: [42, 79], el: [38, 64], ha: [42, 78], kn: [62, 78], ft: [82, 78] };
Object.assign(PATTERNS, {
  muscleUp: {
    gear: ['lowbar'],
    a: { head: [46, 57], sh: [47, 66], hip: [48, 84], el: [49, 53], ha: [52, 40], kn: [60, 90], ft: [46, 94] },
    b: { head: [52, 0], sh: [51, 11], hip: [48, 40], el: [47, 26], ha: [52, 40], kn: [47, 59], ft: [45, 77] }
  },
  barDip: {
    gear: ['lowbar'],
    a: { head: [52, 0], sh: [51, 11], hip: [48, 40], el: [47, 26], ha: [52, 40], kn: [47, 59], ft: [45, 77] },
    b: { head: [62, 16], sh: [57, 26], hip: [42, 50], el: [42, 27], ha: [52, 40], kn: [38, 68], ft: [34, 85] }
  },
  lever: { gear: ['pullbar'], hold: true, a: lever, b: { ...mv(lever, 0, 1.5), ha: lever.ha } },
  leverRaise: { gear: ['pullbar'], a: { head: [54, 27], sh: [52, 35], hip: [50, 62], el: [53, 21], ha: [54, 7], kn: [49, 78], ft: [48, 94] }, b: lever },
  leverRow: { gear: ['pullbar'], a: lever, b: { head: [77, 23], sh: [66, 22], hip: [40, 23], el: [70, 9], ha: [54, 7], kn: [22, 23], ft: [4, 23] } },
  invertedHang: { gear: ['pullbar'], a: { head: [54, 27], sh: [52, 35], hip: [50, 62], el: [53, 21], ha: [54, 7], kn: [49, 78], ft: [48, 94] }, b: { head: [57, 46], sh: [52, 37], hip: [46, 18], el: [53, 22], ha: [54, 7], kn: [62, 14], ft: [78, 18] } },
  planche: { gear: ['none'], hold: true, a: planche, b: { ...mv(planche, 0, 1.5), ha: planche.ha } },
  planchePush: { gear: ['none'], a: planche, b: { head: [80, 75], sh: [69, 79], hip: [43, 79], el: [54, 78], ha: [60, 93], kn: [25, 79], ft: [7, 79] } },
  handstand: { gear: ['none'], hold: true, a: handstand, b: { ...handstand, hip: [51, 39], kn: [52, 20], ft: [53, 1] } },
  hspu: { gear: ['none'], a: handstand, b: { head: [57, 88], sh: [50, 79], hip: [50, 50], el: [39, 85], ha: [50, 93], kn: [50, 31], ft: [50, 12] } },
  pike: {
    gear: ['none'],
    a: { head: [66, 74], sh: [62, 65], hip: [44, 44], el: [67, 79], ha: [72, 93], kn: [33, 69], ft: [22, 93] },
    b: { head: [72, 88], sh: [64, 78], hip: [44, 48], el: [56, 88], ha: [72, 93], kn: [33, 71], ft: [22, 93] }
  },
  lsit: { gear: ['none'], hold: true, a: { ...mv(lsit, 0, 4), ha: [42, 93], el: [39, 74] }, b: { ...mv(lsit, 0, 3), ha: [42, 93], el: [39, 73] } },
  flag: {
    gear: ['pole'], hold: true,
    a: { head: [40, 34], sh: [44, 45], hip: [66, 45], el: [32, 31], ha: [20, 19], el2: [33, 58], ha2: [20, 70], sh2: [44, 45], kn: [81, 45], ft: [96, 45] },
    b: { head: [40, 35], sh: [44, 46], hip: [66, 47], el: [32, 32], ha: [20, 19], el2: [33, 58], ha2: [20, 70], sh2: [44, 46], kn: [81, 47], ft: [96, 47] }
  },
  cross: {
    gear: ['rings'], hold: true,
    a: front({ head: [50, 17], el: [30, 27], ha: [16, 28], el2: [70, 27], ha2: [84, 28] }),
    b: front({ head: [50, 18], sh: [43, 26], sh2: [57, 26], el: [30, 27], ha: [16, 28], el2: [70, 27], ha2: [84, 28] })
  }
} satisfies Record<string, Pattern>);

/** Dobiera wzorzec ruchu do ćwiczenia (po id, potem po partii). */
export function patternFor(ex: Exercise): string {
  const id = ex.id;
  const r: [RegExp, string][] = [
    [/knee_ext/, 'legExt'], [/sit_to_stand/, 'squatBw'], [/step_down|hip_flexor/, 'lunge'], [/balance|ankle|towel_scrunch/, 'calf'], [/cat_cow/, 'plank'], [/wall_slide/, 'ohp'], [/^neck_(chin|iso)/, 'shrug'],
    [/^burpee/, 'burpee'], [/^pushup_(?!shoot)/, 'pushup'], [/^(dead|active)_hang/, 'hang'], [/muscle_up|bar_kip/, 'muscleUp'], [/dips_(bar|korean)|support_bar/, 'barDip'], [/^iron_cross|maltese/, 'cross'], [/human_flag/, 'flag'],
    [/skin_the_cat|hang_inverted|bar_360|bar_pullover|bar_hip|rings_roll|german_hang/, 'invertedHang'], [/front_lever_row|lever_pull/, 'leverRow'], [/lever_(raise|negative)|ice_cream/, 'leverRaise'],
    [/elbow_lever/, 'planche'], [/front_lever|back_lever|victorian/, 'lever'], [/^planche_(?!lean).*pushup/, 'planchePush'], [/^planche_(?!lean)|frog/, 'planche'],
    [/hspu|tiger/, 'hspu'], [/pike_pushup|wall_walk|pike_box/, 'pike'], [/handstand|shoulder_stand/, 'handstand'], [/^l_sit/, 'lsit'], [/bridge_hold/, 'bridge'],
    [/^plank|^side_plank|bear_crawl|pushup_shoot/, 'plank'], [/planche_lean$/, 'plank'], [/^rings_(curl|triceps)|curl_bw|pelican/, 'rowCable'], [/hefesto/, 'pullup'], [/leg_curl/, 'legCurl'],
    [/headbanger|pullup_/, 'pullup'], [/^pistol/, 'squatBw'], [/^knee_raise/, 'legRaise'], [/rope_climb|entrada/, 'pullup'], [/bars_leg|dips_/, 'dip'],
    [/pullover_(cable|m$)|straight_arm/, 'pulldown'], [/_jump|cossack|sissy|deadlift_tire/, 'squatBw'], [/pull_through|jefferson|clean_pull|^snatch$|snatch_(power|kb)|hang_clean/, 'deadlift'], [/clean_high|upright/, 'lateral'],
    [/wrist|^neck|^bench_(jm|tate)/, id.startsWith('bench') ? 'bench' : 'curl'], [/rotation_|landmine_twist/, 'frontRaise'], [/sit_up|hollow_rock|tuck_rings|rings_pike|wipers_floor|leg_raise_(bench|lying)/, 'crunch'], [/rings_leg/, 'legCurl'],
    [/band_walk|clam/, 'legExt'], [/ball_slam/, 'swing'], [/halo/, 'overheadExt'], [/farmers|yoke/, 'shrug'],
    [/burpee/, 'burpee'], [/chest_stretch/, 'lateral'], [/goblet/, 'goblet'], [/leg_press|hack|pendulum|belt_squat|calf_leg_press/, 'legpress'], [/calf/, 'calf'],
    [/squat_bw|jump_squat|pistol|shrimp|wall_sit|thruster/, 'squatBw'], [/squat/, 'squat'],
    [/lunge|bulgarian|step_up/, 'lunge'], [/rdl|stiff|good_morning|single_leg/, 'hinge'], [/swing/, 'swing'],
    [/deadlift|rack_pull|power_clean|clean/, 'deadlift'], [/hip_thrust/, 'hipThrust'], [/glute_bridge|glute_kick/, 'bridge'],
    [/leg_ext|adductor|abductor/, 'legExt'], [/leg_curl|nordic/, 'legCurl'],
    [/fly|pec_deck|pullover|reverse_pec/, 'fly'], [/bench_dips|dips|captain|l_sit/, 'dip'],
    [/pushup|planche|hspu|pike/, 'pushup'], [/bench|chest_press|incline_press|skullcrusher|svend|floor/, 'bench'],
    [/leg_raise|knee_raise|toes_to_bar|front_lever/, 'legRaise'], [/dead_hang|scap|handstand/, 'hang'],
    [/pullup|chinup|muscle_up/, 'pullup'], [/pulldown|straight_arm/, 'pulldown'],
    [/row_cable|row_m|face_pull|rear_delt_cable|band_pull|rings_row|australian/, 'rowCable'], [/row|rear_delt/, 'row'],
    [/lateral|upright/, 'lateral'], [/front_raise/, 'frontRaise'], [/shrug|farmers/, 'shrug'],
    [/ohp_db|arnold|snatch|kb_clean/, 'ohpDb'], [/ohp|press|landmine/, 'ohp'],
    [/pushdown|kickback|triceps_m|triceps_ext/, 'pushdown'], [/overhead_ext/, 'overheadExt'],
    [/curl/, 'curl'], [/plank|hollow|pallof|dead_bug|mountain/, 'plank'],
    [/crunch|sit|v_up|russian|dragon|ab_wheel|woodchop|leg_raise_lying/, 'crunch'], [/hyperext|back_ext|superman/, 'hyperext'],
    [/run|treadmill|walk|stairs|elliptical|jump_rope|burpee|bike|rower|swim|sled|battle/, 'run']
  ];
  for (const [re, p] of r) if (re.test(id)) return p;
  const byMuscle: Record<string, string> = { klatka: 'bench', plecy: 'row', barki: 'ohp', biceps: 'curl', triceps: 'pushdown', czworoglowe: 'squat', dwuglowe: 'hinge', posladki: 'bridge', lydki: 'calf', brzuch: 'crunch', kaptury: 'shrug', przedramiona: 'curl', calosc: 'run' };
  return byMuscle[ex.muscle] || 'squatBw';
}

function gearFor(ex: Exercise, p: Pattern): Gear[] {
  const g = p.gear.slice();
  const swap = (from: Gear, to: Gear) => { const i = g.indexOf(from); if (i >= 0) g[i] = to; };
  if (ex.equip === 'hantle' || ex.equip === 'kettlebell') { swap('barbell-side', 'dumbbell'); swap('barbell-front', 'dumbbells'); }
  if (ex.equip === 'masa' || ex.equip === 'gumy' || ex.equip === 'drazek' || ex.equip === 'poręcze' || ex.equip === 'kolka' || ex.equip === 'paraletki') { swap('barbell-side', 'none'); swap('dumbbell', 'none'); swap('dumbbells', 'none'); swap('kettlebell', 'none'); }
  if (ex.equip === 'wyciag') { swap('barbell-side', 'cable'); swap('dumbbell', 'cable'); swap('dumbbells', 'cable'); }
  if (ex.equip === 'kolka') { swap('pullbar', 'rings'); swap('lowbar', 'rings'); swap('dipbars', 'rings'); swap('cable', 'rings'); if (!g.some(x => x !== 'none')) g.push('rings'); }
  if (ex.equip === 'maszyna') { swap('barbell-side', 'none'); swap('dumbbell', 'none'); swap('dumbbells', 'none'); }
  return g;
}

const lerp = (a: P, b: P, t: number): P => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const ease = (t: number) => t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;

/** Animacja w prawym górnym rogu karty ćwiczenia: ruch w górę i w dół w tempie ok. 2,4 s. */
export default function Stickman({ ex, size = 96, onlyVisible = false, thick = false }: { ex: Exercise; size?: number; onlyVisible?: boolean; thick?: boolean }) {
  const ref = useRef<SVGSVGElement>(null);
  const key = patternFor(ex);
  useEffect(() => {
    const p = PATTERNS[key];
    const gear = gearFor(ex, p);
    const svg = ref.current;
    if (!svg) return;
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    let raf = 0;
    const start = performance.now();
    const period = p.hold ? 3200 : 2400;
    const line = (id: string, a?: P, b?: P) => {
      const el = svg.querySelector('#' + id) as SVGLineElement | null;
      if (!el) return;
      if (!a || !b) { el.setAttribute('visibility', 'hidden'); return; }
      el.setAttribute('visibility', 'visible');
      el.setAttribute('x1', a[0].toFixed(1)); el.setAttribute('y1', a[1].toFixed(1)); el.setAttribute('x2', b[0].toFixed(1)); el.setAttribute('y2', b[1].toFixed(1));
    };
    const draw = (now: number) => {
      const ph = ((now - start) % period) / period;
      const t = reduce ? 0.5 : ease(ph < 0.5 ? ph * 2 : 2 - ph * 2);
      const q = {} as Pose;
      (Object.keys(p.a) as (keyof Pose)[]).forEach(k => { const a = p.a[k], b = p.b[k] || a; if (a && b) q[k] = lerp(a, b, t); });
      const sh2 = q.sh2 || q.sh;
      line('neck', q.head, q.sh); line('torso', [(q.sh[0] + sh2[0]) / 2, (q.sh[1] + sh2[1]) / 2], q.hip);
      line('shl', q.sh2 ? q.sh : undefined, q.sh2);
      line('ua', q.sh, q.el); line('fa', q.el, q.ha); line('th', q.hip, q.kn); line('sn', q.kn, q.ft);
      line('ua2', q.el2 ? sh2 : undefined, q.el2); line('fa2', q.el2, q.ha2); line('th2', q.kn2 ? q.hip : undefined, q.kn2); line('sn2', q.kn2, q.ft2);
      const head = svg.querySelector('#head') as SVGCircleElement;
      const hx = q.head[0] + (q.head[0] - q.sh[0]) * 0.15, hy = q.head[1] - 1;
      head.setAttribute('cx', hx.toFixed(1)); head.setAttribute('cy', hy.toFixed(1));
      // sprzęt
      const ha2 = q.ha2 || q.ha;
      const bar = svg.querySelector('#bar') as SVGLineElement;
      const p1 = svg.querySelector('#p1') as SVGRectElement, p2 = svg.querySelector('#p2') as SVGRectElement;
      const d1 = svg.querySelector('#d1') as SVGRectElement, d2 = svg.querySelector('#d2') as SVGRectElement;
      const cab = svg.querySelector('#cab') as SVGLineElement;
      [bar, p1, p2, d1, d2, cab].forEach(e => e.setAttribute('visibility', 'hidden'));
      const place = (r: SVGRectElement, c: P, w: number, h: number) => { r.setAttribute('x', (c[0] - w / 2).toFixed(1)); r.setAttribute('y', (c[1] - h / 2).toFixed(1)); r.setAttribute('width', String(w)); r.setAttribute('height', String(h)); r.setAttribute('visibility', 'visible'); };
      if (gear.includes('barbell-front')) {
        bar.setAttribute('visibility', 'visible');
        line('bar', [q.ha[0] - 18, q.ha[1]], [ha2[0] + 18, ha2[1]]);
        place(p1, [q.ha[0] - 13, q.ha[1]], 5, 16); place(p2, [ha2[0] + 13, ha2[1]], 5, 16);
      } else if (gear.includes('barbell-side')) {
        place(p1, q.ha, 6, 17);
      }
      if (gear.includes('dumbbell') || gear.includes('dumbbells') || gear.includes('kettlebell')) {
        const w = gear.includes('kettlebell') ? 8 : 10, h = gear.includes('kettlebell') ? 8 : 5;
        place(d1, q.ha, w, h);
        if (q.ha2 && !gear.includes('kettlebell')) place(d2, q.ha2, w, h);
      }
      const r1 = svg.querySelector('#r1') as SVGCircleElement, r2 = svg.querySelector('#r2') as SVGCircleElement;
      line('rl1', gear.includes('rings') ? [q.ha[0], -8] : undefined, [q.ha[0], q.ha[1] - 5]); line('rl2', gear.includes('rings') && q.ha2 ? [q.ha2[0], -8] : undefined, [ha2[0], ha2[1] - 5]);
      ([[r1, q.ha], [r2, gear.includes('rings') ? q.ha2 : undefined]] as [SVGCircleElement, P | undefined][]).forEach(([el, c]) => {
        el.setAttribute('visibility', gear.includes('rings') && c ? 'visible' : 'hidden');
        if (c) { el.setAttribute('cx', c[0].toFixed(1)); el.setAttribute('cy', c[1].toFixed(1)); }
      });
      if (gear.includes('cable')) { cab.setAttribute('visibility', 'visible'); line('cab', [q.ha[0] > 50 ? 92 : 50, 0], q.ha); }
      if (!reduce && running) raf = requestAnimationFrame(draw);
    };
    // Na listach animujemy tylko miniatury widoczne na ekranie, reszta stoi w pozie roboczej.
    let running = !onlyVisible;
    draw(start + period / 2);
    let io: IntersectionObserver | undefined;
    if (onlyVisible && typeof IntersectionObserver !== 'undefined') {
      io = new IntersectionObserver(([en]) => {
        const vis = en.isIntersecting;
        if (vis && !running) { running = true; raf = requestAnimationFrame(draw); }
        if (!vis && running) { running = false; cancelAnimationFrame(raf); }
      });
      io.observe(svg);
    }
    return () => { running = false; cancelAnimationFrame(raf); io?.disconnect(); };
  }, [key, ex, onlyVisible]);

  const p = PATTERNS[key];
  const gear = gearFor(ex, p);
  const S = { stroke: '#f3e9dc', strokeWidth: thick ? 7.5 : 5, strokeLinecap: 'round' as const };
  return (
    <svg ref={ref} viewBox="-4 -8 108 108" width={size} height={size} className="stickman" aria-label={'Animacja: ' + ex.name}>
      <line x1="0" y1="96" x2="100" y2="96" stroke="#3a3a40" strokeWidth="2" />
      {gear.includes('bench') && <rect x="30" y="68" width="56" height="5" rx="2" fill="#4a4a52" />}
      {gear.includes('bench') && <line x1="40" y1="73" x2="40" y2="95" stroke="#4a4a52" strokeWidth="3" />}
      {gear.includes('bench') && <line x1="78" y1="73" x2="78" y2="95" stroke="#4a4a52" strokeWidth="3" />}
      {gear.includes('pullbar') && <line x1="20" y1="6" x2="80" y2="6" stroke="#8e8a85" strokeWidth="3" strokeLinecap="round" />}
      {gear.includes('dipbars') && <><line x1="22" y1="46" x2="40" y2="46" stroke="#8e8a85" strokeWidth="3" /><line x1="60" y1="46" x2="78" y2="46" stroke="#8e8a85" strokeWidth="3" /></>}
      {gear.includes('lowbar') && <><line x1="24" y1="40" x2="80" y2="40" stroke="#8e8a85" strokeWidth="3" strokeLinecap="round" /><line x1="26" y1="40" x2="26" y2="95" stroke="#4a4a52" strokeWidth="2" /><line x1="78" y1="40" x2="78" y2="95" stroke="#4a4a52" strokeWidth="2" /></>}
      {gear.includes('pole') && <line x1="20" y1="-6" x2="20" y2="95" stroke="#8e8a85" strokeWidth="3" />}
      <line id="rl1" stroke="#8e8a85" strokeWidth="1.5" /><line id="rl2" stroke="#8e8a85" strokeWidth="1.5" />
      <circle id="r1" r="5" fill="none" style={{ stroke: 'var(--or)' }} strokeWidth="2.5" /><circle id="r2" r="5" fill="none" style={{ stroke: 'var(--or)' }} strokeWidth="2.5" />
      <line id="cab" stroke="#8e8a85" strokeWidth="1.5" strokeDasharray="2 2" />
      <line id="sn2" {...S} opacity=".55" /><line id="th2" {...S} opacity=".55" />
      <line id="ua2" {...S} opacity=".55" /><line id="fa2" {...S} opacity=".55" />
      <line id="sn" {...S} /><line id="th" {...S} />
      <line id="torso" {...S} strokeWidth={thick ? 10 : 7} /><line id="shl" {...S} strokeWidth={thick ? 8 : 6} /><line id="neck" {...S} />
      <line id="ua" {...S} /><line id="fa" {...S} />
      <circle id="head" r={thick ? 8.5 : 7} fill="#f3e9dc" />
      <line id="bar" style={{ stroke: 'var(--or)' }} strokeWidth={thick ? 4.5 : 3} strokeLinecap="round" />
      <rect id="p1" rx="1.5" style={{ fill: 'var(--or)' }} /><rect id="p2" rx="1.5" style={{ fill: 'var(--or)' }} />
      <rect id="d1" rx="1.5" style={{ fill: 'var(--or)' }} /><rect id="d2" rx="1.5" style={{ fill: 'var(--or)' }} />
    </svg>
  );
}

/** Miniatura ćwiczenia na listach: ten sam stickman, w ciemnym kafelku. */
export function ExThumb({ ex, size = 52 }: { ex: Exercise; size?: number }) {
  return <div className="ico stk" style={{ width: size, height: size }}><Stickman ex={ex} size={size} onlyVisible thick /></div>;
}
