import { useEffect, useMemo, useState } from 'react';
import { useStore, update, getExercise, todayStr } from '../store';
import { computeGame, dni, workoutXp } from '../logic/game';
import { THEMES, themeCtx, applyTheme } from '../logic/themes';
import { haptic } from '../native';
import { useOnRefresh } from '../ui/PullRefresh';
import { WeekDots, streakHint } from '../ui/StreakWeek';
import { bests, decodeCard, encodeCard, myCard, strengthTable, LEVELS } from '../logic/ranking';
import { fetchWorld, WORLD_LIFTS, type WorldRanking } from '../logic/world';
import { fmt, fmtTon } from '../logic/training';
import { Sheet, toast } from '../ui/common';
import { copyText, isNative } from '../native';
import { Share } from '@capacitor/share';
import type { FriendCard } from '../types';
import { ExerciseHistory } from './Progress';

type Metric = 'weekXp' | 'xp' | 'weekSessions' | 'weekTonnage' | 'streak' | 'strength';
const METRICS: [Metric, string][] = [['weekXp', 'XP tygodnia'], ['weekSessions', 'Treningi'], ['weekTonnage', 'Tonaż'], ['streak', 'Seria'], ['xp', 'XP łącznie'], ['strength', 'Siła']];

function Shield({ done, tier }: { done: boolean; tier: number }) {
  const c = !done ? '#2a2a2e' : tier === 3 ? '#e9b86f' : tier === 2 ? '#c9ced6' : '#d08a55';
  return <svg viewBox="0 0 72 80"><path d="M36 3l30 11v24c0 20-13 32-30 39C19 70 6 58 6 38V14z" fill={done ? '#1f1712' : '#18181b'} stroke={c} strokeWidth="3" /></svg>;
}

