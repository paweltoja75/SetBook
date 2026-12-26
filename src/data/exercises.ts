// Baza ćwiczeń GainForm. Każde ćwiczenie ma partię główną, sprzęt i sposób notowania.
export type Equip =
  | 'sztanga' | 'hantle' | 'kettlebell' | 'maszyna' | 'wyciag' | 'smith'
  | 'drazek' | 'poręcze' | 'masa' | 'gumy' | 'cardio' | 'inne';
export type Muscle =
  | 'klatka' | 'plecy' | 'barki' | 'biceps' | 'triceps' | 'przedramiona' | 'brzuch'
  | 'posladki' | 'czworoglowe' | 'dwuglowe' | 'lydki' | 'kaptury' | 'calosc';
// weight = ciężar × powt. · bodyweight = powt. · weighted_bw = dociążenie (+kg) · assisted = odciążenie (−kg) · time = sekundy · cardio = minuty i km
export type Kind = 'weight' | 'bodyweight' | 'weighted_bw' | 'assisted' | 'time' | 'cardio';

export interface Exercise {
  id: string;
  name: string;
  muscle: Muscle;
  secondary: Muscle[];
  equip: Equip;
  kind: Kind;
  level: 1 | 2 | 3;
  compound: boolean;
  tip?: string;
  custom?: boolean;
}

export const EQUIP_LABEL: Record<Equip, string> = {
  sztanga: 'Sztanga', hantle: 'Hantle', kettlebell: 'Kettlebell', maszyna: 'Maszyna', wyciag: 'Wyciąg / brama',
  smith: 'Suwnica Smitha', drazek: 'Drążek', 'poręcze': 'Poręcze / kółka', masa: 'Masa ciała', gumy: 'Gumy',
  cardio: 'Cardio', inne: 'Inne'
};
export const MUSCLE_LABEL: Record<Muscle, string> = {
  klatka: 'Klatka', plecy: 'Plecy', barki: 'Barki', biceps: 'Biceps', triceps: 'Triceps', przedramiona: 'Przedramiona',
  brzuch: 'Brzuch', posladki: 'Pośladki', czworoglowe: 'Czworogłowe', dwuglowe: 'Dwugłowe uda', lydki: 'Łydki',
  kaptury: 'Kaptury', calosc: 'Całe ciało'
};

type Row = [id: string, name: string, muscle: Muscle, equip: Equip, kind?: Kind, secondary?: Muscle[], level?: 1 | 2 | 3, tip?: string];
const C = true; // złożone (wielostawowe)
const compoundIds = new Set<string>();

function list(rows: Row[], compound = false): Exercise[] {
  return rows.map(([id, name, muscle, equip, kind = 'weight', secondary = [], level = 1, tip]) => {
    if (compound) compoundIds.add(id);
    return { id, name, muscle, equip, kind, secondary, level, compound, tip };
  });
}

