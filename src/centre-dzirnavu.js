// Blocks of flats in the centre: Dzirnavu iela 1, 3 and 4 with the yard between them. Three storeys of the
// eighties: plaster and brick staircases to the entrance, loggias from end to end on the other side.
import {pick} from './device.js';
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {dice} from './clear.js';
import {winter,festive} from './season.js';

const BRICK=0xbf8a75,CONCRETE=0x9b958a,PLINTH=0x8f887c,ROOF=0x55595c,TIN=0x8b949a,DOOR=0x46302c,SOOT=0x3b3633,STEEL=0xb9bec1;
const PITCH=2.75,DEEP=1.3,EAVE=8.7,DECK=8.95,TOP=9.55; // storey, depth of a loggia, heights above the lowest floor
/** Panels of the loggias: colour, posts of the frame, finish. */
const FRONT={rust:[0xb0b3b1,0x785a42,'stain'],pale:[0xcdcfcc,0x8d6b50,'stain'],blue:[0xb3bec7,0x8c98a0,0],grey:[0xa3a9a9,0x868d8e,0],ash:[0xc4c7c4,0x9aa0a2,0],wood:[0x8b8b88,0x5e5148,'stain'],white:[0xdcdedc,0x9aa3a8,0]};
const PEACH=0xdcc3ae;

/** One stretch of house between two firewalls. Corners are named as seen from outside, from left to right:
 *  E0 E1 is the wall with the entrances, L0 L1 the wall with the loggias. */
