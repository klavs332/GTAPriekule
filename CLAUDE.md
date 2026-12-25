# Priekule pie stūres

Braukšanas spēle pārlūkā (three.js), viens HTML fails un mazs Node serveris. Ar lietotāju runā latviski, īsi un vienkārši. Viss, ko redz spēlētāji, ir latviski.

## Kur kas ir
- `src/` spēle, `server/` serveris, `tools/` pārbaudes un izlaišana. Pārējo apraksta README.md.
- Auto: `src/dynamics.js` (fizika), `src/spec-golf.js` un `src/spec-bmw.js` (visi katra auto skaitļi, arī skaņa), `src/engine-*.js` (skaņa), `src/cars.js` un `src/bodywork.js` (izskats). Sarkanais auto ar nolūku brauc pēc vecās formulas.
- Dzīvā spēle ir `/opt/priekule` (systemd `priekule`, ports 3090 aiz nginx). Ar roku to nemaina.

## Viss notiek pats
Kad lietotājs palūdz uzlabojumu, izdari visu līdz galam bez jautāšanas: zars, labojums, komits, push, PR, zaļi testi, savienošana un izlaišana. Nejautā "vai sūtīt uz GitHub", "vai taisīt PR" vai "vai izlaist", tas jau ir atļauts. Jautā tikai tad, ja nav skaidrs, ko lietotājs grib, vai ja kaut ko nevar atgriezt. Ja lietotājs saka, ka grib vispirms apskatīt pats, taisi melnrakstu un neizlaid.

Testi vienam darbam iet vienu reizi, mākonī pie PR. Datorā tos pirms tam nelaiž un pēc savienošanas vai izlaižot neatkārto.

## Darba gaita
Kopīgais `main` ir GitHub (klavs332/GTAPriekule). Tur nonāk viss pārbaudītais no visiem: Klava, Gata, Claude Code un Codex. Spēlētāji to redz tikai pēc izlaišanas. Servera `main` ir tas, kas ir dzīvajā.

1. Katrai lietai savs zars no jaunākā GitHub `main`, savā mapē. Viena lieta, viens PR.
2. Labojums. `npm test` datorā nelaiž, to izdara mākonis. Datorā pārbauda tikai to, ko mākonis nevar:
   - fizika, vadība: `node tools/drive_check.mjs` un `node tools/drive_check.mjs handling`
   - ātrdarbība: `node tools/fps.mjs` un `node tools/fps.mjs telefons`, pamīšus ar veco versiju (ap 56 FPS testā ir pilns ātrums)
   - grafika, izvēlnes: apskati attēlu savā datorā
3. Komits, `git push -u <GitHub remote> <zars>` un PR uz `main` (ar GitHub rīku, `gh pr create` vai saiti, ko parāda `git push`). PR aprakstā raksti, ko spēlētājs redzēs, dzirdēs vai jutīs, ar izmērītiem skaitļiem "bija, ir". Aprakstā obligāti ir sadaļa `## Kas jauns`: no tās izlaidējs pats, bez cilvēka, uztaisa ierakstu spēlē, tāpēc tur ir tikai gatavs teksts spēlētājam:
   ```
   ## Kas jauns
   ### Audi TT 1.9T
   - Sudrabaina kupeja ar 230 ZS un pilnpiedziņu
   - Pēc uzvaras pār Klāvu to var nopirkt par 7600 €

   | kas | bija | ir |
   |---|---|---|
   | 0-100 km/h | 9,4 s | 8,1 s |

   Padoms: garāžā apskati Audi TT
   ```
   Tabula un padoms nav obligāti. Ja spēlētājs neko nemanīs, raksti tikai `nav`.
4. Mākonis palaiž visus testus, ap pusotru minūti. Ja tie ir zaļi, PR pats savienojas ar `main`. Ja sarkani, datorā palaid tikai kritušo (`node tools/testi.mjs <vārds>`), salabo tajā pašā zarā un sūti vēlreiz. Kad savienots, to izlaiž izlaidējs (skaties "Izlaišana").
5. Ja PR ir konflikts, testi nesākas. Tad savā zarā ievieno jaunāko GitHub `main`, atrisini un sūti vēlreiz. To dara tā pati sesija, kas taisīja PR.
6. Ja vēl nevajag savienot (nepabeigts vai lietotājs grib pats apskatīt), taisi melnrakstu (draft). To testē, bet nesavieno, kamēr neatzīmē "Ready for review".

