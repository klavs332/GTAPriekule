# Kā strādāt kopā

Katrs strādā ar savu GitHub kontu un savu AI: Gatis ar ChatGPT (Codex), Eduards ar Claude. Tu pasaki, ko gribi, AI izdara un atver PR. Pārējais notiek pats:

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
2. Codex mākonī beigās pats nospied **Create PR**. Claude PR parasti atver pats, ja ne, pasaki "atver PR".
3. Gribi vispirms apskatīt? Pasaki "taisi melnrakstu". Tas nesavienosies, kamēr PR lapā nenospiedīsi **Ready for review**.

## Kā spēle iet spēlētājiem
Pasaki savam AI: "parādi spēlētāju ātruma mērījumus" vai "kāpēc iPhone rausta". Tas palaiž `node tools/merijumi.mjs` un parāda, kam un no kā rausta.

Vienreiz vajag atslēgu, to iedod Eduards vai Klavs privāti. Claude mākonī pats parāda drošu lodziņu, kur to ielīmēt (adrese `priekule.autobums.lv`). Codex: vides iestatījumos mainīgais `PRIEKULE_ATSLEGA` un atļauta adrese `priekule.autobums.lv`. Savā datorā: fails `.priekule-atslega` mājas mapē. Sarunā atslēgu neraksti.

## Ja kaut kas neiet
| Redzi | Dari |
|---|---|
| Testi sarkani | Tajā pašā sarunā: "testi sarkani, salabo" |
| "This branch has conflicts" | Tajā pašā sarunā: "ievieno jaunāko main un atrisini konfliktu" |
| Zaļš, bet nesavienojas | Paskaties, vai tas nav melnraksts, vai zars ir šajā repozitorijā (nevis tavā kopijā, fork) un vai PR nemaina `.github/workflows` (to savieno Klavs) |
| Savienots, bet pēc 10 minūtēm nav spēlē | [Actions → Izlaist](https://github.com/klavs332/GTAPriekule/actions/workflows/izlaist.yml), **Run workflow** |
| Spēlē kaut kas salūza | Savienotā PR lapā nospied **Revert** un atver to PR |

Lai netraucētu viens otram, pirms darba ieskaties [atvērtajos PR](https://github.com/klavs332/GTAPriekule/pulls). Paroles, atslēgas, adreses un cilvēku vai auto privātas bildes te neliek: visu redz visi.
