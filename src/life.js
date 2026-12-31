// Passing cars and neighbours on the pavements. Only rules here, no drawing (life-models.js) and nothing for the other
// parts of the game: these cars are no opponents, no friends and nothing the police or the radar know.
//
// Nothing of it exists while anything is being raced, timed or played together: see `quiet` in step().
import {onLand} from './extent.js';
import {town,closest,blocked,wrap,onAirfield} from './town.js';
import {clamp} from './height.js';
import {bump} from './rivals.js';
import {world,setWorld} from './contact.js';
import {lotAt} from './places.js';
import {cornerAt} from './corners.js';
import {walks,visualRoads} from './sidewalks.js';
import {crossings} from './road-markings.js';
import {dimensions} from './vehicle-dimensions.js';
import {winter} from './season.js';
import {pick} from './device.js';

export const MOST=2,CAR_SEEN=380,WALK_SEEN=170; // cars at once, metres from which each is drawn
const LOOK=.2,FRONT=2.15,WHEELS=1.28; // seconds between two decisions; metres from the middle to the bumper and to an axle
export const WALKERS=pick(2,3,5,6);
const BUDGET=1,FRAME=8; // milliseconds of searching per frame, and the least time from one frame to the next
const GAPS={car:[35,76],walk:[12,26],again:[14,30]}; // seconds between arrivals in daylight

/** Does all of a job at once. The long searches are generators, so that step() can spread them over many frames. */
export function drain(job){let r;do r=job.next();while(!r.done);return r.value}

// --- the streets as a graph ----------------------------------------------
// Paved public streets only: no yards, no lots, no gravel, neither the race track nor the airfield.
const street=r=>r.w>=4.7&&!r.dirt&&['primary','secondary','unclassified','residential'].includes(r.k);
/** A house corner reaches into the lane, as in the narrowest part of Uguns iela. */
function tight([a,b],[c,d],r,len){
 const o=lane(r)/len,n=Math.ceil(len/2);
 for(let i=0;i<=n;i++)for(const s of [-o,o])if(blocked(a+(c-a)*i/n-(d-b)*s,b+(d-b)*i/n+(c-a)*s,1,true,false))return true;
 return false;
}
const strip=([a,b],[c,d],len)=>{const n=Math.ceil(len/6);for(let i=0;i<=n;i++){const x=a+(c-a)*i/n,z=b+(d-b)*i/n;if([0,1,2,3].some(k=>onAirfield(x+12*Math.sin(k*1.5708),z+12*Math.cos(k*1.5708))))return true}return false};
const follows=(a,b)=>b.b!==a.a&&Math.abs(wrap(b.dir-a.dir))<1.8; // no turn tighter than this
let nodes,deliveries;
// Baznīcas ends at gravel. Save both directions before pruning dead ends.
function delivery(a,b){
 if(!a||!b)return [];
 const queue=[a],via=new Map([[a,null]]);
 for(let i=0;i<queue.length&&!via.has(b);i++){
  const n=queue[i],before=via.get(n);
  for(const e of n.out){
   if(via.has(e.b)||before&&!follows(before,e))continue;
   if(e.r.k!=='primary'&&e.r.name!=='Baznīcas iela')continue;
   via.set(e.b,e);queue.push(e.b);
  }
 }
 const way=[];
 for(let e=via.get(b);e;e=via.get(e.a))way.push(e);
 return way.reverse();
}
function graph(){
 if(nodes)return nodes;
 const all=new Map(),at=p=>{const k=Math.round(p[0]*10)+','+Math.round(p[1]*10);if(!all.has(k))all.set(k,{p,out:[],in:[]});return all.get(k)};
 for(const r of town.roads)if(street(r))for(let i=1;i<r.p.length;i++){
  const a=at(r.p[i-1]),b=at(r.p[i]),len=Math.hypot(b.p[0]-a.p[0],b.p[1]-a.p[1]);if(a===b||len<.01)continue;
  // One mapped road runs right across the runway.
  if(r.w<6&&tight(a.p,b.p,r,len)||strip(a.p,b.p,len))continue;
  const join=(a,b)=>{const e={a,b,r,len,dir:Math.atan2(b.p[0]-a.p[0],a.p[1]-b.p[1])};a.out.push(e);b.in.push(e)};
  join(a,b);if(!r.one)join(b,a);
 }
 // Nobody can turn round in a dead end, so only the roads that leave the map may end.
 const leaves=n=>!onLand(...n.p,70);
 const around=n=>new Set([...n.out.map(e=>e.b),...n.in.map(e=>e.a)]);
 let list=[...all.values()];
 const east=list.find(n=>n.p[0]===477.88&&n.p[1]===-229.73);
 const south=list.find(n=>n.p[0]===506.01&&n.p[1]===984.02);
 deliveries=[delivery(east,south),delivery(south,east)].filter(w=>w.length);
 for(const n of list)n.arms=around(n).size;
 for(let cut=true;cut;){
  cut=false;
  for(const n of list)if(!n.gone&&around(n).size<2&&!leaves(n)){
   n.gone=cut=true;
   for(const e of n.out)e.b.in=e.b.in.filter(o=>o!==e);
   for(const e of n.in)e.a.out=e.a.out.filter(o=>o!==e);
  }
  list=list.filter(n=>!n.gone);
 }
 for(const n of list)n.arms=around(n).size;
 // Nor may a street lead only into a hairpin.
 for(let cut=true;cut;){
  cut=false;
  for(const n of list)for(const e of n.out)if(!leaves(e.b)&&!e.b.out.some(o=>follows(e,o))){cut=true;n.out=n.out.filter(o=>o!==e);e.b.in=e.b.in.filter(o=>o!==e)}
 }
 return nodes=list;
}
/** Goes on from `edge` for so many metres, mostly straight ahead and along the bigger streets. */
function walkOn(edge,metres,random,back=false){
 const way=[];
 while(metres>0){
  const next=(back?edge.a.in.filter(e=>follows(e,edge)):edge.b.out.filter(e=>follows(edge,e))).map(e=>[e,Math.abs(wrap(e.dir-edge.dir))]);
  if(!next.length)break;
  const weight=([e,turn])=>(turn<.5?3:1)*(e.r.k==='residential'?1:2.2);
  let pick=random()*next.reduce((s,n)=>s+weight(n),0),i=0;
  while(i<next.length-1&&(pick-=weight(next[i]))>0)i++;
  edge=next[i][0];way.push(edge);metres-=edge.len;
 }
 return back?way.reverse():way;
}

