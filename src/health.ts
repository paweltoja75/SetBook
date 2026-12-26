// Health Connect (Android): wszystko, co zegarek i inne aplikacje zapisują i ma sens dla treningu.
import { Health, type HealthDataType, type HealthSample } from '@capgo/capacitor-health';
import { registerPlugin } from '@capacitor/core';
import { isNative } from './native';
import { HEALTH_APPS } from './data/healthApps';
import type { ExtWorkout, HealthDay, HealthSource, HealthToday, WorkoutHr } from './types';
import { bestNight, bestSource, bySource, entriesTotal, mainSource, pickTotal } from './logic/healthMerge';

export type { HealthToday };

/** Wersja zestawu uprawnień. Podbij, gdy dochodzą nowe typy danych, a aplikacja poprosi o nie jeszcze raz. */
export const HEALTH_PERMS_V = 3;
const READ: HealthDataType[] = ['steps', 'sleep', 'restingHeartRate', 'heartRate', 'heartRateVariability', 'oxygenSaturation', 'respiratoryRate',
  'vo2Max', 'weight', 'bodyFat', 'calories', 'totalCalories', 'distance', 'flightsClimbed', 'workouts', 'dietaryWater', 'dietaryProtein', 'dietaryEnergyConsumed',
  'bloodPressure', 'bloodGlucose', 'bodyTemperature', 'height', 'basalCalories'];
const WRITE: HealthDataType[] = ['weight'];

export async function healthAvailable(): Promise<{ ok: boolean; reason?: string }> {
  if (!isNative()) return { ok: false, reason: 'Działa tylko w aplikacji na telefonie.' };
  try {
    const a = await Health.isAvailable();
    return { ok: a.available, reason: a.available ? undefined : 'Health Connect nie jest zainstalowany albo jest wyłączony. Na Androidzie 14+ jest w ustawieniach, na starszych zainstaluj „Health Connect” ze Sklepu Play.' };
  } catch (e) {
    return { ok: false, reason: String(e) };
  }
}

export async function healthConnect(): Promise<boolean> {
  const a = await healthAvailable();
  if (!a.ok) return false;
  try {
    const r = await Health.requestAuthorization({ read: READ, write: WRITE });
    return r.readAuthorized.length > 0;
  } catch { return false; }
}

export async function healthOpenSettings() { try { await Health.openHealthConnectSettings(); } catch { /* brak */ } }

/** Czego GainForm nie może czytać, bo brakuje zgody w Health Connect. */
export async function healthDenied(): Promise<string[] | undefined> {
  if (!isNative()) return undefined;
  try { return (await Health.checkAuthorization({ read: READ })).readDenied; } catch { return undefined; }
}

/** Zainstalowana aplikacja: ile rodzajów danych umie zapisać w Health Connect i na ile ma zgodę (zgody widać od Androida 14). */
export interface InstalledApp { id: string; name: string; writes: number; granted?: number }
const HealthApps = registerPlugin<{ list(o: { check: string[] }): Promise<{ apps: InstalledApp[] }> }>('HealthApps');
export async function healthInstalled(): Promise<InstalledApp[]> {
  if (!isNative()) return [];
  try { return (await HealthApps.list({ check: HEALTH_APPS.filter(a => a.hc !== 'yes').map(a => a.id) })).apps; } catch { return []; }
}

/** Która aplikacja co zapisała (zbierane przy każdym odczycie). */
let seen: Record<string, HealthSource> = {};
function note(id: string | undefined, type: string, at: number) {
  if (!id) return;
  const x = (seen[id] ||= { at: 0, types: {} });
  x.at = Math.max(x.at, at);
  x.types[type] = Math.max(x.types[type] || 0, at);
}
export function takeSources() { const s = seen; seen = {}; return s; }

async function sum(dataType: HealthDataType, start: Date, end: Date): Promise<number | undefined> {
  try {
    const r = await Health.queryAggregated({ dataType, startDate: start.toISOString(), endDate: end.toISOString(), bucket: 'day', aggregation: 'sum' });
    if (!r.samples.length) return undefined;
    return r.samples.reduce((s, x) => s + (x.value || 0), 0);
  } catch { return undefined; }
}

