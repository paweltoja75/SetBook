import { useMemo, useState } from 'react';
import { useStore, update, todayStr, parseDate } from '../store';
import { readiness, baseline, type Readiness } from '../logic/readiness';
import { HEALTH_PERMS_V, healthConnect, healthDenied, healthOpenSettings } from '../health';
import { syncHealth } from '../App';
import { appName, uniqueWorkouts, workoutName } from '../logic/healthMerge';
import { BarChart, Full, LineChart, Sheet, toast } from '../ui/common';
import { fmtMin } from '../ui/Dial';
import type { AppState, HealthToday } from '../types';

const hm = (ms?: number) => ms ? new Date(ms).toLocaleTimeString('pl-PL', { hour: '2-digit', minute: '2-digit' }) : '–';
const short = (d: string) => { const x = parseDate(d); return x.getDate() + '.' + (x.getMonth() + 1); };

/** Pierścień gotowości. */
export function Ring({ r, size = 86 }: { r: Readiness; size?: number }) {
  const R = size / 2 - 7, C = 2 * Math.PI * R;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ flex: 'none' }}>
      <circle cx={size / 2} cy={size / 2} r={R} fill="none" stroke="#26262a" strokeWidth="8" />
      <circle cx={size / 2} cy={size / 2} r={R} fill="none" style={{ stroke: r.color }} strokeWidth="8" strokeLinecap="round"
        strokeDasharray={`${C * r.score / 100} ${C}`} transform={`rotate(-90 ${size / 2} ${size / 2})`} />
      <text x="50%" y="52%" textAnchor="middle" dominantBaseline="middle" fill="#f3e9dc" style={{ font: `900 ${size * 0.3}px var(--display)` }}>{r.score}</text>
    </svg>
  );
}

/** Karta gotowości na ekranie Dziś. */
export function ReadinessCard({ onOpen, onLight }: { onOpen: () => void; onLight: () => void }) {
  const st = useStore(s => s);
  const r = useMemo(() => readiness(st), [st]);
  const needPerms = st.health.connected && (st.health.permsV || 1) < HEALTH_PERMS_V;
  if (!st.health.connected) return null;
  if (!r) return (
    <div className="card tight clickable small" onClick={onOpen}>
      ⌚ <b>Zdrowie z zegarka</b> · {needPerms ? 'nowe dane do włączenia: tętno nocne, HRV, saturacja, VO2max. Dotknij.' : 'sen, tętno, HRV, kroki i więcej. Gotowość pojawi się, gdy zegarek zmierzy sen.'}
    </div>
  );
  return (
    <div className="card clickable" onClick={onOpen}>
      <div className="row" style={{ gap: 14, alignItems: 'center' }}>
        <Ring r={r} size={74} />
        <div className="grow">
          <div className="mono tiny muted">GOTOWOŚĆ DO TRENINGU</div>
          <div className="display" style={{ fontSize: 20, color: r.color }}>{r.label}</div>
          <div className="small">{r.tip}</div>
          <div className="tiny muted mt8">{r.parts.map(p => `${p.name} ${p.value}`).join(' · ')}</div>
        </div>
      </div>
      {r.score < 55 && <button className="btn block small mt8" onClick={e => { e.stopPropagation(); onLight(); }}>😮‍💨 Włącz słabszy dzień</button>}
      {needPerms && <div className="tiny or mt8">Dotknij, żeby włączyć nowe dane z zegarka (HRV, saturacja, VO2max).</div>}
    </div>
  );
}

function vo2Label(v: number, st: AppState) {
  const age = st.profile.age || 30, k = st.profile.sex === 'k' ? 6 : 0, a = Math.max(0, Math.floor((age - 20) / 10)) * 3;
  const n = [38, 42, 46, 52].map(x => x - k - a);
  return v < n[0] ? 'słaba' : v < n[1] ? 'przeciętna' : v < n[2] ? 'dobra' : v < n[3] ? 'bardzo dobra' : 'doskonała';
}

