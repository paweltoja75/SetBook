import { useEffect, useMemo, useState } from 'react';
import wordmark from '../assets/wordmark.webp';
import { useStore, update, getPlan, todayStr, getExercise, uid } from '../store';
import { computeGame, dni, weekKey } from '../logic/game';
import { WeekDots, streakHint, LEGEND } from '../ui/StreakWeek';
import Stickman from '../ui/Stickman';
import { missionProgress } from '../logic/missions';
import { checkUpdate, isNewer, APK_URL, type UpdateInfo } from '../logic/update';
import { applyBudget, estimateMinutes, fmtTon, nextDay, recoveryMap } from '../logic/training';
import { startWorkout } from '../logic/ops';
import { Art, Emblem, I, NumInput, Segs, Sheet, toast } from '../ui/common';
import { haptic } from '../native';
import { useOnRefresh } from '../ui/PullRefresh';
import { syncHealth, type Tab } from '../App';
import { ExerciseHistory } from './Progress';
import { DietSection, DietScreen } from './Diet';
import { EXTRAS, EXTRA_CATS } from '../data/extras';
import { MinuteDial, hoursLabel } from '../ui/Dial';
import type { Quest } from '../types';
import { capsules, doseLabel, grams } from '../logic/creatine';
import CreatineDose from '../ui/CreatineDose';
import { MUSCLE_LABEL } from '../data/exercises';
import { IdeaRow, IdeasSheet } from './Ideas';
import { HealthScreen, ReadinessCard } from './Health';

const QUEST_ART: Record<string, [string, string]> = {
  water: ['woda', 'g-blue'], protein: ['bialko', 'g-red'], sleep: ['sen', 'g-purple'], steps: ['kroki', 'g-green'], stretch: ['mobilnosc', 'g-teal'], creatine: ['suplement', 'g-gold']
};
const fmtQ = (v: number, unit: string) => (unit === 'kroków' ? Math.round(v).toLocaleString('pl-PL') : String(Math.round(v * 100) / 100).replace('.', ',')) + ' ' + unit;

