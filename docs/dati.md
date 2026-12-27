# Kartes un ēku datu pārrēķins

Šo vajag tikai tad, ja maina pašus datus mapē `data/`. Parastam labojumam pietiek ar `node tools/build.mjs`. Python rīki lieto izejas datus, kuru repozitorijā nav.

## Izstrāde

Spēli var pārbūvēt no jau sagatavotajiem datiem ar Node.js 22. PowerShell vidē izmanto `npm.cmd ci`, `npm.cmd test` un `npm.cmd run build`. Spēles palaišanai tas nav vajadzīgs.

Ielu mērījumus atjauno ar `python tools/street_audit.py`, pēc tam `python tools/street_labels.py`. Otrais skripts izveido `data/street_spans.json` un `docs/parskati/Ielu_garumi.md`. Mainot OSM izgriezumu, jāpārbauda sadalītie ceļi un mezglu indeksi. Ar `node tools/view.mjs` sagatavo testa skatu, ko var atvērt kā `.work/view.html?crash=sign`, lai atkārtotu trieciena kadru.

Vietas, ko īpašnieks saķeres kartē iezīmējis kā braucamas, ir `data/paving_marks.json`. `node tools/paving.mjs` (vajag Python ar `shapely`) no tām izveido `data/paving.json`, ko lieto zemes zīmējums un riteņu saķere.

Zeme zem riteņiem nāk no `src/soil.js`: kas zemei uzkrāso laukumu, piebrauktuvi vai celiņu, tas to tur arī pieraksta. `node tools/segums.mjs` salīdzina zīmējumu ar saķeri un parāda vietas, kur tie nesakrīt. Katrs ritenis segumu nolasa pats (`wheelGround()` failā `src/town.js`), un `stand()` failā `src/dynamics.js` no tā aprēķina katras ass saķeri un vilkmi uz mīkstāko pusi. Darbnīcu grants pagalmus no gaisa attēla izveido `tools/gravel_yards.py` (vajag Python ar `numpy`, `pillow`, `shapely` un `scikit-image`).

Detalizēto datu atkārtotai izveidei pēc sākotnējo datu sagatavošanas izmanto `python tools/cadastre.py`, `python tools/roof_fit.py`, `python tools/aerial.py` un `python tools/annexes.py`. Pēdējais rīks izmanto atsevišķu darba mapi papildu ēku mērījumiem. Ja visi izejas kopsavilkumi saglabāti, var izmantot `--cached`. Pēc tam pārbūvē spēli. `node tools/audit.mjs` izveido tabulu `docs/parskati/Eku_parbaude.csv`.

Priekules datu koordinātas ir LKS-92 TM, x = E − 351300 un z = 257600 − N. Datubāzi sagatavo `tools/extract.py` un `tools/city.py`. Reljefu apstrādā `tools/terrain.py` un `tools/center.py`. Ortofoto toņus aprēķina `tools/ortho.py`.

Paplakas ceļa posmus, mežu, kokus un Virgu uz dienvidiem no Judu kapiem sagatavo `python tools/paplaka.py` no OpenStreetMap un LĢIA datiem. Rīks izmanto `data/town.json` un `data/north.json` ceļu galus. Tas izveido `data/paplaka.json` un rietumu ortofoto `priekule_rietumi.jpg` (2200 × 2600 m, no z = −2500 līdz 100). Pēc tam ar `python tools/web_images.py` atjauno arī WebP kopiju.

Kad sagatavota jauna LiDAR datu versija, `node tools/survey.mjs --buildings --trees` nolasa sagatavotos failus un atjaunina spēles izgriezumu `data/survey.json`. Komanda `python tools/center.py` no pabeigtajiem reljefa datiem failā `.work/claude_lidar/dtm/index.json` izveido `data/center.bin`. Pēc tam atkārtoti palaiž testus un pārbūvē spēli. Avota faili paliek nemainīti.

Adrešu failu `data/addresses.json` no tā paša OpenStreetMap izgriezuma izveido `tools/addresses.py`. Uz to attiecas ODbL 1.0. Salīdzinājuma lapu no spēles PNG kadriem un oficiālajām Google saitēm izveido `node tools/compare.mjs`. Pārlūka pārbaudei `node tools/smoke.mjs` izveido testa kopiju `.work/smoke.html`. Atverot to ar `#test`, tiek pārbaudīta vadība, kartes darbība, adreses izvēle un salīdzinājuma pogas. Pārbaudes laikā Google pieprasījumi ir aizstāti ar saišu pārbaudi. `#driver` un `#map` parāda atsevišķus testa skatus.

## Fasāžu un priekšdārzu datu atjaunošana

Pēc iepriekš aprakstītās datu sagatavošanas no projekta saknes palaid `python tools/facade_survey.py`, `python tools/entrances.py` un `python tools/chimneys.py`. Zemās veģetācijas atjaunošanai `python tools/low_plants.py` izmanto saglabāto reljefu un atkārtoti lejupielādē nepieciešamos LĢIA punktu mākoņus pa vienam. Pēc tam palaid `python tools/plant_rows.py`. Ēku apdares avoti un individuālās korekcijas glabājas `data/visual_matches.json`. Pārskatu atjauno ar `node tools/audit.mjs`, spēli ar `npm run build` un testus ar `npm test`.

Vietējām fotogrāfijām izmanto `tools/photos.py` un mapi `foto`. Būvēšanas laikā `tools/wall-images.mjs` nolasa tikai apstrādātos failus no `data/photos.json`. Tie tiks iekļauti pašā HTML, tāpēc ar šādu failu jāapietas tāpat kā ar pašām fotogrāfijām. Pēc noklusējuma saraksts ir tukšs. Attēls tiek centrēts un apgriezts atbilstoši sienas proporcijai. Atsevišķajiem arhitektūras modeļiem attēla plakne tiek pieskaņota aptuveni.

