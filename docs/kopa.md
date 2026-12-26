# Kopīga spēle, telefons, grafikas līmeņi, serveris

**Faili**
- Istabas `src/net.js` un `src/peers.js`, tāls auto `src/far-car.js`, atvērto istabu saraksts `src/room-list.js`, čats `src/world-chat.js`, kas spēlē `src/live.js`, serveris `server/server.mjs`
- Grafikas līmeņi `src/device.js`, izšķirtspēja `src/quality.js`, Ultra `src/fine.js` un `src/post-fine.js`, kadri sekundē `src/fps.js`, ielādes laiks pa posmiem iestatījumos pie FPS slēdža (`src/load-time.js`), veiktspējas žurnāls `src/perf-log.js` un `src/perf-panel.js`, visu spēlētāju rāvienu skaitītājs `src/hitch-count.js`
- Atmiņa `src/memory.js`, šeideri braucot `src/shader-work.js`, ielādes josla `src/loading.js`, failu ielāde `src/loader.js` un `src/stream.js`, sākuma lapa `src/start-page.js`, `src/start.css` un `src/ahead.js`
- Telefona stūrēšana ir [vadiba.md](vadiba.md)

**Pārbaude:** ātrdarbībai `node tools/fps.mjs` un `node tools/fps.mjs telefons`, pamīšus ar veco versiju. `PLAYERS=15` pieliek 15 citus auto, `NODRAW=1` izlaiž zīmēšanu un saskaita zīmējumus un trijstūrus, ar to var salīdzināt arī bez videokartes. Serverim `npm run test:server` (vajag Node 22), tīkla vienmērīgumam `node tools/testi.mjs net_test`.

**Testi:** `node tools/testi.mjs <vārds>`, vārdi `device`, `quality`, `ultra`, `fps`, `perf_log`, `hitch_count`, `shader_work`, `stream`, `ground_painter`, `start`. Sākuma lapu pārlūkā pārbauda `node tools/smoke_run.mjs "?sakumlapa"`.

## Sākuma lapa

Atverot spēli bez saites uz vietu vai istabu, vispirms ir sākuma lapa (`#front`). Kamēr spēlētājs raksta vārdu un iestata, fonā notiek vieglais darbs: lejupielāde, spēles koda palaišana un soļi no `src/ahead.js` (auto modeļi, zemes attēli, lapotnes, koku formas, māju virsmas, ievērojamās ēkas). Datorā pēc tam turpat top arī pilsēta (`makeWorld`) un tās šeideri (`shadersAhead()` failā `src/world.js`): īstā datorā no 41 s ielādes 37 s bija šeideri un tikai 3 s pilsēta. Telefonā pilsētu būvē tikai pēc **Spēlēt**, jo citādi lapa bremzētu. Pēc klikšķa ielādes ekrāns parāda to, kas vēl nav gatavs.

- Lapa nāk kopā ar HTML pirms spēles, tāpēc `src/start-page.js` nedrīkst importēt `three`, `town.js`, `career.js`, `cars.js` vai `device.js`. Auto nosaukumus un jaunumus ieliek `tools/start-facts.mjs`.
- Iestatījumi ir tie paši, kas spēlē, ar tām pašām atslēgām. Ja pieliec jaunu, kas jāzina pirms braukšanas, pieliec arī te. `run()` tos lasa tikai pēc klikšķa. Izņēmums ir auto un tā izskats, ko prasa `makeWorld`: tāpēc saglabātās spēles maiņa vai dzēšana pēc būves sākuma lapu pārlādē (`built`), un `choose()` pēc klikšķa auto pārbauda vēlreiz.
- Gadalaiks, grafika un saglabātās spēles vieta ir fiksēta, kad spēles kods ir palaists. Pēc tam `renew()` lapu ielādē no jauna no pārlūka krātuves, un sadaļa un vārds paliek.
- Solis failā `src/ahead.js` nedrīkst prasīt ainu vai videokarti un nedrīkst paļauties uz to, ko vēl var mainīt. Katrs sākas tikai tad, kad spēlētājs 0,7 s neko nedara. Ja solis nepaspēj, pilsēta to izdara pati (`once`). Paslēptā cilnē pārlūks taimerus palaiž reizi minūtē, tāpēc tur starp soļiem gaida ar `breath()` (`src/breath.js`), nevis `setTimeout`.
- Ja spēle pati pārlādē lapu, vispirms izsauc `straight()`, citādi spēlētājs atkal nonāk sākuma lapā.
- Kļūdu ekrānu rāda tikai par pašas spēles kļūdām (`ownError` failā `src/own-error.js`). Facebook, Messenger un citu lietotņu pārlūki lapā palaiž savus skriptus, un to kļūdas iPhone agrāk aizsedza sākuma lapu. Ja braucot neizdodas viens kadrs, spēle turpina ar nākamo, bet pēc 5 kļūdām 10 sekundēs apstājas. Kas var neatbildēt, tam liek termiņu (`within`).
- Ko vecāks Safari (līdz iOS 16) neprot, pieliek `src/old-browser.js`.
- Fona karti `data/start-map.webp` un `data/start-houses.webp` taisa `node tools/start_map.mjs`.

