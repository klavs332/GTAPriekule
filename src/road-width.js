// Roads are drawn wider than they are in Priekule, for easier driving. Houses, water,
// bridges and the roundabout stay as surveyed: next to them a road keeps, or tapers
// back to, its real width, which is in `r.real`. A road in pieces has its full line in `r.whole`.
import {island} from './roundabout.js';
import {getz} from './ditch.js';
import {near,roundCorners,cornerAt} from './corners.js';

/** Metres for each kind of road. Yards, tracks, the circle and the race track stay as they are, except where `r.wide` asks for more. */
const target={primary:9.4,secondary:9,unclassified:7.4,residential:7.4,living_street:5.4};
const STEP=4,WALL=.9,TAPER=.12,FINE=.4,KERB=.35,PATH=1.55;
// Hand-drawn places: the arms of the roundabout with their crossings, the crossing in Galvenā iela, the car in the ditch and a parked row.
const fixed=[[island.x,island.z,50],[getz.x,getz.z,16],[-174,-856.65,6],[403,849,16],
 // Bus bays, their boarding strips and a crossing, all placed by hand.
 [-399,84,24],[-302.4,151.3,26],[-281.4,175.5,26],[-184.55,-845.04,6],[-197,-526,8]];
// Bus shelters, signs and kiosks standing beside the road. The asphalt ends in front of them.
const posts=[[-216.93,-308.42],[-192.2,-395.15],[-194.61,-768.95],[-195.01,-770.56],[-133.24,-701.37],[-148.58,-716.62],
 [469.17,-442.38],[1272.95,-254.43],[1268.59,-274.82],[1273.1,-272.27],[-1086.55,1055.25],[-1059.22,1032.79]];

const wanted=r=>r.circle||r.bridge?r.w:Math.max(r.w,r.wide||target[r.k]||0);
/** How far [x,z] is from the line a-b. Beyond `near` it is Infinity: a rough look settles that, and Math.hypot leaves garbage behind. */
function off(x,z,a,b,near=Infinity){
 const m=a[0],n=a[1],dx=b[0]-m,dz=b[1]-n,t=Math.min(1,Math.max(0,((x-m)*dx+(z-n)*dz)/(dx*dx+dz*dz||1))),u=m+dx*t-x,v=n+dz*t-z;
 return near<0||u*u+v*v>near*near*1.000001?Infinity:Math.hypot(u,v);
}

