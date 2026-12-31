# Pilsēta: ēkas, ielas, koki, ūdens, laiks

**Faili**
- Kopā saliek `src/world.js` un `src/town.js`. Kur drīkst likt priekšmetus, nosaka `src/clear.js`
- Ēkas: parastās `src/buildings.js` un `src/house-*.js`, daudzdzīvokļu `src/block-*.js` (kopīgais `src/block-kit.js`), centrs `src/centre-*.js`, veikali `src/shops.js`, zināmās vietas `src/landmarks.js` un `src/local-buildings.js`
- Ielas: `src/ground.js`, `src/road-*.js`, `src/sidewalks.js`, `src/corners.js`, `src/roundabout.js`, bijušās stacijas laukums kā ceļš `src/station-yard.js`, ceļš un tilts no Baznīcas ielas uz Pumpura ielu `src/valley-bridge.js`, pieturas `src/bus-stops.js` un `src/stops-*.js`
- Pagalmi un sīkumi: `src/yards.js`, `src/yard-*.js`, `src/street-*.js`, `src/props.js`, `src/verges.js`, žogi `src/fence-parts.js`
- Koki un zāle: `src/trees.js`, `src/tree-*.js`, `src/grass.js`
- Krūmu zarus veido `src/greenery.js`, lapas un ziedus zīmē `src/plant-atlas.js`. Dzīvžogus veido `src/hedge.js` un `src/foliage.js`.
- Ūdens: `src/water.js`, `src/water-bed.js`, `src/shores.js`, grimšana `src/sink.js`
- Gaisma un laiks: `src/light.js`, `src/night.js`, `src/heaven.js`, `src/weather.js`, `src/climate.js`, `src/storm.js`, `src/mist.js`, `src/rain.js`, `src/season.js`, `src/holiday.js`
- Lidlauks `src/airfield*.js`, karte `src/map.js`, garāmbraucēji un cilvēki `src/life.js`

Datu precizitāte un avoti ir [avoti.md](avoti.md), datu pārrēķins ir [dati.md](dati.md).

**Pārbaude:** apskati attēlu, piemēram, `node tools/shot.mjs tools/scenes.js .work/iela "name=diena&x=-191.7&z=-531&head=185&pitch=-0.16"`.

**Testi:** `node tools/testi.mjs <vārds>`, vārdi `town`, `segums`, `life`, `wind`, `rain`, `tornitis`, `ultra`.

## Garāžas pie “Pulvera”

Vaiņodes ielā 15A garāžu rindas un pagalma izmēri ir aplēsti pēc kartes, fotogrāfijām un diviem video. Rindas ziemeļu gals ir pati krāsotava “Pulveris”: 13 m plata, ar tādiem pašiem ķieģeļiem un jumtu kā garāžām, bet soli augstāka. Īstajā vietā tās nav. Rindas dienvidu gals ir angārs “Pie Pulvera” (15,2 m, pēdējo četru garāžu vietā). Tālāk rindu nepagarina, jo tur iet ceļš. Pirmo boksu blakus krāsotavai var izmantot brīvajā braukšanā. Tajā var iebraukt un novietot auto. Auto saglabāšanai joprojām izmanto angāru “Pie Pulvera”.