function section(k,o){
 const {E:[E0,E1],L:[L0,L1],B,wall,seed=1,cream=0xe0bd86,inner=0xe6dcc6,D=1.2,land=1.3}=o,r=dice(seed),low=k.low-.6,eave=B+EAVE;
 const quad=(w,a,b,y,Y,v,color,id=0,[s,S,t,U]=[0,1,1,0],shade=1,far=true)=>{
  const p=(x,h,u,z)=>{const [X,Z]=w.at(x,v);return [X,h,Z,u,z]};k.face([p(a,y,s,t),p(b,y,S,t),p(b,Y,S,U),p(a,Y,s,U)],color,id,shade,far);
 };
 const brick=(w,x0,x1,y0,y1,v=0,color=BRICK)=>{
  if(color===BRICK)w.clad({x0,x1,y0,y1,v,tile:'brick',color});
  else{const m=B+1.9;quad(w,x0,x1,B-.75,m,v,0xd2b49b);quad(w,x0,x1,m,y1,v,color);quad(w,x0,x1,y0,B-.75,v-.05,CONCRETE,'stain')}
 };
 /** The side of something that stands out or lies in, from v to V. `dir` 1 looks to the right. */
 const cheek=(w,x,y,Y,v,V,color,tile,dir,shade=.8)=>{
  const m=tile==='brick'?2.13:3.15,p=(h,q)=>{const [X,Z]=w.at(x,q);return [X,h,Z,q/m,-h/m]},[a,b]=dir>0?[V,v]:[v,V];
  k.face([p(y,a),p(y,b),p(Y,b),p(Y,a)],color,tile,shade);
 };
 /** Brickwork above the roof with a sheet on it. */
 const parapet=(w,a,b,v=0,y=B+EAVE,Y=B+TOP,color=BRICK,cap=0x7b8286,thick=.32)=>{
  const tile=color===BRICK?'brick':0;w.box({x:(a+b)/2,y,v:v-thick,w:b-a,h:Y-y,d:thick,color,tile,far:true});
  const back=k.wallBetween(w.at(b,v-thick),w.at(a,v-thick));back.panel({x:back.L/2,y,w:back.L,h:Y-y,v:0,color,tile,shade:.8});
  w.box({x:(a+b)/2,y:Y,v:v-thick-.05,w:b-a+.08,h:.05,d:thick+.12,color:cap,far:true});
 };
 // Windows with one light take a part of the wide ones in the canvas.
 const SINGLE=[[7,.355,1],[4,0,.54],[7,.355,1],[6,0,.54],[7,.36,1]],DOUBLE=[[4,0,1],[6,0,1],[7,0,1],[4,0,1]];
 /** Frame of a window with its bars at the given distances from the middle. */
 function frame(w,x,y,W,h,v,color,bars,t=.065){
  const a=x-W/2,b=x+W/2;for(const [p,q,m,n] of [[a,a+t,y,y+h],[b-t,b,y,y+h],[a,b,y,y+t],[a,b,y+h-t,y+h],...bars.map(d=>[x+d-t/2,x+d+t/2,y,y+h])])quad(w,p,q,m,n,v,color);
 }
 function pane(w,x,y,W,h,v,single,sill=0x9b9d9b){
  const [id,s,S]=single?SINGLE[Math.floor(r()*5)]:DOUBLE[Math.floor(r()*4)];
  w.reveal({x,y,w:W,h,depth:.13,color:0xaaa79d});quad(w,x-W/2,x+W/2,y,y+h,v,0xffffff,id,[s+.003,S-.003,.997,.003]);
  frame(w,x,y,W,h,v+.02,r()<.07?0x7d5a43:0xf0efea,single?[]:[0]);
  w.box({x,y:y-.05,v:-.03,w:W+.12,h:.05,d:.13,color:sill});
 }

 // Which part of the ends is a loggia: 6 m at the corner of the loggia side, the rest stands back half a metre.
 const [right,left]=[o.right,o.left],back=.5,OPEN=6.05,CORNER=.42,PIER=.8;
 const e=k.wallBetween(E0,E1),l=k.wallBetween(L0,L1),A=left==='open'?back:0,Z=e.L-(right==='open'?back:0);
 const endColor=o.end??BRICK;

 // The wall with the entrances.
 const holes=[];for(const [x,W] of o.windows)for(let i=0;i<3;i++)holes.push({x,y:B+.86+i*PITCH,w:W,h:1.4});
 e.clad({x0:A,x1:Z,y0:B-.5,y1:eave,holes,tile:'plaster',color:wall});
 e.clad({x0:A,x1:Z,y0:low,y1:B-.5,tile:'stain',color:PLINTH,v:-.04});
 for(const h of holes)pane(e,h.x,h.y,h.w,h.h,-.13,h.w<1.18);
 for(const y of [B+PITCH-.05,B+2*PITCH-.05])quad(e,A,Z,y,y+.025,.008,tone(wall,.84),0,undefined,1,false); // joints of the big panels
 for(const [x,W] of o.strips){quad(e,x-W/2,x+W/2,B-.9,eave,.02,BRICK,'brick',[0,W/2.13,B/2.13,(B-EAVE-.9)/2.13]);cheek(e,x-W/2,B-.9,eave,0,.02,BRICK,'brick',-1);cheek(e,x+W/2,B-.9,eave,0,.02,BRICK,'brick',1);if(W<.7)e.pipe({x:x+.02,y0:B-1.2,y1:eave,color:0x858b8d,v:.05})}
 for(const x of o.stairs)entrance(x);

 function entrance(c){
  const W=4,a=c-W/2,b=c+W/2,y1=B+7.4,g=Math.max(e.ground(c,D+.5),e.ground(c-1.6,D+.5),e.ground(c+1.6,D+.5)),base=Math.max(g+.1,B-1),can=Math.max(B+1.36,base+2.22),P=.42;
  k.solid([e.at(a),e.at(a,D),e.at(b,D),e.at(b)]);
  cheek(e,a,low,y1,0,D,BRICK,'brick',-1,.86);cheek(e,b,low,y1,0,D,BRICK,'brick',1,.86);
  brick(e,a,a+P,can,y1,D);brick(e,b-P,b,can,y1,D);
  const slots=[[-.74,6.15],[.74,4.82],[-.74,3.5],[.74,2.2]].map(([x,y])=>({x:c+x,y:B+y,w:1.62,h:.56}));
  e.clad({x0:a+P,x1:b-P,y0:can,y1,holes:slots,tile:'plaster',color:wall,v:D});
  for(const s of slots){e.reveal({...s,depth:.1,color:0xa5a198,v:D});quad(e,s.x-s.w/2,s.x+s.w/2,s.y,s.y+s.h,D-.1,o.oldStairs?0xb9b3a4:0xffffff,5,[.29,.99,.997,.003]);frame(e,s.x,s.y,s.w,s.h,D-.08,o.oldStairs&&s.x<c?0x8d8271:0xeeede8,[0],.06);
   if(o.boards)e.box({x:s.x+(s.x>c?-.15:.15),y:s.y-.2,v:D,w:1.9,h:.14,d:.04,color:0x4a3b33})}
  // Under the canopy: a door to the cellar, a post of plaster and the open door of the staircase.
  const leg=o.brickLegs?BRICK:cream,dh=can-base-.06,f=(x0,x1,color,tile=0)=>quad(e,x0,x1,base,can,D,color,tile,tile==='brick'?[0,(x1-x0)/2.13,0,-(can-base)/2.13]:undefined);
  f(a,a+.55,leg,o.brickLegs?'brick':0);f(b-.38,b,leg,o.brickLegs?'brick':0);f(a+1.58,a+2,o.strip??cream);f(a+.55,a+1.58,DOOR);
  quad(e,a+2,a+2.75,base,can,D-.05,0x1c1917);quad(e,a+2.75,b-.38,base,can,D-.01,DOOR);quad(e,b-.75,b-.62,base+1.05,base+1.8,D,0xcfc7ae,0,undefined,1,false);
  quad(e,a+.62,a+1.51,base+.05,base+dh-.06,D+.01,0x573b35,0,undefined,1,false);e.box({x:a+1.4,y:base+1,v:D,w:.05,h:.05,d:.07,color:STEEL});
  quad(e,a,b,low,base,D,CONCRETE,'stain');
  e.box({x:c+.1,y:Math.min(g-.4,low),v:0,w:W+.5,h:base-Math.min(g-.4,low),d:D+land,color:CONCRETE,tile:'stain',far:true});
  if(base-g>.26)e.box({x:c+.1,y:g-.3,v:D+land,w:2.4,h:(base-g)/2+.3,d:.35,color:CONCRETE,tile:'stain'});
  const reach=land+.08;
  e.box({x:c+.22,y:can,v:D-.02,w:W+.75,h:.17,d:reach,color:TIN,far:true});quad(e,a,b,can+.17,can+.3,D+.01,0x5f676b,0,undefined,1,false);
  for(const x of [a+.45,b+.3])e.box({x,y:g-.2,v:D+reach-.16,w:.08,h:can-g+.2,d:.08,color:0x4b3936,far:true});
  e.box({x:c,y:y1,v:0,w:W+.36,h:.13,d:D+.2,color:TIN,far:true});
  for(const x of [a+.2,b-.2])quad(e,x-.2,x+.2,y1+.13,eave,.02,BRICK,'brick',[0,.19,0,-.55]);
 }

 // Loggias between x0 and x1 of the wall w. bays: [end of the bay, fronts of the floors, glazing of the floors]
 function loggias(w,x0,bays){
  const x1=bays.at(-1)[0],mid=(x0+x1)/2,span=x1-x0,ceil=B+3*PITCH;
  cheek(w,x0,low,ceil,-DEEP,0,BRICK,'brick',1,.72);cheek(w,x1,low,ceil,-DEEP,0,BRICK,'brick',-1,.72);
  quad(w,x0,x1,low,B-.2,-DEEP,0x67615a,'stain',[0,span/3,1,0],.55);
  for(let i=0;i<3;i++)w.box({x:mid,y:B-.16+i*PITCH,v:-DEEP,w:span,h:.16,d:DEEP-.06,color:0xaba69b,far:true});
  w.box({x:mid,y:ceil,v:-DEEP,w:span,h:EAVE-3*PITCH,d:DEEP+.04,color:0xa9a59b,far:true});
  let a=x0;
  bays.forEach(([b,fronts,glass=[],log=0],n)=>{
   if(n<bays.length-1){w.box({x:b,y:B-.16,v:-DEEP,w:.32,h:EAVE-.3,d:DEEP-.09,color:BRICK,tile:'brick',far:true});w.box({x:b,y:low,v:-DEEP,w:.5,h:B-.16-low,d:DEEP-.1,color:CONCRETE,far:true})}
   const W=b-a,c=(a+b)/2;
   if(log){const g=Math.min(w.ground(a+.3,-.3),w.ground(b-.3,-.3))-.1,Y=g+(B-.2-g)*log;quad(w,a+.2,b-.2,g,Y,-.35,0xc9a470,'brick',[0,W/.75,0,-(Y-g)/.75],.85)}
   for(let i=0;i<3;i++){
    const f=B+i*PITCH,[color,post,tile]=FRONT[fronts[i]],tint=r();
    quad(w,a,b,f,f+PITCH-.16,-DEEP,tint<.25?0xd9d0ba:tint<.4?0xcfd0c8:inner,'plaster',[a/3.15,b/3.15,0,-.8],.8);
    if(glass[i]){
     const old=glass[i]==='old',N=Math.max(1,Math.round(W/2.7)),y=f+1.05,Y=f+PITCH-.17;
     for(let j=0;j<N;j++)quad(w,a+W*j/N,a+W*(j+1)/N,y,Y,-.07,old?0xb4b2ab:0xffffff,5,[.04,.96,.94,.05]);
     const n=Math.round(W/(old?.72:.9)),bar=old?0x3f3b38:0xf1f1ec,t=old?.03:.04;
     for(let j=0;j<=n;j++){const x=a+t+(W-2*t)*j/n;quad(w,x-t,x+t,y,Y,-.04,bar)}
     quad(w,a,b,y,y+.08,-.035,bar);quad(w,a,b,Y-.08,Y,-.035,bar);
    }else if(W>4){ // a room with a door, another room
     const m=r()<.5?1:-1,v=-DEEP+.02;
     quad(w,c+m*W*.2-.8,c+m*W*.2+.8,f+.86,f+2.26,v,0xffffff,4,[.003,.997,.997,.003]);quad(w,c+m*W*.2+(m>0?.8:-1.55),c+m*W*.2+(m>0?1.55:-.8),f+.06,f+2.26,v,0xffffff,7,[.36,.997,.997,.003]);
     quad(w,c-m*W*.26-.65,c-m*W*.26+.65,f+.86,f+2.26,v,0xffffff,r()<.4?6:4,[.003,.997,.997,.003]);
    }else quad(w,c-.6,c+.6,f+.5,f+2.26,-DEEP+.02,0xffffff,7,[.003,.997,.997,.003]);
    // Sheets in an iron frame, here and there a field of bars.
    const N=Math.round(W/.64),y=f-.17,Y=f+1.02,dirt=tile==='stain'?.16:.05,at=j=>a+W*j/N;
    const gap=fronts[i]==='grey'?-1:Math.floor(r()*N),gap2=W>4&&tile?Math.floor(r()*N):-1;
    for(let j=0;j<N;j++){
     const s=1-dirt+2*dirt*r()*.7,open=j===gap||j===gap2;
     if(open)quad(w,at(j),at(j+1),y,Y,-.03,tile?0x5e5751:0x7d888f,'slats',[0,.27,0,.5],.95);else quad(w,at(j),at(j+1),y,Y,-.02,color,tile,[r(),r()+.3,1,0],s);
    }
    for(let j=0;j<=N;j++)quad(w,at(j)-.024,at(j)+.024,y,Y,0,post,0,undefined,1,false);
    w.box({x:c,y:Y,v:-.07,w:W,h:.045,d:.08,color:post,far:true});w.box({x:c,y:y-.04,v:-.07,w:W,h:.05,d:.08,color:post});
   }
   a=b;
  });
 }

 // The wall with the loggias. At an open end its last metres are solid.
 const s0=Math.max(.3,o.solid[0]),s1=l.L-Math.max(.3,o.solid[1]),TRIM=0xc9cccb;
 for(const [a,b] of [[0,s0],[s1,l.L]])if(b-a>.05){brick(l,a,b,low,B+EAVE,0,endColor);if(b-a>1)parapet(l,a,b,0,B+EAVE,B+TOP-.1,endColor,TRIM)}
 o.bays.at(-1)[0]=s1;loggias(l,s0,o.bays);
 // Boxes of petunias on the parapets: metres along the wall, floor 
 if(!festive)for(const [x,i] of o.flowers||[]){const y=B+i*PITCH+1.05;l.box({x,y,v:0,w:.8,h:.16,d:.18,color:0x6a4f42});for(let j=0;j<9;j++)l.box({x:x-.4+.1*j,y:y+.1+.12*r()-(j%3?0:.18),v:.04+.1*r(),w:.13,h:.13,d:.12,color:j%3===1?0x55783a:[0xc0427c,0xd86a9e,0xb8322f][j%3]})}
 // The ends.
 function end(w,kind,open,mirror){ // mirror: the loggia is on the left
  if(kind==='join')return;
  if(kind!=='open'){
   brick(w,0,w.L,low+.4,B+EAVE,0,endColor);quad(w,0,w.L,low,B-.75,.03,CONCRETE,'stain');parapet(w,0,w.L,0,B+EAVE,B+TOP,endColor);
  }else{
   const X=x=>mirror?w.L-x:x,range=(a,b)=>mirror?[w.L-b,w.L-a]:[a,b],Q=w.L-CORNER-OPEN,q=Q-PIER;
   let [a,b]=range(0,q);brick(w,a,b,low,B+EAVE,-back,endColor);parapet(w,a,b,-back,B+EAVE,B+TOP,endColor);if(endColor===BRICK)quad(w,a,b,low,B-.75,-back+.03,CONCRETE,'stain');
   cheek(w,X(q),low,B+TOP,-back,0,endColor,endColor===BRICK?'brick':0,mirror?1:-1,.85);
   [a,b]=range(q,Q);brick(w,a,b,low,B+EAVE,0,endColor);parapet(w,a,b,0,B+EAVE,B+TOP+.12,endColor);
   [a,b]=range(w.L-CORNER,w.L);brick(w,a,b,low,B+EAVE,0,endColor);parapet(w,a,b,0,B+EAVE,B+TOP-.1,endColor,TRIM);
   [a,b]=range(Q,w.L-CORNER);loggias(w,a,[[b,...open]]);w.pipe({x:X(Q-.12),y0:B-1.2,y1:eave,color:0x596066,v:.02});
  }
  const near=mirror?w.L-1.5:1.5,v=(kind==='open'?-back:0)-.36; // flues in the corner over the entrance side
  const [cx,cz]=w.at(near,v);k.block({x:cx,z:cz,y:B+TOP-.5,w:1.7,d:.62,h:1,yaw:w.yaw,color:BRICK,tile:'brick'});
  k.block({x:cx,z:cz,y:B+TOP+.5,w:1.5,d:.45,h:.2,yaw:w.yaw,color:SOOT});k.block({x:cx,z:cz,y:B+TOP+.7,w:1.95,d:.85,h:.11,yaw:w.yaw,color:0x6d5a50});
 }
 end(k.wallBetween(E1,L0),right,o.openRight,false);end(k.wallBetween(L1,E0),left,o.openLeft,true);

 // Roof, eaves with a gutter and the low rail that holds the snow.
 const out=(w,a,b,v)=>[w.at(a,v),w.at(b,v)],[p,q]=out(e,A,Z,.42),[u,v]=out(l,right==='open'?.1:0,l.L-(left==='open'?.1:0),.1);
 k.up([p,q,u,v],B+DECK,ROOF,'plaster');
 e.box({x:(A+Z)/2,y:eave,v:-.05,w:Z-A,h:DECK-EAVE+.03,d:.47,color:0x8f9290,far:true});e.box({x:(A+Z)/2,y:eave+.08,v:.42,w:Z-A,h:.11,d:.1,color:0x5b6265,far:true});
 l.box({x:l.L/2,y:B+DECK-.12,v:-.05,w:l.L-.1,h:.15,d:.2,color:0x6b7174,far:true});
 for(const [w,a,b,z] of [[e,A,Z,.2],[l,s0,s1,-.25]]){
  for(const h of [.2,.38])w.box({x:(a+b)/2,y:B+DECK+h,v:z,w:b-a-.4,h:.02,d:.02,color:0x5a6064});
  for(let x=a+.3;x<b;x+=1.6)w.box({x,y:B+DECK,v:z,w:.03,h:.4,d:.03,color:0x5a6064});
 }
 for(const [x,z,W=.75,d=.55,h=.75,tone=0] of o.vents||[]){
  k.block({x,z,y:B+DECK-.05,w:W,d,h,yaw:e.yaw,color:[BRICK,0xa29c92,0x8a6a5a][tone],tile:tone===1?0:'brick'});k.block({x,z,y:B+DECK-.05+h,w:W+.14,d:d+.14,h:.07,yaw:e.yaw,color:0x55504b});
 }
 for(const [x,z,h] of o.antennas||[])k.antenna({x,z,y:B+DECK,h});
 // Steel flues that were added on the wall: x, from, to
 for(const [x,y,Y,z=.56] of o.flues||[]){
  e.box({x,y:B+y,v:z,w:.2,h:Y-y,d:.2,color:STEEL,far:true});e.box({x,y:B+Y,v:z-.05,w:.3,h:.16,d:.3,color:SOOT,far:true});
  for(let h=y+.1;h<8.6;h+=2.4)e.box({x,y:B+h,v:0,w:.26,h:.07,d:z+.05,color:0x767d80});
 }
 return {e,l,quad,brick,parapet};
}
/** The brick wall where one stretch of house stands farther out than the next, and its top across the roof. */
function step(k,p,q,y1){const w=k.wallBetween(p,q);w.clad({y0:k.low-.4,y1,tile:'brick',color:BRICK});return w}
function firewall(k,p,q,y0,y1){
 const L=Math.hypot(q[0]-p[0],q[1]-p[1]),yaw=Math.atan2(-(q[1]-p[1]),q[0]-p[0]),x=(p[0]+q[0])/2,z=(p[1]+q[1])/2;
 k.block({x,z,y:y0,w:L,d:.38,h:y1-y0,yaw,color:BRICK,tile:'brick'});k.block({x,z,y:y1,w:L+.1,d:.5,h:.06,yaw,color:0x747b7f});
}
/** Fallen plaster: a ragged piece of older render. */
function patchy(w,s,x,y,W,h,v=.012,color=0xc9b596){
 const r=dice(Math.round(x*97+y*31));let last=[.35,.65];
 for(let i=0;i<11;i++){const m=Math.sin((i+1.2)/12*Math.PI),next=[.5-m*(.28+.22*r()),.5+m*(.28+.22*r())];const p=(u,t)=>{const [X,Z]=w.at(x+u*W,v);return [X,y+t*h,Z,u,t]};
  const a=i/11,b=(i+1)/11;k3(s,[p(last[0],a),p(last[1],a),p(next[1],b),p(next[0],b)],color);last=next}
}
const k3=(k,pts,color)=>k.face(pts,color,0,.95,false);

