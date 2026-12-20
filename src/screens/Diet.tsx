import { useRef, useState } from 'react';
import { useStore, update, todayStr, uid } from '../store';
import { dailyTargets } from '../logic/nutrition';
import { analyzePhoto, analyzeText, dayTotals, shrinkImage, KEY_URL, type FoodEstimate } from '../logic/food';
import { listenOnce } from '../logic/voice';
import { NumInput, Sheet, toast } from '../ui/common';
import { haptic } from '../native';
import type { Meal } from '../types';

type Src = Meal['source'];
interface Job { source: Src; img?: string; text: string }

/** Białko z posiłków liczy się też do zadania dnia „Zjedz białko”. */
function syncProtein(date: string) {
  update(s => { const p = dayTotals(s.meals || [], date).protein; (s.questLog[date] ||= {}).protein = p; });
}

export function DietSection() {
  const st = useStore(s => s);
  const t = dailyTargets(st.profile);
  const today = todayStr();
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
      <div style={{ height: 7, background: '#26262a', borderRadius: 4, overflow: 'hidden', marginTop: 3 }}><div style={{ width: Math.min(100, v / Math.max(1, max) * 100) + '%', height: '100%', background: v > max * 1.1 ? '#e0b000' : 'var(--or)' }} /></div></div>
  );

  return (
    <>
      <div className="sec-title" id="diet">Dzisiejsza dieta</div>
      <div className="card">
        <div className="between"><div><div className="display" style={{ fontSize: 28 }}>{Math.round(tot.kcal)} <span className="muted" style={{ fontSize: 16 }}>/ {t.kcal} kcal</span></div><div className="muted small">{t.note}</div></div></div>
        {bar(tot.kcal, t.kcal, 'Kalorie', 'kcal')}
        {bar(tot.protein, t.protein, 'Białko', 'g')}
        {bar(tot.carbs, t.carbs, 'Węglowodany', 'g')}
        {bar(tot.fat, t.fat, 'Tłuszcze', 'g')}
        <div className="row mt12">
          <button className="btn or grow" onClick={need(() => file.current?.click())}>📷 Zdjęcie</button>
          <button className="btn grow" onClick={need(onVoice)}>🎤 Powiedz</button>
          <button className="btn grow" onClick={need(() => setJob({ source: 'text', text: '' }))}>✍️ Wpisz</button>
        </div>
        <input ref={file} type="file" accept="image/*" capture="environment" hidden onChange={e => onPhoto(e.target.files?.[0])} />
        {meals.map(m => (
          <div key={m.id} className="li mt8" onClick={() => setEdit(m)}>
            <div className="ico" style={{ background: '#2a1407', fontSize: 18 }}>{m.source === 'photo' ? '📷' : m.source === 'voice' ? '🎤' : '✍️'}</div>
            <div className="grow"><div className="t">{m.name}</div><div className="s">{new Date(m.at).toLocaleTimeString('pl-PL', { hour: '2-digit', minute: '2-digit' })} · B {m.protein} g · W {m.carbs} g · T {m.fat} g</div></div>
            <b className="or">{m.kcal}</b>
          </div>
        ))}
        {!meals.length && <div className="tiny muted mt8">Zrób zdjęcie talerza albo powiedz, co zjadłeś. AI policzy kalorie, białko, węglowodany i tłuszcze.</div>}
      </div>

      {job && <AnalyzeSheet job={job} onClose={() => setJob(null)} onAdd={(e, src) => {
        const m: Meal = { id: 'm_' + uid(), date: today, at: Date.now(), name: e.name, kcal: e.kcal, protein: e.protein, fat: e.fat, carbs: e.carbs, source: src, items: e.items };
        update(s => { (s.meals ||= []).push(m); }); syncProtein(today); haptic('success'); toast(`Dodano: ${e.name} · ${e.kcal} kcal`); setJob(null);
      }} />}
      {edit && <MealSheet meal={edit} onClose={() => setEdit(null)} />}
      {keyOpen && <KeySheet onClose={() => setKeyOpen(false)} />}
    </>
  );
}

function AnalyzeSheet({ job, onClose, onAdd }: { job: Job; onClose: () => void; onAdd: (e: FoodEstimate, src: Src) => void }) {
  const key = useStore(s => s.settings.geminiKey) || '';
  const t = dailyTargets(useStore(s => s.profile));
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
        <div className="small mt8">To {pct(res.kcal, t.kcal)}% Twoich kalorii na dziś i {pct(res.protein, t.protein)}% białka.</div>
        <button className="btn or block big mt12" onClick={() => onAdd(res, job.source)}>Dodaj do dzisiejszej diety</button>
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
