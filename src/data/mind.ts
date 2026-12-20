// Własne teksty GainForm do sesji wyciszenia (czytane przez polski głos telefonu). [zdanie, przerwa po nim w sekundach]
export type Line = [string, number];
export interface MindSession { id: string; title: string; sub: string; icon: string; min: number; lines: Line[] }

export const SESSIONS: MindSession[] = [
  {
    id: 'pre', title: 'Skupienie przed treningiem', sub: 'Głowa na sali, nie w telefonie', icon: '🎯', min: 4,
    lines: [
      ['Usiądź albo stań pewnie. Stopy mocno na ziemi.', 4],
      ['Weź głęboki wdech nosem. I powoli wypuść powietrze ustami.', 6],
      ['Jeszcze raz. Wdech, tak żeby brzuch się uniósł. I długi wydech.', 8],
      ['Zostaw za drzwiami wszystko, co było przed treningiem. Praca, wiadomości, sprawy na później. Teraz jest tylko ta godzina.', 10],
      ['Pomyśl o pierwszym ćwiczeniu dzisiaj. Zobacz siebie, jak podchodzisz do sztangi albo drążka.', 8],
      ['Ustawiasz chwyt. Napinasz brzuch. Plecy są stabilne.', 8],
      ['Zobacz pierwszą serię. Ruch jest kontrolowany, technika czysta. Każde powtórzenie wygląda tak samo.', 12],
      ['Ostatnie powtórzenie jest ciężkie, ale je kończysz. Bez pośpiechu i bez szarpania.', 10],
      ['Dziś nie musisz bić rekordu. Wystarczy, że zrobisz plan dobrze.', 8],
      ['Trzy szybsze oddechy, żeby obudzić ciało. Wdech, wydech. Wdech, wydech. Wdech, wydech.', 6],
      ['Poczuj energię w nogach i rękach. Jesteś gotowy.', 4],
      ['Wstań i zacznij rozgrzewkę. Powodzenia.', 2]
    ]
  },
  {
    id: 'post', title: 'Regeneracja po treningu', sub: 'Skan ciała i rozluźnienie mięśni', icon: '🛁', min: 7,
    lines: [
      ['Połóż się na plecach albo usiądź wygodnie. Trening jest zrobiony. Teraz czas na odpoczynek.', 6],
      ['Zamknij oczy, jeśli chcesz. Oddychaj spokojnie nosem.', 10],
      ['Niech wydech będzie trochę dłuższy niż wdech. To sygnał dla ciała, że już jest bezpiecznie.', 15],
      ['Przenieś uwagę na stopy. Poczuj ich ciężar. Pozwól im opaść.', 15],
      ['Łydki. Często są napięte po całym dniu. Przy wydechu wyobraź sobie, że miękną.', 15],
      ['Uda i pośladki. Pracowały dziś mocno. Podziękuj im i pozwól im się rozluźnić.', 18],
      ['Dolna część pleców. Pozwól jej opaść na podłoże.', 15],
      ['Brzuch. Przy wdechu delikatnie się unosi, przy wydechu opada. Nic nie musisz z nim robić.', 18],
      ['Klatka piersiowa i barki. Barki odsuwają się od uszu. Robi się więcej miejsca.', 18],
      ['Ramiona, przedramiona, dłonie. Palce są luźne. Ciężar spływa w dół.', 18],
      ['Szyja i kark. Twarz. Szczęka jest luźna, język odpoczywa, czoło gładkie.', 18],
      ['Poczuj teraz całe ciało naraz. Zmęczone, ciepłe i spokojne.', 15],
      ['Mięśnie nie rosną na treningu, tylko podczas odpoczynku. Właśnie teraz zaczyna się ta praca.', 15],
      ['Zostań tak jeszcze przez chwilę. Po prostu oddychaj.', 30],
      ['Powoli porusz palcami dłoni i stóp. Weź głębszy wdech.', 6],
      ['Pamiętaj o wodzie i posiłku z białkiem. Dobra robota dzisiaj.', 2]
    ]
  },
  {
    id: 'sleep', title: 'Wyciszenie przed snem', sub: 'Lepszy sen to lepsza regeneracja', icon: '🌙', min: 10,
    lines: [
      ['Połóż się wygodnie w łóżku. Odłóż telefon ekranem w dół. Ta sesja poprowadzi Cię sama.', 8],
      ['Zrób trzy powolne oddechy. Wdech nosem na cztery. I wydech ustami na sześć.', 20],
      ['Dzień się skończył. Nie wszystko musiało pójść idealnie. To, co zostało, zrobisz jutro.', 15],
      ['Poczuj, jak łóżko podtrzymuje całe Twoje ciało. Nie musisz niczego trzymać.', 18],
      ['Policz teraz w myślach oddechy. Wdech, raz. Wydech, dwa. Aż do dziesięciu.', 40],
      ['Jeśli myśli uciekają, to normalne. Zauważ to łagodnie i wróć do liczenia.', 30],
      ['Wyobraź sobie ciepło, które zaczyna się w stopach i powoli płynie w górę ciała.', 20],
      ['Przez łydki i kolana. Przez uda i biodra. Mięśnie robią się ciężkie i ciepłe.', 25],
      ['Przez brzuch i klatkę. Oddech jest coraz wolniejszy i płytszy, sam z siebie.', 25],
      ['Przez ramiona aż do dłoni. Przez szyję aż do twarzy. Całe ciało jest ciężkie.', 25],
      ['Pomyśl o jednej rzeczy z dzisiaj, za którą możesz być wdzięczny. Nawet małej.', 30],
      ['Zatrzymaj ją przy sobie. Niech to będzie ostatnia myśl dnia.', 30],
      ['Nie musisz już niczego robić. Możesz po prostu zasnąć.', 45],
      ['Dobranoc.', 20]
    ]
  },
  {
    id: 'reset', title: 'Szybki reset', sub: 'Trzy minuty, gdy głowa jest pełna', icon: '⚡', min: 3,
    lines: [
      ['Zatrzymaj się na chwilę. Gdziekolwiek jesteś, to wystarczy.', 4],
      ['Wyprostuj plecy. Opuść barki.', 5],
      ['Wdech nosem. Zatrzymaj na chwilę. I wypuść wszystko ustami.', 8],
      ['Rozejrzyj się i nazwij w myślach pięć rzeczy, które widzisz.', 15],
      ['Teraz trzy dźwięki, które słyszysz.', 12],
      ['I jedną rzecz, którą czujesz pod dłońmi albo stopami.', 10],
      ['Jesteś tu i teraz. Napięcie z głowy może trochę opaść.', 10],
      ['Jeszcze dwa spokojne oddechy.', 14],
      ['Wybierz jedną rzecz, którą zrobisz jako następną. Tylko jedną.', 8],
      ['Gotowe. Wracaj do dnia.', 2]
    ]
  }
];

