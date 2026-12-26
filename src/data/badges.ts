// Odznaki z poziomami: ta sama odznaka rośnie od brązu do legendy, a po legendzie zbiera gwiazdki.
// Wszystko liczy się z historii (src/logic/stats.ts), więc stare treningi i nawyki też się wliczają.
import type { Stats } from '../logic/stats';
import type { Muscle } from './exercises';

export const TIERS = ['Brąz', 'Srebro', 'Złoto', 'Platyna', 'Ametyst', 'Diament', 'Legenda'];
export const TIER_COLOR = ['#d08a55', '#c9ced6', '#f2c14b', '#7fe0cf', '#b277ff', '#74c7ff', '#ff5a3c'];

export type BadgeCat = 'trening' | 'sila' | 'miesnie' | 'cialo' | 'seria' | 'nawyki' | 'woda' | 'glowa' | 'dieta' | 'charakter' | 'ukryte';
export const BADGE_CATS: [BadgeCat, string][] = [
  ['trening', '🏋️ Trening'], ['sila', '🏆 Siła'], ['miesnie', '💪 Mięśnie'], ['cialo', '🤸 Masa ciała i cardio'], ['seria', '🔥 Regularność'], ['charakter', '🌧️ Charakter'],
  ['woda', '💧 Woda, sen, kroki'], ['glowa', '🧘 Głowa'], ['dieta', '🥩 Dieta'], ['nawyki', '✅ Nawyki'], ['ukryte', '❔ Ukryte']
];

export interface Badge {
  id: string; cat: BadgeCat; name: string; icon: string;
  what: string;            // co się liczy, np. „ukończone treningi”
  unit: string;            // dopisek po liczbie
  goals: number[];         // 7 progów: brąz … legenda
  endless: boolean;        // po legendzie: kolejna gwiazdka co tyle, ile wynosi ostatni próg
  value: (s: Stats) => number;
}
export interface BadgeState { badge: Badge; value: number; tier: number; stars: number; rank: number; from: number; next?: number; done: boolean }

const b = (cat: BadgeCat, id: string, icon: string, name: string, what: string, unit: string, goals: number[], value: Badge['value'], endless = true): Badge => ({ id, cat, name, icon, what, unit, goals, value, endless });
const SETS = [20, 75, 200, 500, 1000, 2000, 4000];
const muscle = (m: Muscle, icon: string, name: string, what: string, goals = SETS) => b('miesnie', 'm_' + m, icon, name, `serie robocze na ${what}`, 'serii', goals, s => s.muscle[m] || 0);
const RATIO_UNIT = '× masy ciała';

