import { useRef, useState } from 'react';
import { useStore, update, todayStr, uid } from '../store';
import { dailyTargets, DIET_GOALS } from '../logic/nutrition';
import { analyzePhoto, analyzeText, dayTotals, shrinkImage, reviewWeek, KEY_URL, type FoodEstimate, type WeekReview } from '../logic/food';
import { listenOnce } from '../logic/voice';
import { NumInput, Sheet, toast, Full, BarChart, Stepper } from '../ui/common';
import { haptic } from '../native';
import { ExpertSection } from './Experts';
import type { Meal, MealSlot, DietGoal } from '../types';

export const SLOTS: [MealSlot, string, string][] = [['sniadanie', 'Śniadanie', '🍳'], ['obiad', 'Obiad', '🍲'], ['kolacja', 'Kolacja', '🥗'], ['przekaska', 'Przekąska', '🍎']];
const slotNow = (): MealSlot => { const h = new Date().getHours(); return h < 11 ? 'sniadanie' : h < 16 ? 'obiad' : h < 21 ? 'kolacja' : 'przekaska'; };
const slotOf = (m: Meal): MealSlot => m.slot || (() => { const h = new Date(m.at).getHours(); return h < 11 ? 'sniadanie' : h < 16 ? 'obiad' : h < 21 ? 'kolacja' : 'przekaska'; })();
const PL_DAY = (d: string) => new Date(d + 'T12:00').toLocaleDateString('pl-PL', { weekday: 'long', day: 'numeric', month: 'long' });

type Src = Meal['source'];
interface Job { source: Src; img?: string; text: string }

/** Białko z posiłków liczy się też do zadania dnia „Zjedz białko”. */
function syncProtein(date: string) {
  update(s => { const p = dayTotals(s.meals || [], date).protein; (s.questLog[date] ||= {}).protein = p; });
}

