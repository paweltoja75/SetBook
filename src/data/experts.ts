// Specjaliści obserwowani na start i gotowe propozycje, zanim AI obejrzy pierwszy film.
import type { ExpertChannel, ExpertTip } from '../types';

export const DEFAULT_CHANNELS: ExpertChannel[] = [
  { id: 'UC68TLK0mAEzUyHx5x5k-S1Q', name: 'Jeff Nippard', topic: 'Trening siłowy' },
  { id: 'UCfQgsKhHjSyRLOp9mnffqVg', name: 'Renaissance Periodization', topic: 'Trening siłowy' },
  { id: 'UCyPYQTT20IgzVw92LDvtClw', name: 'Squat University', topic: 'Technika i mobilność' },
  { id: 'UCU0DZhN-8KFLYO6beSaYljg', name: 'Tom Merrick', topic: 'Rozciąganie' },
  { id: 'UC9BNGVGr_lvbn3d23ckuVOA', name: 'Strength Side', topic: 'Mobilność' },
  { id: 'UCITlHzj4MUzRNM17pdWUWeQ', name: 'Małgorzata Mostowska', topic: 'Joga i rozciąganie · po polsku' },
  { id: 'UCL-5Jmean7T3th0A4jknjLw', name: 'James Nestor', topic: 'Oddech' },
  { id: 'UCiCgEwr-jsb__O84M98WNlg', name: 'Breathe With Sandy', topic: 'Oddech' },
  { id: 'UCu_mPlZbomAgNzfAUElRL7w', name: 'The Mindful Movement', topic: 'Medytacja i sen' },
  { id: 'UCJRgx5vCt_iegjZ3YDsy9JA', name: 'Anna Kolasińska', topic: 'Medytacja · po polsku' }
];

/**
 * Propozycje startowe: znane techniki opisane własnymi słowami (nie powstały z analizy filmu przez AI).
 * Film przy każdej to miejsce, gdzie specjalista tę technikę pokazuje.
 */
