import { useRef, useState } from 'react';
import { update, useStore } from '../store';
import type { Profile } from '../types';
import { importText } from '../logic/ops';
import { dailyTargets } from '../logic/nutrition';
import { Logo, NumInput, toast } from '../ui/common';
import { PRESET_PLANS } from '../data/presets';

export function recommendPlan(p: Profile): string {
  if (p.place === 'dom') return 'preset_home';
  if (p.place === 'kalistenika') return 'preset_cali';
  if (p.daysPerWeek >= 5) return 'preset_ppl';
  if (p.daysPerWeek === 4) return 'preset_ul';
  if (p.experience === 'poczatkujacy') return 'preset_fbw';
  return 'preset_ab';
}

type Opt<T> = [T, string, string, string];
function Choice<T extends string | number>({ value, opts, onPick }: { value: T; opts: Opt<T>[]; onPick: (v: T) => void }) {
  return <div className="opts">{opts.map(([v, e, t, s]) =>
    <button key={String(v)} className={'opt' + (value === v ? ' on' : '')} onClick={() => onPick(v)}><span className="e">{e}</span><span><b>{t}</b><small>{s}</small></span></button>)}</div>;
}

const EQUIP: [string, string][] = [['sztanga', 'Sztanga'], ['hantle', 'Hantle'], ['maszyna', 'Maszyny'], ['wyciag', 'Wyciągi'], ['drazek', 'Drążek'], ['poręcze', 'Poręcze'], ['kettlebell', 'Kettlebell'], ['gumy', 'Gumy'], ['smith', 'Suwnica Smitha']];
const INJ: [string, string][] = [['bark', 'Bark'], ['kolano', 'Kolano'], ['ledzwia', 'Lędźwia'], ['lokiec', 'Łokieć'], ['nadgarstek', 'Nadgarstek'], ['biodro', 'Biodro']];
const PRIO: [string, string][] = [['klatka', 'Klatka'], ['plecy', 'Plecy'], ['barki', 'Barki'], ['ramiona', 'Ramiona'], ['nogi', 'Nogi'], ['posladki', 'Pośladki'], ['brzuch', 'Brzuch'], ['kondycja', 'Kondycja']];

