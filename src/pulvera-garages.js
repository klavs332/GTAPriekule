import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {light} from './device.js';
import {townFinish} from './facade-light.js';
import {SILICATE,CONCRETE,WAVES,PLASTER} from './surfaces.js';
import {first,last,pitch,count,front,rear,bayEnd,jamb,container} from './pulvera-yard.js';
import {gateCell,brickCell,cargoCell,yardTexture} from './pulvera-texture.js';

const dark=0x282728,zinc=0x9ca5a5,rust=0x68351c,fixed={fixed:true};
// Two faces in one plane flicker, so touching parts always end a little apart (metres).
// The end walls stand proud of the long ones and the roof reaches out over them.
const proud=.025,pier=.05,eave=.08;
const doors=[null,0,1,2,3,4,0,5,3,6,7,0,6];

// The wall at the left of the photo. Increasing u takes us out towards the fields.
export function pulveraGarages(group,b){
 const panels=[];
 function face([x,y,w,h],u,level,v,width,height,turn=0){
  const g=new T.PlaneGeometry(width,height),uv=g.attributes.uv;
  for(let i=0;i<4;i++)uv.setXY(i,(x+1+(w-2)*uv.getX(i))/1024,1-(y+h-1-(h-2)*uv.getY(i))/1024);
  g.rotateY(turn);g.translate(u,level,-v);panels.push(g);
 }
 const ground=b.ground;
 for(let i=0;i<count;i++){
  const u=first+(i+.5)*pitch,y=ground(u,front),top=y+(i?3.12:3.52);
  /** A strip along the roof, `gap` short of the next bay but out over the ends of the row and of the taller first bay. */
  const along=(gap,color,level,v,h,d,o)=>{
   const a=i?u-pitch/2+gap:first-eave+gap,c=!i||i===count-1?u+pitch/2+eave-gap:u+pitch/2-gap;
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
 for(const s of [-1,1]){
  const u=s<0?first:last,y=b.ground(u,front)+(s<0?.42:0);
  for(const t of [-1,1]){
   const edge=(t<0?front:rear)+t*pier,v=(bayEnd+edge)/2,thick=(s<0?jamb:.24)+proud;
   const wall=new T.BoxGeometry(thick,4.7,Math.abs(bayEnd-edge)),p=wall.attributes.position;
   for(let i=0;i<p.count;i++)if(p.getY(i)>0)p.setY(i,2.35-.18-t*p.getZ(i)*.36/Math.abs(bayEnd-edge));
   b.add(wall,t<0?0x94897b:0xd9d3c3,u+s*(proud-thick/2),y+.75,v,{fixed:true,s:t<0?PLASTER:SILICATE});
   const h=ground(u,v)+1.4;
   b.box(0xc1bfb5,u+s*.1,h,v,.2,.96,.46,fixed);
   for(const dy of [.04,.27])b.box(0x555551,u+s*.207,h+dy,v,.018,.13,.23,fixed);
   b.box(dark,u+s*.036,(h+y+2.86)/2,v,.04,y+2.86-h,.041,fixed);
  }
 }
 cargo(b,face);scrap(b);
 const mat=townFinish(new T.MeshLambertMaterial({map:yardTexture()}),{key:'pulvera-brick',depth:'.017',grime:'.4'});
 const m=new T.Mesh(mergeGeometries(panels),mat);m.receiveShadow=true;group.add(m);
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
function cargo(b,face){
 const {u,v,w,d}=container,y=b.ground(u,v),h=2.57;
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
