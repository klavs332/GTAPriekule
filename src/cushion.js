// What gives way beside the Līgo track. A tyre wall throws the car back a little and lets it slide on.
// An earth bank can be driven halfway up: the slope and the loose soil slow the car, and its crest holds it.
import {near as grid} from './corners.js';
import {walls,atVecpils} from './vecpils.js';
import {edges} from './ligo.js';
import {scrape} from './drift-tracks.js';
import {dimensions} from './vehicle-dimensions.js';
import {H,clamp} from './height.js';
export const TYRES=.22,RUBBER=.8; // shares of the speed into the tyres: what comes back, and what the rubber takes along them
// Metres across a bank from its line, away from the track: where the bumper meets the slope, how far
// up a car gets from the track and from behind, and where the slope behind begins.
const FOOT=-1,UP=.45,CREST=.8,DOWN=1.15,BACK=3.6;
const SINK=.75; // the wheels dig in: share of the height of a bank they really climb
const HILL=3.5,SOIL=2.6; // m/s2 against the car on the slope, and speed lost for each metre of soil
// Along the bank the wheels plough through the same soil: share of the speed lost each second by a car as far up as it
// gets, less lower down. Without it a car could lean on the bank flat out and take a bend quicker than on the track.
const PLOUGH=.5,GRIND=1; // GRIND: share of the speed into the crest that is lost along it
// The island at the Vecpils Joker: at its tips the crest takes the speed into it by so much a second instead of at once, and
// whoever got onto it is shoved back out, never held inside. Metres a second at the most.
const YIELD=4,SHOVE=12;
const CLEAR=1.2,FUNNEL=6; // at both ends of a bank its side runs back to the line of the tyres
const wall=([x,z],[u,v])=>({x,z,dx:u-x,dz:v-z,inv:1/Math.max(1e-6,(u-x)**2+(v-z)**2)});
const strips=edges.concat(walls).map(({line,bank,side,tops,give})=>{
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
 return {bank,side,tops,give,segs,cells,caps,closed,total,box:[Math.min(...xs)-6,Math.min(...zs)-6,Math.max(...xs)+6,Math.max(...zs)+6]};
});
// Every set of strips a place can be near has one object, found from the one without its last strip: so `next` leads from set to set.
const set=strips=>({strips,solid:strips.flatMap(s=>s.bank?s.caps:s.segs),next:new Map()}),none=set([]);
/** What stands near a point: its strips, and `solid`, what a car can hit of them. Nobody may change these lists. */
function around(x,z){
 if((x<1890||x>2250||z< -1465||z> -1160)&&!atVecpils(x,z))return none;
 let at=none;
 for(let i=0;i<strips.length;i++){
  const b=strips[i].box;if(!(x>b[0]&&x<b[2]&&z>b[1]&&z<b[3]))continue;
  if(!at.next.has(i))at.next.set(i,set([...at.strips,strips[i]]));at=at.next.get(i);
 }
 return at;
}

