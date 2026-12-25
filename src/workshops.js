import {addLamp} from './night.js';
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {H} from './height.js';
import {townFinish} from './facade-light.js';
import {winter} from './season.js';
import {light} from './device.js';
import {shops,isFuel,isLot,isRow,bays,spot,lampsOf} from './places.js';
import {lots} from './career.js';
import {makeCar} from './cars.js';
import {paints} from './paints.js';
import {friend} from './marker.js';
import {kingsLot,kingsSigns} from './kings.js';
import {garageRow,rowLot} from './garages.js';
import * as K from './surfaces.js';
import * as parts from './workshop-parts.js';

// The workshops and filling stations from places.js. One lot is one vertex-coloured mesh,
// one printed mesh for its signs and one for its lamps. Lengths are in lot axes:
// u to the right, y above the ground, v ahead of the parked car.
const pi=Math.PI,round=n=>light?Math.max(8,Math.round(n*.5)):n;

function builder(shop){
 const base=H(shop.x,shop.z),solid=[],lamp=[],print=[],tint=new T.Color();
 const ground=(u,v)=>H(...spot(shop,u,v))-base;
 /** Sideways slope of the ground across the rolling road. */
 const lean=v=>Math.atan((ground(2,v)-ground(-2,v))/4);
 function add(g,color,u,y,v,{ry=0,rx=0,rz=0,fixed=false,s,scale,inside,turn}={}){
  g=g.index&&!K.rich?g.toNonIndexed():g;g.deleteAttribute('uv');
  if(rx||rz||ry)g.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,ry,rz,'YXZ')));
  g.translate(u,y+(fixed?0:ground(u,v)),-v);
  if(K.rich){solid.push(K.dress(g,color,s??(color===concrete?K.CONCRETE:K.PAINT),{scale,inside,turn}));return}
  tint.setHex(color);const n=g.attributes.position.count,c=new Float32Array(n*3);
  for(let i=0;i<n;i++)c.set([tint.r,tint.g,tint.b],i*3);
  g.setAttribute('color',new T.BufferAttribute(c,3));solid.push(g);
 }
 const box=(color,u,y,v,w,h,d,o)=>add(new T.BoxGeometry(w,h,d),color,u,y,v,o);
 const cyl=(color,u,y,v,r,h,o={})=>add(new T.CylinderGeometry(o.top??r,r,h,round(o.n||18)),color,u,y,v,o);
 /** A lit surface: neon, tube or floodlight. */
 const glow=(u,y,v,w,h,d,color=0xffffff,fixed=false)=>{
  const g=new T.BoxGeometry(w,h,d).toNonIndexed(),n=g.attributes.position.count,c=new Float32Array(n*3);g.deleteAttribute('uv');g.translate(u,y+(fixed?0:ground(u,v)),-v);
  tint.setHex(color);for(let i=0;i<n;i++)c.set([tint.r,tint.g,tint.b],i*3);g.setAttribute('color',new T.BufferAttribute(c,3));lamp.push(g);
 };
 // The rest is for computers. Heights are absolute there: a pane of glass with a room behind it, a paper from surfaces.js, a loose triangle.
 let seeds=Math.abs(shop.x*7+shop.z*3)|0;
 const flat=(g,w,h,u,y,v,ry)=>{if(ry)g.rotateY(ry);g.translate(u,y,-v);solid.push(g)};
 const pane=(u,y,v,w,h,ry,color,kind,split)=>flat(K.glaze(new T.PlaneGeometry(w,h),w,h,color,kind,split,(seeds=(seeds*53+17)%251)/251),w,h,u,y,v,ry);
 const paper=(i,u,y,v,w,h,ry=0)=>flat(K.paper(new T.PlaneGeometry(w,h),i),w,h,u,y,v,ry);
 const tri=(color,points)=>add(new T.BufferGeometry().setFromPoints(points.map(([u,y,v])=>new T.Vector3(u,y,-v))),color,0,0,0,{fixed:true});
 /** Printed board. `part` is its place in the picture; it faces the road side unless turned. */
 const sign=([a,b,c,d],u,y,v,w,h,ry=0)=>{
  const g=new T.PlaneGeometry(w,h),uv=g.attributes.uv;
  for(let i=0;i<uv.count;i++)uv.setXY(i,a+(c-a)*uv.getX(i),1-(d+(b-d)*uv.getY(i)));
  g.rotateY(ry);g.translate(u,y+ground(u,v),-v);print.push(g);
 };
 return {box,cyl,add,glow,sign,pane,paper,tri,ground,lean,solid,lamp,print,base};
}