interface Tile { k: string; icon: string; name: string; v?: number | string; unit?: string; info: string }
function tiles(h: HealthToday | undefined, st: AppState): Tile[] {
  return [
    { k: 'steps', icon: '👟', name: 'Kroki', v: h?.steps?.toLocaleString('pl-PL'), info: 'Kroki z zegarka albo telefonu od północy.' },
    { k: 'dist', icon: '📍', name: 'Dystans', v: h?.distanceKm, unit: 'km', info: 'Pokonany dziś dystans (chód, bieg, rower).' },
    { k: 'floors', icon: '🪜', name: 'Piętra', v: h?.floors, info: 'Piętra pokonane po schodach.' },
    { k: 'kcal', icon: '🔥', name: 'Aktywne kcal', v: h?.activeKcal, info: 'Kalorie spalone ruchem. Nie wliczają przemiany materii w spoczynku.' },
    { k: 'tot', icon: '⚡', name: 'Kcal łącznie', v: h?.totalKcal, info: 'Wszystkie spalone dziś kalorie razem z przemianą materii. Porównaj z tym, ile zjadłeś w diecie.' },
    { k: 'rhr', icon: '❤️', name: 'Tętno spocz.', v: h?.restingHr, unit: 'bpm', info: 'Tętno w spoczynku. Gdy rano jest o 5+ uderzeń wyższe niż zwykle, organizm się jeszcze regeneruje albo łapie Cię choroba.' },
    ...(h?.lastHr ? [{ k: 'hr', icon: '💓', name: 'Tętno ' + hm(h.lastHrAt), v: h.lastHr, unit: 'bpm', info: 'Ostatni pomiar tętna z ostatnich 3 godzin.' }] : []),
    { k: 'hrv', icon: '〰️', name: 'HRV', v: h?.hrv, unit: 'ms', info: 'Zmienność rytmu serca w nocy (RMSSD). Wyższa niż Twoja norma = dobra regeneracja, wyraźnie niższa = zmęczenie, stres albo za mało snu. Porównuj tylko ze sobą.' },
    { k: 'spo2', icon: '🫁', name: 'Saturacja', v: h?.spo2, unit: '%', info: 'Natlenienie krwi w nocy. Zwykle 95–100%. Stale niższe wyniki warto skonsultować z lekarzem.' },
    { k: 'resp', icon: '🌬️', name: 'Oddechy', v: h?.respRate, unit: '/min', info: 'Oddechy na minutę w czasie snu. Nagły wzrost bywa pierwszym znakiem przeziębienia.' },
    { k: 'vo2', icon: '🏃', name: 'VO2max', v: h?.vo2max, unit: h?.vo2max ? ' · ' + vo2Label(h.vo2max, st) : '', info: 'Wydolność tlenowa szacowana przez zegarek (ml/kg/min). Rośnie od cardio i interwałów. Ocena według wieku i płci.' },
    { k: 'fat', icon: '📊', name: 'Tkanka tł.', v: h?.bodyFat, unit: '%', info: 'Procent tkanki tłuszczowej z wagi albo zegarka.' },
    { k: 'w', icon: '⚖️', name: 'Waga', v: h?.weight, unit: 'kg', info: 'Ostatni pomiar wagi z Health Connect. Wpisuje się też do Progresu.' },
    ...(h?.eatenKcal ? [{ k: 'eat', icon: '🍽️', name: 'Zjedzone', v: h.eatenKcal, unit: 'kcal', info: 'Kalorie z posiłków zapisanych w innych aplikacjach. Nie dodają się do diety w GainForm.' }] : []),
  ];
}

const SENDS: Record<string, string> = {
  steps: 'kroki', distance: 'dystans', calories: 'aktywne kalorie', totalCalories: 'kalorie łącznie', flightsClimbed: 'piętra', sleep: 'sen', heartRate: 'tętno',
  restingHeartRate: 'tętno spoczynkowe', heartRateVariability: 'HRV', oxygenSaturation: 'saturacja', respiratoryRate: 'oddechy', vo2Max: 'VO2max', weight: 'waga',
  bodyFat: 'tkanka tłuszczowa', workouts: 'treningi', dietaryWater: 'woda', dietaryProtein: 'białko', dietaryEnergyConsumed: 'kalorie z posiłków',
};
const ago = (at: number) => { const d = todayStr(new Date(at)); return (d === todayStr() ? 'dziś' : short(d)) + ', ' + hm(at); };

