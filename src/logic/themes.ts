// Motywy aplikacji. Proste zmieniają kolor akcentu (ligi sezonu), pełne także tło, czcionkę nagłówków i kształt kart (src/themes.css).
// Każdy pełny motyw odblokowuje inna mechanika, pasująca do jego klimatu. Raz odblokowany zostaje na zawsze (game.themes).
import { SystemBars, SystemBarsStyle } from '@capacitor/core';
import type { AppState } from '../types';
import type { Stats } from './stats';
import { HARD_KG, HARD_SETS } from './stats';
import { isNative } from '../native';

export interface Theme {
  id: string; name: string; full?: boolean; light?: boolean;
  how: string;      // co zrobić
  why: string;      // skąd ten pomysł
  unit: string; goal: number; value: (s: Stats) => number;
}
const league = (id: string, name: string, tier: string, goal: number): Theme => ({ id, name, how: `Zdobądź ligę ${tier} w dowolnym sezonie`, why: 'Kolor za ligę sezonu.', unit: 'XP w miesiącu', goal, value: s => s.bestSeason });

export const THEMES: Theme[] = [
  { id: 'classic', name: 'GainForm', how: 'Zawsze dostępny', why: 'Oryginalny wygląd aplikacji.', unit: '', goal: 0, value: () => 0 },
  { id: 'krew', name: 'Krwawy', full: true, how: `Zrób 10 mocnych treningów (co najmniej ${HARD_SETS} serii roboczych albo ${HARD_KG / 1000} t)`, why: 'Krew, pot i ciężary. Tylko dla tych, którzy cisną do końca.', unit: 'mocnych treningów', goal: 10, value: s => s.hard },
  { id: 'woda', name: 'Woda', full: true, how: 'Wypij cel wody przez 21 dni', why: 'Krople na szkle dla kogoś, kto pilnuje nawodnienia.', unit: 'dni', goal: 21, value: s => s.waterDays },
  { id: 'deszcz', name: 'Deszczowy', full: true, how: 'Zrób 5 treningów w deszczowy dzień', why: 'Leje, a Ty i tak idziesz. Deszcz zaznaczysz po treningu.', unit: 'treningów', goal: 5, value: s => s.tags.rain },
  { id: 'ponury', name: 'Ponury', full: true, how: 'Zrób 7 treningów w słabszy dzień', why: 'Szaro i ciężko, ale promień się przebija, bo mimo wszystko idziesz. Słabszy dzień włączysz przed treningiem albo zaznaczysz po nim.', unit: 'treningów', goal: 7, value: s => s.tags.weak },
  { id: 'ocean', name: 'Głębia', full: true, how: 'Medytuj lub oddychaj łącznie 150 minut', why: 'Pod powierzchnią jest cisza, tak jak w głowie po medytacji.', unit: 'min', goal: 150, value: s => s.tool.meditate + s.tool.breath },
  { id: 'graffiti', name: 'Graffiti', full: true, how: 'Wykonaj 30 różnych ćwiczeń', why: 'Kolorowy mur za różnorodność.', unit: 'ćwiczeń', goal: 30, value: s => s.exercises },
  { id: 'neon', name: 'Cyberpunk', full: true, how: 'Pobij 25 rekordów', why: 'Każdy rekord to ulepszenie Twojej wersji.', unit: 'rekordów', goal: 25, value: s => s.prs },
  { id: 'kosmos', name: 'Kosmos', full: true, how: 'Zrób 384 400 kroków', why: 'Tyle kilometrów dzieli Ziemię od Księżyca. Jeden krok za każdy.', unit: 'kroków', goal: 384400, value: s => s.steps },
  { id: 'mrok', name: 'Mroczny', full: true, how: 'Prześpij 21 nocy po co najmniej 7 godzin', why: 'Noc należy do tych, którzy się wysypiają.', unit: 'nocy', goal: 21, value: s => s.sleepNights },
  { id: 'perla', name: 'Perłowa biel', full: true, light: true, how: 'Zrób komplet zadań dnia przez 14 dni', why: 'Perła rośnie warstwa po warstwie, dzień po dniu. Jasny motyw.', unit: 'dni', goal: 14, value: s => s.questDays },
  { id: 'retro', name: 'Retro 80', full: true, how: 'Spędź 300 minut w skupieniu z minutnikiem', why: 'Długa, równa jazda w stronę zachodu słońca.', unit: 'min', goal: 300, value: s => s.tool.focus },
  { id: 'dzungla', name: 'Dżungla', full: true, how: 'Zrób 300 podciągnięć', why: 'W dżungli przetrwa ten, kto umie się wspinać.', unit: 'powtórzeń', goal: 300, value: s => s.pullReps },
  { id: 'wulkan', name: 'Wulkan', full: true, how: 'Podnieś łącznie 100 ton', why: 'Pod takim ciężarem pęka skała.', unit: 't', goal: 100, value: s => s.tonnage / 1000 },
  { id: 'zelazo', name: 'Żelazo', full: true, how: 'Suma 1RM (przysiad, wyciskanie, martwy ciąg): 350 kg', why: 'Ryflowana blacha dla prawdziwej siły.', unit: 'kg', goal: 350, value: s => s.big3 },
  { id: 'pergamin', name: 'Pergamin', full: true, light: true, how: 'Pisz w dzienniku przez 14 dni', why: 'Stara mapa dla kronikarza własnej drogi. Jasny motyw.', unit: 'dni', goal: 14, value: s => s.journalDays },
  { id: 'sakura', name: 'Sakura', full: true, how: 'Rozciągaj się łącznie 120 minut', why: 'Gałąź, która się ugina, nie pęka.', unit: 'min', goal: 120, value: s => s.tool.stretch },
  { id: 'holo', name: 'Hologram', full: true, how: 'Utrzymaj serię 100 dni w planie', why: 'Najrzadszy motyw. 100 dni bez wymówek.', unit: 'dni', goal: 100, value: s => s.bestStreak },
  league('stal', 'Stal', 'Srebro', 800), league('zloto', 'Złoto', 'Złoto', 1800), league('lod', 'Lód', 'Platyna', 3200), league('ametyst', 'Ametyst', 'Diament', 5000)
];
export const themeById = (id?: string) => THEMES.find(t => t.id === id) || THEMES[0];
export const themePct = (t: Theme, s: Stats) => t.goal ? Math.min(1, t.value(s) / t.goal) : 1;

