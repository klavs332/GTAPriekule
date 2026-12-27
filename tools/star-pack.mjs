// node tools/star-pack.mjs stars.6.json (XHIP from d3-celestial, see docs/avoti.md).
import fs from 'node:fs';
const {features}=JSON.parse(fs.readFileSync(process.argv[2],'utf8'));
const bytes=[];
for(const {geometry:{coordinates:[ra,dec]},properties:{mag,bv}} of features){
 if(dec<56.44-90)continue; // never rises at Priekule
 const a=Math.round(ra*65536/360),d=Math.round(dec*65536/360);
 bytes.push(a&255,a>>8&255,d&255,d>>8&255,Math.round((mag+2)*30),Math.round((Number(bv||.5)+.5)*70));
}
fs.writeFileSync('data/stars.bin',Uint8Array.from(bytes));
