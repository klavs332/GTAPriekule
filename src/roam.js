import {blocked,wrap} from './town.js';
import {streets} from './routes.js';
// A way through the streets that nobody has planned: straight on or round a corner, as it comes, and never
// into a dead end. For an opponent who leads without a course, see leader.js.
const STEP=2,FAR=800,ROUND=14; // metres between points, how far from its start the way strays, and how often the corners are rounded
let made;
/** Every stretch {a,b,half,dir,on} that leads to another one without turning round; `on` are those. */
function net(){
 if(made)return made;
 let all=streets.flatMap(a=>a.to.map(([b,,w])=>({a,b,half:w/2,dir:Math.atan2(b.p[0]-a.p[0],a.p[1]-b.p[1]),on:[]})));
 for(let before=0;before!==all.length;){
  before=all.length;const from=new Map();for(const r of all)from.has(r.a)?from.get(r.a).push(r):from.set(r.a,[r]);
  for(const r of all)r.on=(from.get(r.b)||[]).filter(q=>q.b!==r.a);
  all=all.filter(r=>r.on.length);
 }
 return made=all;
}
/** The stretch nearest to somebody who looks this way, and the point on it: {arc,x,z,dir,away}. */
export function onStreet(x,z,dir){
 let best=null,least=Infinity;
 for(const arc of net()){
  const [ax,az]=arc.a.p,u=arc.b.p[0]-ax,v=arc.b.p[1]-az,t=Math.max(0,Math.min(1,((x-ax)*u+(z-az)*v)/(u*u+v*v||1))),px=ax+u*t,pz=az+v*t,away=Math.hypot(x-px,z-pz);
  // Rather a street a little further off than the wrong way along this one.
  const cost=away+(1-Math.cos(wrap(arc.dir-dir)))*15;if(cost<least){least=cost;best={arc,x:px,z:pz,dir:arc.dir,away}}
 }
 return best;
}
/** `points` [x,z] every two metres, from the street beside the car on. grow() adds so many metres. Without `random` it goes straight on.
 * `wise(turn,metres)`: how much he likes to turn by so many radians, so far from here. */
export function roam(x,z,dir,random=Math.random,wise=()=>1){
 const start=onStreet(x,z,dir),raw=[[start.x,start.z]],seen=new Map(),points=[];let arc=start.arc,left=STEP,[px,pz]=raw[0];
 /** Where he turns at the end of a stretch: mostly on, seldom sharply back, rather somewhere new and not out of town. */
 const turn=()=>{
  if(!random){const off=q=>Math.abs(wrap(q.dir-arc.dir));arc=arc.on.reduce((a,b)=>off(b)<off(a)?b:a);return}
  const worth=arc.on.map(q=>{const a=Math.abs(wrap(q.dir-arc.dir)),d=Math.hypot(q.b.p[0]-start.x,q.b.p[1]-start.z);
   return Math.max(1e-6,(a>2.1?.01:a<.35?1:.8)*Math.min(1,(q.half/3)**2)/(1+4*(seen.get(q)||0))*(d>FAR&&d>Math.hypot(q.a.p[0]-start.x,q.a.p[1]-start.z)?.02:1)*wise(a,raw.length*STEP))});
  let r=random()*worth.reduce((a,b)=>a+b,0),k=0;while(k<worth.length-1&&(r-=worth[k])>0)k++;
  arc=arc.on[k];seen.set(arc,(seen.get(arc)||0)+1);
 };
 const w={points,grow(metres){
  for(const end=raw.length+metres/STEP;raw.length<end;){
   const [bx,bz]=arc.b.p,d=Math.hypot(bx-px,bz-pz);let t=left;
   for(;t<=d;t+=STEP)raw.push([px+(bx-px)*t/d,pz+(bz-pz)*t/d]);
   left=t-d;px=bx;pz=bz;turn();
  }
  let p=raw;
  for(let i=0;i<ROUND;i++)p=p.map((q,i)=>i&&i<p.length-1?[(p[i-1][0]+2*q[0]+p[i+1][0])/4,(p[i-1][1]+2*q[1]+p[i+1][1])/4]:q);
  // Something stands on the inside of the corner: there he keeps to the middle of the road.
  points.length=0;points.push(...p.map((q,i)=>blocked(q[0],q[1],1.3)?raw[i]:q));return w;
 }};
 return w;
}