export default function Badges() {
  const st = useStore(s => s);
  const g = useMemo(() => computeGame(st), [st]);
  const strength = useMemo(() => strengthTable(st), [st]);
  const me = useMemo(() => myCard(st), [st]);
  const [metric, setMetric] = useState<Metric>('weekXp');
  const [adding, setAdding] = useState(false);
  const [badge, setBadge] = useState<typeof g.badges[number] | null>(null);
  const [hist, setHist] = useState<string | null>(null);
  const [vs, setVs] = useState<FriendCard | null>(null);
  const done = g.badges.filter(b => b.done).length;

  const table = [{ card: me, isMe: true }, ...st.friends.map(f => ({ card: f.card, isMe: false }))]
    .map(r => ({ ...r, stale: r.card.week !== me.week && ['weekXp', 'weekSessions', 'weekTonnage'].includes(metric) }))
    .sort((a, b) => val(b.card, metric, b.stale) - val(a.card, metric, a.stale));

  const share = async () => {
    const text = `Dołącz do mojej ligi w GainForm 💪 Wklej ten kod w zakładce Liga:\n${encodeCard(me)}`;
    if (isNative()) { try { await Share.share({ text, dialogTitle: 'Wyślij kod znajomemu' }); return; } catch { /* anulowano */ } }
    await copyText(text); toast('Skopiowano kod. Wyślij go znajomemu.');
  };

  return (
    <>
      <div className="card" style={{ padding: 14, overflow: 'hidden' }}>
        <div className="streak-top">
          <span className="freeze">❄️ {g.streak.freezes} zamrożenia</span>
          <div className="big display">{g.streak.current}</div>
          <div className="display">{g.streak.current === 1 ? 'DZIEŃ' : 'DNI'} Z RZĘDU W PLANIE</div>
          <div className="small" style={{ opacity: .85 }}>Rekord: {g.streak.best} {dni(g.streak.best)} · cel {g.streak.target} treningi/tydz. · przerwa do {g.streak.maxRest} {dni(g.streak.maxRest)}</div>
        </div>
        <div className="week">
          <div className="between"><b>Ten tydzień</b><span className="chip or">{g.streak.thisWeek}/{g.streak.target}</span></div>
          <WeekDots s={g.streak} />
          <div className="small mt8">{streakHint(g.streak)}</div>
          <div className="tiny muted mt8">Seria liczy dni, w których trzymasz plan: trening albo odpoczynek mieszczący się w planie. Za za długą przerwę automatycznie idzie zamrożenie. Dostajesz 1 na miesiąc (max 2).</div>
        </div>
      </div>

      <div className="sec-title">Liga ze znajomymi</div>
      <div className="card">
        <div className="pills mb12">{METRICS.map(([k, l]) => <button key={k} className={'pill' + (metric === k ? ' on' : '')} onClick={() => setMetric(k)}>{l}</button>)}</div>
        {table.map((r, i) => (
          <div key={r.card.id + i} className="li" style={r.isMe ? { borderColor: 'var(--or)' } : undefined} onClick={() => { if (!r.isMe) setVs(r.card); }}>
            <div className="ico display" style={{ background: i === 0 ? '#3b2a14' : '#202024', color: i === 0 ? '#e9b86f' : 'var(--muted)', fontSize: 16 }}>{i === 0 ? '👑' : i + 1}</div>
            <div className="grow"><div className="t">{r.card.name}{r.isMe && <span className="badge-mini">Ty</span>}</div><div className="s">LV {r.card.level} · {r.card.cls} · {r.isMe ? 'teraz' : 'kod z ' + new Date(r.card.at).toLocaleDateString('pl-PL')}{r.stale ? ' · stary tydzień' : ''}</div></div>
            <b className="display" style={{ fontSize: 18 }}>{show(r.card, metric, r.stale)}</b>
            {!r.isMe && <span className="muted">›</span>}
          </div>
        ))}
        {st.friends.length === 0 && <p className="small muted">Wyślij swój kod kumplowi, a on Tobie swój. Po wklejeniu kodu zobaczycie się w tabeli. Wyślijcie nowe kody, żeby odświeżyć wyniki.</p>}
        <div className="row mt8"><button className="btn or grow" onClick={share}>Wyślij mój kod</button><button className="btn grow" onClick={() => setAdding(true)}>+ Dodaj znajomego</button></div>
      </div>

      <div className="sec-title">Poziomy siły</div>
      <div className="card">
        {(() => { const lv = strength.rows.filter(r => r.value > 0); const avg = lv.length ? Math.round(lv.reduce((a, r) => a + Math.max(0, r.levelIdx), 0) / lv.length) : -1; return <div><div className="display" style={{ fontSize: 28 }}>{avg >= 0 ? LEVELS[avg] : '–'}</div><div className="small muted">{avg >= 0 ? 'Twój ogólny poziom siły według tabel norm dla Twojej masy ciała' : 'Zrób przysiad, wyciskanie, martwy, OHP lub podciąganie'}</div></div>; })()}
        {strength.rows.map(r => (
          <div key={r.id} className="mt12 tap-row" onClick={() => setHist(r.id === 'pullup' ? 'pullup' : r.id)}>
            <div className="between small"><b>{r.name}</b><span>{r.value ? fmt(r.value) + ' ' + r.unit : '–'} · <span className="or">{r.level}</span></span></div>
            <div className="row" style={{ gap: 3, marginTop: 5 }}>{LEVELS.map((l, i) => <div key={l} style={{ flex: 1, height: 6, borderRadius: 2, background: i <= r.levelIdx ? 'var(--or)' : '#2c2c30' }} />)}</div>
            <div className="tiny muted mt8">{r.next ? `${r.next.level}: ${fmt(r.next.need)} ${r.unit}${r.unit === 'kg' ? ' (1RM)' : ''}` : 'Poziom elity!'}</div>
          </div>
        ))}
        <div className="tiny muted mt12">Szacunek na podstawie popularnych tabel norm siłowych, liczony z Twojej masy ciała i najlepszej serii (wzór Epleya).</div>
      </div>

      <WorldRank />

      <div className="sec-title">Sezon: {g.season.label}</div>
      <SeasonCard />

      <div className="seg"><span className="sec-title" style={{ margin: 0 }}>Odznaki</span><span className="chip ml-auto">{done}/{g.badges.length}</span></div>
      <div className="badges">
        {g.badges.map(b => {
          const hide = b.badge.hidden && !b.done;
          return <div key={b.badge.id} className={'bdg' + (b.done ? '' : ' lock')} onClick={() => setBadge(b)}>
            <div className="shield"><Shield done={b.done} tier={b.badge.tier} /><span>{hide ? '❔' : b.badge.icon}</span></div>
            {hide ? 'Ukryta' : b.badge.name}
            {!b.done && !hide && <div className="pb"><i style={{ width: Math.min(100, b.cur / Math.max(1, b.max) * 100) + '%' }} /></div>}
          </div>;
        })}
      </div>


      {hist && <ExerciseHistory id={hist} onClose={() => setHist(null)} />}
      {vs && <Sheet onClose={() => setVs(null)} title={'Ty vs ' + vs.name}>
        <div className="tiny muted mb8">Dane z kodu z {new Date(vs.at).toLocaleDateString('pl-PL')}. Poproś o nowy kod, żeby odświeżyć.</div>
        {([['Poziom', me.level, vs.level, ''], ['Treningi łącznie', me.sessions, vs.sessions, ''], ['Rekordy', me.prs, vs.prs, ''], ['Tonaż łącznie', Math.round(me.tonnage / 100) / 10, Math.round(vs.tonnage / 100) / 10, ' t'], ['Seria', me.streak, vs.streak, '']] as [string, number, number, string][]).concat(
          Array.from(new Set([...Object.keys(me.best), ...Object.keys(vs.best)])).filter(id => ['squat', 'bench_bb', 'deadlift', 'ohp'].includes(id)).map(id => [getExercise(id).name + ' (1RM)', Math.round(me.best[id] || 0), Math.round(vs.best[id] || 0), ' kg'] as [string, number, number, string])
        ).map(([l, a, b, u]) => <div key={l} className="between small" style={{ padding: '7px 0', borderBottom: '1px solid var(--line)' }}><b className={a >= b ? 'or' : ''}>{fmt(a)}{u}</b><span className="muted">{l}</span><b className={b > a ? 'or' : ''}>{fmt(b)}{u}</b></div>)}
        <button className="btn ghost block mt16 muted" onClick={() => { update(s => { s.friends = s.friends.filter(f => f.card.id !== vs.id); }); setVs(null); toast('Usunięto z ligi'); }}>Usuń z ligi</button>
      </Sheet>}
      {adding && <AddFriend onClose={() => setAdding(false)} myId={me.id} />}
      {badge && <Sheet onClose={() => setBadge(null)}>
        <div className="center"><div style={{ fontSize: 54 }}>{badge.badge.hidden && !badge.done ? '❔' : badge.badge.icon}</div>
          <div className="display h2">{badge.badge.hidden && !badge.done ? 'Ukryta odznaka' : badge.badge.name}</div>
          <p className="muted">{badge.badge.hidden && !badge.done ? 'Odkryjesz ją przypadkiem 😉' : badge.badge.desc}</p>
          <div className="chip or">{badge.done ? 'ZDOBYTA ✓' : `${Math.min(badge.cur, badge.max)} / ${badge.max}`}</div></div>
      </Sheet>}
    </>
  );
}

