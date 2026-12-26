import { MinuteDial, fmtMin, hoursLabel } from '../ui/Dial';
import { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { useStore, getExercise, getPlan, getState, update } from '../store';
import type { ExerciseLog, SetEntry, Workout } from '../types';
import { MUSCLE_LABEL, equipLabel, type Exercise } from '../data/exercises';
import { addSet, discardWorkout, editWorkout, finishWorkout, lastSets, makeLog } from '../logic/ops';
import { bestSets, checkSet, fmt, fmtTon, isFailed, maxAttempt, personalBest, platesFor, previousSet, recordLabel, recordsLabel, SET_LETTER, setScore, suggest, taggedSetLabel, warmupSets, workoutTonnage, type Suggestion } from '../logic/training';
import { bwLine, canAddLoad, laneOf } from '../logic/strength';
import { howTo } from '../data/exerciseHow';
import { link, partnerOf, supersetsAllowed, supersetStep, unlink } from '../logic/superset';
import { getIdea, ideaDay } from '../data/ideas';
import { computeGame, workoutXp } from '../logic/game';
import { I, MUSCLE_GRAD, Sheet, Stepper, toast } from '../ui/common';
import { NEXT_TYPE, SetFields, SetHeader, TYPE_NAME, weightStep } from '../ui/SetFields';
import { cancelNotifications, haptic, N_REST, notifyOngoing, notifyRestAt, playRestEnd } from '../native';
import DayTags from '../ui/DayTags';
import { BadgeLine } from '../ui/Badge';
import Picker from './Picker';
import Stickman, { ExThumb } from '../ui/Stickman';
import { syncWorkoutHr } from '../App';

// ---------- minutnik przerwy (przetrwa przeładowanie) ----------
let restEnd = Number(localStorage.getItem('setbook_rest') || 0);
let restTotal = Number(localStorage.getItem('setbook_rest_total') || 0);
const restSubs = new Set<() => void>();
function setRest(endAt: number, total: number) {
  restEnd = endAt; restTotal = total;
  localStorage.setItem('setbook_rest', String(endAt));
  localStorage.setItem('setbook_rest_total', String(total));
  restSubs.forEach(f => f());
  if (endAt) notifyRestAt(endAt); else cancelNotifications([N_REST]);
}
const useRest = () => useSyncExternalStore(cb => { restSubs.add(cb); return () => restSubs.delete(cb); }, () => restEnd);

function useNow(ms = 1000) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), ms); return () => clearInterval(t); }, [ms]);
  return now;
}
const mmss = (s: number) => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');

