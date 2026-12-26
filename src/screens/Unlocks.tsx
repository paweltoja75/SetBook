import { useMemo } from 'react';
import { update, useStore } from '../store';
import { computeGame } from '../logic/game';
import { freshThemes, knownThemes } from '../logic/themes';
import { BadgeLine } from '../ui/Badge';
import { Sheet } from '../ui/common';
import { ThemeThumb, wearTheme } from './Themes';

/** Okno z nowymi motywami i odznakami. Montowane tylko poza treningiem, więc w jego trakcie nic nie przeszkadza. */
export default function Unlocks() {
  const st = useStore(s => s);
  const g = useMemo(() => computeGame(st), [st]);
  const themes = freshThemes(st, g.stats), ranks = st.game.badgeRank;
  // Pierwsze uruchomienie z poziomami: odznaki z całej dotychczasowej historii wchodzą po cichu, a okno tylko o nich wspomina.
  const badges = ranks ? g.badges.filter(b => b.rank > (ranks[b.badge.id] || 0)) : [];
  const first = !ranks && g.sessions > 0;
  const levels = g.badges.reduce((a, b) => a + b.tier, 0);
  if (!themes.length && !badges.length && !(first && levels > 0)) return null;
  const seen = () => update(s => {
    s.game.themes = [...knownThemes(st, g.stats), ...themes.map(t => t.id)];
    s.game.badgeRank = Object.fromEntries(g.badges.map(b => [b.badge.id, Math.max(b.rank, ranks?.[b.badge.id] || 0)]));
  });
  return (
    <Sheet onClose={seen} title={first ? '🏅 Odznaki mają teraz poziomy' : themes.length ? '🎉 Odblokowano!' : '🏅 Odznaka: nowy poziom'}>
      {first && <p className="small">Policzyłem całą Twoją historię: masz już <b>{g.badges.filter(b => b.done).length} odznak</b> i <b>{levels} poziomów</b>. Każda rośnie od brązu do legendy. Znajdziesz je w Lidze, razem z nowymi motywami aplikacji.</p>}
      {themes.map(t => (
        <div key={t.id} className="card pop">
          <ThemeThumb t={t} big />
          <div className="between mt8"><div><b>Motyw {t.name}</b><div className="tiny muted">{t.how}: zrobione</div></div><button className="btn or" onClick={() => { seen(); wearTheme(t); }}>Załóż</button></div>
        </div>
      ))}
      {badges.slice(0, 6).map(b => <BadgeLine key={b.badge.id} b={b} />)}
      {badges.length > 6 && <div className="small muted center">i jeszcze {badges.length - 6} w Lidze</div>}
      <button className="btn block big mt12" onClick={seen}>Super, dalej!</button>
    </Sheet>
  );
}