export function DietSection({ date, compact, onFull }: { date?: string; compact?: boolean; onFull?: () => void }) {
  const st = useStore(s => s);
  const t = dailyTargets(st.profile, st.settings);
  const today = date || todayStr();
  const isToday = today === todayStr();
  const [manual, setManual] = useState(false);
  const meals = (st.meals || []).filter(m => m.date === today).sort((a, b) => a.at - b.at);
  const tot = dayTotals(st.meals || [], today);
  const [job, setJob] = useState<Job | null>(null);
  const [edit, setEdit] = useState<Meal | null>(null);
  const [keyOpen, setKeyOpen] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  const hasKey = !!st.settings.geminiKey;

  const need = (fn: () => void) => () => { if (!hasKey) { setKeyOpen(true); return; } fn(); };
  const onPhoto = async (f?: File) => {
    if (!f) return;
    try { const img = await shrinkImage(f); setJob({ source: 'photo', img, text: '' }); } catch (e) { toast((e as Error).message); }
    if (file.current) file.current.value = '';
  };
  const onVoice = async () => {
    try { const text = await listenOnce(); if (!text) { toast('Nic nie usłyszałem. Spróbuj jeszcze raz.'); return; } setJob({ source: 'voice', text }); }
    catch (e) { toast((e as Error).message, 4500); }
  };
  const bar = (v: number, max: number, label: string, unit: string) => (
    <div className="mt8"><div className="between tiny"><span>{label}</span><span className="muted">{Math.round(v)} / {max} {unit}</span></div>
      <div style={{ height: 7, background: 'var(--track)', borderRadius: 4, overflow: 'hidden', marginTop: 3 }}><div style={{ width: Math.min(100, v / Math.max(1, max) * 100) + '%', height: '100%', background: v > max * 1.1 ? '#e0b000' : 'var(--or)' }} /></div></div>
  );

  const hd = st.health.today;
  const ext = hd && (hd.eatenKcal || hd.proteinG) && isToday && todayStr(new Date(hd.fetchedAt)) === today ? hd : undefined;

  return (
    <>
      {compact && <div className="between" id="diet"><span className="sec-title">Dzisiejsza dieta</span>{onFull && <button className="chip" onClick={onFull}>Tydzień i cele ›</button>}</div>}
      <div className="card">
        <div className="between"><div><div className="display" style={{ fontSize: 28 }}>{Math.round(tot.kcal)} <span className="muted" style={{ fontSize: 16 }}>/ {t.kcal} kcal</span></div><div className="muted small">{t.note}</div></div></div>
        {bar(tot.kcal, t.kcal, 'Kalorie', 'kcal')}
        {bar(tot.protein, t.protein, 'Białko', 'g')}
        {bar(tot.carbs, t.carbs, 'Węglowodany', 'g')}
        {bar(tot.fat, t.fat, 'Tłuszcze', 'g')}
        {!!ext && <div className="tiny muted mt8">🔗 Z innych aplikacji dziś: {ext.eatenKcal || 0} kcal{ext.proteinG ? ` · białko ${ext.proteinG} g` : ''}. Nie dodaje się do sumy, żeby ten sam posiłek nie liczył się dwa razy.</div>}
        <div className="row mt12">
          <button className="btn or grow" onClick={need(() => file.current?.click())}>📷 Zdjęcie</button>
          <button className="btn grow" onClick={need(onVoice)}>🎤 Powiedz</button>
          <button className="btn grow" onClick={need(() => setJob({ source: 'text', text: '' }))}>✍️ Wpisz</button>
        </div>
        <button className="btn ghost block mt8 small" onClick={() => setManual(true)}>＋ Dodaj ręcznie (znane wartości)</button>
        <input ref={file} type="file" accept="image/*" capture="environment" hidden onChange={e => onPhoto(e.target.files?.[0])} />
        {SLOTS.map(([sl, name, ic]) => {
          const list = meals.filter(m => slotOf(m) === sl);
          if (!list.length) return null;
          return <div key={sl}><div className="between tiny muted mt12"><span>{ic} {name.toUpperCase()}</span><span>{list.reduce((a, m) => a + m.kcal, 0)} kcal</span></div>
            {list.map(m => (
              <div key={m.id} className="li mt8" onClick={() => setEdit(m)}>
                <div className="ico" style={{ background: 'var(--or-dim)', fontSize: 18 }}>{m.source === 'photo' ? '📷' : m.source === 'voice' ? '🎤' : m.source === 'manual' ? '＋' : '✍️'}</div>
                <div className="grow"><div className="t">{m.name}</div><div className="s">{new Date(m.at).toLocaleTimeString('pl-PL', { hour: '2-digit', minute: '2-digit' })} · B {m.protein} g · W {m.carbs} g · T {m.fat} g</div></div>
                <b className="or">{m.kcal}</b>
              </div>
            ))}</div>;
        })}
        {!meals.length && <div className="tiny muted mt8">{isToday ? 'Zrób zdjęcie talerza albo powiedz, co zjadłeś. AI policzy kalorie, białko, węglowodany i tłuszcze.' : 'Brak posiłków tego dnia. Możesz je dopisać.'}</div>}
      </div>

      {job && <AnalyzeSheet job={job} date={today} onClose={() => setJob(null)} onAdd={(e, src, slot) => { addMeal(today, e, src, slot); setJob(null); }} />}
      {manual && <ManualSheet date={today} onClose={() => setManual(false)} />}
      {edit && <MealSheet meal={edit} onClose={() => setEdit(null)} />}
      {keyOpen && <KeySheet onClose={() => setKeyOpen(false)} />}
    </>
  );
}

function addMeal(date: string, e: Pick<FoodEstimate, 'name' | 'kcal' | 'protein' | 'fat' | 'carbs'> & { items?: FoodEstimate['items'] }, src: Meal['source'], slot: MealSlot) {
  const at = date === todayStr() ? Date.now() : new Date(date + 'T' + ({ sniadanie: '08', obiad: '13', kolacja: '18', przekaska: '16' }[slot]) + ':00').getTime();
  const m: Meal = { id: 'm_' + uid(), date, at, name: e.name, kcal: e.kcal, protein: e.protein, fat: e.fat, carbs: e.carbs, source: src, slot, items: e.items };
  update(s => { (s.meals ||= []).push(m); }); syncProtein(date); haptic('success'); toast(`Dodano: ${e.name} · ${e.kcal} kcal`);
}

function SlotPick({ value, onChange }: { value: MealSlot; onChange: (v: MealSlot) => void }) {
  return <div className="pills mt8">{SLOTS.map(([v, l, ic]) => <button key={v} className={'pill' + (v === value ? ' on' : '')} onClick={() => onChange(v)}>{ic} {l}</button>)}</div>;
}