// --- the line a car follows ------------------------------------------------
/** How far right of the middle one drives. */
export const lane=r=>r.one?0:Math.max(0,Math.min(r.w*.23,r.w/2-1.2));
/** A point every metre in the right-hand lane: {x,z,dir,w,limit,node}. */
export const line=(edges,cruise)=>drain(lining(edges,cruise));
function*lining(edges,cruise=12){
 const mid=[];let left=0;
 for(const e of edges){
  const [a,b]=e.a.p,[c,d]=e.b.p,o=lane(e.r);let t=left;
  for(;t<e.len;t++)mid.push({x:a+(c-a)*t/e.len,z:b+(d-b)*t/e.len,o,w:e.r.w,node:t<1&&e.a.arms>2,e});
  left=t-e.len;yield;
 }
 // Three passes of a moving average round the corners like a driver does.
 const m=mid.length,[X,Z,O]=['x','z','o'].map(k=>Float64Array.from(mid,p=>p[k])),v=new Float64Array(m);
 for(const row of [X,Z,O])for(let pass=0;pass<3;pass++){
  v.set(row);
  for(let i=1;i<m-1;i++){const n=Math.min(4,i,m-1-i);let s=0;for(let j=i-n;j<=i+n;j++)s+=v[j];row[i]=s/(2*n+1);if(i%256===0)yield}
 }
 yield;
 for(let i=0;i<m;i++){
  const a=Math.max(0,i-1),b=Math.min(m-1,i+1),u=X[b]-X[a],w=Z[b]-Z[a],d=Math.sqrt(u*u+w*w)||1,p=mid[i];
  p.x=X[i]-w/d*O[i];p.z=Z[i]+u/d*O[i];p.o=O[i];if(i%256===255)yield;
 }
 const out=[];let rest=0;
 for(let i=1;i<m;i++){
  const a=mid[i-1],b=mid[i],u=b.x-a.x,w=b.z-a.z,d=Math.sqrt(u*u+w*w);let t=rest;
  for(;t<d;t++)out.push({x:a.x+u*t/d,z:a.z+w*t/d,w:a.w,o:a.o,e:a.e,node:false,dir:0,bend:0,limit:0});
  if(a.node&&out.length)out[out.length-1].node=true;
  rest=t-d;if(i%128===0)yield;
 }
 const n=out.length;
 for(let i=0;i<n;i++){const a=out[Math.max(0,i-1)],b=out[Math.min(n-1,i+1)];out[i].dir=Math.atan2(b.x-a.x,a.z-b.z);if(i%256===255)yield}
 for(let i=0;i<n;i++){
  const p=out[i],a=out[Math.max(0,i-3)],b=out[Math.min(n-1,i+3)];
  p.bend=Math.abs(wrap(b.dir-a.dir))/6;p.limit=Math.min(cruise,Math.sqrt(1.9/Math.max(p.bend,.002)));if(i%256===255)yield;
 }
 // Slower across every junction; from a side street into a bigger one almost to a stop.
 for(let i=0;i<n;i++)if(out[i].node){
  const wide=Math.max(...[...out[i].e.a.out,...out[i].e.a.in].map(e=>e.r.w)),from=out[Math.max(0,i-15)].w;
  for(let k=Math.max(0,i-7);k<Math.min(n,i+4);k++)out[k].limit=Math.min(out[k].limit,wide>from+1&&k<i?3.6:9.2);
 }
 for(let i=n-2;i>=0;i--)out[i].limit=Math.min(out[i].limit,Math.sqrt(out[i+1].limit**2+3.2));
 return out;
}