/** Motywy, o których aplikacja już wie. Przed tą wersją „Krew” dawał poziom 10, a wybrany motyw i kolory lig nie wymagają ponownego ogłaszania. */
export function knownThemes(st: AppState, s: Stats): string[] {
  if (st.game.themes) return st.game.themes;
  return THEMES.filter(t => t.id === 'classic' || t.id === st.settings.theme || (!t.full && themePct(t, s) >= 1) || (t.id === 'krew' && s.level >= 10)).map(t => t.id);
}
export const freshThemes = (st: AppState, s: Stats) => { const k = knownThemes(st, s); return THEMES.filter(t => !k.includes(t.id) && themePct(t, s) >= 1); };
export const ownedThemes = (st: AppState, s: Stats) => new Set([...knownThemes(st, s), ...freshThemes(st, s).map(t => t.id)]);

let preview = 0;
function paint(id?: string) {
  const t = themeById(id), d = document.documentElement.dataset;
  if (t.id === 'classic') delete d.theme; else d.theme = t.id;
  if (t.full) d.look = 'full'; else delete d.look;
  if (t.light) d.tone = 'light'; else delete d.tone;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', getComputedStyle(document.documentElement).getPropertyValue('--bg').trim() || '#0b0b0c');
  // Na jasnym motywie zegar i bateria telefonu muszą być ciemne.
  if (isNative()) SystemBars.setStyle({ style: t.light ? SystemBarsStyle.Light : SystemBarsStyle.Dark }).catch(() => { /* starszy system */ });
}
export function applyTheme(id?: string) { clearTimeout(preview); preview = 0; paint(id); }
/** Pokazuje motyw na chwilę, a potem wraca do wybranego. */
export function previewTheme(id: string, back: () => string | undefined, done: () => void, ms = 12000) {
  clearTimeout(preview); paint(id);
  preview = window.setTimeout(() => { preview = 0; paint(back()); done(); }, ms);
}
