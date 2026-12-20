// Motywy kolorystyczne odblokowywane ligami sezonu i poziomem. Zmieniają tylko kolor akcentu.
import type { AppState } from '../types';
import { workoutFacts, workoutXp } from './game';
import { computeGame } from './game';

export interface Theme { id: string; name: string; color: string; how: string; unlocked: (c: { bestXp: number; level: number }) => boolean }
export const THEMES: Theme[] = [
  { id: 'classic', name: 'GainForm', color: '#ff6a1a', how: 'zawsze', unlocked: () => true },
  { id: 'stal', name: 'Stal', color: '#8fa9c2', how: 'liga Srebro w dowolnym sezonie', unlocked: c => c.bestXp >= 800 },
  { id: 'zloto', name: 'Złoto', color: '#e0aa2e', how: 'liga Złoto w dowolnym sezonie', unlocked: c => c.bestXp >= 1800 },
  { id: 'lod', name: 'Lód', color: '#2fb6e0', how: 'liga Platyna w dowolnym sezonie', unlocked: c => c.bestXp >= 3200 },
  { id: 'ametyst', name: 'Ametyst', color: '#9a5cff', how: 'liga Diament w dowolnym sezonie', unlocked: c => c.bestXp >= 5000 },
  { id: 'krew', name: 'Krew', color: '#e03434', how: 'poziom 10', unlocked: c => c.level >= 10 }
];

/** Najlepszy wynik XP w jednym miesiącu (sezonie) i obecny poziom. */
export function themeCtx(st: AppState) {
  const by: Record<string, number> = {};
  workoutFacts(st).forEach(f => { const m = f.workout.date.slice(0, 7); by[m] = (by[m] || 0) + workoutXp(f); });
  return { bestXp: Math.max(0, ...Object.values(by)), level: computeGame(st).level };
}

export function applyTheme(id?: string) {
  const t = id && id !== 'classic' ? id : '';
  if (t) document.documentElement.dataset.theme = t; else delete document.documentElement.dataset.theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', '#0b0b0c');
}
