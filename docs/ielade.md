# Sākuma lapa un ielāde

[Saistītās tēmas un testi](kopa.md)

## Sākuma lapa

Spēlēt var gan pārlūkā, gan no ikonas. Instalēšanas pamācība ir sākuma lapas sadaļā **Spēle** un pauzē pie **Iestatījumi → Spēle**. `src/install.js` pielāgo soļus ierīcei un izmanto pārlūka instalēšanas piedāvājumu tikai pēc pogas nospiešanas. Lietotnē (`display-mode: standalone` vai `navigator.standalone`), pēc instalēšanas un pēc **Man jau ir ikona** pamācību paslēpj. Izvēli saglabā šajā pārlūkā (`nfs-ikona`). Xbox konsolei ir sava sadaļa.

Datora sākuma lapas sadaļā **Vadība** redzama stūre, pedāļi, rokasbremze un spēļu pults. Kā tās pieslēgt un iestatīt, skaties [vadiba.md](vadiba.md).

Atverot spēli bez saites uz vietu vai istabu, vispirms ir sākuma lapa (`#front`). Kamēr spēlētājs raksta vārdu un iestata, fonā notiek vieglais darbs: lejupielāde, spēles koda palaišana un soļi no `src/ahead.js` (auto modeļi, zemes attēli, lapotnes, koku formas, māju virsmas, ievērojamās ēkas). Datorā sākuma lapā top arī pilsēta (`makeWorld`). Pēc tam `shadersAhead()` failā `src/world.js` sagatavo šeiderus, izmēģina tos neredzamā attēlā pa četrām lietām reizē un ārpus vieglās grafikas nosūta pilsētas tekstūras videokartei. Nospiežot **Sākt spēli** vai **Turpināt**, `warm()` pabeidz iesākto un sagatavo braucēja skatu. Telefonā pilsētu būvē tikai pēc šī klikšķa, jo citādi lapa bremzētu. Pēc klikšķa ielādes ekrāns parāda to, kas vēl nav gatavs.

- Lapa nāk kopā ar HTML pirms spēles, tāpēc `src/start-page.js` nedrīkst importēt `three`, `town.js`, `career.js`, `cars.js` vai `device.js`. Auto nosaukumus un jaunumus ieliek `tools/start-facts.mjs`.
- Iestatījumi ir tie paši, kas spēlē, ar tām pašām atslēgām. Ja pieliec jaunu, kas jāzina pirms braukšanas, pieliec arī te. `run()` tos lasa tikai pēc klikšķa. Izņēmums ir auto un tā izskats, ko prasa `makeWorld`: tāpēc saglabātās spēles maiņa vai dzēšana pēc būves sākuma lapu pārlādē (`built`), un `choose()` pēc klikšķa auto pārbauda vēlreiz.
- Gadalaiks, grafika un saglabātās spēles vieta ir fiksēta, kad spēles kods ir palaists. Pēc tam `renew()` lapu ielādē no jauna no pārlūka krātuves, un sadaļa un vārds paliek.
- Solis failā `src/ahead.js` nedrīkst prasīt ainu vai videokarti un nedrīkst paļauties uz to, ko vēl var mainīt. Katrs sākas tikai tad, kad spēlētājs 0,7 s neko nedara. Ja solis nepaspēj, pilsēta to izdara pati (`once`). Paslēptā cilnē pārlūks taimerus palaiž reizi minūtē, tāpēc tur starp soļiem gaida ar `breath()` (`src/breath.js`), nevis `setTimeout`.
- Ja spēle pati pārlādē lapu, vispirms izsauc `straight()`, citādi spēlētājs atkal nonāk sākuma lapā.
- Kļūdu ekrānu rāda tikai par pašas spēles kļūdām (`ownError` failā `src/own-error.js`). Facebook, Messenger un citu lietotņu pārlūki lapā palaiž savus skriptus, un to kļūdas iPhone agrāk aizsedza sākuma lapu. Ja braucot neizdodas viens kadrs, spēle turpina ar nākamo, bet pēc 5 kļūdām 10 sekundēs apstājas. Kas var neatbildēt, tam liek termiņu (`within`).
- Ko vecāks Safari (līdz iOS 16) neprot, pieliek `src/old-browser.js`.
- Sākuma lapas fons ir `data/start-sunset.jpg`. Serveris to izdala atsevišķā failā tāpat kā ielādes attēlus. Konts un saglabātās spēles ir augšā, iestatījumi un istabas atrodas sadaļā **Opcijas**.

