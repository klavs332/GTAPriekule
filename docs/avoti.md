# Precizitāte, avoti un licences

Šo lasi, kad vajag zināt, no kurienes ir kāda ēka, karte vai materiāls. Jaunu avotu ar licenci ieraksti šeit. Auto modeļu autori ir [auto.md](auto.md).

## Pauzes izvēlnes burti

Mapē `data/pause/` ir [Anton](https://fontsource.org/fonts/anton) un [Barlow Condensed](https://fontsource.org/fonts/barlow-condensed) (SIL Open Font License 1.1), kā arī [Permanent Marker](https://fontsource.org/fonts/permanent-marker) (Apache License 2.0) WOFF2 formātā no Fontsource. Licences ir blakus fontiem, un `tools/build.mjs` tās kopā ar fontiem iekļauj spēles failā. Kronis, otas triepiens un krāsas šļakatas ir veidotas spēlei.

## Zvaigznes

Zvaigžņu koordinātas, redzamais spožums un krāsas indekss B−V nāk no Anderson un Francis (2012) [XHIP kataloga](https://cdsarc.cds.unistra.fr/viz-bin/cat/V/137D). Izmantots Olaf Frohn [d3-celestial izvilkums līdz 6. zvaigžņlielumam](https://github.com/ofrohn/d3-celestial/blob/master/data/stars.6.json) ([BSD 3-Clause](https://github.com/ofrohn/d3-celestial/blob/master/LICENSE), licences teksts iekļauts `src/stars.js` un spēles būvējumā).

Ar `node tools/star-pack.mjs stars.6.json` var atkārtoti izveidot `data/stars.bin`. No 5044 zvaigznēm atlasītas 3672, kas Priekules platuma grādos var pacelties virs horizonta.

## Gramzda

Ielas, takas, meži, ūdeņi un ēkas no [© OpenStreetMap dalībniekiem](https://www.openstreetmap.org/copyright) (ODbL 1.0, [izgriezums](https://api.openstreetmap.org/api/0.6/map?bbox=21.56,56.33,21.66,56.39)). Sešu ielu nosaukumu piesaistei izmantots [VZD adrešu reģistrs](https://data.gov.lv/dati/dataset/varis-atvertie-dati), ciems 100145597. Ēkām izmantoti [VZD kadastra telpiskie dati](https://data.gov.lv/dati/dataset/kadastra-informacijas-sistemas-atverti-telpiskie-dati) un [ieraksti](https://data.gov.lv/dati/dataset/kadastra-informacijas-sistemas-atvertie-dati) par Dienvidkurzemes novadu (0027000, 22.12.2026.). No 278 kontūrām 260 piesaistīti kadastra dati. Meklēšanā ir 44 adreses pie atlasītajām ēkām.

© LĢIA [atvērtie dati](https://www.lgia.gov.lv/lv/atvertie-dati), 16 lāzerskenējuma lapas 3123-51-41…44, 51…54 un 3141-11-11…14, 21…24. 273 ēku augstumi mērīti, pieci aplēsti. 183 jumtiem noteiktas plaknes, atlasītas 6433 koku vietas. 6. cikla ortofoto (2016.–2018., 3123-51_3 un _4, 3141-11_1 un _2) izmantots zemes un 258 jumtu toņiem, mazā karjera kontūrai un baznīcas atvērtajām spārēm. Baznīcas plāns atbilst kadastra ēkai 64580010225001. Apdare, torņa detaļas un logi ir aptuveni. VZD un LĢIA dati apstrādāti saskaņā ar [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

Starp abām kartēm P114 saīsināts, ceļmalas apstādījumi un zīmes veidoti spēlei. Trūkstošās grants loku daļas pie Trekņu dzirnavu dīķa un karjeriem ir izdomātas, brauktuves slīpums izlīdzināts. Karjeru un meža dīķa nosaukumi ir spēles orientieri. Salīdzināti ortofoto un spēles skati pie iebrauktuves, centra krustojuma, baznīcas, Meža ielā, uz Aizvīķu ceļa un pie karjera. Street View šajās vietās prasīja cilvēka pārbaudi, tāpēc jaunākās fasādes un ceļa zīmes nav apstiprinātas.

## Priekules skola un stadions

Galvenā ieeja veidota pēc [Liepājniekiem.lv foto ar izkārtni](https://www.liepajniekiem.lv/zinas/sabiedriba/liepajas-dzintara-vidusskola-un-priekules-vidusskola-ir-parmainu-prieksa/) un [LSM 2026. gada 22. jūlija fotogrāfijām](https://www.lsm.lv/raksts/zinas/latvija/22.07.2026-pec-75-gadu-darba-beigs-pastavet-priekules-vidusskola-pilseta-bus-tikai-pamatskola.a655838/). Spēlē saglabāts vidusskolas laika nosaukums. [Parka kāpnes](https://www.liepajniekiem.lv/zinas/novados/priekules-vidusskola-atguvusi-pils-skaistumu/) un [tribīnes](https://www.liepajniekiem.lv/zinas/novados/parakstu-vaksana-maina-domes-lemumu-priekules-stadionu-tomer-atjaunos/) salīdzinātas ar Liepājniekiem.lv attēliem. Fotogrāfijas spēlē neizmanto.

Celiņu, skrejceļa un sektoru novietojums nolasīts no © LĢIA 6. cikla ortofoto lapas 3141-21_3 ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)). Kāpņu, logu, joslu un tribīņu izmēri ir aptuveni.

## Vaiņode

Vaiņodes 4 × 4 km kartē iekļautas 1268 ēku kontūras, 1235 no tām piesaistīti VZD kadastra dati. 1261 ēkai augstums mērīts ar lāzeru, septiņām aplēsts. 749 jumtu formas pielāgotas lāzera punktiem, 1062 jumtu krāsas ņemtas no ortofoto. Pēc vainagu virsotnēm atrastas 9954 iespējamās koku vietas.

Ielas, apkaimes, ūdeņi, bijušais dzelzceļš un daļa ēku ņemti no © OpenStreetMap dalībniekiem (ODbL 1.0). Ēkām izmantoti arī © VZD dati. Reljefam, ēku mērījumiem, kokiem un zemes attēlam izmantoti © LĢIA lāzerskenēšanas dati un 6. cikla ortofoto lapas 3141-24_1, 3141-24_2, 3141-14_3 un 3141-14_4. VZD un LĢIA dati apstrādāti saskaņā ar [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

Stacijas perona puse veidota pēc [Vaiņodes stacijas foto](https://commons.wikimedia.org/wiki/File:Vai%C5%86odes_stacija.JPG). Pagalma pusē atkārtotas redzamās detaļas. Pārējo ēku fasādes ir aptuvenas. Starp abu karšu malām izveidots īsāks P135 posms ar divām izdomātām viensētām.

## Diski pie Pulvera

Spēles disku formas veidotas ar kodu (`src/rim-collection.js`). Izmantoti Sketchfab modeļu priekšskati kā vizuāli paraugi, bez modeļu failiem, tekstūrām vai logotipiem. Nosaukumi saīsināti. Katrs disks pielāgots spēles riepām un plakanai spieķu priekšpusei. Avotu norādītā licence ir [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

- 1. [BBS LM](https://sketchfab.com/3d-models/none-d34bdc17f28847b2969ca7ca53e9020b) — Socksthecat
- 3. [Rotiform CCV](https://sketchfab.com/3d-models/none-827bfe4138d447c28888c6c22a47609b) — jonver87
- 5. [BBS CI-R](https://sketchfab.com/3d-models/none-2e13f099eecd48899ec2031b644b0bc6) — kcnst
- 6. [BBS CH-R + Goodyear Eagle F1 Supercar 3](https://sketchfab.com/3d-models/none-2acc32fc79684a2c8b7df9faaa5a5c35) — MozzarellaARC
- 9. [Enkei - TS10](https://sketchfab.com/3d-models/none-02beb42455864505afc99e5a31b353ff) — mrDiG
- 12. [WORK VS-XX](https://sketchfab.com/3d-models/none-6a1c8ab8df444530a2a0ac93487cf3bd) — jonver87
- 19. [BBS LM](https://sketchfab.com/3d-models/none-93fbcf56ebab4be99f00b8b1246b6010) — Lexyc16
- 20. [Enkei Nt03+m Wheels](https://sketchfab.com/3d-models/none-6d31c56557b945a5abd4015884461dc4) — flathat3d
- 23. [Rotiform OZR](https://sketchfab.com/3d-models/none-72e5ee8f6e6b46799c00f732f414d41f) — jonver87
- 30. [18 WHEELS MODELS IN ONE PACK!](https://sketchfab.com/3d-models/none-8e58ae84aea642a3b7c0b34216e61327) — OFFGRID™
- 32. [3D Vossen LC104T](https://sketchfab.com/3d-models/none-aa0f85f015d741a5958dc70fea79d863) — jonver87
- 48. [BMW CS/CSL Rim](https://sketchfab.com/3d-models/none-48dd2d121ce14a419fb55262f777df3a) — pira.midale

## Precizitāte

Priekules pilsētas robežās atrodas 1204 ēku kontūru centri. 224 no tiem ir pievienoti no Valsts zemes dienesta (VZD) datiem un apstiprināti ar neatkarīgu lāzera mērījumu. 967 pilsētas kontūrām piesaistīti kadastra dati, bet 1105 ir izmērīts augstums. Atsevišķus vienas ēkas korpusus skaitām kā atsevišķas kontūras.

Priekulē un tās apkārtnē ir 1395 ēku kontūras. 1017 ēkām ir OpenStreetMap identifikatori un 378 pievienotas no VZD datiem. Līdz Baznīcas ielas 13 papildinājumam kontūras atlasītas, izslēdzot pārklāšanos ar iepriekšējām ēkām un ceļiem, un pārbaudot jumta punktu blīvumu un augstumu virs reljefa. 1291 kontūrai ir lāzera augstuma mērījums. Baznīcas ielā 13 izmantots VZD reģistrētais 4,9 m augstums. Pārējām 103 ēkām augstums ir aplēsts. Spēlē izmantotas 56 369 iespējamās koku vietas pēc ceļu un ēku pārbaudes. Koka vainagam var būt vairākas virsotnes, un zemāki koki var būt paslēpti zem citiem vainagiem.

Kadastrā piesaistītas 1147 kontūras, 1047 no tām zināms sienu konstrukcijas materiāls un 768 ir ziņas par jumta segumu. Nesošā konstrukcija vienmēr nenosaka redzamo apdari. Reģistrētais otrais stāvs var būt mansardā. No lāzera punktiem 685 kontūrām izdevās aprēķināt jumta plaknes, ieskaitot kores virzienu slīpiem jumtiem. 668 gadījumos šīs plaknes ir pamatā ģenerētajiem modeļiem, bet individuālajiem modeļiem saglabātas atsevišķi veidotās jumta detaļas. Jumta toņa aplēse pēc ortofoto ir 1343 kontūrām. Datu pārklājumu katrai kontūrai var pārbaudīt failā [Eku_parbaude.csv](parskati/Eku_parbaude.csv). Tukšs lauks nozīmē, ka attiecīgā avota šim rādītājam nav.

Viena metra zemes augstuma dati izlīdzināti un pārrēķināti četru metru režģī. Tiltiem brauktuves līmenis iegūts no abu krastu augstuma. Augstākajiem objektiem, piemēram, baznīcas smailei, kopējais augstums var pārsniegt jumta lāzera punktu 95. procentili.

Spēles laukumā ietilpst Priekule un neliela apkārtnes daļa. Kartes ceļi un ēku kontūras ir pārrēķinātas metros. Īpaši pielāgoti 33 ēku modeļi, ieskaitot 14 daudzdzīvokļu māju kontūras Liepājas un Smilšu ielā. Deviņas daudzdzīvokļu mājas Liepājas ielā (1, 3, 5, 5A, 5B, 7, 7A, 11A un 11B) uzbūvētas katra atsevišķi pēc īstās mājas: `src/block-kit.js` ir kopīgās detaļas (logi, lodžijas, ieejas, jumti), pārējie `src/block-*.js` saliek konkrēto māju. Fotogrāfiju spēlē nav, visas virsmas ir zīmētas kodā. Pārējās ēkas veidotas pēc kontūrām. Kur pieejami mērījumi, to augstumi un jumtu slīpumi aprēķināti no lāzerskenēšanas datiem. Jumta tonis aplēsts pēc ortofoto. Koku vainagu virsotnes dod aptuvenu koku izvietojumu. Pie jaunā depo noņemti daži agrākajā mērījumā konstatētie koki.

Fasādes, logi, žogi, apstādījumi, ceļa zīmes un pagalmi ir interpretācijas. Pēc adresēm un ielu malām izveidoti 113 priekšdārzi 13 ielās. Stāvlaukumu robežas ņemtas no kartes, bet stāvvietu līnijas un 21 novietots auto ir modelēti. Dati iegūti dažādos gados, tāpēc var atšķirties no šodienas. Auto spoguļos izmantots kopīgs platleņķa skats uz aizmuguri. Street View panorāmas ir atsevišķs tiešsaistes skats. Spēles failos Google fotoattēli nav saglabāti. Spēle nav paredzēta navigācijai.

Pēc OpenStreetMap gājēju ceļu līnijām ielās izveidoti pacelti ietvju posmi. Apmaļu kopgarums ar stūriem ir 6,85 km. Krustojumu stūri un asie līkumi ir noapaļoti (`src/corners.js`, rādiuss ielām 8 m, līkumiem līdz 14 m, pie mājām un stabiem mazāk): asfalts, saķere, apmales un karte lieto vienu un to pašu loku, un ietve apiet stūrim apkārt. Aizputes ielā gar dīķi un Galvenajā ielā pie depo vienā pusē ir ietve, otrā grants nomale. Apmales pielāgotas spēles brauktuves platumam un reljefam. Bruģis, apmaļu pazeminājumi, asfalta ielāpi, 28 aku vāki un 53 lietusūdens restes ir ilustratīvi. Tie nemaina auto saķeri vai sadursmes.

Misijas ir izdomātas.

Gata sejas papildu tekstūra `src/film/actors/gatis-face.jpg` veidota ar OpenAI attēlu ģeneratoru pēc spēles 3D modeļa ādas tekstūras izklājuma. Tā attēlo izdomātu tēlu. Modeļa un sākotnējo tekstūru avoti ir [aktieru licenču sarakstā](../src/film/actors/LICENSE.txt).

Sešiem pilna auguma 3D tēliem mapē `src/film/team/` sejas tekstūras veidotas ar OpenAI attēlu ģeneratoru pēc iesniegtā komandas kopfoto un spēles sejas izklājuma. Modeļu pamatā ir tie paši MakeHuman materiāli (CC0), kas izmantoti ainās. Frizūras un apģērbu detaļas veido spēles kods. Garāžas fona attēls `garage.jpg` veidots ar OpenAI attēlu ģeneratoru. Kopfoto spēles failos nav.

Svilpes sejas tekstūra `src/film/team/svilpe.jpg` veidota ar OpenAI attēlu ģeneratoru pēc spēles sejas izklājuma un mehāniķa vaibstu apraksta. Bārdu un cepuri veido spēles kods. Atsauces foto spēles failos nav.

## Ēku izskata avoti

Zviedru vārtu un piebūves novietojuma pamatā ir spēles karte. Apdarei par paraugu izmantoti [kopskats no apļa](https://commons.wikimedia.org/wiki/File:Gates_at_The_Evening.JPG), [arkas tuvplāns](https://commons.wikimedia.org/wiki/File:Gates_today.JPG) un [kultūras pieminekļa apraksts](https://kulturasdati.lv/lv/kulturvesturiskas-vietas/priekules-zviedru-varti). Reljefs, ceļu asis un ēku kontūras izmanto esošos spēles datus. Mūra apdare, sarga figūra, kāpnes, ceļa zīmes, joslu krāsojums un stādījumi ir tuvinājumi. Salīdzināšanai 3D kamera ir novietota uz spēles ceļa ass un nedaudz pagriezta pret vārtiem.

Pie apļa ar [Vaiņodes ielas panorāmu](https://www.google.com/maps/@56.4386252,21.5835888,3a,75y,259h,93t/data=!3m4!1e1!3m2!1sQNp-9OR1r_4c7b46QUp5zQ!2e0) salīdzināts arī skats uz parka torni un uz Uzvaras ielu. Koku stumbru novietojumu un augstumu nosaka spēles dati. Vainagu formas, apmales, saliņa un laternu novietojums ir aptuveni. Vasarā saule un debesu attēls ir pagriezti vienā virzienā visā spēlē.

Salīdzinot spēles skatus ar Google Street View [pie Aizputes ielas dīķa](https://www.google.com/maps/@56.4449143,21.5846391,3a,73.7y,179h,84t/data=!3m4!1e1!3m2!1syj0QaJA4LsD6w32rZg3sog!2e0), [pie ziedu veikala](https://www.google.com/maps/@56.4468646,21.5845785,3a,93.3y,89h,90t/data=!3m4!1e1!3m2!1s15VIZqY-bZa5LQ0xMaKDWg!2e0) un [Galvenajā ielā](https://www.google.com/maps/@56.4468639,21.5882599,3a,73.7y,275h,91t/data=!3m4!1e1!3m2!1sJ3pnGm6bA_9E8IDu_IMRJg!2e0), pēc skata precizēti seguma toņi, nobrauktuves, marķējums un apstādījumi. Atsevišķu koku, zīmju un ielāpu izvietojums ir aptuvens. Pie veikaliem saglabāta jaunākos avotos redzamā apdare. Dažās panorāmās vēl redzami būvdarbi vai agrākas izkārtnes.

Pie Aizputes ielas dīķa izveidots fotorāmis, soliņš, kāpnes ar margām un zālē redzamās vecās sliedes. Vasarā gar krastiem aug niedres, un dīķī darbojas strūklaka. Rūpnīcas galā redzamas industriālās logailes un ielas pusē zaļgans aizsargsiets.

Spēles kartē ir 13 reģistrētas autobusu pieturvietas, ieskaitot katru virzienu atsevišķi. Priekulē ir 11, pie Jūrniekiem vēl divas. Sešās vietās ir nojumes. To izmēri, materiāli, soliņi, zīmju novietojums un apstādījumi ir aplēsti pēc ielas skatiem. Desmit zīmes atrodas līdz 6 m no reģistra punktiem. Pie vecās rūpnīcas, stacijas laukumā un vienā no abām «Zviedru vārtu» pieturām zīmes pieskaņotas nojumēm un ceļa malām apmēram 17 m no reģistra punktiem. Smilšu ielas pieturā ar kodu 15847 panorāmā redzama tikai taka, tāpēc zīme novietota pēc reģistra. Pieturu sarakstu plāksnes ir dekoratīvas. Vietu saraksts neapliecina, ka šodien tur pietur autobuss.

Kopā 32 ēkām apdare precizēta pēc publiskām fotogrāfijām. Vēl četriem objektiem izveidoti atsevišķi modeļi pēc attēliem no Wikimedia Commons. Tajos redzama [Priekules slimnīca](https://commons.wikimedia.org/wiki/File:Priekules_slimn%C4%ABca.jpg) un [otrs tās skats](https://commons.wikimedia.org/wiki/File:Priekules_slimn%C4%ABca_2.jpg), [baptistu baznīca](https://commons.wikimedia.org/wiki/File:Priekules_baptistu_bazn%C4%ABca.jpg), [maizes ceptuve](https://commons.wikimedia.org/wiki/File:Priekules_maizes_ceptuve.jpg) un [lidlauka angārs](https://commons.wikimedia.org/wiki/File:Priekules_lidlauka_ang%C4%81rs.jpg). Slimnīcas dienvidu korpuss veidots pēc VZD kontūras un lāzera mērījumiem. Foto avoti un piezīmes ir failā [Eku_parbaude.csv](parskati/Eku_parbaude.csv). Foto var attēlot tikai daļu ēkas vai senāku apdari. Šo avotu fotogrāfijas spēlē nav iebūvētas.

249 OSM ēku agrākā kontūra precizēta ar detalizētāku kadastra kontūru. 11 ēkām lāzera punktos nošķirta galvenā jumta dzega no zemākas piebūves. 125 ēkām pie citas ēkas esoša siena atstāta bez logiem. 248 ēku ieejas puse aplēsta pēc lieveņa kontūras, pievedceļa, vārtiem vai seguma. Precīza durvju pozīcija nav zināma. Uz 60 ēkām redzami 85 lāzerskenējumā konstatēti izvirzījumi, kas var būt skursteņi vai ventilācijas izvadi. Pēc zemās veģetācijas 7 lāzerskenējuma kvadrātos modelēti 469 iespējami krūmu rindu posmi un divām kartē atzīmētām norobežojumu līnijām pievienoti dzīvžogi. Pie Ķieģeļu ielas redzams video apstiprinātais paneļu žogs. Pie Vaiņodes ielas atbalsta sienas un margām ņemts vērā OpenStreetMap norādītais šķēršļa veids. Tie nenorāda īpašumu robežas.


- [Bijusī stacija no vairākām pusēm](https://commons.wikimedia.org/wiki/Category:Priekule_train_station), [Priekules kultūras nams](https://kulturasdati.lv/lv/kulturas-centri/priekules-kulturas-nams), [Parka namiņš Parka ielā 18](https://www.dienvidkurzeme.travel/visainfo/item/naktsmitnes/priekule/parka-namins/) un [Galvenās ielas segums un apstādījumi 2025. gadā](https://www.liepajniekiem.lv/zinas/novados/foto-sakarto-brauktuves-jurmalciema-un-priekule/).

- [Jaunais depo 2024. gadā](https://www.lsm.lv/raksts/zinas/latvija/15.03.2024-ugunsdzeseji-tikai-pec-9-menesiem-parcelas-uz-jaunajiem-depo.a546889/) un [atklāšana 2023. gadā](https://www.lsm.lv/raksts/zinas/latvija/01.06.2023-latvija-atklati-pirmie-divi-katastrofu-parvaldisanas-centri.a511092/), LSM.
- [Ziedu veikals un frizētava](https://www.liepajniekiem.lv/zinas/novados/foto-priekules-centra-zem-viena-jumta-majo-frizetava-un-ziedu-veikals/), [veikala stāvlaukums](https://www.liepajniekiem.lv/zinas/novados/priekule-labiekarto-stavlaukumu-pie-veikala/) un [dzīvojamo māju vēsturiskie skati](https://www.liepajniekiem.lv/zinas/novados/priekules-karosta-pamazam-sak-atdzimt/), Liepajniekiem.lv.
- [Liepājas ielas](https://kadastrakarte.lv/kadastra-karte/priekule/liepajas-iela) un [Smilšu ielas](https://kadastrakarte.lv/kadastra-karte/priekule/smilsu-iela) adrešu informācija. [Aizputes ielas kopskats](https://commons.wikimedia.org/wiki/File:Aizputes_iela,_Priekule_(P114).jpg).

## Datu avoti un licences

- VSIA Autotransporta direkcija, [Pieturvietas](https://data.gov.lv/dati/dataset/pieturvietas), CC0 1.0. No faila `BusStops.csv` atlasīti nosaukumi, kodi un aptuvenās vietas kartes robežās. Pāru zīmes piesaistītas attiecīgajai ceļa malai. Salīdzinājumam izmantoti [Skolas](https://www.google.com/maps/@56.4385456,21.5818543,3a,73.7y,293h,86t/data=!3m4!1e1!3m2!1sx4DllICvLCqxEwyilIXIdA!2e0), [Smilšu ielas](https://www.google.com/maps/@56.442167,21.6086267,3a,73.7y,329h,86t/data=!3m4!1e1!3m2!1s1_M0-jxF9Kz8lqUQ2fgHUw!2e0) un citi Street View skati no `src/compare.js`.

- © Valsts zemes dienests, [Valsts adrešu reģistra atvērtie dati](https://data.gov.lv/dati/dataset/varis-atvertie-dati), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Ielu asis pārveidotas spēles koordinātās, salīdzinātas ar brauktuvēm un izmantotas ielu nosaukumu, posmu un garumu precizēšanai. Klusā un Mazā iela papildinātas pēc reģistra un LĢIA ortofoto.

- © Valsts zemes dienests, [Kadastra informācijas sistēmas atvērtie dati](https://data.gov.lv/dati/dataset/kadastra-informacijas-sistemas-atvertie-dati) un [atvērtie telpiskie dati](https://data.gov.lv/dati/dataset/kadastra-informacijas-sistemas-atverti-telpiskie-dati), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Vietējā izlasē savietotas būvju kontūras un klasificēti ēku raksturlielumi. LĢIA 6. cikla WMS izmantots arī jumtu toņu aprēķiniem ar 25 cm pikseļiem.

- [OpenStreetMap līdzautori](https://www.openstreetmap.org/copyright), Latvijas izgriezums no [Geofabrik](https://download.geofabrik.de/europe/latvia.html). Paplakas ceļa apkārtnei izmantots [OpenStreetMap API](https://wiki.openstreetmap.org/wiki/API_v0.6). Pielāgotā kartes datubāze `data/town.json`, `data/north.json` un `data/paplaka.json` pieejama ar [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Koordinātas, ģeometrija un atribūti pārveidoti spēlei.
- [Latvijas Ģeotelpiskās informācijas aģentūra](https://www.lgia.gov.lv/lv/atvertie-dati), © LĢIA, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Izmantots 20 m digitālais reljefa modelis, klasificēti aerolāzerskenēšanas dati un 6. cikla krāsainā ortofotokarte (2016–2018) no LVM GEO WMS un [LĢIA atvērtajiem datiem](https://s3.storage.pub.lvdc.gov.lv/lgia-opendata/). Atlasīts Priekules apvidus, interpolēts reljefs un aprēķinātas ēku un veģetācijas pazīmes. Ortofoto izmantots 1 m izšķirtspējā.
- Vecpils autotrases viduslīnija un starta taisne iezīmētas pēc LVM GEO 8. cikla ortofoto. Reljefs iegūts no [lāzerskenēšanas datiem](https://s3.storage.pub.lvdc.gov.lv/lgia-opendata/las/3134/3134-15-15.las) un izlīdzināts 4 m režģī. Abi avoti © LĢIA, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Foto nomērītā viduslīnija ir ap 890 m. Plāns vienmērīgi palielināts par 10,14 %, lai aplis atbilstu [LAF 2025. gada nolikuma](https://laf.lv/wp-content/uploads/2025/07/Nolikums-Vecpils-02.08.2025-1.pdf) 3.2. punktam. Segums un līkumi salīdzināti ar [Autocross.lv aprakstu](https://www.autocross.lv/trases/#tab-vecpils).
- [Infinite, 3D Head Scan](https://github.com/mrdoob/three.js/tree/dev/examples/models/gltf/LeePerrySmith) no [triplegangers.com](https://www.triplegangers.com/), Lee Perry-Smith, [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). Gata tuvplānam `tools/kino/galva.py` pielāgo virsmu Rocketbox mīmikas tīklam un apvieno ādas krāsas, spīduma un reljefa datus ar Gata materiāliem. Rezultāts ir `src/kino/people/gatis4.bin`.
- [Live Link Face ieraksts alex_rom_3.csv](https://github.com/alexdjulin/LiveLinkFace-CSV-Retarget-For-Motionbuilder/blob/6492a4a14721ed2c080ae739f453dc667d580f16/anim/alex_rom_3.csv), © 2021 Alexandre Donciu-Julin, MIT. Atlasīti sejas kustību fragmenti Gata reakcijām (`src/kino/seja.js`). Abu avotu licenču teksti ir `src/kino/people/LICENSE.txt`.
- [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox) cilvēki un kustības ainai “Pie Getza loga” (`src/kino/people/*.bin`, `src/kino/clips.bin`), © 2020 Microsoft, MIT. Apģērbs pārkrāsots, Gata seja salikta no diviem tēliem. Licences teksts ir `src/kino/people/LICENSE.txt`.
- [CMU Graphics Lab Motion Capture Database](http://mocap.cs.cmu.edu/) cilvēku kustības ainai “Pie Getza loga” (`src/film/moves.js`), BVH faili no [una-dinosauria/cmu-mocap](https://github.com/una-dinosauria/cmu-mocap). Drīkst lietot bez ierobežojumiem. The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217.
- [Poly Haven](https://polyhaven.com/license) CC0 materiāli [Asphalt 01](https://polyhaven.com/a/asphalt_01), [Concrete Pavers](https://polyhaven.com/a/concrete_pavers), [Gravel Road](https://polyhaven.com/a/gravel_road) un [Kloofendal 38d Partly Cloudy Pure Sky](https://polyhaven.com/a/kloofendal_38d_partly_cloudy_puresky). Koku mizas raksts `data/materials/miza.jpg` ir no [Bark Brown 02](https://polyhaven.com/a/bark_brown_02) (kreisā puse) un [Pine Bark](https://polyhaven.com/a/pine_bark) (labā), arī CC0. Mākoņi `data/materials/makoni.jpg` ir no [Sunflowers Pure Sky](https://polyhaven.com/a/sunflowers_puresky), bruģa augstumi `concrete_pavers_height.jpg` no Concrete Pavers, centra ēku apmetums, ķieģeļi un dakstiņi (`apmetums_n.jpg`, `kiegeli_n.jpg`, `dakstini.jpg`, `dakstini_n.jpg`) no [White Rough Plaster](https://polyhaven.com/a/white_rough_plaster), [Medieval Red Brick](https://polyhaven.com/a/medieval_red_brick) un [Roof Tiles 14](https://polyhaven.com/a/roof_tiles_14), visi CC0.
- Zāliena tekstūra `data/materials/lawn.jpg` ir pašu zīmēta: `python tools/lawn_texture.py`.
- Three.js MIT licences teksts ir iekļauts spēles HTML failā.

## Bunka

Bunkas 3 × 3 km izgriezums ietver [ciema robežu](https://www.openstreetmap.org/relation/18537498). Ielas, ēkas, adreses, Vārtāja un [Bunkas dzirnavu ezers ar salu](https://www.openstreetmap.org/relation/14352179) ir no [© OpenStreetMap līdzautoru datiem](https://www.openstreetmap.org/copyright), ODbL 1.0. No 223 ēkām 206 ir © VZD kadastra dati (Dienvidkurzemes novads, 0027000, 2026. gada 22. decembra ieraksti). VZD un LĢIA avoti un CC BY 4.0 licence norādīti augstāk.

Reljefs, 222 ēku augstumi un 2451 koku galotne iegūta no © LĢIA LAS lapām 3132-35-41 līdz 43, 51 līdz 53 un 3132-45-11 līdz 13. Vienas ēkas augstums aplēsts. Zemes un jumtu toņi, kā arī laukumi pie kultūras nama veidoti pēc 6. cikla ortofoto 3132-35_3, 35_4, 45_1 un 45_2. Četri koki izlaisti, lai būtu redzama ieeja. Saīsinātais V1206 savienojums un koku rinda tajā veidoti spēlei.

[Kultūras nama](https://www.openstreetmap.org/way/143349707) modelis balstīts kadastra kontūrā 64460050233001, 12,2 m augstumā un ortofoto redzamajos jumtos. Pagasta pārvaldes vieta pie kultūras nama ir spēles orientieris. Fasādes, ieeja, karogs un zīmes interpretētas. Street View salīdzinājums nebija pieejams.

## Purmsāti

- © [OpenStreetMap līdzautori](https://www.openstreetmap.org/copyright), [OSM API izgriezums](https://api.openstreetmap.org/api/0.6/map?bbox=21.495,56.388,21.555,56.430) ap visu ciema robežu (relācija 18537484). Spēlei pielāgotie ceļi, zonas, ūdeņi, bijušā dzelzceļa posmi un ar kadastru savietotās ēkas ir failos `data/purmsati.json` un `data/purmsati_houses.json` ar [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/).
- © Valsts zemes dienests, [telpiskie dati](https://data.gov.lv/dati/dataset/kadastra-informacijas-sistemas-atverti-telpiskie-dati) un [kadastra ieraksti](https://data.gov.lv/dati/dataset/kadastra-informacijas-sistemas-atvertie-dati), CC BY 4.0. Dienvidkurzemes novada kontūras, stāvi, lietojums un publiskās adreses. Atlasītas 154 ēkas, izlaižot sīkas būves zem 25 m² un robežu šķērsojošas kontūras. Adrešu meklētājā ir ielu numuri un publisko vietu nosaukumi.
- © [LĢIA](https://www.lgia.gov.lv/lv/atvertie-dati), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). [LAS lapas](https://s3.storage.pub.lvdc.gov.lv/lgia-opendata/las/3132/) 3132-15-42, 43, 52 un 53 devušas reljefu, 154 ēku augstumus un 1816 koku vietas. [6. cikla ortofoto](https://s3.storage.pub.lvdc.gov.lv/lgia-opendata/ortofoto_rgb_v6/3132/) 3132-15_3 un 3132-15_4 izmantots zemes attēlam un 127 jumtu krāsām. No 25 cm attēla iezīmētas divas skolas iebrauktuves un trīs laukumi, kas trūka OSM. Pie saimniecības ēkas 64980040201009 līkums pārbīdīts ap 3 m, lai auto var izbraukt.
- Mežupes pamatskolas modelis attēlo Purmsātu muižu (VZD 64980040149001). Garā korpusa, šķērsspārna un jumtu izmēri balstīti kadastrā, ortofoto un lāzerskenējumā. Fasādes krāsa, logi, kāpnes, karogs un plāksnes ir aplēses. Ielas līmeņa panorāmas nav pārbaudītas. Vietās bez seguma datiem segums aplēsts pēc ceļa veida. Ārpus ciema saīsinātais savienojums, tā apstādījumi un norāžu vietas ir veidotas spēlei.