const U=(c,...w)=>w.map(([d,W])=>[c+d,W]);
function no1(k,b){
 const wall=0xf3ecd2,cream=0xbd7452,strip=0xddd2bb;
 const W=section(k,{E:[[55.28,-205.25],[33.82,-204.19]],L:[[34.38,-192.92],[54.45,-193.92]],B:2.9,wall,cream,strip,flowers:[[8.4,0],[13.6,0],[18.6,0]],seed:11,right:'open',left:'join',end:PEACH,inner:0xe9dfc3,
  windows:[[2,.95],[6.5,.95],[15.6,.95],[18.9,1.45]],strips:[[.25,.5],[4.2,.7]],stairs:[10.9],solid:[4.9,0],
  bays:[[10.7,['blue','blue','rust'],['new',0,'old']],[17,['blue','blue','rust'],['new']],[20.09,['blue','grey','rust'],['new']]],
  openRight:[['blue','pale','rust'],['new',0,'old']],vents:[[41.7,-202.3],[45,-203.4,.9,.6,.9],[43.9,-201,.6,.5,.5,1],[48.5,-201.6,.5,.5,.6,2]],antennas:[[40,-194.6,2.6],[52.4,-195.2,2.2]],flues:[[20.6,6.5,10.2,-.3]]});
 const E=section(k,{E:[[104.32,-203.33],[55.5,-200.91]],L:[[54.66,-189.63],[104.88,-192.13]],B:3.8,wall,cream,strip,flowers:[[3,0]],seed:23,right:'join',left:'open',end:PEACH,inner:0xe9dfc3,boards:false,
  windows:[...U(9.1,[-7.6,1.12],[-4.6,.95],[3.7,.95],[6.2,1.12]),...U(25.3,[-6.5,1.12],[-3.9,.95],[3.7,.95],[6.4,1.12]),...U(41.5,[-6.5,1.12],[-3.9,.95],[3.5,1],[6.1,1.35])],
  strips:[[.72,.45],[17.1,.55],[33.35,.6],[48.6,.5]],stairs:[9.1,25.3,41.5],solid:[0,5],
  bays:[[5.7,['blue','blue','rust'],[0,'old','old']],[8.8,['rust','blue','blue'],[0,'old']],[16.2,['rust','blue','blue']],[22.4,['rust','blue','blue'],['new']],[25.4,['rust','blue','blue']],[30.6,['rust','blue','blue'],[0,'new']],
   [36.9,['blue','rust','rust'],[0,'new']],[40.2,['blue','rust','rust']],[45.24,['blue','rust','rust']]],openLeft:[['blue','rust','rust'],['new',0,'old']],
  vents:[[61.4,-198.7],[63.4,-198.4,.6,.5,.6,1],[64.6,-198.9,.5,.5,1,1],[77.5,-199.2],[79.4,-199,.9,.6,.8],[93.4,-199.9],[95.5,-199.6,.8,.6,.8,1]],
  antennas:[[56.3,-191.4,2.7],[74,-196.5,2.3],[90,-198,1.8]],flues:[[36.4,5.3,10.4],[27.45,2.6,10.6,.75]]});
 for(const x of [70.8,86.9])firewall(k,[x-.08,-201.4],[x+.09,-197.9],3.8+DECK-.05,3.8+DECK+.75); // low walls between the staircases
 step(k,[54.45,-193.92],[54.66,-189.63],3.8+EAVE);step(k,[55.5,-200.91],[55.28,-205.25],2.9+EAVE);
 firewall(k,[55.24,-205.1],[54.64,-189.75],2.9+EAVE,3.8+TOP);
 // A tin box beside the middle door, the meter cabinet on the step.
 E.e.box({x:44.1,y:2,v:0,w:1,h:1.95,d:.9,color:0x54433d,far:true});
 k.wallBetween([54.45,-193.92],[54.66,-189.63]).box({x:3.2,y:2,v:0,w:.6,h:1.7,d:.35,color:0xd9d8cc,far:true});
 for(const [x,y] of [[21.5,3.1],[16.9,3.3],[31.4,.6],[35.9,.9]])E.l.dish({x,y:3.8+y});W.l.dish({x:10.2,y:2.9+3.9});W.l.dish({x:9.2,y:2.9+6.6});
 E.e.number('1',{x:39.2,y:5.2});b.doorPoint=E.e.at(41.5,1.2);
}
function no3(k,b){
 const wall=0xe6e5e1,B=4.75,cream=0xd29a63,common={B,wall,cream,brickLegs:true,inner:0xe9e2ce};
 const C=section(k,{...common,E:[[170.54,-137.83],[158.55,-148.92]],L:[[149.91,-140.56],[162.36,-129.03]],seed:31,flowers:[[2.2,0],[3.6,0]],left:'open',right:'join',
  windows:[[1.75,1.35],[4.7,.98],[12.2,.95],[15,1.05]],strips:[[.72,.4]],stairs:[8.6],solid:[0,5],
  bays:[[6.1,['blue','white','wood']],[11.97,['wood','white','grey'],[0,0,'new'],.3]],openLeft:[['wood','rust','rust'],[0,0,'old']],vents:[[158,-145.1],[160,-143.4],[161.4,-140.9,.8,.6,.7,1]],antennas:[[151.5,-140.2,2.4],[160.5,-131.2,2.6]]});
 const M=section(k,{...common,E:[[161.44,-152.04],[137.22,-174.46]],L:[[129.55,-163.83],[152.12,-142.94]],seed:47,left:'join',right:'join',
  windows:[...U(8,[-6.4,1.2],[-3.7,.95],[3.6,.95],[6.3,1.05]),...U(24.6,[-6.8,1.12],[-3.9,.95],[4,.95],[6.7,1.15])],strips:[[.25,.5],[16.3,.5],[32.7,.55]],stairs:[8,24.6],solid:[0,0],
  bays:[[5.8,['rust','white','rust']],[9.1,['rust','white','rust'],[0,0,'new']],[15.6,['rust','white','rust']],[22,['blue','wood','pale'],[0,0,0],.5],[25,['wood','wood','wood'],[0,'old']],[30.76,['wood','wood','wood'],[0,'old']]],
  vents:[[137,-169.5],[138.6,-167.6],[141,-164.5,.5,.5,1.2,1],[145.8,-161.2,.9,.6,.8,1],[149.7,-156.5,.8,.6,.8,1],[153.3,-154],[154.7,-151.8]],antennas:[[133,-163.6,1.8],[149.2,-149,2.6]]});
 const Q=section(k,{...common,E:[[135.6,-172.7],[121.34,-185.89]],L:[[112.03,-175.87],[127.46,-161.59]],seed:59,left:'join',right:'open',
  windows:[[1.9,1],[4.8,1.1],[7.4,.92],[14.9,.92],[17.4,1.08]],strips:[[3.35,.5],[18.68,.45]],stairs:[10.9],solid:[5.05,0],
  bays:[[11.5,['wood','rust','rust'],[0,0,'old']],[17.8,['white','rust','rust']],[21.02,['white','rust','rust']]],openRight:[['wood','wood','rust'],[0,0,'old']],vents:[[122.8,-178.6],[120.5,-175.9],[124.6,-176.8,1,.7,.8],[128.3,-174],[128.3,-170.1,.6,.5,.7,1]],antennas:[[123.4,-168.6,2.4]]});
 step(k,[127.46,-161.59],[129.55,-163.83],B+EAVE);step(k,[152.12,-142.94],[149.91,-140.56],B+EAVE);
 const n=step(k,[158.55,-148.92],[161.44,-152.04],B+EAVE);step(k,[137.22,-174.46],[135.6,-172.7],B+EAVE);n.pipe({x:.12,y0:B-1.3,y1:B+EAVE,color:0x858b8d});
 firewall(k,[127.6,-161.75],[137.1,-174.3],B+EAVE,B+TOP);firewall(k,[150.05,-140.72],[161.3,-151.9],B+EAVE,B+TOP);
 for(const [x,z] of [[160.35,-150.9],[136.1,-173.1]]){k.block({x,z,y:B+TOP-.2,w:1.9,d:.62,h:.75,yaw:n.yaw,color:BRICK,tile:'brick'});k.block({x,z,y:B+TOP+.55,w:2.1,d:.8,h:.12,yaw:n.yaw,color:0x4d4643})}
 // Render has come off between the windows of the top floor.
 for(const [x,X,y,Y] of [[2.1,3.63,6.35,8.05],[29.1,30.8,6.7,7.7]]){const [a,c]=[M.e.at(x,.012),M.e.at(X,.012)];k.face([[a[0],B+y,a[1],0,0],[c[0],B+y,c[1],(X-x)/1.6,0],[c[0],B+Y,c[1],(X-x)/1.6,(y-Y)/1.6],[a[0],B+Y,a[1],0,(y-Y)/1.6]],0xe6dcc8,'brick',.9)}
 patchy(M.e,k,2.6,B+5.9,.9,.7,.014,0xc9bda6);patchy(M.e,k,21.9,B+7.6,1.3,.8,.012,0xc9b79a);patchy(C.e,k,5.8,B+3.4,.7,1.2,.012,0xc4b494);
 for(const [w,x,y] of [[M.l,3.3,3.2],[M.l,3.4,.7],[M.l,15.8,3.3],[M.l,24.9,3.3],[C.l,5.2,3.3]])w.dish({x,y:B+y});
 M.e.number('3',{x:20.9,y:B+1.3});b.doorPoint=M.e.at(24.6,1.2);
}
const PINK=0xf1e5df,SAND=0xe5bf88;
function no4street(k,b){
 const B=2.87,s=section(k,{E:[[78.88,-112.16],[55.01,-135.22]],L:[[47.09,-127.06],[70.96,-103.99]],B,wall:PINK,cream:SAND,seed:71,left:'open',right:'solid',
  windows:[[1.6,1.38],[4.35,1],[12,.98],[15,1.08],[18.2,1.08],[21.2,.95],[29.2,.98],[31.85,1.2]],strips:[[.72,.42],[16.6,.55],[32.95,.45]],stairs:[7.85,25.35],solid:[0,5],
  bays:[[5.6,['rust','rust','rust']],[8.9,['rust','rust','rust'],['new']],[15.4,['rust','rust','rust'],['new']],[21.9,['rust','rust','rust'],['new',0,'new'],.8],[28.19,['rust','rust','rust'],[0,0,0],.7]],openLeft:[['rust','rust','rust'],[0,0,'old']],
  vents:[[56.2,-130.8],[55.3,-127.8,.5,.5,.6,2],[60,-127.8],[64.4,-123.2],[65.6,-121.1],[67.8,-117.8,.9,.6,.8],[66.6,-116.1,.5,.5,.6,2],[69.7,-115.8,1,.7,.5,1]],antennas:[[49.6,-126.6,2.2],[70.4,-106.1,2.7]],flues:[[5.35,1.3,10.6],[21.95,2.6,10.6]]});
 k.wallBetween([55.01,-135.22],[47.09,-127.06]).box({x:4.3,y:.8,v:.1,w:.2,h:12.6,d:.2,color:0x35302e,far:true}); // a tall black flue on the blind end
 patchy(s.e,k,2.35,B+3.45,1.5,1.75);patchy(s.e,k,3.1,B+3.3,.72,1.2);patchy(s.e,k,2.4,B+6.4,1.4,1.5);patchy(s.e,k,3,B+7.6,1.6,.7);patchy(s.e,k,5,B+1.2,.35,.5);
 s.e.number('4',{x:32.6,y:B+1.9});b.doorPoint=s.e.at(25.35,1.2);
}
function no4west(k,b){
 const N=[40.18,-139.08],W=[15.52,-115.05],S=[23.25,-107.15],E=[47.92,-131.19],on=(p,q,m)=>{const l=Math.hypot(q[0]-p[0],q[1]-p[1]);return [p[0]+(q[0]-p[0])*m/l,p[1]+(q[1]-p[1])*m/l]};
 const m=on(N,W,17.5),n=on(E,S,17.5),common={wall:PINK,cream:SAND,oldStairs:true},hi=2.25,lo=1.3;
 const u=section(k,{...common,E:[N,m],L:[n,E],B:hi,seed:83,D:1,land:.6,left:'open',right:'join',windows:[[1.9,1.4],[4.75,.98],[12.9,.95],[15.7,1.08]],strips:[[.72,.42],[17.2,.5]],stairs:[8.9],solid:[0,5],
  bays:[[6.2,['rust','rust','rust'],[0,'new']],[12.5,['rust','rust','rust'],['new']]],openLeft:[['wood','wood','wood'],['new','old','old']],vents:[[32.8,-130.8],[35.3,-131.3,.8,.6,.7,1],[35.6,-133],[35.3,-128.6],[32.2,-127.8,.5,.5,.6,2]],antennas:[[44.8,-131.4,1.8]]});
 const v=section(k,{...common,E:[m,W],L:[S,n],B:lo,seed:97,D:.9,land:.1,left:'join',right:'solid',windows:[[1.6,1.12],[4.2,.95],[12.2,.92],[15.2,1.05]],strips:[[16.75,.4]],stairs:[8],solid:[0,0],
  bays:[[6.1,['rust','grey','rust']],[9.3,['rust','rust','rust'],['new']],[16.93,['pale','rust','rust'],[0,'new']]],vents:[[23.8,-121.4],[24.7,-119.8,1.3,.8,.35,1],[21.3,-119.5],[23.1,-117.3,.6,.5,.7,1],[21.3,-114.8,.6,.5,.7,1]],antennas:[[21.6,-110.4,2]]});
 firewall(k,on(m,n,.05),on(n,m,.05),lo+EAVE,hi+TOP);
 patchy(u.e,k,3,hi+.2,1.1,1.6);patchy(u.e,k,2.9,hi+5.6,1.3,.6);patchy(u.e,k,16.4,hi+3.4,.55,1.6);patchy(u.e,k,13.5,hi+.2,.5,.6);
 {const w=k.wallBetween(E,N),[x,z]=w.at(7.25,-.3);k.block({x,z,y:hi+TOP-.1,w:.5,d:.5,h:1.45,yaw:w.yaw,color:BRICK,tile:'brick'});w.box({x:8.7,y:1.4,v:-.5,w:.45,h:1.25,d:.35,color:0x8f979a,far:true})}
 u.e.number('4',{x:6.35,y:hi+1.4});b.doorPoint=u.e.at(8.9,1.2);
}
function no4south(k,b){
 const B=.45,s=section(k,{E:[[35.61,-98.01],[25.03,-108.6]],L:[[16.56,-100.13],[27.15,-89.56]],B,wall:PINK,cream:SAND,seed:101,left:'solid',right:'solid',windows:[[1.5,1.3],[4.2,.98],[10.8,.98],[13.4,1.2]],strips:[[.22,.44],[14.75,.44]],stairs:[7.5],solid:[.2,.2],
  bays:[[5.95,['ash','rust','rust'],[0,'new']],[9.05,['blue','rust','rust'],[0,'new','new'],.95],[14.76,['blue','rust','rust'],[0,'new'],.95]],vents:[[22.8,-103.6],[25,-101.1],[27.5,-100.8,1,.7,.5,1],[31,-97.2,.9,.6,.8]],antennas:[[18.4,-100.6,2.7]]});
 s.l.pipe({x:.1,y0:-.7,y1:B+EAVE,color:0x7f888c});b.doorPoint=s.e.at(7.5,1.2);
}
export const designs=new Map([[627762238,no1],[627762235,no3],[627762237,no4street],[627762236,no4west],[659613506,no4south]]);

