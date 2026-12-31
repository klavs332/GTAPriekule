# Kopīga spēle, telefons, grafikas līmeņi, serveris

Atver tikai vajadzīgo aprakstu. Labojumus raksti tajā pašā aprakstā.

| Darbs | Kur lasīt |
|---|---|
| <a id="sākuma-lapa"></a><a id="xbox-pārlūkā-edge"></a><a id="pakāpeniska-ielāde"></a><a id="apkaimes-pa-daļām"></a>Sākuma lapa, Xbox, faili, apkaimes | [Ielāde](ielade.md) |
| <a id="telefona-atmiņa"></a>iPhone, atmiņas robežas, pazudis 3D skats | [Telefons](telefons.md) |
| <a id="veiktspējas-žurnāls"></a><a id="rāvienu-skaitītājs"></a>FPS, žurnāls, garie kadri | [Mērījumi un rāvienu skaitītājs](fps.md) |
| <a id="vienmērīgi-kadri"></a>Šeideri, kadra darbi, zīmēšana | [Vienmērīgi kadri](kadri.md) |
| Ierīces, HD, Ultra+, izšķirtspēja | [Grafika](grafika.md) |
| Tuvs, tāls, rupjš vai paša auto | [Auto detalizācija](auto-limeni.md) |
| <a id="spēlēt-kopā-un-no-telefona"></a><a id="vespa-kopīgajā-spēlē"></a><a id="škoda-fabia-kopīgajā-spēlē"></a>Kopīga spēle, istabas, čats, lomas, Vespa, Fabia | [Tīkls](tikls.md) |
| <a id="pārcelšanās-uz-nfspriekulelv"></a>Konti, servera faili, pārcelšanās uz nfspriekule.lv | [Serveris](serveris.md) |

**Faili**
- Istabas `src/net.js` un `src/peers.js`, tāls auto `src/far-car.js`, atvērto istabu saraksts `src/room-list.js`, čats `src/world-chat.js`, kas spēlē `src/live.js` un logs sākumā un pauzē `src/who-drives.js`, serveris `server/server.mjs`
- Grafikas līmeņi `src/device.js`, atsevišķas lietas `src/graphics-parts.js`, izšķirtspēja `src/quality.js`, Ultra `src/fine.js` un `src/post-fine.js`, kadri sekundē `src/fps.js`, ielādes laiks pa posmiem iestatījumos pie FPS slēdža (`src/load-time.js`), veiktspējas žurnāls `src/perf-log.js` un `src/perf-panel.js`, visu spēlētāju rāvienu skaitītājs `src/hitch-count.js`
- Atmiņa `src/memory.js`, šeideri braucot `src/shader-work.js`, ielādes josla `src/loading.js`, failu ielāde `src/loader.js` un `src/stream.js`, sākuma lapa `src/start-page.js`, `src/start.css` un `src/ahead.js`
- Telefona stūrēšana ir [vadiba.md](vadiba.md)

## Pārbaudes

[Kad ko palaist](parbaudes.md) · [FPS mērījumi](fps.md) · [Servera testi](serveris.md) · [Tīkla pārbaude](tikls.md)

**Testi:** `node tools/testi.mjs <vārds>`, vārdi `device`, `quality`, `ultra`, `fps`, `perf_log`, `hitch_count`, `hud_text`, `shader_work`, `plain_car`, `stream`, `ground_painter`, `ground_home`, `start`. Sākuma lapu pārlūkā pārbauda `node tools/smoke_run.mjs "?sakumlapa"`.
