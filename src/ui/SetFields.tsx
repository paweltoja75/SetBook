// Pola jednej serii (kg i powtórzenia, czas albo cardio). Wspólne dla trwającego treningu i poprawiania zapisanego.
import type { Exercise } from '../data/exercises';
import type { SetEntry, SetType } from '../types';
import { fmt, increment } from '../logic/training';
import { bwShare } from '../logic/strength';
import { Stepper } from './common';

export const TYPE_NAME: Record<SetType, string> = { warmup: 'rozgrzewka', work: 'robocza', drop: 'drop set', failure: 'do upadku', max: 'test maksa' };
export const NEXT_TYPE: Record<SetType, SetType> = { work: 'warmup', warmup: 'drop', drop: 'failure', failure: 'max', max: 'work' };

export const weightStep = (ex: Exercise) => ex.kind === 'weight' ? Math.min(2.5, increment(ex)) : 2.5;

/** Podpis pola z kilogramami: przy ćwiczeniach z ciałem to dodatkowy ciężar, przy spacerze farmera po prostu ciężar. */
const kgLabel = (ex: Exercise) => ex.kind === 'weight' || (ex.kind === 'time' && !bwShare(ex)) ? 'KG' : ex.kind === 'assisted' ? '−KG' : '+KG';

/** load = czy pokazać pole z dodatkowym ciężarem (ćwiczenia z masą ciała i na czas). */
export function SetHeader({ ex, last, load = true }: { ex: Exercise; last: string; load?: boolean }) {
  const isTime = ex.kind === 'time', isCardio = ex.kind === 'cardio';
  return <div className="set-h"><span>SERIA</span><span>{isCardio ? 'MIN' : load ? kgLabel(ex) : ''}</span><span>{isTime ? 'SEKUNDY' : isCardio ? 'KM' : 'POWT.'}</span><span>{last}</span></div>;
}

export function SetFields({ ex, s, hint = {}, onChange, load = true }: { ex: Exercise; s: SetEntry; load?: boolean; hint?: Pick<SetEntry, 'w' | 'reps' | 'sec' | 'km'>; onChange: (p: Partial<SetEntry>) => void }) {
  const kg = load || s.w ? <Stepper value={s.w} onChange={v => onChange({ w: v })} placeholder={hint.w !== undefined ? fmt(hint.w) : ex.kind === 'weight' ? 'kg' : '0'} step={weightStep(ex)} /> : <span />;
  if (ex.kind === 'time') return <>
    {kg}
    <Stepper value={s.sec} onChange={v => onChange({ sec: v })} placeholder={hint.sec ? String(hint.sec) : 's'} step={5} />
  </>;
  if (ex.kind === 'cardio') return <>
    <Stepper value={s.sec !== undefined ? Math.round(s.sec / 60) : undefined} onChange={v => onChange({ sec: v === undefined ? undefined : v * 60 })} placeholder={hint.sec ? String(Math.round(hint.sec / 60)) : 'min'} step={5} />
    <Stepper value={s.km} onChange={v => onChange({ km: v })} placeholder={hint.km ? fmt(hint.km) : 'km'} step={0.5} />
  </>;
  return <>
    {kg}
    <Stepper value={s.reps} onChange={v => onChange({ reps: v === undefined ? undefined : Math.round(v) })} placeholder={hint.reps ? String(hint.reps) : s.type === 'warmup' ? '–' : 'powt.'} step={1} />
  </>;
}