export default function Today({ go }: { go: (t: Tab) => void }) {
  const [qTab, setQTab] = useState<'todo' | 'done' | 'skip'>('todo');
  const [extraOpen, setExtraOpen] = useState(false);
  const [dietFull, setDietFull] = useState(false);
  const [healthOpen, setHealthOpen] = useState(false);
  const st = useStore(s => s);
  const g = useMemo(() => computeGame(st), [st]);
  const plan = getPlan(st.activePlanId, st) || st.plans[0];
  const suggested = plan ? nextDay(st, plan) : undefined;
  const home = st.settings.homePlanId && st.settings.homePlanId !== plan?.id ? getPlan(st.settings.homePlanId, st) : undefined;
  const homeNext = home ? nextDay(st, home) : undefined;
  const [pick, setPick] = useState<{ p: string; d: string } | undefined>(undefined);
  const curPlan = (pick && getPlan(pick.p, st)) || plan;
  const day = curPlan?.days.find(d => d.id === pick?.d) || suggested;
  const [minutes, setMinutes] = useState(st.profile.minutes || 75);
  const [quest, setQuest] = useState<Quest | null>(null);
  const [light, setLight] = useState(false);
  const [upd, setUpd] = useState<UpdateInfo | null>(null);
  const [hist, setHist] = useState<string | null>(null);
  const [ideasOpen, setIdeasOpen] = useState(false);
  const [timeOpen, setTimeOpen] = useState(false);
  useEffect(() => {
    const check = () => { if (!document.hidden) checkUpdate().then(setUpd); };
    check();
    document.addEventListener('visibilitychange', check);
    return () => document.removeEventListener('visibilitychange', check);
  }, []);
  useOnRefresh(() => { checkUpdate().then(setUpd); });
  const missions = useMemo(() => missionProgress(st, weekKey(new Date()), g.prsByWorkout), [st, g]);
  const today = todayStr();
  const log = st.questLog[today] || {};
  // Białko liczy się z posiłków w sekcji „Dzisiejsza dieta”, więc nie ma osobnej karty.
  const quests = st.quests.filter(q => q.active && q.id !== 'protein');
  const doneQ = quests.filter(q => (log[q.id] || 0) >= q.target).length;
  const skipped = (q: Quest) => !!log['skip:' + q.id];
  const extrasToday = (st.extras || []).filter(x => x.date === today);
  const qTodo = quests.filter(q => (log[q.id] || 0) < q.target && !skipped(q));
  const qDone = quests.filter(q => (log[q.id] || 0) >= q.target);
  const qSkip = quests.filter(q => skipped(q) && (log[q.id] || 0) < q.target);
  const shownQ = qTab === 'todo' ? qTodo : qTab === 'done' ? qDone : qSkip;
  const exs = (day ? applyBudget(day.exercises, light ? 60 : minutes) : []).map(e => light ? { ...e, sets: Math.max(2, e.sets - 1) } : e);
  const doneTodayW = st.workouts.filter(w => w.date === today && w.finishedAt);
  const trainedToday = doneTodayW.length > 0;
  const thisDayDone = !!day && doneTodayW.some(w => w.planId === curPlan?.id && w.dayId === day.id);
  const rec = useMemo(() => recoveryMap(st), [st]);
  const tired = day ? Array.from(new Set(exs.map(e => getExercise(e.exerciseId, st).muscle))).filter(m => rec[m] < 60) : [];
  const hello = (() => { const h = new Date().getHours(); return h < 5 ? 'Dobranoc' : h < 12 ? 'Dzień dobry' : h < 18 ? 'Cześć' : 'Dobry wieczór'; })();

  const setQ = (q: Quest, v: number) => {
    const before = (log[q.id] || 0) >= q.target;
    update(s => { (s.questLog[today] ||= {})[q.id] = Math.max(0, Math.round(v * 100) / 100); });
    if (!before && v >= q.target) { haptic('success'); toast(`${q.icon} Zadanie zaliczone!`); }
  };

  const skipQ = (q: Quest, sk: boolean) => {
    update(s => { const l = (s.questLog[today] ||= {}); if (sk) l['skip:' + q.id] = 1; else delete l['skip:' + q.id]; });
    setQuest(null); toast(sk ? 'Pominięte na dziś' : 'Przywrócone');
  };

  return (
    <>
      <h1 className="wordmark"><img src={wordmark} width={1000} height={232} alt="GainForm" /></h1>
      <div className="topbar">
        <button className="chip or" onClick={() => go('badges')} aria-label="Seria dni">🔥 {g.streak.current} {dni(g.streak.current)}</button>
        <button className="chip" onClick={() => go('progress')} aria-label="Poziom i statystyki">⚡ LV {g.level}</button>
        <button className="chip" onClick={() => go('badges')} aria-label="Zamrożenia serii">❄️ {g.streak.freezes}</button>
        <button className="iconbtn ml-auto" onClick={() => go('profile')} aria-label="Profil">{I.user}</button>
      </div>

      <div className="hero clickable" onClick={() => go('progress')}>
        <Emblem level={g.level} />
        <div className="mono tiny muted">{hello}</div>
        <div className="hero-name display">{st.profile.name || 'Zawodnik'}</div>
        <div className="hero-lv display"><b>LV</b><span>{g.level}</span></div>
        <Segs value={g.xpInLevel} max={g.xpNeed} className="half" />
        <div className="tiny muted mt8">{g.xpInLevel} / {g.xpNeed} XP do poziomu {g.level + 1}</div>
        <div className="career">Kariera: {g.sessions} treningów · {fmtTon(g.totalTonnage)} · {g.prs} rekordów</div>
        <div className="hero-stats">{g.attrs.map(a => <span key={a.key}>{a.key}<b>{a.value}</b></span>)}</div>
      </div>

      {isNewer(upd) && <div className="arc" style={{ borderColor: 'var(--or)' }} onClick={() => window.open(APK_URL, '_blank')}>
        <span style={{ fontSize: 22 }}>⬇️</span>
        <div className="grow"><div className="t">NOWA WERSJA GAINFORM</div><div className="s">Wersja {upd!.version || 'nowa'} (build {upd!.build}) jest gotowa. Dotknij, aby pobrać i zainstalować na obecną wersję. Dane zostają. Co nowego: Profil → Co nowego.</div></div>
      </div>}

      <div className="arc" onClick={() => go('badges')}>
        <span style={{ fontSize: 22 }}>{g.cls.icon}</span>
        <div className="grow"><div className="t">SEZON: {g.season.label.toUpperCase()}</div><div className="s">{g.cls.name} · liga {g.season.tier} · {g.season.sessions}/{g.season.goal} treningów · zostało {g.season.daysLeft} dni</div></div>
        {I.next}
      </div>

      <ReadinessCard onOpen={() => setHealthOpen(true)} onLight={() => { setLight(true); toast('Słabszy dzień: same obowiązkowe ćwiczenia, o serię mniej'); }} />

      <div className="sec-title">Trening na dziś</div>
      {plan && day ? (
        <>
          <div className="pills mb8">
            {plan.days.map(d => <button key={d.id} className={'pill' + (curPlan?.id === plan.id && d.id === day.id ? ' on' : '')} onClick={() => setPick({ p: plan.id, d: d.id })}>{d.name}{d.id === suggested?.id ? ' ★' : ''}</button>)}
            {home && home.days.map(d => <button key={'h' + d.id} className={'pill' + (curPlan?.id === home.id && d.id === day.id ? ' on' : '')} onClick={() => setPick({ p: home.id, d: d.id })}>🏠 {d.name}{d.id === homeNext?.id ? ' ★' : ''}</button>)}
            {!home && <button className="pill" onClick={() => go('plans')}>+ 🏠 Plan domowy</button>}
          </div>
          {trainedToday && !thisDayDone && <div className="small mb8" style={{ color: 'var(--green)' }}>✓ Dziś zrobione: {doneTodayW.map(w => w.name).join(', ')}. Poniżej następny trening.</div>}
          <div className={'task big ' + (thisDayDone ? 'done' : '')} onClick={() => { if (!st.activeWorkoutId) { startWorkout(curPlan!.id, day, minutes, light); haptic('medium'); } }}>
            <div className="bg g-orange" /><div className="art stk-art">{exs[0] && <Stickman ex={getExercise(exs[0].exerciseId, st)} size={120} thick />}</div><div className="shade" />
            <span className="tag or">{thisDayDone ? 'ZROBIONE ✓' : trainedToday ? 'NASTĘPNY ▶' : 'START ▶'}</span>
            <div className="body">
              <div className="mono tiny" style={{ color: '#ffd2b0' }}>{curPlan?.name}</div>
              <h3>{day.name}</h3>
              <div className="meta"><span>🏋️ {exs.length} ćwiczeń</span><span>⏱ ~{estimateMinutes(exs)} min</span><span>📈 {exs.filter(e => e.priority === 'req').length} obowiązkowe</span></div>
            </div>
          </div>
          <div className="row mb8">
            <button className="pill on" onClick={() => setTimeOpen(true)} aria-label="Czas treningu">⏱ Czas treningu: {light ? 60 : minutes} min ({hoursLabel(light ? 60 : minutes)}) ▾</button>
            <button className={'pill' + (light ? ' on' : '')} onClick={() => setLight(!light)} title="Tylko obowiązkowe ćwiczenia, o serię mniej">😮‍💨 Słabszy dzień</button>
            <button className="pill" onClick={() => { if (!st.activeWorkoutId) startWorkout(undefined, undefined, minutes); }}>+ Wolny</button>
          </div>
          <div className="card tight">
            {exs.map((e, i) => <div key={i} className="between small tap-row" style={{ padding: '6px 0' }} onClick={() => setHist(e.exerciseId)}><span>{getExercise(e.exerciseId, st).name}{e.priority === 'opt' && <span className="badge-mini">opc.</span>}</span><span className="muted">{e.sets}×{e.repMin === e.repMax ? e.repMin : e.repMin + '–' + e.repMax}</span></div>)}
            {tired.length > 0 && <div className="small mt8" style={{ color: 'var(--warm)' }}>⚠️ Jeszcze się regeneruje: {tired.map(m => MUSCLE_LABEL[m]).join(', ')}. Możesz zrobić lżej albo wybrać inny dzień.</div>}
          </div>
        </>
      ) : <button className="btn block" onClick={() => go('plans')}>Wybierz plan treningowy</button>}
      <IdeaRow onOpen={() => setIdeasOpen(true)} />

      <div className="seg"><span className="sec-title" style={{ margin: 0 }}>Misje tygodnia</span><span className="chip ml-auto">{missions.filter(m => m.done).length}/{missions.length}</span></div>
      {missions.map(m => (
        <div key={m.id} className={'li' + (m.done ? ' done' : '')} style={m.done ? { borderColor: 'var(--green)' } : undefined} onClick={() => toast(m.done ? `Misja zaliczona: +${m.xp} XP do poziomu.` : `Liczą się wszystkie treningi od poniedziałku do niedzieli. Zostało ${m.unit === 't' ? ((m.goal - m.cur) / 1000).toLocaleString('pl-PL', { maximumFractionDigits: 1 }) + ' t' : (m.goal - m.cur) + ' ' + m.unit}.`)}>
          <div className="ico" style={{ background: m.done ? '#123d25' : 'var(--or-dim)' }}>{m.done ? '✓' : m.icon}</div>
          <div className="grow"><div className="t">{m.title}</div>
            <div className="row" style={{ marginTop: 5 }}><div className="grow" style={{ height: 6, background: 'var(--track)', borderRadius: 3, overflow: 'hidden' }}><div style={{ width: Math.min(100, m.cur / m.goal * 100) + '%', height: '100%', background: m.done ? 'var(--green)' : 'var(--or)' }} /></div><span className="tiny muted">{m.unit === 't' ? `${(Math.min(m.cur, m.goal) / 1000).toLocaleString('pl-PL', { maximumFractionDigits: 1 })} / ${(m.goal / 1000).toLocaleString('pl-PL')} t` : `${Math.min(m.cur, m.goal).toLocaleString('pl-PL')} / ${m.goal.toLocaleString('pl-PL')}`}</span></div>
          </div>
          <b className={m.done ? 'green' : 'or'} style={{ fontSize: 12 }}>+{m.xp} XP</b>
        </div>
      ))}
      <div className="tiny muted mb8">Nowe misje w każdy poniedziałek.</div>

      <div className="seg">
        <span className="sec-title" style={{ margin: 0 }}>Zadania dnia</span>
        <span className="chip ml-auto">{doneQ}/{quests.length}</span>
        {st.health.connected && <button className="chip" onClick={() => syncHealth(false)}>⌚ Synchronizuj</button>}
      </div>
      <div className="seg" style={{ marginTop: 0 }}>
        <button className={qTab === 'todo' ? 'on' : ''} onClick={() => setQTab('todo')}>Do zrobienia<sup>{qTodo.length}</sup></button>
        <button className={qTab === 'done' ? 'on' : ''} onClick={() => setQTab('done')}>Zrobione<sup>{qDone.length + extrasToday.length}</sup></button>
        <button className={qTab === 'skip' ? 'on' : ''} onClick={() => setQTab('skip')}>Pominięte<sup>{qSkip.length}</sup></button>
        <button className="ml-auto" onClick={() => setExtraOpen(true)} aria-label="Dodaj dodatkowe zadanie">＋</button>
      </div>
      {qTab === 'todo' && !qTodo.length && <div className="card tight center small muted">Wszystko na dziś zrobione albo pominięte. 💪</div>}
      {qTab === 'done' && !qDone.length && !extrasToday.length && <div className="card tight center small muted">Jeszcze nic. Zrób pierwsze zadanie, a pojawi się tutaj.</div>}
      {qTab === 'skip' && !qSkip.length && <div className="card tight center small muted">Nic nie pominięte.</div>}
      {qTab === 'done' && extrasToday.map(x => (
        <div key={x.id} className="li mb8"><div className="ico" style={{ background: '#13301d', fontSize: 20 }}>{x.icon}</div><div className="grow"><div className="t">{x.title}</div><div className="s">dodatkowe · {new Date(x.at).toTimeString().slice(0, 5)}</div></div>
          <button className="chip" onClick={() => update(s => { s.extras = (s.extras || []).filter(e => e.id !== x.id); })} aria-label="Cofnij">↺</button></div>
      ))}
      {shownQ.map(q => {
        const v = log[q.id] || 0, done = v >= q.target;
        const [art, grad] = QUEST_ART[q.id] || ['sztanga', 'g-gray'];
        return (
          <div key={q.id} className={'task' + (done ? ' done' : '')} onClick={() => setQuest(q)}>
            <div className={'bg ' + grad} /><div className="art"><Art k={art} /></div><div className="shade" />
            <div className="body"><h3>{q.title}</h3><div className="meta"><span>{q.id === 'creatine' ? (done ? 'Wzięte ' : v > 0 ? grams(v * st.settings.creatineG) + ' / ' : '') + doseLabel(st.settings) : fmtQ(v, q.unit) + ' / ' + fmtQ(q.target, q.unit)}</span>{(q.id === 'steps' && st.health.today?.steps !== undefined || q.id === 'sleep' && st.health.today?.sleepH !== undefined) && <span>⌚ z zegarka</span>}</div></div>
            {q.id === 'steps'
              ? <button className={'check' + (done ? ' done' : '')} onClick={e => { e.stopPropagation(); if (st.health.connected) syncHealth(false); else go('profile'); }} aria-label="Pobierz kroki z zegarka">{done ? '✓' : '⌚'}</button>
              : q.id === 'sleep' && st.health.connected
              ? <button className={'check' + (done ? ' done' : '')} onClick={e => { e.stopPropagation(); syncHealth(false); }} aria-label="Pobierz sen z zegarka">{done ? '✓' : '⌚'}</button>
              : <button className={'check' + (done ? ' done' : '')} onClick={e => { e.stopPropagation(); setQ(q, done ? 0 : q.id === 'sleep' ? Math.max(v, q.target) : v + q.step >= q.target ? q.target : v + q.step); }} aria-label="Dodaj">{done ? '✓' : '+'}</button>}
            <div className="bar" style={{ width: Math.min(100, v / q.target * 100) + '%' }} />
          </div>
        );
      })}
      {!st.health.connected && <div className="card tight small muted" onClick={() => go('profile')}>⌚ Połącz Health Connect w Profilu, żeby kroki, sen i waga z zegarka wpisywały się same.</div>}

      <DietSection compact onFull={() => setDietFull(true)} />
      {dietFull && <DietScreen onClose={() => setDietFull(false)} />}
      {healthOpen && <HealthScreen onClose={() => setHealthOpen(false)} />}
      {st.health.today?.activeKcal !== undefined && <div className="small muted mb8 clickable" onClick={() => setHealthOpen(true)}>🔥 Spalone dziś wg zegarka: {st.health.today.activeKcal} kcal{st.health.today.totalKcal ? ` aktywnie · ${st.health.today.totalKcal} kcal łącznie` : ''} ›</div>}

      <div className="sec-title">Ten tydzień</div>
      <div className="card clickable" onClick={() => go('badges')}>
        <div className="between"><b>{g.streak.thisWeek} / {g.streak.target} treningów</b><span className="muted small">🔥 {g.streak.current} {dni(g.streak.current)} · rekord {g.streak.best}</span></div>
        <WeekDots s={g.streak} />
        <div className="small mt8">{streakHint(g.streak)}</div>
        <div className="tiny muted mt8">{LEGEND}</div>
      </div>

      {hist && <ExerciseHistory id={hist} onClose={() => setHist(null)} />}
      {ideasOpen && <IdeasSheet onClose={() => setIdeasOpen(false)} />}
      {timeOpen && day && <TimeSheet day={day} value={minutes} onClose={() => setTimeOpen(false)} onSave={m => { setMinutes(m); setLight(false); update(x => { x.profile.minutes = m; }); setTimeOpen(false); }} />}

      {quest && (quest.id === 'steps'
        ? <StepsSheet q={st.quests.find(x => x.id === 'steps') || quest} value={log.steps || 0} connected={st.health.connected} onClose={() => setQuest(null)} onConnect={() => { setQuest(null); go('profile'); }} />
        : quest.id === 'creatine'
        ? <CreatineSheet done={(log.creatine || 0) >= 1} onDone={v => { setQ(quest, v ? 1 : 0); setQuest(null); }} skipped={skipped(quest)} onSkip={sk => skipQ(quest, sk)} onClose={() => setQuest(null)} />
        : <QuestSheet q={quest} value={log[quest.id] || 0} onSet={v => setQ(quest, v)} onClose={() => setQuest(null)} skipped={skipped(quest)} onSkip={sk => skipQ(quest, sk)} />)}
      {extraOpen && <ExtraSheet onClose={() => setExtraOpen(false)} onPlan={() => { setExtraOpen(false); go('profile'); }} />}
    </>
  );
}

