// What makes the workshops, the garages, the car lots and the filling station look used: walls with openings
// and a room behind them, tools, tyres, lamps, neon, papers on the doors and oil on the ground. Computers only.
// Everything is built with the builder `b` of workshops.js, in lot axes: u right, y up, v ahead.
import * as T from 'three';
import {ultra} from './device.js';
import * as K from './surfaces.js';
import {H} from './height.js';
import {spot,row as plan} from './places.js';

const pi=Math.PI,steel=0x6a7377,dark=0x23282b,black=0x17181a,zinc=0x9ba2a4,wood=0x9a7a55,rubber=0x1b1c1e;
const fixed={fixed:true};
/**
 * A set of parts that stands level at (u,v) and may be turned by `ry`: a to its right, y above the ground, d ahead.
 */
export const on=(b,u,v,ry=0)=>{
 const g=b.ground(u,v),c=Math.cos(ry),s=Math.sin(ry),at=(a,d)=>[u+c*a-s*d,v+c*d+s*a];
 return {
  box(col,a,y,d,w,h,e,o){const [x,z]=at(a,d);b.box(col,x,g+y,z,w,h,e,{...fixed,ry,...o})},
  cyl(col,a,y,d,r,h,o){const [x,z]=at(a,d);b.cyl(col,x,g+y,z,r,h,{...fixed,ry,...o})},
  at(a,y,d){const [x,z]=at(a,d);return [x,g+y,z]}
 };
};
/** A bar from one point to another. */
export function rod(b,color,[u,y,v],[U,Y,V],r=.02,o={}){
 const a=new T.Vector3(u,y,-v),c=new T.Vector3(U,Y,-V),d=c.clone().sub(a),l=d.length();
 const g=new T.CylinderGeometry(r,r,l,ultra?o.n||6:Math.min(o.n||4,6));g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.normalize()));
 b.add(g,color,(u+U)/2,(y+Y)/2,(v+V)/2,{...fixed,...o});
}
const tyre=(b,u,y,v,o={})=>{
 b.add(new T.TorusGeometry(.225,.094,ultra?9:5,ultra?26:13),rubber,u,y,v,{...fixed,rx:pi/2,...o});
 b.add(new T.CylinderGeometry(.19,.19,.10,ultra?20:9),o.rim??0x2a2c2f,u,y,v,{...fixed,...(o.rx===0?{rx:pi/2,ry:o.ry||0}:{})});
};
/** Stacked tyres, a little out of line. */
export function pile(b,u,v,n){for(let i=0;i<n;i++)tyre(b,u+Math.sin(i*2.7+u)*.035,b.ground(u,v)+.1+i*.19,v+Math.cos(i*3.1)*.03)}
export function barrel(b,u,v,color){
 const g=b.ground(u,v);
 b.cyl(color,u,g+.44,v,.285,.87,{...fixed,n:24});for(const y of ultra?[.03,.30,.59,.87]:[.30,.59])b.add(new T.TorusGeometry(.287,.014,ultra?6:3,ultra?24:14),color,u,g+y,v,{...fixed,rx:pi/2});
 b.cyl(0x35393b,u,g+.862,v,.268,.02,{...fixed,n:24});b.cyl(0xc7a13a,u+.15,g+.885,v,.035,.03,{...fixed,n:8});
}
export function pallet(b,u,v,ry=0,n=1){
 const p=on(b,u,v,ry);for(let k=0;k<n;k++){
  for(const d of [-.5,0,.5])p.box(wood,0,.145*k+.05,d,.8,.075,.10,{s:K.PLANKS,turn:true});
  for(let i=0;i<5;i++)p.box(i%2?wood:0x86684a,(i-2)*.17,.145*k+.11,0,.13,.022,1.18,{s:K.PLANKS});
 }
 return p;
}
export function wheelie(b,u,v,color=0x2f4d3a,ry=0){
 const p=on(b,u,v,ry);
 p.box(color,0,.56,0,.54,.84,.58);p.box(color,0,.93,0,.6,.05,.66);p.box(color,0,1.0,0,.62,.08,.70);p.box(black,0,1.0,.36,.44,.035,.035);
 p.box(0xd9ddd8,0,.72,-.293,.2,.13,.006);
 for(const s of [-1,1])p.cyl(black,s*.27,.10,.25,.10,.05,{rz:pi/2,n:14});
}
export function extinguisher(b,u,v,front=-1){
 const g=b.ground(u,v);b.cyl(0xb7231d,u,g+.62,v,.075,.44,{...fixed,n:16});b.cyl(0xb7231d,u,g+.87,v,.075,.07,{...fixed,top:.03,n:16});b.cyl(black,u,g+.93,v,.018,.07,{...fixed,n:8});
 b.box(black,u,g+.96,v+front*.04,.035,.025,.13,fixed);b.box(0xf1efe6,u,g+.62,v+front*.073,.08,.14,.012,fixed);rod(b,black,[u+.04,g+.92,v],[u+.09,g+.55,v+front*.03],.011);
}
/** Gas bottles behind bars. */
export function bottles(b,u,v,n=4){
 const g=b.ground(u,v),w=n*.34;b.box(0x8d9294,u,g+.03,v,w+.2,.05,.62,fixed);
 for(let i=0;i<n;i++){const x=u+(i-(n-1)/2)*.34,c=[0xb8322b,0x3f6f8e,0xb8322b,0xb9b9b2][i%4];b.cyl(c,x,g+.42,v,.14,.72,{...fixed,n:18});b.add(new T.SphereGeometry(.14,ultra?16:8,ultra?6:3,0,pi*2,0,pi/2),c,x,g+.78,v,fixed);b.cyl(zinc,x,g+.95,v,.055,.09,{...fixed,n:10})}
 for(const s of [-1,1])for(const d of [-.3,.3])b.box(steel,u+s*(w/2+.08),g+.65,v+d,.04,1.3,.04,fixed);
 for(const y of [.3,.7,1.1,1.3])for(const d of [-.3,.3])b.box(steel,u,g+y,v+d,w+.18,.025,.02,fixed);
}
/** Outside part of an air conditioner on a wall that faces `ry` (0 to the road, pi/2 to the right). */
export function cooler(b,u,y,v,ry=0){
 const f=Math.sin(ry),g=-Math.cos(ry);b.box(0xe3e4df,u+f*.17,y,v+g*.17,.8,.56,.28,{...fixed,ry});
 b.add(new T.CircleGeometry(.215,20),0x24282a,u+f*.312+Math.cos(ry)*-.12,y,v+g*.312+Math.sin(ry)*-.12,{...fixed,ry});
 if(ultra)b.add(new T.TorusGeometry(.215,.012,5,22),0xc2c6c5,u+f*.314+Math.cos(ry)*-.12,y,v+g*.314+Math.sin(ry)*-.12,{...fixed,ry});
 if(ultra)for(let i=0;i<4;i++)b.box(0xc2c6c5,u+f*.318+Math.cos(ry)*-.12,y,v+g*.318+Math.sin(ry)*-.12,.42,.009,.006,{...fixed,ry,rz:i*pi/4});
}
/** Steel door: leaf with a small window, frame, handle, closer, a step and a mat before it. Looks to the road. */
export function steelDoor(b,u,y,v,{w=.95,h=2.1,color=0x4b5b60,paper=K.HOURS2,sill=y}={}){
 b.box(0x2c3133,u,y+h/2,v+.03,w+.16,h+.12,.10,fixed);b.box(color,u,y+h/2,v-.035,w,h-.03,.05,fixed);
 for(const e of [.42,-.52])b.box(color,u,y+h/2+e,v-.066,w-.26,.72,.014,fixed);
 b.pane(u,y+1.56,v-.077,.42,.5,0,0xd9dcd9,K.OFFICE,K.sashes(1));
 rod(b,0xc9cccb,[u-w/2+.12,y+.9,v-.12],[u-w/2+.12,y+1.2,v-.12],.013);for(const e of [.92,1.18])rod(b,0xc9cccb,[u-w/2+.12,y+e,v-.05],[u-w/2+.12,y+e,v-.12],.009);
 b.box(0xb9bdbc,u+.1,y+h-.09,v-.085,.32,.05,.05,fixed);b.paper(paper,u+.24,y+1.16,v-.075,.2,.2,0);
 b.box(0xa19d94,u,(y+sill)/2-.2,v-.42,w+.5,y-sill+.4-.01,.8,{...fixed,s:K.CONCRETE});b.box(0x2f2c28,u,y+.004,v-.36,w*.8,.02,.46,fixed);
}
/** Sectional door in its opening. `open` is the share that is rolled up; the rest shows panels with micro ribs and a row of windows. */
export function sectional(b,u,y,v,w,h,open=0,color=0xd3d6d3){
 const n=5,each=h/n;
 for(let i=0;i<n;i++){
  const low=y+i*each+open*h;if(low>y+h-.05)break;const tall=Math.min(each,y+h-low),mid=low+tall/2;
  b.box(color,u,mid,v,w-.04,tall-.012,.05,fixed);
  if(tall>each*.9){
   if(i===2)for(const s of [-1,0,1])b.pane(u+s*w*.29,mid,v-.027,w*.25,each*.6,0,0x2b2f31,K.WORKSHOP,K.sashes(1));
   else for(const e of [-.17,0,.17])b.box(color,u,mid+e*each*1.6,v-.03,w-.10,.022,.018,fixed);
  }else b.box(0x24282a,u,low+.02,v,w-.04,.04,.055,fixed);
 }
 if(open<.05)b.box(black,u,y+.018,v-.005,w-.04,.036,.06,fixed);
 b.box(0xb9bdbc,u+w*.12,y+open*h+.3,v-.05,.18,.03,.03,fixed);
 for(const s of [-1,1])b.box(0x7f878a,u+s*(w/2-.01),y+h/2,v+.05,.045,h,.07,fixed);
}
/** A lamp on a swan neck over a sign or a door. */
export function swan(b,u,y,v,reach=.42){
 rod(b,black,[u,y,v],[u,y+.16,v-reach*.6],.014);rod(b,black,[u,y+.16,v-reach*.6],[u,y+.06,v-reach],.014);
 b.cyl(0x2a3033,u,y+.0,v-reach-.02,.13,.12,{...fixed,top:.04,n:14});b.glow(u,y-.062-b.ground(u,v-reach),v-reach-.02,.15,.02,.15);
}
/** Tubes of neon around a board that looks to the road. */
export function neon(b,u,y,v,w,h,color){
 const r=.036;for(const s of [-1,1]){b.glow(u,y+s*h/2,v,w+r,r,r,color,true);b.glow(u+s*w/2,y,v,r,h+r,r,color,true)}
}
/** A bench with a vice, tins and a drawer or two. */
export function workbench(b,u,y,v,w=2.2,inside=.4){
 const o={...fixed,inside};
 b.box(0x8a6844,u,y+.89,v,w,.07,.62,{...o,s:K.PLANKS,turn:true});for(const s of [-1,1])b.box(0x3f5a63,u+s*(w/2-.22),y+.43,v,.4,.86,.56,o);
 for(const s of [-1,1])for(let i=0;i<4;i++)b.box(0xc3c7c6,u+s*(w/2-.22),y+.16+i*.2,v-.29,.2,.018,.02,o);
 b.box(0x2f5f8c,u-w*.32,y+1.0,v-.16,.14,.15,.26,o);b.box(zinc,u-w*.32,y+1.06,v-.34,.16,.06,.08,o);
 const c=[0xb5381f,0x2f6a8c,0xd3a21e,0x3f7d45,0xd8d5cb];for(let i=0;i<6;i++)b.cyl(c[i%5],u+w*(-.1+i*.09),y+.93+.07+.02*(i%3),v+.12*(i%2),.055,.15+.04*(i%3),{...o,n:12});
}
/** Shelves on posts with boxes, canisters and tins. */
export function shelves(b,u,y,v,w=2,rows=4,inside=.4,h=2){
 const o={...fixed,inside};for(const s of [-1,1])for(const d of [-.2,.2])b.box(0x4f5c60,u+s*w/2,y+h/2,v+d,.045,h,.045,o);
 const c=[0xb5381f,0x2f6a8c,0xd3a21e,0x3f7d45,0xcdbd98,0x5f686c,0xb99a6c];
 for(let r=0;r<rows;r++){
  const e=y+.18+r*(h-.25)/(rows-.6);b.box(0x7f878a,u,e,v,w,.03,.44,o);
  for(let q=-w/2+.06,i=r*3;q<w/2-.2;i++){const k=.14+((i*37)%19)/19*.24,t=.12+((i*53)%23)/23*.2;if(i%5!==4)b.box(c[(i*3+r)%7],u+q+k/2,e+.015+t/2,v+((i*7)%5-2)*.03,k-.02,t,.24,i%7===6?{...o,s:K.PLANKS}:o);q+=k+.02}
 }
}
/** A cabinet on castors with bright drawers. */
export function trolley(b,u,y,v,color=0xb3261e,inside=.4){
 const o={...fixed,inside};b.box(color,u,y+.52,v,.72,.82,.46,o);b.box(0x1f2326,u,y+.945,v,.76,.03,.5,o);
 for(let i=0;i<6;i++){b.box(color,u,y+.2+i*.128,v-.235,.66,.112,.02,o);b.box(0xc3c7c6,u,y+.235+i*.128,v-.25,.5,.014,.018,o)}
 for(const s of [-1,1])for(const d of [-1,1])b.cyl(black,u+s*.28,y+.055,v+d*.17,.055,.04,{...o,rz:pi/2,n:10});
}
/** Two post lift: posts, arms at knee height, a beam above and yellow and black on its feet. */
export function lift(b,u,y,v,wide=2.7,inside=.4,color=0x2f5f8c){
 const o={...fixed,inside};
 for(const s of [-1,1]){const x=u+s*wide/2;b.box(color,x,y+1.3,v,.26,2.6,.30,o);b.box(0x1c1f21,x-s*.10,y+1.3,v,.1,2.5,.2,o);b.box(0x8b8f8e,x,y+.03,v,.42,.06,.6,o);
  for(let i=0;i<4;i++)b.box(i%2?black:0xe0b421,x,y+.10+i*.09,v-.156,.262,.09,.012,o);
  for(const d of [-1,1])rod(b,0x33393c,[x-s*.12,y+.42,v],[x-s*.95,y+.42,v+d*.85],.045,{inside,n:8}),b.cyl(black,x-s*.95,y+.48,v+d*.85,.07,.05,{...o,n:12})}
 b.box(color,u,y+2.64,v,wide+.26,.13,.2,o);
}