// --- pavements and paths -----------------------------------------------------
const CLEAR=.5; // metres between a shoe and the asphalt
/** Somebody may stand here: beside the road, clear of posts, benches, walls and water. */
export function footing(x,z,r=.3){
 const q=closest(x,z);
 return !(q.s&&q.d<q.s.r.w/2+CLEAR)&&!cornerAt(x,z,CLEAR)&&!lotAt(x,z,2)&&!onAirfield(x,z)&&!blocked(x,z,r);
}
let ways;
/** Height of the paving above the ground, lowered at crossings and drives just as sidewalks.js builds it. */
function raised([x,z],[u,v],i,n){
 let level=Math.min(i,n-1-i)*.5;
 for(const [a,b,angle,w] of crossings){const dx=x-a,dz=z-b;if(dx*dx+dz*dz<(w/2+5)**2)level=Math.min(level,(Math.abs(dx*Math.sin(angle)-dz*Math.cos(angle))-1.75)/1.5)}
 // Only a drop at hand counts, there are hundreds of them.
 const X=(x+u)/2,Z=(z+v)/2;for(const [a,b,w] of drops){const dx=X-a,dz=Z-b,r=w+1.5;if(dx<r&&dx>-r&&dz<r&&dz>-r)level=Math.min(level,(Math.sqrt(dx*dx+dz*dz)-w)/1.5)}
 return .025+.082*clamp(level,0,1);
}
const drops=[];
/** Raw middle lines. They are looked at closely only when somebody is about to walk there. */
function footways(){
 if(ways)return ways;ways=[];
 for(const {k,p} of visualRoads)if(k==='footway'&&p.length===3&&Math.hypot(p[0][0]-p[2][0],p[0][1]-p[2][1])<=20&&closest(...p[1]).d<=.1)drops.push([...p[0],1.05],[...p[2],1.05]);
 for(const {p,w,kind} of town.frontPaths)if(kind==='drive')for(const q of p)drops.push([...q,w/2]);
 for(const {p} of walks){
  const n=p.length/2;
  // The kerb is on the a side, people keep to the other one.
  ways.push(Array.from({length:n},(_,i)=>{const a=p[i],b=p[2*n-1-i],w=Math.hypot(b[0]-a[0],b[1]-a[1]);return w<1.2?null:[a,b,.6,raised,i,n]}));
 }
 for(const r of visualRoads)if(r.w<2&&!r.bridge&&r.k!=='steps'&&!r.whole){
  const list=[];
  for(let i=1;i<r.p.length;i++){const [a,b]=r.p[i-1],[c,d]=r.p[i],len=Math.hypot(c-a,d-b)||1,n=Math.max(1,Math.round(len)),u=(d-b)/len*.6,v=(c-a)/len*.6;
   for(let k=0;k<n;k++){const x=a+(c-a)*k/n,z=b+(d-b)*k/n;list.push([[x+u,z-v],[x-u,z+v],.5])}}
  ways.push(list);
 }
 // The corners of each one, to leave out at once whatever is far away.
 for(const way of ways){const b=way.box=[Infinity,Infinity,-Infinity,-Infinity];for(const row of way)if(row){const [x,z]=row[0];b[0]=Math.min(b[0],x);b[1]=Math.min(b[1],z);b[2]=Math.max(b[2],x);b[3]=Math.max(b[3],z)}}
 return ways;
}
/** The unbroken stretches of a footway, a point about every metre. They end where a street crosses. */
export const stretches=way=>drain(stretching(way));
function*stretching(way){
 const done=[];let run=[];
 function*end(){if(run.length>=22){
  for(let pass=0;pass<2;pass++)for(let i=1;i<run.length-1;i++){const a=run[i-1],b=run[i],c=run[i+1],x=(a.x+2*b.x+c.x)/4,z=(a.z+2*b.z+c.z)/4;if(footing(x,z)){b.x=x;b.z=z}yield}
  done.push(run)}run=[]}
 for(const row of way){
  yield;
  if(!row){yield*end();continue}
  const [a,b,middle,high,i,n]=row;let x,z,free=false;
  for(let k=0;k<3&&!free;k++){const t=k?k>1?.4:.75:middle;x=a[0]+(b[0]-a[0])*t;z=a[1]+(b[1]-a[1])*t;free=footing(x,z)}
  if(!free){yield*end();continue}
  const last=run.at(-1);
  if(last){const d=Math.sqrt((x-last.x)**2+(z-last.z)**2);if(d<.4)continue;if(d>2.2)yield*end()}
  run.push({x,z,up:high?high(a,b,i,n):.01});
 }
 yield*end();return done;
}

// --- what the player can see ---------------------------------------------------
const ease=(a,b,s)=>{const t=clamp((s-a)/(b-a),0,1);return t*t*(3-2*t)};
/** Is there no house between the two points? Trees, fences and hills do not count. */
function open(x,z,X,Z){
 const u=X-x,v=Z-z,n=Math.ceil(Math.sqrt(u*u+v*v)/2.5);
 for(let i=1;i<n;i++)if(blocked(x+u*i/n,z+v*i/n,.1,true,false))return false;
 return true;
}
/** From the driver's seat and from the camera behind and above, which can also look around; `at` is as long as a car. */
const seen=(p,at)=>drain(seeing(p,at));
function*seeing(p,at){
 const f=Math.sin(p.dir)*9,g=-Math.cos(p.dir)*9,u=Math.sin(at.dir||0)*2.6,v=-Math.cos(at.dir||0)*2.6,{x,z}=p,{x:X,z:Z}=at;
 for(let i=0;i<4;i++){
  const a=i?i<2?-f:i<3?g:-g:0,b=i?i<2?-g:i<3?-f:f:0;
  for(let k=0;k<3;k++){const s=k?3-2*k:0;if(open(x+a,z+b,X+u*s,Z+v*s))return true;yield}
 }
 return false;
}
const near=(a,b,d)=>(a.x-b.x)**2+(a.z-b.z)**2<d*d;

/** `random` for the tests, which also get every search done at once. `turns`: so many bits of a search per step instead
 * of as many as fit into the time, 0 is by the clock. step() returns how hard the player's car touched another one, like bump() does. */