/** Limit liczy się od najstarszych zapisów (tak czyta wtyczka), więc musi być większy niż liczba zapisów w okresie. */
async function read(dataType: HealthDataType, start: Date, end: Date, limit = 5000): Promise<HealthSample[] | null> {
  try {
    const r = await Health.readSamples({ dataType, startDate: start.toISOString(), endDate: end.toISOString(), limit });
    r.samples.forEach(x => note(x.sourceId, dataType, new Date(x.endDate).getTime()));
    return r.samples.slice().sort((a, b) => a.startDate.localeCompare(b.startDate));
  } catch { return null; }
}
const samples = async (dataType: HealthDataType, start: Date, end: Date, limit?: number) => (await read(dataType, start, end, limit)) || [];

const ago = (days: number) => new Date(Date.now() - days * 864e5);
/** Rzadkie pomiary z 90 dni. Health Connect potrafi odmówić danych starszych niż 30 dni, wtedy zostaje ostatnie 29. */
async function longSamples(dataType: HealthDataType): Promise<HealthSample[]> {
  return (await read(dataType, ago(90), new Date())) ?? await samples(dataType, ago(29), new Date());
}

/** Kroki, dystans i kalorie ze wszystkich aplikacji. */
async function total(dataType: HealthDataType, start: Date, end: Date) {
  const agg = await sum(dataType, start, end);
  return pickTotal(agg, bestSource(await samples(dataType, start, end), start.getTime(), end.getTime()));
}

const t = (s: string) => new Date(s).getTime();
const avg = (a: number[]) => a.length ? a.reduce((s, x) => s + x, 0) / a.length : undefined;
const r1 = (x: number | undefined, d = 0) => x === undefined ? undefined : Math.round(x * 10 ** d) / 10 ** d;

/** Łączy nakładające się odcinki i zwraca łączną długość w ms. */
function merged(iv: [number, number][]): number {
  const a = iv.filter(([x, y]) => y > x).sort((p, q) => p[0] - q[0]);
  let ms = 0, cs = 0, ce = 0;
  for (const [x, y] of a) { if (x > ce) { ms += ce - cs; cs = x; ce = y; } else ce = Math.max(ce, y); }
  return ms + ce - cs;
}

export interface Night { sleepH: number; deepMin?: number; remMin?: number; lightMin?: number; awakeMin?: number; bedAt: number; wakeAt: number }

/** Sen z sesji zegarka. Gdy są fazy, liczy się tylko sen bez wybudzeń; nakładające się zapisy nie liczą się podwójnie. */
function sourceNight(list: HealthSample[]): Night | undefined {
  if (!list.length) return undefined;
  const asleep: [number, number][] = [];
  const st: Record<string, [number, number][]> = { deep: [], rem: [], light: [], awake: [] };
  let bed = Infinity, wake = 0;
  for (const s of list) {
    const a = t(s.startDate), b = t(s.endDate);
    if (s.sleepState === 'inBed' || s.sleepState === 'awake') { if (s.sleepState === 'awake') st.awake.push([a, b]); continue; }
    bed = Math.min(bed, a); wake = Math.max(wake, b);
    if (s.stages?.length) {
      for (const g of s.stages) {
        const x = t(g.startDate), y = t(g.endDate);
        if (g.stage === 'awake' || g.stage === 'inBed') { st.awake.push([x, y]); continue; }
        asleep.push([x, y]);
        (st[g.stage === 'asleep' ? 'light' : g.stage] ||= []).push([x, y]);
      }
    } else {
      asleep.push([a, b]);
      if (s.sleepState && st[s.sleepState]) st[s.sleepState].push([a, b]);
    }
  }
  const ms = merged(asleep);
  if (ms <= 0) return undefined;
  const m = (k: string) => st[k].length ? Math.round(merged(st[k]) / 6e4) : undefined;
  return { sleepH: Math.round(ms / 3.6e5) / 10, deepMin: m('deep'), remMin: m('rem'), lightMin: m('light'), awakeMin: m('awake'), bedAt: bed, wakeAt: wake };
}

/** Noc z jednej aplikacji. Faz z dwóch zegarków nie mieszamy, bo każdy ocenia je po swojemu. */
const night = (list: HealthSample[]) => bestNight(Object.values(bySource(list)).map(sourceNight).filter((n): n is Night => !!n));

/** Noc kończąca się danego dnia: od 18:00 dnia wcześniej do 14:00. */
function nightWindow(day: Date): [Date, Date] {
  const a = new Date(day); a.setHours(-6, 0, 0, 0);
  const b = new Date(day); b.setHours(14, 0, 0, 0);
  return [a, b];
}