export default function Onboarding() {
  const profile = useStore(s => s.profile);
  const [step, setStep] = useState(0);
  const [p, setP] = useState<Profile>(profile);
  const file = useRef<HTMLInputElement>(null);
  const set = <K extends keyof Profile>(k: K, v: Profile[K]) => setP(x => ({ ...x, [k]: v }));
  const toggle = (k: 'equipment' | 'injuries' | 'priorities', v: string) => setP(x => ({ ...x, [k]: x[k].includes(v) ? x[k].filter(i => i !== v) : [...x[k], v] }));
  const total = 7;
  const finish = () => {
    const planId = recommendPlan(p);
    update(st => {
      st.profile = p; st.onboarded = true; st.activePlanId = planId;
      st.settings.weeklyTarget = Math.min(p.daysPerWeek, 6);
      const t = dailyTargets(p);
      st.quests.forEach(q => {
        if (q.id === 'water') q.target = t.waterL;
        if (q.id === 'protein') q.target = t.protein;
        if (q.id === 'steps') q.target = t.steps;
        if (q.id === 'sleep') q.target = 7;
      });
      if (p.weight) st.body.push({ date: new Date().toISOString().slice(0, 10), weight: p.weight });
    });
  };
  const onFile = async (f: File | undefined) => {
    if (!f) return;
    const r = importText(await f.text());
    toast(r.msg, 4000);
  };

  const steps = [
    <>
      <div className="row"><Logo size={64} /><div className="display" style={{ fontSize: 26 }}>Gain<span className="or">Form</span></div></div>
      <h1 className="h1 display mt8">Twój trening.<br />Twoja gra.</h1>
      <p className="muted mt12">Plan, który sam podpowiada ciężar, seria tygodni, poziomy, zadania dnia i liga ze znajomymi. Najpierw kilka pytań, żeby dopasować aplikację do Ciebie.</p>
      <div className="card mt16">
        <b>Masz dane ze starej wersji?</b>
        <p className="muted small">Wczytaj plik kopii (np. kopia-danych-….json). Treningi zostaną przeniesione, puste serie pominięte.</p>
        <button className="btn block" onClick={() => file.current?.click()}>Wczytaj kopię danych</button>
        <input ref={file} type="file" accept=".json,application/json,text/plain" hidden onChange={e => onFile(e.target.files?.[0])} />
      </div>
    </>,
    <>
      <h2 className="h2 display">Kim jesteś?</h2>
      <label className="f">Imię lub ksywka</label>
      <input value={p.name} onChange={e => set('name', e.target.value)} placeholder="np. Kuba" maxLength={24} />
      <label className="f">Płeć (do norm siłowych i kalorii)</label>
      <div className="grid2"><button className={'btn' + (p.sex === 'm' ? ' cream' : '')} onClick={() => set('sex', 'm')}>Mężczyzna</button><button className={'btn' + (p.sex === 'k' ? ' cream' : '')} onClick={() => set('sex', 'k')}>Kobieta</button></div>
      <div className="grid2">
        <div><label className="f">Wiek</label><NumInput value={p.age} onChange={v => set('age', v)} placeholder="np. 27" inputMode="numeric" /></div>
        <div><label className="f">Wzrost (cm)</label><NumInput value={p.height} onChange={v => set('height', v)} placeholder="np. 179" inputMode="numeric" /></div>
        <div><label className="f">Waga (kg)</label><NumInput value={p.weight} onChange={v => set('weight', v)} placeholder="np. 70" /></div>
        <div><label className="f">Waga docelowa</label><NumInput value={p.targetWeight} onChange={v => set('targetWeight', v)} placeholder="opcjonalnie" /></div>
      </div>
    </>,
    <>
      <h2 className="h2 display">Twój główny cel</h2>
      <Choice value={p.goal} onPick={v => set('goal', v)} opts={[
        ['sila', '🏋️', 'Siła', 'Większe ciężary w głównych bojach'], ['masa', '💪', 'Masa mięśniowa', 'Budowa sylwetki i objętość'],
        ['redukcja', '🔥', 'Redukcja', 'Spalić tłuszcz, zachować mięśnie'], ['forma', '⚡', 'Forma i zdrowie', 'Kondycja, sprawność, samopoczucie']]} />
    </>,
    <>
      <h2 className="h2 display">Doświadczenie</h2>
      <Choice value={p.experience} onPick={v => set('experience', v)} opts={[
        ['poczatkujacy', '🌱', 'Początkujący', 'Mniej niż rok regularnych treningów'], ['sredni', '🔥', 'Średnio zaawansowany', '1–3 lata, znam technikę bojów'],
        ['zaawansowany', '👑', 'Zaawansowany', 'Ponad 3 lata, planuję cykle']]} />
    </>,
    <>
      <h2 className="h2 display">Gdzie i czym ćwiczysz?</h2>
      <Choice value={p.place} onPick={v => set('place', v)} opts={[
        ['silownia', '🏟️', 'Siłownia', 'Sztangi, maszyny, wyciągi'], ['dom', '🏠', 'Dom', 'Masa ciała, hantle, gumy'], ['kalistenika', '🤸', 'Kalistenika / street workout', 'Drążek, poręcze, park']]} />
      <label className="f mt12">Dostępny sprzęt</label>
      <div className="row wrap">{EQUIP.map(([k, l]) => <button key={k} className={'pill' + (p.equipment.includes(k) ? ' on' : '')} onClick={() => toggle('equipment', k)}>{l}</button>)}</div>
    </>,
    <>
      <h2 className="h2 display">Ile czasu masz?</h2>
      <label className="f">Treningi w tygodniu</label>
      <div className="row wrap">{[2, 3, 4, 5, 6].map(n => <button key={n} className={'pill' + (p.daysPerWeek === n ? ' on' : '')} onClick={() => set('daysPerWeek', n)}>{n}×</button>)}</div>
      <label className="f">Długość treningu</label>
      <div className="row wrap">{[45, 60, 75, 90].map(n => <button key={n} className={'pill' + (p.minutes === n ? ' on' : '')} onClick={() => set('minutes', n)}>{n} min</button>)}</div>
      <p className="muted small mt8">60 min = tylko ćwiczenia obowiązkowe, 75 min = +1 opcjonalne, 90 min = wszystko.</p>
      <label className="f">Aktywność w ciągu dnia</label>
      <div className="row wrap">{([['siedzaca', 'Siedząca'], ['mieszana', 'Mieszana'], ['fizyczna', 'Praca fizyczna']] as const).map(([k, l]) => <button key={k} className={'pill' + (p.activity === k ? ' on' : '')} onClick={() => set('activity', k)}>{l}</button>)}</div>
      <label className="f">Ile zwykle śpisz (h)</label>
      <NumInput value={p.sleepAvg} onChange={v => set('sleepAvg', v)} placeholder="np. 7" />
    </>,
    <>
      <h2 className="h2 display">Ostatnie szczegóły</h2>
      <label className="f">Kontuzje lub bóle (dobierzemy bezpieczniejsze zamienniki)</label>
      <div className="row wrap">{INJ.map(([k, l]) => <button key={k} className={'pill' + (p.injuries.includes(k) ? ' on' : '')} onClick={() => toggle('injuries', k)}>{l}</button>)}</div>
      <label className="f">Partie, które chcesz rozwinąć najbardziej</label>
      <div className="row wrap">{PRIO.map(([k, l]) => <button key={k} className={'pill' + (p.priorities.includes(k) ? ' on' : '')} onClick={() => toggle('priorities', k)}>{l}</button>)}</div>
      <label className="f">Dieta</label>
      <div className="row wrap">{([['brak', 'Bez ograniczeń'], ['wege', 'Wege'], ['keto', 'Keto / low carb'], ['inne', 'Inna']] as const).map(([k, l]) => <button key={k} className={'pill' + (p.diet === k ? ' on' : '')} onClick={() => set('diet', k)}>{l}</button>)}</div>
    </>,
    (() => {
      const t = dailyTargets(p);
      const plan = PRESET_PLANS.find(x => x.id === recommendPlan(p))!;
      return <>
        <div className="mono tiny or">Twój profil</div>
        <h2 className="h2 display mt8">Gotowe{p.name ? ', ' + p.name : ''}!</h2>
        <div className="card mt12"><div className="mono tiny muted">Polecany plan</div><b className="h3">{plan.name}</b><p className="muted small">{plan.description}</p><p className="small">Możesz go zmienić lub zbudować własny w zakładce Plany.</p></div>
        <div className="stats3 mt8">
          <div><b>{t.kcal}</b><small>kcal / dzień</small></div><div><b>{t.protein} g</b><small>białka</small></div><div><b>{t.waterL} l</b><small>wody</small></div>
        </div>
        <div className="stats3 mt8">
          <div><b>{t.steps / 1000}k</b><small>kroków</small></div><div><b>{t.sleepH} h</b><small>snu</small></div><div><b>{p.daysPerWeek}×</b><small>trening / tydz.</small></div>
        </div>
        <p className="muted small mt8">{t.note} Cele zadań dnia ustawimy na tej podstawie.</p>
      </>;
    })()
  ];

  return (
    <div className="ob">
      <div className="progress-top">{Array.from({ length: total + 1 }, (_, i) => <i key={i} className={i <= step ? 'on' : ''} />)}</div>
      <div className="grow">{steps[step]}</div>
      <div className="row mt16">
        {step > 0 && <button className="btn" onClick={() => setStep(step - 1)}>Wstecz</button>}
        <button className="btn or big grow" onClick={() => step < total ? setStep(step + 1) : finish()}>{step === 0 ? 'Zaczynamy' : step < total ? 'Dalej' : 'Wchodzę do gry'}</button>
      </div>
    </div>
  );
}
