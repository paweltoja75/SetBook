import { useEffect, useRef, useState } from 'react';
import { useStore } from '../store';
import type { ExpertTip, ExpertTool } from '../types';
import {
  AUTO_PER_DAY, addLinks, linkOf, parseLinks, removeLink, startAuto, MAX_CHANNELS, MAX_PER_DAY, TOOL_INFO, allTips, analyze, autoAnalyze, channels, decide, errorOf, feedAt, getNotes, keepAwake, loadFeed, markSeen, mmss,
  pausedUntil, pendingTips, resolveChannel, runningId, savedTips, setAuto, setChannels, thumb, unseen, usedToday, useExperts, videoUrl, videos, type Video
} from '../logic/experts';
import { DEFAULT_CHANNELS } from '../data/experts';
import { speak, stopSpeaking } from '../logic/tts';
import { bell } from '../logic/ambient';
import { haptic } from '../native';
import { I, Sheet, Toggle, toast } from '../ui/common';
import { KeySheet } from './Diet';

const day = (t: number) => { const d = new Date(t); return d.getDate() + '.' + String(d.getMonth() + 1).padStart(2, '0') + '.' + d.getFullYear(); };
const bubble = <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 5h16v11H9l-5 4z" /><path d="M8 9h8M8 12h5" /></svg>;

/** Dymek wiadomości na górze Narzędzi. Liczba = nowe filmy i nowe notatki. */
export function ExpertBubble({ onClick }: { onClick: () => void }) {
  useExperts(); useStore(s => s.experts);
  // Automat rusza po wejściu do Narzędzi, więc reszta aplikacji działa jak dotąd.
  useEffect(() => { startAuto(); }, []);
  const n = unseen();
  return <button className="iconbtn exp-bubble" onClick={onClick} aria-label={'Porady specjalistów' + (n ? ', nowe: ' + n : '')}>{bubble}{n > 0 && <span>{n > 9 ? '9+' : n}</span>}</button>;
}

/** Jedna propozycja: co, po co, kroki, źródło i decyzja. */
export function TipCard({ tip, state, onStart, showTool }: { tip: ExpertTip; state: 'new' | 'ok' | 'no'; onStart?: () => void; showTool?: boolean }) {
  const secs = tip.steps.reduce((a, s) => a + s.sec, 0);
  return (
    <article className="card exp-tip">
      <div className="between"><b style={{ fontSize: 15 }}>{tip.title}</b>{showTool && <span className="chip">{TOOL_INFO[tip.tool].icon} {TOOL_INFO[tip.tool].name}</span>}</div>
      <p className="small">{tip.what}</p>
      {tip.why && <p className="small muted">{tip.why}</p>}
      {tip.phases && <p className="small or">{tip.phases.map(p => p[0] + ' ' + String(p[1]).replace('.', ',') + ' s').join(' → ')}</p>}
      {tip.steps.length > 0 && <details open={!['meditate', 'stretch'].includes(tip.tool) && state === 'ok'}><summary>{tip.tool === 'meditate' ? 'Tekst sesji' : tip.tool === 'stretch' ? 'Pozycje · ' + Math.max(1, Math.round(secs / 60)) + ' min' : 'Wskazówki'}</summary><ol className="small">{tip.steps.map((s, i) => <li key={i}>{s.t}{tip.tool === 'stretch' && <span className="muted"> · {s.sec} s</span>}</li>)}</ol></details>}
      {tip.caution && <p className="small exp-warn">⚠️ {tip.caution}</p>}
      <a className="exp-src" href={videoUrl(tip.src.id, tip.at)} target="_blank" rel="noreferrer">
        <img src={thumb(tip.src.id)} alt="" loading="lazy" /><span className="grow"><b>{tip.src.ch}</b><span>{tip.starter ? 'Zobacz technikę na filmie' : 'Z filmu' + (tip.at ? ' od ' + mmss(tip.at) : '')}: {tip.src.title}</span></span><span className="or">▶</span>
      </a>
      <div className="row mt12">
        {state === 'new' && <><button className="btn or grow" onClick={() => { decide([tip], 'ok'); haptic('success'); toast('Dodano do: ' + TOOL_INFO[tip.tool].name); }}>+ Dodaj</button><button className="btn" onClick={() => decide([tip], 'no')}>Pomiń</button></>}
        {state === 'ok' && <>{onStart && <button className="btn or grow" onClick={onStart}>▶ Zacznij</button>}<button className={'btn' + (onStart ? '' : ' grow')} onClick={() => { decide([tip], null); toast('Usunięto z narzędzia. Propozycja zostaje w Sugestiach.'); }}>Usuń</button></>}
        {state === 'no' && <button className="btn grow" onClick={() => decide([tip], null)}>Przywróć</button>}
      </div>
    </article>
  );
}

