# Savas Priekules bildes spēlei

Šajā mapē liec bildes ar vietām, kas Google Maps vai spēlē izskatās novecojušas
(jauna fasāde, nojaukta vai uzcelta māja, jauns veikals utt.).

## Kā fotografēt
- Ar telefonu, **ar ieslēgtu atrašanās vietu (GPS)** kameras iestatījumos. Tad rīks pats atradīs, kura māja un kura siena tā ir.
- Stāvi pretī fasādei, cik taisni vari, lai būtu redzama visa siena.
- Viena siena vienā bildē. Var būt vairākas bildes vienai mājai (dažādas sienas).
- iPhone: Iestatījumi → Kamera → Formāti → **"Most Compatible"** (JPG, nevis HEIC).

## Kā ielikt
1. Iemet bildes šajā `foto/` mapē (jpg, png vai webp).
2. Ja bildei nav GPS vai rīks izvēlas nepareizu māju, **pārsauc failu pēc adreses**, piem.:
   - `Vaiņodes iela 5.jpg`
   - `Vaiņodes iela 5 - sāns.jpg` (viss pēc " - " ir tikai tavai ērtībai)
   - Nosaukums noder arī vietām: `Zviedru vārti.jpg`, `Kultūras nams.jpg`
3. Palaid projekta mapē:
   ```
   python tools/photos.py
   ```
4. Rīks izveido `foto/parskats.md`: kura bilde piesaistīta kurai mājai un sienai, un kuras neizdevās.

## Privātums
Spēlē nonāk tikai samazināta bildes kopija **bez GPS un citiem metadatiem**.
Oriģināli paliek šajā mapē. Neliec bildes, kurās tuvplānā redzami cilvēki vai auto numuri.
