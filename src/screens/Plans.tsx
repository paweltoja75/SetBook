import { useState } from 'react';
import { ExThumb } from '../ui/Stickman';
import { useStore, update, uid, getExercise } from '../store';
import type { Plan, PlanDay, PlanExercise } from '../types';
import { estimateMinutes } from '../logic/training';
import { EXERCISES, MUSCLE_LABEL, equipLabel, type Exercise } from '../data/exercises';
import { PRESET_GROUPS } from '../data/presets';
import { startPlanDay } from '../logic/ops';
import { haptic } from '../native';
import { I, NumInput, Sheet, toast } from '../ui/common';
import Picker from './Picker';
import { adaptToHome } from '../logic/home';
import { IdeasSheet } from './Ideas';
import { ExerciseHistory } from './Progress';

/** Plany, które już są domowe albo oszczędzają bolące miejsce. Podmiana ćwiczeń (np. suwnicy na przysiad z plecakiem) popsułaby ich sens. */
const NO_HOME_VERSION = /^preset_(home|pain|easy|bands|bar_only)/;

export default function Plans() {
  const plans = useStore(s => s.plans);
  const activeId = useStore(s => s.activePlanId);
  const homeId = useStore(s => s.settings.homePlanId);
  const [edit, setEdit] = useState<Plan | null>(null);
  const [ideas, setIdeas] = useState(false);
  const [browse, setBrowse] = useState(false);
  const [hist, setHist] = useState<string | null>(null);
  const [slot, setSlot] = useState<null | 'gym' | 'home'>(null);
  const gym = plans.find(p => p.id === activeId), homeP = homeId && homeId !== activeId ? plans.find(p => p.id === homeId) : undefined;
  const pickSlot = (id?: string) => {
    update(s => {
      if (slot === 'gym' && id) { s.activePlanId = id; if (s.settings.homePlanId === id) s.settings.homePlanId = undefined; }
      if (slot === 'home') s.settings.homePlanId = id;
    });
    const n = plans.find(p => p.id === id)?.name;
    toast(slot === 'gym' ? '🏋️ Siłownia: ' + n : id ? '🏠 Dom: ' + n : 'Bez planu domowego');
    setSlot(null);
  };
  const busy = useStore(s => !!s.activeWorkoutId);
  const inUse = (p: Plan) => p.id === activeId || p.id === homeId;
  // Programy, których używasz, są na górze razem z własnymi. Reszta jest zwinięta w grupach.
  const own = plans.filter(p => !p.preset || inUse(p)).sort((a, b) => Number(inUse(b)) - Number(inUse(a)));
  const presets = plans.filter(p => p.preset && !inUse(p));
  const grouped = new Set(PRESET_GROUPS.flatMap(g => g.ids));
  const groups = [...PRESET_GROUPS.map(g => ({ name: g.name, note: g.note, list: g.ids.map(id => presets.find(p => p.id === id)).filter((p): p is Plan => !!p) })),
    { name: 'Pozostałe', note: undefined, list: presets.filter(p => !grouped.has(p.id)) }].filter(g => g.list.length);

  const newPlan = () => setEdit({ id: 'plan_' + uid(), name: 'Mój plan', days: [{ id: 'D1', name: 'Dzień 1', exercises: [] }] });
  const copy = (p: Plan) => setEdit({ ...structuredClone(p), id: 'plan_' + uid(), name: p.name + ' (moja wersja)', preset: false });

  const slotRow = (p: Plan) => {
    const on = p.id === (slot === 'gym' ? activeId : homeId);
    return <button key={p.id} className="li" style={{ width: '100%', textAlign: 'left', ...(on ? { borderColor: 'var(--or)' } : {}) }} onClick={() => pickSlot(p.id)}><div className="grow"><div className="t">{p.name}{on ? ' ✓' : ''}</div><div className="s">{p.days.map(d => d.name).join(' · ')}</div></div></button>;
  };

  const card = (p: Plan) => (
    <div key={p.id} className="card" style={p.id === activeId ? { borderColor: 'var(--or)' } : undefined}>
      <div className="between">
        <div className="grow"><div className="h3 display">{p.name}</div><div className="muted small">{p.days.length} {p.days.length === 1 ? 'dzień' : 'dni'} · {p.days.map(d => d.name).join(' · ')}</div></div>
        {p.id === activeId && <span className="chip or">🏋️ GŁÓWNY · SIŁOWNIA</span>}
        {p.id === homeId && p.id !== activeId && <span className="chip or">🏠 GŁÓWNY · DOM</span>}
      </div>
      {p.description && <p className="small muted">{p.description}</p>}
      <div className="row mt8 wrap">
        {p.id !== activeId && <button className="btn or" onClick={() => { update(s => { s.activePlanId = p.id; if (s.settings.homePlanId === p.id) s.settings.homePlanId = undefined; }); toast('🏋️ Główny plan (siłownia): ' + p.name); }}>🏋️ Główny siłownia</button>}
        {p.id !== activeId && (p.id === homeId
          ? <button className="btn" onClick={() => { update(s => { s.settings.homePlanId = undefined; }); toast('Usunięto plan domowy z ekranu Dziś'); }}>🏠 Zdejmij z Dziś</button>
          : <button className="btn" onClick={() => { update(s => { s.settings.homePlanId = p.id; }); toast('🏠 Główny plan domowy: ' + p.name + '. Jego dni są na ekranie Dziś obok siłowni.'); }}>🏠 Główny dom</button>)}
        {!NO_HOME_VERSION.test(p.id) && !p.name.endsWith(' (dom)') && <button className="btn" onClick={() => {
          const { plan, swapped } = adaptToHome(p, 'plan_' + uid());
          update(s => { s.plans.push(plan); s.settings.homePlanId = plan.id; });
          toast(`🏠 Utworzono „${plan.name}”: ${swapped} ćwiczeń podmienionych na domowe. Jest na ekranie Dziś; możesz go edytować.`, 5000);
        }}>🏠 Dopasuj do domu</button>}
        {p.preset ? <button className="btn" onClick={() => copy(p)}>Kopiuj i edytuj</button> : <button className="btn" onClick={() => setEdit(structuredClone(p))}>Edytuj</button>}
        <details style={{ flexBasis: '100%' }}><summary className="small muted" style={{ padding: '10px 4px' }}>Ćwiczenia i start</summary>
          {p.days.map(d => <div key={d.id} className="mt8"><b className="small">{d.name}</b> <span className="muted tiny">~{estimateMinutes(d.exercises)} min</span>
            {d.exercises.map((e, i) => <div key={i} className="between small tap-row" style={{ padding: '5px 0' }} onClick={() => setHist(e.exerciseId)}><span>{getExercise(e.exerciseId).name}{e.priority === 'opt' && <span className="badge-mini">opc.</span>}</span><span className="muted">{e.sets}×{e.repMin === e.repMax ? e.repMin : e.repMin + '–' + e.repMax}{getExercise(e.exerciseId).kind === 'time' ? ' s' : ''}</span></div>)}
            {d.exercises.length > 0 && <button className="btn block small mt8" disabled={busy} onClick={() => { startPlanDay(p.id, d); haptic('medium'); }}>▶ Zrób teraz: {d.name}</button>}
          </div>)}
        </details>
      </div>
    </div>
  );

  return (
    <>
      <div className="topbar"><h1 className="h2 display">Plany</h1><button className="btn or ml-auto" onClick={newPlan}>+ Nowy plan</button></div>
      <div className="sec-title" style={{ marginTop: 6 }}>Na ekranie Dziś</div>
      <div className="card tight">
        <div className="between tap-row" style={{ padding: '6px 0' }} onClick={() => setSlot('gym')}><span>🏋️ <b>Główny · siłownia</b><div className="small muted">{gym ? gym.name + ' · ' + gym.days.map(d => d.name).join(', ') : 'nie wybrano'}</div></span><span className="chip">Zmień</span></div>
        <div className="between tap-row" style={{ padding: '6px 0', borderTop: '1px solid var(--line)' }} onClick={() => setSlot('home')}><span>🏠 <b>Główny · dom</b><div className="small muted">{homeP ? homeP.name + ' · ' + homeP.days.map(d => d.name).join(', ') : 'brak · dotknij, żeby dodać'}</div></span><span className="chip">{homeP ? 'Zmień' : '+ Dodaj'}</span></div>
        <div className="tiny muted mt8">Na ekranie Dziś wybierasz wtedy dzień z obu planów, np. Trening A, Trening B, 🏠 Dom A, 🏠 Dom B. ★ to podpowiedź, który dzień teraz. „🏠 Dopasuj do domu” przy planie robi jego domową wersję pod Twój sprzęt.</div>
      </div>
      {slot && <Sheet onClose={() => setSlot(null)} title={slot === 'gym' ? '🏋️ Główny plan · siłownia' : '🏠 Główny plan · dom'}>
        {own.filter(p => slot === 'gym' || p.id !== activeId).map(slotRow)}
        {groups.map(g => <details key={g.name} className="plan-group"><summary><b>{g.name}</b><span className="muted small">{g.list.length}</span></summary>{g.list.map(slotRow)}</details>)}
        {slot === 'home' && homeP && <button className="btn block mt8" onClick={() => pickSlot(undefined)}>Bez planu domowego</button>}
      </Sheet>}
      <button className="btn block" onClick={() => setIdeas(true)}>💡 Pomysły treningowe: nogi, góra, core, chwyt</button>
      {ideas && <IdeasSheet onClose={() => setIdeas(false)} />}
      <div className="sec-title">Twoje plany</div>
      {own.length ? own.map(card) : <div className="card muted small">Nie masz jeszcze własnego planu. Stwórz go od zera albo skopiuj gotowy i zmień pod siebie.</div>}
      <div className="sec-title">Gotowe programy</div>
      <div className="small muted mb8">Każdy dzień możesz zrobić jednorazowo („Zrób teraz”) bez zmiany swojego planu. Program możesz też skopiować i zmienić po swojemu.</div>
      {groups.map(g => <details key={g.name} className="plan-group"><summary><b>{g.name}</b><span className="muted small">{g.list.length}</span></summary>{g.note && <div className="card tight small">{g.note}</div>}{g.list.map(card)}</details>)}
      <div className="sec-title">Baza ćwiczeń</div>
      <button className="btn block" onClick={() => setBrowse(true)}>{I.search} Przeglądaj {EXERCISES.length} ćwiczeń i swoje wyniki</button>
      {edit && <PlanEditor plan={edit} onClose={() => setEdit(null)} />}
      {browse && <Picker title="Baza ćwiczeń" onClose={() => setBrowse(false)} onPick={ids => { setBrowse(false); setHist(ids[0]); }} />}
      {hist && <ExerciseHistory id={hist} onClose={() => setHist(null)} />}
    </>
  );
}

