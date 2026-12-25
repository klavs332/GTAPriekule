import town from '../data/town.json';
import survey from '../data/survey.json';
import roofs from '../data/roof_colors.json';
import addressData from '../data/addresses.json';
import registry from '../data/cadastre.json';
import surfaces from '../data/roof_fit.json';
import fineColours from '../data/aerial_roofs.json';
import annexes from '../data/annexes.json';
import streets from '../data/street_spans.json';
import facadeSurvey from '../data/facade_survey.json';
import medicalWing from '../data/hospital_wing.json';
import entrances from '../data/entrances.json';
import chimneys from '../data/chimneys.json';
import visualMatches from '../data/visual_matches.json';
import corridorPhotos from '../data/corridor_photos.json';
import extraPhotos from '../data/extra_corridor_photos.json';
import infill from '../data/corridor_missing.json';
import roofPlanes from '../data/corridor_roofs.json';
import dormers from '../data/corridor_dormers.json';
import porches from '../data/corridor_porches.json';
import frontPaths from '../data/front_paths.json';
import crowns from '../data/street_canopy.json';
import streetYards from '../data/street_yards.json';
import lowPlants from '../data/plant_rows.json';
import {H,clamp} from './height.js';
import {addObstacle,occupied,strike} from './impacts.js';
import {winter} from './season.js';
import {slide,drives} from './slide.js';
export {town,H};
export const streetLengths=streets.metres;
town.lowPlants=lowPlants;
// A continuous dark panel fence, previously inferred to be a hedge.
const yardFence=town.fences.findIndex(p=>p.some(([x,z])=>x===42.85&&z===-673.38));
if(yardFence>=0){
 delete town.lowPlants.mapped[yardFence];
 town.lowPlants.barriers[yardFence]='panels';
}
// Illustrated path from the new public entrance to the existing sidewalk.
town.frontPaths=frontPaths.concat({i:659613529,kind:'path',w:1.55,
  p:[[-208.85,-210.41],[-219.2,-212.1],[-221.83,-212.85]]});