// Parts of the sign picture: left, top, right, bottom.
const MAIN=[0,0,1,.25],TOTEM=[0,.25,.5,.75],POSTER=[.5,.25,1,.75],STRIP=[0,.75,1,.875],SMALL=[0,.875,1,1];
const looks={ // `neon` is the colour of the tubes around the board
 turbo:{neon:0xff4a2a,wall:0x9aa7ad,trim:0xc2402c,back:'#a32a1c',ink:'#fff4df',slogan:'JA NESVILPJ, TAD NEVELK',poster:['TURBO','remonts','maiņa','svilpes skaņošana'],strip:'TURBĪNAS · INTERKŪLERI · SVILPES'},
 sprauslas:{neon:0x4ab8ff,wall:0xb9b09a,trim:0x2f6a8c,back:'#1f5675',ink:'#f4fbff',slogan:'SMIDZINĀM LĪDZ PĒDĒJAM PILIENAM',poster:['SPRAUSLAS','pārbaude','lielāki caurumi','tīra sirdsapziņa'],strip:'SPRAUSLAS · SŪKŅI · FILTRI'},
 krasotava:{neon:0xb06bff,wall:0xd3cfc2,trim:0x5b2f86,back:'#43216a',ink:'#ffe7a6',slogan:'RŪSA NAV KRĀSA',poster:['KRĀSA','visās krāsās','rūsas labošana','muša par brīvu'],strip:'KRĀSOŠANA · METINĀŠANA · ŠPAKTELE'},
 garazas:{neon:0x4dffc0,wall:0xc9c3b4,trim:0x2c6a5a,back:'#1c4a3f',ink:'#eafff6',slogan:'TAVI AUTO ZEM VIENA JUMTA',poster:['6','garāžas','tikai tavējie','svilpes dzird bez maksas'],strip:'GARĀŽAS'},
 gatis:{neon:0x5dff74,wall:0x6f7b72,trim:0x2a332d,back:'#17211b',ink:'#8dff9a',slogan:'ČIPOJU VISU, IZŅEMOT KARTUPEĻUS',poster:['JAUDAS','STENDS','ZS un Nm','garantija līdz vārtiem'],strip:'ČIPOŠANA · JAUDAS STENDS · ALI'},
 placis1:{neon:0x8dff7a,wall:0xb7b09c,trim:0x365531,back:'#29482a',ink:'#fbf6e2',slogan:'LĒTI, BET BRAUC',poster:['LĒTI','no '+Math.min(...lots[0].cars.map(c=>c.price))+' €','pirmais auto','rūsa par brīvu'],strip:'PĒRKU · PĀRDODU · IEMAINU'},
 placis2:{neon:0x5a9cff,wall:0xa3adb3,trim:0x1f4e86,back:'#1b3f70',ink:'#f4f9ff',slogan:'NO SERVISA PA TAISNO UZ PLACI',poster:['AUTO','pārbaudīti','abos servisos','gandrīz bez skrāpējumiem'],strip:'PĀRBAUDĪTI AUTO · GARANTIJA LĪDZ APLIM'},
 placis3:{neon:0xffb640,wall:0x3a3f45,trim:0xc79a3a,back:'#16181c',ink:'#f1c866',slogan:'TIKAI TIEM, KAS PROT BRAUKT',poster:['TOP','klase','līdz Stage 2','vājiem nerviem neder'],strip:'JAUDA · STAGE 2 · AIZMUGURES PIEDZIŅA'}
};
function picture(shop){
 const size=light?512:1024,k=size/1024,c=document.createElement('canvas');c.width=c.height=size;
 const g=c.getContext('2d');g.scale(k,k);
 if(isFuel(shop))kingsSigns(g);
 else garageSigns(g,shop);
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;return map;
}
function garageSigns(g,shop){
 const look=looks[shop.id];
 const [,kind,name]=/^(.*?)“(.*)”$/.exec(shop.name)||[,'',shop.name];
 const text=(s,x,y,font,color,width,align='center')=>{g.font=font;g.fillStyle=color;g.textAlign=align;g.textBaseline='middle';g.fillText(s,x,y,width)};
 const board=(x,y,w,h)=>{g.fillStyle=look.back;g.fillRect(x,y,w,h);g.strokeStyle=look.ink;g.lineWidth=6;g.strokeRect(x+11,y+11,w-22,h-22)};
 const face='Bahnschrift,"Segoe UI",Roboto,Arial,sans-serif';
 board(0,0,1024,256);
 if(kind)text(kind.trim().toUpperCase(),512,56,'600 42px '+face,look.ink,930);
 text(name.toUpperCase(),512,kind?132:104,'800 '+(kind?104:128)+'px '+face,look.ink,930);
 text(look.slogan,512,kind?212:200,'600 36px '+face,look.ink,930);
 board(0,256,512,512);
 text(name.toUpperCase(),256,340,'800 74px '+face,look.ink,440);
 text(shop.id==='turbo'?'TURBO':shop.id==='sprauslas'?'SPRAUSLAS':shop.id==='krasotava'?'KRĀSO':isLot(shop)?'AUTO PLACIS':isRow(shop)?'6 GARĀŽAS':'ČIPOŠANA',256,440,'700 62px '+face,look.ink,420);
 text(shop.id==='gatis'?'ja esmu':'atvērts',256,512,'600 44px '+face,look.ink,420);
 g.fillStyle=look.ink;g.beginPath();for(const [x,y] of [[96,632],[290,632],[290,580],[424,664],[290,746],[290,696],[96,696]])g.lineTo(x,y);g.fill();
 g.fillStyle='#f1ecdc';g.fillRect(512,256,512,512);g.fillStyle=look.back;g.fillRect(512,256,512,150);
 text(look.poster[0],768,334,'800 100px '+face,look.ink,470);
 text(look.poster[1],768,480,'800 96px '+face,'#1c2422',470);text(look.poster[2],768,592,'600 58px '+face,'#1c2422',470);text(look.poster[3],768,686,'600 46px '+face,'#8a2a1c',470);
 g.fillStyle=look.back;g.fillRect(0,768,1024,128);text(look.strip,512,834,'700 62px '+face,look.ink,980);
 g.fillStyle='#0a1210';g.fillRect(0,896,1024,128);text(shop.id==='gatis'?'0 ZS · 0 Nm · GATAVS':'ATVĒRTS',512,962,'800 78px '+face,'#7dff8c',980);
}

