import { powerIndex } from '../logic/power';
import { fmtMin, hoursLabel } from '../ui/Dial';
import { DurationSheet, HrBlock } from './Workout';
import { Insights } from './Insights';
import EditWorkout from './EditWorkout';
import { useMemo, useState } from 'react';
import Stickman, { ExThumb } from '../ui/Stickman';
import { useStore, getExercise, finishedWorkouts, update, todayStr, parseDate } from '../store';
import { computeGame, weekKey, mondayOf } from '../logic/game';
import { bestSets, exerciseHistory, fmt, fmtTon, isFailed, isScored, recordLabel, recordsLabel, recoveryMap, strengthKg, strengthSeries, taggedSetLabel, weeklySetsPerMuscle, workoutTonnage } from '../logic/training';
import { bwLine, type Lane } from '../logic/strength';
import { howTo } from '../data/exerciseHow';
import { MUSCLE_LABEL, equipLabel, type Muscle } from '../data/exercises';
import { BarChart, LineChart, NumInput, Sheet, toast } from '../ui/common';
import { deleteWorkout } from '../logic/ops';
import { healthSaveWeight } from '../health';
import type { Workout } from '../types';

const MONTHS = ['sty', 'lut', 'mar', 'kwi', 'maj', 'cze', 'lip', 'sie', 'wrz', 'paź', 'lis', 'gru'];
const short = (d: string) => { const x = parseDate(d); return x.getDate() + ' ' + MONTHS[x.getMonth()]; };

