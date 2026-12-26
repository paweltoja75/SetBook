import { useRef, useState } from 'react';
import { haptic } from '../native';

/** 150 → „2,5 h”, 180 → „3 h”. */
export const hoursLabel = (min: number) => { const h = Math.round(min / 6) / 10; return String(h).replace('.', ',') + ' h'; };
/** „150 min (2,5 h)” */
export const fmtMin = (min?: number) => min ? `${min} min (${hoursLabel(min)})` : '–';

const DEG = 2.2;      // stopnie łuku na minutę
const PX = 7;         // piksele przeciągnięcia na minutę

/** Obrotowe pokrętło minut: przeciągnij w bok, żeby ustawić czas. Nad liczbą godziny w nawiasie. */
export function MinuteDial({ value, onChange, min = 5, max = 360 }: { value: number; onChange: (v: number) => void; min?: number; max?: number }) {
  const drag = useRef<{ x: number; v: number } | null>(null);
  const [edit, setEdit] = useState(false);
  const set = (v: number) => { const n = Math.max(min, Math.min(max, Math.round(v))); if (n !== value) { onChange(n); haptic('light'); } };
  const R = 330, CX = 180, CY = R + 40;
  const ticks: JSX.Element[] = [];
  for (let m = Math.max(min, value - 45); m <= Math.min(max, value + 45); m++) {
    const a = (m - value) * DEG * Math.PI / 180;
    const big = m % 15 === 0, mid = m % 5 === 0;
    const l = big ? 26 : mid ? 16 : 8;
    const x1 = CX + Math.sin(a) * R, y1 = CY - Math.cos(a) * R, x2 = CX + Math.sin(a) * (R - l), y2 = CY - Math.cos(a) * (R - l);
    ticks.push(<line key={m} x1={x1} y1={y1} x2={x2} y2={y2} stroke={m === value ? 'var(--or)' : big ? 'var(--text)' : 'var(--faint)'} strokeWidth={big ? 2.5 : 1.5} strokeLinecap="round" />);
    if (big) ticks.push(<text key={'t' + m} x={CX + Math.sin(a) * (R - 44)} y={CY - Math.cos(a) * (R - 44) + 4} textAnchor="middle" fontSize="12" fill="var(--muted)">{m}</text>);
  }
  return (
    <div className="dial">
      <div className="dial-h">({hoursLabel(value)})</div>
      {edit
        ? <input className="dial-in display" type="number" inputMode="numeric" autoFocus defaultValue={value} onBlur={e => { set(Number(e.target.value) || value); setEdit(false); }} onKeyDown={e => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); }} />
        : <div className="dial-v display" onClick={() => setEdit(true)}>{value}<span> min</span></div>}
      <svg viewBox="0 0 360 150" className="dial-svg"
        onPointerDown={e => { (e.target as Element).setPointerCapture?.(e.pointerId); drag.current = { x: e.clientX, v: value }; }}
        onPointerMove={e => { if (drag.current) set(drag.current.v - (e.clientX - drag.current.x) / PX); }}
        onPointerUp={() => { drag.current = null; }} onPointerCancel={() => { drag.current = null; }}>
        <defs><radialGradient id="dglow" cx="50%" cy="0%" r="25%"><stop offset="0" stopColor="var(--or)" stopOpacity=".35" /><stop offset="1" stopColor="var(--or)" stopOpacity="0" /></radialGradient></defs>
        <circle cx={CX} cy={CY} r={R} fill="var(--card)" stroke="var(--track)" />
        <circle cx={CX} cy={CY} r={R} fill="url(#dglow)" pointerEvents="none" />
        {ticks}
        <line x1={CX} y1={4} x2={CX} y2={46} stroke="var(--or)" strokeWidth="3" strokeLinecap="round" />
      </svg>
      <div className="row" style={{ justifyContent: 'center' }}>
        <button className="btn" onClick={() => set(value - 5)}>−5</button><button className="btn" onClick={() => set(value - 1)}>−1</button>
        <span className="tiny muted" style={{ padding: '0 6px' }}>przeciągnij kółko</span>
        <button className="btn" onClick={() => set(value + 1)}>+1</button><button className="btn" onClick={() => set(value + 5)}>+5</button>
      </div>
    </div>
  );
}
