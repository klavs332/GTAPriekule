// The beds of the ponds and streams. The survey of the ground lies on the water like a cloth, so on
// computers the water gets a level of its own and the ground is hollowed out below it. Only for the
// eye: what the cars, houses and plants stand on is still height.js, and it is the same at the banks.
import {town,inside,aabb,overlaps} from './town.js';
import {roadHeight,clamp} from './height.js';
import {near} from './corners.js';
import {lotAt} from './places.js';
import {pavedAt} from './paving.js';
import {groundPatches} from './clear.js';
import {winter} from './season.js';
import {light,medium} from './device.js';

/** Phones keep the painted water. In winter a car can drive on the ponds, so the ice stays where the wheels are. */
export const hollow=!light&&!medium&&!winter;
const CELL=4,ease=t=>t<=0?0:t>=1?1:t*t*(3-2*t);
const key=(i,j)=>i*4096+j;
function hash(i,j){let h=Math.imul(i,374761393)+Math.imul(j,668265263)|0;h=Math.imul(h^h>>>13,1274126177);return ((h^h>>>16)>>>0)/4294967296}
/** Smooth noise between 0 and 1 with patches of about `size` metres. */
export function cloud(x,z,size){
 const u=x/size,v=z/size,i=Math.floor(u),j=Math.floor(v),s=u-i,t=v-j,a=s*s*(3-2*s),b=t*t*(3-2*t);
 return (hash(i,j)*(1-a)+hash(i+1,j)*a)*(1-b)+(hash(i,j+1)*(1-a)+hash(i+1,j+1)*a)*b;
}
const ground=roadHeight(),cells=new Map();
const cellOf=(i,j)=>{const k=key(i,j);if(!cells.has(k))cells.set(k,{pond:null,edges:null,within:false,segs:[],stops:null,deep:false});return cells.get(k)};
/** {p,box,level}: every pond with the height of its water. */
export const ponds=[];
/** {p,w,levels}: every stream with the height of the water at each point of it. */
export const streams=[];
function edge(x,z,p,least=1e9){
 let best=least*least;
 for(let i=0,j=p.length-1;i<p.length;j=i++){
  const [a,b]=p[j],dx=p[i][0]-a,dz=p[i][1]-b,t=clamp(((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1),0,1),u=a+dx*t-x,v=b+dz*t-z,d=u*u+v*v;
  if(d<best)best=d;
 }
 return Math.sqrt(best);
}
function build(){
 stops();
 for(const [kind,p] of town.zones){
  if(kind!=='water')continue;
  let level=1e9;
  for(let i=0;i<p.length;i++){
   const [a,b]=p.at(i-1),[u,v]=p[i],n=Math.max(1,Math.ceil(Math.hypot(u-a,v-b)/2));
   for(let k=0;k<n;k++)level=Math.min(level,ground(a+(u-a)*k/n,b+(v-b)*k/n));
  }
  const pond={p,box:aabb(p),level:level-.2};ponds.push(pond);
  const [x,z,X,Z]=pond.box;
  // Which edges come close to a cell. The rest of the cells is either open water or dry land.
  const rim=new Map();
  for(let k=0;k<p.length;k++){
   const e=[p.at(k-1),p[k]],[[a,b],[u,v]]=e;
   for(let i=Math.floor((Math.min(a,u)-9)/CELL);i<=(Math.max(a,u)+9)/CELL;i++)for(let j=Math.floor((Math.min(b,v)-9)/CELL);j<=(Math.max(b,v)+9)/CELL;j++){
    const d=apart((i+.5)*CELL,(j+.5)*CELL,...e);if(d>9)continue;
    const k=key(i,j),o=rim.get(k);if(o){o.list.push(e);o.d=Math.min(o.d,d)}else rim.set(k,{list:[e],d});
   }
  }
  for(let i=Math.floor(x/CELL);i<=X/CELL;i++)for(let j=Math.floor(z/CELL);j<=Z/CELL;j++){
   const near=rim.get(key(i,j)),within=inside((i+.5)*CELL,(j+.5)*CELL,p);
   if(within||near?.d<3)Object.assign(cellOf(i,j),{pond,within,edges:near?.list||[],deep:!near});
  }
 }
 for(const [line,w] of town.streams){
  if(!w)continue;
  // Points at most three metres apart carry the level, falling from the higher end to the lower.
  const p=[line[0]];
  for(let i=1;i<line.length;i++){
   const [a,b]=line[i-1],[u,v]=line[i],n=Math.max(1,Math.ceil(Math.hypot(u-a,v-b)/3));
   for(let k=1;k<=n;k++)p.push([a+(u-a)*k/n,b+(v-b)*k/n]);
  }
  const base=p.map(([x,z],i)=>{
   const [a,b]=p[Math.max(0,i-1)],[u,v]=p[Math.min(p.length-1,i+1)],l=Math.hypot(u-a,v-b)||1,s=w*.45/l;
   return Math.min(ground(x,z),ground(x-(v-b)*s,z+(u-a)*s),ground(x+(v-b)*s,z-(u-a)*s));
  });
  const mean=i=>{let s=0,n=0;for(let k=Math.max(0,i-4);k<=Math.min(p.length-1,i+4);k++){s+=base[k];n++}return s/n};
  const most=w>4?.95:w>2?.7:.3,least=w>2?.24:.14,down=mean(0)>=mean(p.length-1),levels=[];
  let last=1e9;
  for(let k=0;k<p.length;k++){
   const i=down?k:p.length-1-k,[x,z]=p[i],pond=ponds.find(o=>overlaps(o.box,x-1,z-1,x+1,z+1)&&inside(x,z,o.p));
   last=pond?Math.min(pond.level,base[i]-.1):clamp(Math.min(last,mean(i)-least-.06),base[i]-most,base[i]-least);
   levels[i]=last;
  }
  const even=levels.map((_,i)=>{let s=0,n=0;for(let k=Math.max(0,i-2);k<=Math.min(p.length-1,i+2);k++){s+=levels[k];n++}return Math.min(s/n,base[i]-least*.7)});
  streams.push({p,w,levels:even,down});
  for(let i=1;i<p.length;i++){
   const [a,b]=p[i-1],[u,v]=p[i],r=w/2+.6;
   const seg={a,b,dx:u-a,dz:v-b,inv:1/((u-a)**2+(v-b)**2||1),half:w/2,from:even[i-1],to:even[i],way:down?1:-1};
   for(let I=Math.floor((Math.min(a,u)-r)/CELL);I<=(Math.max(a,u)+r)/CELL;I++)for(let J=Math.floor((Math.min(b,v)-r)/CELL);J<=(Math.max(b,v)+r)/CELL;J++)cellOf(I,J).segs.push(seg);
  }
 }
}
/** Footpaths cross the water on a wooden bridge (shores.js), everything wider in a pipe. */
export const bridged=r=>r.w<2.4&&/footway|path|cycleway|pedestrian/.test(r.k)&&
 // The two walks beside Aizputes iela lie on the deck of the road.
 !(r.bridge&&r.p[0][0]>-270&&r.p[0][0]<-230&&r.p[0][1]>-140&&r.p[0][1]<-80);
let lanes,trunks,walls;
/** Everything that lies over the water in a pipe or stands beside it: roads, paths, yards, houses and trees. */
function stops(){
 lanes=near(24);trunks=near(24);walls=near(24);
 for(const r of town.roads)if(!bridged(r))for(let i=1;i<r.p.length;i++)lanes.add(r.p[i-1],r.p[i],8,{a:r.p[i-1],b:r.p[i],half:r.w/2+(r.w>=2?.75:.3)});
 for(const {p,w} of town.frontPaths)for(let i=1;i<p.length;i++)lanes.add(p[i-1],p[i],8,{a:p[i-1],b:p[i],half:w/2+.3});
 for(const [x,z] of town.trees)trunks.add([x,z],[x,z],4,[x,z]);
 for(const b of town.buildings)walls.add([b.box[0],b.box[1]],[b.box[2],b.box[3]],6,b);
}
const apart=(x,z,a,b)=>{const dx=b[0]-a[0],dz=b[1]-a[1],t=clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1),0,1),u=a[0]+dx*t-x,v=a[1]+dz*t-z;return Math.sqrt(u*u+v*v)};
/** Those of them that reach into one cell. */
function stopsOf(i,j){
 const x=(i+.5)*CELL,z=(j+.5)*CELL,R=3;
 const o={lanes:lanes.at(x,z).filter(s=>apart(x,z,s.a,s.b)<s.half+.85+R),trunks:trunks.at(x,z).filter(([a,b])=>Math.hypot(a-x,b-z)<1+R),
  walls:walls.at(x,z).filter(b=>overlaps(b.box,x-R-2,z-R-2,x+R+2,z+R+2)),lot:!!lotAt(x,z,.6+R),paved:!!pavedAt(x,z,.3+R),patches:groundPatches.filter(({box})=>overlaps(box,x-R,z-R,x+R,z+R))};
 o.none=!o.lanes.length&&!o.trunks.length&&!o.walls.length&&!o.lot&&!o.paved&&!o.patches.length;
 return o;
}
/** 1 where the bed may be dug out, 0 under roads and houses. */
function open({none,lanes,trunks,walls,lot,paved,patches},x,z){
 if(none)return 1;
 let k=1;
 for(const s of lanes){k=Math.min(k,ease((apart(x,z,s.a,s.b)-s.half)/.85));if(k<=0)return 0}
 for(const t of trunks)k=Math.min(k,ease((Math.hypot(t[0]-x,t[1]-z)-.3)/.7));
 for(const b of walls)if(overlaps(b.box,x-1.6,z-1.6,x+1.6,z+1.6)){if(inside(x,z,b.p))return 0;k=Math.min(k,ease((edge(x,z,b.p,3)-.4)/1.2))}
 return k<=0||lot&&lotAt(x,z,.6)||paved&&pavedAt(x,z,.3)||patches.some(({p})=>inside(x,z,p))?0:k;
}
const still={drop:0,level:-1e4,depth:-1,x:0,z:0,pond:0};
/** The bed at a point: how far the ground sinks, the height of the water and which way it runs. Shared object. */
function bed(cell,x,z){
 const o=still,g=ground(x,z);o.drop=0;o.level=-1e4;o.depth=-1;o.x=o.z=o.pond=0;
 if(cell.deep){o.level=cell.pond.level;o.depth=1.2;o.drop=o.level-1.2-g;o.pond=1;return o}
 let bottom=g;
 if(cell.pond){
  const {p,level}=cell.pond;
  if(cell.edges.length?inside(x,z,p):cell.within){
   let d=9;for(const [a,b] of cell.edges)d=Math.min(d,apart(x,z,a,b));
   const wide=1.7+1.35*Math.min(1.6,g-level)+.9*(cloud(x,z,3.1)-.35);
   bottom=g+(level-1.2-g)*ease(d/wide);o.level=level;o.pond=1;
  }else if(!cell.segs.length)o.level=level;
 }
 let best=1e9,seg=null,at=0;
 for(const s of cell.segs){
  const t=clamp(((x-s.a)*s.dx+(z-s.b)*s.dz)*s.inv,0,1),u=s.a+s.dx*t-x,v=s.b+s.dz*t-z,d=u*u+v*v;
  if(d<best){best=d;seg=s;at=t}
 }
 if(seg){
  const level=seg.from+(seg.to-seg.from)*at,l=Math.sqrt(seg.inv)*seg.way;
  if(!o.pond){o.level=level;o.x=seg.dx*l;o.z=seg.dz*l}
  const e=seg.half-Math.sqrt(best);
  if(e>-.2){const k=e-.3*(cloud(x,z,1.7)-.4),deep=seg.half>2?.6:.35;if(k>0)bottom=Math.min(bottom,g+(level-deep-g)*ease(k/(.55*seg.half+.42*(g-level))))}
 }
 if(bottom<g-1e-4)o.drop=(bottom-g)*open(cell.stops??=stopsOf(Math.floor(x/CELL),Math.floor(z/CELL)),x,z);
 o.depth=o.level-g-o.drop;
 return o;
}
let built=false;
/** Height of the water at a point, or null on dry land. */
export function waterAt(x,z){
 if(!built){built=true;build()}
 const cell=cells.get(key(Math.floor(x/CELL),Math.floor(z/CELL)));
 if(!cell)return null;
 const o=bed(cell,x,z);return o.depth>0?o.level:null;
}
/** Height of the visible ground, on the banks and below the water too. */
export function bedAt(x,z){
 if(!built){built=true;build()}
 const cell=hollow&&cells.get(key(Math.floor(x/CELL),Math.floor(z/CELL)));
 return ground(x,z)+(cell?bed(cell,x,z).drop:0);
}
/** Is there any water in the tile with its corner at [x,z]? */
export function wetTile(x,z,n=40){
 if(!built){built=true;build()}
 const I=Math.round(x/CELL),J=Math.round(z/CELL);
 for(let j=0;j<n;j++)for(let i=0;i<n;i++)if(cells.has(key(I+i,J+j)))return true;
 return false;
}
/**
 * Hollows out a tile of the ground with 40 x 40 cells and its corner at [x,z]. `pos`, `normal` and `index` are
 * those of its mesh. Returns null without water in it, otherwise the new arrays of the ground, with
 * `bank` = 1 + metres above the water, and of the water itself. A generator, so that the work can be
 * spread over many frames: it stops after every cell.
 */