// ---- the yard ----
const tone=(hex,m)=>new T.Color(hex).multiplyScalar(m);
/** A bush r wide and h high: a dark heart with leaves round it. evergreen keeps its colour in winter. */
function bush(y,x,z,r,h,colors,{evergreen=false,flat=false,stems=false}={}){
 y.solo(x,z,y.rand()*360,[r*1.5,r*1.5],k=>{
  const q=dice(Math.round(x*13-z*7)),bare=festive&&!evergreen,list=bare?[0x7b6d5d,0x6d6052,0x867666]:colors,n=Math.round((420+800*Math.min(2.6,r*h*.5))*pick(1,1,1.5,3)),fine=pick(1,1,.82,.56);
  const heart=new T.IcosahedronGeometry(1,2);heart.scale(r*.62,h*(stems?.2:.4),r*.62);k.add(heart,tone(list[0],.42),[0,h*(stems?.68:.4),0],[0,0,0],.5);
  if(stems)for(let i=0;i<7;i++){const a=i*.9;k.rod(.045,[Math.cos(a)*.15,-.1,Math.sin(a)*.15],[Math.cos(a)*r*.55,h*.66,Math.sin(a)*r*.55],0x6b5a49,5)}
  const pos=new Float32Array(n*9),nor=new Float32Array(n*9),rgb=new Float32Array(n*9),c=new T.Color(),done=k.done;let at=0;
  for(let i=0;i<n;i++){
   const a=q()*6.283,t=flat?q()*1.3:stems?q()*1.75-.3:q()*2.7-1.15,u=Math.cos(t),R=.62+.4*Math.sqrt(q())+.1*Math.sin(a*3+t*2),s=((bare?.05:.07+.018*r)+.07*q())*fine,x=Math.cos(a)*u,z=Math.sin(a)*u,w=Math.sin(t),X=x*r*R,Y=Math.max(.05,stems?h*.55+w*h*.42*R:h*.5+w*h*.5*R),Z=z*r*R;
   for(let j=0,o=at;j<3;j++,o+=3){pos[o]=X+(q()-.5)*2*s;pos[o+1]=Y+(q()-.5)*(bare?5:2)*s;pos[o+2]=Z+(q()-.5)*2*s;nor[o]=x;nor[o+1]=w*.8+.45;nor[o+2]=z}
   c.set(list[i%list.length]).multiplyScalar((.72+.36*q())*(.62+.19*(w+1)));for(let j=0;j<3;j++,at+=3){rgb[at]=c.r;rgb[at+1]=c.g;rgb[at+2]=c.b}
  }
  k.done=()=>{const g=new T.BufferGeometry();for(const [name,list] of [['position',pos],['normal',nor],['color',rgb]])g.setAttribute(name,new T.BufferAttribute(list,3));
   const body=done();if(body.attributes.grain)g.setAttribute('grain',new T.BufferAttribute(new Float32Array(pos.length),3)); // ultra, see street-surface.js
   return mergeGeometries([body,g])};
 },{solid:false});
}
const GREEN=[0x47662f,0x567839,0x3d5a2b],JUNIPER=[0x3f5b3a,0x4b6a43,0x35502f],GOLD=[0xb9a22d,0xcab63c,0xa58f28],WINE=[0x5a2b33,0x6b3740,0x49242c],SUMAC=[0x4a6f34,0x5d8140,0x3f602d];
const LOGS=[0xc9a877,0xb88f5f,0xd6bc8c,0xa87a50,0x8d7a63];
/** Split firewood thrown in a heap. */
function heap(y,x,z,head,w,d,h){
 y.solo(x,z,head,[w*.9,d*.9],k=>{const q=dice(Math.round(x*5+z*3));const core=new T.SphereGeometry(1,8,4,0,6.284,0,1.571);core.scale(w*.46,h*.85,d*.46);k.add(core,0x8a6a47,[0,0,0],[0,0,0],.6);
  for(let i=0;i<120*Math.min(1.4,w/3);i++){const a=q()*6.283,t=Math.sqrt(q()),v=h*(1-t*t)*.95;k.box(.34,.1,.12,LOGS[i%5],[Math.cos(a)*t*w/2,v+.05,Math.sin(a)*t*d/2],[q()*1.2-.6,q()*6,q()*1.2-.6],.8)}});
}
/** Firewood stacked in a row, w long, the ends of the logs to the front. */
function stack(y,x,z,head,w,h,cover=null){
 y.solo(x,z,head,[w,.7],k=>{const q=dice(Math.round(x*3+z*11));k.box(w,h,.5,0x6a4f38,[0,h/2,0]);const n=Math.round(w/.2),m=Math.round(h/.17);
  for(let j=0;j<m;j++)for(let i=0;i<n;i++){const s=.075+.018*q();k.add(new T.CircleGeometry(s,6),LOGS[Math.floor(q()*5)],[-w/2+w*(i+.5)/n+(j%2-.5)*.06,h*(j+.5)/m,.262+.03*q()],[0,0,q()*3])}
  if(cover!==null)k.box(w+.2,.06,.85,cover,[0,h+.04,0],[.06,0,0]);});
}
function trampoline(k){
 k.add(new T.CylinderGeometry(1.95,1.95,.05,20),0x20272a,[0,.75,0]);k.add(new T.TorusGeometry(1.98,.13,5,22),0x2f58a8,[0,.78,0],[Math.PI/2,0,0]);
 for(let i=0;i<6;i++){const a=i*Math.PI/3,x=Math.cos(a)*2.02,z=Math.sin(a)*2.02;k.rod(.035,[x,-.1,z],[x,2.5,z],0x2f58a8,6)}k.add(new T.TorusGeometry(2.02,.03,4,22),0x2a2f33,[0,2.45,0],[Math.PI/2,0,0]);
 for(let i=0;i<44;i++){const a=i*Math.PI/22;k.box(.012,1.65,.012,0x2a2f33,[Math.cos(a)*2,1.62,Math.sin(a)*2])}for(const h of [1.2,1.65,2.05])k.add(new T.TorusGeometry(2,.01,3,22),0x2a2f33,[0,h,0],[Math.PI/2,0,0]);
 k.box(.4,.03,.02,0x9aa1a5,[1.1,.4,1.95]);k.box(.4,.03,.02,0x9aa1a5,[1.15,.15,2.05]);
}
/** The wooden sheds by the street: grey boards of uneven length under old corrugated slate. */
function woodshed(k){
 const q=dice(77),w=7.5,d=2.8,H=2.05,board=()=>tone([0x857a6b,0x948876,0x766b5d][Math.floor(q()*3)],.85+.3*q());
 k.box(w-.1,H,d-.1,0x4d453c,[0,H/2,0]);
 for(let i=0;i<50;i++){const x=-w/2+(i+.5)*.15;if(x>.4&&x<1.7)continue;k.box(.135,H-.02,.03,board(),[x,H/2-.03,d/2]);}
 for(let i=0;i<50;i++)k.box(.135,H+.06,.03,board(),[-w/2+(i+.5)*.15,H/2+.02,-d/2]);
 for(const s of [-1,1])for(let i=0;i<18;i++)k.box(.03,H+.04,.145,board(),[s*w/2,H/2,-d/2+(i+.5)*.155]);
 for(const x of [-w/2,-1.4,.4,1.7,w/2])k.box(.09,H+.05,.05,0x6d3f33,[x,H/2,d/2+.02]);
 for(let i=0;i<48;i++)k.box(.165,.05,d+.9,i%2?0x9a9b97:0x83847f,[-w/2-.2+i*.166,H+.04+(i%2?.02:0),.05],[.06,0,0]);k.box(w+.3,.13,.05,0x6e6355,[0,H-.06,d/2+.32]);
}
const lid=k=>{k.add(new T.CylinderGeometry(.62,.7,.24,14),0xa29b8e,[0,.02,0]);k.add(new T.CylinderGeometry(.36,.36,.05,12),0x5d5a55,[0,.16,0])};
const tarp=k=>{const q=dice(5),g=new T.SphereGeometry(1,14,7,0,6.284,0,1.571);g.scale(1.75,1.25,1.05);const p=g.attributes.position;for(let i=0;i<p.count;i++){const s=1+.12*Math.sin(p.getX(i)*5+p.getZ(i)*7);p.setY(i,p.getY(i)*s)}g.computeVertexNormals();k.add(g,0x2f3337,[0,-.03,0],[0,0,0],.8);for(let i=0;i<9;i++)k.box(.3,.09,.12,LOGS[i%5],[(q()-.5)*2.4,1.02+.12*q(),(q()-.5)*.7],[0,q()*3,0])};
/** Poles tied together with pots on three rails. */
const stand=k=>{for(const s of [-1,1]){k.rod(.04,[s*1.05,-.1,.55],[s*.12,2.15,0],0x7b8450,5);k.rod(.04,[s*1.05,-.1,-.55],[s*.12,2.15,0],0x7b8450,5)}for(const [h,w] of [[.45,2.3],[.95,1.7],[1.4,1.1]]){k.rod(.035,[-w/2,h,.38-h*.2],[w/2,h,.38-h*.2],0x868f58,5);for(const x of [-.3,.3]){k.add(new T.CylinderGeometry(.12,.085,.19,8),0x8d4a33,[x*w,h+.1,.36-h*.2]);if(!winter)for(let i=0;i<9;i++)k.box(.07,.05,.07,i%3?0x5a7c3b:0xc64f6e,[x*w+.09*Math.cos(i*2.4),h+.23+.04*(i%3),.36-h*.2+.09*Math.sin(i*2.4)],[i,i*2,0])}}};
function pot(k){k.add(new T.CylinderGeometry(.3,.22,.45,10),0x2b2d2e,[0,.22,0]);const q=dice(3);for(let i=0;i<80;i++)k.box(.075,.05,.075,festive?0x6d6052:i%3?0x5b7d3c:0xd36a97,[(q()-.5)*.65,.5+.25*q(),(q()-.5)*.65],[q()*3,q()*3,0])}

