import type { Exercise } from './data/exercises';

export type SetType = 'warmup' | 'work' | 'drop' | 'failure' | 'max'; // max = test maksa

export interface SetEntry {
  id: string;
  w?: number;      // kg (dla weighted_bw: dociążenie, dla assisted: odciążenie)
  reps?: number;
  sec?: number;    // ćwiczenia na czas
  km?: number;     // cardio
  rir?: number;    // zapas powtórzeń (opcjonalnie)
  type: SetType;
  done: boolean;
}

export interface ExerciseLog {
  id: string;
  exerciseId: string;
  sets: SetEntry[];
  note?: string;
  load?: boolean;          // wybór „Z ciężarem” / „Bez ciężaru”; brak = tak jak ostatnio
  superset?: string;       // wspólny znacznik dwóch ćwiczeń robionych na przemian
  target?: { sets: number; repMin: number; repMax: number };
}

/** Pomysły treningowe: dodatki poza planem (src/data/ideas.ts). */
export type IdeaId = 'core' | 'grip' | 'gripMini' | 'legs' | 'upper';

/** Okoliczności treningu, do odznak i motywów. */
export type DayTag = 'rain' | 'weak' | 'frost' | 'heat';

export interface Workout {
  id: string;
  date: string;            // YYYY-MM-DD (lokalnie)
  name: string;
  planId?: string;
  dayId?: string;
  idea?: IdeaId;           // dodatek z pomysłów: nie wpływa na rotację ani podpowiedzi własnego planu
  variant?: boolean;       // jednorazowy trening z gotowego programu, który nie jest głównym planem: osobne podpowiedzi
  startedAt?: number;
  finishedAt?: number;
  minutes?: number;
  notes?: string;
  tags?: DayTag[];         // deszcz, słabszy dzień, mróz, upał
  exercises: ExerciseLog[];
  legacy?: boolean;        // przeniesione ze starej wersji
  hr?: WorkoutHr;          // tętno i kalorie z zegarka
}

export interface PlanExercise {
  exerciseId: string;
  sets: number;
  repMin: number;
  repMax: number;
  priority: 'req' | 'opt';
  restSec?: number;
}

export interface PlanDay {
  id: string;
  name: string;
  exercises: PlanExercise[];
}

export interface Plan {
  id: string;
  name: string;
  description?: string;
  days: PlanDay[];
  preset?: boolean;
}

export interface Quest {
  id: string;
  title: string;
  icon: string;
  target: number;
  unit: string;
  step: number;
  xp: number;
  active: boolean;
}

export interface Profile {
  name: string;
  sex: 'm' | 'k';
  age?: number;
  weight?: number;
  height?: number;
  goal: 'sila' | 'masa' | 'redukcja' | 'forma';
  experience: 'poczatkujacy' | 'sredni' | 'zaawansowany';
  daysPerWeek: number;
  minutes: number;
  place: 'silownia' | 'dom' | 'kalistenika';
  activity: 'siedzaca' | 'mieszana' | 'fizyczna';
  targetWeight?: number;
  equipment: string[];
  injuries: string[];
  priorities: string[];
  sleepAvg?: number;
  diet: 'brak' | 'wege' | 'keto' | 'inne';
  dietGoal?: DietGoal; // cel kaloryczny z kreatora diety
}
export type DietGoal = 'redukcja_mocna' | 'redukcja' | 'rekompozycja' | 'utrzymanie' | 'lekka_masa' | 'masa';
export type MealSlot = 'sniadanie' | 'obiad' | 'kolacja' | 'przekaska';

export interface Settings {
  restSec: number;
  homePlanId?: string; // drugi plan obok głównego, np. trening w domu
  geminiKey?: string;
  macroOverride?: { kcal: number; protein: number; carbs: number; fat: number }; // własne cele diety
  ttsVoice?: number;
  medTextSize?: number;
  journeyStart?: string; // początek drogi 66 dni
  pledgeMonth?: string;  // miesiąc, w którym złożono przysięgę sezonu
  theme?: string;        // motyw aplikacji // rozmiar napisów w medytacji  // wybrany polski głos do medytacji  // własny darmowy klucz Gemini do analizy posiłków (nie trafia do kopii)
  autoRest: boolean;
  vibrate: boolean;
  remindersOn: boolean;
  reminderTime: string;
  waterBar: boolean;     // woda przypięta na pasku powiadomień, aż do wypełnienia celu
  waterRemind: boolean;  // przypomnienia o wodzie (telefon i zegarek)
  waterEveryH: number;
  waterFrom: string;
  waterTo: string;
  creatineBar: boolean;    // kreatyna przypięta na pasku, aż do odhaczenia (gdy zadanie jest włączone)
  creatineRemind: boolean;
  creatineG: number;       // ile gramów to dzienna porcja
  creatineCaps?: number;   // ile to kapsułek (puste = proszek)
  creatineFrom: string;    // pierwsze przypomnienie, potem co 3 h do 22:00
  ideasOff?: boolean;    // ukryta sugestia dodatku na ekranie Dziś
  weeklyTarget: number;
  showRir: boolean;
  compact: boolean;
  lastBackupAt?: number;
}