function ManualSheet({ date, onClose }: { date: string; onClose: () => void }) {
  const [slot, setSlot] = useState<MealSlot>(slotNow());
  const [name, setName] = useState('');
  const [por, setPor] = useState(1);
  const [v, setV] = useState({ kcal: 0, protein: 0, carbs: 0, fat: 0 });
  const set = (k: keyof typeof v, x?: number) => setV({ ...v, [k]: Math.max(0, x || 0) });
  const tot = (k: keyof typeof v) => Math.round(v[k] * por);
  return (
    <Sheet onClose={onClose} title="＋ Dodaj posiłek">
      <SlotPick value={slot} onChange={setSlot} />
      <label className="f mt12">Nazwa</label>
      <input value={name} onChange={e => setName(e.target.value)} placeholder="np. Skyr naturalny" />
      <label className="f mt8">Porcje</label>
      <Stepper value={por} onChange={x => setPor(Math.max(0.5, Math.round((x || 1) * 2) / 2))} step={0.5} min={0.5} />
      <div className="tiny muted mt8">Wartości na 1 porcję (z etykiety):</div>
      <div className="stats2 mt8" style={{ gap: 8 }}>
        <div><label className="f">kcal</label><NumInput value={v.kcal || undefined} onChange={x => set('kcal', x)} inputMode="numeric" /></div>
        <div><label className="f">białko g</label><NumInput value={v.protein || undefined} onChange={x => set('protein', x)} /></div>
        <div><label className="f">węglowodany g</label><NumInput value={v.carbs || undefined} onChange={x => set('carbs', x)} /></div>
        <div><label className="f">tłuszcze g</label><NumInput value={v.fat || undefined} onChange={x => set('fat', x)} /></div>
      </div>
      {por !== 1 && <div className="small mt8">Razem: {tot('kcal')} kcal · B {tot('protein')} · W {tot('carbs')} · T {tot('fat')}</div>}
      <button className="btn or block big mt12" disabled={!name.trim() || !v.kcal} onClick={() => { addMeal(date, { name: name.trim() + (por !== 1 ? ` ×${String(por).replace('.', ',')}` : ''), kcal: tot('kcal'), protein: tot('protein'), carbs: tot('carbs'), fat: tot('fat') }, 'manual', slot); onClose(); }}>Dodaj</button>
    </Sheet>
  );
}

