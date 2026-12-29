# Liela darba pieraksts

Izmanto, ja ieviešanai ir vairāki patstāvīgi posmi (piemēram, jauns auto vai pilsēta), darbs turpināsies citā sesijā vai to pārņem kāds cits. Īsam labojumam pietiek ar PR aprakstu. Izpētes jautājumam bez izmaiņām failu neveido.

## Kur pierakstīt

- Sākot darbu savā darba mapē, aizpildi zemāk doto veidni failā `.work/darbs.md`. Pārbaudi zaru. Nepārraksti cita darba pierakstu. Git šo mapi ignorē.
- Pēc katra posma pievieno vienu rindu ar rezultātu un pārbaudi. Atjauno šķēršļus un nākamo soli. Ja pārbaude neizdevās, ieraksti, kas jālabo, pirms uz rezultātu var paļauties.
- Kad drīkst sūtīt un atver PR, ieliec īsu publisko versiju tā aprakstā **pirms** `## Kas jauns`. Turpmāk atjaunini šo pašu sadaļu, saglabājot pārējo aprakstu. Tā ir kopīgā darba atmiņa arī citā datorā. Neliec privātus datus, saraksti, lokālos ceļus vai pagaidu failus. Norādi repozitorija ceļus, publiskus avotus un pārbaudāmus rezultātus.
- [Lokālam melnrakstam](../CLAUDE.md#lokāls-melnraksts) viss paliek darba mapē. Ja failus nevar saglabāt un PR vēl nav, pierakstu dod lietotājam sarunā. Jaunā sesijā bez šī pieraksta varēs atgūt tikai to, kas redzams zarā.
- Pirms nodošanas veic [pārbaudi bez vēstures](bez-vestures.md). Ilgtermiņā noderīgos secinājumus ieraksti attiecīgās tēmas aprakstā. Darba žurnālu nekomitē.

## Veidne

```md
## Darba pieraksts
- Mērķis un gatavības pazīme — …
- Robežas un sūtīšanas atļauja — …
- Zars, pamata komits un pārbaudītā versija — …
- Avoti un lēmumi ar pamatojumu — …
- 1. posms — rezultāts un fails → pārbaude un iznākums
- Šķēršļi un nepārbaudītais — …
- Nākamais solis — …
```

Piemēram, pilsētas darbā viena rinda var būt “2. Avoti — kartes robežas salīdzinātas ar ortofoto. Pārbaudīti abi iebraukšanas punkti. Austrumu pusē vēl trūkst ēku augstumu.” Ja iespējams, pievieno saiti uz datu avotu.

## Atsākot darbu

1. Salīdzini `git status -sb`, `git log -1 --oneline` un izmaiņas ar pieraksta zaru un pēdējo pārbaudīto versiju. GitHub vidē pārbaudi zaru, komitus un PR izmaiņas. Ja nav skaidrs, kuru darbu turpināt, pajautā.
2. Savā mapē ņem vērā arī nenosūtītos labojumus. Citā datorā atrodi zara PR un sadaļu “Darba pieraksts”. Ja pieraksts novecojis vai tā nav, atjauno faktus no izmaiņām un pēdējā komita pārbaudēm. Sūtīšanas atļauju no failu esamības vai testa rezultāta secināt nedrīkst.
3. Pārbaudi, vai PR nav jau savienots. Ja ir, noskaidro izlaišanas stāvokli. Atvērtā darbā turpini no pirmā nepabeigtā soļa tajā pašā zarā. Ja pārbaudes rezultāts attiecas uz citu versiju, norādi to.