### Xbox pārlūkā Edge

Ja pārlūks sevi piesaka kā Xbox, Windows Edge rāda rupju rādītāju bez skārienpunktiem vai saitē ir `?xbox`, spēle izmanto pults vadību bez telefona stūrēšanas izvēles. Automātiskā grafika sāk ar līmeni “Viegla”. Spēlētāja izvēle un saitē prasītais līmenis joprojām ir spēkā. Atpazīšana ir `src/xbox.js`, pogas un izvēlnes aprakstītas [vadiba.md](vadiba.md).

Xbox sākuma lapā iepriekš neizveido pilsētu un fonā neielādē rezerves auto un ainas. Pēc “Spēlēt” atbrīvo sākuma lapas attēlus un izvēlas 3D zīmētāju. Zemes tekstūras, aerofoto un HDR debesis sagatavo tikai tad, ja pieejams WebGL 2. Ja Edge atsaka prasītos WebGL 2 iestatījumus, spēle mēģina vēlreiz ar pārlūka noklusētajiem iestatījumiem. Ja 3D skats pazūd ielādējoties, spēle vienreiz pārlādējas ar grafiku “Ātra”.

Ja abi WebGL 2 pieprasījumi neizdodas, tikai Xbox režīmā ieslēdzas `src/basic-renderer.js`. Tas saglabā karti, auto un braucēja kameru, bet vienkāršo pilsētas skatu un ielādē ēkas pa daļām (sk. [pilseta.md](pilseta.md)). `src/webgl1-renderer.js` zīmē ar WebGL 1. Ja arī šādu kontekstu nevar iegūt, `src/software-renderer.js` zīmē trijstūrus ar dziļuma buferi un izvada attēlu caur Canvas 2D. Skata tālums ir 135 m, kokiem ir vienkāršāki vainagi, sacīkšu zīme un aplis ir vienā attēlā. Nav spoguļu atspīdumu, pēcapstrādes un filmu. Izvēlnes un instrumenti saglabā ekrāna izšķirtspēju.

Xbox konsolē `src/loader.js` izvēlas `/manifest.webmanifest?xbox`. Ja pārlūks atļauj instalēt tīmekļa lietotni, tā atver `/?xbox` un prasa pilnekrānu. Abiem manifestiem ir viens lietotnes identifikators. Pārlūka pārbaude `?xbox` imitē konsoli, pulti un instalēšanas piedāvājumu. Tā arī pārbauda braukšanu, ja pārlūks atsaka pilnekrānu un pirmo WebGL 2 pieprasījumu. Pārbaude `?xbox&atrs` atstāj tikai WebGL 1, bet `?xbox=1&atrs=1` testa laikā liedz abus WebGL kontekstus un salīdzina attēlu pirms un pēc gāzes nospiešanas.

## Pakāpeniska ielāde

Pārlūkam ar Brotli atbalstu serveris no `Priekule.html` izdala kodu un failus ar satura atslēgām `/d/`. Pirmajā reizē vajag pilsētu, darbnīcas un pagalma auto, spēlētāja auto un ievadā arī tēlus. Pārlūks var izmantot iepriekš saņemtos failus arī pēc spēles atjauninājuma. Pēc `npm run build` atsevišķi atvērtajā `Priekule.html` viss joprojām ir iekšā.

GitHub izlaidumā `Priekule.html` ir moduļu katalogs ar visas spēles SHA-256 kontrolsummu un saiti uz spēli. `tools/izlaid.mjs` to veido ar `node tools/build.mjs --catalog`. 104 MB robeža attiecas tikai uz katalogu. Paši resursi jau ir repozitorijā kā avota faili. Atsevišķiem avota failiem joprojām jāiekļaujas GitHub limitā.

Serverī `tools/izlaist.mjs` no tā paša komita būvē pilno lapu ar `--verify-catalog`. Ja kaut viens baits atšķiras, būve apstājas pirms iepakošanas. `tools/page-package.mjs` raksta pa daļām, lokālā būve joprojām ir viens bezsaistes fails. Lielāks saturs joprojām prasa vairāk vietas un atmiņas būvējot un serverī. Ierīcēm bez Brotli pilnā lejupielāde joprojām var būt liela.

