// Opis wykonania każdego ćwiczenia z bazy, prostym językiem: pozycja startowa i ruch.
// Jeden wiersz = id|opis. Nowe ćwiczenie w exercises.ts musi mieć tu swój wiersz (pilnuje tego scripts/check-exercises.mjs).
const RAW = `
bench_bb|Połóż się na ławce, chwyć sztangę trochę szerzej niż barki. Opuść ją do dolnej części mostka i wyciśnij do prostych rąk.
bench_incline_bb|Oparcie ławki ustaw na ok. 30°. Opuść sztangę do górnej części klatki i wyciśnij w górę.
bench_decline_bb|Połóż się głową niżej, nogi zablokowane. Opuść sztangę do dolnej części klatki i wyciśnij.
bench_close_bb|Leżąc na ławce, chwyć sztangę na szerokość barków. Opuszczaj ją z łokciami blisko tułowia i wyciśnij.
bench_db|Leżąc na ławce, trzymaj hantle nad klatką. Opuść je po bokach klatki i wyciśnij do góry, zbliżając do siebie.
bench_incline_db|Oparcie ławki na ok. 30°. Opuść hantle do boków górnej części klatki i wyciśnij nad siebie.
bench_decline_db|Leżąc głową niżej, opuść hantle do boków dolnej części klatki i wyciśnij.
bench_smith|Ustaw ławkę tak, żeby sztanga schodziła na środek klatki. Przekręć nadgarstki, by ją odblokować, opuść i wyciśnij.
bench_incline_smith|Ławka pod kątem ok. 30°, sztanga schodzi na górną część klatki. Opuść powoli i wyciśnij.
chest_press_m|Usiądź z plecami przy oparciu, uchwyty na wysokości środka klatki. Wypchnij je przed siebie i wolno wróć.
incline_press_m|Usiądź z plecami przy oparciu, uchwyty na wysokości górnej klatki. Wypchnij je skośnie w górę i wolno wróć.
dips_chest|Podeprzyj się na poręczach na prostych rękach i pochyl tułów w przód. Zejdź, aż barki będą na wysokości łokci, i wypchnij się w górę.
dips_weighted|Zawieś ciężar i podeprzyj się na poręczach. Zejdź, aż barki będą na wysokości łokci, i wypchnij się do prostych rąk.
dips_assisted|Uklęknij na platformie maszyny, która Cię odciąża. Ugnij łokcie, zejdź w dół i wypchnij się. Większy ciężar to większa pomoc.
pushup|Oprzyj się na dłoniach i palcach stóp, ciało w jednej linii. Zejdź klatką tuż nad podłogę i wypchnij się w górę.
pushup_knee|Jak zwykła pompka, ale oparta na kolanach. Tułów i uda w jednej linii. Zejdź klatką nad podłogę i wypchnij się.
pushup_incline|Oprzyj dłonie na ławce, stole lub schodku, stopy na podłodze. Zbliż klatkę do krawędzi i wypchnij się. Im wyżej ręce, tym łatwiej.
pushup_decline|Oprzyj stopy na podwyższeniu, dłonie na podłodze. Zejdź klatką nad podłogę i wypchnij się, biodra trzymaj w linii.
pushup_wide|Ustaw dłonie wyraźnie szerzej niż barki. Zejdź klatką nad podłogę i wypchnij się w górę.
pushup_archer|Ustaw dłonie bardzo szeroko. Zejdź w stronę jednej ręki, a drugą trzymaj prostą. Wróć i zrób drugą stronę.
pushup_clap|Zejdź jak w zwykłej pompce, wypchnij się tak mocno, by oderwać dłonie, i klaśnij. Wyląduj na ugiętych łokciach.
pushup_weighted|Połóż talerz na górnej części pleców lub załóż plecak. Rób zwykłe pompki, ciało w jednej linii.
pushup_rings|Kółka tuż nad podłogą. Oprzyj się na nich, zejdź klatką do poziomu kółek i wypchnij się, nie pozwalając im się rozjechać.
pushup_handles|Oprzyj się na uchwytach zamiast na podłodze. Zejdź klatką poniżej poziomu dłoni i wypchnij się w górę.
pushup_handles_decline|Dłonie na uchwytach, stopy na krześle. Zejdź klatką poniżej poziomu dłoni i wypchnij się w górę.
pseudo_planche_pu|Ustaw dłonie przy pasie, palce skierowane na boki lub w tył, barki wychylone przed dłonie. W tej pozycji rób pompki.
fly_db|Leżąc na ławce, trzymaj hantle nad klatką z lekko ugiętymi łokciami. Rozłóż ręce szeroko na boki i zbliż je z powrotem.
fly_incline_db|Ławka pod kątem ok. 30°. Z lekko ugiętymi łokciami rozłóż hantle na boki i zbliż nad klatką.
pec_deck|Usiądź z plecami przy oparciu, chwyć uchwyty. Zbliż ręce przed klatką, zatrzymaj na chwilę i wolno wróć.
cable_fly|Stań między wyciągami z uchwytami w dłoniach, lekko pochylony. Zbliż dłonie łukiem przed klatką i wolno wróć.
cable_fly_low|Uchwyty wyciągu na dole. Prowadź dłonie łukiem w górę, aż spotkają się na wysokości klatki, i wolno opuść.
cable_fly_high|Uchwyty wyciągu na górze. Prowadź dłonie łukiem w dół, aż spotkają się przy biodrach, i wolno wróć.
pullover_db|Leżąc na ławce, trzymaj hantel oburącz nad klatką. Przenieś go na prawie prostych rękach za głowę i wróć nad klatkę.
svend_press|Stojąc, ściśnij talerz między dłońmi przy klatce. Wypchnij go przed siebie, cały czas ściskając, i przyciągnij.
pullup|Zawiśnij na drążku, dłonie szerzej niż barki, wierzchem do siebie. Ciągnij łokcie w dół, aż broda będzie nad drążkiem, i wolno opuść się do zwisu.
pullup_weighted|Zawieś ciężar na pasie lub załóż plecak. Podciągnij się z pełnego zwisu, aż broda będzie nad drążkiem, i wolno opuść.
pullup_plate_band|Zawieś talerz na gumie przy kolanach albo włóż do plecaka. Podciągnij się brodą nad drążek i wolno opuść.
chinup|Zawiśnij na drążku, dłonie na szerokość barków, wnętrzem do siebie. Podciągnij się brodą nad drążek i wolno opuść.
chinup_weighted|Z ciężarem na pasie lub w plecaku chwyć drążek wnętrzem dłoni do siebie. Podciągnij się brodą nad drążek i wolno opuść.
pullup_neutral|Chwyć równoległe uchwyty, dłonie zwrócone do siebie. Podciągnij się brodą nad uchwyty i wolno opuść.
pullup_wide|Chwyć drążek dużo szerzej niż barki. Podciągnij klatkę w stronę drążka i wolno wróć do zwisu.
pullup_assisted|Uklęknij na platformie maszyny, która Cię odciąża. Podciągnij się brodą nad drążek i wolno opuść. Większy ciężar to większa pomoc.
pullup_band|Zaczep gumę o drążek i włóż w nią stopę lub kolano. Podciągnij się brodą nad drążek i wolno opuść.
pullup_negative|Wskocz lub wejdź z krzesła do pozycji z brodą nad drążkiem. Opuszczaj się przez 3–5 sekund do pełnego zwisu.
pullup_archer|Chwyć drążek szeroko. Podciągnij się do jednej dłoni, drugą rękę prostując, i opuść się. Następnie druga strona.
muscle_up|Ze zwisu podciągnij się wybuchowo, ciągnąc drążek do bioder. Przełóż łokcie nad drążek i wyprostuj ręce, kończąc w podporze.
australian_row|Chwyć niski drążek, ciało wyprostowane, pięty na ziemi. Przyciągnij klatkę do drążka i wolno opuść.
rings_row|Chwyć kółka i odchyl się do tyłu, ciało proste. Przyciągnij klatkę do dłoni i wolno wróć. Im bardziej poziomo, tym trudniej.
lat_pulldown|Usiądź, uda pod wałkiem, chwyć drążek szerzej niż barki. Ściągnij go do górnej części klatki i wolno puść w górę.
lat_pulldown_close|Chwyć drążek lub uchwyt wąsko. Ściągnij go do górnej części klatki, łokcie przy tułowiu, i wolno puść.
lat_pulldown_under|Chwyć drążek wnętrzem dłoni do siebie. Ściągnij go do górnej części klatki i wolno puść w górę.
lat_pulldown_m|Usiądź, zablokuj uda i chwyć uchwyty. Ściągnij je w dół, prowadząc łokcie do boków, i wolno wróć.
row_bb|Pochyl tułów z prostymi plecami, sztanga w wyprostowanych rękach. Przyciągnij ją do brzucha i wolno opuść.
row_pendlay|Tułów prawie równolegle do podłogi, sztanga leży na ziemi. Przyciągnij ją energicznie do klatki i za każdym razem odłóż.
row_tbar|Stań okrakiem nad sztangą, pochyl się z prostymi plecami. Przyciągnij uchwyt do brzucha i wolno opuść.
row_db|Oprzyj kolano i dłoń na ławce, plecy proste. Przyciągnij hantel do biodra, łokieć przy ciele, i wolno opuść.
row_db_chest|Połóż się klatką na skośnej ławce, hantle zwisają. Przyciągnij je do boków, ściągnij łopatki i wolno opuść.
row_cable|Usiądź z ugiętymi kolanami i prostymi plecami. Przyciągnij uchwyt do brzucha, ściągnij łopatki i wolno wróć.
row_m|Usiądź i chwyć uchwyty. Przyciągnij je do tułowia, ściągając łopatki, i wolno wróć.
row_m_chest|Oprzyj klatkę o poduszkę maszyny. Przyciągnij uchwyty do siebie bez odrywania klatki i wolno wróć.
row_smith|Pochyl tułów z prostymi plecami przy suwnicy. Przyciągnij sztangę do brzucha i wolno opuść.
deadlift|Stań ze sztangą nad środkiem stóp, chwyć ją i wyprostuj plecy. Wstań, prowadząc sztangę blisko nóg, i odłóż w ten sam sposób.
deadlift_sumo|Stań bardzo szeroko, palce na zewnątrz, chwyć sztangę między nogami. Wstań, wypychając kolana na boki i trzymając plecy prosto.
rack_pull|Sztanga leży na podpórkach w okolicy kolan. Z prostymi plecami wstań do pełnego wyprostu i odłóż.
deadlift_trap|Stań w środku sztangi, chwyć uchwyty po bokach. Z prostymi plecami wstań, odpychając podłogę, i odłóż.
front_lever_tuck|W zwisie przyciągnij kolana do klatki i unieś biodra, aż plecy będą równolegle do ziemi. Trzymaj na prostych rękach.
front_lever|W zwisie unieś całe proste ciało przodem do góry, aż będzie równolegle do ziemi. Trzymaj na prostych rękach.
straight_arm_pd|Stań przodem do górnego wyciągu, ręce prawie proste. Ściągnij drążek łukiem do ud i wolno wróć.
hyperext|Oprzyj biodra o ławkę rzymską, stopy zablokowane. Opuść tułów z prostymi plecami i unieś do linii z nogami.
hyperext_w|Jak wyprosty na ławce rzymskiej, ale z talerzem przy klatce. Opuść tułów i unieś do linii z nogami, bez przeginania.
back_ext_m|Usiądź z plecami przy wałku. Odchyl tułów do tyłu, pracując dolną częścią pleców, i wolno wróć.
superman|Połóż się na brzuchu, ręce wyciągnięte przed siebie. Unieś jednocześnie ręce, klatkę i nogi, i trzymaj.
dead_hang|Chwyć drążek i zawiśnij na prostych rękach. Oddychaj spokojnie i trzymaj, dopóki chwyt pozwala.
scap_pullup|Zawiśnij na prostych rękach. Bez zginania łokci ściągnij łopatki w dół, unosząc się o kilka centymetrów, i wróć.
ohp|Stań ze sztangą na wysokości obojczyków. Wyciśnij ją prosto nad głowę, napinając brzuch i pośladki, i opuść.
ohp_seated_bb|Usiądź z plecami przy oparciu, sztanga przy górnej klatce. Wyciśnij nad głowę i wolno opuść.
ohp_db|Stojąc, trzymaj hantle przy barkach. Wyciśnij je nad głowę do prostych rąk i wolno opuść.
ohp_db_seated|Usiądź z plecami przy oparciu, hantle przy barkach. Wyciśnij je nad głowę i wolno opuść.
arnold_press|Trzymaj hantle przed barkami, dłonie zwrócone do siebie. Wyciskając, obracaj dłonie na zewnątrz. Wróć tą samą drogą.
shoulder_press_m|Usiądź z plecami przy oparciu, uchwyty na wysokości barków. Wypchnij je w górę i wolno opuść.
ohp_smith|Usiądź pod sztangą suwnicy, tak by szła tuż przed twarzą. Wyciśnij nad głowę i wolno opuść.
push_press|Sztanga na barkach. Lekko ugnij kolana i dynamicznie się wyprostuj, pomagając nogami wypchnąć sztangę nad głowę.
landmine_press|Koniec sztangi jest zaczepiony przy ziemi, drugi trzymaj przy barku. Wypchnij go w górę i przed siebie, i wolno wróć.
pike_pushup|Oprzyj dłonie i stopy na podłodze, biodra wysoko, ciało jak odwrócone V. Zbliż czubek głowy do podłogi i wypchnij się.
hspu_wall|Stań na rękach przy ścianie. Ugnij łokcie, zbliż głowę do podłogi i wypchnij się do prostych rąk.
handstand|Stań na rękach bez podparcia. Łokcie proste, barki wypchnięte w górę, ciało w jednej linii. Równowagę łap palcami dłoni.
lateral_db|Stojąc, trzymaj hantle przy udach, łokcie lekko ugięte. Unieś ręce bokiem do wysokości barków i wolno opuść.
lateral_cable|Stań bokiem do dolnego wyciągu, uchwyt w dalszej ręce. Unieś rękę bokiem do wysokości barku i wolno opuść.
lateral_m|Usiądź, ramiona przy poduszkach maszyny. Unieś łokcie na boki do wysokości barków i wolno opuść.
front_raise_db|Stojąc, unieś hantel przed siebie na prawie prostej ręce do wysokości barku i wolno opuść.
front_raise_plate|Chwyć talerz oburącz. Unieś go przed siebie do wysokości oczu i wolno opuść.
rear_delt_db|Pochyl tułów z prostymi plecami, hantle pod klatką. Rozłóż ręce na boki, prowadząc łokcie w górę, i wolno opuść.
reverse_pec_deck|Usiądź przodem do oparcia maszyny. Odwiedź proste ręce do tyłu, ściągając łopatki, i wolno wróć.
face_pull|Linę ustaw na wysokości twarzy. Przyciągnij jej końce do uszu, łokcie wysoko i szeroko, i wolno wróć.
rear_delt_cable|Chwyć uchwyty górnych wyciągów na krzyż. Rozciągnij ręce na boki i do tyłu, i wolno wróć.
upright_row|Stojąc, trzymaj sztangę przed udami. Unieś ją wzdłuż tułowia do dolnej części klatki, łokcie wyżej niż dłonie.
band_pull_apart|Trzymaj gumę przed sobą na prostych rękach. Rozciągnij ją na boki, aż dotknie klatki, i wolno wróć.
shrug_bb|Stojąc ze sztangą w prostych rękach, unieś barki w stronę uszu. Zatrzymaj na chwilę i opuść.
shrug_db|Stojąc z hantlami po bokach, unieś barki w stronę uszu. Zatrzymaj na chwilę i opuść.
shrug_m|Chwyć sztangę suwnicy lub uchwyty maszyny. Unieś barki w stronę uszu na prostych rękach i opuść.
curl_bb|Stojąc, trzymaj sztangę wnętrzem dłoni w górę. Zegnij łokcie, unosząc ją do barków, bez bujania, i wolno opuść.
curl_ez|Chwyć łamaną sztangę na skośnych odcinkach. Zegnij łokcie, unosząc ją do barków, i wolno opuść.
curl_db|Stojąc z hantlami, łokcie przy tułowiu. Unieś hantle do barków, dłonie wnętrzem w górę, i wolno opuść.
curl_hammer|Trzymaj hantle jak młotek, dłonie zwrócone do siebie. Unieś je do barków bez obracania i wolno opuść.
curl_incline|Usiądź na skośnej ławce, ręce zwisają za tułowiem. Unieś hantle, nie ruszając łokciami, i wolno opuść.
curl_concentration|Usiądź i oprzyj łokieć o wewnętrzną stronę uda. Unieś hantel do barku i wolno opuść.
curl_preacher|Oprzyj ramiona na modlitewniku. Zegnij łokcie, unosząc sztangę, i wolno opuść prawie do wyprostu.
curl_preacher_m|Oprzyj ramiona na poduszce maszyny. Przyciągnij uchwyty do barków i wolno wróć.
curl_cable|Stań przodem do dolnego wyciągu. Zegnij łokcie, przyciągając drążek do barków, i wolno opuść.
curl_cable_high|Stań między górnymi wyciągami, ręce rozłożone na boki. Zegnij łokcie, przyciągając uchwyty do głowy, i wolno wróć.
curl_spider|Połóż się klatką na skośnej ławce, ręce zwisają przed nią. Unieś hantle, nie ruszając łokciami, i wolno opuść.
curl_band|Stań na gumie i chwyć jej końce. Zegnij łokcie, unosząc dłonie do barków, i wolno opuść.
ez_row|Pochyl tułów z prostymi plecami. Przyciągnij łamaną sztangę do pępka, łokcie blisko ciała, i wolno opuść.
ez_ohp|Trzymaj łamaną sztangę przy obojczykach. Wyciśnij ją nad głowę do prostych rąk i wolno opuść.
ez_overhead_ext|Trzymaj łamaną sztangę nad głową. Ugnij tylko łokcie, opuszczając ją za głowę, i wyprostuj ręce.
ez_rdl|Stojąc z łamaną sztangą przed udami, cofaj biodra i pochylaj proste plecy, aż poczujesz tył ud. Wróć do pionu.
band_lateral|Stań na gumie, końce w dłoniach. Unieś ręce bokiem do wysokości barków i wolno opuść.
band_pushdown|Zaczep gumę o drążek nad głową. Trzymaj łokcie przy tułowiu, wyprostuj ręce w dół i wolno wróć.
band_chest_stretch|Trzymaj gumę szeroko za plecami lub nad głową. Otwórz klatkę, cofnij ręce i oddychaj spokojnie.
pushdown_rope|Stań przodem do górnego wyciągu, łokcie przy tułowiu. Wyprostuj ręce w dół, na końcu rozchyl linę, i wolno wróć.
pushdown_bar|Stań przodem do górnego wyciągu, łokcie przy tułowiu. Wypchnij drążek w dół do prostych rąk i wolno wróć.
overhead_ext_cable|Stań tyłem do wyciągu, lina za głową. Wyprostuj ręce w górę i w przód, łokcie nieruchomo, i wolno wróć.
overhead_ext_db|Trzymaj hantel oburącz nad głową. Ugnij łokcie, opuszczając go za głowę, i wyprostuj ręce.
skullcrusher|Leżąc na ławce, trzymaj łamaną sztangę nad sobą. Ugnij tylko łokcie, opuszczając ją do czoła, i wyprostuj ręce.
skullcrusher_db|Leżąc na ławce, trzymaj hantle nad sobą. Ugnij tylko łokcie, opuszczając je obok głowy, i wyprostuj ręce.
kickback_db|Pochyl tułów, ramię trzymaj wzdłuż ciała. Wyprostuj łokieć, prowadząc hantel w tył, i wolno wróć.
triceps_m|Usiądź, łokcie na poduszce. Wypchnij uchwyty do wyprostu rąk i wolno wróć.
dips_triceps|Podeprzyj się na poręczach, tułów pionowo, łokcie blisko ciała. Zejdź, aż łokcie zegną się do kąta prostego, i wypchnij się.
bench_dips|Oprzyj dłonie za sobą na krawędzi ławki, nogi przed sobą. Ugnij łokcie, opuść biodra i wypchnij się w górę.
pushup_diamond|Złącz dłonie pod klatką, kciuki i palce wskazujące tworzą romb. Zejdź klatką do dłoni i wypchnij się.
triceps_ext_bw|Oprzyj dłonie na niskim drążku lub ławce, ciało proste. Ugnij łokcie, zbliżając głowę do dłoni, i wyprostuj ręce.
wrist_curl|Oprzyj przedramiona na udach, dłonie wnętrzem w górę. Opuść sztangę samymi nadgarstkami i unieś.
reverse_curl|Chwyć sztangę wierzchem dłoni w górę. Zegnij łokcie, unosząc ją do barków, i wolno opuść.
wrist_curl_reverse|Oprzyj przedramię na udzie, dłoń wierzchem w górę. Unieś hantel samym nadgarstkiem i wolno opuść.
gripper|Trzymaj ściskacz w dłoni. Ściśnij go do końca i wolno puść. Potem druga ręka.
finger_ext_band|Załóż gumkę na złączone palce. Rozwieraj palce powoli na boki i wracaj z kontrolą.
wrist_roller|Trzymaj wałek przed sobą. Kręć nadgarstkami, nawijając sznurek z ciężarem, a potem wolno go odwiń.
towel_wring|Chwyć ręcznik oburącz i skręcaj go tak, jakbyś wyciskał wodę. Zmieniaj kierunek.
farmers_walk|Weź ciężkie hantle w obie ręce. Idź prosto małymi krokami, barki w dół, brzuch napięty.
plate_pinch|Ściśnij talerz samymi palcami i kciukiem, bez podtrzymywania od spodu. Trzymaj przy boku.
squat|Oprzyj sztangę na górze pleców, stopy na szerokość barków. Zejdź biodrami poniżej kolan z prostymi plecami i wstań.
squat_front|Oprzyj sztangę na przodzie barków, łokcie wysoko. Zejdź głęboko z pionowym tułowiem i wstań.
squat_box|Ze sztangą na plecach cofaj biodra, aż lekko usiądziesz na skrzyni. Bez rozluźniania wstań.
squat_smith|Stań pod sztangą suwnicy, stopy lekko z przodu. Zejdź do kąta prostego w kolanach lub niżej i wstań.
squat_goblet|Trzymaj kettlebell oburącz przy klatce. Zejdź głęboko, łokcie między kolanami, i wstań.
hack_squat|Oprzyj plecy i barki o maszynę, stopy na platformie. Zejdź głęboko, kolana w linii stóp, i wypchnij się.
leg_press|Usiądź z plecami przy oparciu, stopy na platformie. Opuść ją do siebie bez odrywania bioder i wypchnij, nie blokując kolan.
pendulum_squat|Oprzyj barki o poduszki maszyny. Zejdź głęboko po łuku, który prowadzi maszyna, i wypchnij się.
belt_squat|Zapnij pas z ciężarem na biodrach. Zrób głęboki przysiad z wyprostowanym tułowiem i wstań.
lunge_db|Z hantlami po bokach zrób krok w przód. Zejdź, aż tylne kolano prawie dotknie ziemi, i odepchnij się z powrotem.
lunge_walk|Z hantlami rób długie kroki do przodu. W każdym zejdź tylnym kolanem tuż nad ziemię i przejdź do następnego.
lunge_bb|Ze sztangą na plecach zrób krok w przód. Zejdź tylnym kolanem tuż nad ziemię i wróć.
bulgarian|Oprzyj tylną stopę na ławce, hantle po bokach. Zejdź na przedniej nodze, aż udo będzie równolegle do ziemi, i wstań.
bulgarian_backpack|Oprzyj tylną stopę na krześle, plecak z ciężarem na plecach. Zejdź na przedniej nodze i wstań.
squat_backpack|Załóż plecak z ciężarem. Zejdź biodrami poniżej kolan z prostymi plecami i wstań.
step_up|Z hantlami po bokach postaw całą stopę na skrzyni. Wejdź, pracując tą nogą, i wolno zejdź.
squat_bw|Stopy na szerokość barków, ręce przed sobą. Cofnij biodra i zejdź jak na niskie krzesło, pięty na ziemi, i wstań.
jump_squat|Zejdź do przysiadu i wyskocz jak najwyżej. Wyląduj miękko na ugiętych nogach i od razu zejdź do kolejnego.
pistol|Stań na jednej nodze, drugą wyprostuj przed sobą. Zejdź do pełnego przysiadu i wstań, pięta cały czas na ziemi.
shrimp_squat|Stań na jednej nodze, stopę drugiej trzymaj ręką za sobą. Zejdź, aż tylne kolano dotknie ziemi, i wstań.
lunge_bw|Zrób długi krok w przód. Zejdź, aż tylne kolano będzie tuż nad ziemią, i odepchnij się z powrotem. Nogi na zmianę.
rdl|Stojąc ze sztangą przy udach, cofaj biodra i pochylaj proste plecy. Gdy poczujesz tył ud, wróć do pionu.
rdl_db|Z hantlami przed udami cofaj biodra i pochylaj proste plecy. Gdy poczujesz tył ud, wróć do pionu.
stiff_leg_dl|Na prawie prostych nogach pochyl się z prostymi plecami, opuszczając sztangę w stronę ziemi. Wróć do pionu.
good_morning|Ze sztangą na plecach cofnij biodra i pochyl proste plecy prawie do poziomu. Wróć, prostując biodra.
single_leg_rdl|Stań na jednej nodze z hantlem. Pochyl proste plecy, unosząc drugą nogę w tył, i wróć do pionu.
hip_thrust|Oprzyj łopatki o ławkę, sztanga na biodrach. Unieś biodra do linii z tułowiem, ściśnij pośladki i opuść.
hip_thrust_m|Oprzyj plecy o poduszkę, pas lub wałek na biodrach. Wypchnij biodra w górę, ściśnij pośladki i opuść.
glute_bridge|Połóż się na plecach, kolana ugięte, stopy na podłodze. Unieś biodra, ściśnij pośladki na górze i wolno opuść.
kb_swing|Pochyl się z prostymi plecami i zamachnij kettlebell między nogami. Wyprostuj energicznie biodra, a ciężar sam poleci do wysokości klatki.
leg_ext|Usiądź, wałek na dole goleni. Wyprostuj kolana, zatrzymaj na chwilę i wolno opuść.
leg_curl_lying|Połóż się na brzuchu, wałek nad piętami. Przyciągnij pięty do pośladków i wolno wróć.
leg_curl_seated|Usiądź, wałek za łydkami. Zegnij kolana, ciągnąc pięty pod siebie, i wolno wróć.
nordic_curl|Uklęknij z zablokowanymi stopami. Opuszczaj proste ciało do przodu jak najwolniej, podeprzyj się rękami i wróć.
adductor_m|Usiądź z nogami rozstawionymi na poduszkach. Złącz kolana i wolno wróć.
abductor_m|Usiądź z nogami złączonymi, poduszki po zewnętrznej stronie. Rozsuń kolana na boki i wolno wróć.
glute_kickback_cable|Zaczep linkę do kostki, stań przodem do wyciągu. Odwiedź nogę w tył, ściśnij pośladek i wolno wróć.
glute_kickback_m|Oprzyj stopę na platformie maszyny. Wypchnij nogę w tył, ściśnij pośladek i wolno wróć.
calf_standing|Stań palcami na podeście, barki pod poduszkami. Opuść pięty nisko i wspnij się wysoko na palce.
calf_seated|Usiądź, poduszka na kolanach, palce na podeście. Opuść pięty i unieś je jak najwyżej.
calf_leg_press|Oprzyj na platformie suwnicy same przodostopia, nogi prawie proste. Wypchnij ją palcami i wolno wróć.
calf_smith|Ze sztangą suwnicy na plecach stań palcami na podeście. Opuść pięty i wspnij się wysoko.
calf_bw|Stań palcami na krawędzi stopnia. Opuść pięty poniżej stopnia i wspnij się jak najwyżej.
wall_sit|Oprzyj plecy o ścianę i zjedź, aż uda będą równolegle do ziemi. Trzymaj bez podpierania się rękami.
plank|Oprzyj się na przedramionach i palcach stóp. Trzymaj ciało w jednej linii, brzuch i pośladki napięte, biodra nie opadają.
side_plank|Połóż się na boku i podeprzyj na przedramieniu. Unieś biodra, aż ciało będzie w jednej linii, i trzymaj. Potem druga strona.
crunch|Połóż się na plecach, kolana ugięte. Unieś głowę i łopatki, napinając brzuch, i wolno opuść. Nie ciągnij za kark.
crunch_cable|Uklęknij pod górnym wyciągiem, lina przy głowie. Zwiń tułów w dół, zbliżając łokcie do ud, i wolno wróć.
crunch_m|Usiądź w maszynie i chwyć uchwyty. Zwiń tułów w przód, napinając brzuch, i wolno wróć.
leg_raise_hang|Zawiśnij na drążku. Unieś proste nogi co najmniej do poziomu i wolno opuść, bez bujania.
knee_raise_hang|Zawiśnij na drążku. Przyciągnij kolana do klatki i wolno opuść, bez bujania.
toes_to_bar|Zawiśnij na drążku. Unieś proste nogi, aż palce stóp dotkną drążka, i wolno opuść.
leg_raise_lying|Połóż się na plecach, dłonie pod pośladkami. Unieś proste nogi do pionu i wolno opuść tuż nad podłogę.
captain_chair|Oprzyj przedramiona na poręczach, plecy przy oparciu. Unieś kolana lub proste nogi i wolno opuść.
l_sit|Podeprzyj się na prostych rękach. Unieś wyprostowane nogi przed siebie, równolegle do ziemi, i trzymaj.
hollow_hold|Połóż się na plecach, dociśnij lędźwie do podłogi. Unieś proste nogi, głowę i łopatki kilkanaście centymetrów i trzymaj.
dragon_flag|Połóż się na ławce i chwyć ją za głową. Unieś proste ciało oparte na barkach i opuszczaj je w jednej linii.
ab_wheel|Uklęknij i trzymaj kółko przed sobą. Wyjedź do przodu, nie wyginając lędźwi, i wróć, napinając brzuch.
russian_twist|Usiądź z ugiętymi nogami i odchyl tułów. Skręcaj go na przemian w lewo i w prawo, dotykając dłońmi podłogi.
woodchop|Stań bokiem do górnego wyciągu. Ściągnij uchwyt po skosie do przeciwnego kolana, skręcając tułów, i wolno wróć.
pallof|Stań bokiem do wyciągu, uchwyt przy klatce. Wyprostuj ręce przed siebie i nie daj się skręcić. Wróć do klatki.
dead_bug|Połóż się na plecach, ręce w górze, kolana nad biodrami. Opuszczaj przeciwną rękę i nogę, lędźwie przy podłodze. Strony na zmianę.
mountain_climber|Ustaw się w podporze jak do pompki. Szybko przyciągaj kolana na zmianę do klatki, biodra trzymaj nisko.
v_up|Połóż się na plecach z wyciągniętymi rękami. Unieś jednocześnie proste nogi i tułów, dotknij stóp i wolno opuść.
power_clean|Podnieś sztangę z ziemi, mocno wyprostuj biodra i wciągnij ją na barki. Złap w płytkim przysiadzie z łokciami w przód.
clean_press|Zarzuć sztangę z ziemi na barki, a potem wyciśnij ją nad głowę. Odłóż przez barki na ziemię.
snatch_db|Hantel leży między stopami. Wyprostuj biodra i jednym ruchem przenieś go nad głowę na prostą rękę. Ręce na zmianę.
thruster|Ze sztangą na barkach zrób pełny przysiad. Wstając, wykorzystaj rozpęd i wyciśnij sztangę nad głowę.
burpee|Z pozycji stojącej kucnij i oprzyj dłonie na podłodze. Wyrzuć nogi w tył do podporu, zrób pompkę, przyciągnij nogi i wyskocz z rękami w górze.
kb_clean_press|Zamachem przenieś kettlebell na bark, łokieć przy ciele. Wyciśnij nad głowę i opuść tą samą drogą.
turkish_getup|Leżąc, trzymaj kettlebell nad sobą na prostej ręce. Wstań krok po kroku, przez łokieć, dłoń i klęk, i tak samo wróć.
sled_push|Oprzyj ręce na saniach i pochyl tułów. Pchaj je krótkimi, mocnymi krokami.
battle_ropes|Stań w lekkim przysiadzie z końcami lin w dłoniach. Machaj rękami na zmianę lub razem, tworząc fale.
run|Biegnij w tempie, w którym możesz mówić krótkimi zdaniami. Krok krótki, barki luźne.
treadmill|Ustaw tempo i nachylenie. Idź lub biegnij bez trzymania się poręczy.
incline_walk|Ustaw duże nachylenie i spokojne tempo. Maszeruj wyprostowany, bez trzymania się poręczy.
bike|Ustaw siodełko tak, by noga na dole była prawie prosta. Pedałuj równym tempem.
rower_erg|Odepchnij się nogami, potem odchyl tułów, a na końcu przyciągnij uchwyt do brzucha. Wracaj w odwrotnej kolejności.
elliptical|Stań na pedałach i poruszaj nogami i rękami w płynnym, równym rytmie.
stairs|Wchodź po stopniach całą stopą, tułów prosto. Nie opieraj się na poręczach.
jump_rope|Skacz nisko na palcach, łokcie przy ciele. Linką kręć samymi nadgarstkami.
walk|Idź żwawym krokiem, wyprostowany, z luźno pracującymi rękami.
swim|Płyń dowolnym stylem w równym tempie. Oddychaj regularnie i rób przerwy przy ścianie.
muscle_up_band|Zaczep gumę o drążek i włóż w nią stopę. Podciągnij się wybuchowo do bioder, przełóż łokcie nad drążek i wyprostuj ręce.
muscle_up_jump|Stań pod niskim drążkiem. Wyskocz, pomagając sobie podciągnięciem, przełóż łokcie nad drążek i wyprostuj ręce. Zejdź wolno.
muscle_up_negative|Zacznij w podporze nad drążkiem. Wolno opuść klatkę do drążka, przejdź łokciami pod niego i zejdź do zwisu.
muscle_up_transition|Stań przy drążku na wysokości klatki, stopy na ziemi. Podciągnij się i przełóż łokcie nad drążek, pomagając nogami. Wróć.
muscle_up_kip|Rozbujaj ciało w zwisie. Z zamachu nóg podciągnij się do bioder, przełóż łokcie nad drążek i wyprostuj ręce.
muscle_up_strict|Z nieruchomego zwisu powoli podciągnij się wysoko, przełóż łokcie nad drążek i wyprostuj ręce. Bez machania nogami.
muscle_up_rings|Chwyć kółka z nadgarstkami nad nimi. Podciągnij się do klatki, przesuń barki przed kółka i wyprostuj ręce w podporze.
pullup_explosive|Z pełnego zwisu podciągnij się najszybciej, jak potrafisz, tak by drążek był przy klatce lub niżej. Wolno opuść.
pullup_chest_bar|Podciągnij się tak wysoko, żeby klatka dotknęła drążka. Łokcie prowadź w dół i w tył, i wolno opuść.
pullup_clap|Podciągnij się wybuchowo, na górze puść drążek, klaśnij i złap go ponownie na ugiętych rękach.
pullup_close|Chwyć drążek z dłońmi blisko siebie. Podciągnij się brodą nad drążek i wolno opuść.
pullup_commando|Stań bokiem do drążka i chwyć go jedną dłonią za drugą. Podciągnij się, prowadząc głowę raz z lewej, raz z prawej strony.
pullup_lsit|W zwisie unieś proste nogi do poziomu. Utrzymując je, podciągnij się brodą nad drążek i wolno opuść.
pullup_typewriter|Podciągnij się szerokim chwytem i zostań na górze. Przesuń ciało od jednej dłoni do drugiej i wróć.
pullup_towel|Przewieś ręcznik przez drążek i chwyć jego końce. Podciągnij się i wolno opuść.
pullup_mixed|Jedna dłoń wierzchem do siebie, druga wnętrzem. Podciągnij się brodą nad drążek, nie skręcając tułowia.
pullup_behind_neck|Chwyć drążek szeroko i lekko pochyl głowę. Podciągnij się, aż kark zbliży się do drążka, i wolno opuść.
pullup_sternum|Podciągając się, mocno odchyl tułów w tył. Dotknij drążka dolną częścią klatki i wolno opuść.
pullup_rings|Zawiśnij na kółkach. Podciągnij się, pozwalając dłoniom naturalnie się obrócić, i wolno opuść.
pullup_one_arm_assisted|Jedną ręką chwyć drążek, drugą przytrzymaj gumę lub ręcznik. Podciągnij się, pomagając jak najmniej.
pullup_one_arm_negative|Wejdź na górę oburącz, potem puść jedną rękę. Opuszczaj się na drugiej jak najwolniej.
pullup_one_arm|Zawiśnij na jednej ręce, wierzch dłoni do siebie. Podciągnij się brodą nad drążek i wolno opuść.
chinup_one_arm|Zawiśnij na jednej ręce, wnętrze dłoni do siebie. Podciągnij się brodą nad drążek i wolno opuść.
chinup_close|Chwyć drążek wąsko, wnętrzem dłoni do siebie. Podciągnij się, myśląc o zginaniu łokci, i wolno opuść.
australian_row_under|Chwyć niski drążek wnętrzem dłoni do siebie, pięty na ziemi. Przyciągnij klatkę do drążka i wolno opuść.
australian_row_elevated|Pod niskim drążkiem oprzyj pięty na ławce. Przyciągnij klatkę do drążka, ciało proste, i wolno opuść.
australian_row_archer|Pod niskim drążkiem chwyć szeroko. Przyciągnij się do jednej dłoni, drugą rękę prostując. Strony na zmianę.
australian_row_one_arm|Pod niskim drążkiem chwyć go jedną ręką, stopy szeroko. Przyciągnij klatkę bez skręcania tułowia i wolno opuść.
bar_pullover|Podciągnij się i jednocześnie unieś nogi nad drążek. Zawiń biodra na drążek i zakończ w podporze.
rope_climb|Chwyć linę wysoko i zaciśnij na niej stopy. Prostuj nogi, przekładaj ręce wyżej i tak wchodź. Schodź powoli.
rope_climb_legless|Wchodź po linie samymi rękami, przekładając je na zmianę. Schodź powoli, nie zjeżdżaj.
front_lever_adv_tuck|Jak skulony front lever, ale plecy proste, a uda pod kątem prostym do tułowia. Trzymaj na prostych rękach.
front_lever_one_leg|Utrzymaj ciało poziomo w zwisie, jedną nogę wyprostuj, drugą trzymaj przy klatce. Potem zmiana.
front_lever_straddle|Utrzymaj proste ciało poziomo w zwisie z nogami szeroko rozstawionymi. Ręce proste.
front_lever_raise|Z pionowego zwisu unieś proste ciało na prostych rękach do poziomu i wolno opuść.
front_lever_negative|Zacznij głową w dół, z biodrami nad drążkiem. Opuszczaj proste ciało przez poziom jak najwolniej.
front_lever_row_tuck|W skulonym front leverze zegnij łokcie i przyciągnij biodra do drążka. Wyprostuj ręce, nie tracąc poziomu.
front_lever_row|W pełnym front leverze przyciągnij ciało do drążka, cały czas poziomo, i wolno wyprostuj ręce.
ice_cream_maker|Zacznij podciągnięty, z brodą nad drążkiem. Prostując ręce, przejdź do front levera i wróć.
back_lever_tuck|Przewróć się w zwisie tyłem, twarzą do ziemi, kolana przy klatce. Ustaw plecy poziomo i trzymaj.
back_lever_straddle|W zwisie tyłem, twarzą do ziemi, utrzymaj ciało poziomo z nogami szeroko rozstawionymi.
back_lever|W zwisie tyłem, twarzą do ziemi, utrzymaj całe proste ciało równolegle do ziemi. Ręce proste.
back_lever_pull|Z back levera unieś proste ciało z powrotem do zwisu głową w dół i wolno opuść.
skin_the_cat|W zwisie unieś nogi i przełóż je między rękami do tyłu. Opuść się do rozciągnięcia barków i wróć tą samą drogą.
human_flag_tuck|Chwyć słupek dolną ręką z prostym łokciem i górną nad głową. Oderwij nogi i trzymaj ciało bokiem, kolana przy klatce.
human_flag_straddle|Chwyć słupek jak do flagi i utrzymaj ciało bokiem, poziomo, z nogami szeroko rozstawionymi.
human_flag|Chwyć słupek dwiema rękami jedna nad drugą. Utrzymaj całe proste ciało bokiem, równolegle do ziemi.
iron_cross|W podporze na kółkach powoli rozłóż proste ręce na boki do wysokości barków i trzymaj. Ćwiczenie dla bardzo zaawansowanych.
bar_360|Z mocnego zamachu puść drążek, obróć się o pełny obrót i złap go ponownie. Tylko nad miękkim podłożem.
german_hang|Przewróć się w zwisie do tyłu i opuść nogi za siebie. Wisisz tyłem z rozciągniętymi barkami. Oddychaj spokojnie.
active_hang|Zawiśnij na prostych rękach i ściągnij barki w dół, z dala od uszu. Trzymaj to napięcie.
dead_hang_one_arm|Zawiśnij na jednej ręce, bark lekko napięty. Trzymaj, potem zmień rękę.
dead_hang_towel|Przewieś ręcznik przez drążek i zawiśnij, trzymając jego końce.
dead_hang_false_grip|Ułóż nadgarstek nad kółkiem lub drążkiem i zawiśnij, nie tracąc tej pozycji.
pullup_top_hold|Wejdź do pozycji z brodą nad drążkiem i trzymaj ją jak najdłużej.
curl_bw_bar|Chwyć niski drążek wnętrzem dłoni do siebie i odchyl się. Zegnij tylko łokcie, zbliżając czoło do dłoni, i wolno wróć.
curl_pelican|Stań tyłem między kółkami, ręce proste za sobą. Pochyl ciało do przodu, a potem wróć, zginając łokcie.
curl_hefesto|Zawiśnij tyłem do drążka, chwyt za plecami. Zegnij łokcie, unosząc ciało do podporu, i wolno opuść.
rings_face_pull|Odchyl się na kółkach z prostymi rękami. Przyciągnij dłonie do uszu, łokcie wysoko, i wolno wróć.
rings_y_raise|Odchyl się na kółkach. Unieś proste ręce skośnie nad głowę, w kształt litery Y, podnosząc ciało, i wróć.
pushup_wall|Stań krok od ściany i oprzyj na niej dłonie. Zbliż klatkę do ściany i odepchnij się.
pushup_negative|Z górnej pozycji pompki opuszczaj się 3–5 sekund. Na dole połóż kolana, wróć na górę i powtórz.
pushup_close|Ustaw dłonie węziej niż barki, łokcie prowadź przy tułowiu. Zejdź klatką nad podłogę i wypchnij się.
pushup_staggered|Jedną dłoń ustaw przed barkiem, drugą na wysokości żeber. Rób pompki, w połowie serii zamień ręce.
pushup_hindu|Zacznij z biodrami wysoko. Zejdź łukiem, przesuwając klatkę tuż nad podłogą, zakończ z wygiętym tułowiem i wróć biodrami w górę.
pushup_dive|Zacznij z biodrami wysoko. Przejdź klatką nisko nad podłogą do przodu, a potem wróć dokładnie tą samą drogą.
pushup_spiderman|Schodząc w pompce, przyciągnij kolano bokiem do łokcia. Wypchnij się i zmień nogę.
pushup_t|Zrób pompkę, a na górze obróć ciało w bok i unieś rękę do sufitu. Wróć i zrób drugą stronę.
pushup_shoulder_tap|Zrób pompkę. Na górze dotknij dłonią przeciwnego barku, potem drugą, bez kołysania biodrami.
pushup_typewriter|Ustaw dłonie szeroko i zejdź nisko. Przesuwaj klatkę od jednej dłoni do drugiej tuż nad podłogą.
pushup_one_arm_incline|Oprzyj jedną dłoń na ławce lub ścianie, stopy szeroko. Zejdź i wypchnij się bez skręcania tułowia.
pushup_one_arm|Oprzyj się na jednej dłoni, stopy szeroko, druga ręka za plecami. Zejdź klatką nad podłogę i wypchnij się.
pushup_fingertip|Oprzyj się na rozstawionych, lekko ugiętych palcach zamiast na dłoniach. Rób zwykłe pompki.
pushup_knuckle|Oprzyj się na zaciśniętych pięściach, nadgarstki prosto. Rób zwykłe pompki.
pushup_sphinx|Oprzyj się na przedramionach jak w desce. Wyprostuj łokcie, unosząc ciało na dłonie, i wolno wróć.
pushup_superman|Wypchnij się tak mocno, by oderwać ręce i nogi, i na chwilę wyciągnij je jak w locie. Wyląduj miękko.
pushup_aztec|Wypchnij się wybuchowo i w powietrzu dotknij dłońmi stóp. Wyląduj w pozycji pompki na ugiętych łokciach.
pushup_band|Przełóż gumę przez plecy i przytrzymaj jej końce dłońmi. Rób pompki, pokonując opór na górze.
pushup_rings_rto|Rób pompki na kółkach, a na górze obróć dłonie wnętrzem do przodu i wyprostuj łokcie.
pushup_rings_bulgarian|Na kółkach schodź z łokciami szeroko i kciukami skierowanymi do środka. Wypychając się, obróć dłonie na zewnątrz.
pushup_rings_archer|Na kółkach zegnij jedną rękę, a drugą odsuń prosto w bok. Wróć i zmień stronę.
rings_fly_bw|W podporze na kółkach rozsuń prawie proste ręce na boki, opuszczając klatkę, i ściągnij je z powrotem.
pushup_90|Ze stania na rękach opuść się do poziomu na ugiętych łokciach, a potem wypchnij z powrotem do pionu.
dips_negative|Wskocz do podporu na poręczach. Opuszczaj się 3–5 sekund, stań na ziemi i wskocz ponownie.
dips_band|Rozciągnij gumę między poręczami i oprzyj na niej kolana. Zejdź w dół i wypchnij się z jej pomocą.
dips_bar|Podeprzyj się nad prostym drążkiem. Zejdź, aż klatka dotknie drążka, nogi lekko z przodu, i wypchnij się.
dips_korean|Podeprzyj się na drążku za plecami. Zejdź, pochylając tułów w przód, i wypchnij się, prowadząc biodra w górę.
dips_russian|Z podporu zejdź na poręczach, cofnij się i oprzyj przedramiona, a potem wróć i wypchnij się w górę.
dips_rings|Podeprzyj się na kółkach blisko tułowia. Zejdź, aż barki będą na wysokości łokci, i wypchnij się.
dips_rings_bulgarian|Na kółkach schodź z łokciami na boki i dłońmi wierzchem w przód. Na górze obróć dłonie na zewnątrz.
dips_lsit|W podporze unieś proste nogi do poziomu. Utrzymując je, zejdź w dół i wypchnij się.
dips_one_bar|Stań bokiem i oprzyj obie dłonie na jednej poręczy. Zejdź obok niej i wypchnij się do prostych rąk.
dips_scap|W podporze na prostych rękach opuść ciało między barki, a potem wypchnij je jak najwyżej. Łokcie cały czas proste.
dips_support_hold|Podeprzyj się na poręczach na prostych rękach, barki w dół, ciało proste. Trzymaj.
dips_support_rings|Podeprzyj się na kółkach na prostych rękach, kółka przy udach, dłonie lekko na zewnątrz. Trzymaj bez drżenia.
pushup_scap|W pozycji pompki, na prostych rękach, opuść klatkę między łopatki, a potem wypchnij plecy w górę.
planche_lean|Ustaw się jak do pompki. Wychyl barki daleko przed dłonie, łokcie proste, i trzymaj.
frog_stand|Kucnij, oprzyj dłonie na podłodze, a kolana na łokciach. Wychyl się w przód, oderwij stopy i trzymaj równowagę.
planche_tuck|Na prostych rękach wychyl barki w przód i oderwij stopy, kolana przy klatce. Trzymaj plecy poziomo.
planche_adv_tuck|Jak skulone planche, ale plecy proste, a uda odsunięte od klatki. Trzymaj na prostych rękach.
planche_straddle|Na prostych rękach utrzymaj ciało poziomo nad ziemią z nogami szeroko rozstawionymi.
planche_full|Na prostych rękach utrzymaj całe proste ciało poziomo nad ziemią, nogi złączone.
planche_pushup_tuck|W skulonym planche ugnij łokcie, zejdź nisko i wypchnij się, nie dotykając stopami ziemi.
planche_pushup|W planche ugnij łokcie, zejdź nisko z ciałem w poziomie i wypchnij się do prostych rąk.
handstand_wall|Wejdź do stania na rękach przy ścianie. Wypchnij barki w górę, napnij brzuch i trzymaj prostą linię.
wall_walk|Zacznij leżąc, stopy przy ścianie. Wchodź nogami po ścianie, przesuwając dłonie do niej, i wróć tą samą drogą.
handstand_tap|Stojąc na rękach, najlepiej przy ścianie, oderwij jedną dłoń i dotknij barku. Ręce na zmianę.
handstand_walk|Stojąc na rękach, przenoś ciężar z dłoni na dłoń i rób małe kroki.
handstand_one_arm|Ze stania na rękach w rozkroku przenieś ciężar na jedną dłoń i oderwij drugą. Trzymaj równowagę.
handstand_press|Oprzyj dłonie, rozstaw nogi i wychyl barki. Unieś biodra nad dłonie, a potem nogi, bez skoku.
pike_pushup_elevated|Stopy na podwyższeniu, dłonie na podłodze, biodra wysoko. Zbliż głowę do podłogi i wypchnij się.
hspu_negative|Ze stania na rękach przy ścianie opuszczaj się 3–5 sekund, aż głowa dotknie podłogi. Zejdź i zacznij od nowa.
hspu_free|Stojąc na rękach bez ściany, ugnij łokcie, zbliż głowę do ziemi i wypchnij się, trzymając równowagę.
hspu_deep|Stojąc na rękach na podwyższeniach, zejdź głową poniżej poziomu dłoni i wypchnij się.
tiger_bend|Ze stania na przedramionach wypchnij się do stania na prostych rękach i wolno wróć.
elbow_lever|Wbij łokcie w boki brzucha, dłonie na ziemi. Wychyl się, unieś proste nogi i utrzymaj ciało poziomo.
squat_bw_sumo|Stań bardzo szeroko, palce na zewnątrz. Zejdź pionowo w dół, kolana w linii stóp, i wstań, ściskając pośladki.
lunge_split_bw|Stań w długim wykroku i nie ruszaj stóp. Zejdź tylnym kolanem tuż nad ziemię i wstań. Potem druga noga.
bulgarian_bw|Oprzyj tylną stopę na krześle lub ławce. Zejdź na przedniej nodze, aż udo będzie równolegle do ziemi, i wstań.
lunge_reverse_bw|Stojąc, zrób długi krok w tył. Zejdź tylnym kolanem tuż nad ziemię i wróć, odpychając się przednią nogą. Nogi na zmianę.
lunge_side_bw|Zrób szeroki krok w bok i ugnij tę nogę, drugą zostaw prostą. Biodra cofnij, pięta na ziemi, i odepchnij się z powrotem.
lunge_jump|Zejdź w wykrok, wyskocz i w powietrzu zamień nogi. Wyląduj miękko od razu w kolejnym wykroku.
cossack_squat|Stań bardzo szeroko. Zejdź głęboko na jedną nogę, drugą trzymaj prostą z palcami w górę. Przejdź na drugą stronę.
pistol_assisted|Trzymaj się słupka lub framugi. Zejdź na jednej nodze do pełnego przysiadu, drugą trzymaj w przodzie, i wstań.
pistol_box|Stań tyłem do ławki na jednej nodze, drugą wyprostuj przed siebie. Usiądź powoli i wstań na tej samej nodze.
pistol_dragon|Stań na jednej nodze, drugą przełóż za nią na bok. Zejdź do głębokiego przysiadu, nie dotykając nią ziemi, i wstań.
pistol_skater|Stań na jednej nodze, drugą ugnij za sobą. Pochyl się lekko i zejdź, aż tylne kolano zbliży się do ziemi, i wstań.
sissy_squat|Stań na palcach, trzymając się czegoś. Wypchnij kolana w przód i odchyl proste ciało w tył, i wróć.
step_up_bw|Postaw całą stopę na stabilnym podwyższeniu. Wejdź, pracując tą nogą, i wolno zejdź. Potem druga noga.
box_jump|Stań przed skrzynią, ugnij nogi i zamachnij rękami. Wskocz miękko całymi stopami, wyprostuj się i zejdź krokiem.
broad_jump|Ugnij nogi, zamachnij rękami i skocz obunóż jak najdalej. Wyląduj miękko na ugiętych nogach.
tuck_jump|Wyskocz wysoko i przyciągnij kolana do klatki. Wyląduj miękko na ugiętych nogach.
single_leg_rdl_bw|Stań na jednej nodze. Pochyl proste plecy, unosząc drugą nogę w tył, aż ciało będzie jak litera T, i wróć.
nordic_negative|Uklęknij z zablokowanymi stopami. Opuszczaj proste ciało do przodu jak najwolniej, złap się rękami i odepchnij do góry.
nordic_reverse|Uklęknij, ciało proste od kolan do głowy. Odchyl się w tył bez zginania bioder i wróć.
leg_curl_slide|Leżąc na plecach, oprzyj pięty na ręczniku lub w kółkach i unieś biodra. Przyciągnij pięty do siebie i wolno wyprostuj nogi.
glute_bridge_single|Leżąc na plecach, ugnij jedną nogę, a drugą wyprostuj w górze. Unieś biodra na jednej nodze i wolno opuść.
hip_thrust_bw|Oprzyj łopatki o ławkę lub kanapę, stopy na ziemi. Unieś biodra do linii z tułowiem, ściśnij pośladki i opuść.
glute_kick_floor|Uklęknij na czworakach. Wypchnij ugiętą nogę w tył i w górę, ściśnij pośladek i wolno opuść. Nie wyginaj lędźwi.
glute_kick_side|Uklęknij na czworakach. Unieś ugiętą nogę w bok, nie przechylając tułowia, i wolno opuść.
calf_single|Stań na jednej nodze, możesz lekko podeprzeć się ręką. Wspnij się wysoko na palce i wolno opuść piętę.
calf_tibialis|Oprzyj plecy o ścianę, stopy krok przed nią. Unieś palce jak najwyżej, pięty na ziemi, i wolno opuść.
squat_bw_hold|Zejdź do przysiadu, uda równolegle do ziemi. Trzymaj z prostymi plecami i piętami na ziemi.
squat_bw_horse|Stań bardzo szeroko, palce lekko na zewnątrz. Zejdź do ud równolegle do ziemi i trzymaj, tułów pionowo.
l_sit_tuck|Podeprzyj się na prostych rękach. Oderwij stopy i trzymaj kolana przy klatce, barki w dół.
l_sit_straddle|Podeprzyj się na prostych rękach między nogami. Unieś proste, szeroko rozstawione nogi i trzymaj.
l_sit_v|Podeprzyj się na prostych rękach. Unieś proste nogi wysoko, w kształt litery V, i trzymaj.
leg_raise_lsit_hang|Zawiśnij na drążku. Unieś proste nogi do poziomu i trzymaj bez bujania.
leg_raise_wipers|W zwisie unieś proste nogi do drążka. Przenoś je na boki, z lewej na prawą, jak wycieraczki.
wipers_floor|Leżąc na plecach, rozłóż ręce i unieś proste nogi. Opuszczaj je na boki, nie odrywając barków.
knee_raise_oblique|Zawiśnij na drążku. Przyciągnij kolana skosem raz do lewego, raz do prawego boku i wolno opuść.
sit_up|Połóż się na plecach, kolana ugięte. Unieś cały tułów do siadu i wolno wróć. Nie szarp głowy rękami.
crunch_reverse|Leżąc na plecach, unieś ugięte nogi. Przyciągnij kolana do klatki, odrywając biodra od podłogi, i wolno opuść.
crunch_bicycle|Leżąc na plecach, unieś łopatki i nogi. Zbliżaj łokieć do przeciwnego kolana, drugą nogę prostując. Na zmianę.
crunch_heel|Leżąc na plecach, ugnij kolana i unieś łopatki. Sięgaj dłońmi na zmianę do lewej i prawej pięty.
crunch_flutter|Leżąc na plecach, dociśnij lędźwie do podłogi. Unieś proste nogi i ruszaj nimi na zmianę w górę i w dół.
v_up_tuck|Leżąc z wyciągniętymi rękami, unieś tułów i przyciągnij kolana do klatki. Wolno wyprostuj się z powrotem.
hollow_rock|Leżąc na plecach, unieś proste ręce i nogi, lędźwie dociśnięte. Kołysz się w przód i w tył, nie zmieniając kształtu ciała.
superman_arch|Leżąc na brzuchu, wyciągnij ręce i unieś klatkę i nogi. Kołysz się lekko w przód i w tył, ciało wygięte w łuk.
plank_long|Ustaw się jak w desce, ale przesuń ręce daleko przed barki. Trzymaj ciało w linii, lędźwie nie opadają.
plank_high|Oprzyj się na dłoniach i palcach stóp, ręce proste. Trzymaj ciało w jednej linii, brzuch i pośladki napięte.
plank_reverse|Usiądź, oprzyj dłonie za sobą. Unieś biodra, aż ciało będzie w jednej linii, brzuchem do góry, i trzymaj.
plank_updown|Zacznij w desce na przedramionach. Przejdź na dłonie, ręka po ręce, i wróć na przedramiona, nie kołysząc biodrami.
plank_tap|W desce na prostych rękach dotykaj dłonią przeciwnego barku. Ręce na zmianę, biodra nieruchomo.
side_plank_dips|W desce bokiem opuść biodra tuż nad podłogę i unieś je z powrotem. Potem druga strona.
side_plank_copenhagen|Ustaw się w desce bokiem, górną nogę oprzyj na ławce. Unieś biodra i trzymaj, dolna noga w powietrzu.
plank_bird_dog|Uklęknij na czworakach. Wyprostuj jedną rękę i przeciwną nogę do poziomu, zatrzymaj i wróć. Strony na zmianę.
dragon_flag_tuck|Leżąc na ławce, chwyć ją za głową. Unieś ciało na barki z ugiętymi kolanami i wolno opuszczaj proste plecy.
dragon_flag_negative|Leżąc na ławce, chwyć ją za głową i wejdź na barki. Opuszczaj proste ciało jak najwolniej, bez zginania bioder.
ab_wheel_standing|Stojąc, oprzyj kółko o ziemię przed sobą. Wyjedź do przodu na prostych nogach i wróć, nie wyginając lędźwi.
ab_wheel_rings|Oprzyj się na kółkach, ciało proste. Wysuwaj proste ręce przed siebie, brzuch napięty, i wróć.
knee_tuck_rings|Podeprzyj się na dłoniach, stopy w kółkach lub taśmach. Przyciągnij kolana do klatki i wolno wyprostuj nogi.
bridge_hold_full|Leżąc na plecach, oprzyj dłonie przy uszach i stopy na ziemi. Unieś ciało w łuk na prostych rękach i trzymaj.
bear_crawl|Oprzyj się na dłoniach i stopach, kolana tuż nad ziemią. Idź, przesuwając przeciwną rękę i nogę, plecy proste.
crab_walk|Usiądź, oprzyj dłonie za sobą i unieś biodra. Idź na dłoniach i stopach, brzuchem do góry.
inchworm|Stojąc, pochyl się i dotknij ziemi. Idź rękami do podporu jak do pompki, a potem nogami dojdź do dłoni i wstań.
burpee_pullup|Zrób burpee pod drążkiem: przysiad, podpór, pompka i wyskok. Z wyskoku złap drążek i podciągnij się.
burpee_muscle_up|Zrób burpee pod drążkiem, wyskocz i złap go. Podciągnij się i wejdź do podporu nad drążkiem.
burpee_sprawl|Kucnij, oprzyj dłonie na podłodze i wyrzuć nogi w tył, opuszczając biodra nisko. Przyciągnij nogi i wstań. Bez pompki.
jumping_jack_run|Stań prosto. Wyskocz, rozstawiając nogi i unosząc ręce nad głowę, i skokiem wróć do złączonych nóg.
high_knees_run|Biegnij w miejscu, unosząc kolana do wysokości bioder. Ląduj na palcach i pracuj rękami.
pullup_pause|Podciągnij się brodą nad drążek, zatrzymaj 1–3 sekundy i wolno opuść do zwisu.
pullup_waist|Podciągnij się wybuchowo, ciągnąc drążek aż do bioder. Wolno opuść.
pullup_around|Podciągnij się do jednej dłoni, przejdź górą do drugiej i opuść się. Ciało zatacza koło. Zmieniaj kierunek.
pullup_headbanger|Podciągnij się i zatrzymaj na górze. Odsuwaj ciało od drążka i przyciągaj je poziomo, nie zmieniając wysokości.
pullup_kipping|Rozbujaj ciało z barków w zwisie. Wykorzystaj zamach bioder, by podciągnąć się brodą nad drążek.
pullup_knees|Podciągając się, przyciągnij kolana do klatki. Opuść nogi i ciało jednocześnie.
pullup_switch|Podciągnij się wybuchowo i na górze puść drążek. Szybko zmień nachwyt na podchwyt i złap go na ugiętych rękach.
muscle_up_close|Chwyć drążek wąsko. Podciągnij się wybuchowo do bioder, przełóż łokcie nad drążek i wyprostuj ręce.
muscle_up_wide|Chwyć drążek szeroko. Podciągnij się wybuchowo, przełóż łokcie nad drążek i wyprostuj ręce.
muscle_up_clap|Zrób muscle up tak mocno, by nad drążkiem oderwać dłonie i klasnąć. Złap drążek z powrotem w podporze.
muscle_up_lsit|Trzymając proste nogi w poziomie, podciągnij się wysoko, przełóż łokcie nad drążek i wyprostuj ręce.
front_lever_touch|Ze zwisu przejdź w poziom i na prostych rękach dociągnij biodra lub uda do drążka. Wolno opuść.
front_lever_half|Utrzymaj ciało poziomo w zwisie: tułów i uda w linii, kolana zgięte. Ręce proste.
front_lever_one_arm|Utrzymaj ciało poziomo w zwisie na jednej prostej ręce. Ćwiczenie dla bardzo zaawansowanych.
front_lever_band|Zaczep gumę o drążek i oprzyj na niej stopy lub biodra. Utrzymaj proste ciało poziomo na prostych rękach.
back_lever_adv_tuck|W zwisie tyłem, twarzą do ziemi, trzymaj plecy proste i poziome, uda odsunięte od klatki, kolana zgięte.
back_lever_one_leg|W zwisie tyłem, twarzą do ziemi, utrzymaj ciało poziomo. Jedna noga prosta, druga zgięta.
human_flag_raise|Chwyć słupek jak do flagi. Z dołu unieś proste ciało bokiem do poziomu i wolno opuść.
bar_hip_circle|Zacznij w podporze nad drążkiem. Obróć ciało wokół drążka, trzymając go przy biodrach, i wróć do podporu.
bar_kip|Rozbujaj się w zwisie, przyciągnij stopy do drążka. Prostując nogi, wciągnij się na prostych rękach do podporu.
entrada_angel|Zawiśnij z rękami skrzyżowanymi za plecami w chwycie. Podciągnij się tyłem, obróć łokcie i wejdź do podporu. Dla bardzo zaawansowanych.
hang_inverted|W zwisie unieś nogi nad głowę, aż ciało będzie pionowo głową w dół. Trzymaj prostą linię.
dead_hang_mixed|Zawiśnij z jedną dłonią wierzchem do siebie, a drugą wnętrzem. Trzymaj, potem zamień dłonie.
dead_hang_swing|Zawiśnij i wypychaj klatkę w przód, a potem nogi w przód. Bujaj się rytmicznie z barków, ręce proste.
pullup_mid_hold|Podciągnij się do połowy, aż łokcie zegną się do kąta prostego. Trzymaj bez ruchu.
pullup_one_arm_hold|Podciągnij się oburącz, puść jedną rękę i trzymaj się na drugiej, zgiętej. Potem zmiana.
dips_support_bar|Podeprzyj się nad drążkiem na prostych rękach, drążek przy biodrach. Trzymaj ciało napięte.
leg_raise_single|Zawiśnij na drążku. Unieś jedną prostą nogę do poziomu lub wyżej, wolno opuść i zmień nogę.
leg_raise_circles|Zawiśnij na drążku. Złączonymi, prostymi nogami zataczaj koła, raz w jedną, raz w drugą stronę.
leg_raise_knee_tuck|Zawiśnij na drążku. Przyciągnij kolana do łokci, podwijając biodra, i wolno opuść.
dips_pause|Zejdź na poręczach na dół, zatrzymaj 1–3 sekundy i wypchnij się do prostych rąk.
dips_deep|Zejdź na poręczach poniżej kąta prostego w łokciach, tak nisko, jak barki pozwalają bez bólu. Wypchnij się.
dips_clap|Zejdź i wypchnij się tak mocno, by oderwać dłonie i klasnąć. Złap poręcze na ugiętych łokciach.
dips_archer|Schodząc, ugnij mocniej jedną rękę, a drugą trzymaj prawie prostą. Wypchnij się i zmień stronę.
dips_swing|Bujaj prostym ciałem w podporze. Gdy nogi idą w tył, zejdź, a gdy w przód, wypchnij się.
dips_walk|W podporze na prostych rękach przesuwaj dłonie po poręczach małymi krokami w przód i w tył.
dips_knee_raise|Zrób dip, a na górze przyciągnij kolana do klatki. Opuść nogi i zejdź do kolejnego.
bars_shoulder_stand|Z podporu na poręczach unieś biodra i oprzyj ramiona na poręczach. Ustaw ciało pionowo głową w dół i trzymaj.
bars_leg_swing|W podporze na prostych rękach bujaj prostym ciałem w przód i w tył. Ruch idzie z barków.
chinup_rings|Zawiśnij na kółkach, dłonie wnętrzem do siebie. Podciągnij się brodą nad dłonie i wolno opuść.
pullup_rings_archer|Na kółkach podciągnij się do jednej dłoni, drugą rękę odsuwając prosto w bok. Opuść się i zmień stronę.
pullup_rings_false|Ułóż nadgarstki nad kółkami. Podciągnij się do klatki, nie gubiąc chwytu, i wolno opuść.
rings_row_false|Ułóż nadgarstki nad kółkami i odchyl się. Przyciągnij klatkę do dłoni i wolno wróć.
rings_row_elevated|Oprzyj stopy na podwyższeniu, chwyć kółka, ciało poziomo. Przyciągnij klatkę do dłoni i wolno opuść.
rings_row_archer|Odchyl się na kółkach. Przyciągnij się do jednej dłoni, drugą rękę prostując w bok. Strony na zmianę.
muscle_up_rings_negative|Zacznij w podporze na kółkach. Zejdź na dół dipa, przejdź wolno pod kółka i opuść się do zwisu.
muscle_up_rings_transition|Kółka na wysokości klatki, stopy na ziemi. Przyciągnij je do klatki i przejdź do dołu dipa, pomagając nogami. Wróć.
muscle_up_rings_kip|Rozbujaj ciało na kółkach. Z zamachu bioder podciągnij się, przesuń barki nad kółka i wyprostuj ręce.
muscle_up_rings_lsit|Z nogami prosto w poziomie podciągnij się na kółkach, przejdź nad nie i wyprostuj ręce.
dips_rings_rto|Zrób dip na kółkach, a na górze wyprostuj łokcie i obróć dłonie wnętrzem do przodu.
dips_rings_archer|Na kółkach zejdź na jednej ręce, a drugą odsuń prosto w bok. Wypchnij się i zmień stronę.
handstand_rings|Z podporu na kółkach unieś ciało do pionu głową w dół. Trzymaj na prostych rękach.
hspu_rings|W staniu na rękach na kółkach ugnij łokcie, zejdź barkami do kółek i wypchnij się.
rings_shoulder_stand|Z podporu na kółkach zegnij łokcie i unieś biodra. Oprzyj barki przy kółkach, ciało pionowo głową w dół.
rings_roll_fwd|Z podporu na kółkach pochyl się w przód, unieś biodra i przetocz się nad kółkami. Zakończ w podporze lub zwisie.
rings_roll_back|Ze zwisu lub podporu na kółkach unieś nogi i obróć się w tył. Zakończ w podporze.
iron_cross_band|Jak krzyż na kółkach, ale z gumą, która odciąża ciało. Rozłóż proste ręce na boki i trzymaj.
iron_cross_inverted|Głową w dół na kółkach rozłóż proste ręce na boki i trzymaj ciało pionowo. Dla bardzo zaawansowanych.
maltese_planche|Na kółkach utrzymaj ciało poziomo, twarzą do ziemi, z prostymi rękami szeroko na boki. Dla bardzo zaawansowanych.
victorian_lever|Na kółkach utrzymaj ciało poziomo, twarzą do góry, na wysokości dłoni. Jedno z najtrudniejszych ćwiczeń.
rings_triceps_ext|Pochyl się w przód na kółkach, ręce proste. Ugnij tylko łokcie, zbliżając czoło do dłoni, i wyprostuj.
rings_curl|Odchyl się w tył na kółkach, dłonie wnętrzem do góry. Zegnij tylko łokcie, zbliżając dłonie do czoła, i wróć.
rings_leg_curl|Leżąc na plecach, włóż pięty w kółka i unieś biodra. Przyciągnij pięty do pośladków i wolno wyprostuj nogi.
rings_pike_crunch|Podeprzyj się na dłoniach, stopy w kółkach. Unieś biodra wysoko na prostych nogach i wolno wróć.
pistol_trx|Trzymaj kółka lub taśmy przed sobą. Zejdź na jednej nodze do pełnego przysiadu i wstań, pomagając rękami jak najmniej.
bulgarian_rings|Włóż tylną stopę w kółko. Zejdź na przedniej nodze, trzymając równowagę, i wstań.
plank_rings|Oprzyj się dłońmi na niskich kółkach, ręce proste. Trzymaj ciało w linii i nie pozwól kółkom uciekać.
plank_rings_feet|Włóż stopy w kółka lub taśmy, oprzyj się na przedramionach. Trzymaj ciało w jednej linii.
pushup_paralettes|Oprzyj się na paraletkach. Zejdź klatką poniżej poziomu dłoni i wypchnij się w górę.
pike_pushup_paralettes|Dłonie na paraletkach, biodra wysoko. Zejdź głową między paraletki i wypchnij się.
pseudo_planche_paralettes|Na paraletkach wychyl barki daleko przed dłonie. W tym wychyleniu rób pompki.
pushup_shoot|W podporze na paraletkach przerzuć nogi między rękami przed siebie, a potem z powrotem do tyłu.
l_sit_planche_tuck|Z L-sit na paraletkach zegnij nogi, wychyl barki i przejdź do skulonego planche. Wróć.
handstand_press_lsit|Z L-sit wychyl barki i unieś biodra. Wyprostuj ciało do stania na rękach bez skoku.
handstand_paralettes|Chwyć paraletki i wejdź do stania na rękach. Równowagę łap ściskaniem uchwytów i ruchem nadgarstków.
planche_bent|Wychyl się i utrzymaj ciało poziomo nad ziemią z ugiętymi łokciami przy bokach.
l_sit_pass|Z L-sit przenieś nogi między rękami do tyłu, a potem z powrotem do przodu, nie dotykając ziemi.
l_sit_leg_lift|Usiądź z prostymi nogami, dłonie na paraletkach lub podłodze. Unoś proste nogi i wolno opuszczaj.
l_sit_manna|Podeprzyj się za sobą i unieś biodra i proste nogi wysoko przed twarz. Dla bardzo zaawansowanych.
handstand_pike_box|Oprzyj stopy na skrzyni, dłonie na ziemi, biodra nad barkami. Trzymaj tułów pionowo głową w dół.
handstand_head|Oprzyj czubek głowy i dłonie na macie w trójkącie. Unieś nogi do pionu, dużo ciężaru trzymaj na rękach.
handstand_forearm|Oprzyj przedramiona na ziemi. Unieś nogi do pionu i trzymaj równowagę, głowa nad podłogą.
handstand_tuck|Stojąc na rękach, przyciągnij kolana do klatki. Trzymaj biodra nad barkami.
handstand_straddle|Stojąc na rękach, rozstaw proste nogi szeroko. Trzymaj równowagę, barki wypchnięte w górę.
handstand_kick|Postaw dłonie na ziemi i odbij się jedną nogą, unosząc drugą. Złap na chwilę pion i zejdź z kontrolą.
handstand_shrug|W staniu na rękach, najlepiej przy ścianie, opuść ciało między barki i wypchnij je w górę. Łokcie proste.
handstand_mexican|Stojąc na rękach, wygnij plecy i otwórz barki, a nogi opuść za głowę. Trzymaj równowagę.
handstand_press_tuck|Oprzyj dłonie i przyciągnij kolana. Wychyl barki, unieś biodra nad nie i wyprostuj nogi do pionu, bez skoku.
handstand_press_pike|Oprzyj dłonie blisko stóp, nogi złączone i proste. Wychyl barki i powoli unieś nogi do pionu.
handstand_press_wall|Stań plecami do ściany, oprzyj na niej biodra i dłonie na ziemi. Unieś nogi do pionu bez skoku.
handstand_pirouette|Stojąc na rękach, przenoś ciężar i przestawiaj dłonie, obracając się wokół własnej osi.
handstand_lever|Ze stania na rękach wolno ugnij łokcie, oprzyj na nich brzuch i zatrzymaj ciało poziomo.
hspu_kipping|Stojąc na rękach przy ścianie, zejdź głową na matę i zegnij kolana. Wykop nogi w górę i wypchnij się.
hspu_headstand|Zacznij w staniu na głowie. Wypchnij się rękami do stania na prostych rękach i wolno wróć.
hspu_wide|Stojąc na rękach przy ścianie z szeroko ustawionymi dłońmi, zbliż głowę do ziemi i wypchnij się.
elbow_lever_one|Oprzyj bok brzucha na jednym łokciu. Wyprostuj ciało poziomo i oderwij drugą rękę.
planche_band|Załóż gumę podtrzymującą biodra. Na prostych rękach wychyl barki i utrzymaj ciało poziomo.
planche_one_leg|Na prostych rękach utrzymaj ciało poziomo, jedna noga prosta, druga skulona. Zmieniaj nogi.
planche_half|Na prostych rękach utrzymaj tułów i uda poziomo, kolana zgięte.
planche_raise|Z planche unieś proste ciało na prostych rękach aż do stania na rękach.
planche_negative|Ze stania na rękach wychyl barki i wolno opuszczaj ciało do poziomu. Łokcie proste.
planche_lean_pushup|Wychyl barki przed dłonie, stopy na ziemi. Rób pompki, nie cofając barków.
planche_leg_ext|W skulonym planche wyprostuj nogi w tył na moment i przyciągnij je z powrotem.
planche_one_arm|Utrzymaj ciało poziomo na jednej prostej ręce, nogi szeroko. Dla bardzo zaawansowanych.
plank_rkc|Ustaw się w desce i napnij wszystko z całej siły: brzuch, pośladki, uda. Ciągnij łokcie do stóp. Trzymaj krótko.
plank_leg_lift|W desce na przedramionach unieś jedną prostą nogę kilkanaście centymetrów. Trzymaj, potem zmień nogę.
plank_one_arm|W desce na prostych rękach rozstaw stopy i oderwij jedną rękę. Trzymaj biodra prosto, potem zmień.
plank_two_point|W desce unieś jedną rękę i przeciwną nogę. Trzymaj ciało nieruchomo, potem zmień stronę.
plank_elevated|Oprzyj stopy na podwyższeniu, przedramiona na ziemi. Trzymaj ciało w jednej linii.
plank_bear|Uklęknij na czworakach i unieś kolana kilka centymetrów nad ziemię. Trzymaj proste plecy.
plank_saw|W desce na przedramionach przesuwaj całe ciało w przód i w tył na palcach stóp. Biodra nie opadają.
plank_jack|W desce rozstawiaj i łącz nogi skokiem, jak w pajacyku. Biodra trzymaj nieruchomo.
plank_twist|W desce na przedramionach skręcaj biodra na zmianę w lewo i w prawo, prawie do podłogi.
plank_knee_elbow|W desce przyciągaj kolano do łokcia po tej samej stronie. Nogi na zmianę.
plank_walkout|Stojąc, pochyl się, oprzyj dłonie i wyjdź rękami do deski. Zatrzymaj i wróć rękami do stóp.
plank_reverse_lift|W desce tyłem, brzuchem do góry, unieś jedną prostą nogę i wolno opuść. Nogi na zmianę.
side_plank_knee|Połóż się na boku, podeprzyj na przedramieniu i kolanie. Unieś biodra do prostej linii i trzymaj.
side_plank_high|Podeprzyj się bokiem na prostej ręce. Unieś biodra, ciało w jednej linii, i trzymaj. Potem druga strona.
side_plank_star|W desce bokiem unieś górną rękę i górną nogę, tworząc gwiazdę. Trzymaj, potem druga strona.
side_plank_twist|W desce bokiem przełóż górną rękę pod tułów, skręcając klatkę, i wróć, unosząc rękę do sufitu.
bench_pause|Opuść sztangę na klatkę i zatrzymaj 1–2 sekundy, nie rozluźniając się. Wyciśnij do prostych rąk.
bench_larsen|Leżąc na ławce, trzymaj proste nogi nad ziemią. Opuść sztangę do klatki i wyciśnij, bez pomocy nóg.
bench_wide|Chwyć sztangę wyraźnie szerzej niż barki. Opuść ją do środka klatki i wyciśnij.
bench_reverse|Chwyć sztangę wnętrzem dłoni do twarzy, mocno zamykając kciuk. Opuść do dolnej klatki i wyciśnij. Najlepiej z asekuracją.
bench_guillotine|Opuszczaj sztangę wolno w stronę górnej klatki i szyi, łokcie szeroko, i wyciśnij. Mały ciężar i asekuracja.
floor_bench_bb|Połóż się na podłodze pod sztangą. Opuść ją, aż ramiona dotkną ziemi, zatrzymaj i wyciśnij.
floor_bench_db|Leżąc na podłodze, trzymaj hantle nad klatką. Opuść je, aż ramiona dotkną ziemi, i wyciśnij.
bench_db_neutral|Leżąc na ławce, trzymaj hantle dłońmi do siebie. Opuść je przy bokach klatki i wyciśnij.
bench_db_squeeze|Leżąc na ławce, ściśnij hantle ze sobą nad klatką. Opuść i wyciśnij, cały czas je dociskając.
bench_db_one|Leżąc na ławce, wyciskaj jeden hantel. Napnij brzuch, żeby tułów się nie skręcał. Potem druga ręka.
bench_decline_smith|Połóż się głową niżej pod suwnicą. Opuść sztangę do dolnej części klatki i wyciśnij.
bench_decline_m|Usiądź z plecami przy oparciu, uchwyty na wysokości dolnej klatki. Wypchnij je w przód i w dół, i wolno wróć.
bench_cable|Stań między wyciągami w lekkim wykroku, uchwyty przy klatce. Wypchnij je przed siebie i wolno wróć.
dips_machine|Usiądź, chwyć uchwyty po bokach. Wypchnij je w dół do prostych rąk i wolno wróć.
bench_band|Przełóż gumę za plecami, końce w dłoniach przy klatce. Wypchnij ręce przed siebie i wolno wróć.
fly_decline_db|Leżąc głową niżej, z lekko ugiętymi łokciami rozłóż hantle na boki i zbliż je nad klatką.
cable_fly_bench|Połóż się na ławce między dolnymi wyciągami. Zbliż uchwyty łukiem nad klatką i wolno rozłóż ręce.
cable_fly_one|Stań bokiem do wyciągu z uchwytem w jednej dłoni. Przyciągnij ją łukiem przed klatkę i wolno wróć.
fly_band|Zaczep gumę za plecami. Z lekko ugiętymi łokciami zbliż dłonie przed klatką i wolno wróć.
row_yates|Pochyl się lekko, sztanga chwycona wnętrzem dłoni w przód. Przyciągnij ją do brzucha i wolno opuść.
row_seal|Połóż się brzuchem na wysokiej ławce, ciężar zwisa pod nią. Przyciągnij go do ławki i wolno opuść.
row_meadows|Stań bokiem do sztangi zaczepionej jednym końcem, chwyć jej koniec. Przyciągnij łokieć w górę i w tył, i wolno opuść.
row_db_two|Pochyl tułów z prostymi plecami, hantle zwisają. Przyciągnij oba do bioder i wolno opuść.
row_renegade|W podporze na hantlach przyciągnij jeden do biodra, nie skręcając tułowia. Odłóż i zmień rękę.
row_kb|Pochyl tułów z prostymi plecami, wolną rękę oprzyj. Przyciągnij kettlebell do biodra i wolno opuść.
row_cable_one|Siedząc lub stojąc przodem do wyciągu, przyciągnij uchwyt jedną ręką do biodra i wolno wróć.
row_cable_wide|Usiądź z prostymi plecami, chwyć drążek szeroko. Przyciągnij go do klatki, łokcie na boki, i wolno wróć.
row_m_high|Usiądź i chwyć uchwyty nad sobą. Ściągnij je w dół i w tył do klatki i wolno wróć.
row_m_tbar|Połóż klatkę na podpórce maszyny. Przyciągnij uchwyty do siebie, ściągnij łopatki i wolno opuść.
row_band|Zaczep gumę przed sobą lub o stopy. Przyciągnij końce do brzucha, ściągnij łopatki i wolno wróć.
lat_pulldown_wide|Usiądź, uda pod wałkiem, chwyć końce drążka. Ściągnij go do górnej klatki i wolno puść.
lat_pulldown_neutral|Chwyć uchwyt dłońmi zwróconymi do siebie. Ściągnij go do górnej klatki i wolno puść.
lat_pulldown_one|Chwyć uchwyt górnego wyciągu jedną ręką. Ściągnij łokieć do boku i wolno puść w górę.
lat_pulldown_behind|Usiądź prosto, głowa lekko w przód. Ściągnij drążek za głowę do wysokości uszu i wolno puść. Mały ciężar.
lat_pulldown_band|Zaczep gumę wysoko i uklęknij. Ściągnij końce do barków, łokcie do boków, i wolno puść.
deadlift_deficit|Stań na niskim podeście, sztanga na ziemi. Z prostymi plecami wstań i odłóż. Zakres ruchu jest większy.
deadlift_pause|Zacznij martwy ciąg i zatrzymaj sztangę na 1–2 sekundy pod kolanami. Potem wstań do końca.
deadlift_snatch|Chwyć sztangę bardzo szeroko i zejdź niżej biodrami. Z prostymi plecami wstań i odłóż.
deadlift_db|Hantle po bokach lub przed stopami. Zejdź z prostymi plecami, chwyć je i wstań.
deadlift_kb|Kettlebell stoi między stopami. Cofnij biodra, chwyć go z prostymi plecami i wstań.
deadlift_smith|Stań pod suwnicą, sztanga nisko przy nogach. Z prostymi plecami wstań i opuść.
pullover_cable|Stań przodem do górnego wyciągu, pochylony. Ściągnij linę łukiem do bioder na prawie prostych rękach i wolno wróć.
pullover_m|Usiądź, łokcie na poduszkach nad głową. Ściągnij je łukiem w dół i wolno wróć.
pullover_bb|Leżąc na ławce, trzymaj sztangę nad klatką. Przenieś ją na prawie prostych rękach za głowę i wróć.
hyperext_reverse|Połóż się brzuchem na ławce, nogi zwisają. Unieś proste nogi do linii z tułowiem i wolno opuść.
jefferson_curl_hinge|Stań na podeście z bardzo małym ciężarem. Zwijaj kręgosłup w dół kręg po kręgu i tak samo wolno wróć.
ohp_z|Usiądź na podłodze z prostymi nogami, ciężar przy barkach. Wyciśnij nad głowę, nie odchylając się.
ohp_behind_neck|Sztanga za głową na barkach. Wyciśnij ją nad głowę i opuść do wysokości uszu. Mały ciężar.
ohp_bradford|Sztanga przy klatce. Wyciśnij ją tuż nad głowę, opuść za kark i wróć tą samą drogą. Mały ciężar.
ohp_db_one|Stojąc, trzymaj hantel przy barku. Wyciśnij go nad głowę, nie odchylając tułowia w bok, i opuść.
ohp_kb|Trzymaj kettlebell przy barku, nadgarstek prosto. Wyciśnij nad głowę i wolno opuść.
ohp_cable|Chwyć uchwyty dolnych wyciągów przy barkach. Wyciśnij je nad głowę i wolno opuść.
ohp_viking|Chwyć uchwyt na końcu zaczepionej sztangi oburącz przy barkach. Wypchnij go w górę i w przód, i opuść.
ohp_band|Stań na gumie, końce przy barkach. Wyciśnij ręce nad głowę i wolno opuść.
ohp_cuban|Unieś lekkie hantle łokciami do wysokości barków, obróć przedramiona w górę i wyciśnij nad głowę. Wróć tak samo.
lateral_db_seated|Usiądź prosto, hantle po bokach. Unieś ręce bokiem do wysokości barków i wolno opuść.
lateral_db_lean|Trzymaj się słupka i odchyl ciało w bok. Unieś hantel wolną ręką do wysokości barku i wolno opuść.
lateral_db_incline|Połóż się bokiem na skośnej ławce. Unieś hantel górną ręką do wysokości barku i wolno opuść.
lateral_lu|Unieś lekkie hantle bokiem na prawie prostych rękach aż nad głowę i wolno opuść.
lateral_y|Połóż się klatką na skośnej ławce. Unieś lekkie hantle skośnie przed siebie, w kształt litery Y, i wolno opuść.
front_raise_cable|Stań tyłem do dolnego wyciągu. Unieś uchwyt przed siebie do wysokości barku i wolno opuść.
front_raise_bb|Stojąc, trzymaj sztangę przy udach. Unieś ją przed siebie do wysokości barków i wolno opuść.
rear_delt_incline|Połóż się klatką na skośnej ławce. Rozłóż hantle na boki, łokcie lekko ugięte, i wolno opuść.
rear_delt_row|Pochyl tułów. Przyciągnij ciężar w stronę górnej klatki, łokcie szeroko na boki, i wolno opuść.
face_pull_band|Zaczep gumę na wysokości twarzy. Przyciągnij końce do uszu, łokcie wysoko, i wolno wróć.
upright_row_cable|Stań przodem do dolnego wyciągu. Unieś drążek wzdłuż tułowia do dolnej klatki, łokcie w górę, i opuść.
upright_row_db|Stojąc, trzymaj hantle przed udami. Unieś je wzdłuż tułowia, łokcie do wysokości barków, i opuść.
rotation_ext_cable|Stań bokiem do wyciągu, łokieć zgięty przy tułowiu. Obróć przedramię na zewnątrz i wolno wróć.
rotation_ext_band|Trzymaj gumę, łokcie zgięte przy tułowiu. Obracaj przedramiona na zewnątrz i wolno wracaj.
rotation_int_cable|Stań bokiem do wyciągu, łokieć zgięty przy tułowiu. Przyciągnij dłoń do brzucha i wolno wróć.
kb_halo_shoulder|Trzymaj kettlebell oburącz przy klatce. Zataczaj nim wolne koła wokół głowy, w obie strony.
shrug_cable|Stań przodem do dolnego wyciągu. Na prostych rękach unieś barki w stronę uszu i wolno opuść.
shrug_behind|Trzymaj sztangę za plecami na prostych rękach. Unieś barki w stronę uszu i wolno opuść.
shrug_trap|Stań w środku sztangi, chwyć uchwyty i wstań. Unieś barki w stronę uszu i wolno opuść.
neck_flexion|Leżąc na plecach z głową poza ławką, trzymaj lekki talerz na czole. Zbliż brodę do klatki i wolno opuść.
neck_extension|Leżąc na brzuchu z głową poza ławką, trzymaj lekki talerz z tyłu głowy. Unieś głowę i wolno opuść.
curl_db_alt|Stojąc, unoś hantle na zmianę, obracając dłoń wnętrzem do góry. Wolno opuszczaj.
curl_db_seated|Usiądź prosto, hantle po bokach. Unieś je do barków, łokcie nieruchomo, i wolno opuść.
curl_hammer_cross|Trzymaj hantel jak młotek. Unieś go skosem do przeciwnego barku i wolno opuść. Ręce na zmianę.
curl_hammer_rope|Chwyć linę dolnego wyciągu, dłonie do siebie. Zegnij łokcie, unosząc ją do barków, i wolno opuść.
curl_zottman|Unieś hantle wnętrzem dłoni do góry. Na górze obróć dłonie wierzchem do góry i tak wolno opuść.
curl_drag|Prowadź sztangę w górę tuż przy tułowiu, cofając łokcie. Wolno opuść tą samą drogą.
curl_21|Zrób 7 powtórzeń w dolnej połowie ruchu, 7 w górnej i 7 pełnych. To jedna seria.
curl_bb_close|Chwyć sztangę węziej niż barki. Zegnij łokcie, unosząc ją do barków, i wolno opuść.
curl_bb_wide|Chwyć sztangę szerzej niż barki. Zegnij łokcie, unosząc ją do barków, i wolno opuść.
curl_preacher_db|Oprzyj ramię na modlitewniku. Unieś hantel do barku i wolno opuść prawie do wyprostu.
curl_bayesian|Stań tyłem do dolnego wyciągu, ręka lekko za tułowiem. Zegnij łokieć, unosząc uchwyt, i wolno wróć.
curl_cable_one|Stań przodem do dolnego wyciągu. Zegnij łokieć, unosząc uchwyt do barku, i wolno opuść.
curl_m|Usiądź, łokcie na poduszce lub przy tułowiu. Przyciągnij uchwyty do barków i wolno opuść.
curl_kb|Stojąc z kettlebell, łokieć przy tułowiu. Unieś go do barku i wolno opuść.
pushdown_v|Stań przodem do górnego wyciągu, łokcie przy tułowiu. Wypchnij uchwyt w dół do prostych rąk i wolno wróć.
pushdown_under|Chwyć drążek górnego wyciągu wnętrzem dłoni do góry. Wyprostuj ręce w dół, łokcie nieruchomo, i wolno wróć.
pushdown_one|Chwyć uchwyt górnego wyciągu jedną ręką. Wyprostuj ją w dół, łokieć przy tułowiu, i wolno wróć.
pushdown_cross|Chwyć linki górnych wyciągów na krzyż. Wyprostuj ręce w dół i na boki, łokcie nieruchomo, i wolno wróć.
kickback_cable|Pochyl się przodem do wyciągu, ramię wzdłuż tułowia. Wyprostuj łokieć w tył i wolno wróć.
overhead_ext_one|Trzymaj hantel nad głową w jednej ręce. Opuść go za głowę, zginając łokieć, i wyprostuj.
overhead_ext_band|Przydepnij gumę za sobą, końce za głową. Wyprostuj ręce w górę, łokcie nieruchomo, i wolno wróć.
skullcrusher_incline|Leżąc na skośnej ławce, trzymaj ciężar nad sobą. Ugnij łokcie, opuszczając go za głowę, i wyprostuj.
skullcrusher_cable|Leżąc na ławce tyłem do dolnego wyciągu, ugnij łokcie, opuszczając drążek do czoła, i wyprostuj ręce.
bench_jm|Leżąc, chwyć sztangę wąsko. Opuszczaj ją w stronę szyi, zginając łokcie i kierując je w przód, i wyciśnij.
bench_tate|Leżąc, trzymaj hantle nad klatką, łokcie na boki. Opuść je do środka klatki, zginając tylko łokcie, i wyprostuj.
bench_close_smith|Leżąc pod suwnicą, chwyć sztangę na szerokość barków. Opuść ją do dolnej klatki, łokcie blisko, i wyciśnij.
wrist_curl_db|Oprzyj przedramiona na udach, dłonie wnętrzem do góry. Opuść hantle samymi nadgarstkami i unieś.
wrist_curl_behind|Stojąc, trzymaj sztangę za plecami. Unieś ją samymi nadgarstkami i wolno opuść.
wrist_curl_cable|Oprzyj przedramiona, chwyć drążek dolnego wyciągu. Zginaj same nadgarstki w górę i wolno opuszczaj.
wrist_curl_finger|Pozwól sztandze zsunąć się na końce palców. Zaciśnij palce, zwijając ją z powrotem do dłoni.
wrist_curl_pronation|Oprzyj przedramię, trzymaj hantel za jeden koniec. Wolno obracaj dłoń wnętrzem w dół i w górę.
reverse_curl_ez|Chwyć łamaną sztangę wierzchem dłoni do góry. Zegnij łokcie, unosząc ją do barków, i wolno opuść.
reverse_curl_cable|Chwyć drążek dolnego wyciągu wierzchem dłoni do góry. Zegnij łokcie, unosząc go, i wolno opuść.
farmers_hold|Podnieś ciężar i stój prosto z rękami wzdłuż ciała. Trzymaj, dopóki chwyt pozwala.
farmers_suitcase|Weź ciężar w jedną rękę. Idź prosto, nie przechylając się w bok. Potem druga ręka.
farmers_overhead|Wyciśnij ciężar nad głowę i idź małymi krokami. Ręce proste, brzuch napięty.
squat_pause|Zejdź do przysiadu ze sztangą na plecach, zatrzymaj 2–3 sekundy na dole i wstań.
squat_overhead|Trzymaj sztangę szeroko nad głową na prostych rękach. Zejdź głęboko z pionowym tułowiem i wstań.
squat_zercher|Trzymaj sztangę w zgięciach łokci przy brzuchu. Zejdź głęboko z prostymi plecami i wstań.
squat_ssb|Sztanga z poduszkami leży na barkach, chwyć jej uchwyty. Zejdź głęboko, tułów prosto, i wstań.
squat_heels|Postaw pięty na klinie lub talerzach. Zejdź głęboko z pionowym tułowiem, kolana w przód, i wstań.
squat_landmine|Trzymaj koniec zaczepionej sztangi oburącz przy klatce. Zejdź głęboko i wstań.
squat_db|Trzymaj hantle po bokach lub na barkach. Zejdź biodrami poniżej kolan z prostymi plecami i wstań.
squat_sumo_db|Stań szeroko, palce na zewnątrz, hantel między nogami. Zejdź pionowo w dół i wstań.
squat_front_kb|Trzymaj dwa kettlebell przy barkach, łokcie blisko. Zejdź głęboko z pionowym tułowiem i wstań.
squat_front_smith|Oprzyj sztangę suwnicy na przodzie barków, łokcie wysoko. Zejdź głęboko i wstań.
hack_squat_reverse|Stań przodem do oparcia maszyny, barki pod poduszkami. Zejdź, cofając biodra, i wstań.
hack_squat_v|Oprzyj plecy i barki o maszynę. Zejdź głęboko, całe stopy na platformie, i wypchnij się.
squat_band|Stań na gumie, końce na barkach. Zejdź do przysiadu i wstań, pokonując opór gumy.
leg_press_one|Oprzyj jedną stopę na środku platformy. Opuść ją do kąta prostego w kolanie i wypchnij. Potem druga noga.
leg_press_high|Ustaw stopy wysoko na platformie. Opuść ją do siebie bez odrywania bioder i wypchnij piętami.
lunge_reverse_db|Z hantlami po bokach zrób krok w tył. Zejdź tylnym kolanem tuż nad ziemię i wróć. Nogi na zmianę.
lunge_side_db|Trzymaj hantel przy klatce. Zrób szeroki krok w bok, ugnij tę nogę, drugą zostaw prostą, i wróć.
lunge_smith|Sztanga suwnicy na plecach, stopy w wykroku. Zejdź tylnym kolanem tuż nad ziemię i wstań.
lunge_curtsy|Zrób krok w tył i na skos, za nogę, na której stoisz, jak przy dygnięciu. Zejdź nisko i wróć.
bulgarian_bb|Sztanga na plecach, tylna stopa na ławce. Zejdź na przedniej nodze, aż udo będzie równolegle do ziemi, i wstań.
bulgarian_smith|Sztanga suwnicy na plecach, tylna stopa na ławce. Zejdź na przedniej nodze i wstań.
step_up_bb|Ze sztangą na plecach postaw całą stopę na skrzyni. Wejdź, pracując tą nogą, i wolno zejdź.
rdl_smith|Trzymaj sztangę suwnicy przy udach. Cofaj biodra z prostymi plecami, aż poczujesz tył ud, i wróć.
rdl_kb|Trzymaj kettlebell przed udami. Cofaj biodra z prostymi plecami, aż poczujesz tył ud, i wróć.
rdl_staggered|Cofnij jedną stopę i oprzyj ją tylko na palcach. Pochyl się nad przednią nogą z prostymi plecami i wróć.
good_morning_seated|Usiądź na ławce ze sztangą na plecach, nogi szeroko. Pochyl proste plecy w przód i wróć. Mały ciężar.
hip_thrust_smith|Łopatki na ławce, sztanga suwnicy na biodrach. Unieś biodra, ściśnij pośladki i opuść.
hip_thrust_db|Łopatki na ławce, hantel na biodrach. Unieś biodra do linii z tułowiem, ściśnij pośladki i opuść.
hip_thrust_one|Łopatki na ławce, jedna stopa na ziemi, druga noga w górze. Unieś biodra i wolno opuść.
glute_bridge_bb|Leżąc na podłodze, ułóż sztangę na biodrach, najlepiej z podkładką. Unieś biodra, ściśnij pośladki i opuść.
rdl_pull_through|Stań tyłem do dolnego wyciągu, lina między nogami. Cofnij biodra z prostymi plecami i energicznie się wyprostuj.
leg_ext_one|Usiądź, wałek na dole jednej goleni. Wyprostuj kolano, zatrzymaj i wolno opuść. Potem druga noga.
leg_curl_standing|Stań przy maszynie, wałek nad piętą. Zegnij kolano, unosząc piętę do pośladka, i wolno opuść.
leg_curl_db|Leżąc na brzuchu na ławce, ściśnij hantel stopami. Zegnij kolana i wolno opuść.
leg_curl_ball|Leżąc na plecach, oprzyj pięty na piłce i unieś biodra. Przyciągnij piłkę do siebie i wolno odsuń.
leg_curl_ghr|Zablokuj stopy, kolana na poduszce. Opuść proste ciało do poziomu i wróć, zginając kolana.
adductor_cable|Stań bokiem do wyciągu, linka na bliższej kostce. Przyciągnij tę nogę do drugiej i wolno wróć.
abductor_cable|Stań bokiem do wyciągu, linka na dalszej kostce. Odwiedź prostą nogę w bok i wolno wróć.
band_walk_side|Załóż gumę nad kolana lub kostki, lekko kucnij. Idź bokiem małymi krokami, nie łącząc stóp.
abductor_clam|Połóż się na boku, kolana ugięte, guma nad nimi. Unieś górne kolano, stopy złączone, i wolno opuść.
calf_db|Z hantlami po bokach stań palcami na podwyższeniu. Opuść pięty i wspnij się wysoko.
calf_bb|Ze sztangą na plecach wspnij się wysoko na palce, zatrzymaj i wolno opuść pięty.
calf_donkey|Pochyl tułów i oprzyj się rękami, palce na podwyższeniu. Opuść pięty i wspnij się wysoko.
calf_tibialis_w|Usiądź lub stań z ciężarem na stopach. Unieś palce w stronę goleni, pięty na ziemi, i wolno opuść.
sit_up_decline|Zablokuj stopy na skośnej ławce, głowa niżej. Unieś tułów, napinając brzuch, i wolno opuść.
crunch_plate|Leżąc na plecach, trzymaj talerz na klatce lub nad nią. Unieś łopatki i wolno opuść.
crunch_side_bend|Stojąc, trzymaj hantel w jednej ręce. Pochyl się w bok w jego stronę i wyprostuj. Potem druga strona.
russian_twist_w|Usiądź z ugiętymi nogami, odchyl tułów, trzymaj ciężar. Przenoś go z boku na bok, skręcając klatkę.
landmine_twist_core|Trzymaj koniec zaczepionej sztangi oburącz przed sobą. Przenoś go łukiem od biodra do biodra.
woodchop_low|Stań bokiem do dolnego wyciągu. Ciągnij uchwyt po skosie w górę, skręcając tułów, i wolno wróć.
crunch_rotation_m|Usiądź i ustabilizuj biodra. Skręcaj tułów w jedną stronę, wolno wróć. Potem druga strona.
leg_raise_bench|Leżąc na ławce, trzymaj się jej za głową. Unieś proste nogi i wolno opuść tuż poniżej ławki.
clean_jerk|Podnieś sztangę z ziemi na barki i wstań. Ugnij lekko nogi i wybij ją nad głowę na proste ręce.
snatch|Chwyć sztangę szeroko. Jednym ruchem przenieś ją z ziemi nad głowę, wchodząc w przysiad, i wstań.
snatch_power|Chwyć sztangę szeroko. Jednym ruchem przenieś ją z ziemi nad głowę i złap na lekko ugiętych nogach.
hang_clean|Zacznij ze sztangą przy udach. Wyprostuj mocno biodra, wciągnij ją i złap na barkach z łokciami w przód.
clean_pull|Podnieś sztangę z ziemi i mocno wyprostuj biodra, aż wejdziesz na palce. Unieś barki, ręce proste.
clean_high_pull|Podnieś sztangę, mocno wyprostuj biodra i pociągnij ją do wysokości klatki, łokcie wysoko.
ohp_push_jerk|Sztanga na barkach. Ugnij nogi, wybij ją w górę i wejdź pod nią na lekko ugięte nogi. Wstań.
clean_kb|Zamachem unieś kettlebell blisko tułowia i miękko połóż go na przedramieniu przy barku.
snatch_kb|Zamachnij kettlebell między nogami i jednym ruchem przenieś go nad głowę na prostą rękę.
kb_windmill_core|Trzymaj kettlebell nad głową na prostej ręce. Pochyl się w bok, sięgając drugą dłonią do stopy, i wróć.
thruster_db|Z hantlami przy barkach zrób pełny przysiad. Wstając, wyciśnij je nad głowę jednym ruchem.
burpee_devil|Z dłońmi na hantlach wyrzuć nogi w tył i zrób pompkę. Przyciągnij nogi i zamachem przenieś hantle nad głowę.
thruster_wall_ball|Trzymaj piłkę przy klatce, stojąc przodem do ściany. Zrób przysiad i wstając, rzuć ją wysoko o ścianę. Złap.
swing_ball_slam|Unieś piłkę nad głowę i z całej siły rzuć o ziemię, zginając biodra. Podnieś i powtórz.
deadlift_tire|Kucnij blisko opony, chwyć ją od spodu i oprzyj na niej klatkę. Wstań, pchając w przód, i przewróć ją.
deadlift_stone|Stań nad ciężarem, obejmij go i przyciągnij na uda. Wstań, prostując biodra i trzymając go blisko.
farmers_yoke|Stań pod jarzmem, oprzyj je na barkach i wstań. Idź krótkimi, szybkimi krokami, brzuch napięty.
sled_pull|Chwyć linę lub uchwyty sań. Idź tyłem albo przyciągaj je do siebie, plecy proste.
bike_air|Pedałuj i jednocześnie pchaj i ciągnij uchwyty. Im mocniej, tym większy opór powietrza.
bike_out|Jedź równym tempem, w którym możesz jeszcze rozmawiać. Kolano na dole prawie proste.
ski_erg_run|Chwyć uchwyty nad głową. Ściągnij je mocno w dół, pochylając tułów i uginając kolana, i wróć.
walk_hike|Idź równym tempem, pod górę krótszym krokiem. Weź wodę i wygodne buty.
run_sprint|Po solidnej rozgrzewce biegnij krótko prawie na maksa. Odpocznij marszem i powtórz.
battle_boxing|Stań w lekkim rozkroku, dłonie przy brodzie. Uderzaj seriami, skręcając biodra, i wracaj rękami do gardy.
quad_leg_raise_lying|Połóż się na plecach, jedna noga ugięta, druga prosta. Napnij udo i unieś prostą nogę do wysokości drugiego kolana, zatrzymaj i wolno opuść. Potem druga noga.
knee_ext_chair|Usiądź na krześle, plecy proste. Wyprostuj kolano, napnij udo na 2–3 sekundy i wolno opuść stopę. Potem druga noga.
sit_to_stand|Usiądź na brzegu krzesła, stopy pod kolanami. Wstań bez pomocy rąk i wolno usiądź z powrotem.
step_down_bw|Stań jedną nogą na niskim stopniu. Wolno opuść drugą piętę do ziemi, kolano nad stopą, i wróć w górę. Potem druga noga.
abductor_side_lying|Połóż się na boku, dolna noga ugięta. Unieś prostą górną nogę kilkadziesiąt centymetrów, palce w przód, i wolno opuść.
hip_flexor_stretch|Uklęknij na jednym kolanie, druga stopa z przodu. Napnij pośladek i przesuń biodra w przód, aż poczujesz lekkie ciągnięcie. Trzymaj, potem zmień stronę.
cat_cow|Uklęknij na czworakach. Wolno zaokrąglij plecy jak kot, a potem opuść brzuch i unieś klatkę. Bez bólu, w rytmie oddechu.
wall_slide_arms|Stań przodem do ściany i oprzyj na niej przedramiona. Przesuwaj je w górę tak wysoko, jak możesz bez bólu, i wolno wróć.
neck_chin_tuck|Usiądź prosto i patrz przed siebie. Cofnij głowę, jakbyś robił drugi podbródek, zatrzymaj 3–5 sekund i rozluźnij.
neck_isometric|Oprzyj dłoń na czole i lekko naciskaj głową, a dłonią nie pozwól jej się ruszyć. W kolejnych seriach zrób tył i boki głowy.
wrist_isometric|Oprzyj przedramię na stole, dłoń wierzchem do góry. Drugą ręką naciskaj na nią z góry i nie pozwól jej opaść. Trzymaj, potem zmień rękę.
single_leg_balance|Stań na jednej nodze przy ścianie lub krześle. Trzymaj równowagę bez podpierania, potem zmień nogę. Trudniej jest z zamkniętymi oczami.
ankle_circles|Usiądź i unieś jedną stopę. Rób nią wolne, duże koła w obie strony. Potem druga stopa.
towel_scrunch|Usiądź boso, ręcznik pod stopą. Palcami stopy przyciągaj go do siebie, pięta zostaje na ziemi. Potem druga stopa.
calf_slow|Trzymając się ściany, wspnij się na palce obu nóg. Przenieś ciężar na jedną i opuszczaj piętę przez 3–5 sekund.
`;

let map: Map<string, string> | undefined;
/** Jak wykonać ćwiczenie. Pusty napis przy własnych ćwiczeniach. */
export function howTo(id: string): string {
  map ??= new Map(RAW.trim().split('\n').map(l => { const i = l.indexOf('|'); return [l.slice(0, i), l.slice(i + 1)]; }));
  return map.get(id) || '';
}
