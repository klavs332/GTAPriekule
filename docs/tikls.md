# Kopīga spēle un čats

[Saistītās tēmas un testi](kopa.md)

Tīkla vienmērīgumu pārbauda ar `node tools/testi.mjs net_test`. Skatīt arī [auto detalizāciju](auto-limeni.md) un [serveri](serveris.md).

## Kopīgā Priekule un kustība

Kad spēle atvērta no servera, katrs, kas nav istabā, uzreiz ir kopīgajā Priekulē (`roam()` failā `src/net.js`, `townOf()` failā `server/server.mjs`). Vasarai un ziemai ir sava, vienā ir līdz 16 spēlētājiem, un, kad tā pilna, atveras nākamā. Karjera, satiksme un misijas tur iet kā vienatnē (`net.room` ir tukšs, `net.town` patiess). Sacīkstēs, ainās un garāžās citus nerāda, kopīgajās sacīkstēs ([sacikstes.md](sacikstes.md)) redz tikai to dalībniekus. Zīmē tikai tuvākos līdz 290 m: datorā 15, telefonā 6, ātrajā grafikā 3 (`nearby()`), mazajā kartē visus. Ja serveris neatbild, spēle turpinās bez paziņojuma. Iestatījumos “Braukt vienam” to izslēdz.

Citu auto kustību rēķina `trail()` failā `src/net.js`. Pozīciju sūta katrs uzreiz pēc sava kadra, serveris to pārsūta 15 reizes sekundē un pieliek, cik milisekundes tā ir veca, tāpēc tīkla raustīšanās auto neraustīs. Auto rāda ar nelielu aizturi, kas katram spēlētājam pielāgojas tīklam (100-450 ms): labā tīklā ap 120 ms, sliktā vairāk. Starp pozīcijām auto iet pa līkni, nevis taisni. Visus auto rāda tajā brīdī, kuram pieder bilde (`net.picture(now)` kadra sākumā, laiks no `requestAnimationFrame`), tāpat kā paša auto. `performance.now()` kadra vidū katrreiz ir dažas milisekundes citā vietā, un tad cits auto blakus trīc. Kam savienojums iestrēdzis, tam vecās pozīcijas nekrāj, bet izlaiž.

Brīvajā braukšanā gan pilsētā, gan istabās spēlētāju auto brauc cits citam cauri, tie nesaduras. Sadursmes starp spēlētājiem ir tikai kopīgajās sacīkstēs, kur tās paredz trase (`solid`, [sacikstes.md](sacikstes.md)).

## Spēlētāji un istabas

Vārds virs auto ir maza tumša plāksnīte HUD stilā ar bultiņu (`label()` failā `src/peers.js`). Tās augstums ir ekrāna pikseļos (`PLATE`): datorā 25, telefonā 19. Tālāk par 55 m no kameras (telefonā 40 m) paliek tikai bultiņa, un no 125 m (telefonā 85 m) tā izgaist. Citam spēlētājam bultiņa ir zila, pretiniekam balta, un karjeras pretinieka vārds ir bez “no Pāvilostas”.

Bultiņas un kartes punkta krāsā, bet datorā tuvāk par 30 m arī vārdos redz, ar ko spēlētājs aizņemts: “Misijā”, “Sacīkstēs”, “Bēg no policijas” vai “Skatās ainu” (`DOING` failā `src/net.js`). To rāda arī istabās. Spēlētāju var izaicināt uz dragu ([sacikstes.md](sacikstes.md)).

Savai kompānijai ir istabas. Spied **L** un ieraksti vārdu. Sarakstā “Atvērtās istabas” redz nosaukumu, spēlētāju skaitu, gadalaiku un saimnieku, un ar “Iebraukt” tajā tiek uzreiz. Savai istabai var dot nosaukumu (līdz 24 zīmēm) un izvēlēties, vai tā ir sarakstā. Istabā, kuras sarakstā nav, tiek tikai ar saiti vai kodu. Sarakstu dod `/api/istabas`, tukšas istabas tur nerāda. Vienā istabā ir līdz 16 spēlētājiem. Citu auto redzami ar vārdu virs jumta un zilu punktu mazajā kartē. Gadalaiks istabā ir kopīgs, un to maina istabas saimnieks. No faila atvērta spēle strādā kā līdz šim, bez tīkla.

Kas tagad spēlē, arī citās istabās vai vienatnē, redz ar **Tab**. Telefonā pieskaras skaitlim “3 spēlē” pie naudas. Sarakstā ir vārds un auto. Kas vārdu vēl raksta, sarakstā nav. Kods ir `src/live.js` un `presence` failā `server/server.mjs`.

