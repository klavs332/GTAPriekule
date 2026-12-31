import {pulveraGarages} from './pulvera-garages.js';
import {available} from './car-assets.js';
import {addLamp} from './night.js';
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {H} from './height.js';
import {townFinish} from './facade-light.js';
import {winter} from './season.js';
import {light,calm} from './device.js';
import {shops,desk,isFuel,isLot,isRow,bays,baysOf,dambjaCars,spot,lampsOf,paintCan} from './places.js';
import {lots,ladder,ROOM} from './career.js';
import {standing} from './lots.js';
import {paintOf} from './paints.js';
import {carSteps,makeCar} from './cars.js';
import {atOnce,gradual,left} from './steps.js';
import {farCar,isFar,isFarthest} from './far-car.js';
import {paints} from './paints.js';
import {friend} from './marker.js';
import {bystander} from './life-models.js';
import {shade} from './film/props.js';
import {handOverShape} from './memory.js';
import {kingsLot,kingsSigns} from './kings.js';
import {garageRow,park,rowLot} from './garages.js';
import * as K from './surfaces.js';
import * as parts from './workshop-parts.js';
import {shutLot} from './lot-shut.js';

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
 turbo:{night:.75},
 krasotava:{neon:0xb06bff,wall:0xd3cfc2,trim:0x5b2f86,back:'#43216a',ink:'#ffe7a6',slogan:'RŪSA NAV KRĀSA',poster:['KRĀSA','visās krāsās','rūsas labošana','muša par brīvu'],strip:'KRĀSOŠANA · METINĀŠANA · ŠPAKTELE'},
 garazas:{neon:0xffae44,wall:0x506075,trim:0x192534,back:'#15263b',ink:'#eafff6',slogan:'TAVI AUTO ZEM VIENA JUMTA',poster:['ANGĀRS','Pie Pulvera','vieta '+ROOM.most+' auto','pie krāsotavas'],strip:'ANGĀRS'},
 riepas:{neon:0xffd23a,wall:0xd6d0c0,trim:0x1d1f22,back:'#ffcf1f',ink:'#17181a',slogan:'KAD CITI JAU GRĀVĪ, TU VĒL LĪKUMĀ',poster:['RIEPAS','montāža','balansēšana','vecās paliek gulbjiem'],strip:'MONTĀŽA · BALANSĒŠANA · RADZES',night:.45,hat:10},
 gatis:{neon:0x5dff74,wall:0x6f7b72,trim:0x2a332d,back:'#17211b',ink:'#8dff9a',slogan:'ČIPOJU VISU, IZŅEMOT KARTUPEĻUS',poster:['JAUDAS','STENDS','ZS un Nm','garantija līdz vārtiem'],strip:'ČIPOŠANA · JAUDAS STENDS · ALI'},
 placis1:{neon:0x8dff7a,wall:0xb7b09c,trim:0x365531,back:'#29482a',ink:'#fbf6e2',slogan:'LĒTI, BET BRAUC',poster:['LĒTI','no '+Math.min(...lots[0].cars.map(c=>c.price))+' €','pirmais auto','rūsa par brīvu'],strip:'PĒRKU · PĀRDODU · IEMAINU'},
 placis2:{neon:0x5a9cff,wall:0xa3adb3,trim:0x1f4e86,back:'#1b3f70',ink:'#f4f9ff',slogan:'NO SERVISA PA TAISNO UZ PLACI',poster:['AUTO','pārbaudīti','abos servisos','gandrīz bez skrāpējumiem'],strip:'PĀRBAUDĪTI AUTO · LĪDZ STAGE 2'},
 placis3:{neon:0xffb640,wall:0x3a3f45,trim:0xc79a3a,back:'#16181c',ink:'#f1c866',slogan:'TIKAI TIEM, KAS PROT BRAUKT',poster:['TOP','klase','līdz 400 ZS','vājiem nerviem neder'],strip:'JAUDA · KOMFORTS · 4X4'}
};
function picture(shop){
 const size=light?512:1024,k=size/1024,c=document.createElement('canvas');c.width=c.height=size;
 const g=c.getContext('2d');g.scale(k,k);
 if(isFuel(shop))kingsSigns(g);
 else if(shop.id==='turbo'){
  // A small enamel plaque beside the existing door, no new cladding or roof sign.
  g.fillStyle='#14171a';g.fillRect(0,0,1024,256);
  g.fillStyle='#ff692f';
  g.beginPath();for(const [x,y] of [[90,208],[90,162],[38,131],[38,54],[66,82],[66,115],[90,129],[90,59],[104,32],[118,59],[118,129],[142,115],[142,82],[170,54],[170,131],[118,162],[118,208]])g.lineTo(x,y);g.fill();
  g.textAlign='center';g.font='italic 900 142px Arial,sans-serif';g.fillStyle='#faf7ec';g.fillText(shop.short,590,137,786);
  g.font='bold 43px Arial,sans-serif';g.fillStyle='#ffa46d';g.fillText('SVILPE   /   DAMBJA IELA 4',590,204,786);
 }
 else garageSigns(g,shop);
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;return map;
}
/** `rival` is who has to be beaten before this lot opens, null when it is open. */
function garageSigns(g,shop,rival=null){
 const look=looks[shop.id],poster=rival?['SLĒGTS','uzvari',rival,'tad vārti būs vaļā']:look.poster,hat=look.hat||0; // room for the marks above the letters
 const [,kind,name]=/^(.*?)“(.*)”$/.exec(shop.name)||[,'',shop.name];
 const text=(s,x,y,font,color,width,align='center')=>{g.font=font;g.fillStyle=color;g.textAlign=align;g.textBaseline='middle';g.fillText(s,x,y,width)};
 const board=(x,y,w,h)=>{g.fillStyle=look.back;g.fillRect(x,y,w,h);g.strokeStyle=look.ink;g.lineWidth=6;g.strokeRect(x+11,y+11,w-22,h-22)};
 const face='Bahnschrift,"Segoe UI",Roboto,Arial,sans-serif';
 board(0,0,1024,256);
 if(kind)text(kind.trim().toUpperCase(),512,56-hat,'600 42px '+face,look.ink,930);
 text(name.toUpperCase(),512,kind?132+hat:104,'800 '+(kind?104:128)+'px '+face,look.ink,930);
 text(look.slogan,512,kind?212:200,'600 36px '+face,look.ink,930);
 board(0,256,512,512);
 text(name.toUpperCase(),256,340,'800 74px '+face,look.ink,440);
 text(shop.id==='krasotava'?'KRĀSO':isLot(shop)?'AUTO PLACIS':isRow(shop)?'GARĀŽAS':shop.id==='riepas'?'MONTĀŽA':'ČIPOŠANA',256,440,'700 62px '+face,look.ink,420);
 text(shop.id==='gatis'?'ja esmu':rival?'slēgts':'atvērts',256,512,'600 44px '+face,look.ink,420);
 g.fillStyle=look.ink;g.beginPath();for(const [x,y] of [[96,632],[290,632],[290,580],[424,664],[290,746],[290,696],[96,696]])g.lineTo(x,y);g.fill();
 g.fillStyle='#f1ecdc';g.fillRect(512,256,512,512);g.fillStyle=look.back;g.fillRect(512,256,512,150);
 text(poster[0],768,334,'800 100px '+face,look.ink,470);
 text(poster[1],768,480,'800 96px '+face,'#1c2422',470);text(poster[2],768,592,(rival?'800 76px ':'600 58px ')+face,'#1c2422',470);text(poster[3],768,686,'600 46px '+face,'#8a2a1c',470);
 g.fillStyle=look.back;g.fillRect(0,768,1024,128);text(look.strip,512,834,'700 62px '+face,look.ink,980);
 g.fillStyle='#0a1210';g.fillRect(0,896,1024,128);text(shop.id==='gatis'?'0 ZS · 0 Nm · GATAVS':rival?'SLĒGTS':'ATVĒRTS',512,962,'800 78px '+face,rival?'#ff8f6b':'#7dff8c',980);
}

