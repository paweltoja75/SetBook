// Wskaźnik siły całego ciała: łączy ćwiczenia z ciężarem i z masą ciała w jedną, uczciwą liczbę.
//
// 1) Ciężar serii = ciężar zewnętrzny + część masy ciała, którą faktycznie podnosisz.
//    Pompki: ok. 64% masy ciała (Ebben i in. 2011, J Strength Cond Res 25(10)); nogi wyżej ok. 74%, ręce wyżej ok. 55%.
//    Podciąganie i dipy: ok. 95% (całe ciało bez dłoni i przedramion; tabele segmentów ciała Wintera / Dempstera).
//    Przysiad bez sztangi: ok. 88% (bez podudzi i stóp, ok. 12% masy wg Wintera). Unoszenie nóg: ok. 32% (masa nóg).
// 2) Szacowany 1RM ze wzoru Wathana (LeSuer i in. 1997, J Strength Cond Res 11(4) — jeden z najdokładniejszych,
//    także przy wielu powtórzeniach): 1RM = 100·ciężar / (48,8 + 53,8·e^(−0,075·powtórzenia)).
//    Wzory są najdokładniejsze do ok. 10 powtórzeń (Reynolds i in. 2006, J Strength Cond Res 20(3)), dlatego serie
//    z dodatkowym ciężarem i bez niego porównujemy osobno, a nie ze sobą.
// 3) Każde ćwiczenie liczy się względem samego siebie (postęp w %), więc ciężkie boje nie przytłaczają
//    ćwiczeń z masą ciała. Indeks łańcuchowy: zmiana tydzień do tygodnia liczona tylko na ćwiczeniach
//    zrobionych w obu okresach, wielostawowe mają wagę 1, izolowane 0,5. Start = 100.
import type { AppState, SetEntry } from '../types';
import type { Exercise } from '../data/exercises';
import { finishedWorkouts, getExercise, parseDate, todayStr } from '../store';
import { mondayOf } from './game';
import { fairLoad, laneOf, wathan } from './strength';
import { isCounted } from './training';

export function fairE1rm(ex: Exercise, sets: SetEntry[], bw: number): number {
  if (ex.kind === 'time' || ex.kind === 'cardio') return 0;
  return Math.max(0, ...sets.filter(isCounted).filter(s => (s.reps || 0) <= 40).map(s => wathan(fairLoad(ex, s, bw), s.reps || 0)));
}

/** Końcówka klucza serii z dodatkowym ciężarem: są porównywane tylko ze sobą. */
const KG = '|kg';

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
    const k = wk(w.date);
    (['kg', 'main'] as const).forEach(lane => {
      const v = fairE1rm(ex, el.sets.filter(s => laneOf(ex, s) === lane), bw);
      if (!v) return;
      const m = weekly.get(k) || new Map<string, number>(); weekly.set(k, m);
      const key = ex.id + (lane === 'kg' ? KG : '');
      m.set(key, Math.max(m.get(key) || 0, v));
    });
  }));
  const weeks: string[] = [];
  const start = parseDate(wk(ws[0].date)), end = mondayOf(new Date());
  for (const d = new Date(start); d <= end; d.setDate(d.getDate() + 7)) weeks.push(wk(todayStr(d)));
  const windowBest = (i: number) => {
    const out = new Map<string, number>();
    for (let j = Math.max(0, i - 3); j <= i; j++) weekly.get(weeks[j])?.forEach((v, id) => out.set(id, Math.max(out.get(id) || 0, v)));
    return out;
  };
  const weightOf = (key: string) => getExercise(key.replace(KG, ''), st).compound ? 1 : 0.5;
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
  const movers = Array.from(last.entries()).map(([key, v]) => { const id = key.replace(KG, ''); return { id, name: getExercise(id, st).name + (key === id ? '' : ' z ciężarem'), pct: Math.round((v / (first.get(key) || v) - 1) * 100) }; }).sort((a, b) => b.pct - a.pct);
  return { points, change4w: Math.round((lastI / back - 1) * 1000) / 10, changeAll: Math.round((lastI / 100 - 1) * 1000) / 10, movers, exercises: last.size };
}