function AnalyzeSheet({ job, date, onClose, onAdd }: { job: Job; date: string; onClose: () => void; onAdd: (e: FoodEstimate, src: Src, slot: MealSlot) => void }) {
  const key = useStore(s => s.settings.geminiKey) || '';
  const t = dailyTargets(useStore(s => s.profile), useStore(s => s.settings));
  const [slot, setSlot] = useState<MealSlot>(slotNow());
  const [text, setText] = useState(job.text);
  const [busy, setBusy] = useState(false);
  const [res, setRes] = useState<FoodEstimate | null>(null);
  const [err, setErr] = useState('');
  const started = useRef(false);
  const run = async () => {
    if (!job.img && !text.trim()) { setErr('Opisz, co zjadłeś.'); return; }
    setBusy(true); setErr('');
    try { setRes(job.img ? await analyzePhoto(key, job.img, text.trim()) : await analyzeText(key, text.trim())); }
    catch (e) { setErr((e as Error).message); }
    finally { setBusy(false); }
  };
  // Zatwierdzone zdjęcie albo głosówka idą od razu do analizy.
  if (!started.current && (job.img || (job.source === 'voice' && job.text))) { started.current = true; setTimeout(run, 0); }
  const pct = (v: number, max: number) => Math.round(v / Math.max(1, max) * 100);
  const set = (k: 'kcal' | 'protein' | 'fat' | 'carbs', v?: number) => res && setRes({ ...res, [k]: Math.max(0, Math.round(v || 0)) });
  return (
    <Sheet onClose={onClose} title={job.source === 'photo' ? '📷 Analiza zdjęcia' : job.source === 'voice' ? '🎤 Analiza głosówki' : '✍️ Opisz posiłek'}>
      {job.img && <img src={'data:image/jpeg;base64,' + job.img} alt="Posiłek" style={{ width: '100%', maxHeight: 220, objectFit: 'cover', borderRadius: 14 }} />}
      <textarea className="mt8" rows={job.img ? 1 : 3} value={text} onChange={e => setText(e.target.value)} placeholder={job.img ? 'Dopisek (opcjonalnie), np. duża porcja, smażone na oleju' : 'np. 2 kromki chleba z masłem orzechowym i Nutellą'} />
      {!res && <button className="btn or block mt8" disabled={busy} onClick={run}>{busy ? '⏳ AI liczy…' : 'Analizuj'}</button>}
      {err && <div className="small mt8" style={{ color: 'var(--red)' }}>{err}</div>}
      {res && <>
        <div className="mt12"><b className="h3 display">{res.name}</b> <span className="badge-mini">pewność: {res.confidence}</span></div>
        {res.items.length > 0 && <div className="small muted mt8">{res.items.map(i => `${i.name}${i.grams ? ' ' + i.grams + ' g' : ''} (${i.kcal} kcal)`).join(' · ')}</div>}
        {res.note && <div className="tiny muted mt8">{res.note}</div>}
        <div className="stats2 mt12" style={{ gap: 8 }}>
          <div><label className="f">kcal</label><NumInput value={res.kcal} onChange={v => set('kcal', v)} inputMode="numeric" /></div>
          <div><label className="f">białko g</label><NumInput value={res.protein} onChange={v => set('protein', v)} inputMode="numeric" /></div>
          <div><label className="f">węglowodany g</label><NumInput value={res.carbs} onChange={v => set('carbs', v)} inputMode="numeric" /></div>
          <div><label className="f">tłuszcze g</label><NumInput value={res.fat} onChange={v => set('fat', v)} inputMode="numeric" /></div>
        </div>
        <div className="small mt8">To {pct(res.kcal, t.kcal)}% Twoich dziennych kalorii i {pct(res.protein, t.protein)}% białka.</div>
        <SlotPick value={slot} onChange={setSlot} />
        <button className="btn or block big mt12" onClick={() => onAdd(res, job.source, slot)}>{date === todayStr() ? 'Dodaj do dzisiejszej diety' : 'Dodaj do: ' + PL_DAY(date)}</button>
        <button className="btn ghost block mt8" onClick={() => { setRes(null); run(); }}>Przelicz jeszcze raz</button>
      </>}
      <div className="tiny muted mt12">Wynik to szacunek AI. Popraw liczby, jeśli znasz dokładne.</div>
    </Sheet>
  );
}

function MealSheet({ meal, onClose }: { meal: Meal; onClose: () => void }) {
  const [m, setM] = useState(meal);
  const set = (k: 'kcal' | 'protein' | 'fat' | 'carbs', v?: number) => setM({ ...m, [k]: Math.max(0, Math.round(v || 0)) });
  return (
    <Sheet onClose={onClose} title={meal.name}>
      <input value={m.name} onChange={e => setM({ ...m, name: e.target.value })} />
      <div className="stats2 mt8" style={{ gap: 8 }}>
        <div><label className="f">kcal</label><NumInput value={m.kcal} onChange={v => set('kcal', v)} inputMode="numeric" /></div>
        <div><label className="f">białko g</label><NumInput value={m.protein} onChange={v => set('protein', v)} inputMode="numeric" /></div>
        <div><label className="f">węglowodany g</label><NumInput value={m.carbs} onChange={v => set('carbs', v)} inputMode="numeric" /></div>
        <div><label className="f">tłuszcze g</label><NumInput value={m.fat} onChange={v => set('fat', v)} inputMode="numeric" /></div>
      </div>
      {meal.items && meal.items.length > 0 && <div className="small muted mt8">{meal.items.map(i => `${i.name}${i.grams ? ' ' + i.grams + ' g' : ''}`).join(' · ')}</div>}
      <SlotPick value={slotOf(m)} onChange={v => setM({ ...m, slot: v })} />
      <button className="btn or block mt12" onClick={() => { update(s => { const i = s.meals.findIndex(x => x.id === m.id); if (i >= 0) s.meals[i] = m; }); syncProtein(m.date); onClose(); }}>Zapisz</button>
      <button className="btn ghost block mt8 muted" onClick={() => { update(s => { s.meals = s.meals.filter(x => x.id !== m.id); }); syncProtein(m.date); toast('Usunięto posiłek'); onClose(); }}>Usuń posiłek</button>
    </Sheet>
  );
}

