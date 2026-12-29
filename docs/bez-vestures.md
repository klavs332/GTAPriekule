# Vai darbu var turpināt bez sarunas vēstures?

Šo pārbaudi (ICM “walk test”) veic, mainot AI darba norādes vai nododot vairāku posmu darbu. Tā ir dokumentācijas pārbaude. Spēli nebūvē, zaru nemaini un neko nesūti.

## Kā pārbaudīt

1. Izmanto tikai uzdevuma teikumu, darba mapi un pieejamo GitHub stāvokli. Codex sāk ar [AGENTS.md](../AGENTS.md), Claude ar [CLAUDE.md](../CLAUDE.md). Pārbaudi, vai abi nonāk pie vienas kārtības.
2. Seko tikai konkrētā darba norādēm. Atrodi vajadzīgo failu, atļauto darbību, pārbaudi un vietu, kur paliks rezultāts. Atsākot darbu, nosauc zaru, pēdējo pārbaudīto posmu, šķērsli un nākamo soli.
3. Salīdzini atbildi ar failiem un zara faktisko stāvokli. Pārbaudi saišu mērķus, arī sadaļu virsrakstus. Pārvietojot tekstu, pārbaudi, ka norādes no citām lapām un prasmēm ved uz jauno vietu.

## Kontrolpiemēri

Mainot navigāciju, pārbaudi zemākos ceļus no abiem sākuma failiem. Nododot konkrētu darbu, pietiek ar tā ceļu un faktisko pierakstu.

| Uzdevums | Kas jāatrod |
|---|---|
| Izpēti, kāpēc iPhone pazūd 3D skats | Telefona aprakstā atrodi `pictureLost()`. Izpētei neko nemaina. |
| Uzlabo auto vadāmību | Auto apraksts un abas `drive_check.mjs` komandas, arī `handling`. |
| Salabo rāvienus telefonā | Prasme `gludi-kadri`, rāvienu skaitītājs un salīdzināmi FPS mērījumi datoram un telefonam. |
| Turpini pilsētas lokālo melnrakstu | Pilsētas prasme, apkaimju ielāde, telefona robežas un vietējais pieraksts. Bez skaidras atļaujas nav sūtīšanas vai PR. |
| Pārņem atvērtu PR citā datorā | Pēc zara atrodi PR pierakstu, salīdzini pēdējo komitu un testus. Atšķir atvērtu PR, savienotu PR un apstiprinātu izlaišanu. |

## Iznākums

Pieraksti, ko pārbaudīji un kur atradi atbildi. Pārbaude izdevusies, ja no abiem sākumiem ir viena nepārprotama atbilde un visi vajadzīgie avoti ir pieejami. Ja vajag minēt, fiksē trūkstošo informāciju, izlabo attiecīgo norādi vai pierakstu un atkārto šo ceļu. Ja trūkst piekļuves, atzīmē, ko nevarēji pārbaudīt.
