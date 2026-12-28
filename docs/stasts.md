# Stāsts: ainas, Marta, zvani, misijas

**Faili**
- Spēles sākums: `src/story.js` (kas kad notiek), `src/story-mode.js` (ekrānā), Getz avārija `src/tumble.js` un `src/crash-view.js`
- Ainas: `src/film/`, videozvani `src/calls.js`
- Pamācība: `src/tour.js` un `src/tour-mode.js`. Martas zvani: `src/marta.js` un `src/marta-phone.js`
- Teksti: `src/dialogue.js`. Balsis: `src/voices.js`, `src/tour-voices.js`, `src/marta-voices.js` un tāda paša vārda mapes
- Misijas: `src/missions.js`

**Testi:** `node tools/testi.mjs <vārds>`, vārdi `stasts`, `film`, `tour`, `marta`, `ghost` (arī apdzīšana, pēc kuras zvana).

## Ainu ielāde

Tēlus, portretus, ainu attēlus un balsis spēlē no servera ielādē pa daļām. Importēta faila saturu iegūst ar `await asset(fails)` no `src/stream.js`. Tas darbojas arī bezsaistes lapā un ainu veidošanas rīkos. Ainas atskaņotājs sagaida skaņas atkodēšanu. Videozvanam attēlu un balsi sagatavo kopā.

Kamēr ainu spēles vidū gatavo (starp sacīkstēm un darbnīcās), redzams ielādes ekrāns “Sagatavo ainu…” (`src/cover.js`). Tas pazūd, kad aina sākas vai gaida pirmo pieskārienu. Līdz tam aina ir neredzama: `rehearse()` failā `src/world.js` fonā sagatavo tās šeiderus, arī ēnu (`shades()` failā `src/light.js`), attēlus un formas. Ja ainu parāda agrāk, nākamais kadrs gaida tos visus un ekrāns sastingst uz sekundēm.

## Karjeras stāsts

