# Lielā iela gar “Kurzemi”

10 sekunžu video skice ar BMW M4. Iela, fasāde, izkārtnes un laukums modelēti aptuveni, bez kartes mērījumiem vai pārbaudes pēc fotogrāfijām. Šī ir atsevišķa filmēšanas aina. Tai nav piesaistes GPS, maršrutēšanas vai sadursmju kartes. Spēlētāju karti tā nemaina.

Pēc `npm ci` projekta saknē vajag Chrome vai Chromium ar WebGL 2 un FFmpeg ar libx264 un AAC. Ja pārlūku neatrod, iestati `CHROME` uz izpildfaila ceļu.

```sh
CHROME=/usr/bin/chromium node tools/liepaja/clip.mjs
```

Rezultāts ir `.work/liepaja/Liepaja-Kurzeme.mp4` (1280 × 720, 24 kadri/s). Visus 240 PNG saglabā `.work/liepaja/kadri`. Ar `--no-kadriem` pēc skaņas labojumiem video saliek no jau gataviem kadriem. Ar `--skana` sagatavo tikai stereo skaņu (48 kHz, f32le). Pēc ainas vai brauciena izmaiņām palaid pilno komandu.

Atsevišķam skatam pie veikala izmanto šo komandu.

```sh
CHROME=/usr/bin/chromium node tools/shot.mjs tools/liepaja/scene.js .work/liepaja "season=ultraplus&frame=130&name=ieeja"
```

Auto, riteņi, motora skaņa, fizika, debesis, asfalta šķembas, koki, puķes, gājēji un pēcapstrāde izmanto projekta moduļus. Apgaismojums, slapjās ielas atspulgi un kameras kustība veidoti klipam. Kadru sagatavošanas ilgums nerāda spēles ātrdarbību.

[BMW M4 F82](https://sketchfab.com/3d-models/bmw-m4-f82-5d392c37794441d19c65fb1a5acbb19e) veidoja 3D Cars Studio (3DC_STUDIO), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). [Modeļa pielāgojumi](../../docs/auto.md) un [materiālu avoti](../../docs/avoti.md).