## Vaiņode

Abu apdzīvoto vietu mērogs ir 1:1. Vaiņodes LKS-92 TM koordinātām x = E − 362200 un z = 255200 − N. `src/compare.js` pārrēķina abu karšu koordinātas Google Street View saitēm. Saīsinātajā posmā starp x = 2500 un 3800 saites rāda tikai aptuvenu atrašanās vietu.

No projekta saknes šādā secībā palaiž Python rīkus ar Priekules datu apstrādes bibliotēkām (arī laspy, scipy, shapely 2, pyproj un Pillow). Starpdati glabājas `.work/vainode/` un `.work/cadastre/`.

1. `python tools/vainode.py` sagatavo OpenStreetMap ceļus, apkaimes un koordinātu pārrēķinu.
2. `python tools/vainode_land.py terrain` no 16 LĢIA LAS lapām izveido reljefu ar 8 m soli.
3. `python tools/vainode_photo.py` saliek ortofoto, sagatavo 2 m attēlu spēlei un 1 m attēlu jumtu krāsām.
4. `python tools/vainode_houses.py` savieno ēkas ar kadastru, izmēra jumtus un atlasa kontūras.
5. `python tools/vainode_land.py trees` atlasa kokus, ņemot vērā ceļus un ēkas.

## Bunka

No saknes palaid `python tools/bunka.py` ar tām pašām bibliotēkām kā Vaiņodei. Rīks secīgi apstrādā OSM, zemes un vainagu rastrus, ortofoto, ēku kontūras un jumtus, tad atlasa kokus. Kopīgajām funkcijām failos `tools/vainode*.py` nodod Bunkas robežas un nobīdes. Lejupielādes glabājas `.work/bunka/` un Dienvidkurzemes novada kopīgajā `.work/cadastre/`. Izvade ir `data/bunka*.json`, `data/bunka_land.bin`, `data/materials/bunka.jpg` un `data/web/bunka.webp`.

LKS-92 TM robežas ir E 345000–348000, N 263000–266000. Spēlē x = E − 351000 un z = 258500 − N. Augstumi ir 376 × 376 punkti ik pēc 8 m, mazākā baita secībā, 4 cm vienībā. `src/bunka.js` savieno V1206 galus (−3351,68, −4100) un (−3575,32, −4500). Tikai starp tiem GPS ir interpolēts. `src/extent.js` izvieto Bunkas ortofoto brīvajā 1500 × 1000 laukumā pa labi no Vaiņodes.

## Purmsāti

Purmsātu izgriezumam LKS-92 TM metros x = E − 350500 un z = 256900 − N. Robežas spēlē ir x no −4500 līdz −2500, z no 1900 līdz 3900. Ciema mērogs ir 1:1. Vienīgais saīsinātais posms ir V1211 starp diviem viena OSM ceļa (117789853) izgriezumiem no (−1442,68, 1350) līdz (−2574,68, 1900). Tā garums spēlē ir 1274 m. Šajā posmā koordinātas un lauki ir aptuveni.

Ar Vaiņodes rīku atkarībām no projekta saknes palaiž šādā secībā. Starpdati ir `.work/purmsati/` un kopīgajā VZD kešatmiņā `.work/cadastre/`.

1. `python tools/purmsati.py` sagatavo ceļu tīklu, skolas iebrauktuves, laukumus, ūdeņus, zonas un GPS pārrēķinu.
2. `python tools/purmsati_land.py terrain` izveido 251 × 251 augstumu režģi ar soli 8 m. Katrā punktā ir divi baiti mazākā baita secībā, viena vienība ir 4 cm. Spēlē no augstuma metros atņem 55 m.
3. `python tools/purmsati_photo.py` sagatavo ortofoto jumtu krāsām un spēlei.
4. `python tools/purmsati_houses.py` savieno kadastra kontūras ar OSM, atlasa adreses, mēra ēkas un pievieno skolas kāpņu kontūru.
5. `python tools/purmsati_land.py trees` atlasa koku galotnes, atbrīvojot ceļus, stāvlaukumus un ēkas.

Iebrauktuves un kāpnes ir piesaistītas konkrētiem ceļu mezgliem un skolas kontūrai. Atjauninot avotus, pārbauda tās pret ortofoto un spēles modeli `src/mezupes.js`. Maršrutu pārbaude ir `tools/segums_test.mjs`.

## Gramzda

Vajag tās pašas bibliotēkas kā Vaiņodei, arī requests, lxml un pyshp. No projekta saknes palaid `python tools/gramzda.py`. Atsevišķi soļi secībā ir `roads`, `terrain`, `photo`, `houses` un `trees`, piemēram, `python tools/gramzda.py houses trees`. Lejupielādes glabājas `.work/gramzda/` un Dienvidkurzemes kopīgajā `.work/cadastre/`. Kartes koordinātas ir x = E − 351400, z = 253200 − N. Pilnā 4 × 4 km reljefa un ortofoto režģa sākums ir (−1400, 1200), spēlē Gramzdai izmantota daļa no (−1400, 1950) līdz (2500, 5200). Reljefs ir 501 × 501 augstums ar soli 8 m, mazāk nozīmīgais baits pirmais, viens vienums ir 4 cm.

Pēc jauna OSM izgriezuma pārbaudi ielu posmu dalījumu pēc VZD reģistra, dīķu loku savienojumus un P114 galus. Spēlei veidotais posms ir no (824,55, 1350) līdz (1174,35, 1950). Pārējā maršrutā no (506,01, 984,02) līdz (768,99, 3126,78) saglabātas īstās ceļa asis. GPS saites starpposmā ir aptuvenas.
