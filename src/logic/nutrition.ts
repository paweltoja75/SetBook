import type { Profile, DietGoal, Settings } from '../types';

export const DIET_GOALS: { id: DietGoal; icon: string; name: string; sub: string; mult: number; prot: number }[] = [
  { id: 'redukcja', icon: '↓', name: 'Redukcja, mięśnie zostają', sub: 'Deficyt ok. 15%, dużo białka', mult: 0.85, prot: 2.2 },
  { id: 'redukcja_mocna', icon: '⇊', name: 'Mocna redukcja', sub: 'Deficyt ok. 25%, szybciej, trudniej', mult: 0.75, prot: 2.4 },
  { id: 'lekka_masa', icon: '↗', name: 'Czysta masa', sub: 'Mała nadwyżka, mało tłuszczu', mult: 1.07, prot: 2.0 },
  { id: 'masa', icon: '↑', name: 'Masa', sub: 'Większa nadwyżka, max przyrost', mult: 1.15, prot: 2.0 },
  { id: 'rekompozycja', icon: '⇄', name: 'Rekompozycja', sub: 'Utrzymanie kalorii, dużo białka', mult: 1.0, prot: 2.2 },
  { id: 'utrzymanie', icon: '=', name: 'Utrzymanie wagi', sub: 'Trzymasz wagę i formę', mult: 1.0, prot: 1.8 }
];

export interface DailyTargets { kcal: number; protein: number; fat: number; carbs: number; waterL: number; steps: number; sleepH: number; bmr: number; tdee: number; bmi?: number; note: string }

/** Zapotrzebowanie wg wzoru Mifflina-St Jeora, białko 1,6–2,2 g/kg zależnie od celu. */
export function dailyTargets(p: Profile, settings?: Pick<Settings, 'macroOverride'>): DailyTargets {
  const w = p.weight || 75, h = p.height || 178, a = p.age || 28;
  const bmr = Math.round(10 * w + 6.25 * h - 5 * a + (p.sex === 'k' ? -161 : 5));
  const act = { siedzaca: 1.35, mieszana: 1.5, fizyczna: 1.7 }[p.activity || 'mieszana'];
  const train = 1 + Math.min(6, p.daysPerWeek || 3) * 0.025;
  const tdee = Math.round(bmr * act * train);
  const dg = DIET_GOALS.find(g => g.id === p.dietGoal);
  const adj = dg ? dg.mult : { sila: 1.05, masa: 1.12, redukcja: 0.8, forma: 1 }[p.goal];
  let kcal = Math.round(tdee * adj / 10) * 10;
  let protein = Math.round(w * (dg ? dg.prot : { sila: 1.8, masa: 2.0, redukcja: 2.2, forma: 1.6 }[p.goal]));
  let fat = Math.round(w * 0.9);
  let carbs = Math.max(50, Math.round((kcal - protein * 4 - fat * 9) / 4));
  const o = settings?.macroOverride;
  if (o) { kcal = o.kcal; protein = o.protein; fat = o.fat; carbs = o.carbs; }
  // Woda: 40 ml na kg masy ciała (zasada Saza).
  const waterL = Math.round(w * 0.04 * 10) / 10;
  const steps = p.goal === 'redukcja' ? 10000 : p.activity === 'fizyczna' ? 7000 : 8000;
  const sleepH = 7.5;
  const bmi = p.weight && p.height ? Math.round(p.weight / ((p.height / 100) ** 2) * 10) / 10 : undefined;
  const note = o ? 'Twoje własne cele.' : dg ? dg.sub + '.' : { sila: 'Lekka nadwyżka kalorii wspiera siłę.', masa: 'Nadwyżka ok. 10–15% dla przyrostu masy.', redukcja: 'Deficyt ok. 20%, dużo białka chroni mięśnie.', forma: 'Utrzymanie wagi i formy.' }[p.goal];
  return { kcal, protein, fat, carbs, waterL, steps, sleepH, bmr, tdee, bmi, note };
}