export default function Progress() {
  const [how, setHow] = useState(false);
  const [dur, setDur] = useState<string | null>(null);
  const [insights, setInsights] = useState(false);
  const st = useStore(s => s);
  const g = useMemo(() => computeGame(st), [st]);
  const ws = useMemo(() => finishedWorkouts(st).slice().sort((a, b) => b.date.localeCompare(a.date)), [st]);
  const [ex, setEx] = useState<string>('');
  const [open, setOpen] = useState<Workout | null>(null);
  const [edit, setEdit] = useState<Workout | null>(null);
  const [hist, setHist] = useState<string | null>(null);
  const [weight, setWeight] = useState<number | undefined>(undefined);
  const [muscle, setMuscle] = useState<Muscle | null>(null);
  const [prsOpen, setPrsOpen] = useState(false);
  const jump = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  const [month, setMonth] = useState(() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1); });

  const used = useMemo(() => {
    const cnt = new Map<string, number>();
    ws.forEach(w => w.exercises.forEach(e => cnt.set(e.exerciseId, (cnt.get(e.exerciseId) || 0) + 1)));
    return Array.from(cnt.entries()).sort((a, b) => b[1] - a[1]).map(([id]) => id);
  }, [ws]);
  const full = !ex || ex === '__all';
  const sel = full ? (used[0] || '') : ex;
  const power = useMemo(() => powerIndex(st), [st]);
  const selEx = sel ? getExercise(sel) : undefined;

  const weeks = useMemo(() => {
    const out: { label: string; value: number; hi?: boolean }[] = [];
    const mon = mondayOf(new Date());
    for (let i = 7; i >= 0; i--) {
      const d = new Date(mon); d.setDate(d.getDate() - i * 7);
      const k = weekKey(d);
      const ton = ws.filter(w => weekKey(parseDate(w.date)) === k).reduce((s, w) => s + workoutTonnage(w, st), 0);
      out.push({ label: d.getDate() + '.' + (d.getMonth() + 1), value: Math.round(ton / 100) / 10, hi: i === 0 });
    }
    return out;
  }, [ws, st]);

  const vol = useMemo(() => weeklySetsPerMuscle(st), [st]);
  const rec = useMemo(() => recoveryMap(st), [st]);
  const muscles: Muscle[] = ['klatka', 'plecy', 'barki', 'biceps', 'triceps', 'brzuch', 'czworoglowe', 'dwuglowe', 'posladki', 'lydki', 'kaptury', 'przedramiona'];
  const days = new Set(ws.map(w => w.date));
  const first = (month.getDay() + 6) % 7;
  const dim = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const avgMin = ws.filter(w => w.minutes && w.minutes <= 360).reduce((s, w, _i, a) => s + (w.minutes || 0) / a.length, 0);

  return (
    <>
      <div className="topbar"><h1 className="h2 display">Progres</h1></div>

      <button className="card row" style={{ width: '100%', textAlign: 'left', borderColor: 'var(--or-line)' }} onClick={() => setInsights(true)}>
        <span style={{ fontSize: 28 }}>📊</span><span className="grow"><b>Analiza</b><br /><span className="tiny muted">Czas, zadania z tygodnia, droga 66 dni</span></span><span className="or">›</span>
      </button>
      {insights && <Insights onClose={() => setInsights(false)} />}

      <div className="panel">
        <div className="row"><span style={{ fontSize: 34 }}>{g.cls.icon}</span><div><div className="mono tiny or">TWÓJ TYP ZAWODNIKA</div><div className="display h3">{g.cls.name}</div></div></div>
        <p className="small muted">{g.cls.why}</p>
        {g.attrs.map(a => <div key={a.key} className="attr"><span className="k">{a.key}</span><span className="n">{a.name}<div className="tiny muted">{a.hint}</div></span><span className="v display">{a.value}</span></div>)}
      </div>

      <div className="stats4 tap">
        <div onClick={() => jump('p-hist')}><b>{g.sessions}</b><small>treningów ›</small></div><div onClick={() => jump('p-ton')}><b>{fmtTon(g.totalTonnage)}</b><small>tonaż ›</small></div>
        <div onClick={() => setPrsOpen(true)}><b>{g.prs}</b><small>rekordów ›</small></div><div onClick={() => jump('p-hist')}><b>{Math.round(avgMin) || '–'}</b><small>śr. min{avgMin ? ' (' + hoursLabel(Math.round(avgMin)) + ')' : ''} ›</small></div>
      </div>

      <div className="sec-title">Siła w czasie</div>
      <div className="card">
        {used.length ? <>
          <div className="pills mb8"><button className={'pill' + (full ? ' on' : '')} onClick={() => setEx('__all')}>💪 Całe ciało</button>{used.slice(0, 12).map(id => <button key={id} className={'pill' + (!full && id === sel ? ' on' : '')} onClick={() => setEx(id)}>{getExercise(id).name.split(' (')[0]}</button>)}</div>
          {full ? <>
            <div className="between"><div><div className="tiny muted">INDEKS SIŁY CAŁEGO CIAŁA</div><div className="display" style={{ fontSize: 30 }}>{power.points.length ? Math.round(power.points[power.points.length - 1].index) : 100}</div></div>
              <div style={{ textAlign: 'right' }}><div className={'chip' + (power.change4w > 1 ? ' or' : '')}>{power.change4w > 1 ? '📈 Nabierasz mocy' : power.change4w < -1 ? '📉 Spadek' : '➡️ Stabilnie'}</div><div className="tiny muted mt8">{power.change4w >= 0 ? '+' : ''}{String(power.change4w).replace('.', ',')}% w 4 tyg. · {power.changeAll >= 0 ? '+' : ''}{String(power.changeAll).replace('.', ',')}% od startu</div></div></div>
            <LineChart points={power.points.map(p => ({ x: p.label, y: p.index }))} empty="Wykres pojawi się po treningach z dwóch różnych tygodni." />
            {power.change4w < -1 && <div className="small mt8">Siła spada od kilku tygodni. Sprawdź sen, białko i czy nie trenujesz za często bez przerwy.</div>}
            {power.movers.length > 0 && <div className="mt8">
              <div className="tiny muted">NAJWIĘKSZY POSTĘP</div>
              {power.movers.slice(0, 3).map(m => <div key={m.name} className="between small mt8" onClick={() => setHist(m.id)}><span>{m.name}</span><b className={m.pct > 0 ? 'or' : ''}>{m.pct >= 0 ? '+' : ''}{m.pct}%</b></div>)}
              {power.movers.length > 3 && power.movers[power.movers.length - 1].pct < 0 && <><div className="tiny muted mt12">DO POPRAWY</div>{power.movers.filter(m => m.pct < 0).slice(-2).map(m => <div key={m.name} className="between small mt8" onClick={() => setHist(m.id)}><span>{m.name}</span><b>{m.pct}%</b></div>)}</>}
            </div>}
            <button className="btn block mt12 small" onClick={() => setHow(true)}>Jak to liczymy? ›</button>
          </> : <>
            <StrengthChart key={sel} id={sel} />
            <button className="btn block mt8" onClick={() => setHist(sel)}>Historia: {selEx?.name}</button>
          </>}
        </> : <div className="muted small">Wykresy pojawią się po pierwszym treningu.</div>}
      </div>
      {how && <Sheet onClose={() => setHow(false)} title="Jak liczymy siłę całego ciała">
        <p className="small"><b>1. Ciężar serii.</b> Do ćwiczeń z masą ciała doliczamy tę część masy, którą naprawdę podnosisz, plus dodatkowe kilogramy z plecaka albo gumy. Pompki to ok. 64% masy ciała (z nogami wyżej 74%, z rękami wyżej 55%). Podciąganie i dipy to ok. 95%, a przysiad bez sztangi ok. 88%. Sztanga, hantle, wyciągi i maszyny liczą tylko swój ciężar.</p>
        <p className="small"><b>2. Siła z powtórzeń.</b> Z ciężaru i liczby powtórzeń liczymy szacowany maksymalny ciężar na 1 powtórzenie (wzór Wathana). Jest dokładny także przy wielu powtórzeniach. Serie z dodatkowym ciężarem porównujemy tylko z seriami z ciężarem, a serie bez ciężaru z seriami bez ciężaru.</p>
        <p className="small"><b>3. Uczciwe sumowanie.</b> Każde ćwiczenie porównujemy tylko z nim samym (postęp w %), więc ciężki martwy ciąg nie przytłacza pompek. Co tydzień liczymy średnią zmianę ćwiczeń, które robiłeś w obu okresach. Wielostawowe mają wagę 1, izolowane 0,5. Najlepszy wynik bierzemy z 4 tygodni, żeby plan A/B się wyrównał. Start = 100.</p>
        <p className="small"><b>Pomijamy</b> ćwiczenia na czas, cardio i gumy, bo nie znamy ich oporu.</p>
        <p className="tiny muted">Źródła: Ebben W.P. i in. (2011), J Strength Cond Res 25(10): siły w pompkach. LeSuer D.A. i in. (1997), J Strength Cond Res 11(4): dokładność wzorów na 1RM (Wathan). Winter D.A., Biomechanics and Motor Control of Human Movement: masa segmentów ciała.</p>
      </Sheet>}

      <div className="sec-title" id="p-ton">Tonaż tygodniowy (t)</div>
      <div className="card"><BarChart bars={weeks} /></div>

      <div className="sec-title">Partie mięśniowe w tym tygodniu</div>
      <div className="card">
        <div className="tiny muted mb8">Serie robocze na partię (cel 10–20 na tydzień) i regeneracja. Dotknij partii, żeby zobaczyć ćwiczenia i kiedy ją trenowałeś.</div>
        {muscles.map(m => { const v = Math.round(vol[m] || 0); const r = rec[m]; const c = r >= 85 ? 'var(--green)' : r >= 55 ? '#e0b000' : 'var(--red)'; return <div key={m} className="row small tap-row" style={{ padding: '5px 0' }} onClick={() => setMuscle(m)}><span style={{ width: 96 }}>{MUSCLE_LABEL[m]}</span><div className="grow" style={{ height: 8, background: 'var(--track)', borderRadius: 4, overflow: 'hidden' }}><div style={{ width: Math.min(100, v / 20 * 100) + '%', height: '100%', background: v >= 10 ? 'var(--green)' : 'var(--or)' }} /></div><b style={{ width: 24, textAlign: 'right' }}>{v}</b><span style={{ width: 42, textAlign: 'right', color: c, fontWeight: 800 }}>{r}%</span></div>; })}
        <div className="tiny muted mt8">Liczba = serie w tym tygodniu · % = regeneracja (zielony: gotowa do treningu).</div>
      </div>

      <div className="sec-title">Masa ciała</div>
      <div className="card">
        <LineChart points={st.body.slice(-30).map(b => ({ x: short(b.date), y: b.weight }))} unit=" kg" empty="Wpisz wagę co kilka dni (albo połącz zegarek), a tu pojawi się wykres." />
        <div className="row mt8">
          <NumInput value={weight} onChange={setWeight} placeholder={st.profile.weight ? fmt(st.profile.weight) + ' kg' : 'Waga dziś (kg)'} />
          <button className="btn or" onClick={() => {
            if (!weight) return;
            const d = todayStr();
            update(s => { s.body = s.body.filter(b => b.date !== d); s.body.push({ date: d, weight }); s.body.sort((a, b) => a.date.localeCompare(b.date)); s.profile.weight = weight; });
            if (st.health.connected) healthSaveWeight(weight);
            setWeight(undefined); toast('Zapisano wagę');
          }}>Zapisz</button>
        </div>
        {st.profile.targetWeight && st.profile.weight && <div className="small muted mt8">Cel: {fmt(st.profile.targetWeight)} kg · zostało {fmt(Math.abs(st.profile.targetWeight - st.profile.weight))} kg</div>}
      </div>

      <div className="sec-title">Kalendarz</div>
      <div className="card">
        <div className="between mb8">
          <button className="btn" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))}>‹</button>
          <b>{['Styczeń', 'Luty', 'Marzec', 'Kwiecień', 'Maj', 'Czerwiec', 'Lipiec', 'Sierpień', 'Wrzesień', 'Październik', 'Listopad', 'Grudzień'][month.getMonth()]} {month.getFullYear()}</b>
          <button className="btn" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))}>›</button>
        </div>
        <div className="cal">
          {['Pn', 'Wt', 'Śr', 'Cz', 'Pt', 'Sb', 'Nd'].map(d => <div key={d} className="empty tiny">{d}</div>)}
          {Array.from({ length: first }, (_, i) => <div key={'e' + i} className="empty" />)}
          {Array.from({ length: dim }, (_, i) => { const ds = todayStr(new Date(month.getFullYear(), month.getMonth(), i + 1)); return <div key={ds} className={(days.has(ds) ? 'on ' : '') + (ds === todayStr() ? 'today' : '')} onClick={() => { const w = ws.find(x => x.date === ds); if (w) setOpen(w); }}>{i + 1}</div>; })}
        </div>
      </div>

      <div className="sec-title" id="p-hist">Historia treningów</div>
      {ws.slice(0, 60).map(w => (
        <div key={w.id} className="li" onClick={() => setOpen(w)}>
          <div className="ico" style={{ background: 'var(--or-dim)', fontSize: 13, fontWeight: 900, color: 'var(--or2)' }}>{parseDate(w.date).getDate()}<br /></div>
          <div className="grow"><div className="t">{w.name}</div><div className="s">{short(w.date)} · {w.exercises.length} ćw. · {workoutTonnage(w, st) > 0 ? fmtTon(workoutTonnage(w, st)) : w.exercises.reduce((n, e) => n + e.sets.filter(x => x.done).reduce((r, x) => r + (x.reps || 0), 0), 0) + ' powt.'}{w.minutes ? ' · ' + fmtMin(w.minutes) : ''}{w.hr?.avg ? ' · ❤️ ' + w.hr.avg : ''}</div></div>
        </div>
      ))}
      {!ws.length && <div className="card muted small">Tu pojawią się Twoje treningi.</div>}

      {open && <Sheet onClose={() => setOpen(null)} title={open.name + ' · ' + short(open.date)}>
        <div className="muted small mb8">{fmtTon(workoutTonnage(open, st))}{open.legacy ? ' · ze starej wersji' : ''}</div>
        <button className="btn or block mb8" onClick={() => { setEdit(st.workouts.find(x => x.id === open.id) || open); setOpen(null); }}>Popraw trening</button>
        <button className="btn block small mb8" onClick={() => setDur(open.id)}>⏱ Czas: {fmtMin(st.workouts.find(x => x.id === open.id)?.minutes)} · zmień</button>
        <HrBlock id={open.id} />
        {open.exercises.map(e => { const x = getExercise(e.exerciseId); return <div key={e.id} className="li" onClick={() => setHist(e.exerciseId)}><ExThumb ex={x} /><div className="grow"><div className="t">{x.name}</div><div className="s">{e.sets.map(s => taggedSetLabel(x, s)).join(' · ')}</div></div></div>; })}
        {open.notes && <div className="card small mt8">📝 {open.notes}</div>}
        <DeleteButton onDelete={() => { deleteWorkout(open.id); setOpen(null); toast('Usunięto trening'); }} />
      </Sheet>}
      {edit && <EditWorkout workout={edit} title={edit.name + ' · ' + short(edit.date)} onClose={saved => { setOpen(saved || edit); setEdit(null); }} />}
      {dur && <DurationSheet id={dur} value={st.workouts.find(x => x.id === dur)?.minutes || 60} onClose={() => setDur(null)} />}
      {hist && <ExerciseHistory id={hist} onClose={() => setHist(null)} />}
      {muscle && <MuscleSheet m={muscle} sets={Math.round(vol[muscle] || 0)} rec={rec[muscle]} onClose={() => setMuscle(null)} onEx={id => { setMuscle(null); setHist(id); }} />}
      {prsOpen && <Sheet onClose={() => setPrsOpen(false)} title={'🏆 Rekordy (' + g.prs + ')'}>
        {g.facts.slice().reverse().flatMap(f => f.prs.map(p => ({ f, p }))).map(({ f, p }, i) => { const x = getExercise(p.exerciseId); return <div key={i} className="li" onClick={() => { setPrsOpen(false); setHist(p.exerciseId); }}><ExThumb ex={x} /><div className="grow"><div className="t">{x.name}</div><div className="s">{short(f.workout.date)} · {recordLabel(x, p.from)} → <b className="or">{recordLabel(x, p.to)}</b></div></div></div>; })}
        {g.prs === 0 && <div className="muted small">Pierwszy rekord pojawi się, gdy przy którymś ćwiczeniu zrobisz więcej niż ostatnio.</div>}
      </Sheet>}
    </>
  );
}

