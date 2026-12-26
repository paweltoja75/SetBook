import { useEffect, useRef, useState } from 'react';
import { useStore, update, getState, uid } from '../store';
import type { Profile as P, Quest } from '../types';
import { aiExport } from '../logic/aiExport';
import { CURRENT_BUILD, checkUpdate, refreshUpdate, lastStatus, isNewer, APK_URL, CURRENT_VERSION, type UpdateStatus } from '../logic/update';
import CHANGELOG from '../changelog.json';
import { KeySheet } from './Diet';
import { csvExport, exportJson, importText, refreshReminders, backupNow } from '../logic/ops';
import { dailyTargets } from '../logic/nutrition';
import { e1rm, fmt } from '../logic/training';
import { copyText, saveOrShare, isNative } from '../native';
import { HEALTH_PERMS_V, healthAvailable, healthConnect, healthOpenSettings } from '../health';
import CreatineDose from '../ui/CreatineDose';
import { testWatch } from '../logic/water';
import { ThemesRow } from './Themes';
import { HealthScreen } from './Health';
import { ConnectGuide } from '../ui/ConnectGuide';
import { syncHealth } from '../App';
import { useOnRefresh } from '../ui/PullRefresh';
import { I, Logo, NumInput, Sheet, Stepper, Toggle, toast } from '../ui/common';
import { PlatesSheet } from './Workout';

