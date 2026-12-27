# Kur Priekulei meklēt vairāk FPS, saglabājot attēlu

Audita pamatā ir versija 0.390 (`09f2948e`), Three.js r180 un 2026. gada 26.–27. decembra apkopotie dati. **Pirmā izvēle ir samazināt darbu, kas WebGL 2 jāveic katrā kadrā.** Pārejot uz WebGPU ar pašreizējiem materiāliem, pazustu daļa efektu. Pārbaudījām divus no tiem atsevišķā pārlūka izmēģinājumā. Spēle un tās grafikas iestatījumi palika nemainīti. Audita laikā iznāca 0.391 ar citu ielādes un šeideru sagatavošanas secību. Atkārtotais statistikas pieprasījums par 0.391 atgrieza HTTP 503. Šīs versijas rezultāti nav ietverti.

## Ko piedzīvoja spēlētāji

No septiņu dienu pieprasījuma saņēmām datus par divām dienām. 1199 ziņojumi aptver 37,6 braukšanas stundas un 9,94 miljonus kadru dažādās spēles versijās. Viens spēlētājs var iesūtīt daudzus ziņojumus. FPS ir kopējais kadru skaits dalīts ar kopējo braukšanas laiku.

| Ierīces | Laiks | FPS | Kadri virs 35 ms | Kadri virs 120 ms | Rāvienos zuda |
|---|---:|---:|---:|---:|---:|
| Datori | 17,0 h | 101,0 | 0,96 % | 3139 | 3,3 % laika |
| Telefoni | 20,6 h | 50,5 | 3,68 % | 6183 | 6,8 % laika |

Telefoni veidoja 72 % no visa rāvienos zaudētā laika. Visā izlasē izcēlās Samsung pārlūks (4,2 h, zaudēti 17,5 % laika). Tajā lielākā daļa zudumu bija ierīcēs ar Adreno 619 un Mali-G57. Kopš 0.384 Samsung izlasē ir tikai 5,7 minūtes. Pārbaudes uz šīm ierīcēm ir vērtīgas, taču pēc šiem datiem nevar nošķirt pārlūka, ierīces un spēles versijas ietekmi.

### Kur zuda laiks

`src/hitch-count.js` atzīmē kadru, ja tā ilgums pārsniedz gan 1,7 vietējās mediānas, gan mediānu plus 8 ms. Tas pieskaita pārsniegumu vienam ticamākajam iemeslam. Tabulā apvienoti iemesli ar vienādu nosaukumu līdz pirmajam komatam, piemēram, visas jaunā šeidera atzīmes.

| Izlase | Braukts | Zīmēšana | Ārpus spēles koda | Jauns šeideris | Fizika |
|---|---:|---:|---:|---:|---:|
| Datori, visas versijas | 1021 min | 12,6 % | 34,2 % | 30,6 % | 0,9 % |
| Telefoni, visas versijas | 1235 min | 16,6 % | 52,7 % | 9,2 % | 2,8 % |
| Datori, no 0.384 | 34,6 min | 27,5 % | 48,5 % | 6,4 % | 1,0 % |
| Telefoni, no 0.384 | 18,8 min | 44,4 % | 21,8 % | 1,0 % | 5,9 % |

Procenti raksturo **tikai rāvienos zaudētā laika sadalījumu**. No tiem nevar izrēķināt FPS ieguvumu. “Ārpus spēles koda” var ietvert videokarti, draiveri vai citas programmas. Arī jauns šeideris garā kadrā vēl nepierāda, ka tas izraisīja aizturi.

Robeža 0.384 izvēlēta, jo šajā versijā samazinājās pretinieku auto zīmējumu skaits telefonā. Telefonos no 0.374 līdz 0.383 zuda 14,3 % laika (19,5 min), kopš 0.384 zuda 4,0 % (18,8 min). Datoros attiecīgi 3,2 % un 5,1 %. Ierīces un braucieni atšķiras. Pašai 0.390 bija tikai viens 134 sekunžu ziņojums.

## Kontrolbrauciens

Vienāds maršruts 20 simulētās sekundes ar 25 m/s, 1201 kadrs, viens brauciens katrā režīmā. Mākoņa Chromium 156 izmantoja SwiftShader. `NODRAW` izlaiž zīmēšanas komandu izpildi, pārējais WebGL darbs paliek. Laiks spēlē rit ar mākslīgiem 60 FPS. Telefona režīms ieslēdz skārienvadību un vieglo grafiku uz tā paša procesora.

