// Pomysły treningowe: dodatki do własnego planu, opracowane z pliku „Training plan” od Saza.
// To nie są plany: nie trafiają do listy planów, nie zmieniają rotacji ani podpowiedzi ciężarów w Treningu A/B.
import type { IdeaId, PlanDay, PlanExercise } from '../types';

const ex = (exerciseId: string, sets: number, repMin: number, repMax: number, restSec: number, priority: 'req' | 'opt' = 'req'): PlanExercise =>
  ({ exerciseId, sets, repMin, repMax, priority, restSec });

export interface Idea {
  id: IdeaId; icon: string; name: string; short: string; when: string; lead: string; notes: string[];
  minutes?: number; // czas z pliku; bez niego liczony z serii i przerw
  exercises: PlanExercise[];
  pair?: [string, string]; // ćwiczenia robione na przemian (superseria)
}

export const IDEAS: Idea[] = [
  {
    id: 'core', minutes: 15, icon: '🧱', name: 'Core w domu', short: 'Core', when: 'poniedziałek i czwartek',
    lead: 'Bez sprzętu. Umiarkowanie, nie do wyczerpania.',
    notes: ['Deska bokiem i dead bug: podana liczba jest na każdą stronę.'],
    exercises: [ex('leg_raise_lying', 3, 10, 15, 45), ex('plank', 3, 30, 60, 45), ex('side_plank', 2, 30, 30, 30), ex('dead_bug', 3, 10, 10, 30)]
  },
  {
    id: 'grip', minutes: 13, icon: '✊', name: 'Chwyt', short: 'Chwyt', when: 'poniedziałek, po core',
    lead: 'W domu. Cel: mocny uścisk dłoni. Nie do upadku, bo chwyt ma być świeży na ciężki trening.',
    notes: [
      'Ściskacz: rób ręce na zmianę, ostatnie powtórzenie przytrzymaj 3–5 s. Wszystkie serie po 10 czystych powtórzeń: zwiększ opór.',
      'Nie masz ściskacza? Zamień go na wykręcanie ręcznika, 3×20–30 s w obie strony.',
      'Zwis: kończ ok. 5 s przed puszczeniem. Gdy wszystkie serie trwają 45–60 s, przejdź na zwis na ręczniku.',
      'Wałek: nawiń do góry i powoli opuść, jedna runda do siebie, druga od siebie. Gdy brakuje czasu, pomiń go jako pierwszy.',
      'Boli łokieć albo przedramię (nie zwykłe zmęczenie)? Odpuść chwyt w środę, aż przejdzie.'
    ],
    exercises: [ex('gripper', 3, 6, 10, 60), ex('dead_hang', 3, 30, 45, 90), ex('wrist_roller', 2, 1, 1, 60), ex('finger_ext_band', 2, 15, 25, 45), ex('wrist_curl_reverse', 2, 15, 20, 45)],
    pair: ['finger_ext_band', 'wrist_curl_reverse']
  },
  {
    id: 'legs', icon: '🦵', name: 'Nogi (C)', short: 'Nogi', when: 'wtorek',
    lead: 'Lżejszy trening nóg w pojedynkę. W każdej serii zostaw 2–3 powtórzenia w zapasie.',
    notes: ['Przysiad rób w klatce z zabezpieczeniami.', 'Pierwsze 2–3 tygodnie lżej, niż czujesz, że dasz radę.', 'Masz w tym tygodniu czas tylko na 3 treningi? Pomiń nogi i zostaw górę (D).'],
    exercises: [ex('squat', 3, 8, 8, 150), ex('leg_ext', 3, 8, 12, 90), ex('leg_curl_lying', 3, 8, 12, 90), ex('hip_thrust', 3, 8, 12, 120, 'opt')]
  },
  {
    id: 'upper', icon: '💪', name: 'Góra (D)', short: 'Góra', when: 'środa',
    lead: 'Druga sesja wyciskania w tygodniu, w pojedynkę. W każdej serii zostaw 2–3 powtórzenia w zapasie.',
    notes: [
      'Wyciskanie: zostały 2–3 w zapasie, następnym razem +2,5 kg. Został 1: ten sam ciężar. Zero albo niepełna seria: 2,5–5 kg mniej.',
      'Rób je w klatce z zabezpieczeniami i nigdy do upadku, gdy jesteś sam.',
      'Pierwsze 2–3 tygodnie lżej, niż czujesz, że dasz radę.'
    ],
    exercises: [ex('bench_bb', 3, 8, 8, 150), ex('row_tbar', 3, 8, 12, 120), ex('bench_incline_db', 3, 8, 10, 120), ex('lateral_db', 4, 8, 12, 60, 'opt'), ex('rear_delt_db', 4, 12, 15, 60, 'opt'), ex('curl_db', 3, 8, 12, 75, 'opt'), ex('pushdown_rope', 3, 8, 12, 75, 'opt')],
    pair: ['lateral_db', 'rear_delt_db']
  },
  {
    id: 'gripMini', minutes: 5, icon: '✊', name: 'Krótki chwyt', short: 'Chwyt', when: 'środa, od 5. tygodnia z chwytem',
    lead: 'Po górze (D) albo w domu.',
    notes: ['Boli łokieć albo przedramię (nie zwykłe zmęczenie)? Odpuść, aż przejdzie.'],
    exercises: [ex('gripper', 3, 6, 10, 60), ex('finger_ext_band', 2, 15, 25, 45), ex('wrist_curl_reverse', 2, 15, 20, 45)],
    pair: ['finger_ext_band', 'wrist_curl_reverse']
  }
];
export const getIdea = (id?: string): Idea | undefined => IDEAS.find(i => i.id === id);
export const ideaDay = (i: Idea): PlanDay => ({ id: i.id, name: i.name, exercises: i.exercises });

