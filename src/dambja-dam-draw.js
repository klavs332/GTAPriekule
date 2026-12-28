// The concrete of the dam on Dambja iela, see dambja-dam.js: the wall towards the pond, the sluice and its steel.
import * as T from 'three';
import {kit,instances} from './instances.js';
import {roadHeight} from './height.js';
import {bedAt,waterAt} from './water-bed.js';
import {dice} from './clear.js';
import {winter} from './season.js';
import {CONCRETE,ZINC,PAINT,weathered} from './street-surface.js';
import {walls,parapet,stubs,railing,onSluice,alongSluice,DECK,EDGE,CHANNEL,OPEN} from './dambja-dam.js';

const GREYS=[0x8d897e,0x86827a,0x959185,0x7f7c74],TALL=.86,THICK=.4;

export function damWall(scene){
 // Seen from outside only: with both sides in the sun shadow the long flat top of the wall gets stripes.
 const ground=roadHeight(),updates=[],material=weathered(new T.MeshLambertMaterial({vertexColors:true}),'kit');
 /** A mesh of its own around [X,Z], so that the wall is not drawn as a whole when only its end is in sight. */
 function piece(name,[X,Z],make){
  const k=kit().as(CONCRETE),random=dice(name.length*31+Math.round(-X));
  make({k,random,yaw:(a,b)=>Math.atan2(-(b[1]-a[1]),b[0]-a[0]),
   /** Upright block round [x,z] from `low` to `high`, `long` along `turn`. */
   block:(x,z,low,high,long,deep,turn,color,shade=.82)=>k.box(long,high-low,deep,color,[x-X,(low+high)/2,z-Z],[0,turn,0],shade),
   rod:(r,a,b,color)=>k.rod(r,[a[0]-X,a[1],a[2]-Z],[b[0]-X,b[1],b[2]-Z],color)});
  const all=instances(scene,{name,near:k.done(),material,reach:420,shadow:90});all.put({x:X,z:Z,y:0});updates.push(all.update);
 }
 /** A wall that follows the ground, corner to corner without gaps: body, weathered coping and patches of newer plaster. */
 function run({k,random},[X,Z],p,tall=TALL,base=ground){
  const fine=[p[0]];
  for(let i=1;i<p.length;i++){const [a,b]=p[i-1],[u,v]=p[i],n=Math.max(1,Math.round(Math.hypot(u-a,v-b)/2.4));for(let j=1;j<=n;j++)fine.push([a+(u-a)*j/n,b+(v-b)*j/n])}
  const cut=(half,low,high)=>fine.map(([x,z],i)=>{
   const [a,b]=fine[Math.max(0,i-1)],[u,v]=fine[Math.min(fine.length-1,i+1)],l=Math.hypot(u-a,v-b),nx=(v-b)/l,nz=-(u-a)/l;
   // Sharp corners: longer across, so that the wall keeps its thickness.
   const [c,d]=i?[x-a,z-b]:[u-x,v-z],m=Math.max(.6,Math.abs((c*(u-a)+d*(v-b))/l/(Math.hypot(c,d)||1))),w=half/m,y=base(x,z);
   return [[x+nx*w-X,y+low,z+nz*w-Z],[x+nx*w-X,y+high,z+nz*w-Z],[x-nx*w-X,y+high,z-nz*w-Z],[x-nx*w-X,y+low,z-nz*w-Z]];
  });
  const prism=(rings,tone)=>{
   for(let i=1;i<rings.length;i++){
    const A=rings[i-1],B=rings[i],pos=[],quad=(a,b,c,d)=>pos.push(...a,...b,...c,...a,...c,...d);
    for(const [s,t] of [[0,1],[1,2],[2,3]])quad(A[t],B[t],B[s],A[s]);
    if(i===1)quad(A[3],A[2],A[1],A[0]);if(i===rings.length-1)quad(B[0],B[1],B[2],B[3]);
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.computeVertexNormals();
    k.add(g,tone(i),[0,0,0],[0,0,0],.8);
   }
  };
  prism(cut(THICK/2,-1.5,tall-.13),i=>GREYS[(i*3+(i>>2))%4]);
  prism(cut(THICK/2+.045,tall-.13,tall),i=>[0x9a968a,0x8c897f,0xa19d90][i%3]);
  return fine;
 }
 for(const [w,p] of walls.entries()){
  // About 40 m in each piece.
  const mid=w?4:5,parts=w?[p.slice(0,mid+1),p.slice(mid)]:[p.slice(0,mid),p.slice(mid-1)];
  for(const [n,part] of parts.entries()){
   const at=part[part.length>>1];
   piece(`Dambja ielas mūris ${w+1}.${n+1}`,at,o=>{
    const fine=run(o,at,part);
    for(let i=2;i<fine.length-1;i+=3){
     const [a,b]=fine[i-1],[u,v]=fine[i+1],l=Math.hypot(u-a,v-b),[x,z]=fine[i],turn=o.yaw([a,b],[u,v]),y=ground(x,z);
     if(l<4)continue;
     const nx=(v-b)/l,nz=-(u-a)/l;
     // A buttress on the side of the road, and on the wall a lighter patch.
     o.block(x-nx*.3,z-nz*.3,y-.4,y+TALL-.2-.12*o.random(),1.15+.5*o.random(),.3,turn,GREYS[i%4]);
     const [c,d]=fine[i+1],e=1.1+o.random();o.block((x+c)/2-nx*.2,(z+d)/2-nz*.2,y+.14,y+.6,e,.035,turn,[0xb4ae9d,0xa8a394][i%2],1);
    }
   });
  }
 }
 const at=onSluice(DECK/2,0);
 piece('Dambja ielas slūžas',at,o=>{
  const {k,block,rod}=o,turn=o.yaw(...parapet),deck=Math.min(...[0,.5,1].map(t=>ground(...onSluice(DECK*t,0))));
  // Everything here stands on the level deck, not on the bank that begins at its edge.
  const level=(x,z)=>{const [s]=alongSluice(x,z);return Math.max(ground(x,z),ground(...onSluice(Math.min(DECK,Math.max(0,s)),0)))};
  run(o,at,parapet,TALL,level);for(const p of stubs)run(o,at,p,1.02,level);
  // Steel railing between the two pieces of wall below the dam.
  const [a,b]=railing,n=2,top=[];
  for(let i=0;i<=n;i++){const x=a[0]+(b[0]-a[0])*i/n,z=a[1]+(b[1]-a[1])*i/n,y=level(x,z);top.push([x,y,z])}
  k.as(PAINT);for(const [x,y,z] of top.slice(1,-1))rod(.035,[x,y-.1,z],[x,y+.98,z],0x6b5a4e);
  for(let i=1;i<=n;i++)for(const h of [.4,.68,.95])rod(.026,[top[i-1][0],top[i-1][1]+h,top[i-1][2]],[top[i][0],top[i][1]+h,top[i][2]],0x75604f);
  // Both faces under the deck: piers down to the bed, a beam over the opening and the steel gate in it.
  for(const side of [1,-1]){
   const face=side*(EDGE+.16),mid=DECK/2,low=Math.min(...[-2,0,2].map(d=>bedAt(...onSluice(mid+d,side*(EDGE+1.4)))))-.9,lintel=deck-.42;
   k.as(CONCRETE);
   for(const s of [-1,1]){
    const from=mid+s*OPEN,to=mid+s*(DECK/2+.9),[x,z]=onSluice((from+to)/2,face);block(x,z,low,deck+.02,Math.abs(to-from),.72,turn,GREYS[s+1],.7);
    // The channel runs between two walls that step down with the bank.
    for(let i=0;i<4;i++){
     const out=side*(EDGE+.5+CHANNEL*(i+.5)/4),[u,v]=onSluice(from+s*.22,out),[c,d]=onSluice(from+s*.7,out);
     block(u,v,low,Math.min(deck-.4,ground(c,d)+.3),.46,CHANNEL/4+.02,turn,GREYS[(i+s+1)%4],.7);
    }
   }
   {const [x,z]=onSluice(mid,face);block(x,z,lintel,deck+.02,OPEN*2+.1,.72,turn,0x928e83,.9)}
   {const [x,z]=onSluice(mid,face+side*.3);block(x,z,low,lintel+.1,OPEN*2+.1,.1,turn,0x15171a,1)}
   // A sill of concrete at the foot of the opening.
   {const [x,z]=onSluice(mid,side*(EDGE+.85)),water=waterAt(...onSluice(mid,side*(EDGE+2)))??low+.9;block(x,z,low,water+.22,OPEN*2+.1,1,turn,0x77746b,.75)}
   if(side<0)continue;
   // The gate stands on the side of the pond: ribbed plates, half drawn up, in two steel channels with a screw each.
   k.as(ZINC);const out=side*(EDGE+.62),foot=low+.9+(lintel-low-.9)*.35,[x,z]=onSluice(mid,out);
   block(x,z,foot,deck+.1,OPEN*2-.1,.07,turn,0x5f4d41,.75);
   for(let i=0;i<3;i++){const [u,v]=onSluice(mid,out+.07),y=foot+.15+i*(deck-.1-foot)/3;block(u,v,y,y+.1,OPEN*2-.1,.09,turn,0x51433a,1)}
   for(const s of [-1,1]){const [u,v]=onSluice(mid+s*(OPEN-.03),out);block(u,v,low,deck+1.5,.13,.17,turn,0x6d6f6c,.7)}
   const [p,q]=onSluice(mid,out);block(p,q,deck+1.42,deck+1.58,OPEN*2+.25,.2,turn,0x6d6f6c,1);
   rod(.035,[p,deck+.05,q],[p,deck+1.95,q],0x7d7f7b);k.add(new T.TorusGeometry(.2,.022,6,16).rotateX(Math.PI/2),0x5c4438,[p-at[0],deck+1.85,q-at[1]]);
  }
  // Steel channels for the old stop logs across the deck, flush with the road, and the joints at both ends.
  k.as(ZINC);
  if(!winter)for(const s of [2.9,3.5,5.6,6.2])for(let i=0;i<10;i++){const [x,z]=onSluice(s,-2.25+i/2),y=ground(x,z);block(x,z,y-.06,y+.012,.09,.51,turn,0x6a6560,1)}
 });
 return (x,z)=>{for(const f of updates)f(x,z)};
}
