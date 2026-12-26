import { useEffect, useRef, useState, type ReactNode } from 'react';
import { haptic } from '../native';

/** Ekrany, które same pobierają dane, dopisują się tutaj i ładują je ponownie po przeciągnięciu. */
const subs = new Set<() => void>();
export function useOnRefresh(fn: () => void) {
  const cur = useRef(fn);
  cur.current = fn;
  useEffect(() => { const f = () => cur.current(); subs.add(f); return () => { subs.delete(f); }; }, []);
}

const NEED = 64, MAX = 96;

/** Odświeżanie jak w Chrome: strona stoi na samej górze, palec ciągnie w dół, kółko zjeżdża, puszczenie odświeża.
 *  `off` wyłącza gest całkowicie (w trakcie treningu). Strona nigdy nie jest przeładowywana, więc nic wpisanego nie ginie. */
export function PullRefresh({ onRefresh, off, children }: { onRefresh: () => Promise<void>; off: boolean; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const run = useRef(onRefresh);
  run.current = onRefresh;
  const [pull, setPull] = useState(0);
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);
  const offRef = useRef(off);
  offRef.current = off;

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    let from: { x: number; y: number } | null = null, on = false, dist = 0;
    const reset = () => { from = null; on = false; dist = 0; setPull(0); };
    const start = (e: TouchEvent) => {
      if (from) { reset(); return; } // drugi palec
      const t = e.target as HTMLElement;
      // Działa tylko na głównych ekranach. Otwarte okienko, medytacja, oddech, skupienie, rutyna czy trening wyłączają gest.
      if (document.querySelector('.sheet-bg, .full, .wo')) return;
      // Pola tekstowe mają własne przeciąganie.
      if (offRef.current || busyRef.current || e.touches.length !== 1 || window.scrollY > 0 || t.closest('input, textarea, select')) return;
      from = { x: e.touches[0].clientX, y: e.touches[0].clientY };
    };
    const move = (e: TouchEvent) => {
      if (!from) return;
      const dx = e.touches[0].clientX - from.x, dy = e.touches[0].clientY - from.y;
      if (!on) {
        if (!dx && !dy) return;
        if (dy <= 0 || Math.abs(dx) > dy || window.scrollY > 0) { from = null; return; }
        on = true;
      }
      if (e.cancelable) e.preventDefault();
      const d = Math.min(MAX, Math.max(0, dy * 0.5));
      if (d >= NEED && dist < NEED) haptic('light');
      dist = d;
      setPull(d);
    };
    const end = async () => {
      const go = on && dist >= NEED && !offRef.current;
      reset();
      if (!go) return;
      busyRef.current = true;
      setBusy(true);
      try { await run.current(); subs.forEach(f => f()); }
      finally { busyRef.current = false; setBusy(false); }
    };
    el.addEventListener('touchstart', start, { passive: true });
    el.addEventListener('touchmove', move, { passive: false });
    el.addEventListener('touchend', end);
    el.addEventListener('touchcancel', reset);
    return () => {
      el.removeEventListener('touchstart', start);
      el.removeEventListener('touchmove', move);
      el.removeEventListener('touchend', end);
      el.removeEventListener('touchcancel', reset);
    };
  }, []);

  const y = off ? 0 : busy ? NEED : pull;
  return (
    <>
      <div className={'ptr' + (busy ? ' busy' : '') + (pull ? ' drag' : '') + (y >= NEED ? ' ready' : '')} role="status" aria-label={busy ? 'Odświeżam' : undefined}
        style={{ transform: `translate(-50%, ${y}px)`, opacity: Math.min(1, y / 30) }}>
        <svg viewBox="0 0 24 24" style={busy ? undefined : { transform: `rotate(${y * 3.6}deg)` }}>
          <path d="M19 12a7 7 0 1 1-2.05-4.95M19 3.5V8h-4.5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
      <div className="app" ref={box}>{children}</div>
    </>
  );
}
