# NFS Priekule

Atver **Priekule.html** ar Chrome vai Edge. Ielāde var ilgt dažas sekundes. Visa spēle un tās dati ir vienā failā, tāpēc pēc atvēršanas var braukt arī bez interneta. Vajadzīgs WebGL 2 un grafikas paātrinājums.

![Spēles skats pie Zviedru vārtiem](Priekule_skats.png)

- **Spēlēt no GitHub:** spied **Code → Download ZIP**, izpako un atver `Priekule.html`. Instalēt neko nevajag.
- **Pārbūvēt un pārbaudīt:** vajag Node.js 22. Projekta mapē palaid `npm ci`, `npm run build` un `npm test`. PowerShell vidē raksti `npm.cmd`.
- **Piedalīties:** taisi savu zaru un PR uz `main`. Kad testi ir zaļi, uzaicināto līdzstrādnieku PR savienojas pats. Kārtība ir [CLAUDE.md](CLAUDE.md).
- **Spēlēt kopā:** `npm start` palaiž serveri adresē `http://localhost:8080`. Uzstādīšana uz Linux servera ir aprakstīta failā [server/UZSTADISANA.md](server/UZSTADISANA.md).

## Brauciens

### Decembra rīts Priekulē

Spied **K → Decembra rīts** vai atver [centru](Priekule.html?decembris#adrese=Aizputes%20iela%2014A) un [Raiņa ielu 3/5](Priekule.html?decembris#adrese=Rai%C5%86a%20iela%203%2F5). Šajā skatā ceļi izskatās mitri, koki ir bez lapām un darbojas svētku apgaismojums. Auto saķere, rekordi un spēļu istabas darbojas kā vasarā. Izvēloties **Ziema**, rotājumi paliek un ieslēdzas sniegs un sānslīde. **Vasaras lietus** (`?lietus`) maina tikai izskatu un skaņu, saķere paliek vasaras.

Pirmajā 25. decembra video redzams Galvenās un Aizputes ielas krustojums. Pēc tā precizētas veikalu fasādes un zīmes pie abām gājēju pārejām, pievienots Adventes vainags un gaismas figūras. Otrais video rāda laukumu pie Ķieģeļu ielas un veikalu ar kolonnām. [Kiwi Market](https://kiwimarket.lv/lv) norāda Raiņa ielu 3. Spēles adresēs šī ēka ir Raiņa ielā 3/5, kadastra apzīmējums 64150030008001. Kāpnes, kolonnas un jumtu forma veidota pēc video, ēkas kontūras un lāzerskenējuma. Detaļu izmēri, izkārtņu grafika, skatam slēptās fasādes un rotājumu izvietojums ir aptuveni. Stāvošie transportlīdzekļi var atšķirties no filmētajiem.

Lai ar saviem oriģinālfailiem atkārtoti izveidotu septiņu skatu salīdzinājumu, palaid `node tools/december.mjs centrs.mp4 raina.mp4`, norādot abu video ceļus šādā secībā. Vajadzīgs Chrome vai Edge un FFmpeg, kura ceļu var iestatīt mainīgajā `FFMPEG`. Failā `foto/Decembris.html` ir privātie kadri. Tie neietilpst spēles būvējumā un netiek iekļauti Git.

[Skati.html](Skati.html) rāda 13 brauciena skatus un 13 skatus pie ēkām. Izvēlies vietu ar bultiņām un spied **Braukt no šejienes**, lai atvērtu spēli uz ceļa pie redzamās ēkas. Galerija izmanto blakus esošos PNG failus. Pašu spēli var atvērt atsevišķi ar **Priekule.html**.

### Baznīcas iela un brauciens no centra uz apli

Spied **M** un kartē izvēlies **Baznīcas iela vai centrs → aplis**. Pieejamas septiņas vietas Baznīcas ielā un sešas Aizputes ielā. Galerijā katrai ir savs spēles kadrs. Ar pogu **Braukt no šejienes** auto nostājas uz ielas braukšanas virzienā. Kadra leņķis var būt pagriezts uz māju vai līkumu.

- [Baznīcas ielas sākums](Priekule.html#posms=0) pie baznīcas. Ielas ass spēlē ir 1008,3 m, VZD datos 1006 m. Iekļauts arī šaurākais austrumu posms.
- [No centra uz apli](Priekule.html#posms=7) pa Aizputes ielu. No Galvenās ielas krustojuma centra līdz apļa pieslēgumam ir 934,1 m pa spēles ceļa asi. Auto sāk nedaudz aiz krustojuma un līdz aplim nobrauc ap 921 m.
- Uz līdzenas zāles Golfs 4 piecās sekundēs sasniedz aptuveni 26 km/h un 40 sekundēs 99 km/h. Uz asfalta 40 sekundēs tas sasniedz 201 km/h, uz grants 191 km/h.

[Māju galerijā](Majas.html) ir 25 Baznīcas ielas un 28 Aizputes ielas adreses. Attēls atver spēli tuvumā. Lai galerija darbotos, atstāj tai blakus attēlus `Baznicas-majas.png` un `Aizputes-majas.png`. [Pārskatā](Maju_parbaude.csv) norādītas arī neskaidrās vietas. [Četras fasādes tuvplānā](Priekule-majas.png) ir kadri no spēles.

Abos posmos aplūkoti Google Street View skati un spēles modeļi. Pie Baznīcas 23A un 30 izvēlētajos punktos panorāmu nebija. Daļai adreses skatu priekšā ir cits nams vai koki. Baznīcas 3 nav atjaunota pēc vecā ieraksta, bet 17 saglabāts lāzerskenējumā redzamais apjoms. Baznīcas 13 VZD uzmērījums ir jaunāks par ielas skatu. Pie 26A reģistrā ir tikai 8,94 m² kontūra bez norādīta lietojuma un stāvu skaita. Tai nav piešķirts mājas modelis.

20 adrešu galveno jumtu slīpumi ir precizēti no LĢIA punktiem. 17 adresēs izmantotas 22 papildu jumtu daļas, tostarp Aizputes 17 zemais korpuss. Izbūvju logi un jumtu savienojumi ir mākslinieciska interpretācija. Baznīcas 7 otrās slīpnes forma ir aplēsta. 17 ēkām pārbaudīti 22 lieveņi, piebūves un pakāpieni, no tiem sešas konstrukcijas izvirzās ārpus agrākās kontūras un ir cieti šķēršļi.

Apdares izvēles ir `src/corridor.js`, individuālie veikalu un sabiedrisko ēku modeļi ir `src/shops.js`, `src/local-buildings.js` un `src/landmarks.js`. Izmantoti arī [Aizputes 4 attēli no 2021. gada](https://www.liepajniekiem.lv/zinas/novados/kurinaju-kurinaju-kamer-saka-degt/). Izkārtņu noformējums ir brīvi veidots. Nosaukumiem izmantoti [Kvanta](https://rilak.lv/veikali/), [Gaisma 2](https://www.1188.lv/katalogs/partikas-tirdznieciba-4530/gaisma-2-467768) un [Alko Lats](https://alko-lats.ltweb.lv/kontakti) adrešu ieraksti. Spēlē nav iekopētu panorāmu. Par ēku ārieni pieejami papildu attēli no [Liepājniekiem.lv par Baznīcas ielu 21 un 28](https://www.liepajniekiem.lv/zinas/novados/priekule-svinigi-atklats-pirmais-skiroto-atkritumu-savaksanas-laukums/) un [City24 par Aizputes ielu 7 un 7A](https://www.city24.lv/real-estate/commercials-for-sale/priekules-nov-priekule-aizputes-iela/7070683). Fotografēšanas laiks, jumta remonti un pagaidu aizsargsiets var atšķirties no pašreizējās situācijas.

Abu ielu apkaimē no LĢIA ortofoto un OSM modelēti 24 celiņi un piebrauktuves. Vēl viens ilustratīvs celiņš ved pie ieejas Aizputes ielā 6. Pēc LiDAR koriģēts 854 koku vainagu platums un pievienoti 914 iespējamie krūmu puduri. Septiņu māju priekšā izmantoti aptuveni 187 m VZD zemesgabalu robežu. Sētu esamība, izskats, daļa vārtu, logi, fasāžu apdare un ceļa remonta vietas ir ilustratīvas.

Lai atkārtotu šo datu sagatavošanu no vietējās ortofoto, kadastra un zemās veģetācijas datu krātuves, secīgi palaid `python -B tools/front_paths.py`, `python -B tools/street_canopy.py` un `python -B tools/street_yards.py`. Deviņu ēku foto avoti ir failos `data/corridor_photos.json` un `data/extra_corridor_photos.json`. Papildu aprēķiniem no lokālās datu krātuves izmanto `tools/corridor_missing.py`, `tools/corridor_roofs.py`, `tools/corridor_dormers.py` un `tools/corridor_porches.py`. Adrešu sarakstu un galeriju atjauno ar `node tools/corridors.mjs` un `node tools/houses.mjs`. Attēlus ģenerē `node tools/view.mjs` izveidotais `.work/view.html` skatā `?facades&from=0&to=25`, `?facades&from=25&to=58` un `?streets`. Pēc datu maiņas palaid `npm run build`, `node tools/audit.mjs` un `npm test`.

### Vadība

Sāc Vaiņodes ielā pie Zviedru vārtiem. Pauzē (**Esc**) vari uzreiz atvērt karjeru, garāžu, misijas, karti vai kopīgu spēli. Sadaļā **Vadība un iestatījumi** atradīsi arī tastatūras un pults pogu sarakstus. Visās izvēlnēs vari pārvietoties ar bultiņām (vai **W A S D**), izvēlēties ar **Enter** un ar **Backspace** atgriezties soli atpakaļ. Ar **C** pārslēdzies uz vadītāja vietu. Ar **H** paslēp rādītājus, ar **F** ieslēdz pilnekrānu. Lai paskatītos sāņus, turi nospiestu peles pogu un velc.

Virs 70 km/h ceļmalas pamazām izplūst, bet skata centrs, auto un rādītāji paliek asi. Palielinoties ātrumam, nedaudz paplašinās arī redzeslauks. Spied **Esc** vai **P** un sadaļā **Vadība un iestatījumi** ar slīdni **Kustības izplūdums** izvēlies efekta stiprumu. Pie **0 %** izplūdums ir izslēgts. Pārlūks saglabā izvēli nākamajam braucienam. Ja ierīcē ir ieslēgta kustību samazināšana, sākotnēji izplūdums ir izslēgts un ātrums nemaina redzeslauku.

Taustiņus var mainīt: **Vadība un iestatījumi** → **Tastatūra un pele**, uzspied uz taustiņa un nospied jaunu. Katrai darbībai var būt divi. Ja jaunais jau ir aizņemts, abas darbības samainās ar taustiņiem. Izvēle paliek pārlūkā un ir kopīga visām saglabātajām spēlēm. **Esc**, **Enter**, **Tab**, **Ctrl**, **Alt**, **F5**, **F11** un **F12** mainīt nevar, un izvēlnēs bultiņas un **W A S D** vienmēr pārvieto. Darbību sarakstu un parastos taustiņus nosaka `src/key-binds.js`, rāda `src/key-setup.js`. Tabulā ir parastie taustiņi.

| Taustiņš | Darbība |
| --- | --- |
| W vai ↑ | Gāze |
| S vai ↓ | Bremzes, pēc apstāšanās atpakaļgaita |
| A un D vai ← un → | Stūrēšana |
| Atstarpe | Rokasbremze |
| C | Skats aiz auto, salonā vai no augšas |
| X | Apskatīt stāvošu auto. Velc, lai pagrieztu kameru, un tuvini ar peles ritenīti. Sākot braukt, apskate aizveras |
| PgUp un PgDn | Gaisa piekare: auto augstāk vai zemāk, ja tā ir ielikta |
| K | Auto (atslēgtie karjeras auto) un gadalaiks (vasara, ziema vai decembra rīts) |
| O | Atvērt karjeru |
| U | Misijas |
| I | Kas jauns: atjauninājumu saraksts |
| L | Spēlēt kopā: izveidot istabu, pievienoties vai uzaicināt draugus |
| M | Karte ar 43 izvēlamām ielām, 520 adresēm, 13 posmu startiem un astoņām apskates vietām. Izvēlies ielas nosaukumu vai noklikšķini uz ceļa. Tuvini ar peles ritenīti un pārvieto karti velkot. |
| V | Salīdzināt spēli ar Google Street View kādā no 69 skatiem |
| G | Atvērt Google Maps jaunā cilnē pie auto pašreizējās vietas. Ja gribi apskatīt ielas malu, pagriez kameru ar peli un, turot nospiestu peles pogu, spied G. |
| R | Atgriezties uz ceļa vai atsākt apli |
| B | Atjaunot nogāztos objektus |
| J | Atiestatīt brauciena skaitītāju |
| T | Līgo pamatbrauciens (930 m) |
| Shift + T | Līgo ar Džokera loku (1020 m) |
| N | Ieslēgt vai izslēgt skaņu (skaļuma slīdnis ir pie skaļruņa ikonas un iestatījumos) |
| F2 | Ziņot par vietu, kas nav labi |
| Esc vai P | Pauze un vadības izvēlne |

#### Ziņot par vietu

Ja pilsētā kaut kas nav labi, spied **F2** vai spraudītes pogu augšā pa labi. Spēle apstājas un parāda bildi. Apvelc ar peli vai pirkstu to, kas nav labi, vai pieskaries punktam. Tuvini ar ritenīti, diviem pirkstiem vai **+** (līdz 10×, bildi zīmē no jauna, tāpēc tā paliek asa), bīdi ar labo peles pogu vai diviem pirkstiem. Vienā ziņojumā der sešas atzīmes, katrai ir savs numurs, krāsa un piezīme. **Atsaukt** vai **Ctrl+Z** noņem pēdējo. Ar **Nosūtīt** ziņojums nonāk Draudzības lapā (`draudziba/`), kur saimnieks to ar pogu “Salabot” nodod Claude. Bildi un datus var arī saglabāt vai nokopēt. Kamēr nav nospiests **Nosūtīt**, spēle neko nesūta, un no datora faila atvērtai spēlei šīs pogas nav.

Zem bildes ir katras atzīmes tuvplāns. Datu sākumā ir saraksts **KO LABOT**: piezīme, fails, kas to zīmē, un precīza vieta. Tālāk katrai atzīmei ir izmērs metros, apvilktā mala koordinātās, kas tajā atrodas, ēka ar sienu un augstumu, šķēršļi apkārt, komanda `tools/shot.mjs`, kas uzzīmē to pašu skatu, un saite `#skats=x,z,virziens`, kas noliek auto tajā pašā vietā. Zīmējuma nozīmi nosaka `src/place-marks.js`, tekstu `src/place-report.js`, un `src/look.js` atrod, kas ir zem zīmējuma.

#### Spēļu pults

Pievieno pulti un nospied jebkuru pogu. Der Xbox, PlayStation un citas pultis, kurām pārlūks zina standarta izkārtojumu. Pulti var pievienot un atvienot arī spēles laikā. Ja tā atvienojas braucot, gāze un stūre tiek atlaista un spēle apstājas pauzē. Ekrānā redzamie pogu nosaukumi pielāgojas pultij, un tas pats saraksts ir pauzes izvēlnē.

| Xbox | PlayStation | Braucot | Izvēlnē |
| --- | --- | --- | --- |
| Kreisā svira | Kreisā svira | Stūre, jo tālāk, jo vairāk | Pārvietoties |
| RT | R2 | Gāze, var spiest pa daļai | |
| LT | L2 | Bremzes, stāvot atpakaļgaita | |
| A | ✕ | Rokasbremze | Izvēlēties |
| B | ○ | Beigt jaudas mērījumu | Atpakaļ |
| X | □ | Iebraukt darbnīcā vai uzpildīties | |
| Y | △ | Kamera | |
| RB, LB | R1, L1 | RB (R1) ir arī rokasbremze | Kartē tuvināt un tālināt |
| Krusts ↑ ↓ | Krusts ↑ ↓ | Karjera, atpakaļ uz ceļa | Pārvietoties |
| Krusts ← → | Krusts ← → | Misijas, auto un gadalaiks | Pārvietoties |
| View | Create vai Share | Karte | Aizvērt karti |
| Menu | Options | Pauze | Aizvērt izvēlni |
| Labā svira | Labā svira | | Ritināt |

Pogas var mainīt: **Vadība un iestatījumi** → **Spēļu pults**, izvēlies pogu sarakstā un nospied jaunu uz pults. Tā pati poga to noņem, Menu atceļ. Arī te katrai darbībai var būt divas, un aizņemta poga samainās vietām. Brīvi ir arī sviru spiedieni (LS, RS) un trīs darbības bez parastās pogas: kārbas maiņa, stāvoša auto apskate un rādītāju paslēpšana. Stūre vienmēr ir kreisā svira, pauze ir Menu, un izvēlnēs pogas nemainās. Darbību sarakstu nosaka `src/pad-binds.js`.

Sarakstos (piemēram, ielu izvēlē) pirmais A atver izvēli, krusts maina vērtību, otrais A apstiprina, B atceļ. Vārdu un istabas kodu kopīgai spēlei un adresi kartē joprojām raksta ar tastatūru. Pults vibrē sadursmēs, ja pārlūks un pults to prot.

#### Stūre, pedāļi un ātrumkārba

Der MOZA R3 un citas USB stūres, pedāļi, lāpstiņas un kulises (secīgās un H), ko redz pārlūks. Tās var būt arī atsevišķas USB ierīces. Pārlūks nezina, kura ass ir kurš pedālis, tāpēc vienreiz tās jāparāda spēlei:

1. Pievieno stūri un nospied uz tās jebkuru pogu.
2. Atver pauzi (**Esc**) → **Vadība un iestatījumi** → **Stūre, pedāļi un kulise** → **Iestatīt visu pēc kārtas**.
3. Izpildi, ko prasa ekrāns. Ko tev nav, to izlaid. Iestatījumi paliek šajā pārlūkā, un katru daļu var mainīt atsevišķi. Josliņas uzreiz rāda, vai pedāļi darbojas.

Stūres leņķis tieši nosaka priekšējo riteņu leņķi. Griešanās leņķi iestati ražotāja programmā (MOZA Pit House), der 900°. Izvēlnēs lieto peli, taustiņus vai pulti.

**Spēks stūrē** (force feedback) strādā Chrome un Edge pārlūkā datorā, caur WebHID. Tajā pašā panelī spied **Ieslēgt spēku**, izvēlies stūri un atlaid to: tā nedaudz pakustas, lai spēle zinātu, uz kuru pusi stumt. Ja stūrei vēlāk iemāca citu asi, spēks izslēdzas, līdz to ieslēdz no jauna; ja tā pati ass skaita uz otru pusi, virziens apgriežas pats. Stūre velk taisni, kļūst viegla, kad priekšējās riepas slīd, kratās ārpus asfalta un rauj triecienā. Der stūres ar USB standarta spēku (PID), arī MOZA. Pauzē, citā logā un pēc 2 sekundēm bez ziņas no spēles spēks pazūd. Spēka protokols ir `src/ffb.js`, sajūta `src/feel.js`. Ar īstu stūri tas vēl nav pārbaudīts.

Spēku saņem stūres ar USB standarta spēku (PID), piemēram, MOZA, un Logitech G25, G27, G29, Driving Force GT un Driving Force Pro (tās pašas komandas kā Linux draiverī hid-lg4ff). Logitech G920 un G923, Thrustmaster un Fanatec izmanto slēgtus protokolus, tāpēc tām darbojas tikai stūrēšana un pedāļi. Firefox, Safari un telefoni WebHID neatbalsta.

**ABS** ir visiem auto. `src/dynamics.js` katrai asij atlaiž bremžu spiedienu, kad ritenis atpaliek vairāk, nekā riepa spēj izmantot, un līkumā atstāj saķeri stūrēšanai. Rokasbremze aizmugures riteņus joprojām bloķē, bet priekšpiedziņas auto šoferis to atlaiž, pirms pakaļa aiziet par tālu (`swing` failā `src/spec-golf.js`): īss rāviens ir slīde, un tikai ilgi turēta tā apgriež auto. Kad ABS strādā, zem ātruma iedegas uzraksts.

**Trases līnija** maina krāsu pēc ātruma: zaļa nozīmē brauc, dzeltena gatavojies, sarkana bremzē. Robežas katram metram aprēķina `paces()` failā `src/guide.js` no līkumiem, seguma, slīpuma un auto bremzēm.

**Manuālā pārnesumkārba** strādā arī ar taustiņiem un pulti. To ieslēdz ar **Y** vai pauzes izvēlnē: **Q** vai RB (R1) ir augstāk, **Z** vai LB (L1) zemāk, zem pirmā ir N un R. Bremze tad tikai bremzē. Sajūga pedālis nav obligāts, bez tā sajūgu spēle spiež pati, un motors nenoslāpst. Ja pārnesums ātrumam neder, sajūgs paliek vaļā.

### Autotrase “Līgo”

Spied **T** vai atver [pamatbraucienu](Priekule.html#ligo). Ar **Shift + T** var sākt [braucienu pa Džokera loku](Priekule.html#dzokers). Abi starti pieejami arī kartē ar **M**. Laiks sākas līdz ar auto kustību. Izbrauc 12 kontrolpunktus secīgi. Seko bultām un dzeltenajiem karogiem. Pie sadalījuma pamataplis ved pa kreisi, Džokers turpinās pa ārējo loku. Spied **R**, lai atsāktu izvēlēto braucienu. Katram maršrutam, gadalaikam un saglabātajai spēlei ir savs rekords.

Dārza ielā 24 starta taisne pievienojas trasei aiz finiša. Slēgtā apļa ass spēlē ir 871 m, no starta vietas līdz rūtotajai līnijai ir 930 m. Ar ārējo loku kopējā distance pieaug par 90 m. Iepriekš spēlē atzīmētais grants aplis tālāk uz ziemeļiem paliek brīvi izbraucams.

Trases kontūras un dīķi pārzīmēti pēc © LĢIA 8. cikla ortofoto (LVM GEO, EPSG:3059). Izmantots [Extempas drona video](https://youtu.be/UH4EWXmnoBU) un [LAF trases apraksts ar 2021. gada shēmu](https://www.laflicences.lv/track/5274). Reljefs balstās uz spēles augstuma datiem. Abu tramplīnu augstumi, vaļņi, riepas, tiesnešu posteņi, finiša vārti un sacensību iekārtojums ir aptuveni modelēti. Video kadri spēlē nav iekļauti.

**Līderi.** Kas spēlē no servera, pirmajā reizē ieraksta savu vārdu. Katra labākais laiks nonāk kopīgā tabulā: pauzē (**Esc**) vai kartē atver **Līderi**. Pamataplim un Džokeram, vasarai un ziemai ir atsevišķas tabulas. Vārdu maina turpat. Serveris rezultātus glabā pēc pārlūka, tāpēc telefonā un datorā tas pats cilvēks ir divās rindās. Laiku izmēra spēlētāja pārlūks, un serveris atmet tikai neiespējamos. Jaunu tabulu pievieno `BOARDS` failā `server/server.mjs` un `src/leaders.js`.

### Misijas

Spied **U** un izvēlies misiju vai **Abas pēc kārtas**. Brauc uz zilgano staru, apstājies aplī un pagaidi.

1. **Brāļu kapi.** Aizbrauc uzpīpēt.
2. **Pie Gata.** Aizbrauc uz aliem.

Katra misija sākas tur, kur beidzas iepriekšējā. Labākie laiki glabājas šajā pārlūkā, vasarai un ziemai atsevišķi. Ja brauc istabā, draugi saņem paziņojumu par izpildītu misiju.

Gatis pagaidām stāv pie bijušās stacijas. Lai pārceltu viņu vai citu misiju, maini `x` un `z` failā `src/missions.js` un pārbūvē spēli.

### Karjera

`O` vai kausa poga atver karjeru. Pirmais auto ir zaļais VW Golf 3. Pārējie auto garāžā ir slēgti arī brīvajā braukšanā un ar draugiem, līdz tos nopērc auto placī vai laimē no bosa. VW T5 Doka nāk līdzi pirmajam bosam. Kas spēlēja jau agrāk, tam tas paliek.

Vienlaikus var būt tikai četri auto, katram sava garāža pie turbo darbnīcas “Svilpe”. **K** uzreiz aizved uz garāžām: ar bultiņām ej no auto uz auto, un katrai garāžai atveras durvis. `Enter` izbrauc ar izvēlēto auto, `X` to pārdod (jāapstiprina ar otru spiedienu), `G` atver gadalaikus un visu auto sarakstu, `Esc` atgriež turp, kur brauci. Ja garāžas ir pilnas, laimētais auto gaida ārā, līdz kādu pārdod, un auto placī vecais auto jāatdod jaunā vietā. Pārdota auto cena ir puse no tā vērtības un daļa no detaļu cenas, atņemot rūsas un bojājumu labošanu. Auto, ko neviens placis nepārdod, sarakstā var atpirkt.

- **Sākums:** Tomass ir izdzēris Gata alu, un strīdu izšķir sacīkste. Jauna spēle sākas dzeltenā Hyundai Getz, pret Gati (Golf 4 spaiņu krāsā) no Gaismas caur apli un gar skolu. Pie grāvja Getzs izmet kūleni un paliek tur uz visu spēli. Tad ar T5 no apļa jāaizved alus uz Gaismu Aizputes ielā, un samaksā dod Golf 3. Kārtība un dialogi ir `src/story.js`, ierunātās balsis `src/voices/` (ElevenLabs; ja maina repliku, jāieraksta no jauna), ekrāns `src/story-mode.js`, kūlenis `src/tumble.js`. Sākumu var izlaist. Vēlreiz to izbrauc no pauzes, **Saglabātās spēles**, vai ar saiti `#sakums`.
- **Pamācība:** pēc sākuma navigatore Marta balsī izstāsta, kas jādara un kur kas atrodas: gāze un bremze, kamera, karte ar garāžām, darbnīcām un auto plačiem, karjera. Tad viņa aizved līdz tuvākajai darbnīcai (Gatis vai “Svilpe”). Kur kaut kas jāizdara, viņa pagaida, un katru soli var izlaist. Ja pa vidu atver ko citu, viņa apklust un pēc tam to pašu pasaka vēlreiz. No jauna to sāk pauzē ar pogu **Pamācība ar Martu**. Teksti un soļu kārtība ir `src/tour.js`, ekrāns `src/tour-mode.js`, ierunātās balsis `src/tour-voices/` (ElevenLabs, balss Marta, mono MP3 ar 48 kb/s; ja maina repliku, tā jāieraksta no jauna). Pārbaude: `node tools/testi.mjs tour`.

- **Melnais saraksts:** 8. Arvīds, 7. Velta, 6. Eduards, 5. Anda, 4. Ēriks un Tomass (jāpārspēj abi), 3. Gatis, 2. Klāvs, 1. Barons. Katram bosam ir divas gonkas, un jāuzvar abas, secība nav svarīga (tikai Gatim vispirms ir drags): Eduardam, Ērikam ar Tomasu un Klāvam aplis un drifts, pārējiem aplis un drags. Tad atveras auto placis vai iegūsti bosa auto, un klāt ir viena no divām slēgtām balvām: nauda vai detaļa.
- **Auto plači:** trīs, katrā nākamajā labāki auto (`src/lots.js`). "Pie Kvantas" atver Arvīds (tirkīzzaļais Golfs 3 900 €, Bora 1400 € vai sataisīta 3200 €), "Starp servisiem" atver Eduards (Golfs 4 2900 €, VW Passat B5.5 3200 €, BMW E91 3600 € vai sataisīts 5400 €), "Ziemeļu vārti" pie Gata servisa atver Klāvs (BMW E46 6500 €, sataisīts 8200 €, Stage 2 10 900 €, Audi TT 1.9T 7600 €, BMW 540i E39 8900 €, policijas Škoda Superb 16 900 €).
- **Laimējamie auto:** Volvo XC60 (Velta), Audi 80 quattro (Anda, ar Stage 2), BMW E46 Touring (Ēriks un Tomass), Audi S4 B5 (Gatis) un Mercedes CLS 500 (Barons). Tos nopirkt nevar. Aplī Gatis brauc ar savu Golfu 4, dragā ar Audi.
- **Lai izaicinātu bosu,** jāuzvar parastās sacīkstēs: pirmajiem diviem bosiem vienā, nākamajiem trim divās, pēdējiem trim trijās. Prasības, balvas un secība ir `src/career.js`.
- **Sacīkstes:** trases atrodas `src/routes.js`, pretinieki `src/rivals.js`, un viņu auto kustina tas pats `drive()`, kas spēlētāja auto. Pretinieka ātrums katram spēlētāja auto ir `src/balance.js`. To raksta `node tools/balance.mjs`, ar rokām failu nemaina. Ja mainās auto fizika vai trase, to palaiž no jauna (visam ap 4 līdz 9 minūtēm, vienam bosam: `node tools/balance.mjs barons`). Bosu jauda nav atkarīga no spēlētāja auto: viņu detaļas ir `src/boss-cars.js`, zirgi no tām izriet tāpat kā spēlētājam, un `balance.mjs` meklē tikai to, cik labi viņi brauc (`AIM` ir auto, ar kuru labs braucējs bosu tikko pārspēj). Riepas visi bosi maina paši (`shod` tajā pašā failā): ziemā radzes, dragā sliki (tās pašas trases riepas, ko pārdod “Ašās riepas”), aplī parastās. Ziemā no Eduarda uz augšu balanss rēķina, ka radzes ir arī spēlētājam. Gata Golfs ir vienīgais, kas stiprāks, nekā spēlētājs var uztaisīt. Svešinieku jauda pielāgojas, un `LEAST` ir, cik no sava auto īstās jaudas viņiem vienmēr paliek. `bold` failā `src/rivals.js` ir, cik cieši viņš seko, cik vēlu bremzē un vai aizsedz malu, no kuras tu nāc.
- **Pretinieku grūtība:** iestatījumos Viegli, Normāli vai Grūti, kopīga visām saglabātajām spēlēm. Skaitļi ir `src/difficulty.js`: braucēja drosme un kļūdas, motors, riepas un drifta punkti. `src/balance.js` ir taisīts Normāli, un tur nekas nemainās. Sākuma stāstu un policiju grūtība neskar.
- **Ceļvedis "Kā dabūt auto":** pauzē un iestatījumos. Rāda nākamo soli un ceļu uz katru auto. Teksti (`src/car-guide.js`) paši izriet no `src/career.js` un `src/lots.js`, ar roku tur nekas nav jāpapildina.
- **Drags:** 402 metri pa taisni. Luksofors (`src/drag.js`) iedegas, kad turi rokasbremzi, un aizbrauc, kad to atlaid pēc zaļās. Divi pāragri starti ir diskvalifikācija. Kamēr rokasbremze turēta, gāze griež motoru brīvgaitā: no zaļās zonas (`startZone`) auto aizrauj, no sarkanās riteņi izgriežas. Pilnpiedziņai zaļā ir 36 % no apgriezienu skalas, aizmugures piedziņai 20 %, priekšpiedziņai 17 %. Augšup katrs slēdz pats (Q, pultī RB, telefonā poga): zaļajā zonā ātri, par agru vai sarkanajā lēni. Pretinieks brauc pēc tiem pašiem noteikumiem (`gears()` tajā pašā failā): tur rokasbremzi, uzgāzē un slēdz pats, un ar iespēju `miss` (`src/rivals.js`) kļūdās startā vai pārslēdz sarkanajā. Arvīdam tā ir 42 % katrā reizē, Baronam 6 %. Rezultātos redz, ko viņš sabojāja. Katrs brauc savā joslā, un pretinieka riepas sniegā (svešiniekiem arī jaudu) katram spēlētāja auto aprēķina `node tools/balance.mjs arvids2 velta2 gatis2 barons2` (ap 20 sekundēm). Rezultātos ir arī tavs 0–100 km/h, skaitīts no brīža, kad auto sakustas. Pieci dragi ar svešiniekiem (`drags1` līdz `drags5`) ir parasto sacīkšu sarakstā, un to pretinieki `balance.mjs` ir `rihards2 lauma2 vilnis2 kristaps2 darjus2`.
- **Drifts:** 90 līdz 120 sekundes pa trasi ar betona barjerām un riepu kaudzēm (`src/drift-tracks.js`, zīmē `src/drift-walls.js`), kas lidlaukā stāv tikai sacensību laikā. Aiz sienām stāv skatītāji (vietas `src/drift-fans.js`, zīmē `src/drift-crowd.js`, cilvēki `src/onlookers.js`, tie paši, kas Līgo trasē). Pretinieku auto tur nav, skaita tikai viņu punktus. Eduardam "Eduarda līkloči" (648 m no skrejceļa gala ap angāra laukumu līdz strēlei aiz ceļa, ar finišu, zīmēta ar roku, `src/drift-drawn.js`), Ērikam ar Tomasu "Lielais astotnieks" (613 m, puse skrejceļa un astotnieks pie angāra), Klāvam "Viss lidlauks" (1035 m, viss skrejceļš un angāra laukums). Svešiniekiem ir vēl trīs: "Skrejceļa cilpa" (416 m, 60 s, iesācējiem), "Angāra astotnieks" (179 m, 60 s, šaurs) un "Viss lidlauks otrādi". Punktus (`src/drift.js`) dod leņķis, ātrums, drifta garums un tuvums sienai: no 5 metriem ×1, pie pašas sienas ×4. Skaita tikai uz asfalta un tikai ceļu uz priekšu, tāpēc riņķot uz vietas nav vērts. Kamēr auto berzējas gar sienu, punktu nav, un stiprs trieciens iesākto driftu nodzēš. Bosa punkti ir 1,2 līdz 2 reizes vairāk, nekā tajā trasē ar to pašu auto savāc labs braucējs, bet ne vairāk par to, ko izdara viens no simta (`src/drift-par.js`, raksta `node tools/drift_par.mjs`; tikai jaunai trasei `node tools/drift_par.mjs cilpa`), un svešiniekiem no 0,8 līdz 1,8 reizēm.
- **Līgo trases boss:** pēc otrā uzvarētā bosa atveras sacīkste ar Zīviju: trīs apļi pa granti (`ligoRoute` failā `src/routes.js`). Viņš startē pirmais, sedz iekšpusi un ir ātrāks par visu, ko var nopirkt. Viņa auto nav atkarīgs no spēlētāja auto, tāpēc `src/balance.js` viņa nav. Melnajā sarakstā viņš neskaitās. Pārbaude: `node tools/testi.mjs ligo`.
- **Parastās sacīkstes:** piecas trases (trīs tikai tumsā), pieci dragi (divi tikai tumsā) un pieci drifti (divi tikai tumsā, bez policijas) ar svešiniekiem. Tās atveras pakāpeniski.
- **Radari:** sacīkste `radars1`, kurā uzvar lielākā ātrumu summa, nevis pirmais finišā. 1 km/h ir 1 punkts, radaros pēc līkuma 1,25. Vienu sekundi pēc pirmā finiša pārējiem sāk iet nost 5 punkti sekundē (`LATE` failā `src/rivals.js`). Tāpēc sacīkste turpinās, līdz finišē visi; pogu “Negaidīt pārējos” var spiest uzreiz. Radaru vietas (metri no starta un punktu vērtība) ir trases plānā `src/routes.js`. Ceļmalā nekā nav: 300 m pirms radara sāk pīkstēt detektors, arvien biežāk (`warning` turpat), un pie radara ir zibsnis, foto skaņa un zīme ekrānā. Pretinieki `balance.mjs` ir `ilze ivo`.
- **Policija:** pieci līmeņi (`src/police.js`). Patruļa brauc ar Škoda Superb: līdz tā tevi ierauga, tā izmanto visus 400 ZS, pēc tam tik, lai aizmukt var ar katru auto. Bākugunis ir `src/police-lights.js`. Brīvajā braukšanā to izsauc tikai notriekti koki (trīs īsā laikā), nakts sacīkstē avārijas un pārāk ilgs brauciens. Ja noķer, jāmaksā sods pēc līmeņa. Par aizmukšanu punktu nav. Misijās, “Līgo” aplī un draugu istabās brīvās braukšanas policijas nav.
- **Krāsotava:** Gata krāsotavā “Pulveris” blakus turbo darbnīcai “Svilpe” auto var pārkrāsot (300 €, 14 krāsas) un salabot virsbūvi no rūsas (6 € par procentu). Rūsa aug braucot, ziemā trīsreiz ātrāk, un braukšanu nemaina. Salabotam auto tā vairs neatgriežas. Buferi nerūsē. Turpat zem auto var uzlikt neonu (400 €, 9 krāsas). Pēc tam krāsu maina vai gaismu izslēdz bez maksas. Krāsu, rūsu un neonu redz arī citi istabā.
- **Garāžas:** pretī “Svilpei” ir sešas garāžas saviem auto. Iebrauc brīvā, apstājies, spied **E** un izvēlies, ar ko brauksi tālāk. Caur stiklotajām durvīm redz, kas iekšā, un pie ēkas durvis atveras pašas. Aizņemtas garāžas priekšā **E** paņem tur esošo auto, un vecais paliek savā vai brīvā garāžā. Krāsu, detaļas, rūsu un degvielu katrs auto saglabā. Garāža paliek tam pašam auto arī tad, kad tas izbraucis. Ēka un durvis ir `src/garages.js`, vadība `src/garage-mode.js`.
- **Gaisa piekare:** tajā pašā servisā (800 €, katram auto sava). Augstumu maina ar slīdni servisā vai ar PgUp un PgDn jebkur, no pašas zemes līdz 18 cm augstāk. Zemāko vietu `src/cars.js` izmēra katram modelim, lai virsbūve neietu ceļā. Mainās tikai izskats, to redz arī citi istabā.
- **Riepas:** servisā “Ašās riepas” Baznīcas ielas 18 pagalmā ir sporta riepas (600 €), trases riepas (1800 €) un radžotās ziemas riepas (900 €). Tās pieder tam auto, kuram pirktas, un vasaras komplektus pēc tam maina par velti. Riepas maina tikai saķeri (`tyres` failā `src/tuning.js`). Bremzēšanas ceļš, ātrums līkumos un ieskrējiens izriet no tās `src/dynamics.js`. Radzes strādā tikai ziemā, un tad vasaras komplekts neko nedod.
- **Uzlabojumi:** turbīna +7 %, sprauslas +5 % un čips +4 līdz +15 %, kopā ne vairāk par +27 %. Mercedes un BMW 540i turbīnas un sprauslu vietā turbo darbnīcā ir kompresors (4500 €, +38 % un klāt čips). Darbnīca rāda tikai to, kas der auto, ar kuru atbrauc. Katru var iegūt tikai savā darbnīcā un tikai tam auto, ar kuru tur esi. Turp var aizbraukt vai pārcelties ar karti. Jauns čips aizstāj veco. Lielākas detaļas stājas parasto vietā: lielā hibrīdturbīna (2200 €, +12 %, iegriežas vēlāk) un lielās High-Flow sprauslas (1600 €, +9 %). Ar abām Gatis var uzlikt Stage 2 (1200 €): nejauši +30 līdz +45 % no rūpnīcas jaudas vecā čipa vietā. Mercedes un 540i turbīnas nav, tiem hibrīda vietā skaitās kompresors. Ar čipu vai Stage 2 benzīna auto (Audi S4, Audi TT, Passat, Mercedes un 540i) pēc kārtīgas gāzes, to atlaižot, nosprakšķ un izšauj liesmas, jo lielāki apgriezieni, jo vairāk reižu: no sarkanās zonas 4, no ap 5000 apgr./min 2 (`src/backfire.js`, `src/flames.js`, skaņa `src/bang.js`), ar taisno izpūtēju skaļāk. Pēc pirmā čipa Gatis katram auto vienreiz pajautā, ko darīt pie sarkanās zonas: benzīna auto liesmas vai hardcut, dīzelim hardcut vai gludi. Izvēle paliek arī pēc nākamajiem čipiem, un pie Gata to var pārslēgt bez maksas (`characters` failā `src/tuning.js`). Bez hardcut degvielu pie maksimālajiem apgriezieniem samazina vienmērīgi (`limiter.soft`), un ieskrējiens no tā nemainās. Pārbauda `node tools/backfire_test.mjs`. Taisnais izpūtējs (500 €) turbo darbnīcā der visiem auto: jaudu tas nemaina, tikai skaņu, un kluso var bez maksas atlikt atpakaļ. Golfam un Borai tur ir arī 4Motion.
- **Lēciens pāri aplim:** apļa vidus ir 1,3 m augsts paugurs (`src/jump.js`). No aptuveni 45 km/h auto no tā paceļas gaisā. Attālums izriet no ātruma, slīpuma un gravitācijas, skaitļus rāda `node tools/jump_test.mjs numbers`. Pretinieki un satiksme brauc apkārt.
- **Darbnīcā:** apstājies aplī un nospied `E`.
- **Degviela:** dīzelis 1,65 €/l, benzīns 1,72 €/l. Čipots dīzelis tērē vairāk. Bez naudas un ar gandrīz tukšu bāku uzpilda uz krīta.
- **Diena:** 24 minūtes braukšanas.
- **Saglabātās spēles:** pauzē, trīs vietas (`src/saves.js`). Katrā ir sava karjera, auto, rekordi un spoki, iestatījumi ir kopīgi. **Sākt no jauna** notīra tikai to vienu.
- **Testēšanai:** atver spēli vienreiz ar `Priekule.html#testi`. Tad saglabātajās spēlēs var izvēlēties, no kurienes sākt jauno: pie jebkura bosa vai ar visiem pārspētiem, ar 100 000 €.
- **Progress:** glabājas tikai šajā pārlūkā (`priekule.karjera`, otrajai un trešajai spēlei `priekule.s2.karjera` un `priekule.s3.karjera`). Vecā karjera saglabā naudu, pārspētos bosus un visus auto, arī Boru. Divi jaunie bosi tai skaitās uzvarēti. Kas Eduardu jau bija pārspējis un ticis tālāk, tam uzvarēta skaitās arī Anda, un viņas Audi 80 ir klāt.

Pārbaudes: `node tools/race_check.mjs` izbrauc visas sacīkstes bez ekrāna, `node tools/police_test.mjs show` parāda pakaļdzīšanās. Vājā datorā pārlūka testu paātrina `SMOKE_FAST=1`.

### Atjauninājumi
Spēlētājiem redzamais saraksts “Kas jauns” ir failā `src/updates.js`. Pirms katras izlaišanas pievieno tam augšā jaunu versiju latviski. Kas spēlējis iepriekšējo versiju, vienreiz saņem paziņojumu.

### Auto un ziema
Spied **K** un ar bultiņām izvēlies garāžu. BMW E46 pamatā ir Ricy (ngon_3d) modelis [BMW E46 MSport](https://sketchfab.com/3d-models/none-614c2f1660474178a1d4717b7492d1c7), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Spēlei pielāgota virsbūve, lukturi, spoguļi, krāsojums un salons. VW Golf 4 virsbūves pamatā ir Tahminayeasminmony [Volkswagen Golf 4 Custom](https://sketchfab.com/3d-models/volkswagen-golf-4-custom-fff6e25cc4f44fb9bfce09568cfd3d64), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Spēlei pielāgots virsbūves augstums, platums, buferi un apdare. Lukturi, riteņi, numurzīmes un salons veidoti spēlei. Melnais VW Bora ir Merc_TV (szymonpasterczyk734) modelis [Volkswagen Bora/Jetta MK4 2005](https://sketchfab.com/3d-models/volkswagen-borajetta-mk4-2005-cd7b81c9b9434216ab27d1ea198f236e), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Spēlei mainīti izmēri, augstums, materiāli un lukturu gaismas, izņemts viss no ārpuses neredzamais, pievienotas riepas un numurzīmes. Izvēle saglabājas. Mainot gadalaiku, spēle pārlādējas un auto paliek tajā pašā vietā. Ziemu var atvērt arī uzreiz ar adresi `Priekule.html?ziema`.

Volvo XC60 D4, Mercedes-Benz CLS 500 C219 un baltais VW Transporter T5 Doka ar kravu ir iekļauti `src/vehicles.mjs`. Volvo un Mercedes virsbūves veidotas pēc fotogrāfijām. T5 kabīnes pamatā ir Merc_TV (szymonpasterczyk734) modelis [Volkswagen Transporter MK5 T5 2003-2015](https://sketchfab.com/3d-models/volkswagen-transporter-mk5-t5-2003-2015-4607a5419ce24474a1471350162337ea), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Furgons pārveidots par dubultkabīni, mainīti izmēri, aizmugurējās durvis, lukturi, reste, spoguļi, apdare un materiāli. Kabīne pagarināta par 30 cm, aizmugures ass un kravas kaste pārvietotas par 30 cm. Garenbāze ir 3,70 m. Riteņi, kravas kaste, paletes un lielmaisi veidoti atsevišķi.

Spēlē apskatāmi arī [Volvo XC60 D4](Priekule.html#auto=xc60), [Mercedes-Benz CLS 500](Priekule.html#auto=cls500) un [VW T5 Doka](Priekule.html#auto=t5). Spēles parametri ir `src/specs.js`. Izvēlēts [D4 Drive-E](https://www.volvocars.com/de/media/press-releases/C3EB155700176063/) ar priekšpiedziņu, [CLS 500 C219](https://manuals.plus/m/247b5cdaf569d1adc145b5e02614eed01806c985d06eaa42a96035eeea3de25d.pdf#page=30) ar 5,0 l benzīna V8 un [T5 2,0 TDI](https://autocatalogarchive.com/wp-content/uploads/2019/07/VW-T5-Transporter-2012-EU.pdf#page=36) ar priekšpiedziņu. T5 masa kopā ar kravu spēlē pieņemta 2850 kg. Salona skatā visiem trim izmantots spēles instrumentu panelis.

Tumši zilo Audi S4 B5 Avant laimē no Gata, ar viņa turbīnu, sprauslām un čipu. Virsbūve, lukturi, *Avus* diski un salons ir zīmēti spēlei ar kodu (`src/audi-s4.js`, `src/audi-interior.js`) tāpat kā BMW E91, bez gatava modeļa. Izmēri ir rūpnīcas: 4,488 × 1,733 × 1,396 m, garenbāze 2,607 m. Krāsa ir *Santorin* zilā (LZ5K), tonis pieskaņots pēc fotogrāfijām. Dzinējs, pārnesumi un pilnpiedziņa ir `src/spec-s4.js`: 2,7 l V6 ar divām turbīnām, 265 ZS, 400 Nm, seši pārnesumi, *quattro* ar Torsen, kas vienmēr dod 40 % griezes momenta priekšai un 60 % aizmugurei. Dati ņemti no [km77](https://www.km77.com/coches/audi/a4/1999/avant/s4/s4-avant-27-biturbo-quattro-6-vel/datos) un [auto-data](https://www.auto-data.net/en/audi-s4-avant-8d-b5-2.7-biturbo-v6-265hp-quattro-4263).

Sudrabaino Audi TT 1.9T pārdod "Ziemeļu vārtos". Virsbūve un diski ir no ngmodels modeļa [3D AUDI TT 2001](https://sketchfab.com/3d-models/3d-audi-tt-2001-dcc020506cc1410f8c9f55797fa85db8), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), pārveidoti ar `tools/tt.mjs`. Lukturi, salons, bremzes un riepas ir zīmēti spēlei (`src/tt.js`). Dzinējs, sešu pārnesumu kārba un pilnpiedziņa ir `src/spec-tt.js` (īstajam ir *Haldex*, spēlē *quattro* vienmēr velk 40/60 kā S4): 1,9 l benzīna turbo, 230 ZS, 320 Nm. Griezes momenta līkne, saķere, atsperes un bremzes ir aplēses.

Tirkīzzaļo VW Golf 3 par 900 € pērk placī "Pie Kvantas". Piecdurvju virsbūve ar melnām arkām un līstēm, lukturi, piecu spieķu diski, lūka un salons ir zīmēti spēlei ar kodu (`src/golf3-turquoise.js`), bez gatava modeļa. Garums ir 4,020 m, platums ar arkām 1,711 m, augstums 1,416 m, garenbāze 2,475 m. Dzinējs un ritošā daļa ir tā pati, kas zaļajam Golfam 3 (`golf3t` failā `src/specs.js`): 1.9 TDI, 90 ZS, 202 Nm. Ja kādreiz ieliek citu dzinēju, palaid `node tools/balance.mjs` un `node tools/drift_par.mjs`.

Sudrabaino VW Passat B5.5 sedanu ar 1.8 T dzinēju pērk placī "Starp servisiem" tādu, kādu to izlaida rūpnīca. Virsbūve, lukturi, diski un salons ir zīmēti spēlei ar kodu (`src/passat.js`, `src/audi-interior.js`), bez gatava modeļa. Izmēri ir rūpnīcas: 4,703 × 1,746 × 1,462 m, garenbāze 2,703 m. Dzinējs un pārnesumi ir `src/spec-passat.js`: 1,8 l ar turbīnu, 150 ZS, 210 Nm, pieci pārnesumi, priekšpiedziņa. Dati ņemti no [auto-data](https://www.auto-data.net/en/volkswagen-passat-b5.5-1.8-turbo-20v-150hp-43080) un [kārbas 01W tabulas](https://workshop-manuals.com/skoda/superb/power_transmission/gearbox_01w/012/technical_data/identification_of_the_gearbox/identification_characters_aggregate_assignment_ratios_capacities/). Tur minētais ieskrējiens līdz 100 km/h ir 9,2 s, spēlē iznāk 9,4 s.

Ķiršsarkano Audi 80 (B4) sedanu var laimēt no Andas, melnā saraksta 5. vietā. Virsbūve, lukturi, diski un salons ir zīmēti spēlei ar kodu (`src/audi80.js`, `src/audi-interior.js`), bez gatava modeļa. Izmēri ir rūpnīcas: 4,482 × 1,695 × 1,408 m, garenbāze 2,597 m. Dzinējs un pārnesumi ir `src/spec-audi80.js`: 2,3 l benzīna piecu cilindru motors bez turbīnas, 133 ZS, 186 Nm, pieci pārnesumi un *quattro* pilnpiedziņa. Spēlē iznāk 0-100 km/h 10,7 s un 209 km/h.

No tā paša korpusa ir Līgo trases bosa rallijkrosa auto (`audi80rBody` un `audi80r` tajos pašos failos): platas arkas, spārns, baltdzeltens krāsojums ar 21. numuru, ap 430 ZS, īsi pārnesumi un grants riepas. Uz grants 0-100 km/h iznāk 4,4 s. Spēlētājs to dabūt nevar. Krāsojums sekots īsta auto bildēm, bet vārds, uzraksti un jaudas skaitļi ir izdomāti.

Valsts policijas Škoda Superb III pērk placī "Ziemeļu vārti" par 16 900 €. Tas ir ātrākais auto spēlē, un ar tādu pašu brauc arī patruļa. Liftbeka virsbūve, svītras, uzraksti, bākugunis, lukturi, diski un salons ir zīmēti spēlei ar kodu (`src/superb.js`, `src/audi-interior.js`), bez gatava modeļa. Izmēri ir rūpnīcas: 4,869 × 1,864 × 1,469 m bez bākugunīm, garenbāze 2,841 m. Krāsojums pieskaņots pēc [LSM ziņas par jaunajiem policijas auto](https://eng.lsm.lv/article/economy/transport/latvian-state-police-show-off-new-cars.a482898); aizmugures svītras ir izdomātas pēc priekšējo parauga. Dzinējs ir `src/spec-superb.js`: 2,0 l TSI ar lielāku turbīnu, 400 ZS (rūpnīcā 280), 540 Nm, septiņi pārnesumi un pilnpiedziņa. Spēlē iznāk 0-100 km/h 4,8 s un 303 km/h.

Tumši zaļais BMW 540i E39 ar M Sport paketi par 8900 € pērk placī "Ziemeļu vārti", rūpnīcas stāvoklī. Virsbūves, lukturu un aiz stikliem redzamā salona pamatā ir Black Snow (BlackSnow02) modelis [BMW E39 Free](https://sketchfab.com/3d-models/bmw-e39-free-531a5a93da5d493d9918eb36f011c20d), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Spēlei tas vienkāršots (`tools/e39.mjs`), M5 emblēmas un četru izpūtēja galu vietā ir 540i uzraksts un divi gali kreisajā pusē (`src/bmw-e39.js`). Diski, riepas, bremzes un vadītāja vietas panelis ir no spēles BMW E46. Dzinējs ir `src/specs.js`: 4,4 l V8 (M62TU), 286 ZS, 440 Nm, seši pārnesumi, aizmugures piedziņa, 0-100 km/h spēlē 6,3 s (rūpnīcas dati 6,2 s). Turbo darbnīcā tam der kompresors un taisnais izpūtējs.

#### Auto apskate

Ar `npm run bmw` izveido piecu auto apskati failā `.work/BMW.html`. Kreisajā augšējā stūrī izvēlies kādu no trim sākotnējiem garāžas auto vai diviem karjeras pretinieku universāļiem. Izvēlies **Priekša** vai **Aizmugure** un tad **Tuvplāns**, lai pārbaudītu attiecīgo lukturi. Ar **Gaismas** un **Bremzes** vari pārbaudīt apgaismojumu. Krāsojuma izvēle, riteņa apskate, salīdzinājums ar foto un 3D modeļa lejupielāde ir pieejama BMW E46 sedanam.

Ar BMW E91 un E46 Touring sacīkstēs brauc pretinieki. Salīdzinājumam izmantoti [E91 priekšpuses](https://commons.wikimedia.org/wiki/File:BMW_3er_Touring_(E91)_Facelift_front_20100725.jpg) un [aizmugures](https://commons.wikimedia.org/wiki/File:BMW_3er_Touring_(E91)_Facelift_rear_20100725.jpg) foto un [2004. gada BMW Touring katalogs](https://autocatalogarchive.com/wp-content/uploads/2016/05/BMW-Serie-3-Touring-2004-GER.pdf).

Atvērt apskati pašā spēlē var arī ar [VW Golf 4](Priekule.html#auto=golf) saiti. Tā nemaina saglabāto auto izvēli. Golfam kā vizuāli paraugi izmantoti arī [priekšskata](https://commons.wikimedia.org/wiki/File:2002_Volkswagen_Golf_GT_TDi_1.9_Front.jpg) un [aizmugures](https://commons.wikimedia.org/wiki/File:2002_Volkswagen_Golf_TDI_1.9_Rear.jpg) foto. Stāvvietās ir trīs virsbūvju formas ar vienkāršāku ģeometriju lielākā attālumā. To logi atstaro apkārtni, saloni nav modelēti.

#### BMW apskate un modeļa sagatavošana

1. Palaid `npm run bmw` un atver `.work/BMW.html`. Velc ar peli vai pirkstu, tuvini ar ritenīti vai diviem pirkstiem. Izmēģini gaismas un bremzes. Poga **Salīdzināt** parāda spēles modeli līdzās [zilā sedana foto](https://commons.wikimedia.org/wiki/File:BMW_E46_4_LCI_3_Series_M_Sport_Topaz_Blue_Metallic_%2815%29.jpg). Ar **Tuvplāns** pagriez kameru ap lukturi un spied **Salīdzināt**, lai pārbaudītu [luktura detaļas](https://commons.wikimedia.org/wiki/File:BMW_E46_4_LCI_3_Series_M_Sport_Topaz_Blue_Metallic_%2827%29.jpg). Abi fotoattēli mapē `tools/reference` ir nemainīti Wikimedia Commons 960 pikseļu attēli. Autors ir Damian B Oh, licence [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Attēli paredzēti tikai salīdzinājumam.
2. Ar **Braukt Priekulē** atver blakus esošo `../Priekule.html` izvēlētajā krāsā. Saite `Priekule.html#bmw=zils` atver apskati arī tieši. Krāsa attiecas uz šo skatījumu. Pilnās kvalitātes režīmā, sākot stāvoša BMW apskati, spēle vienreiz uzņem apkārtni atspīdumiem. Braucot un vieglajā režīmā tiek izmantota kopīga [Tief Etz](https://polyhaven.com/a/tief_etz) panorāma (Adrian Kubasa, CC0).
3. Lai labotu ģeometriju, apskatē lejupielādē GLB. Rediģējamu ainu ar kameru un apgaismojumu izveido `blender -b --python tools/car_blender.py -- BMW-E46-zils.glb BMW.blend`. Ar Blender 4.5 Python moduli var lietot arī `python tools/car_blender.py BMW-E46-zils.glb BMW.blend`. Izvēles parametrs `--hdri tief_etz_4k.hdr` pievieno panorāmu. Eksporta materiāli aptuveni atveido spēles krāsojumu. Lukturu darbību un atspīdumus vērtē pārlūkā.
4. Lai atjaunotu spēles ģeometriju no sākotnējā Ricy GLB, secīgi palaid `node tools/car_model.mjs modelis.glb bmw` un `node tools/car_ao.mjs bmw`. Pirmais rīks izmanto sākotnējos materiālu un detaļu nosaukumus. Apskates GLB ir jau salikts auto ar citu uzbūvi. Cita modeļa importam jāapraksta tā materiāli un riteņi, jānorāda asu attālums un jāpārbauda abi detalizācijas līmeņi. Virsmu un gaismu iestatījumi ir failos `src/car-finish.js` un `src/bmw-lamps.js`.
5. Ja vajag detalizētāku fonu tikai apskatei, no lejupielādētas HDR panorāmas ar FFmpeg izveido attēlu `node tools/car_probe.mjs tief_etz_4k.hdr .work/probe.jpg 4096` un palaid `npm run bmw -- .work/probe.jpg`. Spēles kopiju atjaunina `npm run build`. Pēc izmaiņām palaid `npm test`.

#### Diski un riepas

Ar **Ritenis** apskati priekšējo riteni, ar **Stūre** pagriez to, lai redzētu protektoru. **Salīdzināt** rāda zilā sedana taisni novietotu riteni līdzās [Damian B Oh fotoattēlam](https://commons.wikimedia.org/wiki/File:BMW_E46_4_LCI_3_Series_M_Sport_Topaz_Blue_Metallic_%287%29.jpg). Attēls `tools/reference/e46-wheel.webp` ir šīs fotogrāfijas fragments WebP formātā ar [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) licenci. Ar **Priekša** atgriezies skatā uz visu auto.

Spieķu profilu un rumbas formu nosaka `src/bmw-rims.js`, gumijas profilu, uzrakstus un protektoru veido `src/bmw-tyres.js`. Izmēri ņemti no [BMW E46 M Sport tabulas](https://myair-bdr.bmwgroup.com/static/manual/RadReif/RadReif/00/M-GmbH/MJ2005/e46_msport_2005.htm). Priekšā ir 225/40 R18 un aizmugurē 255/35 R18. Diska forma pielāgota pēc foto. Bremžu disku diametri ir 325 un 320 mm atbilstoši [Brembo katalogam](https://www.bremboparts.com/europe/en/catalogue/bmw-3-e46-330-d/000017351-1). Abām asīm izmantota viena stiprinājuma plakne. `src/bmw-brakes.js` veido rotējošu disku un atsevišķu suportu. Pēc riepu izmēru maiņas atjauno arku ēnas ar `node tools/car_ao.mjs bmw`.

Ziemā ceļš ir slidens. BMW ir aizmugures piedziņa, tāpēc ar gāzi līkumā tas iet sānslīdē. Golfam ir priekšas piedziņa, tā aizmuguri palaiž rokasbremze (Atstarpe). Lai noturētu driftu, stūrē slīdes virzienā un turi gāzi. Punkti aug ar leņķi, ātrumu un ilgumu, sadursme tos dzēš. Trasei “Līgo” ziemā ir atsevišķs rekords.

Sniegs un riepu pēdas `src/snow.js`, gadalaiks `src/season.js`, vējš `src/wind.js`, lietus un slapjš asfalts `src/rain.js`, rotājumi `src/holiday.js`, auto `src/cars.js` un `src/bodywork.js`. Pārlūka pārbaudi visos trīs skatos palaiž `node tools/smoke.mjs` un pēc tam `node tools/smoke_run.mjs`.

BMW, Golfs, Volvo, Mercedes un T5 brauc pēc dzinēja griezes momenta, turbīnas aiztures (ja tāda ir), sajūga, pārnesumiem, gaisa pretestības un riepu saķeres (`src/dynamics.js`). Parametrus glabā `src/spec-bmw.js`, `src/spec-golf.js` un `src/specs.js`. Golfs (150 ZS) līdz 100 km/h tiek 8,7 s un sasniedz 217 km/h, BMW (204 ZS, 6 pārnesumi) 7,6 s un 246 km/h, vienādi pie jebkura kadru skaita. Mērījumus atkārto `node tools/drive_check.mjs`, Golfu un tā 4Motion sniegā mēra `node tools/snow_check.mjs`. Ar 4Motion sniegā, turot gāzi un stūri līkumā, drifts turas ap 23 grādiem. Uz grants tas pats notiek pēc rokas bremzes. Bez rokas bremzes pilnpiedziņa ar gāzi slīd atkarībā no jaudas: ar stipru motoru ap 20 grādiem uz grants un ap 10 uz sausa asfalta, ar rūpnīcas Golfu uz asfalta gandrīz nemaz. Visus pilnpiedziņas auto mēra `node tools/awd_check.mjs`, bet to, kā moments dalās pa asīm un kura ass slīd pirmā, `node tools/quattro_check.mjs`. Vai slīdē nekrīt apgriezieni, rāda `node tools/slide_revs.mjs`, bet cik tālu aizmugure pēc slīdes pārmet uz otru pusi, `node tools/snake_check.mjs`. Golfam un Borai *Haldex* aizmuguri pieslēdz tikai pēc vajadzības, ar bloķētāju no turbo darbnīcas tā velk vienmēr, 50/50. Skaitļi ir `haldex` failā `src/spec-golf.js`.

Šo piecu auto dzinēju skaņu sintezē `src/engine-core.js`. Ierakstus tās vietā var norādīt auto failā ar `sound.samples`, formāts aprakstīts `src/engine-layers.js`. Rūpnīcas izpūtējs ir klusināts (`sound.exhaust`), taisnā izpūtēja balss ir katra auto `sound.straight`, bet Mercedes kompresora gaudoņa `sound.kompresors`. Skaņu pārbauda `node tools/sound_check.mjs`.

### Spēlēt kopā un no telefona

Kopā var spēlēt, kad spēle atvērta no servera. Spied **L**, ieraksti vārdu, izveido istabu un nosūti saiti draugiem. Vienā istabā ir līdz 16 spēlētājiem. Citu auto redzami ar vārdu virs jumta un zilu punktu mazajā kartē. Auto pagaidām brauc cits citam cauri. Gadalaiks istabā ir kopīgs, un to maina istabas saimnieks. No faila atvērta spēle strādā kā līdz šim, bez tīkla.

Grafikai ir četri līmeņi. Vājākie Android telefoni (lēta videokarte, piemēram, PowerVR GE8320, Mali-G31 vai Adreno 505, līdz 2 GB atmiņas vai četri kodoli) saņem ātro, iPhone, iPad un daži Android vieglo, pārējie Android telefoni vidējo, datori pilno, bet datori ar vecu videokarti (Intel HD, GeForce GT un tamlīdzīgi, `oldCard`) vidējo. Ātrā ir vieglā ar vienkāršāku zemi un ēnām, mazāk pikseļiem un tuvāku miglu (kodā `poor`, un `light` tad arī ir patiess). Ja telefons pusminūti rāda mazāk par apmēram 27 kadriem sekundē, spēle to pasaka un uz nedēļu pāriet uz nākamo vieglāko. Telefonā iestatījumu pogai “Grafika” ir Auto, Ātra, Viegla un Vidēja (iPhone bez vidējās). Adresē līmeni uzspiež `?atrs`, `?viegls`, `?videjs`, `?pilns` un `?ultra`. Dators ar spēcīgu videokarti (NVIDIA RTX, GTX 16 un 1060 vai jaudīgāka, AMD RX 5600 vai jaunāka, Intel Arc, Apple Pro un Max) saņem pilno līmeni ar Ultra: bilde ir ekrāna asumā (līdz 8,4 miljoniem pikseļu, citādi līdz 2,35), virsmas, mājas un ēnas smalkākas. Ja Ultra pusminūti rāda mazāk par apmēram 42 kadriem sekundē, spēle uz nedēļu atgriežas pie parastās grafikas. Datorā iestatījumos pie “Grafika” ir Auto, Ātra, Viegla, Vidēja, Parasta un Ultra, un “Kadri sekundē” var ierobežot līdz 30. Ja dators ar Auto pusminūti rāda mazāk par 27 kadriem sekundē, tas uz nedēļu pāriet uz vidējo un pēc tam uz vieglo. Ja spēle datorā nokrīt vai pazūd videokarte, nākamreiz tā pati izvēlas par vienu līmeni vieglāku grafiku un to pasaka: kamēr lapa ir redzama, tā pārlūkā tur atzīmi, ko aizverot noņem (`watchCrash` failā `src/device.js`). Turpat ir “Vadītāja vieta un ekrāns”: redzeslauks, sēdekļa augstums un attālums, kā arī ekrāna liekums (1800R, 1500R, 1000R). Aprēķins ir `src/view-fit.js`, pārbauda `node tools/view_test.mjs`. Koda pusē to dod `ultra` un `pick()` failā `src/device.js`. Līmeni var uzspiest ar `?viegls`, `?videjs`, `?pilns` vai `?ultra` adresē.

Serveris ir `server/server.mjs`, uzstādīšana aprakstīta failā [server/UZSTADISANA.md](server/UZSTADISANA.md). Datorā to palaiž ar `node server/server.mjs` un atver `http://localhost:8080`. Pārbaudes: `node tools/server_test.mjs` un `node tools/two_players.mjs .work/two` (ar `season` beigās pārbauda gadalaika maiņu, ar `many` divpadsmit spēlētājus un misijas telefonā). Failus serverim savāc `node tools/pack.mjs`.

### Sadursmes

Viegli pieskaroties stabam, auto atlec. Ja trieciena spēks ir pietiekams, šķērslis krīt trieciena virzienā un auto zaudē ātrumu. Slīpā triecienā svarīgs ir ātrums perpendikulāri šķērslim. Lielāks koks pretojas vairāk nekā mazs. Zīmēm, margām un laternām ir metāliska skaņa, bet kokiem un koka žogiem dzirdams krakšķis.

Sadursmēs atsevišķi reaģē zīmju balsti un citi ielu objekti, margas, laternas, žogi, dzīvžogi un koki. Pēc kritiena objektu var pārbraukt. Nogāztie objekti paliek redzami arī pēc atgriešanās tajā pašā vietā. Ar **R** atgriez auto uz ceļa, ar **B** atjauno objektus. Ja atjaunotais objekts atrastos auto iekšpusē, spēle arī novietos auto atpakaļ uz ceļa. Izmaiņas saglabājas līdz faila aizvēršanai vai pārlādēšanai. Ēkas, stāvvietās novietotie auto un ūdens robežas paliek šķēršļi. Sadursmes ir vienkāršotas, virsbūves deformācija netiek aprēķināta.

### Ielu attālumi

Kartes kreisajā apakšējā stūrī ir mēroga josla. Ielu izvēlnē pie nosaukuma redzams reģistrētais kopgarums metros ar visiem atzariem. Piemēram, Vaiņodes ielai abos virzienos pie apļa ir atsevišķi zari. Vienam maršrutam adrešu reģistrā sanāk 811,4 m un spēlē 811,3 m. Abu zaru kopgarums ar pārējo ielu reģistrā ir 850,8 m. Aiz ielas beigām var turpināt braukt pa P135.

Ar **J** sāc mērīt attālumu no pašreizējās vietas. Skaitītājs ieskaita faktisko horizontālo pārvietojumu metros, ieskaitot atpakaļgaitu. Pārvietošana kartē un atgriešanās uz ceļa nobraukumu nepalielina. Kustība tiek rēķināta ik pēc 0,01 sekundes. Pauzes laiks netiek ieskaitīts, un pēc ļoti ilgas aiztures vienā kadrā simulē līdz vienai sekundei. Kontroles braucienā vienādi vadīts Golfs 4 pie 5, 30, 60 un 144 kadriem sekundē sasniedza kilometru pēc 114,29 s ar vidējo ātrumu 31,50 km/h.

Skatīt [visu 46 ielu garumus pēc labojumiem](Ielu_garumi.md) un [neatkarīgo sākotnējā mēroga pārbaudi](Ielu_parbaude.md). 43 ielās ir vismaz viens braucams posms. Kanālu, Pļavu un Upes ielas reģistrā ir, bet pieejamajā ortofoto neizdevās apstiprināt brauktuvi. Daļai pārējo ielu, tostarp Smilšu un Bānīša ielai, trūkst posmu.

### Priekules lidlauks

Spied **M** un izvēlies **8. Priekules lidlauks**. Auto nostāsies skrejceļa dienvidaustrumu galā ar skatu uz ziemeļrietumiem. Uz lidlauku vari aizbraukt arī no pilsētas. No ceļa Priekule — Purmsāti — Kalēti nogriezies uz angāru, tad no laukuma pie angāra pa šauro asfaltēto ceļu izbrauc uz skrejceļa. Angāra iekšpuse nav pieejama.

Seguma kontūras veidotas pēc LĢIA 2016.–2018. gada ortofoto. Skrejceļa garums (400 m) atbilst [vēsturiskajam lidlauka aprakstam](https://lidlauki.wordpress.com/2010/09/03/priekule-1230/). Platums spēlē ir 44 m (īstenībā 30 m) un savienojošais ceļš ir 21 m (īstenībā 8 m), lai drifta trasēs būtu vieta. [Street View salīdzinājums](Salidzini.html#vieta=32) rāda skatu no ceļa. Angāra vārti un pļava veidoti pēc [2025. gada foto](https://commons.wikimedia.org/wiki/File:Priekules_lidlauka_ang%C4%81rs.jpg). Asfalta plaisas, riepu pēdas un siena ruļļu izvietojums ir ilustratīvi. Baltās joslas kartē apzīmē skrejceļu.

### Sāc pie konkrētas mājas

Spied **M**, ieraksti ielu un numuru, piemēram, **Aizputes 16**, un spied **Enter** vai bultiņu blakus meklētājam. Var rakstīt bez garumzīmēm. Spēle pazīst 520 atšķirīgas adreses no OpenStreetMap un VZD. Tirkīza atzīme mazajā kartē rāda meklēto ēku. Vēlreiz atverot karti, redzēsi šo vietu tuvplānā. Spēle novieto auto uz tuvumā esoša ceļa. Pie dažām mājām piebraucamais ceļš datos trūkst. Pārbaudītajos startos lielākais attālums līdz ēkas centram ir ap 175 m.

### Salīdzini ar īsto Priekuli

Spied **V** vai izvēlies dalītā skata pogu. Sākumā redzēsi tuvāko no 69 sagatavotajiem skatiem. Ar bultiņām vai sarakstu vari izvēlēties skatu uz ēku vai gar ielu. Piemēram, pie ziedu veikala Aizputes ielā vari pagriezties uz gājēju pāreju vai bijušo pastu. Vēl vari apskatīt dīķmalu, garāžas, veco rūpnīcu, stāvlaukumu, Galvenās ielas aleju un Baznīcas ielas dzīvojamās mājas. Pieturas var salīdzināt pie skolas, abās Uzvaras ielas pusēs, pie slimnīcas, centrā, stacijas laukumā, Smilšu ielā un pie Jūrniekiem. Abus skatus var grozīt atsevišķi. Spēles skatu tuvini ar peles ritenīti. Izvēloties **Braukt no šejienes**, atsāksi brīvo braucienu pie redzamās vietas. Lai atgrieztos pie iepriekšējās auto pozīcijas, aizver salīdzinājumu ar krustiņu.

Pie [Kings stacijas “Dižie”](https://kings.lv/uzpildes-stacijas/) nospied **V**, lai salīdzinātu spēli ar skatu [no Priekules](https://www.google.com/maps/@56.4338671,21.5899831,3a,75y,62h,92t/data=!3m4!1e1!3m2!1sS4W_nyToam5A3EYHcNWklg!2e0), [no Skodas](https://www.google.com/maps/@56.4336793,21.590414,3a,75y,355h,92t/data=!3m4!1e1!3m2!1sGNOnDlKnNltGuyL7iQJ5hg!2e0) vai [uz cenu stendu](https://www.google.com/maps/@56.4336793,21.590414,3a,75y,60h,92t/data=!3m4!1e1!3m2!1sGNOnDlKnNltGuyL7iQJ5hg!2e0). Veikala un nojumes vieta un augstums ņemti no spēles kartes un lāzerskenējuma. Sūkņu, nojumes balstu un apstādījumu novietojums ir aptuvens. Stends rāda spēles cenas. Uzpildīties var abās sūkņu saliņas pusēs.

Baznīcas ielā var atsevišķi aplūkot [8. nama ieeju](https://www.google.com/maps/@56.4426042,21.5866857,0a,73.7y,173h,89t/data=!3m4!1e1!3m2!1s2Jw5ntc-eFpdYSfpvO0GKQ!2e0) un [vārtus](https://www.google.com/maps/@56.4425692,21.586369,0a,73.7y,134h,89t/data=!3m4!1e1!3m2!1srq5nZyb3v1YEdeB8YJy6kA!2e0). Piebrauktuvēs daļa vārtu ir atstāti vaļā. Māju krāsas, logu dalījums, žogi un apstādījumi ir modelēti pēc skata no ielas. Dažām no 46 reģistra ielām redzams tikai sākums no krustojuma. Aizsegtās pagalmu daļas, atsevišķu māju detaļas un vārtu izmēri ir aptuveni.

[Salīdzinājumu pie Zviedru vārtiem](Salidzini.html#vieta=7) vari atvērt arī bez WebGL. Kreisajā pusē ir iepriekš uzņemts spēles kadrs. Lai poga **Braukt no šejienes** atvērtu spēli, abiem HTML failiem jābūt vienā mapē.

Google panorāmām vajag internetu. Atverot salīdzinājumu, pārlūks ielādē panorāmu no Google. Ja iegultais skats neielādējas, izmanto **Atvērt Google Maps**. Ar **G** spēle nosūta Google Maps spēles koordinātas un skata virzienu. Ierīces atrašanās vieta netiek pieprasīta. Google izvēlas pieejamu panorāmu tuvumā, un tās pozīcija un uzņemšanas gads var atšķirties no spēles. [Google Maps saišu dokumentācija](https://developers.google.com/maps/documentation/urls/get-started) un [Street View izmantošanas vadlīnijas](https://about.google/brand-resource-center/products-and-services/geo-guidelines/#street-view).

## Precizitāte

Priekules pilsētas robežās atrodas 1204 ēku kontūru centri. 224 no tiem ir pievienoti no Valsts zemes dienesta (VZD) datiem un apstiprināti ar neatkarīgu lāzera mērījumu. 967 pilsētas kontūrām piesaistīti kadastra dati, bet 1105 ir izmērīts augstums. Atsevišķus vienas ēkas korpusus skaitām kā atsevišķas kontūras.

Visā braukšanas laukumā, ieskaitot apkārtni, ir 1395 ēku kontūras. 1017 ēkām ir OpenStreetMap identifikatori un 378 pievienotas no VZD datiem. Līdz Baznīcas ielas 13 papildinājumam kontūras atlasītas, izslēdzot pārklāšanos ar iepriekšējām ēkām un ceļiem, un pārbaudot jumta punktu blīvumu un augstumu virs reljefa. 1291 kontūrai ir lāzera augstuma mērījums. Baznīcas ielā 13 izmantots VZD reģistrētais 4,9 m augstums. Pārējām 103 ēkām augstums ir aplēsts. Spēlē izmantotas 56 369 iespējamās koku vietas pēc ceļu un ēku pārbaudes. Koka vainagam var būt vairākas virsotnes, un zemāki koki var būt paslēpti zem citiem vainagiem.

Kadastrā piesaistītas 1147 kontūras, 1047 no tām zināms sienu konstrukcijas materiāls un 768 ir ziņas par jumta segumu. Nesošā konstrukcija vienmēr nenosaka redzamo apdari. Reģistrētais otrais stāvs var būt mansardā. No lāzera punktiem 685 kontūrām izdevās aprēķināt jumta plaknes, ieskaitot kores virzienu slīpiem jumtiem. 668 gadījumos šīs plaknes ir pamatā ģenerētajiem modeļiem, bet individuālajiem modeļiem saglabātas atsevišķi veidotās jumta detaļas. Jumta toņa aplēse pēc ortofoto ir 1343 kontūrām. Datu pārklājumu katrai kontūrai var pārbaudīt failā **Eku_parbaude.csv**. Tukšs lauks nozīmē, ka attiecīgā avota šim rādītājam nav.

Viena metra zemes augstuma dati izlīdzināti un pārrēķināti četru metru režģī. Tiltiem brauktuves līmenis iegūts no abu krastu augstuma. Augstākajiem objektiem, piemēram, baznīcas smailei, kopējais augstums var pārsniegt jumta lāzera punktu 95. procentili.

Spēles laukumā ietilpst Priekule un neliela apkārtnes daļa. Kartes ceļi un ēku kontūras ir pārrēķinātas metros. Īpaši pielāgoti 33 ēku modeļi, ieskaitot 14 daudzdzīvokļu māju kontūras Liepājas un Smilšu ielā. Deviņas daudzdzīvokļu mājas Liepājas ielā (1, 3, 5, 5A, 5B, 7, 7A, 11A un 11B) uzbūvētas katra atsevišķi pēc īstās mājas: `src/block-kit.js` ir kopīgās detaļas (logi, lodžijas, ieejas, jumti), pārējie `src/block-*.js` saliek konkrēto māju. Fotogrāfiju spēlē nav, visas virsmas ir zīmētas kodā. Pārējās ēkas veidotas pēc kontūrām. Kur pieejami mērījumi, to augstumi un jumtu slīpumi aprēķināti no lāzerskenēšanas datiem. Jumta tonis aplēsts pēc ortofoto. Koku vainagu virsotnes dod aptuvenu koku izvietojumu. Pie jaunā depo noņemti daži agrākajā mērījumā konstatētie koki.

Fasādes, logi, žogi, apstādījumi, ceļa zīmes un pagalmi ir interpretācijas. Pēc adresēm un ielu malām izveidoti 113 priekšdārzi 13 ielās. Stāvlaukumu robežas ņemtas no kartes, bet stāvvietu līnijas un 21 novietots auto ir modelēti. Dati iegūti dažādos gados, tāpēc var atšķirties no šodienas. Auto spoguļos izmantots kopīgs platleņķa skats uz aizmuguri. Street View panorāmas ir atsevišķs tiešsaistes skats. Spēles failos Google fotoattēli nav saglabāti. Spēle nav paredzēta navigācijai.

Pēc OpenStreetMap gājēju ceļu līnijām ielās izveidoti pacelti ietvju posmi. Apmaļu kopgarums ar stūriem ir 6,85 km. Krustojumu stūri un asie līkumi ir noapaļoti (`src/corners.js`, rādiuss ielām 8 m, līkumiem līdz 14 m, pie mājām un stabiem mazāk): asfalts, saķere, apmales un karte lieto vienu un to pašu loku, un ietve apiet stūrim apkārt. Aizputes ielā gar dīķi un Galvenajā ielā pie depo vienā pusē ir ietve, otrā grants nomale. Apmales pielāgotas spēles brauktuves platumam un reljefam. Bruģis, apmaļu pazeminājumi, asfalta ielāpi, 28 aku vāki un 53 lietusūdens restes ir ilustratīvi. Tie nemaina auto saķeri vai sadursmes.

Misijas ir izdomātas.

### Ēku izskata avoti

Zviedru vārtu un piebūves novietojuma pamatā ir spēles karte. Apdarei par paraugu izmantoti [kopskats no apļa](https://commons.wikimedia.org/wiki/File:Gates_at_The_Evening.JPG), [arkas tuvplāns](https://commons.wikimedia.org/wiki/File:Gates_today.JPG) un [kultūras pieminekļa apraksts](https://kulturasdati.lv/lv/kulturvesturiskas-vietas/priekules-zviedru-varti). Reljefs, ceļu asis un ēku kontūras izmanto esošos spēles datus. Mūra apdare, sarga figūra, kāpnes, ceļa zīmes, joslu krāsojums un stādījumi ir tuvinājumi. Salīdzināšanai 3D kamera ir novietota uz spēles ceļa ass un nedaudz pagriezta pret vārtiem.

Pie apļa ar [Vaiņodes ielas panorāmu](https://www.google.com/maps/@56.4386252,21.5835888,3a,75y,259h,93t/data=!3m4!1e1!3m2!1sQNp-9OR1r_4c7b46QUp5zQ!2e0) salīdzināts arī skats uz parka torni un uz Uzvaras ielu. Koku stumbru novietojumu un augstumu nosaka spēles dati. Vainagu formas, apmales, saliņa un laternu novietojums ir aptuveni. Vasarā saule un debesu attēls ir pagriezti vienā virzienā visā spēlē.

Salīdzinot spēles skatus ar Google Street View [pie Aizputes ielas dīķa](https://www.google.com/maps/@56.4449143,21.5846391,3a,73.7y,179h,84t/data=!3m4!1e1!3m2!1syj0QaJA4LsD6w32rZg3sog!2e0), [pie ziedu veikala](https://www.google.com/maps/@56.4468646,21.5845785,3a,93.3y,89h,90t/data=!3m4!1e1!3m2!1s15VIZqY-bZa5LQ0xMaKDWg!2e0) un [Galvenajā ielā](https://www.google.com/maps/@56.4468639,21.5882599,3a,73.7y,275h,91t/data=!3m4!1e1!3m2!1sJ3pnGm6bA_9E8IDu_IMRJg!2e0), pēc skata precizēti seguma toņi, nobrauktuves, marķējums un apstādījumi. Atsevišķu koku, zīmju un ielāpu izvietojums ir aptuvens. Pie veikaliem saglabāta jaunākos avotos redzamā apdare. Dažās panorāmās vēl redzami būvdarbi vai agrākas izkārtnes.

Pie Aizputes ielas dīķa izveidots fotorāmis, soliņš, kāpnes ar margām un zālē redzamās vecās sliedes. Vasarā gar krastiem aug niedres, un dīķī darbojas strūklaka. Rūpnīcas galā redzamas industriālās logailes un ielas pusē zaļgans aizsargsiets.

Spēles kartē ir 13 reģistrētas autobusu pieturvietas, ieskaitot katru virzienu atsevišķi. Priekulē ir 11, pie Jūrniekiem vēl divas. Sešās vietās ir nojumes. To izmēri, materiāli, soliņi, zīmju novietojums un apstādījumi ir aplēsti pēc ielas skatiem. Desmit zīmes atrodas līdz 6 m no reģistra punktiem. Pie vecās rūpnīcas, stacijas laukumā un vienā no abām «Zviedru vārtu» pieturām zīmes pieskaņotas nojumēm un ceļa malām apmēram 17 m no reģistra punktiem. Smilšu ielas pieturā ar kodu 15847 panorāmā redzama tikai taka, tāpēc zīme novietota pēc reģistra. Pieturu sarakstu plāksnes ir dekoratīvas. Vietu saraksts neapliecina, ka šodien tur pietur autobuss.

Kopā 32 ēkām apdare precizēta pēc publiskām fotogrāfijām. Vēl četriem objektiem izveidoti atsevišķi modeļi pēc attēliem no Wikimedia Commons. Tajos redzama [Priekules slimnīca](https://commons.wikimedia.org/wiki/File:Priekules_slimn%C4%ABca.jpg) un [otrs tās skats](https://commons.wikimedia.org/wiki/File:Priekules_slimn%C4%ABca_2.jpg), [baptistu baznīca](https://commons.wikimedia.org/wiki/File:Priekules_baptistu_bazn%C4%ABca.jpg), [maizes ceptuve](https://commons.wikimedia.org/wiki/File:Priekules_maizes_ceptuve.jpg) un [lidlauka angārs](https://commons.wikimedia.org/wiki/File:Priekules_lidlauka_ang%C4%81rs.jpg). Slimnīcas dienvidu korpuss veidots pēc VZD kontūras un lāzera mērījumiem. Foto avoti un piezīmes ir failā **Eku_parbaude.csv**. Foto var attēlot tikai daļu ēkas vai senāku apdari. Šo avotu fotogrāfijas spēlē nav iebūvētas.

249 OSM ēku agrākā kontūra precizēta ar detalizētāku kadastra kontūru. 11 ēkām lāzera punktos nošķirta galvenā jumta dzega no zemākas piebūves. 125 ēkām pie citas ēkas esoša siena atstāta bez logiem. 248 ēku ieejas puse aplēsta pēc lieveņa kontūras, pievedceļa, vārtiem vai seguma. Precīza durvju pozīcija nav zināma. Uz 60 ēkām redzami 85 lāzerskenējumā konstatēti izvirzījumi, kas var būt skursteņi vai ventilācijas izvadi. Pēc zemās veģetācijas 7 lāzerskenējuma kvadrātos modelēti 469 iespējami krūmu rindu posmi un divām kartē atzīmētām norobežojumu līnijām pievienoti dzīvžogi. Pie Ķieģeļu ielas redzams video apstiprinātais paneļu žogs. Pie Vaiņodes ielas atbalsta sienas un margām ņemts vērā OpenStreetMap norādītais šķēršļa veids. Tie nenorāda īpašumu robežas.


- [Bijusī stacija no vairākām pusēm](https://commons.wikimedia.org/wiki/Category:Priekule_train_station), [Priekules kultūras nams](https://kulturasdati.lv/lv/kulturas-centri/priekules-kulturas-nams), [Parka namiņš Parka ielā 18](https://www.dienvidkurzeme.travel/visainfo/item/naktsmitnes/priekule/parka-namins/) un [Galvenās ielas segums un apstādījumi 2025. gadā](https://www.liepajniekiem.lv/zinas/novados/foto-sakarto-brauktuves-jurmalciema-un-priekule/).

- [Jaunais depo 2024. gadā](https://www.lsm.lv/raksts/zinas/latvija/15.03.2024-ugunsdzeseji-tikai-pec-9-menesiem-parcelas-uz-jaunajiem-depo.a546889/) un [atklāšana 2023. gadā](https://www.lsm.lv/raksts/zinas/latvija/01.06.2023-latvija-atklati-pirmie-divi-katastrofu-parvaldisanas-centri.a511092/), LSM.
- [Ziedu veikals un frizētava](https://www.liepajniekiem.lv/zinas/novados/foto-priekules-centra-zem-viena-jumta-majo-frizetava-un-ziedu-veikals/), [veikala stāvlaukums](https://www.liepajniekiem.lv/zinas/novados/priekule-labiekarto-stavlaukumu-pie-veikala/) un [dzīvojamo māju vēsturiskie skati](https://www.liepajniekiem.lv/zinas/novados/priekules-karosta-pamazam-sak-atdzimt/), Liepajniekiem.lv.
- [Liepājas ielas](https://kadastrakarte.lv/kadastra-karte/priekule/liepajas-iela) un [Smilšu ielas](https://kadastrakarte.lv/kadastra-karte/priekule/smilsu-iela) adrešu informācija. [Aizputes ielas kopskats](https://commons.wikimedia.org/wiki/File:Aizputes_iela,_Priekule_(P114).jpg).

## Datu avoti un licences

- VSIA Autotransporta direkcija, [Pieturvietas](https://data.gov.lv/dati/dataset/pieturvietas), CC0 1.0. No faila `BusStops.csv` atlasīti nosaukumi, kodi un aptuvenās vietas kartes robežās. Pāru zīmes piesaistītas attiecīgajai ceļa malai. Salīdzinājumam izmantoti [Skolas](https://www.google.com/maps/@56.4385456,21.5818543,3a,73.7y,293h,86t/data=!3m4!1e1!3m2!1sx4DllICvLCqxEwyilIXIdA!2e0), [Smilšu ielas](https://www.google.com/maps/@56.442167,21.6086267,3a,73.7y,329h,86t/data=!3m4!1e1!3m2!1s1_M0-jxF9Kz8lqUQ2fgHUw!2e0) un citi Street View skati no `src/compare.js`.

- © Valsts zemes dienests, [Valsts adrešu reģistra atvērtie dati](https://data.gov.lv/dati/dataset/varis-atvertie-dati), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Ielu asis pārveidotas spēles koordinātās, salīdzinātas ar brauktuvēm un izmantotas ielu nosaukumu, posmu un garumu precizēšanai. Klusā un Mazā iela papildinātas pēc reģistra un LĢIA ortofoto.

- © Valsts zemes dienests, [Kadastra informācijas sistēmas atvērtie dati](https://data.gov.lv/dati/dataset/kadastra-informacijas-sistemas-atvertie-dati) un [atvērtie telpiskie dati](https://data.gov.lv/dati/dataset/kadastra-informacijas-sistemas-atverti-telpiskie-dati), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Vietējā izlasē savietotas būvju kontūras un klasificēti ēku raksturlielumi. LĢIA 6. cikla WMS izmantots arī jumtu toņu aprēķiniem ar 25 cm pikseļiem.

- [OpenStreetMap līdzautori](https://www.openstreetmap.org/copyright), Latvijas izgriezums no [Geofabrik](https://download.geofabrik.de/europe/latvia.html). Pielāgotā kartes datubāze `data/town.json` pieejama ar [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Koordinātas, ģeometrija un atribūti pārveidoti spēlei.
- [Latvijas Ģeotelpiskās informācijas aģentūra](https://www.lgia.gov.lv/lv/atvertie-dati), © LĢIA, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Izmantots 20 m digitālais reljefa modelis, klasificēti aerolāzerskenēšanas dati un 6. cikla krāsainā ortofotokarte (2016–2018) caur LVM GEO WMS. Atlasīts Priekules apvidus, interpolēts reljefs un aprēķinātas ēku un veģetācijas pazīmes. Ortofoto izmantots 1 m izšķirtspējā.
- [Poly Haven](https://polyhaven.com/license) CC0 materiāli [Asphalt 01](https://polyhaven.com/a/asphalt_01), [Concrete Pavers](https://polyhaven.com/a/concrete_pavers), [Gravel Road](https://polyhaven.com/a/gravel_road) un [Kloofendal 38d Partly Cloudy Pure Sky](https://polyhaven.com/a/kloofendal_38d_partly_cloudy_puresky). Koku mizas raksts `data/materials/miza.jpg` ir no [Bark Brown 02](https://polyhaven.com/a/bark_brown_02) (kreisā puse) un [Pine Bark](https://polyhaven.com/a/pine_bark) (labā), arī CC0. Mākoņi `data/materials/makoni.jpg` ir no [Sunflowers Pure Sky](https://polyhaven.com/a/sunflowers_puresky), bruģa augstumi `concrete_pavers_height.jpg` no Concrete Pavers, centra ēku apmetums, ķieģeļi un dakstiņi (`apmetums_n.jpg`, `kiegeli_n.jpg`, `dakstini.jpg`, `dakstini_n.jpg`) no [White Rough Plaster](https://polyhaven.com/a/white_rough_plaster), [Medieval Red Brick](https://polyhaven.com/a/medieval_red_brick) un [Roof Tiles 14](https://polyhaven.com/a/roof_tiles_14), visi CC0.
- Zāliena tekstūra `data/materials/lawn.jpg` ir pašu zīmēta: `python tools/lawn_texture.py`.
- Three.js MIT licences teksts ir iekļauts spēles HTML failā.

## Izstrāde

Spēli var pārbūvēt no jau sagatavotajiem datiem ar Node.js 22. PowerShell vidē izmanto `npm.cmd ci`, `npm.cmd test` un `npm.cmd run build`. Spēles palaišanai tas nav vajadzīgs.

Ielu mērījumus atjauno ar `python tools/street_audit.py`, pēc tam `python tools/street_labels.py`. Otrais skripts izveido `data/street_spans.json` un `Ielu_garumi.md`. Mainot OSM izgriezumu, jāpārbauda sadalītie ceļi un mezglu indeksi. Ar `node tools/view.mjs` sagatavo testa skatu, ko var atvērt kā `.work/view.html?crash=sign`, lai atkārtotu trieciena kadru.

Vietas, ko īpašnieks saķeres kartē iezīmējis kā braucamas, ir `data/paving_marks.json`. `node tools/paving.mjs` (vajag Python ar `shapely`) no tām izveido `data/paving.json`, ko lieto zemes zīmējums un riteņu saķere.

Zeme zem riteņiem nāk no `src/soil.js`: kas zemei uzkrāso laukumu, piebrauktuvi vai celiņu, tas to tur arī pieraksta. `node tools/segums.mjs` salīdzina zīmējumu ar saķeri un parāda vietas, kur tie nesakrīt. Katrs ritenis segumu nolasa pats (`wheelGround()` failā `src/town.js`), un `stand()` failā `src/dynamics.js` no tā aprēķina katras ass saķeri un vilkmi uz mīkstāko pusi. Darbnīcu grants pagalmus no gaisa attēla izveido `tools/gravel_yards.py` (vajag Python ar `numpy`, `pillow`, `shapely` un `scikit-image`).

Detalizēto datu atkārtotai izveidei pēc sākotnējo datu sagatavošanas izmanto `python tools/cadastre.py`, `python tools/roof_fit.py`, `python tools/aerial.py` un `python tools/annexes.py`. Pēdējais rīks izmanto atsevišķu darba mapi papildu ēku mērījumiem. Ja visi izejas kopsavilkumi saglabāti, var izmantot `--cached`. Pēc tam pārbūvē spēli. `node tools/audit.mjs` izveido tabulu Eku_parbaude.csv.

Datu koordinātas ir LKS-92 TM, x = E − 351300 un z = 257600 − N. Datubāzi sagatavo `tools/extract.py` un `tools/city.py`. Reljefu apstrādā `tools/terrain.py` un `tools/center.py`. Ortofoto toņus aprēķina `tools/ortho.py`.

Kad sagatavota jauna LiDAR datu versija, `node tools/survey.mjs --buildings --trees` nolasa sagatavotos failus un atjaunina spēles izgriezumu `data/survey.json`. Komanda `python tools/center.py` no pabeigtajiem reljefa datiem failā `.work/claude_lidar/dtm/index.json` izveido `data/center.bin`. Pēc tam atkārtoti palaiž testus un pārbūvē spēli. Avota faili paliek nemainīti.

Adrešu failu `data/addresses.json` no tā paša OpenStreetMap izgriezuma izveido `tools/addresses.py`. Uz to attiecas ODbL 1.0. Salīdzinājuma lapu no spēles PNG kadriem un oficiālajām Google saitēm izveido `node tools/compare.mjs`. Pārlūka pārbaudei `node tools/smoke.mjs` izveido testa kopiju `.work/smoke.html`. Atverot to ar `#test`, tiek pārbaudīta vadība, kartes darbība, adreses izvēle un salīdzinājuma pogas. Pārbaudes laikā Google pieprasījumi ir aizstāti ar saišu pārbaudi. `#driver` un `#map` parāda atsevišķus testa skatus.


### Kā atkārtot skatu salīdzināšanu

- Saglabā vienu un to pašu skatu pirms un pēc izmaiņām. Pārbaudi arī skatu no braukšanas joslas dienā un krēslā. Piemēram, ar `node tools/shot.mjs tools/scenes.js .work/iela "name=diena&x=-191.7&z=-531&head=185&pitch=-0.16" "name=vakars&x=-191.7&z=-531&head=185&pitch=-0.16&hour=20"` iegūsi abus skatus Aizputes ielā.
- Ietves veido `src/sidewalks.js`, seguma nodilumu veido `src/road-wear.js`. Marķējums (`src/road-markings.js`), plaisas un aku vāki (`src/road-details.js`) seko tiem pašiem reljefa trijstūriem kā ceļš. Pie apļa `src/circle-surface.js` veido papildu asfalta un bruģa slāni. Ēnojumu pie stumbriem, sienām un apmalēm veido `src/ground.js`. Kokus audzē `src/tree-shapes.js` (stumbrs, zari, lapu pušķi un gaisma vainagā), lapas un mizu zīmē `src/tree-pictures.js`, un `src/trees.js` tos saliek pilsētā. Visas sugas blakus parāda `node tools/shot.mjs tools/trees.js <mape> "type=0,1,4,6,7&far=30"`. Mainot vietu, salīdzini gan koku kontūras pret debesīm, gan ēnas zem vainagiem.
- Ēkai pārbaudi kontūru, augstumu un piebrauktuves spēles datos. Ar publiskiem fasādes attēliem salīdzini logu asis, jumtus un ieejas. Testos pārbaudi gan modeļa, gan sadursmju ģeometriju.
- Ielu apraksti un skatu punkti ir failos `src/survey-a.js` līdz `src/survey-d.js`. Lai skats parādītos izvēlnē, panorāmai pievieno nosaukumu, spēles koordinātas un kameras slīpumu. Papildu vietas apkopo `src/compare.js`. Viena funkcija `comparisonCamera` nosaka 3D kameru gan spēlē, gan pārbaudes rīkos. Lai atkārtotu vārtu kadru, palaid `node tools/shot.mjs tools/scenes.js . "view=7&name=Zviedru-varti"`.
- Ar `node tools/compare.mjs --render` izveido visus 69 spēles kadrus mapē `.work/skati` un atjauno `Salidzini.html`. Ja kadri jau sagatavoti, pietiek ar `node tools/compare.mjs .work/skati`. Bez parametriem rīks izmanto astoņus sākotnējos kadrus.
- Auto salīdzinājumam saglabā vienādu kameras augstumu un attālumu. Piemēram, `node tools/shot.mjs tools/showroom.js .work/auto "car=golf&angle=37&name=prieksa" "car=golf&angle=142&brake&name=bremzes"`. Citi modeļi ir `bmw`, `e91` un `e46t`. Rīkiem vajadzīgs Chrome vai Edge. Mainīgais `CHROME` var norādīt ceļu uz pārlūku.

### Fasāžu un priekšdārzu datu atjaunošana

Pēc iepriekš aprakstītās datu sagatavošanas no projekta saknes palaid `python tools/facade_survey.py`, `python tools/entrances.py` un `python tools/chimneys.py`. Zemās veģetācijas atjaunošanai `python tools/low_plants.py` izmanto saglabāto reljefu un atkārtoti lejupielādē nepieciešamos LĢIA punktu mākoņus pa vienam. Pēc tam palaid `python tools/plant_rows.py`. Ēku apdares avoti un individuālās korekcijas glabājas `data/visual_matches.json`. Pārskatu atjauno ar `node tools/audit.mjs`, spēli ar `npm run build` un testus ar `npm test`.

Vietējām fotogrāfijām izmanto `tools/photos.py` un mapi `foto`. Būvēšanas laikā `tools/wall-images.mjs` nolasa tikai apstrādātos failus no `data/photos.json`. Tie tiks iekļauti pašā HTML, tāpēc ar šādu failu jāapietas tāpat kā ar pašām fotogrāfijām. Pēc noklusējuma saraksts ir tukšs. Attēls tiek centrēts un apgriezts atbilstoši sienas proporcijai. Atsevišķajiem arhitektūras modeļiem attēla plakne tiek pieskaņota aptuveni.
