import { useEffect, useState } from 'react';
import { App as CapApp } from '@capacitor/app';
import { useStore, update, getState, todayStr } from './store';
import { refreshReminders } from './logic/ops';
import { dailyTargets } from './logic/nutrition';
import { initNotifications, isNative } from './native';
import { onWaterAdded, syncWater, waterKey } from './logic/water';
import { healthDenied, healthReadHistory, healthReadToday, healthWorkoutHr, healthWorkouts, takeSources } from './health';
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
import Unlocks from './screens/Unlocks';
import { applyTheme } from './logic/themes';
import { refreshUpdate } from './logic/update';
import { loadFeed } from './logic/experts';
import { PullRefresh } from './ui/PullRefresh';

export type Tab = 'today' | 'plans' | 'progress' | 'tools' | 'badges' | 'profile';

/** Pobiera dane z Health Connect i wpisuje je do zadań dnia (kroki, sen, woda) oraz do historii zdrowia. */
let syncing = false;
export async function syncHealth(silent = true) {
  if (syncing) return;
  syncing = true;
  try {
    const h = await healthReadToday();
    if (!h) { if (!silent) toast('Brak danych z Health Connect'); return; }
    const st0 = getState().health;
    // Historia (norma HRV i tętna, wykresy) co 3 h albo na żądanie, żeby nie przekroczyć limitów Health Connect.
    const hist = !silent || !st0.daysAt || Date.now() - st0.daysAt > 3 * 36e5 ? await healthReadHistory(21) : null;
    const ext = hist ? await healthWorkouts() : null;
    const denied = await healthDenied();
    const found = takeSources();
    const d = todayStr();
    update(st => {
      st.health.today = h;
      if (denied) st.health.denied = denied;
      if (ext) st.health.ext = ext;
      const src = (st.health.sources ||= {});
      Object.entries(found).forEach(([id, x]) => { src[id] = { at: Math.max(src[id]?.at || 0, x.at), types: { ...src[id]?.types, ...x.types } }; });
      Object.keys(src).forEach(id => { if (src[id].at < Date.now() - 90 * 864e5) delete src[id]; });
      const days = (st.health.days ||= {});
      if (hist) { Object.entries(hist).forEach(([k, v]) => { days[k] = { ...days[k], ...v }; }); st.health.daysAt = Date.now(); }
      const td = (days[d] ||= {});
      if (h.steps !== undefined) td.steps = h.steps;
      if (h.sleepH !== undefined) { td.sleepH = h.sleepH; td.deepMin = h.deepMin; }
      if (h.restingHr !== undefined) td.rhr = h.restingHr;
      if (h.hrv !== undefined) td.hrv = h.hrv;
      const keep = todayStr(new Date(Date.now() - 90 * 864e5));
      Object.keys(days).forEach(k => { if (k < keep) delete days[k]; });
      const log = st.questLog[d] || (st.questLog[d] = {});
      if (h.steps !== undefined) log.steps = h.steps; // kroki tylko z zegarka, bez ręcznych wpisów
      if (h.sleepH !== undefined) log.sleep = h.sleepH; // sen z zegarka (Health Connect)
      if (h.waterL !== undefined) log.water = Math.max(log.water || 0, h.waterL);
      if (h.proteinG !== undefined) log.protein = Math.max(log.protein || 0, h.proteinG);
      if (h.heightCm && !st.profile.height) st.profile.height = h.heightCm;
      // Waga trafia do dnia, w którym ją zmierzono. Nowszy pomiar tego samego dnia zastępuje starszy, a wpis ręczny zostaje.
      if (h.weight && h.weightAt) {
        const wd = todayStr(new Date(h.weightAt)), e = st.body.find(b => b.date === wd);
        if (!e) { st.body.push({ date: wd, weight: h.weight, hc: h.weightAt }); st.body.sort((a, b) => a.date.localeCompare(b.date)); }
        else if (e.hc && e.hc < h.weightAt) { e.weight = h.weight; e.hc = h.weightAt; }
        const newest = st.body[st.body.length - 1];
        if (newest.date === wd && newest.hc) st.profile.weight = newest.weight;
      }
    });
    if (!silent) toast(Object.keys(found).length ? 'Zsynchronizowano z Health Connect' : 'Połączono, ale żadna aplikacja nie zapisała ostatnio danych w Health Connect.', Object.keys(found).length ? undefined : 5000);
  } finally { syncing = false; }
}

/** Tętno i kalorie z zegarka dla treningu (zegarek może wysłać dane z opóźnieniem, więc da się pobrać ponownie). */
export async function syncWorkoutHr(id: string, silent = true): Promise<boolean> {
  const w = getState().workouts.find(x => x.id === id);
  if (!w?.startedAt || !w.finishedAt || !getState().health.connected) return false;
  const hr = await healthWorkoutHr(w.startedAt, w.finishedAt);
  if (!hr) { if (!silent) toast('Zegarek nie wysłał jeszcze tętna z tego treningu. Spróbuj za chwilę.', 4000); return false; }
  update(st => { const x = st.workouts.find(y => y.id === id); if (x) x.hr = hr; });
  if (!silent) toast('Pobrano tętno z zegarka ❤️');
  return true;
}

