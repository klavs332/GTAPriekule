// One material for the blocks of flats, the shops, the workshops and the filling station on computers.
// Every surface is a layer of a single picture array that is drawn here, so brick, sheet metal, concrete
// and planks cost one texture slot and one shader together. Panes of glass have a room behind them that
// is computed for every pixel: walls, shelves with goods, curtains and plants, lit up after dark.
// Phones keep the simpler materials of flats.js, shops.js and workshops.js.
import * as T from 'three';
import {handOver} from './memory.js';
import {level,part} from './device.js';
const {ultra}=part('teksturas');
import {townFinish} from './facade-light.js';

export const rich=level==='full';
/** Surfaces, numbers of the layers. */
export const PAINT=0,SILICATE=1,CLAY=2,PANEL=3,PLASTER=4,SHEET=5,PLANKS=6,CONCRETE=7,FELT=8,WAVES=9,PAVERS=10,PLATES=11,PRINTS=12;
const ROOM=13,KITCHEN=14,FOOD=15,DRINKS=16,TOOLS=17,TULLE=18,DRAPES=19,BLINDS=20,SILL=21,WARES=22,LAYERS=23;
/** Metres that one picture of a surface covers, and the depth of its relief between black and white. */
export const pavingSpan=10/6; // ten pairs of blocks, six pairs per metre
const size=[1.6,2.08,2.08,2.6,2.2,1,1.04,3.1,2.4,1.06,pavingSpan,1,1],depth=[.0016,.009,.010,.008,.007,.026,.009,.006,.006,.05,.007,0,0];
/** Plates with street and number, four by four in one picture: [street, number]. Added before surfaces() draws them. */
export const plates=[];
// What is behind a pane, and how the pane is divided.
export const HOME=0,STAIRS=1,SHOP=2,BAR=3,WORKSHOP=4,OFFICE=5,DARK=6,LOGGIA=7;
/** Divisions of a pane: `sashes` 1 to 4, `kind` 0 plain, 1 with a small vent pane, 2 with a transom, 3 no frame of its own. */
export const sashes=(count,kind=0)=>count-1+kind*4;
const GLASS=32;

function random(seed){return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)}

// Small papers and stickers for doors and boards: [paper, ink, lines]. All of it is made up.
const posters=[
 ['#f6f4ec','#23282b','DARBA LAIKS','P.–P. 8–20','S. 8–19','Sv. 9–17'],['#f6f4ec','#7d2328','ATVĒRTS','P.–P. 9–18','S. 9–14','Sv. slēgts'],
 ['#1f6a43','#ffffff','STUMT'],['#1f6a43','#ffffff','VILKT'],['#c9302c','#ffffff','AKCIJA','šonedēļ','–20 %'],['#f3cf3a','#20242a','PĒRKU','malku','metālu','mežu'],
 ['#ffffff','#1d3f73','KONCERTS','sestdien','plkst. 19','ieeja brīva'],['#e9eef2','#23282b','PĀRDOD','kartupeļus','un medu'],['#fbe9c8','#6a2f1b','SVAIGA','MAIZE','katru rītu'],
 ['#23282b','#f1ecdc','SMĒĶĒT','AIZLIEGTS'],['#ffffff','#b3261e','UZMANĪBU','videonovērošana'],['#f1c62c','#1b1d1f','230 V'],['#f6f4ec','#23282b','PASLUDINĀJUMS','Kāpņu telpas','talka','svētdien 10'],
 ['#2f6a8c','#ffffff','BRĪVA','VIETA','jautāt','iekšā'],['#ffffff','#23282b','NEAIZŅEMT','iebraukšana'],['#e8efe4','#2d5a33','ATKRITUMI','šķirojam']
];
/** Numbers of the papers. */
export const HOURS=0,HOURS2=1,PUSH=2,PULL=3,SALE=4,WANTED=5,CONCERT=6,POTATOES=7,BREAD=8,NOSMOKING=9,CAMERA=10,VOLTS=11,STAIRNOTE=12,VACANCY=13,KEEPCLEAR=14,WASTE=15;

// ---- the pictures ----
/** The same joints on the shop forecourts on phones and computers. */
export function drawPavers(g,tone){
 const joint='#5b564e',step=512/10;
 g.fillStyle=joint;g.fillRect(0,0,512,512);
 for(let j=0;j<10;j++)for(let i=0;i<10;i++)for(let n=0;n<2;n++){
  const across=(i+j)%2,w=across?step/2:step,h=across?step:step/2;
  const x=i*step+(across?n*w:0)+1.4,y=j*step+(across?0:n*h)+1.4;
  const v=tone(j*20+i*2+n);
  g.fillStyle=`rgb(${v},${v-2},${v-7})`;g.fillRect(x,y,w-2.8,h-2.8);
  g.fillStyle='#fffcf560';g.fillRect(x,y,w-2.8,1.2);g.fillRect(x,y,1,h-2.8);
  g.fillStyle='#30282055';g.fillRect(x,y+h-4.4,w-2.8,1.6);g.fillRect(x+w-4,y,1.2,h-2.8);
  if(v%5<1){g.fillStyle=joint;g.fillRect(x+w*.6,y+h-5,3,2.5)}
 }
}

