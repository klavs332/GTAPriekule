import {dimensions} from './vehicle-dimensions.js';
import {closest,blocked,wrap} from './town.js';

// Follow the road ahead, giving up at a dead end, a sharp turn or a narrow street.
// Park across one lane and check a clear corridor along the opposite edge.
const street=r=>r.w>=6.5&&r.k!=='raceway'&&r.k!=='airfield';
export function roadblock(player,near,side,kind){
 const {front,half,offsets}=dimensions[kind];
 let {x,z,dir}=player;
 const lead=Math.max(105,player.speed*4);
 for(let d=0;d<lead+55;d+=8){
  const q=closest(x,z,false,street);
  if(!q.s||q.d>(d?3:q.s.r.w/2))return null;
  let heading=q.s.dir;
  if(Math.cos(heading-dir)<0)heading+=Math.PI;
  if(Math.abs(wrap(heading-dir))>.52)return null;
  dir=heading;
  const f=Math.sin(dir),g=-Math.cos(dir);
  x=q.x+8*f;z=q.z+8*g;
  if(Math.hypot(q.x-player.x,q.z-player.z)<lead)continue;
  // The nose points into the road. Keep it within 3.9 m of this edge,
  // leaving the full 2.5 m corridor even on a 6.5 m street.
  const edge=q.s.r.w/2,offset=side*(edge+front-3.9),gap=-side*(edge-1.35);
  const a=q.x-g*offset,b=q.z+f*offset;
  if(near.some(o=>Math.hypot(o.x-a,o.z-b)<14))continue;
  if(offsets.some(s=>blocked(a+g*side*s,b-f*side*s,half+.08)))continue;
  if([-6,-4,-2,0,2,4,6].some(t=>blocked(q.x-g*gap+f*t,q.z+f*gap+g*t,1.25)))continue;
  return {x:a,z:b,dir:dir-side*Math.PI/2,heading:dir,street:q.s.r.name,side};
 }
 return null;
}

// A passing lane needs a little more width than a car. Check the road in
// front of the officer as well as the space he'll need to pull back in.
export function passingLane(player,car,others,side){
 const f=Math.sin(player.dir),g=-Math.cos(player.dir);
 const start=(car.x-player.x)*f+(car.z-player.z)*g;
 for(let d=start;d<Math.max(22,player.speed*1.6);d+=3){
  const x=player.x+d*f-side*g,z=player.z+d*g+side*f,q=closest(x,z,false,street);
  if(!q.s||q.d>q.s.r.w/2-1||Math.abs(Math.cos(q.s.dir-player.dir))<.96||blocked(x,z,1.12))return false;
  if(others.some(o=>o!==car&&Math.hypot(o.x-x,o.z-z)<2.1))return false;
 }
 return true;
}
