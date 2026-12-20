import { useMemo, useState } from 'react';
import { useStore, update, uid, allExercises } from '../store';
import { EQUIP_LABEL, MUSCLE_LABEL, normalize, type Equip, type Exercise, type Kind, type Muscle } from '../data/exercises';
import { Art, I, MUSCLE_GRAD, Sheet, toast } from '../ui/common';

const KIND_LABEL: Record<Kind, string> = { weight: 'Ciężar × powt.', bodyweight: 'Masa ciała (powt.)', weighted_bw: 'Masa ciała + obciążenie', assisted: 'Ze wspomaganiem', time: 'Na czas', cardio: 'Cardio (min, km)' };

/** Wybór ćwiczenia z bazy: wyszukiwarka + filtr partii i sprzętu + własne ćwiczenia. */
export default function Picker({ onPick, onClose, muscle, title = 'Wybierz ćwiczenie', multi = false }: { onPick: (ids: string[]) => void; onClose: () => void; muscle?: Muscle; title?: string; multi?: boolean }) {
  const custom = useStore(s => s.customExercises);
  const all = useMemo(() => allExercises(), [custom]); // eslint-disable-line react-hooks/exhaustive-deps
  const [q, setQ] = useState('');
  const [m, setM] = useState<Muscle | ''>(muscle || '');
  const [eq, setEq] = useState<Equip | ''>('');
  const [sel, setSel] = useState<string[]>([]);
  const [creating, setCreating] = useState(false);
  const list = useMemo(() => {
    const nq = normalize(q);
    return all.filter(e => (!m || e.muscle === m || e.secondary.includes(m)) && (!eq || e.equip === eq) && (!nq || normalize(e.name).includes(nq)))
      .sort((a, b) => (m ? Number(b.muscle === m) - Number(a.muscle === m) : 0) || Number(b.compound) - Number(a.compound) || a.name.localeCompare(b.name, 'pl'));
  }, [all, q, m, eq]);

  const pick = (id: string) => {
    if (!multi) { onPick([id]); return; }
    setSel(s => s.includes(id) ? s.filter(x => x !== id) : [...s, id]);
  };

  if (creating) return <CreateExercise onClose={() => setCreating(false)} onCreated={id => { setCreating(false); pick(id); }} initialName={q} />;

  return (
    <Sheet onClose={onClose} title={title}>
      <div className="row mb8"><span style={{ width: 18, color: 'var(--muted)' }}>{I.search}</span><input value={q} onChange={e => setQ(e.target.value)} placeholder={`Szukaj w ${all.length} ćwiczeniach…`} autoFocus={false} /></div>
      <div className="pills mb8">
        <button className={'pill' + (!m ? ' on' : '')} onClick={() => setM('')}>Wszystkie partie</button>
        {(Object.keys(MUSCLE_LABEL) as Muscle[]).map(k => <button key={k} className={'pill' + (m === k ? ' on' : '')} onClick={() => setM(k)}>{MUSCLE_LABEL[k]}</button>)}
      </div>
      <div className="pills mb12">
        <button className={'pill' + (!eq ? ' on' : '')} onClick={() => setEq('')}>Każdy sprzęt</button>
        {(Object.keys(EQUIP_LABEL) as Equip[]).map(k => <button key={k} className={'pill' + (eq === k ? ' on' : '')} onClick={() => setEq(k)}>{EQUIP_LABEL[k]}</button>)}
      </div>
      <button className="btn block mb8" onClick={() => setCreating(true)}>+ Własne ćwiczenie{q ? ': „' + q + '”' : ''}</button>
      {list.slice(0, 150).map(e => (
        <div key={e.id} className="li" onClick={() => pick(e.id)} style={sel.includes(e.id) ? { borderColor: 'var(--or)' } : undefined}>
          <div className={'ico ' + MUSCLE_GRAD[e.muscle]}><Art k={e.muscle} size={34} /></div>
          <div className="grow"><div className="t">{e.name}{e.custom && <span className="badge-mini">własne</span>}</div><div className="s">{MUSCLE_LABEL[e.muscle]} · {EQUIP_LABEL[e.equip]}{e.compound ? ' · wielostawowe' : ''}</div></div>
          {sel.includes(e.id) && <span className="or">{I.check}</span>}
        </div>
      ))}
      {list.length > 150 && <div className="muted small center">…i {list.length - 150} więcej. Zawęź wyszukiwanie.</div>}
      {!list.length && <div className="muted center" style={{ padding: 20 }}>Nic nie znaleziono. Dodaj własne ćwiczenie.</div>}
      {multi && <button className="btn or block big mt12" disabled={!sel.length} onClick={() => onPick(sel)} style={{ position: 'sticky', bottom: 0 }}>Dodaj ({sel.length})</button>}
    </Sheet>
  );
}

function CreateExercise({ onClose, onCreated, initialName }: { onClose: () => void; onCreated: (id: string) => void; initialName: string }) {
  const [name, setName] = useState(initialName);
  const [muscle, setMuscle] = useState<Muscle>('klatka');
  const [equip, setEquip] = useState<Equip>('hantle');
  const [kind, setKind] = useState<Kind>('weight');
  const save = () => {
    if (!name.trim()) { toast('Podaj nazwę'); return; }
    const ex: Exercise = { id: 'custom_' + uid(), name: name.trim(), muscle, equip, kind, secondary: [], level: 1, compound: false, custom: true };
    update(s => { s.customExercises.push(ex); });
    onCreated(ex.id);
  };
  return (
    <Sheet onClose={onClose} title="Własne ćwiczenie">
      <label className="f">Nazwa</label><input value={name} onChange={e => setName(e.target.value)} placeholder="np. Wiosłowanie na maszynie Hammer" />
      <label className="f">Partia główna</label>
      <div className="row wrap">{(Object.keys(MUSCLE_LABEL) as Muscle[]).map(k => <button key={k} className={'pill' + (muscle === k ? ' on' : '')} onClick={() => setMuscle(k)}>{MUSCLE_LABEL[k]}</button>)}</div>
      <label className="f">Sprzęt</label>
      <div className="row wrap">{(Object.keys(EQUIP_LABEL) as Equip[]).map(k => <button key={k} className={'pill' + (equip === k ? ' on' : '')} onClick={() => setEquip(k)}>{EQUIP_LABEL[k]}</button>)}</div>
      <label className="f">Jak notować</label>
      <div className="row wrap">{(Object.keys(KIND_LABEL) as Kind[]).map(k => <button key={k} className={'pill' + (kind === k ? ' on' : '')} onClick={() => setKind(k)}>{KIND_LABEL[k]}</button>)}</div>
      <button className="btn or block big mt16" onClick={save}>Zapisz ćwiczenie</button>
    </Sheet>
  );
}
