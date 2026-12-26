import { useStore, update, getExercise } from '../store';
import type { IdeaId } from '../types';
import { IDEAS, IDEA_RULES, IDEA_TWEAKS, IDEA_WEEK, type Idea } from '../data/ideas';
import { cycleFor, cycleLifts, gripMiniReady, ideasDoneThisWeek, todayIdea, weekdayIdx } from '../logic/ideas';
import { estimateMinutes } from '../logic/training';
import { startIdea } from '../logic/ops';
import { Sheet, Toggle } from '../ui/common';
import { haptic } from '../native';

const reps = (e: Idea['exercises'][number]) => {
  const k = getExercise(e.exerciseId).kind;
  if (e.exerciseId === 'wrist_roller') return e.sets + ' rundy';
  return `${e.sets}×${e.repMin === e.repMax ? e.repMin : e.repMin + '–' + e.repMax}${k === 'time' ? ' s' : ''}`;
};

/** Jeden wiersz na ekranie Dziś. */
export function IdeaRow({ onOpen }: { onOpen: () => void }) {
  const st = useStore(s => s);
  if (st.settings.ideasOff) return null;
  const t = todayIdea(st);
  return (
    <div className="arc clickable" onClick={onOpen}>
      <span style={{ fontSize: 22 }}>💡</span>
      <div className="grow"><div className="t">{t.title.toUpperCase()}</div><div className="s">{t.text}</div></div>
      <span className="muted">›</span>
    </div>
  );
}

export function IdeasSheet({ onClose }: { onClose: () => void }) {
  const st = useStore(s => s);
  const today = weekdayIdx();
  const done = ideasDoneThisWeek(st);
  const now = todayIdea(st);
  const mini = gripMiniReady(st);
  const list = IDEAS.filter(i => i.id !== 'gripMini' || mini);
  const first = list.filter(i => now.ideas.includes(i.id)), rest = list.filter(i => !now.ideas.includes(i.id));
  const start = (id: IdeaId) => { if (st.activeWorkoutId) return; startIdea(id); haptic('medium'); onClose(); };
  const lifts = cycleLifts(st).map(id => cycleFor(st, id));

  const card = (i: Idea) => (
    <div key={i.id} className="card tight" style={now.ideas.includes(i.id) ? { borderColor: 'var(--or)' } : undefined}>
      <div className="between"><b>{i.icon} {i.name}</b><span className="muted small">~{i.minutes || estimateMinutes(i.exercises)} min</span></div>
      <div className="tiny muted">{i.when}{done.some(d => d.id === i.id) ? ' · w tym tygodniu zrobione ✓' : ''}</div>
      <div className="small mt8">{i.lead}</div>
      <details className="mt8"><summary className="small muted">Ćwiczenia i wskazówki</summary>
        {i.exercises.map(e => <div key={e.exerciseId} className="between small" style={{ padding: '5px 0' }}><span>{getExercise(e.exerciseId).name}{e.priority === 'opt' && <span className="badge-mini">opc.</span>}</span><span className="muted">{reps(e)}</span></div>)}
        <ul className="small muted idea-notes">{i.notes.map(n => <li key={n}>{n}</li>)}</ul>
      </details>
      <button className={'btn block mt8' + (now.ideas.includes(i.id) ? ' or' : '')} disabled={!!st.activeWorkoutId} onClick={() => start(i.id)}>Zacznij: {i.name}</button>
    </div>
  );

  return (
    <Sheet onClose={onClose} title="💡 Pomysły treningowe">
      <p className="small muted" style={{ marginTop: 0 }}>Dodatki do Twojego planu. Nic nie zmieniają w Twoich treningach ani w podpowiedziach ciężarów.</p>
      <div className="idea-week">{IDEA_WEEK.map((d, i) => {
        const ok = d.ideas.length > 0 && d.ideas.every(id => done.some(x => x.id === id && x.day === i));
        return <div key={d.day} className={i === today ? 'on' : ''}><b>{d.day}</b><span>{d.label}{ok ? ' ✓' : ''}</span></div>;
      })}</div>

      <div className="sec-title">{first.length ? 'Na dziś' : 'Do wyboru'}</div>
      {!first.length && <div className="small muted mb8">{now.text}</div>}
      {first.map(card)}
      {first.length > 0 && <div className="sec-title">Pozostałe</div>}
      {rest.map(card)}

      {lifts.length > 0 && <>
        <div className="sec-title">Cykl 5×5 / 5×3</div>
        <div className="card tight">
          {lifts.map(l => <div key={l.exerciseId} className="small" style={{ padding: '6px 0' }}><b>{l.stalled ? '⚠️ ' : ''}{getExercise(l.exerciseId, st).name}</b><div className="muted">{l.text}</div></div>)}
          <details className="mt8"><summary className="small muted">Jak to działa</summary>
            <ol className="small muted idea-notes">
              <li>5×5: dokładasz 2,5 kg, dopóki robisz wszystkie 25 powtórzeń.</li>
              <li>Zastój: dwa treningi z rzędu niepełne na tym samym ciężarze.</li>
              <li>5×3: ten sam ciężar, 5 serii po 3, dalej +2,5 kg co trening.</li>
              <li>Gdy 5×3 też stanie dwa razy: ok. 10% lżej i powrót do 5×5.</li>
            </ol>
            <div className="small muted">Podpowiedzi w treningu działają po staremu. Jeśli chcesz zrobić krok z cyklu, wpisz ciężar i powtórzenia sam.</div>
          </details>
        </div>
      </>}

      <div className="sec-title">Do wykorzystania w planie</div>
      <details className="card tight"><summary className="small"><b>Zasady</b></summary>{IDEA_RULES.map(([t, x]) => <div key={t} className="small mt8"><b>{t}</b><div className="muted">{x}</div></div>)}</details>
      <details className="card tight"><summary className="small"><b>Drobne zmiany w Treningu A i B</b></summary>{IDEA_TWEAKS.map(([t, x]) => <div key={t} className="small mt8"><b>{t}</b><div className="muted">{x}</div></div>)}<div className="tiny muted mt8">To tylko pomysły. Plan zmienisz sam w zakładce Plany.</div></details>

      <div className="set-row mt12"><div className="t">Sugestia na ekranie Dziś<div className="s">po wyłączeniu pomysły zostają w zakładce Plany</div></div><Toggle on={!st.settings.ideasOff} onChange={v => update(s => { s.settings.ideasOff = !v; })} label="Sugestia na ekranie Dziś" /></div>
    </Sheet>
  );
}
