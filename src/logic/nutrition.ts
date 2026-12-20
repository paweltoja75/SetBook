import type { Profile } from '../types';

export interface DailyTargets { kcal: number; protein: number; fat: number; carbs: number; waterL: number; steps: number; sleepH: number; bmr: number; tdee: number; bmi?: number; note: string }

/** Zapotrzebowanie wg wzoru Mifflina-St Jeora, białko 1,6–2,2 g/kg zależnie od celu. */
export function dailyTargets(p: Profile): DailyTargets {
  const w = p.weight || 75, h = p.height || 178, a = p.age || 28;
  const bmr = Math.round(10 * w + 6.25 * h - 5 * a + (p.sex === 'k' ? -161 : 5));
  const act = { siedzaca: 1.35, mieszana: 1.5, fizyczna: 1.7 }[p.activity || 'mieszana'];
  const train = 1 + Math.min(6, p.daysPerWeek || 3) * 0.025;
  const tdee = Math.round(bmr * act * train);
  const adj = { sila: 1.05, masa: 1.12, redukcja: 0.8, forma: 1 }[p.goal];
  const kcal = Math.round(tdee * adj / 10) * 10;
  const protein = Math.round(w * ({ sila: 1.8, masa: 2.0, redukcja: 2.2, forma: 1.6 }[p.goal]));
  const fat = Math.round(w * 0.9);
  const carbs = Math.max(50, Math.round((kcal - protein * 4 - fat * 9) / 4));
  // Woda: 40 ml na kg masy ciała (zasada Saza).
  const waterL = Math.round(w * 0.04 * 10) / 10;
  const steps = p.goal === 'redukcja' ? 10000 : p.activity === 'fizyczna' ? 7000 : 8000;
  const sleepH = 7.5;
  const bmi = p.weight && p.height ? Math.round(p.weight / ((p.height / 100) ** 2) * 10) / 10 : undefined;
  const note = { sila: 'Lekka nadwyżka kalorii wspiera siłę.', masa: 'Nadwyżka ok. 10–15% dla przyrostu masy.', redukcja: 'Deficyt ok. 20%, dużo białka chroni mięśnie.', forma: 'Utrzymanie wagi i formy.' }[p.goal];
  return { kcal, protein, fat, carbs, waterL, steps, sleepH, bmr, tdee, bmi, note };
}