function pictures(){
 const N=ultra?512:256,data=new Uint8Array(N*N*4*LAYERS),c=document.createElement('canvas');c.width=c.height=N;
 const g=c.getContext('2d',{willReadFrequently:true}),r=random(1968),pi=Math.PI;
 // A field of smooth noise that repeats, for spots, stains and the grain of all layers.
 const F=256,field=Float32Array.from({length:F*F},r),grain=(x,y,n)=>{
  const u=x*n,v=y*n,i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,s=a*a*(3-2*a),t=b*b*(3-2*b),f=(p,q)=>field[(p%n)+F*(q%n)];
  return (f(i,j)*(1-s)+f(i+1,j)*s)*(1-t)+(f(i,j+1)*(1-s)+f(i+1,j+1)*s)*t;
 };
 // Large soft patches, worked out once. Every layer reads them from another corner.
 const patches=new Float32Array(N*N);for(let y=0;y<N;y++)for(let x=0;x<N;x++){const u=x/N,v=y/N;patches[y*N+x]=grain(u,v,4)*.5+grain(u,v,9)*.3+grain(u,v,23)*.2-.5}
 const rect=(x,y,w,h,col)=>{g.fillStyle=col;g.fillRect(x,y,w,h)},grey=v=>`rgb(${v},${v},${v})`;
 const shade=(x,y,w,h,...stops)=>{const f=g.createLinearGradient(x,y,x,y+h);stops.forEach((s,i)=>f.addColorStop(i/(stops.length-1),s));rect(x,y,w,h,f)};
 const across=(x,y,w,h,...stops)=>{const f=g.createLinearGradient(x,y,x+w,y);stops.forEach((s,i)=>f.addColorStop(i/(stops.length-1),s));rect(x,y,w,h,f)};
 /**
  * Draws a layer on a square of 512. `height(u,v,light)` tells how far a spot stands out, 0 to 1; without it the
  * bright spots stand out. `rough` is the strength of fine grain and `stain` of large patches.
  */
 function layer(id,draw,{height,rough=0,stain=0,clear=false}={}){
  g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,N,N);g.scale(N/512,N/512);g.globalAlpha=1;draw();
  const pixels=g.getImageData(0,0,N,N).data,at=N*N*4*id;
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){
   const i=(y*N+x)*4,k=at+((N-1-y)*N+x)*4,u=x/N,v=y/N;
   let red=pixels[i],green=pixels[i+1],blue=pixels[i+2];
   if(clear){ // the edges fade to a middling tone, not to black
    const a=pixels[i+3];data[k]=a?red:140;data[k+1]=a?green:134;data[k+2]=a?blue:120;data[k+3]=a;continue}
   const fine=(field[(Math.imul(x,1619)^Math.imul(y,31337))&(F*F-1)]-.5)*rough,patch=stain*patches[(y+id*37)%N*N+(x+id*91)%N],m=1+fine+patch;
   red*=m;green*=m;blue*=m;
   data[k]=Math.min(255,red);data[k+1]=Math.min(255,green);data[k+2]=Math.min(255,blue);
   data[k+3]=255*Math.min(1,Math.max(0,height?height(u,v,(red+green+blue)/765,fine):(red+green+blue)/765));
  }
 }
 const mortar=(joint,rows,count,tone,edge)=>{
  rect(0,0,512,512,joint);
  const h=512/rows,w=512/count;
  for(let j=0;j<rows;j++)for(let i=-1;i<count;i++){
   const x=(i+(j%2)/2)*w,y=j*h,n=count*j+(i+count)%count,[a,b,d]=tone(field[n*13+7],field[n*29+3]);
   // The brick that is cut by the edge of the picture has to look the same on both sides.
   for(const q of i<0?[x,x+512]:[x]){
    rect(q+1.4,y+1.3,w-2.8,h-2.6,`rgb(${a},${b},${d})`);
    rect(q+1.4,y+1.3,w-2.8,1.1,'#ffffff30');rect(q+1.4,y+h-2.6,w-2.8,1.2,edge);
    if(field[n*7+1]>.86)rect(q+w*field[n*11],y+h-5,5+4*field[n],3.6,joint);
    if(field[n*5+2]>.8)rect(q+5+w*.7*field[n*3],y+2+h*.5*field[n*17],3+7*field[n*19],1.6,'#00000018');
   }
  }
 };
 layer(PAINT,()=>rect(0,0,512,512,'#e9e9e8'),{rough:.035,stain:.09});
 layer(SILICATE,()=>mortar('#b3aea6',24,8,(a,b)=>{const v=218+a*34;return [v,v-1-b*5,v-3-b*12]},'#4a403426'),{rough:.10,stain:.07});
 layer(CLAY,()=>mortar('#b9b0a4',28,8,(a,b)=>{const v=196+a*56;return [v,v-6-b*12,v-10-b*18]},'#33201840'),{rough:.14,stain:.08});
 layer(PANEL,()=>{
  rect(0,0,512,512,'#d9d6cf');
  // Fine crushed stone pressed into the face of the panels.
  for(let i=0;i<5200;i++){const v=170+r()*85,s=1.6+r()*3.4;g.fillStyle=`rgb(${v},${v-3-r()*8},${v-8-r()*14})`;g.beginPath();g.ellipse(r()*512,r()*512,s,s*(.6+.4*r()),r()*3,0,2*pi);g.fill()}
 },{rough:.12,stain:.13});
 layer(PLASTER,()=>{
  rect(0,0,512,512,'#e4e1da');
  for(let i=0;i<2600;i++){const s=2+r()*7;g.fillStyle=r()<.5?'#ffffff1c':'#5a4f3f14';g.beginPath();g.ellipse(r()*512,r()*512,s*1.8,s*.7,r()*3,0,2*pi);g.fill()}
 },{rough:.10,stain:.12});
 // Trapezoidal sheet: five ribs to the metre.
 const rib=u=>{const q=(u*5)%1;return q<.34?1:q<.46?1-(q-.34)/.12:q<.88?0:(q-.88)/.12};
 layer(SHEET,()=>{for(let i=0;i<5;i++)across(i*102.4,0,102.4,512,'#ececeb','#ececeb','#ececeb','#d8d8d7','#dcdcdb','#dcdcdb','#dcdcdb','#dddddc','#e6e6e5')},
  {height:(u,v,l,fine)=>rib(u)*.96+.02+fine,rough:.03,stain:.06});
 layer(PLANKS,()=>{
  for(let i=0;i<8;i++){
   const v=196+field[i*31]*50;rect(i*64,0,64,512,`rgb(${v},${v-5},${v-12})`);
   for(let k=0;k<26;k++){const x=i*64+3+r()*56,w=.6+r()*1.8;shade(x,0,w,512,'#5b432510','#3a281434','#5b432510')}
   if(r()<.8){const y=r()*512;for(let k=5;k;k--){g.fillStyle=k%2?'#3e2a1650':'#a98f6d50';g.beginPath();g.ellipse(i*64+20+r()*24,y,k*1.6,k*2.7,0,0,2*pi);g.fill()}}
   rect(i*64,0,2.6,512,'#2b2118');rect(i*64+2.6,0,1.4,512,'#ffffff30');
  }
 },{rough:.09,stain:.08});
 layer(CONCRETE,()=>{
  rect(0,0,512,512,'#dad8d3');
  for(let i=0;i<900;i++){const v=150+r()*70;rect(r()*512,r()*512,1+r()*3,1+r()*3,`rgba(${v},${v-4},${v-10},.5)`)}
  g.strokeStyle='#5b554c70';g.lineWidth=1.1;for(let i=0;i<4;i++){let x=r()*512,y=r()*512;g.beginPath();g.moveTo(x,y);for(let k=0;k<9;k++)g.lineTo(x+=(r()-.4)*38,y+=(r()-.4)*38);g.stroke()}
 },{rough:.10,stain:.26});
 layer(FELT,()=>{rect(0,0,512,512,'#d5d5d5');for(const x of [0,214,428])rect(x,0,5,512,'#8d8d8d');for(let i=0;i<4;i++)shade(r()*400,0,90,512,'#0000','#00000024','#0000')},{rough:.24,stain:.22});
 layer(WAVES,()=>{for(let i=0;i<8;i++)across(i*64,0,64,512,'#c2c1bf','#ebeae8','#f2f1ef','#dddcda','#c2c1bf');rect(0,0,512,5,'#6f6b66');rect(0,5,512,2,'#fff')},
  {height:(u,v,l,fine)=>.5-.48*Math.cos(u*8*2*pi)+fine*.3,rough:.08,stain:.18});

 layer(PAVERS,()=>drawPavers(g,i=>200+field[i]*44),{rough:.15,stain:.14});
 const words=(s,x,y,font,col,width)=>{g.fillStyle=col;g.textAlign='center';g.textBaseline='middle';g.font=font;g.fillText(s,x,y,width)};
 layer(PLATES,()=>plates.forEach(([street,number],i)=>{
  const x=i%4*128,y=(i>>2)*128;rect(x,y,128,128,'#193f61');rect(x+7,y+7,114,114,'#eceee8');rect(x+11,y+11,106,106,'#193f61');
  words(street,x+64,y+36,'bold 23px Arial','#fff',98);words(number,x+64,y+82,'bold 62px Arial','#fff',98);
 }));
 layer(PRINTS,()=>posters.forEach((lines,i)=>{
  const x=i%4*128,y=(i>>2)*128,[paper,ink,...text]=lines;rect(x,y,128,128,paper);rect(x+4,y+4,120,2,ink);rect(x+4,y+122,120,2,ink);
  text.forEach((t,k)=>words(t,x+64,y+128*(k+.62)/(text.length+.25),(k?'600 ':'bold ')+Math.min(k?21:30,96/text.length)+'px Arial',ink,112));
 }));

 // ---- behind the glass ----
 const things=(x,y,w,h,cols)=>{ // a row of goods standing on a shelf at y
  for(let q=x;q<x+w-6;){
   const k=6+r()*13,t=h*(.45+r()*.5),col=cols[Math.floor(r()*cols.length)];
   rect(q,y-t,k-1.2,t,col);across(q,y-t,k-1.2,t,'#ffffff30','#0000','#00000050');
   if(r()<.6)rect(q+1.5,y-t*(.35+r()*.3),k-4,t*.2,r()<.5?'#fffbe6cc':'#20242acc');q+=k+(r()<.08?6:0);
  }
 };
 const rack=(rows,frame,back,cols,tall=.86)=>{
  rect(0,0,512,512,back);
  for(let j=0;j<rows;j++){
   const h=512/rows,y=(j+1)*h-9;shade(0,y-h+9,512,18,'#00000070','#0000');
   things(0,y,512,(h-14)*tall,cols);rect(0,y,512,7,frame);rect(0,y+7,512,2,'#00000060');
   for(let i=0;i<13;i++)rect(8+i*39+r()*8,y+1,15,5,'#fff6d8');
  }
  for(const x of [0,255])rect(x,0,4,512,frame);
 };
 const wallpaper=(paper,line)=>{rect(0,0,512,512,paper);for(let x=0;x<512;x+=22)rect(x,0,9,512,line);rect(0,0,512,14,'#efece2');rect(0,478,512,34,'#6d4c31')};
 layer(ROOM,()=>{
  wallpaper('#c3b28f','#b7a37c');
  // A wall unit with books and glasses, a picture and a floor lamp.
  rect(26,110,250,384,'#5b3a22');for(let j=0;j<3;j++){rect(34,122+j*66,150,56,'#2c1c11');things(36,176+j*66,146,44,['#7c2f28','#2d4a5c','#b8a06a','#3f5a38','#ddd3bb','#6a4a6b'])}
  for(let j=0;j<2;j++)for(let i=0;i<3;i++){rect(34+i*79,328+j*82,75,76,'#6e482b');rect(66+i*79,340+j*82,12,4,'#d2b777')}
  rect(192,122,76,188,'#6b4629');rect(198,128,64,176,'#8a5f3b');
  rect(316,120,120,86,'#4a3520');rect(322,126,108,74,'#7f9aa0');shade(322,164,108,36,'#5d7445','#3e5230');
  rect(330,330,170,150,'#7a3f36');rect(330,300,170,60,'#8c4c41');rect(338,362,154,40,'#98584b');
  rect(470,190,5,290,'#2c2824');g.fillStyle='#f0ddb0';g.beginPath();g.moveTo(448,196);g.lineTo(497,196);g.lineTo(486,152);g.lineTo(459,152);g.fill();
 },{rough:.05});
 layer(KITCHEN,()=>{
  wallpaper('#d6d2bd','#cfcab2');rect(0,250,512,96,'#e9e6da');for(let x=0;x<512;x+=32)rect(x,250,1.5,96,'#bcb7a6');for(let y=250;y<346;y+=32)rect(0,y,512,1.5,'#bcb7a6');
  for(let i=0;i<4;i++){rect(20+i*82,112,78,122,'#ece8dc');rect(86+i*82,196,5,26,'#77756e');rect(20+i*82,362,78,122,'#ddd8c8');rect(86+i*82,374,5,26,'#77756e')}
  rect(12,346,340,16,'#6f5a45');things(30,346,120,42,['#c43b2f','#e6e1d2','#3b6a7d','#d9a53a']);
  rect(376,166,112,330,'#f1f1ee');rect(376,266,112,4,'#9a9a96');rect(384,210,6,44,'#8d8d89');rect(384,282,6,60,'#8d8d89');for(let i=0;i<6;i++)rect(400+r()*66,184+r()*60,12,14,['#d44','#48a','#fc5'][i%3]);
 },{rough:.05});
 const food=['#b4382c','#d99a2b','#e9e2cf','#3f7a45','#2f5f8f','#8a3b63','#c9652f','#efd98a','#5b3b28','#dfe7ea'];
 layer(FOOD,()=>rack(6,'#e4e4e0','#8f8c84',food),{rough:.05});
 layer(DRINKS,()=>rack(5,'#5d4a38','#3a2f26',['#2c5a33','#6b3d1c','#7d1f22','#c8a24a','#dfe6e2','#24324a','#93662b','#31493a']),{rough:.05});
 layer(TOOLS,()=>{
  rect(0,0,512,512,'#8b8f8c');rect(0,0,512,240,'#4c6256');for(let y=12;y<236;y+=14)for(let x=8;x<512;x+=14)rect(x,y,2.4,2.4,'#24302a');
  for(let i=0;i<13;i++){const x=20+i*38,h=70+r()*90;rect(x,26,7,h,'#c4c9ca');rect(x-5,24,17,14,'#aeb4b6');if(i%3===0)rect(x-2,26+h*.5,11,h*.5,['#b3261e','#d9a521','#22548a'][i%9/3|0])}
  for(let j=0;j<3;j++){const y=330+j*88;things(0,y,512,62,['#b5381f','#2f6a8c','#d3a21e','#3f7d45','#5f686c','#1f2225','#d8d5cb']);rect(0,y,512,7,'#5a4632')}
 },{rough:.06});
 // The transparent ones hang or stand between the pane and the room.
 const folds=(x,w,n,light,dark,alpha)=>{for(let i=0;i<n;i++)across(x+i*w/n,0,w/n+.5,512,dark+alpha,light+alpha,light+alpha,dark+alpha)};
 layer(TULLE,()=>{folds(0,512,17,'#f5f3ec','#c9c7bf','c8');for(let y=0;y<512;y+=9)rect(0,y,512,1,'#ffffff30');for(let i=0;i<9;i++)for(let k=0;k<3;k++){g.fillStyle='#ffffff66';g.beginPath();g.arc(28+i*57,330+k*52,12,0,2*pi);g.fill()}rect(0,476,512,36,'#ffffff50')},{clear:true});
 layer(DRAPES,()=>{folds(0,512,14,'#efece3','#cfccc3','66');for(const x of [0,384])folds(x,128,5,'#c8a77c','#83623f','ff');rect(0,0,512,20,'#8d6c4aff')},{clear:true});
 layer(BLINDS,()=>{for(let y=0;y<512;y+=25.6){shade(0,y,512,21,'#f3f1ea','#dedbd2','#b9b6ad');rect(0,y+21,512,4.6,'#3b3a36c0')}for(const x of [90,420])rect(x,0,2,512,'#8f8c84')},{clear:true});
 layer(SILL,()=>{ // two metres of window sill: pots with plants, and gaps between them
  const leaf=(x,y,a,l,w,col)=>{g.save();g.translate(x,y);g.rotate(a);g.fillStyle=col;g.beginPath();g.ellipse(0,-l/2,w,l/2,0,0,2*pi);g.fill();g.restore()};
  for(const [x,s,kind] of [[66,1,0],[196,.8,1],[402,1.15,2]]){
   for(let i=0;i<(kind===1?26:34);i++){const col=['#2f5a2c','#3f6f35','#244a26','#578443'][i%4];
    if(kind===0)leaf(x,430,(r()-.5)*1.9,(60+r()*110)*s,7+r()*6,col);
    else if(kind===1)leaf(x+(r()-.5)*86*s,420-r()*90*s,r()*6,34,13,col);
    else leaf(x+(r()-.5)*20,440,(r()-.5)*1.1,(120+r()*130)*s,5+r()*4,col)}
   if(kind===1)for(let i=0;i<13;i++){g.fillStyle=['#c22f48','#e76a86'][i%2];g.beginPath();g.arc(x+(r()-.5)*84,350-r()*36,7,0,2*pi);g.fill()}
   g.fillStyle=['#a4552f','#e3ddd0','#8a4327'][kind];g.beginPath();g.moveTo(x-28*s,424);g.lineTo(x+28*s,424);g.lineTo(x+19*s,512);g.lineTo(x-19*s,512);g.fill();across(x-28*s,424,56*s,88,'#ffffff30','#0000','#00000050');
  }
 },{clear:true});
 layer(WARES,()=>{ // goods standing in a shop window, two metres of it
  rect(0,470,512,42,'#cfc7b6');rect(0,470,512,5,'#fffdf4');
  for(let i=0;i<5;i++){const x=16+i*100,h=46+r()*58;rect(x,470-h,64,h,'#e8e2d2');rect(x,470-h,64,5,'#fff');things(x,470-h,64,70,food)}
  for(let i=0;i<4;i++){const x=70+i*118;g.fillStyle=['#d9a521','#b8322b','#7fa33a','#e2832c'][i];for(let k=0;k<9;k++){g.beginPath();g.arc(x+(k%4)*10-14,462-Math.floor(k/4)*9,7,0,2*pi);g.fill()}rect(x-24,462,48,10,'#8a6538')}
 },{clear:true});

 const map=handOver(new T.DataArrayTexture(data,N,N,LAYERS));
 map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;map.generateMipmaps=true;
 map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;map.anisotropy=ultra?16:4;map.needsUpdate=true;
 return map;
}