/** Sheet metal hall seen from the road: walls with openings, a room behind them, a roof with gutters and flues. */
export function shell(b,{u,v,U,V,h,color,trim,openings=[],surface=K.SHEET,inside=.34,roof=0x6e7476,flat=true}){
 const cu=(u+U)/2,cv=(v+V)/2,corners=[[u,v],[U,v],[U,V],[u,V]].map(p=>b.ground(...p)),g=b.ground(cu,cv),top=g+h,low=Math.min(...corners)-.3;
 const floor=Math.max(b.ground(u,v),b.ground(U,v),b.ground(cu,v))+.09,s=surface,t=.14,w=U-u,d=V-v;
 // A plinth of concrete, then the sheets between the openings.
 const wall=(a,c,e,f)=>{if(c-a>.02&&f-e>.02)b.box(color,(a+c)/2,(e+f)/2,v+t/2,c-a,f-e,t,{...fixed,s})};
 let q=u;for(const o of [...openings].sort((a,b)=>a.u-b.u)){
  wall(q,o.u-o.w/2,floor+.06,top);const e=o.sill?floor+o.sill:floor,f=e+o.h;if(o.sill)wall(o.u-o.w/2,o.u+o.w/2,floor+.06,e);wall(o.u-o.w/2,o.u+o.w/2,f,top);
  // The flashing around it.
  for(const k of [-1,1])b.box(trim,o.u+k*(o.w/2+.04),(e+f)/2,v-.012,.09,f-e+.1,.05,fixed);b.box(trim,o.u,f+.045,v-.02,o.w+.17,.09,.07,fixed);
  q=o.u+o.w/2;
 }
 wall(q,U,floor+.06,top);
 for(const x of [u+t/2,U-t/2])b.box(color,x,(floor+top)/2+.03,cv,t,top-floor-.06,d-.002,{...fixed,s});
 b.box(color,cu,(floor+top)/2+.03,V-t/2,w,top-floor-.06,t,{...fixed,s});
 const foot={...fixed,s:K.CONCRETE};
 for(const [a,c,x,z] of [[cu,v+.02,w+.1,.26],[cu,V-.02,w+.1,.26],[u+.02,cv,.26,d+.1],[U-.02,cv,.26,d+.1]])b.box(0xa19d94,a,(low+floor+.05)/2,c,x,floor+.05-low,z,foot);
 b.box(0x9a9790,cu,floor-.05,cv,w-.2,.1,d-.2,{...foot,inside:inside*.8});
 // Corners, gutters and pipes.
 for(const x of [u,U])for(const z of [v,V])b.box(trim,x+(x<cu?-.012:.012),(floor+top)/2,z+(z<cv?-.012:.012),.13,top-floor,.13,fixed);
 b.box(roof,cu,top+.09,cv,w+.36,.10,d+.36,{...fixed,s:flat?K.FELT:K.SHEET});
 for(const [a,c,x,z] of [[cu,v-.19,w+.42,.05],[cu,V+.19,w+.42,.05],[u-.19,cv,.05,d+.42],[U+.19,cv,.05,d+.42]])b.box(trim,a,top+.06,c,x,.27,z,fixed);
 b.box(0xd7d9d5,cu,top-.02,cv,w-.2,.06,d-.2,{...fixed,s:K.SHEET,inside:inside*.8});
 for(const x of [u-.07,U+.07]){rod(b,zinc,[x,b.ground(x,V-.3)+.12,V-.3],[x,top,V-.3],.045,{n:10});for(const e of [.6,2.2])b.box(zinc,x,g+e,V-.3,.13,.04,.13,fixed)}
 // Inside walls, lighter than the sheets and lit by the lamps under the ceiling.
 if(openings.some(o=>o.open)){
  const o={...fixed,inside,s:K.PAINT};b.box(0xbfc0b8,cu,(floor+top)/2,V-t-.02,w-.3,top-floor-.1,.03,o);for(const x of [u+t+.02,U-t-.02])b.box(0xb6b8b1,x,(floor+top)/2,cv,.03,top-floor-.1,d-.3,o);
  b.box(0x5c7a72,cu,floor+.55,V-t-.045,w-.32,1.1,.02,o);
 }
 return {floor,top,g};
}
export function tubes(b,u,y,v,l=1.6,inside=.8){b.box(0xe3e5e1,u,y+.035,v,.2,.05,l,{...fixed,inside});for(const s of [-.05,.05])b.glow(u+s,y-.005-b.ground(u,v),v,.035,.035,l-.1)}
/** A flue with a hat, and a round fan. */
export function flue(b,u,y,v,h=1.1){b.cyl(zinc,u,y+h/2,v,.11,h,{...fixed,n:14});b.cyl(zinc,u,y+h+.1,v,.19,.1,{...fixed,top:.03,n:14});b.cyl(0x44494b,u,y+.04,v,.17,.08,{...fixed,n:14})}
export function vent(b,u,y,v){b.cyl(zinc,u,y+.15,v,.22,.3,{...fixed,n:16});b.add(new T.SphereGeometry(.31,ultra?14:8,ultra?6:3,0,pi*2,0,pi/2),zinc,u,y+.28,v,{...fixed})}

