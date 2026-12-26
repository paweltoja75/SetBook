// Łączenie danych z kilku aplikacji w Health Connect (zegarek, telefon, waga, dieta) bez podwójnego liczenia.
import type { HealthSample } from '@capgo/capacitor-health';
import type { ExtWorkout } from '../types';

export type Rec = Pick<HealthSample, 'startDate' | 'endDate' | 'value' | 'sourceId'>;
const ms = (s: string) => new Date(s).getTime();

export function bySource<T extends { sourceId?: string }>(list: T[]): Record<string, T[]> {
  const g: Record<string, T[]> = {};
  list.forEach(x => { (g[x.sourceId || '?'] ||= []).push(x); });
  return g;
}

/**
 * Suma zapisów jednej aplikacji w oknie [a, b]. Zapis wystający poza okno liczy się proporcjonalnie,
 * a nakładające się zapisy (np. suma dnia i osobno godziny) nie liczą się dwa razy.
 */
export function sourceTotal(list: Rec[], a: number, b: number): number {
  const l = list.map(x => ({ s: ms(x.startDate), e: ms(x.endDate), v: x.value || 0 })).sort((p, q) => p.s - q.s || q.e - p.e);
  let sum = 0, covered = a;
  for (const x of l) {
    if (x.e <= x.s) { if (x.s >= covered && x.s <= b) sum += x.v; continue; }
    const from = Math.max(x.s, covered), to = Math.min(x.e, b);
    if (to <= from) continue;
    sum += x.v * (to - from) / (x.e - x.s);
    covered = to;
  }
  return sum;
}

/** Wynik aplikacji, która zmierzyła najwięcej. Sumy różnych aplikacji nie wolno dodawać: to te same kroki. */
export function bestSource(list: Rec[], a: number, b: number): number | undefined {
  const t = Object.values(bySource(list)).map(l => sourceTotal(l, a, b));
  return t.length ? Math.max(...t) : undefined;
}

/**
 * Health Connect sam łączy aplikacje, ale pomija te, których nie ma na jego liście priorytetów.
 * Gdy jakaś aplikacja ma wyraźnie więcej (ponad 25%), to znak, że nie została policzona, i bierzemy jej wynik.
 */
export function pickTotal(aggregated: number | undefined, best: number | undefined): number | undefined {
  if (!aggregated) return best ?? aggregated;
  return best !== undefined && best > aggregated * 1.25 ? best : aggregated;
}

/** Suma wpisów (woda, posiłki). Ten sam wpis skopiowany przez drugą aplikację liczy się raz. */
export function entriesTotal(list: Rec[]): number | undefined {
  if (!list.length) return undefined;
  const kept: { t: number; v: number; src?: string }[] = [];
  for (const x of list) {
    const t = ms(x.startDate), v = x.value || 0;
    if (!kept.some(k => k.src !== x.sourceId && Math.abs(k.t - t) <= 6e4 && Math.abs(k.v - v) <= Math.max(0.01, v * 0.01))) kept.push({ t, v, src: x.sourceId });
  }
  return kept.reduce((s, k) => s + k.v, 0);
}

/** Pomiary z jednej aplikacji (tej, która ma ich najwięcej), żeby nie mieszać dwóch różnych czujników. */
export function mainSource<T extends { sourceId?: string }>(list: T[]): T[] {
  return Object.values(bySource(list)).sort((a, b) => b.length - a.length)[0] || [];
}

export interface NightLike { sleepH: number; deepMin?: number }
/** Ta sama noc z kilku aplikacji: wygrywa zapis z fazami snu, o ile nie urywa się w połowie nocy, a inaczej najdłuższy. */
export function bestNight<T extends NightLike>(nights: T[]): T | undefined {
  const l = nights.slice().sort((a, b) => b.sleepH - a.sleepH);
  return l.find(n => n.deepMin !== undefined && n.sleepH >= l[0].sleepH * 0.7) || l[0];
}

/** Treningi z innych aplikacji bez kopii: ten sam trening z dwóch aplikacji i trening zapisany już w GainForm znikają. */
export function uniqueWorkouts(list: ExtWorkout[], own: { startedAt?: number; finishedAt?: number }[]): ExtWorkout[] {
  const same = (a: number, b: number, c: number, d: number) => Math.min(b, d) - Math.max(a, c) > 0.5 * Math.min(b - a, d - c);
  const end = (w: ExtWorkout) => w.at + w.min * 6e4;
  const out: ExtWorkout[] = [];
  list.slice().sort((a, b) => b.min - a.min).forEach(w => {
    if (own.some(o => o.startedAt && o.finishedAt && same(w.at, end(w), o.startedAt, o.finishedAt))) return;
    if (out.some(o => same(w.at, end(w), o.at, end(o)))) return;
    out.push(w);
  });
  return out.sort((a, b) => b.at - a.at);
}

const APPS: Record<string, string> = {
  'com.topstep.fitcloudpro': 'FitCloudPro', 'com.huami.watch.hmwatchmanager': 'Zepp', 'com.xiaomi.hm.health': 'Zepp Life', 'com.xiaomi.wearable': 'Mi Fitness',
  'com.google.android.apps.fitness': 'Google Fit', 'com.sec.android.app.shealth': 'Samsung Health', 'com.garmin.android.apps.connectmobile': 'Garmin Connect',
  'com.fitbit.FitbitMobile': 'Fitbit', 'com.strava': 'Strava', 'com.google.android.apps.healthdata': 'Health Connect', 'android': 'Telefon',
  'com.myfitnesspal.android': 'MyFitnessPal', 'pl.trening.dziennik': 'GainForm',
};
/** Nazwa aplikacji po identyfikatorze pakietu. Nieznane pokazujemy tak, jak podaje je Health Connect. */
export const appName = (id: string) => APPS[id] || id;

const TYPES: Record<string, string> = {
  walking: 'Spacer', hiking: 'Wędrówka', running: 'Bieg', runningTreadmill: 'Bieżnia', cycling: 'Rower', bikingStationary: 'Rower stacjonarny',
  swimmingPool: 'Pływanie', swimmingOpenWater: 'Pływanie', strengthTraining: 'Trening siłowy', weightlifting: 'Podnoszenie ciężarów', calisthenics: 'Kalistenika',
  crossTraining: 'Interwały', yoga: 'Joga', pilates: 'Pilates', stretching: 'Rozciąganie', rowing: 'Wioślarstwo', rowingMachine: 'Ergometr', elliptical: 'Orbitrek',
  soccer: 'Piłka nożna', basketball: 'Koszykówka', volleyball: 'Siatkówka', tennis: 'Tenis', boxing: 'Boks', martialArts: 'Sztuki walki', dancing: 'Taniec',
  climbing: 'Wspinaczka', skiing: 'Narty', snowboarding: 'Snowboard', iceSkating: 'Łyżwy', stairClimbing: 'Schody',
};
export const workoutName = (type: string) => TYPES[type] || 'Trening';