export default function Profile() {
  const st = useStore(s => s);
  const p = st.profile, s = st.settings;
  const [sheet, setSheet] = useState<null | 'profile' | 'quests' | 'aikey' | 'paste' | '1rm' | 'plates' | 'kcal' | 'reset'>(null);
  const [healthFull, setHealthFull] = useState(false);
  const [guide, setGuide] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  const setS = <K extends keyof typeof s>(k: K, v: (typeof s)[K]) => update(x => { x.settings[k] = v; });
  const t = dailyTargets(p, s);
  const creatineOn = !!st.quests.find(q => q.id === 'creatine')?.active;

  const connectHealth = async () => {
    const a = await healthAvailable();
    if (!a.ok) { if (isNative()) setGuide(true); else toast(a.reason || 'Health Connect niedostępny', 5000); return; }
    const ok = await healthConnect();
    update(x => { x.health.connected = ok; if (ok) x.health.permsV = HEALTH_PERMS_V; });
    if (ok) { toast('Połączono z Health Connect ⌚'); syncHealth(); } else toast('Nie przyznano dostępu. Możesz to zmienić w ustawieniach Health Connect.', 5000);
  };
  const onFile = async (f?: File) => { if (!f) return; const r = importText(await f.text()); toast(r.msg, 4000); };
  const date = new Date().toISOString().slice(0, 10);

  return (
    <>
      <div className="topbar"><h1 className="h2 display">Profil</h1></div>
      <div className="card" onClick={() => setSheet('profile')}>
        <div className="between"><div><div className="display h3">{p.name || 'Zawodnik'}</div><div className="small muted">{p.sex === 'k' ? 'Kobieta' : 'Mężczyzna'}{p.age ? ' · ' + p.age + ' lat' : ''}{p.weight ? ' · ' + fmt(p.weight) + ' kg' : ''}{p.height ? ' · ' + p.height + ' cm' : ''}</div></div><span className="chip">{I.edit} Edytuj</span></div>
        <div className="small mt8">Cel: <b>{{ sila: 'Siła', masa: 'Masa', redukcja: 'Redukcja', forma: 'Forma' }[p.goal]}</b> · {p.daysPerWeek}× w tygodniu · {p.minutes} min · {{ poczatkujacy: 'początkujący', sredni: 'średni', zaawansowany: 'zaawansowany' }[p.experience]}</div>
        <div className="stats3 mt8"><div><b>{t.kcal}</b><small>kcal</small></div><div><b>{t.protein} g</b><small>białka</small></div><div><b>{t.bmi ?? '–'}</b><small>BMI</small></div></div>
      </div>

      <ThemesRow />

      <div className="sec-title">Zegarek i zdrowie</div>
      <div className="set-row">
        <div className="t">⌚ Health Connect<div className="s">{st.health.connected ? `Połączono${st.health.today ? ' · ostatnio ' + new Date(st.health.today.fetchedAt).toLocaleTimeString('pl-PL', { hour: '2-digit', minute: '2-digit' }) : ''}` : 'Sen z fazami, tętno, HRV, kroki, kalorie, VO2max i waga z zegarka (Samsung, Garmin, Xiaomi, Fitbit…) przez Health Connect'}</div></div>
        {st.health.connected ? <button className="btn" onClick={() => syncHealth(false)}>Synchronizuj</button> : <button className="btn or" onClick={connectHealth}>Połącz</button>}
      </div>
      {st.health.today && <div className="stats4">
        <div><b>{st.health.today.steps !== undefined ? Math.round(st.health.today.steps / 100) / 10 + 'k' : '–'}</b><small>kroki</small></div>
        <div><b>{st.health.today.sleepH ?? '–'}</b><small>sen h</small></div>
        <div><b>{st.health.today.restingHr ?? '–'}</b><small>tętno spocz.</small></div>
        <div><b>{st.health.today.weight ?? '–'}</b><small>waga</small></div>
      </div>}
      {st.health.connected && <button className="btn or block small mb8" onClick={() => setHealthFull(true)}>⌚ Zdrowie z zegarka: wszystkie dane</button>}
      <button className="btn ghost block small mb8" onClick={() => setGuide(true)}>Jaki masz zegarek? Zobacz, jak go podłączyć</button>
      {guide && <ConnectGuide onClose={() => setGuide(false)} />}
      {healthFull && <HealthScreen onClose={() => setHealthFull(false)} />}
      {st.health.connected && <div className="row"><button className="btn ghost small" onClick={healthOpenSettings}>Uprawnienia Health Connect</button><button className="btn ghost small" onClick={() => update(x => { x.health.connected = false; })}>Rozłącz</button></div>}

      <div className="sec-title">AI do diety</div>
      <button className="set-row" style={{ width: '100%', textAlign: 'left' }} onClick={() => setSheet('aikey')}><span className="t">🤖 Klucz Gemini do analizy posiłków<div className="s">{st.settings.geminiKey ? 'Ustawiony · zdjęcie i głos działają' : 'Brak · potrzebny do zdjęć i głosu (darmowy)'}</div></span>{I.next}</button>

      <div className="sec-title">Zadania dnia (nawyki)</div>
      <button className="set-row" style={{ width: '100%', textAlign: 'left' }} onClick={() => setSheet('quests')}><span className="t">💧 Woda, kroki, sen, białko i własne nawyki<div className="s">{st.quests.filter(q => q.active).length} aktywne · ustaw cele</div></span>{I.next}</button>

      <div className="sec-title">Trening</div>
      <div className="set-row"><div className="t">Domyślna przerwa<div className="s">gdy plan nie mówi inaczej</div></div><div style={{ width: 150 }}><Stepper value={s.restSec} onChange={v => setS('restSec', Math.max(15, v || 90))} step={15} /></div></div>
      <div className="set-row"><div className="t">Automatyczny minutnik przerwy<div className="s">startuje po zaliczeniu serii</div></div><Toggle on={s.autoRest} onChange={v => setS('autoRest', v)} /></div>
      <div className="set-row"><div className="t">Zapas powtórzeń (RIR)<div className="s">ile powtórzeń zostało w baku; lepsze podpowiedzi ciężaru</div></div><Toggle on={s.showRir} onChange={v => setS('showRir', v)} /></div>
      <div className="set-row"><div className="t">Treningi w tygodniu<div className="s">to samo co w profilu; ustala misje i ile dni przerwy mieści się w serii 🔥</div></div><div style={{ width: 130 }}><Stepper value={s.weeklyTarget} onChange={v => { const n = Math.min(7, Math.max(1, Math.round(v || 3))); update(x => { x.settings.weeklyTarget = n; x.profile.daysPerWeek = n; }); }} step={1} /></div></div>
      <div className="set-row"><div className="t">Wibracje</div><Toggle on={s.vibrate} onChange={v => setS('vibrate', v)} /></div>

      <div className="sec-title">Powiadomienia</div>
      <div className="set-row"><div className="t">Przypomnienie o treningu<div className="s">codziennie, chyba że już ćwiczyłeś</div></div><Toggle on={s.remindersOn} onChange={v => { setS('remindersOn', v); setTimeout(() => refreshReminders(), 200); }} /></div>
      {s.remindersOn && <div className="set-row"><div className="t">Godzina</div><input type="time" value={s.reminderTime} style={{ width: 120 }} onChange={e => { setS('reminderTime', e.target.value); setTimeout(() => refreshReminders(), 200); }} /></div>}
      <div className="set-row"><div className="t">💧 Woda na pasku<div className="s">przypięta z przyciskami +250 i +500 ml, znika po wypełnieniu celu dnia</div></div><Toggle on={s.waterBar} onChange={v => setS('waterBar', v)} /></div>
      <div className="set-row"><div className="t">⌚ Przypomnienia o wodzie<div className="s">na telefonie i zegarku, dopóki cel nie jest wypełniony</div></div><Toggle on={s.waterRemind} onChange={v => setS('waterRemind', v)} /></div>
      {s.waterRemind && <>
        <div className="set-row"><div className="t">Co ile godzin</div><div className="pills">{[1, 2, 3].map(h => <button key={h} className={'pill' + (s.waterEveryH === h ? ' on' : '')} onClick={() => setS('waterEveryH', h)}>{h} h</button>)}</div></div>
        <div className="set-row"><div className="t">Od – do</div><div className="row"><input type="time" aria-label="Przypomnienia o wodzie od" value={s.waterFrom} style={{ width: 110 }} onChange={e => { if (e.target.value) setS('waterFrom', e.target.value); }} /><input type="time" aria-label="Przypomnienia o wodzie do" value={s.waterTo} style={{ width: 110 }} onChange={e => { if (e.target.value) setS('waterTo', e.target.value); }} /></div></div>
      </>}
      <div className="set-row"><div className="t">💊 Kreatyna na pasku<div className="s">przypięta z przyciskiem „Wzięta”, znika po odhaczeniu porcji. Włącza też zadanie dnia</div></div><Toggle on={creatineOn && s.creatineBar} onChange={v => update(x => { x.settings.creatineBar = v; if (v) { const q = x.quests.find(y => y.id === 'creatine'); if (q) { if (!q.active) x.settings.creatineRemind = true; q.active = true; } } })} /></div>
      {creatineOn && <div className="card tight"><CreatineDose /></div>}
      {creatineOn && <div className="set-row"><div className="t">⌚ Przypomnienia o kreatynie<div className="s">na telefonie i zegarku co 3 h do 22:00, dopóki nie odhaczysz</div></div><Toggle on={s.creatineRemind} onChange={v => setS('creatineRemind', v)} /></div>}
      {creatineOn && s.creatineRemind && <div className="set-row"><div className="t">Pierwsze przypomnienie</div><input type="time" aria-label="Pierwsze przypomnienie o kreatynie" value={s.creatineFrom} style={{ width: 120 }} onChange={e => { if (e.target.value) setS('creatineFrom', e.target.value); }} /></div>}
      {(s.waterRemind || (creatineOn && s.creatineRemind)) && <>
        <button className="btn block small mb8" onClick={async () => toast(await testWatch(), 5000)}>⌚ Wyślij próbne powiadomienie na zegarek</button>
        <div className="tiny muted mb8">Amazfit: w aplikacji Zepp wejdź w Profil → zegarek → Powiadomienia i przypomnienia → Alerty aplikacji i włącz GainForm. Przy innym zegarku włącz GainForm w jego aplikacji.</div>
      </>}
      <div className="tiny muted">W trakcie treningu na pasku powiadomień widać aktualne ćwiczenie i serię, a koniec przerwy daje sygnał nawet przy zablokowanym ekranie.</div>

      <div className="sec-title">Narzędzia</div>
      <div className="stats3">
        <button className="btn" onClick={() => setSheet('1rm')}>🧮<br />1RM</button>
        <button className="btn" onClick={() => setSheet('plates')}>🏋️<br />Talerze</button>
        <button className="btn" onClick={() => setSheet('kcal')}>🍽️<br />Kalorie</button>
      </div>

      <div className="sec-title">Twoje dane</div>
      <div className="card small">
        <b>Dane są tylko na tym telefonie.</b> Aktualizacje aplikacji ich nie kasują. Po każdym treningu GainForm zapisuje też kopię w Dokumentach (GainForm/gainform-kopia.json){s.lastBackupAt ? `, ostatnio ${new Date(s.lastBackupAt).toLocaleString('pl-PL')}` : ''}. Treningi nigdy nie są usuwane automatycznie.
      </div>
      <div className="stats2">
        <button className="btn" onClick={() => saveOrShare(`gainform-kopia-${date}.json`, exportJson(), 'application/json')}>💾 Zapisz kopię</button>
        <button className="btn" onClick={() => file.current?.click()}>📂 Wczytaj kopię</button>
        <button className="btn" onClick={async () => { await copyText(exportJson()); toast('Skopiowano dane do schowka'); }}>📋 Kopiuj jako tekst</button>
        <button className="btn" onClick={() => setSheet('paste')}>📥 Wklej tekst</button>
        <button className="btn" onClick={() => saveOrShare(`gainform-treningi-${date}.csv`, csvExport(getState()), 'text/csv')}>📊 Eksport CSV</button>
        <button className="btn" onClick={() => saveOrShare(`gainform-analiza-${date}.md`, aiExport(getState()), 'text/markdown')}>🤖 Do analizy AI</button>
        {isNative() && <button className="btn" onClick={async () => { await backupNow(); toast('Zapisano kopię w Dokumentach'); }}>🔄 Kopia teraz</button>}
      </div>
      <input ref={file} type="file" accept=".json,application/json,text/plain" hidden onChange={e => onFile(e.target.files?.[0])} />
      <p className="tiny muted mt8">Wczytanie kopii łączy dane: treningi z kopii i z telefonu zostają. Obsługuje też pliki ze starej wersji aplikacji.</p>
      <p className="tiny muted">„Do analizy AI” tworzy plik z Twoimi treningami. Wyślij go do Claude lub innego asystenta i poproś o ocenę planu.</p>
      <div className="sec-title">Aktualizacje</div>
      <UpdateRow />
      <div className="sec-title">Co nowego</div>
      <div className="tiny muted mb8">Numer wersji: MAJOR.MINOR.PATCH. Pierwsza cyfra rośnie przy przebudowie aplikacji, druga przy nowych funkcjach, trzecia przy samych poprawkach.</div>
      <Changelog />
      <button className="btn ghost block muted mt8" onClick={() => setSheet('reset')}>Zacznij od nowa…</button>
      <div className="center mt16" style={{ opacity: .9 }}><div style={{ display: 'inline-block' }}><Logo size={72} /></div><div className="tiny muted mt8">GainForm · zrobione dla siebie i kumpli 💪</div></div>

      {sheet === 'profile' && <ProfileSheet onClose={() => setSheet(null)} />}
      {sheet === 'quests' && <QuestsSheet onClose={() => setSheet(null)} />}
      {sheet === 'aikey' && <KeySheet onClose={() => setSheet(null)} />}
      {sheet === 'paste' && <PasteSheet onClose={() => setSheet(null)} />}
      {sheet === '1rm' && <OneRm onClose={() => setSheet(null)} />}
      {sheet === 'plates' && <PlatesSheet initial={60} onClose={() => setSheet(null)} />}
      {sheet === 'kcal' && <Sheet onClose={() => setSheet(null)} title="Zapotrzebowanie">
        <div className="stats3"><div><b>{t.bmr}</b><small>BMR</small></div><div><b>{t.tdee}</b><small>TDEE</small></div><div><b>{t.kcal}</b><small>cel kcal</small></div></div>
        <div className="stats3 mt8"><div><b>{t.protein} g</b><small>białko</small></div><div><b>{t.carbs} g</b><small>węgle</small></div><div><b>{t.fat} g</b><small>tłuszcz</small></div></div>
        <p className="small muted mt12">Wzór Mifflina-St Jeora z Twoją aktywnością i liczbą treningów. {t.note} Woda: {t.waterL} l (40 ml na kg masy ciała), kroki: {t.steps}, sen: {t.sleepH} h. Zmień dane w profilu, aby przeliczyć.</p>
      </Sheet>}
      {sheet === 'reset' && <Sheet onClose={() => setSheet(null)} title="Zacząć od nowa?">
        <p className="muted">Najpierw zapiszemy kopię wszystkich danych. Potem aplikacja wróci do ekranu powitalnego. Treningi zostaną usunięte z telefonu, ale będziesz mieć je w pliku kopii.</p>
        <button className="btn danger block" onClick={async () => { await saveOrShare(`gainform-kopia-${date}.json`, exportJson(), 'application/json'); localStorage.setItem('setbook_v3_przed_resetem', exportJson()); localStorage.removeItem('setbook_v3'); location.reload(); }}>Zapisz kopię i zacznij od nowa</button>
      </Sheet>}
    </>
  );
}

