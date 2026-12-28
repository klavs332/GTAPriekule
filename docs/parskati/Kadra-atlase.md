# Frustum culling: kas jau ir un ko vēl var iegūt

Melnraksts, versija 0.403 (`cf12a87`), 2026. gada 27. decembris. Spēle nav mainīta, pielikts tikai mērījums.

**Frustum culling (nezīmēt to, kas ir ārpus kameras skata) spēlē jau strādā gan datorā, gan telefonā.** Tas izlaiž 30–53 % zīmēšanas komandu. Precīzāka atlase dotu vēl ne vairāk kā 2–12 %. Skats atpakaļ (**V**) ar to strādā pareizi. Vienīgais atrastais vājais punkts ir pirmā reize, kad kamera apgriežas: vienā kadrā videokartei aiziet 4–9 MB.

## Kas jau strādā

| Kas | Kur |
|---|---|
| Mājas, ceļi, žogi, auto: katru formu pārbauda pēc lodes ap to | three.js (`frustumCulled`) |
| Zāle: videokartei nosūta tikai skatā esošos kušķus, katrai kamerai savs saraksts | `src/in-view.js` |
| Koki, krūmi un vienādi priekšmeti: grupas robežas seko saturam | `fit()` failā `src/in-view.js` |
| Ēnas: sava atlase pēc saules, nevis pēc braucēja kameras | `src/light.js` |
| Aiz miglas esošais: nezīmē, bet tālāk par 560 m aiz tās neglabā atmiņā | `src/haze.js`, `src/paging.js` |

`frustumCulled=false` ir palicis lietām, kuru vietu nosaka šeideris (lietus, sniegs, dūmi, pēdas, zvaigznes), un ainu aktieriem. Tur tas ir vajadzīgs.

## Ko tas dod tagad

Galvenais skats uz vienu zīmētu kadru: komandas / tūkstoši trijstūru.

| Grafika un vieta | Bez atlases | Tagad | Ietaupa |
|---|---:|---:|---:|
| Telefons, viegla: Vaiņode | 212 / 267 | 131 / 142 | 38 % / 47 % |
| Telefons, viegla: Priekules centrs | 275 / 559 | 146 / 240 | 47 % / 57 % |
| Telefons, viegla: Liepājas iela | 353 / 552 | 171 / 305 | 52 % / 45 % |
| Telefons, viegla: Līgo trase | 179 / 355 | 125 / 161 | 30 % / 55 % |
| Telefons, ātra: Priekules centrs | 254 / 529 | 137 / 220 | 46 % / 58 % |
| Telefons, ātra: Liepājas iela | 327 / 497 | 160 / 284 | 51 % / 43 % |
| Dators, pilna: Priekules centrs | 384 / 1433 | 179 / 704 | 53 % / 51 % |
| Dators, pilna: Liepājas iela | 415 / 1115 | 195 / 644 | 53 % / 42 % |

## Ko dotu precīzāka atlase

Komandas / tūkstoši trijstūru, skatoties uz priekšu.

| Variants | Telefons, centrs | Telefons, Liepājas iela | Dators, centrs | Dators, Liepājas iela |
|---|---:|---:|---:|---:|
| Tagad | 146 / 240 | 171 / 305 | 179 / 704 | 195 / 644 |
| Pēc lodes pārbauda arī ciešu kasti | 143 / 240 | 166 / 301 | 172 / 702 | 186 / 640 |
| Ideāli: neviena pilnīgi neredzama priekšmeta | 132 / 232 | 154 / 298 | 159 / 652 | 172 / 622 |
| Lielās formas sagriež 64 m gabalos | 255 / 169 | 326 / 269 | 283 / 644 | 353 / 581 |

- **Telefons.** Lētajos telefonos bieži bremzē procesors, un tam maksā komandas. Mali-G57 un Adreno 619 spēles kods aizņem 62–64 % kadra (`tools/ravieni.mjs`, 26.–27. decembris). Gabalos dalīšana komandas gandrīz divkāršo, tāpēc visai pilsētai to darīt nevajag.
- **Dators.** Trijstūru kļūtu par 9–10 % mazāk, bet komandu par 58–81 % vairāk. Pilnajā grafikā spēlētājiem jau ir vidēji 123 FPS. Lielu ieguvumu negaidām.
- **Atsevišķi gabali.** Telefonā Priekules centrā `src/props.js` zīmē 41 tūkst. trijstūru, no kuriem 40 tūkst. ir ārpus skata, un `src/landmarks.js` 28 no 36 tūkst. Dalīt der tikai šādas formas, divās vai trijās daļās.