### Xbox pārlūkā Edge

Ja pārlūks sevi piesaka kā Xbox, Windows Edge rāda rupju rādītāju bez skārienpunktiem vai saitē ir `?xbox`, spēle izmanto pults vadību bez telefona stūrēšanas izvēles. Automātiskā grafika sāk ar līmeni “Viegla”. Spēlētāja izvēle un saitē prasītais līmenis joprojām ir spēkā. Atpazīšana ir `src/xbox.js`, pogas un izvēlnes aprakstītas [vadiba.md](vadiba.md).

Pēc “Spēlēt” Xbox atbrīvo sākuma lapas attēlus, tad būvē to pašu 3D pilsētu kā datorā. Ja Edge atsaka prasītos WebGL 2 iestatījumus, spēle mēģina vēlreiz ar pārlūka noklusētajiem iestatījumiem. Ja 3D skats pazūd ielādējoties, spēle vienreiz pārlādējas ar grafiku “Ātra”. Bez WebGL 2 spēli palaist nevar.

Xbox režīmā `src/loader.js` izvēlas `/manifest.webmanifest?xbox`. Ja pārlūks atļauj instalēt tīmekļa lietotni, tā atver `/?xbox` un prasa pilnekrānu. Abiem manifestiem ir viens lietotnes identifikators. Pārlūka pārbaude `?xbox` izmanto imitētu pulti un instalēšanas piedāvājumu. Tā arī pārbauda braukšanu, ja pārlūks atsaka pilnekrānu un pirmo WebGL 2 pieprasījumu.

## Veiktspējas žurnāls

Izstrādātājiem, lai saprastu, kāpēc rausta. Vienreiz atver spēli ar `?zurnals`, un pārlūks to atceras (`?zurnals=nav` paslēpj). Sākuma lapā pie Grafikas var izvēlēties, lai ieraksts sākas līdz ar braukšanu. **Iestatījumi** → **Grafika** → **Veiktspējas žurnāls** sāk ierakstu, **F4** atzīmē rāvienu, un tas pats slēdzis beidz un lejupielādē `priekule-zurnals-*.json`. Serverim šo failu nesūta, un vārda, istabas un čata tajā nav. Garākais ieraksts ir 10 minūtes, un, pārlādējot spēli, nesaglabātais pazūd. Žurnālus repozitorijā neliek.

`node tools/zurnals.mjs <fails> [<fails>...]` sadala rāvienus pēc iemesla un parāda smagākās daļas. Videokartes laiku dod tikai pārlūki ar `EXT_disjoint_timer_query_webgl2` (Chrome un Edge datorā). "Ārpus spēles koda" ir tas, kas paliek pāri: pārlūks, draiveris, atmiņas tīrīšana vai cita programma.

Galvenais pavediens vienmēr ir vienā daļā: `perf.to('nosaukums')` aizver iepriekšējo un atver nākamo. Jaunam smagam darbam `draw` vai `frame` ciklā pieliek savu `perf.to`, notikumam `perf.event`. Kas ir `updates` sarakstā (`src/world.js`), to skaita pats ar faila vārdu.

## Rāvienu skaitītājs

Vienmēr ieslēgts, visiem spēlētājiem: cik kadru bija gari, ko spēle tajos darīja un kurā 60 m kvadrātā. Tas lieto tos pašus `perf.to`, tāpēc jauna `perf.to` daļa parādās arī te. Maksā ap 8 µs kadrā ar 90 daļām un neatstāj atkritumus: tā tam jāpaliek. Kamēr iet pilnais žurnāls, skaitītājs gaida.

Ik pēc 2 braukšanas minūtēm un aizverot lapu tas aizsūta summas uz `/api/ravieni`. Vārda, konta, istabas un adreses tur nav, un serveris (`hitchSums`) no pārlūka un videokartes patur tikai īso nosaukumu. Tas ir ieslēgts visiem, un izslēgt to nevar: citādi nezinātu, kā iet visiem. Serveris summas glabā 21 dienu failā `/var/lib/priekule/ravieni.json`. Tās var nolasīt jebkurš, tāpēc tur neliek neko privātu. Katru vārdu no lapas serveris pārbauda, jo sūtīt var jebkas.