/** Część „Od specjalistów” wewnątrz narzędzia: nowe propozycje tylko do tego narzędzia. */
export function ExpertSection({ tool, withSaved }: { tool: ExpertTool; withSaved?: boolean }) {
  useExperts();
  const st = useStore(s => s);
  const [all, setAll] = useState(false);
  const list = pendingTips(st, tool);
  const mine = withSaved ? savedTips(st, tool) : [];
  if (!list.length && !mine.length) return null;
  return (
    <>
      {mine.length > 0 && <div className="sec-title">Twoje wskazówki od specjalistów</div>}
      {mine.map(t => <TipCard key={t.id} tip={t} state="ok" />)}
      {list.length > 0 && <div className="sec-title">Propozycje specjalistów</div>}
      {(all ? list : list.slice(0, 1)).map(t => <TipCard key={t.id} tip={t} state="new" />)}
      {!all && list.length > 1 && <button className="btn block" onClick={() => setAll(true)}>Pokaż kolejne ({list.length - 1})</button>}
    </>
  );
}

function VideoCard({ v, onKey }: { v: Video; onKey: () => void }) {
  const hasKey = useStore(s => !!s.settings.geminiKey);
  const n = getNotes()[v.id], run = runningId(), link = linkOf(v.id);
  const wait = link?.next && link.next > Date.now() ? 'Czeka w kolejce. Następna próba po ' + new Date(link.next).toTimeString().slice(0, 5) + ', gdy wejdziesz w Narzędzia.' : 'Czeka w kolejce. Filmy są analizowane po kolei.';
  return (
    <article className="card exp-video">
      <a className="exp-thumb" href={videoUrl(v.id)} target="_blank" rel="noreferrer" aria-label={'Obejrzyj na YouTube: ' + v.title}><img src={thumb(v.id)} alt="" loading="lazy" /><span>▶</span></a>
      <b>{v.title}</b>
      <div className="tiny muted" style={{ marginTop: 3 }}>{v.ch}{v.noDate ? '' : ' · ' + day(v.t)}{v.added ? ' · 🔗 z linku' : ''}</div>
      {n ? <>
        <p className="small">{n.thesis}</p>
        <details><summary>Podsumowanie</summary><p className="small">{n.summary}</p>{n.points.length > 0 && <ul className="small">{n.points.map((p, i) => <li key={i}>{p}</li>)}</ul>}</details>
        {n.timeline.length > 0 && <details><summary>Oś czasu</summary><ul className="small">{n.timeline.map((p, i) => <li key={i}>{p}</li>)}</ul></details>}
        <p className="tiny muted">{n.offTopic ? 'Film nie dotyczy tematów z aplikacji, więc nie ma propozycji.' : n.tips.length ? 'Propozycje: ' + n.tips.map(t => t.title + ' (' + TOOL_INFO[t.tool].name + ')').join(', ') + '. Znajdziesz je w Sugestiach.' : 'Bez nowych propozycji: nic, czego nie masz już w narzędziach.'}</p>
      </> : <>
        <p className="tiny muted">{run === v.id ? 'AI ogląda cały film, to trwa do 5 minut. Możesz zamknąć to okno, ale nie wychodź z aplikacji.' : errorOf(v.id) || (hasKey ? link ? wait : 'Nowy film, jeszcze bez notatki.' : link ? 'Czeka w kolejce. Potrzebny jest darmowy klucz AI.' : 'Do notatki potrzebny jest darmowy klucz AI.')}</p>
        <div className="row mt12"><button className={'btn grow' + (run ? '' : ' or')} disabled={!!run} onClick={() => hasKey ? analyze(v).then(ok => { if (ok) autoAnalyze(); }) : onKey()}>{run === v.id ? '⏳ Analizuję…' : run ? 'Czeka na poprzedni' : 'Analizuj teraz'}</button>
          {link && run !== v.id && <button className="btn" onClick={() => removeLink(v.id)}>Usuń</button>}</div>
      </>}
    </article>
  );
}

function Filter<T extends string>({ items, value, onChange }: { items: [T, string, number][]; value: T; onChange: (v: T) => void }) {
  return <div className="pills mb12">{items.map(([k, l, n]) => <button key={k} className={'pill' + (k === value ? ' on' : '')} aria-pressed={k === value} onClick={() => onChange(k)}>{l} {n}</button>)}</div>;
}