Ēkas kontūra, iebrauktuve, grants laukumi un šķēršļi ir `src/pulvera-yard.js`. Asfalts rindas priekšā beidzas vienā taisnā līnijā (`kerb`), aiz tās pie krāsotavas ir grants laukums. Uz aizmuguri brauc apkārt krāsotavas galam. Sienas, vārtus, krāsotavas ēku (`paintHall`) angāra sienas un jumtu (`hangarHall`) un konteineru veido `src/pulvera-garages.js` un `src/pulvera-texture.js`. Krāsotavas durvis, telpu un izkārtnes liek `paintShop` failā `src/workshop-parts.js`. Angāra durvis un telpu liek `src/garages.js` un `row` failā `src/workshop-parts.js`, kopīgie augstumi ir `src/hangar-size.js`. Divas virsmas nedrīkst būt vienā plaknē, citādi tās ņirb. [Sākt pie garāžām](../Priekule.html?decembris#skats=344.7,-11.1,1.4).

## Ēku grupas

Ēkām `src/buildings.js` meklē tuvākās ielas 134 m platās kartes joslās. `roadRows()` katrā joslā iekļauj arī ceļus 250 m aiz tās abām malām. Katras ēku grupas centriem jāatrodas vienā joslā. Ceļu secību saglabā, lai arī pie vienāda attāluma durvis paliktu tajā pašā pusē.

Daudzdzīvokļu mājām Liepājas un Smilšu ielā (`src/flats.js`) ir trīs detalizācijas līmeņi. No 60 m nezīmē to, kas plānāks par 6 cm, no 150 m to, kas plānāks par 15 cm (Ultra no 120 m un 300 m). `bySize()` failā `src/by-size.js` ielādējot saliek biezākos trijstūrus sākumā, tāpēc tālumā tikai saīsina zīmējamo daļu: zīmējumu skaits un atmiņa nemainās.

## Xbox bez WebGL 2

`nearbyBuildings` failā `src/buildings.js` ik pēc 12 nobrauktiem metriem pārbauda attālumu līdz ēku grupu robežām. Tuvāk par 180 m izveido modeļus, tālāk par 224 m atbrīvo to ģeometriju. Sadursmju kontūras paliek visā kartē. Pils tornītis paliek ainā arī tālumā, jo tam ir sava sabrukšanas animācija.
Šajā režīmā daudzstāvu namiem izmanto parasto ēku veidotāju, žogiem ir vienkāršāka forma. Koku novietojumus un toņus vieglajā grafikā glabā vienā masīvā. Skatam līdz 135 m pietiek ar 9 zemes gabaliem iepriekšējo 45 vietā.

## Krāsas un kustība pilsētā

Vasarā `grassTint()` failā `src/grass.js` piešķir laima zaļu toni mauriņiem, pļavām, stiebriem un zālei zem riteņiem. To lieto arī ātrā grafika. Decembrī un ziemā saglabājas sausās zāles un sniega toņi.

`src/colour-grade.js` pielāgo ēnu, saules un zaļumu toņus diennakts laikam, nokrišņiem un gadalaikam. Visvairāk tas pastiprina blāvās krāsas, mazāk jau košos toņus, dziļas ēnas un spilgtu gaismu. `src/light.js` šo korekciju lieto visos grafikas līmeņos. Arī debesis un ūdens izmanto to pašu krāsu korekciju. Izvēlnes un instrumenti paliek savās krāsās.

Ziemā saule dienas vidū ir 19° virs apvāršņa. Garākas ēnas sniegā ir zilganas, bet pret sauli sniega malas mirdz silti. `src/ground.js` iezīmē ceļa rises. Parastajā, Ultra un Ultra+ grafikā `src/frost.js` pēc rišu dziļuma aprēķina virsmas slīpumu un spīdumu. Izbraukātā josla ir 94 cm plata, un tās līkumiem vietām pāri sniedzas svaigs sniegs. Tuvumā var saskatīt protektoru. Vieglākajos līmeņos paliek tumšākas joslas.

Uz egļu un priežu zariem sniegs sakrājas pikās (`src/tree-pictures.js`). Parastajā, Ultra un Ultra+ grafikā `src/drifts.js` piešķir kupenām nelīdzenas virsotnes un tumšākas iedobes. Braucot pāri, irdenā kārta saplok kopā ar kupenu. Šis reljefs neietekmē aprēķināto sniega pretestību.

Ultra un Ultra+ grafikā, braucot pa aizsalušu dīķi vai Gramzdas karjeru, kailajā ledū atspīd auto un krasts. `src/water.js` veido spoguļskatu pēc ledus augstuma kameras tuvumā. Tur, kur ledus augstums atšķiras vai virsū ir sniegs, atspulgs pakāpeniski izzūd.

Visos grafikas līmeņos `src/light.js` pielāgo izkliedēto gaismu virsmas slīpumam un virzienam pret sauli. Gaisa perspektīva sākas 10 m no kameras. Tā pakāpeniski mazina tālu objektu kontrastu, pie zemes vairāk nekā koku galotnēs. Lietū efekts ir stiprāks. Telefonā HD un datorā Parastā, Ultra un Ultra+ grafika izmanto debess krāsu skata virzienā no `src/heaven.js`, vieglākie līmeņi izmanto miglas krāsu. Redzamības robežu joprojām nosaka esošā migla.

Ultra+ grafikā virs gubu mākoņiem slīd plānas augsto mākoņu joslas. Gubu mākoņu malas pret sauli ir gaišākas. Caur lapotnes ārmalām spīd gaisma, un stumbriem līdz 14 m attālumam var saskatīt smalkākas mizas rievas. Vasarā stiebri maina gaišumu, liecoties vējā, un pļavas ziediem ir astoņas ziedlapas.

Asfalta šķembas veido `src/road-relief.js`. Parastajā grafikā tekstūra glabā gaišumu, Ultra grafikā arī šķembu augstumu un slīpumu. `src/ground.js` izceļ graudus starp riteņu sliedēm. Ultra+ tuvumā pievieno trešo šķembu mērogu un izceļ riteņu nopulētās sliedes. `src/rain.js` plānā ūdens kārtā atspīdumu virzienu nosaka seguma slīpums, bet peļķēs ūdens virsma izlīdzinās. Pie apļa `src/circle-surface.js` nosaka, kur asfalts pāriet bruģī un kur to klāj marķējums. Tur ir arī bruģētā saliņa starp Aizputes ielas joslām (`longIsland`), pie gājēju pārejas tā ir nolaista. Segumu zem tās un saķeri dod `betweenLanes` failā `src/paving.js`.

Ietvju bruģi ar tumšām šuvēm zīmē `src/sidewalks.js`. Pie veikaliem to pašu akmeņu pāru rakstu datorā un telefonā zīmē `drawPavers()` failā `src/surfaces.js`. Pagalmos un pie apļa bruģa mērogu nosaka `pavingSample()` failā `src/ground.js`.

Brīvajā braucienā `src/life.js` izvēlas gājējiem brīvus ietvju posmus un satiksmes auto paredz pagriezienus. Ja auto brauc tieši virsū, gājējs strauji lec sānis ar kājām gaisā, piezemējas ar seju pa priekšu, pieceļas un turpina ceļu. Ja nav vietas, viņš pārlec auto. Vienlaikus pilsētā var būt divi garāmbraucēji un atkarībā no grafikas 2, 3, 5 vai 6 gājēji. Naktī jauni gājēji nāk pa vienam. Pie DUS “Kings” un Baznīcas ielas 18 vienu no divām satiksmes vietām regulāri aizņem Straujupītes Scania (`src/tanker.js`). `delivery` saglabā ceļu abos virzienos caur apli vēl pirms strupceļu izņemšanas, jo Baznīcas ielas asfalts beidzas pie grants. Cisterna brauc garām, pagalmā neiebrauc. Kustības un lukturus zīmē `src/life-models.js` un `src/parked.js`.

`src/birds.js` zīmē putnus virs jumtiem un ceļmalās. `src/outdoors.js` ziemā un decembrī ceļ dūmus no māju skursteņiem, vasarā pilnajā un ultra grafikā vējš no lapkokiem atraisa lapas. Putnus, krītošās lapas un skursteņu dūmus izlaiž ātrajā grafikā un ar sistēmā samazinātu kustību.

## Zvaigznes virs Priekules

Datorā vasarā laikapstākļi mainās pakāpeniski (`src/climate.js`): mākoņi, nokrišņi, slapjums, migla un vējš katrs lēni tuvojas savam mērķim, un mērķus dod viens no stāvokļiem `KINDS` (skaidrs, mākoņains, smidzina, lietus, negaiss, pēc lietus). Turpat ir ilgums un tas, kas kam seko. Rīta migla nāk pāri ap plkst. 4–8, pie dīķiem un pļavās biezāka (`src/mist.js`), sacīkstēs ne vairāk par `RACING`. Zibens un pērkona aizkave ir `src/storm.js`. Saķeri laiks nemaina. Telefonos, Xbox un “Ātrajā” grafikā tā nav (`changeable` failā `src/season.js`), tur paliek `src/weather.js`. Vienu laiku apskatei notur adrese `?laiks=negaiss` (arī `makonains`, `smidzina`, `lietus`, `pec`, `migla`), bildēm `laiks=` ir arī `tools/scenes.js`. Pārbaude: `node --test tools/climate_test.mjs`.

Vasaras naktīs `src/stars.js` rāda [XHIP kataloga zvaigznes](avoti.md#zvaigznes) Priekules platuma grādiem (56,44° Z). Zvaigžņotā debess griežas līdzi spēles pulkstenim. Par atskaiti izvēlēta vasaras nogale ar vietējo zvaigžņu laiku 20 h spēles pusnaktī. Pie apvāršņa un Mēness gaismā zvaigznes kļūst blāvākas. Pilnajā un Ultra grafikā tās aizsedz arī kustīgie mākoņi.

## Decembra rīts Priekulē

Priekules apļa vidū decembrī un ziemā ir divi sniegavīri un divas gaismas egles (`src/island-holiday.js`). Katra figūra ir atsevišķi notriecama. Ar **B** var atjaunot visus nogāztos priekšmetus. Figūru izmēri un novietojums aplēsti pēc foto no ceļa. Grafikā “Vienkārša” svētku rotājumus nerāda.

Spied **K → Decembra rīts** vai atver [centru](../Priekule.html?decembris#adrese=Aizputes%20iela%2014A) un [Raiņa ielu 3/5](../Priekule.html?decembris#adrese=Rai%C5%86a%20iela%203%2F5). Šajā skatā ceļi izskatās mitri, koki ir bez lapām un darbojas svētku apgaismojums. Auto saķere, rekordi un spēļu istabas darbojas kā vasarā. Izvēloties **Ziema**, rotājumi paliek un ieslēdzas sniegs un sānslīde. Vasarā katrā spēles stundā ir 10 % iespēja, ka uznāks lietus. Tas līst vienu spēles stundu (braucot minūti), tad ceļš pamazām žūst (`src/weather.js`). **Vasaras lietus** (`?lietus`) nozīmē, ka līst visu laiku. Lietus maina tikai izskatu un skaņu, saķere paliek vasaras.

Pirmajā 25. decembra video redzams Galvenās un Aizputes ielas krustojums. Pēc tā precizētas veikalu fasādes un zīmes pie abām gājēju pārejām, pievienots Adventes vainags un gaismas figūras. Otrais video rāda laukumu pie Ķieģeļu ielas un veikalu ar kolonnām. [Kiwi Market](https://kiwimarket.lv/lv) norāda Raiņa ielu 3. Spēles adresēs šī ēka ir Raiņa ielā 3/5, kadastra apzīmējums 64150030008001. Kāpnes, kolonnas un jumtu forma veidota pēc video, ēkas kontūras un lāzerskenējuma. Detaļu izmēri, izkārtņu grafika, skatam slēptās fasādes un rotājumu izvietojums ir aptuveni. Stāvošie transportlīdzekļi var atšķirties no filmētajiem.

Lai ar saviem oriģinālfailiem atkārtoti izveidotu septiņu skatu salīdzinājumu, palaid `node tools/december.mjs centrs.mp4 raina.mp4`, norādot abu video ceļus šādā secībā. Vajadzīgs Chrome vai Edge un FFmpeg, kura ceļu var iestatīt mainīgajā `FFMPEG`. Failā `foto/Decembris.html` ir privātie kadri. Tie neietilpst spēles būvējumā un netiek iekļauti Git.

[Skati.html](../Skati.html) rāda 13 brauciena skatus un 13 skatus pie ēkām. Izvēlies vietu ar bultiņām un spied **Braukt no šejienes**, lai atvērtu spēli uz ceļa pie redzamās ēkas. Galerija izmanto attēlus mapē `bildes`. Pašu spēli var atvērt atsevišķi ar **Priekule.html**.

## Baznīcas iela un brauciens no centra uz apli

Spied **M** un kartē izvēlies **Baznīcas iela vai centrs → aplis**. Pieejamas septiņas vietas Baznīcas ielā un sešas Aizputes ielā. Galerijā katrai ir savs spēles kadrs. Ar pogu **Braukt no šejienes** auto nostājas uz ielas braukšanas virzienā. Kadra leņķis var būt pagriezts uz māju vai līkumu.

- [Baznīcas ielas sākums](../Priekule.html#posms=0) pie baznīcas. Ielas ass spēlē ir 1008,3 m, VZD datos 1006 m. Iekļauts arī šaurākais austrumu posms.
- [No centra uz apli](../Priekule.html#posms=7) pa Aizputes ielu. No Galvenās ielas krustojuma centra līdz apļa pieslēgumam ir 934,1 m pa spēles ceļa asi. Auto sāk nedaudz aiz krustojuma un līdz aplim nobrauc ap 921 m.
- Uz līdzenas zāles Golfs 4 R32 piecās sekundēs sasniedz aptuveni 62 km/h un 40 sekundēs 142 km/h. Uz asfalta 40 sekundēs tas sasniedz 234 km/h, uz grants 226 km/h.

[Māju galerijā](../Majas.html) ir 25 Baznīcas ielas un 28 Aizputes ielas adreses. Attēls atver spēli tuvumā. Lai galerija darbotos, atstāj tai blakus mapi `bildes`. [Pārskatā](parskati/Maju_parbaude.csv) norādītas arī neskaidrās vietas. [Četras fasādes tuvplānā](../bildes/Priekule-majas.png) ir kadri no spēles.

Abos posmos aplūkoti Google Street View skati un spēles modeļi. Pie Baznīcas 23A un 30 izvēlētajos punktos panorāmu nebija. Daļai adreses skatu priekšā ir cits nams vai koki. Baznīcas 3 nav atjaunota pēc vecā ieraksta, bet 17 saglabāts lāzerskenējumā redzamais apjoms. Baznīcas 13 VZD uzmērījums ir jaunāks par ielas skatu. Pie 26A reģistrā ir tikai 8,94 m² kontūra bez norādīta lietojuma un stāvu skaita. Tai nav piešķirts mājas modelis.

20 adrešu galveno jumtu slīpumi ir precizēti no LĢIA punktiem. 17 adresēs izmantotas 22 papildu jumtu daļas, tostarp Aizputes 17 zemais korpuss. Izbūvju logi un jumtu savienojumi ir mākslinieciska interpretācija. Baznīcas 7 otrās slīpnes forma ir aplēsta. 17 ēkām pārbaudīti 22 lieveņi, piebūves un pakāpieni, no tiem sešas konstrukcijas izvirzās ārpus agrākās kontūras un ir cieti šķēršļi.

Apdares izvēles ir `src/corridor.js`, individuālie veikalu un sabiedrisko ēku modeļi ir `src/shops.js`, `src/local-buildings.js` un `src/landmarks.js`. Izmantoti arī [Aizputes 4 attēli no 2021. gada](https://www.liepajniekiem.lv/zinas/novados/kurinaju-kurinaju-kamer-saka-degt/). Izkārtņu noformējums ir brīvi veidots. Nosaukumiem izmantoti [Kvanta](https://rilak.lv/veikali/), [Gaisma 2](https://www.1188.lv/katalogs/partikas-tirdznieciba-4530/gaisma-2-467768) un [Alko Lats](https://alko-lats.ltweb.lv/kontakti) adrešu ieraksti. Spēlē nav iekopētu panorāmu. Par ēku ārieni pieejami papildu attēli no [Liepājniekiem.lv par Baznīcas ielu 21 un 28](https://www.liepajniekiem.lv/zinas/novados/priekule-svinigi-atklats-pirmais-skiroto-atkritumu-savaksanas-laukums/) un [City24 par Aizputes ielu 7 un 7A](https://www.city24.lv/real-estate/commercials-for-sale/priekules-nov-priekule-aizputes-iela/7070683). Fotografēšanas laiks, jumta remonti un pagaidu aizsargsiets var atšķirties no pašreizējās situācijas.

Mazā ēka Peldu ielā 3 ir `src/peldu-3.js`. Priekšpuse, laukums, stāvvietu līnijas, dzīvžogs un celiņš gar Peldu ielu ir pēc 2026. gada ielas skata, izmēri pēc kadastra. Aizmugure un dienvidu gals ir izdomāti.

Baznīcas iela 16 ir atsevišķs modelis `src/baznicas-16.js`. Māju, stikloto verandu un garāžu pagalma galā mēra pēc 2011., 2021., 2023. un 2024. gada ielas skatiem, aerofoto un lāzera jumta plaknēm. Kartes kontūra bija par mazu: māja ir 8,6 m dziļa (kartē 6,9 m), garāža 14,5 m gara (kartē 9,9 m). Tās pašas kontūras `src/town.js` lieto sadursmēm. Logi ir īstas ailes sienā (`pierced`, `fitted`), un verandas stikls ir caurspīdīgs (`clearPanes`). Verandas durvis, logi uz dārzu, dārza puse un garāžas aizmugure no ielas nav redzamas un ir izdomātas.

Abu ielu apkaimē no LĢIA ortofoto un OSM modelēti 24 celiņi un piebrauktuves. Vēl viens ilustratīvs celiņš ved pie ieejas Aizputes ielā 6. Pēc LiDAR koriģēts 854 koku vainagu platums un pievienoti 914 iespējamie krūmu puduri. Septiņu māju priekšā izmantoti aptuveni 187 m VZD zemesgabalu robežu. Sētu esamība, izskats, daļa vārtu, logi, fasāžu apdare un ceļa remonta vietas ir ilustratīvas.

Lai atkārtotu šo datu sagatavošanu no vietējās ortofoto, kadastra un zemās veģetācijas datu krātuves, secīgi palaid `python -B tools/front_paths.py`, `python -B tools/street_canopy.py` un `python -B tools/street_yards.py`. Deviņu ēku foto avoti ir failos `data/corridor_photos.json` un `data/extra_corridor_photos.json`. Papildu aprēķiniem no lokālās datu krātuves izmanto `tools/corridor_missing.py`, `tools/corridor_roofs.py`, `tools/corridor_dormers.py` un `tools/corridor_porches.py`. Adrešu sarakstu un galeriju atjauno ar `node tools/corridors.mjs` un `node tools/houses.mjs`. Attēlus ģenerē `node tools/view.mjs` izveidotais `.work/view.html` skatā `?facades&from=0&to=25`, `?facades&from=25&to=58` un `?streets`. Pēc datu maiņas palaid `npm run build`, `node tools/audit.mjs` un `npm test`.

Aizputes ielas 7 abi korpusi kartē stāv 3 līdz 7 m par tālu no ielas. `src/aizputes-7.js` tos pārbīda līdz ietvei kā 2024. gada ielas skatā (kopā ar sadursmju kontūru un skursteņiem), pieved ietves bruģi līdz sienām, pārceļ laternu pāri ielai un no ziemeļu korpusa līdz Miera ielai uzliek cietu betona plātņu sienu. Starp korpusiem ir drāšu žogs, ko auto var izgāzt (`rails(...,'wire')` failā `src/props.js`).

## Ielu attālumi

Kartes kreisajā apakšējā stūrī ir mēroga josla. Ielu izvēlnē pie nosaukuma redzams reģistrētais kopgarums metros ar visiem atzariem. Piemēram, Vaiņodes ielai abos virzienos pie apļa ir atsevišķi zari. Vienam maršrutam adrešu reģistrā sanāk 811,4 m un spēlē 811,3 m. Abu zaru kopgarums ar pārējo ielu reģistrā ir 850,8 m. Aiz ielas beigām var turpināt braukt pa P135.

Telefonā (`pointer:coarse`) ielas nosaukuma uz ekrāna nav, tā vietā kreisajā augšējā stūrī ir nauda un laiks.

Spidometrā ir tikai šī auto kopējais nobraukums, kas vienmēr krājas. Brauciena skaitītājs ir salona ekrānos. Ar **J** tas sākas no nulles, kopējais nobraukums ar to nemainās. Abi ir kilometros ar vienu ciparu aiz komata, un katram auto ir savi (skaties [karjeru](karjera.md)). Skaitītājs ieskaita faktisko horizontālo pārvietojumu metros, ieskaitot atpakaļgaitu. Pārvietošana kartē un atgriešanās uz ceļa nobraukumu nepalielina. Kustība tiek rēķināta ik pēc 0,01 sekundes. Pauzes laiks netiek ieskaitīts, un pēc ļoti ilgas aiztures vienā kadrā simulē līdz vienai sekundei. Kontroles braucienā vienādi vadīts Golfs 4 pie 5, 30, 60 un 144 kadriem sekundē sasniedza kilometru pēc 114,29 s ar vidējo ātrumu 31,50 km/h.

Skatīt [visu 46 ielu garumus pēc labojumiem](parskati/Ielu_garumi.md) un [neatkarīgo sākotnējā mēroga pārbaudi](parskati/Ielu_parbaude.md). 43 ielās ir vismaz viens braucams posms. Kanālu, Pļavu un Upes ielas reģistrā ir, bet pieejamajā ortofoto neizdevās apstiprināt brauktuvi. Daļai pārējo ielu, tostarp Smilšu un Bānīša ielai, trūkst posmu.

## Grants ceļi ap pilsētu

Karte turpinās uz ziemeļiem un rietumiem. Pa P114 vai Ķieģeļu ielu var aizbraukt līdz Knīveru krustojumam, gar Dobeļu dīķi un pa Durbes ceļu līdz Judu kapiem. Kartē (**M**) tās ir apskates vietas 9 līdz 11, un ar **−** var redzēt visu apkārtni. Robežas ir `src/extent.js`, dati `data/north.json`, ko no OpenStreetMap un LĢIA datiem uztaisa `python tools/north.py`. Ceļi, reljefs, koki, dīķis un mājas ir no kartes un lāzerskenējuma. Māju sienas, jumti un stāvi ir no kadastra. Deviņām mājām lāzerā augstuma nav, tas ir aplēsts pēc līdzīgām un datos atzīmēts ar `guess`. Ceļazīmes krustojumā (`src/north-signs.js`) un kapu kopiņas (`src/judu-kapi.js`) ir brīvi modelētas, un uz tām nav vārdu.

No **11. Judu kapi** turpini pa grants ceļu gar kapiem. Pēc 1,54 km pie V1210 nogriezies pa kreisi uz Priekuli vai pa labi Paplakas virzienā līdz kartes malai. Pa kreisi pēc 167 m ir otrs krustojums, kur var nogriezties atpakaļ uz Durbes ceļu. Līdz pašai Paplakai karte nesniedzas.

Ceļa loks gar Brāļu kapiem uz dienvidiem no pilsētas un piebraucamais no tā uz mājām arī ir grants (`src/town.js`). Loka abos galos pirmie 13 m pie krustojuma paliek asfalts, lai grants neieietu sacīkšu līnijā.

## Dambja iela pāri slūžām

Īstenībā pāri dambim ved tikai šaurs celiņš. Spēlē tā ir 5 m plata iela, kas savieno abus Dambja ielas galus: pelēks bruģis ar šauru sarkanu joslu mūra pusē līdz slūžām, betona klājs un tālāk asfalts. Trīs kartes posmus vienā ielā apvieno `joinDambja()` failā `src/dambja-dam.js`. Tur ir arī mūra, margu un slūžu vietas, ko lieto gan zīmējums (`src/dambja-dam-draw.js`), gan sadursmes. Klāja augstumu pie slūžām nosaka `src/local-height.js`, ūdeni zem tām `src/water-bed.js`. Mūra un slūžu izmēri ir novērtēti pēc 2024. gada maija Street View.

Sacīkstēm “Dzirnavu līkumi” abos virzienos ir papildu punkts uz Dambja ielas, lai tās nesaīsinātos pāri dambim.

## Priekules lidlauks

Spied **M** un izvēlies **8. Priekules lidlauks**. Auto nostāsies skrejceļa dienvidaustrumu galā ar skatu uz ziemeļrietumiem. Uz lidlauku vari aizbraukt arī no pilsētas. No ceļa Priekule — Purmsāti — Kalēti nogriezies uz angāru, tad no laukuma pie angāra pa šauro asfaltēto ceļu izbrauc uz skrejceļa. Angāra iekšpuse nav pieejama.

Seguma kontūras veidotas pēc LĢIA 2016.–2018. gada ortofoto. Skrejceļa garums (400 m) atbilst [vēsturiskajam lidlauka aprakstam](https://lidlauki.wordpress.com/2010/09/03/priekule-1230/). Platums spēlē ir 44 m (īstenībā 30 m) un savienojošais ceļš ir 21 m (īstenībā 8 m), lai drifta trasēs būtu vieta. [Street View salīdzinājums](../Salidzini.html#vieta=32) rāda skatu no ceļa. Angāra vārti un pļava veidoti pēc [2025. gada foto](https://commons.wikimedia.org/wiki/File:Priekules_lidlauka_ang%C4%81rs.jpg). Asfalta plaisas, riepu pēdas un siena ruļļu izvietojums ir ilustratīvi. Baltās joslas kartē apzīmē skrejceļu.

## Uz Vaiņodi

No Priekules pa Vaiņodes ielu turpini braukt pa P135. Līdz Vaiņodei ir 4 km, tālāk pa Tirgoņu un Brīvības ielu var aizbraukt līdz bijušajai stacijai. Spied **M** un izvēlies **12. Vaiņodes stacija**, lai sāktu turpat. Adresi vari meklēt arī bez komata un garumzīmēm, piemēram, **Vainode Brivibas 2A**.

## Uz Bunku

No Priekules brauc pa V1206 līdz krustojumam ar P106 un turpini pa asfaltu Bunkas virzienā. No šī krustojuma līdz ciema zīmei ir 2,36 km, līdz startam pie kultūras nama 3,00 km. Pēc Krasta ielas nogriezies pa kreisi pie norādes **Dome**. Abas piebrauktuves savieno ceļš gar ieeju.

Kartē (**M**) meklē **Bunkas dome pie kultūras nama**, lai atzīmētu mērķi vai sāktu pie laukuma. Ciemā var izbraukt Lielo, Kalna, Krasta un Dzirnavu ielu un šķērsot Vārtāju pie Bunkas dzirnavu ezera. Meklētājā var rakstīt **Bunka Liela 5**.

## Uz Purmsātiem un Mežupes pamatskolu

No Priekules brauc gar lidlauku un Jūrniekiem pa V1211. Aiz vecās kartes malas līdz **14. Purmsāti** ir 2,73 km. Ja brauc uz skolu, kartē nospied **M**, meklē **Mežupes pamatskola** un atzīmē mērķi. Maršruts pa Jauno ielu ved caur rietumu iebrauktuvi līdz pagalmam (2,93 km no tās pašas malas). Ar **15. Mežupes pamatskola** vari sākt tieši uz iebrauktuves. Gar internātu var izbraukt arī uz ziemeļiem.

## Uz Gramzdu

Pa Uzvaras ielu izbrauc no Priekules un seko P114 zīmēm. No norādes **Gramzda 2,5** līdz Skolas ielas sākumam ir 2455 m, līdz centra startam pie tautas nama 2956 m. Tālāk pa Skolas ielu aiz baznīcas nogriezies pa kreisi uz Aizvīķiem. Lielais karjers būs ceļa kreisajā pusē. Ap to var apbraukt 1626 m garu grants loku. Blakus ir mazais karjers (1167 m) un meža dīķis (857 m).

Ziemā uz lielā Gramzdas karjera dīķa izšķūrēta 20 m plata [ledus trase](sacikstes.md). Pa atvērumu kupenās dienvidu malā var uzbraukt uz ledus. Trase redzama arī kartē un braucama ārpus sacīkstēm.

Spied **M** un izvēlies **Gramzdas centrs**, **Gramzdas karjers** vai **Trekņu dzirnavu dīķis**. Pie dzirnavu dīķa var nokļūt arī pirms ciema, nogriežoties pa labi no P114. Lokam ap to ir 849 m. Visi četri loki braucami abos virzienos. Adresi vari meklēt arī kā **Gramzda Meza 3**.

## Sāc pie konkrētas mājas

Spied **M**, ieraksti ielu un numuru, piemēram, **Aizputes 16**, un spied **Enter** vai bultiņu blakus meklētājam. Var rakstīt bez garumzīmēm. Spēle pazīst 1098 atšķirīgas adreses (520 Priekulē, 493 Vaiņodē, 22 Bunkā, 19 Purmsātos un 44 Gramzdā) no OpenStreetMap un VZD. Lai atrastu Dārza ielu Purmsātos, raksti **Purmsati Darza 8**. Tirkīza atzīme mazajā kartē rāda meklēto ēku. Vēlreiz atverot karti, redzēsi šo vietu tuvplānā. Spēle novieto auto uz tuvumā esoša ceļa. Pie dažām mājām piebraucamais ceļš datos trūkst. Priekulē pārbaudītajos startos lielākais attālums līdz ēkas centram ir ap 175 m.

## Salīdzini ar īsto Priekuli

Spēlē Google skatu nav, tie ir tikai mums. `Salidzini.html` rāda 69 sagatavotus spēles skatus blakus Google Street View: ēkas, ielas un pieturas.

Pie [Kings stacijas “Dižie”](https://kings.lv/uzpildes-stacijas/) salīdzini spēli ar skatu [no Priekules](https://www.google.com/maps/@56.4338671,21.5899831,3a,75y,62h,92t/data=!3m4!1e1!3m2!1sS4W_nyToam5A3EYHcNWklg!2e0), [no Skodas](https://www.google.com/maps/@56.4336793,21.590414,3a,75y,355h,92t/data=!3m4!1e1!3m2!1sGNOnDlKnNltGuyL7iQJ5hg!2e0) vai [uz cenu stendu](https://www.google.com/maps/@56.4336793,21.590414,3a,75y,60h,92t/data=!3m4!1e1!3m2!1sGNOnDlKnNltGuyL7iQJ5hg!2e0). Veikala un nojumes vieta un augstums ņemti no spēles kartes un lāzerskenējuma. Sūkņu, nojumes balstu un apstādījumu novietojums ir aptuvens. Stends rāda spēles cenas. Uzpildīties var abās sūkņu saliņas pusēs.

Baznīcas ielā var atsevišķi aplūkot [8. nama ieeju](https://www.google.com/maps/@56.4426042,21.5866857,0a,73.7y,173h,89t/data=!3m4!1e1!3m2!1s2Jw5ntc-eFpdYSfpvO0GKQ!2e0) un [vārtus](https://www.google.com/maps/@56.4425692,21.586369,0a,73.7y,134h,89t/data=!3m4!1e1!3m2!1srq5nZyb3v1YEdeB8YJy6kA!2e0). Piebrauktuvēs daļa vārtu ir atstāti vaļā. Māju krāsas, logu dalījums, žogi un apstādījumi ir modelēti pēc skata no ielas. Dažām no 46 reģistra ielām redzams tikai sākums no krustojuma. Aizsegtās pagalmu daļas, atsevišķu māju detaļas un vārtu izmēri ir aptuveni.

[Salīdzinājumu pie Zviedru vārtiem](../Salidzini.html#vieta=7) vari atvērt pārlūkā. Kreisajā pusē ir iepriekš uzņemts spēles kadrs. Lai poga **Braukt no šejienes** atvērtu spēli, abiem HTML failiem jābūt vienā mapē.

Zviedru vārtu arka spēlē ir 6 m plata un saplacināta (īstenībā pusapaļa, 3,9 m), lai tur blakus izbrauktu divi auto. Augstums ir tas pats. Ēkas ziemeļu stūris pie ceļa stāv savā vietā, viss uz dienvidiem no arkas kopā ar spārnu ir pabīdīts par 2,06 m. Platumu nosaka `WIDER` failā `src/zviedru-varti.js`: to lieto gan zīmējums (`src/landmarks.js`), gan sadursmes un kartes kontūra (`src/town.js`). Sacīkste zem arkas var braukt, ja plānam `src/routes.js` ir `lanes:true` un punkts `under`: ceļš cauri ir `gateWay` tajā pašā failā. No skolas puses tas iet taisni pāri krustojumam, nevis pa ielu vidiem: kreisā mala pie arkas ir šaurāka, lai pretinieks ziemā neaizķertu stabu.

Google panorāmām vajag internetu. Atverot salīdzinājumu, pārlūks ielādē panorāmu no Google. Ja iegultais skats neielādējas, izmanto **Atvērt Google Maps**. Panorāmas uzņemšanas gads var atšķirties no spēles. [Google Maps saišu dokumentācija](https://developers.google.com/maps/documentation/urls/get-started) un [Street View izmantošanas vadlīnijas](https://about.google/brand-resource-center/products-and-services/geo-guidelines/#street-view).

## Kā atkārtot skatu salīdzināšanu

- Ultra+ skatiem lieto `season=ultraplus`, `season=rainultraplus`, `season=winterultraplus` vai `season=decemberultraplus`. Piemēram, `node tools/shot.mjs tools/scenes.js .work/iela "season=ultraplus&car=bmw&place=0&name=diena&info=1&w=1152&h=648"`. Vienā palaišanas reizē visiem attēliem ir viens grafikas līmenis.
- Gaisīgo, vēja liekto un apaļo liepu blakus parāda `node tools/shot.mjs tools/trees.js .work/liepas "name=liepas&season=ultra&type=0,8,12&far=26&gap=17&tall=17&w=1560&h=640"`. Pie Aizputes ielas dīķa un citviet vainaga formu izvēlas pēc tā platuma attiecībā pret koka augstumu. Apgrieztajām Raiņa ielas liepām paliek savs modelis.
- Kokus un ceriņus pie Aizputes ielas dīķa var apskatīt ar `node tools/shot.mjs tools/scenes.js .work/iela "name=krumi&season=ultra&x=-186&z=-499.2&head=135&pitch=.191&up=1.6&w=1680&h=1050"`. Tuvumā pārbaudi zarus pie zemes un lapu ēnas, tālumā salīdzini vainagu kontūras. Ziemas skatam nomaini `season=ultra` uz `season=winterultra` un palaid komandu atsevišķi.
- Saglabā vienu un to pašu skatu pirms un pēc izmaiņām. Pārbaudi arī skatu no braukšanas joslas dienā un krēslā. Piemēram, ar `node tools/shot.mjs tools/scenes.js .work/iela "name=diena&x=-191.7&z=-531&head=185&pitch=-0.16" "name=vakars&x=-191.7&z=-531&head=185&pitch=-0.16&hour=20"` iegūsi abus skatus Aizputes ielā.
- Ielu nosaukumu zīmju pilsētā nav, ne uz stabiņiem, ne pie mājām (lietotāja izvēle). Mājas numuri, apdzīvotu vietu un virziena zīmes paliek. Ielas nosaukumu rāda ekrāna stūris un karte.
- Ietves veido `src/sidewalks.js`. Kartes līnija ir aptuvena, tāpēc `straighten()` katru ietvi noliek gar ielu: attālumu no asfalta un platumu (1,5 līdz 2 m) izlīdzina vairāku metru garumā, abas malas paliek paralēlas. Zāles josla, kas šaurāka par 0,5 m, pazūd. Celiņu galus, kas pienāk pie ietves, `visualRoads` pārbīda līdzi. Seguma nodilumu veido `src/road-wear.js`. Marķējums (`src/road-markings.js`), plaisas un aku vāki (`src/road-details.js`) seko tiem pašiem reljefa trijstūriem kā ceļš. Pie apļa `src/circle-surface.js` veido papildu asfalta un bruģa slāni. Ēnojumu pie stumbriem, sienām un apmalēm veido `src/ground.js`. Kokus audzē `src/tree-shapes.js` (stumbrs, zari, lapu pušķi un gaisma vainagā), lapas un mizu zīmē `src/tree-pictures.js`, un `src/trees.js` tos saliek pilsētā. Visas sugas blakus parāda `node tools/shot.mjs tools/trees.js <mape> "type=0,1,4,6,7&far=30"`. Mainot vietu, salīdzini gan koku kontūras pret debesīm, gan ēnas zem vainagiem.
- Ēkai pārbaudi kontūru, augstumu un piebrauktuves spēles datos. Ar publiskiem fasādes attēliem salīdzini logu asis, jumtus un ieejas. Testos pārbaudi gan modeļa, gan sadursmju ģeometriju.
- Ielu apraksti un skatu punkti ir failos `src/survey-a.js` līdz `src/survey-d.js`. Lai skats parādītos salīdzinājumā, panorāmai pievieno nosaukumu, spēles koordinātas un kameras slīpumu. Papildu vietas apkopo `src/compare.js`. Viena funkcija `comparisonCamera` nosaka 3D kameru pārbaudes rīkos. Lai atkārtotu vārtu kadru, palaid `node tools/shot.mjs tools/scenes.js bildes "view=7&name=Zviedru-varti"`.
- Ar `node tools/compare.mjs --render` izveido visus 69 spēles kadrus mapē `.work/skati` un atjauno `Salidzini.html`. Ja kadri jau sagatavoti, pietiek ar `node tools/compare.mjs .work/skati`. Bez parametriem rīks izmanto astoņus sākotnējos kadrus.
- Auto salīdzinājumam saglabā vienādu kameras augstumu un attālumu. Piemēram, `node tools/shot.mjs tools/showroom.js .work/auto "car=golf&angle=37&name=prieksa" "car=golf&angle=142&brake&name=bremzes"`. Citi modeļi ir `bmw`, `e91` un `e46t`. Rīkiem vajadzīgs Chrome vai Edge. Mainīgais `CHROME` var norādīt ceļu uz pārlūku.

## Priekules vidusskola un stadions

Galvenā ieeja Aizputes ielā 1 ir sarkanajā fasādē pret stāvlaukumu. Parka pusē ir kāpnes uz lieveni ar trim arkām, bet zāliena pusē ir saimniecības ieeja ar nojumi. Ēku veido `src/landmarks.js`, kāpņu sadursmes un jumtu nosaka `src/school-roof.js`.

Stadiona ovālā ir trīs joslas 4,2 m platumā kopā. Pie halles ir 110 m gara četru joslu taisne un divas tribīņu daļas. Skolas galā ir tāllēkšanas bedre, otrā galā mešanas sektors. Sarkanais segums saglabā asfalta saķeri, smiltīm ir grants saķere, vidū paliek zāle. Abām kartēm, segumam un līnijām izmanto vienas un tās pašas kontūras no `src/stadium.js`.