`node tools/ravieni.mjs` parāda, kur zūd visvairāk laika un vai jaunākā versija ir gludāka. Klava datorā tas nolasa serveri pa SSH, citur no spēles publiskās adreses. Atslēgu nevajag. Mākonī adresei `priekule.autobums.lv` jābūt atļautai vides tīklā: ja rīks saka, ka netiek klāt, Claude to palūdz ar `update_environment`. Kā pēc tā uzlabot spēli, ir prasmē `gludi-kadri` (`.claude/skills/gludi-kadri/SKILL.md`).

Iemesli: faila vai daļas nosaukums ir spēles kods, `, jauns attēls` nozīmē, ka videokarte tajā kadrā saņēma jaunu tekstūru, `jauns šeideris` ir šeidera būvēšana, `cits darbs pārlūkā` ir kas cits galvenajā pavedienā (arī atmiņas tīrīšana starp kadriem), `ārpus koda` ir videokarte, draiveris vai cita programma.

## Pakāpeniska ielāde

Pārlūkam ar Brotli atbalstu serveris no `Priekule.html` izdala kodu un failus ar satura atslēgām `/d/`. Pirmajā reizē vajag pilsētu, darbnīcas un pagalma auto, spēlētāja auto un ievadā arī tēlus. Pārlūks var izmantot iepriekš saņemtos failus arī pēc spēles atjauninājuma. Atsevišķi atvērtajā `Priekule.html` viss joprojām ir iekšā.

Attēlus, ko rāda tikai daži grafikas līmeņi (`levelled` failā `src/stream.js`), pārējie nelejupielādē. Līmeni un auto `src/loader.js` uzmin pēc iepriekšējās reizes (`guess`), lai tie nāk reizē ar pilsētu. Ja neuzmin, spēle pati pieprasa vajadzīgo. Zemes foto un segumiem internetā ir mazākas WebP kopijas mapē `data/web`: ja maini oriģinālu mapē `data/materials`, palaid `python tools/web_images.py`. Pilnu zemes foto saņem tikai Ultra. Jaunu bildi, ko rāda tikai Ultra, pieliek sarakstam `ULTRA`.

Ielādes solis `progress()` (`src/loading.js`) pārlūkam atdod vārdu ne biežāk kā ik pēc 60 ms. Ciklā, kas gaida videokarti, tam vajag `wait`.

Šeiderus pārlūks gatavo jau būvēšanas laikā: `from()` failā `src/world.js` pēc katra moduļa sauc `early()`, un `warm()` sagaida tikai atlikušos. Tāpēc gaismas un migla (`src/light.js`) un spēlētāja auto top pirmie. Ja modulis materiālu maina pēc `from()` vai vēlāk pieliek gaismu, tā šeideri jātaisa divreiz. Ultra lapu malas tāpēc sagatavo jau pirms tam (`soften()` failā `src/post-fine.js`).

Auto garāžās un plačos ielādes laikā nebūvē. Tos taisa, kad spēlētājs ir tuvu, vai pa vienam, kamēr atvērts “Kas jauns” vai pauzes izvēlne, un retāk, kad auto vienkārši stāv (`rest()` un `errands()` failā `src/world.js`). Arī tos būvē pa mazām daļām: visam, ko neviens negaida, kopā ir 3 ms kadrā, vieglajā grafikā 5 ms (`left()` failā `src/steps.js`). Arī dienasgaismu salonā pabeidz pēc starta, pa 2 ms kadrā, vai uzreiz, ja iekāpj salonā. Pilsētas būvēšanā nemeklē cauri visai pilsētai katrai mājai vai krūmam: tuvāko dod `near()` (`src/corners.js`).

Pēc pirmā kadra vai kad sākuma lapas soļi ir pabeigti, `library.background()` brīvā brīdī pieprasa pa vienai daļai ar zemu prioritāti. Telefonā šie baiti paliek tikai pārlūka krātuvē, nevis atmiņā (`background(false)`). Slēptā cilnē jaunus fona pieprasījumus nesāk. Datu taupīšanas režīmā (`saveData`) fona rinda izpaliek. Ja auto vai ainu vajag ātrāk, spēle to pieprasa uzreiz vai sagaida jau iesākto pieprasījumu. Fona rinda glabā tikai baitus. Modeļus un attēlus sagatavo tad, kad tos lietos. Dziesmas izvēlas mūzikas atskaņotājs.