/** Wklejanie linku do filmu: trafia do kolejki i zostaje w niej, aż AI go obejrzy. */
function LinkBox({ onKey }: { onKey: () => void }) {
  const hasKey = useStore(s => !!s.settings.geminiKey);
  const [q, setQ] = useState(''), [busy, setBusy] = useState(false);
  const ids = parseLinks(q);
  const add = async () => {
    if (!ids.length) { toast('Wklej link do filmu z YouTube'); return; }
    setBusy(true);
    const r = await addLinks(q);
    setBusy(false);
    if (r.queued + r.ready) setQ('');
    toast([r.queued && 'W kolejce: ' + r.queued, r.ready && 'Z gotową notatką: ' + r.ready, r.missing && 'YouTube nie zna filmu. Sprawdź link.'].filter(Boolean).join(' · '), 4000);
    if (!r.queued) return;
    if (hasKey) autoAnalyze(); else onKey();
  };
  return (
    <div className="card exp-link">
      <b>Wrzuć własny film</b>
      <div className="row mt8"><input value={q} onChange={e => setQ(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') add(); }} placeholder="Wklej link z YouTube" aria-label="Link do filmu z YouTube" autoComplete="off" inputMode="url" /><button className="btn or" disabled={busy || !q.trim()} onClick={add}>{busy ? 'Dodaję…' : 'Do kolejki'}</button></div>
      <p className="tiny muted">{ids.length > 1 ? 'Znalezione filmy: ' + ids.length + '.' : 'Trening, rozciąganie, oddech, medytacja, sen, dieta albo skupienie. Możesz wkleić kilka linków naraz.'}</p>
    </div>
  );
}

function Videos({ onKey }: { onKey: () => void }) {
  useStore(s => s.experts);
  const [f, setF] = useState<'all' | 'done' | 'todo'>('all');
  const [busy, setBusy] = useState(false);
  const notes = getNotes(), list = videos(), done = list.filter(v => notes[v.id]).length, at = feedAt();
  const shown = list.filter(v => f === 'all' || (f === 'done') === !!notes[v.id]);
  const refresh = async () => {
    setBusy(true);
    try { const n = await loadFeed(true); toast(n ? 'Nowe filmy: ' + n : 'Brak nowych filmów'); markSeen(); autoAnalyze(); } catch { toast('Brak połączenia z YouTube'); }
    setBusy(false);
  };
  return (
    <>
      <LinkBox onKey={onKey} />
      <div className="between mb8"><span className="tiny muted">{at ? 'Sprawdzone o ' + new Date(at).toTimeString().slice(0, 5) : ''}</span><button className="chip" disabled={busy} onClick={refresh}>{busy ? 'Sprawdzam…' : '⟳ Odśwież'}</button></div>
      <Filter value={f} onChange={setF} items={[['all', 'Wszystkie', list.length], ['done', 'Z notatką', done], ['todo', 'Do analizy', list.length - done]]} />
      {shown.slice(0, 40).map(v => <VideoCard key={v.id} v={v} onKey={onKey} />)}
      {!shown.length && <p className="small muted">{list.length ? 'Nic w tym filtrze.' : 'Brak filmów. Sprawdź internet i dotknij „Odśwież”.'}</p>}
      <p className="tiny muted">Notatki robi AI, które ogląda cały film. Ważne szczegóły sprawdź w filmie.</p>
    </>
  );
}

function Suggestions() {
  const st = useStore(s => s);
  const [f, setF] = useState<'new' | 'ok' | 'no'>('new');
  const no = new Set(st.experts?.no || []);
  const lists = { new: pendingTips(st), ok: savedTips(st), no: allTips().filter(t => no.has(t.id)) };
  const cur = lists[f];
  return (
    <>
      <Filter value={f} onChange={setF} items={[['new', 'Nowe', lists.new.length], ['ok', 'Dodane', lists.ok.length], ['no', 'Pominięte', lists.no.length]]} />
      <p className="small muted">„Dodaj” wkłada technikę do pasującego narzędzia. Samo nic się nie zmienia.</p>
      {f === 'new' && cur.length > 1 && <button className="btn block mb12" onClick={() => { decide(cur, 'ok'); toast('Dodano: ' + cur.length); }}>Dodaj wszystkie ({cur.length})</button>}
      {(Object.keys(TOOL_INFO) as ExpertTool[]).map(k => { const l = cur.filter(t => t.tool === k); return l.length > 0 && <div key={k}><div className="sec-title">{TOOL_INFO[k].icon} {TOOL_INFO[k].name}</div>{l.map(t => <TipCard key={t.id} tip={t} state={f} />)}</div>; })}
      {!cur.length && <p className="small muted">{f === 'new' ? 'Wszystko przejrzane. Nowe pojawią się po analizie kolejnych filmów.' : 'Tu jeszcze nic nie ma.'}</p>}
    </>
  );
}

function Following({ onKey }: { onKey: () => void }) {
  const st = useStore(s => s);
  const [q, setQ] = useState(''), [busy, setBusy] = useState(false);
  const list = channels(st), hasKey = !!st.settings.geminiKey;
  const reload = () => { loadFeed(true).catch(() => toast('Brak połączenia z YouTube')); };
  const add = async () => {
    setBusy(true);
    try {
      const c = await resolveChannel(q), now = channels();
      if (now.some(x => x.id === c.id)) toast('Już obserwujesz: ' + c.name);
      else { setChannels([...now, c]); setQ(''); toast('Obserwujesz: ' + c.name); reload(); }
    } catch (e) { toast((e as Error).message, 4000); }
    setBusy(false);
  };
  return (
    <>
      <p className="small muted">Specjaliści od siły, rozciągania, oddechu i medytacji. Ich nowe filmy trafiają do zakładki Filmy.</p>
      {list.map(c => <div key={c.id} className="li"><div className="grow"><div className="t">{c.name}</div>{c.topic && <div className="s">{c.topic}</div>}</div><a className="chip" href={'https://www.youtube.com/channel/' + c.id} target="_blank" rel="noreferrer" style={{ color: 'inherit', textDecoration: 'none' }}>Kanał</a><button className="iconbtn" aria-label={'Przestań obserwować: ' + c.name} onClick={() => setChannels(list.filter(x => x.id !== c.id))}>{I.x}</button></div>)}
      {list.length >= MAX_CHANNELS ? <p className="small muted">Masz {MAX_CHANNELS} kanałów, to maksimum. Usuń któryś, aby dodać nowy.</p>
        : <div className="row mt12"><input value={q} onChange={e => setQ(e.target.value)} placeholder="@kanał, nazwa albo link" aria-label="Dodaj kanał" /><button className="btn or" disabled={busy || !q.trim()} onClick={add}>{busy ? 'Szukam…' : 'Dodaj'}</button></div>}
      {DEFAULT_CHANNELS.some(d => !list.some(c => c.id === d.id)) && <button className="btn block mt8" onClick={() => { setChannels([...list, ...DEFAULT_CHANNELS.filter(d => !list.some(c => c.id === d.id))].slice(0, MAX_CHANNELS)); reload(); }}>Przywróć proponowane kanały</button>}
      <div className="sec-title">Analiza AI</div>
      <button className="li" style={{ width: '100%', textAlign: 'left' }} onClick={onKey}><div className="grow"><div className="t">Klucz Gemini</div><div className="s">{hasKey ? 'Ustawiony, ten sam co do diety' : 'Brak. Darmowy, potrzebny do notatek i nowych propozycji'}</div></div><span style={{ width: 18 }}>{I.next}</span></button>
      <div className="li"><div className="grow"><div className="t">Analizuj nowe filmy samo</div><div className="s">Do {AUTO_PER_DAY} dziennie, gdy wejdziesz w Narzędzia</div></div><Toggle on={!st.experts?.autoOff} label="Analizuj nowe filmy samo" onChange={v => { setAuto(v); if (v) autoAnalyze(); }} /></div>
      <p className="tiny muted">Dziś: {usedToday()} z {MAX_PER_DAY} analiz.{pausedUntil() ? ' Limit Google odnowi się o ' + new Date(pausedUntil()).toTimeString().slice(0, 5) + '.' : ''} Do Google trafia link do filmu i lista technik, które już masz. Danych o treningach i zdrowiu nie wysyłamy.</p>
    </>
  );
}

type InboxTab = 'vid' | 'tips' | 'who';
/** Okno pod dymkiem: Filmy, Sugestie, Obserwowani (układ z CycleMetric). */
export function ExpertInbox({ onClose }: { onClose: () => void }) {
  const ver = useExperts();
  const st = useStore(s => s);
  const [tab, setTab] = useState<InboxTab>('vid');
  const [key, setKey] = useState(false);
  useEffect(() => { if (unseen()) markSeen(); }, [ver]);
  if (key) return <KeySheet onClose={() => { setKey(false); autoAnalyze(); }} />;
  const n = pendingTips(st).length;
  return (
    <Sheet title="Porady specjalistów" onClose={onClose}>
      <div className="seg exp-seg">{([['vid', 'Filmy'], ['tips', 'Sugestie' + (n ? ` (${n})` : '')], ['who', 'Obserwowani']] as [InboxTab, string][]).map(([k, l]) => <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{l}</button>)}</div>
      {tab === 'vid' ? <Videos onKey={() => setKey(true)} /> : tab === 'tips' ? <Suggestions /> : <Following onKey={() => setKey(true)} />}
    </Sheet>
  );
}

/** Prowadzi przez pozycje rozciągania: odliczanie, głos i dzwonek przy zmianie. */
export function RoutinePlayer({ tip, onEnd }: { tip: ExpertTip; onEnd: (minutes: number, completed: boolean) => void }) {
  const steps = tip.steps, voice = useStore(s => s.settings.ttsVoice);
  const [i, setI] = useState(0), [left, setLeft] = useState(steps[0].sec), [paused, setPaused] = useState(false), [mute, setMute] = useState(false);
  const end = useRef(0), active = useRef(0), mark = useRef(Date.now()), ended = useRef(false);
  const finish = (ok: boolean) => {
    if (ended.current) return;
    ended.current = true; stopSpeaking(); if (ok) bell();
    if (!paused) active.current += Date.now() - mark.current;
    onEnd(Math.round(active.current / 60000), ok);
  };
  const goTo = (n: number) => { if (n >= steps.length) { finish(true); return; } setI(Math.max(0, n)); };
  useEffect(() => { let off = () => {}, gone = false; keepAwake().then(f => { if (gone) f(); else off = f; }); return () => { gone = true; off(); stopSpeaking(); }; }, []);
  useEffect(() => { end.current = Date.now() + steps[i].sec * 1000; setLeft(steps[i].sec); bell(); haptic('light'); if (!mute) speak(steps[i].t, { voice, rate: 0.95 }); }, [i]);
  useEffect(() => {
    if (paused) return;
    const t = setInterval(() => { const l = Math.max(0, Math.ceil((end.current - Date.now()) / 1000)); setLeft(l); if (l <= 0) goTo(i + 1); }, 250);
    return () => clearInterval(t);
  }, [i, paused]);
  const toggle = () => {
    if (paused) { end.current = Date.now() + left * 1000; mark.current = Date.now(); } else { active.current += Date.now() - mark.current; stopSpeaking(); }
    setPaused(!paused);
  };
  const R = 110, C = 2 * Math.PI * R;
  return (
    <div className="full med">
      <div className="full-head"><button className="btn ghost" onClick={() => finish(false)} aria-label="Zakończ">‹</button><div className="grow" style={{ textAlign: 'center' }}><div className="tiny muted" style={{ letterSpacing: 2 }}>ROZCIĄGANIE</div><div className="small">{tip.title}</div></div><button className="chip" onClick={() => { if (!mute) stopSpeaking(); setMute(!mute); }} aria-label={mute ? 'Włącz głos' : 'Wycisz głos'}>{mute ? '🔇' : '🔊'}</button></div>
      <div className="breath-wrap">
        <div className="exp-ring"><svg width="250" height="250" viewBox="0 0 250 250"><circle cx="125" cy="125" r={R} fill="none" stroke="#26262a" strokeWidth="10" /><circle cx="125" cy="125" r={R} fill="none" stroke="var(--or)" strokeWidth="10" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - left / Math.max(1, steps[i].sec))} transform="rotate(-90 125 125)" /></svg><div className="display">{left}</div></div>
        <p className="exp-step">{steps[i].t}</p>
        <div className="small muted">{i + 1 < steps.length ? 'Dalej: ' + steps[i + 1].t : 'To ostatnia pozycja'}</div>
      </div>
      <div className="card med-ctrl">
        <div className="tiny muted center">Pozycja {i + 1} z {steps.length}</div>
        <div className="row mt12" style={{ justifyContent: 'center', gap: 28 }}>
          <button className="btn ghost round" disabled={!i} onClick={() => goTo(i - 1)} aria-label="Poprzednia pozycja">⏮</button>
          <button className="btn cream round big-play" onClick={toggle} aria-label={paused ? 'Wznów' : 'Pauza'}>{paused ? '▶' : '❚❚'}</button>
          <button className="btn ghost round" onClick={() => goTo(i + 1)} aria-label="Następna pozycja">⏭</button>
        </div>
      </div>
    </div>
  );
}
