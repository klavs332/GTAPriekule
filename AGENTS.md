# Priekule pie stūres: Codex

Vispirms izlasi CLAUDE.md. Projekta apraksts, pārbaudes un visi noteikumi tur attiecas arī uz Codex. Ar lietotāju runā latviski, īsi un vienkārši.

## Divi rīki paralēli (Klava dators)
Claude Code un Codex strādā reizē, serveris tikai izlaiž. Šī pati kārtība ir CLAUDE.md; ja maini vienu, maini abus.

| Mape | Zars | Kas tur strādā |
|---|---|---|
| `priekule` | `main` | neviens, tikai savienošana un izlaišana |
| `priekule-claude` | `claude` | Claude Code |
| `priekule-codex` | `codex` | Codex |

- Strādā tikai savā mapē un zarā. Otra rīka mapi un zaru nemaini. Šajā datorā jaunu zaru katrai lietai netaisa.
- Mazi gabali: viena lieta, pārbaudes, komits. Pirms katra jauna gabala un pirms savienošanas savā mapē `git merge main`.
- Vienu failu abi reizē nemaina. Pirms darba paskaties, ko otrs jau mainījis: `git diff --name-only main...claude` vai `main...codex`, un neiekomitēto ar `git -C ../priekule-claude status --short` vai `../priekule-codex`. Ja fails sakrīt, pajautā lietotājam.
- Vairākas sesijas reizē: katra datorā palaiž tikai `npm test`, iekomitē un sūta zaru uz mākoni, kur iet visi pārlūka testi. Pilno pārbaudi un izlaišanu vienreiz visiem kopā dara viena sesija. Pārlūka testus datorā nelaiž: tie visām sesijām iet pa vienam rindā. Izņēmums ir kritiena meklēšana, kam vajag videokarti, un tad tikai vienu testu (`node tools/smoke_run.mjs "#karjera"`).
- Versijas numuru un ierakstu `src/updates.js` pievieno tikai pie savienošanas ar `main`. Līdz tam jaunumus apraksti komita ziņā.
- `Priekule.html` ir būves rezultāts. Savā zarā to nekomitē (`git restore Priekule.html`), to uzbūvē un iekomitē tikai pie savienošanas ar `main`.
- Ar `main` savieno tikai tad, kad lietotājs piekrīt: mapē `priekule` `git merge claude` vai `git merge codex`, tad versija, `node tools/build.mjs`, pārbaudes un komits.
- Izlaišana no šī datora, mapē `priekule`: `node tools/uz_serveri.mjs`. Testi te un būve serverī iet reizē, un komitu, kuram testi jau izgājuši, otrreiz netestē. Ar `--sagatavo` viss tiek sagatavots un pamatīgi saspiests, bet nav izlaists; palaid to uzreiz pēc versijas komita, tad pati izlaišana aizņem dažas sekundes. Tikmēr nelaid pārlūka testus, tie viens otru bremzē. Uz to attiecas tie paši izlaišanas noteikumi, kas zemāk.
- Izlaid tikai tad, ja lietotājs par šo izmaiņu ir teicis "izlaid". `main` uz GitHub sūti tikai tad, ja lietotājs to prasa.
- Testi mākonī: `git push github <zars>` palaiž `npm test` un visus pārlūka testus reizē (`.github/workflows/testi.yml`), rezultāts ir github.com/klavs332/GTAPriekule/actions. Darba zarus tam sūtīt drīkst, bet repozitorijs ir publisks. Bez `gh` rezultātu lasa no `https://api.github.com/repos/klavs332/GTAPriekule/actions/runs?branch=<zars>`. Mākonī nav videokartes, tāpēc izskatu tur nepārbauda: ja mainīta grafika, apskati attēlu šajā datorā. Arī FPS mēra tikai te.
