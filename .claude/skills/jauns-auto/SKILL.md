---
name: jauns-auto
description: Pilna gaita, kā spēlē ielikt jaunu auto - atrast brīvu 3D modeli, pārveidot to, uztaisīt īstu izskatu, salonu, fiziku un skaņu, piereģistrēt visās vietās, pārbaudīt un aizsūtīt PR. Lieto, kad lietotājs grib jaunu auto, citu auto modeli, vai lai esošs auto izskatās vai skan kā īstais.
---

# Jauns auto

Paraugs ir BMW M4 F82: `tools/m4.mjs`, `src/m4.js`, `src/m4-cabin.js`, `src/spec-m4.js`. Sāc, tos izlasot, un kopē, nevis raksti no jauna. Zemāk `<id>` ir auto īsais vārds (`m4`).

Mērķis: cilvēks auto pazīst uzreiz, no ārpuses, no vadītāja vietas un ar aizvērtām acīm. Auto nav gatavs, kamēr attēlus neesi apskatījis pats.

## 1. Modelis
1. Meklē Sketchfab. Der tikai lejupielādējams ar **CC BY** (ne NC, ne ND, ne "Editorial"), jo repozitorijs ir publisks. Pārbaudi arī aprakstu: "ripped from", spēļu nosaukumi (Forza, NFS, Assetto) nozīmē, ka autoram nav tiesību, tādu neņem.
   ```bash
   curl -s "https://api.sketchfab.com/v3/search?type=models&downloadable=true&license=by&count=24&q=bmw+m4+f82"
   ```
2. Apskati sīktēlus no `thumbnails` un izvēlies pēc formas: pareizā paaudze un versija, īsts salons, atsevišķi stikli, lukturi un riteņi. Daudz trijstūru nav problēma, trūkstošs salons ir.
3. Lejupielāde: `https://api.sketchfab.com/v3/models/<uid>/download` dod īslaicīgu `glb` saiti. Vajag Sketchfab pieslēgumu; ja tā nav, palūdz lietotājam failu. Failu liec `.work/<id>/<id>.glb` (Git to neredz). Pieraksti autoru, nosaukumu un saiti.

## 2. Apskati, kas tajā ir
```bash
node tools/shot.mjs tools/car_look.js .work/skats "model=.work/m4/m4.glb" "model=.work/m4/m4.glb&plain"
```
Katra daļa ir savā krāsā, leģendā ir nosaukums, materiāls, trijstūri un robežas. `only=` rāda tikai dažas daļas, `eye=` un `at=` dod savu skatu. Uzzini: kur ir deguns (+Z vai -Z), mērogs, kurā pusē stūre, kas ir krāsa, stikli, lukturi, riteņi, salons. Neskaidru daļu apskati atsevišķi, neminē.

## 3. Recepte `tools/<id>.mjs`
Eksportē objektu ar `sort(pieces)`, kas katram gabalam pasaka vietu `{part:{group,role},g}`, un pieraksti to `tools/car_model.mjs`. Deguns uz -Z, metri, riteņi uz zemes, garenbāze un izmēri kā rūpnīcā (`scale`, `belt`, `cabin`, `radius`).
- Grupas: `body` redz vienmēr, `cabin` pazūd vadītāja skatā, `wheel` un `still` ir viens ritenis nullpunktā, `dash` ir vadītāja vieta.
- Rīki `tools/car_pieces.mjs`: `thin` retina, `joined` savieno sagrieztu daļu, `share` sadala, `mirrored` spoguļo trūkstošo pusi, `sleek` izlīdzina krāsas atspīdumus.
- Vadītāja vietu izlaid caur `seenByDriver` (`tools/car_seen.mjs`): tas izmet neredzamo un apgriež loksnes, kas skatās uz ārpusi. Bez tā trūkst griestu un statņu.
- Numurus, emblēmas un ekrānus no modeļa izmet, tos zīmē spēle.

```bash
node tools/car_model.mjs .work/m4/m4.glb m4
node tools/car_ao.mjs m4
```
Otro (ap 2 minūtēm) palaid pēc **katra** pirmā, citādi virsotņu skaits nesakrīt un auto neielādējas. Kamēr meklē formu, `data/cars/<id>.ao.bin` var aizpildīt ar 255 (viens baits uz virsotni).

Robežas (tās pārbauda `tools/test.mjs`): ārpuse kopā ar riteņiem zem 140 000 trijstūru, salons un vadītāja vieta kopā zem 50 000, tālais modelis ap 30 000. Ja par daudz, samazini `ease` pirmo skaitli tur, kur to neredz. Ja tālajā modelī sietu vai melnās detaļas tā nevar samazināt, dod `ease` piekto skaitli (kā `tools/g63.mjs`): tas sapludina tuvus stūrus.

