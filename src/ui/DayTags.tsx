import type { DayTag } from '../types';
import { haptic } from '../native';

const TAGS: [DayTag, string][] = [['rain', '🌧️ Deszcz'], ['weak', '🌫️ Słabszy dzień'], ['frost', '🥶 Mróz'], ['heat', '🥵 Upał']];

/** Okoliczności treningu. Nieobowiązkowe: liczą się do odznak z działu Charakter i do motywów. */
export default function DayTags({ value = [], onChange }: { value?: DayTag[]; onChange: (v: DayTag[]) => void }) {
  return <div className="row wrap">{TAGS.map(([id, label]) => {
    const on = value.includes(id);
    return <button key={id} className={'pill' + (on ? ' on' : '')} aria-pressed={on} onClick={() => { haptic('light'); onChange(on ? value.filter(x => x !== id) : [...value, id]); }}>{label}</button>;
  })}</div>;
}
