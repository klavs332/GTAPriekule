// What gives way beside the Līgo track. A tyre wall throws the car back a little and lets it slide on.
// An earth bank can be driven halfway up: the slope and the loose soil slow the car, and its crest holds it.
import {near as grid} from './corners.js';
import {walls,atVecpils} from './vecpils.js';
import {edges} from './ligo.js';
import {scrape} from './drift-tracks.js';
import {dimensions} from './vehicle-dimensions.js';
import {H,clamp} from './height.js';
const TYRES=.22,RUBBER=.45; // shares of the speed into the tyres: what comes back, and what the rubber takes along them
// Metres across a bank from its line, away from the track: where the bumper meets the slope, how far
// up a car gets from the track and from behind, and where the slope behind begins.
const FOOT=-1,UP=.45,CREST=.8,DOWN=1.15,BACK=3.6;
const SINK=.75; // the wheels dig in: share of the height of a bank they really climb
const HILL=3.5,SOIL=2.6; // m/s2 against the car on the slope, and speed lost for each metre of soil
const CLEAR=1.2,FUNNEL=6; // at both ends of a bank its side runs back to the line of the tyres
const wall=([x,z],[u,v])=>({x,z,dx:u-x,dz:v-z,inv:1/Math.max(1e-6,(u-x)**2+(v-z)**2)});
const strips=edges.concat(walls).map(({line,bank,side,tops})=>{
 const segs=line.slice(1).map((b,i)=>wall(line[i],b));let total=0;
 for(const s of segs){s.at=total;s.len=Math.hypot(s.dx,s.dz);total+=s.len}
 // A closed bank has no end stops or narrowing at the seam.
 const closed=line[0]===line.at(-1);
 const caps=!bank||closed?[]:[[line[0],segs[0]],[line.at(-1),segs.at(-1)]].map(([[x,z],s])=>{
  const nx=-s.dz/s.len*side,nz=s.dx/s.len*side;return wall([x,z],[x+nx*1.3,z+nz*1.3]);
 });
 const xs=line.map(p=>p[0]),zs=line.map(p=>p[1]);
 // A continuous bank can wrap around most of the circuit. Only query
 // nearby segments, without introducing false ends along the slope.
 const cells=bank&&segs.length>48?grid(12):null;
 if(cells)segs.forEach((s,i)=>cells.add(line[i],line[i+1],BACK,i));
 return {bank,side,tops,segs,cells,caps,closed,total,box:[Math.min(...xs)-6,Math.min(...zs)-6,Math.max(...xs)+6,Math.max(...zs)+6]};
});
const around=(x,z)=>(x<1890||x>2250||z< -1465||z> -1160)&&!atVecpils(x,z)?[]:strips.filter(({box:b})=>x>b[0]&&x<b[2]&&z>b[1]&&z<b[3]);