**Atspīdumi.** `node tools/shot.mjs tools/car_look.js .work/skats "zebra=m4"` rāda svītras krāsā. Tām pāri panelim jāiet gludi. Ja tās lūst, gabalu laid caur `sleek`.

## 4. Izskats `src/<id>.js`
`carPanels('<id>',...)` no `src/imported.js` pakar daļas, un tu iedod materiālus. Skaties īstā auto foto un salīdzini pa vienam: rūpnīcas krāsas tonis, jumts, disku krāsa un raksts, suportu krāsa, dienas gaismu forma, aizmugures lukturu zīmējums nakts laikā, izpūtēja gali, emblēmas, numura vieta. Tieši šie sīkumi auto padara par īsto.
- Divkrāsu diskiem izmanto virsotņu krāsas (`userData.cast`), oglekļa šķiedrai ēnotāju, kā M4.
- Tālajam modelim (`remote`) tie paši materiāli, bet bez salona un riepu sīkumiem.

### Lukturi un spārni
- Lukturu vietas izmēri ar `node tools/shot.mjs tools/lamp_places.js .work/lukturi "car=<id>&name=<id>"` un ieraksti `src/lamp-places.js`. Bez tā naktī gaisma ir gaisā blakus lukturim, un tests krīt.
- Atrodi tās pašas paaudzes, virsbūves un lukturu versijas foto no priekšas, aizmugures un ieslīpi. Pārbaudi, vai sakrīt arī bufera versija. Piemēram, B6 Avant aizmuguri salīdzini ar Avant, priekšējo ksenonu ar rūpnīcas ksenonu.
- Spēlē pieskaņo kameras augstumu un leņķi foto. Vispirms salīdzini luktura siluetu pret resti, pārsega šuvi, spārnu un buferi. Izmēri, cik lielu daļu no auto platuma aizņem lukturis un kur sākas tā stūri. Tad saliec lēcu, reflektoru, pagriezienu un tumšo apdari. Aizmugurē pārbaudi arī segmentu robežas un to, kā tie apliecas ap sānu.
- Ja virsbūvi veido ar `shell`, atverei, rāmim un stiklam izmanto vienu kontūru. Stiklu ap stūri veido kā virsbūvei piegulošu režģi (`lampKit.cover` failā `src/audi-s4.js`, priekšā `rear:false`). Ja virs luktura lūst atspīdums, pārbaudi virsmas normāles, noapaļojumu un sānu līnijas sākumu. Mainīgu `fillet(z)` izlīdzini pakāpeniski, kā `src/audi-a4.js`. Izmērus piemeklē katram auto pēc foto.

## 5. Salons `src/<id>-cabin.js`
`cluster` (mērinstrumenti), `windscreen`, `mirrorGlass`, `wholePicture`, `connectMirrors` ir `src/e90-cabin.js`. Iedod skalu un sarkano zonu kā īstajā. Ekrānu un klimata pulti liec tieši virs modeļa virsmas, vietu izmēri ar staru, neminē. Vadītāja acs ir ap x = -0,37.

## 6. Fizika `src/spec-<id>.js`
Paņem tuvākā auto failu ar `...`. No publicētiem datiem: griezes momenta līkne, pārnesumi, masa, garenbāze, riepas, Cd un laukums. Aplēses komentārā nosauc par aplēsēm. **0-100 un maksimālo ātrumu nekad neieraksta**, tie sanāk paši. Ja nesanāk kā īstajam, meklē kļūdu saķerē, pretestībā vai līknē.
```bash
node tools/drive_check.mjs
node tools/drive_check.mjs handling
```

## 7. Skaņa (`sound` tajā pašā failā)
Skaņu sintezē spēle, ierakstus neņem. Sāc no radniecīga motora un maini to, kas auto dara atpazīstamu:
- `uneven.force` un `time`: cilindru secība. M4 divas turbīnas pa trim cilindriem dod katru otro sitienu vājāku, no tā ir rūciens.
- `formants` un `pipe`: izpūtēja balss. `rasp`, `pulse.fall`: cik sauss un metālisks. `turbo`, `valve`: svilpe un vārsts.
- `even` benzīnam turi zemu (M4 0,06), citādi augstos apgriezienos motors apklust.
- `straight` ir taisnais izpūtējs.
- Auto ar turbīnu (arī darbnīcas) ieraksti `LEAD` failā `src/turbo-balance.js` un palaid `node tools/turbo_balance.mjs raksti`, citādi svilpe nav pieskaņota motoram.
```bash
node tools/sound_check.mjs quick
```
Taisnajam izpūtējam jābūt par 3,5 līdz 11 dB skaļākam, basam vairāk par +4 dB, pīķim zem 0,97. Salīdzini līmeni ar radniecīgu auto. Bez `quick` tas uztaisa arī WAV failus, tos iedod lietotājam noklausīties: pats tu dzirdi tikai skaitļus.

