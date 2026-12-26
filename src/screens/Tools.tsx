import { useEffect, useRef, useState } from 'react';
import { useStore, update, todayStr, uid, getState } from '../store';
import type { Tab } from '../App';
import { dayTotals } from '../logic/food';
import { dailyTargets } from '../logic/nutrition';
import { SESSIONS, BREATHS, sessionSec, lineSec, PROMPTS, MOODS, type MindSession, type BreathPattern } from '../data/mind';
import { speak, stopSpeaking, polishVoices, type Voice } from '../logic/tts';
import { AMBIENTS, startAmbient, stopAmbient, bell, type Ambient } from '../logic/ambient';
import { listenOnce } from '../logic/voice';
import { haptic, notifyAt, cancelNotifications, N_FOCUS } from '../native';
import { Sheet, toast, Stepper, Full } from '../ui/common';
import type { ToolKind, JournalEntry, ExpertTip } from '../types';
import { DietScreen } from './Diet';
import { ExpertBubble, ExpertInbox, ExpertSection, RoutinePlayer, TipCard } from './Experts';
import { pendingTips, savedTips, TOOL_INFO, tipBreath, tipSession, useExperts } from '../logic/experts';

const WD = ['Nd', 'Pn', 'Wt', 'Śr', 'Cz', 'Pt', 'Sb'];
function when(at: number) {
  const d = new Date(at), t = todayStr(), y = todayStr(new Date(Date.now() - 864e5)), ds = todayStr(d);
  return ds === t ? 'dziś' : ds === y ? 'wczoraj' : WD[d.getDay()] + ' ' + d.getDate() + '.' + (d.getMonth() + 1);
}

/** Zapisuje sesję. Oddech i medytacja wpisują minuty do zadania dnia „Wycisz głowę”. */
export function logTool(tool: ToolKind, min: number, name: string, extra?: { breaths?: number }): string {
  const d = todayStr(), id = uid();
  update(s => {
    (s.tools ||= []).push({ id, tool, at: Date.now(), date: d, min, name, ...extra });
    if (tool === 'breath' || tool === 'meditate') { const l = (s.questLog[d] ||= {}); l.calm = (l.calm || 0) + min; }
    if (tool === 'stretch') { const l = (s.questLog[d] ||= {}); l.stretch = (l.stretch || 0) + min; }
  });
  return id;
}

/** Statystyki narzędzia: liczba sesji, minuty, seria dni z rzędu. */
function toolStats(list: { tool: ToolKind; date: string; min: number }[], k: ToolKind) {
  const own = list.filter(t => t.tool === k);
  const days = new Set(own.map(t => t.date));
  let streak = 0; const d = new Date();
  if (!days.has(todayStr(d))) d.setDate(d.getDate() - 1);
  while (days.has(todayStr(d))) { streak++; d.setDate(d.getDate() - 1); }
  return { sessions: own.length, minutes: own.reduce((a, t) => a + t.min, 0), streak };
}

const TOOL_NAME: Record<ToolKind, string> = { meditate: 'Medytacja', breath: 'Oddech', focus: 'Skupienie', stretch: 'Rozciąganie' };

/** Ekran po sesji: statystyki, nastrój po sesji, jeszcze raz albo gotowe. */
function SessionDone({ tool, sessionId, line, breaths, onAgain, onClose }: { tool: ToolKind; sessionId?: string; line: string; breaths?: number; onAgain: () => void; onClose: () => void }) {
  const tools = useStore(s => s.tools || []);
  const stretchQuest = useStore(s => !!s.quests.find(q => q.id === 'stretch')?.active);
  const cur = tools.find(t => t.id === sessionId);
  const st = toolStats(tools, tool);
  const setMood = (m: number) => { if (sessionId) update(s => { const t = (s.tools || []).find(x => x.id === sessionId); if (t) t.mood = m; }); haptic('light'); };
  return (
    <div className="full med">
      <div className="full-body" style={{ textAlign: 'center', paddingTop: 50 }}>
        <div className="display" style={{ fontSize: 34 }}>Sesja zakończona</div>
        <p className="muted small">{line}</p>
        <div className="stats2 mt16" style={{ gridTemplateColumns: '1fr 1fr 1fr', gap: 8 }}>
          {breaths !== undefined ? <div className="card tight"><div className="display" style={{ fontSize: 22 }}>{breaths}</div><div className="tiny muted">ODDECHÓW</div></div>
            : <div className="card tight"><div className="display" style={{ fontSize: 22 }}>{st.sessions}</div><div className="tiny muted">SESJI RAZEM</div></div>}
          <div className="card tight"><div className="display" style={{ fontSize: 22 }}>{cur?.min ?? 0}</div><div className="tiny muted">MINUT</div></div>
          <div className="card tight"><div className="display" style={{ fontSize: 22 }}>{st.streak}</div><div className="tiny muted">DNI Z RZĘDU</div></div>
        </div>
        {sessionId && <div className="card mt12"><div className="tiny muted" style={{ letterSpacing: 1.5 }}>JAK SIĘ TERAZ CZUJESZ?</div>
          <div className="between mt8">{MOODS.map(([v, e, l]) => <button key={v} className={'mood' + (cur?.mood === v ? ' on' : '')} onClick={() => setMood(v)}><span style={{ fontSize: 24 }}>{e}</span><span className="tiny">{l}</span></button>)}</div></div>}
        {tool !== 'focus' && sessionId && (tool !== 'stretch' || stretchQuest) && <div className="tiny muted mt8">✓ Wpisane do zadania dnia „{tool === 'stretch' ? 'Rozciąganie / mobilność' : 'Wycisz głowę'}”</div>}
        <button className="btn block mt16" onClick={onAgain}>Zrób jeszcze raz</button>
        <button className="btn or big block mt8" onClick={onClose}>Gotowe</button>
      </div>
    </div>
  );
}

