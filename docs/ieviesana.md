# No zara līdz PR

Kopīgais `main` ir GitHub (klavs332/GTAPriekule). Tur nonāk viss pārbaudītais no visiem: Klāva, Gata, Eduarda, Claude Code un Codex. Spēlētāji to redz tikai pēc izlaišanas. Servera `main` ir tas, kas ir dzīvajā.

## Klāva dators
GitHub remote ir `github`, serveris ir `origin`. Mapē `priekule` (`main`) neviens nestrādā, no tās tikai taisa darba mapes. Mape `priekule-izlaide` paredzēta tikai rezerves izlaišanai.
- Jauns darbs, mapē `priekule`: `git fetch github`, tad `git worktree add --no-track -b <zars> ../priekule-<zars> github/main` un tur `npm ci`. Kad PR savienots, mapi noņem ar `git worktree remove`.
- `priekule-claude` un `priekule-codex` ir pastāvīgās mapes. Tās drīkst lietot viena sesija reizē. Ja tajā jau kāds strādā, taisi savu mapi kā jaunam darbam. Cita rīka vai sesijas mapi nemaini.

## Cits dators vai mākonis (Gatis, Eduards)
Katrs strādā ar savu GitHub un AI kontu. Skaties [komandas pamācību](komanda.md).
- Datorā: `git clone https://github.com/klavs332/GTAPriekule.git`, tad `npm ci`. Vajag Node 22 vai jaunāku. Mākonī repozitorijs jau ir, vajag tikai `npm ci`.
- GitHub remote te ir `origin`. Jauns darbs: `git fetch origin` un `git switch --no-track -c <zars> origin/main`. Zaru sūti šajā repozitorijā, nevis savā kopijā (fork): no kopijas PR nesavienojas.
- Komitē ar savu vārdu un GitHub noreply adresi, jo repozitorijs ir publisks.
- Izlaišana arī no šejienes notiek pati, tiklīdz PR ir zaļš. Ar roku izlaist un serverim piekļūt var tikai Klāvs, tāpēc servera komandas te nemēģini.
- Ja no šīs vides nevar atvērt PR, atbildē iedod gatavu PR nosaukumu un aprakstu ar `## Kas jauns` un pasaki, kur lietotājam jāspiež.

## Darba gaita

1. Katrai lietai savs zars no jaunākā GitHub `main`, savā mapē. Viena lieta, viens PR. Vairākus sīkus labojumus no vienas sarunas liec kopā vienā PR.
   - Zaru sauc īsi pēc darba, bez `claude/` priekšā: `bosu-riepas`, nevis `claude/friendly-dirac-4zjzns`. GitHub ir zars `claude`, tāpēc `claude/...` nevar aizsūtīt (`directory file conflict`). Ja mākoņa sesijai iedots `claude/...` vārds, tā bez jautāšanas uztaisa savu: `git switch --no-track -c <zars> origin/main`. Lietotājs to ir atļāvis.
   - Ja vārds vai mape jau aizņemta, ņem citu (`bosu-riepas-2`) un turpini. Neapstājies, nejautā un svešu zaru nepārraksti (nekad `--force`).
2. Ievēro [uzdevuma robežas](../CLAUDE.md#ko-lietotājs-lūdz). Veic [sava darba pārbaudes](parbaudes.md). Lielam darbam pirms `## Kas jauns` ieliec [publisko pierakstu](darbs.md).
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
- PR, kas maina `.github/workflows`, pats nesavienojas. To savieno Klāvs ar roku.
- Tieši uz `main` sūta tikai izlaišanas komitu. Ja `main` testi ir sarkani, vispirms salabo to.
- Testi mākonī ir `.github/workflows/testi.yml`, rezultāts ir pie PR vai github.com/klavs332/GTAPriekule/actions. Bez `gh` to lasa no `https://api.github.com/repos/klavs332/GTAPriekule/actions/runs?branch=<zars>`. Mākonī nav videokartes, tāpēc izskatu un FPS tur nepārbauda.
- Mākoņa testus negaidi. Pēc sūtīšanas turpini nākamo darbu un rezultātu paskaties vienu reizi pirms atbildes. Ja tie vēl iet, tā arī pasaki.
- [Izlaišana un tās pārbaude](izlaisana.md) notiek pēc savienošanas.
