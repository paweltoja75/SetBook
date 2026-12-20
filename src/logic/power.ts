// Wskaźnik siły całego ciała: łączy ćwiczenia z ciężarem i z masą ciała w jedną, uczciwą liczbę.
//
// 1) Ciężar serii = ciężar zewnętrzny + część masy ciała, którą faktycznie podnosisz.
//    Pompki: ok. 64% masy ciała (Ebben i in. 2011, J Strength Cond Res 25(10)); nogi wyżej ok. 74%, ręce wyżej ok. 55%.
//    Podciąganie i dipy: ok. 95% (całe ciało bez dłoni i przedramion; tabele segmentów ciała Wintera / Dempstera).
//    Przysiad bez sztangi: ok. 88% (bez podudzi i stóp, ok. 12% masy wg Wintera). Unoszenie nóg: ok. 32% (masa nóg).
// 2) Szacowany 1RM ze wzoru Wathana (LeSuer i in. 1997, J Strength Cond Res 11(4) — jeden z najdokładniejszych,
//    także przy wielu powtórzeniach): 1RM = 100·ciężar / (48,8 + 53,8·e^(−0,075·powtórzenia)).
//    Dzięki temu 15 podciągnięć bez obciążenia i 5 z +20 kg porównuje się w tych samych kilogramach.
// 3) Każde ćwiczenie liczy się względem samego siebie (postęp w %), więc ciężkie boje nie przytłaczają
//    ćwiczeń z masą ciała. Indeks łańcuchowy: zmiana tydzień do tygodnia liczona tylko na ćwiczeniach
//    zrobionych w obu okresach, wielostawowe mają wagę 1, izolowane 0,5. Start = 100.
import type { AppState, SetEntry } from '../types';
import type { Exercise } from '../data/exercises';
import { finishedWorkouts, getExercise, parseDate, todayStr } from '../store';
import { mondayOf } from './game';
import { isCounted } from './training';

const BW_SHARE: Record<string, number> = {
  pushup: 0.64, pushup_wide: 0.64, pushup_diamond: 0.64, pushup_weighted: 0.64, pushup_handles: 0.64, pushup_rings: 0.64, pushup_clap: 0.64,
  pushup_knee: 0.49, pushup_incline: 0.55, pushup_decline: 0.74, pushup_handles_decline: 0.74, pushup_archer: 0.8, pseudo_planche_pu: 0.75,
  pike_pushup: 0.7, hspu_wall: 0.9, bench_dips: 0.6, triceps_ext_bw: 0.6,
  australian_row: 0.6, rings_row: 0.6, hyperext: 0.5, hyperext_w: 0.5, scap_pullup: 0.95, pullup_negative: 0.95,
  squat_bw: 0.88, squat_backpack: 0.88, jump_squat: 0.88, lunge_bw: 0.88, bulgarian_backpack: 0.88, pistol: 0.88, shrimp_squat: 0.88,
  glute_bridge: 0.5, nordic_curl: 0.6, calf_bw: 0.97,
  leg_raise_hang: 0.32, knee_raise_hang: 0.32, toes_to_bar: 0.32, leg_raise_lying: 0.32, captain_chair: 0.32, dragon_flag: 0.5, ab_wheel: 0.5, crunch: 0.3, russian_twist: 0.3
};
const DEFAULT_BY_MUSCLE: Record<string, number> = { plecy: 0.95, klatka: 0.64, triceps: 0.95, barki: 0.7, czworoglowe: 0.88, posladki: 0.5, dwuglowe: 0.6, lydki: 0.97, brzuch: 0.32 };

