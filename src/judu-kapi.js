// The graves of Judu kapi, the parish cemetery in the wood west of the town. Where it lies, its outline and its
// trees are measured. The graves are not: plain family plots with raked sand, as in any country cemetery here,
// without names. They are fixed, so a car stops at the first kerb and nothing in there can be knocked over.
import {town,inside,aabb,registerFences} from './town.js';
import {instances,kit} from './instances.js';
import {free,claim,dice} from './clear.js';
import {pick} from './device.js';
export const judu=[-3103,-2219.7];
const SAND=0xc9b78f,KERB=0x9d9b93,DARK=0x3d4043,GREY=0x85847f,RED=0x6d4a43,WOOD=0x6b5238,GREEN=0x4c6b35,ROWS=4.6,APART=3.1;
const zone=town.zones.find(([k,p])=>k==='cemetery'&&inside(...judu,p))?.[1];
/** A plot `w` metres wide: a kerb, the sand inside it and what stands at its head. */
function plot(w,head){
 const k=kit(),l=2.3;
 for(const s of [-1,1])k.box(.1,.34,l,KERB,[s*(w-.1)/2,0,0]).box(w,.34,.1,KERB,[0,0,s*(l-.1)/2]);
 k.box(w-.2,.26,l-.2,SAND,[0,0,0]);head(k,-l/2+.3);
 // Low evergreens and a jar for a candle.
 k.box(w*.5,.13,.34,GREEN,[0,.17,.25]).rod(.045,[w*.3,.13,.7],[w*.3,.27,.7],0x9c2f2a,8);
 return k.done();
}
const stone=(color,w,h,x=0)=>(k,z)=>k.box(w+.16,.16,.34,GREY,[x,.19,z]).box(w,h,.15,color,[x,.27+h/2,z]);
const kinds=[
 ['kaps ar akmeni',1.35,stone(DARK,.7,.78)],
 ['kaps ar platu akmeni',2.3,stone(RED,1.25,.7)],
 ['kaps ar diviem akmeņiem',2.3,(k,z)=>{stone(GREY,.56,.72,-.52)(k,z);stone(DARK,.56,.86,.52)(k,z)}],
 ['kaps ar krustu',1.35,(k,z)=>k.box(.09,1.35,.08,WOOD,[0,.7,z]).box(.56,.09,.08,WOOD,[0,1.02,z])]
];
export function juduKapi(scene){
 if(!zone)return ()=>{};
 const all=kinds.map(([name,w,head])=>({w,...instances(scene,{name,near:plot(w,head),reach:pick(55,80,110,150),shadow:pick(0,20,35,50)})}));
 const R=dice(73518),[x0,z0,x1,z1]=aabb(zone),turn=.16,c=Math.cos(turn),s=Math.sin(turn),mx=(x0+x1)/2,mz=(z0+z1)/2,far=Math.hypot(x1-x0,z1-z0)/2;
 for(let v=-far;v<far;v+=ROWS)for(let u=-far;u<far;u+=APART){
  const x=mx+u*c+v*s+(R()-.5)*.5,z=mz-u*s+v*c+(R()-.5)*.6,a=R(),kind=all[a<.42?0:a<.64?1:a<.82?2:3],yaw=turn+(R()-.5)*.07,b=R(),half=kind.w/2,C=Math.cos(yaw),S=Math.sin(yaw);
  const at=(p,q)=>[x+p*C+q*S,z-p*S+q*C],corners=[[-half,-1.15],[half,-1.15],[half,1.15],[-half,1.15]].map(p=>at(...p));
  // Paths and gaps stay open, as nobody ever filled a row from end to end.
  if(b<.24||!corners.every(p=>inside(...p,zone))||![-.75,0,.75].every(q=>free(...at(0,q),half*.9)))continue;
  claim(...at(0,-.7),half,...at(0,.7));
  kind.put({x,z,yaw});registerFences([[...corners,corners[0]]]);
 }
 return (x,z)=>{for(const k of all)k.update(x,z)};
}