function val(c: FriendCard, m: Metric, stale: boolean): number {
  if (stale) return -1;
  return m === 'strength' ? c.strength || 0 : (c[m] as number) || 0;
}
function show(c: FriendCard, m: Metric, stale: boolean): string {
  if (stale) return '–';
  if (m === 'weekTonnage') return fmtTon(c.weekTonnage);
  if (m === 'streak') return c.streak + ' tyg.';
  if (m === 'strength') return c.strength ? c.strength + ' pkt' : '–';
  return String(val(c, m, false));
}

function AddFriend({ onClose, myId }: { onClose: () => void; myId: string }) {
  const [text, setText] = useState('');
  const add = () => {
    const c = decodeCard(text);
    if (!c) { toast('Nie rozpoznano kodu. Wklej całą wiadomość od znajomego.'); return; }
    if (c.id === myId) { toast('To Twój własny kod 🙂'); return; }
    update(s => { s.friends = s.friends.filter(f => f.card.id !== c.id); s.friends.push({ card: c, importedAt: Date.now() }); });
    toast(c.name + ' dołączył do Twojej ligi!');
    onClose();
  };
  return (
    <Sheet onClose={onClose} title="Dodaj znajomego">
      <p className="muted small">Poproś znajomego, żeby w GainForm nacisnął „Wyślij mój kod” i przesłał Ci wiadomość. Wklej ją tutaj. Nowy kod od tej samej osoby zaktualizuje jej wyniki.</p>
      <textarea rows={5} value={text} onChange={e => setText(e.target.value)} placeholder="GAINFORM-LIGA:…" />
      <button className="btn or block big mt12" onClick={add}>Dodaj do ligi</button>
    </Sheet>
  );
}