`tools/build.mjs` iepako centra reljefa rindu starpības un HDR debesis (`tools/sky-pack.mjs`). `src/map-data.js` atjauno sākotnējos augstumus un pikseļus. Debesīm zem apvāršņa rindas neglabā, jo tur šeideris rāda tikai miglu (`HORIZON`). Mērot sākuma apjomu, pieskaita lapu, vienu ielādes attēlu, kodu un saspiestās daļas līdz pirmajam kadram. Jauniem failiem serveris vispirms lieto Brotli 5, vēlāk 11. Aptuveno apjomu ar Golf 3 var izmērīt pēc `node tools/build.mjs` ar `node tools/ielade.mjs 5` un `node tools/ielade.mjs 11` (galā var pielikt `viegla`, `pilna` vai `ultra`).

**Ielādes ekrāns spēles vidū** ir `src/cover.js`. Pēc teleportācijas vai starta, kas ir tālāk par 250 m, tas stāv 0,45 līdz 2,5 s, līdz trīs kadri pēc kārtas ir ātrāki par 70 ms. Tikmēr auto un sacīkstes laiks stāv. Kopīgajās sacīkstēs tā nav, jo tur visi startē pēc viena pulksteņa. Tests: `node tools/testi.mjs cover`.

## Telefona atmiņa

Safari aizver lapu, kas aizņem par daudz: skaita JS, audeklus (canvas), attēlus, skaņas un videokartes atmiņu kopā, arī īsus lēcienus. Tāpēc:
- Vienreiz uzzīmētu attēlu liek `handOver()` (`src/memory.js`): telefonā un vieglajā līmenī audekls pazūd, tiklīdz tas ir videokartē. Neliec to attēlam, ko vēlāk pārzīmē vai lasa (tablo, izkārtnes darbnīcām).
- Ielādē telefonā būvē tikai pirmo ievada ainu. Otro (`getza-logs`) būvē aiz melna attēla, kad pirmā beigusies (`ONE_BY_ONE` failā `src/story-mode.js`).
- `roadHeight()` augstumus glabā vienā kopīgā sarakstā.

## Vienmērīgi kadri