export function KeySheet({ onClose }: { onClose: () => void }) {
  const cur = useStore(s => s.settings.geminiKey) || '';
  const [k, setK] = useState(cur);
  return (
    <Sheet onClose={onClose} title="🤖 Klucz AI (Gemini)">
      <p className="small">Analiza posiłków działa na darmowym AI Google (Gemini). Potrzebny jest Twój własny, darmowy klucz. Robisz to raz:</p>
      <ol className="small">
        <li>Otwórz <a href={KEY_URL} target="_blank" rel="noreferrer" className="or">aistudio.google.com/apikey</a> i zaloguj się kontem Google.</li>
        <li>Kliknij „Create API key” i skopiuj klucz.</li>
        <li>Wklej go poniżej.</li>
      </ol>
      <input value={k} onChange={e => setK(e.target.value.trim())} placeholder="AIza…" autoComplete="off" />
      <p className="tiny muted">Klucz zostaje tylko w tym telefonie i nie trafia do kopii zapasowej. Darmowy limit wystarcza na kilkadziesiąt analiz dziennie.</p>
      <button className="btn or block mt8" onClick={() => { update(s => { s.settings.geminiKey = k || undefined; }); toast(k ? 'Zapisano klucz AI' : 'Usunięto klucz AI'); onClose(); }}>Zapisz</button>
    </Sheet>
  );
}

// ---------------- Pełny ekran diety: tydzień, historia, cele, kreator, analiza AI ----------------
const addDays = (d: string, n: number) => { const x = new Date(d + 'T12:00'); x.setDate(x.getDate() + n); return todayStr(x); };
const monday = (d: string) => { const x = new Date(d + 'T12:00'); const wd = (x.getDay() + 6) % 7; return addDays(d, -wd); };

