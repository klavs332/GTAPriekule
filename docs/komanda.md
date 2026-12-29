# Kā strādāt kopā

Pirms plāno jaunu apkaimi, auto vai grafikas efektu, apskati [spēles arhitektūras un ātrdarbības plānu](arhitektura.md).

Katrs strādā ar savu GitHub kontu un savu AI: Gatis ar ChatGPT (Codex), Eduards ar Claude. Parastam uzdevumam AI izdara prasīto un atver PR. Pārējais notiek pats:

**PR → testi, ap 2 minūtēm → savienojas ar `main` → pēc vēl pāris minūtēm ir dzīvajā spēlē.** Nekas nav jāapstiprina, un Klava dators vai konts nav vajadzīgs.

## Vienreiz jāizdara
1. **GitHub:** pieņem Klava uzaicinājumu uz `klavs332/GTAPriekule` (e-pastā vai github.com/notifications). Bez tā PR testē, bet nesavieno.
2. **GitHub e-pasts:** github.com/settings/emails ieslēdz "Keep my email addresses private", jo repozitorijs ir publisks.
3. **AI:** savieno savu GitHub kontu un izvēlies `klavs332/GTAPriekule`.
   - Gatis: [chatgpt.com/codex](https://chatgpt.com/codex). Codex pats lasa `AGENTS.md`.
   - Eduards: [claude.ai/code](https://claude.ai/code). Claude pats lasa `CLAUDE.md`.

   Ja AI repozitoriju neredz vai nevar aizsūtīt zaru, Klavam GitHub iestatījumos jāatļauj šai lietotnei piekļuve repozitorijam.

Strādā arī savā datorā: `git clone https://github.com/klavs332/GTAPriekule.git`, `npm ci`, un tur palaid Codex vai Claude Code. Vajag Node 22 vai jaunāku.

## Katru reizi
1. Sāc jaunu sarunu un pasaki vienu lietu, piemēram: "Golfam 3 skaļāks izpūtējs". Nākamajai lietai jauna saruna.
2. Gribi vispirms noslīpēt rezultātu? Pievieno **melnraksts** vai **draft**, piemēram, “Draft — Golfam 3 skaļāks izpūtējs”. AI parādīs rezultātu un turpinās labot lokāli. Tikai tad, kad uz jautājumu “Vai sūtīt šo melnrakstu uz GitHub?” atbildēsi “jā”, sāksies parastā nosūtīšana un automātiskā izlaišana.
3. Kad darbs gatavs sūtīšanai, Codex mākonī pats nospied **Create PR**. Claude PR parasti atver pats, ja ne, pasaki "atver PR".

## Uzzīmē savu trasi
Lejupielādē [`tools/trases.html`](../tools/trases.html) (GitHub lapā poga "Download raw file") un atver pārlūkā. Izvēlies režīmu, uzzīmē trasi, nospied **Kopēt trasi** un ielīmē kodu sarunā ar savu AI: "ieliec šo trasi spēlē". Izvēlne **Boss** blakus režīmam parāda, kuras trases vajag katram bosam un kuras vēl jāzīmē.

## Kā spēle iet spēlētājiem
Pasaki savam AI: "parādi, kur spēlētājiem raustās" vai "kāpēc raustās iPhone". Tas palaiž `node tools/ravieni.mjs` un parāda, kam un no kā rausta. Pirmajā reizē mākonis palūdz atļaut adresi `priekule.autobums.lv`. Codex to atļauj vides iestatījumos.

## Ja kaut kas neiet
| Redzi | Dari |
|---|---|
| Testi sarkani | Tajā pašā sarunā: "testi sarkani, salabo" |
| "This branch has conflicts" | Tajā pašā sarunā: "ievieno jaunāko main un atrisini konfliktu" |
| Zaļš, bet nesavienojas | Paskaties, vai tas nav melnraksts, vai zars ir šajā repozitorijā (nevis tavā kopijā, fork) un vai PR nemaina `.github/workflows` (to savieno Klavs) |
| Savienots, bet pēc 10 minūtēm nav spēlē | [Actions → Izlaist](https://github.com/klavs332/GTAPriekule/actions/workflows/izlaist.yml), **Run workflow** |
| Spēlē kaut kas salūza | Savienotā PR lapā nospied **Revert** un atver to PR |

Lai netraucētu viens otram, pirms darba ieskaties [atvērtajos PR](https://github.com/klavs332/GTAPriekule/pulls). Paroles, atslēgas, adreses un cilvēku vai auto privātas bildes te neliek: visu redz visi.