Raustīšanos rada nevis vidējais kadrs, bet atsevišķi gari. Tāpēc darbu, kas rodas braucot, dala pa kadriem:
- Zemes flīzes krāso cits procesora pavediens (`src/ground-painter.js`). Spēle tikai pieraksta, ko zīmēt (`making()` failā `src/ground.js`, ap 2,5 ms kadrā), pavediens to uzzīmē, un gatavo attēlu videokarte saņem joslās, ne vairāk kā 1 MB kadrā, tekstūrā, kas jau ir (`groundSheets`). Pildspalvai var tikai pavēlēt, neko nevar prasīt (`measureText`, `getImageData`), un vienīgais attēls ir ēnas zīmogs. Ja pavediena nav vai tas kļūdās, spēle krāso pati: audekls (canvas) zīmējumu izpilda tikai tad, kad kāds to lasa, tāpēc pēc katras daļas `land.glance` (`src/world.js`) aizsūta videokartei vienu pikseli. Visiem pavediena audekliem ir `willReadFrequently`: citādi koku ēnas zīmogs dzīvo videokartē un katrs koks to lasa atpakaļ (līdz 10 ms kokam, smalka flīze līdz 4 s). Rindā vispirms ir vietas, kur zemes vēl nav, tad smalkās flīzes no tuvākās.
- Zemes flīzes darbu (`painting()`, `tile()` un viss, ko tie sauc) pārtrauc tikai pie `yield`, tāpēc starp diviem `yield` jābūt mazāk par 1 ms darba datorā. Kopīgu plānu daudzām flīzēm nedrīkst taisīt pirmā flīze, kurai to vajag: Liepājas ielas pagalmu plāns (`yardPlan()` failā `src/liepajas-ground.js`) top pa 1 ms kadrā, kad nav ko krāsot un auto ir tuvāk par 1,1 km. Agrāk tas apturēja attēlu uz 0,14-0,3 s. Pārbaude: `node tools/testi.mjs ground_steps`.
- Videokartes draiveris šeideri pabeidz tikai tad, kad ar to pirmoreiz zīmē. Tāpēc datorā un vidējā līmenī `firstDraws()` (`src/world.js`) ielādē ar katru šeideri uzzīmē vienu mazu lietu neredzamā attēlā. Citu auto šeiderus tā uzzīmē pēc starta, `errands()`. Arī ēnu kartes (`src/light.js`) un garāmbraucēju daļas (`src/life-models.js`) top ielādē.
- Pārlūks bez `KHR_parallel_shader_compile` (Firefox) šeiderus nebūvē fonā, un katrs jauns braucot aptur attēlu uz 0,2-1,3 s. Tikai tur `fleet()` (`src/world.js`) visu auto modeļu šeiderus sagatavo pirms braukšanas, ja var, jau sākuma lapā. Citur tie top stāvot (`errands()`).
- Divi materiāli ar citu `customProgramCacheKey`, bet to pašu šeidera tekstu lieto vienu programmu: `tools/build.mjs` to pieliek three.js funkcijā `acquireProgram`.
- Mainot auto vai izmēģinot izskatu braukšanas laikā, `setCar()` (`src/world.js`) veco auto rāda jaunā vietā, līdz jaunā šeideri ir gatavi (`changing()`). Garāžas durvis tikmēr gaida aizvērtas. Pirms tam attēls apstājās līdz 5,5 s.
- Ēnu ēnotājus ielādē sagatavo `update.prime()` failā `src/light.js` (tie jāzīmē īstā kadrā, jo three.js atslēgā ir arī gaismu skaits). Jaunam priekšmetu veidam, kas parādās tikai braucot, jābūt ainā jau ielādē, citādi tā pirmais kadrs iestrēgst. To rāda `GL=1 node tools/fps.mjs`. `quietShaders()` (`src/shader-work.js`) neļauj three.js prasīt videokartei žurnālus, kurus neviens nelasa.
- Sacīkšu apli sāk zīmēt 80 m, pirms to redz (`src/race-rings.js`), un tā šeiderus sagatavo ielādē. Arī abas gatavās tekstūras videokarte saņem jau tuvojoties, pa vienai joslai līdz 1 MiB kadrā (`groundSheets`). Citādi vienā kadrā, kad aplis pirmoreiz nonāk skatā, jānosūta līdz 5 MiB.
- Mazo karti zīmē līdz 30 reizēm sekundē, un ielas tālāk uz priekšu krāso otrā audeklā (`renew()` failā `src/map.js`).
- Tekstu, kas mainās braucot, raksta ar `write()` (`src/text.js`), nevis `textContent=`. Jauns teksta mezgls, arī ar tiem pašiem vārdiem, liek pārlūkam pārrēķināt visus `:has` no `src/style.css`: ap 0,7 ms datorā un vairākas telefonā.
- Spidometra skala ir atsevišķs, nemainīgs slānis ar ēnu. Rādītājam un cipariem, kas mainās katrā kadrā, `filter` neliek.
- Skaņas viļņus pirmajam pieskārienam un pirmajiem izpūtēja sprakšķiem pa 2 ms sagatavo `ahead()` (`src/audio.js`). Darbs, kas var pagaidīt (karjeras saglabāšana ik pa 8 s, konta kopija), iet caur `idle()` (`src/idle.js`).
- `src/trees.js` sadala koku veidus trīs grupās. Pēc katra nobrauktā metra atjauno nākamo grupu, tāpēc trīs metros atjaunojas visas. Pārceļoties uz citu vietu, visas grupas atjaunojas uzreiz. Arī krītoša koka kustība negaida savu kārtu.
- `src/instances.js` katram lietu veidam ir savs pārkārtošanas attālums, lai visi nepārkārtotos vienā kadrā.
- Pilsētas ēnu karti pārzīmē ik pēc 7-9 m un tālo ik pēc 30 m. Visos līmeņos to dara fonā, pa vienai no 4 daļām kadrā (`PARTS` failā `src/light.js`, dalījums pēc trijstūriem `src/shadow-parts.js`), un gatavo apmaina ar redzamo. Tāpēc katrai ir divas tekstūras.
- Telefonā ar 120 Hz ekrānu, kas netiek līdzi, `evenPace()` (`src/quality.js`) rāda katru otro kadru: vienmērīgi 60 ir gludāki nekā 60-120 pamīšus. Vieglajā un vidējā līmenī telefons tiecas uz 60 kadriem un tāpēc izšķirtspēju drīkst samazināt līdz 70 %. Ātrajā arī mērķis ir 60, un zemākā izšķirtspēja ir 55 %.
- Ja ar mazāko izšķirtspēju nepietiek, `viewShare()` (`src/quality.js`) pa solim pievelk miglu un ar to redzamības tālumu līdz 68 %. Migla kustas lēni (`sight` failā `src/haze.js`), tāpēc lēcienu neredz. Ja tas kadrus nepaātrina, vaina ir citur un tālums atgriežas.

No vadītāja vietas auto aizsedz vairāk nekā pusi bildes, tāpēc pilsētu aiz tā nezīmē. Telefonā auto zīmē pirmo (`early()` failā `src/speed-view.js`), tāpēc tur salonā nav kustības izplūduma. Datorā vispirms uzzīmē tikai salona siluetu (`src/cabin-mask.js`), jo kontaktēnas un izplūdums nāk pirms auto. Slēptu grupu matricas nerēķina (`scene.updateMatrixWorld` failā `src/world.js`): kas vajag slēpta priekšmeta vietu, pats sauc `updateWorldMatrix`.

