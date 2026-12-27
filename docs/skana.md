# Skaņa: motori, mūzika, pults

**Faili**
- Motors: `src/engine-core.js` (sintēze), `src/engine-layers.js`, `src/engine-sound.js`. Katra auto skaņas skaitļi ir viņa `src/spec-*.js`
- Lampiņu signāls: `src/chime.js`, tests `chime_test`
- Izpūtēja šāvieni: `src/backfire.js`, `src/bang.js`
- Citi auto `src/nearby.js`, visas spēles skaņas `src/audio.js`, slīdņi `src/mixer.js`, mūzika `src/music.js` un `src/music/`
- Balsis apraksta [stasts.md](stasts.md)

**Testi:** `node tools/testi.mjs <vārds>`, vārdi `sound` (motori un karjeras skaņas), `nearby`, `music`, `backfire`.

Apstājoties dzirdama vēja šalkoņa, dienā putni un sausās vasaras naktīs circeņi. Šīs skaņas veido `src/audio.js`, to skaļumu regulē ar efektu slīdni. Vēja stiprumu tajā pašā vietā kokiem un skaņai aprēķina `src/wind.js`. Uzņemot ātrumu, apkārtnes skaņas pakāpeniski noklust.

BMW, Golfa, Volvo, Mercedes un T5 dzinēju skaņu sintezē `src/engine-core.js`. Ierakstus tās vietā var norādīt auto failā ar `sound.samples`, formāts aprakstīts `src/engine-layers.js`. Rūpnīcas izpūtējs ir klusināts (`sound.exhaust`), taisnā izpūtēja balss ir katra auto `sound.straight`, bet Mercedes kompresora gaudoņa `sound.kompresors`. Skaņu pārbauda `node tools/sound_check.mjs`.

BMW M4, BMW E36 328i un Audi 80 balss ir pielāgota īstu motoru ierakstiem pa kārtām (cik dB zem pamatnots ir katrs virstonis pie 2400 līdz 6800 apgr.). Rindas sešiniekam 6. kārta pie 2400–3000 apgr. ir gandrīz tikpat skaļa kā pamatnots (3.), bet virs 4000 apgr. par 10 dB klusāka. Pieciniekam pamatnots ir 2,5. kārta, to atpazīst pēc spēcīgas 7,5. kārtas un nevienmērīgā ritma zem pamatnots (2. un 3. kārta). E36 mērķi ir tie paši rindas sešinieku ieraksti, tikai kārtas ap pamatnoti (1,5. un 4,5.) ir par 4–5 dB klusākas: bez divām turbīnām cilindri skan vienmērīgāk. Mērķi ir `tools/sound_check.mjs`. Paši ieraksti spēlē un repozitorijā nav.

