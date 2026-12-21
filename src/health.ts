// Health Connect (Android): kroki, sen, tętno spoczynkowe, waga, kalorie, woda.
import { Health, type HealthDataType } from '@capgo/capacitor-health';
import { isNative } from './native';

export interface HealthToday { steps?: number; sleepH?: number; restingHr?: number; weight?: number; activeKcal?: number; waterL?: number; proteinG?: number; fetchedAt: number }

const READ: HealthDataType[] = ['steps', 'sleep', 'restingHeartRate', 'heartRate', 'weight', 'calories', 'dietaryWater', 'dietaryProtein', 'distance'];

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
    const r = await Health.requestAuthorization({ read: READ, write: ['weight'] });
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

export async function healthReadToday(): Promise<HealthToday | null> {
  if (!isNative()) return null;
  const now = new Date();
  const start = new Date(now); start.setHours(0, 0, 0, 0);
  const out: HealthToday = { fetchedAt: Date.now() };
  out.steps = await sum('steps', start, now);
  const kcal = await sum('calories', start, now);
  if (kcal !== undefined) out.activeKcal = Math.round(kcal);
  const water = await sum('dietaryWater', start, now);
  if (water !== undefined) out.waterL = Math.round(water * 100) / 100;
  const protein = await sum('dietaryProtein', start, now);
  if (protein !== undefined) out.proteinG = Math.round(protein);
  // sen: od 18:00 wczoraj do 12:00 dziś
  try {
    const sStart = new Date(start); sStart.setHours(-6);
    const sEnd = new Date(start); sEnd.setHours(12);
    const r = await Health.readSamples({ dataType: 'sleep', startDate: sStart.toISOString(), endDate: sEnd.toISOString(), limit: 500 });
    // Zegarki zapisują sesję snu i jej fazy naraz: scalamy nakładające się odcinki, żeby nie liczyć snu podwójnie.
    const iv = r.samples.filter(s => !s.sleepState || ['asleep', 'rem', 'deep', 'light', 'sleeping'].includes(s.sleepState))
      .map(s => [new Date(s.startDate).getTime(), new Date(s.endDate).getTime()] as [number, number]).filter(([a, b]) => b > a).sort((a, b) => a[0] - b[0]);
    let ms = 0, cs = 0, ce = 0;
    for (const [a, b] of iv) { if (a > ce) { ms += ce - cs; cs = a; ce = b; } else ce = Math.max(ce, b); }
    ms += ce - cs;
    if (ms > 0) out.sleepH = Math.round(ms / 3.6e5) / 10;
  } catch { /* brak danych */ }
  try {
    const wk = new Date(now); wk.setDate(wk.getDate() - 7);
    const r = await Health.readSamples({ dataType: 'restingHeartRate', startDate: wk.toISOString(), endDate: now.toISOString(), limit: 20 });
    if (r.samples.length) out.restingHr = Math.round(r.samples[r.samples.length - 1].value);
  } catch { /* brak */ }
  try {
    const m = new Date(now); m.setDate(m.getDate() - 30);
    const r = await Health.readSamples({ dataType: 'weight', startDate: m.toISOString(), endDate: now.toISOString(), limit: 50 });
    if (r.samples.length) {
      const last = r.samples.slice().sort((a, b) => a.endDate.localeCompare(b.endDate)).pop()!;
      out.weight = Math.round(last.value * 10) / 10;
    }
  } catch { /* brak */ }
  return out;
}

export async function healthSaveWeight(kg: number) {
  if (!isNative()) return;
  try { await Health.saveSample({ dataType: 'weight', value: kg, startDate: new Date().toISOString(), endDate: new Date().toISOString() }); } catch { /* brak */ }
}
