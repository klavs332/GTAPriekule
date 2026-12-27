# Lielā iela gar “Kurzemi”

10 sekunžu brauciens ar BMW M4 gar Rožu laukumu un tirdzniecības namu “Kurzeme”. Atsevišķa filmēšanas aina ar kartē balstītu ielas posmu. Spēlētāju karte nemainās. Aina neietver maršrutēšanu un sadursmju karti.

## Cik precīza ir vieta

- OpenStreetMap dati nosaka Lielās ielas asi, abus tramvaja sliežu ceļus, pāreju pie veikala, laukuma kontūru, apaļo taku, pulksteņa vietu un [ēkas pamatni](https://www.openstreetmap.org/way/87396342). Ēkas augstums kartes datos ir 14 m. Fasādes garākā taisnā daļa modelī ir 46,6 m.
- [Ruslana Šuļgas foto no Rožu laukuma](https://www.liepajniekiem.lv/zinas/sabiedriba/foto-rozes-bauda-sauli-un-gaida-lietu/) rāda tumšo stūra stiklojumu, pelēkās apdares šuves, trīs augšējo stāvu logu grupas, veikalu plāksnes, nojumi un pulksteni. [Skats uz ēku](https://cdn.liepajniekiem.lv/2026/07/13be-6a44fa99a23eb-scaled.jpg).
- [“Kurzemei” jauns logo](https://www.liepajniekiem.lv/zinas/sabiedriba/kurzemei-jauns-logo/) rāda jumta zīmes tuvplānu un ēku agrāk. Pēc tiem modelēti atsevišķi telpiski burti, apaļā emblēma un stiprinājumi. Garajai sienai izmantots arī senākais slīpais skats no šīs galerijas.
- [Egona Zīverta foto un raksts par Lielo ielu](https://www.liepajniekiem.lv/zinas/sabiedriba/liepaja-pec-ielu-rekonstrukcijas-nokaltusas-tris-vilkabeles-lielaja-iela-stadijumus-atjaunos/) palīdzēja izvietot jaunos kociņus gar ietvi. [Rožu laukuma kopskats](https://github.com/CannibalChoco/LiepajaTourGuide/blob/master/app/src/main/res/drawable-xxxhdpi/rose_square.png) palīdzēja izvietot soliņus un kokus ap puķu dobi.
- Fotogrāfijas izmantotas tikai kā vizuāli paraugi. Modelī un video nav fotoattēlu. Logu un burtu izmēri, stikla atspulgi, durvju novietojums, skatlogu saturs, ielas platums un apkārtējie nami ir aptuveni. Daļa nosaukumu pārbaudīta [OpenStreetMap uzņēmumu datos](https://github.com/Civic-Perks/civic-perks-osm-lv/blob/main/osm-cells/n56/56.50%2C21.01%2C56.51%2C21.02.json).

## Kartes avoti

© [OpenStreetMap dalībnieki](https://www.openstreetmap.org/copyright), [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Atvasinātās koordinātas failā [map.js](map.js) pieejamas ar šo pašu licenci. Izmantots Protomaps slānis no [Survkit v6](https://github.com/just1984/survkit-maps/releases/tag/v6), fails `latvia_20261223.pmtiles`, fragments `15/18296/10120`, slāņi `buildings`, `landuse`, `roads`, `pois`. [Sliežu platuma avots](https://github.com/enwo02/train-tracker/blob/main/data/tiles/56_21.geojson).

Koordinātas ir metros. No EPSG:3059 austrumu un ziemeļu koordinātām iegūst `X = E − 316055,396 + 14,065` un `Z = 266563,853 − N + 12,595`. Pagriež gar fasādi ar `x = −0,517 X + 0,856 Z` un `z = −0,856 X − 0,517 Z`. Punkti noapaļoti līdz decimetriem un kontūras vienkāršotas. Ielas asi starp punktiem nogludina līkne.

## Video sagatavošana

Pēc `npm ci` projekta saknē vajag Chrome vai Chromium ar WebGL 2 un FFmpeg ar libx264, AAC un drawtext. Ja pārlūku neatrod, iestati `CHROME` uz izpildfaila ceļu.

```sh
CHROME=/usr/bin/chromium node tools/liepaja/clip.mjs
```

Rezultāts ir `.work/liepaja/Liepaja-Kurzeme-3.mp4` (1280 × 720, 24 kadri/s). Visus 240 PNG saglabā `.work/liepaja/kadri`. Ar `--no-kadriem` pēc skaņas labojumiem video saliek no jau gataviem kadriem. Ar `--skana` sagatavo tikai stereo skaņu (48 kHz, f32le). Pēc ainas vai brauciena izmaiņām palaid pilno komandu.

Atsevišķam kadram no brauciena un skatam no Rožu laukuma izmanto šīs komandas.

```sh
CHROME=/usr/bin/chromium node tools/shot.mjs tools/liepaja/scene.js .work/liepaja "season=ultraplus&frame=81&name=ieeja"
CHROME=/usr/bin/chromium node tools/shot.mjs tools/liepaja/scene.js .work/liepaja "season=ultraplus&view=laukums&name=laukums"
```

Auto, riteņi, motora skaņa, fizika, debesis, asfalta šķembas, koki, puķes, gājēji un pēcapstrāde izmanto projekta moduļus. Apgaismojums, slapjās ielas atspulgi un kameras kustība veidoti klipam. Kadru sagatavošanas ilgums nerāda spēles ātrdarbību.

[BMW M4 F82](https://sketchfab.com/3d-models/bmw-m4-f82-5d392c37794441d19c65fb1a5acbb19e) veidoja 3D Cars Studio (3DC_STUDIO), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). [Modeļa pielāgojumi](../../docs/auto.md) un [materiālu avoti](../../docs/avoti.md).