export async function healthReadToday(): Promise<HealthToday | null> {
  if (!isNative()) return null;
  const now = new Date();
  const start = new Date(now); start.setHours(0, 0, 0, 0);
  const out: HealthToday = { fetchedAt: Date.now() };
  out.steps = r1(await total('steps', start, now));
  out.activeKcal = r1(await total('calories', start, now));
  const dist = await total('distance', start, now);
  if (dist !== undefined) out.distanceKm = r1(dist / 1000, 1);
  out.waterL = r1(entriesTotal(await samples('dietaryWater', start, now)), 2);
  out.proteinG = r1(entriesTotal(await samples('dietaryProtein', start, now)));
  out.eatenKcal = r1(entriesTotal(await samples('dietaryEnergyConsumed', start, now)));
  out.totalKcal = r1(bestSource(await samples('totalCalories', start, now), start.getTime(), now.getTime()));
  out.floors = r1(bestSource(await samples('flightsClimbed', start, now), start.getTime(), now.getTime()));
  const pulse = await samples('heartRate', ago(1), now);
  if (pulse.length) { const x = pulse[pulse.length - 1]; out.lastHr = Math.round(x.value); out.lastHrAt = t(x.startDate); }

  const [ns, ne] = nightWindow(start);
  const n = night(await samples('sleep', ns, ne));
  if (n) Object.assign(out, n);
  // Pomiary nocne: HRV, saturacja, oddechy (od zaśnięcia do pobudki, a bez snu z ostatniej doby).
  const [ms, me] = n ? [new Date(n.bedAt), new Date(n.wakeAt + 30 * 6e4)] : [new Date(now.getTime() - 864e5), now];
  // Nie każdy zegarek mierzy w nocy, więc bez nocnych pomiarów bierzemy ostatni z tygodnia.
  const nightly = async (type: HealthDataType, d = 0) => {
    const l = mainSource(await samples(type, ms, me));
    if (l.length) return r1(avg(l.map(x => x.value)), d);
    const w = await samples(type, ago(7), now);
    return w.length ? r1(w[w.length - 1].value, d) : undefined;
  };
  out.hrv = await nightly('heartRateVariability');
  out.spo2 = await nightly('oxygenSaturation');
  out.respRate = await nightly('respiratoryRate', 1);
  const rhr = await samples('restingHeartRate', ago(7), now);
  if (rhr.length) out.restingHr = Math.round(rhr[rhr.length - 1].value);
  const vo = await longSamples('vo2Max');
  if (vo.length) out.vo2max = r1(vo[vo.length - 1].value, 1);
  const bf = await longSamples('bodyFat');
  if (bf.length) out.bodyFat = r1(bf[bf.length - 1].value, 1);
  const last = async (type: HealthDataType) => { const l = await longSamples(type); return l[l.length - 1]; };
  const bp = await last('bloodPressure');
  if (bp?.systolic && bp.diastolic) out.bp = { sys: Math.round(bp.systolic), dia: Math.round(bp.diastolic), at: t(bp.startDate) };
  const gl = await last('bloodGlucose');
  if (gl) out.glucose = { v: Math.round(gl.value), at: t(gl.startDate) };
  const tp = await last('bodyTemperature');
  if (tp) out.temp = { v: r1(tp.value, 1)!, at: t(tp.startDate) };
  out.bmrKcal = r1((await last('basalCalories'))?.value);
  out.heightCm = r1((await last('height'))?.value);
  const w = await samples('weight', ago(29), now);
  if (w.length) { const x = w[w.length - 1]; out.weight = r1(x.value, 1); out.weightAt = t(x.startDate); }
  return out;
}

const ds = (d: Date) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');