- **Sākums:** Jaunu spēli ievada “Tomasa lēciens” (17 s). Tomass izlec no airBaltic lidmašīnas, ar izpletni nolaižas pie veikala ALKO LATS, aiziet līdz dzeltenajam Hyundai Getz un aizbrauc. Ainā “Pie veikala Gaisma” (19 s) telefona video redzams, kā Getz apdzen Golfu. Tomass pārceļ spēlētāja alus kasti uz Gata Golfu. Ainā “Pie Getza loga” (29 s) Gatis ar spēlētāja šķiltavām attaisa viņa alu, apsola kasti uzvarētājam un piedraud. Tad ir sacīkste pret Gati (Golf 4 spaiņu krāsā) no Gaismas caur apli un gar skolu. Pie grāvja Getzs izmet kūleni (pirmo sitienu redz no salona, pārējo no malas) un paliek tur uz visu spēli. Ainā “Grāvis” (40 s) Gatis pietupstas pie loga ar Tomasu telefonā, aplej spēlētāju ar viņa paša alu, lai visi domā, ka viņš brauca pilnā, nofilmē un aiziet. Gaismas Vija lūdz ar T5 no apļa aizvest kravu uz Gaismu Aizputes ielā, un par piegādi ļauj izvēlēties vienu no pirmajiem auto (`choose()` failā `src/story-mode.js`, ekrāns `#firstCar`). No `mine1.mp3` izgriezts teikums par zirgspēkiem, lai tas der jebkuram auto. Kārtība un dialogi ir `src/story.js`, ierunātās balsis `src/voices/` (ElevenLabs; ja maina repliku, jāieraksta no jauna), ekrāns `src/story-mode.js`, kūlenis `src/tumble.js`. Sākumu var izlaist. Vēlreiz to izbrauc no pauzes, **Saglabātās spēles**, vai ar saiti `#sakums`.
- **Ainas:** tās spēlē pašā spēlē, nevis video. `src/film/scene00.js`, `scene01.js`, `scene02.js` un `scene03.js` ir visa aina kā laika funkcija (kustības, skatiens, kamera), balsis un trokšņi turpat (otrajai `scene02-sound.js`), `src/film/voice.js` lūpas, `src/film/props.js` lietas, `src/film/actors.js` cilvēki, `src/film/puppet.js` kustina skeletu, `src/film/player.js` atskaņo, krāso un pēc tam visu atliek atpakaļ. Ainu var izlaist (Enter, pieskāriens pogai vai pults A), subtitrus izslēgt iestatījumos, un vēlreiz to noskatīties pauzē sadaļā **Stāsts** vai ar saiti `#aina=tomasa-leciens`, `#aina=pie-gaismas`, `#aina=getza-logs` vai `#aina=gravis`; naudu tā nedod un stāstu nemaina. Telefonā visos grafikas līmeņos ainas sagatavo pa vienai. Pirms sacīkstes rāda visas trīs sākuma ainas, pēc avārijas arī “Grāvi”. Ja ainu nevar sagatavot, stāsts var turpināties ar dialogu. Attēlus un video uztaisa `node tools/film.mjs`, pārbauda `node tools/film_test.mjs`.
- **Jaunie cilvēki (`src/kino/`).** Ainā “Pie Getza loga” Gatis, Tomass un septiņi skatītāji ir no Microsoft Rocketbox: fotogrāfiska āda, īsts skelets un mīmika. `person.js` uzbūvē cilvēku, `clips.js` dod ierakstītas kustības, `body.js` tās sajauc ar `puppet()` pozu: ejot un stāvot kustina ieraksts, pie loga rokas tur, kur tās noliek aina. `lamps` ir filmas gaisma, kas krīt tikai uz šiem cilvēkiem. Kauli un sejas svari saucas tāpat kā `src/film/actors.js`, tāpēc citas ainas var pārcelt pa vienai. Cilvēkus veido `tools/kino/cilveki.py`, kustības `tools/kino/kustibas.py` (vajag `pip install bpy` un Rocketbox mapi), apskata `node tools/shot.mjs tools/kino/cilveki_skats.js mape "name=p1&kas=gatis,tomass&ko=mimika"`. Ja maina Gata ceļu, jāpārrēķina soļu laiki `approach`, `away` un `returning`.
- **Īstu cilvēku kustības pie loga.** Noliecies pie loga Gatis svara pārlikšanu un galvas mājienus ņem no CMU kustību ierakstiem. `src/film/moves.js` (33 KB) izveido `tools/mocap.py`, `src/film/alive.js` tos pieliek ainas pašas pozai. Rokas un pēdas paliek tur, kur tās noliek aina. `stress()` paceļ uzacis un pamāj ar galvu uz uzsvērtajiem vārdiem. Ja maina repliku, jaunās vietas ierakstā izrēķina `node tools/film_words.mjs`.
- **Montāža.** Tās pašas ainas griezumi ir `SHOTS` failā `scene02.js`: `eye` un `at` ir kamera ārpus auto, bez tiem kamera paliek salonā. Spēlētāja Getzā neviens nesēž, tāpēc no ārpuses atvērtajā logā neskatās. Golfa atvērtās durvis tuvumā nerāda.
- **Ātra apskate bez pilsētas** (ap 20 s 24 kadriem): `node tools/shot.mjs tools/film_look.js mape "t=2,3,4&cols=3"`, no malas ar `cam=mala`. Gaisma tur nav spēles gaisma.
- **Darbnīcu ainas.** Riepu maiņu rāda `scene04.js` (`#aina=asas-riepas`). Kad pēc remonta vai detaļu uzstādīšanas aizver darbnīcas “H.G.” izvēlni, mehāniķis Svilpe pievelk skrūvi, paskatās uz spēlētāju, pasmaida un pamāj ar galvu. Aina ilgst 7,5 sekundes (`scene05.js`, `mechanic.js`, `#aina=hg`). Tā ir viena aina par visu darbu, katrs pirkums izvēlnē tikai noskan. Bez pirkuma ainas nav. Ja aina vēl top, izvēlne to pagaida, un otrs Esc iziet bez tās. Pēc tās brauc tālāk. Pirkums saglabājas uzreiz. Pēc riepu ainas atkal atveras darbnīca. Ar samazinātu kustību atskan tikai atslēga.
- **Ašās riepas.** Riepas maina Klāvs ar seju no “Mūsu komandas” un servisa cepuri galvā. Kad kamera nokrīt, viņš pieliecas, pamāj un saka “Āšākās riepas Priekulē”. Balss ieraksts ir `src/film/voices/asakas-riepas.mp3`. Pēc servisa kvīts uz 1,75 sekundēm parādās uzraksts “Āšākās riepas Priekulē”. Kustība no video pārnesta uz galvas un plecu pagriezieniem (`src/film/scene04.js`). Skatiens seko kamerai. Apskate ar `#aina=asas-riepas`.

