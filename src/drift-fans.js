// Who watches a drift contest, and where: small groups behind the walls, where no car gets to. No drawing here, that is in drift-crowd.js.
import {blocked,onAirfield,surface} from './town.js';
import {THICK,gapAt} from './drift-tracks.js';

const WIDE=7,REACH=34; // metres: half a group along the way, and how far aside it may be
const dice=seed=>()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
/** How far along the line from (x,z) in the direction (u,v) it meets the piece of wall `w`, or Infinity. */
function meets(w,x,z,u,v){
 const q=u*w.dz-v*w.dx;if(Math.abs(q)<1e-9)return Infinity;
 const a=w.x-x,b=w.z-z,far=(a*w.dz-b*w.dx)/q,part=(a*v-b*u)/q;return far>0&&part>=0&&part<=1?far:Infinity;
}
/** Whether nothing but a wall lies between somebody at (x,z) and every bit of the way around. */
const behind=(near,walls,x,z)=>near.every(([a,b])=>{const d=Math.hypot(a-x,b-z);return d>5&&(d>16||walls.some(w=>meets(w,x,z,(a-x)/d,(b-z)/d)<d))});
const made=new Map();
/** [{x,z,dir,kind}] of a track from drift-tracks.js: `dir` as a turn about the vertical axis, looking at the way, `kind` a number from 0 to 7. */
export function fansOf(track){
 if(made.has(track.id))return made.get(track.id);
 const {track:way,walls,marks}=track,random=dice(811),out=[],n=way.length,every=Math.min(38,track.length/14);let next=every/2,side=1; // metres of the way between two groups
 for(let i=0;i<n;i++){
  if(marks[i]<next)continue;
  const near=walls.filter(w=>Math.hypot(w.x-way[i][0],w.z-way[i][1])<REACH+WIDE+4),h=track.heading(i),f=[Math.sin(h),-Math.cos(h)];
  let came=0;
  // One side after the other, and where there is no room the opposite one.
  for(const s of [side,-side]){
   const u=-f[1]*s,v=f[0]*s,many=5+Math.floor(random()*5);
   for(let k=0;k<many;k++){
    const along=(k-(many-1)/2)*WIDE*2/many+(random()-.5)*.6,X=way[i][0]+f[0]*along,Z=way[i][1]+f[1]*along,back=random()**1.6*1.9,turn=(random()-.5)*.6,kind=Math.floor(random()*8);
    const walls_=near.map(w=>meets(w,X,Z,u,v)).filter(d=>d<REACH);if(!walls_.length)continue;
    // The first place on the grass behind the outermost wall.
    for(let d=Math.max(...walls_)+THICK+1+back;d<REACH+4;d+=.5){
     const x=X+u*d,z=Z+v*d;
     if(onAirfield(x,z)||surface({x,z}).type===0||blocked(x,z,.6)||gapAt(near,x,z)<1||out.some(o=>Math.hypot(o.x-x,o.z-z)<.7))continue;
     const close=way.filter(([a,b])=>Math.hypot(a-x,b-z)<REACH);
     if(!behind(close,near,x,z))continue;
     out.push({x,z,dir:Math.atan2(-u,-v)+turn,kind});came++;break;
    }
   }
   if(came)break;
  }
  side=-side;next=marks[i]+every;
 }
 made.set(track.id,out);return out;
}
