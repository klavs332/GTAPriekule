// The canopy's continuous print. Letterforms are paths in a 100-unit em.
import fs from 'node:fs';
import {chromium} from 'playwright';
const browser=await chromium.launch({executablePath:process.env.CHROME||undefined});
try{
 const page=await browser.newPage();
 const data=await page.evaluate(()=>{
  const canvas=document.createElement('canvas');
  canvas.width=4096;canvas.height=1536;
  const g=canvas.getContext('2d');
  g.scale(canvas.width/1800,canvas.height/600);
  const ink='#0b131e',red='#ff3811',ivory='#fff9de',gold='#ffbc18';
  function poly(color,...p){
   g.fillStyle=color;g.beginPath();g.moveTo(p[0],p[1]);
   for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);
   g.closePath();g.fill();
  }
  function bar(c,x,y,w,h){g.fillStyle=c;g.fillRect(x,y,w,h)}
  bar(ink,0,0,1800,600);
  for(const flip of [false,true]){
   g.save();
   if(flip){g.translate(1800,0);g.scale(-1,1)}
   poly(red,0,0,800,0,240,94,115,463,485,600,0,600);
   poly(ivory,0,0,287,0,178,102,0,508);
   poly(ink,0,0,239,0,143,89,0,411);
   g.save();g.transform(1,-.28,-.38,1,16,3);
   for(let x=0;x<5;x++)for(let y=0;y<8;y++)
    if((x+y)%2===0)bar(x<3?ivory:red,46*x,57*y,46,57);
   g.restore();
   poly(ink,0,355,124,145,221,75,0,535);
   poly(red,0,420,188,77,128,250,0,564);
   poly(ink,0,515,312,600,0,600);
   poly(gold,150,488,517,600,403,600);
   poly(red,276,90,830,18,1123,18,584,49);
   g.restore();
  }
  poly(red,371,479,1590,442,1346,492,766,502,622,545,1152,535,897,577,445,577,604,507);
  poly(ivory,171,465,973,458,378,486);
  poly(gold,910,522,1578,470,1407,508);
  poly(ink,270,131,1634,96,1527,420,163,449);
  const shapes={
   N:[74,'M0 100V0H24L51 53V0H74V100H50L23 47V100Z'],
   F:[63,'M0 100V0H66L60 21H25V43H56L51 64H25V100Z'],
   S:[69,'M0 100V79H44V60H14L0 47V14L14 0H69L64 21H25V39H55L69 52V86L55 100Z'],
   P:[68,'M0 100V0H55L68 13V54L55 67H24V100ZM24 21V46H44V21Z'],
   R:[70,'M0 100V0H55L68 13V49L54 61L72 100H45L29 64H24V100ZM24 21V43H44V21Z'],
   I:[25,'M0 0H25V100H0Z'],
   E:[60,'M0 100V0H62L58 21H24V39H55V60H24V79H62L58 100Z'],
   K:[70,'M0 100V0H24V40L45 0H72L44 49L72 100H44L24 60V100Z'],
   U:[68,'M0 0H24V78H44V0H68V86L54 100H14L0 86Z'],
   L:[58,'M0 100V0H24V78H60L56 100Z']
  };
  const letters=[...'NFS PRIEKULE'];
  const advance=a=>a===' '?26:shapes[a][0]+10;
  const width=letters.reduce((n,a)=>n+advance(a),-10);
  g.save();
  g.translate(900,282);
  g.transform(1,-.019,-.281,1,0,0);
  g.scale(1352/width,2.77);
  g.translate(-width/2,-50);
  for(const [i,a] of letters.entries()){
   if(a!==' '){
    const p=new Path2D(shapes[a][1]);
    g.fillStyle=i<3?gold:ivory;g.fill(p,'evenodd');
   }
   g.translate(advance(a),0);
  }
  g.restore();
  // Reinforced seams between cells.
  for(let x=200;x<1800;x+=200){
   bar('#03071242',x-2,0,4,600);bar('#ffffff53',x+2,0,1.3,600);
  }
  return canvas.toDataURL().split(',')[1];
 });
 fs.writeFileSync((process.env.TOMASS_DIR||'.work/t1')+'/NFS-Priekule.png',Buffer.from(data,'base64'));
}finally{await browser.close()}