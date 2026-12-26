// Kreatyna: zadanie dnia to jedna dzienna porcja (0–1), a pokazujemy zawsze gramy i, jeśli ktoś bierze kapsułki, ich liczbę.
import type { AppState, Settings } from '../types';

const num = (n: number) => String(Math.round(n * 100) / 100).replace('.', ',');
export const grams = (n: number) => num(n) + ' g';

export function capsules(n: number): string {
  const w = !Number.isInteger(n) ? 'kapsułki' : n === 1 ? 'kapsułka' : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? 'kapsułki' : 'kapsułek';
  return num(n) + ' ' + w;
}

/** „5 g (4 kapsułki)” albo „5 g”. */
export const doseLabel = (s: Settings) => grams(s.creatineG) + (s.creatineCaps ? ` (${capsules(s.creatineCaps)})` : '');

/** Do 3.22 cel był liczbą porcji (np. 4 = cztery kapsułki). Zamienia go na liczbę kapsułek, a historię na części dziennej porcji. */
export function migrateCreatine(st: AppState): AppState {
  const q = st.quests.find(x => x.id === 'creatine');
  if (!q || q.target === 1 || !(q.target > 0)) return st;
  const old = q.target;
  st.settings.creatineCaps = old;
  Object.values(st.questLog).forEach(l => { if (l.creatine) l.creatine = Math.min(1, Math.round(l.creatine / old * 100) / 100); });
  q.target = 1; q.step = 1;
  return st;
}
