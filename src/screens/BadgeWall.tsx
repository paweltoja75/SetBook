import { useMemo, useState } from 'react';
import { BADGE_CATS, TIERS, TIER_COLOR, badgeNum, badgePct, tierName, type BadgeCat, type BadgeState } from '../data/badges';
import { BadgeLine, Pips, Shield } from '../ui/Badge';
import { Sheet } from '../ui/common';

/** Odznaki w Lidze: trzy najbliższe awansu, a niżej jeden dział naraz. */
export default function BadgeWall({ badges }: { badges: BadgeState[] }) {
  const [cat, setCat] = useState<BadgeCat>('trening');
  const [open, setOpen] = useState<BadgeState | null>(null);
  const secret = (b: BadgeState) => b.badge.cat === 'ukryte' && !b.done;
  const near = useMemo(() => badges.filter(b => b.next && b.value > 0 && !secret(b)).sort((a, b) => badgePct(b) - badgePct(a)).slice(0, 3), [badges]);
  const done = badges.filter(b => b.done).length, levels = badges.reduce((a, b) => a + b.tier, 0);
  const list = badges.filter(b => b.badge.cat === cat);
  return (
    <>
      <div className="seg"><span className="sec-title" style={{ margin: 0 }}>Odznaki</span><span className="chip ml-auto">{done}/{badges.length}</span><span className="chip or">{levels}/{badges.length * TIERS.length} poziomów</span></div>
      {near.length > 0 && <>
        <div className="small muted mb8">Najbliżej awansu</div>
        {near.map(b => <BadgeLine key={b.badge.id} b={b} onClick={() => setOpen(b)} />)}
      </>}
      <div className="pills mt12 mb12">{BADGE_CATS.map(([id, label]) => <button key={id} className={'pill' + (cat === id ? ' on' : '')} onClick={() => setCat(id)}>{label} <span style={{ opacity: .65 }}>{badges.filter(b => b.badge.cat === id && b.done).length}/{badges.filter(b => b.badge.cat === id).length}</span></button>)}</div>
      <div className="badges">
        {list.map(b => (
          <button key={b.badge.id} className={'bdg' + (b.done ? '' : ' lock')} onClick={() => setOpen(b)}>
            <Shield tier={b.tier} icon={secret(b) ? '❔' : b.badge.icon} />
            <span>{secret(b) ? 'Ukryta' : b.badge.name}</span>
            <small className="tier-txt" style={{ color: b.tier ? TIER_COLOR[b.tier - 1] : undefined }}>{tierName(b)}</small>
            <Pips tier={b.tier} />
          </button>
        ))}
      </div>
      {open && <Sheet onClose={() => setOpen(null)}>
        <div className="center">
          <Shield tier={open.tier} icon={secret(open) ? '❔' : open.badge.icon} size={118} />
          <div className="display h2 mt8">{secret(open) ? 'Ukryta odznaka' : open.badge.name}</div>
          <div className="tier-txt" style={{ fontWeight: 800, color: open.tier ? TIER_COLOR[open.tier - 1] : 'var(--muted)' }}>{tierName(open)}</div>
          <p className="muted small">{secret(open) ? 'Odkryjesz ją przypadkiem 😉' : 'Liczą się: ' + open.badge.what + '.'}</p>
        </div>
        {!secret(open) && <>
          {open.next && <><div className="bdg-bar big"><i style={{ width: badgePct(open) * 100 + '%' }} /></div>
            <div className="between small mt8"><b>{badgeNum(open.badge, open.value)} / {badgeNum(open.badge, open.next)} {open.badge.unit}</b><span className="muted">następny: {open.tier < TIERS.length ? TIERS[open.tier] : 'gwiazdka ★' + (open.stars + 1)}</span></div></>}
          <div className="mt12">{open.badge.goals.map((g, i) => (
            <div key={i} className="tier-row" style={{ opacity: open.tier > i ? 1 : .6 }}>
              <span className="dot" style={{ background: TIER_COLOR[i] }} /><b className="grow">{TIERS[i]}</b><span>{badgeNum(open.badge, g)} {open.badge.unit}</span><span style={{ width: 18 }}>{open.tier > i ? '✓' : ''}</span>
            </div>))}
          </div>
          {open.badge.endless && <p className="tiny muted center">Po Legendzie zbierasz gwiazdki: kolejna co {badgeNum(open.badge, open.badge.goals[6])} {open.badge.unit}.</p>}
        </>}
      </Sheet>}
    </>
  );
}