function UpdateRow() {
  const [st, setSt] = useState<UpdateStatus | null>(null);
  const [busy, setBusy] = useState(false);
  // Nowsza wersja znana z cichego sprawdzenia pokazuje się od razu, bez klikania.
  useEffect(() => { checkUpdate().then(u => { if (u && isNewer(u)) setSt(cur => cur ?? { kind: 'new', info: u }); }); }, []);
  const refresh = async () => { setBusy(true); try { setSt(await refreshUpdate()); } finally { setBusy(false); } };
  useOnRefresh(() => { const s = lastStatus(); if (s) setSt(s); });
  const isNew = st?.kind === 'new';
  const msg = busy ? 'Sprawdzam…'
    : !st ? 'Dotknij „Odśwież”, aby sprawdzić, czy jest nowa wersja.'
    : st.kind === 'new' && st.building ? `Wersja ${st.info.version} (build ${st.info.build}) jest gotowa, ale właśnie powstaje jeszcze nowsza. Odśwież za kilka minut.`
    : st.kind === 'new' && st.stale ? `Ostatnio znana nowa wersja to ${st.info.version}. Nie udało się sprawdzić, czy jest nowsza.`
    : st.kind === 'new' ? `Nowa wersja ${st.info.version} (build ${st.info.build}) jest gotowa. Instaluje się na starą, dane zostają.`
    : st.kind === 'building' ? '⏳ Nowa wersja właśnie się przygotowuje. Odśwież za kilka minut.'
    : st.kind === 'current' ? `✓ Masz najnowszą wersję. Sprawdzono o ${new Date(st.at).toLocaleTimeString('pl-PL', { hour: '2-digit', minute: '2-digit' })}.`
    : navigator.onLine ? 'GitHub teraz nie odpowiada. Spróbuj później albo pobierz najnowszą wersję od razu.' : 'Brak internetu. Połącz się i odśwież ponownie.';
  return (
    <div className="card tight" style={isNew ? { borderColor: 'var(--or)' } : undefined}>
      <div className="row" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <div className="grow" style={{ flex: 1 }}><b className="small">Wersja {CURRENT_VERSION}{CURRENT_BUILD ? ` · build ${CURRENT_BUILD}` : ''}</b><div className="tiny muted" role="status">{msg}</div></div>
        <button className="btn" disabled={busy} onClick={refresh}>🔄 Odśwież</button>
      </div>
      {st?.kind === 'error' && navigator.onLine && <button className="btn block mt8" onClick={() => window.open(APK_URL, '_blank')}>⬇️ Pobierz najnowszą</button>}
      {isNew && <button className="btn or block mt8" onClick={() => window.open(APK_URL, '_blank')}>⬇️ Pobierz {st.info.version || 'nową wersję'}</button>}
    </div>
  );
}

