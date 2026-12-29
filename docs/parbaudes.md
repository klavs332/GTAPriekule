# Pārbaudes pirms sūtīšanas

Visus testus palaiž vienreiz mākonī pie PR. Datorā pilno komplektu nepalaiž. Pēc savienošanas un izlaižot testus neatkārto.

## Cik pārbaudīt
Pirms sūtīšanas vienreiz izpildi savam darbam paredzētās pārbaudes. Ja piemērotas vairākas rindas, kopīgo daļu neatkārto.

| Ja maini | Pirms sūtīšanas |
|---|---|
| tikai dokumentus | spēles testus nevajag. AI norādēm veic [pārbaudi bez vēstures](bez-vestures.md) |
| tekstu, cenas, krāsas, datus | spēles testus nevajag. Redzamām izmaiņām parādi [attēlu](#attēli) |
| izskatu, izvēlni | viena bilde "ir", bilde "bija" tikai tad, ja citādi atšķirību nesaprot |
| fiziku, vadību | `node tools/drive_check.mjs` un `node tools/drive_check.mjs handling` |
| ātrdarbību | `node tools/fps.mjs` un `node tools/fps.mjs telefons` pamīšus ar veco versiju (ap 56 FPS ir pilns ātrums). Skaties [mērījumu nosacījumus](fps.md) |
| saglabāto progresu, kontus, naudu, serveri | pilna pārbaude: savs tests un mēģinājums pārlūkā. Te kļūda spēlētājiem maksā progresu |

- Jaunu testu raksti tikai tad, ja kļūda sabojātu progresu, serveri vai fiziku vai ja tā pati kļūda jau ir atgriezusies.
- Ja pārbaude pati nestrādā (nav pārlūka, bibliotēkas vai videokartes), nemeklē apkārtceļus ilgāk par 5 minūtēm. Sūti un pasaki, kas nav pārbaudīts. Progresam, kontiem, naudai un serverim šis neder.
- `tools/server_test.mjs` vajag Node 22 (iebūvēts WebSocket), ar Node 20 daļa testu krīt.
- Pārējos pārlūka testus datorā nelaiž: tie visām sesijām iet pa vienam rindā. Izņēmums ir kritiena meklēšana, kam vajag videokarti, un tad tikai vienu testu (`node tools/build.mjs`, `node tools/smoke.mjs`, `node tools/smoke_run.mjs "#karjera"`).

## Attēli

- Ja mainās kas redzams (auto, pilsēta, izvēlne, teksts, efekts), atbildē parādi vienu bildi ar izmaiņu pašā sarunā, lai lietotājs to redz uzreiz un neatver spēli. "Bija" un "ir" no tās pašas vietas rādi tikai tad, ja citādi atšķirību nesaprot; izvēlnēm izvēlies telefona izmēru. Bildi taisi no uzbūvētās spēles (`node tools/build.mjs`, pēc tam atcel tikai savas būves izmaiņas), pats to vispirms apskati un repozitorijā neliec. Ja bildi nevar uztaisīt, pasaki, kāpēc.
- Renderi ir dārgākais: decembrī šajā serverī tie kopā ar bilžu apskati aizņēma ap trešdaļu no sesiju laika. Vispirms pabeidz visu labojumu, tad renderē. Parastam labojumam pietiek ar vienu palaišanu un vēl vienu, ja bildē bija kļūda. Jaunam auto vai pilsētai renderē pēc katra posma, nevis pēc katra labojuma.
- Visus vajadzīgos skatus uztaisi vienā palaišanā un saliec vienā bildē. Apskati to vienu reizi. Ko var pārbaudīt ar skaitli (izmērs, vieta, krāsa), to pārbaudi ar skaitli, nevis bildi.
- `tools/shot.mjs` bez videokartes pirmajam skatam vajag 45-98 s, jo tas uzbūvē visu pilsētu, bet nākamajam tajā pašā palaišanā tikai 2-4 s. Tāpēc visus skatus dod vienā komandā. Formai, vietai un krāsai pietiek ar `season=poor` un `w=640&h=360` (45 s). Pilno grafiku ņem tikai tad, ja maini pašu gaismu, materiālus vai zāli, un `SHOT_LIMIT` liec 200. Auto bez pilsētas rādi ar `tools/showroom.js`.
