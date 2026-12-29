# NFS Priekule

Braukšanas spēle pārlūkā (three.js), viens HTML fails un mazs Node serveris. Ar lietotāju runā latviski, īsi un vienkārši. Viss, ko redz spēlētāji, ir latviski.

## Ko lietotājs lūdz

- “Izpēti”, “kāpēc”, “ko iesaki?” — atbildi bez izmaiņām, ja vien nav lūgts arī labot.
- Ja uzdevumam pievienots “melnraksts” vai “draft” (arī “taisi melnrakstu”, neatkarīgi no burtu lieluma), ievēro sadaļu “Lokāls melnraksts”. Pārējiem ieviešanas uzdevumiem papildu apstiprinājumu neprasi.
- “Vispirms parādi” — sagatavo priekšskatījumu. Ja vajadzīgs PR un sūtīšana ir atļauta, atver to kā GitHub Draft PR. “Tikai lokāli” nozīmē arī bez push un PR.
- “Salabo”, “ievies”, “uzlabo” — pabeidz darbu pēc zemāk aprakstītās kārtības. Saglabā lietotāja ierobežojumus arī pēc sesijas atsākšanas. Ja viņš precizē vienu detaļu, pārējais uzdevums paliek spēkā.
- “Turpini” — pārbaudi esošo zaru, izmaiņas, PR un testu stāvokli. Turpini savu iesākto darbu tajā pašā PR. Ja ir vairāki ticami varianti un no sarunas nav skaidrs, kuru domā, pajautā.
- Pirms rediģēšanas pārbaudi repozitoriju, zaru un lokālās izmaiņas. Jaunam darbam izmanto aktuālo `klavs332/GTAPriekule` GitHub `main`. Ja vietējā kopija ir veca, izlasi aktuālos noteikumus no GitHub. Ja pieejams tikai GitHub rīks, ar to vari lasīt failus, veidot zaru un PR.
- Pirms nosūtīšanas salīdzini izmaiņas ar lietotāja prasībām. Iekļauj tikai sava uzdevuma izmaiņas. Neatcel svešus labojumus, arī ģenerētos failos.

## Lokāls melnraksts

1. Strādā atsevišķā lokālā zarā. Līdz apstiprinājumam neveido zaru GitHub, nesūti izmaiņas, neatver pat Draft PR un neko neizlaid. Ja pieejams tikai GitHub rīks, izmanto to tikai lasīšanai un parādi piedāvāto labojumu sarunā.
2. Noslīpē darbu, veic uzdevumam paredzētās lokālās pārbaudes un parādi rezultātu. Pajautā “Vai sūtīt šo melnrakstu uz GitHub?” Turpini labot lokāli arī pēc “turpini”, precizējumiem vai sesijas atsākšanas. Atslēgvārds nav jāatkārto.
3. Tikai pēc skaidra “jā” (arī “ja” vai “jaa”) tieši šī darba nosūtīšanai turpini parasto PR, testu un izlaišanas kārtību. “Jā” par kādu detaļu neder. Nepievieno melnraksta izmaiņas cita uzdevuma PR.

## Kur kas ir
`src/` spēle, `server/` serveris, `tools/` pārbaudes un izlaišana, `data/` karte un materiāli, `bildes/` attēli README un galerijām, `docs/parskati/` rīku izveidotas tabulas, `draudziba/` Draudzības lapa. Bildes un tabulas galvenajā mapē neliek.

Pirms labojuma izlasi tikai tās sadaļas failu, kuru maini. Tur ir vajadzīgie faili, noteikumi un testi. Visus nelasi.

| Ja maini | Lasi |
|---|---|
| taustiņus, pulti, stūri, kameru, izvēlnes, "Ziņot par vietu" | `docs/vadiba.md` |
| auto: fiziku, izskatu, salonu, sadursmes, pēdas, sniegu zem riteņiem | `docs/auto.md` |
| naudu, bosus, plačus, darbnīcas, garāžas, policiju, saglabāšanu | `docs/karjera.md` |
| trases, pretiniekus, dragu, driftu, radarus, Līgo, līderu tabulu | `docs/sacikstes.md` |
| ainas, dialogus, Martu, videozvanus, misijas | `docs/stasts.md` |
| motoru skaņu, mūziku, skaņu pulti | `docs/skana.md` |
| ēkas, ielas, kokus, ūdeni, laiku, gaismu, karti | `docs/pilseta.md` |
| kopīgu spēli, čatu, telefonu, grafikas līmeņus, FPS, serveri | `docs/kopa.md` |
| avotus un licences | `docs/avoti.md` |
| pašus kartes datus (Python rīki) | `docs/dati.md` |

