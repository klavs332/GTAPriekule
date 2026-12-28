---
name: jauna-pilseta
description: Izveido spēlē NFS Priekule īstu Latvijas pilsētu, ciemu vai apkaimi un piebraucamo ceļu. Lieto, kad jāpievieno vai jāpaplašina apdzīvota vieta pēc Priekules vai Vaiņodes parauga, izmantojot OpenStreetMap, VZD kadastru, LĢIA reljefu, ortofoto, Google Maps un Street View.
---

# Jauna pilsēta

Mērķis ir atpazīstams brauciens no esošās kartes līdz īstajām ielām, adresēm un ēkām. Vispirms izlasi projekta `CLAUDE.md`, `docs/pilseta.md`, `docs/dati.md` un `docs/avoti.md`. Seko to darba gaitai. Ja uzdevums ir tikai izpētīt vietu, sagatavo plānu un avotus. Ja lūgts uzbūvēt, turpini līdz spēlē braucamai vietai.

## 1. Izvēlies vietu un mērogu

- Noskaidro vietas nosaukumu un novadu, centra orientieri, pievedceļu, pieslēgumu esošajai kartei un vēlamo brauciena garumu. Vienādu nosaukumu gadījumā pārbaudi ceļa numuru un blakus ciemus. Pajautā, ja joprojām iespējamas vairākas vietas.
- Izvēlies robežu, kas ietver apbūvi, krustojumus, piebrauktuves un vietu drošam ceļu galam. Pārklāšanās zonās nosaki, kuram datu avotam pieder katrs ceļš un ēka. Ja vieta turpinās pāri jau esošajai kartei, saglabā tās koordinātu sistēmu.
- Saglabā vietas mērogu 1:1. Ja lietotājs vēlas saīsinātu ceļu, saīsini tikai posmu starp abām uzmērītajām teritorijām. Pieraksti sākuma un beigu punktu. Vaiņodes 4 km ir viena maršruta piemērs.
- Lieto LKS-92 TM (EPSG:3059) metrus. Izvēlies vienu reālu piesaistes punktu `E,N` un tā vietu spēlē `x,z`. Aprēķini `E0 = E − x`, `N0 = N + z`. Visos slāņos lieto `x = E − E0`, `z = N0 − N`. Ziemeļi ir negatīvais z virziens. Priekules sākumpunkts ir [351300, 257600], Vaiņodes [362200, 255200].
- Izvēlies īsu ASCII identifikatoru `<id>`. Kopē [vainode.json](vainode.json) uz `.work/<id>/plans.json`, nomaini visus laukus. `origin` ir [E0, N0], `bounds` ir [minX, minZ, maxX, maxZ] spēlē, katrs `views` ieraksts ir [nosaukums, x, z, azimuts grādos no ziemeļiem pulksteņrādītāja virzienā]. Līdzšinējo pilsētu robežas skaties `src/extent.js`.

Ja lietotājs lūdz apakšaģentus, pirms darba sadales fiksē kopīgo plānu. Vienam uztici ielas un pievedceļu, otram reljefu, ortofoto un kokus, trešajam ēkas un orientierus. Saskaņo failu nosaukumus, ID un datu formātu. Ēku mērījumiem sagaidi reljefu un ortofoto, koku atlasei sagaidi ēkas un ceļus. Kopīgos spēles failus savieno vienuviet.

## 2. Sagatavo avotus

No projekta saknes palaid tālāk norādīto rīku ar Python un `pyproj`. Komandās aizstāj `<id>` ar savu identifikatoru bez leņķiekavām. Atkārtojamam piemēram vari izmantot pašas prasmes `vainode.json`.

```sh
python .claude/skills/jauna-pilseta/skati.py ".work/<id>/plans.json"
```

Rīks izvada OSM izgriezuma robežas un GPS punktus, izveido `.work/<id>/salidzini/saites.html`. Atver saites un pārbaudi, vai centrs, iebrauktuve un tālākā mala ir pareizajās vietās. Vaiņodes piemērā punktam x = 5502,47 un z = 662,51 jāatbilst 56.4168409° N, 21.8554211° E. Saglabā avota URL, datējumu, licences, lapu numurus, robežas un nobīdes. Izejdatus, arhīvus un foto glabā `.work/`. Atkārtošanai vajadzīgās vērtības iekļauj projekta datu rīkos.