const concrete=0x8f9088,steel=0x5f686c,dark=0x23282b,rubber=0x17181a;
/** Metal cladding: a box with standing ribs on the faces that can be seen. */
function hall(b,u,v,U,V,h,color,trim){
 const w=U-u,d=V-v,cu=(u+U)/2,cv=(v+V)/2;
 b.box(color,cu,h/2-.3,cv,w,h+.6,d);
 if(!light)for(const f of [v-.02,V+.02])for(let x=u+.25;x<U;x+=.5)b.box(color,x,h/2,f,.07,h,.05);
 if(!light)for(const f of [u-.02,U+.02])for(let z=v+.25;z<V;z+=.5)b.box(color,f,h/2,z,.05,h,.07);
 b.box(trim,cu,h+.1,cv,w+.35,.24,d+.35);b.box(0x4a4f50,cu,h+.24,cv,w+.05,.06,d+.05);
 // The footing reaches the lowest corner, for the halls that stand on a slope.
 const low=Math.min(-.17,...[[u,v],[U,v],[U,V],[u,V]].map(p=>b.ground(...p)-b.ground(cu,cv)))-.2;
 b.box(concrete,cu,(low+.13)/2,cv,w+.25,.13-low,d+.25);
}
/** Sectional door; `open` is the share that is rolled up. */
function door(b,u,v,w,h,open=0){
 b.box(0x111314,u,h/2,v-.01,w,h,.06);
 const n=6;
 for(let i=0;i<n;i++){const y=h-(i+.5)*h/n;if(i/n<1-open)b.box(i%2?0xc9cdca:0xd6dad7,u,y+0,v-.05,w-.08,h/n-.03,.05)}
 for(const s of [-1,1])b.box(dark,u+s*(w/2+.05),h/2,v-.05,.1,h,.09);
 b.box(dark,u,h+.05,v-.05,w+.2,.1,.09);
}
function window_(b,u,y,v,w,h){b.box(0xe2e5e2,u,y,v-.03,w+.14,h+.14,.05);b.box(0x1b2a33,u,y,v-.06,w,h,.03);b.box(0xe2e5e2,u,y,v-.075,.05,h,.02)}
const tyres=(b,u,v,n)=>{for(let i=0;i<n;i++)b.add(new T.TorusGeometry(.23,.095,light?5:8,round(18)),rubber,u+(i%2)*.05,.1+i*.19,v,{rx:pi/2})};
const barrel=(b,u,v,color)=>{b.cyl(color,u,.44,v,.29,.88);for(const y of [.28,.6])b.cyl(color,u,y,v,.305,.03)};
function totem(b,w=2.4,y=3.3){
 for(const u of [7.75,10.05])b.box(steel,u,y/2,-9.2,.14,y+.4,.14);
 b.box(dark,8.9,y+.05,-9.2,w+.16,w+.16,.16);b.sign(TOTEM,8.9,y+.05,-9.29,w,w);b.sign(TOTEM,8.9,y+.05,-9.11,w,w,pi);
 b.glow(8.9,y+w/2+.2,-9.35,1.7,.07,.12);
}
/** A turbocharger as tall as a man on a post. */
function snail(b,u,v){
 b.cyl(steel,u,.9,v,.11,1.8);b.box(concrete,u,.05,v,1.1,.3,1.1);
 const y=2.35,curl=[];
 for(let i=0;i<=26;i++){const a=i/26*pi*1.9,r=.34+.016*i;curl.push([a,r])}
 for(let i=1;i<curl.length;i++){const [a,r]=curl[i],s=.13+.0062*i;b.add(new T.CylinderGeometry(s,s,.17,round(12)),0xb9bfc2,u+Math.cos(a)*r,y+Math.sin(a)*r,v-.28,{rz:a})}
 b.cyl(0xb9bfc2,u+.74,y+.3,v-.28,.29,.8,{top:.3});
 b.cyl(0xc9ced0,u,y,v-.42,.33,.34,{rx:pi/2});b.cyl(0x101314,u,y,v-.6,.27,.02,{rx:pi/2});
 for(let i=0;i<9;i++)b.box(0xd7dcde,u+Math.cos(i*pi/4.5)*.14,y+Math.sin(i*pi/4.5)*.14,v-.62,.24,.03,.03,{rz:i*pi/4.5+.35});
 b.cyl(0x7d5a43,u,y,v+.12,.17,.5,{rx:pi/2});b.cyl(0x8a4a30,u,y,v+.42,.47,.3,{rx:pi/2});b.cyl(0x54382b,u,y,v+.62,.26,.2,{rx:pi/2});
}
/** An injector three metres long with its spray. */
function injector(b,u,v){
 b.box(concrete,u,.05,v,1.1,.3,1.1);
 for(const [y,r,h,top,color] of [[3.55,.2,.5,.2,0x24282b],[3.15,.3,.35,.3,0xb58a3a],[2.55,.24,.9,.24,0xc4c9cb],[1.95,.33,.35,.33,0x8f979a],[1.45,.17,.7,.2,0xc4c9cb],[1.02,.06,.2,.14,0xd9b25a]])b.cyl(color,u,y,v,r,h,{top});
 for(const s of [-1,1])b.box(steel,u+s*.42,1.2,v,.09,2.5,.09);b.box(steel,u,2.4,v,.95,.09,.12);
 b.cyl(0xb58a3a,u+.33,2.75,v,.07,.5,{rz:pi/2});
 for(let i=0;i<7;i++)b.cyl(0x9fd0e6,u+(i-3)*.075,.62,v+((i*3)%7-3)*.04,.013,.66,{rz:(i-3)*.2});
}

