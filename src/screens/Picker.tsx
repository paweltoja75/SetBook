import { Fragment, useEffect, useMemo, useState } from 'react';
import { ExThumb } from '../ui/Stickman';
import { useStore, update, uid, allExercises, finishedWorkouts } from '../store';
import { EQUIP_LABEL, MUSCLE_LABEL, equipLabel, isBasic, searchScore, styleOf, usesEquip, type Equip, type Exercise, type Kind, type Muscle, type Style } from '../data/exercises';
import { howTo } from '../data/exerciseHow';
import { I, Sheet, toast } from '../ui/common';

const KIND_LABEL: Record<Kind, string> = { weight: 'Ciężar × powt.', bodyweight: 'Masa ciała (powt.)', weighted_bw: 'Masa ciała + obciążenie', assisted: 'Ze wspomaganiem', time: 'Na czas', cardio: 'Cardio (min, km)' };

const PAGE = 60;

/** Wybór ćwiczenia z bazy: wyszukiwarka, kalistenika albo siłownia, partia, sprzęt i własne ćwiczenia. Na górze są te, które już robiłeś. */
export default function Picker({ onPick, onClose, muscle, title = 'Wybierz ćwiczenie', multi = false }: { onPick: (ids: string[]) => void; onClose: () => void; muscle?: Muscle; title?: string; multi?: boolean }) {
  const custom = useStore(s => s.customExercises);
  const all = useMemo(() => allExercises(), [custom]); // eslint-disable-line react-hooks/exhaustive-deps
  const [q, setQ] = useState('');
  const [m, setM] = useState<Muscle | ''>(muscle || '');
  const [eq, setEq] = useState<Equip | ''>('');
  const [style, setStyle] = useState<Style | ''>('');
  const [limit, setLimit] = useState(PAGE);
  const [sel, setSel] = useState<string[]>([]);
  const [info, setInfo] = useState('');
  const [creating, setCreating] = useState(false);
  const list = useMemo(() => {
    const used = new Map<string, number>();
    finishedWorkouts().forEach(w => w.exercises.forEach(e => used.set(e.exerciseId, (used.get(e.exerciseId) || 0) + 1)));
    return all.filter(e => (!m || e.muscle === m || e.secondary.includes(m)) && (!eq || usesEquip(e, eq)) && (!style || styleOf(e.equip) === style))
      .map(e => ({ e, hit: searchScore(e, q), n: used.get(e.id) || 0 })).filter(x => x.hit)
      .sort((a, b) => b.hit - a.hit || (m ? Number(b.e.muscle === m) - Number(a.e.muscle === m) : 0) || b.n - a.n || Number(isBasic(b.e)) - Number(isBasic(a.e)) || a.e.level - b.e.level || Number(b.e.compound) - Number(a.e.compound) || a.e.name.localeCompare(b.e.name, 'pl'))
      .map(x => x.e);
  }, [all, q, m, eq, style]);
  useEffect(() => setLimit(PAGE), [q, m, eq, style]);

  const pick = (id: string) => {
    if (!multi) { onPick([id]); return; }
    setSel(s => s.includes(id) ? s.filter(x => x !== id) : [...s, id]);
  };

  if (creating) return <CreateExercise onClose={() => setCreating(false)} onCreated={id => { setCreating(false); pick(id); }} initialName={q} />;

  return (
    <Sheet onClose={onClose} title={title}>
      <div className="row mb8"><span style={{ width: 18, color: 'var(--muted)' }}>{I.search}</span><input value={q} onChange={e => setQ(e.target.value)} placeholder={`Szukaj w ${all.length} ćwiczeniach…`} autoFocus={false} /></div>
      <div className="seg3 mb8">
        {([['', 'Wszystko'], ['kalistenika', 'Kalistenika'], ['silownia', 'Siłownia']] as [Style | '', string][]).map(([k, t]) =>
          <button key={k} className={'pill' + (style === k ? ' on' : '')} onClick={() => { setStyle(k); if (k && eq && styleOf(eq) !== k) setEq(''); }}>{t}</button>)}
      </div>
      <div className="pills mb8">
        <button className={'pill' + (!m ? ' on' : '')} onClick={() => setM('')}>Wszystkie partie</button>
        {(Object.keys(MUSCLE_LABEL) as Muscle[]).map(k => <button key={k} className={'pill' + (m === k ? ' on' : '')} onClick={() => setM(k)}>{MUSCLE_LABEL[k]}</button>)}
      </div>
      <div className="pills mb12">
        <button className={'pill' + (!eq ? ' on' : '')} onClick={() => setEq('')}>Każdy sprzęt</button>
        {(Object.keys(EQUIP_LABEL) as Equip[]).filter(k => !style || styleOf(k) === style).map(k => <button key={k} className={'pill' + (eq === k ? ' on' : '')} onClick={() => setEq(k)}>{EQUIP_LABEL[k]}</button>)}
      </div>
      <button className="btn block mb8" onClick={() => setCreating(true)}>+ Własne ćwiczenie{q ? ': „' + q + '”' : ''}</button>
      {list.slice(0, limit).map(e => (
        <Fragment key={e.id}><div className="li" onClick={() => pick(e.id)} style={sel.includes(e.id) ? { borderColor: 'var(--or)' } : undefined}>
          <ExThumb ex={e} />
          <div className="grow"><div className="t">{e.name}{e.custom && <span className="badge-mini">własne</span>}</div><div className="s">{MUSCLE_LABEL[e.muscle]} · {equipLabel(e)}{e.level === 3 ? ' · trudne' : ''}</div></div>
          {sel.includes(e.id) && <span className="or">{I.check}</span>}
          {howTo(e.id) && <button className="iconbtn" aria-label={'Jak zrobić: ' + e.name} aria-expanded={info === e.id} onClick={ev => { ev.stopPropagation(); setInfo(info === e.id ? '' : e.id); }}>{I.info}</button>}
        </div>
        {info === e.id && <div className="card tight small" style={{ marginTop: -4 }}>{howTo(e.id)}</div>}
        </Fragment>
      ))}
      {list.length > limit && <button className="btn block" onClick={() => setLimit(limit + PAGE)}>Pokaż więcej (jeszcze {list.length - limit})</button>}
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
