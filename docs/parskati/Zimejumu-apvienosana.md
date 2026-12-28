# Vai ir vērts apvienot zīmējumus (draw call batching)

Melnraksts lēmumam. Versija 0.404, Three.js r180, 2026. gada 27. decembris. Spēlē nekas nav mainīts.

**Secinājums.** Pārrakstīt visu spēli uz `BatchedMesh` nav vērts. Mājām un ielas sīkumiem ar vienu materiālu ieguvums ir mazs un nestabils (0–6 %). Vairāk dod **dažādu materiālu** detaļas vienā zīmējumā: telefonā starp daudzdzīvokļu mājām ne vairāk kā 8–14 % spēles procesora laika, ārpus pilsētas 9–10 %. Tas ir mākonī. Vai to jūt īsts telefons, parādīs `tools/mobilais-tests.mjs`, un lēmums jāpieņem pēc tā. Ja ieguvums apstiprinās, sākt ar auto.

## Cik zīmējumu var apvienot

Vidēji septiņās vietās no `tools/telefona_budzets.mjs`, uz zīmētu kadru, stāvot, bez citiem auto.

| | Telefons, ātra | Telefons, viegla | Dators, pilna |
|---|---:|---:|---:|
| Zīmējumi kadrā | 137 | 144 | 179 |
| Jau apvienoti (koki, stabi, krūmi: `InstancedMesh`) | 31 | 34 | 48 |
| Nevar (caurspīdīgi, līnijas, punkti) | 16 | 16 | 18 |
| **Droši**: tas pats materiāls, cita forma | −31 | −33 | −41 |
| **Maksimums**: tas pats šeideris, cits materiāls | −55 | −57 | −63 |

Maksimumā ietilpst arī drošie. Vienādu formu, ko varētu pārcelt uz `InstancedMesh`, gandrīz vairs nav.

Kur ir maksimums (telefons, viegla):

| Kas | Zīmējumi tagad | Var ietaupīt | Kas jāmaina |
|---|---:|---:|---|
| Paša auto (Golf 3), skats un ēnas | 57 | 26 | materiālu krāsa un spīdums jāpārceļ uz virsotnēm vai tabulu |
| Zemes flīzes | 18 | 17 | visām viens šeideris, katrai savs attēls: vajag tekstūru masīvu |
| Mājas, ielas sīkumi, daudzdzīvokļu mājas | 15 | 10 | materiāls jau kopīgs, tāpēc ieguvums ir mazs |

## Ko tas dod laikā

Katrs kadrs nejauši ir viens no četriem: kā tagad, bez viena materiāla atkārtojumiem, bez viena šeidera atkārtojumiem vai pavisam bez zīmējumiem. Tā visi varianti brauc to pašu ceļu tajā pašā brīdī. Apvienošana te ir bez maksas, tāpēc tie ir **griesti, nevis solījums**. Skaitlis ir procesora laiks kadrā, vidēji bez 10 % īsāko un garāko kadru.

| Brauciens | Zīmējumi: tagad / droši / maksimums | Tagad | Droši | Maksimums | Bez zīmējumiem |
|---|---:|---:|---:|---:|---:|
| Telefons, viegla (2 braucieni) | 140 / 115 / 87 | 6,75 ms | 6,79 ms | 6,12 ms (−9 %) | 4,51 ms |
| Telefons, viegla, 15 citi auto (2 braucieni) | 320 / 252 / 165 | 10,47 ms | 10,34 ms | 9,45 ms (−10 %) | 7,17 ms |
| Telefons, ātra (1 brauciens) | 126 / 107 / 78 | 10,05 ms | 9,70 ms | 9,01 ms (−10 %) | 6,12 ms |
| Dators, pilna (1 brauciens) | 182 / 145 / 122 | 9,92 ms | 10,07 ms | 9,35 ms (−6 %) | 6,90 ms |

Trešais, īsāks telefona brauciens (12 s) deva to pašu: droši +2 %, maksimums −9 %. Šis maršruts ir Līgo trase ārpus pilsētas. Uz Liepājas ielas (`IELA=1`) zīmējumu ir vairāk, un ieguvums ir lielāks:

| Brauciens pa Liepājas ielu | Zīmējumi: tagad / droši / maksimums | Tagad | Droši | Maksimums | Bez zīmējumiem |
|---|---:|---:|---:|---:|---:|
| Telefons, viegla, 1. brauciens | 205 / 148 / 116 | 9,85 ms | 9,26 ms (−6 %) | 8,62 ms (−13 %) | 5,90 ms |
| Telefons, viegla, 2. brauciens (noslogots dators) | 204 / 150 / 116 | 17,58 ms | 17,63 ms | 16,20 ms (−8 %) | 10,51 ms |
| Telefons, viegla, 15 citi auto (redzami 8) | 314 / 238 / 163 | 14,55 ms | 14,23 ms (−2 %) | 12,55 ms (−14 %) | 8,85 ms |
| Dators, pilna | 246 / 180 / 151 | 13,80 ms | 13,43 ms (−3 %) | 12,54 ms (−9 %) | 8,16 ms |

Trases braucienos starp vienādiem braucieniem atšķirība ir līdz 0,6 ms, tāpēc “droši” no “tagad” nav atšķirams. Pat bez neviena zīmējuma paliek ap divām trešdaļām darba: fizika, redzamības atlase, matricas, pilsētas loģika.

**Kāpēc drošā apvienošana dod maz.** Three.js zīmējumus jau sakārto pēc materiāla. Nākamais zīmējums ar to pašu materiālu maksā ap 3 µs, bet vidējais zīmējums spēlē ap 11–16 µs, telefona ātrajā vēl vairāk. Dārga ir materiāla un šeidera maiņa. Liepājas ielā vienā kadrā ir 171 zīmējums, 75 materiāla un 52 šeidera maiņas. Paša auto ir 48 detaļas ar 23 materiāliem un 19 šeideriem.

Pašas metodes cena atsevišķā testā, 60 dažādas formas ar vienu materiālu:

| | Nekustīgas | Kustīgas |
|---|---:|---:|
| Atsevišķi zīmējumi | 122–148 µs | 152–157 µs |
| `BatchedMesh` | 30–37 µs | 47–52 µs |
| `BatchedMesh` bez `WEBGL_multi_draw` (Firefox) | 37–52 µs | 48–52 µs |
| Sapludināta ģeometrija | 5–7 µs | – |

## Kas to jutīs

Pa ierīcēm no `tools/ravieni.mjs --dienas=7` (saņemti dati par 26.–27. decembri, 48,8 h). “Spēles kods” ir daļa no kadra laika, kurā strādā pati spēle. Pēdējā aile ir **aplēse**: spēles koda daļa reiz griesti no abām tabulām (telefonam 9–14 %, datoram 6–9 %). Tā der tikai tad, ja bremzē procesors.

| Ierīce | Tagad | Spēles kods | Kadrs īsāks, labākajā gadījumā |
|---|---|---:|---|
| Vāji Android (Mali-G57, Adreno 619) | zudis 15–18 % laika | 62–64 % | ap 6–9 %, piemēram, 49 → 52–54 FPS |
| iPhone | vairums zaudē 2,5 % laika | 24 % | ap 2–3 %, un 60 FPS griesti jau ir tuvu |
| Dators ar iebūvētu karti (UHD Graphics) | zudis 6,5 % laika | 47 % | ap 3–4 % |
| Dators ar atsevišķu karti (GTX 980) | zudis 2,7 % laika | 68 % | ap 4–6 % |

- Rāvienus tas īpaši nesamazinās. Telefonā 51 % rāvienos zudušā laika ir ārpus spēles koda, “zīmēšana” ir 17,5 %. Datorā attiecīgi 39 % un 11 %, un vēl 16 % ir jauni šeideri. Jauni apvienotie materiāli šeideru skaitu var pat palielināt.
- Videokartes darbs (pikseļi, trijstūri) paliek tas pats.
- Vājā telefonā mazāk darba procesoram var nozīmēt arī mazāku karšanu un baterijas patēriņu. Tas nav mērīts.

## Riski