/** Które aplikacje zapisują dane w Health Connect i co zrobić, gdy którejś brakuje. */
function Sources({ onGrant }: { onGrant: () => void }) {
  const h = useStore(s => s.health);
  const [help, setHelp] = useState(false);
  const list = Object.entries(h.sources || {}).filter(([id]) => id !== 'pl.trening.dziennik').sort((a, b) => b[1].at - a[1].at);
  return <>
    <div className="sec-title">🔗 Skąd są dane</div>
    {!!h.denied?.length && <div className="card" style={{ borderColor: 'var(--or)' }}>
      <b>Brakuje zgody</b>
      <div className="small mt8">Health Connect nie pozwala GainForm czytać: {[...new Set(h.denied.map(x => SENDS[x] || x))].join(', ')}.</div>
      <button className="btn or block mt8" onClick={onGrant}>Przyznaj dostęp</button>
    </div>}
    {list.map(([id, s]) => <div key={id} className="li"><div className="grow">
      <div className="t">{appName(id)}</div>
      <div className="s">{Object.keys(s.types).map(x => SENDS[x] || x).join(', ')} · ostatnio {ago(s.at)}</div>
    </div></div>)}
    {!list.length && <div className="card small muted">Żadna aplikacja nie zapisała jeszcze danych, które GainForm może odczytać.</div>}
    <button className="btn ghost block small mt8" onClick={() => setHelp(true)}>Nie widzisz swojej aplikacji?</button>
    {help && <Sheet onClose={() => setHelp(false)} title="Brakuje aplikacji?">
      <p className="small">GainForm widzi tylko to, co inna aplikacja sama zapisze w Health Connect.</p>
      <p className="small"><b>1.</b> Otwórz Health Connect → Uprawnienia aplikacji. Jeśli Twojej aplikacji tam nie ma, najpewniej nie obsługuje Health Connect i GainForm nie ma skąd wziąć jej danych.</p>
      <p className="small"><b>2.</b> Jeśli jest, włącz jej wszystkie zgody na <b>zapis</b>. Sprawdź też w jej ustawieniach, czy synchronizacja z Health Connect jest włączona.</p>
      <p className="small"><b>3.</b> Otwórz tamtą aplikację, poczekaj, aż pobierze dane z zegarka, wróć tu i dotknij „Synchronizuj”.</p>
      <p className="small"><b>4.</b> Aplikacja umie wysyłać tylko do Google Fit? Połącz ją z Google Fit, a w Google Fit włącz synchronizację z Health Connect.</p>
      <p className="tiny muted">Gdy kilka aplikacji mierzy to samo, kroki, sen i kalorie nie sumują się podwójnie.</p>
      <button className="btn or block mt8" onClick={healthOpenSettings}>Otwórz Health Connect</button>
    </Sheet>}
  </>;
}