export function DietScreen({ onClose }: { onClose: () => void }) {
  const st = useStore(s => s);
  const t = dailyTargets(st.profile, st.settings);
  const [day, setDay] = useState(todayStr());
  const [metric, setMetric] = useState<'kcal' | 'protein' | 'carbs' | 'fat'>('kcal');
  const [sheet, setSheet] = useState<null | 'targets' | 'wizard'>(null);
  const [rev, setRev] = useState<WeekReview | null>(null);
  const [busy, setBusy] = useState(false);
  const mon = monday(day);
  const week = Array.from({ length: 7 }, (_, i) => addDays(mon, i));
  const meals = st.meals || [];
  const tot = (d: string) => dayTotals(meals, d);
  const goalOf = { kcal: t.kcal, protein: t.protein, carbs: t.carbs, fat: t.fat }[metric];
  const logged = week.filter(d => tot(d).kcal > 0);
  const avg = (k: 'kcal' | 'protein') => logged.length ? Math.round(logged.reduce((a, d) => a + tot(d)[k], 0) / logged.length) : 0;
  const prevMon = addDays(mon, -7);
  const prevLogged = Array.from({ length: 7 }, (_, i) => addDays(prevMon, i)).filter(d => tot(d).kcal > 0);
  const prevAvg = prevLogged.length ? Math.round(prevLogged.reduce((a, d) => a + tot(d).kcal, 0) / prevLogged.length) : 0;

  const review = async () => {
    if (!st.settings.geminiKey) { toast('Najpierw dodaj klucz AI w Profilu → AI do diety'); return; }
    if (logged.length < 2) { toast('Zapisz posiłki z co najmniej 2 dni tego tygodnia'); return; }
    setBusy(true);
    const lines = logged.map(d => `${d}: ${tot(d).kcal} kcal, B ${Math.round(tot(d).protein)} g, W ${Math.round(tot(d).carbs)} g, T ${Math.round(tot(d).fat)} g; posiłki: ${meals.filter(m => m.date === d).map(m => m.name).join(', ')}`).join('\n');
    const goalName = DIET_GOALS.find(g => g.id === st.profile.dietGoal)?.name || st.profile.goal;
    const ctx = `Profil: ${st.profile.sex === 'k' ? 'kobieta' : 'mężczyzna'}, ${st.profile.age || '?'} lat, ${st.profile.weight || '?'} kg, cel: ${goalName}, treningi ${st.profile.daysPerWeek}/tydz.\nCele dzienne: ${t.kcal} kcal, białko ${t.protein} g, węgle ${t.carbs} g, tłuszcze ${t.fat} g.\nTydzień:\n${lines}`;
    try { setRev(await reviewWeek(st.settings.geminiKey, ctx)); } catch (e) { toast((e as Error).message, 4000); }
    setBusy(false);
  };

  return (
    <Full title="Dieta" onClose={onClose}>
      <div className="row mt8"><button className="btn grow small" onClick={() => setDay(addDays(day, -7))}>‹ Poprzedni tydzień</button><button className="btn grow small" disabled={addDays(mon, 7) > todayStr()} onClick={() => setDay(addDays(day, 7) > todayStr() ? todayStr() : addDays(day, 7))}>Następny ›</button></div>
      <div className="week-strip mt8">
        {week.map(d => { const x = new Date(d + 'T12:00'); const has = tot(d).kcal > 0; return (
          <button key={d} className={'wday' + (d === day ? ' on' : '') + (d > todayStr() ? ' fut' : '')} disabled={d > todayStr()} onClick={() => setDay(d)}>
            <span className="tiny">{['Pn', 'Wt', 'Śr', 'Cz', 'Pt', 'Sb', 'Nd'][(x.getDay() + 6) % 7]}</span><b>{x.getDate()}</b><i style={{ background: has ? 'var(--or)' : 'transparent' }} />
          </button>); })}
      </div>
      <div className="small muted mt8" style={{ textTransform: 'capitalize' }}>{day === todayStr() ? 'Dziś' : PL_DAY(day)}</div>
      <DietSection date={day} />

      <div className="sec-title">Historia tygodnia</div>
      <div className="card">
        <div className="pills">{([['kcal', 'Kalorie'], ['protein', 'Białko'], ['carbs', 'Węgle'], ['fat', 'Tłuszcze']] as const).map(([k, l]) => <button key={k} className={'pill' + (metric === k ? ' on' : '')} onClick={() => setMetric(k)}>{l}</button>)}</div>
        <BarChart goal={goalOf} bars={week.map(d => ({ label: ['Pn', 'Wt', 'Śr', 'Cz', 'Pt', 'Sb', 'Nd'][(new Date(d + 'T12:00').getDay() + 6) % 7], value: Math.round(tot(d)[metric]), hi: d === day }))} />
        <div className="tiny muted">Linia przerywana = Twój cel ({goalOf} {metric === 'kcal' ? 'kcal' : 'g'}).</div>
        {logged.length ? <div className="small mt8">Średnio {avg('kcal')} kcal i {avg('protein')} g białka w {logged.length} {logged.length === 1 ? 'dniu' : 'dniach'} z wpisami.{prevAvg ? ` Tydzień wcześniej: ${prevAvg} kcal (${avg('kcal') - prevAvg >= 0 ? '+' : ''}${avg('kcal') - prevAvg}).` : ''}</div>
          : <div className="small muted mt8">Brak wpisów w tym tygodniu.</div>}
      </div>

      <div className="sec-title">Analiza AI tygodnia</div>
      <div className="card">
        {!rev && <><div className="small muted">AI przejrzy Twoje posiłki z tego tygodnia: braki białka, jakość jedzenia i dwie proste zamiany.</div><button className="btn or block mt12" disabled={busy} onClick={review}>{busy ? '⏳ AI analizuje…' : '🤖 Przeanalizuj tydzień'}</button></>}
        {rev && <>
          <p className="small">{rev.summary}</p>
          {rev.good.length > 0 && <><div className="tiny" style={{ color: 'var(--green)' }}>CO IDZIE DOBRZE</div><ul className="small">{rev.good.map((x, i) => <li key={i}>{x}</li>)}</ul></>}
          {rev.gaps.length > 0 && <><div className="tiny" style={{ color: '#e0b000' }}>DO POPRAWY</div><ul className="small">{rev.gaps.map((x, i) => <li key={i}>{x}</li>)}</ul></>}
          {rev.swaps.length > 0 && <><div className="tiny or">ZAMIANY</div><ul className="small">{rev.swaps.map((x, i) => <li key={i}>{x}</li>)}</ul></>}
          <button className="btn ghost block mt8" onClick={() => setRev(null)}>Zamknij analizę</button>
        </>}
      </div>

      <div className="sec-title">Twoje cele</div>
      <button className="card row" style={{ width: '100%', textAlign: 'left' }} onClick={() => setSheet('targets')}>
        <div className="grow"><div className="display" style={{ fontSize: 22 }}>{t.kcal} kcal</div><div className="small muted">B {t.protein} g · W {t.carbs} g · T {t.fat} g · {t.note}</div></div><span className="muted">✎</span>
      </button>
      <button className="btn block" onClick={() => setSheet('wizard')}>🎯 Ustaw cel od nowa (kreator)</button>
      {sheet === 'targets' && <TargetsSheet onClose={() => setSheet(null)} onWizard={() => setSheet('wizard')} />}
      {sheet === 'wizard' && <GoalWizard onClose={() => setSheet(null)} />}
      <ExpertSection tool="diet" withSaved />
    </Full>
  );
}