function ProfileSheet({ onClose }: { onClose: () => void }) {
  const cur = useStore(s => s.profile);
  const [p, setP] = useState<P>(cur);
  const set = <K extends keyof P>(k: K, v: P[K]) => setP(x => ({ ...x, [k]: v }));
  const pills = <K extends keyof P>(k: K, opts: [P[K], string][]) => <div className="row wrap">{opts.map(([v, l]) => <button key={String(v)} className={'pill' + (p[k] === v ? ' on' : '')} onClick={() => set(k, v)}>{l}</button>)}</div>;
  return (
    <Sheet onClose={onClose} title="Twój profil">
      <label className="f">Imię</label><input value={p.name} onChange={e => set('name', e.target.value)} maxLength={24} />
      <label className="f">Płeć</label>{pills('sex', [['m', 'Mężczyzna'], ['k', 'Kobieta']])}
      <div className="stats2 mt8" style={{ gap: 8 }}>
        <div><label className="f">Wiek</label><NumInput value={p.age} onChange={v => set('age', v)} inputMode="numeric" /></div>
        <div><label className="f">Wzrost (cm)</label><NumInput value={p.height} onChange={v => set('height', v)} inputMode="numeric" /></div>
        <div><label className="f">Waga (kg)</label><NumInput value={p.weight} onChange={v => set('weight', v)} /></div>
        <div><label className="f">Waga docelowa</label><NumInput value={p.targetWeight} onChange={v => set('targetWeight', v)} /></div>
      </div>
      <label className="f">Cel</label>{pills('goal', [['sila', 'Siła'], ['masa', 'Masa'], ['redukcja', 'Redukcja'], ['forma', 'Forma']])}
      <label className="f">Doświadczenie</label>{pills('experience', [['poczatkujacy', 'Początkujący'], ['sredni', 'Średni'], ['zaawansowany', 'Zaawansowany']])}
      <label className="f">Treningi w tygodniu</label>{pills('daysPerWeek', [[2, '2×'], [3, '3×'], [4, '4×'], [5, '5×'], [6, '6×']])}
      <label className="f">Długość treningu</label>{pills('minutes', [[45, '45'], [60, '60'], [75, '75'], [90, '90 min']])}
      <label className="f">Miejsce</label>{pills('place', [['silownia', 'Siłownia'], ['dom', 'Dom'], ['kalistenika', 'Kalistenika']])}
      <label className="f">Aktywność w ciągu dnia</label>{pills('activity', [['siedzaca', 'Siedząca'], ['mieszana', 'Mieszana'], ['fizyczna', 'Fizyczna']])}
      <label className="f">Sen (h)</label><NumInput value={p.sleepAvg} onChange={v => set('sleepAvg', v)} />
      <label className="f">Dieta</label>{pills('diet', [['brak', 'Bez ograniczeń'], ['wege', 'Wege'], ['keto', 'Keto'], ['inne', 'Inna']])}
      <button className="btn or block big mt16" onClick={() => { update(x => { x.profile = p; x.settings.weeklyTarget = p.daysPerWeek; }); toast('Zapisano profil'); onClose(); }}>Zapisz</button>
    </Sheet>
  );
}