// ---- oil, rubber and cracks on the ground ----
let marks=null;
function ink(){
 if(marks)return marks;
 const c=document.createElement('canvas');c.width=c.height=512;const g=c.getContext('2d');let seed=77;const r=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const blot=(x,y,s,a)=>{const f=g.createRadialGradient(x,y,0,x,y,s);f.addColorStop(0,`rgba(20,18,17,${a})`);f.addColorStop(.62,`rgba(24,21,19,${a*.8})`);f.addColorStop(1,'rgba(30,27,24,0)');g.fillStyle=f;g.fillRect(x-s,y-s,2*s,2*s)};
 for(let i=0;i<34;i++){const a=r()*6.28,d=r()**1.6*92;blot(128+Math.cos(a)*d,128+Math.sin(a)*d,3+r()*13,.34)} // drops
 for(let i=0;i<26;i++){const a=r()*6.28,d=r()*56;blot(384+Math.cos(a)*d*1.3,128+Math.sin(a)*d,22+r()*26,.13)} // a pool
 g.lineCap='round';g.lineCap='butt';for(const w of [-1,1])for(let i=0;i<60;i++){const a=i/60;g.strokeStyle=`rgba(26,25,24,${.36*Math.sin(a*pi)**1.4*(.8+.2*r())})`;g.lineWidth=7.5+r();g.beginPath();g.arc(128+90,512+20,170+w*27,-pi*.5-a*.8-.0136,-pi*.5-a*.8);g.stroke()} // a turn of the wheels
 g.strokeStyle='rgba(34,32,30,.42)';for(let k=0;k<3;k++){let x=270+r()*30,y=300+k*70,q=0;g.lineWidth=1.2;g.beginPath();g.moveTo(x,y);while(x<500){x+=6+r()*13;y+=(r()-.5)*17;q++;g.lineTo(x,y);if(q%6===0){g.moveTo(x,y);g.lineTo(x+20*r(),y+34*(r()-.5));g.moveTo(x,y)}}g.stroke()}
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
 return marks=new T.MeshLambertMaterial({map,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-6});
}
export const DROPS=0,POOL=1,TURN=2,CRACK=3;
/** `list` holds [kind,u,v,width,length,turn]. One transparent mesh that follows the ground of the lot. */
export function stains(group,shop,base,list){
 if(!ultra||!list.length)return;
 const pos=[],uv=[],index=[],n=6;
 for(const [kind,u,v,w,l,turn=0] of list){
  const k=pos.length/3,c=Math.cos(turn),s=Math.sin(turn);
  for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){
   const a=(i/n-.5)*w,b=(j/n-.5)*l,x=u+a*c-b*s,z=v+a*s+b*c;
   pos.push(x,H(...spot(shop,x,z))-base+.028,-z);uv.push((kind%2+.01+.98*i/n)/2,1-((kind>>1)+.01+.98*(1-j/n))/2);
  }
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){const q=k+j*(n+1)+i;index.push(q,q+1,q+n+1,q+1,q+n+2,q+n+1)}
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(index);g.computeVertexNormals();
 const m=new T.Mesh(g,ink());m.receiveShadow=true;m.renderOrder=1;m.userData.moves=false;group.add(m);
}