export const BADGES: Badge[] = [
  // trening
  b('trening', 'sessions', '🏋️', 'Stały bywalec', 'ukończone treningi', 'treningów', [1, 10, 25, 50, 100, 250, 500], s => s.sessions),
  b('trening', 'tonnage', '🏗️', 'Dźwig', 'łączny podniesiony ciężar', 't', [10, 50, 100, 250, 500, 1000, 2000], s => s.tonnage / 1000),
  b('trening', 'hard', '🩸', 'Krew i pot', 'mocne treningi (co najmniej 25 serii roboczych albo 8 t)', 'treningów', [1, 5, 10, 25, 50, 100, 200], s => s.hard),
  b('trening', 'sets', '🔁', 'Seryjny zawodnik', 'serie robocze', 'serii', [100, 300, 750, 1500, 3000, 6000, 10000], s => s.sets),
  b('trening', 'reps', '🔢', 'Licznik', 'powtórzenia w seriach roboczych', 'powtórzeń', [1000, 3000, 7500, 15000, 30000, 60000, 100000], s => s.reps),
  b('trening', 'hours', '⏱️', 'Czas pod sztangą', 'godziny spędzone na treningu', 'h', [5, 20, 50, 100, 250, 500, 1000], s => s.minutes / 60),
  b('trening', 'variety', '🧭', 'Odkrywca', 'różne wykonane ćwiczenia', 'ćwiczeń', [10, 25, 40, 60, 90, 130, 200], s => s.exercises, false),
  b('trening', 'missions', '🎯', 'Najemnik', 'zaliczone misje tygodnia', 'misji', [1, 10, 25, 50, 100, 200, 400], s => s.missions),
  b('trening', 'failure', '💀', 'Do odcięcia', 'serie do upadku (U)', 'serii', [1, 10, 30, 75, 150, 300, 600], s => s.failure),
  b('trening', 'drops', '📉', 'Zrzutka', 'drop sety (D)', 'serii', [1, 10, 30, 75, 150, 300, 600], s => s.drops),
  b('trening', 'supersets', '⛓️', 'Bez przerwy', 'treningi z superserią', 'treningów', [1, 5, 15, 30, 60, 120, 250], s => s.supersets),
  // siła
  b('sila', 'prs', '🚀', 'Łowca rekordów', 'pobite rekordy', 'rekordów', [1, 10, 25, 50, 100, 200, 400], s => s.prs),
  b('sila', 'squat', '🦵', 'Król przysiadu', '1RM przysiadu względem masy ciała', RATIO_UNIT, [.5, .75, 1, 1.25, 1.5, 2, 2.5], s => s.ratio.squat, false),
  b('sila', 'bench', '🛏️', 'Władca ławki', '1RM wyciskania względem masy ciała', RATIO_UNIT, [.4, .6, .8, 1, 1.25, 1.5, 2], s => s.ratio.bench_bb, false),
  b('sila', 'deadlift', '⚓', 'Prosto z ziemi', '1RM martwego ciągu względem masy ciała', RATIO_UNIT, [.75, 1, 1.25, 1.5, 2, 2.5, 3], s => s.ratio.deadlift, false),
  b('sila', 'ohp', '🗿', 'Barki ze stali', '1RM wyciskania nad głowę względem masy ciała', RATIO_UNIT, [.3, .4, .5, .6, .7, .85, 1], s => s.ratio.ohp, false),
  b('sila', 'big3', '👑', 'Trójboista', 'suma 1RM: przysiad, wyciskanie, martwy ciąg', 'kg', [150, 250, 350, 450, 550, 650, 800], s => s.big3, false),
  b('sila', 'maxtests', '💥', 'Próba ognia', 'udane testy maksa (M)', 'prób', [1, 5, 15, 30, 60, 100, 200], s => s.maxTests),
  // mięśnie
  muscle('klatka', '🛡️', 'Pancerz', 'klatkę'), muscle('plecy', '🦅', 'Skrzydła', 'plecy'), muscle('barki', '🪨', 'Barki jak głazy', 'barki'),
  muscle('biceps', '💪', 'Działa', 'biceps'), muscle('triceps', '🐎', 'Podkowa', 'triceps'), muscle('przedramiona', '🦀', 'Imadło', 'przedramiona', [10, 40, 100, 250, 500, 1000, 2000]),
  muscle('brzuch', '🍫', 'Kaloryfer', 'brzuch'), muscle('czworoglowe', '🌳', 'Nogi jak dęby', 'czworogłowe ud'), muscle('dwuglowe', '🐆', 'Sprinter', 'dwugłowe ud'),
  muscle('posladki', '🍑', 'Napęd na tył', 'pośladki'), muscle('lydki', '💎', 'Diamenty', 'łydki', [10, 40, 100, 250, 500, 1000, 2000]), muscle('kaptury', '🐂', 'Kark byka', 'kaptury', [10, 40, 100, 250, 500, 1000, 2000]),
  // masa ciała i cardio
  b('cialo', 'pull', '🧗', 'Władca drążka', 'powtórzenia podciągania', 'powtórzeń', [10, 100, 300, 750, 1500, 3000, 6000], s => s.pullReps),
  b('cialo', 'push', '🙌', 'Pompka', 'powtórzenia pompek', 'powtórzeń', [25, 200, 500, 1500, 3000, 6000, 12000], s => s.pushReps),
  b('cialo', 'dips', '🪂', 'Między poręczami', 'powtórzenia dipów', 'powtórzeń', [10, 100, 300, 750, 1500, 3000, 6000], s => s.dipReps),
  b('cialo', 'calisthenics', '🤸', 'Kalistenik', 'serie z masą ciała', 'serii', [10, 50, 150, 400, 800, 1600, 3000], s => s.bwSets),
  b('cialo', 'hold', '🧱', 'Niewzruszony', 'minuty w ćwiczeniach na czas (plank, zwis…)', 'min', [5, 20, 60, 150, 300, 600, 1200], s => s.holdMin),
  b('cialo', 'cardio', '🏃', 'Silnik', 'kilometry w cardio', 'km', [5, 25, 75, 200, 500, 1000, 2500], s => s.cardioKm),
  // regularność
  b('seria', 'streak', '🔥', 'Żywy ogień', 'rekord dni z rzędu w planie', 'dni', [7, 30, 60, 90, 180, 365, 730], s => s.bestStreak, false),
  b('seria', 'perfect', '📅', 'Perfekcjonista', 'tygodnie z wykonanym celem treningów', 'tygodni', [1, 4, 10, 20, 40, 80, 150], s => s.perfectWeeks),
  b('seria', 'level', '⭐', 'Droga w górę', 'poziom zawodnika', 'poziom', [3, 5, 10, 15, 25, 40, 60], s => s.level, false),
  b('seria', 'season', '🏟️', 'Gwiazda sezonu', 'najlepszy wynik XP w jednym miesiącu', 'XP', [400, 800, 1800, 3200, 5000, 6500, 8000], s => s.bestSeason, false),
  b('seria', 'months', '🗓️', 'Na dłuższą metę', 'miesiące, w których trenowałeś', 'miesięcy', [1, 3, 6, 12, 24, 36, 60], s => s.months),
  b('seria', 'friends', '🤝', 'Ekipa', 'znajomi w lidze', 'osób', [1, 2, 3, 5, 8, 12, 20], s => s.friends, false),
  // charakter
  b('charakter', 'rain', '🌧️', 'Deszcz mi niestraszny', 'treningi w deszczowy dzień', 'treningów', [1, 3, 5, 10, 25, 50, 100], s => s.tags.rain),
  b('charakter', 'weak', '🌫️', 'Mimo wszystko', 'treningi zrobione w słabszy dzień', 'treningów', [1, 3, 7, 15, 30, 60, 120], s => s.tags.weak),
  b('charakter', 'frost', '🥶', 'Morsowanie', 'treningi w mróz', 'treningów', [1, 3, 7, 15, 30, 60, 120], s => s.tags.frost),
  b('charakter', 'heat', '🥵', 'Piekarnik', 'treningi w upał', 'treningów', [1, 3, 7, 15, 30, 60, 120], s => s.tags.heat),
  b('charakter', 'weekend', '🛋️', 'Kanapa poczeka', 'treningi w sobotę lub niedzielę', 'treningów', [1, 5, 15, 40, 80, 150, 300], s => s.weekend),
  b('charakter', 'monday', '☕', 'Pogromca poniedziałków', 'treningi w poniedziałek', 'treningów', [1, 5, 12, 25, 50, 100, 200], s => s.monday),
  b('charakter', 'cold', '🚿', 'Zimna krew', 'zimne prysznice', 'razy', [1, 7, 21, 50, 100, 200, 365], s => s.extra.cold || 0),
  // woda, sen, kroki
  b('woda', 'water', '💧', 'Nawodniony', 'dni z wypitym celem wody', 'dni', [1, 7, 21, 50, 100, 200, 365], s => s.waterDays),
  b('woda', 'liters', '🌊', 'Ocean', 'wypite litry wody', 'l', [20, 75, 200, 500, 1000, 2000, 4000], s => s.liters),
  b('woda', 'waterrun', '⛲', 'Źródło', 'rekord dni z rzędu z celem wody', 'dni', [3, 7, 14, 30, 60, 120, 365], s => s.waterRun, false),
  b('woda', 'sleep', '🌙', 'Śpiący niedźwiedź', 'noce z co najmniej 7 h snu', 'nocy', [1, 7, 21, 50, 100, 200, 365], s => s.sleepNights),
  b('woda', 'sleeprun', '🛌', 'Rytm nocy', 'rekord nocy z rzędu po co najmniej 7 h', 'nocy', [3, 5, 10, 20, 40, 75, 150], s => s.sleepRun, false),
  b('woda', 'steps', '👟', 'Obieżyświat', 'wszystkie kroki', 'kroków', [25000, 100000, 300000, 750000, 1500000, 3000000, 6000000], s => s.steps),
  b('woda', 'steps10', '🗺️', 'Dziesiątka', 'dni z co najmniej 10 000 kroków', 'dni', [1, 7, 21, 50, 100, 200, 365], s => s.steps10),
  b('woda', 'stepsbest', '⛰️', 'Długa wyprawa', 'najwięcej kroków jednego dnia', 'kroków', [8000, 12000, 16000, 20000, 25000, 32000, 42000], s => s.stepsBest, false),
  // głowa
  b('glowa', 'meditate', '🧘', 'Spokojny umysł', 'minuty medytacji', 'min', [5, 30, 100, 250, 600, 1200, 3000], s => s.tool.meditate),
  b('glowa', 'breath', '🌬️', 'Głęboki oddech', 'minuty ćwiczeń oddechowych', 'min', [3, 20, 60, 150, 400, 800, 2000], s => s.tool.breath),
  b('glowa', 'focus', '🧠', 'Laser', 'minuty skupienia z minutnikiem', 'min', [25, 120, 300, 750, 2000, 5000, 10000], s => s.tool.focus),
  b('glowa', 'stretch', '🎗️', 'Elastyczny', 'minuty rozciągania', 'min', [10, 45, 120, 300, 700, 1500, 3000], s => s.tool.stretch),
  b('glowa', 'journal', '📓', 'Kronikarz', 'dni z wpisem w dzienniku', 'dni', [1, 7, 14, 30, 75, 150, 365], s => s.journalDays),
  b('glowa', 'calmrun', '☯️', 'Zen', 'rekord dni z rzędu z medytacją lub oddechem', 'dni', [2, 5, 10, 21, 45, 90, 180], s => s.calmRun, false),
  b('glowa', 'reading', '📖', 'Mól książkowy', 'dni z czytaniem albo nauką', 'razy', [1, 7, 21, 50, 100, 200, 365], s => (s.extra.read || 0) + (s.extra.lang || 0) + (s.extra.course || 0)),
  // dieta
  b('dieta', 'protein', '🥩', 'Budulec', 'dni z celem białka', 'dni', [1, 7, 21, 50, 100, 200, 365], s => s.proteinDays),
  b('dieta', 'meals', '🍽️', 'Szef kuchni', 'zapisane posiłki', 'posiłków', [3, 25, 75, 200, 500, 1000, 2500], s => s.meals),
  b('dieta', 'fullday', '📋', 'Wszystko na talerzu', 'dni z co najmniej 3 posiłkami', 'dni', [1, 7, 21, 50, 100, 200, 365], s => s.fullMealDays),
  b('dieta', 'weighins', '⚖️', 'Kontrola wagi', 'dni z pomiarem wagi', 'dni', [1, 5, 15, 40, 100, 200, 365], s => s.weighIns),
  b('dieta', 'creatine', '💊', 'Dawka mocy', 'dni z porcją kreatyny', 'dni', [1, 7, 30, 60, 120, 240, 365], s => s.creatineDays),
  b('dieta', 'clean', '🥦', 'Czysta karta', 'odhaczone: bez słodyczy, alkoholu lub fast foodu', 'razy', [1, 7, 21, 50, 100, 200, 365], s => (s.extra.nosugar || 0) + (s.extra.noalc || 0) + (s.extra.nofast || 0)),
  // nawyki
  b('nawyki', 'quests', '✅', 'Mistrz nawyków', 'dni z kompletem zadań dnia', 'dni', [1, 7, 14, 30, 75, 150, 365], s => s.questDays),
  b('nawyki', 'extras', '➕', 'Ponad plan', 'dodatkowe zadania', 'zadań', [1, 10, 30, 75, 200, 500, 1000], s => s.extras),
  b('nawyki', 'extravar', '🎲', 'Próbuję wszystkiego', 'różne dodatkowe zadania', 'rodzajów', [2, 5, 8, 12, 16, 22, 28], s => Object.keys(s.extra).length, false),
  b('nawyki', 'bed', '🛏️', 'Przed jedenastą', 'dni w łóżku przed 23:00', 'razy', [1, 7, 21, 50, 100, 200, 365], s => s.extra.bed || 0),
  b('nawyki', 'recovery', '🧖', 'Regeneracja', 'sauna, mobilność i rozciąganie z gumą', 'razy', [1, 5, 15, 40, 80, 150, 300], s => (s.extra.sauna || 0) + (s.extra.mobility || 0) + (s.extra.stretch_band || 0)),
  b('nawyki', 'good', '🕊️', 'Dobre serce', 'wdzięczność, rozmowa z bliską osobą, chwila ciszy', 'razy', [1, 7, 21, 50, 100, 200, 365], s => (s.extra.gratitude || 0) + (s.extra.talk || 0) + (s.extra.pray || 0)),
  // ukryte
  b('ukryte', 'early', '🌅', 'Ranny ptaszek', 'treningi zaczęte przed 7:00', 'treningów', [1, 5, 15, 30, 60, 120, 250], s => s.early),
  b('ukryte', 'night', '🦉', 'Nocny marek', 'treningi zaczęte po 22:00', 'treningów', [1, 5, 15, 30, 60, 120, 250], s => s.night),
  b('ukryte', 'monster', '👹', 'Potwór', 'najwięcej ton w jednym treningu', 't', [6, 8, 10, 12, 15, 20, 25], s => s.maxTon / 1000, false),
  b('ukryte', 'marathon', '⏳', 'Maraton', 'treningi dłuższe niż 2 godziny', 'treningów', [1, 3, 10, 25, 50, 100, 200], s => s.marathons),
  b('ukryte', 'comeback', '🌄', 'Feniks', 'powroty na trening po co najmniej 10 dniach przerwy', 'powrotów', [1, 2, 3, 4, 5, 6, 7], s => s.comebacks, false),
  b('ukryte', 'holiday', '🎄', 'Święta? Jakie święta?', 'treningi w Wigilię, Boże Narodzenie, sylwestra lub Nowy Rok', 'treningów', [1, 2, 4, 6, 10, 15, 20], s => s.holidays),
  b('ukryte', 'friday13', '🐈', 'Nie wierzę w pecha', 'treningi w piątek trzynastego', 'treningów', [1, 2, 3, 4, 5, 6, 7], s => s.friday13),
  b('ukryte', 'doubleday', '🔂', 'Dubelt', 'dni z dwoma treningami', 'dni', [1, 3, 7, 15, 30, 60, 100], s => s.doubleDays),
  b('ukryte', 'fullbody', '🌐', 'Od stóp do głów', 'najwięcej różnych partii w jednym treningu', 'partii', [5, 6, 7, 8, 9, 10, 11], s => s.maxMuscles, false),
  b('ukryte', 'perfectday', '🌟', 'Dzień idealny', 'dni z treningiem, kompletem zadań i chwilą spokoju', 'dni', [1, 3, 7, 15, 30, 60, 100], s => s.idealDays)
];