export interface GameState {
  freezes: number;
  freezeUsedWeeks: string[];
  lastFreezeGrantMonth?: string;
  seenBadges: string[];
  badgeRank?: Record<string, number>; // poziomy odznak, o których użytkownik już wie
  themes?: string[];                  // odblokowane motywy, zostają na zawsze
}

export interface AppState {
  version: 3;
  onboarded: boolean;
  profile: Profile;
  settings: Settings;
  workouts: Workout[];
  plans: Plan[];
  activePlanId: string;
  customExercises: Exercise[];
  quests: Quest[];
  questLog: Record<string, Record<string, number>>; // data → questId → wartość
  body: { date: string; weight: number; hc?: number }[]; // hc = czas pomiaru, gdy waga przyszła z Health Connect
  game: GameState;
  activeWorkoutId?: string;
  friends: Friend[];
  meals: Meal[];
  tools?: ToolSession[];
  extras?: { id: string; date: string; at: number; title: string; icon: string; cat: string }[]; // dodatkowe zadania odhaczone jako zrobione
  journal?: JournalEntry[];
  experts?: ExpertState;
  health: { connected: boolean; permsV?: number; today?: HealthToday; days?: Record<string, HealthDay>; daysAt?: number; sources?: Record<string, HealthSource>; denied?: string[]; ext?: ExtWorkout[] };
}

/** Dzisiejsze dane z zegarka (Health Connect). */
export interface HealthToday {
  steps?: number; distanceKm?: number; floors?: number; activeKcal?: number; totalKcal?: number;
  sleepH?: number; deepMin?: number; remMin?: number; lightMin?: number; awakeMin?: number; bedAt?: number; wakeAt?: number;
  restingHr?: number; hrv?: number; spo2?: number; respRate?: number; vo2max?: number; bodyFat?: number; weight?: number;
  weightAt?: number; lastHr?: number; lastHrAt?: number;
  waterL?: number; proteinG?: number; eatenKcal?: number;
  bp?: { sys: number; dia: number; at: number }; glucose?: { v: number; at: number }; temp?: { v: number; at: number }; bmrKcal?: number; heightCm?: number; fetchedAt: number;
}
/** Aplikacja, która zapisuje dane w Health Connect: ostatni zapis każdego rodzaju. */
export interface HealthSource { at: number; types: Record<string, number> }
/** Trening zapisany przez inną aplikację (tylko podgląd, nie daje poziomu ani serii dni). */
export interface ExtWorkout { id: string; at: number; min: number; type: string; kcal?: number; km?: number; src: string }
/** Jeden dzień z historii zegarka (do normy i wykresów). */
export interface HealthDay { steps?: number; sleepH?: number; deepMin?: number; rhr?: number; hrv?: number }
/** Tętno z zegarka w czasie treningu. */
export interface WorkoutHr { avg?: number; max?: number; kcal?: number; watchMin?: number; samples: number; at: number }

/** Posiłek dodany ze zdjęcia, głosu albo tekstu (wartości szacuje AI, można poprawić). */
export interface Meal { id: string; date: string; at: number; name: string; kcal: number; protein: number; fat: number; carbs: number; source: 'photo' | 'voice' | 'text' | 'manual'; slot?: MealSlot; items?: { name: string; grams?: number; kcal: number }[] }

/** Wyniki znajomego wczytane z kodu (liga bez serwera). */
export interface FriendCard {
  v: 1; id: string; name: string; at: number; week: string;
  level: number; xp: number; weekXp: number; weekSessions: number; weekTonnage: number;
  streak: number; sessions: number; prs: number; tonnage: number; cls: string;
  best: Record<string, number>; strength?: number;
}
export interface Friend { card: FriendCard; importedAt: number }

export type ToolKind = 'meditate' | 'breath' | 'focus' | 'stretch';

/** Porady specjalistów z YouTube: kanał, propozycja i to, co użytkownik dodał do swoich narzędzi. */
export type ExpertTool = 'meditate' | 'breath' | 'stretch' | 'strength' | 'diet' | 'focus' | 'recovery';
export interface ExpertChannel { id: string; name: string; topic?: string }
export interface ExpertTip {
  id: string; tool: ExpertTool; title: string; what: string; why?: string; caution?: string;
  at?: number;                    // sekunda filmu, w której to widać
  steps: { t: string; sec: number }[]; // medytacja: zdanie i cisza po nim; rozciąganie: pozycja i czas; pozostałe: wskazówka (0)
  phases?: [string, number][];    // oddech: rytm
  starter?: boolean;              // gotowa propozycja z aplikacji, nie z analizy AI
  src: { id: string; title: string; ch: string };
}
export interface ExpertState { channels?: ExpertChannel[]; autoOff?: boolean; saved: ExpertTip[]; no: string[] }
export interface ToolSession { id: string; tool: ToolKind; at: number; date: string; min: number; name: string; mood?: number; breaths?: number }
export interface JournalEntry { id: string; date: string; at: number; mood?: number; text: string; prompt?: string }