function DeleteButton({ onDelete }: { onDelete: () => void }) {
  const [sure, setSure] = useState(false);
  return sure ? <button className="btn danger block mt12" onClick={onDelete}>Na pewno usuń ten trening</button> : <button className="btn ghost block mt12 muted" onClick={() => setSure(true)}>Usuń trening…</button>;
}

/** Wykres ćwiczenia. Przy masie ciała serie z ciężarem i bez są osobno, bo 15 powtórzeń bez ciężaru to inna próba niż +10 kg × 5. */
function StrengthChart({ id }: { id: string }) {
  const st = useStore(s => s);
  const kg = useMemo(() => strengthSeries(st, id, 'kg'), [st, id]);
  const main = useMemo(() => strengthSeries(st, id), [st, id]);
  const both = kg.points.length > 0 && main.points.length > 0;
  const [pick, setPick] = useState<Lane>(kg.points.length > 1 || !main.points.length ? 'kg' : 'main');
  const s = kg.points.length && (pick === 'kg' || !main.points.length) ? kg : main;
  return <>
    {both && <div className="pills mb8">{([['kg', 'Z ciężarem'], ['main', 'Bez ciężaru']] as [Lane, string][]).map(([k, t]) => <button key={k} className={'pill' + (pick === k ? ' on' : '')} onClick={() => setPick(k)}>{t}</button>)}</div>}
    <div className="tiny muted mb8">{s.note}</div>
    <LineChart points={s.points.map(p => ({ x: short(p.date), y: p.y }))} unit={s.unit} />
  </>;
}