| Mērījums | Dators | Telefona režīms |
|---|---:|---:|
| Komandas kadrā | 161 | 125 |
| Aptuveni tūkst. trijstūru kadrā | 776 | 239 |
| Procesora laika mediāna pēc pirmajām 2 s | 16,9 ms | 17,5 ms |
| 95. procentile | 59,4 ms | 58,0 ms |
| 99. procentile | 123,2 ms | 117,3 ms |
| Profila vidējais laiks funkcijā frame | 29,12 ms | 25,05 ms |
| No tā WebGLRenderer.render | 13,66 ms | 12,79 ms |
| No renderēšanas renderBufferDirect | 7,09 ms | 7,32 ms |
| No renderBufferDirect programmas un parametru uzstādīšana | 4,60 ms | 5,02 ms |
| JS atmiņa + masīvi pēc ielādes | 368 + 465 MB | 203 + 288 MB |
| JS atmiņa + masīvi pēc brauciena | 377 + 377 MB | 208 + 249 MB |

Profila funkciju laiki ietver izsauktās funkcijas un pirmās divas sekundes. Tos nevar saskaitīt. Zīmēšanas sagatavošana aizņēma ap 47 % un 51 % no profilētā kadra. Absolūtos laikus ietekmē instrumenti, programmatūras grafika un mākoņa slodze. Piemēram, pats `fps.mjs` katrā kadrā pārbauda apkaimes gatavību un caur `pages.state` izveido pagaidu masīvu. Spēlētājiem šo papildu mērījumu nav. Atmiņā nav ieskaitīta visa pārlūka un videokartes atmiņa.

Datorā vairākos garākajos profila posmos redzams `src/paging.js` ceļš `look → drop → keep → Blob`. Sākot testa braucienu, auto tiek pārcelts uz trasi. Daļa darba ir saistīta ar šo lēcienu. Pēc lēciena skaitītājs konstatēja vēl neatgūtas tuvumā redzamas formas 7 kadros datorā un 1 kadrā telefona režīmā. Lēcienu un parastu braukšanu turpmāk mērīt atsevišķi.

### Citi auto

Tajā pašā telefona maršrutā ar 15 papildu auto komandu skaits pieauga no **125 līdz 218** (+74 %), trijstūru novērtējums no **239 līdz 508 tūkstošiem** (+113 %). Sākumā bija sagatavoti 6 no 15 auto. Kontrolpunktos no 281. līdz 1185. kadram visiem 15 bija aktīva modeļa grupa. Kamera ne vienmēr redz katru auto. Izmēģinājums atdarina citu braucēju parādīšanu, tīklu un serveri tas nenoslogo. Šajā braucienā CPU profilētājs bija izslēgts un vienlaikus notika kartes pārbaude, tāpēc salīdzinām tikai zīmēšanas apjomu.

## Septiņas kartes vietas

Katrā vietā rīks pēc pārcelšanās nogaida 3 sekundes un novēro 30 pārlūka atsvaidzinājumus. Stāvot spēle daļu izlaiž. Piemēram, centrā vieglajā grafikā sanāca 53 komandas uz atsvaidzinājumu un 159 uz faktiski zīmētu kadru. Tabulā skaitītas **komandas / tūkstoši trijstūru uz zīmētu kadru**, noapaļojot. Punkti un līnijas detalizētajā trijstūru skaitā nav iekļauti. Katrā vietā pārbaudīts viens skata virziens.

| Vieta | Telefons, ātra | Telefons, viegla | Dators, pilna |
|---|---:|---:|---:|
| Vaiņode | 135 / 150 | 141 / 156 | 177 / 392 |
| Priekules centrs | 146 / 229 | 159 / 260 | 208 / 722 |
| Liepājas iela | 170 / 300 | 181 / 320 | 216 / 682 |
| Dzirnavu iela | 122 / 139 | 129 / 156 | 155 / 607 |
| Līgo trase | 130 / 172 | 133 / 175 | 163 / 654 |
| Bunka | 116 / 115 | 122 / 121 | 156 / 379 |
| Purmsāti | 139 / 172 | 143 / 182 | 178 / 469 |