export function life({random=Math.random,snow=winter,turns=random===Math.random?0:Infinity}={}){
 const cars=[],people=[],between=([a,b])=>a+(b-a)*random();
 const next={car:between(GAPS.again),walk:between(GAPS.walk)};
 let clock=0,asleep=false,X=NaN,Z=NaN,ids=0,tries=0;
 const routes=new WeakMap(),jobs=[],busy={car:false,walk:false},point=[0,0];let since=-1e9,left=0;
 const runs=new Map();
 let reverse=0,due=12;
 const deliveryArea=p=>near(p,{x:73,z:-390},215)||near(p,{x:110,z:621},215);
 const l={cars,people,
  /** Passing traffic still needs the full frame rate when the player parks. */
  driving(p){for(const c of cars)if(Math.abs(c.speed)>.05&&near(c,p,CAR_SEEN))return true;return false},
  walking(p){for(const o of people)if(near(o,p,WALK_SEEN))return true;return false},
  /** Everyone is gone at once, and it stays quiet for a good while. */
  clear(gap=GAPS.again){due=12;cars.length=people.length=jobs.length=0;busy.car=busy.walk=false;next.car=between(gap);next.walk=between(gap)},
  /** `quiet`: the player just drives about. `night` 0 to 1. */
  step(dt,p,{quiet=true,night=0}={}){
   if(!quiet){if(!asleep){asleep=true;l.clear()}return 0}
   // Only the first frame can start with pedestrians in plain sight.
   // The camera may already see the street after a race or a reposition.
   if(asleep){asleep=false;l.clear()}
   else if((p.x-X)**2+(p.z-Z)**2>625)l.clear();
   else if(Number.isNaN(X)&&Math.abs(p.speed)<.1&&night<.75){
    sendWalker(p,night,true);
    if(WALKERS>2&&night<.35)sendWalker(p,night,true);
   }
   X=p.x;Z=p.z;clock+=dt;due-=dt;
   const think=clock>=LOOK;
   if(think){
    clock=0;
    // A passing delivery need not wait for the next random car, especially at night.
    if(due<=0&&!busy.car&&cars.length<MOST&&deliveryArea(p)&&!cars.some(c=>c.kind==='scania')){
     due=0;next.car=0;
    }
    if((next.car-=LOOK*(1-.6*night))<=0&&!busy.car){
     const then=came=>{busy.car=false;if(came){next.car+=came==='scania'?between([23,34]):between(GAPS.car);tries=0}else next.car=Math.min(20,2+tries++)};
     next.car=0;busy.car=true;if(cars.length<MOST)begin(seekCar(p),then);else then(false);
    }
    if((next.walk-=LOOK*(1-.8*night)*(snow?.8:1))<=0&&!busy.walk){
     const then=came=>{busy.walk=false;next.walk=came?next.walk+between(GAPS.walk):3};
     next.walk=0;busy.walk=true;if(people.length<(night>.7?1:WALKERS))begin(seekWalker(p,night),then);else then(false);
    }
   }
   if(jobs.length)work();
   let hit=0;
   for(let i=cars.length-1;i>=0;i--){
    const c=cars[i];if(think&&leave(c,p)){cars.splice(i,1);continue}
    if(think&&!c.loose)decide(c,p);
    if(c.loose)roll(c,dt,p);else follow(c,dt);
    const {x,z}=c,knock=bump(p,c);
    if(knock||c.x!==x||c.z!==z){c.loose=true;c.rest=5+4*random();c.braking=true;hit=Math.max(hit,knock)}
   }
   for(let i=people.length-1;i>=0;i--)if(!stroll(people[i],dt,p,think))people.splice(i,1);
   return hit;
  },
  /** For pictures and tests. */
  debug:{sendCar:p=>drain(seekCar(p)),sendWalker,setCar:put,setWalker}
 };
 return l;

 // --- searches, a bit in every frame
 function begin(job,then){if(turns===Infinity)then(drain(job));else jobs.push({job,then})}
 function turn(){const {job,then}=jobs[0],r=job.next();if(r.done){jobs.shift();then(r.value)}}
 /** A frame has several steps, which share its time. However slow it is, one bit gets done. */
 function work(){
  if(turns){for(let n=turns;n-->0&&jobs.length;)turn();return}
  const from=performance.now();if(from-since>FRAME){since=from;left=BUDGET}
  if(left<=0)return;
  let took;do{turn();took=performance.now()-from}while(jobs.length&&took<left);
  left-=took;
 }

 // --- cars
 function*seekCar(p){
  graph();
  if(due<=0&&!cars.some(c=>c.kind==='scania')&&deliveryArea(p)){
   due=8; // back off if every approach is visible or occupied
   for(let j=0;j<deliveries.length;j++){
    const way=deliveries[(reverse+j)%deliveries.length],cruise=snow?8:9.6;
    if(!runs.has(way))runs.set(way,yield*lining(way,cruise));
    const path=runs.get(way),at=nearest(path,p.x,p.z);
    for(let i=at-125;i>=8;i-=12){
     const o=path[i];
     if(!near(o,p,410))break;
     if(near(o,p,110)||blocked(o.x,o.z,1.35)||cars.some(c=>near(c,o,65)))continue;
     if(near(o,p,CAR_SEEN+10)&&(yield*seeing(p,o)))continue;
     if(cars.length>=MOST||!near(o,p,420)||near(o,p,105))break;
     put(way,path,i,cruise,true);
     reverse=(reverse+j+1)%deliveries.length;due=45;
     return 'scania';
    }
   }
  }
  // The street the player is on, or the nearest one, in either direction.
  let edges=[],best=1e9,n=0;const {x:X,z:Z}=p;
  for(const node of nodes){
   for(const e of node.out){
    const [a,b]=e.a.p,[c,d]=e.b.p,t=clamp(((X-a)*(c-a)+(Z-b)*(d-b))/(e.len*e.len),0,1),u=a+(c-a)*t-X,v=b+(d-b)*t-Z,s=u*u+v*v;
    if(s>(best+.01)**2)continue;
    const off=Math.sqrt(s);if(off<best-.01){best=off;edges=[]}if(off<best+.01)edges.push(e);
   }
   if(++n%64===0)yield;
  }
  if(!edges.length||best>160)return false;
  const rolling=Math.abs(p.speed)>4,travel=p.dir+(p.speed<0?Math.PI:0);
  const toward=e=>Math.cos(e.dir-travel)<0;
  edges.sort((a,b)=>toward(b)-toward(a));
  // A parked player can block a narrow lane indefinitely. Keep the opposite lane alive.
  const waiting=!rolling&&cars.some(c=>c.v<.3&&near(c,p,25));
  const e=edges[waiting||random()<(rolling?.7:.5)?0:edges.length-1],meet=toward(e)||!rolling;
  const way=[...walkOn(e,560,random,true),e,...walkOn(e,rolling?1300:800,random)];
  const cruise=(35+15*random())/3.6*(snow?.85:1);yield;
  const path=yield*lining(way,cruise);yield;
  const from=nearest(path,p.x,p.z);
  // Out of sight: behind a house, or so far that it is no more than a dot. A car that the player
  // is to meet comes towards him; one going his way must be in front, or he would never see it.
  const room=o=>!near(o,p,100)&&!blocked(o.x,o.z,1)&&!cars.some(c=>near(c,o,60));
  for(let k=100;k<560;k+=12){
   const i=meet?from-k:from+k;if(i<6||i>path.length-160)break;
   const o=path[i],{x,z,dir}=p;yield;
   if(!room(o)||near(o,p,CAR_SEEN+15)&&(yield*seeing(p,o)))continue;
   // The player has driven on in the meantime: one more look.
   if((p.x!==x||p.z!==z||p.dir!==dir)&&(!room(o)||near(o,p,CAR_SEEN+15)&&seen(p,o)))continue;
   return !!put(way,path,i,cruise);
  }
  return false;
 }
 function nearest(path,x,z){
  let best=1e18,at=0;for(let i=0;i<path.length;i++){const u=path[i].x-x,v=path[i].z-z,d=u*u+v*v;if(d<best){best=d;at=i}}
  return at;
 }
 function put(way,path,i,cruise=11,tanker=false){
  const c={id:'garam-'+(++ids),kind:'',look:Math.floor(random()*1e4),way,path,s:i,v:path[i].limit,goal:path[i].limit,cruise,round:null,off:null,wait:0,
   x:0,z:0,dir:0,speed:0,slip:0,turn:0,steer:0,braking:false,spec:{mass:{kg:1250}},loose:false,rest:0};
  if(tanker){c.kind='scania';c.spec={mass:{kg:14500,yaw:104000}}}
  pose(c);cars.push(c);return c;
 }
 /** Always the same array: take it apart at once. */
 function spot(c,s){
  const side=c.round?c.round.left*ease(c.round.from,c.round.from+c.round.over,s)*(1-ease(c.round.to,c.round.to+9,s)):0;
  const i=clamp(s,0,c.path.length-1.001),k=Math.floor(i),t=i-k,a=c.path[k],b=c.path[k+1];
  // Left of its lane only when going round somebody.
  point[0]=a.x+(b.x-a.x)*t-Math.cos(a.dir)*side;point[1]=a.z+(b.z-a.z)*t-Math.sin(a.dir)*side;return point;
 }
 /** Both axles on the line: that is how a car goes round a corner. */
 function pose(c){
  const axle=c.kind==='scania'?2.45:WHEELS,[a,b]=spot(c,c.s+axle),[u,v]=spot(c,c.s-axle),dir=Math.atan2(a-u,v-b),turned=wrap(c.path[Math.min(c.path.length-1,Math.floor(c.s)+4)].dir-dir);
  c.x=(a+u)/2+(c.off?.x||0);c.z=(b+v)/2+(c.off?.z||0);c.dir=wrap(dir+(c.off?.dir||0));c.steer=clamp(turned*.8,-.5,.5);
 }
 function follow(c,dt){
  const push=clamp((c.goal-c.v)/Math.max(dt,.3),c.goal<.2?-6.5:-4.5,1.5),ahead=c.v;
  c.v=Math.max(0,c.v+push*dt);if(c.goal<=0&&c.v<.08)c.v=0;
  // The lamps go on for the pedal, not for lifting off a little.
  c.braking=c.v<.05||push<-.9;
  const step=(ahead+c.v)/2*dt;
  c.s=Math.min(c.path.length-3,c.s+step);
  if(c.off){const k=Math.exp(-step/5);for(const n in c.off)c.off[n]*=k;if(Math.hypot(c.off.x,c.off.z)<.004&&Math.abs(c.off.dir)<.002)c.off=null}
  if(step>1e-6)pose(c);
  c.speed=c.v;c.slip=c.turn=0;
 }
 /** Metres along the line until the front bumper reaches `o`, or Infinity. */
 function gap(c,o,reach){
  const size=dimensions[o.kind],f=Math.sin(o.dir),g=-Math.cos(o.dir),a=(size?.front??2.2)-.8,b=(size?.rear??2.2)-.8;
  for(let k=1;k<reach;k++){
   if(c.s+k>c.path.length-2)return Infinity;
   const [x,z]=spot(c,c.s+k),u=x-o.x,v=z-o.z,t=clamp(u*f+v*g,-b,a);
   if((u-f*t)**2+(v-g*t)**2<1.95*1.95)return Math.max(0,k-(dimensions[c.kind]?.front??FRONT));
  }
  return Infinity;
 }
 function*further(c){
  const more=walkOn(c.way.at(-1),700,random);if(!more.length)return;
  const now=c.path[Math.floor(c.s)].e,way=c.way.slice(Math.max(0,c.way.indexOf(now)-14)).concat(more),path=yield*lining(way,c.cruise);yield;
  if(c.round)return;
  c.way=way;
  const [x,z]=spot(c,c.s),k=nearest(path,x,z),o=path[k];
  // The part of a metre between two points counts, or the car would jerk.
  if((o.x-x)**2+(o.z-z)**2<1.44){c.path=path;c.s=k+clamp((x-o.x)*Math.sin(o.dir)-(z-o.z)*Math.cos(o.dir),-.5,.5)}
 }
 function decide(c,p){
  // Think of where to go next, long before the end of the line.
  if(c.kind!=='scania'&&!c.thinking&&!c.round&&c.path.length-Math.floor(c.s)<170){c.thinking=true;begin(further(c),()=>c.thinking=false)}
  const i=Math.floor(c.s);
  // Indicate before a junction and hold it until the rear axle has cleared it.
  c.signal=0;
  for(let j=Math.max(0,i-5);j<=Math.min(c.path.length-1,i+8+c.v*1.6);j++){
   if(!c.path[j].node)continue;
   const turn=wrap(c.path[Math.min(c.path.length-1,j+10)].dir-c.path[Math.max(0,j-10)].dir);
   if(Math.abs(turn)>.55){c.signal=Math.sign(turn);break}
  }
  const here=c.path[i],brake=c.v*c.v/4.4,reach=12+brake+c.v;
  let goal=Math.min(here.limit,c.path[Math.min(c.path.length-1,i+2)].limit);
  // The very end of the road: he pulls up and stays.
  goal=Math.min(goal,Math.sqrt(3*Math.max(0,c.path.length-13-c.s)));
  let blockedBy=null;
  for(const o of [p,...cars])if(o!==c){
   const d=gap(c,o,reach);
   if(d<Infinity){
    const along=Math.max(0,o.speed*Math.cos(o.dir-c.dir));
    goal=Math.min(goal,Math.sqrt(4*Math.max(0,d-(along<1?6.4:2.6))+along*along*.96));
    if(d>4.7&&d<9&&Math.abs(o.speed)<.4){blockedBy=o;c.gap=d}
   }
   // Somebody from the side: let him go first.
   if(Math.abs(Math.sin(o.dir-c.dir))>.55&&Math.abs(o.speed)>1.5&&c.v>1)for(let t=.4;t<2.7;t+=.4){
    const x=o.x+Math.sin(o.dir)*o.speed*t,z=o.z-Math.cos(o.dir)*o.speed*t,[u,v]=spot(c,c.s+c.v*t);
    if(Math.hypot(x-u,z-v)<4.4){goal=Math.min(goal,Math.max(0,c.v*t-7)/t);break}
   }
  }
  c.wait=blockedBy&&c.v<.3?c.wait+LOOK:0;
  // A parked car on a wide straight street: carefully round it, when nobody else is about.
  if(c.kind!=='scania'&&c.wait>5&&!c.round&&cars.length===1&&Math.abs(Math.sin(blockedBy.dir-c.dir))<.3){
   const o=blockedBy,f=Math.sin(here.dir),g=-Math.cos(here.dir),dx=o.x-c.x,dz=o.z-c.z,left=dx*g-dz*f+2.35,to=c.s+dx*f+dz*g+5.2;
   let room=left>.3;for(let k=i;room&&k<to+14;k++){const q=c.path[k];room=!!q&&!q.node&&q.bend<.02&&left<q.o+q.w/2-1.25&&!q.e.r.one}
   if(room)c.round={left,over:Math.min(7.5,c.gap+.8),from:c.s+WHEELS,to};
  }
  if(c.round){goal=Math.min(goal,3.4);if(c.s>c.round.to+9+WHEELS)c.round=null}
  if(c.kind==='scania'&&c.fillWait>0){
   c.fillWait=Math.max(0,c.fillWait-LOOK);
   if(!near(c,p,120))c.fillWait=0;
   if(c.fillWait>0){goal=0;c.signal=2}
  }
  c.goal=goal;
 }
 /** Struck: it slides to a stop as the contact sends it, and the driver takes a moment. */
 function roll(c,dt,p){
  const v=Math.abs(c.speed),d=c.dir+c.slip,x=c.x+Math.sin(d)*c.speed*dt,z=c.z-Math.cos(d)*c.speed*dt;
  if(v>.02){
   if([-1.12,0,1.12].every(o=>!blocked(x+o*Math.sin(c.dir),z-o*Math.cos(c.dir),.88))){c.x=x;c.z=z}else c.speed*=.2;
   // It spins on while it slides the way it was sent.
   const [vx,vz]=world(c);c.dir=wrap(c.dir+(c.turn||0)*dt);setWorld(c,vx,vz);c.turn*=Math.exp(-2.2*dt);c.speed=Math.sign(c.speed)*Math.max(0,Math.abs(c.speed)-6.5*dt);c.rest=Math.max(c.rest,4);return;
  }
  c.speed=c.slip=c.turn=c.v=0;
  if((c.rest-=dt)>0||c.lost)return;
  // Back onto the line, if it is still at hand. Otherwise he waits there until nobody looks.
  let best=1e9,at=0;for(let k=Math.max(2,Math.floor(c.s)-25);k<Math.min(c.path.length-3,c.s+40);k++){const o=c.path[k],e=Math.hypot(o.x-c.x,o.z-c.z);if(e<best){best=e;at=k}}
  if(best>2.4||Math.abs(wrap(c.path[at].dir-c.dir))>.7||Math.hypot(p.x-c.x,p.z-c.z)<3){c.lost=best>2.4||Math.abs(wrap(c.path[at].dir-c.dir))>.7;c.rest=2;return}
  const {x:X,z:Z,dir:D}=c;c.s=at;c.round=null;c.off=null;pose(c);
  c.off={x:X-c.x,z:Z-c.z,dir:wrap(D-c.dir)};pose(c);c.loose=false;c.goal=0;c.wait=0;
 }
 /** Far away, or out of sight for a while. */
 function leave(c,p){
  const d=Math.hypot(c.x-p.x,c.z-p.z);
  if(d>CAR_SEEN+40||c.kind==='scania'&&d>CAR_SEEN+12&&c.path.length-c.s<=16)return true;
  if(c.kind==='scania'&&!c.lost&&c.path.length-c.s>16){
   // Keep approaching trucks alive behind a bend. Once past, release the
   // slot on the same out-of-sight check as ordinary traffic.
   if(d<180||(c.x-p.x)*Math.sin(c.dir)-(c.z-p.z)*Math.cos(c.dir)<0)return false;
  }
  if(c.kind==='scania'&&d>180&&c.path.length-c.s<=16)return !seen(p,c);
  if(d<150&&!(c.lost&&d>60)){c.gone=0;return false}
  if((c.gone=(c.gone||0)+LOOK)<4)return false;
  c.gone=2;return !seen(p,c);
 }

 // --- people
 // Sample each path along its length. A long street can pass under the player's
 // nose even when its midpoint is several blocks away. Only check the best few
 // paths against fences, walls and the kerb, and keep the result for later.
 function sendWalker(p,night,arrival=false){return drain(seekWalker(p,night,arrival))}
 function*seekWalker(p,night,arrival=false){
  if(people.length>=WALKERS)return false;
  let f,g,fast;const least=arrival?12:58,far=arrival?75:210;
  // He drives on while the search lasts, so his place is always the present one.
  const aim=()=>{const sign=p.speed<0?-1:1;f=Math.sin(p.dir)*sign;g=-Math.cos(p.dir)*sign;fast=Math.abs(p.speed)>4};
  const score=(x,z)=>{
   const u=x-p.x,v=z-p.z,d=Math.sqrt(u*u+v*v);if(d<least||d>far)return Infinity;
   const ahead=(u*f+v*g)/Math.max(1,d);if(fast&&ahead<.65)return Infinity;
   return Math.abs(d-(arrival?(people.length?44:19):fast?182:80))+(1-ahead)*(arrival?30:fast?110:18);
  };
  const list=[];let n=0;aim();
  for(const path of footways()){
   if(++n%64===0){yield;aim()}
   const [a,b,c,d]=path.box;if(a-p.x>far||p.x-c>far||b-p.z>far||p.z-d>far)continue;
   let best=Infinity;
   for(let i=0;i<path.length;i+=7)if(path[i])best=Math.min(best,score(path[i][0][0],path[i][0][1]));
   if(best<Infinity)list.push({path,rank:best+random()*9});
  }
  list.sort((a,b)=>a.rank-b.rank);
  for(const {path} of list.slice(0,6)){
   yield;
   if(!routes.has(path))routes.set(path,yield*stretching(path));
   // The best place comes first: most of them need no look through the houses at all.
   const spots=[];aim();
   for(const run of routes.get(path)){
    if(people.some(o=>o.run===run))continue;
    for(let i=2;i<run.length-2;i+=4){
     const o=run[i],rank=score(o.x,o.z);
     if(rank<Infinity&&!people.some(a=>near(a,o,18)))spots.push({run,i,rank:rank+random()*4});
    }
   }
   spots.sort((a,b)=>a.rank-b.rank);
   for(const {run,i} of spots){
    const o=run[i],{x,z,dir}=p;yield;
    if(arrival?!open(p.x,p.z,o.x,o.z):near(o,p,WALK_SEEN+5)&&(yield*seeing(p,o)))continue;
    // The player has driven on in the meantime: one more look.
    if(p.x!==x||p.z!==z||p.dir!==dir){aim();if(score(o.x,o.z)===Infinity||near(o,p,WALK_SEEN+5)&&seen(p,o))continue}
    const way=i<run.length/2?1:-1,first=setWalker(run,i,way);first.present=arrival;
    if(!first.look.dog&&people.length<WALKERS&&run.length>30&&!night&&random()<.3){
     const friend=setWalker(run,i-way*1.1,way,first);friend.present=arrival;
     // The pair can straddle the corner of a house.
     if(!arrival&&near(friend,p,WALK_SEEN+5)&&seen(p,friend))people.pop();
    }
    return true;
   }
  }
  return false;
 }
 function setWalker(run,s,way,friend=null){
  const kinds=['coat','jacket','jacket','granny','bag','coat'],kind=friend?'jacket':kinds[Math.floor(random()*kinds.length)];
  const o={id:'gajejs-'+(++ids),run,s,way,up:.01,walk:friend?friend.walk:(kind==='granny'?.85:1.2+.25*random())*(snow?.9:1),pace:0,far:random()*2,x:0,z:0,dir:0,ax:0,az:0,wait:0,dash:null,present:false,
   look:{kind,seed:Math.floor(random()*1e6),tall:kind==='granny'?.92:.95+.12*random(),...(kind==='jacket'&&!friend&&!people.some(a=>a.look.dog)&&random()<.25?{dog:true}:{})}};
  const i=Math.floor(clamp(s,0,run.length-1.01)),a=run[i],b=run[i+1],t=s-i;
  o.dir=Math.atan2((b.x-a.x)*way,(a.z-b.z)*way);
  o.x=a.x+t*(b.x-a.x);o.z=a.z+t*(b.z-a.z);o.up=a.up+t*(b.up-a.up);
  o.pace=o.walk;people.push(o);return o;
 }
 // Try the nearer side first, then diagonal escapes along fences and walls.
 function escape(o,rightX,rightZ,side,width){
  for(let i=0;i<16;i++){
   const angle=Math.ceil(i/2)*(i%2?1:-1)*Math.PI/8;
   const across=(side<0?-1:1)*Math.cos(angle),along=Math.sin(angle);
   const x=rightX*across+rightZ*along,z=rightZ*across-rightX*along;
   for(let j=1;j<=16;j++){
    const distance=j*.25;
    if(!footing(o.x+x*distance,o.z+z*distance))break;
    if(Math.abs(side+across*distance)>width+.6)return {x,z,left:distance,distance};
   }
  }
  return null;
 }
 /** False when he is gone. */
 function stroll(o,dt,p,think){
  const dx=o.x-p.x,dz=o.z-p.z,d=Math.sqrt(dx*dx+dz*dz);
  if(think){
   if(d>WALK_SEEN+50)return false;
   // A short glance at a passing car, then back to the pavement. No staring at
   // a parked player, and no new glance until the car has gone past.
   if(d>25)o.noticed=false;
   if(!o.noticed&&d<16&&Math.abs(p.speed)>2){
    o.noticed=true;o.attention=1.1+o.look.tall*.3;
   }
   if(o.attention>0)o.attention-=LOOK;
   const turn=wrap(Math.atan2(-dx,dz)-o.dir);
   o.lookAt=o.attention>0&&Math.abs(turn)<2.35?-clamp(turn,-1.05,1.05):0;
   if(d>100){if((o.gone=(o.gone||0)+LOOK)>4){o.gone=2;if(!seen(p,o))return false}}else o.gone=0;
  }
  if(o.retry>0)o.retry-=dt;
  if(o.jump>0)o.jump=Math.max(0,o.jump-dt*12);
  // Check every physics step, including when reversing or sliding.
  if(d<5+Math.abs(p.speed)*.45||o.dash){
   const size=dimensions[p.kind],slip=p.slip||0,dir=p.dir+slip;
   const rx=Math.cos(dir),rz=Math.sin(dir),side=dx*rx+dz*rz;
   const ahead=(dx*rz-dz*rx)*(p.speed<0?-1:1);
   const length=Math.max(size?.front??2.2,size?.rear??2.2)+.4;
   const width=(size?.half??1)+.4+length*Math.abs(Math.sin(slip));
   const danger=Math.abs(side)<width&&ahead>-length&&ahead<length+Math.abs(p.speed)*.42;
   if(danger&&!o.dash&&!(o.retry>0)){
    o.dash=escape(o,rx,rz,side,width);
    if(o.dash){o.landed=null;o.wait=0}
    o.retry=.1;
   }

   // If boxed in or surprised at point blank range, vault the car.
   if(danger&&(!o.dash||Math.abs(ahead)<length)&&ahead<length+Math.abs(p.speed)*.14){
    const time=Math.max(0,ahead-length)/Math.max(.01,Math.abs(p.speed));
    const lift=(size?.height??1.6)+.15;
    o.jump=Math.max(o.jump||0,lift*(1-time/.14));
   }
   if(o.dash){
    const a=o.dash,step=Math.min(a.left,Math.min(16,a.distance/.15)*dt);
    o.ax+=a.x*step;o.az+=a.z*step;o.x+=a.x*step;o.z+=a.z*step;
    o.pace=0;face(o,Math.atan2(a.x,-a.z),dt*16);
    a.left-=step;
    if(a.left<1e-6){o.dash=null;o.landed=0;o.retry=0}
    return true;
   }
   if(danger){o.pace=0;return true}
  }
  if(o.landed!=null){
   o.landed+=dt;
   if(o.landed<1.25)return true;
   o.landed=null;
  }
  if(o.wait>0){o.wait-=dt;o.pace=Math.max(0,o.pace-dt*3);return true}
  // Retrace the sidestep once the vehicle has passed.
  if(o.ax||o.az){
   const distance=Math.hypot(o.ax,o.az),step=Math.min(distance,dt*1.8);
   const x=o.ax*step/distance,z=o.az*step/distance;
   if(d<6&&Math.hypot(dx-x,dz-z)<4){o.pace=0;return true}
   face(o,Math.atan2(-x,z),dt*2);
   o.x-=x;o.z-=z;o.far+=step;o.pace=1.8;
   if(step===distance)o.ax=o.az=0;
   else{o.ax-=x;o.az-=z}
   return true;
  }
  o.pace+=(o.walk-o.pace)*(1-Math.exp(-4*dt));
  const k=Math.floor(clamp(o.s,0,o.run.length-1.001)),a=o.run[k],b=o.run[k+1],len=Math.sqrt((b.x-a.x)**2+(b.z-a.z)**2)||1;
  const heading=Math.atan2((b.x-a.x)*o.way,(a.z-b.z)*o.way),turn=Math.abs(wrap(heading-o.dir));
  face(o,heading,dt);
  // On the spot while turning round, so that nobody walks backwards.
  const step=o.pace*dt*(turn>1?0:1);o.s+=o.way*step/len;o.far+=turn>1?o.pace*dt*.4:step;
  if(o.s<=0||o.s>=o.run.length-1.001){o.s=clamp(o.s,0,o.run.length-1.001);o.way=-o.way;o.wait=2+5*random();return true}
  const i=Math.floor(o.s),e=o.s-i,u=o.run[i],v=o.run[i+1];
  o.up=u.up+(v.up-u.up)*e;o.x=u.x+(v.x-u.x)*e;o.z=u.z+(v.z-u.z)*e;
  return true;
 }
 function face(o,dir,dt){const w=wrap(dir-o.dir);o.dir=wrap(o.dir+clamp(w,-3.2*dt,3.2*dt))}
}
/** Ahead of the first car, while the town is loading anyway. */
export function prepare(){graph();footways()}
export const streets=graph;
export {footways,walkOn};
