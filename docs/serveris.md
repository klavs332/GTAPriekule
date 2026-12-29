# Serveris, konti un adreses maiņa

[Saistītās tēmas un testi](kopa.md)

Servera testi ar Node 22 — `npm run test:server`. Pirms sūtīšanas izpildi [servera pārbaudes](parbaudes.md).

## Servera palaišana un faili

Serveris ir `server/server.mjs`, uzstādīšana aprakstīta failā [server/UZSTADISANA.md](../server/UZSTADISANA.md). Datorā to palaiž ar `node server/server.mjs` un atver `http://localhost:8080`. Pārbaudes: `node tools/server_test.mjs` un `node tools/two_players.mjs .work/two` (ar `season` beigās pārbauda gadalaika maiņu, ar `many` divpadsmit spēlētājus un misijas telefonā). Failus serverim savāc `node tools/pack.mjs`.

Izlaidējs pārkopē četrus noteiktus failus. Sadalītajai spēlei pilnas lapas Brotli kopija nav vajadzīga, jo serveris saspiež katru daļu atsevišķi. Tāpēc `tools/pack.mjs` failā `Priekule.html.br` glabā mūzikas arhīvu ar galveni `RADIO1` un katra MP3 atrašanās vietu ieraksta izlaiduma `server.mjs`. Serveris nolasa tikai pieprasīto baitu intervālu. Šo failu nedrīkst pasniegt pārlūkam kā saspiestu HTML lapu.

Saspiestos `/d/` failus serveris glabā mapē `/var/lib/priekule/faili` (`shelf()` failā `server/server.mjs`), nevis atmiņā. Tāpēc pēc izlaišanas saspiež tikai mainīto, un lapa, kas atvērta pirms izlaišanas, savas versijas failus saņem vēl 3 dienas (`KEPT`). Saspiež atsevišķs process, un pašu lapu (ap 90 MB) serveris atmiņā nepatur: servisam ir `MemoryMax`, un, to pārsniedzot, sistēma serveri nogalina. Ja lejupielāde pārtrūkst, `src/stream.js` mēģina ap 20 s, tad `loadFailure()` (`src/loader.js`) sagaida serveri un vienreiz pārlādē lapu. `/health` laukā `serveris` rāda, cik sekundes tas darbojas (`darbojas`), atmiņu MB (`atmina`) un pēdējās minūtes procesora daļu procentos (`cpu`) un ilgāko aizturi ms (`aizture`).

## Konti

Konti ir `accounts` failā `server/server.mjs`: katram savs fails mapē `/var/lib/priekule/konti`, tajā ir tikai e-pasta un paroles nospiedums (scrypt), pats progress un līdz 10 ierīču atslēgu nospiedumi. Bez mapes `STATE_DIRECTORY` konti ir izslēgti, to rāda `konti` adresē `/health`. Pārbaude `node tools/testi.mjs account`, spēles puse ir [karjera.md](karjera.md).

## Pārcelšanās uz nfspriekule.lv

Pārlūks progresu glabā katrai adresei atsevišķi, tāpēc parasts redirect viesiem to pazaudētu. Ar `PARCELTS=1` serveris vecajā adresē `priekule.autobums.lv` spēles vietā dod mazu lapu (`movePage` failā `server/server.mjs`). Tā paņem visu no pārlūka krātuves un aizsūta aiz saites `#`, ko serveris neredz. `src/move-in.js` jaunajā adresē to ieraksta, pirms kaut kas cits lasa krātuvi. Jau iesāktu karjeru vai kontu nepārraksta, un vecajā adresē nekas netiek dzēsts.

- Pirmoreiz pārlūkā atverot veco saiti, 6,4 sekundēs tumši zilajam BMW E46 Priekules aplī nomaina priekšējo numurzīmi. Uz vecās ir priekule.autobums.lv, uz jaunās nfspriekule.lv. Ja pārlūks aizliedz skaņu, video sākas klusi un skaņu var ieslēgt ar pogu. Pāriet uzreiz var ar **Izlaist**, klikšķi uz jaunās adreses vai **Esc**. Ja kustība ir samazināta vai video nevar atskaņot, adresi rāda nekustīgi 2,2 s. Ja ielāde iestrēgst, pāreja notiek pēc 9 s.
- Video ar skaņu ir `server/numurzimes.mp4` (1920 × 1080, 25 kadri sekundē). Tajā izmantots [spēles E46 sedans ar M buferi](auto.md#auto-un-ziema) un [spēles karte](avoti.md#datu-avoti-un-licences). `tools/pack.mjs` to pievieno servera multivides faila beigās. Video nav radio sarakstā, un spēles lapa to neielādē.
- Kas pirmo reizi atver uzreiz jauno adresi, vienreiz aiziet uz veco un atpakaļ (`/parcelt`). Ja vecā neatbild 3 s, spēle turpina bez tās.
- Pirms animācijas sākuma vecā adrese saglabā atzīmi `priekule-adrese-video`. Pārlādējot, atkārtoti atverot saiti vai tad, ja atzīmi nevar saglabāt, pāriet uzreiz. Atverot jauno adresi, arī progresa pārcelšana (`/parcelt`) notiek bez animācijas un atzīmes.
- Vecā sākuma ekrāna ikona uzreiz atver spēli vecajā adresē (`?ikona=1`) ar savu progresu. Instalēta spēle jaunajā adresē uz veco arī neiet. iPhone katrai ikonai ir sava krātuve, tāpēc pirms jaunas ikonas pievienošanas saglabā progresu kontā.
- Firefox saitē ņem līdz 1 MB. Ja ir vairāk, garākie spoki paliek vecajā adresē.
- Ieslēdz `sudo sh server/domens.sh`, atceļ `sudo sh server/domens.sh atpakal`. Veco domēnu un tā sertifikātu patur.
- Pārbaude: `node tools/testi.mjs move`.