- Jaunu pilsētu, ciemu vai apkaimi un pievedceļu veido pēc prasmes `jauna-pilseta` (`.claude/skills/jauna-pilseta/SKILL.md`).
- Jaunu auto taisi pēc prasmes `jauns-auto` (`.claude/skills/jauns-auto/SKILL.md`), raustīšanos meklē un labo pēc `gludi-kadri` (`.claude/skills/gludi-kadri/SKILL.md`). Cits rīks tās vienkārši izlasa.
- Ja labojums maina to, kas tur rakstīts, tajā pašā PR izlabo arī to failu. README.md paliek īss, sīkumus tur neraksta.
- Dzīvā spēle ir `/opt/priekule` (systemd `priekule`, ports 3090 aiz nginx). Ar roku to nemaina.

## Ieviešana

Parastam labojumam pats izveido zaru, iekomitē, nosūti un atver PR ar saiti lietotājam. Seko testiem un savienošanai. Izlaišana notiek automātiski. Ja solis nav pieejams, pasaki, kurā posmā darbs palika un kāpēc. Ievēro melnrakstu, Draudzības un darbplūsmu izņēmumus.

Testi vienam darbam iet vienu reizi, mākonī pie PR. Datorā tos pirms tam nelaiž un pēc savienošanas vai izlaižot neatkārto.

## Cik pārbaudīt
Lielākā daļa laika lai aiziet labojumam, nevis pārbaudēm. Pirms sūtīšanas dari tikai to, kas ir šajā tabulā, un tikai vienu reizi. Pārējo noķer mākonis.

| Ja maini | Pirms sūtīšanas |
|---|---|
| tekstu, dokumentus, cenas, krāsas, datus | neko, uzreiz sūti |
| izskatu, izvēlni | viena bilde "ir", bilde "bija" tikai tad, ja citādi atšķirību nesaprot |
| fiziku, vadību | `node tools/drive_check.mjs` |
| ātrdarbību | `node tools/fps.mjs` pamīšus ar veco versiju |
| saglabāto progresu, kontus, naudu, serveri | pilna pārbaude: savs tests un mēģinājums pārlūkā. Te kļūda spēlētājiem maksā progresu |

- Renderi ir dārgākais: decembrī šajā serverī tie kopā ar bilžu apskati aizņēma ap trešdaļu no sesiju laika. Vispirms pabeidz visu labojumu, tad renderē. Parastam labojumam pietiek ar vienu palaišanu un vēl vienu, ja bildē bija kļūda. Jaunam auto vai pilsētai renderē pēc katra posma, nevis pēc katra labojuma.
- Visus vajadzīgos skatus uztaisi vienā palaišanā un saliec vienā bildē. Apskati to vienu reizi. Ko var pārbaudīt ar skaitli (izmērs, vieta, krāsa), to pārbaudi ar skaitli, nevis bildi.
- `tools/shot.mjs` bez videokartes pirmajam skatam vajag 45-98 s, jo tas uzbūvē visu pilsētu, bet nākamajam tajā pašā palaišanā tikai 2-4 s. Tāpēc visus skatus dod vienā komandā. Formai, vietai un krāsai pietiek ar `season=poor` un `w=640&h=360` (45 s). Pilno grafiku ņem tikai tad, ja maini pašu gaismu, materiālus vai zāli, un `SHOT_LIMIT` liec 200. Auto bez pilsētas rādi ar `tools/showroom.js`.
- Jaunu testu raksti tikai tad, ja kļūda sabojātu progresu, serveri vai fiziku vai ja tā pati kļūda jau ir atgriezusies.
- Mākoņa testus negaidi. Pēc sūtīšanas turpini nākamo darbu un rezultātu paskaties vienu reizi pirms atbildes. Ja tie vēl iet, tā arī pasaki.
- Ja pārbaude pati nestrādā (nav pārlūka, bibliotēkas vai videokartes), nemeklē apkārtceļus ilgāk par 5 minūtēm. Sūti un pasaki, kas nav pārbaudīts. Progresam, kontiem, naudai un serverim šis neder.

## Darba gaita
Kopīgais `main` ir GitHub (klavs332/GTAPriekule). Tur nonāk viss pārbaudītais no visiem: Klava, Gata, Eduarda, Claude Code un Codex. Spēlētāji to redz tikai pēc izlaišanas. Servera `main` ir tas, kas ir dzīvajā.