function HistorySheet({ tool, onClose }: { tool: ToolKind; onClose: () => void }) {
  const tools = useStore(s => s.tools || []);
  const st = toolStats(tools, tool);
  const list = tools.filter(t => t.tool === tool).sort((a, b) => b.at - a.at).slice(0, 30);
  return (
    <Sheet title={'Historia: ' + TOOL_NAME[tool]} onClose={onClose}>
      <div className="stats2" style={{ gridTemplateColumns: '1fr 1fr 1fr', gap: 8 }}>
        <div className="card tight"><div className="display" style={{ fontSize: 20 }}>{st.sessions}</div><div className="tiny muted">SESJI</div></div>
        <div className="card tight"><div className="display" style={{ fontSize: 20 }}>{st.minutes}</div><div className="tiny muted">MINUT RAZEM</div></div>
        <div className="card tight"><div className="display" style={{ fontSize: 20 }}>{st.streak}</div><div className="tiny muted">DNI Z RZĘDU</div></div>
      </div>
      <div className="sec-title">Ostatnie</div>
      {!list.length && <div className="small muted">Jeszcze nic. Pierwsza sesja pojawi się tutaj.</div>}
      {list.map(t => <div key={t.id} className="li mt8"><div className="grow"><div className="t">{t.name}</div><div className="s">{when(t.at)} · {new Date(t.at).toTimeString().slice(0, 5)} · {t.min} min{t.breaths ? ' · ' + t.breaths + ' oddechów' : ''}</div></div>{t.mood && <span style={{ fontSize: 20 }}>{MOODS.find(m => m[0] === t.mood)?.[1]}</span>}</div>)}
    </Sheet>
  );
}

function HistBtn({ onClick }: { onClick: () => void }) { return <button className="chip" style={{ marginLeft: 'auto' }} onClick={onClick}>🕘 Historia</button>; }

type Open = null | 'meditate' | 'breath' | 'focus' | 'journal' | 'diet' | 'stretch' | 'strength' | 'recovery';