export function HealthScreen({ onClose }: { onClose: () => void }) {
  const st = useStore(s => s);
  const h = st.health.today;
  const r = useMemo(() => readiness(st), [st]);
  const [how, setHow] = useState(false);
  const needPerms = (st.health.permsV || 1) < HEALTH_PERMS_V;
  const grant = async () => {
    const ok = await healthConnect();
    update(x => { x.health.permsV = HEALTH_PERMS_V; if (ok) x.health.connected = true; });
    // Po dwóch odmowach Android nie pokazuje już okna zgody, zostają ustawienia Health Connect.
    const denied = await healthDenied();
    if (denied?.length) { toast('Włącz pozostałe zgody dla GainForm w Health Connect.', 5000); healthOpenSettings(); }
    syncHealth(false);
  };
  const last14 = Array.from({ length: 14 }, (_, i) => todayStr(new Date(Date.now() - (13 - i) * 864e5)));
  const days = st.health.days || {};
  const sleepGoal = st.quests.find(q => q.id === 'sleep')?.target || 7.5;
  const stepGoal = st.quests.find(q => q.id === 'steps')?.target || 8000;
  const pts = (k: 'rhr' | 'hrv') => last14.filter(d => days[d]?.[k]).map(d => ({ x: short(d), y: days[d][k]! }));
  const sleepAvg = baseline(days, 'sleepH');
  const withHr = st.workouts.filter(w => w.hr && (w.hr.avg || w.hr.kcal)).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 8);
  const ext = uniqueWorkouts(st.health.ext || [], st.workouts).slice(0, 8);
  const stages = h?.sleepH ? [['deep', 'Głęboki', h.deepMin, '#2f6bff'], ['rem', 'REM', h.remMin, '#a35bff'], ['light', 'Płytki', h.lightMin, '#6aa8ff'], ['awake', 'Wybudzenia', h.awakeMin, '#ffb27a']] as const : [];
  const stageSum = stages.reduce((s, x) => s + (x[2] || 0), 0);

  return (
    <Full title="Zdrowie z zegarka" onClose={onClose}>
      {needPerms && <div className="card" style={{ borderColor: 'var(--or)' }}>
        <b>Nowe dane z zegarka</b>
        <div className="small mt8">GainForm umie teraz czytać HRV, saturację, oddechy, VO2max, tkankę tłuszczową, piętra, wszystkie kalorie i treningi z zegarka. Przyznaj dostęp jednym dotknięciem.</div>
        <button className="btn or block mt8" onClick={grant}>⌚ Przyznaj dostęp</button>
      </div>}

      {r ? <div className="card">
        <div className="row" style={{ gap: 14, alignItems: 'center' }}>
          <Ring r={r} />
          <div className="grow"><div className="mono tiny muted">GOTOWOŚĆ DZIŚ</div><div className="display" style={{ fontSize: 24, color: r.color }}>{r.label}</div><div className="small">{r.tip}</div></div>
        </div>
        {r.parts.map(p => <div key={p.k} className="mt8">
          <div className="between small"><span>{p.name}: <b>{p.value}</b> <span className="muted">({p.base})</span></span><b>{p.score}</b></div>
          <div style={{ height: 6, background: '#26262a', borderRadius: 3, overflow: 'hidden', marginTop: 4 }}><div style={{ width: p.score + '%', height: '100%', background: 'var(--or)' }} /></div>
        </div>)}
        {r.parts.length < 3 && <div className="tiny muted mt8">{r.baseDays < 3 ? 'HRV i tętno spoczynkowe dojdą do wyniku, gdy zegarek zbierze min. 3 noce (Twoja norma).' : 'Twój zegarek nie wysyła wszystkich pomiarów (HRV albo tętna spoczynkowego), więc wynik liczy się z tego, co jest.'}</div>}
        <button className="btn ghost small mt8" onClick={() => setHow(true)}>Jak to liczymy?</button>
      </div> : <div className="card small muted">Gotowość do treningu pojawi się, gdy zegarek zmierzy Twój sen.</div>}

      {h?.sleepH !== undefined && <>
        <div className="sec-title">🌙 Ostatnia noc</div>
        <div className="card">
          <div className="between"><b className="display" style={{ fontSize: 26 }}>{fmtMin(Math.round(h.sleepH * 60))}</b><span className="small muted">{hm(h.bedAt)} → {hm(h.wakeAt)}</span></div>
          {stageSum > 0 && <>
            <div className="row mt8" style={{ height: 14, borderRadius: 7, overflow: 'hidden', gap: 0 }}>
              {stages.map(([k, , m, c]) => m ? <div key={k} style={{ width: m / stageSum * 100 + '%', height: '100%', background: c, flex: 'none' }} /> : null)}
            </div>
            <div className="row mt8" style={{ flexWrap: 'wrap', gap: 10 }}>
              {stages.map(([k, n, m, c]) => m !== undefined ? <span key={k} className="tiny"><span style={{ color: c }}>●</span> {n} {fmtMin(m)}</span> : null)}
            </div>
            {h.deepMin !== undefined && <div className="tiny muted mt8">Sen głęboki to czas, gdy mięśnie najmocniej się regenerują (wydziela się hormon wzrostu). Dobrze, gdy to 13–23% nocy. U Ciebie: {Math.round(h.deepMin / (h.sleepH * 60) * 100)}%.</div>}
          </>}
          {sleepAvg && <div className="tiny muted mt8">Średnio z ostatnich nocy: {Math.round(sleepAvg.value * 10) / 10} h · cel {sleepGoal} h</div>}
        </div>
      </>}

      <div className="sec-title">Dziś</div>
      <div className="stats3">
        {tiles(h, st).map(t => <div key={t.k} className="clickable" onClick={() => toast(t.info, 6000)}>
          <b style={{ fontSize: 17 }}>{t.v ?? '–'}{t.v !== undefined && t.unit ? <span className="tiny muted"> {t.unit}</span> : null}</b>
          <small>{t.icon} {t.name}</small>
        </div>)}
      </div>
      <div className="tiny muted mb8">„–” znaczy, że żadna aplikacja nie wysłała tego do Health Connect. Dotknij kafelka, żeby zobaczyć, co oznacza.</div>

      <div className="sec-title">Sen · 14 dni</div>
      <div className="card"><BarChart bars={last14.map(d => ({ label: String(parseDate(d).getDate()), value: days[d]?.sleepH || 0, hi: (days[d]?.sleepH || 0) >= sleepGoal }))} goal={sleepGoal} /></div>
      <div className="sec-title">Kroki · 14 dni</div>
      <div className="card"><BarChart bars={last14.map(d => ({ label: String(parseDate(d).getDate()), value: days[d]?.steps || 0, hi: (days[d]?.steps || 0) >= stepGoal }))} goal={stepGoal} /></div>
      <div className="sec-title">HRV · 14 dni</div>
      <div className="card"><LineChart points={pts('hrv')} unit=" ms" empty="Brak pomiarów HRV z zegarka." /></div>
      <div className="sec-title">Tętno spoczynkowe · 14 dni</div>
      <div className="card"><LineChart points={pts('rhr')} unit="" empty="Brak pomiarów tętna spoczynkowego." /></div>

      {withHr.length > 0 && <>
        <div className="sec-title">❤️ Treningi z tętnem</div>
        {withHr.map(w => <div key={w.id} className="li"><div className="grow"><div className="t">{w.name}</div><div className="s">{short(w.date)} · śr. {w.hr!.avg ?? '–'} bpm · max {w.hr!.max ?? '–'} bpm{w.hr!.kcal ? ' · ' + w.hr!.kcal + ' kcal' : ''}</div></div></div>)}
      </>}

      {ext.length > 0 && <>
        <div className="sec-title">🏃 Treningi z innych aplikacji</div>
        {ext.map(w => <div key={w.id} className="li"><div className="grow"><div className="t">{workoutName(w.type)}</div><div className="s">{ago(w.at)} · {fmtMin(w.min)}{w.km ? ' · ' + w.km + ' km' : ''}{w.kcal ? ' · ' + w.kcal + ' kcal' : ''} · {appName(w.src)}</div></div></div>)}
        <div className="tiny muted mt8">Tylko podgląd. Poziom i serię dni budują treningi zapisane w GainForm.</div>
      </>}

      <Sources onGrant={grant} />

      <div className="row mt16">
        <button className="btn or grow" onClick={() => syncHealth(false)}>⌚ Synchronizuj</button>
        <button className="btn ghost" onClick={healthOpenSettings}>Uprawnienia</button>
      </div>
      <div className="tiny muted mt8 mb8">Ostatnia synchronizacja: {h ? hm(h.fetchedAt) : '–'}. Dane czyta Health Connect z aplikacji zegarka (Samsung Health, Garmin Connect, Zepp, Fitbit, Mi Fitness…). Zostają na telefonie.</div>

      {how && <Sheet onClose={() => setHow(false)} title="Jak liczymy gotowość?">
        <p className="small">Wynik 0–100 łączy trzy pomiary z zegarka. Każdy porównujemy z <b>Twoją normą</b> (mediana z ostatnich 14 dni), a nie z cudzą średnią.</p>
        <p className="small"><b>Sen (40%)</b>: ile spałeś względem celu z zadania dnia. Mało snu głębokiego (poniżej 10% nocy) obniża wynik.</p>
        <p className="small"><b>HRV (35%)</b>: nocna zmienność rytmu serca. Spadek o 15% poniżej normy to wyraźny sygnał zmęczenia.</p>
        <p className="small"><b>Tętno spoczynkowe (25%)</b>: każde uderzenie powyżej normy obniża wynik.</p>
        <p className="small">Tak działa trening sterowany HRV, opisany w badaniach Kiviniemi (2007) i Plews (2013): w dni z niską gotowością lżejszy trening daje lepsze efekty niż ciśnięcie na siłę.</p>
        <p className="tiny muted">To wskazówka, nie diagnoza. Gdy czujesz się źle, słuchaj ciała.</p>
      </Sheet>}
    </Full>
  );
}
