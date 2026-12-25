// Streets closed for a race at the town's festival: a wall of tyres across every street that leads away from
// the course, and people behind it. No drawing here, that is in drift-walls.js, drift-crowd.js and fest-flags.js.
import {blocked,town} from './town.js';
import {scrape} from './drift-tracks.js';

const ROOM=1.6,FAR=60; // metres between the course and a wall, and how far down a street a wall may stand
const VERGE=2.2; // metres of wall past either edge of the street
const TYRES=.22,RUBBER=.45; // shares of the speed into the tyres: what comes back, and what they take along them
const dice=seed=>()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);

/** Tells how many metres a point is from the edge of the course, negative on it. */
function edgeOf(track){
 const cells=new Map(),key=(x,z)=>Math.floor(x/20)*1e4+Math.floor(z/20);
 for(const p of track){const k=key(p[0],p[1]);if(!cells.has(k))cells.set(k,[]);cells.get(k).push(p)}
 return (x,z)=>{
  let best=Infinity;
  for(const a of [-20,0,20])for(const b of [-20,0,20])for(const [u,v,half] of cells.get(key(x+a,z+b))||[])best=Math.min(best,Math.hypot(x-u,z-v)-half);
  return best;
 };
}
/** Points every metre along a street: x, z and its direction there. */
function steps(p){
 const out=[];
 for(let i=1;i<p.length;i++){
  const [ax,az]=p[i-1],[bx,bz]=p[i],d=Math.hypot(bx-ax,bz-az),n=Math.max(1,Math.round(d));
  for(let k=i>1?1:0;k<=n;k++)out.push([ax+(bx-ax)*k/n,az+(bz-az)*k/n,(bx-ax)/d,(bz-az)/d]);
 }
 return out;
}
const made=new Map();
/** The closed streets of a route from routes.js: {id,walls,gates,fans}. `gates`: {x,z,u,v,half}, a wall and the direction away from the course. */
export function closed(route){
 if(made.has(route.id))return made.get(route.id);
 const edge=edgeOf(route.track),gates=[];
 for(const r of town.roads){
  if(r.w<2.4||r.k==='raceway')continue;
  const line=steps(r.p),away=line.map(([x,z])=>edge(x,z));
  for(const way of [1,-1])for(let i=way>0?0:line.length-1;line[i+way];i+=way){
   if(!(away[i]<=0&&away[i+way]>0))continue;
   // Down this street from the course until a wall fits across it without a corner in the way of the race.
   for(let k=i+way,m=0;line[k]&&m<FAR&&away[k]>0;k+=way,m++){
    const [x,z,a,b]=line[k],u=a*way,v=b*way,half=r.w/2+VERGE;
    if([-1,-.5,0,.5,1].some(s=>edge(x-v*half*s,z+u*half*s)<ROOM))continue;
    if(!gates.some(g=>Math.hypot(g.x-x,g.z-z)<4))gates.push({x,z,u,v,half:r.w/2,road:r});
    break;
   }
  }
 }
 const walls=[];
 for(const g of gates){
  // From the middle outwards as far as there is room, but always across the street itself.
  const reach=s=>{let d=g.half;while(d<g.half+VERGE&&!blocked(g.x-g.v*s*(d+.3),g.z+g.u*s*(d+.3),.3,false,false))d+=.3;return d};
  const a=-reach(-1),b=reach(1);g.a=a;g.b=b;
  const x=g.x-g.v*a,z=g.z+g.u*a,dx=-g.v*(b-a),dz=g.u*(b-a);
  walls.push({x,z,dx,dz,inv:1/(dx*dx+dz*dz),tyres:true});
 }
 const flags=strings(route,edge),posts=flags.flatMap(f=>[f.a,f.b]).map(([x,z])=>({x:x-.05,z,dx:.1,dz:0,inv:100}));
 const shut={id:'svetki-'+route.id,route,walls,gates,flags,posts,get fans(){return fans??=people(shut,edge)}};let fans=null;
 made.set(route.id,shut);return shut;
}
/** Strings of little flags over the street, [{a,b,dir,sign}]: the posts at both sides. The one over the line carries the `sign`. */
function strings({track,first,last,laps,heading},edge){
 const out=[],end=laps?first+(last-first)/laps:last,free=(x,z)=>edge(x,z)>.6&&!blocked(x,z,.45);
 for(let i=first;i<end-6;){
  const [x,z,half]=track[i],dir=heading(i),c=Math.cos(dir),s=Math.sin(dir),straight=Math.abs(Math.sin(heading(i+3)-heading(i-3)))<.05;
  const side=q=>{for(let d=half+.9;d<half+4;d+=.3)if(free(x+c*d*q,z+s*d*q))return [x+c*d*q,z+s*d*q];return null},a=straight&&side(-1),b=straight&&side(1);
  if(a&&b){out.push({a,b,dir,sign:!out.length});i+=17}else i++;
 }
 return out;
}
/** [{x,z,dir,kind}], three loose rows of people behind every wall: see drift-crowd.js. */
function people({gates},edge){
 const random=dice(417),out=[];
 for(const g of gates)for(let row=0;row<3;row++)for(let s=g.a+.4;s<g.b-.2;s+=.72+random()*.55){
  if(random()<row*.3)continue;
  const back=1.05+row*.95+random()*.5,x=g.x-g.v*s+g.u*back,z=g.z+g.u*s+g.v*back;
  if(edge(x,z)<ROOM||blocked(x,z,.35)||out.some(o=>Math.hypot(o.x-x,o.z-z)<.55))continue;
  out.push({x,z,dir:Math.atan2(-g.u,-g.v)+(random()-.5)*.8,kind:Math.floor(random()*8)});
 }
 return out;
}
/** The walls against cars: call it for each of them after it has moved. Returns how hard it hit, in m/s. */
export function guard({walls,posts}){
 const all=[...walls,...posts];
 const near=new WeakMap();
 return car=>{
  let n=near.get(car);
  // Only the walls about him matter; look again every few metres.
  if(!n||Math.hypot(car.x-n.x,car.z-n.z)>4)near.set(car,n={x:car.x,z:car.z,list:all.filter(w=>Math.hypot(w.x+w.dx/2-car.x,w.z+w.dz/2-car.z)<22)});
  return n.list.length?scrape(n.list,car,TYRES,RUBBER):0;
 };
}