const LIFT=1.05; // metres the car on the lift is up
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
function window_(b,u,y,v,w,h){if(K.rich){b.box(0xe2e5e2,u,y,v-.03,w+.14,h+.14,.05);b.pane(u,y+b.ground(u,v-.06),v-.062,w,h,0,0xe2e5e2,K.OFFICE,K.sashes(w>2?3:2,0));return}b.box(0xe2e5e2,u,y,v-.03,w+.14,h+.14,.05);b.box(0x1b2a33,u,y,v-.06,w,h,.03);b.box(0xe2e5e2,u,y,v-.075,.05,h,.02)}
const tyres=(b,u,v,n)=>{for(let i=0;i<n;i++)b.add(new T.TorusGeometry(.23,.095,light?5:8,round(18)),rubber,u+(i%2)*.05,.1+i*.19,v,{rx:pi/2})};
const barrel=(b,u,v,color)=>{b.cyl(color,u,.44,v,.29,.88);for(const y of [.28,.6])b.cyl(color,u,y,v,.305,.03)};
function totem(b,mid=8.9,part=TOTEM,w=2.4,y=3.3,v=-9.2){
 for(const s of [-1,1])b.box(steel,mid+s*1.15,y/2,v,.14,y+.4,.14);
 b.box(dark,mid,y+.05,v,w+.16,w+.16,.16);b.sign(part,mid,y+.05,v-.09,w,w);b.sign(part,mid,y+.05,v+.09,w,w,pi);
 b.glow(mid,y+w/2+.2,v-.15,1.7,.07,.12);
}
// Dambja iela 4: the original walls, lights, doors, equipment and concrete are in dambja-garage.js.
function dambjaSign(b){
 b.box(dark,-4,2.52,13.33,2.62,.68,.09);
 b.sign(MAIN,-4,2.52,13.27,2.56,.64);
 b.glow(-4,2.87,13.27,2.56,.018,.025,0xff8844);
}
/** A separate mesh so the can can disappear while the car passes through. */
function sprayCan(b,u,v){
 b.box(concrete,u,.05,v,1.3,.3,1.3);
 b.cyl(0x5b2f86,u,1.45,v,.5,2.5,{n:24});b.cyl(0xe3b23a,u,1.5,v,.507,.75,{n:24});for(const y of [.24,2.7])b.cyl(0xc4c9cb,u,y,v,.53,.09,{n:24});
 b.cyl(0xc4c9cb,u,2.88,v,.5,.3,{top:.25,n:24});b.cyl(0xe8e6dc,u,3.18,v,.15,.32);b.cyl(0x17181a,u,3.23,v-.15,.05,.08,{rx:pi/2});
}

