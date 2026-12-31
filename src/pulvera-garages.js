import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {light} from './device.js';
import {townFinish} from './facade-light.js';
import {SILICATE,CONCRETE,WAVES,PLASTER} from './surfaces.js';
import {first,last,pitch,count,front,rear,bayEnd,jamb,container,zone,hall,hangar} from './pulvera-yard.js';
import {row} from './places.js';
import {headroom,roofOf} from './hangar-size.js';
import {gateCell,brickCell,cargoCell,yardTexture} from './pulvera-texture.js';

const dark=0x282728,zinc=0x9ca5a5,rust=0x68351c,fixed={fixed:true};
// Two faces in one plane flicker, so touching parts always end a little apart (metres).
// The end walls stand proud of the long ones and the roof reaches out over them.
const proud=.025,pier=.05,eave=.08;
const doors=[null,0,1,2,3,4,0,5,3];

// The wall at the left of the photo. Increasing u takes us out towards the fields.
export function pulveraGarages(group,lot){
 const panels=[],b=rowAxes(lot);
 function face([x,y,w,h],u,level,v,width,height,turn=0){
  const g=new T.PlaneGeometry(width,height),uv=g.attributes.uv;
  for(let i=0;i<4;i++)uv.setXY(i,(x+1+(w-2)*uv.getX(i))/1024,1-(y+h-1-(h-2)*uv.getY(i))/1024);
  g.rotateY(turn);g.translate(u-zone[0],level,zone[1]-v);panels.push(g);
 }
 const ground=b.ground;
 for(let i=0;i<count;i++){
  const u=first+(i+.5)*pitch,y=ground(u,front),top=y+(i?3.12:3.52);
  /** A strip along the roof, `gap` short of the next bay but out over the step of the taller first bay. */
  const along=(gap,color,level,v,h,d,o)=>{
   const a=u-pitch/2+gap,c=i?u+pitch/2-gap:u+pitch/2+eave-gap;
   b.box(color,(a+c)/2,level,v,c-a,h,d,o);
  };
  // A pair of shallow roofs draining towards the middle, repaired a section at a time.
  for(const s of [-1,1]){
   const edge=s<0?front:rear,end=edge+s*.24,run=Math.abs(end-bayEnd);
   along(.015,i%3?0x57595a:0x737576,top-.12,(end+bayEnd)/2,.14,Math.hypot(run,.36),{fixed:true,rx:s*Math.atan(.36/run),s:WAVES});
   along(.03,i<4||i===7?zinc:0x3e3b39,top-.025,end,.17,.07,fixed);
   along(.03,0x282728,top-.135,edge+s*.07,.085,.24,fixed);
  }
  // The foundation reaches below the sloping lane at the back.
  b.box(0xc0b8a5,u,(top+y-1.6)/2,rear-.13,pitch,top-y+1.6,.26,{fixed:true,s:i%4?SILICATE:PLASTER});
  b.box(0x746e62,u,ground(u,rear)-.12,rear,pitch-.04,.55,.07,fixed);
  if(!i)for(const edge of [front,rear]){
   const wall=new T.BoxGeometry(.14+proud,.66,Math.abs(bayEnd-edge)-.04),p=wall.attributes.position;
   for(let j=0;j<p.count;j++)p.setY(j,p.getY(j)+Math.sign(bayEnd-edge)*p.getZ(j)*.36/Math.abs(bayEnd-edge));
   b.add(wall,0x94897b,first+pitch+(proud-.14)/2,top-.5,(edge+bayEnd)/2+Math.sign(bayEnd-edge)*.02,{fixed:true,s:PLASTER});
  }
  gate(b,face,u,ground(u,rear),rear,(i*5+2)%8,1);
  if(!i){openBay(b,u,y,top);continue}
  b.box(0xb7afa4,u,(top+y-.5)/2,front+.14,pitch,top-y+.5,.24,fixed);
  face(brickCell(i),u,top-1.72,front-.009,pitch,3.44);
  gate(b,face,u,y,front,doors[i],-1);
  if(!light){
   const wire=top-.38;
   for(const s of [-1,1])b.box(dark,u+s,wire,front-.05,2.01,.024,.024,{fixed:true,rz:s*.067});
   if([1,3,7,11].includes(i))meter(b,u+1.56,y,front,wire);
   if(i%3===1){
    b.cyl(zinc,u+1.46,top+.24,front+.56,.065,.75,{fixed:true,n:8});
    b.cyl(dark,u+1.46,top+.62,front+.56,.1,.07,{fixed:true,n:8});
   }
  }
 }
 // The wall between the open bay and the paint shop.
 const at=ground(first,front)+.42;
 gable(b,first,first+jamb,at+3.1,at-1.6,pier,-.02);
 paintHall(b,face);hangarHall(b,face);
 cargo(b,face);scrap(b);
 const mat=townFinish(new T.MeshLambertMaterial({map:yardTexture()}),{key:'pulvera-brick',depth:'.017',grime:'.4'});
 const m=new T.Mesh(mergeGeometries(panels),mat);m.receiveShadow=true;group.add(m);
}

