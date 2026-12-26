// Sākuma lapas fons no kartes datiem: data/start-map.webp (ielas, ūdens, mežs) un data/start-houses.webp (mājas, caurspīdīgs).
// node tools/start_map.mjs    vajag Playwright; palaiž tikai tad, ja karte ir manāmi mainījusies
import fs from 'node:fs';
import {createRequire} from 'node:module';
const town=JSON.parse(fs.readFileSync('data/town.json','utf8')),{chromium}=createRequire(import.meta.url)('playwright');
// Laukums ap centru, metros: tas pats, no kura aplis atveras src/start.css.
const LEFT=-950,TOP=-390,WIDE=1600,HIGH=900,W=2560;
const near=p=>p.some(([x,z])=>x>LEFT-300&&x<LEFT+WIDE+300&&z>TOP-300&&z<TOP+HIGH+300),line=p=>'M'+p.map(([x,z])=>x.toFixed(1)+' '+z.toFixed(1)).join('L');
const kind=q=>['primary','secondary','tertiary'].includes(q.k)?2:q.dirt?0:1;
const roads=[0,1,2].map(i=>`<path d="${town.roads.filter(q=>q.w>2&&kind(q)===i&&near(q.p)).map(q=>line(q.p)).join('')}" stroke-width="${[4,7,12][i]}" stroke="${['#353130','#3d3836','#484240'][i]}"/>`).join('');
const land=town.zones.filter(([k,p])=>['water','forest','wood','park'].includes(k)&&near(p)).map(([k,p])=>`<path fill="${k==='water'?'#242728':'#221f1e'}" d="${line(p)}Z"/>`).join('');
const houses=`<path fill="#69625e" d="${town.buildings.filter(b=>near(b.p)).map(b=>line(b.p)+'Z').join('')}"/>`;
const faint=houses.replace('#69625e','#2c2827');
const svg=inside=>`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${W*HIGH/WIDE}" viewBox="${LEFT} ${TOP} ${WIDE} ${HIGH}" fill="none" stroke-linecap="round" stroke-linejoin="round">${inside}</svg>`;
const browser=await chromium.launch(),page=await browser.newPage();
for(const [name,inside] of [['map',`<path fill="#1e1b1a" d="M${LEFT} ${TOP}h${WIDE}v${HIGH}h-${WIDE}z"/>`+land+roads+faint],['houses',houses]]){
 const url=await page.evaluate(async svg=>{
  const image=new Image();image.src='data:image/svg+xml,'+encodeURIComponent(svg);await image.decode();
  const c=document.createElement('canvas');c.width=image.width;c.height=image.height;c.getContext('2d').drawImage(image,0,0);return c.toDataURL('image/webp',.55);
 },svg(inside));
 const bytes=Buffer.from(url.split(',')[1],'base64');fs.writeFileSync(`data/start-${name}.webp`,bytes);console.log(name,bytes.length);
}
await browser.close();