town.streetYards=streetYards;
for(const shrub of streetYards.shrubs){
  if(shrub[0]===-212.75&&shrub[1]===-209.75)shrub.splice(0,4,-212.39,-215.54,1.04,1.04);
  if(shrub[0]===-213.25&&shrub[1]===-207.25)shrub[2]=1.16;
}
const approaches=new Map(town.frontPaths.map(a=>[a.i,a]));
town.roads=town.roads.flatMap((r,i)=>{
 const edit=streets.edits[i];
 if(!edit)return [r];
 if(edit.i!==r.i)throw Error('Atjaunini ielu posmus ar tools/street_labels.py');
 return edit.parts.map(part=>({...r,...part}));
}).concat(streets.extra);
for(const b of town.buildings){
 b.measure=survey.buildings[b.i];
 b.roofColor=fineColours[b.i]||roofs[b.i];
 b.cad=registry[b.i];b.fit=surfaces[b.i];
 [b.kind,b.address,b.shop]=addressData.records[b.i]||['yes','',''];
}
town.buildings.push(...annexes,medicalWing,...infill);
for(const b of town.buildings){
 b.survey=facadeSurvey[b.i]||b.survey||{role:'public',vzd:true};
 b.entry=entrances[b.i];b.stacks=chimneys[b.i];b.visual=extraPhotos[b.i]||corridorPhotos[b.i]||visualMatches[b.i];
 b.fit=roofPlanes[b.i]||b.fit;
 b.dormers=dormers[b.i];
 const porch=porches[b.i];
 if(porch)b.projections=[porch,...porch.extra||[]];
 if(b.i===-64150060099001)b.address='Baznīcas iela 23A';
 if(b.i===-64150080012022)b.address='Aizputes iela 5A';
 b.approach=approaches.get(b.i);
 b.original=b.p;
 if(b.survey.outline)b.p=b.survey.outline;
 // VZD 64150030008001. Keep the two recessed bays and the external stair
 // in the collision map of the Raiņa iela shop as well as in its mesh.
 if(b.i===663360213){
   b.p=[[89.61,-641.3],[97.93,-638.76],[98.96,-642.17],[102.37,-641.16],
     [101.35,-637.77],[103.36,-637.14],[105.26,-643.56],[112.95,-641.36],
     [112.61,-640.17],[123.48,-636.88],[121.87,-631.57],[122.02,-631.53],
     [118.37,-619.82],[112.33,-621.63],[112.27,-621.43],[108.6,-622.53],
     [108.66,-622.73],[103.27,-624.38],[103.11,-623.88],[99.59,-624.94],
     [99.74,-625.43],[94.27,-627.08],[93.47,-624.21],[86.49,-626.29],
     [86.61,-626.83],[73.41,-630.88],[73.29,-630.42],[69.22,-631.62],
     [72.08,-640.99],[75.39,-640],[76.93,-645.17],[80.08,-644.21]];
   b.projections=[{kind:'stair',p:[[69.22,-631.62],[67.91,-632.03],[69.96,-638.76],[71.27,-638.35]]}];
 }
 // The OSM street walls of 12 and 14 stop about halfway up the measured
 // north slope. Extend that edge to its drip line within the VZD outline.
 if(b.i===659613554||b.i===659613551){
   const {angle,halfWidth,offset}=b.fit,tx=-Math.sin(angle),tz=Math.cos(angle);
   b.p=b.p.map(([x,z],i)=>{
     if(i!==0&&i!==3)return [x,z];
     const shift=offset+halfWidth-((x-b.x)*tx+(z-b.z)*tz);
     return [x+tx*shift,z+tz*shift];
   });
 }
 if(!b.address&&b.survey.address)b.address=b.survey.address;
 if(b.i===-64150030024001){
   // The west end on the register is wider than the standing building.
   // LAS and the dated frontal photo show a narrow gabled porch here.
   b.p=[[-9,-2.36],[-6,-2.36],[-6,-4.21],[5.8,-4.21],[5.8,-4.4],[15.4,-4.4],
     [15.4,4.34],[5.8,4.34],[5.8,4.21],[-6,4.21],[-6,2.36],[-9,2.36]]
     .map(([u,v])=>[b.x+u*Math.cos(b.a)-v*Math.sin(b.a),b.z+u*Math.sin(b.a)+v*Math.cos(b.a)]);
   b.name='Priekules baptistu baznīca';
 }
 if(b.i===-64150080012001)b.name='Priekules slimnīca';
 if(b===medicalWing)b.roofColor=[140,93,100];
}
if(survey.tiles.length){
 const remaining=town.trees.filter(([x,z])=>!survey.tiles.some(([a,b,c,d])=>x>=a&&x<c&&z>=b&&z<d));
 town.trees=survey.trees.concat(remaining);
}
// The open terrain data predates the new fire station.
town.trees=town.trees.filter(([x,z])=>{
 const u=(x-15.25)*.9803+(z+805.21)*.1974,v=(z+805.21)*.9803-(x-15.25)*.1974;
 // Retain the surveyed roadside tree line outside the narrow driveway.
 return !(u>-.5&&u<28&&v>-9&&v<34 || u>13&&u<22&&v>-18&&v<=-9);
});
const {roads,buildings,trees,streams,zones,bounds}=town;
export const route=roads.find(r=>r.k==='raceway').p;
export const points=[...new Set([0,2,4,7,10,13,16,19,21,24,27,29,route.length-1])].map(i=>route[i]);
export const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
export function inside(x,z,p){
 let b=false;
 for(let i=0,j=p.length-1;i<p.length;j=i++){
   const [u,v]=p[i],[a,c]=p[j];
   if((v>z)!=(c>z) && x<(a-u)*(z-v)/(c-v)+u) b=!b;
 }
 return b;
}
export function aabb(p){
 let x=1e7,z=1e7,X=-1e7,Z=-1e7;
 for(const [u,v] of p){x=Math.min(x,u);z=Math.min(z,v);X=Math.max(X,u);Z=Math.max(Z,v)}
 return [x,z,X,Z];
}
export function overlaps(rect,x,z,X,Z){
 return rect[0]<X && rect[1]<Z && rect[2]>x && rect[3]>z;
}
class Grid{
 constructor(){this.cells=new Map()}
 add(p,item,r){
  const [x,z,X,Z]=aabb(p);
  for(let i=Math.floor((x-r)/40);i<=Math.floor((X+r)/40);i++)for(let j=Math.floor((z-r)/40);j<=Math.floor((Z+r)/40);j++){
   const id=i*1000+j;
   if(!this.cells.has(id))this.cells.set(id,[]);
   this.cells.get(id).push(item);
  }
 }
 at(x,z){return this.cells.get(Math.floor(x/40)*1000+Math.floor(z/40))||[]}
}
const lanes=new Grid,solid=new Grid,wet=new Grid,barriers=new Grid,segments=[];
function segment(a,b,r){
 const dx=b[0]-a[0],dz=b[1]-a[1];
 return {a,b,r,dx,dz,inv:1/Math.max(.0001,dx*dx+dz*dz),dir:Math.atan2(dx,-dz)};
}
for(const r of roads){
 r.box=aabb(r.p);
 if(r.i===251816350)r.dirt=true;
 if(r.w<2)continue;
 for(let i=1;i<r.p.length;i++){
   const s=segment(r.p[i-1],r.p[i],r);
   lanes.add([s.a,s.b],s,24);
   segments.push(s);
 }
}
for(const b of buildings){
 b.box=aabb(b.p);b.edges=b.p.map((p,i)=>segment(p,b.p[(i+1)%b.p.length]));
 solid.add(b.p,b,4);
 for(const {p,embedded,kind} of b.projections||[]){
   if(embedded||kind==='steps')continue;
   solid.add(p,{i:b.i,p,box:aabb(p),survey:{outline:p},edges:p.map((a,i)=>segment(a,p[(i+1)%p.length]))},4);
 }
}
// Re-filter canopy points against the newly confirmed courtyard buildings
// before sharing them with the renderer and the collision grid.
town.trees=trees.filter(([x,z])=>!solid.at(x,z).some(b=>(b.i<0||b.survey.outline)&&(
  inside(x,z,b.p)||b.edges.some(s=>dist2(x,z,s)<1.3**2))));