function TimeSheet({ day, value, onClose, onSave }: { day: { exercises: Parameters<typeof applyBudget>[0] }; value: number; onClose: () => void; onSave: (m: number) => void }) {
  const [m, setM] = useState(value);
  const e = applyBudget(day.exercises, m);
  const opt = e.filter(x => x.priority === 'opt').length;
  return (
    <Sheet onClose={onClose} title="⏱ Czas treningu">
      <p className="small muted">Ile masz dziś czasu? Obowiązkowe ćwiczenia zostają zawsze, opcjonalne dochodzą, gdy masz więcej czasu.</p>
      <MinuteDial value={m} onChange={setM} min={15} max={300} />
      <div className="card tight small center mt8">{e.length} ćwiczeń · ~{estimateMinutes(e)} min · {opt ? `obowiązkowe + ${opt} opcjonalne` : 'tylko obowiązkowe'}</div>
      <button className="btn or block big mt12" onClick={() => onSave(m)}>Ustaw {m} min</button>
    </Sheet>
  );
}

function ExtraSheet({ onClose, onPlan }: { onClose: () => void; onPlan: () => void }) {
  const [cat, setCat] = useState<string>('all');
  const [q, setQ] = useState('');
  const [custom, setCustom] = useState('');
  const today = todayStr();
  const doneIds = new Set((useStore(s => s.extras) || []).filter(x => x.date === today).map(x => x.title));
  const add = (title: string, icon: string, c: string) => { update(s => { (s.extras ||= []).push({ id: uid(), date: today, at: Date.now(), title, icon, cat: c }); }); haptic('success'); toast(icon + ' ' + title + ': zrobione'); onClose(); };
  const list = EXTRAS.filter(x => (cat === 'all' || x.cat === cat) && x.title.toLowerCase().includes(q.toLowerCase()));
  return (
    <Sheet onClose={onClose} title="Dodaj zadanie jako zrobione">
      <button className="card tight row small" style={{ width: '100%', borderColor: 'var(--or-line)' }} onClick={onPlan}><span>✎</span><span className="grow" style={{ textAlign: 'left' }}>Chcesz zmienić stałe zadania dnia? Zrób to w Profilu.</span><span>›</span></button>
      <input className="mt8" placeholder="Szukaj zadania" value={q} onChange={e => setQ(e.target.value)} />
      <div className="pills mt8">{EXTRA_CATS.map(([k, l]) => <button key={k} className={'pill' + (cat === k ? ' on' : '')} onClick={() => setCat(k)}>{l}</button>)}</div>
      <div className="row mt8"><input placeholder="Własne zadanie, np. Basen z dzieckiem" value={custom} onChange={e => setCustom(e.target.value)} /><button className="btn or" disabled={!custom.trim()} onClick={() => add(custom.trim(), '⭐', 'wlasne')}>＋</button></div>
      <div className="opt-grid mt8">
        {list.map(x => <button key={x.id} className={'opt row' + (doneIds.has(x.title) ? ' on' : '')} onClick={() => add(x.title, x.icon, x.cat)}><span style={{ fontSize: 20 }}>{x.icon}</span><span className="small" style={{ textAlign: 'left' }}>{x.title}</span></button>)}
      </div>
    </Sheet>
  );
}