/** Szacowana długość sesji w sekundach (mowa ~11 znaków/s + przerwy). */
export const lineSec = (l: Line) => l[0].length / 11 + l[1];
export const sessionSec = (s: MindSession) => s.lines.reduce((a, l) => a + lineSec(l), 0);

export interface BreathPattern { id: string; name: string; sub: string; info: string; phases: [string, number][] }
export const BREATHS: BreathPattern[] = [
  { id: '48', name: '4 · 8', sub: 'Wyciszenie', info: 'Wdech 4 s, wydech 8 s. Długi wydech uspokaja tętno. Dobre po treningu i przed snem.', phases: [['Wdech', 4], ['Wydech', 8]] },
  { id: '478', name: '4 · 7 · 8', sub: 'Szybko na stres', info: 'Wdech 4 s, zatrzymanie 7 s, wydech 8 s. Na nerwy i problemy z zaśnięciem.', phases: [['Wdech', 4], ['Zatrzymaj', 7], ['Wydech', 8]] },
  { id: 'box', name: 'Kwadrat', sub: 'Skupienie', info: 'Po 4 s: wdech, zatrzymanie, wydech, zatrzymanie. Uspokaja przed ciężką serią albo startem.', phases: [['Wdech', 4], ['Zatrzymaj', 4], ['Wydech', 4], ['Zatrzymaj', 4]] },
  { id: 'coh', name: 'Koherencja', sub: '5,5 oddechu na minutę', info: 'Wdech 5,5 s, wydech 5,5 s. Równy rytm na co dzień, wspiera regenerację.', phases: [['Wdech', 5.5], ['Wydech', 5.5]] },
  { id: 'pump', name: 'Pobudzenie', sub: 'Przed treningiem', info: 'Szybki wdech 2 s i wydech 2 s. Rozbudza przed treningiem. Przerwij, jeśli zakręci Ci się w głowie.', phases: [['Wdech', 2], ['Wydech', 2]] }
];

export const PROMPTS = [
  'Co dziś zrobiłeś, z czego jesteś zadowolony? Nawet małego.',
  'Jak czuło się Twoje ciało na treningu albo w ciągu dnia?',
  'Co dziś dało Ci najwięcej energii, a co ją zabrało?',
  'Która chwila dzisiaj najbardziej przypominała osobę, którą chcesz być?',
  'Co jutro chcesz zrobić lepiej niż dziś?',
  'Za co możesz dziś podziękować sobie albo komuś innemu?',
  'Co Cię dziś stresowało i co możesz z tym zrobić?',
  'Jak dziś spałeś i jak jadłeś? Co pomogło, a co przeszkodziło?',
  'Jaki mały krok dziś zrobiłeś w stronę swojego celu?',
  'Czego dziś się nauczyłeś o sobie?'
];
export const MOODS: [number, string, string][] = [[1, '😣', 'Ciężko'], [2, '😐', 'Płasko'], [3, '🙂', 'Stabilnie'], [4, '😊', 'Lekko'], [5, '🤩', 'Szczyt']];