/** The builder of the paint shop's lot, with everything put down in the axes of the row. */
const rowAxes=b=>({
 box:(c,u,y,v,...o)=>b.box(c,u-zone[0],y,v-zone[1],...o),cyl:(c,u,y,v,...o)=>b.cyl(c,u-zone[0],y,v-zone[1],...o),
 add:(g,c,u,y,v,o)=>b.add(g,c,u-zone[0],y,v-zone[1],o),glow:(u,y,v,...o)=>b.glow(u-zone[0],y,v-zone[1],...o),
 ground:(u,v)=>b.ground(u-zone[0],v-zone[1])
});
/** A wall across the row from `u` to `U`, under both roofs. `out` is how far it reaches past the long walls, `back` the same behind. */
function gable(b,u,U,top,low,out,back=out){
 for(const t of [-1,1]){
  const edge=(t<0?front-out:rear+back),run=Math.abs(bayEnd-edge),h=top-low;
  const wall=new T.BoxGeometry(U-u,h,run),p=wall.attributes.position;
  for(let i=0;i<p.count;i++)if(p.getY(i)>0)p.setY(i,h/2-.18-t*p.getZ(i)*.36/run);
  b.add(wall,t<0?0x94897b:0xd9d3c3,(u+U)/2,(top+low)/2,(bayEnd+edge)/2,{fixed:true,s:t<0?PLASTER:SILICATE});
 }
}
/** A meter box on a gable, `s` the side it looks to, with its cable up to `top`. */
function meterBox(b,u,s,v,top){
 const h=b.ground(u,v)+1.4;
 b.box(0xc1bfb5,u+s*.1,h,v,.2,.96,.46,fixed);
 for(const dy of [.04,.27])b.box(0x555551,u+s*.207,h+dy,v,.018,.13,.23,fixed);
 b.box(dark,u+s*.036,(h+top)/2,v,.04,top-h,.041,fixed);
}
/** Levels of the paint shop above the lot: its floor, the edge of its roof and the ceiling inside. */
export function hallLevels(b){
 const g=(u,v)=>b.ground(u-zone[0],v-zone[1]),start=first-hall;
 const floor=Math.max(g(start,front),g(first,front),g(first-hall/2,front))+.09,top=g(first+pitch/2,front)+3.92;
 return {floor,top,ceiling:top-.45};
}
/** Its two doors in the axes of the lot. */
export const hallDoors=[-3.1,1].map(u=>({u,w:3.4,h:2.86}));
/** The roofs, the back wall and its doors on the lane, the same for both halls. `n` parts from `start`. */
function shell(b,face,start,part,n,top,low,gates){
 for(let i=0;i<n;i++)for(const s of [-1,1]){
  const edge=s<0?front:rear,end=edge+s*.24,run=Math.abs(end-bayEnd);
  const along=(gap,color,level,v,h,d,o)=>{
   const a=start+i*part+(i?gap:gap-eave),c=start+(i+1)*part+(i<n-1?-gap:eave-gap);
   b.box(color,(a+c)/2,level,v,c-a,h,d,o);
  };
  along(.015,i%2?0x57595a:0x737576,top-.12,(end+bayEnd)/2,.14,Math.hypot(run,.36),{fixed:true,rx:s*Math.atan(.36/run),s:WAVES});
  along(.03,zinc,top-.025,end,.17,.07,fixed);
  along(.03,0x282728,top-.135,edge+s*.07,.085,.24,fixed);
 }
 b.box(0xc0b8a5,start+n*part/2,(top+low)/2,rear-.13,n*part,top-low,.26,{fixed:true,s:SILICATE});
 for(let i=0;i<n;i++){
  const u=start+(i+.5)*part,y=b.ground(u,rear);
  b.box(0x746e62,u,y-.12,rear,part-.04,.55,.07,fixed);
  gate(b,face,u,y,rear,gates[i],1);
 }
}
/** The front of a hall in pieces round its doors, bricks of one size across all of them: (from, to, lower edge). */
const brickFront=(b,face,start,span,n,base,top)=>(u,U,y)=>{
 b.box(0xb7afa4,(u+U)/2,(top+y)/2,front+.14,U-u,top-y,.24,fixed);
 for(let i=0;i<n;i++){
  const a=Math.max(u,start+i*span),c=Math.min(U,start+(i+1)*span);if(c-a<.01)continue;
  const [x,Y,w,h]=brickCell(i),k=w/span;
  face([x+(a-start-i*span)*k,Y,(c-a)*k,h*(top-y)/(top-base)],(a+c)/2,(top+y)/2,front-.009,c-a,top-y);
 }
};
/** The hangar: brick round its four wide doors, one step higher than the garages. What is on and in it comes from garages.js and workshop-parts.js. */
function hangarHall(b,face){
 const {from,to}=hangar,own=(to-from-row.count*row.wide)/2,at=u=>b.ground(u,front);
 // The levels are those of its own lot, measured from the ground they share.
 const ground=(u,v)=>b.ground(from+own+row.count*row.wide/2+u,front-row.door+v),top=roofOf(ground),head=headroom(ground);
 const low=Math.min(b.ground(from,rear),b.ground(to,rear),at(to))-.5,foot=Math.min(at(from),at(to))-.3;
 shell(b,face,from,(to-from)/4,4,top,low,[6,0,3,5]);
 const bricks=brickFront(b,face,from,(to-from)/4,4,foot,top);
 bricks(from,from+own,foot);bricks(from+own,to-own,head);bricks(to-own,to,foot);
 gable(b,from-proud,from+.24,top-.02,low,-.02);
 gable(b,to-.24,to+proud,top-.02,low,pier);
 for(const v of [(front+bayEnd)/2,(rear+bayEnd)/2])meterBox(b,to+proud,1,v,top-.25);
}
/** The paint shop: brick and roofs like the rest of the row, one step higher. What is on and in it comes from workshops.js. */
function paintHall(b,face){
 const start=first-hall,mid=first-hall/2,n=4,wall=.24,low=Math.min(b.ground(start,rear),b.ground(first,rear))-.4;
 const {floor,top,ceiling}=hallLevels({ground:(u,v)=>b.ground(u+zone[0],v+zone[1])});
 shell(b,face,start,hall/n,n,top,low,[5,1,3,7]);
 const base=floor-.03,bricks=brickFront(b,face,start,hall/3,3,base,top);
 let from=start;
 for(const d of hallDoors){
  const u=d.u+zone[0],a=u-d.w/2,c=u+d.w/2,head=floor+d.h;
  bricks(from,a,base);bricks(a,c,head);from=c;
  for(const s of [-1,1])b.box(dark,u+s*(d.w/2+.03),(floor+head)/2,front-.01,.1,d.h+.08,.11,fixed);
  b.box(dark,u,head+.045,front-.02,d.w+.22,.09,.13,fixed);
 }
 bricks(from,first,base);
 b.box(0x746e62,mid,(low+floor-.012)/2,front+.02,hall-.04,floor-.012-low,.16,{fixed:true,s:CONCRETE});
 gable(b,start-proud,start+wall,top-.02,low,pier);
 gable(b,first-wall,first+proud,top-.02,low,-.02);
 meterBox(b,start-proud,-1,(rear+bayEnd)/2,top-.25);
 // The room behind the doors, lit by its own tubes.
 const near=front+.1,far=-7,deep=far-near,centre=(near+far)/2,room={fixed:true,inside:.34},y=(floor+ceiling)/2,h=ceiling-floor;
 b.box(0x9a9790,mid,floor-.05,centre,hall-.4,.1,deep,{...room,s:CONCRETE,inside:.27});
 b.box(0xd7d9d5,mid,ceiling+.03,centre+.1,hall-.44,.06,deep-.2,room);
 b.box(0xbfc0b8,mid,y,far+.05,hall-.42,h,.1,{...room,s:SILICATE});
 b.box(0x5c7a72,mid,floor+.55,far-.01,hall-.56,1.1,.04,room);
 for(const u of [start+wall+.02,first-wall-.02])b.box(0xb6b8b1,u,y,centre+.1,.05,h,deep-.22,{...room,s:PLASTER});
}
function gate(b,face,u,y,v,i,s){
 const w=i===4?2.75:i===6?2.6:2.4,h=i===6?2.5:2.29;
 b.box(dark,u,y+h/2,v+s*.0375,w+.115,h+.12,.075,fixed);
 face(gateCell(i),u,y+h/2,v+s*.09,w,h,s>0?Math.PI:0);
 b.box(i===0?zinc:0x4a4640,u,y+h+.09,v+s*.09,w+.27,.075,.22,{fixed:true,rx:-s*.13});
 b.box(dark,u,y+1.14,v+s*.12,.42,.065,.076,fixed);
 b.box(0x947453,u+.06,y+1.07,v+s*.145,.072,.097,.06,fixed);
 if(!light)for(const edge of [-1,1])for(const dy of [.24,h-.27])
  b.cyl(i===0?rust:dark,u+edge*w*.508,y+dy,v+s*.11,.035,.18,{fixed:true,n:6});
 if(s<0&&[0,2,4,6].includes(i)){
  const d=i===0?1.63:1.04,a=b.ground(u,v-d);
  b.box(0x988d7b,u,(a+y)/2-.055,v-d/2,w+.15,.17,d,{fixed:true,s:CONCRETE,rx:Math.atan((y-a)/d)});
 }
}
function meter(b,u,y,v,wire){
 b.box(dark,u,y+1.32,v-.12,.49,.95,.17,fixed);
 b.box(0xd0cec2,u,y+1.32,v-.22,.45,.91,.08,fixed);
 for(const h of [1.32,1.56])b.box(0x474846,u,y+h,v-.266,.2,.116,.018,fixed);
 b.box(0xd79c2b,u,y+1,v-.266,.11,.11,.012,{fixed:true,rz:.78});
 b.box(dark,u,(wire+y)/2,v-.065,.043,wire-y,.04,fixed);
}