function QuestSheet({ q, value, onSet, onClose, skipped, onSkip }: { q: Quest; value: number; onSet: (v: number) => void; onClose: () => void; skipped: boolean; onSkip: (skip: boolean) => void }) {
  const quick = q.id === 'water' ? [0.25, 0.5, 1] : q.id === 'protein' ? [20, 30, 50] : q.id === 'steps' ? [1000, 2000, 5000] : [q.step, q.step * 2];
  return (
    <Sheet onClose={onClose} title={q.icon + ' ' + q.title}>
      <div className="center display" style={{ fontSize: 40 }}>{fmtQ(value, q.unit)}</div>
      <div className="center muted small">cel: {fmtQ(q.target, q.unit)}</div>
      <div className="row mt16 wrap" style={{ justifyContent: 'center' }}>
        {quick.map(n => <button key={n} className="btn" onClick={() => onSet(value + n)}>+{fmtQ(n, q.unit)}</button>)}
        <button className="btn ghost" onClick={() => onSet(Math.max(0, value - q.step))}>−{fmtQ(q.step, q.unit)}</button>
      </div>
      <label className="f">Wpisz dokładnie</label>
      <NumInput value={value || undefined} onChange={v => onSet(v || 0)} placeholder="0" />
      <button className="btn or block mt12" onClick={() => { onSet(Math.max(value, q.target)); onClose(); }}>Zalicz zadanie</button>
      {value < q.target && <button className="btn ghost block mt8 muted" onClick={() => onSkip(!skipped)}>{skipped ? '↺ Przywróć do zrobienia' : '⤼ Pomiń na dziś'}</button>}
    </Sheet>
  );
}