/** Ostatnie dni (sen, tętno spoczynkowe, HRV, kroki), żeby liczyć Twoją normę i rysować wykresy. */
export async function healthReadHistory(days = 21): Promise<Record<string, HealthDay>> {
  if (!isNative()) return {};
  const now = new Date();
  const from = new Date(now); from.setHours(0, 0, 0, 0); from.setDate(from.getDate() - days + 1);
  const out: Record<string, HealthDay> = {};
  const day = (k: string) => (out[k] ||= {});
  try {
    const r = await Health.queryAggregated({ dataType: 'steps', startDate: from.toISOString(), endDate: now.toISOString(), bucket: 'day', aggregation: 'sum' });
    r.samples.forEach(s => { day(ds(new Date(s.startDate))).steps = Math.round(s.value); });
  } catch { /* brak */ }
  // Lista źródeł ma pokazać też aplikacje, które dziś jeszcze nic nie zapisały.
  for (const type of ['steps', 'distance', 'calories', 'totalCalories', 'dietaryWater', 'dietaryEnergyConsumed'] as HealthDataType[]) await samples(type, ago(3), now);
  // Dni bez kroków w podsumowaniu: aplikacja mogła zapisać kroki, a Health Connect jej nie policzył.
  for (let i = 0; i < days; i++) {
    const a = new Date(from); a.setDate(a.getDate() + i);
    if (out[ds(a)]?.steps) continue;
    const b = new Date(a); b.setDate(b.getDate() + 1);
    const v = bestSource(await samples('steps', a, b), a.getTime(), b.getTime());
    if (v) day(ds(a)).steps = Math.round(v);
  }
  const sl = await samples('sleep', new Date(from.getTime() - 6 * 36e5), now);
  const byNight: Record<string, HealthSample[]> = {};
  sl.forEach(s => { const e = new Date(s.endDate); if (e.getHours() >= 14) e.setDate(e.getDate() + 1); (byNight[ds(e)] ||= []).push(s); });
  Object.entries(byNight).forEach(([k, l]) => { const n = night(l); if (n) { day(k).sleepH = n.sleepH; day(k).deepMin = n.deepMin; } });
  const byDay = (l: HealthSample[], f: (d: HealthDay, v: number) => void) => {
    const g: Record<string, number[]> = {};
    l.forEach(s => { const e = new Date(s.endDate); if (e.getHours() >= 14) e.setDate(e.getDate() + 1); (g[ds(e)] ||= []).push(s.value); });
    Object.entries(g).forEach(([k, v]) => f(day(k), avg(v)!));
  };
  byDay(mainSource(await samples('restingHeartRate', from, now)), (d, v) => { d.rhr = Math.round(v); });
  byDay(mainSource(await samples('heartRateVariability', from, now, 20000)), (d, v) => { d.hrv = Math.round(v); });
  return out;
}

/** Treningi zapisane przez inne aplikacje w ostatnich dniach. */
export async function healthWorkouts(days = 14): Promise<ExtWorkout[] | null> {
  if (!isNative()) return null;
  try {
    const r = await Health.queryWorkouts({ startDate: ago(days).toISOString(), endDate: new Date().toISOString(), limit: 100, ascending: true });
    return r.workouts.map(w => {
      const at = t(w.startDate);
      note(w.sourceId, 'workouts', t(w.endDate));
      return { id: w.platformId || w.sourceId + ':' + at, at, min: Math.round(w.duration / 60), type: w.workoutType, kcal: r1(w.totalEnergyBurned), km: w.totalDistance ? r1(w.totalDistance / 1000, 1) : undefined, src: w.sourceId || '' };
    }).filter(w => w.min >= 1);
  } catch { return null; }
}

/** Tętno i kalorie z zegarka w czasie treningu. Szuka też treningu zapisanego na zegarku w tym czasie. */
export async function healthWorkoutHr(startedAt: number, finishedAt: number): Promise<WorkoutHr | null> {
  if (!isNative()) return null;
  let a = startedAt, b = finishedAt, watchMin: number | undefined;
  try {
    const r = await Health.queryWorkouts({ startDate: new Date(a - 2 * 36e5).toISOString(), endDate: new Date(b + 2 * 36e5).toISOString(), limit: 20, ascending: true });
    const ov = r.workouts.map(w => ({ w, o: Math.min(b, t(w.endDate)) - Math.max(a, t(w.startDate)) })).filter(x => x.o > 0).sort((p, q) => q.o - p.o)[0];
    if (ov) { a = t(ov.w.startDate); b = t(ov.w.endDate); watchMin = Math.round(ov.w.duration / 60); }
  } catch { /* brak */ }
  const hr = mainSource(await samples('heartRate', new Date(a), new Date(b), 20000)).map(x => x.value).filter(v => v > 30 && v < 240);
  const kcal = await total('calories', new Date(a), new Date(b));
  if (!hr.length && kcal === undefined && watchMin === undefined) return null;
  return { avg: r1(avg(hr)), max: hr.length ? Math.max(...hr) : undefined, kcal: r1(kcal), watchMin, samples: hr.length, at: Date.now() };
}

export async function healthSaveWeight(kg: number) {
  if (!isNative()) return;
  try { await Health.saveSample({ dataType: 'weight', value: kg, startDate: new Date().toISOString(), endDate: new Date().toISOString() }); } catch { /* brak */ }
}
