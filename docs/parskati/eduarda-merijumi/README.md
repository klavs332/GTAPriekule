# Grafikas mērījumi Eduarda datorā, 2026-12-27

- Videokarte: AMD Radeon RX 9070 XT (draiveris 32.0.32015.7029). Procesors: AMD Ryzen 7 7800X3D. 32 GB, 2560x1440, 75 Hz.
- Spēle: 0.409, komits 4a6ef80 (pirms mākoņa labojumiem). Chrome 159.0.8154.113, Edge 159.0.4402.78.
- Videokartes ms kadrā, Chrome, vidējais no divām kārtām. Procesora iebūvētā videokarte datorā nav ieslēgta, tāpēc ar to nav mērīts.

| Līmenis | Attēls | Centrs | Liepājas | Līgo | Vaiņode | Salons* | Nakts | Zīmējumi / tūkst. trijstūru centrā |
|---|---|---|---|---|---|---|---|---|
| Ātra | 1115x627 | 0,44 | 0,27 | 0,23 | 0,21 | 1,75 | 0,52 | 162 / 237 |
| Viegla | 1460x821 | 0,49 | 0,38 | 0,30 | 0,40 | 1,79 | 0,55 | 176 / 262 |
| Vidēja | 1738x977 | 1,13 | 0,53 | 0,56 | 0,62 | 2,67 | 0,95 | 201 / 453 |
| Parasta | 1920x1080 | 2,00 | 1,22 | 1,43 | 1,34 | 3,17 | 2,16 | 242 / 917 |
| Ultra | 1920x1080 | 4,29 | 2,83 | 3,44 | 2,86 | 6,16 | 5,19 | 271 / 1753 |
| Ultra+ | 1920x1080 | 4,79 | 3,33 | 3,98 | 3,35 | 6,69 | 5,75 | 274 / 1772 |
| Ultra+ lietus | 2560x1440 | 8,06 | 6,13 | | | | | 270 / 1756 |
| Ultra+ ziema | 2560x1440 | 7,54 | 4,15 | | | | | 278 / 1479 |

\* `izmaksas.js` salonu pārspīlē. Tas katrā kadrā patina laiku par 0,13 s, tāpēc salona ekrānu (384x216, `navigation()`) no jauna sūta gandrīz katrā kadrā: 1,4 ms Ātrajā, 1,8 ms Ultra+. Spēlē to dara 10 reizes sekundē. Īstajā spēlē Ātrajā: ārskats vidēji 0,13 ms, salons 0,21 ms.

| Līmenis | 1. | 2. | 3. |
|---|---|---|---|
| Ātra | spēlētāja auto 0,19 | auto ēna 0,13 | koki 0,11 |
| Viegla | spēlētāja auto 0,17 | koki 0,15 | auto ēna 0,11 |
| Vidēja | koki 0,32 | spēlētāja auto 0,22 | zeme 0,15 |
| Parasta | koki 0,57 | zeme 0,19 | auto ēna 0,18 |
| Ultra | koki 1,44 | ground.js 0,47 | zeme 0,42 |
| Ultra+ | koki 1,44 | ground.js 0,48 | zeme 0,42 |
| Ultra+ lietus | koki 1,81 | zeme 1,16 | ground.js 1,08 |
| Ultra+ ziema | koki 2,32 | zeme 0,51 | pēcapstrāde 0,50 |

Dārgākās daļas ir vidējais no visām ainām, izņemot salonu. "ground.js" ir `src/ground.js` rindas, "zeme" ir zemes flīzes.

## Chrome un Edge
Viens maršruts, 2560x1440 logs, bez kadru ierobežojuma, pamīšus pa trim braucieniem.

| Līmenis | Chrome FPS | Edge FPS | Chrome proc. / videok. ms | Edge proc. / videok. ms |
|---|---|---|---|---|
| Ultra+ | 224, 225, 224 | 232, 231, 232 | 4,1 / 3,2 | 3,9-4,0 / 3,2 |
| Viegla | 1005, 998, 1006 | 1011, 1019, 841 | 0,8 / 0,3 | 0,8-0,9 / 0,3 |

GL_RENDERER abos: ANGLE (AMD, AMD Radeon RX 9070 XT (0x00007550) Direct3D11 vs_5_0 ps_5_0, D3D11-32.0.32015.7029)

## Braukšana ar 75 Hz ekrānu (tools/fps.mjs, Chrome)
Visos datora līmeņos un abos telefona režīmos brauciena otrajā pusē 75 FPS.
Salons ar 75 Hz (Ultra+ un Parasta): 75 FPS, neviena kadra virs 20 ms.

Spēles kods nav mainīts.

## Faili
- `chrome1/`, `chrome2/`: divas `tools/izmaksas.js` kārtas ar Chrome. Tabulas augšā ir to vidējais.
- `edge1/`: viena kārta ar Edge.
- `fps/`: `tools/fps.mjs` izvade visiem līmeņiem un abiem telefona režīmiem.
- `poor` Ātra, `light` Viegla, `medium` Vidēja, `full` Parasta.

Nav mērīts: 5 minūšu brauciens ar roku un procesora iebūvētā videokarte. Šis zars ir tikai datiem, to nevajag savienot ar `main`.