export function ExerciseHistory({ id, onClose }: { id: string; onClose: () => void }) {
  const st = useStore(s => s);
  const ex = getExercise(id, st);
  const h = exerciseHistory(st, id);
  const bw = st.profile.weight || 75;
  const scored = h.filter(x => x.sets.some(isScored));
  const tries = h.flatMap(x => x.sets).filter(s => s.type === 'max' || (isFailed(s) && s.type !== 'warmup'));
  const missed = tries.filter(isFailed).length;
  const best = bestSets(ex, scored.slice().reverse().flatMap(x => x.sets));
  const best1 = Math.max(0, ...h.map(x => strengthKg(ex, x.sets, bw)));
  return (
    <Sheet onClose={onClose} title={ex.name}>
      <div className="row" style={{ alignItems: 'flex-start' }}>
        <div className="ico stk" style={{ width: 110, height: 110, flexShrink: 0 }}><Stickman ex={ex} size={110} thick /></div>
        <div className="grow small"><div className="muted">{[ex.muscle, ...ex.secondary].map(m => MUSCLE_LABEL[m]).join(', ')}<br />{equipLabel(ex)}</div>{bwLine(ex, st.profile.weight) && <div className="mt8 muted">{bwLine(ex, st.profile.weight)}</div>}</div>
      </div>
      {howTo(ex.id) && <div className="mt12"><b className="small">Jak to zrobić</b><p style={{ margin: '4px 0 0' }}>{howTo(ex.id)}</p></div>}
      {ex.tip && <div className="mt8 small">💡 {ex.tip}</div>}
      <div className="stats3 mt12">
        <div><b>{recordsLabel(ex, best)}</b><small>rekord</small></div>
        <div><b>{best1 ? fmt(best1) : '–'}</b><small>szac. 1RM</small></div>
        <div><b>{h.length}</b><small>sesji</small></div>
      </div>
      {tries.length > 0 && <div className="stats3 mt8">
        <div><b>{tries.length}</b><small>próby maksa</small></div>
        <div><b>{tries.length - missed}</b><small>udane</small></div>
        <div><b>{missed}</b><small>nieudane</small></div>
      </div>}
      <div className="mt12"><StrengthChart id={id} /></div>
      {h.map(x => <div key={x.workoutId} className="li"><div className="grow"><div className="t">{short(x.date)}</div><div className="s">{x.sets.map(s => taggedSetLabel(ex, s)).join(' · ')}</div></div></div>)}
      {!h.length && <div className="muted small mt12">Jeszcze nie robiłeś tego ćwiczenia.</div>}
    </Sheet>
  );
}