Attēlus, ko rāda tikai daži grafikas līmeņi (`levelled` failā `src/stream.js`), pārējie nelejupielādē. Vispirms `src/stream.js` pieprasa lielākās no spēles kodam obligātajām daļām. Tiklīdz rindā ir vieta, tas pieprasa arī izvēlētā vai pēdējā grafikas līmeņa attēlus un aktīvās saglabātās spēles auto (`guess`). Kodu palaiž, kad saņemtas obligātās daļas. Pārējos failus spēle sagaida tad, kad tos vajag, vai pati pieprasa trūkstošos. Zemes foto un segumiem internetā ir mazākas WebP kopijas mapē `data/web`: ja maini oriģinālu mapē `data/materials`, palaid `python tools/web_images.py`. Pilnu zemes foto saņem tikai Ultra. Jaunu bildi, ko rāda tikai Ultra, pieliek sarakstam `ULTRA`.

Ielādes laikā `progress()` (`src/loading.js`) pēc aptuveni 12 ms darba dod iespēju pārlūkam apstrādāt ievadi un zīmēt (`breath()`). Sākuma lapā `pace()` apvieno īsus soļus līdz 8 ms. Tikai gaidot videokartes atbildi, lieto `wait`, lai aptauja nenoslogotu procesoru.

Šeiderus pārlūks gatavo jau būvēšanas laikā: `from()` failā `src/world.js` pēc katra moduļa sauc `early()`, un `warm()` sagaida tikai atlikušos. Tāpēc gaismas un migla (`src/light.js`) un spēlētāja auto top pirmie. Ja modulis materiālu maina pēc `from()` vai vēlāk pieliek gaismu, tā šeideri jātaisa divreiz. Ultra lapu malas tāpēc sagatavo jau pirms tam (`soften()` failā `src/post-fine.js`).

Vienā `renderer.compile()` izsaukumā viena materiāla parastajām formām parametrus gatavo vienreiz (`tools/three-caches.mjs`). Ja pa vidu šo materiālu izmanto cita veida forma, piemēram, `InstancedMesh`, nākamajai parastajai formai tos gatavo no jauna. Atjauninot Three.js, jāsalīdzina nosacījumi ar `WebGLPrograms.getParameters()`. Ēku kopas (`meshCell`) saglabā arī robežkasti, no kuras rēķina sfēras centru. Tā pati kaste vajadzīga redzamības aprēķinam.

Auto garāžās un plačos ielādes laikā nebūvē. Tos taisa, kad spēlētājs ir tuvu, vai pa vienam, kamēr atvērts “Kas jauns” vai pauzes izvēlne, un retāk, kad auto vienkārši stāv (`rest()` un `errands()` failā `src/world.js`). Arī tos būvē pa mazām daļām: visam, ko neviens negaida, kopā ir 3 ms kadrā, vieglajā grafikā 5 ms (`left()` failā `src/steps.js`). Arī dienasgaismu salonā pabeidz pēc starta, pa 2 ms kadrā, vai uzreiz, ja iekāpj salonā. Pilsētas būvēšanā nemeklē cauri visai pilsētai katrai mājai vai krūmam: tuvāko dod `near()` (`src/corners.js`).

Pēc pirmā kadra vai kad sākuma lapas soļi ir pabeigti, vienreiz palaiž `library.background()`. Tā brīvā brīdī pieprasa pa vienai daļai ar zemu prioritāti. Telefonā rindai atvēlēti 2 MiB un 8 daļas, datorā 8 MiB un 24 daļas. Skaita nesaspiestos baitus. Pārāk lielu daļu izlaiž, tā paliek pieejama pēc pieprasījuma. Sākumam vajadzīgos datus un spēlētāja izvēli šie limiti neskar. Telefonā šie baiti paliek tikai pārlūka krātuvē, nevis atmiņā (`background(false)`). Slēptā cilnē jaunus fona pieprasījumus nesāk. Datu taupīšanas režīmā (`saveData`) fona rinda izpaliek. Ja auto vai ainu vajag ātrāk, spēle to pieprasa uzreiz vai sagaida jau iesākto pieprasījumu. Fona rinda glabā tikai baitus. Modeļus un attēlus sagatavo tad, kad tos lietos. Dziesmas izvēlas mūzikas atskaņotājs.