/** Place on a bank: metres across it, the direction away from the track, metres to its nearer end, height of its crest. */
function across(strip,x,z){
 const {segs,side,cells}=strip,ids=cells?.at(x,z);let near=-1,least=BACK*BACK,share=0;
 // Called for every wheel in every step of the physics, so nothing is allocated on the way.
 for(let j=0,n=ids?ids.length:segs.length;j<n;j++){
  const i=ids?ids[j]:j,s=segs[i],raw=((x-s.x)*s.dx+(z-s.z)*s.dz)*s.inv;
  if(!strip.closed&&(raw<0&&!i||raw>1&&i===segs.length-1))continue; // past the end
  const t=clamp(raw,0,1),a=x-s.x-t*s.dx,b=z-s.z-t*s.dz,d=a*a+b*b;
  if(d<least){least=d;near=i;share=t}
 }
 if(near<0)return null;
 const s=segs[near],a=x-s.x-share*s.dx,b=z-s.z-share*s.dz,at=s.at+share*s.len;
 let nx=-s.dz/s.len*side,nz=s.dx/s.len*side;
 const u=Math.sign(a*nx+b*nz)*Math.sqrt(least);
 if(Math.abs(u)>.05){nx=a/u;nz=b/u}
 return {u,nx,nz,end:strip.closed?Infinity:Math.min(at,strip.total-at),top:strip.tops[near]+(strip.tops[near+1]-strip.tops[near])*share};
}
/** Height of the earth banks above the ground, the shape drawn in ligo-scene.js. */
export function berm(x,z){
 let most=0;
 for(const s of around(x,z)){
  const p=s.bank&&across(s,x,z);if(!p)continue;
  const {u,top}=p;
  most=Math.max(most,u<-.6?0:u<.35?top*(u+.6)/.95:u<1.4?top-.12*(u-.35)/1.05:u<3.3?(top-.12)*(3.3-u)/1.9:0);
 }
 return most;
}
/** How a car stands on the ground: height, pitch and bank. With a wheel or two on an earth bank it tilts as a whole. */
export function stance(x,z,dir,front=-1.35,rear=1.35){
 const f=Math.sin(dir),g=-Math.cos(dir),wheel=(a,s)=>SINK*berm(x-f*a-g*s,z-g*a+f*s);
 const [a,b,c,d]=[wheel(front,.75),wheel(front,-.75),wheel(rear,.75),wheel(rear,-.75)]; // front right and left, rear right and left
 const nose=H(x-f*front,z-g*front)+(a+b)/2,tail=H(x-f*rear,z-g*rear)+(c+d)/2;
 // The axles rest on the ground, not the middle of the car: a short bump lifts it half as much.
 return {y:(nose+tail)/2,pitch:Math.atan((nose-tail)/(rear-front)),
  bank:Math.atan((H(x-g*.84,z+f*.84)-H(x+g*.84,z-f*.84))/1.68+(a+c-b-d)/3)};
}
/** Is a tyre wall or an earth bank within `r`? For everything that only asks for free ground. */
export function cushioned(x,z,r){
 return around(x,z).some(({segs})=>segs.some(s=>{
  const t=clamp(((x-s.x)*s.dx+(z-s.z)*s.dz)*s.inv,0,1);
  return (x-s.x-t*s.dx)**2+(z-s.z-t*s.dz)**2<(r+.055)**2;
 }));
}
/**
 * The car, already moved from (px,pz), against the tyres and banks: pushes it out and changes its
 * speed, slip and turn. Returns how hard it hit, 0 for climbing a bank or rubbing along.
 */
export function cushion(c,dt,px,pz){
 const near=around(c.x,c.z);if(!near.length)return 0;
 const size=dimensions[c.kind],offsets=size?.offsets??[1.23,0,-1.23];
 let hit=scrape(near.flatMap(s=>s.bank?s.caps:s.segs),c,TYRES,RUBBER);
 const f=Math.sin(c.dir),g=-Math.cos(c.dir);
 let climb=0;
 for(const s of near)if(s.bank)for(const off of offsets){
  const p=across(s,c.x+f*off,c.z+g*off);if(!p)continue;
  // The side it came from tells, so that a fast car cannot step over the crest.
  const was=across(s,px+f*off,pz+g*off)||p,behind=was.u>CREST,k=clamp(p.end/FUNNEL,0,1);
  const limit=behind?DOWN+(1-k)*(1.3+CLEAR-DOWN):UP-(1-k)*(UP+CLEAR);
  const way=behind?-1:1,nx=p.nx*way,nz=p.nz*way; // up the slope
  const depth=behind?BACK-p.u:p.u-FOOT,over=(p.u-limit)*way;
  if(depth<=0)continue;
  const a=c.dir+c.slip;let vx=Math.sin(a)*c.speed,vz=-Math.cos(a)*c.speed,into=vx*nx+vz*nz,push=0;
  if(over>0){
   c.x-=nx*over;c.z-=nz*over;
   if(into>0){push=into*1.12;hit=Math.max(hit,into);const rub=.15*into*Math.sign(vx*-nz+vz*nx);vx+=nz*rub;vz-=nx*rub}
  }else if(!climb){
   // The end that is highest up feels the slope, once a step.
   climb=1;push=dt*(HILL*Math.min(1,depth*2)*(behind?.5:1)+(into>0?SOIL*into*(behind?.4:1):0));
  }
  if(!push)continue;
  vx-=nx*push;vz-=nz*push;
  const u=vx*f+vz*g,w=-vx*g+vz*f,total=Math.hypot(u,w),sign=u<0?-1:1;
  c.speed=sign*total;c.slip=total>.04?Math.atan(w/(Math.abs(u)<1e-4?sign*1e-4:u)):0;
  c.turn=clamp((c.turn||0)-off*(f*nz-g*nx)*push*.22,-1.8,1.8);
 }
 return hit>1.2?hit:0;
}