- **Spēlētāja VW Golf 3** galvenajā skatā parasti izmantoja 48 komandas un ēnās vēl 9. Priekules centrā datorā tas ir ap 27 % visu komandu, telefona ātrajā režīmā ap 39 %. Skatoties modeļa uzbūvi, no 48 redzamajām detaļām 40 bija necaurspīdīgas un lietoja 19 materiālus. Variantiem vienā grupā ar sakrītošu materiālu, slāni, zīmēšanas secību, ēnu režīmu un atribūtiem gatavu pāru nebija. Vienkārša detaļu sapludināšana te maz ko dos.
- **Koki** Priekules centrā datorā prasīja 39,4 komandas un 253 tūkst. trijstūru, ap 35 % ģeometrijas. Vienā paraugā tālajiem kokiem bija 15 aktīvas grupas ar 2444 kokiem. Ja tās var sadalīt trīs saderīgās grupās, galvenajā skatā varētu ietaupīt līdz 12 komandām. Tas ir eksperimenta mērķis. Trijstūru skaits šādi nesamazinātos.
- **Liepājas ielas mājas** telefona vieglajā grafikā prasīja tikai 8,8 komandas, bet 106 tūkst. trijstūru jeb ap trešdaļu no skata. Arī ātrajā grafikā tās aizņēma ap trešdaļu. Prioritāte ir droši izlaist neredzamu ģeometriju.
- **Līgo trase** datorā atšķiras no centra. Pašas trases objekti (`src/ligo-scene.js`) veidoja ap 280 tūkst. no 654 tūkst. trijstūru. Tur atsevišķi pārbaudīt trases objektu redzamības robežas ārpus kameras skata.
- **Atmiņa.** Telefona vieglajā grafikā lielākā aplēse bija 746 MB, kas iekļaujas projekta 820 MB robežā. Datorā lielākā bija 1633 MB. Šeit rīks pieskaita arī tekstūru un ģeometrijas novērtējumu. Pirms tekstūru formāta maiņas vajag izmērīt reālo pārsūtīšanas laiku un salīdzināt attēlus, īpaši uzrakstus un caurspīdīgās malas.
- **Pielāgotie materiāli.** Telefona ātrajā režīmā 65–77 %, vieglajā režīmā 64–77 % un datora pilnajā grafikā 68–79 % zīmēšanas komandu lietoja `ShaderMaterial` vai savu `onBeforeCompile`. Tas norāda uz WebGPU pārejas apjomu. Nevar secināt, ka visi šie izsaukumi ir lēni.

## Ko optimizēt vispirms

| Secība | Izmēģinājums ar nemainīgu attēlu | Kā noteikt ieguvumu |
|---|---|---|
| 1 | Sākt ar vienādu detaļu zīmēšanu kopā dažādās pozīcijās. Golf 3 katrai riepai atsevišķi zīmē sānu un protektoru (`src/golf3-body.js`). Mērķis šīm daļām ir astoņu komandu vietā divas. Arku izgriezumam `tuckedIn` aprēķinā jāņem vērā katra riteņa matrica. Atsevišķi saglabāt stūrēšanu, disku griešanos, krāsojumu un bojājumus. | Komandas uz auto, laiks `renderBufferDirect` un `setProgram`, kadra 95. procentile starta barā. Vienāds materiāla tips vēl nenozīmē, ka detaļas drīkst apvienot. |
| 2 | `src/trees.js` jau zīmē kokus grupās. Tālajiem kokiem ir kopīga attēlu lapa un vienāda plaknes forma. Izmēģināt sugas un izmēra pārcelšanu uz katra eksemplāra atribūtiem, apvienojot saderīgas tālo koku grupas. Saglabāt caurspīdīguma secību un atsevišķo ziemas zaru slāni. | Mērīt koku komandas, `refill` laiku un uz videokarti sūtītos baitus. Pārbaudīt, vai lielākas grupas nepasliktina atlasi ārpus skata un ēnu kartēs. |
| 3 | Liepājas ielā `src/flats.js` daudzdzīvokļu māju sagatavo kopā. Izmēģināt precīzākas telpiskās robežas un atmest tikai pilnībā aizsegtās sekcijas. Ēnu kamerai veikt neatkarīgu atlasi. | GPU laiks un trijstūri pie mājām. Pārliecināties, ka papildu komandu cena nepārsniedz ietaupījumu. |
| 4 | `src/paging.js` vienā solī var atbrīvot 24 objektus neatkarīgi no izmēra. Izmēģināt arī baitu vai laika ierobežojumu, prioritāti atstājot tuvāko formu atgūšanai. | Garākie kadri, 99. procentile, atmiņas maksimums un trūkstošās formas, īpaši pēc pārcelšanās. Šis labojums galvenokārt var mazināt rāvienus. |
| 5 | Datorā īpaši pārbaudīt auto lukturu un sacīkšu krāsojumu pirmo lietošanu. Pirms jauniem labojumiem atkārtot uz 0.391, kas jau maina pirmās zīmēšanas brīdi. | Jauni šeideri braucot, aiztures pirmajā tikšanās reizē un laiks līdz spēles sākumam. |

Šie ir pārbaudāmi priekšlikumi. Mērījumi nepamato konkrētu FPS solījumu, fizikas pārrakstīšanu Rust vai attēla asuma, ēnu kvalitātes un redzamības samazināšanu. Vienā izmēģinājumā mainīt tikai vienu lietu.

## WebGPU izmēģinājums