/** A spray can three metres tall, colour cards and a wing that came too late. */
function sprayCan(b,u,v){
 b.box(concrete,u,.05,v,1.3,.3,1.3);
 b.cyl(0x5b2f86,u,1.45,v,.5,2.5,{n:24});b.cyl(0xe3b23a,u,1.5,v,.507,.75,{n:24});for(const y of [.24,2.7])b.cyl(0xc4c9cb,u,y,v,.53,.09,{n:24});
 b.cyl(0xc4c9cb,u,2.88,v,.5,.3,{top:.25,n:24});b.cyl(0xe8e6dc,u,3.18,v,.15,.32);b.cyl(0x17181a,u,3.23,v-.15,.05,.08,{rx:pi/2});
 paints.forEach((p,i)=>b.box(new T.Color(p.color).getHex(),3.55+(i%7)*.42,.55+Math.floor(i/7)*.52,5.22,.38,.46,.05));
 b.box(0x6b3a1e,7.2,.5,8.4,.06,.95,1.5,{rz:.3});b.box(0x3f2113,7.24,.3,8.0,.07,.4,.5,{rz:.3});
}

function garageLot(b,shop,look){
 if(K.rich){parts.garage(b,shop,{...look,parts:{MAIN,STRIP,POSTER,SMALL}});totem(b);(shop.id==='turbo'?snail:shop.id==='krasotava'?sprayCan:injector)(b,-9.4,-8.6);return}
 hall(b,-6.4,5.3,6.4,10.9,4.0,look.wall,look.trim);
 door(b,-3.1,5.3,3.4,2.9,shop.id==='turbo'?.5:0);door(b,1.0,5.3,3.4,2.9,shop.id==='turbo'?0:.35);
 const paintShop=shop.id==='krasotava';
 if(!paintShop){b.box(0x3b4a52,4.55,1.05,5.24,.95,2.1,.06);b.sign(SMALL,4.55,2.35,5.18,1.1,.14);window_(b,5.65,1.6,5.29,.8,1.0)}
 b.box(dark,-.2,4.62,5.12,7.9,1.98,.14);b.sign(MAIN,-.2,4.62,5.04,7.7,1.88);b.sign(STRIP,-1.05,3.3,5.2,7.2,.42);
 b.sign(POSTER,6.46,1.9,8,1.7,1.7,pi/2);
 for(const u of [-4,4]){b.box(dark,u,3.72,4.95,.36,.1,.5);b.glow(u,3.66,4.85,.3,.04,.3)}
 totem(b);
 tyres(b,-7.7,7.0,5);tyres(b,-8.35,7.1,3);tyres(b,-8.1,7.65,4);
 barrel(b,6.9,5.9,0x2f5f8c);barrel(b,7.5,6.2,0x9b3a2c);
 (shop.id==='turbo'?snail:paintShop?sprayCan:injector)(b,-9.4,-8.6);
}
function gatisLot(b,shop,look){
 if(K.rich){parts.gatis(b,shop,{...look,parts:{MAIN,STRIP,POSTER,SMALL}});rolls(b);stands(b);totem(b);return}
 const W=look.wall;
 // The open bay with the rolling road.
 for(const s of [-1,1]){b.box(W,s*3.58,1.5,1.2,.12,3.6,8.9);if(!light)for(let v=-3;v<5.6;v+=.5)b.box(W,s*3.65,1.65,v,.05,3.3,.07)}
 b.box(W,0,1.5,5.66,7.28,3.6,.12);b.box(0x3f4648,0,3.38,1.15,7.7,.14,9.5);b.box(look.trim,0,3.38,-3.62,7.8,.34,.1);
 for(let i=0;i<4;i++)b.box(steel,0,3.24,-2.6+i*2.5,7.1,.12,.12);
 b.box(dark,0,4.42,-3.5,7.5,1.95,.14);b.sign(MAIN,0,4.42,-3.6,7.3,1.84);
 // Office at its side.
 hall(b,3.75,-2.9,9.4,5.5,2.8,0x7f8a80,look.trim);
 b.box(0x3b3027,4.7,1.02,-2.95,.92,2.04,.06);window_(b,6.9,1.55,-2.9,1.9,1.0);b.sign(STRIP,6.75,2.5,-3.02,5.0,.42);
 b.sign(POSTER,9.47,1.5,1.4,1.7,1.7,pi/2);
 // Workbench, tool board, screen and fan inside.
 b.box(0x6b4b30,-2.2,.92,5.2,2.3,.08,.7);for(const u of [-3.2,-1.2])b.box(steel,u,.45,5.2,.07,.9,.6);
 b.box(0xa02c22,2.6,.55,5.2,1.0,1.1,.55);if(!light)for(let i=0;i<5;i++)b.box(0xd6d9d8,2.6,.2+i*.2,4.9,.86,.02,.02);
 b.box(0x2b3a34,-2.2,1.85,5.58,2.1,1.0,.04);if(!light)for(let i=0;i<9;i++)b.box(0xb7bec0,-3.05+i*.21,1.9+(i%3)*.05,5.54,.035,.3+.09*(i%4),.02);
 b.box(dark,2.3,1.95,5.5,1.75,1.05,.1);b.sign(SMALL,2.3,2.18,5.43,1.6,.24);b.sign(POSTER,2.3,1.77,5.43,.55,.55);
 b.box(dark,0,.32,4.35,1.7,.5,.12);b.add(new T.TorusGeometry(.62,.07,light?6:10,round(30)),0xd8a11c,0,1.0,4.3);
 for(let i=0;i<4;i++)b.box(0xd8a11c,0,1.0,4.22,1.24,.018,.02,{rz:i*pi/4});b.cyl(dark,0,1.0,4.3,.13,.22,{rx:pi/2});
 // Two tubes on the ceiling.
 for(const u of [-1.7,1.7]){b.box(0xd8dcd9,u,3.2,1,.24,.05,3.2);b.glow(u,3.15,1,.12,.05,3)}
 b.box(dark,6.6,2.86,-3.2,.36,.1,.5);b.glow(6.6,2.8,-3.35,.3,.04,.3);
 rolls(b);stands(b);
 // The bonnet leans against the wall.
 b.box(0x26302b,-4.0,.62,-1.8,.05,1.2,1.35,{rz:.18});tyres(b,-4.3,3.2,4);tyres(b,-4.95,3.5,2);
 b.box(0x8a6a3e,4.0,.16,-3.7,.42,.3,.3);b.cyl(0x4b2f12,3.9,.4,-3.7,.035,.22,{n:8});b.cyl(0x4b2f12,4.1,.4,-3.65,.035,.22,{n:8});
 barrel(b,8.9,-3.6,0x35523f);
 // A chip the size of a table on the roof of the office.
 b.box(0x14181a,6.6,3.3,-1.2,2.0,.36,2.0);for(let i=0;i<6;i++)for(const s of [-1,1]){b.box(0xc4b27a,6.6+(i-2.5)*.32,3.16,-1.2+s*1.12,.12,.08,.36);b.box(0xc4b27a,6.6+s*1.12,3.16,-1.2+(i-2.5)*.32,.36,.08,.12)}
 totem(b);
}
/** Floor plates with the pits of the rollers left dark. They lean with the ground across the bay. */
function rolls(b){
 const plate=(color,u,v,w,d,lift)=>{const n=Math.ceil(d);for(let i=0;i<n;i++)b.box(color,u,lift-.1,v-d/2+(i+.5)*d/n,w,.2,d/n+.01,{rz:b.lean(v)})};
 plate(0x7c7e79,0,1.15,7,8.8,.012);
 for(const v of [-1.36,1.36]){plate(0xd3a21e,0,v,4.2,1.1,.017);plate(0x0d0f10,0,v,4.0,.92,.022);plate(0x596164,0,v,.7,.92,.028)}
}
/** The dead Golf waits on stands with its engine on a hoist. */
function stands(b){
 for(const [u,v] of [[-7.6,.25],[-6.4,.25]]){b.cyl(0xb5381f,u,.1,v,.05,.42,{n:8});b.box(0xb5381f,u,.02,v,.3,.04,.3)}
 b.box(0xc8881c,-6.0,1.0,2.6,.1,2.0,.1);b.box(0xc8881c,-6.45,2.0,2.2,1.3,.1,.1,{ry:.7});b.box(0xc8881c,-6.2,.08,2.6,1.1,.09,1.1);
 b.cyl(dark,-6.95,1.75,1.8,.012,.5,{n:6});b.box(0x5b6063,-6.95,1.2,1.8,.55,.42,.42);b.box(0x2b2f31,-6.95,1.45,1.8,.5,.12,.34);for(let i=0;i<4;i++)b.cyl(0x8f979a,-7.14+i*.13,1.54,1.8,.03,.08,{n:8});b.cyl(0x8a4a30,-6.65,1.2,1.5,.11,.14,{rx:pi/2});
}
/** A car lot: an office, strings of flags and a price on every car. The cars themselves come later. */
function carLot(b,shop,look){
 if(K.rich){parts.lot(b,shop,{...look,parts:{MAIN,STRIP,POSTER,SMALL}},bays);totem(b);return}
 hall(b,5.7,5.7,10.5,9.9,2.7,look.wall,look.trim);
 b.box(0x3b3027,6.6,1.02,5.62,.92,2.04,.06);window_(b,8.8,1.5,5.7,1.9,1.1);b.sign(STRIP,8.1,2.5,5.58,4.4,.37);
 b.box(dark,8.1,3.75,5.75,4.9,1.32,.14);b.sign(MAIN,8.1,3.75,5.67,4.7,1.18);b.sign(POSTER,5.6,1.5,7.8,1.7,1.7,-pi/2);
 // A frame with floodlights behind the cars, and flags between its posts.
 const posts=[-10.9,-5.9,-.9,4.1],colours=[0xc2402c,0xe3b23a,0x2f6a8c,0xe8e6dc,0x3f7d45];
 for(const u of posts)b.cyl(steel,u,1.95,11.3,.06,4.3,{n:8});
 b.box(steel,-3.4,4.05,11.3,15.1,.06,.06);
 if(!light)for(let i=0;i<30;i++)b.box(colours[i%5],-10.6+i*.49,3.86,11.3,.24,.3,.02,{rz:.1*Math.sin(i*2.1)});
 for(const u of [-6,-1]){b.box(dark,u,4.2,11.1,.7,.16,.3);b.glow(u,4.1,11,.6,.05,.24)}
 b.sign(MAIN,-3.4,2.9,11.22,6.4,1.5);b.box(dark,-3.4,2.9,11.3,6.6,1.7,.08);
 for(const [u,v] of bays){
  b.box(0x9a9c95,u,-.03,v,2.5,.12,5.2);
  b.box(dark,u-1.35,.5,v-2.5,.05,1,.05);b.sign(SMALL,u-1.35,1.05,v-2.54,.72,.2);
 }
 tyres(b,11,4.4,4);totem(b);
}
/**
 * update(dt,x,z,night,active): `night` 0..1, `active` the id of the shop the car stands at.
 * setDyno(on,speed): spins the rollers, `speed` is the wheel speed in m/s.
 * setGatis(visible): he cannot be at the station and at work at the same time.
 */