export default function Tools({ go }: { go: (t: Tab) => void }) {
  const st = useStore(s => s);
  const [open, setOpen] = useState<Open>(null);
  const [rec, setRec] = useState<MindSession | null>(null);
  const [inbox, setInbox] = useState(false);
  useExperts();
  const saved = (k: 'stretch' | 'strength' | 'recovery') => { const n = savedTips(st, k).length, p = pendingTips(st, k).length; return n ? 'Twoje techniki: ' + n : p ? 'Nowe propozycje: ' + p : 'Z filmów specjalistów'; };
  const tools = st.tools || [];
  const last = (k: ToolKind) => tools.filter(t => t.tool === k).sort((a, b) => b.at - a.at)[0];
  const today = todayStr();
  const minToday = (k: ToolKind) => tools.filter(t => t.tool === k && t.date === today).reduce((a, t) => a + t.min, 0);
  const tot = dayTotals(st.meals || [], today), kcal = dailyTargets(st.profile, st.settings).kcal;
  const lastW = [...st.workouts].filter(w => w.finishedAt).sort((a, b) => (b.finishedAt || 0) - (a.finishedAt || 0))[0];
  const lastJ = [...(st.journal || [])].sort((a, b) => b.at - a.at)[0];
  const trainedToday = st.workouts.some(w => w.date === today && w.finishedAt);
  const hour = new Date().getHours();
  const pick = trainedToday ? SESSIONS.find(s => s.id === 'post')! : hour >= 21 || hour < 5 ? SESSIONS.find(s => s.id === 'sleep')! : SESSIONS.find(s => s.id === 'pre')!;
  const why = trainedToday ? 'Po dzisiejszym treningu' : hour >= 21 || hour < 5 ? 'Na wieczór' : 'Przed treningiem';
  const calm = st.quests.find(q => q.id === 'calm');

  const tiles: { k: string; icon: string; grad: string; title: string; sub: string; on: () => void }[] = [
    { k: 'meditate', icon: '🧘', grad: '#5b3fd1,#a46bff', title: 'Medytacja z głosem', sub: last('meditate') ? 'Ostatnio ' + when(last('meditate')!.at) + ' · ' + last('meditate')!.min + ' min' : '4 sesje po polsku', on: () => setOpen('meditate') },
    { k: 'breath', icon: '🌬️', grad: '#1e7bd6,#5fc8ff', title: 'Oddech', sub: last('breath') ? 'Ostatnio ' + when(last('breath')!.at) + ' · ' + last('breath')!.min + ' min' : '5 technik', on: () => setOpen('breath') },
    { k: 'workout', icon: '🏋️', grad: '#ff6a1a,#ffb347', title: 'Trening', sub: lastW ? 'Ostatni ' + when(lastW.finishedAt || Date.now()) : 'Zacznij pierwszy', on: () => go('today') },
    { k: 'focus', icon: '⏱️', grad: '#d63a3a,#ff7a6b', title: 'Skupienie', sub: minToday('focus') ? minToday('focus') + ' min dziś' : 'Timer pracy i nauki', on: () => setOpen('focus') },
    { k: 'diet', icon: '🍽️', grad: '#2f9a4a,#8fd16a', title: 'Dieta', sub: Math.round(tot.kcal) + ' / ' + kcal + ' kcal', on: () => setOpen('diet') },
    { k: 'journal', icon: '📓', grad: '#8a5a2b,#e0a96d', title: 'Dziennik', sub: lastJ ? 'Ostatnio ' + when(lastJ.at) : 'Pytanie dnia i nastrój', on: () => setOpen('journal') },
    { k: 'stretch', icon: '🤸', grad: '#0f8a7e,#5fe0c8', title: 'Rozciąganie', sub: last('stretch') ? 'Ostatnio ' + when(last('stretch')!.at) + ' · ' + last('stretch')!.min + ' min' : saved('stretch'), on: () => setOpen('stretch') },
    { k: 'strength', icon: '💪', grad: '#a8741a,#f2c65a', title: 'Technika siłowa', sub: saved('strength'), on: () => setOpen('strength') },
    { k: 'recovery', icon: '🌙', grad: '#26408f,#7f9bff', title: 'Sen i regeneracja', sub: saved('recovery'), on: () => setOpen('recovery') }
  ];

  return (
    <div>
      <div className="between"><div className="display" style={{ fontSize: 30, marginTop: 8 }}>Narzędzia</div><ExpertBubble onClick={() => setInbox(true)} /></div>
      <div className="muted small">Małe pomocniki do treningu, regeneracji i głowy.</div>

      <button className="card tool-rec mt12" onClick={() => setRec(pick)}>
        <span className="chip or">● {why}</span>
        <div className="row mt8"><div className="tool-ic" style={{ background: 'linear-gradient(135deg,#5b3fd1,#a46bff)' }}>{pick.icon}</div>
          <div className="grow" style={{ textAlign: 'left' }}><div className="display" style={{ fontSize: 18 }}>{pick.title}</div><div className="muted small">{pick.sub} · {Math.round(sessionSec(pick) / 60)} min</div></div>
          <span className="btn or">Start ›</span></div>
      </button>

      <div className="sec-title">Wszystkie narzędzia</div>
      <div className="tools-grid">
        {tiles.map(t => (
          <button key={t.k} className="tool-tile" onClick={t.on}>
            <div className="tool-ic" style={{ background: `linear-gradient(135deg,${t.grad})` }}>{t.icon}</div>
            <div className="display" style={{ fontSize: 16, marginTop: 10 }}>{t.title}</div>
            <div className="between tiny muted mt8" style={{ borderTop: '1px dashed var(--line2)', paddingTop: 7 }}><span>{t.sub}</span><span>›</span></div>
          </button>
        ))}
      </div>
      <div className="card tight mt12 small muted">ℹ️ Oddech i medytacja same wpisują minuty do zadania dnia „{calm?.title || 'Wycisz głowę'}”{calm && !calm.active ? ' (włącz je w Profilu)' : ''}.</div>

      {inbox && <ExpertInbox onClose={() => setInbox(false)} />}
      {open === 'stretch' && <TechniqueScreen tool="stretch" onClose={() => setOpen(null)} />}
      {open === 'strength' && <TechniqueScreen tool="strength" onClose={() => setOpen(null)} />}
      {open === 'recovery' && <TechniqueScreen tool="recovery" onClose={() => setOpen(null)} />}
      {open === 'meditate' && <MeditateScreen onClose={() => setOpen(null)} />}
      {rec && <MeditateScreen initial={rec} onClose={() => setRec(null)} />}
      {open === 'breath' && <BreathScreen onClose={() => setOpen(null)} />}
      {open === 'focus' && <FocusScreen onClose={() => setOpen(null)} />}
      {open === 'journal' && <JournalScreen onClose={() => setOpen(null)} />}
      {open === 'diet' && <DietScreen onClose={() => setOpen(null)} />}
    </div>
  );
}

function Opt<T extends string | number>({ items, value, onChange }: { items: [T, string, string?][]; value: T; onChange: (v: T) => void }) {
  return <div className="opt-grid">{items.map(([v, l, s]) => <button key={String(v)} className={'opt' + (v === value ? ' on' : '')} onClick={() => onChange(v)}><b>{l}</b>{s && <span className="tiny muted">{s}</span>}</button>)}</div>;
}

const fmt = (s: number) => Math.floor(Math.max(0, s) / 60) + ':' + String(Math.floor(Math.max(0, s) % 60)).padStart(2, '0');

// ---------------- Rozciąganie i technika siłowa (treść od specjalistów) ----------------
function TechniqueScreen({ tool, onClose }: { tool: 'stretch' | 'strength' | 'recovery'; onClose: () => void }) {
  const st = useStore(s => s);
  const mine = savedTips(st, tool);
  const [run, setRun] = useState<ExpertTip | null>(null);
  const [done, setDone] = useState<{ tip: ExpertTip; id: string } | null>(null);
  const [hist, setHist] = useState(false);
  if (run) return <RoutinePlayer tip={run} onEnd={(min, ok) => { if (ok || min >= 1) setDone({ tip: run, id: logTool('stretch', Math.max(1, min), run.title) }); setRun(null); }} />;
  if (done) return <SessionDone tool="stretch" sessionId={done.id} line={done.tip.title + '. Wstań powoli i zrób kilka spokojnych oddechów.'} onAgain={() => { setRun(done.tip); setDone(null); }} onClose={onClose} />;
  return (
    <Full title={TOOL_INFO[tool].name} onClose={onClose}>
      <div className="row"><div className="sec-title">{tool === 'stretch' ? 'Twoje zestawy' : 'Twoje techniki'}</div>{tool === 'stretch' && <HistBtn onClick={() => setHist(true)} />}</div>
      {hist && <HistorySheet tool="stretch" onClose={() => setHist(false)} />}
      {!mine.length && <div className="card tight small muted">{pendingTips(st, tool).length ? <>Jeszcze pusto. Dodaj propozycję poniżej, a {tool === 'stretch' ? 'poprowadzi Cię głos i odliczanie' : 'wskazówki zostaną tu pod ręką'}.</> : 'Jeszcze pusto. Wklej link do filmu na ten temat w dymku na górze Narzędzi, a AI przygotuje propozycje.'}</div>}
      {mine.map(t => <TipCard key={t.id} tip={t} state="ok" onStart={tool === 'stretch' ? () => setRun(t) : undefined} />)}
      <ExpertSection tool={tool} />
    </Full>
  );
}

