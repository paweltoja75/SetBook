// Sprawdzanie aktualizacji (pomysł z CycleMetric): czyta publiczne wydanie „gainform-latest” z GitHuba,
// bez klucza, najwyżej raz na 6 godzin, i porównuje numer buildu z zainstalowanym.
const API = 'https://api.github.com/repos/paweltoja75/SetBook/releases/tags/gainform-latest';
export const APK_URL = 'https://github.com/paweltoja75/SetBook/releases/download/gainform-latest/GainForm.apk';
const KEY = 'gainform_update';
const EVERY = 6 * 3600e3;

export interface UpdateInfo { build: number; version: string; at: number }
export const CURRENT_BUILD: number = typeof __BUILD__ === 'number' ? __BUILD__ : 0;
export const CURRENT_VERSION: string = typeof __VERSION__ === 'string' ? __VERSION__ : 'dev';

export function parseRelease(j: unknown): UpdateInfo | null {
  const body = String((j as { body?: string })?.body ?? '');
  const b = body.match(/build\s+(\d+)/i);
  const v = body.match(/Wersja\s+([\d.]+)/i);
  return b ? { build: Number(b[1]), version: v ? v[1] : '', at: Date.now() } : null;
}

export async function checkUpdate(force = false): Promise<UpdateInfo | null> {
  let cached: UpdateInfo | null = null;
  try { cached = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { /* brak */ }
  if (!force && cached && Date.now() - cached.at < EVERY) return cached;
  try {
    const ctl = new AbortController();
    const t = setTimeout(() => ctl.abort(), 10000);
    const res = await fetch(API, { signal: ctl.signal, headers: { Accept: 'application/vnd.github+json' } });
    clearTimeout(t);
    if (!res.ok) return cached;
    const u = parseRelease(await res.json());
    if (u) localStorage.setItem(KEY, JSON.stringify(u));
    return u ?? cached;
  } catch { return cached; }
}

export const isNewer = (u: UpdateInfo | null) => !!u && CURRENT_BUILD > 0 && u.build > CURRENT_BUILD;