Ar `node tools/webgpu-probe.mjs` var uzbūvēt neatkarīgu lapu `.work/webgpu.html`. Atver to pārlūkā ar WebGPU atbalstu. Lapa pārbauda, vai Three.js tiešām izvēlējās WebGPU. Ja izvēlēts WebGL rezerves režīms, tā pasaka, ka pārbaude nav notikusi. Auditā izmantojām Chromium ar SwiftShader Vulkan adapteri. Tas ļauj pārbaudīt API saderību, bet fiziskas videokartes ātrumu šeit izmērīt nevar.

| Pārbaude | Rezultāts | Ietekme |
|---|---|---|
| `src/street-surface.js` funkcija `weathered` uz testa objekta | WebGL 2 izsauca `onBeforeCompile` vienreiz, WebGPU nevienu reizi | Standarta materiāls var parādīties bez virsmas reljefa, krāsas variācijām un atspīduma |
| Ultra+ `src/temporal.js` materiāls `resolve` | `gpu.library.fromMaterial` neatdeva materiālu. Atsevišķā kompilācijas mēģinājumā Three.js paziņoja, ka `ShaderMaterial` nav saderīgs | Jāpārnes vairāku kadru apvienošana |
| Dziļuma un krāsas kopēšana | WebGPU kontekstam nav `blitFramebuffer` | `src/post.js` izmanto WebGL iekšējos kadrbuferus. Vajag atsevišķu risinājumu arī tekstūru sūtīšanai pa joslām un ēnu kartēm |

Koda apjoma novērtējumam `src` JavaScript failos ir 84 piešķīrumi `.onBeforeCompile` (69 faili), 26 tieši `new …ShaderMaterial(` izsaukumi (19 faili) un 38 atsauces uz `.ShaderChunk.` (8 faili). Daļa tikai pārkopē materiālu vai lasa vērtību. Skaitļi neapzīmē unikālus efektus. Kopīgo apgaismojumu un miglu maina arī `src/light.js`, nakti un sniegu ietekmē `src/night.js` un `src/season.js`. Viena zīmētāja nomaiņa nevar saglabāt to pašu attēlu.

Ja turpinām WebGPU izmēģinājumu, pirmais salīdzinājums ir viens īsts ielas posms ar auto, kokiem, ēnām un pēcapstrādi. Pārnest tā materiālus uz Three.js TSL, saglabāt WebGL 2 ceļu un pārbaudīt vienādu attēlu. Pilnu pāreju apsvērt tikai pēc salīdzinājuma uz īstām ierīcēm.

## Kā pārbaudīt labojumus

- Fiksēt kameru, vienādu iekšējo izšķirtspēju, tālumu, ēnu kartes, apgaismojumu, satiksmi un diennakts laiku. Saglabāt kadrus arī naktī, lietū, ziemā un salonā. Pārbaudīt, vai neizzūd ēnas, caurspīdīgi stikli vai objekti pagriezienos.
- Uz vienas ierīces veco un jauno variantu palaist pamīšus vismaz divreiz. Atsevišķi mērīt pirmo un atkārtoto braucienu, arī ar 15 auto. Ja dinamiskā kvalitāte mainījusies, FPS nav tieši salīdzināmi.
- Saglabāt `?zurnals` ierakstu un analizēt ar `node tools/zurnals.mjs <fails>`. Salīdzināt mediānu, 95. un 99. procentili, garos kadrus, atmiņu, procesora laiku un, ja pieejams, GPU taimera rezultātus. 60 FPS prasa 16,67 ms uz kadru, 120 FPS prasa 8,33 ms. Procesors un videokarte var strādāt vienlaikus.
- Ja ar nemainīgu attēlu samazinās komandu skaits, bet kadra laiks nemainās, pārbaudīt GPU laiku pa zīmēšanas posmiem. Komandu skaits viens pats neparāda pikseļu apstrādes cenu. Atsevišķi pārbaudīt Adreno 619, Mali-G57, iPhone un datoru ar integrēto grafiku.

### Mērījumu atkārtošana

No repozitorija saknes pēc `npm ci`. Šajā Linux vidē `CHROME=/usr/bin/chromium`. Citā vidē jānorāda tās Chromium ceļš. Publiskā statistika laika gaitā mainās.

```sh
node tools/ravieni.mjs --dienas=7
node tools/ravieni.mjs --dienas=7 --no=0.384
export CHROME=/usr/bin/chromium
export LIMIT=560 NODRAW=1 WAIT=2 SPEED=25
env PROFILE=1 SECONDS=20 node tools/fps.mjs dators
env PROFILE=1 SECONDS=20 node tools/fps.mjs telefons
env PLAYERS=15 SECONDS=20 node tools/fps.mjs telefons
node tools/telefona_budzets.mjs --zimejumi
env LIMENIS=atrs node tools/telefona_budzets.mjs --zimejumi
node tools/telefona_budzets.mjs --dators --zimejumi
node tools/webgpu-probe.mjs
```