## 8. Piereģistrē visur
Pārbaude, vai nekas nav aizmirsts: `grep -rln "e90" src server tools` un `grep -rln "\b<id>\b" src server tools` jārāda tās pašas vietas (izņemot adreses, kur e90 ir mājas numurs vai krāsa).
- `src/imported.js` (failu importi), `src/cars.js` (garāža, `whole`), `src/specs.js`
  - Būvētājs ir `function*`: pēc katras daļas (panelis, ritenis, lukturi) liec `yield`, un citu būvētāju sauc ar `yield*`. Cita spēlētāja auto spēle taisa pa vienai daļai, tāpēc viena daļa nedrīkst būt ilgāka par 4 ms datorā.
- `src/lots.js` (placis un cena), `src/tuning.js` (degvielas tvertne)
- `src/beam-light.js`, `src/broken-glass.js`, `src/bumpers.js`, `src/smoke.js`, `src/police.js`; benzīnam arī `src/flames.js`
- `src/kits.js` un `looks` failā `src/bodykits.js`: vismaz viens buferu komplekts krāsotavai, ja īstajam auto tāds bija
- `server/server.mjs` (`KINDS`): bez tā draugi auto neredz
- `src/index.html`: modeļa autors un licence. Obligāti, to prasa CC BY
- saraksti `kinds` failos `tools/balance.mjs` un `tools/drift_par.mjs`

Pēc fizikas pabeigšanas pretinieku balanss un drifta normas. Ar auto vārdu tie tikai izdrukā rindu (1 līdz 2 minūtes), to pieliek klāt `src/balance.js` un `src/drift-par.js`:
```bash
node tools/balance.mjs m4
node tools/drift_par.mjs m4
```

## 9. Testi un apraksti
- `tools/test.mjs`: garāžas secība, auto saraksti, izmēru tests (kopē "M4 has the factory size"), rūpnīcas skaitļi (`goal`)
- `tools/career_test.mjs` (placis, degviela, jaudas uzlabojumi), `tools/career_sound_test.mjs`, `tools/backfire_test.mjs`, `tools/field_test.mjs`, `tools/police_test.mjs`, `tools/smoke.mjs`
- Katram auto vienmēr ir trīs detalizācijas līmeņi: tuvs, tāls un pavisam rupjš. Tālos `src/far-car.js` izveido pats, bet tikai tad, ja materiāliem ir pareizie `name`: `paint`, `glass`, `tail`, `lamp`, `blinker`. Palaid `node tools/far_car_test.mjs` un, ja auto to neiztur, labo modeli vai materiālus, nevis testu.
- Robežu testā maini tikai tad, ja īstais auto tiešām ir ārpus tās, un pieraksti kāpēc.
- `docs/auto.md` (rindkopa ar autoru un datiem), `docs/karjera.md` (placis un cena)

## 10. Apskati un sūti
```bash
SHOT_NORMAL=1 node tools/shot.mjs tools/studio.js .work/auto "car=m4&angle=37&name=prieksa" "car=m4&angle=215&brake=1&dark&name=nakts" "car=m4&kind=remote&name=talais" "car=m4&cockpit&w=1800&h=1100&rpm=3000&speed=22&name=salons"
```
Meklē: caurumus salonā, virsbūves krāsu caur paneli, lūstošus atspīdumus, mirgojošas virsmas vienu virs otras, riteņus ārpus arkām, atsevišķus trijstūrus. Salabo un skaties vēlreiz.

Lukturu pārbaudei saglabā vienādus kadrus pirms un pēc labojuma. Apskati abus galus taisni, tad tuvplānā no abiem sāniem, no augšas un gandrīz profilā. Skatoties pāri restei, tālākā luktura stiklam un blīvei jāpieguļ spārnam. Pārbaudi, vai pārsega šuve turpinās līdz lukturim un uz spārna pēkšņi nesākas asa kante. Salīdzini visus buferu komplektus vienā leņķī, dienā ar izslēgtām gaismām un tumsā ar ieslēgtām gaismām un bremzēm. Pārbaudi arī `remote` modeli.

Tālāk kā `CLAUDE.md`: zars, PR ar `## Kas jauns`, zaļi testi, izlaišana. Lietotājam parādi attēlus un pasaki izmērītos skaitļus (0-100, maksimālais ātrums, bremzēšana) blakus rūpnīcas skaitļiem un to, ko nevarēji pārbaudīt: FPS bez videokartes un skaņu ar ausīm.
