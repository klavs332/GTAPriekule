// The three drift tracks on the old airfield: walls of concrete barriers and the way between them.
// They stand only while a boss waits for the points, see drift.js. No drawing here, that is in drift-walls.js.
// Drawn in metres along the runway and across it, like airfield.js.
import {runwayPoint} from './airfield.js';
import {dimensions} from './vehicle-dimensions.js';
import {clamp} from './height.js';

export const THICK=.3; // half the width of a barrier
const PI=Math.PI,at=(d,t,r,a)=>[d+r*Math.cos(a),t+r*Math.sin(a)];
/** Points on a circle from angle `a` to `b`. */
const arc=(d,t,r,a,b)=>{const n=Math.max(3,Math.ceil(Math.abs(b-a)*r/2.4));return Array.from({length:n+1},(_,i)=>at(d,t,r,a+(b-a)*i/n))};
/** Points along the runway from `a` to `b`, `f` tells how far across. */
const along=(a,b,f,step=3)=>{const n=Math.max(1,Math.round(Math.abs(b-a)/step));return Array.from({length:n+1},(_,i)=>{const d=a+(b-a)*i/n;return [d,f(d)]})};
const loop=p=>[...p,p[0]],post=(d,t,r)=>arc(d,t,r,0,2*PI);

function snake(){
 // Two winding lanes with a wall between them, and a turning place at either end.
 const wave=d=>3.3*Math.sin((d-60)*PI/30),bulb=1.76;
 return {id:'cuska',name:'Skrejceļa čūska',
  walls:[along(62,240,wave),loop([...along(64,236,d=>wave(d)-11),...arc(243,0,14.2,-bulb,bulb),...along(236,64,d=>wave(d)+11),...arc(57,0,14.2,PI-bulb,PI+bulb)])],
  way:[...along(70,232,d=>wave(d)-5.5,5),...arc(243,0,7.6,-1.6,1.6),...along(232,68,d=>wave(d)+5.5,5),...arc(57,0,7.6,PI-1.6,PI+1.6)]};
}
function eight(){
 // Round two posts on the apron, crossing between them where the walls come close.
 const a=138,b=185,t=85.5,r=9,beta=Math.acos(r/((b-a)/2)),dip=d=>15-6*(.5-.5*Math.cos((d-a)/(b-a)*2*PI));
 return {id:'astotnieks',name:'Laukuma astotnieks',
  walls:[post(a,t,3),post(b,t,3),loop([...along(a+3,b-3,d=>t-dip(d)),...arc(b,t,15,-PI/2,PI/2),...along(b-3,a+3,d=>t+dip(d)),...arc(a,t,15,PI/2,PI*1.5)])],
  way:[...arc(a,t,r,beta,2*PI-beta),...arc(b,t,r,PI-beta,beta-PI)]};
}
function both(){
 // From the runway up the narrow taxiway, round the apron and down again.
 const wave=d=>2.5*Math.sin((d-164)*PI/29);
 return {id:'abi',name:'Abi laukumi',
  walls:[along(164,222,wave),along(140,186,()=>85.5),loop([
   [158.4,57.5],[158.4,40],[158.4,21.5],[160.6,17],[165.5,14.2],...along(170,228,()=>14.2),...arc(228,0,14.2,PI/2,-PI/2),...along(225,155,()=>-14.2),...arc(152,0,14.2,-PI/2,-PI-.28*PI),
   [149.7,18.6],[151.6,22.4],[151.6,40],[151.6,62.6],[149.6,66.8],[145,70.5],...arc(138,85.5,15,-PI/2,-PI*1.5),...along(141,185,()=>100.5),...arc(188,85.5,15,PI/2,-PI/2),[180,70.4],[171.4,70.4],[163.5,66.5]])],
  way:[...along(172,220,d=>wave(d)-7.2,6),...arc(226,0,7.3,-1.5,1.5),...along(220,172,d=>wave(d)+7.2,6),[164,8.6],[157.5,13.5],[155,22],[155,40],[155,58],[156.6,67],[162,74.5],[171,77.7],...along(177,185,()=>78),
   ...arc(188,85.5,7.5,-1.5,1.5),...along(183,143,()=>93,8),...arc(138,85.5,7.5,1.7,PI*2-1.5),[146,76.6],[152.5,70],[155,60],[155,40],[155,21],[155.6,9],[158.6,-.5],[164.5,-6]]};
}
/** A closed curve along the points, about a metre between its own and without kinks. */
function smooth(list){
 const n=list.length,marks=[0];for(let i=1;i<=n;i++)marks.push(marks[i-1]+Math.hypot(list[i%n][0]-list[i-1][0],list[i%n][1]-list[i-1][1]));
 const m=Math.round(marks[n]);let k=1,out=Array.from({length:m},(_,i)=>{const far=marks[n]*i/m;while(marks[k]<far)k++;const t=(far-marks[k-1])/(marks[k]-marks[k-1]),a=list[k-1],b=list[k%n];return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]});
 for(let pass=0;pass<3;pass++)out=out.map((_,i)=>{const sum=[0,0];for(let o=-2;o<=2;o++){const q=out[(i+o+m)%m];sum[0]+=q[0]/5;sum[1]+=q[1]/5}return sum});
 return out;
}
function build({id,name,walls,way}){
 const world=p=>runwayPoint(...p),p=smooth(way).map(world),n=p.length,marks=[0],pieces=[];
 for(let i=1;i<=n;i++)marks.push(marks[i-1]+Math.hypot(p[i%n][0]-p[i-1][0],p[i%n][1]-p[i-1][1]));
 for(const w of walls)for(let i=1;i<w.length;i++){
  const [a,b]=[world(w[i-1]),world(w[i])],length=Math.hypot(b[0]-a[0],b[1]-a[1]);if(length<.05)continue;
  // Barriers are three metres long at most.
  const m=Math.ceil(length/3.01),dx=(b[0]-a[0])/m,dz=(b[1]-a[1])/m;
  for(let k=0;k<m;k++)pieces.push({x:a[0]+dx*k,z:a[1]+dz*k,dx,dz,inv:1/(dx*dx+dz*dz)});
 }
 const heading=i=>{const a=p[(i+n-1)%n],b=p[(i+1)%n];return Math.atan2(b[0]-a[0],a[1]-b[1])};
 return {id,name,length:marks[n],track:p,marks,walls:pieces,heading,p:[...p,p[0]],closed:true,
  grid(){const [x,z]=p[0];return [{x,z,dir:heading(0)}]},
  /** The arrows on the road need a little more than a lap, see guide.js. */
  path:Array.from({length:n+Math.min(n,90)},(_,i)=>[...p[i%n],marks[i%n]+(i>=n?marks[n]:0)])};
}
const made={},plans={eduards2:snake,dubults2:eight,klavs2:both};
/** The track of a contest. */
export const trackOf=id=>made[id]??=build((plans[id]||snake)());