function WorldRank() {
  const st = useStore(s => s);
  const best = useMemo(() => bests(st), [st]);
  const has = WORLD_LIFTS.some(l => best[l.id]);
  const [data, setData] = useState<WorldRanking | null>(null);
  const [state, setState] = useState<'idle' | 'loading' | 'off'>('idle');
  const load = () => {
    setState('loading');
    fetchWorld(best, st.profile.weight || 75, st.profile.sex, st.profile.age).then(r => { setData(r); setState(r ? 'idle' : 'off'); });
  };
  useEffect(() => { if (has) load(); }, [has]); // eslint-disable-line react-hooks/exhaustive-deps
  useOnRefresh(() => { if (has && state !== 'loading') load(); });
  const pct = (v?: number) => v === undefined ? '–' : Math.round(v) + '%';
  return (
    <>
      <div className="sec-title">Ranking świata</div>
      <div className="card">
        <p className="small muted" style={{ marginTop: 0 }}>Twój szacowany 1RM na tle prawdziwych ludzi o Twojej wadze i płci: osób trenujących na siłowni i ponad 2,5 mln wyników z zawodów trójboju (OpenPowerlifting).</p>
        {!has && <div className="small muted">Zrób przysiad, wyciskanie leżąc lub martwy ciąg, żeby zobaczyć swoje miejsce.</div>}
        {has && state === 'loading' && !data && <div className="small muted">Sprawdzam ranking…</div>}
        {has && state === 'off' && !data && <div className="small muted">Brak połączenia z internetem. Spróbuj później.</div>}
        {data && data.results.map(r => {
          const l = WORLD_LIFTS.find(x => x.id === r.lift)!;
          return (
            <div key={r.lift} className="mt12">
              <div className="between small"><b>{l.name}</b><span>{fmt(r.e1rm)} kg (1RM)</span></div>
              <div className="stats2 mt8">
                <div><b>{pct(r.gym.percentile)}</b><small>lepszy niż na siłowni{r.gym.tier ? ' · ' + r.gym.tier : ''}</small></div>
                <div><b>{pct(r.verified.percentile)}</b><small>lepszy niż zawodnicy{r.verified.sample ? ' · ' + r.verified.sample.toLocaleString('pl-PL') + ' osób' : ''}</small></div>
              </div>
            </div>
          );
        })}
        {has && <button className="btn block mt12" onClick={load} disabled={state === 'loading'}>Odśwież ranking</button>}
        <div className="tiny muted mt8"><a className="or" href={data?.attribution.url || 'https://fitnessvolt.com/strength-standards/'} target="_blank" rel="noreferrer">{data?.attribution.text || 'Powered by FitnessVolt Strength Standards'}</a> · dane: OpenPowerlifting, Symmetric Strength</div>
      </div>
    </>
  );
}

const TIERS: [number, string][] = [[0, 'Brąz'], [800, 'Srebro'], [1800, 'Złoto'], [3200, 'Platyna'], [5000, 'Diament']];
const PLEDGE = ['Wpisuję tylko serie, które naprawdę zrobiłem.', 'Każdy trening robię najlepiej, jak dziś mogę.', 'Szanuję znajomych w lidze i gram fair.'];

