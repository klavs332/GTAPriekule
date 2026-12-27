# Lielā iela gar “Kurzemi”

10 sekunžu brauciens ar BMW M4 gar Rožu laukumu un tirdzniecības namu “Kurzeme”. Atsevišķa filmēšanas aina ar kartē balstītu ielas posmu. Spēlētāju karte nemainās. Aina neietver maršrutēšanu un sadursmju karti.

## Cik precīza ir vieta

- OpenStreetMap dati nosaka Lielās ielas asi, abus tramvaja sliežu ceļus, pāreju pie veikala, laukuma kontūru, apaļo taku, pulksteņa vietu un [ēkas pamatni](https://www.openstreetmap.org/way/87396342). Ēkas augstums kartes datos ir 14 m. Fasādes garākā taisnā daļa modelī ir 46,6 m.
- [Rožu laukuma foto](https://github.com/CannibalChoco/LiepajaTourGuide/blob/master/app/src/main/res/drawable-xxxhdpi/rose_square.png) palīdzēja izvietot soliņus un kokus ap puķu dobi. Foto nav iekļauts ainā. Tajā neredz “Kurzemes” fasādi.
- Fasādes apdare, skatlogi, ieejas un izkārtņu izvietojums ir autora interpretācija. Veikalu nosaukumiem izmantoti [kartē norādītie uzņēmumi](https://github.com/Civic-Perks/civic-perks-osm-lv/blob/main/osm-cells/n56/56.50%2C21.01%2C56.51%2C21.02.json). Nav pārbaudīts, vai visi veikali joprojām darbojas. Ielas platums, apstādījumi, tālākās ēkas un mazās detaļas ir aptuvenas.

## Kartes avoti

© [OpenStreetMap dalībnieki](https://www.openstreetmap.org/copyright), [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Atvasinātās koordinātas failā [map.js](map.js) pieejamas ar šo pašu licenci. Izmantots Protomaps slānis no [Survkit v6](https://github.com/just1984/survkit-maps/releases/tag/v6), fails `latvia_20261223.pmtiles`, fragments `15/18296/10120`, slāņi `buildings`, `landuse`, `roads`, `pois`. [Sliežu platuma avots](https://github.com/enwo02/train-tracker/blob/main/data/tiles/56_21.geojson).

Koordinātas ir metros. No EPSG:3059 austrumu un ziemeļu koordinātām iegūst `X = E − 316055,396 + 14,065` un `Z = 266563,853 − N + 12,595`. Pagriež gar fasādi ar `x = −0,517 X + 0,856 Z` un `z = −0,856 X − 0,517 Z`. Punkti noapaļoti līdz decimetriem un kontūras vienkāršotas. Ielas asi starp punktiem nogludina līkne.

## Video sagatavošana

Pēc `npm ci` projekta saknē vajag Chrome vai Chromium ar WebGL 2 un FFmpeg ar libx264, AAC un drawtext. Ja pārlūku neatrod, iestati `CHROME` uz izpildfaila ceļu.

```sh
CHROME=/usr/bin/chromium node tools/liepaja/clip.mjs
```

Rezultāts ir `.work/liepaja/Liepaja-Kurzeme-2.mp4` (1280 × 720, 24 kadri/s). Visus 240 PNG saglabā `.work/liepaja/kadri`. Ar `--no-kadriem` pēc skaņas labojumiem video saliek no jau gataviem kadriem. Ar `--skana` sagatavo tikai stereo skaņu (48 kHz, f32le). Pēc ainas vai brauciena izmaiņām palaid pilno komandu.

Atsevišķam skatam pie veikala izmanto šo komandu.

```sh
CHROME=/usr/bin/chromium node tools/shot.mjs tools/liepaja/scene.js .work/liepaja "season=ultraplus&frame=130&name=ieeja"
```

Auto, riteņi, motora skaņa, fizika, debesis, asfalta šķembas, koki, puķes, gājēji un pēcapstrāde izmanto projekta moduļus. Apgaismojums, slapjās ielas atspulgi un kameras kustība veidoti klipam. Kadru sagatavošanas ilgums nerāda spēles ātrdarbību.

[BMW M4 F82](https://sketchfab.com/3d-models/bmw-m4-f82-5d392c37794441d19c65fb1a5acbb19e) veidoja 3D Cars Studio (3DC_STUDIO), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). [Modeļa pielāgojumi](../../docs/auto.md) un [materiālu avoti](../../docs/avoti.md).