/** Jaka część masy ciała jest podnoszona w ćwiczeniu z masą ciała (0 = nie dotyczy). */
export function bwShare(ex: Exercise): number {
  if (ex.kind !== 'bodyweight' && ex.kind !== 'weighted_bw' && ex.kind !== 'assisted') return 0;
  if (ex.equip === 'gumy') return 0; // opór gumy jest nieznany
  return BW_SHARE[ex.id] ?? DEFAULT_BY_MUSCLE[ex.muscle] ?? 0.7;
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

export function fairE1rm(ex: Exercise, sets: SetEntry[], bw: number): number {
  if (ex.kind === 'time' || ex.kind === 'cardio') return 0;
  return Math.max(0, ...sets.filter(isCounted).filter(s => (s.reps || 0) <= 40).map(s => wathan(fairLoad(ex, s, bw), s.reps || 0)));
}

export interface PowerPoint { week: string; label: string; index: number }
export interface PowerReport { points: PowerPoint[]; change4w: number; changeAll: number; movers: { id: string; name: string; pct: number }[]; exercises: number }

/** Indeks siły całego ciała tydzień po tygodniu. Najlepszy wynik ćwiczenia liczy się z okna 4 tygodni (rotacja A/B). */
export function powerIndex(st: AppState): PowerReport {
  const bw = st.profile.weight || 75;
  const ws = finishedWorkouts(st).slice().sort((a, b) => a.date.localeCompare(b.date));
  if (!ws.length) return { points: [], change4w: 0, changeAll: 0, movers: [], exercises: 0 };
  // najlepszy uczciwy 1RM każdego ćwiczenia w każdym tygodniu
  const weekly = new Map<string, Map<string, number>>();
  const wk = (d: string) => { const m = mondayOf(parseDate(d)); return m.getFullYear() + '-' + String(m.getMonth() + 1).padStart(2, '0') + '-' + String(m.getDate()).padStart(2, '0'); };
  ws.forEach(w => w.exercises.forEach(el => {
    const ex = getExercise(el.exerciseId, st);
    const v = fairE1rm(ex, el.sets, bw);
    if (!v) return;
    const k = wk(w.date);
    const m = weekly.get(k) || new Map<string, number>(); weekly.set(k, m);
    m.set(ex.id, Math.max(m.get(ex.id) || 0, v));
  }));
  const weeks: string[] = [];
  const start = parseDate(wk(ws[0].date)), end = mondayOf(new Date());
  for (const d = new Date(start); d <= end; d.setDate(d.getDate() + 7)) weeks.push(wk(todayStr(d)));
  const windowBest = (i: number) => {
    const out = new Map<string, number>();
    for (let j = Math.max(0, i - 3); j <= i; j++) weekly.get(weeks[j])?.forEach((v, id) => out.set(id, Math.max(out.get(id) || 0, v)));
    return out;
  };
  const weightOf = (id: string) => getExercise(id, st).compound ? 1 : 0.5;
  const points: PowerPoint[] = [];
  let idx = 100, prev = windowBest(0);
  const first = new Map<string, number>(), last = new Map<string, number>();
  weeks.forEach((k, i) => {
    const cur = windowBest(i);
    if (i > 0) {
      let num = 0, den = 0;
      cur.forEach((v, id) => { const p = prev.get(id); if (p) { const wgt = weightOf(id); num += wgt * Math.log(v / p); den += wgt; } });
      if (den) idx *= Math.exp(num / den);
    }
    cur.forEach((v, id) => { if (!first.has(id)) first.set(id, v); last.set(id, v); });
    prev = cur;
    const d = parseDate(k);
    points.push({ week: k, label: d.getDate() + '.' + (d.getMonth() + 1), index: Math.round(idx * 10) / 10 });
  });
  const lastI = points[points.length - 1].index;
  const back = points[Math.max(0, points.length - 5)].index;
  const movers = Array.from(last.entries()).map(([id, v]) => ({ id, name: getExercise(id, st).name, pct: Math.round((v / (first.get(id) || v) - 1) * 100) })).sort((a, b) => b.pct - a.pct);
  return { points, change4w: Math.round((lastI / back - 1) * 1000) / 10, changeAll: Math.round((lastI / 100 - 1) * 1000) / 10, movers, exercises: last.size };
}