function SeasonCard() {
  const st = useStore(s => s);
  const g = computeGame(st);
  const month = todayStr().slice(0, 7);
  const joined = st.settings.pledgeMonth === month;
  const [pledge, setPledge] = useState<boolean[] | null>(null);
  const [themes, setThemes] = useState(false);
  const next = TIERS.find(t => t[0] > g.season.xp);
  const curT = [...TIERS].reverse().find(t => g.season.xp >= t[0])!;
  const pct = next ? (g.season.xp - curT[0]) / (next[0] - curT[0]) * 100 : 100;
  const dim = new Date(Number(month.slice(0, 4)), Number(month.slice(5, 7)), 0).getDate();
  const daily = Array.from({ length: dim }, (_, i) => { const d = month + '-' + String(i + 1).padStart(2, '0'); return g.facts.filter(f => f.workout.date === d).reduce((a, f) => a + workoutXp(f), 0); });
  const ctx = themeCtx(st);
  return (
    <>
      <div className="panel">
        <div className="between"><div><div className="mono tiny or">LIGA SEZONU</div><div className="display h2">{g.season.tier}</div></div><div className="right small muted">zostało {g.season.daysLeft} dni</div></div>
        {!joined ? <>
          <p className="small">Nowy sezon co miesiąc. Liga zależy od XP z treningów w tym miesiącu. Złóż przysięgę gracza, żeby dołączyć.</p>
          <button className="btn or block big" onClick={() => setPledge([false, false, false])}>Dołącz do sezonu</button>
        </> : <>
          <div className="small mt8">{g.season.xp} XP · {g.season.sessions} / {g.season.goal} treningów</div>
          <div style={{ height: 8, background: '#26262a', borderRadius: 4, marginTop: 8 }}><div style={{ height: 8, borderRadius: 4, background: 'var(--or)', width: pct + '%' }} /></div>
          <div className="between tiny muted mt8"><span>{curT[1]}</span><span>{next ? `${next[0] - g.season.xp} XP do ligi ${next[1]}` : 'Najwyższa liga!'}</span></div>
          <div className="tiny muted mt12">XP DZIENNIE W SEZONIE</div>
          <div className="xp-days">{daily.map((v, i) => <i key={i} style={{ height: Math.max(3, Math.min(40, v / 8)) + 'px', background: v ? 'var(--or)' : '#2a2a2e' }} />)}</div>
        </>}
        <div className="tiny muted mt8">Progi: Srebro 800 XP, Złoto 1800, Platyna 3200, Diament 5000.</div>
      </div>
      <button className="card row" style={{ width: '100%', textAlign: 'left' }} onClick={() => setThemes(true)}>
        <span style={{ fontSize: 24 }}>🎨</span><span className="grow"><b>Nagrody: motywy aplikacji</b><br /><span className="tiny muted">{THEMES.filter(t => t.unlocked(ctx)).length} z {THEMES.length} odblokowanych · każda liga daje nowy kolor</span></span><span className="or">›</span>
      </button>
      {pledge && <Sheet title="Przysięga gracza" onClose={() => setPledge(null)}>
        <p className="small muted">Zanim dołączysz do sezonu {g.season.label}:</p>
        {PLEDGE.map((t, i) => <button key={i} className={'opt row mt8' + (pledge[i] ? ' on' : '')} style={{ width: '100%' }} onClick={() => setPledge(pledge.map((x, k) => k === i ? !x : x))}><span style={{ width: 22 }}>{pledge[i] ? '☑' : '☐'}</span><span className="small" style={{ textAlign: 'left' }}>{t}</span></button>)}
        <button className="btn or block big mt12" disabled={!pledge.every(Boolean)} onClick={() => { update(s => { s.settings.pledgeMonth = month; }); haptic('success'); setPledge(null); toast(`Jesteś w sezonie! Startujesz w lidze ${g.season.tier}.`, 3500); }}>{pledge.every(Boolean) ? 'Dołączam' : 'Zaznacz wszystkie 3'}</button>
      </Sheet>}
      {themes && <Sheet title="Motywy aplikacji" onClose={() => setThemes(false)}>
        <p className="small muted">Motyw zmienia kolor akcentu. Odblokowujesz go ligą w sezonie albo poziomem i zostaje na zawsze.</p>
        <div className="theme-grid">{THEMES.map(t => { const ok = t.unlocked(ctx), on = (st.settings.theme || 'classic') === t.id; return (
          <button key={t.id} className={'theme-card' + (on ? ' on' : '') + (ok ? '' : ' locked')} onClick={() => { if (!ok) { toast('🔒 Odblokujesz: ' + t.how); return; } update(s => { s.settings.theme = t.id; }); applyTheme(t.id); }}>
            <div className="sw" style={{ background: `linear-gradient(135deg, ${t.color}, #111)` }} /><b className="small">{ok ? '' : '🔒 '}{t.name}</b><div className="tiny muted">{on ? 'używany' : t.how}</div>
          </button>); })}</div>
      </Sheet>}
    </>
  );
}
