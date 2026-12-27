# Vai nezīmēt to, ko aizsedz mājas (occlusion culling)

Melnraksts lēmumam, versija 0.404, 2026. gada 27. decembris. Spēlē nekas nav mainīts.

**Ieteikums: pilnu occlusion culling pašlaik neieviest.** Aiz mājām paslēptā ir maz: telefonā reāli ap 13 no 134 zīmējumiem, datorā ap 19 no 155. Telefonā tas dotu aptuveni 1 kadru sekundē, datorā ar labu videokarti neko jūtamu. Vairāk liekā ir divās vieglāk labojamās vietās: ārpus ekrāna (galvenokārt koki) un paša auto aizsegtajās detaļās.

## Kas jau ir
- Kas ir aiz kameras malas, to three.js nezīmē. Kas ir aiz miglas, to izslēdz `src/haze.js` un `src/paging.js`.
- Mājas, koki un auto tālumā ir vienkāršāki.
- Zemi zīmē pēc visa cietā. Tāpēc videokarte aiz mājas esošai zemei pikseļus nekrāso jau tagad.
- No vadītāja vietas pilsētu aiz salona nezīmē (`src/cabin-mask.js`).

Trūkst tikai viena: māja 30 m attālumā neizslēdz to, kas ir aiz tās.

## Mērījums
`node tools/aizsegtais.mjs` īstajā spēlē septiņās vietās pagriež auto četros virzienos un videokartei par katru zīmējumu pajautā, vai no tā palika kaut viens punkts. Vidēji vienā skatā, bez ēnu kartēm (telefonā vēl ap 10 zīmējumiem kadrā):

| Zīmējumi galvenajā skatā | Telefons, ātra | Telefons, viegla | Dators, pilna | Ultra, tikai centrs |
|---|---:|---:|---:|---:|
| Visi | 127 | 134 | 155 | 210 |
| Pilsēta un zeme, pilnībā aizsegta | 17 | 20 | 27 | 61 |
| No tā droši atpazīstams pēc priekšmeta kastes | 12 | 13 | 19 | 45 |
| Paša auto detaļas, ko aizsedz tas pats auto | 20 | 20 | 21 | 20 |
| Pilsēta, kas nedod nevienu punktu arī bez aizsega | 24 | 25 | 29 | 34 |
| No tā koki | 14 | 15 | 15 | 17 |

| Tūkst. trijstūru | Telefons, ātra | Telefons, viegla | Dators, pilna | Ultra, tikai centrs |
|---|---:|---:|---:|---:|
| Visi | 162 | 175 | 521 | 1529 |
| Pilsēta un zeme, pilnībā aizsegta | 38 | 44 | 73 | 279 |
| No tā droši atpazīstams pēc kastes | 26 | 30 | 46 | 207 |

- Ultra ir tikai divi skati Priekules centrā, jo bez videokartes tas mērās ļoti lēni. Ar pārējiem stabiņiem tieši nesalīdzināt. Ultra+ nav mērīta.
- Visvairāk aizsegtā ir Priekules centrā, Liepājas ielā un Vaiņodē, vismazāk Līgo trasē, Bunkā un Purmsātos.
- Vairāk nekā pusi no aizsegtajiem trijstūriem telefonā veido zemes flīzes.
- Skaitīti tikai pilnībā aizsegti zīmējumi. Ja no 150 m kvartāla redz vienu skursteni, viss kvartāls skaitās redzams. Sadalot sīkāk, aizsegtā būtu vairāk, bet zīmējumu kopā arī.
- Daļu aizsedz koku lapas. Tās kustas un ir caurspīdīgas, tāpēc par drošu aizsegu neder. Reālais ieguvums ir vēl mazāks nekā tabulā.
- Viens auto, sausa vasara, diena, kamera aiz auto. Salona skats, nakts un citi auto nav mērīti.

## Ieguvums pa ierīcēm
FPS un zudumi ir no īstajiem spēlētājiem 26. un 27. decembrī (48,7 stundas). Ieguvums ir **aplēse, nevis mērījums**: viens zīmējums maksā ap 0,06 ms no 25 ms kadra mākoņa mašīnā ([0.390 audits](FPS-0.390.md)), un to reizina ar spēles koda daļu kadrā.

| Ierīce | Tagad | Kas bremzē | Sagaidāmais ieguvums |
|---|---|---|---|
| Android ar Mali-G57, Adreno 619 | vidēji telefonos ātrajā grafikā 49 FPS | procesors: spēles kods ir 62–64 % kadra | ap 2 % kadra, ap 1 FPS |
| iPhone | 53 FPS | spēles kods ir tikai 24 % | gandrīz nekas: Apple videokarte aizsegtos cietos pikseļus izlaiž pati |
| Dators ar Intel UHD | 37–60 FPS | galvenokārt pikseļi | tuvu nullei, jo aizsegtais pikseļus gandrīz neprasa |
| Dators ar spēļu videokarti | 123–132 FPS | šeideri un darbs ārpus spēles koda | nejūtams |

