// Cik lielās strēmelēs zemes bilde iet uz videokarti: maza tur, kur tas palīdz, vesela tur, kur nepalīdz.
import test from 'node:test';
import assert from 'node:assert/strict';
import {strips} from '../src/send.js';
const drive=(ms,n=60)=>{const s=strips();for(let i=0;i<n;i++)s.cost(s.part,ms(s.part));return s.part};
test('Where the graphics card copies by itself, the whole picture goes at once',()=>assert.equal(drive(()=>.2),1));
test('Where the processor copies, a strip takes about two milliseconds',()=>{const p=drive(p=>16*p);assert.ok(p<=1/8&&p>=1/16,p)});
test('A quick processor takes larger strips',()=>assert.ok(drive(p=>4*p)>=1/4));
test('Where every strip fetches the whole canvas, there is only one',()=>assert.equal(drive(p=>6+.1*p),1));
test('The size settles',()=>{const s=strips(),seen=new Set();for(let i=0;i<200;i++){s.cost(s.part,12*s.part);if(i>40)seen.add(s.part)}assert.ok(seen.size<=2)});
