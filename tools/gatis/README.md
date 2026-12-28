# Gatis pie Getza loga

[Video salīdzinājums](salidzinajums.mp4) rāda 80 kadrus ar 24 kadriem sekundē. Pa kreisi ir Gatis 5 spēles dzinējā, pa labi Blender Cycles. Eksperiments ir atsevišķs no spēles. Spēles pilnajā grafikā šajā zarā paliek Gatis 4.

## Grozāms 3D salīdzinājums

No repozitorija saknes ar Node 22 vai jaunāku versiju izpildi

```sh
npm ci
node tools/gatis/build.mjs
```

Atver `.work/Gatis-5-skats.html` pārlūkā ar WebGL 2. Pārslēdzot Gati 4 un Gati 5, saglabājas skata leņķis un sejas izteiksme.

## Blender projekta izveide

Vajag Blender 4.3.2 ar komandu `blender` sistēmas ceļā. Pēc `npm ci` izpildi

```sh
npm install --no-save --package-lock=false playwright
npx playwright install chromium
node tools/gatis/export.mjs
blender -b --python-exit-code 1 -P tools/gatis/blender.py
```

Atver `.work/gatis/Gatis-Getz.blend`. Pirms atkārtotas ģenerēšanas saglabā savus labojumus citā failā. Ja jau ir Chromium, tā izpildfaila ceļu var norādīt ar vides mainīgo `CHROME`.

## Kur turpināt

- `fit.js` piesaista ģenerētā portreta detaļas sejai. `portrait.js` un `person.js` ir Gata 5 izmēģinājuma versijas.
- `pose.js` iegūst pozas no `src/film/scene02.js` un aprēķina virsotnes pēc skeleta un mīmikas kustībām. Blender projektā tās glabājas kā Shape Keys. Mainot kustības, atkārto eksportu un projekta izveidi.
- `blender.py` veido kameru, gaismas, materiālus un montāžu. Fons ir viens spēles kadrs ar Getz spoguli un Golfu. Mainot kameru, jāatjauno arī fons. Video izmantota atsevišķa trokšņa samazināšana un krāsu korekcija.
- Modeļa un kustību avoti ir [dokumentācijā](../../docs/avoti.md) un [licencēs](../../src/kino/people/LICENSE.txt). Skaņa apvieno spēles ierunāto repliku, pūli un Getz motora tukšgaitu.
