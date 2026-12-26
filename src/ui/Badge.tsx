import { TIER_COLOR, badgeNum, badgePct, tierName, type BadgeState } from '../data/badges';

/** Tarcza odznaki: z każdym poziomem inny metal i więcej ozdób. */
export function Shield({ tier, icon, size = 72 }: { tier: number; icon: string; size?: number }) {
  const c = tier ? TIER_COLOR[tier - 1] : '#3a3a40', id = 'sh' + tier;
  return (
    <span className={'shield t' + tier} style={{ width: size, height: size * 1.12 }}>
      <svg viewBox="0 0 84 94" aria-hidden>
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff" stopOpacity={tier ? .85 : .1} /><stop offset=".35" stopColor={c} /><stop offset=".7" stopColor={c} stopOpacity=".55" /><stop offset="1" stopColor={c} /></linearGradient>
          <radialGradient id={id + 'b'} cx=".5" cy=".35" r=".8"><stop offset="0" stopColor={c} stopOpacity={tier ? .5 : .08} /><stop offset="1" stopColor="#0d0b0d" /></radialGradient>
        </defs>
        {tier >= 4 && <path d="M14 34L0 24l4 14-4 4 7 7-3 6 9 5zM70 34l14-10-4 14 4 4-7 7 3 6-9 5z" fill={`url(#${id})`} opacity=".9" />}
        {tier >= 6 && <path d="M26 13l-4-13 11 7 9-7 9 7 11-7-4 13z" fill={`url(#${id})`} />}
        <path d="M42 8l28 10v24c0 21-12 34-28 42C26 76 14 63 14 42V18z" fill="#0d0b0d" stroke={`url(#${id})`} strokeWidth={tier >= 3 ? 5 : 3.5} strokeLinejoin="round" />
        <path d="M42 14l22 8v20c0 17-9 28-22 35-13-7-22-18-22-35V22z" fill={`url(#${id}b)`} stroke={c} strokeOpacity={tier >= 2 ? .7 : 0} strokeWidth="1.2" />
        {tier >= 5 && <path d="M42 80l6 6-6 7-6-7z" fill={`url(#${id})`} />}
      </svg>
      <i style={{ fontSize: size * .36 }}>{icon}</i>
    </span>
  );
}

export function Pips({ tier }: { tier: number }) {
  return <span className="pips">{TIER_COLOR.map((c, i) => <i key={c} style={i < tier ? { background: c } : undefined} />)}</span>;
}

/** Wiersz odznaki z postępem do następnego poziomu. */
export function BadgeLine({ b, onClick }: { b: BadgeState; onClick?: () => void }) {
  return (
    <div className={'li pop' + (onClick ? ' clickable' : '')} onClick={onClick}>
      <Shield tier={b.tier} icon={b.badge.icon} size={46} />
      <div className="grow">
        <div className="between"><span className="t">{b.badge.name}</span><b className="tiny tier-txt" style={{ color: b.tier ? TIER_COLOR[b.tier - 1] : 'var(--muted)' }}>{tierName(b)}</b></div>
        {b.next ? <>
          <div className="bdg-bar"><i style={{ width: badgePct(b) * 100 + '%' }} /></div>
          <div className="s">{badgeNum(b.badge, b.value)} / {badgeNum(b.badge, b.next)} {b.badge.unit}</div>
        </> : <div className="s">Najwyższy poziom!</div>}
      </div>
    </div>
  );
}