Audi A4 B6 2.5 TDI V6 (132 kW) cilindri strādā secībā 1–4–3–6–2–5 ([Audi SSP 241, 12. lpp.](https://www.volkspage.net/technik/ssp/ssp/SSP_241.pdf#page=12)). Katrā kloķvārpstas apgriezienā ir trīs darba gājieni, pa vienam ik pēc 120°. Tāpēc pie 800 apgr./min pamatfrekvence ir 40 Hz, pie 2400 apgr./min tā ir 120 Hz. Abas cilindru rindas pārmaiņus padod gāzes vienai turbīnai. Skaņas sintēzē vienai rindai ir mazliet garāks ceļš līdz turbīnai (`bankDelay`). Kavējums, sprauslu klaboņa un turbīnas svilpes stiprums ir aplēses. [B6 tukšgaitas ieraksts salīdzināšanai](https://www.youtube.com/watch?v=fOP7oRRaN0A). Ieraksts spēlē nav izmantots. Ar `node tools/sound_check.mjs` izveido skaņas paraugu `.work/sound/a4-v6-tdi.wav`.

1.8 T (Audi TT un Passat B5.5) balss ir kopīga, `src/sound-18t.js`; Passat to tikai padara klusāku un ar mazāku turbīnu. Četrcilindru pamatnots ir 2. kārta, 4. kārta ir tikai par 4–7 dB klusāka, 6. un 8. tūlīt aiz tās (aizsmacis, kastains tonis), bet 1. un 3. kārta zem un virs pamatnots dod burbuļošanu no nevienmērīgā kolektora. Šie līmeņi ir aplēse, īsta 1.8 T ieraksta nav. Turbīnas svilpei jābūt dzirdamai, bet nekad skaļākai par motoru: to un kārtas pārbauda `tools/sound_check.mjs`.

- **Mūzika:** spēlē ir astoņi oriģināli roka skaņdarbi, četri ar vokālu un četri bez. “Grants putekļi” un “Tālās gaismas” veidoti ar Sound (96 kb/s), pārējie seši ar ElevenLabs Music (128 kb/s). Skaņdarbi skan jauktā secībā (saraksts `songs` failā `src/music.js`, faili `src/music/`, stereo MP3). Pirmo dziesmu pieprasa, kad spēlētājs atļāvis skaņu un mūzika var sākt skanēt. Atskaņošanas laikā ielādē nākamo. Svešas dziesmas neliek, jo repozitorijs ir publisks. Pārbaude: `node tools/testi.mjs music`.
- **Skaņu pults:** pie skaļruņa ikonas un iestatījumos (`src/mixer.js`). Atsevišķi slīdņi ir mūzikai, motoram, riepām un ceļam, efektiem, policijai un radariem un balsīm, līdz 150 %. Jaunu skaņu `src/audio.js` pieslēdz savam kanālam (`events`, `tools`, `police`, `actors`, `guide`), nevis tieši `bus` vai `ui`. N izslēdz visu.
- **Citi auto:** pretinieku, draugu, policijas un garāmbraucēju motori (`src/nearby.js`) skan līdz 120 m, katrs no savas puses. Jo tuvāk, jo skaļāk un skaidrāk, no muguras vēl par pusi skaļāk. Vienlaikus skan 2 līdz 5 tuvākie, slīdnis ir "Motors". Citu spēlētāju īstos apgriezienus, slodzi, hardcut, taisno izpūtēju un šāvienus sūta vienā skaitlī kopā ar pozīciju (`src/engine-word.js`, serveris laiž cauri 24 bitus `cleanPose`). Hardcut sitienus klausītāja pusē izsit `follow()`, jo tie ir īsāki par tīkla soli. Šāvienus no citiem auto atskaņo `sound.shot()`, tie dzirdami līdz 220 m un no tālienes ar nokavēšanos. Pārbaude: `node tools/testi.mjs nearby`.

- **Policijas rācija** (`src/police-radio.js`) atskaņo 25 latviešu frāzes no `src/police-radio/` (Sound, mono MP3, 64 kb/s). Ierakstos ir rācijas filtrs, signāli un šņākoņa. Skaļumu regulē policijas slīdnis. Ekipāžas ziņo par apdzīšanas pusi, blokādēm un spēlētāja manevriem. Steidzamam brīdinājumam ir priekšroka pār ikdienas ziņojumiem. Teksts zem policijas rādītāja redzams arī bez skaņas.

Skaņas iestatījumos var noklausīties trīs izmēģinājuma motorus. Failā `src/engine-preview.js` ir aptuvenas GC8, GSX un C5 Z06 skaņas un vienāds 11,5 sekunžu brauciena scenārijs. Izplūdes impulsu nobīdi veido daļa no aizdedzes intervāla un gāzu ceļa laiks sekundēs. Aizdedzes ritms nemainās. Tikai C5 var ieslēgt sporta sadaleni ar pulsējošu tukšgaitu un garāku paraugu (13,95 s). Tad skaņas parauga maksimums ir 8000, citādi 7100 apgr./min. Tie ir sintezēti paraugi, auto vēl nav garāžā.
