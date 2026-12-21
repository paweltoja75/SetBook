import { useEffect, useState } from 'react';
import { App as CapApp } from '@capacitor/app';
import { useStore, update, getState, todayStr } from './store';
import { refreshReminders } from './logic/ops';
import { dailyTargets } from './logic/nutrition';
import { initNotifications, isNative } from './native';
import { healthReadToday } from './health';
import { I, Toast, toast } from './ui/common';
import type { Workout } from './types';
import Onboarding from './screens/Onboarding';
import Today from './screens/Today';
import WorkoutScreen, { Summary } from './screens/Workout';
import Plans from './screens/Plans';
import Progress from './screens/Progress';
import Badges from './screens/Badges';
import Profile from './screens/Profile';
import Tools from './screens/Tools';
import { applyTheme } from './logic/themes';

export type Tab = 'today' | 'plans' | 'progress' | 'tools' | 'badges' | 'profile';

/** Pobiera dane z Health Connect i wpisuje je do zadań dnia (kroki, sen, woda). */
export async function syncHealth(silent = true) {
  const h = await healthReadToday();
  if (!h) { if (!silent) toast('Brak danych z Health Connect'); return; }
  const d = todayStr();
  update(st => {
    st.health.today = h;
    const log = st.questLog[d] || (st.questLog[d] = {});
    if (h.steps !== undefined) log.steps = h.steps; // kroki tylko z zegarka, bez ręcznych wpisów
    if (h.sleepH !== undefined) log.sleep = h.sleepH; // sen z zegarka (Health Connect)
    if (h.waterL !== undefined) log.water = Math.max(log.water || 0, h.waterL);
    if (h.proteinG !== undefined) log.protein = Math.max(log.protein || 0, h.proteinG);
    if (h.weight && !st.body.some(b => b.date === d)) { st.body.push({ date: d, weight: h.weight }); st.profile.weight = h.weight; }
  });
  if (!silent) toast('Zsynchronizowano z Health Connect');
}

export default function App() {
  const onboarded = useStore(s => s.onboarded);
  const activeId = useStore(s => s.activeWorkoutId);
  const weight = useStore(s => s.profile.weight);
  // Cel wody zawsze 40 ml/kg aktualnej masy ciała.
  useEffect(() => {
    const t = dailyTargets(getState().profile).waterL;
    const q = getState().quests.find(x => x.id === 'water');
    if (q && q.target !== t) update(st => { const w = st.quests.find(x => x.id === 'water'); if (w) w.target = t; });
  }, [weight]);
  const theme = useStore(s => s.settings.theme);
  useEffect(() => { applyTheme(theme); }, [theme]);
  const [tab, setTab] = useState<Tab>('today');
  const [summary, setSummary] = useState<Workout | null>(null);

  useEffect(() => {
    initNotifications(() => { /* dotknięcie powiadomienia otwiera aplikację */ }).then(() => refreshReminders());
    if (getState().health.connected) syncHealth();
    if (!isNative()) return;
    const subs = [
      CapApp.addListener('appStateChange', s => { if (s.isActive && getState().health.connected) syncHealth(); }),
      CapApp.addListener('backButton', () => {
        const bg = document.querySelector('.sheet-bg') as HTMLElement | null;
        if (bg) { bg.click(); return; }
        const full = document.querySelectorAll('.full-head .btn');
        if (full.length) { (full[full.length - 1] as HTMLElement).click(); return; }
        if (getState().activeWorkoutId) return;
        setTab(t => { if (t !== 'today') return 'today'; CapApp.minimizeApp(); return t; });
      })
    ];
    return () => { subs.forEach(p => p.then(h => h.remove())); };
  }, []);

  useEffect(() => { window.scrollTo(0, 0); }, [tab]);

  if (!onboarded) return <><Onboarding /><Toast /></>;

  const tabs: [Tab, string, JSX.Element][] = [
    ['today', 'Dziś', I.home], ['plans', 'Plany', I.plan], ['progress', 'Progres', I.chart], ['tools', 'Narzędzia', I.tools], ['badges', 'Liga', I.trophy], ['profile', 'Profil', I.user]
  ];

  return (
    <>
      <div className="app">
        {tab === 'today' && <Today go={setTab} />}
        {tab === 'plans' && <Plans />}
        {tab === 'progress' && <Progress />}
        {tab === 'tools' && <Tools go={setTab} />}
        {tab === 'badges' && <Badges />}
        {tab === 'profile' && <Profile />}
      </div>
      <nav className="nav">
        {tabs.map(([k, label, icon]) => <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{icon}{label}</button>)}
      </nav>
      {activeId && <WorkoutScreen id={activeId} onFinished={w => { setSummary(w); refreshReminders(); }} />}
      {summary && <Summary workout={summary} onClose={() => { setSummary(null); setTab('today'); }} />}
      <Toast />
    </>
  );
}