export function workshops(scene){
 // Their lamps join the light map of the street lamps, but nothing can knock them over.
 for(const s of shops)for(const l of lampsOf(s))addLamp(l.x,H(l.x,l.z)+l.y,l.z,{kind:'shop',x:l.x,z:l.z,down:false});
 const paint=K.rich?K.surfaces():townFinish(new T.MeshLambertMaterial({vertexColors:true}),{key:'workshops',grime:'.2'}),bulb=Object.assign(new T.MeshBasicMaterial({color:0xffffff,vertexColors:true}),{defines:{GLOW:1}});
 const dim=new T.Color(0x9ea3a0),lit=new T.Color(0xfff0c8),sites=[],prints=[];
 let rollers=null,gatis=null,arm=null,boxes=null;
 for(const shop of shops){
  const b=builder(shop),look=looks[shop.id],group=new T.Group();
  (isFuel(shop)?kingsLot:isLot(shop)?carLot:isRow(shop)?rowLot:shop.id==='gatis'?gatisLot:garageLot)(b,shop,look);
  group.position.set(shop.x,b.base,shop.z);group.rotation.y=-shop.dir;
  const join=(list,material,shadow)=>{const m=new T.Mesh(mergeGeometries(list),material);for(const g of list)g.dispose();m.castShadow=m.receiveShadow=shadow;group.add(m);return m};
  join(b.solid,paint,true);join(b.lamp,bulb,false);
  const board=Object.assign(new T.MeshBasicMaterial({map:picture(shop)}),{defines:{GLOW:1}});prints.push(board);join(b.print,board,false);
  if(K.rich)parts.stains(group,shop,b.base,isFuel(shop)?parts.fuelStains:isLot(shop)?parts.lotStains:isRow(shop)?parts.rowStains:shop.id==='gatis'?parts.gatisStains:parts.garageStains);
  // Ring on the ground around the zone, in the map's own axes.
  const n=64,pos=[],index=[],r=shop.id==='gatis'?3.25:isRow(shop)?3.8:shop.r;
  for(let i=0;i<=n;i++)for(const q of [r-.28,r]){const a=i/n*pi*2,x=shop.x+Math.sin(a)*q,z=shop.z-Math.cos(a)*q;pos.push(x,H(x,z)+.06,z)}
  for(let i=0;i<n;i++)index.push(i*2,i*2+1,i*2+2,i*2+2,i*2+1,i*2+3);
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setIndex(index);geo.computeBoundingSphere();
  const ring=new T.Mesh(geo,new T.MeshBasicMaterial({color:isFuel(shop)?0x57c7ff:isLot(shop)?0xc79bff:isRow(shop)?0x5fe0b0:0xffbf56,transparent:true,opacity:.6,depthWrite:false,side:T.DoubleSide,fog:false}));
  ring.renderOrder=2;scene.add(ring);
  if(isRow(shop))boxes=garageRow(group,b,shop);
  if(shop.id==='gatis'){
   const steelRoll=new T.MeshPhongMaterial({color:0x8d969a,shininess:50,specular:0x666666});
   rollers=[];
   // Ribs show that a roller turns. All four of an axle turn together.
   for(const v of [-1.36,1.36])for(const o of [-.24,.24]){
    const parts=[];
    for(const s of [-1,1]){
     const g=new T.CylinderGeometry(.17,.17,1.35,round(20)).toNonIndexed().rotateZ(pi/2).translate(s*1.15,0,0);parts.push(g);
     for(let i=0;i<8;i++)parts.push(new T.BoxGeometry(1.3,.012,.02).toNonIndexed().translate(0,.171,0).rotateX(i*pi/4).translate(s*1.15,0,0));
    }
    const m=new T.Mesh(mergeGeometries(parts),steelRoll);m.position.set(0,b.ground(0,v+o)-.125,-(v+o));m.rotation.order='ZYX';m.rotation.z=b.lean(v+o);m.receiveShadow=true;group.add(m);rollers.push(m);
   }
   const wreck=makeCar('golf',{remote:true,color:0x26302b,plate:'NAV LAIKA'});
   const [u,v]=[-7,-1.2];wreck.group.position.set(u,b.ground(u,v)+.03,-v);wreck.lean(0,.035,.05);
   for(const o of [...wreck.group.children])if(o!==wreck.chassis&&o.position.y>.2&&o.position.z<-.5)wreck.group.remove(o);
   wreck.group.traverse(o=>{o.userData.moves=false});
   group.add(wreck.group);
   const he=friend();gatis=he.group;arm=he.arm;gatis.position.set(4.9,b.ground(4.9,-5)+.01,5);gatis.traverse(o=>{o.userData.moves=false});group.add(gatis);
  }
  // The cars for sale are built one by one when someone comes near: at the start nobody sees them.
  // Every kind has a bay first; the same car done up gets what is left.
  const sold=isLot(shop)?lots.find(l=>l.id===shop.id).cars.map(c=>c.kind):[],first=new Set(sold);
  const wait=[...first,...sold.filter((k,i)=>sold.indexOf(k)<i)].slice(0,bays.length).map((k,i)=>[k,...bays[i]]);
  scene.add(group);sites.push({shop,group,ring,ground:b.ground,wait});
 }
 let clock=0,next=0,spin=0,wanted=0,away=false,lastNight=-1;
 return {
  sites,
  /** The six garages of the player: doors, cars and name plates. */
  boxes,
  update(dt,x,z,night=0,active=''){
   clock+=dt;
   if(night!==lastNight){
    lastNight=night;bulb.color.copy(dim).lerp(lit,night);
    // Printed boards are lit from inside after dark; by day they are as bright as a wall in the sun.
    for(const m of prints)m.color.setScalar(.9+.1*night);
   }
   boxes.update(dt,x,z,night);
   for(const {shop,group,ring,ground,wait} of sites){
    const d=Math.hypot(shop.x-x,shop.z-z);
    group.visible=d<(light?230:winter?340:420);ring.visible=d<170;
    if(wait.length&&d<150&&(next-=dt)<=0){
     next=.4;const [kind,u,v]=wait.shift(),{group:body}=makeCar(kind,{remote:true,plate:'PĀRDOD'});
     body.position.set(u,ground(u,v)+.035,-v);body.rotation.set(Math.atan2(ground(u,v-1.3)-ground(u,v+1.3),2.6),pi,0,'YXZ');
     body.traverse(o=>{o.castShadow=o.userData.moves=false});group.add(body);
    }
    if(ring.visible)ring.material.opacity=active===shop.id?.28:.55+.2*Math.sin(clock*3);
    if(shop.id==='gatis'&&d<120){
     spin+=(wanted-spin)*(1-Math.exp(-dt*(wanted>spin?5:.9)));
     if(Math.abs(spin)>.01)for(const m of rollers)m.rotation.x=(m.rotation.x+spin/.17*dt)%(pi*2);
     arm.rotation.z=-.35+.25*Math.sin(clock*(d<12?4:1.6));
    }
   }
  },
  setDyno(on,speed=0){wanted=on?speed:0},
  setGatis(visible){gatis.visible=visible},
  hide(){for(const s of sites)s.ring.visible=false}
 };
}