1. Katrai lietai savs zars no jaunākā GitHub `main`, savā mapē. Viena lieta, viens PR. Vairākus sīkus labojumus no vienas sarunas liec kopā vienā PR.
   - Zaru sauc īsi pēc darba, bez `claude/` priekšā: `bosu-riepas`, nevis `claude/friendly-dirac-4zjzns`. GitHub ir zars `claude`, tāpēc `claude/...` nevar aizsūtīt (`directory file conflict`). Ja mākoņa sesijai iedots `claude/...` vārds, tā bez jautāšanas uztaisa savu: `git switch --no-track -c <zars> origin/main`. Lietotājs to ir atļāvis.
   - Ja vārds vai mape jau aizņemta, ņem citu (`bosu-riepas-2`) un turpini. Neapstājies, nejautā un svešu zaru nepārraksti (nekad `--force`).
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
4. Mākonis palaiž visus testus, ap trīs minūtes. Ja tie ir zaļi, PR pats savienojas ar `main`. Ja sarkani, datorā palaid tikai kritušo (`node tools/testi.mjs <vārds>`), salabo tajā pašā zarā un sūti vēlreiz. Kad savienots, to izlaiž izlaidējs (skaties "Izlaišana").
5. Ja PR ir konflikts, testi nesākas. Tad savā zarā ievieno jaunāko GitHub `main`, atrisini un sūti vēlreiz. To dara tā pati sesija, kas taisīja PR.
6. Ja sūtīšana uz GitHub ir atļauta, bet vēl nevajag savienot, atver GitHub Draft PR. To testē, bet nesavieno, kamēr neatzīmē "Ready for review". Lokālam melnrakstam līdz apstiprinājumam izlaid 3.–6. soli.

- Savā zarā neaiztiec versijas numuru, `src/updates.js` un `Priekule.html` (atjauno tikai savas būves radītās izmaiņas). Tos maina tikai izlaidējs, citādi visi PR konfliktētu.
- PR, kas maina `.github/workflows`, pats nesavienojas. To savieno Klavs ar roku.
- Pirms darba paskaties atvērtos PR. Ja cits jau maina to pašu failu, pasaki lietotājam.
- Tieši uz `main` sūta tikai izlaišanas komitu. Ja `main` testi ir sarkani, vispirms salabo to.
- Pārlūka testus datorā nelaiž: tie visām sesijām iet pa vienam rindā. Izņēmums ir kritiena meklēšana, kam vajag videokarti, un tad tikai vienu testu (`node tools/build.mjs`, `node tools/smoke.mjs`, `node tools/smoke_run.mjs "#karjera"`).

## Klava dators
GitHub remote ir `github`, serveris ir `origin`. Mapē `priekule` (`main`) neviens nestrādā, no tās tikai taisa darba mapes. Mape `priekule-izlaide` paredzēta tikai rezerves izlaišanai.
- Jauns darbs, mapē `priekule`: `git fetch github`, tad `git worktree add --no-track -b <zars> ../priekule-<zars> github/main` un tur `npm ci`. Kad PR savienots, mapi noņem ar `git worktree remove`.
- `priekule-claude` un `priekule-codex` ir pastāvīgās mapes. Tās drīkst lietot viena sesija reizē. Ja tajā jau kāds strādā, taisi savu mapi kā jaunam darbam. Cita rīka vai sesijas mapi nemaini.

## Cits dators vai mākonis (Gatis, Eduards)
Katrs strādā ar savu GitHub un AI kontu. Pamācība cilvēkiem ir `docs/komanda.md`.
- Datorā: `git clone https://github.com/klavs332/GTAPriekule.git`, tad `npm ci`. Vajag Node 22 vai jaunāku. Mākonī repozitorijs jau ir, vajag tikai `npm ci`.
- GitHub remote te ir `origin`. Jauns darbs: `git fetch origin` un `git switch --no-track -c <zars> origin/main`. Zaru sūti šajā repozitorijā, nevis savā kopijā (fork): no kopijas PR nesavienojas.
- Komitē ar savu vārdu un GitHub noreply adresi, jo repozitorijs ir publisks.
- Izlaišana arī no šejienes notiek pati, tiklīdz PR ir zaļš. Ar roku izlaist un serverim piekļūt var tikai Klavs, tāpēc servera komandas te nemēģini.
- Ja no šīs vides nevar atvērt PR, atbildē iedod gatavu PR nosaukumu un aprakstu ar `## Kas jauns` un pasaki, kur lietotājam jāspiež.