// ---------------- Medytacja ----------------
function MeditateScreen({ onClose, initial }: { onClose: () => void; initial?: MindSession }) {
  const voice = useStore(s => s.settings.ttsVoice);
  const mine = useStore(s => s.experts?.saved);
  const sessions = SESSIONS.concat((mine || []).filter(t => t.tool === 'meditate').map(tipSession));
  const [sess, setSess] = useState<MindSession>(initial || SESSIONS[0]);
  const [voices, setVoices] = useState<Voice[]>([]);
  const [rate, setRate] = useState(0.9);
  const [amb, setAmb] = useState<Ambient>('rain');
  const [running, setRunning] = useState(false);
  const [done, setDone] = useState<string | null>(null);
  const [hist, setHist] = useState(false);
  useEffect(() => { polishVoices().then(setVoices); const t = setTimeout(() => polishVoices().then(setVoices), 800); return () => clearTimeout(t); }, []);
  if (done !== null) return <SessionDone tool="meditate" sessionId={done || undefined} line={sess.title + '. Zostań chwilę w ciszy, zanim wrócisz do dnia.'} onAgain={() => { setDone(null); setRunning(true); }} onClose={onClose} />;
  if (running) return <MeditatePlayer sess={sess} voice={voice} rate={rate} amb={amb} onEnd={id => { setRunning(false); if (id !== null) setDone(id); }} />;
  return (
    <Full title="Medytacja" onClose={onClose}>
      <div className="row"><div className="sec-title">Sesja</div><HistBtn onClick={() => setHist(true)} /></div>
      {hist && <HistorySheet tool="meditate" onClose={() => setHist(false)} />}
      {sessions.map(s => (
        <button key={s.id} className={'opt row' + (s.id === sess.id ? ' on' : '')} style={{ width: '100%', marginBottom: 8 }} onClick={() => setSess(s)}>
          <span style={{ fontSize: 26 }}>{s.icon}</span><span className="grow" style={{ textAlign: 'left' }}><b>{s.title}</b><br /><span className="tiny muted">{s.sub}</span></span><span className="chip">{Math.round(sessionSec(s) / 60)} min</span>
        </button>
      ))}
      <ExpertSection tool="meditate" />
      <div className="sec-title">Głos</div>
      {voices.length
        ? <Opt items={voices.slice(0, 6).map(v => [v.index, 'Głos ' + (voices.indexOf(v) + 1), v.name.replace(/^pl-pl-x-|-local|-network/gi, '').slice(0, 22)] as [number, string, string])} value={voice ?? voices[0].index} onChange={v => { update(s => { s.settings.ttsVoice = v; }); speak('Cześć. Tak brzmię.', { voice: v, rate }); }} />
        : <div className="card tight small muted">Użyję domyślnego polskiego głosu telefonu. Jeśli nic nie słychać: Ustawienia Androida → Zamiana tekstu na mowę → Usługi Google → zainstaluj język polski.</div>}
      <div className="sec-title">Tempo mowy</div>
      <Opt items={[[0.8, 'Wolno'], [0.9, 'Spokojnie'], [1, 'Normalnie']]} value={rate} onChange={setRate} />
      <div className="sec-title">Tło</div>
      <Opt items={AMBIENTS.map(a => [a[0], a[1], a[2]])} value={amb} onChange={setAmb} />
      <button className="btn or big block mt16" onClick={() => setRunning(true)}>Rozpocznij sesję</button>
    </Full>
  );
}