function paintLot(b,shop,look){
 // The board stands beside the corner of the hall and its arrow points at the doors.
 const board=()=>totem(b,-8,TOTEM,2.4,3.3,4.5);
 paints.forEach((p,i)=>b.box(new T.Color(p.color).getHex(),3.55+(i%7)*.42,.55+Math.floor(i/7)*.52,5.22,.38,.46,.05));
 b.box(0x6b3a1e,-6.85,.5,9.7,.06,.95,1.5,{rz:-.3});b.box(0x3f2113,-6.89,.3,9.3,.07,.4,.5,{rz:-.3});
 if(K.rich){parts.paintShop(b,{...look,parts:{MAIN,STRIP,POSTER,SMALL}});board();return}
 door(b,-3.1,5.3,3.4,3.0,0);door(b,1.0,5.3,3.4,3.0,.35);
 b.box(dark,-.2,4.62,4.85,7.9,1.98,.14);b.sign(MAIN,-.2,4.62,4.77,7.7,1.88);b.sign(STRIP,-1.05,3.3,5.2,7.2,.42);
 b.sign(POSTER,-6.56,2.1,8,1.7,1.7,-pi/2);
 for(const u of [-4,4]){b.box(dark,u,3.72,4.95,.36,.1,.5);b.glow(u,3.66,4.85,.3,.04,.3)}
 board();
 tyres(b,-7.7,7.0,5);tyres(b,-8.35,7.1,3);tyres(b,-8.1,7.65,4);
 barrel(b,-7,11.4,0x2f5f8c);barrel(b,-7.65,11.6,0x9b3a2c);
}
/** A wheel with its middle at `y`; upright it shows its face to the road, `flat` it lies down. */
function wheel(b,u,y,v,{flat=false,ry=0,rim=0xb9bfc2,r=.23}={}){
 const k=r/.23,turn=flat?{rx:pi/2}:{ry};
 b.add(new T.TorusGeometry(r,.095*k,light?5:8,round(18)),rubber,u,y,v,turn);
 b.add(new T.CylinderGeometry(.17*k,.17*k,.13*k,round(14)).rotateX(pi/2),rim,u,y,v,turn);
 b.add(new T.CylinderGeometry(.05*k,.05*k,.15*k,8).rotateX(pi/2),dark,u,y,v,turn);
}
/** A tyre taller than a man on its way to take off. */
function wingedTyre(b,u,v){
 const y=1.95;
 b.box(concrete,u,.05,v,1.8,.3,1.2);b.box(dark,u,.35,v,.9,.5,.7);
 b.add(new T.TorusGeometry(1.05,.4,light?8:14,round(40)),rubber,u,y,v);
 // Blocks of tread all round, a rim with five spokes, and yellow lettering that is only a stripe.
 if(!light)for(let i=0;i<36;i++){const a=i*pi/18;for(const s of [-1,1])b.box(0x202123,u+Math.cos(a)*1.44,y+Math.sin(a)*1.44,v+s*.14,.09,.17,.2,{rz:a})}
 b.add(new T.TorusGeometry(1.05,.035,6,round(40)),0xffcf1f,u,y,v-.39);
 b.add(new T.TorusGeometry(.66,.07,6,round(30)),0xc9ced0,u,y,v-.2);b.cyl(0xc9ced0,u,y,v-.18,.16,.2,{rx:pi/2});
 for(let i=0;i<5;i++){const a=pi/2+i*pi*.4;b.box(0xc9ced0,u+Math.cos(a)*.38,y+Math.sin(a)*.38,v-.18,.6,.13,.08,{rz:a})}
 // Three feathers a side, the top one the longest.
 for(const s of [-1,1])for(let i=0;i<3;i++){const l=1.5-i*.35,a=.5-i*.28;b.box(i?0xe4e2d8:0xf4f2ea,u+s*(1.25+Math.cos(a)*l/2),y+.42-i*.3+Math.sin(a)*l/2,v+.12+i*.03,l,.36,.07,{rz:s*a})}
}
/** What every yard here makes of an old tyre sooner or later. */
function swan(b,u,v){
 const white=0xf1f0ea,y=.32;
 b.add(new T.TorusGeometry(.3,.13,light?5:8,round(18),pi),white,u,y,v,{rz:pi});b.box(white,u,y,v,.62,.06,.2);
 for(const s of [-1,1])for(let i=0;i<3;i++)b.box(white,u+.12-i*.13,y+.1+i*.05,v+s*(.17+i*.02),.34,.2-.03*i,.03,{rz:-.5-i*.12});
 const neck=[[-.3,.05],[-.42,.25],[-.4,.45],[-.28,.6],[-.33,.76]];
 for(let i=1;i<neck.length;i++){const [a,c]=neck[i-1],[d,e]=neck[i];b.add(new T.CylinderGeometry(.045,.05,Math.hypot(d-a,e-c)+.05,8),white,u+(a+d)/2,y+(c+e)/2,v,{rz:Math.atan2(a-d,e-c)})}
 b.add(new T.SphereGeometry(.08,8,6),white,u-.36,y+.79,v);b.box(0xe0752a,u-.47,y+.77,v,.12,.045,.06);
}
/** “Ašās riepas”: a brick garage with two open bays, one with a car on the lift, and an office behind a window. */
function tyreLot(b,shop,look){
 const U=7.75,F=5.2,B=11.8,top=3.2,W=look.wall,T2=.18,mid=(F+B)/2,gap=1.25;
 // Walls to below the ground, the front in pieces round the two bays.
 const brick={s:K.SILICATE},wall=(u,V,U,v)=>b.box(W,(u+U)/2,(top-.5)/2,(V+v)/2,U-u,top+.5,v-V,brick);
 wall(-U,B-T2,U,B);wall(-U,F,-U+T2,B);wall(U-T2,F,U,B);wall(gap,F,gap+T2,B);
 wall(-U,F,-7.35,F+T2);wall(-3.25,F,-2.75,F+T2);wall(gap,F,U,F+T2);
 b.box(W,-3.05,3.0,F+T2/2,U*2-6.1,.4,T2,brick);
 b.box(concrete,0,-.1,F-.03,U*2+.1,.62,.06);for(const s of [-1,1])b.box(concrete,s*(U+.03),-.1,mid,.06,.62,B-F);
 // Low roof of grey sheets, its ridge along the garage.
 const rise=1.0,half=(B-F)/2+.4,slope=Math.atan(rise/half),long=Math.hypot(rise,half);
 for(const s of [-1,1]){
  b.box(0x5c6265,0,top+rise/2+.05,mid+s*half/2,U*2+.7,.08,long,{rx:-s*slope,s:K.SHEET});
  if(!light)for(let u=-U-.2;u<U+.3;u+=.6)b.box(0x6b7174,u,top+rise/2+.1,mid+s*half/2,.06,.05,long,{rx:-s*slope});
  const end=new T.Shape([[-(B-F)/2,0],[(B-F)/2,0],[0,rise*.9]].map(p=>new T.Vector2(...p)));
  b.add(new T.ExtrudeGeometry(end,{depth:T2,bevelEnabled:false}).translate(0,0,-T2/2).rotateY(pi/2),W,s*(U-T2/2),top,mid,brick);
 }
 b.box(0x4a4f50,0,top+rise+.1,mid,U*2+.7,.08,.3);b.box(look.trim,0,top+.02,F-.36,U*2+.7,.16,.06);
 // Inside: floor, white back wall, ceiling, tubes, and the doors rolled up.
 b.box(0x7c7e79,-3.2,-.06,mid,9,.2,B-F-.1,{s:K.CONCRETE,inside:.28});b.box(0xe6e4db,-3.2,1.6,B-T2-.02,9,3.2,.03,{s:K.SILICATE,inside:.4});b.box(0xe6e4db,-3.2,top-.02,mid,9,.05,B-F,{inside:.4});
 for(const [u,w] of [[-5.3,4.1],[-.75,4]]){
  b.box(0xffcf1f,u,.05,F+.1,w-.1,.03,.12);b.box(0xd6dad7,u,2.74,F+.42,w-.06,.2,.5);for(const s of [-1,1])b.box(look.trim,u+s*(w/2-.03),1.4,F-.02,.1,2.8,.08);
  b.box(look.trim,u,2.82,F-.02,w+.04,.1,.08);b.box(0xd8dcd9,u,3.1,8,.26,.06,3.2);b.glow(u,3.05,8,.13,.05,3);
 }
 // The lift. The car on it comes later, with its front wheels leaning on the post.
 for(const s of [-1,1]){
  b.box(0x2466a8,-5.3+s*1.45,1.42,8.7,.24,2.84,.34);b.box(0x1b4f83,-5.3+s*1.45,.06,8.7,.5,.1,.7);
  for(const v of [-.75,.75])b.box(0xffcf1f,-5.3+s*1.0,LIFT-.02,8.7+v,.9,.09,.13,{ry:s*(v>0?.55:-.55)});
 }
 wheel(b,-6.95,.33,6.5,{ry:.5});wheel(b,-3.6,.33,6.4,{ry:-.45});
 // The changer with a wheel on its table, the balancer with one on its shaft, and a compressor.
 b.box(0xb5281f,-1.75,.42,9.5,.85,.8,.95);b.cyl(steel,-1.75,.88,9.4,.3,.1);wheel(b,-1.75,1.04,9.4,{flat:true});
 b.box(0x8f1f18,-1.75,1.05,10.15,.2,2.0,.2);b.box(steel,-1.75,1.98,9.75,.12,.12,.9);b.cyl(0xb9bfc2,-1.75,1.6,9.35,.035,.8);
 b.box(0x2466a8,.15,.5,9.9,.95,.95,.6);b.box(dark,.15,1.25,10.1,.8,.5,.08);b.box(0x7dff8c,.15,1.25,10.05,.5,.22,.02);wheel(b,.15,.75,9.45);
 b.cyl(0xd3571f,-.6,.45,11.2,.24,1.1,{rz:pi/2});b.box(dark,-.6,.8,11.2,.5,.3,.3);for(const u of [-1,-.2])b.box(dark,u,.12,11.2,.06,.24,.4);
 // Racks along the back wall.
 for(const [u,n] of [[-5.3,7],[-.75,6]])for(const y of [1.55,2.3]){
  b.box(steel,u,y,B-.45,n*.56+.1,.05,.42);for(let i=0;i<n;i++)wheel(b,u+(i-(n-1)/2)*.56,y+.36,B-.45,{rim:(i+(y>2))%3?0x2b2d2f:0xb9bfc2});
 }
 // Office: door and a wide window with what is new this season.
 b.box(0x3b3027,2.15,1.05,F-.04,.92,2.1,.06);b.box(0x1b2a33,2.15,1.5,F-.08,.6,.8,.03);
 window_(b,5.2,1.45,F,3.9,1.35);for(let i=0;i<4;i++)wheel(b,3.85+i*.9,1.3,F-.1,{r:.3,rim:[0xc9ced0,0xffcf1f,0x2b2d2f,0xc9ced0][i]});
 b.box(steel,5.2,.86,F-.12,3.9,.05,.3);
 b.sign(STRIP,5.2,2.6,F-.06,4.7,.4);b.sign(SMALL,2.15,2.3,F-.06,1.0,.13);
 b.box(dark,-3.05,4.18,F-.42,7.9,1.98,.14);b.sign(MAIN,-3.05,4.18,F-.5,7.7,1.88);for(const u of [-6,-3,0])b.box(steel,u,3.9,F+.1,.08,1.2,1);
 b.sign(POSTER,U+.03,1.7,8.6,1.7,1.7,pi/2);
 for(const u of [-5.3,-.75,4.9]){b.box(dark,u,3.1,F-.5,.36,.1,.5);b.glow(u,3.04,F-.6,.3,.04,.3)}
 // Half-buried tyres round the flower bed, and the swan.
 b.box(0x4b3a2a,5.15,.04,4.8,4.7,.14,.7);
 for(let i=0;i<9;i++)b.add(new T.TorusGeometry(.2,.075,light?4:6,round(14),pi),i%2?0xffcf1f:0xf1f0ea,2.95+i*.55,.05,4.45);
 if(!light)for(let i=0;i<14;i++){const u=3.0+i*.33;b.box(0x4c7a35,u,.2,4.85+(i%3)*.1,.05,.26,.05);b.add(new T.SphereGeometry(.07,6,5),[0xd8483a,0xf0c53a,0xe58ab8][i%3],u,.36,4.85+(i%3)*.1)}
 swan(b,7.1,3.5);
 tyres(b,8.75,7.0,6);tyres(b,9.4,7.15,4);tyres(b,8.8,7.65,3);
 totem(b,7.1,POSTER);wingedTyre(b,-9.4,-8.6);
 // On computers: papers on the door, lamps over the board, an extinguisher and a green band inside.
 if(K.rich){
  const at=(u,v,y)=>b.ground(u,v)+y,edge=F-.075;
  b.paper(K.HOURS,2.15,at(2.15,edge,1.52),F-.1,.26,.26);b.paper(K.PUSH,2.45,at(2.45,edge,1.02),edge,.12,.12);b.paper(K.VACANCY,2.83,at(2.83,edge,1.6),F-.005,.24,.24);b.paper(K.NOSMOKING,-3.0,at(-3,edge,1.75),F-.005,.24,.24);
  b.box(steel,2.52,1.12,F-.1,.05,.16,.05);b.box(0x2c2a27,2.15,.02,F-.4,.9,.03,.5);
  for(const u of [-5.4,-3.05,-.7])parts.swan(b,u,at(u,F-.42,5.15),F-.42,.45);
  parts.extinguisher(b,-3.0,F-.1);parts.neon(b,-3.05,at(-3.05,F-.5,4.18),F-.5,7.92,2.0,look.neon);
  for(const u of [-7.54,1.22])b.box(0x3f6b52,u,.55,mid+.1,.05,1.1,B-F-.5,{inside:.3});
  b.box(0x3f6b52,-3.2,.55,B-T2-.05,8.8,1.1,.03,{inside:.3});
 }
 // On the wall of the house by the street: the yard cannot be seen from there.
 b.sign(TOTEM,3.75,2.05,-29.93,1.9,1.9,.078);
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
 if(K.rich){parts.lot(b,shop,{...look,parts:{MAIN,STRIP,POSTER,SMALL}},bays,baysOf(shop).length);totem(b);return}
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
 for(const [i,[u,v]] of bays.entries()){
  b.box(0x9a9c95,u,-.03,v,2.5,.12,5.2);if(i>=baysOf(shop).length)continue;
  b.box(dark,u-1.35,.5,v-2.5,.05,1,.05);b.sign(SMALL,u-1.35,1.05,v-2.54,.72,.2);
 }
 tyres(b,11,4.4,4);totem(b);
}
/**
 * update(dt,x,z,night,active): `night` 0..1, `active` the id of the shop the car stands at.
 * setDyno(on,speed): spins the rollers, `speed` is the wheel speed in m/s.
 * setShut(ids): these car lots are fenced off, dark, and their cars are under covers.
 * setGatis(visible): he cannot be at the station and at work at the same time.
 */
