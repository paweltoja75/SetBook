import { update, useStore } from '../store';
import { grams } from '../logic/creatine';
import { NumInput } from './common';

/** Dzienna porcja kreatyny: gramy (zawsze) i liczba kapsułek (jeśli ktoś bierze kapsułki). */
export default function CreatineDose() {
  const g = useStore(s => s.settings.creatineG), caps = useStore(s => s.settings.creatineCaps);
  return (
    <>
      <div className="row">
        <div className="grow"><div className="tiny muted">gramów dziennie</div><NumInput value={g} onChange={v => { if (v && v > 0) update(s => { s.settings.creatineG = v; }); }} /></div>
        <div className="grow"><div className="tiny muted">kapsułek dziennie</div><NumInput value={caps} placeholder="proszek" onChange={v => update(s => { s.settings.creatineCaps = v && v > 0 ? v : undefined; })} /></div>
      </div>
      <div className="tiny muted mt8">{caps ? `Jedna kapsułka to ${grams(g / caps)}. ` : ''}Gramy sprawdzisz na etykiecie opakowania.</div>
    </>
  );
}