/** Kreatyna: jedna porcja dziennie, zawsze w gramach. */
function CreatineSheet({ done, onDone, skipped, onSkip, onClose }: { done: boolean; onDone: (v: boolean) => void; skipped: boolean; onSkip: (skip: boolean) => void; onClose: () => void }) {
  const s = useStore(x => x.settings);
  return (
    <Sheet onClose={onClose} title="💊 Kreatyna">
      <div className="center display" style={{ fontSize: 40 }}>{grams(s.creatineG)}</div>
      <div className="center muted small">{s.creatineCaps ? capsules(s.creatineCaps) + ' · ' : ''}{done ? 'dziś już wzięta' : 'dzisiejsza porcja'}</div>
      <button className={'btn block mt16' + (done ? ' ghost' : ' or')} onClick={() => onDone(!done)}>{done ? '↺ Cofnij' : '✓ Wzięta'}</button>
      {!done && <button className="btn ghost block mt8 muted" onClick={() => onSkip(!skipped)}>{skipped ? '↺ Przywróć do zrobienia' : '⤼ Pomiń na dziś'}</button>}
      <label className="f">Twoja dzienna porcja</label>
      <CreatineDose />
    </Sheet>
  );
}

/** Kroki tylko z zegarka (Health Connect). Ręcznie da się zmienić wyłącznie cel, nie wynik. */
function StepsSheet({ q, value, connected, onClose, onConnect }: { q: Quest; value: number; connected: boolean; onClose: () => void; onConnect: () => void }) {
  const setTarget = (n: number) => update(s => { const x = s.quests.find(y => y.id === 'steps'); if (x) x.target = Math.min(50000, Math.max(1000, Math.round(n / 500) * 500)); });
  return (
    <Sheet onClose={onClose} title="👣 Kroki">
      <div className="center display" style={{ fontSize: 40 }}>{Math.round(value).toLocaleString('pl-PL')}</div>
      <div className="center muted small">z {q.target.toLocaleString('pl-PL')} kroków · {connected ? 'dane z zegarka' : 'brak połączenia z zegarkiem'}</div>
      <p className="small muted mt12">Kroków nie da się wpisać ręcznie. Liczy się tylko to, co zmierzy zegarek albo telefon przez Health Connect, żeby wynik był prawdziwy i motywował do ruszania się.</p>
      {connected
        ? <button className="btn or block mt8" onClick={() => syncHealth(false)}>⌚ Pobierz kroki z zegarka</button>
        : <button className="btn or block mt8" onClick={onConnect}>⌚ Połącz Health Connect</button>}
      <label className="f">Cel dzienny (kroki)</label>
      <div className="row">
        <button className="btn" onClick={() => setTarget(q.target - 1000)}>−1000</button>
        <div className="grow center display" style={{ fontSize: 22 }}>{q.target.toLocaleString('pl-PL')}</div>
        <button className="btn" onClick={() => setTarget(q.target + 1000)}>+1000</button>
      </div>
    </Sheet>
  );
}
