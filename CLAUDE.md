# NFS Priekule

Braukšanas spēle pārlūkā (three.js), viens HTML fails un mazs Node serveris. Ar lietotāju runā latviski, īsi un vienkārši. Viss, ko redz spēlētāji, ir latviski.

## Ko lietotājs lūdz

- “Izpēti”, “kāpēc”, “ko iesaki?” — atbildi bez izmaiņām, ja vien nav lūgts arī labot.
- Ja uzdevumam pievienots “melnraksts” vai “draft” (arī “taisi melnrakstu”, neatkarīgi no burtu lieluma), ievēro sadaļu [Lokāls melnraksts](#lokāls-melnraksts). Pārējiem ieviešanas uzdevumiem papildu apstiprinājumu neprasi.
- “Vispirms parādi” — sagatavo priekšskatījumu. Ja vajadzīgs PR un sūtīšana ir atļauta, atver to kā GitHub Draft PR. “Tikai lokāli” nozīmē arī bez push un PR.
- “Salabo”, “ievies”, “uzlabo” — pabeidz darbu pēc zemāk aprakstītās kārtības. Saglabā lietotāja ierobežojumus arī pēc sesijas atsākšanas. Ja viņš precizē vienu detaļu, pārējais uzdevums paliek spēkā.
- “Turpini” — izlasi [darba pierakstu](docs/darbs.md), pārbaudi esošo zaru, izmaiņas, PR un testu stāvokli. Turpini savu iesākto darbu tajā pašā PR. Ja ir vairāki ticami varianti un no sarunas nav skaidrs, kuru domā, pajautā.

## Lokāls melnraksts

1. Strādā atsevišķā lokālā zarā. Līdz apstiprinājumam neveido zaru GitHub, nesūti izmaiņas, neatver pat Draft PR un neko neizlaid. Ja pieejams tikai GitHub rīks, izmanto to tikai lasīšanai un parādi piedāvāto labojumu sarunā.
2. Noslīpē darbu, veic uzdevumam paredzētās lokālās pārbaudes un parādi rezultātu. Pajautā “Vai sūtīt šo melnrakstu uz GitHub?” Turpini labot lokāli arī pēc “turpini”, precizējumiem vai sesijas atsākšanas. Atslēgvārds nav jāatkārto.
3. Tikai pēc skaidra “jā” (arī “ja” vai “jaa”) tieši šī darba nosūtīšanai turpini parasto PR, testu un izlaišanas kārtību. “Jā” par kādu detaļu neder. Nepievieno melnraksta izmaiņas cita uzdevuma PR.

## Darba gaita

- Pirms rediģēšanas pārbaudi repozitoriju, zaru, izmaiņas un atvērtos PR. Ja kāds jau maina tos pašus failus, pasaki lietotājam. Svešus labojumus saglabā.
- Jaunam darbam ņem aktuālo `klavs332/GTAPriekule` GitHub `main` un atsevišķu zaru savā mapē. Novecojušā kopijā vispirms lasi GitHub noteikumus. Ja ir tikai GitHub rīks, ar to vari lasīt failus, veidot zaru un PR.
- Pirms ieviešanas izlasi [zara un PR kārtību](docs/ieviesana.md) un savas tēmas aprakstu. Lielam darbam [pieraksti katra posma rezultātu](docs/darbs.md).
- Pirms sūtīšanas salīdzini izmaiņas ar uzdevumu un veic [paredzētās pārbaudes](docs/parbaudes.md). `npm test` paliek mākonī. Versiju, `src/updates.js` un `Priekule.html` atstāj izlaidējam.
- Parastu labojumu pats iekomitē, nosūti un atver PR ar sadaļu `## Kas jauns`. Dod saiti. Pārbaudi testu un savienošanas stāvokli un [automātisko izlaišanu](docs/izlaisana.md). Pasaki, kas izdarīts, izmērīts, vēl nav pārbaudīts vai nav pieejams. Zaļi testi vien neapstiprina izlaišanu.
- Darbam no Draudzības lapas (`draugi-*`) ir [sava kārtība](draudziba/uzdevums.md). PR paliek melnraksts līdz Klāva komandai. Darbplūsmu izmaiņas savieno tikai Klāvs.
- Repozitorijs ir publisks. Neliec tajā paroles, atslēgas, privātas adreses vai īpašnieku auto bildes. Dzīvo spēli ar roku nemaina.

## Kur kas ir
`src/` spēle, `server/` serveris, `tools/` pārbaudes un izlaišana, `data/` karte un materiāli, `bildes/` attēli README un galerijām, `docs/parskati/` rīku izveidotas tabulas, `draudziba/` Draudzības lapa. Bildes un tabulas galvenajā mapē neliek.

Lasi tikai savai tēmai vajadzīgo. [Kopīgajā rādītājā](docs/kopa.md) vari atrast arī failu un testu nosaukumus.

| Ja maini | Lasi |
|---|---|
| taustiņus, pulti, stūri, kameru, izvēlnes, "Ziņot par vietu" | [vadiba.md](docs/vadiba.md) |
| auto: fiziku, izskatu, salonu, sadursmes, pēdas, sniegu zem riteņiem | [auto.md](docs/auto.md) |
| naudu, bosus, plačus, darbnīcas, garāžas, policiju, saglabāšanu | [karjera.md](docs/karjera.md) |
| trases, pretiniekus, dragu, driftu, radarus, Līgo, līderu tabulu | [sacikstes.md](docs/sacikstes.md) |
| ainas, dialogus, Martu, videozvanus, misijas | [stasts.md](docs/stasts.md) |
| motoru skaņu, mūziku, skaņu pulti | [skana.md](docs/skana.md) |
| ēkas, ielas, kokus, ūdeni, laiku, gaismu, karti | [pilseta.md](docs/pilseta.md) |
| kopīgu spēli, čatu, lomas | [tīkls](docs/tikls.md) |
| telefonu, pazudušu 3D skatu, atmiņu | [telefons](docs/telefons.md) |
| grafikas līmeņus, auto detalizāciju | [grafika](docs/grafika.md), [auto līmeņi](docs/auto-limeni.md) |
| sākuma lapu, ielādi, apkaimju dalīšanu | [ielāde](docs/ielade.md) |
| FPS, rāvienus, zīmēšanu | [mērījumi](docs/fps.md), [kadri](docs/kadri.md) |
| serveri, kontus, domēnu | [serveris](docs/serveris.md) |
| avotus un licences | [avoti.md](docs/avoti.md) |
| pašus kartes datus (Python rīki) | [dati.md](docs/dati.md) |

- Jaunu pilsētu, ciemu vai apkaimi un pievedceļu veido pēc prasmes [jauna-pilseta](.claude/skills/jauna-pilseta/SKILL.md).
- Jaunam auto seko [jauns-auto](.claude/skills/jauns-auto/SKILL.md). Raustīšanos meklē un labo pēc [gludi-kadri](.claude/skills/gludi-kadri/SKILL.md). Prasmes lasa abi rīki.
- Ja labojums maina to, kas tur rakstīts, tajā pašā PR izlabo arī to failu. README.md paliek īss, sīkumus tur neraksta.
- Mainot AI norādes vai nododot lielu darbu, pārbaudi, [vai to var turpināt bez sarunas vēstures](docs/bez-vestures.md).

## Noteikumi

- Ātrumus un laikus nekad neieraksta tieši. Tie izriet no griezes momenta, pārnesumiem, pretestības un saķeres.
- Katram auto, arī katram jaunam, ir trīs detalizācijas līmeņi (tuvs, tāls, rupjš). Kā tos dabū, ir [auto aprakstā](docs/auto-limeni.md) un prasmē `jauns-auto`. Pārbaude: `node tools/testi.mjs far_car`.
- Katrs jauns spēles režīms vai sacīkšu veids tajā pašā PR dabū arī vietu brīvajā braukšanā: savu zīmi (forma, krāsa un zīmējums `src/race-kinds.js`, kluss un puscaurspīdīgs kā pārējie), rakstu gaismas aplī (`drawing()` failā `src/race-rings.js`) un starta vietu kartē un uz ielas (`src/race-spots.js`). Sacīkstes no `src/career.js` vietu dabū pašas, citam režīmam to pieliek klāt. Zīmes attēlu kartē, izvēlnē un uz asfalta parādi lietotājam. Pārbaude: `node tools/testi.mjs race_spots`.
- Ja spēlētājam izmaiņas ir redzamas, atbildē parādi pārbaudītu [spēles attēlu](docs/parbaudes.md#attēli).