// ---- the shader ----
const real=v=>Number.isInteger(v)?v+'.':String(v);
const declare=`
uniform sampler2DArray surfaces;
varying vec2 vSurf;
flat varying vec4 vCell;
const float BUMP[13]=float[13](${depth.map(real)});
float dice(float s,float k){return fract(sin(s*12.9898+k*78.233)*43758.5453);}
vec4 layerAt(vec2 uv,float id,float texels){return textureLod(surfaces,vec3(uv,id),log2(max(1.,texels)));}
/** Share of the frame at p on a pane of this size: rim, mullions, transom or vent. */
float sash(vec2 p,vec2 size,float count,float kind,float soft){
 if(kind>2.5)return 0.;
 float edge=min(min(p.x,size.x-p.x),min(p.y,size.y-p.y)),part=size.x/count;
 float post=abs(mod(p.x+part*.5,part)-part*.5);
 float f=max(1.-smoothstep(.062-soft,.062+soft,edge),1.-smoothstep(.046-soft,.046+soft,post));
 float bar=abs(p.y-size.y*(kind>1.5?.70:.68));
 if(kind>1.5||kind>.5&&p.x>size.x-part)f=max(f,1.-smoothstep(.036-soft,.036+soft,bar));
 return f;
}
/** The room behind a pane. p on the pane in metres, ray into the room (right, up, in), foot the metres of a pixel. */
void lookInside(vec2 p,vec2 size,vec3 ray,float kind,float seed,float foot,float eye,out vec3 day,out vec3 lit){
 bool home=kind<.5,stairs=kind>.5&&kind<1.5,shop=kind>1.5&&kind<3.5,works=kind>3.5&&kind<4.5,office=kind>4.5&&kind<5.5,loggia=kind>6.5;
 float deep=loggia?1.15:stairs?2.3:shop?2.7:works?4.6:3.6;
 float low=size.y>1.95?-.06:-.84,high=size.y+(size.y>1.95?.12:.40),spare=shop||loggia?.12:.45+.7*dice(seed,1.);
 vec3 far=vec3(ray.x>0.?size.x+spare-p.x:p.x+spare,ray.y>0.?high-p.y:p.y-low,deep)/max(abs(ray),vec3(1e-4));
 float t=min(far.x,min(far.y,far.z));
 vec3 hit=vec3(p,0.)+ray*t;
 float spread=foot*(1.+t/eye)*${ultra?'512.':'256.'},wide=size.x+2.*spare,up=(hit.y-low)/(high-low);
 float tone=dice(seed,2.);
 vec3 paper=tone<.3?vec3(.62,.54,.40):tone<.55?vec3(.50,.55,.47):tone<.8?vec3(.66,.62,.54):vec3(.58,.44,.38);
 if(!home)paper=stairs?mix(vec3(.62,.60,.54),vec3(.28,.40,.36),step(up,.46)):works?vec3(.50,.51,.48):vec3(.70,.70,.66);
 vec3 seen=paper;
 if(t==far.y)seen=ray.y>0.?vec3(.78,.77,.73):shop?vec3(.46,.44,.40):works?vec3(.33,.33,.31):vec3(.34,.22,.13);
 else if(t==far.z){
  vec2 at=vec2((hit.x+spare)/wide,up);
  if(home)seen=layerAt(tone<.62?at:vec2(1.-at.x,at.y),dice(seed,4.)<.66?${real(ROOM)}:${real(KITCHEN)},spread/wide).rgb*mix(vec3(1.),paper*1.7,.45);
  else if(shop)seen=layerAt(vec2(hit.x*.5+tone,up),kind<2.5?${real(FOOD)}:${real(DRINKS)},spread*.5).rgb;
  else if(works)seen=layerAt(vec2(hit.x*.4+tone,up),${real(TOOLS)},spread*.4).rgb;
  else if(office)seen=mix(paper,layerAt(at,${real(ROOM)},spread/wide).rgb,.7);
 }else if(shop)seen=layerAt(vec2(hit.z*.5+tone,up),kind<2.5?${real(FOOD)}:${real(DRINKS)},spread*.5).rgb;
 // Daylight falls in through the window and is soon gone. After dark a lamp hangs from the ceiling.
 day=seen*(.05+.42*exp(-hit.z*.62)*(ray.y<0.&&t==far.y?1.25:1.));
 vec3 lamp=vec3(size.x*.5,high-(shop||works?.12:.42),deep*.5),away=hit-lamp;
 lit=seen*(.16+1.15/(1.+dot(away,away)*(shop||works?.16:.42)));
 vec3 to=lamp-vec3(p,0.);float along=dot(to,ray),miss=length(to-ray*along);
 if(along<t&&!stairs&&!loggia)lit+=vec3(1.,.86,.62)*2.2*(1.-smoothstep(.07,.07+foot+.05,shop||works?length((to-ray*along)*vec3(.12,1.,1.)):miss));
 // What hangs or stands right behind the glass.
 vec2 q=p+ray.xy*(.13/max(ray.z,.05)),n=q/size;
 float c=dice(seed,3.),near=foot*${ultra?'512.':'256.'};
 vec4 veil=vec4(0.);
 if(home||loggia&&c>.55){
  if(c<.30)veil=layerAt(vec2(q.x*.5+tone,n.y),${real(TULLE)},near*.5);
  else if(c<.62)veil=layerAt(vec2(clamp(n.x,.004,.996),n.y),${real(DRAPES)},near*.5);
  else if(c<.76)veil=layerAt(q*vec2(.5,1.),${real(BLINDS)},near)*step(1.-(.15+.8*dice(seed,5.)),n.y);
  else if(c<.90)veil=layerAt(vec2(q.x*.5+tone,n.y*1.8),${real(TULLE)},near*.5)*step(n.y,.55);
  if(dice(seed,6.)<.46&&n.y<.75){
   vec4 pot=layerAt(vec2(q.x*.5+tone,q.y*.95),${real(SILL)},near*.5);
   pot.a*=step(q.y,1.04);veil=mix(veil,vec4(pot.rgb,1.),pot.a);
  }
 }else if(office){veil=layerAt(q*vec2(.5,1.),${real(BLINDS)},near)*step(.35+.4*tone,n.y);}
 else if(shop&&size.y>.9){
  vec2 w=p+ray.xy*(.34/max(ray.z,.08));
  veil=layerAt(vec2(w.x*.5+tone,(w.y+.02)*.62),${real(WARES)},near*.62);veil.a*=step(w.y,1.55);
 }
 day=mix(day,veil.rgb*.80,veil.a);lit=mix(lit,veil.rgb*vec3(.62,.56,.46),veil.a*.85);
}
`;
let shared=null;
/** The one material. It needs the attributes of dress() and glaze(). */
export function surfaces(){
 if(shared)return shared;
 const map=pictures(),material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
 material.onBeforeCompile=s=>{
  s.uniforms.surfaces={value:map};
  s.vertexShader='attribute vec2 surf;attribute vec4 cell;varying vec2 vSurf;flat varying vec4 vCell;\n'+s.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\nvSurf=surf;vCell=cell;');
  s.fragmentShader=declare+s.fragmentShader.replace('#include <color_fragment>',`
   float slot=vCell.x<${GLASS-.5}?vCell.x:0.,glassy=0.;vec3 glowing=vec3(0.);
   {
    vec2 gx=dFdx(vSurf),gy=dFdy(vSurf);vec3 px=dFdx(vViewPosition),py=dFdy(vViewPosition);
    vec4 skin=textureGrad(surfaces,vec3(vSurf,slot),gx,gy);
    diffuseColor.rgb*=vColor;
    if(vCell.x<${GLASS-.5}){
     diffuseColor.rgb*=skin.rgb;
     // The inside of an open building has lamps of its own.
     glowing=diffuseColor.rgb*(vCell.w/255.)*(.10+1.25*nightState[0].x)*vec3(1.,.93,.78);
    }else{
     float code=vCell.x-${GLASS}.,kind=mod(code,8.),split=floor(code/8.),seed=vCell.w+vCell.y*.31;
     vec2 size=vCell.yz*.025;
     vec3 spot=vViewPosition*mat3(viewMatrix),eye=-normalize(spot);
     vec3 out3=normalize(cross(px,py))*mat3(viewMatrix);out3*=sign(dot(out3,spot));out3.y=0.;out3=normalize(out3);
     vec3 along=vec3(out3.z,0.,-out3.x),ray=vec3(dot(eye,along),eye.y,max(.03,-dot(eye,out3)));
     float far=length(vViewPosition),foot=max(length(px),length(py)),soft=clamp(foot*.6,.0015,.05);
     float count=1.+mod(split,4.),bars=floor(split/4.);
     float frame=sash(vSurf,size,count,bars,soft);
     // The glass lies four centimetres behind the face of the frame.
     vec2 deeper=vSurf+ray.xy/ray.z*.04;
     float edge=max(frame,sash(deeper,size,count,bars,soft)),shade=sash(vSurf+vec2(.03,.045),size,count,bars,.03);
     vec3 day,lit;
     lookInside(deeper,size,ray,kind,seed,foot,far,day,lit);
     day*=1.-.35*shade;
     vec3 rim=diffuseColor.rgb*skin.rgb;
     diffuseColor.rgb=mix(mix(day,rim*.50,edge),rim,frame);
     glassy=1.-edge;
     float chance=dice(seed,7.),on=kind<.5||kind>6.5?step(chance,nightState[2].y):kind<1.5?nightState[2].y*step(.35,chance)*.8:kind>5.5?0.:nightState[0].z*(kind<3.5?1.:.8);
     float hue=dice(seed,8.);
     vec3 warmth=kind>1.5?vec3(1.,.93,.80):hue<.72?vec3(1.,.66,.33):hue<.92?vec3(1.,.82,.56):vec3(.46,.62,1.);
     glowing=lit*warmth*glassy*on*(kind>1.5?1.05:.85+.5*dice(seed,9.))+lit*glassy*(kind>1.5&&kind<4.5?.10:0.);
    }
   }`).replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=glowing;');
 };
 return shared=townFinish(material,{key:'surfaces',uv:'vSurf',tap:p=>`vec4(textureGrad(surfaces,vec3(${p},slot),gx,gy).a)`,
  depth:`(vCell.x<${GLASS-.5}?BUMP[int(slot)]:0.)`,glass:'glassy',tilt:'fract(vCell.w*.618)',metal:`(vCell.x>${SHEET-.5}&&vCell.x<${SHEET+.5}?.8:vCell.x<.5?.35:0.)`,
  grime:`(vCell.x<${GLASS-.5}&&vCell.w<.5?.2:0.)`});
}