Caurspīdīgam materiālam ar `DoubleSide` liek `forceSinglePass:true`, un vienu materiālu nelieto gan parastam, gan `InstancedMesh` priekšmetam (`plainMaterial('many')`). Citādi three.js katrā kadrā no jauna meklē šeiderus. Cilpās, kas iet katrā kadrā, neizmanto `Math.hypot` un pāru izjaukšanu (`const [a,b]=p`), jo tas dod darbu atkritumu savācējam.

## Spēlēt kopā un no telefona

Kad spēle atvērta no servera, katrs, kas nav istabā, uzreiz ir kopīgajā Priekulē (`roam()` failā `src/net.js`, `townOf()` failā `server/server.mjs`). Vasarai un ziemai ir sava, vienā ir līdz 16 spēlētājiem, un, kad tā pilna, atveras nākamā. Karjera, satiksme un misijas tur iet kā vienatnē (`net.room` ir tukšs, `net.town` patiess). Sacīkstēs, ainās un garāžās citus nerāda, kopīgajās sacīkstēs ([sacikstes.md](sacikstes.md)) redz tikai to dalībniekus. Zīmē tikai tuvākos līdz 290 m: datorā 15, telefonā 6, ātrajā grafikā 3 (`nearby()`), mazajā kartē visus. Ja serveris neatbild, spēle turpinās bez paziņojuma. Iestatījumos “Braukt vienam” to izslēdz.

Citu auto kustību rēķina `trail()` failā `src/net.js`. Pozīciju sūta katrs uzreiz pēc sava kadra, serveris to pārsūta 15 reizes sekundē un pieliek, cik milisekundes tā ir veca, tāpēc tīkla raustīšanās auto neraustīs. Auto rāda ar nelielu aizturi, kas katram spēlētājam pielāgojas tīklam (100-450 ms): labā tīklā ap 120 ms, sliktā vairāk. Starp pozīcijām auto iet pa līkni, nevis taisni. Visus auto rāda tajā brīdī, kuram pieder bilde (`net.picture(now)` kadra sākumā, laiks no `requestAnimationFrame`), tāpat kā paša auto. `performance.now()` kadra vidū katrreiz ir dažas milisekundes citā vietā, un tad cits auto blakus trīc. Kam savienojums iestrēdzis, tam vecās pozīcijas nekrāj, bet izlaiž.

Tālāk par 50 m (telefonā 30 vai 38 m, Ultra 75 m, `FAR` failā `src/far-car.js`) cita spēlētāja vai pretinieka auto zīmē vienkāršoti: krāsa, stikli un lukturi paliek, viss pārējais ir viens priekšmets bez attēliem. Vienkāršoto auto ģeometriju (`detail.grid<1`: riteņi, virsbūve, modeļa daļas, ēna) taisa vienu reizi katram modelim un pārējiem kopē, lai jauna spēlētāja parādīšanās neraustītu kadrus. Kopīgo daļu nemaina un neizmet, maina tikai kopiju. No importētajiem modeļiem tajā paliek tikai virsotnes, ko lieto tās trijstūri (`slim` failā `src/imported.js`). Vieglajā līmenī vienu tikko pazudušu auto patur, ātrajā nevienu (`KEEP` failā `src/peers.js`), un vienā kadrā uztaisa ne vairāk kā vienu vārdu. Jaunu auto būvē pa mazām daļām vairākos kadros, vispirms tuvāko: braucot 3 ms kadrā, tuvam auto 5 ms, stāvot 10 ms (`CALM`, `NEAR`, `STILL`), jo viss reizē datorā aizņemtu ap 0,1 s, telefonā krietni vairāk. Kad spēlētājam mainās krāsa, rūsa vai auto, vecais auto brauc tālāk, līdz jaunais ir gatavs. Kamēr auto vēl nav, `company.shape(id)` ir tukšs, un tam jābūt gatavam katram, kas to lieto. Daļas ir `carSteps()` failā `src/cars.js`, un kadrs var nākt pie katra `yield` (`src/steps.js`). Pārbaude: `node tools/testi.mjs peers`.

Virs vārda un kartes punkta krāsā redz, ar ko spēlētājs aizņemts: “Misijā”, “Sacīkstēs”, “Bēg no policijas” vai “Skatās ainu” (`DOING` failā `src/net.js`). To rāda arī istabās. Spēlētāju var izaicināt uz dragu ([sacikstes.md](sacikstes.md)).