| Avots | Ko no tā iegūst |
|---|---|
| [OpenStreetMap](https://www.openstreetmap.org/copyright) un [Geofabrik Latvija](https://download.geofabrik.de/europe/latvia.html) | Ceļu tīkls, nosaukumi, segumi, gājēju ceļi, ēkas, ūdeņi, meži, dzelzceļš un objekti. Ievēro ODbL 1.0 un norādi līdzautorus. |
| [VZD telpiskie dati](https://data.gov.lv/dati/dataset/kadastra-informacijas-sistemas-atverti-telpiskie-dati), [kadastra ieraksti](https://data.gov.lv/dati/dataset/kadastra-informacijas-sistemas-atvertie-dati), [adrešu reģistrs](https://data.gov.lv/dati/dataset/varis-atvertie-dati) | Ēku kontūras, lietojums, stāvi, materiāli, publiskās adreses un ielu asis. Neiekļauj īpašnieku datus. |
| [LĢIA atvērtie dati](https://www.lgia.gov.lv/lv/atvertie-dati) | Zemes augstumi, lāzerskenējuma punkti ēkām un koku vainagiem, ortofoto zemes un jumtu toņiem. Pārbaudi konkrētā cikla licenci un norādi autoru. |
| [ATD pieturvietas](https://data.gov.lv/dati/dataset/pieturvietas) | Pieturu nosaukumi un aptuvenās vietas. Pārbaudi katru braukšanas virzienu. |
| Google Maps, Street View un publiski vietu foto | Vizuāla salīdzināšana un neatbilstību meklēšana. Spēles ģeometrijai un materiāliem izmanto atvērtos datus vai atļautus pašu avotus. |

## 3. Izveido atkārtojamu datu apstrādi

Izlasi `tools/vainode.py`, `tools/vainode_land.py`, `tools/vainode_photo.py`, `tools/vainode_houses.py`. Tie ir piesaistīti Vaiņodei. Kopīgās funkcijas izmanto atkārtoti, jaunās vietas parametrus un izvadi nošķir. Pārbaudi arī importēto rīku konstantes, lapu indeksus un Vaiņodei īpaši pielāgotos ēku un ceļu ID. Atkarības atrodamas rīku sākumā, tostarp numpy, scipy, shapely 2, pyproj, Pillow, laspy, lxml, pyshp un requests.

| Secība | Darbs un rezultāts |
|---|---|
| 1. Karte | Ielasi OSM ar rezervi ap izgriezumu, pārveido ar `always_xy=True` (garums, platums), tad apgriez spēles metros. Saglabā ceļu mezglus, virzienus, tiltus, platumus, segumus, takas, ūdeņus un zonas. Pārbaudi arī daudzdaļu poligonus un salas. Izveido `data/<id>.json` un GPS pārrēķinu pēc `calibration()` parauga, mainot arī kalibrācijas režģi. |
| 2. Reljefs | Atlasi vietai atbilstošās LAS lapas. Pārbaudi to koordinātas un pilnu pārklājumu. Zemes klasi atdali no jumtiem un veģetācijas, aizpildi tukšumus, apvieno lapas, tad izlīdzini. Vaiņodes `terrain` veido 8 m režģi un `data/<id>_land.bin`. Rakstītājam un lasītājam jāsakrīt pēc izmēra, soļa, augstuma nulles, baitu secības un malu apstrādes. |
| 3. Ortofoto | Atlasi īstās TIFF un TFW lapas. Pārbaudi pikseļa centra nobīdi un šuves. Saglabā detalizētu mozaīku jumtiem darba mapē un mazāku attēlu spēlei pēc `data/materials/vainode.jpg` un `data/web/vainode.webp` parauga. |
| 4. Ēkas | Pielāgo `tools/cadastre.py` novada kodu, arhīvu, kešatmiņu un sākumpunktu. Savieno VZD poligonus ar OSM pēc pārklājuma un adreses, novērs dubultas ēkas, saglabā kopējās sienas un unikālus ID. Pārbaudi krustošanos ar ceļiem un ūdeni. Ar `tools/lidar.py` un `tools/roof_fit.py` mēri augstumu virs vietējās zemes, dzegas, kores un slīpumu. Pārbaudi Priekules nobīdes šo rīku iekšienē. Aplēsēm liec `guess`. Izveido `data/<id>_houses.json`. |
| 5. Koki | Pēc ēkām un ceļiem palaid `trees` posmu. Meklē vainagu virsotnes arī pāri lapu malām, atmet dublikātus, vadus un stabus. Atbrīvo paplašināto brauktuvi, ietves, mājas, ūdeni un laukumus. Tālāk no ceļiem samazini blīvumu. Saglabā `data/<id>_trees.json`. |

Paraugs no `docs/dati.md` izskaidro komandu secību. Šīs komandas pārrēķina tieši Vaiņodi. Jaunajai vietai vispirms sagatavo attiecīgos rīkus un savus izvades ceļus.

```sh
python tools/vainode.py
python tools/vainode_land.py terrain
python tools/vainode_photo.py
python tools/vainode_houses.py
python tools/vainode_land.py trees
```

Ja avota trūkst, atzīmē, ko aizvietoji vai nevarēji izmērīt. Pirms pievienošanas pārbaudi, vai pārrēķins nav mainījis citu pilsētu failus. Precīzu komandu secību ieraksti `docs/dati.md`, avotus, autorus, licences, pārveidojumus un neprecizitātes ieraksti `docs/avoti.md`.

## 4. Pievieno spēlei

1. Izmanto `src/vainode.js` un `src/town.js` par paraugu. Ēkas, ceļus, kokus, zonas un ūdeņus pievieno pirms ceļu paplašināšanas un sadursmju indeksēšanas. Saglabā esošos ID, startu secību un braucienus.
2. Savieno ceļus kopīgos mezglos. Saskaņo virzienu, augstumu, nogāzi, platumu un segumu abās šuvēs. Pārbaudi `src/road-width.js`, `src/corners.js`, `src/soil.js`, `src/routes.js`. Izmēri `wayTo` lauztās līnijas posmu summu metros. Attāluma zīmes liec pēc izmērītā ceļa. No abiem braukšanas virzieniem apskati, vai zīme tiešām parādās. Ja krustojumā to atmet brīvās vietas pārbaude, pārvieto zīmi gar nomali un uzņem kadru vēlreiz. Paraugi ir `src/vainode-road.js`, `src/vainode-signs.js` un `src/props.js`.
3. Saskaņo `src/extent.js`, `onLand`, `src/height.js`, `src/vainode-height.js` un `src/ground.js`. Pārbaudi tekstūras izmēru, koordinātas, zāli, riepu pēdas un režģa atslēgu unikalitāti jaunajās robežās. No kartes stūriem nedrīkst izbraukt tukšumā.
4. Vietu nosaki pēc teritorijas. Aizstāj vecos divu pilsētu pieņēmumus visur, kur jaunā teritorija tos maina. Pārbaudi `src/game.js`, `src/map.js`, `src/compare.js` un `src/town.js`. Pievieno M kartes startu uz ceļa, adreses ar vietas nosaukumu un meklēšanu bez diakritiskām zīmēm. Vienādas adreses dažādās vietās nedrīkst cita citu aizstāt.
5. Pārbaudi vietas saišu, kopīgās spēles un ierakstīto braucienu robežas failos `src/place-report.js`, `server/server.mjs`, `src/ghost.js`. Saglabā nederīgu koordinātu noraidīšanu. Apraksti piekļuvi un startu `docs/pilseta.md`.
6. Izvēlies raksturīgākās ēkas un detaļas. Piemēram, stacijai salīdzini abus spārnus, jumtus, skursteņus, ieeju un uzrakstu. Individuālu modeli reģistrē `src/landmarks.js` pēc `src/vainode-station.js` parauga. Izslēdz dublējošo standarta modeli un saglabā sadursmes.
7. Pieliec pilsētai kravu bāzi: rindu `towns` sarakstā failā `src/deliveries.js` (taisns, asfaltēts ceļš) un tās id testā `race_spots`.

## 5. Salīdzini īsto vietu un spēli

Iekļauj iebraukšanas skatu, centrālo krustojumu, atpazīstamu ēku, dzīvojamo ielu un izeju no pilsētas. Izvēlies punktus uz brauktuves. Pārbaudi neatkarīgi aprēķinātās koordinātas pret spēles `gps()` un virzienu pret `azimuth()`. Saīsinātajam posmam nav precīza reāla skata.

```sh
node tools/build.mjs
python .claude/skills/jauna-pilseta/skati.py ".work/<id>/plans.json" --render
git restore Priekule.html
```

`--render` izmanto `tools/shot.mjs` un `tools/scenes.js`. Ja vajag, iestati `CHROME` uz Chromium izpildfailu. Atver `.work/<id>/salidzini/skati.html`. Tajā ir spēles kadri un ārējās saites. Neiekļauj galeriju spēlē.

- Atver [oficiālās Google Maps saites](https://developers.google.com/maps/documentation/urls/get-started). Pārbaudi, kur panorāma patiesībā uzņemta, skatiena virzienu un gadu. Ja tā atrodas citā ielā, koriģē salīdzinājuma punktu.
- Salīdzini ielas profilu, pagriezienus, ietves, pieturas, segumu, fasāžu ritmu, jumtus, žogus, apgaismojumu un apstādījumus. Pārbaudi atšķirības ar datētiem atvērtajiem avotiem. Labo un uzņem to pašu kadru vēlreiz.
- Ievēro [Street View vadlīnijas](https://about.google/brand-resource-center/products-and-services/geo-guidelines/#street-view). Google attēlus, flīzes un panorāmas nelejupielādē un neiekļauj spēlē vai repozitorijā. Ja redzama cilvēka pārbaude vai trūkst pārklājuma, izmanto pieejamos vietējos foto un ortofoto. Pieraksti, kuri skati palika nepārbaudīti.
- Katram skatam saglabā īsu ierakstu ar vietu, saiti, avota gadu, faktiski redzēto, labojumu un atlikušo neskaidrību. Sagatavota saite viena pati neapstiprina līdzību.

## 6. Pārbaudi un nodod

- Papildini projekta pārbaudes. Pēc `tools/segums_test.mjs` P135 piemēra mēri attālumu un pārbaudi ceļu abos virzienos ik pēc 2 m, ieskaitot šuves, segumu un `carBlocked`. Pārbaudi arī paplašinātās malas, krasas slīpuma izmaiņas un tiltus.
- Pārbaudi startus, adreses, meklētāju, orientierus, GPS, karšu saites un kopīgo spēli. Aptver kartes neregulārās malas, atgriešanos pēc iebraukšanas dīķī un vecos maršrutus. Skaties `tools/test.mjs`, `tools/place_test.mjs`, `tools/ice_test.mjs`, `tools/smoke.mjs`, `tools/server_test.mjs`. Skaitu izmaiņas pamato ar datiem.
- Apskati spēles kadrus dienā un ziemā, tuvumā un no attāluma. Salīdzini veco pieslēgumu pirms un pēc no vienas vietas. Parādi spēlētājam pazīstamo vietu. Ja ir veiktspējas risks, salīdzini datoru un telefonu pēc projekta kārtības.
- Telefonam karte nedrīkst kļūt smagāka: formas sadali gabalos ap 150 m, failu pieliec `SOURCES` (`src/paging.js`), jauno vietu pieliec `SPOTS` un palaid `node tools/telefona_budzets.mjs`. Skaties `docs/kopa.md` sadaļu "Apkaimes pa daļām".
- Izmēri divas vienādi uzbūvētas versijas ar un bez izmaiņām. HTML pieaugums MB ir baitu starpība dalīta ar 1 000 000. Lejupielādei atsevišķi salīdzini `server/server.mjs` funkcijas `split` atdalīto daļu un lapas apvalka Brotli izmērus ar vienādiem iestatījumiem. Ja saskaiti visas daļas, nosauc to par pilna komplekta novērtējumu. Kešatmiņa un grafikas līmenis ietekmē reālo lejupielādi.
- Atskaitē dod maršruta galapunktus, km, ielu, ēku, izmērīto augstumu, adrešu un koku skaitu, MB izmaiņas, salīdzinājuma kadrus un zināmās novirzes. Norādi, kur īstā ģeometrija pāriet spēlei veidotajā posmā.
- Seko aktuālajai `CLAUDE.md` kārtībai par PR, `## Kas jauns`, pārbaužu izpildi mākonī un izlaišanu. Pagaidu datus, foto, galerijas un ģenerēto `Priekule.html` komitā neiekļauj.