// ---- geometry for it ----
const tint=new T.Color();
function cells(count,a,b,c,d){const out=new Uint8Array(count*4);for(let i=0;i<count*4;i+=4){out[i]=a;out[i+1]=b;out[i+2]=c;out[i+3]=d}return out}
function paintAll(g,color){
 tint.set(color);const n=g.attributes.position.count,rgb=new Uint8Array(n*3),r=Math.round(tint.r*255),b=Math.round(tint.g*255),l=Math.round(tint.b*255);
 for(let i=0;i<n*3;i+=3){rgb[i]=r;rgb[i+1]=b;rgb[i+2]=l}
 g.setAttribute('color',new T.BufferAttribute(rgb,3,true));
}
function indexed(g){if(!g.index)g.setIndex(Array.from({length:g.attributes.position.count},(_,i)=>i));return g}
/**
 * Gives a finished piece its surface. The picture lies on it in metres, along the axis it faces, so it has to be
 * in place already. `scale` makes the picture finer, `inside` 0..1 is the light of the building's own lamps.
 */
export function dress(g,color,surface=PAINT,{scale=1,inside=0,turn=false}={}){
 indexed(g);if(!g.attributes.normal)g.computeVertexNormals();
 const {position:p,normal:n}=g.attributes,uv=new Float32Array(p.count*2),k=scale/size[surface];
 for(let i=0;i<p.count;i++){
  const a=Math.abs(n.getX(i)),b=Math.abs(n.getY(i)),c=Math.abs(n.getZ(i));
  let u=a>c&&a>b?p.getZ(i):p.getX(i),v=b>a&&b>c?p.getZ(i):p.getY(i);
  if(turn)[u,v]=[v,u];
  uv[i*2]=u*k;uv[i*2+1]=v*k;
 }
 g.deleteAttribute('uv');g.setAttribute('surf',new T.BufferAttribute(uv,2));
 g.setAttribute('cell',new T.BufferAttribute(cells(p.count,surface,0,0,Math.round(inside*255)),4));paintAll(g,color);
 return g;
}
/** Turns a PlaneGeometry of w by h metres into a pane with a room behind it. `color` is that of its frame. */
export function glaze(g,w,h,color,kind=HOME,split=0,seed=Math.random()){
 const {uv}=g.attributes,out=new Float32Array(uv.count*2);
 for(let i=0;i<uv.count;i++){out[i*2]=uv.getX(i)*w;out[i*2+1]=uv.getY(i)*h}
 g.deleteAttribute('uv');g.setAttribute('surf',new T.BufferAttribute(out,2));
 g.setAttribute('cell',new T.BufferAttribute(cells(uv.count,...paneCell(w,h,kind,split,seed)),4));paintAll(g,color);
 return indexed(g);
}
/** The four numbers of a pane, for those who build their faces themselves. */
export const paneCell=(w,h,kind,split,seed)=>[GLASS+kind+split*8,Math.min(255,Math.round(w*40)),Math.min(255,Math.round(h*40)),1+Math.floor(seed*254)];
/** Repeats of a surface per metre. */
export const perMetre=surface=>1/size[surface];
/** A sheet of paper or a plate on a PlaneGeometry. `layer` is PLATES or PRINTS, `i` its place in the picture. */
export function paper(g,i,layer=PRINTS,inside=0){
 const {uv}=g.attributes,out=new Float32Array(uv.count*2);
 for(let k=0;k<uv.count;k++){out[k*2]=(i%4+.01+.98*uv.getX(k))/4;out[k*2+1]=1-((i>>2)+.01+.98*(1-uv.getY(k)))/4}
 g.deleteAttribute('uv');g.setAttribute('surf',new T.BufferAttribute(out,2));
 g.setAttribute('cell',new T.BufferAttribute(cells(uv.count,layer,0,0,Math.max(1,Math.round(inside*255))),4));paintAll(g,0xffffff);
 return indexed(g);
}
