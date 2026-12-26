import { useState } from 'react';
import { useStore, update, todayStr, finishedWorkouts } from '../store';
import { computeGame } from '../logic/game';
import { dailyTargets } from '../logic/nutrition';
import { dayTotals } from '../logic/food';
import { Full, BarChart, Sheet, toast } from '../ui/common';
import type { AppState } from '../types';

const addDays = (d: string, n: number) => { const x = new Date(d + 'T12:00'); x.setDate(x.getDate() + n); return todayStr(x); };
const WD = ['Pn', 'Wt', 'Śr', 'Cz', 'Pt', 'Sb', 'Nd'];

/** Rozdziały drogi 66 dni (tyle średnio trwa wyrobienie nawyku). */
export const CHAPTERS: [number, string, string][] = [
  [1, 'Start', 'Pierwszy tydzień. Najważniejsze to w ogóle zacząć.'],
  [8, 'Rozruch', 'Ciało przyzwyczaja się do rytmu treningów.'],
  [15, 'Rytm', 'Trening przestaje być wysiłkiem woli.'],
  [22, 'Nawyk', 'Połowa ludzi odpada tutaj. Ty jedziesz dalej.'],
  [36, 'Forma', 'Widać pierwsze efekty w lustrze i na sztandze.'],
  [51, 'Szczyt', 'Ostatnia prosta. Nawyk prawie automatyczny.'],
  [66, 'Legenda', 'Nawyk zbudowany. To już część Ciebie.']
];

/** Czy dzień się liczy: trening, połowa zadań dnia albo sesja w narzędziach. */
export function dayWon(st: AppState, d: string): boolean {
  if (st.workouts.some(w => w.date === d && w.finishedAt)) return true;
  if ((st.tools || []).some(t => t.date === d)) return true;
  const act = st.quests.filter(q => q.active && q.id !== 'protein');
  const log = st.questLog[d] || {};
  return act.length > 0 && act.filter(q => (log[q.id] || 0) >= q.target).length >= Math.ceil(act.length / 2);
}

function dayRate(st: AppState, d: string) {
  const act = st.quests.filter(q => q.active && q.id !== 'protein');
  const log = st.questLog[d] || {};
  const n = act.filter(q => (log[q.id] || 0) >= q.target).length + (st.extras || []).filter(x => x.date === d).length + (st.workouts.some(w => w.date === d && w.finishedAt) ? 1 : 0);
  return { done: n, rate: Math.min(100, Math.round(n / Math.max(1, act.length + (st.workouts.some(w => w.date === d) ? 1 : 0)) * 100)) };
}