// Preserve the variation of the other trees when pruning unsupported returns.
town.trees=town.trees.filter((tree,i)=>{
 const crown=crowns[tree[0]+','+tree[1]];
 tree.order=i;
 if(crown)tree.crown=crown;
 return !crown||crown[0]>0;
});
// Replace only the old canopy returns at the shop front. Keep the order
// keys so every other tree keeps its original species and orientation.
town.trees=town.trees.filter(([x,z])=>!(x===31.5&&z===-641.5||x===64.5&&z===-635.5||x===90.5&&z===-624.5||
  x===83.5&&z===-620.5||x===113.5&&z===-614.5||x===118.5&&z===-619.5));
for(const [x,z,height] of [[84.26,-623.78,6.6],[93.82,-621.27,6.1],[99.81,-619.78,6.5],
  [105.31,-618.43,6.2],[112.72,-616.58,6.3],[119.3,-614.94,5.9]]){
 town.trees.push(Object.assign([x,z,height],{pollard:true}));
}
town.trees.push(Object.assign([-161.1,-864.2,2.38],{spruce:true}));
town.trees.push(Object.assign([-164.1,-896.9,14.4],{spruce:true}));
export const trunks=town.trees.map(([x,z,height])=>addObstacle({
  kind:'tree',x,z,height,radius:clamp(height*.0135,.069,.48)
}));
export function registerFences(paths){
 for(const p of paths)for(let i=1;i<p.length;i++){
   barriers.add([p[i-1],p[i]],segment(p[i-1],p[i],null),3);
 }
}
// The visible spans register themselves as yielding obstacles in props.js.
// Fixed barriers (including parked cars) still use the solid barrier grid.
for(const [p,w] of streams)if(w>2)for(let i=1;i<p.length;i++)wet.add([p[i-1],p[i]],segment(p[i-1],p,w),5);
for(const [k,p] of zones)if(k==='water')wet.add(p,{p},2);
function nearestT(x,z,s){return clamp(((x-s.a[0])*s.dx+(z-s.a[1])*s.dz)*s.inv,0,1)}
function dist2(x,z,s){
 const t=nearestT(x,z,s);
 return (s.a[0]+s.dx*t-x)**2+(s.a[1]+s.dz*t-z)**2;
}
export function closest(x,z,all=false,filter=null){
 let best,score=Infinity,dist=Infinity;
 for (const s of all?segments:lanes.at(x,z)){
  if(filter&&!filter(s.r))continue;
  const d=Math.sqrt(dist2(x,z,s)),rank=d-s.r.w*.35;
  if(rank<score){score=rank;dist=d;best=s}
 }
 if(!best)return {d:Infinity,s:null,x,z};
 let t=nearestT(x,z,best);
 return {s:best,x:best.a[0]+best.dx*t,z:best.a[1]+best.dz*t,d:dist};
}
// The driveway through Zviedru vārti, in the building's own axes.
const ARCHWAY={i:627762242,x:-320.17,z:81.97,c:Math.cos(Math.PI/2-.2),s:Math.sin(Math.PI/2-.2)};
function archway(b,x,z,r){
 if(b.i!==ARCHWAY.i)return false;
 const u=x-ARCHWAY.x,v=z-ARCHWAY.z;
 return Math.abs(u*ARCHWAY.c-v*ARCHWAY.s)<1.97-r;
}
export const schoolLot=[[-502,49],[-486,47],[-479,33],[-462,32],[-455,41],[-450,51],[-446,57],[-502,54]];
export function blocked(x,z,r=.88,camera=false,includeMoving=true){
 if(x<bounds[0]+6||x>bounds[2]-6||z<bounds[1]+6||z>bounds[3]-6)return true;
 if(!camera&&(x+298.6)**2+(z-73)**2<(4.42+r)**2)return true;
 if(includeMoving&&occupied(x,z,r,camera))return true;
 if(!camera)for(const s of barriers.at(x,z))if(dist2(x,z,s)<(r+.055)**2){
   // Props suppress rails where an OSM driveway crosses the fence.
   const t=nearestT(x,z,s);
   const q=closest(s.a[0]+s.dx*t,s.a[1]+s.dz*t);
   if(!q.s||q.d>q.s.r.w*.5+.35)return true;
 }
 for(const b of solid.at(x,z))if(overlaps(b.box,x-r,z-r,x+r,z+r) && (inside(x,z,b.p)||b.edges.some(s=>dist2(x,z,s)<r*r))&&!archway(b,x,z,r))return true;
 if(!camera)for(const w of wet.at(x,z))if(w.p?inside(x,z,w.p):dist2(x,z,w)<(w.r*.45)**2){
   const q=closest(x,z);
   if(!q.s||q.d>q.s.r.w/2+1)return true;
 }
 return false;
}
export const places=[
 {name:'Zviedru vārti',x:-320.17,z:81.97,start:[-281,78],dir:-1.99},
 {name:'Luterāņu baznīca',x:-188,z:-284.41,start:[-258.4,-304.64],dir:1.745},
 {name:'Bijusī stacija',x:438.36,z:-438.07,start:[454.49,-492.84],dir:-2.691},
 {name:'Kultūras nams',x:-44,z:-515,start:[-86.04,-482.23],dir:.828},
 {name:'Priekules dome',x:78.22,z:-977.5,start:[62.08,-943.72],dir:.337},
 {name:'Vidusskola',x:-416,z:19,start:[-442.30,61.13],dir:.757},
 {name:'Autotrase “Līgo”',x:route[0][0],z:route[0][1],dir:Math.atan2(route[1][0]-route[0][0],route[0][1]-route[1][1])}
];
export const car={x:0,z:0,dir:0,speed:0,steer:0,slip:0,braking:false,gas:0,km:0,turn:0,spin:0,locked:false,kind:'bmw'};
export const addresses=new Map();
for(const b of buildings)if(b.address&&(!addresses.has(b.address)||addresses.get(b.address).l<b.l))addresses.set(b.address,b);
// Start on the addressed road if possible. Some blocks sit well behind it,
// so also consider public access roads on their side of the block.
export function addressStart(name){
 const b=addresses.get(name);
 if(!b)return null;
 const street=name.slice(0,name.lastIndexOf(' ')),options=[];
 for(const s of segments){
   if(s.r.w<3.1||s.r.circle||s.r.k==='raceway')continue;
   const d=Math.sqrt(dist2(b.x,b.z,s));
   if(d<210)options.push([s,d+(s.r.name===street?0:25)+(s.r.name?0:4)]);
 }
 options.sort((a,b)=>a[1]-b[1]);
 for(const [s] of options){
   const mid=nearestT(b.x,b.z,s);
   for(const offset of [0,-4,4,-10,10]){
     const t=clamp(mid+offset*Math.sqrt(s.inv),0,1);
     const x=s.a[0]+s.dx*t,z=s.a[1]+s.dz*t;
     if(closest(x,z).s?.r!==s.r||blocked(x,z,2))continue;
     const dir=s.dir,side=!s.r.one&&s.r.w>=5?s.r.w*.21:0;
     const u=x+Math.cos(dir)*side,v=z+Math.sin(dir)*side;
     if([-1.12,0,1.12].some(d=>blocked(u+d*Math.sin(dir),v-d*Math.cos(dir))))continue;
     return {x,z,dir,name};
   }
 }
 return null;
}
// Prefer long, unblocked sections and avoid starting directly at a junction.
export function streetStart(name){
 const choices=segments.filter(s=>s.r.name===name&&!s.r.circle&&!s.r.outside).sort((a,b)=>a.inv-b.inv);
 for(const s of choices)for(const t of [.5,.3,.7]){
   const x=s.a[0]+s.dx*t,z=s.a[1]+s.dz*t;
   if(closest(x,z).s?.r.name!==name||blocked(x,z,2))continue;
   return {x,z,dir:s.dir,name};
 }
 return null;
}
export function spawn(place,head){
 const [u,v]=place.start||[place.x,place.z];
 let q=closest(u,v,true,place===places[6]?r=>r.k==='raceway':null);
 let {x,z}=q,dir=place.dir??q.s.dir;
 if(head!=null&&!q.s.r.one&&Math.abs(wrap(head-dir))>Math.PI/2)dir+=Math.PI;
 if(!q.s.r.one && q.s.r.w>=5 && q.s.r.k!=='raceway'){
  x+=Math.cos(dir)*q.s.r.w*.21;z+=Math.sin(dir)*q.s.r.w*.21;
 }
 if(blocked(x,z,1.8)){x=q.x;z=q.z}
 Object.assign(car,{x,z,dir,steer:0,speed:0,slip:0,gas:0,braking:false,turn:0,spin:0,locked:false});
}
/** Places for `count` cars: this one, then others behind it, or ahead at a dead end. */
export function lineUp(count){
 const line=[[car.x,car.z,car.dir]];
 for(const back of [true,false]){
  let x=car.x,z=car.z,way=back?car.dir+Math.PI:car.dir,last=line[0];
  for(let n=0;n<count*9+40&&line.length<count;n++){
   const q=closest(x+Math.sin(way),z-Math.cos(way),false,r=>r.w>=3.5&&r.k!=='raceway');
   if(!q.s||q.d>6||n>4&&Math.hypot(q.x-x,q.z-z)<.3)break;
   x=q.x;z=q.z;if(Math.cos(q.s.dir-way)<0)way=q.s.dir+Math.PI;else way=q.s.dir;
   const dir=wrap(back?way+Math.PI:way),side=q.s.r.w>=5&&!q.s.r.one?q.s.r.w*.21:0;
   const u=x+Math.cos(dir)*side,v=z+Math.sin(dir)*side;
   if(Math.hypot(u-last[0],v-last[1])<6.4||line.some(p=>Math.hypot(u-p[0],v-p[1])<5))continue;
   if([-1.12,0,1.12].some(d=>blocked(u+d*Math.sin(dir),v-d*Math.cos(dir))))continue;
   last=[u,v,dir];line.push(last);
  }
 }
 return line;
}
export function surface(){
 const q=closest(car.x,car.z),r=q.s?.r;
 return {q,r,type:!r||q.d>r.w/2+.24?inside(car.x,car.z,schoolLot)?0:2:r.dirt?1:0};
}
/** Winter physics can be requested explicitly, which is how the tests run it. */
export function drive(dt,input,type,snow=winter){
 const c=car;c.locked=input.hand;
 if(snow){
  const abs=Math.abs(c.speed),sign=Math.sign(c.speed)||1,f=Math.sin(c.dir),g=-Math.cos(c.dir);
  const slope=(H(c.x+f,c.z+g)-H(c.x-f,c.z-g))*.5;
  return advance(c,dt,slide(c,dt,input,type,slope,drives[c.kind]),abs,sign);
 }
 const abs=Math.abs(c.speed),sign=Math.sign(c.speed),grass=type===2;
 const forward=input.forward,back=input.back,hand=input.hand;
 c.braking=hand||(forward&&c.speed<-.4)||(back&&c.speed>.4);
 c.gas=c.braking?0:forward||back?1:0;
 const grip=[1,.78,.665][type];
 let target=(+input.right- +input.left)*clamp(.65/(1+abs*abs*.0055),.09,.61);
 c.steer+=(target-c.steer)*(1-Math.exp(-dt*(target?7:11)));
 const f=Math.sin(c.dir),g=-Math.cos(c.dir),slope=(H(c.x+f,c.z+g)-H(c.x-f,c.z-g))*.5;
 let force=forward?7.2*drives[c.kind].boost*grip:back?-4.6*grip:0;
 if(c.braking)force=0;
 const drag=(hand?12:c.braking?14*grip:c.gas?.18:1.55)+abs*abs*[.0053,.009,.011][type]+(grass?abs*.041:0);
 let speed=c.speed+dt*(force-7*slope*Math.min(1,abs));
 speed=Math.sign(speed)*Math.max(0,Math.abs(speed)-dt*drag);
 c.speed=clamp(speed,-9,48);
 const yaw=clamp(c.speed*Math.tan(c.steer)/2.64,-1.7,1.7);
 const angle=-(hand?.52:1-grip)*yaw*clamp(abs/13,0,1);
 c.slip+=(angle-c.slip)*(1-Math.exp(-dt*(hand?4:7)));
 return advance(c,dt,dt*yaw*(hand?1.32:1),abs,sign);
}
// Turn and move the body, or undo the turn and rebound from a solid obstacle.
function advance(c,dt,turn,abs,sign){
 c.dir=wrap(c.dir+turn);
 const step=dt*c.speed,dx=Math.sin(c.dir+c.slip)*step,dz=-Math.cos(c.dir+c.slip)*step;
 const x=c.x+dx,z=c.z+dz;
 for(const off of [-1.12,0,1.12]){
  if(blocked(x+Math.sin(c.dir)*off,z-Math.cos(c.dir)*off,.88,false,false)){
    c.dir=wrap(c.dir-turn);
    c.speed=-sign*Math.min(abs*.18,3);c.slip=0;c.turn*=-.25;
    return abs;
  }
 }
 const impact=strike(c,x,z);
 if(impact<0){
   c.dir=wrap(c.dir-turn);c.turn*=-.25;
   return -impact;
 }
 c.x=x;c.z=z;c.km+=Math.hypot(dx,dz)*.001;
 return impact;
}
