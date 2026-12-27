# Uzdevums Eduarda datoram: visu grafikas līmeņu mērījumi

Iedod šo failu savam Claude Code un saki: "izdari pēc šī faila". Mākonī nav videokartes, tāpēc tur var saskaitīt zīmējumus un trijstūrus, bet ne īsto laiku. Tavs dators dod trūkstošo daļu.

**Mērķis:** izskats paliek tāds pats, bet katrs līmenis maksā mazāk. Tad telefons un portatīvais bez videokartes var turēt augstāku līmeni, un RTX 5060 ar Ryzen 5 5600X uz Ultra+ vairs nav pilnībā noslogoti.

**Ko tavs dators neparāda:** cik FPS būs telefonā vai portatīvā. Tas parāda, kura daļa ir dārgākā un vai labojums to tiešām samazina. Ja datorā ir arī procesorā iebūvēta videokarte, mēri arī ar to (Windows → Displejs → Grafika → Chrome → Enerģijas taupīšana): tā ir tuvākā portatīvajam.

## Kas jau zināms
- Spēlētāju dati (26.-27. decembris): dators ar "Viegla" 37 FPS, telefons ar "Ātra" 49 un "Viegla" 54, dators ar Ultra+ 132. Ātrums visvairāk vajadzīgs vājākajiem.
- Ultra+ Priekules centrā (0.404) ir ap 220 zīmējumu un 650 tūkst. trijstūru tikai kokiem. Kokus grupē visapkārt auto, tāpēc lielākoties zīmē arī tos, kas ir aiz kameras. Attēlu atmiņa ir ap 1,5 GB.
- Klava portatīvajā Edge iet daudz labāk nekā Chrome. Iemesls vēl nav zināms.

**Mākonī jau strādā pie šī, tāpēc tās daļas tikai mēri, nevis labo:** koki (`src/trees.js`, `src/crowds.js`), zeme, zāle un krūmi (`src/ground.js`, `src/grass.js`, `src/hedge.js`, `src/verges.js`, `src/greenery.js`), pēcapstrāde, ēnas un atspulgi (`src/post*.js`, `src/temporal.js`, `src/light.js`, `src/street-mirror.js`, `src/rain.js`, `src/water.js`) un procesora darbs (`src/world.js`, ēkas, citi auto). Pirms labošanas paskaties atvērtos un jau savienotos PR, īpaši melnrakstus [540](https://github.com/klavs332/GTAPriekule/pull/540) (kas ārpus skata vēl jāizlaiž) un [539](https://github.com/klavs332/GTAPriekule/pull/539) (vai vērts apvienot zīmējumus). Kad mākoņa labojumi ir `main`, atkārto 1. soli un salīdzini.

## Sagatavošana
`git fetch origin`, `git switch --no-track -c grafikas-merijumi origin/main`, `npm ci`. Aizver citas spēles un video. Ekrāna kadru ierobežojumu nemaina, jo mērītājs skaita videokartes darbu, nevis FPS. Komandas ir domātas bash (Claude Code to lieto arī Windows). Pieraksti versiju: `git log -1 --format=%h`.

## 1. Kas ko maksā, katrā līmenī
Katrai rindai `season` ir cits līmenis: `poor` (Ātra), `light` (Viegla), `medium` (Vidēja), `full` (Parasta), `ultra`, `ultraplus`.

```bash
mkdir -p .work; for s in poor light medium full ultra ultraplus; do SHOT_NORMAL=1 SHOT_LIMIT=900 node tools/shot.mjs tools/izmaksas.js .work/izmaksas/$s "season=$s&spot=centrs&name=centrs&w=1920&h=1080&frames=20" "spot=liepajas&name=liepajas&w=1920&h=1080&frames=20" "spot=ligo&name=ligo&w=1920&h=1080&frames=20" "spot=vainode&name=vainode&w=1920&h=1080&frames=20" "spot=centrs&mode=1&name=salons&w=1920&h=1080&frames=20" "spot=centrs&hour=23&name=nakts&w=1920&h=1080&frames=20" | tee .work/izmaksas-$s.txt; done
```

Tad smagākajam līmenim lietū, ziemā un lielā bildē:

```bash
mkdir -p .work; for s in rainultraplus winterultraplus; do SHOT_NORMAL=1 SHOT_LIMIT=900 node tools/shot.mjs tools/izmaksas.js .work/izmaksas/$s "season=$s&spot=centrs&name=centrs&w=2560&h=1440&frames=20" "spot=liepajas&name=liepajas&w=2560&h=1440&frames=20" | tee .work/izmaksas-$s.txt; done
```

Pirmajā rindā ir videokartes nosaukums. Ja tur ir SwiftShader, Chrome zīmē ar procesoru un skaitļi neder.

## 2. Īsta braukšana
```bash
node tools/fps.mjs dators ultraplus
```
Tad to pašu ar `ultra`, `pilns`, `videjs`, `viegls` un `atrs`, kā arī `node tools/fps.mjs telefons` un `node tools/fps.mjs telefons videjs`. Bez tam nobrauc 5 minūtes pats: atver spēli ar `?ultraplus&zurnals`, **Iestatījumi → Grafika → Veiktspējas žurnāls**, un failu izlasi ar `node tools/zurnals.mjs <fails>`. Tas pasaka, vai bremzē procesors vai videokarte.

Ātrumu salīdzini arī starp Chrome un Edge: vienāda grafika, viena vieta, katrā viens žurnāls. Pieraksti `GL_RENDERER` rindu no `chrome://gpu` un `edge://gpu`.

## 3. Meklē un labo
1. Katram līmenim uzraksti trīs dārgākās rindas. Sāc ar to, kas ir dārga vairākos līmeņos reizē.
2. Vienā reizē maini vienu lietu, veco un jauno mēri pamīšus vismaz divreiz. Kas nepalīdz, to atceļ.
3. Bildes salīdzini ar `node tools/starpiba.mjs bija.png ir.png starpiba.png` un pats apskati. Vajag Python ar `pillow` un `numpy`.
4. Pārbaudi arī to, ko nekustīga bilde nerāda: vai lapas un malas braucot neņirb, vai, strauji pagriežoties vai skatoties atpakaļ (arī garāžas skatā un salonā), nepazūd koki, zāle un ēnas.
5. Vispirms izlasi `docs/kopa.md` sadaļu "Vienmērīgi kadri" un [FPS-0.390.md](FPS-0.390.md). Auto sapludināšana vienā formā jau ir mēģināta 0.400 un iPhone kļuva lēnāka.

## 4. Kas jāatdod
PR ar labojumiem un aprakstā tabulu "bija, ir" pa līmeņiem (ms, zīmējumi, trijstūri), videokartes un procesora nosaukums. Failus no `.work` neliek repozitorijā. Ja labojumu nav, atsūti Klavam tikai `.work/izmaksas-*.txt`.