function TargetsSheet({ onClose, onWizard }: { onClose: () => void; onWizard: () => void }) {
  const st = useStore(s => s);
  const t = dailyTargets(st.profile, st.settings);
  const [v, setV] = useState({ kcal: t.kcal, protein: t.protein, carbs: t.carbs, fat: t.fat });
  const set = (k: keyof typeof v, x?: number) => setV({ ...v, [k]: Math.max(0, Math.round(x || 0)) });
  const fromMacros = v.protein * 4 + v.carbs * 4 + v.fat * 9;
  return (
    <Sheet onClose={onClose} title="Cele diety">
      <div className="tiny muted mb8">Sugerowane cele same się przeliczają, gdy zmieniasz wagę lub cel. Własne wartości zostają stałe.</div>
      <label className="f">Kalorie (kcal)</label><NumInput value={v.kcal} onChange={x => set('kcal', x)} inputMode="numeric" />
      <div className="stats2 mt8" style={{ gap: 8, gridTemplateColumns: '1fr 1fr 1fr' }}>
        <div><label className="f">Białko g</label><NumInput value={v.protein} onChange={x => set('protein', x)} inputMode="numeric" /></div>
        <div><label className="f">Węgle g</label><NumInput value={v.carbs} onChange={x => set('carbs', x)} inputMode="numeric" /></div>
        <div><label className="f">Tłuszcz g</label><NumInput value={v.fat} onChange={x => set('fat', x)} inputMode="numeric" /></div>
      </div>
      {Math.abs(fromMacros - v.kcal) > 60 && <div className="tiny mt8" style={{ color: '#e0b000' }}>Makro dają {fromMacros} kcal, a cel to {v.kcal} kcal.</div>}
      <button className="btn or block mt12" onClick={() => { update(s => { s.settings.macroOverride = { ...v }; }); toast('Zapisano własne cele'); onClose(); }}>Zapisz</button>
      <button className="btn cream block mt8" onClick={() => { update(s => { s.settings.macroOverride = undefined; }); toast('Przywrócono sugerowane cele'); onClose(); }}>Przywróć sugerowane</button>
      <button className="btn ghost block mt8" onClick={onWizard}>Kreator celu</button>
    </Sheet>
  );
}