function QuestsSheet({ onClose }: { onClose: () => void }) {
  const quests = useStore(s => s.quests);
  const bw = useStore(s => s.profile.weight);
  const [title, setTitle] = useState('');
  const upd = (id: string, patch: Partial<Quest>) => update(x => { const q = x.quests.find(y => y.id === id); if (q) Object.assign(q, patch); });
  return (
    <Sheet onClose={onClose} title="Zadania dnia">
      <p className="muted small">Nawyki budują statystykę Dyscypliny (poziom LV liczy się tylko z treningów). Cel wody to zawsze 40 ml na kg Twojej masy ciała. Kroki, sen i wodę może wpisywać zegarek przez Health Connect.</p>
      {quests.map(q => (
        <div key={q.id} className="card tight">
          <div className="between"><b>{q.icon} {q.title}</b><Toggle on={q.active} onChange={v => upd(q.id, { active: v })} /></div>
          {q.active && q.id === 'creatine' && <div className="mt8"><CreatineDose /></div>}
          {q.active && q.id !== 'creatine' && <div className="row mt8">
            <div className="grow"><div className="tiny muted">cel ({q.unit})</div>{q.id === 'water' ? <div className="small" style={{ padding: '10px 0' }}>{q.target} l = 40 ml × {bw || 75} kg</div> : <NumInput value={q.target} onChange={v => upd(q.id, { target: Math.max(q.step, v || q.step) })} />}</div>
            {q.id.startsWith('q_') && <button className="iconbtn" style={{ marginTop: 14 }} onClick={() => update(x => { x.quests = x.quests.filter(y => y.id !== q.id); })}>{I.trash}</button>}
          </div>}
        </div>
      ))}
      <label className="f">Własny nawyk (zaliczany jednym dotknięciem)</label>
      <div className="row"><input value={title} onChange={e => setTitle(e.target.value)} placeholder="np. Bez słodyczy, 5 porcji warzyw, medytacja" /><button className="btn or" onClick={() => {
        if (!title.trim()) return;
        update(x => { x.quests.push({ id: 'q_' + uid(), title: title.trim(), icon: '⭐', target: 1, unit: 'raz', step: 1, xp: 10, active: true }); });
        setTitle('');
      }}>Dodaj</button></div>
    </Sheet>
  );
}