- **Vecais Gatis tuvplānā (pārējās ainas).** Ādas reljefu un mīmikas rievas veido `src/film/gatis-skin.js`, acis un plakstiņu ēnas `gatis-eyes.js`, matus un bārdu `gatis-hair.js`, krekla uzšuvi un šuves `gatis-workwear.js`. Vieglajā grafikā papildu sejas tekstūru neizmanto. Sacīkšu videozvaniem paliek iepriekš uzņemtie kadri.
- **Mūsu komanda.** No stāsta izvēlnes atver sešus grozāmus pilna auguma 3D tēlus. Tiešā saite `#komanda` vai `#komanda=klavs` izlaiž pilsētas izveidi. Visiem sešiem ir savi vaibsti, ādas tonis, frizūra un apģērbs. Skatiens seko kamerai, smaidot paceļas arī vaigi, elpojot kustas pleci un krūškurvis. Brīvi nolaistām rokām pirksti viegli saliecas un atslābst. Uz piedurknes un kabatā tie kustas mazāk.
- **Karjeras ainas:** vēl 14 ainas starp sacīkstēm ir `src/film/career1.js`, `career2.js` un `career3.js`. Katra ir tikai saraksts: kur kurš iet, ko dara rokas, ko saka, kur stāv kamera un auto. Kustības no tā uztaisa `src/film/stage.js`, lietas ir `props-career.js`. Kad kura aina sākas, nosaka `AFTER` un `BEFORE` failā `src/career-mode.js`: pēc bosa uzvarēšanas pirms balvas, pirms otrās sacīkstes, pirmajā reizē pie Gata. Aina neko nedod un neatņem, redzētās glabājas karjerā atsevišķi (`films`), un vēlreiz tās var noskatīties pauzē pie “Stāsts” (kārtība ir `TALE` failā `src/game.js`), tad tajās ir auto, ar kuru spēlētājs brauc tagad.
- **Videozvans:** sacīkstēs pret Gati, Tomasu un Baronu startā un apdzenot uznirst bilde, kurā viņš runā pie stūres (`src/calls.js`, apdzīšanu pamana `src/overtakes.js`). Citu tekstu pretinieki sacīkstēs nerāda. Kadri ir gatavi attēli `src/film/frames/zvans-*.jpg`, 12 sekundē, tāpēc FPS tie neēd. Ainas, no kurām tie uzņemti, ir `tools/film_calls.js`.
- **Pamācība:** pēc sākuma navigatore Marta balsī izstāsta, kas jādara un kur kas atrodas: gāze un bremze, kamera, karte ar garāžām, darbnīcām un auto plačiem, karjera. Tad viņa aizved līdz tuvākajai darbnīcai (Gatis vai Svilpe darbnīcā “H.G.”). Kur kaut kas jāizdara, viņa pagaida, un katru soli var izlaist. Ja pa vidu atver ko citu, viņa apklust un pēc tam to pašu pasaka vēlreiz. Viņas vārdi uz ekrāna nav rakstīti, redzami ir tikai taustiņi; ja skaņa izslēgta, tekstu parāda. No jauna to sāk pauzē: **Zvanīt Martai**, tad **Izbraukt pamācību no sākuma**. Teksti un soļu kārtība ir `src/tour.js`, ekrāns `src/tour-mode.js`, ierunātās balsis `src/tour-voices/` (ElevenLabs, balss Jessica, modelis eleven_v4, stability 0,5, mono MP3 ar 48 kb/s; ja maina repliku, tā jāieraksta no jauna). Pārbaude: `node tools/testi.mjs tour`.
- **Martas zvani un balss ziņas:** pēc pamācības, kamēr spēlētājs brīvi braukā, Marta zvana vai atsūta balss ziņu: kā pelnīt naudu, kur uzlabot, pirkt un labot auto, kā tikt pie bosiem, par degvielu, garāžām, policiju un ziemu. Pirmo reizi pēc 20 s, tad ik pēc 75 s; ja brīdis to prasa (maz degvielas, sasists auto, nogāzti koki, gaida boss, ziema), ātrāk. Ko spēlētājs jau atklājis pats, to nestāsta. Telefonā guļus ienākošais zvans ir augšā ar sarkanu un zaļu klausuli. Ja skaņa izslēgta, Martas teiktais parādās pa divām rindām starp braukšanas pogām. Ja tur ir par šauru, subtitri pārvietojas augšup. Neatbildētais paliek pauzē zem **Zvanīt Martai**, kur visu var noklausīties jebkurā laikā un zvanus izslēgt. Teksti un kārtība ir `src/marta.js`, ekrāns `src/marta-phone.js`, balsis `src/marta-voices/` (tāpat kā pamācībai; ja maina tekstu vai tajā minēto cenu, jāieraksta no jauna). Pārbaude: `node tools/testi.mjs marta`.

