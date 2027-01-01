# Vadība: taustiņi, pults, stūre, kamera

**Faili**
- Taustiņi un pogas: `src/key-binds.js`, `src/pad-binds.js`, izvēle iestatījumos `src/key-setup.js`, pults izvēlnēs `src/pad-menu.js`
- Pults `src/gamepad.js` (kamēr neviena nav pievienota, pārlūkam to prasa tikai katrā trešajā kadrā, `src/pads.js`), telefona stūrēšana `src/touch-steer.js`
- USB stūre `src/wheel.js`, tās iestatīšana `src/wheel-setup.js`, spēks stūrē `src/ffb.js` un `src/feel.js`, pārnesumkārba `src/gearbox.js`
- Kamera un ekrāns: `src/view-fit.js`, `src/speed-view.js`, `src/leap-view.js`, `src/scenic.js`
- Izvēlnes: `src/index.html`, `src/style.css`, pauzes izskats `src/pause.css`, notikumi `src/game.js`
- Sākuma lapa pirms braukšanas: `src/start-page.js`, `src/start.css`, sīkāk [ielade.md](ielade.md#sākuma-lapa)
- BUJ sākuma lapā un pauzē: teksts [buj.md](buj.md), `src/buj.js`, `tools/buj.mjs`
- Ziņot par vietu (F2): `src/place-panel.js`, `src/place-marks.js`, `src/place-report.js`, `src/look.js`

**Izskats:** visi logi un rādītāji ir tumši pelēki ar oranžu, taisniem stūriem un slīpu virsrakstu. Krāsas ir `src/style.css` sākumā (`--glass`, `--gold` uzrakstiem un rāmjiem, `--red` pogām), jauns logs ar klasi `card` un poga ar klasi `gold` tās dabū paši. Zilu un dzeltenu logos neliek. Dzintara un sarkanā krāsa ir tikai brīdinājumiem (avārija, tukša bāka, sarkanā gaisma, dzēšana).

**FPS (F3):** pirmā reize rāda FPS blakus pulkstenim, otrā detalizēto logu (10 % un 1 % zemākie pēdējās 30 braukšanas sekundēs un pēdējo 180 kadru laiks, virs 25 ms oranžs), trešā paslēpj. Kods ir `src/fps.js`, izvēlnes kadrus neskaita.

**Testi:** `node tools/testi.mjs <vārds>`, vārdi `fps`, `keys`, `gamepad`, `wheel`, `touch_steer`, `view_test`, `place`.

## Vadība

Spēlē pārlūkā vai atver spēli no ikonas. Lai pievienotu ikonu, sākuma lapā izvēlies **Opcijas → Spēle** vai pauzē **Opcijas → Spēle → Instalēt spēli**. Ja pārlūks neatpazīst instalēto spēli, spied **Man jau ir ikona**.

Sākuma lapā var ierakstīt vārdu, izvēlēties laiku, saglabāto spēli, istabu, grafiku, skaņu, grūtību un kontu. **Sākt spēli**, **Turpināt** vai **Enter** sāk braukt. **Konts** un **Saglabātās spēles** ir augšā pa labi, istabas ir aiz pogas **Spēlēt kopā**, arī zem **Opcijas**. Taustiņus, pults pogas un USB stūri maina tikai spēlē.

Sāc Vaiņodes ielā pie Zviedru vārtiem. Pauzē (**Esc**, telefonā poga augšā pa labi) ir viss vienuviet: melnais saraksts, garāža, karte, stāsts, kopīga spēle, kamera un skaņa. Fonā redzams tavs auto.

Pauzes apakšējā joslā ir **Turpināt**, **Opcijas**, **Karte**, **Garāža**, **Melnais saraksts** un **Vēl**. Pa joslu pārvietojies ar **←** un **→**. No **Turpināt** ar **↓** un **Enter** joprojām atver iestatījumus. **Vēl** atver stāstu, kopspēli, kameru, skaņu, atgriešanos uz ceļa, jaunumus, līderus un palīdzību. Uzspied auto nosaukumam kreisajā pusē, lai redzētu dzinēju un uzlabojumus. 

Sadaļā **Opcijas** izvēlies cilni kreisajā pusē vai šaurā ekrānā augšā. **Grafikā** spied bultiņas pie grafikas līmeņa vai kadru ātruma, lai pārslēgtu režīmu. Zem grafikas līmeņa ir pilnekrāna slēdzis. Ja vajag pārlādēt spēli, parādās poga “Ieslēgt tagad”. Skaņas sadaļā zem skaļuma slīdņiem ir skaņu pults, tad motoru paraugi.

Melnajā sarakstā izvēlies bosu, un atveras viņa ekrāns: balva, izaicinājums un **Sacīkstes**, kas vēl jāuzvar. Soli atpakaļ ved **Esc**, **Backspace** vai bultiņa augšā. **Iestatījumi** ir piecās daļās: Spēle, Vadība (arī tastatūras un pults pogu saraksti), Grafika, Skats un Skaņa (`settingsTab()` failā `src/game.js`; telefonā bez Skata). Atveras tā daļa, kuru skatījies pēdējo. Pauzes joslā oranža ir tikai izvēlētā poga. Atverot ar taustiņiem, peli vai pirkstu, nav izvēlēta neviena, un pirmā bultiņa izvēlas **Turpināt**. Ar pulti **Turpināt** ir izvēlēta uzreiz. Visās izvēlnēs vari pārvietoties ar bultiņām (vai **W A S D**), izvēlēties ar **Enter** un ar **Backspace** atgriezties soli atpakaļ. Ar **C** pārslēdzies uz vadītāja vietu. Ar **H** paslēp rādītājus, ar **F** ieslēdz pilnekrānu. Lai paskatītos sāņus, turi nospiestu peles pogu un velc.

Pils tornītis pie apļa sabrūk, ja tajā taisni iebrauc ar vismaz 30 km/h (`src/tower-fall.js`). Drupas paliek, un auto tās var izstumt. Ar **B** vai pauzē ar **Atjaunot ceļmalas objektus** tas atkal stāv.

Līdz 70 km/h attēls ir ass, no turienes apkārtne pamazām izplūst, pilnā stiprumā no 230 km/h (Ultra arī tālās mājas un koki, vismaz uz pusi no tuvajiem), bet skata centrs, auto un rādītāji paliek asi. Pats auto nekad neizplūst. Palielinoties ātrumam, nedaudz paplašinās arī redzeslauks. Kad auto ar gāzi tiešām paātrinās, tas aizskrien no kameras: kamera mīksti atpaliek līdz 20 % tālāk un, kad rāviens beidzas, pati panāk (`TRAIL` failā `src/speed-view.js`, izmērīts no “Most Wanted” draga). Skats tad paplašinās vēl līdz 1,5° (salonā, kur kamera neatpaliek, 2,5°). Jo spēcīgāks rāviens, jo vairāk (`PUSH` turpat). No 80 km/h aiz auto redz gaisa plūsmu: dažas taisnas, tikko redzamas līnijas, kas izskrien no auto apakšas un paliek zemu virs ceļa (`src/airflow.js`). No jumta un sāniem to nav. Jo ātrāk brauc, jo ātrāk tās skrien. Pilnā stiprumā tie ir ap 170 km/h (`WIND` failā `src/speed-view.js`), salonā to nav. Spied **Esc** vai **P** un sadaļā **Opcijas** → **Grafika** ar slīdni **Kustības izplūdums** izvēlies efekta stiprumu. Pie **0 %** izplūdums un gaisa plūsma ir izslēgti. Pārlūks saglabā izvēli nākamajam braucienam. Ja ierīcē ir ieslēgta kustību samazināšana, sākotnēji izplūdums ir izslēgts un ātrums nemaina redzeslauku.

Taustiņus var mainīt: **Opcijas** → **Vadība** → **Tastatūra un pele**, uzspied uz taustiņa un nospied jaunu. Katrai darbībai var būt divi. Ar **←** un **→** pārslēdzies starp abām vietām vienā rindā, ar **↑** un **↓** pārej uz citu darbību. Tas darbojas arī pults pogu sarakstā. Ja jaunais jau ir aizņemts, abas darbības samainās ar taustiņiem. Izvēle paliek pārlūkā un ir kopīga visām saglabātajām spēlēm. **Esc**, **Enter**, **Tab**, **Ctrl**, **Alt**, **F5**, **F11** un **F12** mainīt nevar, un izvēlnēs bultiņas un **W A S D** vienmēr pārvieto. Darbību sarakstu un parastos taustiņus nosaka `src/key-binds.js`, rāda `src/key-setup.js`. Tabulā ir parastie taustiņi.

| Taustiņš | Darbība |
| --- | --- |
| W vai ↑ | Gāze |
| S vai ↓ | Bremzes, pēc apstāšanās atpakaļgaita. Kopā ar gāzi stāvot aizmugures piedziņai ir burnout |
| A un D vai ← un → | Stūrēšana |
| Atstarpe | Rokasbremze. Kopā ar gāzi stāvot priekšpiedziņai un pilnpiedziņai ir burnout |
| E | Apstājies pie Brāļu kapiem, lai uzpīpētu, vai sacīkšu aplī, pie darbnīcas, angāra, auto plača vai degvielas uzpildes stacijas. Telefonā pieskaries sacīkstes vai vietas nosaukumam. Ar otru pirkstu vari turēt rokasbremzi. |
| C | Skats aiz auto, salonā vai no augšas. Skata no augšas attālumu, augstumu un slīpumu nosaka `HIGH` failā `src/view-fit.js` |
| G | Ieslēgt vai izslēgt ABS |
| V | Skats atpakaļ, kamēr tur: auto no priekšas un ceļš aiz tā. Strādā no jebkuras kameras, arī salona. Atlaižot uzreiz ir iepriekšējais skats (`behind` failā `src/world.js`). Telefonā tā nav |
| X | Apskatīt stāvošu auto. Velc, lai pagrieztu kameru, un tuvini ar peles ritenīti. Sākot braukt, apskate aizveras |
| T | Ainaviskā kamera stāvošam auto: ik pēc 9 s cits leņķis (no priekšas, zemu, no drona sānis, tālumā…, taisni no augšas nav), rādītāji paslēpti. Pati ieslēdzas brīvajā braukšanā pēc 2 minūtēm bez neviena taustiņa. Jebkurš taustiņš, poga vai pieskāriens to izslēdz. Telefonā un ar pulti: pauze → **Vēl** → **Ainava**. Skatus nosaka `shots` failā `src/scenic.js` |
| K | Auto (atslēgtie karjeras auto) un gadalaiks (vasara, ziema vai decembra rīts) |
| O | Atvērt melno sarakstu |
| U | Stāsts, redzēto ainu atkārtojumi un «Mūsu komanda». Tēlu pagriež velkot. Ar pogu «Tuvplāns» var apskatīt seju, ar + un − vai peles ritenīti maina attālumu. Dubultklikšķis atjauno sākuma skatu. Ar «Smaids» maina sejas izteiksmi. Tērpu un seju izmēģināšanai ir atsevišķa saite `#komanda&pielagot` |
| I | Kas jauns: jaunākās dienas izmaiņas, vecākās sadaļā “Iepriekšējās dienas” pa dienām |
| L | Spēlēt kopā: iebraukt atvērtā istabā, izveidot savu vai uzaicināt draugus |
| M | Karte pa visu ekrānu, tumša ar oranžu kā izvēlnes (krāsas `src/map.js`, izkārtojums `src/style.css` pie `#map`), ar 43 ielām, 520 adresēm un 11 apskates vietām. Klikšķis izvēlas vietu vai ceļu un atver kartīti (`pick()`): attālums pa ceļu, **Atzīmēt kā mērķi** un **Teleportēties**; dubultklikšķis uzreiz aizved turp. Līdz mērķim lielajā un mazajā kartē ir oranža līnija (`wayTo()` failā `src/routes.js`), un paša izvēlēts mērķis pazūd, kad esi klāt. Leģendā atver veidu (sacīkstes, darbnīcas, vietas…), tad kartē ir tikai tas, un ar ‹ › kartītē pāriet uz nākamo. Augšā meklē ielu, adresi, darbnīcu vai sacīksti. Tuvini ar peles ritenīti vai diviem pirkstiem, pārvieto velkot, tēmekļa poga atgriež pie auto. |
| R | Atgriezties uz ceļa vai atsākt apli. Sacīkstēs tikai zem 10 km/h (`RESCUE` failā `src/career-mode.js`) |
| B | Atjaunot nogāztos objektus |
| J | Atiestatīt brauciena skaitītāju |
| N | Ieslēgt vai izslēgt skaņu (skaņu pults ir pie skaļruņa ikonas un iestatījumos) |
| F2 | Ziņot par vietu, kas nav labi |
| Tab | Kas tagad spēlē: īsi nospiežot, saraksts paliek, turot tas redzams, kamēr tur |
| Enter | Raksti čatā visiem, kas spēlē, arī citās istabās. Enter nosūta, Esc aizver |
| Esc vai P | Pauze un vadības izvēlne. Sacīkstēs un laika braucienos vari sākt no jauna vai iziet no gonkas. Kopīgā gonkā vari iziet, pārējie turpina. |
| HESOYAM | Uzraksti spēles laikā: makā +15 000 € (`src/cheat.js`) |

### Telefons

Stūrēt var ar divām pogām, ar stūri ekrānā vai sverot telefonu (`src/touch-steer.js`). Kura roka stūrē, izvēlas zem stūrēšanas veida: pirmajā reizē, sākuma lapā un **Opcijas** → **Vadība**. Ar **Labo roku** pogu rinda apgriežas spoguļattēlā, tikai ‹ paliek pa kreisi no ›. Stūrei ekrānā līdzi mainās vietām arī ātruma rādītājs un mazā karte. Sverot telefonu, izvēlas, ar kuru roku spied gāzi. Izvēle glabājas `priekule.roka`, vietas nosaka `body[data-hand=laba]` failā `src/style.css`.

### Dīķi

Vasarā dīķī var iebraukt: auto dažas sekundes grimst, tad atkal stāv uz tuvākā ceļa, un no maka pazūd 100 € (vai cik tur ir). Sacīkstē tas atgriežas trasē, “Līgo” aplis sākas no jauna. Ziemā dīķi ir aizsaluši. Grimšanu nosaka `src/sink.js`, šļakatas `src/splash.js`. Pretiniekiem un policijai krasts paliek siena.

### Ziņot par vietu

Ja pilsētā kaut kas nav labi, spied **F2** vai spraudītes pogu augšā pa labi. Spēle apstājas un parāda bildi. Apvelc ar peli vai pirkstu to, kas nav labi, vai pieskaries punktam. Tuvini ar ritenīti, diviem pirkstiem vai **+** (līdz 10×, bildi zīmē no jauna, tāpēc tā paliek asa), bīdi ar labo peles pogu vai diviem pirkstiem. Vienā ziņojumā der sešas atzīmes, katrai ir savs numurs, krāsa un piezīme. **Atsaukt** vai **Ctrl+Z** noņem pēdējo. Ar **Nosūtīt** ziņojums nonāk Draudzības lapā (`draudziba/`), kur saimnieks to ar pogu “Salabot” nodod Claude. Bildi un datus var arī saglabāt vai nokopēt. Kamēr nav nospiests **Nosūtīt**, spēle neko nesūta, un no datora faila atvērtai spēlei šīs pogas nav.

Zem bildes ir katras atzīmes tuvplāns. Datu sākumā ir saraksts **KO LABOT**: piezīme, fails, kas to zīmē, un precīza vieta. Tālāk katrai atzīmei ir izmērs metros, apvilktā mala koordinātās, kas tajā atrodas, ēka ar sienu un augstumu, šķēršļi apkārt, komanda `tools/shot.mjs`, kas uzzīmē to pašu skatu, un saite `#skats=x,z,virziens`, kas noliek auto tajā pašā vietā. Zīmējuma nozīmi nosaka `src/place-marks.js`, tekstu `src/place-report.js`, un `src/look.js` atrod, kas ir zem zīmējuma.

### Xbox konsole

Xbox pārlūkā Microsoft Edge atver [priekule.autobums.lv/x](https://priekule.autobums.lv/x). Šī saite un `/xbox` ieslēdz Xbox režīmu ar grafiku “Ātra”. Automātiskai grafikas izvēlei atver [priekule.autobums.lv/?xbox](https://priekule.autobums.lv/?xbox).

Ja svira kustina kursoru, turi nospiestu **Menu ☰** un ieslēdz spēles vadību (**Use game controls**). Pārlūkam vajag piekļuvi pultij.

Sākuma lapā ar **LB** un **RB** pārslēdz sadaļas, ar kreiso sviru vai krustu pārvietojies, ar **A** izvēlies, ar **B** atgriezies pie galvenās braukšanas pogas. Labā svira ritina. Pirmajā reizē vari uzreiz sākt ar piedāvāto viesvārdu vai to nomainīt. Savu pogu sarakstu redzēsi sadaļā **Vadība**.

Ja redzi **Spēlēt pilnekrānā**, nospied šo pogu ar Edge kursoru, pirms ieslēdz spēles vadību. Ja Edge neatļauj pilnekrānu, spēle turpinās logā.

Ja Edge neatļauj WebGL 2, spēle pati izmēģina WebGL 1. Ja arī tas nav pieejams, 3D skatu zīmē konsoles procesors. Tad attēls ir mazāk ass un var raustīties. Abos vienkāršotajos režīmos paliek tā pati pilsēta, auto un vadība. Stāsts turpinās bez filmām.

Ja Edge piedāvā tīmekļa lietotnes instalēšanu, sākuma lapā spied **Instalēt spēli**. Ja šīs iespējas nav, ar zvaigznīti Edge adreses joslā saglabā saiti izlasē. Izlase ir saīsne pārlūkā. Atsevišķas spēles Xbox veikalā nav.

### Spēļu pults

**Xbox One datorā.** Pievieno pulti ar USB datu kabeli vai savieno ar Bluetooth, atver parasto spēles lapu un nospied pogu uz pults. Sākumā redzēsi “Xbox pults pievienota”. Ar **A** vari sākt arī bez tastatūras. Ja vārda lauks ir tukšs, spēle piedāvā viesvārdu. Sadaļā **Opcijas → Vadība** redzēsi savas pults pogas. Datora grafikas iestatījumi paliek spēkā.

Ja pārlūks Xbox One Bluetooth modeli `045e:02e0` rāda bez standarta izkārtojuma, `src/gamepad.js` pats nolasa abas sviras, analogās LT un RT pogas, krustu un pārējās pogas. Šo pulti neiestata kā simulatora stūri.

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
| RB, LB | R1, L1 | RB (R1) ir arī rokasbremze | Kartē tuvināt un tālināt, citur nākamā un iepriekšējā sadaļa: iestatījumos, krāsotavā, HG darbnīcā un auto placī, līderos trase, bosa ekrānā nākamais boss (`strips` failā `src/pad-menu.js`). Diskos ar RT un LT (R2, L2) pārslēdz Dizainu, Krāsu, Izmēru un Iznesumu |
| Krusts ↑ ↓ | Krusts ↑ ↓ | Karjera, atpakaļ uz ceļa | Pārvietoties |
| Krusts ← → | Krusts ← → | Stāsts, auto un gadalaiks | Pārvietoties |
| View | Create vai Share | Karte | Aizvērt karti |
| RS (piespiest labo sviru) | R3 | Skats atpakaļ, kamēr tur | |
| Menu | Options | Pauze | Aizvērt izvēlni |
| Labā svira | Labā svira | Kamera nostājas tur, kur rāda svira: ↑ auto priekšā un skatās atpakaļ, ← → no sāniem, ↓ parastais skats. Augstums nemainās, salonā tikai uz sāniem | Kartē pārvietot tēmekli, krāsotavā kustināt kameru, citur ritināt |

Pogas var mainīt: **Opcijas** → **Vadība** → **Spēļu pults**, izvēlies pogu sarakstā un nospied jaunu uz pults. Tā pati poga to noņem, Menu atceļ. Arī te katrai darbībai var būt divas, un aizņemta poga samainās vietām. Brīvs ir arī kreisās sviras spiediens (LS) un darbības bez parastās pogas: kārbas maiņa, stāvoša auto apskate, ainaviskā kamera un rādītāju paslēpšana. Stūre vienmēr ir kreisā svira, pauze ir Menu, un izvēlnēs pogas nemainās. Darbību sarakstu nosaka `src/pad-binds.js`.

**DualSense skārienpanelis.** Datorā Chrome vai Edge atver **Iestatījumi → Vadība → Spēļu pults → Pieslēgt DualSense skārienpaneli** un pārlūkā izvēlies pulti. Piespied skārienpaneli, lai atvērtu vai aizvērtu karti. Velc ar pirkstu, lai virzītu tēmekli. Ar ✕ atver vietas kartīti. Ja Bluetooth savienojumā pirksta kustība nedarbojas, izmanto USB datu kabeli.

Kartē ar labo sviru virzi tēmekli. Pie malas karte pabīdās. Ar ✕ (Xbox A) atver vietas kartīti, ar kreiso sviru vai virzienu pogām atgriezies pie izvēlnes. Braucot atlaid labo sviru, lai kamera atgrieztos sākuma skatā.

Sarakstos (piemēram, ielu izvēlē) pirmais A atver izvēli, krusts maina vērtību, otrais A apstiprina, B atceļ. Vārdu un istabas kodu kopīgai spēlei un adresi kartē joprojām raksta ar tastatūru. Pults vibrē sadursmēs, ja pārlūks un pults to prot.

### Stūre, pedāļi, rokasbremze un ātrumkārba

Der MOZA R3 un citas USB stūres, pedāļi, rokasbremzes, lāpstiņas un kulises (secīgās un H), ko redz pārlūks. Tās var būt arī atsevišķas USB ierīces. Pārlūks nezina, kura ass ir kurš pedālis, tāpēc vienreiz tās jāparāda spēlei:

1. Pievieno stūri un nospied uz tās jebkuru pogu.
2. Atver pauzi (**Esc**) → **Opcijas** → **Vadība** → **Simulatora aprīkojums** → **Iestatīt visu pēc kārtas**.
3. Izpildi, ko prasa ekrāns. Ko tev nav, to izlaid. Iestatījumi paliek šajā pārlūkā, un katru daļu var mainīt atsevišķi. Josliņas uzreiz rāda, vai pedāļi darbojas.

**USB rokasbremze** strādā arī tad, ja stūrē ar pulti vai tastatūru. Sadaļā **Simulatora aprīkojums** izvēlies **Rokasbremze**. Pavelc sviru līdz galam, paturi un atlaid, kad spēle to prasa. Vari arī piešķirt pogu uz stūres. Atvienojot atsevišķu sviru, stūrēšana un pedāļi turpina darboties.

**Sajūgs** darbojas arī ar automātisko kārbu. Iestati to tāpat kā pārējos pedāļus. Nospied sajūgu līdz galam, lai uzgāzētu, un pakāpeniski atlaid, lai sāktu braukt. Kamēr sajūgs ir izspiests, automāts nepārslēdz pārnesumus.

Stūres leņķis tieši nosaka priekšējo riteņu leņķi. Aizmugures piedziņas auto slīdē ir mazs palīgs (`CATCH` failā `src/dynamics.js`): kad pakaļa aiziet par tālu, priekšējie riteņi paši pagriežas līdz 17° slīdes virzienā. Gāze kļūst maigāka tikai tad, kamēr leņķis vēl strauji aug, tāpēc noturētā driftā apgriezieni paliek augsti. Ar rokasbremzi un lēnā virpulī uz vietas tas netraucē. Griešanās leņķi iestati ražotāja programmā (MOZA Pit House), der 900°. Izvēlnēs lieto peli, taustiņus vai pulti.

**Spēks stūrē** (force feedback) strādā Chrome un Edge pārlūkā datorā, caur WebHID. Tajā pašā panelī spied **Ieslēgt spēku**, izvēlies stūri un atlaid to: tā nedaudz pakustas, lai spēle zinātu, uz kuru pusi stumt. Ja stūrei vēlāk iemāca citu asi, spēks izslēdzas, līdz to ieslēdz no jauna; ja tā pati ass skaita uz otru pusi, virziens apgriežas pats. Stūre velk taisni, kļūst viegla, kad priekšējās riepas slīd, kratās ārpus asfalta un rauj triecienā. Der stūres ar USB standarta spēku (PID), arī MOZA. Pauzē, citā logā un pēc 2 sekundēm bez ziņas no spēles spēks pazūd. Spēka protokols ir `src/ffb.js`, sajūta `src/feel.js`. Ar īstu stūri tas vēl nav pārbaudīts.

Spēku saņem stūres ar USB standarta spēku (PID), piemēram, MOZA, un Logitech G25, G27, G29, Driving Force GT un Driving Force Pro (tās pašas komandas kā Linux draiverī hid-lg4ff). Logitech G920 un G923, Thrustmaster un Fanatec izmanto slēgtus protokolus, tāpēc tām darbojas tikai stūrēšana un pedāļi. Firefox, Safari un telefoni WebHID neatbalsta.

**ABS** ir visiem auto. Spēlētājs to var izslēgt ar **G**, **Opcijas** → **Vadība** → **ABS** vai pults pogu, ko pats izvēlas (`switchAbs()` failā `src/game.js`, `input.abs` failā `src/dynamics.js`). Izvēle paliek pārlūkā. Bez ABS riteņi bloķējas, nav arī stabilitātes kontroles, un spidometrā deg ABS lampiņa. Pretiniekiem un policijai ABS ir vienmēr. Darbnīcas bremžu balanss (`brakes.shift`) maina arī to, cik lielu slīdi ABS atļauj katrai asij (`BIAS`), citādi ABS to noslēptu. `src/dynamics.js` katrai asij atlaiž bremžu spiedienu, kad ritenis atpaliek vairāk, nekā riepa spēj izmantot, un līkumā atstāj saķeri stūrēšanai. Rokasbremze aizmugures riteņus joprojām bloķē, bet priekšpiedziņas auto šoferis to atlaiž, pirms pakaļa aiziet par tālu (`swing` failā `src/spec-golf.js`): īss rāviens ir slīde, un tikai ilgi turēta tā apgriež auto. Kad ABS strādā, zem ātruma iedegas uzraksts.

**Trases līnija** maina krāsu pēc ātruma: zaļa nozīmē brauc, dzeltena gatavojies, sarkana bremzē. Robežas katram metram aprēķina `paces()` failā `src/guide.js` no līkumiem, seguma, slīpuma un auto bremzēm.

**Manuālā pārnesumkārba** strādā arī ar taustiņiem un pulti. To ieslēdz ar **Y** vai pauzes izvēlnē: **Q** vai RB (R1) ir augstāk, **Z** vai LB (L1) zemāk, zem pirmā ir N un R. Bremze tad tikai bremzē. Sajūga pedālis nav obligāts, bez tā sajūgu spēle spiež pati, un motors nenoslāpst. Ja pārnesums ātrumam neder, sajūgs paliek vaļā.
