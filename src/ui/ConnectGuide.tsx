import { useEffect, useState } from 'react';
import { HEALTH_APPS, HOW_ANY } from '../data/healthApps';
import { healthAvailable, healthOpenSettings } from '../health';
import { isNative } from '../native';
import { Sheet } from './common';

const HC_URL = 'https://play.google.com/store/apps/details?id=com.google.android.apps.healthdata';
const plain = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ł/g, 'l');

/** Jak podłączyć dowolny zegarek, opaskę, wagę albo aplikację. Działa też przed połączeniem z Health Connect. */
export function ConnectGuide({ onClose }: { onClose: () => void }) {
  const [open, setOpen] = useState<string>();
  const [q, setQ] = useState('');
  const [missing, setMissing] = useState(false);
  useEffect(() => { if (isNative()) healthAvailable().then(a => setMissing(!a.ok)); }, []);
  const words = plain(q).split(/\s+/).filter(Boolean);
  const list = HEALTH_APPS.filter(a => words.every(w => plain(a.name + ' ' + a.brand).includes(w)));
  return (
    <Sheet onClose={onClose} title="Podłącz swój zegarek">
      {missing && <div className="card" style={{ borderColor: 'var(--or)' }}>
        <b>Najpierw zainstaluj Health Connect</b>
        <div className="small mt8">Od Androida 14 jest w telefonie od razu. Na Androidzie 9–13 trzeba go pobrać ze Sklepu Play albo zaktualizować. Na starszych nie działa.</div>
        <button className="btn or block mt8" onClick={() => window.open(HC_URL, '_blank')}>Otwórz Sklep Play</button>
      </div>}
      <p className="small">GainForm bierze dane z <b>każdej</b> aplikacji, która zapisuje je w Health Connect, także spoza tej listy. Wystarczy jedna.</p>
      <input value={q} onChange={e => setQ(e.target.value)} placeholder="Marka albo aplikacja, np. Xiaomi" />
      <div className="mt8">{list.map(a => <div key={a.id} className="li clickable" onClick={() => setOpen(open === a.id ? undefined : a.id)}><div className="grow">
        <div className="t">{a.hc === 'yes' ? '✅' : a.hc === 'no' ? '🚫' : '❔'} {a.name}</div>
        <div className="s">{a.brand}</div>
        {open === a.id && <div className="small mt8">{a.how || HOW_ANY}</div>}
      </div></div>)}</div>
      <p className="small mt8"><b>{list.length ? 'Nie ma Twojej aplikacji?' : 'Nie ma jej na liście, ale może działać.'}</b> {HOW_ANY} Jeśli umie wysyłać tylko do Google Fit, połącz ją z Google Fit, a w Google Fit włącz synchronizację z Health Connect.</p>
      <p className="small"><b>Nie masz zegarka?</b> Kroki policzy telefon: zainstaluj Google Fit (albo Samsung Health na Samsungu) i połącz go z Health Connect.</p>
      <p className="small"><b>Dane przychodzą z opóźnieniem?</b> W ustawieniach telefonu wyłącz oszczędzanie baterii dla aplikacji zegarka i otwórz ją raz dziennie.</p>
      <p className="tiny muted">✅ wysyła do Health Connect · ❔ producent tego nie podaje · 🚫 nie wysyła sama. Nazwy w menu mogą się trochę różnić między wersjami.</p>
      {isNative() && !missing && <button className="btn or block mt8" onClick={healthOpenSettings}>Otwórz Health Connect</button>}
    </Sheet>
  );
}
