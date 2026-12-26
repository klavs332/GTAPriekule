# NFS Priekule

Atver **Priekule.html** ar Chrome vai Edge. Ielāde var ilgt dažas sekundes. Visa spēle un tās dati ir vienā failā, tāpēc pēc atvēršanas var braukt arī bez interneta. Datorā un telefonā vajadzīgs WebGL 2 un grafikas paātrinājums. Xbox pārlūkā Edge atver [priekule.autobums.lv/x](https://priekule.autobums.lv/x). Tur ir arī vienkāršāks 3D skats bez WebGL 2.

![Spēles skats pie Zviedru vārtiem](bildes/Priekule_skats.png)

- **Spēlēt no GitHub:** spied **Code → Download ZIP**, izpako un atver `Priekule.html`. Instalēt neko nevajag.
- **Pārbūvēt un pārbaudīt:** vajag Node.js 22. Projekta mapē palaid `npm ci`, `npm run build` un `npm test`. PowerShell vidē raksti `npm.cmd`.
- **Piedalīties:** taisi savu zaru un PR uz `main`. Kad testi ir zaļi, uzaicināto līdzstrādnieku PR savienojas pats. Pamācība ir [docs/komanda.md](docs/komanda.md), kārtība AI rīkiem [CLAUDE.md](CLAUDE.md).
- **Ielāde no servera:** `Priekule.html` ir viens fails, bet serveris to pārlūkam sadala: maza lapa, kods un dati (auto, attēli, skaņas, karte). Datus pārlūks patur, tāpēc pēc jaunas versijas lejupielādē tikai kodu, ap 1,2 MB. Dalījumu nosaka `tools/build.mjs`, sadala `split` failā `server/server.mjs`.
- **Spēlēt kopā:** `npm start` palaiž serveri adresē `http://localhost:8080`. Uzstādīšana uz Linux servera ir aprakstīta failā [server/UZSTADISANA.md](server/UZSTADISANA.md).

## Apraksti

| Par ko | Fails |
| --- | --- |
| Taustiņi, pults, stūre, kamera, ziņot par vietu | [docs/vadiba.md](docs/vadiba.md) |
| Auto, fizika, ziema, sadursmes, modeļu autori | [docs/auto.md](docs/auto.md) |
| Karjera, nauda, bosi, darbnīcas, policija | [docs/karjera.md](docs/karjera.md) |
| Sacīkstes, drags, drifts, autotrase “Līgo” | [docs/sacikstes.md](docs/sacikstes.md) |
| Stāsts, ainas, Marta, misijas | [docs/stasts.md](docs/stasts.md) |
| Motoru skaņa un mūzika | [docs/skana.md](docs/skana.md) |
| Pilsēta, ielas, ēkas, karte, salīdzinājums ar Street View | [docs/pilseta.md](docs/pilseta.md) |
| Kopīga spēle, telefons, grafikas līmeņi, serveris | [docs/kopa.md](docs/kopa.md) |
| Precizitāte, datu avoti un licences | [docs/avoti.md](docs/avoti.md) |
| Kartes un ēku datu pārrēķins | [docs/dati.md](docs/dati.md) |

Kartes dati ir no [OpenStreetMap līdzautoriem](https://www.openstreetmap.org/copyright) (ODbL 1.0), © Valsts zemes dienesta un © LĢIA (CC BY 4.0). Visi avoti un licences ir [docs/avoti.md](docs/avoti.md).