function MeditatePlayer({ sess, voice, rate, amb, onEnd }: { sess: MindSession; voice?: number; rate: number; amb: Ambient; onEnd: (sessionId: string | null) => void }) {
  const textSize = useStore(s => s.settings.medTextSize) || 21;
  const [guide, setGuide] = useState(false);
  const [idx, setIdx] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [elapsed, setElapsed] = useState(0);
  const tok = useRef(0), idxRef = useRef(0), el = useRef(0);
  const total = sessionSec(sess);

  const finish = (completed: boolean) => {
    tok.current++; stopSpeaking(); stopAmbient();
    let id: string | null = null;
    if (completed || el.current >= 60) { bell(); id = logTool('meditate', Math.max(1, Math.round(el.current / 60)), sess.title); }
    onEnd(completed || id ? (id || '') : null);
  };
  const run = async (from: number) => {
    const t = ++tok.current; setPlaying(true);
    for (let i = from; i < sess.lines.length; i++) {
      if (t !== tok.current) return;
      idxRef.current = i; setIdx(i);
      await speak(sess.lines[i][0], { voice, rate });
      for (let w = 0; w < sess.lines[i][1] * 4; w++) { if (t !== tok.current) return; await new Promise(r => setTimeout(r, 250)); }
    }
    if (t === tok.current) finish(true);
  };
  const jump = (i: number) => {
    const n = Math.max(0, Math.min(sess.lines.length - 1, i));
    tok.current++; stopSpeaking();
    el.current = sess.lines.slice(0, n).reduce((a, l) => a + lineSec(l), 0); setElapsed(el.current);
    run(n);
  };
  const toggle = () => { if (playing) { tok.current++; stopSpeaking(); setPlaying(false); } else run(idxRef.current); };
  useEffect(() => { bell(); startAmbient(amb, 0.35); const s = setTimeout(() => run(0), 2500); return () => { clearTimeout(s); tok.current++; stopSpeaking(); stopAmbient(); }; }, []);
  useEffect(() => { if (!playing) return; const i = setInterval(() => { el.current += 1; setElapsed(el.current); }, 1000); return () => clearInterval(i); }, [playing]);

  return (
    <div className="full med">
      <div className="full-head"><button className="btn ghost" onClick={() => finish(false)} aria-label="Zakończ">‹</button><div className="grow" style={{ textAlign: 'center' }}><div className="tiny muted" style={{ letterSpacing: 2 }}>MEDYTACJA</div><div className="small">{sess.title} · {Math.round(total / 60)} min</div></div><button className="chip" onClick={() => setGuide(true)}>Aa Tekst</button></div>
      <div className="captions">
        {sess.lines.map((l, i) => Math.abs(i - idx) <= 2 && <p key={i} className={i === idx ? 'now' : ''} style={i === idx ? { fontSize: textSize } : { fontSize: Math.round(textSize * 0.72) }} onClick={() => jump(i)}>{l[0]}</p>)}
      </div>
      {guide && <Sheet title="Tekst sesji" onClose={() => setGuide(false)}>
        <label className="f">Rozmiar tekstu</label>
        <input type="range" min={16} max={30} value={textSize} onChange={e => update(s => { s.settings.medTextSize = Number(e.target.value); })} style={{ padding: 0, accentColor: 'var(--or)' }} />
        {sess.lines.map((l, i) => <p key={i} onClick={() => { jump(i); setGuide(false); }} style={{ fontSize: Math.round(textSize * 0.72), color: i === idx ? 'var(--text)' : 'var(--muted)', fontWeight: i === idx ? 700 : 400 }}>{l[0]}</p>)}
      </Sheet>}
      <div className="card med-ctrl">
        <div className="row" style={{ justifyContent: 'center', gap: 28 }}>
          <button className="btn ghost round" onClick={() => jump(idx - 1)} aria-label="Poprzednie zdanie">⏮</button>
          <button className="btn cream round big-play" onClick={toggle} aria-label={playing ? 'Pauza' : 'Wznów'}>{playing ? '❚❚' : '▶'}</button>
          <button className="btn ghost round" onClick={() => jump(idx + 1)} aria-label="Następne zdanie">⏭</button>
        </div>
        <div style={{ height: 4, background: 'var(--track)', borderRadius: 2, marginTop: 16 }}><div style={{ height: 4, borderRadius: 2, background: 'var(--cream)', width: Math.min(100, elapsed / total * 100) + '%' }} /></div>
        <div className="between tiny muted mt8"><span>{fmt(elapsed)}</span><span>-{fmt(total - elapsed)}</span></div>
        <button className="btn block mt12" onClick={() => finish(false)}>Zakończ sesję</button>
      </div>
    </div>
  );
}

// ---------------- Oddech ----------------
function BreathScreen({ onClose }: { onClose: () => void }) {
  const lastId = useStore(s => [...(s.tools || [])].filter(t => t.tool === 'breath').sort((a, b) => b.at - a.at)[0]?.name);
  const mine = useStore(s => s.experts?.saved);
  const patterns = BREATHS.concat((mine || []).filter(t => t.tool === 'breath').map(tipBreath));
  const lastPat = patterns.find(b => b.name === lastId);
  const [pat, setPat] = useState<BreathPattern>(lastPat || BREATHS[0]);
  const [hist, setHist] = useState(false);
  const [last, setLast] = useState<{ id?: string; breaths: number } | null>(null);
  const [min, setMin] = useState(2);
  const [amb, setAmb] = useState<Ambient>('none');
  const [cues, setCues] = useState(true);
  const [info, setInfo] = useState<BreathPattern | null>(null);
  const [running, setRunning] = useState(false);
  if (last) return <SessionDone tool="breath" sessionId={last.id} breaths={last.breaths} line="Zostań tu chwilę. Zauważ, jak teraz oddychasz." onAgain={() => { setLast(null); setRunning(true); }} onClose={onClose} />;
  if (running) return <BreathPlayer pat={pat} min={min} amb={amb} cues={cues} onEnd={r => { setRunning(false); if (r) setLast(r); }} />;
  return (
    <Full title="Oddech" onClose={onClose}>
      <div className="row"><div className="sec-title">Technika</div><HistBtn onClick={() => setHist(true)} /></div>
      {hist && <HistorySheet tool="breath" onClose={() => setHist(false)} />}
      <div className="opt-grid">
        {patterns.map(b => (
          <button key={b.id} className={'opt' + (b.id === pat.id ? ' on' : '')} onClick={() => setPat(b)}>
            <div className="between"><b style={{ fontSize: 17 }}>{b.name}</b><span className="chip" onClick={e => { e.stopPropagation(); setInfo(b); }}>i</span></div>
            <span className="tiny muted">{b.sub}</span>
            {lastPat?.id === b.id && <span className="tiny or">● ostatnio</span>}
          </button>
        ))}
      </div>
      <div className="small muted mt8">{pat.info}</div>
      <ExpertSection tool="breath" />
      <div className="sec-title">Długość</div>
      <Opt items={[[1, '1 min'], [2, '2 min'], [3, '3 min'], [5, '5 min'], [10, '10 min']]} value={min} onChange={setMin} />
      <div className="sec-title">Tło</div>
      <Opt items={AMBIENTS.map(a => [a[0], a[1]])} value={amb} onChange={setAmb} />
      <button className={'opt row mt12' + (cues ? ' on' : '')} style={{ width: '100%' }} onClick={() => setCues(!cues)}><span className="grow" style={{ textAlign: 'left' }}><b>Głos podpowiada</b><br /><span className="tiny muted">mówi „wdech”, „wydech”</span></span><span>{cues ? '✓' : ''}</span></button>
      <button className="btn or big block mt16" onClick={() => setRunning(true)}>Rozpocznij</button>
      {info && <Sheet title={info.name} onClose={() => setInfo(null)}><p>{info.info}</p><div className="small muted">{info.phases.map(p => p[0] + ' ' + String(p[1]).replace('.', ',') + ' s').join(' → ')}</div></Sheet>}
    </Full>
  );
}