- **Redzamība un atmiņa.** Sapludinātu ģeometriju zīmē visu vai neko. `src/paging.js` atbrīvo atsevišķas formas, bet kopīgu buferi pa daļām neatbrīvo. Telefonā atmiņas robeža ir 820 MB, tagad smagākajā vietā ir 768 MB.
- **Pašu šeideri.** Vairums zīmējumu lieto savu `onBeforeCompile`. Kur tas rēķina ar `modelMatrix`, `BatchedMesh` dos nepareizu vietu, jo katras detaļas matrica ir tekstūrā.
- **Auto.** Vienu detaļu atsevišķi maina iespiedumi (`src/dents.js`), krāsojums, rūsa, lukturi, `src/plain-car.js`, `src/far-car.js` un salona maska. Apvienojot katrs no tiem jāpārbauda.
- **Pārlūki.** `WEBGL_multi_draw` ir Chrome 86+, Samsung 14+ un Safari 15+. Firefox tā nav (6 % braukšanas laika), tur Three.js zīmē pa vienam, bet joprojām ar vienu materiālu.
- **Kontaktēnas.** `src/look.js` jau tagad `BatchedMesh` apstrādā atsevišķi no pārējām formām. Vai ar to ietaupījums saglabājas, jāpārbauda.

## Ieteicamā secība

1. **Pārbaude uz telefoniem**, gan Android, gan iPhone un iPad: `node tools/mobilais-tests.mjs` uzbūvē lapu, kas pati brauc un parāda rezultātu. Ja ieguvums ir zem 5 % kadra laika, tālāk neiet.
2. **Auto.** Necaurspīdīgās detaļas ar vienu šeideri salikt kopā, krāsu un spīdumu ierakstot virsotnēs. Vispirms citi auto telefonā: `simplify()` tur jau samazina šeideru skaitu, un barā ietaupījums reizinās ar auto skaitu. Mērķis Golf 3 ir 57 → ap 31.
3. **Zeme.** Flīžu attēlus likt tekstūru masīvā, 18 → 1–2. Jāsaglabā sūtīšana pa joslām (`groundSheets`), un masīva vieta jāaizņem uzreiz.
4. **Tālie koki.** Apvienot saderīgās grupas, līdz −12 zīmējumiem datorā (sk. [0.390 auditu](FPS-0.390.md)).
5. Mājas un ielas sīkumus neaiztikt: ieguvums ir mazs un nestabils, bet zustu atlase pa daļām.

Katrs solis ir savs PR ar mērījumu “bija, ir”. Kas nepalīdz, to atceļ.

## Kas nav pārbaudīts

- Īsts telefons un īsta videokarte. Mērīts mākonī uz servera procesora ar izlaistu zīmēšanu. Draivera darbs uz vienu zīmējumu Android telefonā var būt lielāks, tad arī ieguvums būtu lielāks par šiem griestiem.
- “Bez maksas” apvienošana neieskaita jaunu tabulu un matricu sūtīšanu, bet arī neatņem atlasi un kārtošanu detaļām, kuru vairs nebūtu.
- Grupas noteiktas pēc materiāla, šeidera, atribūtiem, zīmēšanas secības un ēnu saņemšanas. Vai attēls tiešām sakristu, rādīs tikai izmēģinājums.

## Kā mēra telefona lapa

- Izlaižot zīmējumus, pazūd arī to pikseļi, un ieguvums izskatās par lielu. Tāpēc salīdzina pārus: kontrolē katrs atkārtojums iet uz videokarti pilnībā, bet ar vienu trijstūri, otrā variantā tā nav. Bilde abos ir vienāda, un starpība ir pašu zīmējumu cena kopā ar draiveri.
- Viens un tas pats 30 m posms, pieci varianti nejaušā secībā, 8 kārtas, vispirms viens pats, tad ar 5 citiem auto. Izšķirtspēja, tālums un kadru solis testa laikā nemainās. Rezultātā ir standartkļūda, un ieguvumu atzīst tikai tad, ja tas ir vismaz divreiz lielāks.
- Ja telefons jau sasniedz ekrāna griestus (iPhone bieži ir pie 60 FPS), vērtē procesora laiku, nevis FPS.
- Lapai ir sava atmiņa. Spēlētāja progresu, serveri un statistiku tā neaiztiek.

## Atkārtot

```sh
export CHROME=/opt/pw-browsers/chromium
export NODRAW=1 APVIENOT=1 SECONDS=20 SPEED=20 LIMIT=280
node tools/fps.mjs telefons
env PLAYERS=15 node tools/fps.mjs telefons
node tools/fps.mjs telefons atrs
node tools/fps.mjs dators
env IELA=1 SPEED=14 node tools/fps.mjs telefons

node tools/mobilais-tests.mjs   # lapa mapē .work/mobilais-tests
```