let solid=null,lanes=null; // what stands beside the streets and the widened streets themselves, only until clearRoads()
/** The room round [x,z] up to `free` metres, when a wall keeps `wall` metres of it and a post `post`. */
function space(x,z,free,wall,post){
 const list=solid.at(x,z);
 for(let i=0;i<list.length;i++){const {a,b,own}=list[i];free=Math.min(free,off(x,z,a,b,free+own+wall)-own-wall)}
 for(let i=0;i<posts.length;i++){const u=posts[i][0]-x,v=posts[i][1]-z,near=free+post;if(near>=0&&u*u+v*v<=near*near*1.000001)free=Math.min(free,Math.hypot(u,v)-post)}
 return free;
}
/** Sets the width of every road, in pieces where something stands close to it. */
export function widenRoads(town){
 const REACH=6;solid=near(32);
 const wall=(p,own=0,closed=false)=>{for(let i=closed?0:1;i<p.length;i++){const a=p.at(i-1),b=p[i];solid.add(a,b,REACH,{a,b,own})}};
 for(const b of town.buildings){
  wall(b.p,0,true);
  for(const {p,embedded,kind} of b.projections||[])if(!embedded&&kind!=='steps')wall(p,0,true);
 }
 for(const [p,w] of town.streams)if(w>2)wall(p,w/2);
 for(const [k,p] of town.zones)if(k==='water')wall(p,0,true);
 // Roads that run onto a bridge narrow down to it.
 const ends=town.roads.filter(r=>r.bridge&&r.w>2).flatMap(r=>[r.p[0],r.p.at(-1)]);
 const within=(x,z,u,v,r)=>(u-x)**2+(v-z)**2<r*r*1.000001&&Math.hypot(u-x,v-z)<r;
 function room(x,z,w){
  for(let i=0;i<fixed.length;i++)if(within(x,z,fixed[i][0],fixed[i][1],fixed[i][2]))return 0;
  for(let i=0;i<ends.length;i++)if(within(x,z,ends[i][0],ends[i][1],2))return 0;
  return space(x,z,w/2,WALL,.75)*2;
 }
 // One street after another in the same list: every few metres a place, how far it is from the one before, whether the map has a corner there and how wide the street may be.
 const at=[],pt=s=>s.p||=[s.x,s.z];let count=0;
 const add=(p,x,z,d,corner)=>{const s=at[count++]??={p:null,x:0,z:0,d:0,w:0,corner:false};s.p=p;s.x=x;s.z=z;s.d=d;s.corner=corner};
 town.roads=town.roads.flatMap(r=>{
  r.real=r.w;const wide=wanted(r);if(wide<=r.w)return [r];
  count=0;
  for(let i=1;i<r.p.length;i++){
   const a=r.p[i-1],b=r.p[i],d=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.ceil(d/STEP));
   for(let k=i>1?1:0;k<=n;k++){
    const p=k===0?a:k===n?b:null;
    add(p,p?p[0]:a[0]+(b[0]-a[0])*k/n,p?p[1]:a[1]+(b[1]-a[1])*k/n,k?d/n:0,!!p);
   }
  }
  const last=count-1;let all=true;
  for(let i=0;i<=last;i++){const s=at[i];s.w=Math.max(r.w,Math.min(wide,room(s.x,s.z,wide)))}
  for(let i=1;i<=last;i++)at[i].w=Math.min(at[i].w,at[i-1].w+at[i].d*TAPER*2);
  for(let i=last-1;i>=0;i--)at[i].w=Math.min(at[i].w,at[i+1].w+at[i+1].d*TAPER*2);
  for(let i=0;i<=last;i++)if(!(at[i].w>wide-.05))all=false;
  if(all){r.w=wide;return [r]}
  // Equal steps between the two widths. A few centimetres a side do not show.
  const steps=Math.ceil((wide-r.w)/FINE),level=w=>Math.floor((w-r.w)/(wide-r.w)*steps+1e-6),out=[];
  let piece=null;
  for(let i=1;i<=last;i++){
   const l=Math.min(level(at[i-1].w),level(at[i].w));
   if(piece?.l!==l){out.push(piece={l,p:[pt(at[i-1])]})}
   if(at[i].corner||i===last||Math.min(level(at[i].w),level(at[i+1].w))!==l)piece.p.push(pt(at[i]));
  }
  return out.map(({l,p})=>({...r,p,whole:r.p,w:r.w+(wide-r.w)*l/steps}));
 });
 // Corners are rounded once the widths are known. They keep the same distance from walls and posts.
 roundCorners(town,(x,z)=>space(x,z,Infinity,.55,.4));
 lanes=near(32);
 for(const r of town.roads)if(r.w>r.real)for(let i=1;i<r.p.length;i++)lanes.add(r.p[i-1],r.p[i],6,{r,a:r.p[i-1],b:r.p[i]});
 // Footpaths beside the road move out with its edge. Where they cross it they stay.
 for(const r of town.roads)if(r.w<2&&!r.bridge)r.p=r.p.map(p=>{
  const q=clear(p[0],p[1],PATH/2+.1,-.5,false); // round a corner the paving follows the kerb
  return q&&!solid.at(...q).some(({a,b,own})=>off(q[0],q[1],a,b)<own+PATH/2+.1)?q:p;
 });
}
/** [x,z] moved straight away from the asphalt until `gap` metres from it, or null if already clear. */
function clear(x,z,gap,least=0,round=true){
 let X=x,Z=z;
 for(let n=0;n<4;n++){
  let worst=.004,dx=0,dz=0,any=false;
  const list=lanes.at(X,Z);
  for(let i=0;i<list.length;i++){
   const {r,a,b}=list[i],m=a[0],o=a[1],p=b[0]-m,q=b[1]-o,t=Math.min(1,Math.max(0,((X-m)*p+(Z-o)*q)/(p*p+q*q||1)));
   const u=X-(m+p*t),v=Z-(o+q*t),near=r.w/2+gap-worst;
   if(near<0||u*u+v*v>near*near*1.000001)continue;
   const d=Math.hypot(u,v),miss=r.w/2+gap-d;
   if(d>=Math.max(.3,r.real/2+least)&&miss>worst){worst=miss;dx=u/d;dz=v/d;any=true}
  }
  const c=cornerAt(X,Z,gap);
  if(c&&round){
   // Towards the centre of the arc, away from its asphalt.
   const d=Math.hypot(c.c[0]-X,c.c[1]-Z),m=d-c.R+gap;
   if(m>worst){worst=m;dx=(c.c[0]-X)/d;dz=(c.c[1]-Z)/d;any=true}
  }
  if(!any)break;X+=dx*worst;Z+=dz*worst;
 }
 return X===x&&Z===z?null:[X,Z];
}
/** Trunks, shrubs, hedges and fences that the wider asphalt reaches stand a little further out. */
export function clearRoads(town){
 const move=(x,z,r)=>clear(x,z,KERB+r,-1)||[x,z];
 for(const t of town.trees){const to=clear(t[0],t[1],KERB+Math.min(.48,t[2]*.0135),-1);if(to){t[0]=to[0];t[1]=to[1]}}
 const {streetYards:y,lowPlants:low}=town,line=p=>p.map(([x,z])=>move(x,z,.4));
 town.streetYards={...y,shrubs:y.shrubs.map(([x,z,h,r,...rest])=>[...move(x,z,r*.6),h,r,...rest]),fences:y.fences.map(([id,p,...rest])=>[id,line(p),...rest])};
 town.lowPlants={...low,rows:low.rows.map(([x,z,u,v,h,r,...rest])=>[...move(x,z,r),...move(u,v,r),h,r,...rest])};
 town.fences=town.fences.map(line);
 solid=lanes=null; // nobody asks them any more
}