function GoalWizard({ onClose }: { onClose: () => void }) {
  const p = useStore(s => s.profile);
  const [step, setStep] = useState(0);
  const [d, setD] = useState({ height: p.height || 178, weight: p.weight || 75, age: p.age || 28, sex: p.sex, targetWeight: p.targetWeight || p.weight || 75, dietGoal: (p.dietGoal || 'rekompozycja') as DietGoal, activity: p.activity });
  const prev = dailyTargets({ ...p, ...d });
  const ACT: [typeof d.activity, string, string][] = [['siedzaca', 'Siedząca', 'Praca przy biurku, mało ruchu'], ['mieszana', 'Mieszana', 'Trochę chodzenia w ciągu dnia'], ['fizyczna', 'Fizyczna', 'Praca fizyczna, dużo ruchu']];
  const save = () => { update(s => { Object.assign(s.profile, d); s.settings.macroOverride = undefined; }); haptic('success'); toast('Nowy cel zapisany'); onClose(); };
  const num = (k: 'height' | 'weight' | 'age' | 'targetWeight', label: string, unit: string, stepV: number) => (
    <div className="mt8"><label className="f">{label} ({unit})</label><Stepper value={d[k]} onChange={x => setD({ ...d, [k]: x || 0 })} step={stepV} /></div>
  );
  return (
    <Sheet onClose={onClose} title={`Krok ${step + 1} z 4`}>
      <div style={{ height: 4, background: 'var(--track)', borderRadius: 2 }}><div style={{ height: 4, borderRadius: 2, background: 'var(--or)', width: (step + 1) * 25 + '%' }} /></div>
      {step === 0 && <><div className="display mt12" style={{ fontSize: 22 }}>Twoje dane</div><div className="tiny muted">Do policzenia, ile spalasz w spoczynku.</div>
        {num('height', 'Wzrost', 'cm', 1)}{num('weight', 'Waga', 'kg', 0.5)}{num('age', 'Wiek', 'lata', 1)}
        <div className="pills mt8">{([['m', 'Mężczyzna'], ['k', 'Kobieta']] as const).map(([v, l]) => <button key={v} className={'pill' + (d.sex === v ? ' on' : '')} onClick={() => setD({ ...d, sex: v })}>{l}</button>)}</div></>}
      {step === 1 && <><div className="display mt12" style={{ fontSize: 22 }}>Jaki cel?</div>
        {num('targetWeight', 'Waga docelowa', 'kg', 0.5)}
        <div className="opt-grid mt12">{DIET_GOALS.map(g => <button key={g.id} className={'opt' + (d.dietGoal === g.id ? ' on' : '')} onClick={() => setD({ ...d, dietGoal: g.id })}><b>{g.icon} {g.name}</b><span className="tiny muted">{g.sub}</span></button>)}</div></>}
      {step === 2 && <><div className="display mt12" style={{ fontSize: 22 }}>Ile się ruszasz?</div><div className="tiny muted">Bez treningów. Treningi z planu dolicza aplikacja.</div>
        {ACT.map(([v, l, s]) => <button key={v} className={'opt mt8' + (d.activity === v ? ' on' : '')} style={{ width: '100%' }} onClick={() => setD({ ...d, activity: v })}><b>{l}</b><span className="tiny muted">{s}</span></button>)}</>}
      {step === 3 && <><div className="display mt12" style={{ fontSize: 22 }}>Twój dzienny cel</div>
        <div className="card mt8" style={{ textAlign: 'center' }}><div className="tiny muted">KALORIE NA DZIEŃ</div><div className="display" style={{ fontSize: 40 }}>{prev.kcal}</div><div className="tiny muted">spalasz ok. {prev.tdee} kcal</div></div>
        <div className="stats2" style={{ gridTemplateColumns: '1fr 1fr 1fr', gap: 8 }}>
          <div className="card tight"><div className="tiny or">BIAŁKO</div><b>{prev.protein} g</b></div><div className="card tight"><div className="tiny or">WĘGLE</div><b>{prev.carbs} g</b></div><div className="card tight"><div className="tiny or">TŁUSZCZ</div><b>{prev.fat} g</b></div>
        </div>
        {d.targetWeight !== d.weight && <div className="small muted">{(() => { const diff = Math.abs(prev.kcal - prev.tdee); const kg = Math.abs(d.targetWeight - d.weight); return diff > 50 ? `Przy ${diff} kcal ${prev.kcal < prev.tdee ? 'deficytu' : 'nadwyżki'} dziennie zmiana o ${String(kg).replace('.', ',')} kg zajmie ok. ${Math.max(1, Math.round(kg * 7700 / diff / 7))} tyg.` : 'Przy tym celu waga zmienia się powoli.'; })()}</div>}</>}
      <div className="row mt16">
        {step > 0 && <button className="btn" onClick={() => setStep(step - 1)}>‹ Wstecz</button>}
        {step < 3 ? <button className="btn or grow" onClick={() => setStep(step + 1)}>Dalej</button> : <button className="btn or grow" onClick={save}>Zapisz cel</button>}
      </div>
    </Sheet>
  );
}
