# Priekules kino ainas

Vienu reizi sagatavo tēlu. Katrai ainai izveido savu Blender projektu, plānu un iestatījumus. Vispirms pārbaudi atsevišķus kadrus un kustību 720p versijā. Kad montāža der, renderē 1080p. Darba faili paliek lokāli zem `.work/cutscenes/`. Saglabā šīs mapes rezerves kopiju atsevišķi no Git.

## Pirmais starts citā datorā

Izmanto zaru `tomass-blender`. [Tomasa projekta instrukcijā](../tomass/README.md) izpildi pirmo komandu bloku līdz `optimize.py` un tuvplāna bloku līdz `check_portrait.py`. Tas izveido gan centru, gan Tomasa projektu no avotiem. 312 video kadri šim solim nav jārēķina. Pēc tam vienreiz palaid `.\tools\cutscenes\kino.ps1 actor .work\t5\Tomass-5.blend`. Cita tēla jau gatavam projektam vari uzreiz lietot `init`.

## Jauna aina ar Tomasu

Palaid PowerShell no repozitorija saknes. Vispirms sagatavo aktieri, kā aprakstīts iepriekš.

```powershell
.\tools\cutscenes\kino.ps1 new pie_golfa
```

Atver `.work/cutscenes/pie_golfa/`. Failā `plans.md` ir tabula plāniem un kustību pārbaudes saraksts. `aina.blend` ir rediģējams 48 kadru piemērs ar divām kamerām, apgaismojumu un Tomasa reakciju garāžā. Pielāgo dekorācijas, kustību, kameras un garumu. Saglabā Blender projektu un atjauno atbilstošos kadrus failā `scene.json`. Katrai jaunai versijai var izmantot savu nosaukumu.

```powershell
.\tools\cutscenes\kino.ps1 check pie_golfa
.\tools\cutscenes\kino.ps1 proof pie_golfa
.\tools\cutscenes\kino.ps1 preview pie_golfa
.\tools\cutscenes\kino.ps1 final pie_golfa
```

- `check` pārbauda kameru, Cycles, FPS, tekstūras, intervālus un WAV garumu.
- `proof` veido izvēlēto kadru kontaktlapu `kadri.jpg`.
- `preview` veido 1280 × 720 video ar līdz 12 paraugiem pikselī.
- `final` veido 1920 × 1080 video ar līdz 40 paraugiem pikselī un līdz 80 tuvplānos. Abiem video režīmiem ir adaptīvā paraugu ņemšana, trokšņu samazināšana, 24 FPS un H.264. Ja norādīts WAV, pievieno 48 kHz AAC stereo. Rīks pārbauda rezultātu, dekodējot MP4.

Pēdējā izvades rinda rāda faila ceļu. Zem katra režīma ir versijas mape ar kadriem, `plan.json`, renderēšanas laikiem failā `timing.jsonl` un rezultātu. Pēc pārtraukuma atkārto to pašu komandu. Mainot Blender failu, renderēšanas plānu vai Cycles skriptus, rodas jauna mape. Mainot tikai WAV vai krāsu apstrādi, video tiek pārmontēts no jau gatavajiem kadriem un aizstāj tās pašas versijas `aina.mp4`. Pirms tam saglabā vecā MP4 kopiju, ja vajag salīdzinājumu.

## Esoša aina ar jebkuru tēlu

```powershell
.\tools\cutscenes\kino.ps1 init getz_fragments ..\priekule-gatis-blender\.work\gatis14\Gatis-14.blend --audio ..\priekule-gatis-blender\.work\gatis14\Getz.wav --first 25 --last 48 --audio-first 1
.\tools\cutscenes\kino.ps1 preview getz_fragments
```

`init` sagatavo konfigurāciju, saglabājot norādi uz esošo projektu. Rīks šo projektu nepārraksta. Bez intervāla izmanto visu ainu. Skaņa ir izvēles parametrs. Piemērā 25. kadrs atbilst WAV 1,000 sekundei, izgriezums ilgst tieši vienu sekundi. Ja ieraksts sākas reizē ar fragmentu, norādi `--audio-first 25`. Izmanto atsevišķu PCM WAV ar visu skaņas miksu. Blender video montāžas celiņi ir izslēgti.

### Ainas iestatījumi

- `blend` un `audio` ir ceļi attiecībā pret `scene.json`. Klusai ainai der `"audio": null`. `audio_first` ir kadrs, kuram atbilst WAV sākums.
- `start` un `end` ietver abus galējos kadrus. Izmanto 24 FPS un pozitīvus kadru numurus.
- `cuts` sākotnēji pārņem laika joslas marķierus. Atstāj tikai plānu sākumus, jo abpus griezumam izslēdz kustības izplūdumu. Kameras pārslēdz pašā Blender ar kamerai piesaistītiem marķieriem.
- `proof` ir apskatei izvēlētie kadri. Iekļauj arī rekvizītu satvērienus, acu mirkšķus un kustības galējās pozas. `closeups` ir tuvplānu intervāli, piemēram, `[[22,48]]`.
- `look` pieņem `priekule` vai `original`. Pirmais lieto kopīgo krāsu apstrādi, otrais atstāj Blender krāsas. Titri un zibšņi paliek katras ainas režijas izvēle.

## Aktieris, kustība un tehnika

Ja aktiera faila vēl nav, vispirms izveido [Tomasa 5 projektu](../tomass/README.md) un vienreiz palaid `.\tools\cutscenes\kino.ps1 actor .work\t5\Tomass-5.blend`. Šis eksportētājs ir pielāgots Tomasam. Citā projektā ar **File → Append → Tomass-5.blend → Collection → Tomass** no `.work/cutscenes/assets/` var ievietot tēlu ar skeletu, sejas formām, matiem un uzvalku. Lēciena animācija, soma un siksnas paliek lēciena projektā.

Katram jaunam tēlam vajag savu skeletu, mīmiku un materiālus. Katrai ainai jāiestudē kustības, skatiens un runa. Pēc kustību maiņas pielāgo matu un apģērba reakciju. Pirms atsevišķu kadru renderēšanas saglabā fizikas simulācijas ar Bake vai pārvērt tās atslēgkadros. Ārējo simulāciju kešatmiņu izmaiņas rīks neizseko, tāpēc pēc izmaiņām saglabā jaunu projekta versiju.

Pārbaudīts ar Blender 4.5, NVIDIA OptiX, Python 3 un FFmpeg ar libx264. Izmanto lokālas kolekcijas un **File → External Data → Pack Resources**. PowerShell meklē šī datora lokālos rīkus un pēc tam PATH. Ceļus var norādīt ar `BLENDER`, `KINO_PYTHON` un `FFMPEG`. Ātrās pārbaudes bez GPU var palaist ar `python -B -m unittest discover -s tools/cutscenes`.
