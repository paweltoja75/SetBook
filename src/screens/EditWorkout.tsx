import { useState } from 'react';
import { getExercise, uid } from '../store';
import type { ExerciseLog, SetEntry, Workout } from '../types';
import { backupNow, editWorkout } from '../logic/ops';
import { checkSet, isFailed, SET_LETTER } from '../logic/training';
import { unlink } from '../logic/superset';
import { Full, I, Sheet, toast } from '../ui/common';
import { ExThumb } from '../ui/Stickman';
import { NEXT_TYPE, SetFields, SetHeader, TYPE_NAME } from '../ui/SetFields';
import DayTags from '../ui/DayTags';
import Picker from './Picker';

/** Poprawianie zapisanego treningu. Zmiany są w kopii roboczej: do historii trafiają dopiero po „Zapisz”, a rekordy, tonaż i XP liczą się z niej od nowa. */
export default function EditWorkout({ workout, title, onClose }: { workout: Workout; title: string; onClose: (saved?: Workout) => void }) {
  const [w, setW] = useState(() => structuredClone(workout));
  const [dirty, setDirty] = useState(false);
  const [leave, setLeave] = useState(false);
  const [picker, setPicker] = useState(false);
  const [bad, setBad] = useState('');

  const change = (fn: (d: Workout) => void) => { const d = structuredClone(w); fn(d); setW(d); setDirty(true); setBad(''); };
  const changeLog = (logId: string, fn: (l: ExerciseLog) => void) => change(d => { const l = d.exercises.find(e => e.id === logId); if (l) fn(l); });
  const patch = (logId: string, setId: string, p: Partial<SetEntry>) => changeLog(logId, l => { const s = l.sets.find(x => x.id === setId); if (s) Object.assign(s, p); });
  /** Nowa seria przejmuje ciężar z ostatniej, powtórzenia wpisujesz sam. */
  const addSet = (l: ExerciseLog) => { const w0 = l.sets[l.sets.length - 1]?.w; l.sets.push({ id: uid(), type: 'work', done: true, w: w0 }); };

  const save = () => {
    const d = structuredClone(w);
    for (const l of d.exercises) {
      const ex = getExercise(l.exerciseId);
      for (let i = 0; i < l.sets.length; i++) {
        const r = checkSet(ex, l.sets[i]);
        if (r.error) {
          setBad(l.sets[i].id);
          document.getElementById('es-' + l.sets[i].id)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
          toast(`${ex.name}, ${i + 1}. wiersz: ${r.error}`, 4000);
          return;
        }
        l.sets[i] = { ...l.sets[i], ...r.set, done: true };
      }
    }
    d.exercises.filter(l => !l.sets.length).forEach(l => unlink(d, l.id));
    d.exercises = d.exercises.filter(l => l.sets.length);
    if (!d.exercises.length) { toast('Trening musi mieć choć jedną serię. Cały trening usuniesz w jego podglądzie.', 4000); return; }
    // Tylko to, co można tu zmienić: tętno z zegarka mogło dojść w międzyczasie.
    editWorkout(d.id, x => { x.exercises = d.exercises; x.notes = d.notes; x.tags = d.tags; });
    backupNow();
    toast('Zapisano poprawki. Statystyki przeliczone.');
    onClose(d);
  };

  return (
    <Full title={title} onClose={() => dirty ? setLeave(true) : onClose()}>
      <p className="small muted">Popraw liczby, dodaj brakującą serię albo usuń błędną. Dotknij numeru serii, aby zmienić typ: R rozgrzewka, D drop set, U do upadku, M test maksa. Nieudana próba maksa to ciężar i 0 powtórzeń.</p>
      {w.exercises.map(l => {
        const ex = getExercise(l.exerciseId);
        let no = 0;
        return (
          <div key={l.id} className="card mt12">
            <div className="row mb8"><ExThumb ex={ex} /><div className="grow" style={{ fontWeight: 800 }}>{ex.name}</div></div>
            {l.sets.length > 0 ? <SetHeader ex={ex} last="" /> : <div className="small muted">Bez serii to ćwiczenie zniknie z treningu po zapisaniu.</div>}
            {l.sets.map(s => {
              if (s.type !== 'warmup' && s.type !== 'max') no++;
              return (
                <div key={s.id} id={'es-' + s.id} className={'set done t-' + s.type + (s.id === bad ? ' bad' : '') + (isFailed(s) ? ' fail' : '')}>
                  <button className="type" onClick={() => patch(l.id, s.id, { type: NEXT_TYPE[s.type] })} title={TYPE_NAME[s.type]}>{SET_LETTER[s.type] || no}</button>
                  <SetFields ex={ex} s={s} onChange={p => patch(l.id, s.id, p)} />
                  <button className="del" onClick={() => changeLog(l.id, x => { x.sets = x.sets.filter(y => y.id !== s.id); })} aria-label="Usuń serię">{I.trash}</button>
                </div>
              );
            })}
            <button className="btn block small mt8" onClick={() => changeLog(l.id, addSet)}>+ Seria</button>
          </div>
        );
      })}
      <button className="btn block mt12" onClick={() => setPicker(true)}>+ Ćwiczenie</button>
      <div className="small muted mt12 mb8">Jaki to był dzień?</div>
      <DayTags value={w.tags} onChange={v => change(d => { d.tags = v; })} />
      <textarea className="mt12" rows={2} placeholder="Notatka do treningu" value={w.notes || ''} onChange={e => { const v = e.target.value; change(d => { d.notes = v; }); }} />
      <div className="edit-save"><button className="btn or block big" disabled={!dirty} onClick={save}>Zapisz poprawki</button></div>

      {picker && <Picker title="Dodaj ćwiczenia" multi onClose={() => setPicker(false)} onPick={ids => {
        change(d => ids.forEach(exerciseId => { const l: ExerciseLog = { id: uid(), exerciseId, sets: [] }; addSet(l); d.exercises.push(l); }));
        setPicker(false);
      }} />}
      {leave && <Sheet onClose={() => setLeave(false)} title="Wyjść bez zapisywania?">
        <p className="muted">Poprawki przepadną, a trening zostanie taki jak był.</p>
        <button className="btn danger block" onClick={() => onClose()}>Odrzuć poprawki</button>
        <button className="btn block mt8" onClick={() => setLeave(false)}>Wróć do poprawiania</button>
      </Sheet>}
    </Full>
  );
}
