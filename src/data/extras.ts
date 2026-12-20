// Biblioteka dodatkowych zadań, które można odhaczyć jako zrobione (poza stałymi zadaniami dnia).
export type ExtraCat = 'cialo' | 'glowa' | 'nauka' | 'praca' | 'dyscyplina';
export const EXTRA_CATS: [ExtraCat | 'all', string][] = [['all', 'Wszystkie'], ['cialo', 'Ciało'], ['glowa', 'Głowa'], ['nauka', 'Nauka'], ['praca', 'Praca'], ['dyscyplina', 'Dyscyplina']];
export interface Extra { id: string; title: string; icon: string; cat: ExtraCat }
export const EXTRAS: Extra[] = [
  { id: 'cold', title: 'Zimny prysznic', icon: '🚿', cat: 'dyscyplina' },
  { id: 'walk', title: 'Spacer 30 min', icon: '🚶', cat: 'cialo' },
  { id: 'mobility', title: 'Mobilność / rolowanie', icon: '🧘', cat: 'cialo' },
  { id: 'stretch_band', title: 'Rozciąganie z gumą', icon: '🎗️', cat: 'cialo' },
  { id: 'pushups', title: '50 pompek w ciągu dnia', icon: '💪', cat: 'cialo' },
  { id: 'hang', title: 'Zwis na drążku 2 min', icon: '🧗', cat: 'cialo' },
  { id: 'bike', title: 'Rower', icon: '🚴', cat: 'cialo' },
  { id: 'swim', title: 'Pływanie', icon: '🏊', cat: 'cialo' },
  { id: 'sauna', title: 'Sauna', icon: '🧖', cat: 'cialo' },
  { id: 'veg', title: 'Warzywa do każdego posiłku', icon: '🥦', cat: 'cialo' },
  { id: 'vitamins', title: 'Witaminy / omega-3', icon: '💊', cat: 'cialo' },
  { id: 'bed', title: 'W łóżku przed 23:00', icon: '🛏️', cat: 'dyscyplina' },
  { id: 'nophone', title: 'Bez telefonu godzinę przed snem', icon: '📵', cat: 'dyscyplina' },
  { id: 'nosugar', title: 'Bez słodyczy', icon: '🍫', cat: 'dyscyplina' },
  { id: 'noalc', title: 'Bez alkoholu', icon: '🚫', cat: 'dyscyplina' },
  { id: 'nofast', title: 'Bez fast foodu', icon: '🍔', cat: 'dyscyplina' },
  { id: 'mealprep', title: 'Przygotowane posiłki na jutro', icon: '🍱', cat: 'dyscyplina' },
  { id: 'clean', title: 'Sprzątanie', icon: '🧹', cat: 'dyscyplina' },
  { id: 'gratitude', title: '3 rzeczy, za które jestem wdzięczny', icon: '🙏', cat: 'glowa' },
  { id: 'outside', title: '15 min na słońcu / dworze', icon: '☀️', cat: 'glowa' },
  { id: 'talk', title: 'Rozmowa z bliską osobą', icon: '💬', cat: 'glowa' },
  { id: 'pray', title: 'Modlitwa / chwila ciszy', icon: '🕊️', cat: 'glowa' },
  { id: 'read', title: 'Czytanie 20 min', icon: '📖', cat: 'nauka' },
  { id: 'lang', title: 'Nauka języka', icon: '🗣️', cat: 'nauka' },
  { id: 'technique', title: 'Film o technice ćwiczenia', icon: '🎥', cat: 'nauka' },
  { id: 'course', title: 'Lekcja kursu', icon: '🎓', cat: 'nauka' },
  { id: 'deep', title: 'Godzina głębokiej pracy', icon: '🎯', cat: 'praca' },
  { id: 'plan', title: 'Plan na jutro', icon: '🗒️', cat: 'praca' },
  { id: 'side', title: 'Projekt po godzinach', icon: '🚀', cat: 'praca' },
  { id: 'money', title: 'Przegląd wydatków', icon: '💰', cat: 'praca' }
];