/** Metres from a point to the face of the nearest wall. */
export function gapAt(walls,x,z){
 let best=Infinity;
 for(const s of walls){const t=clamp(((x-s.x)*s.dx+(z-s.z)*s.dz)*s.inv,0,1);best=Math.min(best,(x-s.x-t*s.dx)**2+(z-s.z-t*s.dz)**2)}
 return Math.sqrt(best)-THICK;
}
const body=kind=>dimensions[kind]||{front:2.12,rear:2.12,half:.89,offsets:[1.23,0,-1.23]};
/** Metres between the car and the nearest wall, measured from its corners and doors. */
export function clearance(walls,c){
 const {front,rear,half}=body(c.kind),f=Math.sin(c.dir),g=-Math.cos(c.dir);let best=Infinity;
 for(const u of [front,0,-rear])for(const v of [-half,half])best=Math.min(best,gapAt(walls,c.x+f*u-g*v,c.z+g*u+f*v));
 return Math.max(0,best);
}
/**
 * The car against the walls. It is pushed out and slides on along them instead of stopping dead.
 * Returns how fast it went into them.
 */
export function scrape(walls,c){
 const {half,offsets}=body(c.kind),reach=half+THICK;let hit=0;
 for(const off of offsets){
  const f=Math.sin(c.dir),g=-Math.cos(c.dir),x=c.x+f*off,z=c.z+g*off;let near=null,least=reach*reach;
  for(const s of walls){const t=clamp(((x-s.x)*s.dx+(z-s.z)*s.dz)*s.inv,0,1),u=x-s.x-t*s.dx,v=z-s.z-t*s.dz,d=u*u+v*v;if(d<least){least=d;near=[u,v]}}
  if(!near)continue;
  const d=Math.sqrt(least)||1e-3,nx=near[0]/d,nz=near[1]/d;
  c.x+=nx*(reach-d);c.z+=nz*(reach-d);
  const way=c.dir+c.slip;let vx=Math.sin(way)*c.speed,vz=-Math.cos(way)*c.speed;const into=-(vx*nx+vz*nz);
  if(into<=0)continue;
  // A little bounce, and the concrete rubs off some of the speed along it.
  const slide=vx*-nz+vz*nx,rub=Math.sign(slide)*Math.min(Math.abs(slide),.25*into);
  vx+=1.2*into*nx+rub*nz;vz+=1.2*into*nz-rub*nx;
  const u=vx*f+vz*g,w=-vx*g+vz*f,total=Math.hypot(u,w),sign=u<0?-1:1;
  c.speed=sign*total;c.slip=total>.04?Math.atan(w/(Math.abs(u)<1e-4?sign*1e-4:u)):0;
  c.turn=clamp((c.turn||0)+off*(f*nz-g*nx)*into*.22,-1.8,1.8);
  hit=Math.max(hit,into);
 }
 return hit;
}