## Izlaišana (notiek pati)
Neviens dators un neviena sesija nav vajadzīga. Pēc zaļiem testiem `.github/workflows/izlaist.yml` no PR aprakstiem uztaisa "Kas jauns", uzbūvē lapu un versijas komitu aizsūta uz `main`. Serverī `tools/serveris.mjs` (serviss `priekule-sargs`, uzstāda `server/sargs.sh`) ik pēc 10 s to paņem, pārbūvē, salīdzina un izlaiž.
1. Parasti tavs PR ir dzīvajā ap 2 minūtēm pēc savienošanas. Pārbaudi Klava datorā: `git fetch origin` un `git merge-base --is-ancestor <komits> origin/main`.
2. Ja 5 minūtes pēc zaļiem testiem tas nav dzīvajā, paskaties GitHub Actions "Izlaist" (Run workflow to palaiž vēlreiz: `gh workflow run izlaist.yml --ref main`) un serverī `journalctl --user -u priekule-sargs -n 30`.
3. Rezerve, ja GitHub vai sargs nestrādā: Klava datora mapē `../priekule-izlaide` `node tools/izlaid.mjs`. Tas ir atsevišķs klons ar `git config priekule.izlaide true`, neiekomitētais tur tiek atmests. Ja versija jau ir GitHub, bet ne dzīvajā, tas to pabeidz.
4. Ar roku versijas netaisa. Neskaidru "Kas jauns" pēc izlaišanas izlabo ar parastu PR, tikai `src/updates.js`.
5. Ja kaut kas izlaists serverī ar roku, sargs apstājas ar ziņu, ka versija neturpina dzīvo. Servera `main` tad ievieno GitHub `main` ar PR.
6. Atgriešana serverī: `node tools/izlaist.mjs atpakal`.

## Noteikumi
- Atskaitē nošķir, kas izdarīts, kas pārbaudīts, vai PR savienots un vai izmaiņas redzamas spēlē. Zaļi testi vien neapstiprina izlaišanu. Ja to nevar pārbaudīt, pasaki to. Sarkanu vai netestētu neizlaid.
- Darbs no Draudzības lapas (zari `draugi-*`) ir izņēmums: to izlaiž tikai Klavs ar pogu "Izlaist". Līdz tam PR ir melnraksts, un mākonis to nesavieno. Kā tur strādā, ir `draudziba/uzdevums.md`.
- Testi mākonī ir `.github/workflows/testi.yml`, rezultāts ir pie PR vai github.com/klavs332/GTAPriekule/actions. Bez `gh` to lasa no `https://api.github.com/repos/klavs332/GTAPriekule/actions/runs?branch=<zars>`. Mākonī nav videokartes, tāpēc izskatu un FPS tur nepārbauda.
- Repozitorijs ir publisks: nekādu paroļu, atslēgu, privātu adrešu un īpašnieku auto bilžu.
- Izlaišana restartē serveri, un spēlētājiem uz brīdi pārtrūkst savienojums. Ja kāds brauc kopīgās sacīkstēs, izlaišana gaida to beigas, ilgākais 20 minūtes (`quiet()` failā `tools/serveris.mjs`). Steidzami: `node tools/izlaist.mjs --tulit`.
- Ātrumus un laikus nekad neieraksta tieši. Tie izriet no griezes momenta, pārnesumiem, pretestības un saķeres.
- Katram auto, arī katram jaunam, ir trīs detalizācijas līmeņi (tuvs, tāls, rupjš). Kā tos dabū, ir `docs/kopa.md` un prasmē `jauns-auto`. Pārbaude: `node tools/testi.mjs far_car`.
- Katrs jauns spēles režīms vai sacīkšu veids tajā pašā PR dabū arī vietu brīvajā braukšanā: savu zīmi (forma, krāsa un zīmējums `src/race-kinds.js`, kluss un puscaurspīdīgs kā pārējie), rakstu gaismas aplī (`drawing()` failā `src/race-rings.js`) un starta vietu kartē un uz ielas (`src/race-spots.js`). Sacīkstes no `src/career.js` vietu dabū pašas, citam režīmam to pieliek klāt. Zīmes attēlu kartē, izvēlnē un uz asfalta parādi lietotājam. Pārbaude: `node tools/testi.mjs race_spots`.
- Ja mainās kas redzams (auto, pilsēta, izvēlne, teksts, efekts), atbildē parādi vienu bildi ar izmaiņu pašā sarunā, lai lietotājs to redz uzreiz un neatver spēli. "Bija" un "ir" no tās pašas vietas rādi tikai tad, ja citādi atšķirību nesaprot; izvēlnēm izvēlies telefona izmēru. Bildi taisi no uzbūvētās spēles (`node tools/build.mjs`, pēc tam atcel tikai savas būves izmaiņas), pats to vispirms apskati un repozitorijā neliec. Ja bildi nevar uztaisīt, pasaki, kāpēc.
- Atskaitē raksti izmērītos skaitļus un to, ko nevarēji pārbaudīt.
- `tools/server_test.mjs` vajag Node 22 (iebūvēts WebSocket), ar Node 20 daļa testu krīt.