export default function WorkoutScreen({ id, onFinished }: { id: string; onFinished: (w: Workout) => void }) {
  const w = useStore(s => s.workouts.find(x => x.id === id));
  const settings = useStore(s => s.settings);
  const [idx, setIdx] = useState(0);
  const [picker, setPicker] = useState<null | 'add' | 'swap'>(null);
  const [confirm, setConfirm] = useState<null | 'finish' | 'discard'>(null);
  const [plates, setPlates] = useState<number | null>(null);
  const [showTip, setShowTip] = useState(false);
  const [pairing, setPairing] = useState(false);
  const now = useNow();

  const cur = w?.exercises[Math.min(idx, (w?.exercises.length || 1) - 1)];
  const ex = cur ? getExercise(cur.exerciseId) : undefined;

  useEffect(() => {
    if (!w) return;
    const n = w.exercises.length;
    const doneSets = cur ? cur.sets.filter(s => s.done).length : 0;
    notifyOngoing(`${w.name} · ${Math.min(idx + 1, n)}/${n}`, ex ? `${ex.name} · seria ${Math.min(doneSets + 1, cur!.sets.length)}/${cur!.sets.length}` : 'Dodaj ćwiczenie');
  }, [w?.name, idx, ex?.id, cur?.sets.filter(s => s.done).length]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!w) return null;
  const elapsed = Math.floor((now - (w.startedAt || now)) / 1000);
  const plan = w.planId ? getPlan(w.planId) : undefined;
  const idea = getIdea(w.idea);
  const planDay = idea ? ideaDay(idea) : plan?.days.find(d => d.id === w.dayId);
  const restOf = (l?: ExerciseLog) => planDay?.exercises.find(e => e.exerciseId === l?.exerciseId)?.restSec || settings.restSec;
  const partner = cur && partnerOf(w, cur);
  const restFor = partner ? Math.max(restOf(cur), restOf(partner)) : restOf(cur);
  const goTo = (logId?: string) => setTimeout(() => {
    const list = getState().workouts.find(x => x.id === id)?.exercises || [];
    const i = logId ? list.findIndex(e => e.id === logId) : list.findIndex(e => e.sets.some(s => !s.done));
    if (i >= 0) setIdx(i);
  }, 600);

  const finish = () => {
    setRest(0, 0);
    const res = finishWorkout(w.id);
    if (res) { haptic('success'); onFinished(res); } else toast('Trening bez zaliczonych serii nie został zapisany.');
  };

  return (
    <div className="wo">
      <div className="wo-top">
        <div className="between">
          <button className="iconbtn" onClick={() => setConfirm('discard')} aria-label="Przerwij">{I.x}</button>
          <div className="center"><div className="display" style={{ fontSize: 16 }}>{w.name}</div><div className="mono tiny muted">{mmss(elapsed)} · {fmtTon(workoutTonnage(w, getState()))} · {w.exercises.reduce((a, e) => a + e.sets.filter(x => x.done).length, 0)}/{w.exercises.reduce((a, e) => a + e.sets.length, 0)} serii</div></div>
          <button className="btn or" onClick={() => setConfirm('finish')}>Zakończ</button>
        </div>
        <div className="wo-dots">{w.exercises.map((e, i) => <i key={e.id} onClick={() => setIdx(i)} className={i === idx ? 'cur' : e.sets.length && e.sets.every(s => s.done) ? 'done' : ''} style={{ backgroundImage: e.sets.length ? `linear-gradient(90deg, var(--or) ${e.sets.filter(x => x.done).length / e.sets.length * 100}%, transparent 0)` : undefined }} />)}</div>
      </div>

      <div className="wo-body">
        {cur && ex ? (
          <ExerciseBlock key={cur.id} w={w} log={cur} ex={ex} restFor={restFor} showRir={settings.showRir} autoRest={settings.autoRest}
            onPlates={setPlates} onTip={() => setShowTip(true)} onSwap={() => setPicker('swap')}
            partner={partner} onSuperset={supersetsAllowed(w) ? () => setPairing(true) : undefined} onGo={goTo}
            onRemove={() => { editWorkout(w.id, x => { unlink(x, cur.id); x.exercises = x.exercises.filter(e => e.id !== cur.id); }); setIdx(Math.max(0, idx - 1)); }}
            onAllDone={() => { if (idx < w.exercises.length - 1) setTimeout(() => setIdx(i => i + 1), 600); }} />
        ) : <div className="card center muted" style={{ padding: 30 }}>Brak ćwiczeń. Dodaj pierwsze.</div>}

        <div className="row mt12">
          <button className="btn" disabled={idx === 0} onClick={() => setIdx(idx - 1)}>{I.back}</button>
          <button className="btn grow" onClick={() => setPicker('add')}>+ Ćwiczenie</button>
          <button className="btn" disabled={idx >= w.exercises.length - 1} onClick={() => setIdx(idx + 1)}>{I.next}</button>
        </div>

        <div className="sec-title">Cały trening</div>
        {w.exercises.map((e, i) => {
          const x = getExercise(e.exerciseId);
          const d = e.sets.filter(s => s.done);
          return <div key={e.id} className="li" onClick={() => setIdx(i)} style={i === idx ? { borderColor: 'var(--or)' } : undefined}>
            <ExThumb ex={x} />
            <div className="grow"><div className="t">{x.name}</div><div className="s">{d.length ? d.map(s => taggedSetLabel(x, s)).join(' · ') : `${e.sets.length} serii do zrobienia`}</div></div>
            <span className="muted small">{d.length}/{e.sets.length}</span>
          </div>;
        })}
        <textarea className="mt8" rows={2} placeholder="Notatka do treningu (samopoczucie, technika…)" value={w.notes || ''} onChange={e => editWorkout(w.id, x => { x.notes = e.target.value; })} />
      </div>

      <RestBar next={(() => {
        const order = [...w.exercises.slice(idx), ...w.exercises.slice(0, idx)];
        for (const e of order) { const k = e.sets.findIndex(x => !x.done); if (k >= 0) { const x = getExercise(e.exerciseId); const st = e.sets[k]; return `${x.name} ${k + 1}/${e.sets.length}${st.w || st.reps ? ' · ' + (st.w ? fmt(st.w, 2) + ' kg × ' : '') + (st.reps || '') : ''}`; } }
        return 'ostatnia seria za Tobą, możesz kończyć';
      })()} />

      {picker && <Picker title={picker === 'swap' ? 'Zamień ćwiczenie' : 'Dodaj ćwiczenia'} muscle={picker === 'swap' ? ex?.muscle : undefined} multi={picker === 'add'}
        onClose={() => setPicker(null)}
        onPick={ids => {
          if (picker === 'swap' && cur) editWorkout(w.id, x => { const l = x.exercises.find(e => e.id === cur.id); if (l) { l.exerciseId = ids[0]; l.sets = l.sets.map(s => s.done ? s : { id: s.id, type: s.type, done: false }); } });
          else { editWorkout(w.id, x => { ids.forEach(eid => x.exercises.push(makeLog({ exerciseId: eid, sets: 3, repMin: 8, repMax: 12 }))); }); setIdx(w.exercises.length); }
          setPicker(null);
        }} />}

      {confirm && (
        <Sheet onClose={() => setConfirm(null)} title={confirm === 'finish' ? 'Zakończyć trening?' : 'Przerwać trening?'}>
          {confirm === 'finish' ? <>
            <p className="muted">Zapiszemy tylko zaliczone serie (✓). Puste serie znikną, więc nie zaburzą statystyk.</p>
            <button className="btn or block big" onClick={() => { setConfirm(null); finish(); }}>Zakończ i zapisz</button>
          </> : <>
            <p className="muted">Trening zostanie usunięty razem z wpisanymi seriami.</p>
            <button className="btn danger block" onClick={() => { setRest(0, 0); discardWorkout(w.id); }}>Usuń trening</button>
            <button className="btn block mt8" onClick={() => setConfirm(null)}>Wróć do treningu</button>
          </>}
        </Sheet>
      )}
      {pairing && cur && ex && <Sheet onClose={() => setPairing(false)} title="Superseria">
        <p className="small muted">{ex.name} na przemian z drugim ćwiczeniem. Przerwa włącza się dopiero po obu.</p>
        {w.exercises.filter(e => e.id !== cur.id).map(e => { const x = getExercise(e.exerciseId); return <button key={e.id} className="li" style={{ width: '100%', textAlign: 'left', ...(e.id === partner?.id ? { borderColor: 'var(--or)' } : {}) }} onClick={() => { editWorkout(w.id, y => link(y, cur.id, e.id)); setPairing(false); }}>
          <ExThumb ex={x} /><div className="grow"><div className="t">{x.name}{e.id === partner?.id ? ' ✓' : ''}</div><div className="s">{MUSCLE_LABEL[x.muscle]} · {e.sets.filter(s => s.done).length}/{e.sets.length} serii</div></div></button>; })}
        {w.exercises.length < 2 && <div className="muted small">Dodaj do treningu drugie ćwiczenie, żeby je połączyć.</div>}
        {partner && <button className="btn block mt8" onClick={() => { editWorkout(w.id, y => unlink(y, cur.id)); setPairing(false); }}>Rozłącz superserię</button>}
      </Sheet>}
      {plates !== null && <PlatesSheet initial={plates} onClose={() => setPlates(null)} />}
      {showTip && ex && <Sheet onClose={() => setShowTip(false)} title={ex.name}>
        <div className="center" style={{ background: '#101012', borderRadius: 16, padding: 8, marginBottom: 10 }}><div style={{ display: 'inline-block' }}><Stickman ex={ex} size={200} /></div></div>
        <p className="muted">{MUSCLE_LABEL[ex.muscle]}{ex.secondary.length ? ' + ' + ex.secondary.map(m => MUSCLE_LABEL[m]).join(', ') : ''} · {equipLabel(ex)}</p>
        {bwLine(ex, getState().profile.weight) && <p className="small muted">{bwLine(ex, getState().profile.weight)}</p>}
        {howTo(ex.id) && <p>{howTo(ex.id)}</p>}
        {ex.tip ? <p className="small">💡 {ex.tip}</p> : !howTo(ex.id) && <p>Kontrolowany ruch, pełny zakres, stabilny tułów. Ostatnie powtórzenie ma być trudne, ale technicznie czyste.</p>}
      </Sheet>}
    </div>
  );
}