function PasteSheet({ onClose }: { onClose: () => void }) {
  const [t, setT] = useState('');
  return (
    <Sheet onClose={onClose} title="Wklej kopię jako tekst">
      <p className="muted small">Wklej tekst skopiowany z GainForm (nowej lub starej wersji). Dane zostaną połączone z tymi na telefonie.</p>
      <textarea rows={8} value={t} onChange={e => setT(e.target.value)} placeholder='{"app":"GainForm", …}' />
      <button className="btn or block big mt12" onClick={() => { const r = importText(t); toast(r.msg, 4000); if (r.ok) onClose(); }}>Wczytaj</button>
    </Sheet>
  );
}

function OneRm({ onClose }: { onClose: () => void }) {
  const [w, setW] = useState<number | undefined>(80);
  const [r, setR] = useState<number | undefined>(5);
  const one = e1rm(w || 0, r || 0);
  return (
    <Sheet onClose={onClose} title="Kalkulator 1RM">
      <div className="stats2" style={{ gap: 8 }}>
        <div><label className="f">Ciężar (kg)</label><Stepper value={w} onChange={setW} step={2.5} /></div>
        <div><label className="f">Powtórzenia</label><Stepper value={r} onChange={setR} step={1} /></div>
      </div>
      <div className="center display mt16" style={{ fontSize: 44, color: 'var(--or2)' }}>{fmt(one)} kg</div>
      <div className="center muted small">szacowany maks na 1 powtórzenie (Epley)</div>
      <div className="card mt12">{[95, 90, 85, 80, 75, 70, 65, 60].map(p => <div key={p} className="between small" style={{ padding: '3px 0' }}><span>{p}%</span><b>{fmt(Math.round(one * p / 100 / 2.5) * 2.5)} kg</b><span className="muted">~{Math.max(1, Math.round((100 / p - 1) * 30))} powt.</span></div>)}</div>
    </Sheet>
  );
}

/** Najnowsza wersja rozwinięta; starsze dopiero po „Rozwiń”, każda otwierana osobno. */
function Changelog() {
  const [older, setOlder] = useState(false);
  const [latest, ...rest] = CHANGELOG;
  return (
    <>
      <ChangelogEntry e={latest} open />
      {rest.length > 0 && <button className="btn block changelog-more" aria-expanded={older} onClick={() => setOlder(o => !o)}><span className="arr" aria-hidden>▼</span>{older ? 'Zwiń' : 'Rozwiń'}</button>}
      {older && rest.map(e => <ChangelogEntry key={e.version} e={e} />)}
    </>
  );
}

function ChangelogEntry({ e, open }: { e: (typeof CHANGELOG)[number]; open?: boolean }) {
  return (
    <details className="card tight changelog" open={open}>
      <summary><b>{e.version}</b>{e.version === CURRENT_VERSION && <span className="badge-mini">masz tę</span>} <span className="small">{e.title}</span><div className="tiny muted">{new Date(e.date + 'T12:00').toLocaleDateString('pl-PL', { day: 'numeric', month: 'long', year: 'numeric' })}</div></summary>
      <ul className="small">{e.changes.map(c => <li key={c}>{c}</li>)}</ul>
    </details>
  );
}
