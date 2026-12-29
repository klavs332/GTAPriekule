// Transparent end title, drawn at double resolution for a clean edge in video.
import fs from 'node:fs';
import {chromium} from 'playwright';
const browser=await chromium.launch({executablePath:process.env.CHROME||undefined});
try{
 const page=await browser.newPage();
 const data=await page.evaluate(()=>{
  const c=document.createElement('canvas');
  c.width=2560;c.height=1440;
  const g=c.getContext('2d');
  g.scale(2,2);
  const grad=g.createLinearGradient(0,0,792,0);
  grad.addColorStop(0,'rgba(9,12,16,.91)');grad.addColorStop(.63,'rgba(14,15,16,.51)');grad.addColorStop(1,'rgba(8,10,12,0)');
  g.fillStyle=grad;g.fillRect(0,0,862,720);
  g.translate(74,463);
  g.rotate(-.048);
  g.transform(1,0,-.165,1,0,0);
  const orange='#ff6424',cream='#fff0cc';
  const band=(x,y,w,h,paint)=>{g.fillStyle=paint;g.fillRect(x,y,w,h)};
  const word=(x,y,txt,font,col,w)=>{
   g.font=font;g.fillStyle=col;g.save();g.translate(x,y);
   g.scale(w/g.measureText(txt).width,1);g.fillText(txt,0,0);g.restore();
  };
  band(0,-153,45,24,orange);
  for(let i=0;i<3;i++)band(6+10*i,-149,6,16,'#1b1819');
  word(57,-134,'P R I E K U L E    /    C E N T R S','bold 18px Consolas, monospace',cream,260);
  word(5,4,'TOMASS','147px Impact, sans-serif','#140f0b',509);
  word(0,0,'TOMASS','147px Impact, sans-serif',cream,509);
  band(-78,15,534,5,orange);
  band(464,15,32,5,orange);
  band(502,15,9,5,orange);
  let seed=147;
  const u=()=>((seed=seed*16807%2147483647)/2147483647);
  g.globalCompositeOperation='destination-out';
  for(let i=0;i<1800;i++)band(u()*532-4,u()*146-119,.3+u()**6*9,.52+u()**4*1.6,'rgba(0,0,0,.53)');
  return c.toDataURL().split(',')[1];
 });
 fs.writeFileSync((process.env.TOMASS_DIR||'.work/t1')+'/Title.png',Buffer.from(data,'base64'));
}finally{await browser.close()}