// ---- whole lots ----
/** The hall of the turbo and paint shops. `look` holds its colours and `neon` the colour of the tubes. */
export function garage(b,shop,look){
 const paint=shop.id==='krasotava',turbo=shop.id==='turbo',half=turbo?-3.1:1.0,openness=turbo?.58:.52,F=5.3;
 const doors=[-3.1,1.0].map(u=>({u,w:3.4,h:2.86,open:u===half}));
 const {floor,top}=shell(b,{u:-6.4,v:F,U:6.4,V:10.9,h:4,color:look.wall,trim:look.trim,openings:[...doors,...(paint?[]:[{u:4.5,w:1.02,h:2.12},{u:5.68,w:.86,h:1.05,sill:1.06}])]});
 for(const d of doors){
  sectional(b,d.u,floor,F+.09,d.w,d.h,d.open?openness:0);
  // A ramp up to the floor.
  const g=b.ground(d.u,F-.8),rise=floor-g;b.box(0x9c988f,d.u,(floor+g)/2-.07,F-.36,d.w+.1,.12,.84,{fixed:true,s:K.CONCRETE,rx:Math.atan2(rise,.8)});
  if(ultra)for(const s of [-1,1]){b.cyl(0xe0b421,d.u+s*(d.w/2+.02),b.ground(d.u,F-.2)+.42,F-.2,.055,.84,{fixed:true,n:12});for(const y of [.3,.62])b.cyl(black,d.u+s*(d.w/2+.02),b.ground(d.u,F-.2)+y,F-.2,.0565,.12,{fixed:true,n:12})}
 }
 // The room behind the open door.
 lift(b,half,floor,F+2.4,2.75,.42,look.trim);tubes(b,half-.9,top-.22,F+2.4,2.6);tubes(b,half+.9,top-.22,F+2.4,2.6);
 workbench(b,half-.35,floor,F+5.0,2.3,.42);shelves(b,half-1.75,floor,F+4.95,1.2,4,.42);trolley(b,half+1.25,floor,F+4.4,look.trim,.42);
 for(let i=0;i<4;i++)tyre(b,half+1.35,floor+.1+i*.19,F+3.5,{inside:.3});
 // Tools on a green board.
 b.box(0x40584c,half-.35,floor+1.72,F+5.4,2.2,.95,.03,{fixed:true,inside:.42});
 for(let i=0;i<13;i++)b.box(0xc3c8c8,half-1.3+i*.16,floor+1.78+(i%3)*.04,F+5.37,.03,.28+.08*(i%4),.02,{fixed:true,inside:.42});
 if(turbo){ // an engine on its stand
  const x=half+.2,y=floor,z=F+3.2,o={fixed:true,inside:.4};b.box(0xb3261e,x,y+.09,z,.7,.07,.9,o);b.box(0xb3261e,x,y+.42,z+.34,.09,.7,.09,o);b.box(0x74797b,x,y+.72,z,.46,.4,.6,o);b.box(0x34383a,x,y+.97,z,.38,.12,.56,o);b.cyl(0xb9bfc2,x+.32,y+.78,z-.1,.13,.12,{...o,rx:pi/2});b.cyl(0x8a4a30,x+.32,y+.78,z+.06,.12,.12,{...o,rx:pi/2});
 }
 if(!paint){
  steelDoor(b,4.5,floor,F+.08,{color:0x46565c,sill:b.ground(4.5,F-.4)});swan(b,4.5,floor+2.42,F-.02,.4);
  b.pane(5.68,floor+1.06+.525,F+.06,.86,1.05,0,0xeef0ee,K.OFFICE,K.sashes(1));b.box(zinc,5.68,floor+1.03,F-.05,.98,.03,.2,{fixed:true});
  for(let i=0;i<5;i++)rod(b,0x3a4043,[5.34+i*.17,floor+1.08,F-.03],[5.34+i*.17,floor+2.08,F-.03],.008);
  b.paper(K.WANTED,3.62,floor+1.62,F-.032,.3,.3,0);b.box(0x9aa1a3,3.62,floor+1.1,F-.09,.3,.4,.14,{fixed:true});b.paper(K.VOLTS,3.62,floor+1.12,F-.162,.16,.16,0);
 }else{b.paper(K.NOSMOKING,-.98,floor+1.7,F-.032,.42,.42,0)}
 b.paper(K.CAMERA,-5.55,floor+1.75,F-.032,.34,.34,0);
 b.box(0xe9ebe8,-6.2,top-.35,F-.12,.09,.09,.2,{fixed:true,rx:.3});b.box(black,-6.2,top-.38,F-.225,.06,.06,.02,{fixed:true,rx:.3});
 // The board on the roof: a tray with a lit rim, braces behind it and neon around it.
 b.box(dark,-.2,b.ground(-.2,5.12)+4.62,5.2,7.9,1.98,.30,{fixed:true});b.sign(look.parts.MAIN,-.2,4.62,5.04,7.7,1.88);
 neon(b,-.2,b.ground(-.2,5.0)+4.62,5.0,7.98,2.06,look.neon);
 for(const u of [-3.4,-1.2,1.0,3.1]){rod(b,steel,[u,top+.12,6.3],[u,top+1.4,5.34],.03);rod(b,steel,[u,top+.12,5.36],[u,top+1.5,5.36],.03)}
 b.box(dark,-1.05,b.ground(-1.05,5.2)+3.3,5.25,7.3,.5,.08,{fixed:true});b.sign(look.parts.STRIP,-1.05,3.3,5.2,7.2,.42);
 b.box(0xdfe1dd,6.43,b.ground(6.44,8)+1.9,8,.06,1.82,1.82,{fixed:true});b.sign(look.parts.POSTER,6.475,1.9,8,1.7,1.7,pi/2);
 for(const u of [-5,-2.5])swan(b,u,top-.32,F-.02,.55);swan(b,2.0,top-.32,F-.02,.55);swan(b,5.6,top-.32,F-.02,.55);
 // On the roof and at the sides.
 flue(b,-4.6,top+.14,8.6,1.2);vent(b,-1,top+.14,8.4);vent(b,2.4,top+.14,8.4);if(paint)for(const u of [3.8,4.6]){flue(b,u,top+.14,9.4,1.9);b.box(zinc,u,top+.45,8.9,.5,.6,.7,{fixed:true})}
 cooler(b,6.44,b.ground(6.9,9.7)+2.9,9.9,pi/2);
 pile(b,-7.7,7.0,5);pile(b,-8.35,7.1,3);pile(b,-8.1,7.65,4);barrel(b,6.95,5.9,0x2f5f8c);barrel(b,7.55,6.2,0x9b3a2c);
 wheelie(b,-6.95,9.3,0x2f4d3a,pi/2);if(ultra)bottles(b,-7.3,10.4,3);
 // Boxes and an old gearbox on a pallet.
 const p=pallet(b,7.6,8.6,.2,2);p.box(0xb39468,-.25,.47,0,.5,.36,.5,{ry:.2});p.box(0x8b9092,.3,.44,.05,.4,.3,.5,{ry:.5});p.cyl(0x7b8082,.3,.44,-.3,.19,.22,{rx:pi/2});
 extinguisher(b,-1.03,F-.14);
}
export const tyreStains=[[1,-5.3,3.8,2.2,2.6,.4],[0,-.8,3.4,2.4,2.4],[2,-3.4,-2.6,7,7,.3],[2,3.6,-4.8,7,7,2.2],[3,-4.5,.2,7,5,.2],[1,-.8,6.4,1.8,2]];
export const garageStains=[[0,.2,.4,3,3],[1,-2.8,2.4,2.2,2.6,.4],[0,3.2,-1.2,2.4,2.4,1],[2,-3.8,-3,7,7,.3],[2,4.4,-5.6,7,7,2.2],[3,-5,-1,7,5,.2],[3,3,2,6,4,1.4],[1,1,3.8,2,1.4]];

