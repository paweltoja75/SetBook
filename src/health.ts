// Health Connect (Android): wszystko, co zegarek zapisuje i ma sens dla treningu.
import { Health, type HealthDataType, type HealthSample } from '@capgo/capacitor-health';
import { isNative } from './native';
import type { HealthDay, HealthToday, WorkoutHr } from './types';

export type { HealthToday };

/** Wersja zestawu uprawnień. Podbij, gdy dochodzą nowe typy danych, a aplikacja poprosi o nie jeszcze raz. */
export const HEALTH_PERMS_V = 2;
const READ: HealthDataType[] = ['steps', 'sleep', 'restingHeartRate', 'heartRate', 'heartRateVariability', 'oxygenSaturation', 'respiratoryRate',
  'vo2Max', 'weight', 'bodyFat', 'calories', 'totalCalories', 'distance', 'flightsClimbed', 'workouts', 'dietaryWater', 'dietaryProtein'];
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

async function sum(dataType: HealthDataType, start: Date, end: Date): Promise<number | undefined> {
  try {
    const r = await Health.queryAggregated({ dataType, startDate: start.toISOString(), endDate: end.toISOString(), bucket: 'day', aggregation: 'sum' });
    if (!r.samples.length) return undefined;
    return r.samples.reduce((s, x) => s + (x.value || 0), 0);
  } catch { return undefined; }
}

async function samples(dataType: HealthDataType, start: Date, end: Date, limit = 500): Promise<HealthSample[]> {
  try {
    const r = await Health.readSamples({ dataType, startDate: start.toISOString(), endDate: end.toISOString(), limit });
    return r.samples.slice().sort((a, b) => a.startDate.localeCompare(b.startDate));
  } catch { return []; }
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
function night(list: HealthSample[]): Night | undefined {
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
  out.steps = await sum('steps', start, now);
  out.activeKcal = r1(await sum('calories', start, now));
  const dist = await sum('distance', start, now);
  if (dist !== undefined) out.distanceKm = r1(dist / 1000, 1);
  const water = await sum('dietaryWater', start, now);
  if (water !== undefined) out.waterL = r1(water, 2);
  out.proteinG = r1(await sum('dietaryProtein', start, now));
  const tot = await samples('totalCalories', start, now, 200);
  if (tot.length) out.totalKcal = Math.round(tot.reduce((s, x) => s + x.value, 0));
  const fl = await samples('flightsClimbed', start, now, 200);
  if (fl.length) out.floors = Math.round(fl.reduce((s, x) => s + x.value, 0));

  const [ns, ne] = nightWindow(start);
  const n = night(await samples('sleep', ns, ne));
  if (n) Object.assign(out, n);
  // Pomiary nocne: HRV, saturacja, oddechy (od zaśnięcia do pobudki, a bez snu z ostatniej doby).
  const [ms, me] = n ? [new Date(n.bedAt), new Date(n.wakeAt + 30 * 6e4)] : [new Date(now.getTime() - 864e5), now];
  const wk = new Date(now); wk.setDate(wk.getDate() - 7);
  const hrv = await samples('heartRateVariability', ms, me);
  out.hrv = r1(avg(hrv.map(x => x.value)));
  if (out.hrv === undefined) { const h = await samples('heartRateVariability', wk, now, 50); if (h.length) out.hrv = Math.round(h[h.length - 1].value); }
  out.spo2 = r1(avg((await samples('oxygenSaturation', ms, me)).map(x => x.value)));
  out.respRate = r1(avg((await samples('respiratoryRate', ms, me)).map(x => x.value)), 1);
  const rhr = await samples('restingHeartRate', wk, now, 50);
  if (rhr.length) out.restingHr = Math.round(rhr[rhr.length - 1].value);
  const q = new Date(now); q.setDate(q.getDate() - 90);
  const vo = await samples('vo2Max', q, now, 50);
  if (vo.length) out.vo2max = r1(vo[vo.length - 1].value, 1);
  const bf = await samples('bodyFat', q, now, 50);
  if (bf.length) out.bodyFat = r1(bf[bf.length - 1].value, 1);
  const m30 = new Date(now); m30.setDate(m30.getDate() - 30);
  const w = await samples('weight', m30, now, 50);
  if (w.length) out.weight = r1(w[w.length - 1].value, 1);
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
  const sl = await samples('sleep', new Date(from.getTime() - 6 * 36e5), now, 300);
  const byNight: Record<string, HealthSample[]> = {};
  sl.forEach(s => { const e = new Date(s.endDate); if (e.getHours() >= 14) e.setDate(e.getDate() + 1); (byNight[ds(e)] ||= []).push(s); });
  Object.entries(byNight).forEach(([k, l]) => { const n = night(l); if (n) { day(k).sleepH = n.sleepH; day(k).deepMin = n.deepMin; } });
  const byDay = (l: HealthSample[], f: (d: HealthDay, v: number) => void) => {
    const g: Record<string, number[]> = {};
    l.forEach(s => { const e = new Date(s.endDate); if (e.getHours() >= 14) e.setDate(e.getDate() + 1); (g[ds(e)] ||= []).push(s.value); });
    Object.entries(g).forEach(([k, v]) => f(day(k), avg(v)!));
  };
  byDay(await samples('restingHeartRate', from, now, 300), (d, v) => { d.rhr = Math.round(v); });
  byDay(await samples('heartRateVariability', from, now, 1000), (d, v) => { d.hrv = Math.round(v); });
  return out;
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
  const hr = (await samples('heartRate', new Date(a), new Date(b), 20000)).map(x => x.value).filter(v => v > 30 && v < 240);
  const kcal = await sum('calories', new Date(a), new Date(b));
  if (!hr.length && kcal === undefined && watchMin === undefined) return null;
  return { avg: r1(avg(hr)), max: hr.length ? Math.max(...hr) : undefined, kcal: r1(kcal), watchMin, samples: hr.length, at: Date.now() };
}

export async function healthSaveWeight(kg: number) {
  if (!isNative()) return;
  try { await Health.saveSample({ dataType: 'weight', value: kg, startDate: new Date().toISOString(), endDate: new Date().toISOString() }); } catch { /* brak */ }
}
