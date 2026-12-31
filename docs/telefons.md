# Telefons un 3D skata atjaunošana

[Saistītās tēmas un testi](kopa.md)

## Telefona atmiņa

iOS 17 un iPadOS 17 spēle papildu auto un ainu failus lejupielādē tikai tad, kad tos vajag. Tā fonā nav jāatvēl atmiņa veseliem failiem. Ja pārlūks atsaka sākotnējos WebGL 2 iestatījumus, spēle mēģina vēlreiz bez jaudas pieprasījuma un tad ar pārlūka noklusētajiem iestatījumiem. Pārbaude `?ios17` imitē iPhone pārlūkā Chrome un pārbauda arī gāzes pogu.

Safari aizver lapu, kas aizņem par daudz: skaita JS, audeklus (canvas), attēlus, skaņas un videokartes atmiņu kopā, arī īsus lēcienus. Tāpēc:
- Telefonā `aerial()` failā `src/ground.js` saliek aerofoto no septiņiem attēliem, ko atkodē pa vienam. Grafikā “Viegla” aerofoto ir 0,24 pikseļi metrā un tuvākās zemes flīzes ir 576 × 576 pikseļi. Mazākas ir arī zīmju un veikalu tekstūras.
- Vienreiz uzzīmētu attēlu liek `handOver()` (`src/memory.js`): telefonā un vieglajā līmenī audekls pazūd, tiklīdz tas ir videokartē. Neliec to attēlam, ko vēlāk pārzīmē vai lasa (tablo, izkārtnes darbnīcām).
- Ielādē telefonā būvē tikai pirmo ievada ainu. Otro (`getza-logs`) būvē aiz melna attēla, kad pirmā beigusies (`ONE_BY_ONE` failā `src/story-mode.js`).
- `roadHeight()` augstumus glabā vienā kopīgā sarakstā.
- Pilsētas krāsas telefonā ir uz pusi mazākas (`slimTown()` failā `src/memory.js`), un masīvu, ko videokarte jau saņēmusi, JS pusē izmet. Katras virsotnes atribūtam jāsākas pie 4 baitu robežas, citādi iPhone to pārkopē.
- Telefonā un vieglajā līmenī katru pilsētas daļu pabeidz uzreiz, kad tā uzbūvēta (`stands()` failā `src/world.js`): sapako, saglabā ārpus lapas un tālās formas izmet, pirms nākamajai daļai vajag vietu. Agrāk to darīja beigās visai pilsētai reizē, un vecie un jaunie masīvi bija atmiņā kopā. Tāpēc izmest tālās mājas tikai `warm()` sākumā nelīdzēja.
- Līdz brauciena sākumam atmiņā paliek arī pa vienai tālai formai katram šeiderim un ēnas veidam (`model()` failā `src/paging.js`). Tieši tās aiz ielādes ekrāna uzzīmē `drawParts()` un `prime()`. Ja maini, kuras formas izvēlas tie, maini arī `model()`.
- Ielādes laikā atmiņas vajag vairāk nekā braucot, jo pagaidu masīvi krājas ātrāk, nekā pārlūks tos izmet (“Ātrā” laboratorijā: ap 700 MB braucot, līdz 1,3 GB būvējot). Tāpēc daudzām vienādām kopām pagaidu vietu ņem vienreiz: visas 709 ēku kopas (`meshCell()` failā `src/buildings.js`) būvē vienos un tajos pašos masīvos. Agrāk katrai bija savi, un no 690 MB, ko masīviem iedalīja visa ielāde, ap 240 MB bija tie. Pārējās formas skaitļus krāj ar `numbers()` (`src/number-list.js`): vienādi gabali, ko gatava forma atdod nākamajai. Parasts saraksts augot atstāj aiz sevis vecās kopijas. Ceļu nodilumam un gabaliem ir savi augoši masīvi (`src/road-wear.js`, `src/road-quad.js`). Kaimiņus meklē ar cikliem un attālumu kvadrātiem, nevis `map` un `filter`.
- Datus, ko vajag tikai vienreiz (debesu un reljefa faili, augstumu un uzmērīto koku saraksti), pēc lietošanas iztukšo (`moveOut()` failā `src/map-data.js`). Ja jaunam kodam tos vajag vēlāk, tur nekā vairs nebūs.
- Kokus glabā visus 113 tūkstošus, tāpēc katrs lauks tur maksā. Stumbrs sadursmēm ir `plant()` failā `src/impacts.js`: vietas un augstumi ir vienā masīvā, un pārējo (rādiuss, otrs gals) izrēķina, kad vajag. Ja katram kokam ir savs objekts ar 13 skaitļiem, tas ir 20 MB un miljons sīku objektu, ko pārlūks apskata katrā atmiņas tīrīšanā. Režģu sarakstus (kas atrodas šajā šūnā) papildina ar `put()` failā `src/cell-list.js`: parasts `push()` tukšā sarakstā uzreiz rezervē 17 vietas, bet šūnā vidēji ir 2 vai 3. “Ātrā” braucot JS bija 223 MB, ir 190 MB.
- Kas aizņem JS atmiņu, parāda pārlūka “Heap snapshot”: skaties, cik objektu ir zem viena mainīgā, ne tikai cik MB. Attēlu kešs (`cc/image_memory`, ap 140 MB) tur nav redzams. Tas nav aizslēgts, un pārlūks to var izmest pats.
- Koku vietu skaitu katrai kopai izrēķina `crowds()` (`src/crowds.js`) no īstā blīvuma, nevis no visas kartes koku skaita.

