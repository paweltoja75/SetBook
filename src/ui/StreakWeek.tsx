import type { Streak } from '../logic/game';
import { dni } from '../logic/game';

const MARK: Record<string, string> = { done: '✓', rest: '·', freeze: '❄', miss: '✕', risk: '!', future: '', none: '' };

/** Tydzień w kropkach: trening, odpoczynek w planie, zamrożenie, zerwana seria. */
export function WeekDots({ s }: { s: Streak }) {
  return <div className="days">{s.weekDays.map((d, i) => <div key={d.date}><i className={'st-' + d.state + (d.today ? ' today' : '')}>{MARK[d.state]}</i>{['Pn', 'Wt', 'Śr', 'Cz', 'Pt', 'Sb', 'Nd'][i]}</div>)}</div>;
}

/** Jedno zdanie: co dziś zrobić, żeby seria trwała. */
export function streakHint(s: Streak): string {
  if (s.today === 'done') return `Dziś zaliczone. Jutro możesz odpocząć (plan pozwala na ${s.maxRest} ${dni(s.maxRest)} przerwy z rzędu).`;
  if (s.today === 'rest') return s.restLeft > 0 ? `Dziś możesz odpocząć. Seria trwa, jeśli zrobisz trening w ciągu ${s.restLeft + 1} ${dni(s.restLeft + 1)}.` : 'Dziś odpoczynek w planie. Jutro trening, żeby utrzymać serię.';
  if (s.today === 'risk') return s.freezes > 0 ? `Zrób dziś trening. Jeśli nie, seria przetrwa dzięki zamrożeniu (masz ${s.freezes}).` : 'Zrób dziś trening, inaczej seria spadnie do zera.';
  return 'Zrób pierwszy trening, żeby zacząć serię.';
}

export const LEGEND = '✓ trening · kropka: odpoczynek w planie · ❄ zamrożenie · ✕ seria zerwana';