/** Gatis' place: his open bay stays as it was, but it is a real shed now, with everything a tuner hoards. */
export function gatis(b,shop,look){
 const F=-3.2,W=look.wall,g=b.ground(0,1),top=g+3.31,I=.46,o={...fixed,inside:I};
 for(const s of [-1,1]){
  const x=s*3.58,low=Math.min(b.ground(x,F),b.ground(x,5.6))-.35;
  b.box(W,x,(top+low)/2,1.2,.12,top-low,8.9,{...fixed,s:K.SHEET});b.box(0xaeb1aa,x-s*.075,(top+g+.9)/2,1.2,.03,top-g-.95,8.7,o);b.box(0x2f4a3b,x-s*.08,g+.52,1.2,.03,.95,8.7,o);
  b.box(look.trim,x,(top+low)/2,F-.02,.2,top-low,.2,fixed);
  // Buffers of old tyres and yellow posts at the mouth.
  b.cyl(0xe0b421,s*3.28,b.ground(s*3.28,-3.05)+.45,-3.05,.06,.9,{...fixed,n:14});for(const y of [.3,.62])b.cyl(black,s*3.28,b.ground(s*3.28,-3.05)+y,-3.05,.0615,.12,{...fixed,n:14});
  for(const v of [-1.6,1.0,3.6])b.box(0x6b7478,x-s*.12,g+1.62,v,.1,3.3,.14,o);
 }
 const lowBack=Math.min(b.ground(-3.5,5.7),b.ground(3.5,5.7))-.35;
 b.box(W,0,(top+lowBack)/2,5.66,7.28,top-lowBack,.12,{...fixed,s:K.SHEET});b.box(0xaeb1aa,0,g+2.1,5.585,7.0,2.3,.03,o);b.box(0x2f4a3b,0,g+.52,5.58,7.0,.95,.03,o);
 b.box(0x565d5f,0,top+.07,1.15,7.7,.12,9.5,{...fixed,s:K.FELT});b.box(0xc9ccc7,0,top-.01,1.15,7.1,.03,8.8,{...fixed,s:K.SHEET,inside:.34});
 for(const [a,c,w,d] of [[0,-3.62,7.86,.08],[0,5.92,7.86,.08],[-3.88,1.15,.08,9.6],[3.88,1.15,.08,9.6]])b.box(look.trim,a,top+.05,c,w,.32,d,fixed);
 for(let i=0;i<4;i++){const v=-2.6+i*2.5;b.box(0x7b8488,0,top-.1,v,7.1,.12,.08,o);for(const s of [-1,1])rod(b,0x7b8488,[s*3.45,top-.75,v],[s*2.6,top-.12,v],.028,{inside:I})}
 // The board on the roof.
 b.box(dark,0,b.ground(0,-3.5)+4.42,-3.44,7.5,1.95,.28,fixed);b.sign(look.parts.MAIN,0,4.42,-3.6,7.3,1.84);neon(b,0,b.ground(0,-3.6)+4.42,-3.62,7.56,2.0,look.neon);
 for(const u of [-3,-1,1,3])rod(b,steel,[u,top+.12,-2.4],[u,top+1.5,-3.3],.03);
 // The office.
 const {floor,top:roof}=shell(b,{u:3.75,v:-2.9,U:9.4,V:5.5,h:2.8,color:0x7f8a80,trim:look.trim,openings:[{u:4.7,w:1.0,h:2.1},{u:6.9,w:1.9,h:1.05,sill:.98}]});
 steelDoor(b,4.7,floor,-2.82,{color:0x4a3b2e,paper:K.HOURS2,sill:b.ground(4.7,-3.3)});
 b.pane(6.9,floor+.98+.525,-2.84,1.9,1.05,0,0xeef0ee,K.OFFICE,K.sashes(2));b.box(zinc,6.9,floor+.95,-2.96,2.06,.03,.22,fixed);
 b.box(dark,6.75,b.ground(6.75,-3)+2.5,-2.96,5.1,.5,.09,fixed);b.sign(look.parts.STRIP,6.75,2.5,-3.02,5.0,.42);
 b.box(0xdfe1dd,9.43,b.ground(9.47,1.4)+1.5,1.4,.05,1.82,1.82,fixed);b.sign(look.parts.POSTER,9.47,1.5,1.4,1.7,1.7,pi/2);
 cooler(b,8.55,b.ground(8.5,-3)+1.45,-2.9,0);cooler(b,9.42,b.ground(9.5,4)+2.0,4.2,pi/2);swan(b,6.6,b.ground(6.6,-3.2)+2.95,-2.92,.4);
 b.paper(K.VACANCY,8.02,floor+1.35,-2.93,.3,.3,0);b.paper(K.CAMERA,5.5,floor+1.55,-2.93,.26,.26,0);flue(b,5,roof+.14,4.2,.9);
 // Bench, tools, screen with the curve of the last run, fan.
 const y=b.ground(0,5)+.02;
 workbench(b,-2.1,y,5.18,2.5,I);trolley(b,2.75,y,5.2,0xa02c22,I);shelves(b,3.24,y,2.6,.4,4,I,2.1);
 b.box(0x2b3a34,-2.1,y+1.82,5.55,2.5,1.05,.03,o);
 for(let i=0;i<15;i++){const h=.18+.085*((i*5)%5),x=-3.2+i*.157;b.box(0xc3c8c8,x,y+2.2-h/2,5.52,.03,h,.02,o);if(i%3===1)b.box([0xb3261e,0xd9a521,0x22548a][i%9/3|0],x,y+2.2-h*.8,5.51,.045,h*.45,.03,o);if(i%4===0)b.cyl(0xc3c8c8,x,y+2.2,5.515,.045,.02,{...o,rx:pi/2,n:12})}
 b.box(0x101315,2.05,y+1.95,5.5,1.75,1.05,.07,o);b.sign(look.parts.SMALL,2.05,2.18+y-b.ground(2.05,5.43),5.455,1.6,.24);
 // The graph: axes, power and torque.
 const line=(f,c)=>{for(let i=0;i<22;i++){const a=i/22,e=(i+1)/22;rod(b,c,[1.28+a*1.5,y+1.5+f(a)*.62,5.455],[1.28+e*1.5,y+1.5+f(e)*.62,5.455],.007,{inside:1,n:4})}};
 line(a=>.08+.9*Math.sin(Math.min(1,a*1.08)*1.75),0x7dff8c);line(a=>a<.25?.2+a*2.6:.85-.35*(a-.25)**1.5,0xffb14a);
 for(const [a,c,e,f] of [[1.28,1.48,1.5,.006],[1.28,1.48,.006,.64]])b.box(0x93a09a,a+e/2*(e>1),y+c+(f>.1?f/2:0),5.458,e,f,.006,{...o,inside:.8});
 const fan=on(b,0,4.3);fan.box(dark,0,.1,0,1.5,.12,.5,{inside:I});for(const s of [-1,1])fan.box(0xd8a11c,s*.72,.55,0,.06,.95,.09,{inside:I});
 for(const d of [-.1,.1])b.add(new T.TorusGeometry(.64,.028,ultra?8:5,ultra?40:24),0xd8a11c,0,y+1.0,4.3+d,o);for(let i=0;i<(ultra?26:0);i++){const a=i/26*2*pi;rod(b,0x9ba2a4,[Math.cos(a)*.1,y+1.0+Math.sin(a)*.1,4.19],[Math.cos(a)*.63,y+1.0+Math.sin(a)*.63,4.19],.004,{inside:I,n:4})}
 for(let i=0;i<5;i++)b.box(0x33393c,Math.cos(i*1.2566)*.33,y+1.0+Math.sin(i*1.2566)*.33,4.3,.56,.17,.02,{...o,rz:i*1.2566,rx:.35});b.cyl(dark,0,y+1.0,4.3,.12,.2,{...o,rx:pi/2,n:18});
 tubes(b,-1.7,top-.2,1,3.2,.9);tubes(b,1.7,top-.2,1,3.2,.9);
 // Yellow hose for the exhaust, hanging from its reel.
 {const pts=[[-3.2,2.9,3.2],[-2.9,2.2,2.9],[-2.95,1.2,2.6],[-2.8,.35,2.1],[-2.2,.08,1.7],[-1.7,.08,2.0]].map(([a,e,d])=>new T.Vector3(a,y+e,-d));b.add(new T.TubeGeometry(new T.CatmullRomCurve3(pts),34,.06,8),0xd9a01c,0,0,0,o);b.cyl(0x3a4043,-3.3,y+2.95,3.2,.26,.2,{...o,rz:pi/2,n:20})}
 for(let i=0;i<4;i++)tyre(b,-3.2,b.ground(-3.2,4.1)+.12+i*.19,4.1,{inside:.3});b.paper(K.NOSMOKING,-3.485,y+1.75,.4,.4,.4,pi/2);b.paper(K.CONCERT,3.485,y+1.75,-.6,.4,.4,-pi/2);
 extinguisher(b,3.32,1.7);
 // The chip on the office roof, on a frame.
 const chip=b.ground(6.6,-1.2)+3.42;b.box(0x14181a,6.6,chip,-1.2,2.0,.34,2.0,fixed);b.cyl(0x2a3033,7.3,chip+.175,-.5,.12,.01,{...fixed,n:16});b.box(0x1f2527,6.6,chip+.172,-1.2,1.7,.012,1.7,fixed);
 for(let i=0;i<6;i++)for(const s of [-1,1]){b.box(0xc4b27a,6.6+(i-2.5)*.32,chip-.08,-1.2+s*1.1,.12,.05,.28,fixed);b.box(0xc4b27a,6.6+(i-2.5)*.32,chip-.17,-1.2+s*1.24,.12,.2,.05,fixed);b.box(0xc4b27a,6.6+s*1.1,chip-.08,-1.2+(i-2.5)*.32,.28,.05,.12,fixed);b.box(0xc4b27a,6.6+s*1.24,chip-.17,-1.2+(i-2.5)*.32,.05,.2,.12,fixed)}
 // Around the shed.
 b.box(0x26302b,-4.0,b.ground(-4,-1.8)+.62,-1.8,.05,1.2,1.35,{...fixed,rz:.18});pile(b,-4.3,3.2,4);pile(b,-4.95,3.5,2);barrel(b,8.95,-3.6,0x35523f);barrel(b,-4.35,4.6,0x2f5f8c);wheelie(b,9.95,.2,0x35523f,-pi/2);bottles(b,-4.6,5.7,3);
 const p=pallet(b,-5.4,4.6,.5,1);p.box(0x8b9092,0,.42,0,.5,.45,.6);p.box(0x33383a,0,.68,0,.42,.1,.55);for(let i=0;i<4;i++)p.cyl(0x8f979a,.22,.5,-.2+i*.13,.035,.1,{rz:pi/2,n:8});
 const crate=on(b,4.0,-3.75,.15);crate.box(0xa4322a,0,.15,0,.42,.27,.31);for(let i=0;i<6;i++)crate.cyl(0x4b2f12,-.13+i%3*.13,.3,-.07+(i/3|0)*.14,.032,.24,{n:10});
}
export const gatisStains=[[0,0,-1,3,4],[1,.8,-5.6,2.6,2.2,.5],[2,-4.5,-6.5,7,7,.2],[2,4,-8,7,7,2],[3,-7,-4,7,5,.3],[1,-6.9,1.7,1.8,1.4],[0,-6.8,-1,2.6,3.4],[0,6,-6,3,3,2]];