function BreathPlayer({ pat, min, amb, cues, onEnd }: { pat: BreathPattern; min: number; amb: Ambient; cues: boolean; onEnd: (r: { id?: string; breaths: number } | null) => void }) {
  const cycle = pat.phases.reduce((a, p) => a + p[1], 0);
  const totalBreaths = Math.max(1, Math.round(min * 60 / cycle));
  const [count, setCount] = useState(3);
  const [ph, setPh] = useState(0);
  const [breaths, setBreaths] = useState(0);
  const [left, setLeft] = useState(min * 60);
  const [scale, setScale] = useState(0.55);
  const [mute, setMute] = useState(!cues);
  const muteRef = useRef(!cues);
  const end = useRef(0), startAt = useRef(0), br = useRef(0);
  const stop = (ok: boolean) => {
    stopAmbient(); stopSpeaking();
    const m = startAt.current ? Math.round((Date.now() - startAt.current) / 60000) : 0;
    if (ok || m >= 1) { bell(); onEnd({ id: logTool('breath', Math.max(1, ok ? min : m), pat.name, { breaths: br.current }), breaths: br.current }); }
    else onEnd(br.current ? { breaths: br.current } : null);
  };
  useEffect(() => {
    startAmbient(amb, 0.3);
    let i = 0, tm = 0;
    const step = () => {
      const k = i % pat.phases.length;
      if (k === 0 && i > 0) { br.current++; setBreaths(br.current); }
      if (br.current >= totalBreaths) { stop(true); return; }
      const [name, sec] = pat.phases[k];
      setPh(k);
      if (name === 'Wdech') setScale(1); else if (name === 'Wydech') setScale(0.55);
      if (!muteRef.current) speak(name.toLowerCase(), { rate: 0.85 });
      haptic('light');
      i++; tm = window.setTimeout(step, sec * 1000);
    };
    // Odliczanie 3-2-1 przed startem
    let c = 3; const cd = window.setInterval(() => {
      c--; setCount(c);
      if (c <= 0) { clearInterval(cd); startAt.current = Date.now(); end.current = Date.now() + totalBreaths * cycle * 1000; step(); }
    }, 1000);
    const tick = setInterval(() => { if (end.current) setLeft(Math.max(0, Math.round((end.current - Date.now()) / 1000))); }, 500);
    return () => { clearInterval(cd); clearTimeout(tm); clearInterval(tick); stopAmbient(); stopSpeaking(); };
  }, []);
  const [name, sec] = pat.phases[ph];
  return (
    <div className="full med">
      <div className="full-head"><button className="btn ghost" onClick={() => stop(false)}>‹</button><div className="grow" style={{ textAlign: 'center' }}><div className="tiny muted" style={{ letterSpacing: 2 }}>ODDECH</div><div className="small">{pat.name} · {pat.sub}</div></div><span style={{ width: 40 }} /></div>
      <div className="breath-wrap">
        <div className="breath-ring"><div className="breath-ball" style={{ transform: `scale(${count > 0 ? 0.45 : scale})`, transitionDuration: (count > 0 ? 0.4 : sec) + 's' }} /></div>
        <div className="display breath-label">{count > 0 ? count : name}</div>
        <div className="muted">{count > 0 ? 'Przygotuj się' : String(sec).replace('.', ',') + ' s'}</div>
        {count <= 0 && <div className="phase-dots mt12">{pat.phases.map((p, i) => <span key={i} className={i === ph ? 'on' : ''}>{p[0] === 'Wdech' ? '↑' : p[0] === 'Wydech' ? '↓' : '‖'}</span>)}</div>}
      </div>
      <div className="card med-ctrl">
        <div className="between small"><span>{breaths} z {totalBreaths} oddechów</span><span className="muted">{fmt(left)} zostało</span></div>
        <div style={{ height: 4, background: 'var(--track)', borderRadius: 2, marginTop: 8 }}><div style={{ height: 4, borderRadius: 2, background: 'var(--cream)', width: breaths / totalBreaths * 100 + '%' }} /></div>
        <div className="row mt12"><button className="btn" onClick={() => { muteRef.current = !mute; setMute(!mute); }} aria-label="Głos">{mute ? '🔇' : '🔊'}</button><button className="btn grow" onClick={() => stop(false)}>Zakończ</button></div>
      </div>
    </div>
  );
}