FPS ieguvumu no šiem skaitļiem izrēķināt nevar: to rāda tikai īsta videokarte.

## Skats atpakaļ (V)

**V** pagriež to pašu kameru par 180° vienā kadrā. Atlasi rēķina katram kadram no jauna, tāpēc tā uzreiz ņem to, kas ir aiz auto.

| Jautājums | Atbilde |
|---|---|
| Vai aiz auto kaut kā trūkst? | Atmiņā glabā pēc attāluma, nevis pēc skata virziena. Aiz muguras esošais nav izmests |
| Vai ēnas jāzīmē no jauna? | Nē. Ēnu komandu skaits abos virzienos ir vienāds |
| Vai skats atpakaļ ir smagāks? | Komandu ir no 10 % mazāk (Līgo) līdz 13 % vairāk (Vaiņode, dators centrā) |
| Vai Ultra+ paliek iepriekšējā skata pēdas? | Kadru uzkrāšana pie lēciena sākas no jauna (`src/temporal.js`) |
| Kas notiek pirmajā reizē? | Vienā kadrā videokarte saņem 4,3–9,3 MB telefona un 4,1–5,9 MB datora grafikā. Mākoņa mašīnā šis kadrs ilga 44–109 ms, nākamie 9–24 ms |
| Un otrajā? | 0–3 kB telefona un 69–108 kB datora grafikā, ap parasto kadru |

Pirmās reizes slodze rodas tāpēc, ka three.js formu nosūta tikai tad, kad to pirmoreiz zīmē. Tests auto pārceļ uz vietu un uzreiz spiež V, tāpēc tas ir sliktākais gadījums: spēles sākums vai lēciens uz sacīkšu startu. Braucot lielākā daļa jau ir redzēta. Telefonā V taustiņa nav, bet tas pats notiek, strauji apgriežoties.

**Skatu atpakaļ nedrīkst salauzt nākotnē:** ja kādreiz ievieš savu atlasi, tai jāskatās uz kameru tajā pašā kadrā pēc `lookAt`, nevis uz auto virzienu, un tā nedrīkst izmest no atmiņas to, kas ir aiz muguras.

## Ieteikums

1. **Taisīt:** pēc ielādes, lēciena un formas atgriešanās no `src/paging.js` pa daļām nosūtīt videokartei to, kas ir tuvumā, bet ārpus skata. Rīks jau ir: `meet()` failā `src/first-draws.js` (telefonā 256 kB, datorā 512 kB kadrā). Mērķis: pirmais V ne vairāk kā 0,5 MB.
2. **Pamēģināt:** sadalīt tikai `src/props.js` un `src/landmarks.js` lielās formas pie Priekules centra. Paturēt tikai tad, ja komandu skaits nepieaug vairāk par 3.
3. **Netaisīt:** visas pilsētas dalīšanu gabalos un otru vispārēju frustum culling slāni.
4. **Atsevišķs darbs:** neredzēt to, kas ir skatā, bet aiz mājām (occlusion culling). Tas šeit nav mērīts.

## Kā atkārtot

```sh
node tools/telefona_budzets.mjs --atlase
LIMENIS=atrs node tools/telefona_budzets.mjs --atlase
node tools/telefona_budzets.mjs --dators --atlase
```

`VIETA=centrs,Liep` izvēlas vietas. Vienlaikus laiž tikai vienu. Zīmēšana ir izlaista, tāpēc skaitļi nav atkarīgi no videokartes. Rīka rādītās milisekundes ir tikai zīmēšanas sagatavošana mākoņa procesorā, un tās svārstās par vairākām ms. Katrā vietā ir viens virziens un tā pretējais, auto stāv, citu spēlētāju nav. Šeideru novietotās lietas (zāle, efekti) ideālajā atlasē skaitītas kā redzamas. Vaiņode un Līgo trase mērītas tikai telefona vieglajā grafikā.
