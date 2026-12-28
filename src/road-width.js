// Roads are drawn wider than they are in Priekule, for easier driving. Houses, water,
// bridges and the roundabout stay as surveyed: next to them a road keeps, or tapers
// back to, its real width, which is in `r.real`. A road in pieces has its full line in `r.whole`.
import {island} from './roundabout.js';
import {getz} from './ditch.js';
import {foot,near,roundCorners,cornerAt} from './corners.js';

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

/** Sets the width of every road, in pieces where something stands close to it. */
export function widenRoads(town){
 const solid=near(32),REACH=6;
 const wall=(p,own=0,closed=false)=>{for(let i=closed?0:1;i<p.length;i++){const a=p.at(i-1),b=p[i];solid.add(a,b,REACH,{a,b,own})}};
 for(const b of town.buildings){
  wall(b.p,0,true);
  for(const {p,embedded,kind} of b.projections||[])if(!embedded&&kind!=='steps')wall(p,0,true);
 }
 for(const [p,w] of town.streams)if(w>2)wall(p,w/2);
 for(const [k,p] of town.zones)if(k==='water')wall(p,0,true);
 // Roads that run onto a bridge narrow down to it.
 const ends=town.roads.filter(r=>r.bridge&&r.w>2).flatMap(r=>[r.p[0],r.p.at(-1)]);
 function room(x,z,w){
  let half=w/2;
  for(const {a,b,own} of solid.at(x,z)){const [u,v]=foot(x,z,a,b);half=Math.min(half,Math.hypot(u-x,v-z)-own-WALL)}
  for(const [u,v,r] of fixed)if(Math.hypot(u-x,v-z)<r)return 0;
  for(const [u,v] of posts)half=Math.min(half,Math.hypot(u-x,v-z)-.75);
  if(ends.some(([u,v])=>Math.hypot(u-x,v-z)<2))return 0;
  return half*2;
 }
 town.roads=town.roads.flatMap(r=>{
  r.real=r.w;const wide=wanted(r);if(wide<=r.w)return [r];
  const at=[];
  for(let i=1;i<r.p.length;i++){
   const [a,b]=[r.p[i-1],r.p[i]],d=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.ceil(d/STEP));
   for(let k=i>1?1:0;k<=n;k++)at.push({p:k===0?a:k===n?b:[a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n],d:k?d/n:0,corner:k===0||k===n});
  }
  for(const s of at)s.w=Math.max(r.w,Math.min(wide,room(...s.p,wide)));
  for(let i=1;i<at.length;i++)at[i].w=Math.min(at[i].w,at[i-1].w+at[i].d*TAPER*2);
  for(let i=at.length-2;i>=0;i--)at[i].w=Math.min(at[i].w,at[i+1].w+at[i+1].d*TAPER*2);
  if(at.every(s=>s.w>wide-.05)){r.w=wide;return [r]}
  // Equal steps between the two widths. A few centimetres a side do not show.
  const steps=Math.ceil((wide-r.w)/FINE),level=w=>Math.floor((w-r.w)/(wide-r.w)*steps+1e-6),out=[];
  let piece=null;
  for(let i=1;i<at.length;i++){
   const l=Math.min(level(at[i-1].w),level(at[i].w));
   if(piece?.l!==l){out.push(piece={l,p:[at[i-1].p]})}
   if(at[i].corner||i===at.length-1||Math.min(level(at[i].w),level(at[i+1].w))!==l)piece.p.push(at[i].p);
  }
  return out.map(({l,p})=>({...r,p,whole:r.p,w:r.w+(wide-r.w)*l/steps}));
 });
 // Corners are rounded once the widths are known. They keep the same distance from walls and posts.
 roundCorners(town,(x,z)=>{
  let d=Infinity;
  for(const {a,b,own} of solid.at(x,z)){const [u,v]=foot(x,z,a,b);d=Math.min(d,Math.hypot(u-x,v-z)-own-.55)}
  for(const [u,v] of posts)d=Math.min(d,Math.hypot(u-x,v-z)-.4);
  return d;
 });
 const lanes=near(32);
 for(const r of town.roads)if(r.w>r.real)for(let i=1;i<r.p.length;i++)lanes.add(r.p[i-1],r.p[i],6,{r,a:r.p[i-1],b:r.p[i]});
 /** [x,z] moved straight away from the asphalt until `gap` metres from it, or null if already clear. */
 clear=(x,z,gap,least=0,round=true)=>{
  let X=x,Z=z;
  for(let n=0;n<4;n++){
   let worst=.004,to=null;
   for(const {r,a,b} of lanes.at(X,Z)){
    const [u,v]=foot(X,Z,a,b),d=Math.hypot(X-u,Z-v),miss=r.w/2+gap-d;
    if(d>=Math.max(.3,r.real/2+least)&&miss>worst){worst=miss;to=[(X-u)/d,(Z-v)/d]}
   }
   const c=cornerAt(X,Z,gap);
   if(c&&round){
    // Towards the centre of the arc, away from its asphalt.
    const d=Math.hypot(c.c[0]-X,c.c[1]-Z),m=d-c.R+gap;
    if(m>worst){worst=m;to=[(c.c[0]-X)/d,(c.c[1]-Z)/d]}
   }
   if(!to)break;X+=to[0]*worst;Z+=to[1]*worst;
  }
  return X===x&&Z===z?null:[X,Z];
 };
 // Footpaths beside the road move out with its edge. Where they cross it they stay.
 for(const r of town.roads)if(r.w<2&&!r.bridge)r.p=r.p.map(p=>{
  const q=clear(...p,PATH/2+.1,-.5,false); // round a corner the paving follows the kerb
  return q&&!solid.at(...q).some(({a,b,own})=>{const [u,v]=foot(...q,a,b);return Math.hypot(u-q[0],v-q[1])<own+PATH/2+.1})?q:p;
 });
}
let clear=()=>null;
/** Trunks, shrubs, hedges and fences that the wider asphalt reaches stand a little further out. */
export function clearRoads(town){
 const move=(x,z,r)=>clear(x,z,KERB+r,-1)||[x,z];
 for(const t of town.trees)[t[0],t[1]]=move(t[0],t[1],Math.min(.48,t[2]*.0135));
 const {streetYards:y,lowPlants:low}=town,line=p=>p.map(([x,z])=>move(x,z,.4));
 town.streetYards={...y,shrubs:y.shrubs.map(([x,z,h,r,...rest])=>[...move(x,z,r*.6),h,r,...rest]),fences:y.fences.map(([id,p,...rest])=>[id,line(p),...rest])};
 town.lowPlants={...low,rows:low.rows.map(([x,z,u,v,h,r,...rest])=>[...move(x,z,r),...move(u,v,r),h,r,...rest])};
 town.fences=town.fences.map(line);
}