Savai kompānijai ir istabas. Spied **L** un ieraksti vārdu. Sarakstā “Atvērtās istabas” redz nosaukumu, spēlētāju skaitu, gadalaiku un saimnieku, un ar “Iebraukt” tajā tiek uzreiz. Savai istabai var dot nosaukumu (līdz 24 zīmēm) un izvēlēties, vai tā ir sarakstā. Istabā, kuras sarakstā nav, tiek tikai ar saiti vai kodu. Sarakstu dod `/api/istabas`, tukšas istabas tur nerāda. Vienā istabā ir līdz 16 spēlētājiem. Citu auto redzami ar vārdu virs jumta un zilu punktu mazajā kartē. Auto pagaidām brauc cits citam cauri. Gadalaiks istabā ir kopīgs, un to maina istabas saimnieks. No faila atvērta spēle strādā kā līdz šim, bez tīkla.

Kas tagad spēlē, arī citās istabās vai vienatnē, redz ar **Tab**. Telefonā pieskaras skaitlim “3 spēlē” pie naudas vai pauzes izvēlnē. Sarakstā ir vārds un auto. Kas vārdu vēl raksta, sarakstā nav. Kods ir `src/live.js` un `presence` failā `server/server.mjs`.

Čats ir viens visam serverim: raksta un lasa visi, kam spēle vaļā, arī citās istabās un vienatnē. Atver ar **Enter** vai pogu pie naudas. Jauna ziņa 9 sekundes redzama virs mazās kartes, un to var izslēgt čata logā. Viena lapa var sūtīt 5 ziņas 10 sekundēs, ziņā ir līdz 160 zīmēm. Serveris atceras pēdējās 40 ziņas stundu, tikai atmiņā, tāpēc pēc izlaišanas čats sākas tukšs. Kods ir `src/world-chat.js` un `CHAT` failā `server/server.mjs`.

Telefonā spēle pirms pirmā brauciena jautā, kā stūrēt: ar divām pogām, ar ekrānā zīmētu stūri vai sverot telefonu. To var mainīt iestatījumos pie “Stūrēšana”. Sverot spēle katrā palaišanas reizē lūdz parādīt, kā telefonu tur, jo iPhone sensoru atļauj tikai pēc pieskāriena; braucot vidu nostāda ar pogu “Vidus”. Sensors strādā tikai https lapā. Kods ir `src/touch-steer.js`, pārbaude `node tools/testi.mjs touch_steer`.

Telefonā pilsētas šeiderus sagatavo pa 128 objektiem reizē. Ja pazūd 3D skats vai pārlūks nevar izveidot šeideri, spēle vienreiz pārlādējas ar grafiku “Ātra”. Režīmā “Auto” tā paliek uz nedēļu, manuālo izvēli var mainīt iestatījumos. Ja jau ir “Ātra”, līmenis norādīts adresē vai pārlūks neļauj saglabāt izvēli, atkārtotas pārlādes nav.

iPhone lapai, ko neredz, mēdz atņemt 3D skatu. Tad spēle pēc atgriešanās pārlādējas ar to pašu grafiku un vietu (`pictureLost()` failā `src/game.js`). Lapu, kas paņem par daudz atmiņas, iOS aizver bez kļūdas un atver no jauna. To pamana `phoneDied()` failā `src/device.js` pēc zīmes, kas paliek tikai pēc nokrišanas: nākamreiz ir grafika “Ātra” un ziņa, vai spēle nokrita ielādējoties vai braucot.

