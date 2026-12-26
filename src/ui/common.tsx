import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import type React from 'react';
import type { Muscle } from '../data/exercises';

// ---------- toast ----------
let toastMsg = '';
let toastTimer: number | undefined;
const toastSubs = new Set<() => void>();
export function toast(msg: string, ms = 2600) {
  toastMsg = msg;
  toastSubs.forEach(f => f());
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => { toastMsg = ''; toastSubs.forEach(f => f()); }, ms);
}
export function Toast() {
  const msg = useSyncExternalStore(cb => { toastSubs.add(cb); return () => toastSubs.delete(cb); }, () => toastMsg);
  return msg ? <div className="toast" role="status">{msg}</div> : null;
}

// ---------- arkusz od dołu ----------
export function Sheet({ onClose, children, title }: { onClose: () => void; children: ReactNode; title?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const bg = useRef<HTMLDivElement>(null);
  const drag = useRef<{ y: number; t: number; dy: number; on: boolean } | null>(null);
  const closing = useRef(false);
  // Od kiedy lista stoi na samej górze. Zamykanie gestem z listy działa dopiero, gdy stoi tam chwilę (nie w trakcie przewijania).
  const topSince = useRef(performance.now());
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const onScroll = () => { topSince.current = el.scrollTop <= 0 ? performance.now() : Infinity; };
    el.addEventListener('scroll', onScroll, { passive: true });
    return () => el.removeEventListener('scroll', onScroll);
  }, []);
  // Zamknięcie z animacją zjeżdżania w dół (X, tło, Esc i przeciągnięcie).
  const close = useCallback(() => {
    if (closing.current) return;
    closing.current = true;
    const el = ref.current, b = bg.current;
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (!el || reduce) { onClose(); return; }
    el.style.transition = 'transform .22s ease-in';
    el.style.transform = 'translateY(105%)';
    if (b) { b.style.transition = 'background-color .22s'; b.style.backgroundColor = 'rgba(0,0,0,0)'; }
    window.setTimeout(onClose, 210);
  }, [onClose]);
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') close(); };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [close]);
  const start = (e: React.TouchEvent) => {
    const el = ref.current;
    if (!el || closing.current) return;
    const fromTop = (e.target as HTMLElement).closest('.sheet-head');
    if (!fromTop && (el.scrollTop > 0 || performance.now() - topSince.current < 350)) return;
    drag.current = { y: e.touches[0].clientY, t: performance.now(), dy: 0, on: !!fromTop };
  };
  const move = (e: React.TouchEvent) => {
    const d = drag.current, el = ref.current;
    if (!d || !el) return;
    const dy = e.touches[0].clientY - d.y;
    if (!d.on) {
      if (el.scrollTop > 0 || dy < 0) { drag.current = null; return; }
      if (dy > 12) { d.on = true; d.y += 12; } else return;
    }
    d.dy = Math.max(0, e.touches[0].clientY - d.y);
    el.style.transition = 'none';
    el.style.transform = `translateY(${d.dy}px)`;
    if (bg.current) bg.current.style.backgroundColor = `rgba(0,0,0,${(0.72 * Math.max(0, 1 - d.dy / el.offsetHeight)).toFixed(3)})`;
  };
  const end = () => {
    const d = drag.current, el = ref.current;
    drag.current = null;
    if (!d || !el || !d.on) return;
    const v = d.dy / Math.max(1, performance.now() - d.t);
    if (d.dy > Math.min(140, el.offsetHeight * 0.25) || v > 0.6) { close(); return; }
    el.style.transition = 'transform .2s ease-out';
    el.style.transform = '';
    if (bg.current) { bg.current.style.transition = 'background-color .2s'; bg.current.style.backgroundColor = ''; }
  };
  return (
    <div className="sheet-bg" ref={bg} onClick={close}>
      <div className="sheet" ref={ref} onClick={e => e.stopPropagation()} role="dialog" onTouchStart={start} onTouchMove={move} onTouchEnd={end} onTouchCancel={end}>
        <div className="sheet-head">
          <div className="grab" />
          {title && <div className="between mb12"><h2 className="h3 display">{title}</h2><button className="iconbtn" onClick={close} aria-label="Zamknij">{I.x}</button></div>}
        </div>
        {children}
      </div>
    </div>
  );
}

export function Toggle({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label?: string }) {
  return <button className={'toggle' + (on ? ' on' : '')} onClick={() => onChange(!on)} aria-pressed={on} aria-label={label} />;
}