export const STARTER_TIPS: ExpertTip[] = [
  {
    id: 'st_pmr', tool: 'meditate', title: 'Napnij i puść', starter: true,
    what: 'Progresywna relaksacja mięśni: napinasz po kolei partie ciała na kilka sekund i puszczasz. Łatwiej wtedy poczuć, gdzie trzymasz napięcie.',
    why: 'Dobra po ciężkim treningu i wtedy, gdy samo siedzenie w ciszy Ci nie wychodzi.',
    caution: 'Napinaj lekko. Pomiń miejsce po urazie albo z bólem.',
    steps: [
      { t: 'Połóż się albo usiądź wygodnie. Zrób dwa spokojne oddechy.', sec: 12 },
      { t: 'Zaciśnij dłonie w pięści. Trzymaj.', sec: 6 }, { t: 'Puść. Zauważ różnicę.', sec: 14 },
      { t: 'Napnij ramiona, jakby Twoje bicepsy pracowały. Trzymaj.', sec: 6 }, { t: 'Puść. Ręce robią się ciężkie.', sec: 14 },
      { t: 'Unieś barki do uszu. Trzymaj.', sec: 6 }, { t: 'Puść. Barki opadają nisko.', sec: 14 },
      { t: 'Zmarszcz całą twarz. Trzymaj.', sec: 5 }, { t: 'Puść. Szczęka luźna, czoło gładkie.', sec: 14 },
      { t: 'Napnij brzuch, jak przed lekkim uderzeniem. Trzymaj.', sec: 6 }, { t: 'Puść. Oddech płynie sam.', sec: 14 },
      { t: 'Napnij pośladki i uda. Trzymaj.', sec: 6 }, { t: 'Puść. Nogi opadają na podłoże.', sec: 14 },
      { t: 'Przyciągnij palce stóp do siebie. Trzymaj.', sec: 6 }, { t: 'Puść. Całe ciało jest teraz luźniejsze.', sec: 20 },
      { t: 'Zostań tak jeszcze kilka oddechów.', sec: 30 }
    ],
    src: { id: '2IJUD-e14FY', title: 'Guided Progressive Muscle Relaxation', ch: 'Hospital for Special Surgery' }
  },
  {
    id: 'st_self', tool: 'meditate', title: 'Przerwa na życzliwość', starter: true,
    what: 'Krótka praktyka w trzech krokach: zauważ, że jest trudno, przypomnij sobie, że inni też tak mają, i powiedz sobie coś dobrego.',
    why: 'Na gorszy dzień, nieudany trening albo gdy mocno siebie krytykujesz.',
    steps: [
      { t: 'Pomyśl o czymś, co jest teraz dla Ciebie trudne. Wybierz coś małego.', sec: 15 },
      { t: 'Zauważ, gdzie w ciele to czujesz.', sec: 15 },
      { t: 'Powiedz sobie w myślach: to jest trudna chwila.', sec: 12 },
      { t: 'Nie musisz tego naprawiać. Wystarczy, że to widzisz.', sec: 12 },
      { t: 'Trudne chwile zdarzają się każdemu. Nie tylko Tobie.', sec: 15 },
      { t: 'Połóż dłoń na klatce piersiowej. Poczuj jej ciepło.', sec: 15 },
      { t: 'Pomyśl, co w takiej chwili usłyszałby od Ciebie dobry przyjaciel.', sec: 18 },
      { t: 'Powiedz to samo sobie, tym samym tonem.', sec: 18 },
      { t: 'Weź spokojny wdech. I długi wydech.', sec: 12 },
      { t: 'Możesz wrócić do tego zawsze, gdy będzie ciężko.', sec: 6 }
    ],
    src: { id: 'A7tfP1WH3_I', title: 'General Self-Compassion Break', ch: 'Dr. Kristin Neff' }
  },
  {
    id: 'st_sigh', tool: 'breath', title: 'Podwójny wdech', starter: true,
    what: 'Wdech nosem, od razu drugi, krótszy dociąg powietrza, a potem bardzo długi wydech ustami. Najlepiej około 5 minut dziennie.',
    why: 'W badaniu Uniwersytetu Stanforda (2023, 111 osób, miesiąc) ta technika najmocniej poprawiała nastrój i zwalniała oddech w spoczynku.',
    caution: 'Przerwij, jeśli zakręci Ci się w głowie.',
    steps: [], phases: [['Wdech', 3], ['Wdech', 1.5], ['Wydech', 7]],
    src: { id: 'rBdhqBGqiMc', title: 'Reduce Anxiety & Stress with the Physiological Sigh', ch: 'Andrew Huberman' }
  },
  {
    id: 'st_hips', tool: 'stretch', title: 'Biodra po siedzeniu i nogach', starter: true,
    what: 'Klęk jednonóż z podwiniętą miednicą, a potem trudniejsza wersja ze stopą opartą o ścianę lub kanapę.',
    why: 'Rozluźnia przód bioder i uda, które skracają się od siedzenia i mocno pracują w przysiadach.',
    caution: 'Podłóż coś miękkiego pod kolano. Ma ciągnąć z przodu biodra, a nie boleć w kolanie lub lędźwiach.',
    steps: [
      { t: 'Klęk na prawym kolanie. Napnij prawy pośladek i podwiń miednicę.', sec: 45 },
      { t: 'Zmiana strony: klęk na lewym kolanie.', sec: 45 },
      { t: 'Prawa stopa oparta o ścianę za Tobą, tułów prosto.', sec: 60 },
      { t: 'Zmiana strony: lewa stopa o ścianę.', sec: 60 },
      { t: 'Głęboki przysiad, łokcie lekko rozpychają kolana.', sec: 45 }
    ],
    src: { id: 'kI4Jv1C-JK0', title: 'Unlock Your Hip Flexors! (FOLLOW ALONG)', ch: 'Tom Merrick' }
  },
  {
    id: 'st_ankle', tool: 'stretch', title: 'Kostki do głębszego przysiadu', starter: true,
    what: 'Kolano do ściany bez odrywania pięty. Zacznij od palców około 10 cm od ściany i odsuwaj stopę, gdy robi się łatwo.',
    why: 'Sztywne kostki często odrywają pięty i pochylają tułów w przysiadzie.',
    caution: 'Kłucie z przodu kostki to znak, żeby cofnąć zakres.',
    steps: [
      { t: 'Prawa stopa przy ścianie. Powoli dociskaj kolano do ściany, pięta na ziemi.', sec: 45 },
      { t: 'Zmiana strony: lewa stopa przy ścianie.', sec: 45 },
      { t: 'Łydka prawa: noga z tyłu prosta, pięta w ziemię.', sec: 40 },
      { t: 'Łydka lewa: noga z tyłu prosta, pięta w ziemię.', sec: 40 },
      { t: 'Głęboki przysiad. Przenoś ciężar z kostki na kostkę.', sec: 45 }
    ],
    src: { id: 'IikP_teeLkI', title: 'Top 3 Ankle Mobility Exercises', ch: 'Squat University' }
  },
  {
    id: 'st_big3', tool: 'strength', title: 'Trójka McGilla na mocny środek', starter: true,
    what: 'Trzy ćwiczenia stabilizacji: uginanie tułowia w leżeniu, deska bokiem i ptak-pies. Krótkie, mocne napięcia zamiast długiego trzymania.',
    why: 'Uczą trzymać kręgosłup nieruchomo, a tego potrzebujesz w przysiadzie i martwym ciągu.',
    caution: 'Przy bólu pleców najpierw porozmawiaj z fizjoterapeutą.',
    steps: [
      { t: 'Uginanie w leżeniu: jedna noga zgięta, dłonie pod lędźwiami. Unieś tylko głowę i barki, trzymaj 8–10 s.', sec: 0 },
      { t: 'Deska bokiem z kolan albo stóp: trzymaj 10 s, potem druga strona.', sec: 0 },
      { t: 'Ptak-pies: przeciwna ręka i noga w linii z tułowiem, 1–3 s w górze, plecy nieruchomo.', sec: 0 },
      { t: 'Każde ćwiczenie w seriach 6, 4 i 2 powtórzenia na stronę.', sec: 0 }
    ],
    src: { id: '2_e4I-brfqs', title: 'The 3 Best Core Exercises', ch: 'Squat University' }
  },
  {
    id: 'st_brace', tool: 'strength', title: 'Oddech i napięcie przed ciężką serią', starter: true,
    what: 'Przed każdym ciężkim powtórzeniem weź wdech w brzuch i boki, a potem napnij cały środek, jak przed uderzeniem.',
    why: 'Sztywny tułów lepiej przenosi siłę i trzyma plecy w jednej pozycji.',
    caution: 'Przy nadciśnieniu albo chorobie serca nie wstrzymuj oddechu. Zapytaj lekarza.',
    steps: [
      { t: 'Ustaw żebra nad miednicą.', sec: 0 },
      { t: 'Wdech w brzuch i boki, nie w barki.', sec: 0 },
      { t: 'Napnij brzuch dookoła i utrzymaj to w dół i w górę.', sec: 0 },
      { t: 'Wypuść powietrze na górze i ustaw się od nowa.', sec: 0 }
    ],
    src: { id: 'TRmayQcweUc', title: 'The RIGHT Way to Breathe & Brace for Heavy Lifts', ch: 'Squat University' }
  },
  {
    id: 'st_rir', tool: 'strength', title: 'Zostaw 1–3 powtórzenia w zapasie', starter: true,
    what: 'Kończ większość serii, gdy czujesz, że zrobisz jeszcze najwyżej 1–3 czyste powtórzenia. Do końca idź tylko czasem, w bezpiecznych ćwiczeniach.',
    why: 'Seria jest dość ciężka, żeby budować mięśnie, a zmęczenie nie psuje kolejnych serii.',
    steps: [
      { t: 'Po serii zapytaj: ile jeszcze czystych powtórzeń by wyszło?', sec: 0 },
      { t: 'Więcej niż 3? Dołóż powtórzenie albo ciężar następnym razem.', sec: 0 },
      { t: 'Zero i technika się sypie? Zostań przy ciężarze.', sec: 0 },
      { t: 'Zapas możesz zapisywać przy seriach. Włącz RIR w Profilu.', sec: 0 }
    ],
    src: { id: 'C8rcH2DJxp0', title: 'How To Gauge Reps in Reserve', ch: 'Renaissance Periodization' }
  }
];
