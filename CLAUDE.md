# Priekule pie stūres

Braukšanas spēle pārlūkā (three.js), viens HTML fails un mazs Node serveris. Ar lietotāju runā latviski, īsi un vienkārši. Viss, ko redz spēlētāji, ir latviski.

## Kur kas ir
- `src/` spēle, `server/` serveris, `tools/` pārbaudes un izlaišana. Pārējo apraksta README.md.
- Auto: `src/dynamics.js` (fizika), `src/spec-golf.js` un `src/spec-bmw.js` (visi katra auto skaitļi, arī skaņa), `src/engine-*.js` (skaņa), `src/cars.js` un `src/bodywork.js` (izskats). Sarkanais auto ar nolūku brauc pēc vecās formulas.
- Dzīvā spēle ir `/opt/priekule` (systemd `priekule`, ports 3090 aiz nginx). Ar roku to nemaina.

## Darba gaita
1. Jauns zars no `main`, viena lieta vienā zarā. `main` ir tas, ko redz spēlētāji.
2. Labojums, tad pārbaudes pēc lieluma:
   - teksts, skaitlis, skaļums: `npm test`
   - fizika, vadība: arī `node tools/drive_check.mjs` un `node tools/drive_check.mjs handling`
   - skaņa: arī `node tools/sound_check.mjs`
   - ātrdarbība: `node tools/fps.mjs` un `node tools/fps.mjs telefons`, pamīšus ar veco versiju (ap 56 FPS testā ir pilns ātrums)
   - grafika, izvēlnes, liela versija: arī pārlūka testi mākonī (`git push github <zars>`, skat. Noteikumus)
3. Ja izmaiņu jūt spēlētāji, ieraksts `src/updates.js` augšā ar jaunu versijas numuru. Raksti, ko spēlētājs redz, dzird vai jūt, ar izmērītiem skaitļiem "bija, ir", un tikai to, kas šajā versijā tiešām ir.
4. Komits ar repozitorija esošo autoru.
5. Izlaišana: `node tools/izlaist.mjs`. Atgriešana: `node tools/izlaist.mjs atpakal`.

## Divi rīki paralēli (Klava dators)
Claude Code un Codex strādā reizē, serveris tikai izlaiž. Šī pati kārtība ir AGENTS.md; ja maini vienu, maini abus.

| Mape | Zars | Kas tur strādā |
|---|---|---|
| `priekule` | `main` | neviens, tikai savienošana un izlaišana |
| `priekule-claude` | `claude` | Claude Code |
| `priekule-codex` | `codex` | Codex |

- Strādā tikai savā mapē un zarā. Otra rīka mapi un zaru nemaini. Šajā datorā jaunu zaru katrai lietai netaisa.
- Mazi gabali: viena lieta, pārbaudes, komits. Pirms katra jauna gabala un pirms savienošanas savā mapē `git merge main`.
- Vienu failu abi reizē nemaina. Pirms darba paskaties, ko otrs jau mainījis: `git diff --name-only main...codex` vai `main...claude`, un neiekomitēto ar `git -C ../priekule-codex status --short` vai `../priekule-claude`. Ja fails sakrīt, pajautā lietotājam.
- Vairākas sesijas reizē: katra datorā palaiž tikai `npm test`, iekomitē un sūta zaru uz mākoni, kur iet visi pārlūka testi. Pilno pārbaudi un izlaišanu vienreiz visiem kopā dara viena sesija. Pārlūka testus datorā nelaiž: tie visām sesijām iet pa vienam rindā. Izņēmums ir kritiena meklēšana, kam vajag videokarti, un tad tikai vienu testu (`node tools/smoke_run.mjs "#karjera"`).
- Versijas numuru un ierakstu `src/updates.js` pievieno tikai pie savienošanas ar `main`. Līdz tam jaunumus apraksti komita ziņā.
- `Priekule.html` ir būves rezultāts. Savā zarā to nekomitē (`git restore Priekule.html`), to uzbūvē un iekomitē tikai pie savienošanas ar `main`.
- Ar `main` savieno tikai tad, kad lietotājs piekrīt: mapē `priekule` `git merge claude` vai `git merge codex`, tad versija, `node tools/build.mjs`, pārbaudes un komits.
- Izlaišana no šī datora, mapē `priekule`: `node tools/uz_serveri.mjs`. Testi te un būve serverī iet reizē, un komitu, kuram testi jau izgājuši, otrreiz netestē. Ar `--sagatavo` viss tiek sagatavots un pamatīgi saspiests, bet nav izlaists; palaid to uzreiz pēc versijas komita, tad pati izlaišana aizņem dažas sekundes. Tikmēr nelaid pārlūka testus, tie viens otru bremzē. Uz to attiecas tie paši izlaišanas noteikumi, kas zemāk.

## Noteikumi
- Izlaid tikai tad, ja lietotājs par šo izmaiņu ir teicis "izlaid". Citādi `node tools/izlaist.mjs --sagatavo` un pajautā.
- Testi mākonī: `git push github <zars>` palaiž `npm test` un visus pārlūka testus reizē (`.github/workflows/testi.yml`), rezultāts ir github.com/klavs332/GTAPriekule/actions. Darba zarus tam sūtīt drīkst, bet repozitorijs ir publisks. Bez `gh` rezultātu lasa no `https://api.github.com/repos/klavs332/GTAPriekule/actions/runs?branch=<zars>`. Mākonī nav videokartes, tāpēc izskatu tur nepārbauda: ja mainīta grafika, apskati attēlu šajā datorā. Arī FPS mēra tikai te.
- `main` uz GitHub sūti tikai tad, ja lietotājs to prasa.
- Izlaišana restartē serveri, un spēlētājiem uz brīdi pārtrūkst savienojums.
- Ātrumus un laikus nekad neieraksta tieši. Tie izriet no griezes momenta, pārnesumiem, pretestības un saķeres.
- Atskaitē raksti izmērītos skaitļus un to, ko nevarēji pārbaudīt.
- `tools/server_test.mjs` vajag Node 22 (iebūvēts WebSocket), ar Node 20 daļa testu krīt.
