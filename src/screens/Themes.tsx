import { useMemo, useState } from 'react';
import { getState, update, useStore } from '../store';
import { computeGame } from '../logic/game';
import { THEMES, applyTheme, ownedThemes, previewTheme, themeById, themePct, type Theme } from '../logic/themes';
import type { Stats } from '../logic/stats';
import { haptic } from '../native';
import { I, Sheet, toast } from '../ui/common';

const num = (v: number) => (Math.floor(v * 10 + 1e-6) / 10).toLocaleString('pl-PL');
export function wearTheme(t: Theme) {
  update(s => { s.settings.theme = t.id; });
  applyTheme(t.id); haptic('success'); toast('🎨 Motyw: ' + t.name);
}

/** Miniatura: prawdziwe tło, czcionka i kolory motywu (atrybut data-theme działa też na fragmencie strony). */
export function ThemeThumb({ t, big = false }: { t: Theme; big?: boolean }) {
  return (
    <span className={'theme-thumb' + (big ? ' big' : '')} data-theme={t.id}>
      <span className="tt-name">{t.name}</span>
      <span className="tt-card"><i /><i /></span>
      <span className="tt-btn" />
    </span>
  );
}

/** Pozycja „Motywy aplikacji” (Liga i Profil) razem z galerią. */
export function ThemesRow() {
  const st = useStore(s => s);
  const [open, setOpen] = useState(false);
  const stats = useMemo(() => computeGame(st).stats, [st]);
  const own = ownedThemes(st, stats), cur = themeById(st.settings.theme);
  const next = THEMES.filter(t => !own.has(t.id)).sort((a, b) => themePct(b, stats) - themePct(a, stats))[0];
  return (
    <>
      <button className="card row" style={{ width: '100%', textAlign: 'left' }} onClick={() => setOpen(true)}>
        <span style={{ fontSize: 24 }}>🎨</span><span className="grow"><b>Motywy aplikacji: {cur.name}</b><br /><span className="tiny muted">{own.size} z {THEMES.length} odblokowanych{next ? ` · najbliżej: ${next.name} (${Math.floor(themePct(next, stats) * 100)}%)` : ''}</span></span><span className="or">{I.next}</span>
      </button>
      {open && <Gallery stats={stats} own={own} onClose={() => setOpen(false)} />}
    </>
  );
}

function Gallery({ stats, own, onClose }: { stats: Stats; own: Set<string>; onClose: () => void }) {
  const cur = useStore(s => s.settings.theme) || 'classic';
  const [sel, setSel] = useState<Theme | null>(null);
  const [trying, setTrying] = useState<Theme | null>(null);
  const saved = () => getState().settings.theme;
  const stop = () => { applyTheme(saved()); setTrying(null); };
  if (trying) return <button className="try-bar" onClick={stop}><span>👀 Przymierzasz: <b>{trying.name}</b></span><b>Wróć</b></button>;
  const grid = (list: Theme[]) => (
    <div className="theme-grid">{list.map(t => {
      const ok = own.has(t.id), on = cur === t.id;
      return (
        <button key={t.id} className={'theme-card' + (on ? ' on' : '') + (ok ? '' : ' locked')} onClick={() => ok ? wearTheme(t) : setSel(t)}>
          <ThemeThumb t={t} />
          <b className="small">{ok ? '' : '🔒 '}{t.name}</b>
          {ok ? <span className="tiny muted">{on ? '✓ używany' : 'dotknij, aby założyć'}</span>
            : <><span className="bdg-bar"><i style={{ width: themePct(t, stats) * 100 + '%' }} /></span><span className="tiny muted">{num(t.value(stats))} / {num(t.goal)} {t.unit}</span></>}
        </button>);
    })}</div>
  );
  return (
    <>
      <Sheet title="Motywy aplikacji" onClose={onClose}>
        <p className="small muted" style={{ marginTop: 0 }}>Każdy motyw odblokowuje coś innego: ciężkie treningi, sen, woda, kroki, medytacja. Raz zdobyty zostaje na zawsze.</p>
        {grid(THEMES.filter(t => t.full || t.id === 'classic'))}
        <div className="sec-title">Kolory za ligę sezonu</div>
        {grid(THEMES.filter(t => !t.full && t.id !== 'classic'))}
      </Sheet>
      {sel && <Sheet onClose={() => setSel(null)} title={'🔒 ' + sel.name}>
        <ThemeThumb t={sel} big />
        <p style={{ fontWeight: 800, marginBottom: 4 }}>{sel.how}</p>
        <p className="small muted" style={{ marginTop: 0 }}>{sel.why}</p>
        <div className="bdg-bar big"><i style={{ width: themePct(sel, stats) * 100 + '%' }} /></div>
        <div className="small mt8">{num(sel.value(stats))} / {num(sel.goal)} {sel.unit}</div>
        <button className="btn block mt12" onClick={() => { setTrying(sel); setSel(null); previewTheme(sel.id, saved, () => setTrying(null)); }}>👀 Przymierz na 12 sekund</button>
      </Sheet>}
    </>
  );
}