`tools/build.mjs` iepako centra reljefa rindu starpības un HDR debesis (`tools/sky-pack.mjs`). `src/map-data.js` atjauno sākotnējos augstumus un pikseļus. Debesīm zem apvāršņa rindas neglabā, jo tur šeideris rāda tikai miglu (`HORIZON`). Videokartes formātā pikseļus `bakeSky()` pārraksta turpat uz vietas. Izlietota faila baitus `moveOut()` atlaiž, citādi modulis tos turētu līdz spēles beigām. Mērot sākuma apjomu, pieskaita lapu, vienu ielādes attēlu, kodu un saspiestās daļas līdz pirmajam kadram. Jauniem failiem serveris vispirms lieto Brotli 5, vēlāk 11. Aptuveno apjomu ar Golf 3 var izmērīt pēc `node tools/build.mjs` ar `node tools/ielade.mjs 5` un `node tools/ielade.mjs 11` (galā var pielikt `viegla`, `pilna` vai `ultra`).

**Ielādes ekrāns spēles vidū** ir `src/cover.js`. Pēc teleportācijas vai starta, kas ir tālāk par 250 m, tas stāv 0,45 līdz 2,5 s, līdz trīs kadri pēc kārtas ir ātrāki par 70 ms. Tikmēr auto un sacīkstes laiks stāv. Kopīgajās sacīkstēs tā nav, jo tur visi startē pēc viena pulksteņa. Vājā telefonā (grafika “Ātra”, arī ja tas rāda ainas) un Xbox tas pats ekrāns “Sagatavo auto…” stāv arī tad, kad stāsts iedod citu auto (`veil()` failā `src/game.js`): līdz jaunā auto šeideri gatavi, ilgākais 8 s. Tikmēr tos taisa visus uzreiz (`world.hasten()`), nevis pa vienam kadrā. Tests: `node tools/testi.mjs cover`.


## Apkaimes pa daļām

Karte aug, bet atmiņā ir tikai tas, kas ap auto. To dara `paging()` (`src/paging.js`) visās ierīcēs. Māju, sētu, ceļmalu un pagalmu formas aiz miglas pārlūks glabā ārpus lapas (`Blob`). Datorā tās atlaiž 560 m aiz miglas (`LEAVE`) un paņem atpakaļ 360 m pirms tās var ieraudzīt (`FETCH`). Telefonā robežas ir 260 un 160 m, kas pie 200 km/h dod ap 3 s ielādei. Augstām ēkām ir lielāka rezerve. Skata tālums nemainās.
- Jauna apkaime to dabū pati, ja tās fails ir sarakstā `SOURCES` un formas ir sadalītas gabalos ap 150 m. Viens gabals pa visu ciemu vienmēr paliek atmiņā.
- Prom ir tikai forma. Pats priekšmets paliek ainā, bet nav nevienā slānī (`layers.mask`), tāpēc `visible` drīkst mainīt kā parasti. Kas braucot lasa vai maina tādas formas punktus, vispirms pārbauda, vai `attributes.position.array.length` nav 0. Apgāztu lietu formas prom neiet.
- Telefonā un vieglajā līmenī modulim no `SOURCES` jābūt gatavam, kad `from()` atgriežas: `stands()` (`src/world.js`) tā formas uzreiz sapako un tālās izmet, pirms būvē nākamo. Vēlāks modulis tās nedrīkst ne lasīt, ne locīt. Kopīga forma vai masīvs ar agrāku moduli drīkst būt, tad tā paliek atmiņā (`reunite()`). Ja formu vajag vēlāk, kā Pils tornīti, to izņem no `owns()` failā `src/paging.js`.
- Kur auto sāk, uzzina tikai pēc būvēšanas, tāpēc `warm()` vispirms atnes tās vietas formas. Rīkiem, kas `makeWorld()` sauc bez `step`, viss paliek atmiņā, kā datorā.
- Pēc lēciena uz tālu vietu ielādes ekrāns gaida `world.near`, un ēnas zīmē vēlreiz, kad formas ir klāt (`late`).
- Tests: `node tools/testi.mjs paging`. Cik kadros braucot kaut kā trūka, pasaka `node tools/fps.mjs` (rinda "apkaimes").

Telefona atmiņas robežas, 3D skata atjaunošana un jaunās apkaimes mērījumi ir [telefona aprakstā](telefons.md).
