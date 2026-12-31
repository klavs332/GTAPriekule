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
import {onSluice,alongSluice,DECK,EDGE,CHANNEL,OPEN} from './dambja-dam.js';
import {fromBridge} from './valley-bridge.js';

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
// Most cells have no stream, no shore or nothing over the water. They share these.
const dry=[],clear={none:true};
const cellOf=(i,j)=>{const k=key(i,j);if(!cells.has(k))cells.set(k,{pond:null,edges:null,within:false,segs:dry,stops:null,deep:false,sluice:false});return cells.get(k)};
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
// Without hollows only dambja-dam-draw.js asks, for the water at the sluice. The cells and grids of the rest of the map would lie in the memory of a phone for nothing.
let middle;const FAR=60;
const asked=(a,b)=>hollow||Math.min(a[0],b[0])<middle[0]+FAR&&Math.max(a[0],b[0])>middle[0]-FAR&&Math.min(a[1],b[1])<middle[1]+FAR&&Math.max(a[1],b[1])>middle[1]-FAR;
function build(){
 middle=onSluice(DECK/2,0);stops();
 for(const [kind,p] of town.zones){
  if(kind!=='water')continue;
  let level=1e9;
  for(let i=0;i<p.length;i++){
   const [a,b]=p.at(i-1),[u,v]=p[i],n=Math.max(1,Math.ceil(Math.hypot(u-a,v-b)/2));
   for(let k=0;k<n;k++)level=Math.min(level,ground(a+(u-a)*k/n,b+(v-b)*k/n));
  }
  const pond={p,box:aabb(p),level:level-.2};ponds.push(pond);
  const [x,z,X,Z]=pond.box;if(!asked([x,z],[X,Z]))continue;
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
   if(within||near?.d<3)Object.assign(cellOf(i,j),{pond,within,edges:near?.list||dry,deep:!near});
  }
 }
 for(const [line,w] of town.streams){
  if(!w)continue;
  const [x,z,X,Z]=aabb(line);if(!asked([x,z],[X,Z]))continue;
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
  { // Under the deck of the sluice the water falls from the pond to the stream below the dam.
   const [a,b]=onSluice(DECK/2,0),in_=p.map(([x,z])=>Math.hypot(x-a,z-b)<10.5),from=in_.indexOf(true),to=in_.lastIndexOf(true);
   if(from>0&&to<p.length-1){const up=base[from-1],low=base[to+1],mid=(from+to)/2;for(let i=from;i<=to;i++)base[i]=i<mid?up:low}
  }
  { // The stream lies deep below the bridge to Pumpura iela, not on the ground that carries its deck.
   const in_=p.map(q=>fromBridge(...q)<13),from=in_.indexOf(true),to=in_.lastIndexOf(true);
   if(from>0)for(let i=from;i<=to;i++)base[i]=base[from-1]+(base[to+1]-base[from-1])*(i-from+1)/(to-from+2);
  }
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
   for(let I=Math.floor((Math.min(a,u)-r)/CELL);I<=(Math.max(a,u)+r)/CELL;I++)for(let J=Math.floor((Math.min(b,v)-r)/CELL);J<=(Math.max(b,v)+r)/CELL;J++){const c=cellOf(I,J);if(c.segs===dry)c.segs=[seg];else c.segs.push(seg)}
  }
 }
 markSluice();
}
/** Marks the cells round the sluice on Dambja iela. */
function markSluice(){
 const [x,z]=middle;
 for(let i=Math.floor((x-10)/CELL);i<=(x+10)/CELL;i++)for(let j=Math.floor((z-10)/CELL);j<=(z+10)/CELL;j++){const c=cells.get(key(i,j));if(c)c.sluice=true}
}
/** Footpaths and the gravel road to Pumpura iela cross the water on a wooden bridge (shores.js), everything wider in a pipe. */
export const bridged=r=>r.planks||r.w<2.4&&/footway|path|cycleway|pedestrian/.test(r.k)&&
 // The two walks beside Aizputes iela lie on the deck of the road.
 !(r.bridge&&r.p[0][0]>-270&&r.p[0][0]<-230&&r.p[0][1]>-140&&r.p[0][1]<-80);