Grafikas līmeņi atkarīgi no ierīces. Vājākie Android telefoni (lēta videokarte, piemēram, PowerVR GE8320, Mali-G31 vai Adreno 505, līdz 2 GB atmiņas vai četri kodoli) saņem ātro, iPhone, iPad un daži Android vieglo, pārējie Android telefoni vidējo, datori pilno, bet datori ar vecu videokarti (Intel HD, GeForce GT un tamlīdzīgi, `oldCard`) vidējo. Ātrā ir vieglā ar vienkāršāku zemi un ēnām, mazāk pikseļiem un tuvāku miglu (kodā `poor`, un `light` tad arī ir patiess). Ja telefons pusminūti rāda mazāk par apmēram 48 kadriem sekundē (27, kamēr nav zināms, ka ekrāns rāda vairāk par 50), spēle to pasaka un uz nedēļu pāriet uz nākamo vieglāko. Telefonā iestatījumu pogai “Grafika” ir Auto, Ātra, Viegla un Vidēja (iPhone bez vidējās). Adresē līmeni uzspiež `?atrs`, `?viegls`, `?videjs`, `?pilns` un `?ultra`. Dators ar spēcīgu videokarti (NVIDIA RTX, GTX 16 un 1060 vai jaudīgāka, AMD RX 5600 vai jaunāka, Intel Arc, Apple Pro un Max) saņem pilno līmeni ar Ultra: bilde ir ekrāna asumā (līdz 8,4 miljoniem pikseļu, citādi līdz 2,35), virsmas, mājas un ēnas smalkākas. Ja Ultra pusminūti rāda mazāk par apmēram 42 kadriem sekundē, spēle uz nedēļu atgriežas pie parastās grafikas. Datorā iestatījumos pie “Grafika” ir Auto, Ātra, Viegla, Vidēja, Parasta, Ultra un Ultra+, un “Kadri sekundē” var ierobežot līdz 30. Ja dators ar Auto pusminūti rāda mazāk par 27 kadriem sekundē, tas uz nedēļu pāriet uz vidējo un pēc tam uz vieglo. Ja spēle datorā nokrīt vai pazūd videokarte, nākamreiz tā pati izvēlas par vienu līmeni vieglāku grafiku un to pasaka: kamēr lapa ir redzama, tā pārlūkā tur atzīmi, ko aizverot noņem (`watchCrash` failā `src/device.js`). Turpat ir “Vadītāja vieta un ekrāns”: redzeslauks, sēdekļa augstums un attālums, kā arī ekrāna liekums (1800R, 1500R, 1000R). Aprēķins ir `src/view-fit.js`, pārbauda `node tools/view_test.mjs`. Koda pusē to dod `ultra` un `pick()` failā `src/device.js`. Līmeni var uzspiest ar `?viegls`, `?videjs`, `?pilns` vai `?ultra` adresē.

Datorā to ieslēdz ar “Grafika” → “Ultra+” vai `?ultraplus`. Automātiskā izvēle paliek līdz Ultra. Ja spēle nokrīt, nākamais līmenis ir Ultra. Abi izmanto tos pašus pilsētas datus, bet katram sava saglabātā izšķirtspēja. Uz telefona Ultra+ izvēles nav.

Ar `EXT_color_buffer_float` spēle astoņos kadros nedaudz maina parauga vietu pikselī un saliek kadrus ekrāna izšķirtspējā (`src/temporal.js`, TAA). Iepriekšējo skatu pārrēķina pēc kameras un dziļuma. Pēc lēciena vai attēla izmēru maiņas sāk no jauna. Ja iekšējais izmērs nokrīt zem 68 %, pēcapstrāde atslēdzas. Auto atspulga katra skata mala ir 768 pikseļi, slapjas ielas atspulgam ir 32 soļi un saskares ēnām 5 virzieni ar 8 soļiem uz katru pusi.

Konti ir `accounts` failā `server/server.mjs`: katram savs fails mapē `/var/lib/priekule/konti`, tajā ir tikai e-pasta un paroles nospiedums (scrypt), pats progress un līdz 10 ierīču atslēgu nospiedumi. Bez mapes `STATE_DIRECTORY` konti ir izslēgti, to rāda `konti` adresē `/health`. Pārbaude `node tools/testi.mjs account`, spēles puse ir [karjera.md](karjera.md).

Saspiestos `/d/` failus serveris glabā mapē `/var/lib/priekule/faili` (`shelf()` failā `server/server.mjs`), nevis atmiņā. Tāpēc pēc izlaišanas saspiež tikai mainīto, un lapa, kas atvērta pirms izlaišanas, savas versijas failus saņem vēl 3 dienas (`KEPT`). Saspiež atsevišķs process, un pašu lapu (ap 90 MB) serveris atmiņā nepatur: servisam ir `MemoryMax`, un, to pārsniedzot, sistēma serveri nogalina. Ja lejupielāde pārtrūkst, `src/stream.js` mēģina ap 20 s, tad `loadFailure()` (`src/loader.js`) sagaida serveri un vienreiz pārlādē lapu. `/health` laukā `serveris` rāda, cik sekundes tas darbojas (`darbojas`), atmiņu MB (`atmina`) un pēdējās minūtes procesora daļu procentos (`cpu`) un ilgāko aizturi ms (`aizture`).

Serveris ir `server/server.mjs`, uzstādīšana aprakstīta failā [server/UZSTADISANA.md](../server/UZSTADISANA.md). Datorā to palaiž ar `node server/server.mjs` un atver `http://localhost:8080`. Pārbaudes: `node tools/server_test.mjs` un `node tools/two_players.mjs .work/two` (ar `season` beigās pārbauda gadalaika maiņu, ar `many` divpadsmit spēlētājus un misijas telefonā). Failus serverim savāc `node tools/pack.mjs`.