function MuscleSheet({ m, sets, rec, onClose, onEx }: { m: Muscle; sets: number; rec: number; onClose: () => void; onEx: (id: string) => void }) {
  const st = useStore(s => s);
  const since = new Date(); since.setDate(since.getDate() - 28);
  const cs = todayStr(since);
  const rows = new Map<string, { last: string; sets: number }>();
  let last = '';
  finishedWorkouts(st).forEach(w => w.exercises.forEach(e => {
    const x = getExercise(e.exerciseId, st);
    if (x.muscle !== m) return;
    const n = e.sets.filter(s => s.done).length;
    if (!n) return;
    if (w.date > last) last = w.date;
    if (w.date < cs) return;
    const r = rows.get(e.exerciseId) || { last: '', sets: 0 };
    r.sets += n; if (w.date > r.last) r.last = w.date;
    rows.set(e.exerciseId, r);
  }));
  const list = Array.from(rows.entries()).sort((a, b) => b[1].last.localeCompare(a[1].last));
  const advice = rec < 55 ? 'Jeszcze się regeneruje. Daj jej 1–2 dni albo zrób lżej.' : sets < 10 ? `Brakuje ${10 - sets} serii do minimum 10 w tym tygodniu.` : sets > 20 ? 'Ponad 20 serii: to dużo, pilnuj regeneracji.' : 'Objętość w normie. Tak trzymaj.';
  return (
    <Sheet onClose={onClose} title={MUSCLE_LABEL[m]}>
      <div className="stats3"><div><b>{sets}</b><small>serii w tym tyg.</small></div><div><b>{rec}%</b><small>regeneracja</small></div><div><b>{last ? short(last) : '–'}</b><small>ostatnio</small></div></div>
      <div className="small mt12">{advice}</div>
      <div className="sec-title">Ćwiczenia z 4 tygodni</div>
      {list.map(([id, r]) => { const x = getExercise(id, st); return <div key={id} className="li" onClick={() => onEx(id)}><ExThumb ex={x} /><div className="grow"><div className="t">{x.name}</div><div className="s">{r.sets} serii · ostatnio {short(r.last)}</div></div></div>; })}
      {!list.length && <div className="muted small">Brak ćwiczeń na tę partię w ostatnich 4 tygodniach.</div>}
    </Sheet>
  );
}