Sākuma lapā un pauzē ir logs ar trim vārdiem un pogu **Spēlēt kopā** (`src/who-drives.js`). Sākuma lapa vārdus lasa no `/api/brauc` un pati netiek ieskaitīta. Pauzē sevi neskaita. Kad neviena cita nav vai serveris neatbild, logs aicina izveidot istabu. Telefonā, kur vēl nav izvēlēta stūrēšana, sākuma lapā loga nav, lai pietiek vietas.

Lielajā kartē spēlētāju vārdus un vietas zīmē atsevišķā slānī ik pēc 100 ms (`live` failā `src/map.js`). Tur rāda visus, no kuriem pienāk pozīcijas, arī ārpus 3D skata. Ielas pārzīmē tikai tad, kad mainās kartes skats.

Citu auto numurzīmi un uzlīmes sūta kā izskata divas pēdējās vērtības (`shownLook` failā `src/game.js`, `cleanLook` failā `server/server.mjs`, `seen()` failā `src/net.js`). Serveris laiž cauri tikai to, ko atļauj arī `src/number-plate.js`: 2 līdz 10 burtus un ciparus ar domuzīmi vai atstarpi starp tiem. Sākuma lapas sarakstā `/api/istabas` numuru nav.

## Braukt līdzi citam spēlētājam

Stāvot līdz 9 m no cita stāvoša spēlētāja, draga kastē blakus “Izaicināt uz dragu” parādās “Iekāpt kā pasažierim” (`#meetRide`, taustiņš **2**, telefonā poga, pultī pogu var iedalīt iestatījumos). Šoferis 20 sekundēs atbild “Ielaist” vai “Nē”. Vienā auto ir līdz 3 pasažieriem, motorollerī neviena. Kods ir `src/passenger.js`, noteikumi `RIDE` un `boarding()` failā `server/server.mjs`.

Kurš pie kā sēž, zina tikai serveris (`c.ride`). Pasažieris savu vietu nesūta, viņa vieta ir šofera vieta, arī čatam “Tuvumā”. Pārējiem viņa auto nav redzams, un pie šofera vārda ir “+1”. Pasažiera lapa šofera auto rāda kā savējo (`borrowed` failā `src/game.js`), tāpēc der visas kameras, un salonā viņš sēž blakus šoferim. Fizika, karjera, degviela un nobraukums viņam tikmēr stāv, un karjeras izvēlnes ir slēgtas.

Izkāpt var jebkurā brīdī, arī sacīkstēs: savs auto parādās uz tuvākā ceļa, un šoferis brauc tālāk. Pasažieris izkāpj arī tad, ja šoferis viņu izlaiž, izmēģina auto, pārsēžas motorollerī, dodas uz citu istabu (Gramzdas ledus) vai pazūd. Iekāpt sacīkšu laikā nevar.

Sacīkstēs, misijās, ainās un policijas pakaļdzīšanās laikā pasažieris paliek auto. Visiem sacīkšu veidiem ir viens ceļš, `src/ride-show.js`: šofera lapa pasažieriem sūta savu ekrānu (`bv`: tabula, atskaite, luksofors, radars, drifts, policija, rezultāts un `w`: cik tālu viņš ir, no tā pasažiera lapa ar `wayOf` pati zīmē ceļa bultas, oranžās sienas līkumos un vārtus. Katru no tiem var izslēgt iestatījumu sadaļā **Spēle**, tas attiecas tikai uz braukšanu līdzi), to auto sarakstu, kurus zina tikai tā (`bk`: pretinieki, datora braucēji, patruļas), un to vietas kopā ar savējo (`o` ziņā `p`, pasažierim `bp`). Serveris to pārbauda un nodod tikai šī auto pasažieriem. Jaunam sacīkšu veidam nekas nav jāpieliek, ja tas lieto `mode.others()` un parasto tabulu. Viena ziņa nedrīkst pārsniegt 1024 baitus.

Karjerā šofera atskaite sākas, kad pasažieriem starts ir ielādēts (`bw`), vēlākais pēc 3 sekundēm (`PATIENCE` failā `src/career-mode.js`). Dragā un kopīgajās sacīkstēs negaida neviens, jo tur pulkstenis ir kopīgs. Kas ielādējas vēlāk, tas pievienojas brauciena vidū.

Pasažieris neko nemaina: ne svaru, ne ātrumu, ne dalībnieku skaitu. Naudu, likmi un rekordus saņem tikai šoferis. Pārbaude: `node tools/server_test.mjs` un `node tools/testi.mjs ride_show_test`.

## Čats un lomas

Discord ikona ir sākuma lapā un pauzē blakus “Saglabātās spēles”, čatā un braucot blakus čata pogai (sacīkstēs tur paslēpta). Atverot saiti, spēle apstājas pauzē. Uzaicinājuma saite ir `INVITE` failā `src/discord.js`. Kamēr tā ir tukša, neviena no tām nerādās.