let lanes,trunks,walls;
/** Everything that lies over the water in a pipe or stands beside it: roads, paths, yards, houses and trees. */
function stops(){
 lanes=near(24);trunks=near(24);walls=near(24);
 for(const r of town.roads)if(!bridged(r))for(let i=1;i<r.p.length;i++)if(asked(r.p[i-1],r.p[i]))lanes.add(r.p[i-1],r.p[i],8,{a:r.p[i-1],b:r.p[i],half:r.w/2+(r.sluice?-.1:r.w>=2?.75:.3)});
 for(const {p,w} of town.frontPaths)for(let i=1;i<p.length;i++)if(asked(p[i-1],p[i]))lanes.add(p[i-1],p[i],8,{a:p[i-1],b:p[i],half:w/2+.3});
 for(const t of town.trees)if(asked(t,t))trunks.add(t,t,4,t);
 for(const b of town.buildings){const from=[b.box[0],b.box[1]],to=[b.box[2],b.box[3]];if(asked(from,to))walls.add(from,to,6,b)}
}
const apart=(x,z,a,b)=>{const dx=b[0]-a[0],dz=b[1]-a[1],t=clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1),0,1),u=a[0]+dx*t-x,v=a[1]+dz*t-z;return Math.sqrt(u*u+v*v)};
/** Those of them that reach into one cell. */
function stopsOf(i,j){
 const x=(i+.5)*CELL,z=(j+.5)*CELL,R=3;
 const o={lanes:lanes.at(x,z).filter(s=>apart(x,z,s.a,s.b)<s.half+.85+R),trunks:trunks.at(x,z).filter(([a,b])=>Math.hypot(a-x,b-z)<1+R),
  walls:walls.at(x,z).filter(b=>overlaps(b.box,x-R-2,z-R-2,x+R+2,z+R+2)),lot:!!lotAt(x,z,.6+R),paved:!!pavedAt(x,z,.3+R),patches:groundPatches.filter(({box})=>overlaps(box,x-R,z-R,x+R,z+R))};
 return o.lanes.length||o.trunks.length||o.walls.length||o.lot||o.paved||o.patches.length?o:clear;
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
const still={ground:0,drop:0,level:-1e4,depth:-1,x:0,z:0,pond:0};
/** The bed at a point: the ground, how far it sinks, the height of the water and which way it runs. Shared object. */
function bed(cell,x,z){
 const o=still,g=ground(x,z);o.ground=g;o.drop=0;o.level=-1e4;o.depth=-1;o.x=o.z=o.pond=0;
 if(cell.deep){o.level=cell.pond.level;o.depth=1.2;o.drop=o.level-1.2-g;o.pond=1;return o}
 let bottom=g;
 if(cell.pond){
  const {p,level}=cell.pond;
  if(cell.edges.length?inside(x,z,p):cell.within){
   let d=9;for(let i=0;i<cell.edges.length;i++){const e=cell.edges[i];d=Math.min(d,apart(x,z,e[0],e[1]))}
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
 if(seg&&cell.sluice){ // between the walls of the channel the bed is flat
  const [s,out]=alongSluice(x,z),k=Math.max(Math.abs(s-DECK/2)-OPEN,Math.abs(out)-EDGE-CHANNEL);
  if(k<.4)bottom=Math.min(bottom,g+(o.level-.6-g)*ease((.4-k)/.4));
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
 if(!hollow)return ground(x,z);
 if(!built){built=true;build()}
 const cell=cells.get(key(Math.floor(x/CELL),Math.floor(z/CELL)));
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
 const n=40,I0=Math.round(x/CELL),J0=Math.round(z/CELL),list=[];let deep=0;
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){const c=cells.get(key(I0+i,J0+j));if(c){list.push({i,j,c});if(c.deep)deep++}}
 if(!list.length)return null;
 // Every fine point gets its number first. Then all lists have their final length and nothing has to grow or be copied.
 const wide=n*parts+1,own=spare.pop()||{},fine=own.fine?.length===wide*wide?own.fine.fill(0):new Int32Array(wide*wide);let points=0;
 for(let k=0;k<list.length;k++){
  const {i,j,c}=list[k];if(c.deep)continue;
  for(let b=0;b<parts;b++)for(let a=0;a<parts;a++){
   const id=(j*parts+b)*wide+i*parts+a;
   if(!fine[id])fine[id]=++points;if(!fine[id+wide])fine[id+wide]=++points;if(!fine[id+wide+1])fine[id+wide+1]=++points;if(!fine[id+1])fine[id+1]=++points;
  }
  if(k%64===63)yield;
 }
 const first=pos.length/3,all=first+points,P=new Float32Array(all*3),N=new Float32Array(all*3),bank=new Float32Array(all).fill(3);
 const keep=new Uint32Array(6*((list.length-deep)*parts*parts+n*n-list.length+deep)),drop=new Uint8Array(n*n);
 const W=new Float32Array((points+deep*4)*3),D=new Float32Array((points+deep*4)*4),sinks=new Float64Array(points),places=new Uint16Array(points*2);
 let made=0,kept=0,wet=own.wet||new Uint32Array(6144),wets=0;
 const damp=(a,b,c)=>{if(wets+3>wet.length){const more=new Uint32Array(wet.length*2);more.set(wet);wet=more}wet[wets++]=a;wet[wets++]=b;wet[wets++]=c};
 P.set(pos);N.set(normal);yield;
 // The corners of the coarse cells sink too, once for all the cells around them.
 const sunk=new Uint8Array(41*41);
 function corner(i,j,c){
  const k=j*41+i;if(sunk[k])return;
  const o=bed(c,x+i*CELL,z+j*CELL);if(o.drop>=0&&o.level<-1e3)return;
  sunk[k]=1;P[k*3+1]+=o.drop;bank[k]=1+Math.max(-.9,-o.depth);
 }
 const step=CELL/parts,ox=pos[0],oz=pos[2]; // the corner of the tile in the coordinates of the mesh
 function point(a,b,c){
  const k=fine[b*wide+a]-1;if(k<made)return k; // they come in the order of their numbers
  made++;
  const o=bed(c,x+a*step,z+b*step),q=first+k,w=k*3,d=k*4;
  places[k*2]=a;places[k*2+1]=b;sinks[k]=o.drop;
  P[q*3]=ox+a*step;P[q*3+1]=o.ground+o.drop;P[q*3+2]=oz+b*step;bank[q]=o.level<-1e3?3:1+Math.max(-.9,-o.depth);
  W[w]=ox+a*step;W[w+1]=o.level;W[w+2]=oz+b*step;D[d]=o.depth;D[d+1]=o.x;D[d+2]=o.z;D[d+3]=o.pond;
  return k;
 }
 for(let k=0;k<list.length;k++){
  const {i,j,c}=list[k];
  // Far from the bank: a plain square under the water and one on top of it.
  if(c.deep){corner(i,j,c);corner(i+1,j,c);corner(i,j+1,c);corner(i+1,j+1,c);continue}
  drop[j*n+i]=1;
  for(let b=0;b<parts;b++)for(let a=0;a<parts;a++){
   const u=i*parts+a,v=j*parts+b,A=point(u,v,c),B=point(u,v+1,c),C=point(u+1,v+1,c),E=point(u+1,v,c);
   keep[kept++]=first+A;keep[kept++]=first+B;keep[kept++]=first+E;keep[kept++]=first+B;keep[kept++]=first+C;keep[kept++]=first+E;
   if(Math.max(D[A*4],D[B*4],D[C*4],D[E*4])>0&&Math.min(W[A*3+1],W[B*3+1],W[C*3+1],W[E*3+1])>-1e3){damp(A,B,E);damp(B,C,E)}
  }
  yield;
 }
 for(let k=0;k<points;k++){
  if(k%128===0)yield;
  const a=places[k*2],b=places[k*2+1],id=b*wide+a,r=(first+k)*3;
  // Smooth like the coarse mesh around it, plus the slope of the bank.
  const u=Math.min(39.999,a/parts),v=Math.min(39.999,b/parts),i=Math.floor(u),j=Math.floor(v),s=u-i,t=v-j,q=(j*41+i)*3;
  const sink=sinks[k],W_=a&&fine[id-1],E_=a<wide-1&&fine[id+1],N_=b&&fine[id-wide],S_=b<wide-1&&fine[id+wide];
  const nx=slope(normal,q,s,t)+((W_?sinks[W_-1]:sink)-(E_?sinks[E_-1]:sink))/(2*step),ny=slope(normal,q+1,s,t),
   nz=slope(normal,q+2,s,t)+((N_?sinks[N_-1]:sink)-(S_?sinks[S_-1]:sink))/(2*step),l=Math.sqrt(nx*nx+ny*ny+nz*nz);
  N[r]=nx/l;N[r+1]=ny/l;N[r+2]=nz/l;
 }
 yield;
 let w=points;
 for(const {i,j,c} of list)if(c.deep){
  for(let e=0;e<4;e++){const k=w+e;W[k*3]=ox+(i+(e>>1))*CELL;W[k*3+1]=c.pond.level;W[k*3+2]=oz+(j+(e===1||e===2))*CELL;D[k*4]=1.2;D[k*4+3]=1}
  damp(w,w+1,w+3);damp(w+1,w+2,w+3);w+=4;
 }
 for(let k=0;k<n*n;k++)if(!drop[k])for(let e=0;e<6;e++)keep[kept++]=index[k*6+e];
 own.fine=fine;own.wet=wet;spare.push(own);
 // The water: its places, {depth, way it runs, on a pond} and triangles.
 return {position:P,normal:N,bank,index:keep,water:W,flow:D,wet:wet.slice(0,wets)};
}
/** Between the four corners of a coarse cell, `q` is the first of them. */
const slope=(normal,q,s,t)=>(normal[q]*(1-s)+normal[q+3]*s)*(1-t)+(normal[q+123]*(1-s)+normal[q+126]*s)*t;
/** Lists that only serve the work itself, for the next tile. */
const spare=[];
