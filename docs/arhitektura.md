# Kā attīstīt Priekuli ar detalizētu karti un vienmērīgu braukšanu

**Pirmais mērķis ir pievienot jaunu detalizētu kvartālu tā, lai brauciens otrā kartes malā nekļūtu lēnāks.** Tuvumā saglabājam fasādes, kokus, auto salonus, gaismas, ēnas un atspulgus. Spēle paliek pārlūkā. Paturam arī atsevišķi atveramo HTML failu.

Šis ir attīstības plāns. Sākuma punkts ir [0.390 audits](https://github.com/klavs332/GTAPriekule/pull/519) un 0.392 kods. Pēc audita mainījusies ielāde un ziemas grafika. Pirms pirmā labojuma atkārtojam attiecīgo mērījumu jaunākajā versijā.

## 1. Ko saglabājam un ko mainām

Paturam JavaScript, Three.js un WebGL 2 kā pamatu. Fizika jau darbojas ar 100 soļiem sekundē neatkarīgi no ekrāna. To, cik bieži zīmējam, mainām atsevišķi. WebGPU pārbaudām nelielā ainā. Serveri, kontus, saglabātās spēles un tīkla protokolu grafikas uzlabojumiem nemainām.

| Ko parādīja audits | Pirmais lēmums |
|---|---|
| 37,6 braukšanas stundās telefoniem bija 72 % no visa rāvienos zaudētā laika | Katru optimizāciju pārbaudām arī uz telefona. Atsevišķi skatāmies Android un iPhone. |
| Kontrolbraucienos ap pusi profilētā kadra laika aizņēma WebGLRenderer.render | Pirmie eksperimenti samazina zīmēšanas komandu sagatavošanu. Mākoņa mērījums nepasaka fiziskas videokartes laiku. |
| Ar 15 papildu auto telefona režīmā komandas pieauga no 125 līdz 218, trijstūri no 239 līdz 508 tūkst. kadrā | Sākam ar auto detaļām. Mērām arī startu un pirmo satikšanos ar svešu modeli. |
| Centrā datorā koki veidoja ap 35 % trijstūru. Liepājas ielā telefonā daudzdzīvokļu mājas veidoja ap trešdaļu | Kokiem izmēģinām apvienošanu, ēkām pārbaudām, cik daudz ģeometrijas var droši izlaist. |
| WebGPU pārbaudē pazuda ielas materiāla pielāgojums un neizdevās pārnest Ultra+ kadru apvienošanu | Pilnu pāreju atliekam, līdz ir vienāds attēls un mērāms ieguvums. |

## 2. Kā sadalīt kodu

Saglabājam esošos moduļus. Kad kārtējais uzlabojums skar lielu failu, atdalām tikai vajadzīgo daļu. Vispirms pārceļam esošo uzvedību, nākamajā izmaiņā to optimizējam. Tad ir skaidrs, kura izmaiņa ietekmēja kadru.

| Daļa | Kur sākt | Par ko tā atbild |
|---|---|---|
| Spēles gaita | `src/game.js`, `src/timing.js` | Nolasa ievadi, virza simulāciju, nodod zīmēšanai starp soļiem aprēķinātu pozu. |
| Braukšana un satiksme | `src/dynamics.js`, `src/contact.js`, `src/life.js` | Aprēķina kustību un sadursmes no pasaules datiem. Braucama iela un šķēršļi pastāv arī tad, kad kamera skatās prom. |
| Karte un saturs | `data/`, `src/town.js`, `src/clear.js` | Glabā objektu identifikatorus, novietojumu, robežas un segumu. Vienu un to pašu informāciju izmanto karte, fizika un attēls. |
| Faili un atmiņa | `src/stream.js`, `src/paging.js`, `src/steps.js` | Izvēlas, ko pieprasīt, ko sagatavot pa daļām un ko atbrīvot. Atšķir pārlūka krātuvi, JS atmiņu un videokartes resursus. |
| Ainas salikšana | `src/world.js`, `src/cars.js`, `src/trees.js` | Piesaista sagatavotos modeļus, atjaunina kustīgās daļas, atlasa katrai kamerai redzamo. |
| Attēla veidošana | `src/light.js`, `src/post.js`, `src/temporal.js` | Pārvalda ēnas, atspulgus, dziļumu un pēcapstrādi. Jaunus tiešus WebGL izsaukumus turam pie attiecīgā efekta. |
| Kvalitāte un mērījumi | `src/device.js`, `src/quality.js`, `src/frame-budget.js`, `src/perf-log.js` | Izvēlas ierīces režīmu un reģistrē tā izmaiņas. Katrs jaunais efekts izmanto kopīgo lēmumu par kvalitāti. |

`game.js` nosaka, kad pasaule jāatjaunina. `world.js` sasaista ainas daļas. Piemēram, pievienojot veikalu, tā izkārtne, logi un vakara apgaismojums pieder veikala modulim. Galvenajai cilpai pietiek ar informāciju, ka apkaime jāsagatavo un vēlāk jāatbrīvo.

### Kā uzturēt moduļus

- Vienas ainas daļas kods sagatavo savus objektus, atjaunina tos un atbrīvo savus resursus. Koplietotās tekstūras pārvalda to ielādētājs. Apkaimes izslēgšana atceļ arī tās gaidošos darbus.
- Jaunu auto vai apkaimi reģistrē vienuviet ar identifikatoru, datu avotu un izveides funkciju. To pašu identifikatoru lieto veiktspējas žurnālā. Sākam ar vienu apkaimi un pārējo saturu pārceļam, kad to mainām.
- Three.js atjauninājumu veic atsevišķi no jauna satura. Pārbauda `tools/three-caches.mjs`, pielāgotos materiālus, ēnu kartes un pēcapstrādi. Īpaši jāsargās no izmaiņām Three.js iekšējos laukos, ko izmanto `src/post.js`.
- Katru veiksmīgu optimizāciju apraksta attiecīgās daļas dokumentācijā, lai nākamais auto vai kvartāls to varētu izmantot uzreiz. Pagaidu eksperimenta slēdzi pēc lēmuma izņem.

## 3. Kā audzēt karti un saglabāt ātru sākumu

1. **Būvējot karti**, sadalīt ēkas un dekorācijas apmēram 150 m gabalos, kā jau paredz [apkaimju ielāde](kopa.md#apkaimes-pa-daļām). Katram gabalam norādīt robežas, koplietotos resursus un aptuveno baitu skaitu. Pārbaudīt, ka modulis piedalās `paging.js` atlasē. Lieliem objektiem robežās ietvert visu formu.
2. **Atverot spēli**, ielādēt braukšanai nepieciešamos datus, sākuma vietu, izvēlēto auto un tūlīt vajadzīgos efektus. Nākamajā posmā izmēģināt atsevišķi ielādējamu attālā kvartāla vizuālo datu pakotni ar esošajām `/d/` satura atslēgām. Bezsaistes HTML tos pašus baitus glabāt iekšā. Izmērīt arī pašu pirmo apmeklējumu bez kešatmiņas.
3. **Braucot**, vispirms sagatavot tūlīt redzamo un ceļu uz priekšu. Pašreizējie 360 m ielādes un 560 m atbrīvošanas attālumi aiz miglas robežas ir sākuma vērtības. Saglabāt rezervi arī skatam atpakaļ. Pēc pārcelšanās vispirms pabeigt redzamo apkārtni un atjaunot ēnas.
4. **Kad auto aizbrauc**, atcelt nevajadzīgos darbus un atmest novēlotas atbildes no iepriekšējās vietas. Atbrīvot ģeometriju, tekstūras un pagaidu buferus. Kopīgu materiālu atbrīvot, kad pazūd pēdējais lietotājs. Apgāzta zīme vai bojāts auto pēc atgriešanās saglabā savu stāvokli.
5. **Atkārtoti izbraukt maršrutu** no centra uz jauno rajonu un atpakaļ vismaz trīs reizes. Pēc iesilšanas atmiņai jānostabilizējas. Jāpārbauda arī straujš pagrieziens, skats spogulī un lēciens uz trases startu.

Būtiska atšķirība ir starp datu lejupielādi un glabāšanu. Pašreizējā `paging.js` pārvietošana uz `Blob` palīdz atbrīvot aktīvos masīvus, bet pati par sevi nesamazina pirmo lejupielādi. Versijā 0.392 `Priekule.html` ir 88,14 MB. Līdz `tools/build.mjs` 104 MB robežai ir 15,86 MB. Dalīšana serverī šo vietu nepalielina. Pirms lielas pilsētas pievienošanas jāsalīdzina arī atsevišķā HTML izmērs un jāizņem dublēti dati.

## 4. Ieviešanas secība

Katru rindu var pārbaudīt un atgriezt atsevišķi. Ja ieguvums neatkārtojas vai attēls pasliktinās, atstājam iepriekšējo variantu.

Izdarīts: 2. rinda visam auto uzreiz (vieglajā grafikā ap 60 komandu vietā 12-19), 3. rinda tālajiem kokiem (31 → 19) un no 4. rindas Līgo dēļi un stūra veikali. Kā tas strādā, ir [kopa.md](kopa.md#vienmērīgi-kadri).

| Darbs | Pirmais izmēģinājums | Kad turpināt |
|---|---|---|
| 1. Salīdzināmi mērījumi | Atkārtot septiņus skatus un vienādu braucienu ar 0 un 15 papildu auto. Pierakstīt ierīci, versiju, faktisko izšķirtspēju, tālumu un temperatūras ietekmi pēc ilgāka brauciena. | Viena varianta atkārtojumi parāda dabiskās svārstības. Ir zināms, vai kavē procesors, videokarte vai ielāde. |
| 2. Auto | Golf 3 četrus riepu sānus un četrus protektorus izmēģināt zīmēt divās grupās. Pārbaudīt katra riteņa matricu, arku izgriezumu, pilnu stūres pagriezienu un ēnas. | Mērķis ir 8 → 2 komandas šīm detaļām. Uz pārējiem auto pārnest tikai pēc kadra laika uzlabojuma un attēlu salīdzināšanas. |
| 3. Koki | Tālo koku sugu un izmēru glabāt katram eksemplāram. Centrā izmēģināt 15 grupu apvienošanu trijās. | Samazinās procesora laiks, nepalielinās datu pārsūtīšanas vai ēnu cena. Vējš, ziemas zari un vainagu malas izskatās tāpat. |
| 4. Ēkas un trase | Liepājas ielā un Līgo trasē sadalīt smagāko objektu pa telpiskām sekcijām. Atsevišķi pārbaudīt galveno skatu, ēnas un atspulgus. | Iegūstam īsāku kadru, ieskaitot papildu atlasi. Pagriezienos nekas nepazūd. |
| 5. Rāvieni | Papildus 24 objektu robežai `paging.js` izmēģināt darba ierobežošanu pēc laika un baitiem. Fonā gatavojamos modeļus pieslēgt kopīgajam `steps.js` laikam. | Uzlabojas lēnākais 1 % kadru. Nepieaug trūkstošo formu skaits, sākuma gaidīšana vai atmiņas maksimums. |
| 6. Kartes paplašināšana | Izmēģināt 3. sadaļas ielādi vienā attālā kvartālā ar reālām fasādēm un pagalmiem. | Centrā neaug obligātā lejupielāde kvartāla detaļu dēļ. Pirmajā piebraukšanā tās ir gatavas laikus. |
| 7. WebGPU | Atsevišķā izmēģinājumā pārnest vienu ielas posmu ar auto, kokiem, ēnām, slapju asfaltu un Ultra+ izlīdzināšanu uz Three.js TSL. | Turpināt, ja sakrīt attēls un uz mērķa ierīcēm uzlabojas kadru laiks. Saglabāt WebGL 2 ceļu, arī ja adapteri neizdodas palaist. |

Rust/WASM izvērtēt tikai tad, ja atkārtotos mērījumos izceļas viens skaitļošanas uzdevums. Salīdzināt visu uzdevuma laiku, ieskaitot datu apmaiņu. Vispirms izmēģināt esošo JS algoritmu ar mazāku darba apjomu. Neatkarīgiem darbiem, piemēram, zemes tekstūru sagatavošanai, izmantot esošo fona pavedienu pieeju.

## 5. Kā pieņemt lēmumu par izmaiņu

**Ierosinātie mērķi** ir vienmērīgi 60 FPS parastā ierīcē (16,67 ms uz kadru), 120 FPS jaudīgā datorā ar atbilstošu ekrānu (8,33 ms) un stabili 30 FPS vājākajā atbalstāmajā telefonā (33,33 ms). Vispirms pārbaudīt sasniedzamību konkrētās ierīcēs. Procesors un videokarte var strādāt reizē, tāpēc to laikus automātiski nesaskaita.

- **Ātrums.** Vienā ierīcē pamīšus izbraukt veco un jauno variantu vismaz divreiz katru. Salīdzināt kadra mediānu, 95. un 99. procentili un rāvienos zaudēto laiku. Ieguvumam jāpārsniedz atkārtojumu svārstības. Pirmo braucienu pēc ielādes vērtēt atsevišķi.
- **Attēls.** Vienāds laiks, kamera, satiksme, asums, redzamība, ēnu paraugi un atspulgu biežums. Salīdzināt dienu, nakti, lietu, ziemu un salonu. Ja automātika samazinājusi kvalitāti, mērījumu atkārtot ar vienādiem parametriem.
- **Atmiņa.** Telefona vieglās grafikas esošās robežas ir 820 MB kopā, 230 MB JS, 60 MB ģeometrijai un 265 MB attēliem. Zīmēšanas pārbaudei ir 270 komandu un 480 tūkst. trijstūru robeža uz atsvaidzinājumu. Stāvot papildus skatīties faktiski zīmēto kadru, jo spēle izlaiž atsvaidzinājumus. Atmiņas aplēse neaizstāj pārbaudi telefonā.
- **Ielāde.** Atsevišķi salīdzināt HTML izmēru, līdz pirmajai braukšanai lejupielādētos baitus, laiku no “Spēlēt” līdz vadībai un atkārtotu startu pēc atjauninājuma.
- **Pēc izlaišanas.** Salīdzināt līdzīgas ierīces un grafikas līmeņus ar pietiekamu braukšanas laiku. Ja datu maz, secinājumu atlikt. Ja parādās atkārtojama kļūda, atgriezt konkrēto izmaiņu.

### Ko pierakstīt pie jauna auto, vietas vai efekta

PR aprakstā pietiek ar īsu tabulu “bija / ir” par skartajiem rādītājiem. Norādīt testa vietu, ierīci, grafiku, ko redzēs spēlētājs un kas nav pārbaudīts. Jaunam auto pārbaudīt arī citu spēlētāju skatu. Jaunai vietai salīdzināt tuvo un tālo skatu, piebraukšanu un braucienu citā pilsētā. Efektam pārbaudīt pirmo ieslēgšanu, izslēgšanu un atkārtotu ieslēgšanu.

Mērīšanai izmantot [projekta veiktspējas rīkus](kopa.md#veiktspējas-žurnāls), `tools/fps.mjs`, `tools/telefona_budzets.mjs` un `tools/ravieni.mjs`. Mākoņa Linux testā bez videokartes vērtēt darba apjomu un procesora profilu. FPS ieguvumu apstiprināt ar fizisku videokarti. Satura izveides norādes ir [auto](auto.md), [pilsētas](pilseta.md) un [kartes datu](dati.md) aprakstos.