export function yard(y){
 const slab='#aca79c',kerb='#c0bbb0',lot='#97928a';
 // Dzirnavu iela 1: the drive, the parking row on slabs and four walks to the doors.
 y.pave([[27,-218.6],[34,-218.9],[42.6,-217.4],[60,-216],[81.5,-215.8],[97,-214.8],[99.5,-213.6],[98.6,-210.8],[90,-210.9],[62,-211.8],[46,-212.4],[38,-213.1],[31,-212.4],[26.6,-210]],'#a29c90');
 y.pave([[42.5,-222.1],[50.5,-221.8],[70.6,-220.5],[70.6,-215.9],[56,-215.9],[42.8,-216.9]],'slabs');y.pave([[70.6,-220.8],[81.3,-220.3],[81.3,-215.7],[70.6,-215.9]],'gravel');
 for(const [x,w] of [[44.2,3.2],[62.9,3.8],[79.2,3.6],[95.2,3.5]])y.pave([[x-w/2,-212.6],[x+w/2,-212.5],[x+w/2,x<50?-206.8:-203.6],[x-w/2,x<50?-206.8:-203.6]],slab);
 for(const [x,z,h,t,c] of [[51.1,-219.4,182,0,0x3b3f44],[54,-219.2,183,1,0x23272c],[60.1,-218.9,2,0,0x2b2e33],[71.4,-218.9,1,1,0x30343a],[74,-218.9,181,0,0x26364d],[76.8,-218.8,1,2,0x3a3d42],[79.6,-218.6,1,1,0xe6e7e4],[43.2,-219.3,330,0,0x9e2f2a],[33.7,-218.6,92,2,0x59626d],[27.6,-219.3,88,0,0x4a5157]])y.car(x,z,h,t,c);
 for(const [x,z,h] of [[47.8,-209.4,270],[65.9,-207.8,270],[82.2,-207.8,270],[98.3,-207.4,250]])y.put('bench',x,z,h);
 y.solo(108.3,-215,40,[3.6,3.6],trampoline);y.put('swing',104.8,-221,180);
 y.solo(87.8,-221.2,0,[1.6,1.6],k=>{for(let i=0;i<10;i++){const a=i*.628;k.box(.34,.22,.28,0x8b867b,[Math.cos(a)*.75,.08,Math.sin(a)*.75],[0,-a,0])}k.add(new T.CircleGeometry(.6,10),0x2c2826,[0,.04,0],[-Math.PI/2,0,0])},{solid:false});
 heap(y,107.4,-206.6,20,3.4,2.5,.95);heap(y,90.8,-223.6,70,2.6,2,.8);
 bush(y,40.1,-207.2,.75,1.5,GREEN);y.put('flowers',58,-203.4,0);y.solo(99.5,-207.6+1.5,0,null,lid,{solid:false});y.solo(35.2,-191.2,0,null,lid,{solid:false});y.solo(54.5,-207.2,0,null,lid,{solid:false});
 for(const [x,z,s] of [[29.6,-209.4,.32],[27.6,-206.4,.36],[26.9,-203,.28]])y.solo(x,z,x*40,null,k=>{const g=new T.IcosahedronGeometry(s*.8,0);g.scale(1.2,.7,.9);k.add(g,0x9b948a,[0,.1,0],[0,0,0],.7)},{solid:false});
 // The bed of evergreens by the street.
 y.pave([[44.4,-175],[48.6,-176.2],[51.2,-174],[51.3,-170.6],[48.4,-167.6],[44.6,-168.9],[41.8,-171.6]],'#5b4a36');
 bush(y,48.7,-174.2,1.15,1.7,JUNIPER,{evergreen:true});bush(y,49.6,-172.3,1.1,1.6,WINE);bush(y,46.1,-173.3,1.35,1.3,GOLD,{evergreen:true});bush(y,48.6,-170.4,.95,2.7,[0x4d6b4d,0x5a7856,0x43603f],{evergreen:true});bush(y,46.9,-169.6,1.5,.5,GOLD,{evergreen:true,flat:true});bush(y,43.6,-171.9,1.3,.45,[0x4d776c,0x5c877b,0x416459],{evergreen:true,flat:true});
 y.path([[34.8,-183],[36.2,-181.1],[38.8,-179.4],[42.2,-177.6],[50,-175.6]],.9,'dirt',{open:true});

 // Dzirnavu iela 3: the car park, the dark strip on its far side and walks to the doors.
 y.pave([[143.4,-185.1],[151.2,-191.9],[153.6,-190.9],[173,-172.7],[175.5,-167.6],[175.7,-151],[171.2,-150],[170.4,-155],[167.4,-161.6],[162.6,-166.8],[158,-170.4],[152.4,-175],[147,-180.2]],lot);
 y.pave([[152.6,-191.7],[156.2,-193.8],[175.2,-176.6],[173,-172.6]],'#6a6864');
 y.path([[156.4,-194],[175.4,-176.8]],.16,kerb);y.path([[143.6,-184.7],[147.2,-180],[151,-176.4]],.16,kerb);y.path([[154.5,-173.2],[158,-170.2],[161.4,-167.5]],.16,kerb);y.path([[165.4,-164.2],[167.6,-161.3],[169.9,-155.6]],.16,kerb);
 y.path([[131.6,-181.6],[137.5,-183.4],[143.6,-185]],2.1,slab);y.path([[144.6,-172.2],[151.6,-178.7]],3.4,slab);y.path([[156.2,-160.6],[163.6,-166.3]],3.4,slab);y.path([[165.2,-146.6],[171.4,-153]],3,slab);
 y.path([[129.9,-184],[131.9,-189.7],[135.2,-195]],.9,'worn');y.path([[174.9,-176.6],[179.6,-183.6]],.9,'worn');
 for(const [x,z,h,t,c] of [[146.7,-182.2,47,1,0xe4e6e4],[149.2,-179.4,227,0,0xb3b8bb],[152.7,-175.8,47,2,0x1f2225],[158.1,-171.4,47,0,0xc3c7c8],[160.3,-168.8,227,2,0x2f4a80],[151.6,-194.2,47,0,0x35393e]])y.car(x,z,h,t,c);
 y.put('bin',162.6,-186,218,{color:0x4f8168});
 stack(y,139.2,-173.6,47,3.6,1.15);heap(y,131.9,-177.5,47,2.8,1.3,.75);heap(y,153.8,-135.7,40,3.7,2.9,.9);
 for(const [x,z,r,h,c] of [[156,-167,1.9,1.35,JUNIPER],[152,-166.6,1.1,1.5,WINE],[149.6,-170.2,.7,2,JUNIPER],[164.6,-156.6,1.25,1.7,JUNIPER],[164.1,-162.2,1.2,1.5,GREEN],[168.1,-153.2,.65,.8,GREEN],[159.3,-164.1+4.4,.5,.8,GREEN]])bush(y,x,z,r,h,c,{evergreen:c===JUNIPER});
 bush(y,134.9,-146.6,1.3,1.6,GOLD);bush(y,138.3,-145.2,2.4,4.1,GREEN);
 y.solo(167,-155.6,50,[2.2,1.1],stand,{solid:false});y.solo(162.3,-146.6,0,[.6,.6],pot,{solid:false});y.put('flowers',160.2,-149.9,47);y.put('flowers',161.9,-148.2,47);y.put('flowers',149.6,-165.6,47);
 y.solo(123.3,-139.7,0,null,lid,{solid:false});y.put('barrel',148.6,-167.2);

 // Dzirnavu iela 4: the bays along the street, the slabs at the doors.
 const along=(t,d)=>[49.4+.687*t-.727*d,-158.46+.727*t+.687*d];
 y.pave([along(16,3.3),along(68,3.3),along(68,5.95),along(42,5.85),along(18.5,6.1)],'cobble');y.path([along(42,5.95),along(68,6.05)],.16,kerb);
 for(let t=20;t<68;t+=6)y.path([along(t,3.4),along(t,5.8)],.1,'#cdc8bc');
 for(const [t,ty,c] of [[21.4,2,0xb9bec0],[27.6,1,0xe9eae7],[33,0,0x2d3238],[59,0,0x3a4046]]){const [x,z]=along(t,5.02+.0024*t);y.car(x,z,137,ty,c)}
 for(const s of [7.85,25.35]){const f=m=>[78.88-.7192*m,-112.16-.6948*m],[a,b]=[f(s-2.2),f(s+2.2)],n=[.6948,-.7192];y.pave([[a[0]+n[0]*1.1,a[1]+n[1]*1.1],[b[0]+n[0]*1.1,b[1]+n[1]*1.1],[b[0]+n[0]*4.4,b[1]+n[1]*4.4],[a[0]+n[0]*4.4,a[1]+n[1]*4.4]],slab)}
 bush(y,80.6,-114.9,.65,1.2,GREEN);y.put('flowers',71.3,-121.2,44);y.put('flowers',69,-123.4,44);bush(y,47.6,-137.4,1.1,2.3,GREEN,{stems:true});
 y.pave([[34.9,-136.6],[31.9,-133.7],[29.4,-136.2],[32.4,-139.1]],slab);
 // Boulders hold the lawn above Dambja iela.
 for(let i=0;i<11;i++){const s=14.6+i*.66;y.solo(40.18-.716*s-.698*.95,-139.08+.698*s-.716*.95,i*47,null,k=>{const q=dice(i+9);for(let j=0;j<2;j++){const g=new T.DodecahedronGeometry(.3+.05*q());g.scale(1.25,.55,.85);k.add(g.toNonIndexed(),[0xa59c8d,0xb2a797,0x948b7f][(i+j)%3],[(q()-.5)*.3,.04+j*.2,0],[q()*.3,q()*3,q()*.3],.85)}},{solid:false})}
 // The court: asphalt up to the door, a lawn with a bare patch and a forsythia.
 y.pave([[30.4,-109.4],[33.4,-112.5],[37.4,-115.8],[43,-109.4],[47.9,-101.8],[47.6,-97.2],[45,-92.8],[41.4,-94.8],[41.8,-98.4],[39.4,-100.7],[34.2,-105.8]],lot);
 y.pave([[44.6,-119.8],[48,-120.6],[49.6,-117],[48.2,-112.8],[44.4,-111.8],[42.9,-115]],'dirt',{open:true});y.path([[45,-124.4],[43.6,-117],[42,-111]],.5,'worn');
 y.car(37.3,-101.5,135,1,0x24272b);y.car(37.9,-92.9,33,1,0xe6e7e4);
 bush(y,49,-108.9,1.9,2.2,GOLD);bush(y,29.4,-86.4,1.1,1.4,GOLD);bush(y,32.4,-92.6,1.1,1.6,GREEN);bush(y,17.7,-93.6,2.2,2.6,SUMAC,{stems:true});bush(y,20.9,-90.4,1.9,2.4,SUMAC,{stems:true});bush(y,16.9,-108.8,1.2,1.3,SUMAC,{stems:true});
 y.solo(23.4,-86.2,0,[1.3,1.3],lid,{solid:false});y.put('flowers',68.8,-103.6,226);y.put('flowers',56,-116.4,226);
 // Parking bay across Dambja iela, wood under tarpaulins behind it.
 y.pave([[-3.3,-105.8],[4.7,-106.6],[5.3,-100],[6.6,-94],[-3.2,-94.2]],'slabs');for(const z of [-103,-100.2,-97.2])y.path([[-3.2,z],[2.4,z]],.12,'#d2cdc1');
 y.pave([[5.6,-93.4],[8.4,-93],[13.6,-84.6],[21,-75],[16,-72.6],[8.4,-81.4],[2.6,-90.6]],'gravel');
 y.car(-.8,-101.6,270,0,0x3f6fa8);y.car(-.7,-95.7,90,2,0xe9eae7);y.car(2.6,-91.4,95,0,0x35393e);y.car(17.3,-74.6,142,2,0x39424c);
 y.solo(-9.4,-93.2,80,[3.2,1.8],tarp);y.solo(-13.6,-92.4,95,[3.2,1.8],tarp);heap(y,-13.8,-98.8,0,2.2,1.6,.7);
 // Sheds towards number 6.
 y.solo(85.5,-105.4,326,[7.5,2.8],woodshed);y.put('shed',71.7,-95.2,316,{color:0xd9a58a});stack(y,76.4,-97.4,316,2.6,1.4,0x9fa3a4);stack(y,75.6,-96.5,316,2.6,1.2,0xc9ccce);
}
