// Wyciąg do analizy przez AI (pomysł z CycleMetric): jeden plik Markdown z opisem treningów,
// a na końcu te same dane jako JSON. Tylko dane zapisane w aplikacji.
import type { AppState } from '../types';
import { finishedWorkouts, getExercise, getPlan } from '../store';
import { best1RM, exerciseHistory, fmt, taggedSetLabel, weeklySetsPerMuscle, workoutTonnage } from './training';
import { computeGame } from './game';
import { dailyTargets } from './nutrition';
import { MUSCLE_LABEL } from '../data/exercises';

export function aiExport(st: AppState): string {
  const g = computeGame(st);
  const p = st.profile;
  const t = dailyTargets(p, st.settings);
  const ws = finishedWorkouts(st).slice().sort((a, b) => a.date.localeCompare(b.date));
  const plan = getPlan(st.activePlanId, st);
  const bw = p.weight || 75;
  const L: string[] = [];
  L.push('# GainForm: moje dane treningowe do analizy', '');
  L.push(`Wygenerowano: ${new Date().toLocaleString('pl-PL')}. Poproś AI o ocenę postępów, błędów w planie i propozycję następnych 4 tygodni.`, '');
  L.push('## Profil', `- ${p.sex === 'k' ? 'Kobieta' : 'Mężczyzna'}, ${p.age ?? '?'} lat, ${p.weight ?? '?'} kg, ${p.height ?? '?'} cm, cel: ${p.goal}, staż: ${p.experience}`);
  L.push(`- ${p.daysPerWeek} treningi w tygodniu po ${p.minutes} min, miejsce: ${p.place}, aktywność w ciągu dnia: ${p.activity}`);
  if (p.injuries.length) L.push(`- Kontuzje: ${p.injuries.join(', ')}`);
  if (p.priorities.length) L.push(`- Priorytety: ${p.priorities.join(', ')}`);
  L.push(`- Cele dzienne: ${t.kcal} kcal, białko ${t.protein} g, woda ${t.waterL} l, kroki ${t.steps}`, '');
  L.push('## Podsumowanie', `- Treningi: ${g.sessions}, tonaż łącznie: ${Math.round(g.totalTonnage)} kg, rekordy: ${g.prs}`);
  L.push(`- Poziom ${g.level}, typ zawodnika: ${g.cls.name}, seria: ${g.streak.current} dni w planie (rekord ${g.streak.best})`, '');
  if (plan) {
    L.push(`## Aktywny plan: ${plan.name}`);
    plan.days.forEach(d => L.push(`- ${d.name}: ` + d.exercises.map(e => `${getExercise(e.exerciseId, st).name} ${e.sets}×${e.repMin}${e.repMax !== e.repMin ? '–' + e.repMax : ''}${e.priority === 'opt' ? ' (opc.)' : ''}`).join('; ')));
    L.push('');
  }
  const used = Array.from(new Set(ws.flatMap(w => w.exercises.map(e => e.exerciseId))));
  L.push('## Ćwiczenia: przebieg szacowanego 1RM', '| Ćwiczenie | Sesje | Pierwszy 1RM | Ostatni 1RM | Najlepszy 1RM |', '| --- | --- | --- | --- | --- |');
  used.forEach(id => {
    const ex = getExercise(id, st);
    const h = exerciseHistory(st, id).slice().reverse();
    const v = h.map(x => best1RM(ex, x.sets, bw)).filter(x => x > 0);
    if (!v.length) return;
    L.push(`| ${ex.name} | ${h.length} | ${fmt(v[0])} | ${fmt(v[v.length - 1])} | ${fmt(Math.max(...v))} |`);
  });
  L.push('');
  const vol = weeklySetsPerMuscle(st);
  L.push('## Serie robocze na partię w tym tygodniu', Object.entries(vol).map(([m, n]) => `${MUSCLE_LABEL[m as keyof typeof MUSCLE_LABEL] || m}: ${Math.round(n)}`).join(', ') || 'brak', '');
  L.push('## Historia treningów (ostatnie 30)', 'Oznaczenia serii: R rozgrzewka, D drop set, U do upadku, M test maksa, ✗ nieudana próba (0 powtórzeń).', '');
  ws.slice(-30).forEach(w => {
    L.push(`### ${w.date} · ${w.name}${w.minutes ? ' · ' + w.minutes + ' min' : ''} · tonaż ${Math.round(workoutTonnage(w, st))} kg`);
    w.exercises.forEach(e => { const ex = getExercise(e.exerciseId, st); L.push(`- ${ex.name}: ` + e.sets.map(s => taggedSetLabel(ex, s) + (s.rir !== undefined ? ` @RIR${s.rir}` : '')).join(', ')); });
    if (w.notes) L.push(`- Notatka: ${w.notes}`);
  });
  L.push('', '## Dane (JSON)', '```json', JSON.stringify({ profile: p, workouts: ws.map(w => ({ date: w.date, name: w.name, minutes: w.minutes, exercises: w.exercises.map(e => ({ name: getExercise(e.exerciseId, st).name, sets: e.sets.map(s => ({ w: s.w, reps: s.reps, sec: s.sec, type: s.type, rir: s.rir })) })) })) }), '```');
  return L.join('\n');
}
