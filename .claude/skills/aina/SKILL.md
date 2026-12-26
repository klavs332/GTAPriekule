---
name: aina
description: Taisa jaunu vai pārtaisa esošu NFS Priekule ainu (cut scene), aktierus, viņu sejas, kustības vai balsis. Lieto vienmēr, kad lietotājs runā par ainām, cutscene, tēliem, sejām vai Gata un Tomasa kustībām.
---
# Aina no idejas līdz spēlei

Aina ir laika funkcija failā `src/film/sceneNN.js`: `view(t)` ir kamera, `pose(t)` viss pārējais. Neko neatceras, tāpēc jebkuru brīdi var uzzīmēt atsevišķi. Kopīgais ir `kit.js` (izjūtas, skatiens, ķermenis, rokas, žesti), `puppet.js` (skelets), `voice.js` (lūpas), `props.js` (lietas), `actors.js` (cilvēki). Pirms rakstīt no jauna, paskaties, vai tas jau nav kit.js.

Cilvēks ir viens `talk({...})` no kit.js: `...stroll({from,to,start})` vai `path`, `feelings:[[laiks,'dusmas',.8]]`, `glances:[[laiks,[x,y,z]]]`, `hands:{right:[[sāk,gatavs,'rādīt'],[sāk,gatavs,'brīvi']]}`, `speech`, `mouth`, `energy`, `run`. Izjūtas ir FEELINGS, žesti GESTURES. Elpa, svars, mirkšķi, sakādes un zilbju uzsvari nāk paši. Sarežģītākā ainā (piem. `scene02.js`) daļas `body`, `acting`, `glances`, `hands` lieto atsevišķi.

Karjeras ainas (`career1.js`–`career3.js`) ir citādā pierakstā: `staged({id,length,title,place,lines,shots,cast,cars,props})` no `stage.js`, kur viss ir sarakstos `[laiks, ...]`. Zem tā strādā tas pats kit.js: rokām der gan īsie vārdi (`hang`, `pocket`, `hips`, `crossed`, `talk`, `palms`, `fists`, `chin`), gan jebkurš GESTURES žests, gan darbības ar lietām (`reach`, `give`, `show`, `point`, `write`, `lean`, `phone`, `wheel` …). To ņem ainai ar daudz auto, lietām vai spēlētāja rokām; sarunai starp diviem cilvēkiem vieglāk ir `aina.mjs jauna`. Trīs biežākās kļūdas, ko tests noķer: ceļa pagrieziens caur 0° (raksti 5.53, nevis -0.75), skatiens cilvēkam aiz muguras bez starppunkta, rokas maiņa īsāka par .4 s.

`film_test.mjs` katru ainu no `scenes.js` pārbauda pats: kadru pa kadram, vai nekas nelec, pēdas neslīd un locītavas nav lauztas. Ja cilvēks griezienā drīkst pārlēkt, eksportē `cuts=[sekundes]`; `feet` eksportē, lai pārbauda pēdas. `touches=[{who,side,from,to,at:(t,stage)=>vieta ainas telpā}]` eksportē katrai lietai, ko roka tur vai aiztiek: tests izmēra, vai pirksti tiešām ir pie tās (6 cm).

## Rīki
| Kas | Komanda | Cik ilgi |
|---|---|---|
| Paturēt pilsētu vaļā (vienreiz sesijā, **fonā**) | `node tools/film.mjs --turi` | 1–3 min |
| Aina 12 bildēs vienā lapā | `node tools/film.mjs --aina=<id> --lapa=12` | ap 20 s |
| Precīzi brīži | `node tools/film.mjs --aina=<id> --t=3,5.8` | ap 15 s |
| Video ar skaņu | `node tools/film.mjs --aina=<id> [--no=5 --lidz=9]` | ap 0,5 s kadrā |
| Tikai aktieris: seja, rokas, augums | `node tools/studija.mjs gatis [--seja=dusmas --skats=tuvu]` | ap 15 s |
| Bija un ir blakus | `node tools/studija.mjs gatis --pret=origin/main` | ap 30 s |
| Kustība no kit.js | `node tools/studija.mjs tomass --kustiba=iet` | ap 40 s |
| Blakus kadri, vai nekas nelec | `node tools/studija.mjs tomass --kustiba=iet --kadri=24 --no=1 --lidz=2` | ap 20 s |
| Jaunas ainas fails | `node tools/aina.mjs jauna --id=… --nosaukums="…" --kas=gatis,tomass --vieta=x,z --ilgi=12` | uzreiz |
| Visas ainas ar garumu un failu | `node tools/aina.mjs saraksts` | uzreiz |
| Sacīkšu videozvanu bildes no jauna (kad mainās Gata vai Tomasa izskats) | `node tools/film_zvani.mjs [gatis\|tomass]` | dažas min |
| Izmērīt bildi (tumšais, gaišais, krāsa), atrast gaismas lēcienu | `python3 tools/kadrs.py bilde.jpg [paraugs.jpg]`, `… k*.jpg --lec` | uzreiz |
| Balss, lūpu laiki, troksnis | `node tools/balss.mjs saki\|laiki\|troksnis …` | dažas s |
| Pārbaude | `node --test tools/film_test.mjs` | 3 s |

