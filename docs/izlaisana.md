# Automātiskā izlaišana

Dzīvā spēle ir `/opt/priekule` (systemd `priekule`, ports 3090 aiz nginx). Ar roku to nemaina.

## Izlaišana (notiek pati)
Neviens dators un neviena sesija nav vajadzīga. Pēc zaļiem testiem `.github/workflows/izlaist.yml` no PR aprakstiem uztaisa "Kas jauns", izveido moduļu katalogu ar pilnās lapas kontrolsummu un versijas komitu aizsūta uz `main`. Serverī `tools/serveris.mjs` (serviss `priekule-sargs`, uzstāda `server/sargs.sh`) ik pēc 10 s to paņem, uzbūvē pilno lapu, pārbauda tās kontrolsummu un katalogu, tad izlaiž.
1. Parasti tavs PR ir dzīvajā ap 2 minūtēm pēc savienošanas. Pārbaudi Klāva datorā: `git fetch origin` un `git merge-base --is-ancestor <komits> origin/main`.
2. Ja 5 minūtes pēc zaļiem testiem tas nav dzīvajā, paskaties GitHub Actions "Izlaist" (Run workflow to palaiž vēlreiz: `gh workflow run izlaist.yml --ref main`) un serverī `journalctl --user -u priekule-sargs -n 30`.
3. Rezerve, ja GitHub vai sargs nestrādā: Klāva datora mapē `../priekule-izlaide` `node tools/izlaid.mjs`. Tas ir atsevišķs klons ar `git config priekule.izlaide true`, neiekomitētais tur tiek atmests. Ja versija jau ir GitHub, bet ne dzīvajā, tas to pabeidz.
4. Ar roku versijas netaisa. Neskaidru "Kas jauns" pēc izlaišanas izlabo ar parastu PR, tikai `src/updates.js`.
5. Ja kaut kas izlaists serverī ar roku, sargs apstājas ar ziņu, ka versija neturpina dzīvo. Servera `main` tad ievieno GitHub `main` ar PR.
6. Atgriešana serverī: `node tools/izlaist.mjs atpakal`.

- Izlaišana restartē serveri, un spēlētājiem uz brīdi pārtrūkst savienojums. Ja kāds brauc kopīgās sacīkstēs, izlaišana gaida to beigas, ilgākais 20 minūtes (`quiet()` failā `tools/serveris.mjs`). Steidzami: `node tools/izlaist.mjs --tulit`.
- Atskaitē nošķir, kas izdarīts, kas pārbaudīts, vai PR savienots un vai izmaiņas redzamas spēlē. Zaļi testi vien neapstiprina izlaišanu. Ja to nevar pārbaudīt, pasaki to. Sarkanu vai netestētu neizlaid.
- Atskaitē raksti izmērītos skaitļus un to, ko nevarēji pārbaudīt.