/** Przeciągnięcie w dół na górze strony: zegarek, nowa wersja, a w Narzędziach także filmy. Nie rusza treningów w toku. */
async function refreshAll(tab: Tab) {
  const st = getState();
  const jobs: Promise<unknown>[] = [];
  if (st.health.connected) {
    jobs.push(syncHealth());
    // Zegarek bywa spóźniony z tętnem, więc ostatni trening dostaje drugą szansę.
    const last = st.workouts.filter(w => w.finishedAt && !w.hr && Date.now() - w.finishedAt < 2 * 864e5).sort((a, b) => b.finishedAt! - a.finishedAt!)[0];
    if (last) jobs.push(syncWorkoutHr(last.id));
  }
  if (tab === 'tools') jobs.push(loadFeed(true));
  const upd = refreshUpdate();
  // Przy słabym zasięgu kółko nie kręci się bez końca. Reszta dokończy się w tle.
  const late = new Promise<null>(r => setTimeout(() => r(null), 12000));
  const u = await Promise.race([Promise.allSettled(jobs).then(() => upd), late]);
  if (u?.kind === 'new' && u.building) toast(`Jest wersja ${u.info.version}, ale za kilka minut będzie jeszcze nowsza. Odśwież wtedy ponownie.`, 5000);
  else if (u?.kind === 'new' && !u.stale) toast(`Jest nowa wersja ${u.info.version}. Pobierzesz ją na ekranie Dziś.`, 4000);
  else if (!u || u.kind === 'error' || u.kind === 'new') toast(navigator.onLine ? 'Nie wszystko udało się odświeżyć. Spróbuj za chwilę.' : 'Brak internetu. Dane z telefonu są aktualne.', 4000);
  else if (u.kind === 'building') toast('Odświeżono. Nowa wersja będzie gotowa za kilka minut.', 4000);
  else toast('Odświeżono');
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
  // Woda na pasku powiadomień: każda zmiana stanu lub ustawień od razu trafia na pasek.
  const water = useStore(waterKey);
  useEffect(() => { syncWater(); }, [water]);
  const theme = useStore(s => s.settings.theme);
  useEffect(() => { applyTheme(theme); }, [theme]);
  const [tab, setTab] = useState<Tab>('today');
  const [summary, setSummary] = useState<Workout | null>(null);

  useEffect(() => {
    initNotifications(() => { /* dotknięcie powiadomienia otwiera aplikację */ }).then(() => { refreshReminders(); syncWater(); });
    if (getState().health.connected) syncHealth();
    if (!isNative()) return;
    const offWater = onWaterAdded(syncWater);
    const subs = [
      CapApp.addListener('appStateChange', s => { if (!s.isActive) return; syncWater(); if (getState().health.connected) syncHealth(); }),
      CapApp.addListener('backButton', () => {
        const bg = document.querySelector('.sheet-bg') as HTMLElement | null;
        if (bg) { bg.click(); return; }
        const full = document.querySelectorAll('.full-head .btn');
        if (full.length) { (full[full.length - 1] as HTMLElement).click(); return; }
        if (getState().activeWorkoutId) return;
        setTab(t => { if (t !== 'today') return 'today'; CapApp.minimizeApp(); return t; });
      })
    ];
    return () => { offWater(); subs.forEach(p => p.then(h => h.remove())); };
  }, []);

  useEffect(() => { window.scrollTo(0, 0); }, [tab]);

  if (!onboarded) return <><Onboarding /><Toast /></>;

  const tabs: [Tab, string, JSX.Element][] = [
    ['today', 'Dziś', I.home], ['plans', 'Plany', I.plan], ['progress', 'Progres', I.chart], ['tools', 'Narzędzia', I.tools], ['badges', 'Liga', I.trophy], ['profile', 'Profil', I.user]
  ];

  return (
    <>
      <PullRefresh onRefresh={() => refreshAll(tab)} off={!!activeId || !!summary}>
        {tab === 'today' && <Today go={setTab} />}
        {tab === 'plans' && <Plans />}
        {tab === 'progress' && <Progress />}
        {tab === 'tools' && <Tools go={setTab} />}
        {tab === 'badges' && <Badges />}
        {tab === 'profile' && <Profile />}
      </PullRefresh>
      <nav className="nav">
        {tabs.map(([k, label, icon]) => <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{icon}{label}</button>)}
      </nav>
      {activeId && <WorkoutScreen id={activeId} onFinished={w => { setSummary(w); refreshReminders(); syncWorkoutHr(w.id); }} />}
      {summary && <Summary workout={summary} onClose={() => { setSummary(null); setTab('today'); }} />}
      {!activeId && !summary && <Unlocks />}
      <Toast />
    </>
  );
}
