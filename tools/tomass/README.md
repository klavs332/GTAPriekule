# Tomasa lēciens

[Jaunām ainām izmanto kopīgo kino darbplūsmu un Tomasa aktiera sagatavi.](../cutscenes/README.md)

Atsevišķa vietējā Blender 4.5 aina. 312 kadri, 24 kadri sekundē, 13 sekundes, 1920 × 1080. Spēle turpina izmantot savu ievadu.

Pamatā ir spēles Tomass, airBaltic lidmašīnas modelis un īsie skaņu efekti. No jauna izveidotas pozas, lidojuma trajektorija, kameras kustība un apgaismojums. Lēcienu un pieeju pilsētai savieno laika pārlēciens. Deviņu sekciju izpletni un stropes vada atslēgkadri. Centra skatītāju pozām ir neliela reakcija uz piezemēšanos. Fons ir ierobežots ar esošo centra dekorāciju.

## Materiāli

- `centre.mjs` un `centre.js` no šī zara spēles datiem lokāli izveido `Centre.glb`. Tie saglabā ielu, ēkas, automašīnas un skatītāju pozas vienā laika momentā. Reakcijas izveido `street.py`. Sākotnējā versijā izmantoja Gata 15 dekorāciju. Atjaunotajā versijā var atšķirties skatītāju secība un automašīnas salona redzamība.
- [Qwantani Sunset (Pure Sky)](https://polyhaven.com/a/qwantani_sunset_puresky) no Poly Haven, CC0. [Lejupielādēt 4K HDR](https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/4k/qwantani_sunset_puresky_4k.hdr).
- Pārējās tekstūras un skaņas iegūst no spēles un ģenerē ar skriptiem. `canopy.mjs` veido oriģinālo NFS PRIEKULE apdruku, ko redz 185.–206. kadrā.
- Eksports, HDR, video un Blender projekti glabājas lokāli. Iepakoto `Tomass-final.blend` var atvērt bez GLB un HDR failiem. Montāžas joslā ir stereo skaņa. Krāsu korekcija un beigu titrs tiek pievienoti MP4 montāžā.

## Atkārtošana

Nepieciešami Blender 4.5 ar OptiX, Node 22+, Python ar NumPy, FFmpeg ar libx264 un Chrome. Skripti lasa TOMASS_DIR, CHROME un FFMPEG. Zemāk ir PowerShell piemērs no repozitorija saknes ar programmām PATH. Zemāk lejupielādē tikai norādīto CC0 apgaismojuma failu. Ja tev jau ir oriģinālais `Centre.glb`, iekopē to darba mapē un izlaid `centre.mjs`. Sākotnējā 1080p projekta darba mape bija `.work/t4`. Ja pēc izmaiņām kadri jārēķina no jauna, izvēlies jaunu TAKE mapi. Iesākta rendera turpināšanai atstāj to pašu.

```powershell
$env:TOMASS_DIR = '.work/t4-base'
$d = $env:TOMASS_DIR
New-Item -ItemType Directory -Path $d -ErrorAction Stop
Invoke-WebRequest -Uri 'https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/4k/qwantani_sunset_puresky_4k.hdr' -OutFile "$d/qwantani_sunset_puresky_4k.hdr"
npm ci
npm install --no-save --package-lock=false playwright
npx playwright install chromium
node tools/tomass/centre.mjs
node tools/tomass/export.mjs
node tools/tomass/title.mjs
node tools/tomass/canopy.mjs
python tools/tomass/sound.py
blender -b --factory-startup --python-exit-code 1 -P tools/tomass/sky.py
blender -b --factory-startup --python-exit-code 1 -P tools/tomass/jump.py
blender -b $d/Tomass.blend --python-exit-code 1 -P tools/tomass/pack.py
$env:PROFILE = 'final'
blender -b $d/Tomasa-leciens.blend --python-exit-code 1 -P tools/tomass/optimize.py
# Ja vajag Tomasa 5 aktieri, šeit pārej uz sadaļu “Tomasa tuvplānu versija”.
$env:PROFILE = 'film'
$env:TAKE = 'Cinema'
blender -b $d/Tomass-final.blend --python-exit-code 1 -P tools/tomass/render.py -- 1 312
$env:CUT = $env:TAKE
python tools/tomass/finish.py
python tools/tomass/check.py
```

Ja nav lokālā Chrome, Playwright var izmantot savu Chromium ar `npx playwright install chromium`. Manuālai apskatei ar OptiX lieto `blender $d/Tomass-final.blend -P tools/tomass/optix.py`. Ierīci izvēlas tikai konkrētajai Blender sesijai.

## Ainas uzbūve

- `performance.js` veido ķermeņa, plaukstu un skatiena kustību. `airframe.js` izgriež izeju un pievieno siksnas un atvēršanas gredzenu. `stunt.js` eksportē 3D modeļus, tekstūras un locītavu koordinātas.
- `sky.py` sagatavo apakšējo mākoņu slāni. `jump.py` būvē ainu. `director.py` paredz 12 kameras plānus un nosaka lidojuma trajektoriju. `photography.py` veido materiālus un gaismu, `street.py` vada skatītāju reakcijas un vietējos gaismas avotus.
- `pack.py` pievieno skaņu. `optimize.py` izveido atsevišķu projektu, kurā līdz 155. kadram paslēpj pilsētas ģeometriju un izslēdz mākoņu virsmas gaismas avotu paraugošanu.
- `render.py` pieņem kadru intervālu vai sarakstu, piemēram, `-- frames 15 52 162 192 255 300`. Izslēdz kustības izplūdumu abās montāžas griezuma pusēs. Saglabā PNG pēc sekmīga rendera un mērījumus failos `stats*.jsonl`. `measure.py A B 1920` salīdzina divu mapju kadru SSIM un renderēšanas laikus pirms krāsu korekcijas.
- `finish.py` nolasa CUT mapi, pievieno krāsu korekciju un titru. `check.py` dekodē MP4 attēlu un skaņu, saglabā `Kadri.jpg`.

| PROFILE | Izmērs | Paraugu limits | Trokšņa slieksnis |
| --- | --- | --- | --- |
| preview | 720p | 12 | 0,085 |
| film | 1080p | 64, sejas tuvplānos 128 | 0,043 un 0,030 |
| final | 1080p | 128 | 0,030 |
| reference | 1080p | 256 | Fiksēti paraugi |
| legacy | 720p | 20 | 0,056 |

Ar SAMPLES var norādīt savu limitu visiem plāniem. Visos profilos darbojas GPU trokšņa samazināšana. Iepriekšējo versiju saglabā atsevišķā mapē.

## Tomasa tuvplānu versija

Ja saglabāts sākotnējais iepakotais `.work/t4/Tomass-final.blend`, sāc šeit. Ja tas jārada no jauna, iepriekšējās sadaļas komandas izpilda līdz `optimize.py` ieskaitot un nomaina $base uz iegūto mapi. Darba un avota mapēm jāatšķiras. Ainas atjaunošanai vajag iepakoto projektu, savukārt video montāžai vajag arī `Title.png` un `Leciens.wav`. Izvēlies jaunu izvades mapi, lai saglabātu iepriekšējos mēģinājumus.

```powershell
$base = '.work/t4-base' # Ja izmanto sākotnējo projektu, norādi .work/t4
$d = '.work/t5'
$env:TOMASS_DIR = $d
New-Item -ItemType Directory -Path $d
Copy-Item $base/Title.png,$base/Leciens.wav $d
blender -b $base/Tomass-final.blend --python-exit-code 1 -P tools/tomass/portrait.py
blender -b $d/Tomass-5.blend --python-exit-code 1 -P tools/tomass/check_portrait.py
# Nākamajām ainām šeit vari apstāties un palaist kino.ps1 actor.
$env:PROFILE = 'stunt'
$env:TAKE = 'Edit'
$env:CUT = $env:TAKE
blender -b $d/Tomass-5.blend --python-exit-code 1 -P tools/tomass/render.py -- 1 312
python tools/tomass/finish.py
python tools/tomass/check.py
```

Minētajā renderī lietots profils `stunt` ar 40 paraugu limitu un trokšņa slieksni 0,052. Abos sejas tuvplānos (44.–66. un 266.–312. kadrs) tas automātiski pārslēdzas uz `portrait` ar 80 paraugiem un 0,036. Ja uzstādīts SAMPLES, tas aizstāj automātisko izvēli. Vispirms pārbaudi 53., 63., 131., 149., 255., 288. un 306. kadru atsevišķā TAKE mapē. Sejai noder 1:1 mērogs, uzvalkam arī kustība ap 248.–262. kadru.

### Kā pārnest procesu uz citu aktieri

1. **Seja.** `face.py` izsaka ādas virsotnes galvas kaula miera pozas koordinātās milimetros. Vienu un to pašu anatomijas korekciju pievieno pamatpozai un visām esošajām mīmikas formām. Saglabā virsotņu secību. Pēc tam pievieno atsevišķas smaida, elpas un lūpu formas. Cita aktiera gadījumā vispirms pārmēri zoda, vaigu, lūpu, deguna, uzacu un briļļu novietojumu. Ādas tonis un mikroreljefs seko deformācijām.
2. **Mati.** `groom.py` atrod saknes uz jaunā galvas reljefa. Sejas matiņiem saglabā katras saknes atrašanās vietu trijstūrī un no mīmikas formām izrēķina saknes nobīdi. Galvas matu galus vada divas vēja formas. Redzamie objekti ir Blender Curves, kuru vadības ģeometriju piegādā slēpti deformējami režģi. Jaunam tēlam pielāgo matu līniju, garumu, ķemmēšanas virzienu un bārdas zonas.
3. **Uzvalks.** `tailor.py` sadala piegriezuma daļas, saglabā sākotnējo animāciju un palielina virsmas blīvumu. Pēc kaulu kustības izrēķina lokālo gaisa plūsmu, paātrinājumu un locītavu leņķus. Septiņas slāpētas atsperes vada papildu krokas un žaketes apakšmalu ar astoņiem integrācijas soļiem kadrā. Pie pārlēciena uz pilsētu ātrumus aprēķina atsevišķi. Pēc skeleta deformācijas Geometry Nodes piespiež žaketi zem siksnām krūšu kaula koordinātās. Tā ir lokāla auduma korekcija bez vispārējas auduma pašsadursmju simulācijas. Citam kostīmam jāatjauno piegriezuma maskas, stiprinājumi un materiāla stingums.
4. **Pārbaude.** `check_portrait.py` atkārtoti atveramā projektā pārbauda sejas deformācijas, bārdas vadību, matu saknes, uzvalka kustību un vertikālo siksnu priekšpusi pozās no dažādiem plāniem. Īpaši apskati rotaļīgu smaidu pretgaismā un roku pie atvēršanas gredzena. Kadriem jāatbilst montāžas marķieriem arī tad, ja tos renderē citā secībā.