function ExerciseBlock({ w, log, ex, restFor, showRir, autoRest, onPlates, onTip, onSwap, onRemove, onAllDone, partner, onSuperset, onGo }: {
  w: Workout; log: ExerciseLog; ex: Exercise; restFor: number; showRir: boolean; autoRest: boolean;
  onPlates: (n: number) => void; onTip: () => void; onSwap: () => void; onRemove: () => void; onAllDone: () => void;
  partner?: ExerciseLog; onSuperset?: () => void; onGo: (logId?: string) => void;
}) {
  const st = getState();
  const target = log.target || { sets: log.sets.length || 3, repMin: 8, repMax: 12 };
  // Wybór „Bez ciężaru / Z ciężarem”. Dopóki go nie zmienisz, jest tak, jak robiłeś to ćwiczenie ostatnio.
  const picked = canAddLoad(ex) && log.load !== undefined ? (log.load ? 'kg' : 'main') : undefined;
  const sug: Suggestion = useMemo(() => suggest(st, { exerciseId: ex.id, ...target }, w.id, picked), [ex.id, picked]); // eslint-disable-line react-hooks/exhaustive-deps
  const last = useMemo(() => lastSets(st, ex.id, w.id), [ex.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const pb = useMemo(() => personalBest(st, ex.id, w.id), [ex.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const [rirFor, setRirFor] = useState<string | null>(null);
  const lastWork = last.filter(s => s.type !== 'warmup' && s.type !== 'max' && !isFailed(s) && (!picked || laneOf(ex, s) === picked));

  const showW = ex.kind === 'bodyweight' || ex.kind === 'time' ? (picked ? picked === 'kg' : [...lastWork, ...log.sets].some(s => !!s.w)) : ex.kind !== 'cardio';
  const isCardio = ex.kind === 'cardio', isTime = ex.kind === 'time';
  const wStep = weightStep(ex);

  /** Podpowiedź (placeholder) dla serii: z sugestii lub z ostatniego treningu. Nigdy nie zapisywana sama z siebie. */
  const hint = (s: SetEntry, i: number) => {
    if (s.type === 'max' && !isCardio) {
      const best = bestSets(ex, [...Object.values(pb), ...log.sets.filter(x => x.id !== s.id)]);
      return { ...maxAttempt(ex, (showW && best.kg) || best.main, wStep), km: undefined };
    }
    const workIdx = log.sets.slice(0, i).filter(x => x.type !== 'warmup' && x.type !== 'max').length;
    const ls = s.type === 'warmup' ? undefined : lastWork[workIdx] || lastWork[lastWork.length - 1];
    const hw = s.type === 'warmup' || !showW ? undefined : sug.w ?? ls?.w;
    const hr = s.type === 'warmup' ? undefined : sug.reps ?? ls?.reps;
    const hs = sug.sec ?? ls?.sec;
    // Kolejna seria przejmuje ciężar z poprzedniej. Gdy był inny niż podpowiedź, przejmuje też powtórzenia, bo te z podpowiedzi dotyczyły innego ciężaru.
    const prev = s.type === 'warmup' || !showW ? undefined : previousSet(log.sets, i);
    if (prev && (prev.w || 0) !== (hw || 0)) return { w: ex.kind === 'bodyweight' ? prev.w || undefined : prev.w, reps: prev.reps, sec: isTime ? prev.sec : hs, km: ls?.km };
    return { w: hw, reps: hr, sec: hs, km: ls?.km };
  };

  const patch = (sid: string, p: Partial<SetEntry>) => editWorkout(w.id, x => { const l = x.exercises.find(e => e.id === log.id); const s = l?.sets.find(y => y.id === sid); if (s) Object.assign(s, p); });

  const tick = (s: SetEntry, i: number) => {
    if (s.done) { patch(s.id, { done: false }); return; }
    const h = hint(s, i);
    const p: Partial<SetEntry> = { done: true };
    if (isTime) { p.sec = s.sec ?? h.sec; p.w = s.w ?? h.w; }
    else if (isCardio) { p.sec = s.sec ?? h.sec; p.km = s.km ?? h.km; }
    else { p.reps = s.reps ?? h.reps; p.w = s.w ?? h.w; }
    const checked = checkSet(ex, { ...s, ...p });
    if (checked.error) { toast(checked.error); return; }
    Object.assign(p, checked.set);
    patch(s.id, p);
    haptic('light');
    const now: SetEntry = { ...s, ...p, done: true };
    const failed = p.reps === 0;
    if (failed) toast('Zapisano nieudaną próbę maksa. Rekord bez zmian.');
    const lane = laneOf(ex, now), old = pb[lane], sessionBest = bestSets(ex, log.sets.filter(x => x.id !== s.id))[lane];
    const beats = (b?: SetEntry) => !b || setScore(ex, now) > setScore(ex, b);
    if (!failed && s.type !== 'warmup' && old && beats(old) && beats(sessionBest)) { haptic('success'); toast((s.type === 'max' ? '🏆 Nowy maks: ' : '🏆 Nowy rekord: ') + recordLabel(ex, now) + '!'); }
    if (partner && s.type !== 'warmup') {
      const step = supersetStep(w, { ...log, sets: log.sets.map(x => x.id === s.id ? { ...x, ...p } : x) }, partner);
      if (!step.rest) setRest(0, 0);
      else if (autoRest) setRest(Date.now() + restFor * 1000, restFor);
      if (step.goTo !== log.id) onGo(step.goTo);
      return;
    }
    if (autoRest && s.type !== 'warmup') setRest(Date.now() + restFor * 1000, restFor);
    else if (autoRest) setRest(Date.now() + 60000, 60);
    const remaining = log.sets.filter(x => !x.done && x.id !== s.id).length;
    if (!remaining) onAllDone();
  };

  const setLoad = (load: boolean) => editWorkout(w.id, x => {
    const l = x.exercises.find(e => e.id === log.id);
    if (!l) return;
    l.load = load;
    if (!load) l.sets.forEach(s => { if (!s.done) delete s.w; });
  });

  const addWarmups = () => {
    const ws = warmupSets(sug.w ?? lastWork[0]?.w ?? 0, ex);
    if (!ws.length) { toast('Rozgrzewka niepotrzebna przy tym ciężarze'); return; }
    editWorkout(w.id, x => { const l = x.exercises.find(e => e.id === log.id); if (l) l.sets.unshift(...ws.map(v => ({ id: Math.random().toString(36).slice(2), w: v.w, reps: v.reps, type: 'warmup' as const, done: false }))); });
  };

  let workNo = 0;
  return (
    <>
      <div className={'wo-head ' + MUSCLE_GRAD[ex.muscle]}>
        <div className="stick"><Stickman ex={ex} size={104} /></div>
        <div className="mono tiny" style={{ color: '#ffd2b0', paddingRight: 112 }}>{MUSCLE_LABEL[ex.muscle]} · {equipLabel(ex)}</div>
        <div className="display" style={{ fontSize: 22, lineHeight: 1.1, marginTop: 3, paddingRight: 112, minHeight: 82 }}>{ex.name}</div>
        <div className="row mt8">
          <button className="chip" onClick={onTip}>{I.info} Technika</button>
          <button className="chip" onClick={onSwap}>{I.swap} Zamień</button>
          {ex.equip === 'sztanga' && <button className="chip" onClick={() => onPlates(sug.w || 60)}>🧮 Talerze</button>}
          <button className="chip ml-auto" onClick={onRemove} aria-label="Usuń ćwiczenie">{I.trash}</button>
        </div>
      </div>

      <div className="wo-info">
        <div><small>CEL</small>{target.sets} × {target.repMin === target.repMax ? target.repMin : target.repMin + '–' + target.repMax}{isTime ? ' s' : ''}</div>
        <div><small>REKORD</small>{recordsLabel(ex, pb)}</div>
        <div><small>OSTATNIO</small>{last.length ? last.filter(s => s.type !== 'warmup').map(s => taggedSetLabel(ex, s)).join(', ') : 'pierwszy raz'}</div>
        <div><small>PODPOWIEDŹ</small><span className={'k-' + sug.kind}>{sug.text}</span></div>
      </div>

      {canAddLoad(ex) && <div className="seg3 mb8" role="group" aria-label="Dodatkowy ciężar">
        <button className={'pill' + (!showW ? ' on' : '')} onClick={() => setLoad(false)}>Bez ciężaru</button>
        <button className={'pill' + (showW ? ' on' : '')} onClick={() => setLoad(true)}>Z ciężarem</button>
      </div>}
      <SetHeader ex={ex} last="✓" load={showW} />
      {log.sets.map((s, i) => {
        const h = hint(s, i);
        if (s.type !== 'warmup' && s.type !== 'max') workNo++;
        return (
          <div key={s.id}>
            <div className={'set t-' + s.type + (s.done ? ' done' : '') + (isFailed(s) ? ' fail' : '')}>
              <button className="type" onClick={() => patch(s.id, { type: NEXT_TYPE[s.type] })} title={TYPE_NAME[s.type]}>{SET_LETTER[s.type] || workNo}</button>
              <SetFields ex={ex} s={s} hint={h} load={showW} onChange={p => patch(s.id, p)} />
              <button className="ok" onClick={() => tick(s, i)} onContextMenu={e => { e.preventDefault(); setRirFor(s.id); }} aria-label="Zalicz serię">{isFailed(s) ? '✗' : '✓'}</button>
            </div>
            {showRir && s.done && s.type !== 'warmup' && (
              <div className="set"><span /><div className="rir">Zapas:{[0, 1, 2, 3, 4].map(r => <button key={r} className={s.rir === r ? 'on' : ''} onClick={() => patch(s.id, { rir: s.rir === r ? undefined : r })}>{r === 4 ? '4+' : r}</button>)}</div></div>
            )}
            {rirFor === s.id && <Sheet onClose={() => setRirFor(null)} title="Seria">
              <button className="btn block" onClick={() => { editWorkout(w.id, x => { const l = x.exercises.find(e => e.id === log.id); if (l) l.sets = l.sets.filter(y => y.id !== s.id); }); setRirFor(null); }}>Usuń serię</button>
            </Sheet>}
          </div>
        );
      })}
      <div className="row mt8">
        <button className="btn grow" onClick={() => addSet(w.id, log.id)}>+ Seria</button>
        <button className="btn" onClick={() => addSet(w.id, log.id, 'drop')}>+ Drop</button>
        {ex.kind === 'weight' && <button className="btn" onClick={addWarmups}>Rozgrzewka</button>}
        {log.sets.some(s => !s.done) && <button className="btn ghost" onClick={() => editWorkout(w.id, x => { const l = x.exercises.find(e => e.id === log.id); const k = l ? [...l.sets].reverse().findIndex(y => !y.done) : -1; if (l && k >= 0) l.sets.splice(l.sets.length - 1 - k, 1); })} aria-label="Usuń pustą serię">−</button>}
      </div>
      {onSuperset && <button className={'btn block mt8 small' + (partner ? ' or' : '')} onClick={onSuperset}>{partner ? '🔗 Superseria z: ' + getExercise(partner.exerciseId).name : '🔗 Połącz w superserię'}</button>}
      <div className="tiny muted mt8">Szare liczby to podpowiedzi. Naciśnij ✓, żeby je przyjąć, albo wpisz swoje. Kolejna seria przejmuje ciężar z poprzedniej. Dotknij numeru serii, aby zmienić typ: R rozgrzewka, D drop set, U do upadku, M test maksa. Nieudane podejście pod maksa: wpisz 0 powtórzeń i naciśnij ✓. Przytrzymaj ✓, aby usunąć serię.</div>
    </>
  );
}

function RestBar({ next }: { next?: string }) {
  const end = useRest();
  const now = useNow(250);
  const left = Math.max(0, Math.ceil((end - now) / 1000));
  const [alarmed, setAlarmed] = useState(false);
  useEffect(() => {
    if (end && left === 0 && !alarmed) { setAlarmed(true); haptic('success'); if (now - end < 3000) playRestEnd(); }
    if (left > 0 && alarmed) setAlarmed(false);
  }, [left, end, alarmed]);
  if (!end) return null;
  if (left === 0 && now - end > 30000) { setTimeout(() => setRest(0, 0)); return null; }
  return (
    <div className={'rest' + (left === 0 ? ' alarm' : '')}>
      <div className="bar" style={{ width: (restTotal ? (1 - left / restTotal) * 100 : 0) + '%' }} />
      <div className="row" style={{ maxWidth: 560, margin: '0 auto' }}>
        <div className="clock">{left === 0 ? 'START!' : mmss(left)}</div>
        <div className="grow small muted">{left === 0 ? 'Koniec przerwy, czas na serię' : 'Przerwa'}{next && <div className="tiny" style={{ color: 'var(--cream)' }}>Następna: {next}</div>}</div>
        <button className="btn" onClick={() => setRest(Math.max(Date.now(), end - 15000), restTotal)}>−15</button>
        <button className="btn" onClick={() => setRest(end + 15000, restTotal + 15)}>+15</button>
        <button className="btn cream" onClick={() => setRest(0, 0)}>Pomiń</button>
      </div>
    </div>
  );
}

const PLATE_COLOR: Record<number, string> = { 25: '#d33', 20: '#2f6bff', 15: '#e0b000', 10: '#2c9d55', 5: '#eee', 2.5: '#555', 1.25: '#888' };
export function PlatesSheet({ initial, onClose }: { initial: number; onClose: () => void }) {
  const [total, setTotal] = useState(initial);
  const [bar, setBar] = useState(20);
  const r = platesFor(total, bar);
  return (
    <Sheet onClose={onClose} title="Kalkulator talerzy">
      <label className="f">Ciężar całkowity (kg)</label>
      <Stepper value={total} onChange={v => setTotal(v || 0)} step={2.5} />
      <label className="f">Gryf</label>
      <div className="row">{[20, 15, 10].map(b => <button key={b} className={'pill' + (bar === b ? ' on' : '')} onClick={() => setBar(b)}>{b} kg</button>)}</div>
      <div className="mono tiny muted mt12">NA KAŻDĄ STRONĘ</div>
      {r ? <>
        <div className="plates">{r.out.length ? r.out.map((p, i) => <div key={i} className="plate" style={{ background: PLATE_COLOR[p], height: 30 + p * 1.6, color: p === 5 ? '#111' : '#fff' }}>{fmt(p, 2)}</div>) : <span className="muted">Sam gryf</span>}</div>
        <div className="small">{r.out.length ? r.out.map(p => fmt(p, 2)).join(' + ') + ' kg' : ''}{r.rest > 0 ? ` (brakuje ${fmt(r.rest, 2)} kg na stronę)` : ''}</div>
      </> : <div className="muted">Ciężar mniejszy niż gryf.</div>}
    </Sheet>
  );
}

// ---------- podsumowanie ----------
export function Summary({ workout, onClose }: { workout: Workout; onClose: () => void }) {
  const st = useStore(s => s);
  const g = useMemo(() => computeGame(st), [st]);
  const facts = g.facts.find(f => f.workout.id === workout.id);
  const xp = facts ? workoutXp(facts) : 0;
  const before = useMemo(() => computeGame({ ...st, workouts: st.workouts.filter(x => x.id !== workout.id) }), []); // eslint-disable-line react-hooks/exhaustive-deps
  const lvlUp = g.level > before.level;
  const newBadges = g.badges.filter((b, i) => b.rank > before.badges[i].rank);
  const tags = st.workouts.find(w => w.id === workout.id)?.tags;
  // Te odznaki użytkownik właśnie zobaczył, więc okno „Odblokowano” ich nie powtórzy.
  const close = () => { update(s => { s.game.badgeRank = { ...(s.game.badgeRank || Object.fromEntries(before.badges.map(b => [b.badge.id, b.rank]))), ...Object.fromEntries(newBadges.map(b => [b.badge.id, b.rank])) }; }); onClose(); };
  const sets = workout.exercises.reduce((n, e) => n + e.sets.filter(s => s.type !== 'warmup').length, 0);
  const mins = st.workouts.find(w => w.id === workout.id)?.minutes ?? workout.minutes ?? 0;
  const [dur, setDur] = useState(false);
  return (
    <div className="wo" style={{ zIndex: 50 }}>
      {dur && <DurationSheet id={workout.id} value={mins} onClose={() => setDur(false)} />}
      <div className="wo-body" style={{ paddingTop: 30 }}>
        <div className="sum pop">
          <div className="mono tiny or">TRENING ZALICZONY</div>
          <div className="display h2 mt8">{workout.name}</div>
          <div className="xp display">+{xp} XP</div>
          {lvlUp && <div className="lvlup display">AWANS! POZIOM {g.level}</div>}
          <div className="stats4">
            <div onClick={() => setDur(true)} style={{ cursor: 'pointer' }}><b>{mins}</b><small>min ({hoursLabel(mins || 0)}) ✎</small></div><div><b>{sets}</b><small>serii</small></div>
            <div><b>{fmtTon(facts?.tonnage || 0)}</b><small>tonaż</small></div><div><b>{facts?.prs.length || 0}</b><small>rekordy</small></div>
          </div>
          <HrBlock id={workout.id} />
          <button className="btn block mt8 small" onClick={() => setDur(true)}>⏱ Ustaw czas z zegarka</button>
          <div className="small muted">🔥 Seria: {g.streak.current} {g.streak.current === 1 ? "dzień" : "dni"} w planie · w tym tygodniu {g.streak.thisWeek}/{g.streak.target}</div>
        </div>
        <div className="sec-title">Jaki to był dzień?</div>
        <DayTags value={tags} onChange={v => update(s => { const w = s.workouts.find(x => x.id === workout.id); if (w) w.tags = v; })} />
        {facts && facts.prs.length > 0 && <>
          <div className="sec-title">🏆 Nowe rekordy</div>
          {facts.prs.map(p => { const x = getExercise(p.exerciseId); return <div key={p.to.id} className="li"><div className="grow"><div className="t">{x.name}</div><div className="s">{recordLabel(x, p.from)} → <b className="or">{recordLabel(x, p.to)}</b></div></div></div>; })}
        </>}
        {newBadges.length > 0 && <>
          <div className="sec-title">Odznaki: nowy poziom</div>
          {newBadges.map(b => <BadgeLine key={b.badge.id} b={b} />)}
        </>}
        <div className="sec-title">Co zrobiłeś</div>
        {workout.exercises.map(e => { const x = getExercise(e.exerciseId); return <div key={e.id} className="li"><ExThumb ex={x} /><div className="grow"><div className="t">{x.name}</div><div className="s">{e.sets.map(s => taggedSetLabel(x, s)).join(' · ')}</div></div></div>; })}
        <button className="btn or block big mt16" onClick={close}>Super, dalej!</button>
      </div>
    </div>
  );
}

/** Tętno i kalorie z zegarka dla treningu. Gdy zegarek nagrał trening, można przejąć jego czas. */
export function HrBlock({ id }: { id: string }) {
  const w = useStore(s => s.workouts.find(x => x.id === id));
  const connected = useStore(s => s.health.connected);
  const [busy, setBusy] = useState(false);
  if (!connected || !w) return null;
  const hr = w.hr;
  const fetchHr = async () => { setBusy(true); await syncWorkoutHr(id, false); setBusy(false); };
  return (
    <div className="mt8">
      {hr && (hr.avg || hr.kcal) ? <div className="stats3">
        <div><b>{hr.avg ?? '–'}</b><small>❤️ śr. tętno</small></div>
        <div><b>{hr.max ?? '–'}</b><small>max tętno</small></div>
        <div><b>{hr.kcal ?? '–'}</b><small>🔥 kcal</small></div>
      </div> : null}
      {hr?.watchMin && hr.watchMin !== w.minutes && <button className="btn block small mt8" onClick={() => { update(s => { const x = s.workouts.find(y => y.id === id); if (x) x.minutes = hr.watchMin; }); toast('Zapisano czas z zegarka: ' + fmtMin(hr.watchMin)); }}>⌚ Zegarek nagrał {fmtMin(hr.watchMin)} · użyj tego czasu</button>}
      {!(hr && (hr.avg || hr.kcal)) && <button className="btn block small" disabled={busy} onClick={fetchHr}>{busy ? 'Pobieram…' : '❤️ Pobierz tętno i kalorie z zegarka'}</button>}
    </div>
  );
}

/** Ręczne ustawienie czasu trwania treningu (np. z zegarka) pokrętłem minut. */
export function DurationSheet({ id, value, onClose }: { id: string; value: number; onClose: () => void }) {
  const [m, setM] = useState(Math.max(5, value || 60));
  return (
    <Sheet onClose={onClose} title="⏱ Czas trwania treningu">
      <p className="small muted">Wpisz czas z zegarka (np. z treningu siłowego). Zapisze się do statystyk.</p>
      <MinuteDial value={m} onChange={setM} min={5} max={360} />
      <button className="btn or block big mt12" onClick={() => { update(s => { const w = s.workouts.find(x => x.id === id); if (w) w.minutes = m; }); toast('Zapisano czas: ' + fmtMin(m)); onClose(); }}>Zapisz {fmtMin(m)}</button>
    </Sheet>
  );
}