export const EXERCISES: Exercise[] = [
  // ---------------- KLATKA ----------------
  ...list([
    ['bench_bb', 'Wyciskanie leżąc (sztanga)', 'klatka', 'sztanga', 'weight', ['triceps', 'barki'], 1, 'Łopatki ściągnięte, stopy w podłodze, sztanga do dolnej części mostka.'],
    ['bench_incline_bb', 'Wyciskanie na skosie dodatnim (sztanga)', 'klatka', 'sztanga', 'weight', ['barki', 'triceps'], 1],
    ['bench_decline_bb', 'Wyciskanie na skosie ujemnym (sztanga)', 'klatka', 'sztanga', 'weight', ['triceps'], 2],
    ['bench_close_bb', 'Wyciskanie wąskim chwytem', 'triceps', 'sztanga', 'weight', ['klatka'], 1],
    ['bench_db', 'Wyciskanie hantli leżąc', 'klatka', 'hantle', 'weight', ['triceps', 'barki'], 1],
    ['bench_incline_db', 'Wyciskanie hantli na skosie dodatnim', 'klatka', 'hantle', 'weight', ['barki', 'triceps'], 1],
    ['bench_decline_db', 'Wyciskanie hantli na skosie ujemnym', 'klatka', 'hantle', 'weight', ['triceps'], 2],
    ['bench_smith', 'Wyciskanie na suwnicy Smitha', 'klatka', 'smith', 'weight', ['triceps'], 1],
    ['bench_incline_smith', 'Wyciskanie na skosie na suwnicy Smitha', 'klatka', 'smith', 'weight', ['barki'], 1],
    ['chest_press_m', 'Wyciskanie na maszynie (chest press)', 'klatka', 'maszyna', 'weight', ['triceps'], 1],
    ['incline_press_m', 'Wyciskanie na skosie na maszynie', 'klatka', 'maszyna', 'weight', ['barki'], 1],
    ['dips_chest', 'Dipy na poręczach (klatka)', 'klatka', 'poręcze', 'bodyweight', ['triceps', 'barki'], 2, 'Tułów pochylony do przodu, łokcie lekko na boki.'],
    ['dips_weighted', 'Dipy z obciążeniem', 'klatka', 'poręcze', 'weighted_bw', ['triceps'], 3, 'Bez pasa: 5 lub 10 kg na gumie przy kolanach albo w plecaku.'],
    ['dips_assisted', 'Dipy na maszynie ze wspomaganiem', 'klatka', 'maszyna', 'assisted', ['triceps'], 1],
    ['pushup', 'Pompki', 'klatka', 'masa', 'bodyweight', ['triceps', 'barki'], 1],
    ['pushup_knee', 'Pompki na kolanach', 'klatka', 'masa', 'bodyweight', ['triceps'], 1],
    ['pushup_incline', 'Pompki z rękami na podwyższeniu', 'klatka', 'masa', 'bodyweight', ['triceps'], 1],
    ['pushup_decline', 'Pompki z nogami na podwyższeniu', 'klatka', 'masa', 'bodyweight', ['barki'], 2],
    ['pushup_wide', 'Pompki szerokie', 'klatka', 'masa', 'bodyweight', [], 1],
    ['pushup_archer', 'Pompki łucznicze (archer)', 'klatka', 'masa', 'bodyweight', ['triceps'], 3],
    ['pushup_clap', 'Pompki z klaśnięciem', 'klatka', 'masa', 'bodyweight', ['triceps'], 2],
    ['pushup_weighted', 'Pompki z obciążeniem', 'klatka', 'masa', 'weighted_bw', ['triceps'], 2],
    ['pushup_rings', 'Pompki na kółkach', 'klatka', 'poręcze', 'bodyweight', ['barki'], 2],
    ['pushup_handles', 'Pompki na uchwytach (podstawka do pompek)', 'klatka', 'masa', 'weighted_bw', ['triceps', 'barki'], 1, 'Uchwyty pozwalają zejść niżej niż podłoga. Ciężar: 5 lub 10 kg (2×5) w plecaku.'],
    ['pushup_handles_decline', 'Pompki na uchwytach z nogami wyżej', 'klatka', 'masa', 'weighted_bw', ['barki', 'triceps'], 2, 'Nogi na krześle lub kanapie: mocniej pracuje górna klatka, jak wyciskanie na skosie.'],
    ['pseudo_planche_pu', 'Pompki pseudo planche', 'klatka', 'masa', 'bodyweight', ['barki'], 3],
  ], C),
  ...list([
    ['fly_db', 'Rozpiętki z hantlami', 'klatka', 'hantle', 'weight', [], 1],
    ['fly_incline_db', 'Rozpiętki na skosie dodatnim', 'klatka', 'hantle', 'weight', [], 1],
    ['pec_deck', 'Butterfly (pec deck)', 'klatka', 'maszyna', 'weight', [], 1],
    ['cable_fly', 'Rozpiętki na bramie (crossover)', 'klatka', 'wyciag', 'weight', [], 1],
    ['cable_fly_low', 'Rozpiętki z dolnych wyciągów', 'klatka', 'wyciag', 'weight', ['barki'], 1],
    ['cable_fly_high', 'Rozpiętki z górnych wyciągów', 'klatka', 'wyciag', 'weight', [], 1],
    ['pullover_db', 'Przenoszenie hantla za głowę (pullover)', 'klatka', 'hantle', 'weight', ['plecy'], 2],
    ['svend_press', 'Wyciskanie talerza przed sobą (Svend press)', 'klatka', 'inne', 'weight', [], 1],
  ]),
  // ---------------- PLECY ----------------
  ...list([
    ['pullup', 'Podciąganie nachwytem', 'plecy', 'drazek', 'bodyweight', ['biceps'], 2, 'Pełny zwis na dole, broda nad drążek, bez bujania.'],
    ['pullup_weighted', 'Podciąganie z obciążeniem', 'plecy', 'drazek', 'weighted_bw', ['biceps'], 3],
    ['pullup_plate_band', 'Podciąganie z talerzami (guma przy kolanach lub plecak)', 'plecy', 'drazek', 'weighted_bw', ['biceps'], 2, 'Bez pasa: talerz 5 kg albo 2×5 = 10 kg zawieszony na gumie przy kolanach albo w plecaku. Wpisz +5 lub +10 kg. Bez bujania.'],
    ['chinup', 'Podciąganie podchwytem', 'plecy', 'drazek', 'bodyweight', ['biceps'], 2],
    ['chinup_weighted', 'Podciąganie podchwytem z obciążeniem', 'plecy', 'drazek', 'weighted_bw', ['biceps'], 3],
    ['pullup_neutral', 'Podciąganie chwytem neutralnym', 'plecy', 'drazek', 'bodyweight', ['biceps'], 2],
    ['pullup_wide', 'Podciąganie szerokim chwytem', 'plecy', 'drazek', 'bodyweight', [], 2],
    ['pullup_assisted', 'Podciąganie na maszynie ze wspomaganiem', 'plecy', 'maszyna', 'assisted', ['biceps'], 1],
    ['pullup_band', 'Podciąganie z gumą', 'plecy', 'gumy', 'bodyweight', ['biceps'], 1],
    ['pullup_negative', 'Podciąganie negatywne', 'plecy', 'drazek', 'bodyweight', ['biceps'], 1],
    ['pullup_archer', 'Podciąganie łucznicze (archer)', 'plecy', 'drazek', 'bodyweight', ['biceps'], 3],
    ['muscle_up', 'Muscle-up', 'plecy', 'drazek', 'bodyweight', ['triceps', 'klatka'], 3],
    ['australian_row', 'Wiosłowanie australijskie (pod drążkiem)', 'plecy', 'drazek', 'bodyweight', ['biceps'], 1],
    ['rings_row', 'Wiosłowanie na kółkach / TRX', 'plecy', 'poręcze', 'bodyweight', ['biceps'], 1],
    ['lat_pulldown', 'Ściąganie drążka wyciągu górnego nachwytem', 'plecy', 'wyciag', 'weight', ['biceps'], 1],
    ['lat_pulldown_close', 'Ściąganie drążka wąskim chwytem', 'plecy', 'wyciag', 'weight', ['biceps'], 1],
    ['lat_pulldown_under', 'Ściąganie drążka podchwytem', 'plecy', 'wyciag', 'weight', ['biceps'], 1],
    ['lat_pulldown_m', 'Ściąganie na maszynie (lat pulldown)', 'plecy', 'maszyna', 'weight', ['biceps'], 1],
    ['row_bb', 'Wiosłowanie sztangą w opadzie', 'plecy', 'sztanga', 'weight', ['biceps', 'dwuglowe'], 2],
    ['row_pendlay', 'Wiosłowanie Pendlay', 'plecy', 'sztanga', 'weight', ['biceps'], 2],
    ['row_tbar', 'Wiosłowanie T-bar', 'plecy', 'sztanga', 'weight', ['biceps'], 1],
    ['row_db', 'Wiosłowanie hantlem jednorącz', 'plecy', 'hantle', 'weight', ['biceps'], 1],
    ['row_db_chest', 'Wiosłowanie hantlami na ławce skośnej', 'plecy', 'hantle', 'weight', ['biceps'], 1],
    ['row_cable', 'Wiosłowanie siedząc na wyciągu', 'plecy', 'wyciag', 'weight', ['biceps'], 1],
    ['row_m', 'Wiosłowanie na maszynie (row)', 'plecy', 'maszyna', 'weight', ['biceps'], 1],
    ['row_m_chest', 'Wiosłowanie z podparciem klatki (maszyna)', 'plecy', 'maszyna', 'weight', ['biceps'], 1],
    ['row_smith', 'Wiosłowanie na suwnicy Smitha', 'plecy', 'smith', 'weight', ['biceps'], 1],
    ['deadlift', 'Martwy ciąg', 'plecy', 'sztanga', 'weight', ['posladki', 'dwuglowe', 'przedramiona'], 2, 'Sztanga blisko nóg, plecy neutralne, wypychaj podłogę.'],
    ['deadlift_sumo', 'Martwy ciąg sumo', 'posladki', 'sztanga', 'weight', ['plecy', 'czworoglowe'], 2],
    ['rack_pull', 'Martwy ciąg z podwyższenia (rack pull)', 'plecy', 'sztanga', 'weight', ['kaptury'], 2],
    ['deadlift_trap', 'Martwy ciąg na sztandze heksagonalnej', 'plecy', 'sztanga', 'weight', ['czworoglowe', 'posladki'], 1],
    ['front_lever_tuck', 'Front lever (skulony)', 'plecy', 'drazek', 'time', ['brzuch'], 3],
    ['front_lever', 'Front lever', 'plecy', 'drazek', 'time', ['brzuch'], 3],
  ], C),
  ...list([
    ['straight_arm_pd', 'Ściąganie prostymi rękami na wyciągu', 'plecy', 'wyciag', 'weight', [], 1],
    ['hyperext', 'Wyprosty tułowia na ławce rzymskiej', 'plecy', 'masa', 'bodyweight', ['posladki', 'dwuglowe'], 1],
    ['hyperext_w', 'Wyprosty tułowia z obciążeniem', 'plecy', 'masa', 'weighted_bw', ['posladki'], 1],
    ['back_ext_m', 'Prostowanie pleców na maszynie', 'plecy', 'maszyna', 'weight', [], 1],
    ['superman', 'Superman (leżąc na brzuchu)', 'plecy', 'masa', 'time', ['posladki'], 1],
    ['dead_hang', 'Zwis na drążku', 'przedramiona', 'drazek', 'time', ['plecy'], 1],
    ['scap_pullup', 'Podciąganie łopatkowe', 'plecy', 'drazek', 'bodyweight', [], 1],
  ]),
  // ---------------- BARKI ----------------
  ...list([
    ['ohp', 'Wyciskanie żołnierskie (OHP)', 'barki', 'sztanga', 'weight', ['triceps'], 2, 'Pośladki napięte, sztanga po linii prostej nad głowę.'],
    ['ohp_seated_bb', 'Wyciskanie sztangi siedząc', 'barki', 'sztanga', 'weight', ['triceps'], 1],
    ['ohp_db', 'Wyciskanie hantli nad głowę', 'barki', 'hantle', 'weight', ['triceps'], 1],
    ['ohp_db_seated', 'Wyciskanie hantli siedząc', 'barki', 'hantle', 'weight', ['triceps'], 1],
    ['arnold_press', 'Wyciskanie Arnolda', 'barki', 'hantle', 'weight', ['triceps'], 2],
    ['shoulder_press_m', 'Wyciskanie na maszynie (shoulder press)', 'barki', 'maszyna', 'weight', ['triceps'], 1],
    ['ohp_smith', 'Wyciskanie nad głowę na suwnicy Smitha', 'barki', 'smith', 'weight', ['triceps'], 1],
    ['push_press', 'Wyciskanie z podrzutem (push press)', 'barki', 'sztanga', 'weight', ['czworoglowe', 'triceps'], 2],
    ['landmine_press', 'Wyciskanie landmine', 'barki', 'sztanga', 'weight', ['klatka'], 1],
    ['pike_pushup', 'Pompki pike (w pozycji V)', 'barki', 'masa', 'bodyweight', ['triceps'], 2],
    ['hspu_wall', 'Pompki w staniu na rękach przy ścianie', 'barki', 'masa', 'bodyweight', ['triceps'], 3],
    ['handstand', 'Stanie na rękach', 'barki', 'masa', 'time', ['brzuch'], 3],
  ], C),
  ...list([
    ['lateral_db', 'Unoszenie hantli bokiem', 'barki', 'hantle', 'weight', [], 1, 'Łokcie lekko ugięte, prowadź łokciami, bez bujania.'],
    ['lateral_cable', 'Unoszenie ramion bokiem na wyciągu', 'barki', 'wyciag', 'weight', [], 1],
    ['lateral_m', 'Unoszenie bokiem na maszynie', 'barki', 'maszyna', 'weight', [], 1],
    ['front_raise_db', 'Unoszenie hantli przodem', 'barki', 'hantle', 'weight', [], 1],
    ['front_raise_plate', 'Unoszenie talerza przodem', 'barki', 'inne', 'weight', [], 1],
    ['rear_delt_db', 'Odwrotne rozpiętki w opadzie (hantle)', 'barki', 'hantle', 'weight', ['plecy'], 1],
    ['reverse_pec_deck', 'Odwrotny butterfly (maszyna)', 'barki', 'maszyna', 'weight', ['plecy'], 1],
    ['face_pull', 'Face pull na wyciągu', 'barki', 'wyciag', 'weight', ['plecy', 'kaptury'], 1],
    ['rear_delt_cable', 'Odwrotne rozpiętki na bramie', 'barki', 'wyciag', 'weight', [], 1],
    ['upright_row', 'Podciąganie sztangi wzdłuż tułowia', 'barki', 'sztanga', 'weight', ['kaptury'], 2],
    ['band_pull_apart', 'Rozciąganie gumy przed sobą (pull-apart)', 'barki', 'gumy', 'bodyweight', ['plecy'], 1],
    ['shrug_bb', 'Szrugsy ze sztangą', 'kaptury', 'sztanga', 'weight', [], 1],
    ['shrug_db', 'Szrugsy z hantlami', 'kaptury', 'hantle', 'weight', [], 1],
    ['shrug_m', 'Szrugsy na maszynie / Smith', 'kaptury', 'smith', 'weight', [], 1],
  ]),
  // ---------------- BICEPS ----------------
  ...list([
    ['curl_bb', 'Uginanie ramion ze sztangą', 'biceps', 'sztanga', 'weight', ['przedramiona'], 1],
    ['curl_ez', 'Uginanie ramion ze sztangą łamaną', 'biceps', 'sztanga', 'weight', [], 1],
    ['curl_db', 'Uginanie ramion z hantlami', 'biceps', 'hantle', 'weight', [], 1],
    ['curl_hammer', 'Uginanie młotkowe', 'biceps', 'hantle', 'weight', ['przedramiona'], 1],
    ['curl_incline', 'Uginanie hantli na ławce skośnej', 'biceps', 'hantle', 'weight', [], 1],
    ['curl_concentration', 'Uginanie w podporze o udo (koncentryczne)', 'biceps', 'hantle', 'weight', [], 1],
    ['curl_preacher', 'Uginanie na modlitewniku', 'biceps', 'sztanga', 'weight', [], 1],
    ['curl_preacher_m', 'Modlitewnik na maszynie', 'biceps', 'maszyna', 'weight', [], 1],
    ['curl_cable', 'Uginanie ramion na wyciągu dolnym', 'biceps', 'wyciag', 'weight', [], 1],
    ['curl_cable_high', 'Uginanie z górnych wyciągów (pozycja kulturysty)', 'biceps', 'wyciag', 'weight', [], 2],
    ['curl_spider', 'Uginanie spider curl', 'biceps', 'hantle', 'weight', [], 2],
    ['curl_band', 'Uginanie z gumą', 'biceps', 'gumy', 'bodyweight', [], 1],
    ['ez_row', 'Wiosłowanie sztangą łamaną w opadzie', 'plecy', 'sztanga', 'weight', ['biceps'], 1, 'Tułów pochylony, sztanga do pępka, łokcie blisko ciała.'],
    ['ez_ohp', 'Wyciskanie sztangi łamanej nad głowę', 'barki', 'sztanga', 'weight', ['triceps'], 1, 'Brzuch i pośladki napięte, bez wyginania pleców.'],
    ['ez_overhead_ext', 'Wyciskanie francuskie sztangą łamaną', 'triceps', 'sztanga', 'weight', [], 1, 'Łokcie wąsko i nieruchomo, ruch tylko w łokciach.'],
    ['ez_rdl', 'Rumuński martwy ciąg sztangą łamaną', 'dwuglowe', 'sztanga', 'weight', ['posladki', 'plecy'], 1, 'Biodra w tył, plecy proste, sztanga blisko nóg. Wolno w dół.'],
    ['band_lateral', 'Unoszenie bokiem z gumą', 'barki', 'gumy', 'bodyweight', [], 1, 'Stań na gumie, unoś ręce bokiem do wysokości barków.'],
    ['band_pushdown', 'Prostowanie ramion z gumą zaczepioną o drążek', 'triceps', 'gumy', 'bodyweight', [], 1],
    ['band_chest_stretch', 'Otwieranie klatki z gumą (rozciąganie)', 'klatka', 'gumy', 'time', ['barki'], 1, 'Guma za plecami lub nad głową, ramiona szeroko, spokojny oddech.'],
  ]),
  // ---------------- TRICEPS ----------------
  ...list([
    ['pushdown_rope', 'Prostowanie ramion na wyciągu (lina)', 'triceps', 'wyciag', 'weight', [], 1],
    ['pushdown_bar', 'Prostowanie ramion na wyciągu (drążek)', 'triceps', 'wyciag', 'weight', [], 1],
    ['overhead_ext_cable', 'Prostowanie ramion nad głową na wyciągu', 'triceps', 'wyciag', 'weight', [], 1],
    ['overhead_ext_db', 'Wyciskanie francuskie hantlem nad głową', 'triceps', 'hantle', 'weight', [], 1],
    ['skullcrusher', 'Wyciskanie francuskie leżąc (sztanga łamana)', 'triceps', 'sztanga', 'weight', [], 2],
    ['skullcrusher_db', 'Wyciskanie francuskie leżąc (hantle)', 'triceps', 'hantle', 'weight', [], 1],
    ['kickback_db', 'Prostowanie ramienia w opadzie (kickback)', 'triceps', 'hantle', 'weight', [], 1],
    ['triceps_m', 'Prostowanie ramion na maszynie', 'triceps', 'maszyna', 'weight', [], 1],
    ['dips_triceps', 'Dipy na poręczach (triceps, tułów pionowo)', 'triceps', 'poręcze', 'bodyweight', ['klatka'], 2],
    ['bench_dips', 'Pompki w podporze tyłem (dipy na ławce)', 'triceps', 'masa', 'bodyweight', [], 1],
    ['pushup_diamond', 'Pompki diamentowe', 'triceps', 'masa', 'bodyweight', ['klatka'], 2],
    ['triceps_ext_bw', 'Prostowanie ramion z masą ciała (na drążku/ławce)', 'triceps', 'drazek', 'bodyweight', [], 2],
  ]),
  // ---------------- PRZEDRAMIONA ----------------
  ...list([
    ['wrist_curl', 'Uginanie nadgarstków', 'przedramiona', 'sztanga', 'weight', [], 1],
    ['reverse_curl', 'Uginanie ramion nachwytem', 'przedramiona', 'sztanga', 'weight', ['biceps'], 1],
    ['wrist_curl_reverse', 'Uginanie nadgarstków nachwytem (hantel)', 'przedramiona', 'hantle', 'weight', [], 1, 'Lekki hantel, dłoń skierowana w dół, przedramię oparte. Wolny ruch.'],
    ['gripper', 'Ściskacz do dłoni', 'przedramiona', 'inne', 'bodyweight', [], 1, 'Powtórzenia na każdą rękę, ręce na zmianę. Ostatnie powtórzenie przytrzymaj 3–5 s.'],
    ['finger_ext_band', 'Rozwieranie palców z gumą', 'przedramiona', 'gumy', 'bodyweight', [], 1, 'Guma na palcach, rozwieraj je powoli. Powtórzenia na każdą rękę.'],
    ['wrist_roller', 'Wałek na nadgarstki (rundy)', 'przedramiona', 'inne', 'bodyweight', [], 1, 'Kij, 1–1,5 m sznurka i lekki ciężar. Nawiń do góry i powoli opuść: to jedna runda. Raz do siebie, raz od siebie.'],
    ['towel_wring', 'Wykręcanie ręcznika', 'przedramiona', 'inne', 'time', [], 1, 'Wykręcaj mocno w obie strony.'],
    ['farmers_walk', 'Spacer farmera', 'przedramiona', 'hantle', 'time', ['kaptury', 'calosc'], 1],
    ['plate_pinch', 'Trzymanie talerzy (pinch grip)', 'przedramiona', 'inne', 'time', [], 1],
  ]),
  // ---------------- NOGI ----------------
  ...list([
    ['squat', 'Przysiad ze sztangą', 'czworoglowe', 'sztanga', 'weight', ['posladki', 'dwuglowe'], 2, 'Kolana za palcami, biodra poniżej kolan, łokcie pod sztangą.'],
    ['squat_front', 'Przysiad przedni', 'czworoglowe', 'sztanga', 'weight', ['posladki', 'brzuch'], 3],
    ['squat_box', 'Przysiad do skrzyni', 'czworoglowe', 'sztanga', 'weight', ['posladki'], 1],
    ['squat_smith', 'Przysiad na suwnicy Smitha', 'czworoglowe', 'smith', 'weight', ['posladki'], 1],
    ['squat_goblet', 'Przysiad goblet', 'czworoglowe', 'kettlebell', 'weight', ['posladki'], 1],
    ['hack_squat', 'Hack przysiad (maszyna)', 'czworoglowe', 'maszyna', 'weight', ['posladki'], 1],
    ['leg_press', 'Wypychanie nogami na suwnicy (leg press)', 'czworoglowe', 'maszyna', 'weight', ['posladki'], 1],
    ['pendulum_squat', 'Przysiad wahadłowy (pendulum)', 'czworoglowe', 'maszyna', 'weight', ['posladki'], 1],
    ['belt_squat', 'Przysiad z pasem (belt squat)', 'czworoglowe', 'maszyna', 'weight', ['posladki'], 1],
    ['lunge_db', 'Wykroki z hantlami', 'czworoglowe', 'hantle', 'weight', ['posladki'], 1],
    ['lunge_walk', 'Wykroki chodzone', 'czworoglowe', 'hantle', 'weight', ['posladki'], 1],
    ['lunge_bb', 'Wykroki ze sztangą', 'czworoglowe', 'sztanga', 'weight', ['posladki'], 2],
    ['bulgarian', 'Przysiad bułgarski', 'czworoglowe', 'hantle', 'weight', ['posladki'], 2],
    ['bulgarian_backpack', 'Przysiad bułgarski z plecakiem', 'czworoglowe', 'masa', 'weighted_bw', ['posladki'], 2, 'Tylna noga na krześle. Ciężar: talerze w plecaku.'],
    ['squat_backpack', 'Przysiad z plecakiem', 'czworoglowe', 'masa', 'weighted_bw', ['posladki'], 1, '5 lub 10 kg (2×5) w plecaku albo talerz trzymany przy klatce. Zejdź biodrami poniżej kolan, wolno w dół.'],
    ['step_up', 'Wejścia na skrzynię z hantlami', 'czworoglowe', 'hantle', 'weight', ['posladki'], 1],
    ['squat_bw', 'Przysiad z masą ciała', 'czworoglowe', 'masa', 'bodyweight', ['posladki'], 1],
    ['jump_squat', 'Przysiad z wyskokiem', 'czworoglowe', 'masa', 'bodyweight', ['lydki'], 1],
    ['pistol', 'Przysiad na jednej nodze (pistol)', 'czworoglowe', 'masa', 'bodyweight', ['posladki'], 3],
    ['shrimp_squat', 'Przysiad krewetkowy (shrimp)', 'czworoglowe', 'masa', 'bodyweight', ['posladki'], 3],
    ['lunge_bw', 'Wykroki bez obciążenia', 'czworoglowe', 'masa', 'bodyweight', ['posladki'], 1],
    ['rdl', 'Rumuński martwy ciąg', 'dwuglowe', 'sztanga', 'weight', ['posladki', 'plecy'], 2, 'Biodra w tył, lekko ugięte kolana, sztanga przy udach.'],
    ['rdl_db', 'Rumuński martwy ciąg z hantlami', 'dwuglowe', 'hantle', 'weight', ['posladki'], 1],
    ['stiff_leg_dl', 'Martwy ciąg na prostych nogach', 'dwuglowe', 'sztanga', 'weight', ['plecy'], 2],
    ['good_morning', 'Dzień dobry (good morning)', 'dwuglowe', 'sztanga', 'weight', ['plecy'], 2],
    ['single_leg_rdl', 'Martwy ciąg na jednej nodze', 'dwuglowe', 'hantle', 'weight', ['posladki'], 2],
    ['hip_thrust', 'Hip thrust ze sztangą', 'posladki', 'sztanga', 'weight', ['dwuglowe'], 1],
    ['hip_thrust_m', 'Hip thrust na maszynie', 'posladki', 'maszyna', 'weight', [], 1],
    ['glute_bridge', 'Mostek biodrowy', 'posladki', 'masa', 'bodyweight', ['dwuglowe'], 1],
    ['kb_swing', 'Swing kettlebell', 'posladki', 'kettlebell', 'weight', ['dwuglowe', 'plecy'], 1],
  ], C),
  ...list([
    ['leg_ext', 'Prostowanie nóg na maszynie', 'czworoglowe', 'maszyna', 'weight', [], 1],
    ['leg_curl_lying', 'Uginanie nóg leżąc', 'dwuglowe', 'maszyna', 'weight', [], 1],
    ['leg_curl_seated', 'Uginanie nóg siedząc', 'dwuglowe', 'maszyna', 'weight', [], 1],
    ['nordic_curl', 'Nordic curl', 'dwuglowe', 'masa', 'bodyweight', [], 3],
    ['adductor_m', 'Przywodzenie nóg na maszynie', 'czworoglowe', 'maszyna', 'weight', [], 1],
    ['abductor_m', 'Odwodzenie nóg na maszynie', 'posladki', 'maszyna', 'weight', [], 1],
    ['glute_kickback_cable', 'Odwodzenie nogi w tył na wyciągu', 'posladki', 'wyciag', 'weight', [], 1],
    ['glute_kickback_m', 'Odwodzenie nogi w tył na maszynie', 'posladki', 'maszyna', 'weight', [], 1],
    ['calf_standing', 'Wspięcia na palce stojąc (maszyna)', 'lydki', 'maszyna', 'weight', [], 1],
    ['calf_seated', 'Wspięcia na palce siedząc', 'lydki', 'maszyna', 'weight', [], 1],
    ['calf_leg_press', 'Wspięcia na palce na suwnicy', 'lydki', 'maszyna', 'weight', [], 1],
    ['calf_smith', 'Wspięcia na palce na suwnicy Smitha', 'lydki', 'smith', 'weight', [], 1],
    ['calf_bw', 'Wspięcia na palce na stopniu', 'lydki', 'masa', 'bodyweight', [], 1],
    ['wall_sit', 'Krzesełko przy ścianie', 'czworoglowe', 'masa', 'time', [], 1],
  ]),
  // ---------------- BRZUCH ----------------
  ...list([
    ['plank', 'Deska (plank)', 'brzuch', 'masa', 'time', [], 1],
    ['side_plank', 'Deska bokiem', 'brzuch', 'masa', 'time', [], 1],
    ['crunch', 'Brzuszki', 'brzuch', 'masa', 'bodyweight', [], 1],
    ['crunch_cable', 'Spięcia brzucha na wyciągu (allahy)', 'brzuch', 'wyciag', 'weight', [], 1],
    ['crunch_m', 'Spięcia brzucha na maszynie', 'brzuch', 'maszyna', 'weight', [], 1],
    ['leg_raise_hang', 'Unoszenie nóg w zwisie', 'brzuch', 'drazek', 'bodyweight', [], 2],
    ['knee_raise_hang', 'Unoszenie kolan w zwisie', 'brzuch', 'drazek', 'bodyweight', [], 1],
    ['toes_to_bar', 'Palce do drążka (toes to bar)', 'brzuch', 'drazek', 'bodyweight', [], 3],
    ['leg_raise_lying', 'Unoszenie nóg leżąc', 'brzuch', 'masa', 'bodyweight', [], 1],
    ['captain_chair', 'Unoszenie nóg na poręczach (krzesło kapitana)', 'brzuch', 'poręcze', 'bodyweight', [], 1],
    ['l_sit', 'L-sit', 'brzuch', 'poręcze', 'time', ['triceps'], 2],
    ['hollow_hold', 'Hollow body hold', 'brzuch', 'masa', 'time', [], 1],
    ['dragon_flag', 'Dragon flag', 'brzuch', 'masa', 'bodyweight', [], 3],
    ['ab_wheel', 'Kółko do brzucha (ab wheel)', 'brzuch', 'inne', 'bodyweight', [], 2],
    ['russian_twist', 'Rosyjskie skręty', 'brzuch', 'masa', 'bodyweight', [], 1],
    ['woodchop', 'Drwal na wyciągu (woodchop)', 'brzuch', 'wyciag', 'weight', [], 1],
    ['pallof', 'Pallof press', 'brzuch', 'wyciag', 'weight', [], 1],
    ['dead_bug', 'Dead bug', 'brzuch', 'masa', 'bodyweight', [], 1],
    ['mountain_climber', 'Wspinaczka (mountain climbers)', 'brzuch', 'masa', 'time', ['calosc'], 1],
    ['v_up', 'Scyzoryki (V-up)', 'brzuch', 'masa', 'bodyweight', [], 2],
  ]),
  // ---------------- CAŁE CIAŁO / OLIMPIJSKIE ----------------
  ...list([
    ['power_clean', 'Zarzut siłowy (power clean)', 'calosc', 'sztanga', 'weight', ['plecy', 'czworoglowe'], 3],
    ['clean_press', 'Zarzut i wyciśnięcie', 'calosc', 'sztanga', 'weight', ['barki'], 3],
    ['snatch_db', 'Rwanie hantla jednorącz', 'calosc', 'hantle', 'weight', ['barki'], 2],
    ['thruster', 'Thruster', 'calosc', 'sztanga', 'weight', ['barki', 'czworoglowe'], 2],
    ['burpee', 'Burpees', 'calosc', 'masa', 'bodyweight', [], 1],
    ['kb_clean_press', 'Zarzut i wyciśnięcie kettlebell', 'calosc', 'kettlebell', 'weight', ['barki'], 2],
    ['turkish_getup', 'Tureckie wstawanie (TGU)', 'calosc', 'kettlebell', 'weight', ['barki', 'brzuch'], 3],
    ['sled_push', 'Pchanie sań', 'calosc', 'inne', 'time', ['czworoglowe'], 1],
    ['battle_ropes', 'Liny treningowe (battle ropes)', 'calosc', 'inne', 'time', ['barki'], 1],
  ], C),
  // ---------------- CARDIO ----------------
  ...list([
    ['run', 'Bieg', 'calosc', 'cardio', 'cardio', [], 1],
    ['treadmill', 'Bieżnia', 'calosc', 'cardio', 'cardio', [], 1],
    ['incline_walk', 'Marsz pod górę na bieżni', 'calosc', 'cardio', 'cardio', ['posladki'], 1],
    ['bike', 'Rower stacjonarny', 'calosc', 'cardio', 'cardio', ['czworoglowe'], 1],
    ['rower_erg', 'Wioślarz (ergometr)', 'calosc', 'cardio', 'cardio', ['plecy'], 1],
    ['elliptical', 'Orbitrek', 'calosc', 'cardio', 'cardio', [], 1],
    ['stairs', 'Schody (stepper)', 'calosc', 'cardio', 'cardio', ['posladki'], 1],
    ['jump_rope', 'Skakanka', 'calosc', 'cardio', 'cardio', ['lydki'], 1],
    ['walk', 'Spacer', 'calosc', 'cardio', 'cardio', [], 1],
    ['swim', 'Pływanie', 'calosc', 'cardio', 'cardio', [], 1],
  ]),
];

for (const ex of EXERCISES) ex.compound = compoundIds.has(ex.id);

const byId = new Map(EXERCISES.map(e => [e.id, e]));
export function builtinExercise(id: string): Exercise | undefined { return byId.get(id); }

// Nazwy ze starej wersji aplikacji → ćwiczenia z bazy (do przeniesienia historii)
export const LEGACY_NAME_MAP: Record<string, string> = {
  'Przysiad': 'squat',
  'Martwy ciąg': 'deadlift',
  'Wyciskanie leżąc': 'bench_bb',
  'Podciąganie / ściąganie drążka nachwytem': 'pullup',
  'OHP': 'ohp',
  'Wiosłowanie / T-bar': 'row_tbar',
  'Biceps': 'curl_db',
  'Triceps': 'pushdown_rope',
  'Wyciskanie hantli na skosie dodatnim': 'bench_incline_db',
  'Dipy / rozpiętki': 'dips_chest',
  'Unoszenie hantli bokiem': 'lateral_db',
  'Pompki': 'pushup'
};

export function normalize(s: string): string {
  return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ł/g, 'l');
}