export function Segs({ value, max, n = 12, className = '' }: { value: number; max: number; n?: number; className?: string }) {
  const on = max > 0 ? Math.round(Math.min(1, value / max) * n) : 0;
  return <div className={'segs ' + className}>{Array.from({ length: n }, (_, i) => <i key={i} className={i < on ? 'on' : ''} />)}</div>;
}

/** Liczba z polem tekstowym, która akceptuje przecinek. */
export function NumInput({ value, onChange, placeholder, step = 1, min = 0, className = '', inputMode = 'decimal' }: { value: number | undefined; onChange: (v: number | undefined) => void; placeholder?: string; step?: number; min?: number; className?: string; inputMode?: 'decimal' | 'numeric' }) {
  const [txt, setTxt] = useState(value === undefined ? '' : String(value).replace('.', ','));
  useEffect(() => {
    const cur = txt === '' ? undefined : Number(txt.replace(',', '.'));
    if (cur !== value) setTxt(value === undefined ? '' : String(value).replace('.', ','));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);
  return <input className={className} inputMode={inputMode} value={txt} placeholder={placeholder}
    onChange={e => {
      const t = e.target.value.replace(/[^0-9.,-]/g, '');
      setTxt(t);
      if (t === '' || t === '-') { onChange(undefined); return; }
      const n = Number(t.replace(',', '.'));
      if (!isNaN(n)) onChange(Math.max(min, n));
    }}
    onFocus={e => e.target.select()}
    data-step={step} />;
}

export function Stepper({ value, onChange, placeholder, step, min = 0 }: { value: number | undefined; onChange: (v: number | undefined) => void; placeholder?: string; step: number; min?: number }) {
  const base = () => value ?? (placeholder && !isNaN(Number(placeholder.replace(',', '.'))) ? Number(placeholder.replace(',', '.')) : 0);
  const r = (n: number) => Math.round(n * 100) / 100;
  return (
    <div className="step">
      <button onClick={() => onChange(Math.max(min, r(base() - step)))} aria-label="mniej">−</button>
      <NumInput value={value} onChange={onChange} placeholder={placeholder} min={min} />
      <button onClick={() => onChange(r(base() + step))} aria-label="więcej">+</button>
    </div>
  );
}

// ---------- ikony ----------
const svg = (d: ReactNode) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">{d}</svg>;
export const I = {
  tools: svg(<><rect x="3" y="3" width="7.5" height="7.5" rx="2" /><rect x="13.5" y="3" width="7.5" height="7.5" rx="2" /><rect x="3" y="13.5" width="7.5" height="7.5" rx="2" /><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="2" /></>),
  home: svg(<><path d="M3 11l9-7 9 7" /><path d="M5 10v10h14V10" /></>),
  plan: svg(<><rect x="4" y="3" width="16" height="18" rx="2" /><path d="M8 8h8M8 12h8M8 16h5" /></>),
  chart: svg(<><path d="M4 20V10M10 20V4M16 20v-7M22 20H2" /></>),
  trophy: svg(<><path d="M8 4h8v5a4 4 0 0 1-8 0z" /><path d="M8 6H4a3 3 0 0 0 4 4M16 6h4a3 3 0 0 1-4 4M12 13v4M8 21h8M9 17h6" /></>),
  user: svg(<><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></>),
  x: svg(<path d="M6 6l12 12M18 6L6 18" />),
  plus: svg(<path d="M12 5v14M5 12h14" />),
  back: svg(<path d="M15 5l-7 7 7 7" />),
  next: svg(<path d="M9 5l7 7-7 7" />),
  timer: svg(<><circle cx="12" cy="13" r="8" /><path d="M12 9v4l2 2M9 2h6" /></>),
  swap: svg(<><path d="M7 4L3 8l4 4" /><path d="M3 8h14M17 20l4-4-4-4" /><path d="M21 16H7" /></>),
  trash: svg(<><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" /></>),
  edit: svg(<><path d="M4 20h4L19 9l-4-4L4 16z" /></>),
  info: svg(<><circle cx="12" cy="12" r="9" /><path d="M12 11v5M12 8h.01" /></>),
  heart: svg(<path d="M12 20s-8-5-8-11a4 4 0 0 1 8-1 4 4 0 0 1 8 1c0 6-8 11-8 11z" />),
  wrench: svg(<><path d="M14 6l4 4M3 21l7-7M14 6a4 4 0 1 1 4 4l-8 8-4-4z" /></>),
  flame: svg(<path d="M12 3c1 4 6 6 6 11a6 6 0 0 1-12 0c0-3 2-4 2-7 2 1 3 3 3 3s2-3 1-7z" />),
  bell: svg(<><path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z" /><path d="M10 21h4" /></>),
  search: svg(<><circle cx="11" cy="11" r="7" /><path d="M20 20l-4-4" /></>),
  dots: svg(<><circle cx="5" cy="12" r="1" /><circle cx="12" cy="12" r="1" /><circle cx="19" cy="12" r="1" /></>),
  up: svg(<path d="M6 15l6-6 6 6" />),
  down: svg(<path d="M6 9l6 6 6-6" />),
  check: svg(<path d="M5 12l5 5 9-10" />)
};

// ---------- oryginalne ilustracje partii (proste linie, bez cudzych grafik) ----------
const art: Record<string, ReactNode> = {
  klatka: <><path d="M12 30c8-10 18-12 26-6 8-6 18-4 26 6v14c-8 10-18 12-26 6-8 6-18 4-26-6z" /><path d="M38 24v30" /></>,
  plecy: <><path d="M38 10v58M20 18c10 4 14 14 18 22 4-8 8-18 18-22M16 36c10 4 16 14 22 26 6-12 12-22 22-26" /></>,
  barki: <><circle cx="38" cy="22" r="9" /><path d="M14 52c0-14 10-20 24-20s24 6 24 20M14 52c-2-8 2-16 8-18M62 52c2-8-2-16-8-18" /></>,
  biceps: <><path d="M14 54c10 0 14-6 18-14 4-10 14-18 26-14 6 2 6 10 0 12-6 2-10 6-12 12" /><path d="M30 44c6-6 16-6 18 4" /></>,
  triceps: <><path d="M58 14v20c0 14-10 22-24 24M58 14c-8 0-12 6-12 14" /><path d="M34 58l-14 6" /></>,
  przedramiona: <><path d="M16 50l34-26M20 56l34-26M50 24l8-6M54 30l8-6" /></>,
  brzuch: <><rect x="24" y="10" width="28" height="56" rx="10" /><path d="M24 26h28M24 40h28M24 54h28M38 10v56" /></>,
  posladki: <><path d="M14 30c0-12 12-16 24-10 12-6 24-2 24 10 0 16-10 24-24 24S14 46 14 30z" /><path d="M38 20v34" /></>,
  czworoglowe: <><path d="M24 10c-6 18-6 38 2 56M52 10c6 18 6 38-2 56M30 30c4 10 4 20 0 30M46 30c-4 10-4 20 0 30" /></>,
  dwuglowe: <><path d="M26 10c-4 20-2 38 4 56M50 10c4 20 2 38-4 56M38 18v44" /></>,
  lydki: <><path d="M28 8c-6 14-6 28 0 42l-4 18M48 8c6 14 6 28 0 42l4 18M28 30c4 6 4 12 0 18M48 30c-4 6-4 12 0 18" /></>,
  kaptury: <><circle cx="38" cy="18" r="8" /><path d="M10 46c10-4 18-14 28-20 10 6 18 16 28 20M38 26v30" /></>,
  calosc: <><circle cx="38" cy="12" r="6" /><path d="M38 18v24M38 42l-12 24M38 42l12 24M18 28l20-4 20 4" /></>,
  sztanga: <><path d="M8 38h60" /><rect x="14" y="24" width="6" height="28" rx="2" /><rect x="56" y="24" width="6" height="28" rx="2" /><rect x="8" y="28" width="5" height="20" rx="2" /><rect x="63" y="28" width="5" height="20" rx="2" /></>,
  woda: <><path d="M38 8c10 16 20 26 20 38a20 20 0 0 1-40 0c0-12 10-22 20-38z" /><path d="M28 48a10 10 0 0 0 10 10" /></>,
  kroki: <><path d="M22 14c6 0 8 8 8 16s-4 12-8 12-6-6-6-14 0-14 6-14zM18 48h10v6a5 5 0 0 1-10 0zM52 24c6 0 6 8 6 14s-2 12-6 12-8-6-8-12 2-14 8-14zM46 58h10v4a5 5 0 0 1-10 0z" /></>,
  sen: <><path d="M48 12a24 24 0 1 0 16 38A20 20 0 0 1 48 12z" /><path d="M54 18h8l-8 8h8" /></>,
  bialko: <><path d="M20 50c-6-14 4-34 22-36 14-2 22 8 18 20-4 14-18 24-30 24" /><path d="M20 50l-8 10M16 64l-6-6" /></>,
  mobilnosc: <><circle cx="38" cy="14" r="6" /><path d="M38 20v20l-16 18M38 40l18 14M20 30h36" /></>,
  suplement: <><rect x="16" y="28" width="44" height="20" rx="10" transform="rotate(-30 38 38)" /><path d="M30 26l16 24" /></>
};
export function Art({ k, size = 76 }: { k: Muscle | string; size?: number }) {
  return <svg viewBox="0 0 76 76" width={size} height={size} fill="none" stroke="#f3e9dc" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">{art[k] || art.sztanga}</svg>;
}

export const MUSCLE_GRAD: Record<string, string> = {
  klatka: 'g-orange', plecy: 'g-blue', barki: 'g-purple', biceps: 'g-red', triceps: 'g-red', przedramiona: 'g-gray', brzuch: 'g-teal',
  posladki: 'g-gold', czworoglowe: 'g-green', dwuglowe: 'g-green', lydki: 'g-green', kaptury: 'g-blue', calosc: 'g-gray'
};

/** Logo GainForm na karcie bohatera. */
export function Emblem({ level }: { level: number }) {
  return <img className="hero-emblem" src="./logo.png" alt="" aria-hidden data-level={level} />;
}

export function Logo({ size = 56 }: { size?: number }) {
  return <img src="./logo.png" alt="GainForm" width={size} height={size} style={{ borderRadius: size * 0.22, display: 'block' }} />;
}

export function LineChart({ points, height = 140, unit = '', empty = 'Za mało danych do wykresu. Zrób jeszcze trening.' }: { points: { x: string; y: number }[]; height?: number; unit?: string; empty?: string }) {
  if (points.length < 2) return <div className="muted small center" style={{ padding: 24 }}>{empty}</div>;
  const W = 320, H = height, pad = 26;
  const ys = points.map(p => p.y);
  const min = Math.min(...ys), max = Math.max(...ys);
  const span = max - min || 1;
  const X = (i: number) => pad + i * (W - pad - 8) / (points.length - 1);
  const Y = (v: number) => H - 18 - (v - min) / span * (H - 34);
  const d = points.map((p, i) => (i ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(p.y).toFixed(1)).join(' ');
  return (
    <svg className="chart" viewBox={`0 0 ${W} ${H}`}>
      <path d={`${d} L ${X(points.length - 1)} ${H - 18} L ${pad} ${H - 18} Z`} fill="rgba(255,106,26,.12)" />
      <path d={d} style={{ stroke: 'var(--or)' }} strokeWidth="2.5" fill="none" />
      {points.map((p, i) => <circle key={i} cx={X(i)} cy={Y(p.y)} r="3" style={{ fill: 'var(--or2)' }} />)}
      <text x="2" y={Y(max) + 4}>{Math.round(max)}{unit}</text>
      <text x="2" y={Y(min) + 4}>{Math.round(min)}{unit}</text>
      <text x={pad} y={H - 4}>{points[0].x}</text>
      <text x={W - 8} y={H - 4} textAnchor="end">{points[points.length - 1].x}</text>
    </svg>
  );
}

export function BarChart({ bars, height = 120, goal }: { bars: { label: string; value: number; hi?: boolean }[]; height?: number; goal?: number }) {
  const W = 320, H = height;
  const max = Math.max(1, goal || 0, ...bars.map(b => b.value));
  const bw = (W - 10) / bars.length;
  return (
    <svg className="chart" viewBox={`0 0 ${W} ${H}`}>
      {bars.map((b, i) => {
        const h = b.value / max * (H - 30);
        return <g key={i}>
          <rect x={5 + i * bw + bw * 0.18} y={H - 16 - h} width={bw * 0.64} height={Math.max(h, 2)} rx="4" style={{ fill: b.hi ? 'var(--or)' : 'var(--track)' }} />
          <text x={5 + i * bw + bw / 2} y={H - 3} textAnchor="middle">{b.label}</text>
        </g>;
      })}
      {goal ? <line x1="4" x2={W - 4} y1={H - 16 - goal / max * (H - 30)} y2={H - 16 - goal / max * (H - 30)} stroke="var(--cream)" strokeDasharray="4 4" strokeWidth="1" opacity=".6" /> : null}
    </svg>
  );
}

/** Pełny ekran narzędzia z przyciskiem wstecz. */
export function Full({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  return (
    <div className="full">
      <div className="full-head"><button className="btn ghost" onClick={onClose} aria-label="Wróć">‹</button><div className="display" style={{ fontSize: 20 }}>{title}</div></div>
      <div className="full-body">{children}</div>
    </div>
  );
}