Rāvienus tas nelabo. Telefonā 51 % un datorā 39 % rāvienos zaudētā laika ir ārpus spēles koda, un jauni šeideri paņem vēl 8 % un 16 %.

Brīdinājums no pašu pieredzes: 0.400 mākonī zīmējumu bija uz pusi mazāk, bet īstā iPhone sacīkstes kļuva lēnākas, un 0.401 to atcēla.

## Pasaules skats un atmosfēra
**Ja izdarīts pareizi, nemainās nekas, arī Ultra.** Rīks katru skatu uzzīmēja divreiz, ar aizsegto un bez tā. Telefona vieglajā grafikā atšķīrās 137 no 17,2 miljoniem punktu, datora pilnajā 145 no 20,6 miljoniem, Ultra 181 no 1,8 miljoniem (0,01 %). Salīdzināts viens nekustīgs kadrs pirms pēcapstrādes. Kustībā tas nav pārbaudīts. Pilsēta nekļūst tukšāka, migla un tālums paliek.

**Ja izdarīts neprecīzi, cieš tieši augstākās grafikas**, jo tajās viss pārējais ir gluds:

| Risks | Kur redzētu | Kā novērst |
|---|---|---|
| Māja parādās kadru vai divus par vēlu | ātrs pagrieziens ap stūri, skats atpakaļ, lēciens | atbildei jābūt gatavai pirms kadra, ar rezervi uz sāniem |
| Pazūd ēna no mājas, kuru pašu neredz | zema saule, īpaši ziemā | ēnu kamerai sava atlase, šo sarakstu neizmanto |
| Caurums atspulgā | ūdens, slapja iela, auto krāsojums Ultra, spoguļi | tikai galvenajai kamerai |
| Pazūd gaisma aiz stūra | nakts, lukturu un logu gaismas | gaismas neslēpj nekad |
| Mirgo malas | Ultra kadru apvienošana (`src/temporal.js`) atceras iepriekšējos kadrus | tas pats, kas pirmajam |
| Pazūd redzamais | priekšmeti, ko pārvieto šeideris, un kopas, kuru kaste nav precīza (Ultra pēc kastes vien izmestu 1 redzamu zīmējumu skatā) | tos nepārbauda, vienmēr zīmē |

Ieguvumu varētu ieguldīt tālākā miglā vai blīvākos kokos, bet 2 % kadra tam nepietiek.

## Ja tomēr darītu: kurš veids
| Veids | Par | Pret |
|---|---|---|
| Jautāt videokartei (WebGL 2 `ANY_SAMPLES_PASSED`) | precīzi | atbilde nāk vismaz kadru vēlāk, tātad māju parādīšanās. Katrs jautājums pats ir zīmējums, bet tieši tie telefonā maksā |
| Rēķināt uz procesora katrā kadrā | nav kavēšanās | tērē procesoru, kura vājajiem telefoniem trūkst |
| **Iepriekš sarēķināt, ko redz no katra ielas posma** | braucot gandrīz par velti, bez kavēšanās | jāpārrēķina pēc kartes izmaiņām, jāizslēdz lēcienos, filmās un ārpus ielām |

Der tikai trešais. Par aizsegu ņem tikai lielas mājas, nekad kokus, žogus un lietas, ko var apgāzt.

## Ko darīt tā vietā
1. **Koki un citi priekšmeti ārpus ekrāna.** Ap 25 zīmējumiem telefonā un 29 datorā nedod nevienu punktu, no tiem 15 ir koki. Jāatrod, kuras kopas un kāpēc, un jāsaliek ciešākas robežas (`src/trees.js`). Izskata risks ir mazs.
2. **Paša auto neredzamās detaļas.** 20 no 48 zīmējumiem aizmugures skatā aizsedz pati virsbūve. Priekšējās detaļas var izlaist, kamēr kamera ir aiz auto, un ieslēgt, tiklīdz tā griežas. Ēnas un atspulgi paliek.
3. Tikai tad, ja īstā telefonā 1. un 2. dod mērāmu ātrumu, izmēģināt iepriekš sarēķināto redzamību vienā vietā, Liepājas ielā.

Pirmie divi kopā skar ap 45 no 134 zīmējumiem telefonā, trīsreiz vairāk nekā droši atpazīstamais aiz mājām. Tā ir augšējā robeža, visu no tā neiegūs.

**Kad turpināt:** ar vienu izmaiņu īstā Adreno 619 vai Mali-G57 telefonā, pamīšus ar veco versiju, vismaz divreiz. Ja kadrs nav vismaz par 3 % īsāks, izmaiņu atceļ.

## Atkārtot
```sh
node tools/aizsegtais.mjs
LIMENIS=atrs node tools/aizsegtais.mjs
node tools/aizsegtais.mjs --dators
LIMENIS=ultra VIETA=Priekules VIRZIENI=2 node tools/aizsegtais.mjs --dators
```
Bez videokartes telefona līmenis prasa ap 3 minūtēm, datora ap 8. Vienu vietu ņem ar `VIETA=Bunka`. Reizē laid ne vairāk kā divus: četri 15 GB mašīnā nesagāja atmiņā.
