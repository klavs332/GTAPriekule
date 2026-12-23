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
   - grafika, izvēlnes, liela versija: arī pārlūka tests (`tools/smoke.mjs`, `tools/smoke_run.mjs`). Serverī nav video kartes, tas ir lēns.
3. Ja izmaiņu jūt spēlētāji, ieraksts `src/updates.js` augšā ar jaunu versijas numuru. Raksti, ko spēlētājs redz, dzird vai jūt, ar izmērītiem skaitļiem "bija, ir", un tikai to, kas šajā versijā tiešām ir.
4. Komits ar repozitorija esošo autoru.
5. Izlaišana: `node tools/izlaist.mjs`. Atgriešana: `node tools/izlaist.mjs atpakal`.

## Noteikumi
- Izlaid tikai tad, ja lietotājs par šo izmaiņu ir teicis "izlaid". Citādi `node tools/izlaist.mjs --sagatavo` un pajautā.
- Uz GitHub sūti tikai tad, ja lietotājs to prasa.
- Izlaišana restartē serveri, un spēlētājiem uz brīdi pārtrūkst savienojums.
- Ātrumus un laikus nekad neieraksta tieši. Tie izriet no griezes momenta, pārnesumiem, pretestības un saķeres.
- Atskaitē raksti izmērītos skaitļus un to, ko nevarēji pārbaudīt.
- `tools/server_test.mjs` vajag Node 22 (iebūvēts WebSocket), ar Node 20 daļa testu krīt.