Pie vārda virs auto, čatā, istabā, lielajā kartē, sarakstā “Kas tagad spēlē” un trašu līderu tabulās var būt zīme. Tā dod tikai STAFF čatu, un to nevar nopelnīt.

| Zīme | Krāsa | Kam | Saraksts failā `server/server.mjs` |
|---|---|---|---|
| DEV | zelta | spēles izstrādātājiem | `developers` |
| CM | zaļa | kopienas vadītājiem | `managers` |

Sarakstā ir spēles konta atslēga: mazajiem burtiem rakstīta e-pasta SHA-256 (`digest`). Pašu e-pastu repozitorijā neraksta. Vienam kontam ir viena zīme, un, ja tas ir abos sarakstos, paliek DEV. Zīmi piešķir tikai serveris pēc spēles konta pārbaudes. Katrs savienojums izmanto savu vienreizēju apliecinājumu, kas der 30 sekundes. Trašu līderu tabulās serveris pie spēlētāja glabā konta atslēgu (`zimes` failā `trases.json`) un zīmi katrreiz nolasa no saraksta. Spēlētāji saņem tikai zīmes pazīmi (`true` ir DEV, `'cm'` ir CM), un izskats ir `src/name-badge.js`.

**Balss čats** (`src/world-voice.js`) ir kopīgs visam serverim. Atver čatu ar Enter vai pie naudas. **Klausīties** ļauj dzirdēt citus bez mikrofona. **Runāt** pieslēdz arī mikrofonu. Braucot to izslēdz ar sarkano pogu. Paslēpjot cilni vai zaudējot savienojumu, balss čats atvienojas. Serveris pārsūta 32 ms skaņas fragmentus tikai pieslēgtajiem klausītājiem un tos neglabā.

Čats “Visiem” ir viens visam serverim: raksta un lasa visi, kam spēle vaļā, arī citās istabās un vienatnē. Atver ar **Enter** vai pogu pie naudas. Jauna ziņa 9 sekundes redzama virs mazās kartes, un to var izslēgt čata logā. Viena lapa var sūtīt 5 ziņas 10 sekundēs, ziņā ir līdz 160 zīmēm. Serveris atceras pēdējās 40 ziņas stundu, tikai atmiņā, tāpēc pēc izlaišanas čats sākas tukšs. Kods ir `src/world-chat.js` un `CHAT` failā `server/server.mjs`.

**Tuvumā** ir otra izvēle čata logā. Tādu ziņu saņem tikai tie, kas tajā pašā istabā vai kopīgajā Priekulē ir līdz 50 m no rakstītāja (`CHAT.near`) sūtīšanas brīdī. Attālumu rēķina serveris, un tālākiem ziņu nemaz nesūta. Sarakstā tai ir zila zīme “Tuvumā”. Tā iet pa auto savienojumu (`near()` failā `src/net.js`), tāpēc ar “Braukt vienam” nestrādā. Vēsturē serveris to neglabā, un biežuma ierobežojums ir tāds pats. Ja tuvumā neviena nav, rakstītājs saņem paziņojumu. Balss čats joprojām ir kopīgs visiem.

**STAFF** ir trešā izvēle, tikai spēlētājiem ar DEV vai CM zīmi, lai kur viņi būtu. Pārējiem pogas nav. Tiesības nosaka zīme, ko serveris piešķīris čata savienojumam, un ziņu citiem nemaz nesūta (`cs` failā `server/server.mjs`). Vēsturē to neglabā. Tā ir violeta zīme “STAFF”.

## Vespa kopīgajā spēlē

Serveris pārbauda konta sesiju un to, vai konta atslēga ir sarakstā `scooterRiders`. Pirms braukšanas izvēles to pārbauda arī viena spēlētāja režīmā. Istabā tiesības piesaista savienojumam ar vienreizēju biļeti, pārbauda, mainot transportlīdzekli, un brauciena laikā. Pārējie redz braucēju un motorolleri. Piekļuve nav atkarīga no vārda, zīmes vai saglabātā progresa. Konta e-pasta piederību spēle nepārbauda.

Vespa 70cc pārbauda tāpat, tikai ar sarakstu `racers`. Paceltu priekšējo riteni pārējiem nodod pozas karoga bits 64, kas citiem auto nozīmē atvērto gaisa filtru.

## Škoda Fabia kopīgajā spēlē

Ar Fabia istabā var pievienoties arī viesi un brauciena laikā var pārslēgties uz to. Serverī `canDrive` to atļauj brīvajai braukšanai. Sacīkšu un līderu tabulas auto sarakstā `KINDS` tā neietilpst.