/** Tydzień z pliku, od poniedziałku. Piątek i niedziela to ciężkie dni własnego planu, sobota to odpoczynek. */
export const IDEA_WEEK: { day: string; label: string; ideas: IdeaId[] }[] = [
  { day: 'Pn', label: 'Core i chwyt', ideas: ['core', 'grip'] },
  { day: 'Wt', label: 'Nogi', ideas: ['legs'] },
  { day: 'Śr', label: 'Góra', ideas: ['upper'] },
  { day: 'Cz', label: 'Core', ideas: ['core'] },
  { day: 'Pt', label: 'Trening A', ideas: [] },
  { day: 'So', label: 'Wolne', ideas: [] },
  { day: 'Nd', label: 'Trening B', ideas: [] }
];

export const IDEA_RULES: [string, string][] = [
  ['5×5', 'Zrobione wszystkie 25 powtórzeń: następnym razem +2,5 kg.'],
  ['3×8–10 i 3×8–12', 'Górna granica we wszystkich seriach: następnym razem więcej.'],
  ['Ciężkie jedynki', 'Opcjonalnie, tylko z partnerem i po 5×5. Ciężar, którego jesteś pewien. Jedna próba na ciężar, a nieudana kończy próby na ten dzień.'],
  ['Bez partnera', 'Wyciskanie i przysiad w klatce, zabezpieczenia tuż pod najniższym punktem ruchu: ciężar bez zmian. Bez zabezpieczeń: ok. 10% lżej, 1–2 powtórzenia w zapasie, bez zacisków przy wyciskaniu. Takiego dnia nie licz jako zastoju i nie dokładaj po nim ciężaru.'],
  ['Test maksów', 'Co ok. 3 miesiące, jako osobny trening zamiast Treningu A. Tydzień wcześniej lżej: ok. 10% mniejszy ciężar albo 3 serie zamiast 5.']
];

export const IDEA_TWEAKS: [string, string][] = [
  ['A · Podciąganie', '4×5, a na koniec opcjonalnie jedna seria na maksa bez obciążenia.'],
  ['A · Wyciskanie żołnierskie', '3×8–10 zamiast 3×8. Po 3×10 dokładasz ciężar.'],
  ['B · Martwy ciąg', 'Około 100 kg przejdź z 5×5 na 3×5.'],
  ['B · Podciąganie', '60–70% obciążenia z Treningu A i czysta technika: 1–2 s pauzy na górze, 3 s w dół, klatka do drążka.'],
  ['B · Dipy i unoszenie bokiem', 'Dipy 3×8–10, unoszenie bokiem 4×8–12.']
];