Turētā pilsēta ir kopīga visām darba mapēm un aģentiem, un tajā iemainās viss no `src/film`. No jauna to ielādē tikai tad, ja mainās `player.js`, `grade.js`, `mix.js` vai kods ārpus `src/film`. Beigās `--aizver`.

**Kamera, optika, montāža un kļūdu saraksts: `kino.md` šajā mapē.** Izlasi pirms kameras likšanas un vēlreiz pirms rādīšanas.

## Solis pa solim
1. **Stāsts.** No lietotāja teksta uzraksti sižetu: kas ko grib, kas mainās, 3–6 kadri, katrs teikums. Līdz 20 s, ja nav prasīts citādi. Nejautā par sīkumiem, izvēlies un pasaki.
2. **Balsis pirmās.** Teikumu garums nosaka ainas laiku. Tomass un Vija ir ElevenLabs, Gatis runā pats (Klavs iedod ierakstu, tad `laiki`). Kamēr ieraksta nav, liec subtitru bez klipa. Zīmju atlikums: `balss.mjs atlikums`.
3. **Karkass.** `aina.mjs jauna` uztaisa strādājošu ainu ar cilvēkiem, kameru un soļiem. Uzreiz `--lapa=12`.
4. **Izskata lapa** (`kino.md`, 5 rindas), tad **kamera un vietas**, tikai tad **ķermenis**, tad **rokas un lietas**, tad **seja un skatiens**, beigās **skaņa**. Pēc katra soļa lapa un godīgs skats, labojumam arī `bija` un `ir` no tās pašas sekundes.
5. **Kritiķis.** Kad liekas gatavs, laid `ainas-kritikis` ar ainas nosaukumu. Izlabo visu, ko tas atzīmē kā 1 vai 2.
6. **Pārbaude, PR, izlaišana** kā CLAUDE.md. Lietotājam parādi lapu vai video.

## Aģenti (paralēli, katrs savā mapē)
Vienu ainu dari pats. Aģentus ņem, ja darbs dalās: vairākas ainas, vai aina un aktieru izskats reizē.
- `ainas-rezisors`: viena aina no sižeta līdz gatavai (viens aģents uz ainu).
- `ainas-izskats`: aktieru modeļi, āda, mati, drēbes (`tools/film_actors.py`, `actors.js`). **Viens reizē**, jo `.bin` faili nesavienojas; pēc savienošanas tos uzbūvē no jauna.
- `ainas-kritikis`: tikai skatās un vērtē. Nekad nedod viņam savu viedokli, tikai ainas nosaukumu un sižetu.
Katram sava mape: `git worktree add --no-track -b <zars> ../priekule-<zars> HEAD` un `ln -s "$PWD/node_modules" ../priekule-<zars>/node_modules`. Pilsētu ielādē tikai galvenā sesija.

## Kas ainu padara dzīvu (pārbaudi katrā)
- Neviens nestāv pilnīgi mierā: svars pāriet no kājas uz kāju, elpa, pirksti.
- Vispirms acis, tad galva, tad pleci. Acis lec, nevis slīd.
- Kustība sākas pirms vārda, un žests beidzas uz uzsvērtās zilbes.
- Klausītājs reaģē uz teikto, nevis gaida savu kārtu.
- Rokas pieskaras lietām precīzi (skaties tuvplānā), pēdas neslīd.
- Pirms smaida mainās acis. Dusmas ir uzacis un žoklis, nevis tikai uzacis.
- Kamera: viens iemesls katram griezienam, neviens kadrs īsāks par 1 s, seja tuvplānā, kad mainās izjūta.

## Aktieru modeļi
Avoti (CC0, ap 400 MB) nav repozitorijā: saites ir `tools/film_actors.py` sākumā, izpako vienā mapē un `python3 tools/film_actors.py <mape> [gatis|tomass|vija|velta|arvids|eduards|eriks|klavs]` (ap 25 s cilvēkam, vienmēr tas pats rezultāts). Jaunu cilvēku pieliek ar jaunu rindu `MEN`, `load` failā `actors.js` un `LICENSE.txt`. Fails līdz 1,9 MB un 62 tūkst. trijstūru, jo to ielādē arī telefoni.