export function badgeState(badge: Badge, s: Stats): BadgeState {
  const v = badge.value(s) || 0, g = badge.goals, top = g[g.length - 1];
  const value = v + 1e-9;
  const tier = g.filter(x => value >= x).length;
  const stars = tier === g.length && badge.endless ? Math.floor(value / top) - 1 : 0;
  const next = tier < g.length ? g[tier] : badge.endless ? top * (stars + 2) : undefined;
  return { badge, value: v, tier, stars, rank: tier + stars, from: tier === 0 ? 0 : tier < g.length ? g[tier - 1] : top * (stars + 1), next, done: tier > 0 };
}
export const tierName = (x: { tier: number; stars: number }) => x.tier ? TIERS[x.tier - 1] + (x.stars ? ' ★' + x.stars : '') : 'Do zdobycia';
/** Postęp 0–1. Licząc od zera, żeby pasek zgadzał się z „37 / 50”. */
export const badgePct = (x: BadgeState) => x.next ? Math.min(1, x.value / x.next) : 1;
/** Liczba do pokazania. Zaokrągla w dół, więc „50 / 50” pojawia się dopiero po zdobyciu. */
export const badgeNum = (badge: Badge, v: number) => {
  const dec = badge.unit === RATIO_UNIT ? 100 : v < 100 ? 10 : 1;
  return (Math.floor(v * dec + 1e-6) / dec).toLocaleString('pl-PL');
};