// ---------------- Skupienie ----------------
function FocusScreen({ onClose }: { onClose: () => void }) {
  const [len, setLen] = useState<number>(45);
  const [custom, setCustom] = useState(false);
  const [brk, setBrk] = useState(5);
  const [amb, setAmb] = useState<Ambient>('none');
  const [run, setRun] = useState<null | { phase: 'focus' | 'break'; end: number; paused?: number }>(null);
  const [, force] = useState(0);
  const [hist, setHist] = useState(false);
  const [doneId, setDoneId] = useState<string | null>(null);
  const startPhase = (phase: 'focus' | 'break', minutes: number) => {
    const end = Date.now() + minutes * 60000;
    setRun({ phase, end });
    notifyAt(N_FOCUS, phase === 'focus' ? 'Koniec skupienia ✅' : 'Koniec przerwy', phase === 'focus' ? `Czas na ${brk} min przerwy.` : 'Możesz wrócić do pracy.', end);
  };
  useEffect(() => {
    if (!run || run.paused) return;
    const i = setInterval(() => {
      force(x => x + 1);
      if (Date.now() >= run.end) {
        bell(); haptic('success');
        if (run.phase === 'focus') { setDoneId(logTool('focus', len, 'Skupienie ' + len + ' min')); startPhase('break', brk); }
        else { stopAmbient(); setRun(null); toast('Przerwa skończona'); }
      }
    }, 500);
    return () => clearInterval(i);
  }, [run]);
  useEffect(() => () => { stopAmbient(); }, []);
  const stopAll = () => {
    if (run?.phase === 'focus') { const m = Math.round((len * 60000 - ((run.paused ?? run.end) - (run.paused ? 0 : Date.now()))) / 60000); if (m >= 1) logTool('focus', m, 'Skupienie ' + m + ' min'); }
    cancelNotifications([N_FOCUS]); stopAmbient(); setRun(null);
  };
  if (doneId && !run) return <SessionDone tool="focus" sessionId={doneId} line={`${len} minut skupienia na jednej rzeczy. Dobra robota.`} onAgain={() => { setDoneId(null); startAmbient(amb, 0.3); bell(); startPhase('focus', len); }} onClose={onClose} />;
  if (run) {
    const left = run.paused ? run.paused / 1000 : (run.end - Date.now()) / 1000;
    const tot = (run.phase === 'focus' ? len : brk) * 60;
    const pct = 1 - left / tot, R = 120, C = 2 * Math.PI * R;
    return (
      <Full title={run.phase === 'focus' ? 'Skupienie' : 'Przerwa'} onClose={stopAll}>
        <div style={{ display: 'grid', placeItems: 'center', marginTop: 20 }}>
          <svg width="280" height="280" viewBox="0 0 280 280"><circle cx="140" cy="140" r={R} fill="none" stroke="#26262a" strokeWidth="12" /><circle cx="140" cy="140" r={R} fill="none" stroke={run.phase === 'focus' ? 'var(--or)' : 'var(--green)'} strokeWidth="12" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - pct)} transform="rotate(-90 140 140)" /></svg>
          <div className="display" style={{ fontSize: 54, marginTop: -180 }}>{fmt(left)}</div>
          <div className="muted" style={{ marginTop: 6, marginBottom: 120 }}>{run.phase === 'focus' ? 'Jedna rzecz naraz' : 'Wstań, napij się wody'}</div>
        </div>
        <div className="row">
          <button className="btn grow" onClick={() => { if (run.paused) { setRun({ ...run, end: Date.now() + run.paused, paused: undefined }); notifyAt(N_FOCUS, 'Koniec skupienia ✅', 'Czas na przerwę.', Date.now() + run.paused); } else { setRun({ ...run, paused: run.end - Date.now() }); cancelNotifications([N_FOCUS]); } }}>{run.paused ? '▶ Wznów' : '❚❚ Pauza'}</button>
          <button className="btn danger grow" onClick={stopAll}>Zakończ</button>
        </div>
      </Full>
    );
  }
  return (
    <Full title="Skupienie" onClose={onClose}>
      <div className="row"><div className="sec-title">Długość skupienia</div><HistBtn onClick={() => setHist(true)} /></div>
      {hist && <HistorySheet tool="focus" onClose={() => setHist(false)} />}
      <Opt items={[[15, '15 min'], [30, '30 min'], [45, '45 min'], [60, '60 min'], [-1, 'Własna']]} value={custom ? -1 : len} onChange={v => { if (v === -1) setCustom(true); else { setCustom(false); setLen(v); } }} />
      {custom && <div className="mt8"><Stepper value={len} onChange={v => setLen(Math.max(5, Math.min(180, v || 5)))} step={5} min={5} /></div>}
      <div className="sec-title">Przerwa po skupieniu</div>
      <Opt items={[[5, '5 min'], [10, '10 min'], [15, '15 min']]} value={brk} onChange={setBrk} />
      <div className="sec-title">Tło</div>
      <Opt items={AMBIENTS.map(a => [a[0], a[1], a[2]])} value={amb} onChange={setAmb} />
      <div className="card tight small muted mt12">🔕 Telefon nie zablokuje innych aplikacji z poziomu GainForm. Na czas sesji włącz w Androidzie „Nie przeszkadzać” albo „Tryb skupienia” (Cyfrowa równowaga).</div>
      <button className="btn or big block mt16" onClick={() => { startAmbient(amb, 0.3); bell(); startPhase('focus', len); }}>Start</button>
      <ExpertSection tool="focus" withSaved />
    </Full>
  );
}