export function* hollowTile(pos,normal,index,x,z,parts){
 if(!built){built=true;build()}
 const n=40,I0=Math.round(x/CELL),J0=Math.round(z/CELL),list=[];
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){const c=cells.get(key(I0+i,J0+j));if(c)list.push([i,j,c])}
 if(!list.length)return null;
 const P=Array.from(pos),N=Array.from(normal),bank=new Array(pos.length/3).fill(3),keep=[],drop=new Uint8Array(n*n);
 // The corners of the coarse cells sink too, once for all the cells around them.
 const sunk=new Set();
 function corner(i,j,c){
  const k=j*41+i;if(sunk.has(k))return;
  const o=bed(c,x+i*CELL,z+j*CELL);if(o.drop>=0&&o.level<-1e3)return;
  sunk.add(k);P[k*3+1]+=o.drop;bank[k]=1+Math.max(-.9,-o.depth);
 }
 const step=CELL/parts,wide=n*parts+1,fine=new Map(),ox=pos[0],oz=pos[2]; // the corner of the tile in the coordinates of the mesh
 const places=[],D=[],W=[],wet=[],sinks=[];
 function point(a,b,c){
  const id=b*wide+a;let k=fine.get(id);if(k!==undefined)return k;
  k=places.length/3;fine.set(id,k);places.push(a,b,c);
  const o=bed(c,x+a*step,z+b*step);sinks.push(o.drop);W.push(ox+a*step,o.level,oz+b*step);D.push(o.depth,o.x,o.z,o.pond);
  return k;
 }
 const first=pos.length/3,quads=[];
 for(const [i,j,c] of list){
  if(c.deep){
   // Far from the bank: a plain square under the water and one on top of it.
   for(const [a,b] of [[0,0],[1,0],[0,1],[1,1]])corner(i+a,j+b,c);
   continue;
  }
  drop[j*n+i]=1;
  for(let b=0;b<parts;b++)for(let a=0;a<parts;a++){
   const u=i*parts+a,v=j*parts+b,A=point(u,v,c),B=point(u,v+1,c),C=point(u+1,v+1,c),E=point(u+1,v,c);
   keep.push(first+A,first+B,first+E,first+B,first+C,first+E);
   if(Math.max(D[A*4],D[B*4],D[C*4],D[E*4])>0&&Math.min(W[A*3+1],W[B*3+1],W[C*3+1],W[E*3+1])>-1e3)wet.push(A,B,E,B,C,E);
  }
  yield;
 }
 const sink=(a,b,k)=>{const q=fine.get(b*wide+a);return q===undefined?sinks[k]:sinks[q]};
 for(let k=0;k<sinks.length;k++){
  if(k%128===0)yield;
  const a=places[k*3],b=places[k*3+1],depth=D[k*4];
  // Smooth like the coarse mesh around it, plus the slope of the bank.
  const u=Math.min(39.999,a/parts),v=Math.min(39.999,b/parts),i=Math.floor(u),j=Math.floor(v),s=u-i,t=v-j,q=(j*41+i)*3;
  const m=e=>(normal[q+e]*(1-s)+normal[q+3+e]*s)*(1-t)+(normal[q+123+e]*(1-s)+normal[q+126+e]*s)*t;
  const nx=m(0)+(sink(a-1,b,k)-sink(a+1,b,k))/(2*step),ny=m(1),nz=m(2)+(sink(a,b-1,k)-sink(a,b+1,k))/(2*step),l=Math.hypot(nx,ny,nz);
  P.push(ox+a*step,ground(x+a*step,z+b*step)+sinks[k],oz+b*step);N.push(nx/l,ny/l,nz/l);bank.push(W[k*3+1]<-1e3?3:1+Math.max(-.9,-depth));
 }
 for(const [i,j,c] of list)if(c.deep){
  const w=W.length/3;
  for(const [a,b] of [[0,0],[0,1],[1,1],[1,0]]){W.push(ox+(i+a)*CELL,c.pond.level,oz+(j+b)*CELL);D.push(1.2,0,0,1)}
  wet.push(w,w+1,w+3,w+1,w+2,w+3);
 }
 for(let k=0;k<n*n;k++)if(!drop[k])for(let e=0;e<6;e++)keep.push(index[k*6+e]); 
 // The water: its places, {depth, way it runs, on a pond} and triangles.
 return {position:new Float32Array(P),normal:new Float32Array(N),bank:new Float32Array(bank),index:new Uint32Array(keep),water:new Float32Array(W),flow:new Float32Array(D),wet:new Uint32Array(wet)};
}
