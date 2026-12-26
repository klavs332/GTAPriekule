# Kino: kamera, optika, montāža, kļūdas

Pēc [threejs-cinematic-skill-for-agents](https://github.com/michaelheina/threejs-cinematic-skill-for-agents) (Michael Heina, MIT), pielāgots mūsu ainām. Oriģinālā ir arī mākoņi, kalni, augi un kosmoss; mums pilsēta un laikapstākļi jau ir savi. Skaitļi te ir sākumpunkts, galā izšķir bilde.

## Vispirms izskata lapa (5 rindas, pirms koda)
Laiks un saules puse · objektīvs · kas ir varonis kadrā · krāsu noskaņa · viens attēls vai filma, kurai līdzināties. Ja lietotājs iedod bildi, nolasi no tās to pašu un liec kadru blakus bildei.

## Kamera
- **Objektīvs** (`fov`, vertikāli): plašs 35–40, sarunai 24–30, sejai un tālumam 12–18. Vienā sarunā tas pats objektīvs abām pusēm.
- **Kustība ar vienmērīgu ātrumu, griezums tās vidū.** Kamera, kas apstājas pirms griezuma, izskatās pēc spēles.
- **Katrs griezums maina kadra lielumu** (plašs, vidējs, tuvs). Plašs uz plašu no tās pašas puses izskatās pēc lēciena.
- **Asumu pārceļ dioptrijās**, nevis metros: `1/mix(1/no,1/uz,k)`. Tad tuvumā tas nelec.
- **Operatora roka** (`hand` failā stage.js): pakaļdzīšanās 1, saruna .3, beigu kadrs .15.
- Saule zemu aiz varoņa (12–15°) dod gaišu maliņu ap matiem un pleciem. Seju tad paceļ ar `lift`, nevis ar gaišāku visu bildi.
- Lieta pie paša objektīva (zari, durvju mala) ir **stipri izplūdusi**, citādi redz trijstūrus.
- Kadrā, kur kamera seko auto, liec to uz līnijas no vietas, kas jāredz, caur auto: tad fons vienmēr ir tur, kur vajag.
- Lielāko kadru liec uz mūzikas vai trokšņa spēcīgākās vietas.

## Optika (`grade.js`, viss jau ieslēgts)
Ovāls izplūdums kā kino objektīvam, malas mīkstākas par vidu, silta gaisma un vēsas ēnas, graudi 24 reizes sekundē. Ja bilde liekas pelēka vai plakana, **vispirms izmēri**, tad maini:
`python3 tools/kadrs.py bilde.jpg [paraugs.jpg]` parāda tumšo, vidu, gaišo un krāsu. Filmai tipiski: tumšākais 1 % zem 12, gaišākais 1 % virs 215. Padziļinot ēnas, skaties, lai vidus nenokrīt.
`python3 tools/kadrs.py k1.jpg k2.jpg … --lec` atrod kadru, kur gaisma pēkšņi pārlec.

## Skaņa
- Troksnis sākas nedaudz pirms griezuma un ved uz nākamo kadru. Ne katram griezumam savs švīkstiens.
- Fona skaņa turpinās pāri griezumiem un zem beigu teksta.
- Ja kaut kas "griež ausīs", to klusina pašu, nevis visu miksu.

## Kad labojums "neko nedara"
Uzkrāso masku spilgtā krāsā un paskaties, vai tā vispār ir tur, kur domā. Tikai tad maini skaitļus.

## Kļūdu saraksts: kas redzams → kāpēc → ko darīt
| Redzams | Kāpēc | Ko darīt |
|---|---|---|
| Melni kvadrāti tikai Mac vai telefonā | `pow(x,2.)` ar negatīvu `x` | raksti `x*x` vai `pow(max(x,0.),n)` |
| Materiāls pēkšņi izskatās pēc cita | `onBeforeCompile` bez savas `customProgramCacheKey` | katram savs vārds |
| Mala dubultojas vai spīd tikai kustībā | izplūdums ņem krāsu no tuvākas lietas | salīdzini dziļumu, tuvāko izlaid |
| Mirgo sīki spīdumi uz metāla | viens ļoti gaišs punkts | klusini spīdumu pie avota, nevis visu bildi |
| Balta maliņa ap metālu, kas trīc | spīdums slīpā leņķī | samazini to pie malas ar `N·V` |
| Gaisma pārlec kadra vidū | ēnu karte seko tālai lietai | tā seko tikai tam, ar ko ir kamera |
| Auto trīc augšup un lejup | neapstrādāts zemes augstums | izlīdzini ceļu |
| Lieta "peld" virs zemes | nav asas ēnas | ēna tieši zem riepām un pēdām |
| Viss vienā brūnā tonī | silta krāsa arī ēnām | siltu tikai gaismai |
| Katru reizi cita bilde tajā pašā sekundē | kaut kas atceras iepriekšējo kadru | viss ir `t` funkcija |
| Kustībā kaut kas mirgo, bet bildē labi | bilde to nerāda | vienmēr arī 6 blakus kadri ar soli 1/24 s |