/** Office of a car lot, a string of bulbs, kerbs and what a dealer keeps at the door. */
export function lot(b,shop,look,bays,taken){
 const F=5.7;
 const {floor,top}=shell(b,{u:5.7,v:F,U:10.5,V:9.9,h:2.7,color:look.wall,trim:look.trim,openings:[{u:6.6,w:1.0,h:2.08},{u:8.8,w:2.1,h:1.2,sill:.86}],surface:shop.id==='placis1'?K.PLANKS:K.SHEET});
 steelDoor(b,6.6,floor,F+.08,{color:shop.id==='placis3'?0x24282c:0x5a4634,paper:K.HOURS2,sill:b.ground(6.6,F-.4)});
 b.pane(8.8,floor+.86+.6,F+.06,2.1,1.2,0,0xeef0ee,K.OFFICE,K.sashes(2));b.box(zinc,8.8,floor+.83,F-.06,2.24,.03,.22,fixed);
 b.box(dark,8.1,b.ground(8.1,F-.1)+2.5,F-.06,4.5,.46,.08,fixed);b.sign(look.parts.STRIP,8.1,2.5,5.58,4.4,.37);
 b.box(dark,8.1,b.ground(8.1,5.75)+3.75,5.82,4.9,1.32,.28,fixed);b.sign(look.parts.MAIN,8.1,3.75,5.67,4.7,1.18);neon(b,8.1,b.ground(8.1,5.65)+3.75,5.66,4.94,1.36,look.neon);
 for(const u of [6.4,9.8]){rod(b,steel,[u,top+.12,6.9],[u,top+1.3,5.98],.028);swan(b,u,top-.24,F-.02,.45)}
 b.box(0xdfe1dd,5.63,b.ground(5.6,7.8)+1.5,7.8,.05,1.82,1.82,fixed);b.sign(look.parts.POSTER,5.6,1.5,7.8,1.7,1.7,-pi/2);
 cooler(b,10.54,b.ground(10.6,8.6)+1.9,8.6,pi/2);flue(b,9.7,top+.14,9.2,.7);b.paper(K.CAMERA,7.42,floor+1.6,F-.032,.26,.26,0);b.paper(K.WANTED,5.95,floor+1.4,F-.032,.24,.24,0);
 // Two chairs and a table by the door, a flower tub, a bin.
 const s=on(b,7.6,4.95,.1);s.box(0x7d5b3e,0,.44,0,1.5,.05,.36,{s:K.PLANKS,turn:true});s.box(0x7d5b3e,0,.72,.2,1.5,.2,.035,{s:K.PLANKS,turn:true,rx:-.12});for(const e of [-.62,.62])for(const d of [-.13,.17])s.box(0x2e3335,e,.22,d,.045,.44,.045);
 wheelie(b,10.95,6.9,0x2f4d3a,pi/2);pile(b,11,4.4,4);extinguisher(b,5.98,F-.14);
 // Frame with floodlights behind the cars, bulbs and flags on wires that sag.
 const posts=[-10.9,-5.9,-.9,4.1],yp=u=>b.ground(u,11.3)+4.1,flags=[0xb23a2a,0xd8a834,0x2f6a8c,0xe3e1d7,0x3f7d45];
 for(const u of posts){b.cyl(zinc,u,yp(u)-2.05,11.3,.055,4.3,{...fixed,n:12});b.cyl(zinc,u,yp(u)+.12,11.3,.075,.05,{...fixed,n:12});b.cyl(0x9c988f,u,b.ground(u,11.3)+.05,11.3,.2,.2,{...fixed,n:14,s:K.CONCRETE})}
 for(let k=0;k<3;k++){
  const a=posts[k],c=posts[k+1],at=t=>[a+(c-a)*t,yp(a)+(yp(c)-yp(a))*t-.05-1.1*t*(1-t),11.3],n=14;
  for(let i=0;i<n;i++)rod(b,0x3a4043,at(i/n),at((i+1)/n),.006,{n:4});
  for(let i=0;i<n;i++){const [x,y]=at((i+.5)/n),sw=.12*Math.sin(i*2.1+k),w=.15,h=.32;b.tri(flags[(i+k)%5],[[x-w,y,11.3],[x+w,y,11.3],[x+sw*.5,y-h,11.3+sw]])}
  if(ultra)for(let i=0;i<9;i++){const x=a+(c-a)*(i+.5)/9;b.cyl(black,x,yp(x)+.0,11.18,.018,.05,{...fixed,n:6});b.glow(x,yp(x)-.05-b.ground(x,11.18),11.18,.05,.06,.05,0xffd9a0)}
 }
 b.box(steel,-3.4,yp(-3.4)+.03,11.18,15.1,.03,.03,fixed);
 for(const u of [-6,-1]){b.box(dark,u,yp(u)+.12,11.1,.7,.16,.3,{...fixed,rx:.35});b.glow(u,yp(u)+.04-b.ground(u,11),11,.6,.05,.24)}
 b.box(dark,-3.4,b.ground(-3.4,11.3)+2.9,11.3,6.6,1.7,.1,fixed);b.sign(look.parts.MAIN,-3.4,2.9,11.22,6.4,1.5);
 for(const u of [-6.2,-.6])for(const y of [2.4,3.4])b.box(zinc,u,b.ground(u,11.3)+y,11.36,.5,.05,.05,fixed);
 for(const [i,[u,v]] of bays.entries()){
  b.box(0xa9a59b,u,-.03,v,2.5,.12,5.2,{s:K.CONCRETE});for(const e of [-1.22,1.22])b.box(0xe6e4da,u+e,-.022,v,.09,.12,5.2);
  // A price on a stand by every car, and a stop for its wheels.
  if(i<taken){b.box(0x55595b,u-1.35,.02,v-2.5,.34,.04,.3);b.box(0x55595b,u-1.35,.5,v-2.5,.04,1,.04);b.box(dark,u-1.35,1.05,v-2.52,.76,.24,.03);b.sign(look.parts.SMALL,u-1.35,1.05,v-2.54,.72,.2)}
  b.box(0xd8b52c,u,.08,v+2.3,1.7,.11,.14,{s:K.CONCRETE});
 }
}
export const lotStains=[[0,-8.4,7.6,1.6,2.2],[0,1.6,8,1.8,2],[1,-3.4,7.4,1.5,1.5],[2,-4,-2,7,7,.6],[2,3.6,-5,7,7,2.4],[3,-6,-6,7,5,.2],[0,.5,1,3,3,1],[3,6,0,6,4,1.7]];

