// Where the morning fog lies thickest: over ponds, meadows and fields. In the streets it is thinner.
import {town,inside} from './town.js';
const DAMP={water:110,grassland:45,farmland:45,grass:20}; // metres that the fog spreads beyond the edge
let places=null;
const away=([a,b,c,d],x,z)=>Math.hypot(Math.max(a-x,0,x-c),Math.max(b-z,0,z-d));
function edge(p,x,z){
 let best=1e9;
 for(let i=0,j=p.length-1;i<p.length;j=i++){
  const [a,b]=p[j],dx=p[i][0]-a,dz=p[i][1]-b,t=Math.min(1,Math.max(0,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1)));
  best=Math.min(best,Math.hypot(a+dx*t-x,b+dz*t-z));
 }
 return best;
}
/** 0 in the middle of the town .. 1 at a pond or on a meadow. */
export function damp(x,z){
 places??=town.zones.filter(([k])=>DAMP[k]).map(([k,p])=>({p,reach:DAMP[k],box:[Math.min(...p.map(a=>a[0])),Math.min(...p.map(a=>a[1])),Math.max(...p.map(a=>a[0])),Math.max(...p.map(a=>a[1]))]}));
 let most=0;
 for(const {p,reach,box} of places){
  if(most===1)break;
  if(away(box,x,z)>=reach)continue;
  most=Math.max(most,inside(x,z,p)?1:1-edge(p,x,z)/reach);
 }
 return most;
}
let at=null,goal=0,value=0;
/** The same for the camera, without jumps while it drives. Looks again after some metres only. */
export function dampAhead(x,z){
 const gone=at?Math.hypot(x-at[0],z-at[1]):1e9;
 if(gone>8){at=[x,z];goal=damp(x,z);if(gone>150)value=goal}
 return value+=(goal-value)*.012;
}