- Savā zarā neaiztiec versijas numuru, `src/updates.js` un `Priekule.html` (`git restore Priekule.html`). Tos maina tikai izlaidējs, citādi visi PR konfliktētu.
- PR, kas maina `.github/workflows`, pats nesavienojas. To savieno Klavs ar roku.
- Pirms darba paskaties atvērtos PR. Ja cits jau maina to pašu failu, pasaki lietotājam.
- Tieši uz `main` sūta tikai izlaišanas komitu. Ja `main` testi ir sarkani, vispirms salabo to.
- Pārlūka testus datorā nelaiž: tie visām sesijām iet pa vienam rindā. Izņēmums ir kritiena meklēšana, kam vajag videokarti, un tad tikai vienu testu (`node tools/build.mjs`, `node tools/smoke.mjs`, `node tools/smoke_run.mjs "#karjera"`).

## Klava dators
GitHub remote ir `github`, serveris ir `origin`. Mapē `priekule` (`main`) neviens nestrādā, no tās tikai taisa darba mapes. Izlaiž mapē `priekule-izlaide`.
- Jauns darbs, mapē `priekule`: `git fetch github`, tad `git worktree add --no-track -b <zars> ../priekule-<zars> github/main` un tur `npm ci`. Kad PR savienots, mapi noņem ar `git worktree remove`.
- `priekule-claude` un `priekule-codex` ir pastāvīgās mapes. Tās drīkst lietot viena sesija reizē. Cita rīka vai sesijas mapi nemaini.

## Cits dators (Gatis)
`git clone https://github.com/klavs332/GTAPriekule.git`, tad `npm ci`. Vajag Node 22 vai jaunāku. GitHub remote te ir `origin`. Jauns darbs: `git fetch origin` un `git switch --no-track -c <zars> origin/main`. Komitē ar savu vārdu un GitHub noreply adresi, jo repozitorijs ir publisks. Izlaist no turienes nevar, to dara Klavs.

## Izlaišana (tikai Klava dators)
Izlaiž viens izlaidējs, `tools/izlaid.mjs`, savā mapē `../priekule-izlaide`. Tas ir atsevišķs klons ar `git config priekule.izlaide true`. Citi tur neko nemaina, jo neiekomitētais tiek atmests. Izlaidējs ņem jaunāko zaļo GitHub `main`, no PR aprakstiem uztaisa "Kas jauns", uzbūvē, iekomitē un izlaiž. Ja `main` pa to laiku aizgājis tālāk, versiju tam pievieno, un nekas nav jāsāk no jauna.
1. Parasti `node tools/izlaid.mjs --sargs` jau strādā, un tavs PR ir dzīvajā ap minūti pēc savienošanas. Pārbaudi: `git fetch origin` un `git merge-base --is-ancestor <komits> origin/main`.
2. Ja 3 minūtes pēc zaļiem testiem tas nav dzīvajā, palaid pats vienreiz: mapē `priekule-izlaide` `node tools/izlaid.mjs`. Ja cits jau izlaiž, tas to pasaka un neko nedara. `--raksti` tikai parāda, kas tiktu izlaists.
3. Ar roku versijas netaisa. Neskaidru "Kas jauns" pēc izlaišanas izlabo ar parastu PR, tikai `src/updates.js`.
4. Ja kaut kas izlaists no Draudzības lapas, izlaidējs apstājas ar ziņu, ka dzīvajā ir komiti, kuru nav GitHub `main`. Tos ievieno ar PR no servera `main`.
5. Pašu sūtīšanu dara `tools/uz_serveri.mjs` (prasa zaļus testus), serverī `node tools/izlaist.mjs`. Atgriešana serverī: `node tools/izlaist.mjs atpakal`.

## Noteikumi
- Savienotu darbu ar zaļiem testiem izlaid bez jautāšanas. Sarkanu vai netestētu neizlaid nekad. Pēc tam pasaki, kas ir dzīvajā un ko nevarēji pārbaudīt.
- Darbs no Draudzības lapas ir izņēmums: to izlaiž tikai Klavs ar pogu "Izlaist".
- Testi mākonī ir `.github/workflows/testi.yml`, rezultāts ir pie PR vai github.com/klavs332/GTAPriekule/actions. Bez `gh` to lasa no `https://api.github.com/repos/klavs332/GTAPriekule/actions/runs?branch=<zars>`. Mākonī nav videokartes, tāpēc izskatu un FPS tur nepārbauda.
- Repozitorijs ir publisks: nekādu paroļu, atslēgu, privātu adrešu un īpašnieku auto bilžu.
- Izlaišana restartē serveri, un spēlētājiem uz brīdi pārtrūkst savienojums.
- Ātrumus un laikus nekad neieraksta tieši. Tie izriet no griezes momenta, pārnesumiem, pretestības un saķeres.
- Atskaitē raksti izmērītos skaitļus un to, ko nevarēji pārbaudīt.
- `tools/server_test.mjs` vajag Node 22 (iebūvēts WebSocket), ar Node 20 daļa testu krīt.
