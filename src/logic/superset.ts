// Superserie: dwa ćwiczenia robione na przemian, z przerwą dopiero po obu.
import type { ExerciseLog, Workout } from '../types';
import { uid } from '../store';

const NO_SUPERSET_PLANS = ['preset_ab', 'preset_home_ab'];

/** W Treningu A/B i Dom A/B (także w ich kopiach) superserii nie ma: tak chce właściciel planu. */
export const supersetsAllowed = (w: Pick<Workout, 'planId' | 'name'>) =>
  !NO_SUPERSET_PLANS.includes(w.planId || '') && !/^(Trening|Dom) [AB](?![\p{L}\p{N}])/iu.test(w.name);

export const partnerOf = (w: Workout, log: ExerciseLog): ExerciseLog | undefined =>
  log.superset ? w.exercises.find(e => e.id !== log.id && e.superset === log.superset) : undefined;

export function unlink(w: Workout, logId: string) {
  const tag = w.exercises.find(e => e.id === logId)?.superset;
  if (tag) w.exercises.forEach(e => { if (e.superset === tag) delete e.superset; });
}

export function link(w: Workout, a: string, b: string) {
  unlink(w, a); unlink(w, b);
  const tag = uid();
  w.exercises.forEach(e => { if (e.id === a || e.id === b) e.superset = tag; });
}

/** Pary z poprzedniego takiego samego treningu, żeby nie łączyć ćwiczeń za każdym razem od nowa. */
export function copySupersets(from: Workout, to: Workout) {
  from.exercises.forEach((e, i) => {
    const p = partnerOf(from, e);
    if (!p || from.exercises.indexOf(p) < i) return;
    const a = to.exercises.find(x => x.exerciseId === e.exerciseId), b = to.exercises.find(x => x.exerciseId === p.exerciseId);
    if (a && b && a !== b) link(to, a.id, b.id);
  });
}

/** Co po zaliczeniu serii w superserii (stan już z tą serią): czy teraz przerwa i do którego ćwiczenia przejść (undefined = oba skończone). */
export function supersetStep(w: Workout, log: ExerciseLog, partner: ExerciseLog): { rest: boolean; goTo?: string } {
  const done = (l: ExerciseLog) => l.sets.filter(s => s.done && s.type !== 'warmup').length;
  const left = (l: ExerciseLog) => l.sets.some(s => !s.done);
  if (done(log) > done(partner) && left(partner)) return { rest: false, goTo: partner.id };
  const pair = w.exercises.filter(e => e.id === log.id || e.id === partner.id).map(e => e.id === log.id ? log : partner);
  return { rest: true, goTo: pair.find(left)?.id };
}