## Svilpe darbnīcā

Svilpem ir savs sejas profils `team/profiles.js` un tekstūra `team/svilpe.jpg`. Seju veido `team/actor.js`, mīmiku un elpu vada `team/motion.js` tāpat kā skatā “Mūsu komanda”. Sešu komandas tēlu izvēlne paliek nemainīga. Bārda un cepure tuvplānam ir `mechanic.js`, pie vārtiem izmanto vienkāršāku modeli no `src/life-models.js`. Atslēgas satvērienu un skatiena pāreju no skrūves uz spēlētāju vada `scene05.js`. Visu ainu ar skaņu ieraksta ar `node tools/film.mjs --aina=hg`.

## Kā mainīt komandas tēlus

Atver `#komanda&pielagot` vai `#komanda=klavs&pielagot`, lai uzreiz uz modeļa izmēģinātu sejas, matus, krāsas un tērpus. Šie varianti saglabājas katram tēlam atsevišķi tikai šajā pārlūkā un redzami tikai ar šo saiti. **Atiestatīt** atjauno konkrētā tēla sākuma izskatu. Parastā komandas izvēlne, stāsta ainas, videozvani un karjeras dati no šiem izmēģinājumiem nemainās.

Lai mainītu sākuma izskatu visiem spēlētājiem, labo failus mapē `src/film/team/`, uzbūvē spēli ar `node tools/build.mjs` un apskati ar `#komanda`.

- Tēla sākuma vaibsti, ādas un acu toņa numuri, mīmika un mati ir `profiles.js`. Vaibstu izmēri ir milimetros, to secība aprakstīta `shape.js`. Aprises un toņu paletes ir `appearance.js`. Pilnajā grafikā `contours.js` noapaļo seju arī profilā.
- Apģērbu komplekti, piegriezumi un krāsas ir `wardrobe.js`. Katra rinda atbilst vienam tēlam tādā pašā secībā kā `profiles.js`. Krāsas raksta formā `0xRRGGBB`. Kreklam un piedurknēm izmanto vienu krāsu. Vestei rūtainais krekls paliek savā krāsā.
- `editor.js` apstrādā izvēles, `appearance.js` nolasa un saglabā tās ar atslēgu `priekule-komanda-<vārds>`. Mainot krāsu, `models.js` atjauno tikai materiālus. Mainot formu, `view.js` ielādē jauno modeli un pēc pirmā kadra atbrīvo iepriekšējo.
- `motion.js` vada skatienu, smaidu, mirkšķināšanu un elpu. `stance.js` nosaka roku pozu atkarībā no kabatām. `fingers.js` kustina katra pirksta trīs locītavas, katrā kadrā atskaitot leņķus no izvēlētās pozas. Ja ierīcē samazināta kustība, tēls stāv mierā.
- Matus veido `hair.js`, uzacis un bārdu `groom.js`, drēbes `clothes.js`, `sleeves.js` un `trousers.js`. Ādas reljefu un vasarraibumus veido `../gatis-skin.js`.

## Misijas

Misijas pagaidām ir izņemtas no izvēlnes un pamācības: `MISSIONS=false` failā `src/missions.js`. Kods, panelis un tests (`smoke` režīms `misija`) palika. Ar `true` tās atgriežas panelī **Stāsts** ar pogu **Misijas**.

Uzpīpēt pie Brāļu kapiem var arī bez misijas: brīvajā braukšanā apstājies 30 m apkārtnē un spied **E** (`BREAK` failā `src/missions.js`, `rest` un `puffPaint()` failā `src/game.js`). Laiku un rekordus tas neskaita, aizbraucot tas beidzas.

Panelī izvēlies misiju vai **Abas pēc kārtas**. Brauc uz zilgano staru, apstājies aplī un pagaidi.

1. **Klusuma brīdis.** Aizbrauc uz Brāļu kapiem uzpīpēt.
2. **Vakars pie Gata.** Aizbrauc uz aliem.

Katra misija sākas tur, kur beidzas iepriekšējā. Labākie laiki glabājas šajā pārlūkā, vasarai un ziemai atsevišķi. Ja brauc istabā, draugi saņem paziņojumu par izpildītu misiju.

Gatis pagaidām stāv pie bijušās stacijas. Lai pārceltu viņu vai citu misiju, maini `x` un `z` failā `src/missions.js` un pārbūvē spēli.