const place=()=>({u:0,nx:0,nz:0,end:0,top:0,give:0}),here=place(),there=place();
/** Place on a bank: metres across it, the direction away from the track, metres to its nearer end, height of its crest. It fills `out`. */
function across(strip,x,z,out){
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
 out.u=u;out.nx=nx;out.nz=nz;out.end=strip.closed?Infinity:Math.min(at,strip.total-at);out.top=strip.tops[near]+(strip.tops[near+1]-strip.tops[near])*share;
 out.give=strip.give?strip.give[near]+(strip.give[near+1]-strip.give[near])*share:0;return out;
}
/** Height of the earth banks above the ground, the shape drawn in ligo-scene.js. */
export function berm(x,z){
 let most=0;
 for(const s of around(x,z).strips){
  const p=s.bank&&across(s,x,z,here);if(!p)continue;
  const {u,top}=p;
  most=Math.max(most,u<-.6?0:u<.35?top*(u+.6)/.95:u<1.4?top-.12*(u-.35)/1.05:u<3.3?(top-.12)*(3.3-u)/1.9:0);
 }
 return most;
}
/** How a car stands on the ground: height, pitch and bank. With a wheel or two on an earth bank it tilts as a whole. */
export function stance(x,z,dir,front=-1.35,rear=1.35){
 const f=Math.sin(dir),g=-Math.cos(dir);let a=0,b=0,c=0,d=0; // front right and left, rear right and left
 // Asked for every car in every frame, and only beside the tracks at Līgo and Vecpils is there a bank. The box around one is larger than a car.
 if(around(x,z).strips.length){const wheel=(a,s)=>SINK*berm(x-f*a-g*s,z-g*a+f*s);a=wheel(front,.75);b=wheel(front,-.75);c=wheel(rear,.75);d=wheel(rear,-.75)}
 const nose=H(x-f*front,z-g*front)+(a+b)/2,tail=H(x-f*rear,z-g*rear)+(c+d)/2;
 // The axles rest on the ground, not the middle of the car: a short bump lifts it half as much.
 return {y:(nose+tail)/2,pitch:Math.atan((nose-tail)/(rear-front)),
  bank:Math.atan((H(x-g*.84,z+f*.84)-H(x+g*.84,z-f*.84))/1.68+(a+c-b-d)/3)};
}
/** Is a tyre wall or an earth bank within `r`? For everything that only asks for free ground. */
export function cushioned(x,z,r){
 return around(x,z).strips.some(({segs})=>segs.some(s=>{
  const t=clamp(((x-s.x)*s.dx+(z-s.z)*s.dz)*s.inv,0,1);
  return (x-s.x-t*s.dx)**2+(z-s.z-t*s.dz)**2<(r+.055)**2;
 }));
}
/**
 * The car, already moved from (px,pz), against the tyres and banks: pushes it out and changes its
 * speed, slip and turn. Returns how hard it hit, 0 for climbing a bank or rubbing along.
 */
export function cushion(c,dt,px,pz){
 const {strips:near,solid}=around(c.x,c.z);if(!near.length)return 0;
 const size=dimensions[c.kind],offsets=size?.offsets??[1.23,0,-1.23];
 let hit=scrape(solid,c,TYRES,RUBBER);
 const f=Math.sin(c.dir),g=-Math.cos(c.dir);
 let climb=0,deep=0;
 for(const s of near)if(s.bank)for(const off of offsets){
  const p=across(s,c.x+f*off,c.z+g*off,here);if(!p)continue;
  // The side it came from tells, so that a fast car cannot step over the crest.
  const was=across(s,px+f*off,pz+g*off,there)||p,behind=!s.give&&was.u>CREST,k=clamp(p.end/FUNNEL,0,1);
  const limit=behind?DOWN+(1-k)*(1.3+CLEAR-DOWN):UP-(1-k)*(UP+CLEAR);
  const way=behind?-1:1,nx=p.nx*way,nz=p.nz*way; // up the slope
  const depth=behind?BACK-p.u:p.u-FOOT,over=(p.u-limit)*way;
  if(depth<=0)continue;
  deep=Math.max(deep,Math.min(1,depth/(UP-FOOT))*(behind?.4:1));
  const a=c.dir+c.slip;let vx=Math.sin(a)*c.speed,vz=-Math.cos(a)*c.speed,into=vx*nx+vz*nz,push=0;
  if(over>0){
   // Most of the island holds like any bank, its tips only little by little.
   const hold=p.give?1-Math.exp(-YIELD*dt/p.give**2):1,move=s.give?Math.min(over*hold,SHOVE*dt):over;
   c.x-=nx*move;c.z-=nz*move;
   if(into>0){push=into*1.12*hold;hit=Math.max(hit,into*hold);const rub=GRIND*into*hold*(1-p.give)*Math.sign(vx*-nz+vz*nx);vx+=nz*rub;vz-=nx*rub}
  }else if(!climb){
   // The end that is highest up feels the slope, once a step.
   climb=1;push=dt*(HILL*Math.min(1,depth*2)*(behind?.5:1)+(into>0?SOIL*into*(behind?.4:1):0));
  }
  if(!push)continue;
  vx-=nx*push;vz-=nz*push;
  const u=vx*f+vz*g,w=-vx*g+vz*f,total=Math.hypot(u,w),sign=u<0?-1:1;
  c.speed=sign*total;c.slip=total>.04?Math.atan(w/(Math.abs(u)<1e-4?sign*1e-4:u)):0;
  c.turn=clamp((c.turn||0)-off*(f*nz-g*nx)*push*.22*(1-.6*p.give),-1.8,1.8);
 }
 if(deep)c.speed*=Math.exp(-PLOUGH*deep*dt);
 return hit>1.2?hit:0;
}
