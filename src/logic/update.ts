import { CapacitorHttp } from '@capacitor/core';
import { isNative } from '../native';

// Sprawdzanie aktualizacji (pomysł z CycleMetric): czyta publiczne wydanie „gainform-latest” z GitHuba,
// bez klucza, w tle najwyżej raz na godzinę (co 10 min, gdy nowsza czeka na instalację), i porównuje numer buildu z zainstalowanym.
const API = 'https://api.github.com/repos/paweltoja75/GainForm/releases/tags/gainform-latest';
const RUNS = 'https://api.github.com/repos/paweltoja75/GainForm/actions/workflows/build-apk.yml/runs?branch=main&per_page=1';
const FILES = 'https://github.com/paweltoja75/GainForm/releases/download/gainform-latest/';
export const APK_URL = FILES + 'GainForm.apk';
const VERSION_URL = FILES + 'version.json';
const KEY = 'gainform_update';
const EVERY = 3600e3, EVERY_WAITING = 10 * 60e3;

export interface UpdateInfo { build: number; version: string; at: number }
export const CURRENT_BUILD: number = typeof __BUILD__ === 'number' ? __BUILD__ : 0;
export const CURRENT_VERSION: string = typeof __VERSION__ === 'string' ? __VERSION__ : 'dev';

export function parseRelease(j: unknown): UpdateInfo | null {
  const body = String((j as { body?: string })?.body ?? '');
  const b = body.match(/build\s+(\d+)/i);
  const v = body.match(/Wersja\s+([\d.]+)/i);
  return b ? { build: Number(b[1]), version: v ? v[1] : '', at: Date.now() } : null;
}

function readCache(): UpdateInfo | null {
  try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { return null; }
}

// no-store: GitHub pozwala trzymać odpowiedź 60 s, a po „Odśwież” ma być stan z tej chwili.
async function getJson(url: string): Promise<unknown> {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), 10000);
  try {
    const res = await fetch(url, { signal: ctl.signal, cache: 'no-store', headers: { Accept: 'application/vnd.github+json' } });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    return await res.json();
  } finally { clearTimeout(t); }
}

/** Mały plik obok APK. API GitHuba ma limit 60 zapytań na godzinę na adres IP, wspólny w sieci komórkowej; pliki wydania go nie mają. Przeglądarka blokuje ten adres (CORS), więc tylko w telefonie. */
async function fetchVersionFile(): Promise<UpdateInfo | null> {
  if (!isNative()) return null;
  try {
    const res = await CapacitorHttp.get({ url: VERSION_URL + '?t=' + Date.now(), connectTimeout: 10000, readTimeout: 10000 });
    return res.status === 200 ? parseVersionFile(res.data) : null;
  } catch { return null; }
}

/** GitHub wysyła plik bez typu JSON, więc wtyczka może oddać tekst. */
export function parseVersionFile(data: unknown): UpdateInfo | null {
  try {
    const j = (typeof data === 'string' ? JSON.parse(data) : data) as { build?: unknown; version?: unknown } | null;
    const build = Number(j?.build);
    return build > 0 ? { build, version: String(j?.version ?? ''), at: Date.now() } : null;
  } catch { return null; }
}

async function fetchRelease(): Promise<UpdateInfo | null> {
  try {
    const u = await fetchVersionFile() ?? parseRelease(await getJson(API));
    if (u) localStorage.setItem(KEY, JSON.stringify(u));
    return u;
  } catch { return null; }
}

/** Ciche sprawdzenie w tle: nie częściej niż wyżej, bez sieci zwraca ostatni znany wynik. */
export async function checkUpdate(): Promise<UpdateInfo | null> {
  const cached = readCache();
  // Gdy nowa wersja czeka na instalację, pytamy częściej, żeby baner nie pokazywał już nieaktualnego numeru.
  if (cached && Date.now() - cached.at < (isNewer(cached) ? EVERY_WAITING : EVERY)) return cached;
  return (await fetchRelease()) ?? cached;
}

export const isNewer = (u: UpdateInfo | null) => !!u && CURRENT_BUILD > 0 && u.build > CURRENT_BUILD;

export type UpdateStatus =
  | { kind: 'new'; info: UpdateInfo; building?: boolean; stale?: boolean }
  | { kind: 'building' }
  | { kind: 'current'; at: number }
  | { kind: 'error' };

/** Czy na main buduje się właśnie nowsza wersja (od scalenia do gotowego APK mija kilka minut). */
async function isBuilding(than: number): Promise<boolean> {
  try {
    const j = await getJson(RUNS) as { workflow_runs?: { run_number: number; status: string }[] };
    const r = j.workflow_runs?.[0];
    return !!r && r.status !== 'completed' && r.run_number > than;
  } catch { return false; }
}

/** Sprawdzenie na żądanie: zawsze pyta GitHuba i nie udaje „masz najnowszą”, gdy się nie udało. */
export async function refreshUpdate(): Promise<UpdateStatus> {
  last = null;
  return last = await askGitHub();
}
let last: UpdateStatus | null = null;
/** Wynik ostatniego sprawdzenia na żądanie, dla ekranów odświeżanych przeciągnięciem. */
export const lastStatus = () => last;

async function askGitHub(): Promise<UpdateStatus> {
  const fresh = await fetchRelease();
  const known = fresh ?? readCache();
  // Zapamiętana wersja może być już nieaktualna: `building` = powstaje jeszcze nowsza, `stale` = nie udało się sprawdzić.
  if (known && isNewer(known)) return fresh ? { kind: 'new', info: known, building: await isBuilding(known.build) } : { kind: 'new', info: known, stale: true };
  if (await isBuilding(CURRENT_BUILD)) return { kind: 'building' };
  return fresh ? { kind: 'current', at: fresh.at } : { kind: 'error' };
}
