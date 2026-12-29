import * as T from 'three';
import {light} from './device.js';

// One sheet for the whole row. Eight pairs of doors, the container side and two bays of brickwork.
export const gateCell=i=>[i%4*256,Math.floor(i/4)*224,256,224];
export const cargoCell=[0,448,1024,224],brickCell=i=>[i%2*512,672,512,352];
export function yardTexture(){
 const canvas=document.createElement('canvas'),g=canvas.getContext('2d');
 canvas.width=canvas.height=light?512:1024;
 g.scale(canvas.width/1024,canvas.height/1024);
 let seed=332;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 function area([x,y,w,h],fill,paint){
  g.save();g.translate(x,y);g.beginPath();g.rect(0,0,w,h);g.clip();
  g.fillStyle=fill;g.fillRect(0,0,w,h);paint(w,h);
  const shade=g.createLinearGradient(0,0,0,h);
  for(const [a,c] of [[0,'#100d0b72'],[.09,'#20181008'],[.68,'#20181000'],[.95,'#1d150f40'],[1,'#110e0b92']])shade.addColorStop(a,c);
  g.fillStyle=shade;g.fillRect(0,0,w,h);g.restore();
 }
 const line=(x,y,X,Y,c,d)=>{g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.lineWidth=d;g.strokeStyle=c;g.stroke()};
 const colors=['#725752','#6cb58d','#87928f','#312c2e','#5c656e','#e0dfd0','#25272a','#22624d'];
 colors.forEach((base,i)=>area(gateCell(i),base,()=>{
  const wood=![2,4,6].includes(i);
  for(const side of [-1,1]){
   g.save();g.translate(128,0);g.scale(side,1);g.beginPath();g.rect(0,0,128,224);g.clip();
   if(wood)for(let y=-136;y<240;y+=17){
    line(0,y+8,137,y+145,rand()<.5?'#23160f24':'#faf4e421',16);
    line(0,y,137,y+137,'#130d0cb3',1.8);line(0,y+1,137,y+138,'#edebd68a',.9);
   }
   for(let j=0;j<800;j++){
    const x=rand()*128,y=rand()*224,d=rand()**3*37;
    line(x,y,x+(wood?d:0),y+d,rand()<.52?'#eee8d527':'#1c130e21',rand()*1.7);
   }
   if(!i){g.fillStyle='#0f1115ce';g.fillRect(0,165,128,59)}
   for(let j=0;j<100;j++){
    const x=rand()*128,y=224-rand()**3*24;
    g.fillStyle=wood?'#aaa18862':'#6d321c8c';g.fillRect(x,y,rand()*4,rand()*6);
   }
   const iron=i===0||i===5?'#b8bcb7':'#20201e';
   for(const y of [8,111,214]){
    const x=y===111?0:67;
    g.fillStyle='#0e0a0955';g.fillRect(x,y,127-x,7);
    g.fillStyle=iron;g.fillRect(x,y-2,127-x,5);
    for(let n=x+7;n<125;n+=22){g.fillStyle='#34302d';g.fillRect(n,y-1,2,2)}
   }
   g.fillStyle=iron;g.fillRect(123,0,5,224);g.fillRect(0,0,3,224);
   g.restore();
  }
  g.fillStyle='#100d0c';g.fillRect(127,0,2,224);
 }));
 area(cargoCell,'#c8822c',(w,h)=>{
  g.save();g.translate(820,129);g.rotate(-.35);g.font='italic 1000 68px Arial,sans-serif';
  g.textAlign='center';g.fillStyle='#075843';g.fillText('MAGNUM',0,0,305);
  g.beginPath();g.moveTo(-148,6);g.lineTo(153,6);g.lineTo(-110,25);g.lineTo(-148,25);g.fill();g.restore();
  for(let x=0;x<w;x+=16){
   g.fillStyle='#481b0752';g.fillRect(x,0,4,h);g.fillStyle='#ffe1a750';g.fillRect(x+8,0,2,h);
  }
  for(let j=0;j<1300;j++){
   const x=rand()*w,y=rand()**4*30;
   g.fillStyle=rand()<.5?'#5d260f63':'#85481c77';
   g.fillRect(x,j%2?y:h-y,rand()*6,rand()**5*39+2);
  }
 });
 for(let i=0;i<2;i++)area(brickCell(i),'#80766a',(w,h)=>{
  for(let y=0;y<h;y+=10)for(let x=y%20?-16:0;x<w;x+=32){
   const t=Math.floor(199+rand()*35),a=x+rand(),b=y+rand()*.6;
   g.fillStyle='rgb('+t+','+(t-6)+','+(t-15)+')';
   g.beginPath();g.roundRect(a,b,30+rand(),8.2+rand(),1.7);g.fill();
   g.fillStyle='#fff9e987';g.fillRect(a+2,b,25,1);
   for(let j=0;j<6;j++){g.fillStyle='#56402c1a';g.fillRect(a+rand()*27,b+rand()*8,rand()*5,rand()*2)}
  }
  for(let j=0;j<150;j++){
   g.fillStyle='#47362212';g.fillRect(rand()*w,h-8-rand()**2*55,rand()*12,60);
  }
 });
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
 return map;
}