// ---------------- Dziennik ----------------
function JournalScreen({ onClose }: { onClose: () => void }) {
  const journal = useStore(s => s.journal || []);
  const doy = Math.floor((Date.now() - new Date(new Date().getFullYear(), 0, 0).getTime()) / 864e5);
  const prompt = PROMPTS[doy % PROMPTS.length];
  const [mood, setMood] = useState<number | undefined>();
  const [text, setText] = useState('');
  const [edit, setEdit] = useState<JournalEntry | null>(null);
  const list = [...journal].sort((a, b) => b.at - a.at);
  const streak = (() => { let n = 0; const d = new Date(); for (;;) { const s = todayStr(d); if (!journal.some(j => j.date === s)) { if (n === 0 && s === todayStr()) { d.setDate(d.getDate() - 1); continue; } break; } n++; d.setDate(d.getDate() - 1); } return n; })();
  const save = () => {
    if (!text.trim() && !mood) { toast('Wybierz nastrój albo coś napisz'); return; }
    update(s => { (s.journal ||= []).push({ id: uid(), date: todayStr(), at: Date.now(), mood, text: text.trim(), prompt }); });
    haptic('success'); setText(''); setMood(undefined);
    const trained = getState().workouts.some(w => w.date === todayStr());
    toast(mood && mood <= 2 && !trained ? 'Zapisano. Gorszy dzień? Na Dziś włącz „Słabszy dzień”, zrób mniej, ale zrób.' : 'Zapisano w dzienniku', 4000);
  };
  const dictate = async () => { try { const t = await listenOnce('Powiedz, co masz w głowie'); if (t) setText(x => (x ? x + ' ' : '') + t); } catch (e) { toast((e as Error).message, 4000); } };
  return (
    <Full title="Dziennik" onClose={onClose}>
      <div className="card" style={{ borderColor: 'var(--or-line)' }}><div className="tiny" style={{ color: 'var(--or2)', letterSpacing: 1.5 }}>PYTANIE DNIA</div><div className="mt8" style={{ fontStyle: 'italic', fontSize: 16 }}>„{prompt}”</div></div>
      <div className="card"><div className="tiny muted" style={{ letterSpacing: 1.5 }}>JAK SIĘ CZUJESZ?</div>
        <div className="between mt8">{MOODS.map(([v, e, l]) => <button key={v} className={'mood' + (mood === v ? ' on' : '')} onClick={() => setMood(v)}><span style={{ fontSize: 26 }}>{e}</span><span className="tiny">{l}</span></button>)}</div></div>
      <div className="card">
        <textarea rows={4} placeholder="Co masz dziś w głowie?" value={text} onChange={e => setText(e.target.value)} />
        <div className="row mt8"><button className="btn or grow" onClick={dictate}>🎤 Nagraj myśli</button><button className="btn cream" onClick={save}>Zapisz ›</button></div>
        <div className="tiny muted mt8">🔥 {streak} {streak === 1 ? 'dzień' : 'dni'} z rzędu z wpisem</div>
      </div>
      <div className="sec-title">Historia</div>
      {!list.length && <div className="muted small" style={{ textAlign: 'center' }}>Brak wpisów. Pierwszy zrób dziś.</div>}
      {list.map(j => (
        <button key={j.id} className="card tight row" style={{ width: '100%', textAlign: 'left' }} onClick={() => setEdit(j)}>
          <span style={{ fontSize: 24 }}>{MOODS.find(m => m[0] === j.mood)?.[1] || '📝'}</span>
          <span className="grow"><span className="tiny muted">{when(j.at)} · {new Date(j.at).toTimeString().slice(0, 5)}</span><br /><span className="small">{j.text || <i className="muted">tylko nastrój</i>}</span></span>
        </button>
      ))}
      {edit && <EntrySheet e={edit} onClose={() => setEdit(null)} />}
    </Full>
  );
}

function EntrySheet({ e, onClose }: { e: JournalEntry; onClose: () => void }) {
  const [text, setText] = useState(e.text);
  const [mood, setMood] = useState(e.mood);
  return (
    <Sheet title={when(e.at)} onClose={onClose}>
      {e.prompt && <div className="small muted mb8">„{e.prompt}”</div>}
      <div className="between mb8">{MOODS.map(([v, em]) => <button key={v} className={'mood' + (mood === v ? ' on' : '')} onClick={() => setMood(v)}><span style={{ fontSize: 22 }}>{em}</span></button>)}</div>
      <textarea rows={5} value={text} onChange={x => setText(x.target.value)} />
      <div className="row mt12">
        <button className="btn danger" onClick={() => { update(s => { s.journal = (s.journal || []).filter(j => j.id !== e.id); }); onClose(); }}>Usuń</button>
        <button className="btn or grow" onClick={() => { update(s => { const j = (s.journal || []).find(x => x.id === e.id); if (j) { j.text = text; j.mood = mood; } }); onClose(); }}>Zapisz</button>
      </div>
    </Sheet>
  );
}