// Open for parking in free roam. No garage slot, service trigger or saved state.
function openBay(b,u,y,top){
 const mid=(front+bayEnd)/2,d=bayEnd-front,half=pitch/2-jamb,brick={fixed:true,s:SILICATE,inside:.23};
 b.box(0xa6a090,u+pitch/2-jamb/2-.005,y+1.32,mid+.01,jamb-.01,3.68,d-.02,brick);
 b.box(0x81796a,u,y+1.32,bayEnd+.12,2*half+.1,3.67,.24,brick);
 b.box(0x615d55,u,y+3.07,mid+.13,2*half+.02,.1,d-.26,fixed);
 b.box(0xbfb8a7,u,top-.255,front+.13,pitch,.51,.26,brick);
 for(const side of [-1,1]){
  b.box(dark,u+side*half,y+1.51,front,.075,3.05,.19,fixed);
  b.box(0xccccbc,u+side*(half-.09),y+2.92,mid+.1,.05,.06,d-.2,fixed);
 }
 for(let i=0;i<4;i++)b.box(0x717676,u,y+2.96,front+.29+i*.55,2*half-.17,.097,.53,fixed);
 b.box(0x373a35,u,y+1.46,bayEnd-.035,2.7,.84,.05,fixed);
 for(let i=0;i<11;i++)b.box(zinc,u-1.1+i*.22,y+1.45,bayEnd-.08,.042,.28+i%3*.08,.05,fixed);
 b.glow(u,y+2.96,bayEnd-1.5,2.13,.052,.13,0xffedce,true);
 // The lamp sits on the lintel, clear of its lower edge.
 b.box(dark,u,y+3.2,front-.045,1.72,.13,.11,fixed);
 b.glow(u,y+3.185,front-.105,1.6,.065,.05,0xffe6c6,true);
}
/** The container, across the row: `a` runs along it, `c` out of its long side. */
function cargo(yard,wall){
 const {w,d}=container,u=0,v=0,y=yard.ground(container.u,container.v),h=2.57,at=(a,c)=>[container.u-c,container.v+a];
 const b={box(color,a,level,c,l,tall,deep,o){const [U,V]=at(a,c);yard.box(color,U,level,V,deep,tall,l,o)},cyl(color,a,level,c,...o){const [U,V]=at(a,c);yard.cyl(color,U,level,V,...o)}};
 const face=(cell,a,level,c,l,tall,turn)=>{const [U,V]=at(a,c);wall(cell,U,level,V,l,tall,turn+Math.PI/2)};
 b.box(0xb46a1e,u,y+1.25,v,w,h+.14,d,fixed);
 for(const side of [-1,1]){
  const z=v+side*(d/2+.015),x=u+side*w/2;
  face(cargoCell,u,y+h/2,z,w,h,side>0?Math.PI:0);
  if(!light)for(let i=0;i<32;i++)b.box(0x9b591d,u-w/2+(i+.5)*w/32,y+h/2,z+side*.012,.025,h-.12,.03,fixed);
  for(const a of [.07,h+.02])b.box(0x7d421f,u,y+a,z,w+.03,.09,.08,fixed);
  for(const j of [-1,1]){
   b.box(rust,x,y+h/2,v+j*d/2,.12,h,.15,fixed);
   b.box(0xc48631,x,y+h/2,v+j*.59,.06,h-.13,1.12,fixed);
   for(const k of [-1,1])b.cyl(0x695447,x+side*.08,y+h/2,v+j*.59+k*.37,.031,h-.12,{fixed:true,n:6});
  }
 }
}
function scrap(b){
 for(let i=0;i<3;i++){
  const u=59.6+i*.6,c=i===2?rust:0xab3021;
  b.cyl(c,u,.43,7.88,.28,.86,{n:10});
  for(const y of [.23,.64,.86])b.cyl(0x5e3530,u,y,7.88,.3,.035,{n:10});
 }
 b.box(0xc4c6bf,54.1,.45,7.75,.81,.94,.71);
 b.box(0x343b3e,54.12,.8,7.38,.58,.1,.04);
 b.cyl(0x303436,54.1,.41,7.38,.23,.09,{rx:Math.PI/2,n:14});
 for(let i=0;i<4;i++)b.add(new T.TorusGeometry(.24,.09,6,14),0x212120,55.25,.1+i*.185,7.69,{rx:Math.PI/2});
 for(let i=0;i<5;i++)b.box(i%2?zinc:rust,54.67+i*.05,.48,7.5,.04,1.16,.22,{rz:.32});
}