/** The four garages: a long shed with a room for every car. The doors and the cars are in garages.js. */
export function row(b,look,top,OPEN){
 const {count,wide,door,back,middle}=plan,W=look.wall,depth=back-door,mid=(door+back)/2,low=-.35,roof=top+.62,long=count*wide,I=.42,o={...fixed,inside:I};
 // Sheets outside, brick between the garages, painted halfway up.
 for(const s of [-1,1])b.box(W,s*long/2,(roof+low)/2,mid,.14,roof-low,depth,{...fixed,s:K.SHEET});
 b.box(W,0,(roof+low)/2,back,long+.14,roof-low,.14,{...fixed,s:K.SHEET});
 for(let i=0;i<=count;i++){const x=(i-count/2)*wide,end=i===0?1:i===count?-1:0;b.box(0xd9d5ca,x+end*.085,(top+low)/2+.1,mid,end?.03:.13,top-low+.2,depth-.02,{...o,s:K.SILICATE});b.box(0x5a7d74,x+end*.095,.5,mid+.1,end?.03:.145,1.1,depth-.2,o)}
 b.box(0xd9d5ca,0,(top+low)/2+.1,back-.09,long-.1,top-low+.2,.03,{...o,s:K.SILICATE});b.box(0x5a7d74,0,.5,back-.115,long-.1,1.1,.03,o);
 b.box(0xd6d8d2,0,top+.2,mid+.1,long,.06,depth-.2,{...fixed,s:K.SHEET,inside:I*.8});
 b.box(0x565d5f,0,roof+.02,mid,long+.36,.1,depth+.46,{...fixed,s:K.FELT});
 for(const [a,c,w,d] of [[0,door-.24,long+.44,.06],[0,back+.24,long+.44,.06],[-long/2-.2,mid,.06,depth+.5],[long/2+.2,mid,.06,depth+.5]])b.box(look.trim,a,roof+.0,c,w,.26,d,fixed);
 b.box(W,0,(top+roof)/2,door,long+.14,roof-top,.16,{...fixed,s:K.SHEET});
 b.box(zinc,0,roof-.08,door-.31,long+.3,.09,.1,fixed);for(const s of [-1,1]){rod(b,zinc,[s*(long/2+.12),roof-.1,door-.3],[s*(long/2+.12),b.ground(s*(long/2+.12),door-.3)+.12,door-.16],.04,{n:10});rod(b,zinc,[s*(long/2+.12),b.ground(s*(long/2+.12),door-.3)+.14,door-.16],[s*(long/2+.12),b.ground(s*(long/2+.12),door-.4)+.05,door-.4],.04,{n:10})}
 for(let i=0;i<=count;i++){const x=(i-count/2)*wide;b.box(look.trim,x,(top+low)/2,door-.03,.22,top-low,.2,fixed);
  // Yellow and black at the height of a bumper.
  const y=b.ground(x,door);for(let k=0;k<4;k++)b.box(k%2?black:0xe0b421,x,y+.12+k*.16,door-.135,.21,.16,.012,fixed)}
 for(let i=0;i<count;i++){
  const u=middle(i),wall=back-.13;
  for(let v=door+.5;v<back;v++)b.box(0xa3a098,u,-.085,v,wide-.14,.2,1.01,{s:K.CONCRETE,inside:I*.7});
  b.box(0xd3a21e,u,-.082,door+.05,wide-.24,.2,.12);
  for(const s of [-1,1])for(let v=door+.8;v<back-1;v++)b.box(0xd6d2c4,u+s*1.32,-.078,v,.07,.2,1.0,{inside:I*.7}); // lines to park between
  const g=b.ground(u,mid-.6);b.box(0xe3e5e1,u,g+OPEN+.05,mid-.6,.26,.06,3.2,{...fixed,inside:.8});for(const s of [-.06,.06])b.glow(u+s,OPEN+.0,mid-.6,.035,.035,3);
  // A shelf over the bonnet with tins and boxes, tools on a board, and by turns tyres, a barrel or a cabinet.
  const y=b.ground(u,wall-.3),tins=[0xb5381f,0x2f6a8c,0xd3a21e,0x3f7d45,0x5f686c,0xcdbd98];
  b.box(0x9a7a55,u,y+1.95,wall-.2,2.9,.04,.38,{...o,s:K.PLANKS,turn:true});for(const s of [-1.1,0,1.1])rod(b,0x4f5c60,[u+s,y+1.93,wall-.36],[u+s,y+1.68,wall-.03],.012,{inside:I});
  for(let k=0,q=-1.35;q<1.2;k++){const w=.12+((k*31+i*7)%13)/13*.2,h=.13+((k*17+i*5)%11)/11*.17;if((k+i)%6!==5){if((k+i)%3)b.box(tins[(k*3+i)%6],u+q+w/2,y+1.97+h/2,wall-.22,w-.015,h,.22,o);else b.cyl(tins[(k*3+i)%6],u+q+w/2,y+1.97+h/2,wall-.22,w*.42,h,{...o,n:14})}q+=w+.03}
  b.box([0x40584c,0x46505e,0x6b5138][i%3],u+(i%2?-.5:.5),y+1.32,wall-.02,1.3,.62,.03,o);
  for(let k=0;k<8;k++)b.box(0xc3c8c8,u+(i%2?-.5:.5)-.54+k*.155,y+1.36-.02*(k%3),wall-.05,.026,.22+.07*((k+i)%4),.02,o);
  const side=u+(i%2?1.35:-1.35);
  if(i%3===0)for(let k=0;k<3;k++)tyre(b,side,y+.1+k*.19,wall-.32,{inside:.35});
  else if(i%3===1)barrel(b,side,wall-.34,0x2f5f8c);
  else {b.box(0xa02c22,side,y+.5,wall-.25,.46,.98,.4,o);for(let k=0;k<5;k++)b.box(0xc3c7c6,side,y+.2+k*.17,wall-.46,.3,.014,.02,o)}
  b.box(0xe9ebe8,u-(i%2?-1.62:1.62)*1,y+1.2,door+1.2,.05,.13,.09,o); // the switch
 }
 // The board with its lamps, and the sign at the side.
 b.box(dark,0,roof+.92,door-.02,6.5,1.7,.28,fixed);b.sign([0,0,1,.25],0,roof+.92-b.ground(0,door-.18),door-.18,6.3,1.55);neon(b,0,roof+.92,door-.2,6.52,1.74,look.neon);
 for(const u of [-2.6,0,2.6]){rod(b,steel,[u,roof+.07,door+1.3],[u,roof+1.4,door+.13],.03);rod(b,steel,[u,roof+.05,door+.13],[u,roof+1.5,door+.13],.03)}
 for(let i=0;i<count;i++)swan(b,middle(i),roof-.2,door-.08,.42);
 for(const v of [6,9.6])for(const s of [-1,1])vent(b,s*5.4,roof+.06,v);
 for(const v of [-10.9,-8.6])b.box(steel,11.6,1.65,v,.14,3.7,.14);
 b.box(dark,11.6,3.35,-9.75,.16,2.56,2.56);for(const s of [-1,1])b.sign([0,.25,.5,.75],11.6+s*.09,3.35,-9.75,2.4,2.4,s*pi/2);b.glow(11.6,4.75,-9.75,.12,.07,1.7);
 // By the end wall: bins, a pallet with a gearbox and a heap of tyres.
 wheelie(b,-long/2-.65,8.2,0x2f4d3a,pi/2);wheelie(b,-long/2-.65,9.1,0x7a5b2a,pi/2);pile(b,long/2+.6,6.6,4);const p=pallet(b,long/2+.75,8.4,0,1);p.box(0x8b9092,0,.36,.1,.42,.36,.5);p.cyl(0x7b8082,0,.36,-.32,.17,.3,{rx:pi/2,n:16});
 b.paper(K.CAMERA,long/2+.09,b.ground(long/2,door+1)+1.9,door+1,.36,.36,pi/2);
}
export const rowStains=[[0,-9,2.6,2.6,3],[1,-1.8,2.4,2,2.6],[0,5.4,2.8,2.4,2.4,1],[2,-3,-4,7,7,.4],[2,4.6,-3.4,7,7,2.3],[3,-6,-2,7,5,.2],[1,1.9,2.2,1.8,2],[2,7,-1,6,6,3.6]];