export function Insights({ onClose }: { onClose: () => void }) {
  const st = useStore(s => s);
  const g = computeGame(st);
  const t = dailyTargets(st.profile, st.settings);
  const [why, setWhy] = useState(false);
  const today = todayStr();
  const last7 = Array.from({ length: 7 }, (_, i) => addDays(today, i - 6));
  const rates = last7.map(d => dayRate(st, d));
  const activeDays = last7.filter(d => dayWon(st, d)).length;
  const tasksDone = rates.reduce((a, r) => a + r.done, 0);

  // Czas zainwestowany w tym tygodniu
  const ws = finishedWorkouts(st).filter(w => w.date >= last7[0]);
  const tools = (st.tools || []).filter(x => x.date >= last7[0]);
  const tMin = (k: string) => tools.filter(x => x.tool === k).reduce((a, x) => a + x.min, 0);
  const time: [string, string, number][] = [['🏋️', 'Trening', ws.reduce((a, w) => a + Math.min(360, w.minutes || 0), 0)], ['🧘', 'Medytacja', tMin('meditate')], ['🌬️', 'Oddech', tMin('breath')], ['⏱️', 'Skupienie', tMin('focus')]];
  const totalMin = time.reduce((a, x) => a + x[2], 0);

  // Dodatkowe statystyki: głowa i paliwo
  const calm14 = (st.tools || []).filter(x => x.date >= addDays(today, -13) && (x.tool === 'meditate' || x.tool === 'breath')).reduce((a, x) => a + x.min, 0);
  const journal14 = (st.journal || []).filter(j => j.date >= addDays(today, -13)).length;
  const head = Math.min(99, Math.round(calm14 * 1.2 + journal14 * 5));
  const fedDays = last7.filter(d => { const x = dayTotals(st.meals || [], d); return x.protein >= t.protein * 0.9 && Math.abs(x.kcal - t.kcal) <= t.kcal * 0.15; }).length;
  const loggedDays = last7.filter(d => dayTotals(st.meals || [], d).kcal > 0).length;
  const fuel = Math.min(99, Math.round(fedDays / 7 * 80 + loggedDays * 3));
  const stats = [...g.attrs.map(a => ({ key: a.key, name: a.name, value: a.value, hint: a.hint })), { key: 'GŁO', name: 'Głowa', value: Math.max(1, head), hint: 'Minuty oddechu i medytacji oraz wpisy w dzienniku z 2 tygodni' }, { key: 'PAL', name: 'Paliwo', value: Math.max(1, fuel), hint: 'Dni z dobrze trafionym białkiem i kaloriami w tygodniu' }];
  const weakest = [...stats].sort((a, b) => a.value - b.value)[0];
  const TIPS: Record<string, string> = { 'SIŁ': 'Trzymaj progresję na bojach głównych z planu A/B.', 'WYT': 'Dodaj opcjonalne ćwiczenia, gdy masz więcej czasu.', 'REG': 'Zrób wszystkie treningi z celu tygodnia.', 'DYS': 'Zaliczaj zadania dnia i nie przerywaj serii.', 'POS': 'Celuj w jeden rekord w tygodniu.', 'GŁO': '5 minut oddechu po treningu albo wpis w dzienniku.', 'PAL': 'Zapisuj posiłki i trafiaj w białko.' };

  // Droga 66 dni
  const start = st.settings.journeyStart;
  const dayN = start ? Math.floor((new Date(today + 'T12:00').getTime() - new Date(start + 'T12:00').getTime()) / 864e5) + 1 : 0;
  const cells = start ? Array.from({ length: 66 }, (_, i) => { const d = addDays(start, i); return d > today ? 'fut' : dayWon(st, d) ? 'won' : d === today ? 'now' : 'miss'; }) : [];
  const won = cells.filter(c => c === 'won').length;
  const chap = [...CHAPTERS].reverse().find(c => dayN >= c[0]) || CHAPTERS[0];

  return (
    <Full title="Analiza" onClose={onClose}>
      <div className="mono tiny or mt8">01 · KIM JESTEŚ</div>
      <div className="card mt8">
        <div className="between"><div className="row"><span style={{ fontSize: 34 }}>{g.cls.icon}</span><div><div className="tiny muted">TYP ZAWODNIKA</div><div className="display" style={{ fontSize: 26 }}>{g.cls.name}</div></div></div><span className="chip">LV {g.level}</span></div>
        <p className="small muted">{g.cls.why}</p>
        <div className="stat-tiles">{stats.map(a => <div key={a.key} className={a.key === weakest.key ? 'weak' : ''}><b>{a.value}</b><span>{a.key}</span></div>)}</div>
        <button className="btn block mt12 small" onClick={() => setWhy(true)}>Skąd te liczby? ›</button>
      </div>

      <div className="mono tiny or mt16">02 · CO BUDUJESZ</div>
      <div className="card mt8">
        <div className="tiny muted">CZAS ZAINWESTOWANY · 7 DNI</div>
        <div className="display" style={{ fontSize: 30 }}>{totalMin >= 60 ? Math.floor(totalMin / 60) + ' h ' + (totalMin % 60) + ' min' : totalMin + ' min'}</div>
        {time.map(([ic, n, m]) => <div key={n} className="mt8"><div className="between small"><span>{ic} {n}</span><span className="muted">{m} min</span></div><div style={{ height: 6, background: 'var(--track)', borderRadius: 3, marginTop: 3 }}><div style={{ height: 6, borderRadius: 3, background: 'var(--or)', width: (totalMin ? m / totalMin * 100 : 0) + '%' }} /></div></div>)}
      </div>

      <div className="mono tiny or mt16">03 · JAK CI IDZIE</div>
      <div className="card mt8">
        <div className="tiny muted">WYKONANE ZADANIA DZIENNIE (%)</div>
        <BarChart goal={100} bars={last7.map((d, i) => ({ label: WD[(new Date(d + 'T12:00').getDay() + 6) % 7], value: rates[i].rate, hi: d === today }))} />
        <div className="stats2" style={{ gridTemplateColumns: '1fr 1fr 1fr', gap: 8 }}>
          <div className="card tight"><b className="display" style={{ fontSize: 20 }}>{tasksDone}</b><div className="tiny muted">ZROBIONYCH</div></div>
          <div className="card tight"><b className="display" style={{ fontSize: 20 }}>{activeDays}/7</b><div className="tiny muted">DNI NA PLUS</div></div>
          <div className="card tight"><b className="display" style={{ fontSize: 20 }}>{(tasksDone / 7).toFixed(1).replace('.', ',')}</b><div className="tiny muted">ZADAŃ / DZIEŃ</div></div>
        </div>
        <div className="small mt8">Najsłabsze teraz: <b>{weakest.name}</b> ({weakest.value}). {TIPS[weakest.key]}</div>
      </div>

      <div className="mono tiny or mt16">04 · DROGA 66 DNI</div>
      <div className="card mt8">
        {!start ? <>
          <div className="display" style={{ fontSize: 22 }}>Zbuduj nawyk w 66 dni</div>
          <p className="small muted">Średnio tyle trwa, zanim nowy nawyk robi się automatyczny. Dzień się liczy, gdy zrobisz trening, połowę zadań dnia albo sesję w narzędziach.</p>
          <button className="btn or block" onClick={() => { update(s => { s.settings.journeyStart = today; }); toast('Droga 66 dni rozpoczęta. Dzień 1!'); }}>Zaczynam od dziś</button>
        </> : <>
          <div className="between"><div><div className="tiny muted">DZIEŃ</div><div className="display" style={{ fontSize: 36 }}>{Math.min(dayN, 66)}<span className="muted" style={{ fontSize: 16 }}> / 66</span></div></div><div style={{ textAlign: 'right' }}><div className="chip or">{chap[1]}</div><div className="tiny muted mt8">{won} {won === 1 ? "dzień zaliczony" : won < 5 && won > 1 ? "dni zaliczone" : "dni zaliczonych"}</div></div></div>
          <p className="small muted">{chap[2]}</p>
          <div className="road">{cells.map((c, i) => <span key={i} className={c} title={'Dzień ' + (i + 1)} />)}</div>
          <div className="pills mt12">{CHAPTERS.map(c => <span key={c[1]} className={'pill' + (c[1] === chap[1] ? ' on' : '')}>{c[0]}. {c[1]}</span>)}</div>
          {dayN > 66 && <button className="btn block mt12" onClick={() => update(s => { s.settings.journeyStart = today; })}>Zacznij nową drogę</button>}
        </>}
      </div>

      {why && <Sheet title="Skąd te liczby?" onClose={() => setWhy(false)}>
        {stats.map(a => <div key={a.key} className="attr"><span className="k">{a.key}</span><span className="n">{a.name}<div className="tiny muted">{a.hint}</div></span><span className="v display">{a.value}</span></div>)}
        <p className="small muted mt12">Typ zawodnika wynika z tego, jak trenujesz: zakresy powtórzeń, ćwiczenia z masą ciała, praca na czas.</p>
      </Sheet>}
    </Full>
  );
}