## Atmiņas un zīmējumu robežas

**Telefona robežas.** `node tools/telefona_budzets.mjs` īstajā spēlē ar iPhone izmēru septiņās vietās saskaita atmiņu, videokartes atmiņu, zīmējumus un trijstūrus. Ja kaut kas pārsniedz `LIMITS`, tests mākonī krīt, un PR nesavienojas. Tad ar `--viss` atrodi, kas pieaudzis, un to samazini. Robežu ceļ tikai ar pamatojumu PR aprakstā. Jaunai apkaimei pieliek vietu sarakstam `SPOTS`. Videokartes tam nevajag, `--dators` parāda to pašu datoram.

## Pazudis 3D skats

**Pazudis 3D skats.** iPhone to var atņemt, nepasakot `webglcontextlost`. Tāpēc telefonā `turn()` (`src/game.js`) ik pēc 2 s pats pajautā `isContextLost()` un tad dara to pašu, ko pēc notikuma (`pictureLost()`). Ja skats sastingst, bet pārlūks to nesauc par pazudušu, spēle to nepamana.

Datorā pēc videokartes kļūmes Chrome lapai 3D skatu uz brīdi liedz ("Error creating WebGL context"). Tad `noPicture()` (`src/game.js`) ik pēc 5 s līdz 3 minūtēm pārbauda, vai tas ir atpakaļ (`pictureBack()` failā `src/webgl.js`), un spēli pārlādē. Ja nav, lūdz aizvērt pārlūku. Kad datorā skats pazūd, nākamā spēle to pieskaita rāvienu ziņojumam (grafika, ko darīja, pēc cik minūtēm), un `node tools/ravieni.mjs` to rāda rindā "Spēle nokrita".

Telefonā pilsētas šeiderus sagatavo pa 128 objektiem reizē. Ja pazūd 3D skats vai pārlūks nevar izveidot šeideri, spēle vienreiz pārlādējas ar grafiku “Ātra”. Režīmā “Auto” tā paliek uz nedēļu, manuālo izvēli var mainīt iestatījumos. Ja jau ir “Ātra”, līmenis norādīts adresē vai pārlūks neļauj saglabāt izvēli, atkārtotas pārlādes nav.

iPhone lapai, ko neredz, mēdz atņemt 3D skatu. Tad spēle pēc atgriešanās pārlādējas ar to pašu grafiku un vietu (`pictureLost()` failā `src/game.js`). Lapu, kas paņem par daudz atmiņas, iOS aizver bez kļūdas un atver no jauna. To pamana `phoneDied()` failā `src/device.js` pēc zīmes, kas paliek tikai pēc nokrišanas: nākamreiz ir grafika “Ātra” un ziņa, vai spēle nokrita ielādējoties vai braucot. Rāvienu skaitītājs no versijas pēc 0.680 pasaka arī posmu un grafiku, ar kādu tā nokrita, piemēram, `nokrita, ielādējoties, pilsēta, atra` (`diedAt()`). Posmi ir `sākuma lapa`, `pilsēta` un `šeideri`, tos liek `loadingAt()`. Agrāk tur bija tikai grafika pēc nokrišanas, kas mēdz būt vieglāka. Ja iPhone vai iPad spēle nokrita arī ar automātiski izvēlēto “Ātro”, režīms “Auto” uz diennakti ieslēdz “Vienkāršu”. Spēlētāja izvēlētais līmenis un līmenis adresē ir svarīgāki.

## Vadība un karte

Turot telefonu guļus, pēc mērķa izvēles tā nosaukums uz brīdi parādās virs mazās kartes.

Telefonā spēle pirms pirmā brauciena jautā, kā stūrēt: ar divām pogām, ar ekrānā zīmētu stūri vai sverot telefonu. To var mainīt iestatījumos pie “Stūrēšana”. Ar pirkstu var pārslīdēt no vienas bultiņas uz otru. Noslīdot no abām, stūrēšana atlaižas, un ar otru pirkstu var turpināt turēt gāzi. Sverot spēle katrā palaišanas reizē lūdz parādīt, kā telefonu tur, jo iPhone sensoru atļauj tikai pēc pieskāriena; braucot vidu nostāda ar pogu “Vidus”. Sensors strādā tikai https lapā. Kods ir `src/touch-steer.js`, pārbaude `node tools/testi.mjs touch_steer`.

Skatīt arī [skārienvadību](vadiba.md#telefons), [grafikas līmeņus un HD](grafika.md), [auto detalizāciju](auto-limeni.md) un [apkaimju ielādi](ielade.md#apkaimes-pa-daļām).