/** Kings: what the pumps, the canopy and the shop front lack from close up. */
export function fuel(b){
 const white=0xe6e5dc,red=0x9b302f,front=-pi/2;
 // Joints of the fascia, a strip of light under it, more lamps in the ceiling.
 const U=[5.03-5.18,5.03+5.18],V=[.08-4.095,.08+4.095],y=5.47;
 for(let i=1;i<8;i++)for(const v of V)b.box(0x6d1f20,U[0]+i*1.295,y,v+Math.sign(v-.08)*.002,.014,.64,.012,fixed);
 for(let i=1;i<6;i++)for(const u of U)b.box(0x6d1f20,u+Math.sign(u-5)*.002,y,V[0]+i*1.365,.012,.64,.014,fixed);
 for(const v of V){b.box(0xc9cbc7,5.03,5.165,v,10.4,.045,.05,fixed);b.box(0xc9cbc7,5.03,5.80,v,10.4,.05,.06,fixed)}for(const u of U){b.box(0xc9cbc7,u,5.165,.08,.05,.045,8.24,fixed);b.box(0xc9cbc7,u,5.80,.08,.06,.05,8.24,fixed)}
 for(const v of [V[0]-.03,V[1]+.03])b.glow(5.03,5.14-b.ground(5.03,v),v,10.3,.018,.018,0xffe8d8);b.glow(U[0]-.03,5.14-b.ground(U[0],.08),.08,.018,.018,8.2,0xffe8d8);
 for(const u of [4,9])for(const v of [-2,2]){b.box(0x82898a,u,5.072,v,.61,.09,.46,fixed);b.glow(u,5.015-b.ground(u,v),v,.55,.031,.41)}
 // Hoops that keep cars off the island, a rain pipe on one post, an extinguisher on another.
 for(const s of [-1,1]){
  const v=s*3.62,g=b.ground(2.6,v);
  for(const u of [2.24,2.96])b.cyl(0xe0b421,u,g+.38,v,.042,.78,{...fixed,n:14});rod(b,0xe0b421,[2.2,g+.77,v],[3.0,g+.77,v],.042,{n:14});rod(b,0xe0b421,[2.24,g+.42,v],[2.96,g+.42,v],.032,{n:10});
  for(const u of [2.24,2.96])for(const e of [.18,.5])b.cyl(black,u,g+e,v,.0435,.1,{...fixed,n:14});
 }
 for(const v of [-2.95,2.95]){rod(b,0xb9bdbc,[9.56,5.0,v+.17],[9.56,b.ground(9.56,v)+.2,v+.17],.036,{n:10});for(const u of [2.6,9.56])b.cyl(0x4a5052,u,b.ground(u,v)+.55,v,.15,.5,{...fixed,n:20})}
 extinguisher(b,2.42,2.62);
 // Between the pumps: a bin, a bucket with a squeegee, paper, and the row of screen wash.
 const g=.165;
 b.box(0x3b4144,2.6,g+.38,0,.34,.74,.30,fixed);b.box(0x1f2325,2.6,g+.78,0,.37,.07,.33,fixed);b.box(0xdfe1dd,2.42,g+.62,0,.012,.12,.18,fixed);
 b.cyl(0x2f5f8c,2.6,g+.13,-.42,.12,.26,{...fixed,top:.14,n:18});rod(b,0xd6d9d6,[2.6,g+.12,-.42],[2.72,g+.86,-.46],.012);b.box(black,2.725,g+.88,-.46,.03,.05,.24,fixed);
 b.box(0x2f6a8c,2.6,g+1.12,.62,.2,.3,.2,fixed);b.box(0xf4f3ee,2.6,g+.95,.62,.14,.06,.16,fixed);
 for(const v of [-1.34,1.34])for(const f of [-1,1]){ // card reader, keys and a small screen on both faces of a pump
  const u=2.6+f*.352,d=v+.30*Math.sign(v);b.box(0x2a3033,u,1.18,d-.62*Math.sign(v),.03,.24,.30,fixed);for(let i=0;i<9;i++)b.box(0xcfd2cf,u+f*.018,1.13+(i%3)*.045,d-.62*Math.sign(v)-.09+(i/3|0)*.045,.012,.03,.03,fixed);
  b.box(0x9fc4d2,u+f*.018,1.255,d-.62*Math.sign(v)+.06,.01,.05,.13,fixed);b.paper(K.NOSMOKING,u+f*.006,1.95,v-.30*Math.sign(v),.001+.18,.18,f*pi/2);
 }
 for(const v of [-1.34,1.34]){const e=Math.sign(v);b.box(0xb0252d,2.6,1.94,v-.05*e,.66,.16,.86,fixed);for(const f of [-1,1])b.glow(2.6+f*.335,1.94-b.ground(2.6,v),v-.05*e,.012,.1,.74,0xfff0e0)}
 // Shop front: papers on the door, a mat, lamps, and what stands along the wall.
 b.paper(K.HOURS,9.86,1.62,.55,.26,.26,front);b.paper(K.PULL,9.86,1.36,1.62,.16,.16,front);b.paper(K.CAMERA,9.86,1.95,1.62,.17,.17,front);b.paper(K.SALE,9.94,2.25,4.28,.5,.5,front);b.paper(K.BREAD,9.94,2.25,-1.12,.48,.48,front);
 b.box(0x2c2a27,9.35,.215,1.02,.62,.02,1.5,fixed);
 for(const v of [-2.9,1.02,5.4,8.6]){b.box(0x2a3033,10.02,3.12,v,.16,.10,.34,fixed);b.glow(9.99,3.06-b.ground(9.99,v),v,.1,.02,.28)}
 const wall=v=>b.ground(9.7,v);
 {const v=6.35,h=wall(v);b.box(0xf0f0ec,9.72,h+.44,v,.66,.80,1.4,fixed);b.box(0x2f6a8c,9.38,h+.46,v,.012,.44,1.3,fixed);b.box(0xc5d5da,9.72,h+.87,v,.62,.05,1.34,fixed);b.box(0x4a5052,9.72,h+.03,v,.6,.06,1.3,fixed)} // ice cream
 {const v=8.35,h=wall(v),w=1.5;for(const u of [9.45,9.98])for(const s of [-1,0,1])b.box(0x5f686c,u,h+.8,v+s*w/2,.04,1.6,.04,fixed);for(const e of [.05,.82,1.58])b.box(0x5f686c,9.71,h+e,v,.58,.04,w+.04,fixed);
  for(let i=0;i<(ultra?13:0);i++)b.box(0x7f878a,9.45,h+.8,v-w/2+(i+.5)*w/13,.012,1.5,.012,fixed);
  for(let r=0;r<2;r++)for(let i=0;i<4;i++){const z=v-w/2+.2+i*.365;b.cyl([0xb8322b,0x3f6f8e][r],9.72,h+.32+r*.77,z,.135,.46,{...fixed,n:16});b.add(new T.SphereGeometry(.135,ultra?14:8,ultra?5:3,0,pi*2,0,pi/2),[0xb8322b,0x3f6f8e][r],9.72,h+.55+r*.77,z,fixed)}} // gas bottles
 {const h=wall(5.15),p=pallet(b,9.66,5.15,0,1);void h;for(let r=0;r<3;r++)for(let i=0;i<3;i++)for(let k=0;k<2;k++){const [u,y0,v]=p.at(-.2+k*.38,.27+r*.27,-.36+i*.36);b.box([0x3d5fb0,0x5a48a8][(i+r)%2],u,y0,v,.17,.25,.30,fixed);b.cyl(0xe8e8e4,u,y0+.135,v-.08,.022,.03,{...fixed,n:8})}} // screen wash
 cooler(b,13.2,3.4,-4.2,0);cooler(b,14.3,3.4,-4.2,0);b.paper(K.VOLTS,18.2,2.3,-4.38,.2,.2,0);
 wheelie(b,9.68,-3.55,0x3f5a78,-pi/2);
 // Labels on the lids of the containers and wheels under them.
 for(const v of [-8.16,-9.65,-11.14]){b.paper(K.WASTE,11.965,1.18+b.ground(12,v),v,.4,.4,front);for(const s of [-1,1])for(const e of [-.5,.5])b.cyl(black,13.15+s*.95,b.ground(13,v)+.02,v+e,.09,.06,{...fixed,rz:pi/2,n:12})}
 rod(b,0x82898a,[3.02,.95,14.42],[2.9,.35,14.2],.02);
}
export const fuelStains=[[0,1,-1.4,2.4,2.8],[1,.6,1.3,1.8,2.2,.4],[0,4.4,1.2,2.4,2.4,1],[1,4.6,-1.5,1.6,2],[2,0,-7,7,7,.4],[2,-3,9,7,7,2.3],[0,-3,-.5,3,3,2]];