/** Zakres na start: trudne umiejętności (np. planche, front lever, muscle up) dostają mniej powtórzeń i krótszy czas. */
function defaultRange(x: Exercise): { repMin: number; repMax: number } {
  const [repMin, repMax] = x.kind === 'time' ? (x.level === 3 ? [5, 15] : x.level === 2 ? [10, 30] : [30, 60])
    : x.level === 3 && x.kind === 'bodyweight' ? [2, 5] : x.compound ? [6, 10] : [10, 15];
  return { repMin, repMax };
}

function PlanEditor({ plan: initial, onClose }: { plan: Plan; onClose: () => void }) {
  const [p, setP] = useState<Plan>(initial);
  const [dayIdx, setDayIdx] = useState(0);
  const [picker, setPicker] = useState(false);
  const exists = useStore(s => s.plans.some(x => x.id === initial.id));
  const day = p.days[Math.min(dayIdx, p.days.length - 1)];
  const setDay = (fn: (d: PlanDay) => void) => setP(x => { const n = structuredClone(x); fn(n.days[Math.min(dayIdx, n.days.length - 1)]); return n; });
  const setEx = (i: number, patch: Partial<PlanExercise>) => setDay(d => { Object.assign(d.exercises[i], patch); });
  const move = (i: number, dir: number) => setDay(d => { const j = i + dir; if (j < 0 || j >= d.exercises.length) return; [d.exercises[i], d.exercises[j]] = [d.exercises[j], d.exercises[i]]; });

  const save = () => {
    if (!p.name.trim()) { toast('Nazwij plan'); return; }
    if (!p.days.some(d => d.exercises.length)) { toast('Dodaj przynajmniej jedno ćwiczenie'); return; }
    update(s => { const i = s.plans.findIndex(x => x.id === p.id); if (i >= 0) s.plans[i] = p; else s.plans.push(p); s.activePlanId = p.id; });
    toast('Zapisano plan i ustawiono jako aktywny');
    onClose();
  };
  const remove = () => {
    update(s => { s.plans = s.plans.filter(x => x.id !== p.id); if (s.activePlanId === p.id) s.activePlanId = s.plans[0]?.id || ''; });
    onClose();
  };

  return (
    <Sheet onClose={onClose} title={exists ? 'Edytuj plan' : 'Nowy plan'}>
      <label className="f">Nazwa planu</label>
      <input value={p.name} onChange={e => setP({ ...p, name: e.target.value })} />
      <label className="f">Dni treningowe (rotują się po kolei: A → B → A…)</label>
      <div className="pills">
        {p.days.map((d, i) => <button key={d.id} className={'pill' + (i === dayIdx ? ' on' : '')} onClick={() => setDayIdx(i)}>{d.name}</button>)}
        <button className="pill" onClick={() => { setP({ ...p, days: [...p.days, { id: 'D' + uid(), name: 'Dzień ' + (p.days.length + 1), exercises: [] }] }); setDayIdx(p.days.length); }}>+ Dzień</button>
      </div>
      {day && <>
        <div className="row mt8">
          <input value={day.name} onChange={e => setDay(d => { d.name = e.target.value; })} />
          {p.days.length > 1 && <button className="iconbtn" onClick={() => { setP({ ...p, days: p.days.filter(d => d.id !== day.id) }); setDayIdx(0); }} aria-label="Usuń dzień">{I.trash}</button>}
        </div>
        <div className="muted small mt8">~{estimateMinutes(day.exercises)} min · obowiązkowe zostają zawsze, opcjonalne dochodzą przy 75 i 90 min.</div>
        {day.exercises.map((e, i) => {
          const x = getExercise(e.exerciseId);
          return (
            <div key={i} className="card tight mt8">
              <div className="row">
                <ExThumb ex={x} size={34} />
                <div className="grow"><div className="t small" style={{ fontWeight: 800 }}>{x.name}</div><div className="tiny muted">{MUSCLE_LABEL[x.muscle]} · {equipLabel(x)}</div></div>
                <button className="iconbtn" onClick={() => move(i, -1)} aria-label="W górę">{I.up}</button>
                <button className="iconbtn" onClick={() => move(i, 1)} aria-label="W dół">{I.down}</button>
                <button className="iconbtn" onClick={() => setDay(d => { d.exercises.splice(i, 1); })} aria-label="Usuń">{I.trash}</button>
              </div>
              <div className="row mt8">
                <div style={{ width: 62 }}><div className="tiny muted">serie</div><NumInput value={e.sets} onChange={v => setEx(i, { sets: Math.max(1, Math.round(v || 1)) })} inputMode="numeric" /></div>
                <div style={{ width: 62 }}><div className="tiny muted">{x.kind === 'time' ? 'od (s)' : 'powt. od'}</div><NumInput value={e.repMin} onChange={v => setEx(i, { repMin: Math.round(v || 1) })} inputMode="numeric" /></div>
                <div style={{ width: 62 }}><div className="tiny muted">do</div><NumInput value={e.repMax} onChange={v => setEx(i, { repMax: Math.round(v || 1) })} inputMode="numeric" /></div>
                <div style={{ width: 70 }}><div className="tiny muted">przerwa s</div><NumInput value={e.restSec} placeholder="120" onChange={v => setEx(i, { restSec: v ? Math.round(v) : undefined })} inputMode="numeric" /></div>
                <button className={'pill' + (e.priority === 'req' ? ' on' : '')} style={{ marginTop: 14 }} onClick={() => setEx(i, { priority: e.priority === 'req' ? 'opt' : 'req' })}>{e.priority === 'req' ? 'Obow.' : 'Opc.'}</button>
              </div>
            </div>
          );
        })}
        <button className="btn block mt8" onClick={() => setPicker(true)}>+ Dodaj ćwiczenia</button>
      </>}
      <button className="btn or block big mt16" onClick={save}>Zapisz plan</button>
      {exists && !p.preset && <button className="btn danger block mt8" onClick={remove}>Usuń plan (treningi zostają w historii)</button>}
      {picker && <Picker multi onClose={() => setPicker(false)} title="Dodaj do dnia" onPick={ids => {
        setDay(d => { ids.forEach(id => { const x = getExercise(id); d.exercises.push({ exerciseId: id, sets: 3, ...defaultRange(x), priority: 'req' }); }); });
        setPicker(false);
      }} />}
    </Sheet>
  );
}