export function workshops(scene,prepare=()=>()=>true,camera=null){
 // Their lamps join the light map of the street lamps, but nothing can knock them over.
 const lamps=new Map(shops.map(s=>[s,lampsOf(s).map(l=>{const o={kind:'shop',x:l.x,z:l.z,down:false};addLamp(l.x,H(l.x,l.z)+l.y,l.z,o);return o})]));
 const paint=K.rich?K.surfaces():townFinish(new T.MeshLambertMaterial({vertexColors:true}),{key:'workshops',grime:'.2'}),bulb=Object.assign(new T.MeshBasicMaterial({color:0xffffff,vertexColors:true}),{defines:{GLOW:1}}),dead=new T.MeshBasicMaterial({color:0x6f7371,vertexColors:true}); // a lamp without power
 const dim=new T.Color(0x9ea3a0),lit=new T.Color(0xfff0c8),sites=[],prints=[];
 const svilpe=bystander({kind:'mechanic',seed:14,tall:1.04,wear:{top:'#191d23',legs:'#232f43'}});
 // Eight cars of a lot can all be in view at once, and whole they are 400 draw calls. From afar each has the shapes of an opponent's car.
 const shapes=new Map(); // group of a standing car -> its farCar()
 const shaped=function*(auto){const far=farCar(auto);while(!far.work(0)||!far.shrink(0))yield;shapes.set(auto.group,far);auto.group.traverse(o=>{if(/^(far|coarse) /.test(o.name))handOverShape(o.geometry)})};
 const plain=[]; // cars for sale that stand there without their own shaders, see update()
 const scrap=(group,auto)=>{const i=plain.findIndex(p=>p.body===auto.group);if(i>=0)plain.splice(i,1);group.remove(auto.group);shapes.get(auto.group)?.dispose();shapes.delete(auto.group);auto.dispose()};
 function thin(o,x,z){
  const far=shapes.get(o);if(o.userData.waits)return far.show(true,true,true);
  const {12:X,14:Z}=o.matrixWorld.elements,{x:a,z:b}=camera?.position??{x,z},fov=camera?.fov??51,away=Math.hypot(X-a,Z-b);
  far.show(isFar(away,fov,far.shown),isFarthest(away,fov,far.coarse));
 }
 let rollers=null,wreck=null,gatis=null,arm=null,boxes=null,can=null,greeting=0;
 /** Ring on the ground around a zone, in the map's own axes. */
 function ringOf(shop,r,color){
  const n=64,pos=[],index=[];
  for(let i=0;i<=n;i++)for(const q of [r-.28,r]){const a=i/n*pi*2,x=shop.x+Math.sin(a)*q,z=shop.z-Math.cos(a)*q;pos.push(x,H(x,z)+.06,z)}
  for(let i=0;i<n;i++)index.push(i*2,i*2+1,i*2+2,i*2+2,i*2+1,i*2+3);
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setIndex(index);geo.computeBoundingSphere();
  const ring=new T.Mesh(geo,new T.MeshBasicMaterial({color,transparent:true,opacity:.6,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,fog:false}));
  ring.renderOrder=2;scene.add(ring);return ring;
 }
 const GOLD=0xffbf56,office=ringOf(desk,desk.r,GOLD);let officeOpen=true;
 for(const shop of shops){
  const b=builder(shop),look=looks[shop.id],group=new T.Group();
  (isFuel(shop)?kingsLot:isLot(shop)?carLot:isRow(shop)?rowLot:shop.id==='gatis'?gatisLot:shop.id==='riepas'?tyreLot:shop.id==='turbo'?dambjaSign:paintLot)(b,shop,look);
  group.position.set(shop.x,b.base,shop.z);group.rotation.y=-shop.dir;
  const join=(list,material,shadow)=>{const m=new T.Mesh(mergeGeometries(list),material);for(const g of list)g.dispose();m.castShadow=m.receiveShadow=shadow;group.add(m);return m};
  if(shop.id==='krasotava')pulveraGarages(group,b);
  join(b.solid,paint,true);const lights=join(b.lamp,bulb,false);
  if(shop.id==='krasotava'){
   const pickup=builder(shop);sprayCan(pickup,paintCan.u,paintCan.v);can=join(pickup.solid,paint,true);
  }
  const board=Object.assign(new T.MeshBasicMaterial({map:picture(shop)}),{defines:{GLOW:1}});board.userData.night=look?.night??1;prints.push(board);join(b.print,board,false);
  if(K.rich&&shop.id!=='turbo')parts.stains(group,shop,b.base,isFuel(shop)?parts.fuelStains:isLot(shop)?parts.lotStains:isRow(shop)?parts.rowStains:shop.id==='gatis'?parts.gatisStains:shop.id==='riepas'?parts.tyreStains:parts.garageStains);
  const ring=ringOf(shop,shop.id==='gatis'?3.25:isRow(shop)?3.8:shop.r,isFuel(shop)?0x57c7ff:isLot(shop)?0xc79bff:isRow(shop)?0x5fe0b0:0xffbf56);
  if(isRow(shop))boxes=garageRow(group,b,shop,prepare);
  if(shop.id==='turbo'){
   const u=dambjaCars[0].u+1.34,v=dambjaCars[0].v-1.6;
   svilpe.mesh.position.set(u,b.ground(u,v)+.01,-v);svilpe.mesh.rotation.y=Math.atan2(-u,v);
   const feet=shade(.74,.58);feet.position.set(0,.026,.045);svilpe.mesh.add(feet);group.add(svilpe.mesh);
  }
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
   const old=makeCar('golf',{remote:true,color:0x26302b,plate:'NAV LAIKA'});
   const [u,v]=[-7,-1.2];old.group.position.set(u,b.ground(u,v)+.03,-v);old.lean(0,.035,.05);wreck=old.group;
   for(const o of [...wreck.children])if(o!==old.chassis&&o.position.y>.2&&o.position.z<-.5)wreck.remove(o);
   atOnce(shaped(old));wreck.traverse(o=>{o.userData.moves=false});
   group.add(wreck);
   const he=friend();gatis=he.group;arm=he.arm;gatis.position.set(4.9,b.ground(4.9,-5)+.01,5);gatis.traverse(o=>{o.userData.moves=false});group.add(gatis);
  }
  // Parked cars are built one by one when someone comes near: at the start nobody sees them.
  const sale=isLot(shop)?standing(lots.find(l=>l.id===shop.id).cars,bays.length).map((c,i)=>({kind:c.kind,u:bays[i][0],v:bays[i][1],color:paintOf(c.paint)?.color,plate:'PĀRDOD'})):
   shop.id==='turbo'?dambjaCars.map((c,i)=>({...c,kind:'bmw',plate:shop.short+' '+(i+1)})):[],wait=[...sale];
  if(shop.id==='riepas')wait.push({kind:'golf3',u:-5.3,v:8.7,up:LIFT,plate:'GAIDU'}); // on the lift, with bare hubs in front
  // Lots never move. Each would otherwise have every matrix below it multiplied again in every frame.
  scene.add(group);group.updateMatrix();group.matrixAutoUpdate=false;group.updateMatrixWorld(true);
  // Made when the lot is found shut: who has opened them all never needs it.
  const fence=()=>{const f=builder(shop);shutLot(f,look,baysOf(shop),POSTER);return [join(f.solid,paint,true),join(f.print,board,false)]};
  sites.push({shop,group,ring,ground:b.ground,wait,sale,cars:[],autos:[],lights,board,fence,shut:false,barred:null});
 }
 /** The next car of a lot, a small step at a time and not in the scene yet. */
 function*nextCar({ground,wait,autos}){
  const {kind,u,v,up=0,color,plate,rim}=wait[0],auto=yield*carSteps(kind,{remote:true,plate,color});
  // Each parked E46 has its own materials. Leave the brake discs and chrome caps alone.
  if(rim)for(const {rolling} of auto.wheels)rolling.traverse(o=>{if(o.material?.name==='wheel')o.material.color.setHex(rim)});
  const {group:body,chassis}=auto;
  if(up)for(const o of [...body.children])if(o!==chassis&&o.position.y>.2&&o.position.z<-.5)body.remove(o);
  yield*shaped(auto);wait.shift();autos.push(auto);
  body.position.set(u,ground(u,v)+.035+up,-v);body.rotation.set(Math.atan2(ground(u,v-1.3)-ground(u,v+1.3),2.6),pi,0,'YXZ');
  return park(body);
 }
 const enter=(group,cars,body)=>{group.add(body);cars.push(body);body.updateMatrixWorld(true)};
 let clock=0,next=0,coming=null,making=null,spin=0,wanted=0,away=false,lastNight=-1; // making: the car being built, {site,first,work}
 // Start before the lot is in view, a few milliseconds in a frame, then hand the shaders over in small steps in prepare().
 function go(ms){
  const {site,first,work}=making,{group,cars,wait}=site;
  if(site.shut||!group.visible||boxes.hold||wait[0]!==first){making=null;return}
  if(!work.work(ms))return;
  making=null;next=.4;Object.assign(work.made.userData,{whose:'placis',sale:isLot(site.shop)?site.shop.id:''});coming={body:work.made,group,cars,ready:prepare(work.made)};
 }
 /** The cars for sale that wait for their shaders, one new shader at most each time. */
 function finish(){
  if(boxes?.street())return;
  for(const p of plain)if(p.ready()){p.body.userData.waits=false;plain.splice(plain.indexOf(p),1);return}
 }
 return {
  sites,can,finish,
  /** Whether cars for sale, or his own in the garages, still wait. */
  get waits(){return plain.length>0||!!boxes?.waits},
  /** The garages of the player: doors, cars and name plates. */
  boxes,
  update(dt,x,z,night=0,active=''){
   clock+=dt;
   if(night!==lastNight){
    lastNight=night;bulb.color.copy(dim).lerp(lit,night);
    // Printed boards are lit from inside after dark; by day they are as bright as a wall in the sun.
    for(const m of prints)m.color.setScalar(.9+(m.userData.night-.9)*night); // a yellow one would outshine its own letters
   }
   boxes.update(dt,x,z);
   // Drawn before its shaders are finished, a car would stop the whole picture until they are.
   if(coming?.ready()){enter(coming.group,coming.cars,coming.body);coming=null}
   // Where each first drawing takes a second it does not get them now, see wait() in world.js. It stands there in plain colours, and the next one comes.
   else if(coming?.body.userData.waits){plain.push(coming);enter(coming.group,coming.cars,coming.body);coming=null}
   finish();
   if(making)go(left());
   office.visible=Math.hypot(desk.x-x,desk.z-z)<170;
   if(office.visible)office.material.opacity=!officeOpen?.3:active===desk.id?.28:.55+.2*Math.sin(clock*3);
   for(const site of sites){
    const {shop,group,ring,wait,sale,cars,autos,shut}=site;
    const d=Math.hypot(shop.x-x,shop.z-z);
    group.visible=d<(light?230:winter?340:420);ring.visible=d<170&&!shut;
    for(const o of cars)if(o.visible=d<170)thin(o,x,z); // seven cars are too much to draw for a speck far away
    if(shop.id==='gatis'&&group.visible)thin(wreck,x,z);
    // A weak phone has no room for the cars of all three lots at once: Safari closes heavy pages.
    if(light&&sale.length&&autos.length&&!group.visible&&coming?.cars!==cars){
     for(const a of autos)scrap(group,a);
     autos.length=cars.length=0;wait.splice(0,Infinity,...sale);
    }
    // A map jump (or a replay) can start inside the circle. The two
    // BMWs share the same model, normally loaded before the first shot.
    if(shop.id==='turbo'&&d<=shop.r&&wait.length===sale.length&&!boxes.hold){
     if(making?.site===site)making=null;
     while(wait.length&&available(wait[0].kind,true))enter(group,cars,atOnce(nextCar(site)));
    }
    // Not while he looks round in his garages: the picture must not stop there.
    if(wait.length&&!shut&&!coming&&!making&&!boxes.hold&&d<(light?205:325)&&(next-=dt)<=0&&available(wait[0].kind,true))making={site,first:wait[0],work:gradual(nextCar(site))};
    if(ring.visible)ring.material.opacity=active===shop.id?.28:.55+.2*Math.sin(clock*3);
    if(shop.id==='turbo'){
     // Wave once as the driver enters the yard. The film takes over at the counter.
     if(d>22)greeting=0;
     else if(d<14||greeting>0)greeting=Math.min(3,greeting+dt);
     svilpe.mesh.visible=d<65;
     if(svilpe.mesh.visible&&!calm)svilpe.pose(clock,0,T.MathUtils.smoothstep(greeting,0,.5)-T.MathUtils.smoothstep(greeting,1.8,2.4));
    }
    if(shop.id==='gatis'&&d<120){
     spin+=(wanted-spin)*(1-Math.exp(-dt*(wanted>spin?5:.9)));
     if(Math.abs(spin)>.01)for(const m of rollers)m.rotation.x=(m.rotation.x+spin/.17*dt)%(pi*2);
     arm.rotation.z=-.35+.25*Math.sin(clock*(d<12?4:1.6));
    }
   }
  },
  setDyno(on,speed=0){wanted=on?speed:0},
  /** Outside its hours the ring of the council is grey. */
  setOffice(open){if(open!==officeOpen){officeOpen=open;office.material.color.setHex(open?GOLD:0x9a9a9e)}},
  setShut(ids){
   for(const s of sites){
    const shut=isLot(s.shop)&&ids.includes(s.shop.id);if(shut===s.shut)continue;
    s.shut=shut;for(const l of lamps.get(s.shop))l.down=shut;
    s.lights.material=shut?dead:bulb;s.board.userData.night=shut?.3:1;lastNight=-1;
    const map=s.board.map,g=map.image.getContext('2d');garageSigns(g,s.shop,shut?ladder.find(e=>e.id===lots.find(l=>l.id===s.shop.id).boss).whom:null);map.needsUpdate=true;
    if(shut){
     s.barred=s.fence();for(const m of s.barred)m.updateMatrixWorld(true);
     if(coming?.cars===s.cars)coming=null;
     for(const a of s.autos)scrap(s.group,a);
     s.autos.length=s.cars.length=0;s.wait.splice(0,Infinity,...s.sale);
    }else{for(const m of s.barred){s.group.remove(m);m.geometry.dispose()}s.barred=null}
   }
  },
  setGatis(visible){gatis.visible=visible},
  /** No parked cars while he is at the counter of a workshop. The next update() brings them back. */
  clear(){for(const s of sites)for(const o of s.cars)o.visible=false;boxes.clear()},
  hide(shop){
   for(const s of sites)s.ring.visible=false;office.visible=false;
   if(shop?.id==='turbo')svilpe.mesh.visible=false;
  }
 };
}
