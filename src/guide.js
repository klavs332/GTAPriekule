// The way of a race painted on the road ahead: a soft band with arrows along the
// line the opponents drive. It lies on the triangles of the ground, a few centimetres up.
// Walls with arrows stand on the outside of every sharper bend, seen long before the bend itself.
import * as T from 'three';
import {roadHeight} from './height.js';
import {arrowWall,wallMaterial,wallShape} from './arrow-wall.js';
import {lineBits,whole} from './rivals.js';
import {iceWidth,PACKED_ICE} from './gramzda-ice.js';
import {surface,blocked} from './town.js';
import {winter} from './season.js';
import {gripOn} from './dynamics.js';
import {specs} from './specs.js';
import {onDam} from './dambja-dam.js';
const STEP=2,HALF=.75,ACROSS=3;
/** Metres of road that carry arrows: a little more at speed. */
export const reach=speed=>150+Math.min(45,Math.abs(speed))*1.9;
// Everything slow in here is a generator with a name on -Bits, so that a phone can do it in pieces between two frames. The
// functions without it do the same at once.

// Points a metre apart on a smooth curve through `list`, the first at `from` metres.
function* smoothBits(list){
 const out=[],at=i=>list[Math.max(0,Math.min(list.length-1,i))],on=(a,b,c,d,t)=>b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a)));let far=0,last=null;
 for(let i=0;i<list.length-1;i++){
  const a=at(i-1),b=at(i),c=at(i+1),d=at(i+2),n=Math.max(1,Math.round(Math.hypot(c[0]-b[0],c[1]-b[1])));
  for(let k=0;k<n||k===n&&i===list.length-2;k++){
   const t=k/n,x=on(a[0],b[0],c[0],d[0],t),z=on(a[1],b[1],c[1],d[1],t);
   if(last)far+=Math.hypot(x-last[0],z-last[1]);
   out.push(last=[x,z,far]);
  }
  yield;
 }
 return out;
}
const smooth=list=>whole(smoothBits(list));
const paths=new WeakMap();
/** The path of a race from the grid to the finish line, [x,z,metres]. Its metres are those of `race.left`. */
export const racePath=route=>paths.get(route)||whole(pathBits(route));
function* pathBits(route){
 if(!paths.has(route)){
  const {x,z,cx,cz}=yield* lineBits(route),list=[],back=new Float64Array(route.last+1);
  // Where the opponents cut a corner with their inner wheels, see CUT in rivals.js, the arrows stay on the road: `back` metres off the line, coming and going gently.
  // Between two tips of grass on either side, a few metres apart, the nearer one counts.
  const near=new Float64Array(route.last+1).fill(99);
  if(route.lanes)for(let i=0;i<=route.last;i++){
   for(const s of [-1,1]){
    let d=0;while(d<.8&&[0,.33,.67].some(t=>surface({x:x[i]+(x[i+1]-x[i])*t+cx[i]*s*(HALF+.15-d),z:z[i]+(z[i+1]-z[i])*t+cz[i]*s*(HALF+.15-d)}).type===2))d+=.1;
    if(d)for(let k=Math.max(0,i-8);k<=Math.min(route.last,i+8);k++){const far=Math.abs(k-i),by=-s*d*Math.min(1,(9-far)/7);if(by*back[k]<0?far<near[k]:Math.abs(by)>Math.abs(back[k]))back[k]=by;near[k]=Math.min(near[k],far)}
   }
   if(i%64===63)yield;
  }
  for(let i=0;i<=route.last;i++)list.push([x[i]+cx[i]*back[i],z[i]+cz[i]*back[i]]);
  // The tight line is a little shorter than the road, so count in metres of the road.
  const path=yield* smoothBits(list),marks=[0];
  for(let i=1;i<list.length;i++)marks.push(marks[i-1]+Math.max(1,Math.round(Math.hypot(list[i][0]-list[i-1][0],list[i][1]-list[i-1][1]))));
  for(let i=1;i<marks.length;i++)for(let k=marks[i-1];k<=marks[i];k++)path[k][2]=(i-1+(k-marks[i-1])/(marks[i]-marks[i-1])-route.first)*STEP;
  if(!paths.has(route))paths.set(route,path); // whoever was quicker
 }
 return paths.get(route);
}
/** The first point of the path from `m` metres on, or `past` them; its length when there is none. */
function after(path,m,past=false){
 let a=0,b=path.length;while(a<b){const c=a+b>>1,at=path[c][2];if(past?at<=m:at<m)a=c+1;else b=c}
 return a;
}
/** Where the car is on the path, in metres, looking only between `from` and `to`. */
export function progress(path,x,z,from,to){
 let best=Infinity,at=from;
 for(let i=after(path,from);i<path.length&&path[i][2]<=to;i++){
  const p=path[i],d=(p[0]-x)**2+(p[1]-z)**2;if(d<best){best=d;at=p[2]}
 }
 return at;
}
// The way back to a gate that was missed: down the middle of the road from far behind the gate to a little past its flags.
const backs=new WeakMap();
function backPath(route,gate){
 if(!backs.has(route))backs.set(route,new Map());
 const known=backs.get(route),end=Math.max(0,gate-8);
 if(!known.has(gate)){
  const list=route.track.slice(end,gate+201).map(([x,z])=>[x,z]).reverse();
  known.set(gate,smooth(list));
 }
 return known.get(gate);
}
/** The arrows of a running race(), or null when there is none and after the finish. */
export function raceCourse(race){
 if(!race||race.state==='done'||race.state==='home')return null;
 const lost=race.missed;
 if(lost){
  // `plain`: no bends are told on the way back. `back`: so many metres of it also lie on the far side of the car, for whoever still drives away.
  const path=backPath(race.route,lost.gate),at=path.at(-1)[2]-(lost.at-Math.max(0,lost.gate-8))*STEP;
  return {path,from:at-30,to:at+30,plain:true,back:70};
 }
 if(race.route.leg){const {route,at}=race.route.leg(race.left);return {path:racePath(route),from:at-24,to:at+12}}
 const at=race.route.length-race.left;return {path:racePath(race.route),from:at-24,to:at+12};
}
/** The arrows of the time trial: along the track, the car between two checkpoints. */
export function trialCourse(track,points,next){
 if(!paths.has(track)){
  // The checkpoints are corners of the track itself, and it passes them in order.
  const path=smooth(track),marks=[];let k=0;
  for(const [x,z] of points){while(k<path.length-1&&Math.hypot(path[k][0]-x,path[k][1]-z)>.01)k++;marks.push(path[k][2]);if(marks.length<points.length)k++}
  paths.set(track,{path,marks});
 }
 const {path,marks}=paths.get(track);
 return {path,from:marks[next-1]-6,to:marks[next]+6};
}
/** Three points across the road at every metre, for the mesh and for the tests. */
export const ribbon=path=>whole(ribbonBits(path));
// The dam of Dambja iela has sharper edges than any other street, there the arrows lie 2 cm higher, or its crest would show through them.
function* ribbonBits(path){
 const height=roadHeight(),many=path.length*ACROSS,pos=new Float32Array(many*3),along=new Float32Array(many*2),index=new (many>65535?Uint32Array:Uint16Array)(Math.max(0,path.length-1)*(ACROSS-1)*6);let q=0;
 for(let i=0;i<path.length;i++){
  if(i%16===15)yield;
  const [x,z,m]=path[i],[ax,az]=path[Math.max(0,i-1)],[bx,bz]=path[Math.min(path.length-1,i+1)],n=Math.hypot(bx-ax,bz-az)||1,dx=(bx-ax)/n,dz=(bz-az)/n;
  for(let j=0;j<ACROSS;j++){
   const side=j-1,u=x-dz*side*HALF,v=z+dx*side*HALF,k=i*ACROSS+j;
   pos[k*3]=u;pos[k*3+1]=height(u,v)+(onDam(u,v)?.07:.05);pos[k*3+2]=v;along[k*2]=m;along[k*2+1]=side;
   if(i&&j){index[q++]=k-ACROSS-1;index[q++]=k-1;index[q++]=k;index[q++]=k-ACROSS-1;index[q++]=k;index[q++]=k-ACROSS}
  }
 }
 return {pos,along,index};
}

const G=9.81,TOP=99;
/** The ground under every metre of the path; the same for every car. */
const grounds=new WeakMap();
const groundOf=path=>grounds.get(path)||whole(groundBits(path));
function* groundBits(path){
 if(!grounds.has(path)){
  const height=roadHeight(),list=[];
  for(let i=0;i<path.length;i++){
   if(i%16===15)yield;
   const [x,z]=path[i],a=path[Math.max(0,i-4)],b=path[Math.min(path.length-1,i+4)],d=Math.hypot(b[0]-a[0],b[1]-a[1])||1;
   // How sharply the line turns, over some ten metres so that small kinks of the survey do not count.
   const p=path[Math.max(0,i-5)],q=path[Math.min(path.length-1,i+5)],u=[x-p[0],z-p[1]],v=[q[0]-x,q[1]-z],l=Math.hypot(...u)+Math.hypot(...v);
   const turn=l>6?Math.abs(Math.atan2(u[0]*v[1]-u[1]*v[0],u[0]*v[0]+u[1]*v[1])):0;
   list.push({type:surface({x,z}).type,climb:(height(b[0],b[1])-height(a[0],a[1]))/d,bend:turn/Math.max(1,l/2)});
  }
  grounds.set(path,list);
 }
 return grounds.get(path);
}
/**
 * For every metre of the path two speeds in m/s, [prepare, brake]: up to the first the car may simply
 * carry on, above the second it has to be on the brakes already to make the bends that follow.
 */
export const paces=(path,spec=specs.bmw,snow=winter,ground=groundOf(path))=>whole(paceBits(path,spec,snow,ground));
function* paceBits(path,spec,snow,ground){
 const n=path.length,out=new Float32Array(n*2),holds=[]; // by the kind of ground
 // The share of the grip in bends and under braking. A second of reaction makes up most of the difference.
 for(const [k,corner,slow] of [[0,.80,.36],[1,.92,.80]]){
  let next=TOP;
  for(let i=n-1;i>=0;i--){
   if(i%256===255)yield;
   const {type,climb,bend}=ground[i],mu=holds[type]??=gripOn(spec.tyre,type,snow),far=i<n-1?Math.hypot(path[i+1][0]-path[i][0],path[i+1][1]-path[i][1]):0;
   const used=Math.min(.9,next*next*bend/(mu*G)),brake=Math.min(mu*G,spec.brakes.force/spec.mass.kg)*slow*Math.sqrt(1-used*used)+G*climb;
   next=Math.min(TOP,Math.sqrt(corner*mu*G/Math.max(bend,1e-4)),Math.sqrt(next*next+2*Math.max(.3,brake)*far));
   out[i*2+k]=next;
  }
 }
 return out;
}

const planned=new WeakMap();
/**
 * The places where this car has to brake when it is driven flat out: {from,to} in metres, from the last moment for
 * the brakes to the slowest place. They stay put on the road, however fast the car comes this time.
 */
export const stops=(path,spec=specs.bmw)=>planned.get(path)?.get(spec)||whole(stopBits(path,spec));
function* stopBits(path,spec){
 let cars=planned.get(path);if(!cars)planned.set(path,cars=new Map());
 if(cars.has(spec))return cars.get(spec);
 const limit=yield* paceBits(path,spec,winter,yield* groundBits(path)),power=Math.max(...spec.engine.torque.map(([rpm,nm])=>rpm*nm))*Math.PI/30*.85,m=spec.mass.kg,list=[];
 let v=1,now=null;
 for(let i=1;i<path.length;i++){
  if(i%256===255)yield;
  const far=Math.hypot(path[i][0]-path[i-1][0],path[i][1]-path[i-1][1]),pull=Math.min(4.5,power/(m*Math.max(4,v)))-.42*v*v/m-.15,free=Math.sqrt(Math.max(1,v*v+2*pull*far)),most=limit[i*2+1];
  if(most<v-1e-3){if(!now)now={a:i-1,fast:v};now.b=i;v=most}
  else{
   v=Math.min(free,most);
   // A few metres without the brakes do not end it.
   if(now&&i-now.b>8){if(now.fast-limit[now.b*2+1]>3)list.push(now);now=null}
  }
 }
 if(now&&now.fast-limit[now.b*2+1]>3)list.push(now);
 const out=list.map(({a,b})=>({from:path[a][2],to:path[b][2]}));out.limit=limit;cars.set(spec,out);return out;
}
export const WIDEST=14,TIGHTEST=2.2,FAR=150;
/** Metres from one arrow to the next, `left` metres before the brakes. */
export const spacing=left=>{const t=Math.min(1,Math.max(0,left/FAR));return TIGHTEST+(WIDEST-TIGHTEST)*t**.8};
/** For every metre of the path [arrows so far, metres between them here]. */
export const beats=(path,list)=>whole(beatBits(path,list));
function* beatBits(path,list){
 const out=new Float32Array(path.length*2);let k=0,count=0;
 for(let i=0;i<path.length;i++){
  if(i%128===127)yield;
  const m=path[i][2];while(k<list.length&&m>list[k].to)k++;
  // After a bend they spread again over a few metres.
  const next=k<list.length?spacing(list[k].from-m):WIDEST,left=k?TIGHTEST+(m-list[k-1].to)*.6:WIDEST,gap=Math.min(next,left);
  if(i)count+=(m-path[i-1][2])/gap;
  out[i*2]=count;out[i*2+1]=gap;
 }
 return out;
}
const bendsOf=new WeakMap(),specOf=car=>car.spec||specs[car.kind]||specs.bmw;
/**
 * The bends of a path a driver has to know about: {from,apex,to} in metres, way 1 to the right and -1 to the left,
 * angle in degrees, radius at the tightest place, and level 1 (gentle), 2 or 3 (sharp).
 */
export const bends=path=>bendsOf.get(path)||whole(bendBits(path));
function* bendBits(path){
 if(bendsOf.has(path))return bendsOf.get(path);
 const n=path.length,turn=new Float64Array(n);
 for(let i=0;i<n;i++){
  if(i%64===63)yield;
  const [x,z]=path[i],p=path[Math.max(0,i-5)],q=path[Math.min(n-1,i+5)],a=x-p[0],b=z-p[1],c=q[0]-x,d=q[1]-z,l=Math.hypot(a,b)+Math.hypot(c,d);
  if(l>6)turn[i]=Math.atan2(a*d-b*c,a*c+b*d)/(l/2);
 }
 const found=[];let now=null;
 for(let i=0;i<n;i++){
  if(Math.abs(turn[i])<1/80)continue;
  const way=Math.sign(turn[i]);
  // A short breath in the middle does not make two bends of one, but whoever drives in a full circle hears of it twice.
  if(now&&now.way===way&&i-now.b<9&&Math.abs(now.sum)<4.2)now.b=i;else found.push(now={way,a:i,b:i,top:i,sum:0});
  now.sum+=turn[i]*(i?Math.hypot(path[i][0]-path[i-1][0],path[i][1]-path[i-1][1]):0);
  if(Math.abs(turn[i])>Math.abs(turn[now.top]))now.top=i;
 }
 const list=[];
 for(const {way,a,b,top} of found){
  let sum=0;for(let i=a;i<=b;i++)sum+=turn[i]*(i?Math.hypot(path[i][0]-path[i-1][0],path[i][1]-path[i-1][1]):0);
  const angle=Math.abs(sum)*180/Math.PI,radius=1/Math.abs(turn[top]);
  if(angle<(radius<50?12:20)||radius>62)continue; // past the middle of a roundabout he hardly turns, but brakes he must
  list.push({way,angle,radius,level:radius<22.5&&angle>70?3:radius<34&&angle>30?2:1,a,b,from:path[a][2],apex:path[top][2],to:path[b][2]});
 }
 bendsOf.set(path,list);return list;
}
/** The bend that comes next, with the metres to it, or null when none is near or in a drift. It counts until its tightest place.
 * `patient`: also null as long as guide() is still working it out, instead of doing it here and now. */
export function nextBend(course,car,patient=false){
 if(!course||course.plain)return null;
 const {path}=course,spec=specOf(car);if(patient&&!(bendsOf.has(path)&&planned.get(path)?.has(spec)))return null;
 const at=progress(path,car.x,car.z,course.from,course.to),next=bends(path).find(b=>b.apex>at);
 if(!next)return null;
 // The metres to the brakes, where this bend needs them. `late`: too fast to go on without them.
 const plan=stops(path,spec),here=after(path,at),stop=plan.find(s=>s.to>next.from-25&&s.from<next.apex&&s.to>=at),left=Math.max(0,(stop?stop.from:next.from)-at);
 return left<Math.min(220,Math.max(90,Math.abs(car.speed)*7))?{...next,left,stop:!!stop,late:here<path.length&&car.speed>plan.limit[here*2]}:null;
}
const CLEAR=3.6,LAP=3; // metres from the line at least; so much earlier than the bend the wall begins, and later it ends
/**
 * The walls on the outside of the sharper bends, a point for every metre or two of the way: {x,z,i,bend}. Two in a row whose `i` is
 * no more than 2 apart are joined. Nobody can hit them, but they never stand on the line itself.
 */
export const boards=path=>whole(boardBits(path));
function* boardBits(path){
 const list=[];
 for(const bend of yield* bendBits(path)){
  if(bend.level<2)continue;
  const {a,b,way}=bend,row=[];
  for(let i=Math.max(0,a-LAP);i<=Math.min(path.length-1,b+LAP);i+=2){
   yield;
   const [x,z]=path[i],p=path[Math.max(0,i-2)],q=path[Math.min(path.length-1,i+2)],l=Math.hypot(q[0]-p[0],q[1]-p[1])||1;
   // To the outside of the bend, just past the edge of the road. Straight on at a junction ten metres are enough.
   const ox=way*(q[1]-p[1])/l,oz=-way*(q[0]-p[0])/l;let d=CLEAR;
   const reach=winter&&surface({x,z}).type===PACKED_ICE?iceWidth+1:10;
   while(d<reach&&surface({x:x+ox*d,z:z+oz*d}).type!==2)d+=.5;
   d+=.7;while(d>CLEAR&&blocked(x+ox*d,z+oz*d,1,false,true,winter))d-=.5;
   row.push({x,z,ox,oz,d,i});
  }
  // An even line: where one point had to come closer its neighbours do, too.
  for(let k=1;k<row.length;k++)row[k].d=Math.min(row[k].d,row[k-1].d+1);
  for(let k=row.length-2;k>=0;k--)row[k].d=Math.min(row[k].d,row[k+1].d+1);
  for(const {x,z,ox,oz,d,i} of row){
   yield;
   const u=x+ox*d,v=z+oz*d;
   if(!blocked(u,v,1,false,true,winter)&&path.every(([s,t])=>(s-u)**2+(t-v)**2>=(CLEAR-.4)**2))list.push({x:u,z:v,i,bend});
  }
 }
 return list;
}
function* boardShape(path){
 const runs=[];let last=null;
 for(const p of yield* boardBits(path)){
  if(!last||last.bend!==p.bend||p.i-last.i>2)runs.push({points:[],span:[p.bend.from,p.bend.to,p.bend.level]});
  runs.at(-1).points.push([p.x,p.z]);last=p;
 }
 yield;return wallShape(runs,roadHeight());
}

/**
 * The meshes of the last few paths, the latest at the end: the way back to a gate does not throw away the course itself.
 * `want` is the car they should be coloured for, `spec` the one they are.
 */
const KEPT=4,shapes=new Map();let latest=null;
function shapeOf(path,plain=false){
 if(latest?.path===path)return latest;
 latest=shapes.get(path)||{path,plain,want:null,spec:null,geo:null,signs:null,job:null};shapes.delete(path);shapes.set(path,latest);
 for(const [old,s] of shapes)if(shapes.size>KEPT){shapes.delete(old);s.geo?.dispose();s.signs?.dispose()}
 return latest;
}
function* shapeBits(s){
 const {path,plain,want:spec}=s,n=path.length*ACROSS;
 if(!s.geo){
  const {pos,along,index}=yield* ribbonBits(path),geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.BufferAttribute(pos,3));geo.setAttribute('along',new T.BufferAttribute(along,2));geo.setIndex(new T.BufferAttribute(index,1));
  for(const name of ['pace','beat'])geo.setAttribute(name,new T.BufferAttribute(new Float32Array(n*2),2));
  if(!plain)s.signs=yield* boardShape(path);
  s.geo=geo;
 }
 // Another car stops and corners differently. The colours themselves are worked out on the graphics card.
 // In a drift nobody brakes for the bends, so there the arrows only show the way.
 const plan=plain?null:yield* stopBits(path,spec),rhythm=plain?null:yield* beatBits(path,plan),{pace,beat}=s.geo.attributes;
 for(let k=0;k<n;k++){
  const i=k/ACROSS|0;
  pace.array[k*2]=plan?plan.limit[i*2]:TOP;pace.array[k*2+1]=plan?plan.limit[i*2+1]:TOP;
  beat.array[k*2]=rhythm?rhythm[i*2]:path[i][2]/5;beat.array[k*2+1]=rhythm?rhythm[i*2+1]:5;
 }
 pace.needsUpdate=beat.needsUpdate=true;s.spec=spec;
}
/** Goes on with the mesh of a path for about `ms`. True when it is finished. */
function work(s,ms){
 const end=performance.now()+ms;
 while(s.spec!==s.want){s.job??=shapeBits(s);if(s.job.next().done)s.job=null;if(performance.now()>=end)break}
 return s.spec===s.want;
}
function* readyBits(route,spec){
 // The opponents take the Joker in different laps, each on a line of his own.
 if(route.legs){for(const leg of route.legs)yield* readyBits(leg,spec);for(const r of route.joker?.penalty?route.joker.routes:[])yield* lineBits(r);return}
 const s=shapeOf(yield* pathBits(route));s.want=spec;while(!work(s,0))yield;
}
/** The same at once, for pictures. */
export const finish=({path,plain=false},car)=>{const s=shapeOf(path,plain);s.want=specOf(car);work(s,Infinity)};
const underway=new Set();
/**
 * Works out everything for the arrows of this route while there is still time: in pieces of `ms`, so that nothing stutters
 * meanwhile. `line`: only the way of the opponents, for a drag, which has no arrows.
 */
export function prepare(route,car,{ms=8,line=false}={}){
 if(underway.has(route))return;
 const job=line?lineBits(route):readyBits(route,specOf(car));underway.add(route);
 const step=()=>{
  const end=performance.now()+ms;do if(job.next().done){underway.delete(route);return}while(performance.now()<end);
  setTimeout(step,ms<8?16:4);
 };
 setTimeout(step,30);
}
const early=new WeakMap();
/** Is the path of this route known? If not, goes on with it for `ms`: for a race that begins before prepare() was done. */
export function laid(route,ms){
 if(paths.has(route))return true;
 if(!early.has(route))early.set(route,pathBits(route));
 const job=early.get(route),end=performance.now()+ms;while(!job.next().done)if(performance.now()>=end)return false;
 early.delete(route);return true;
}

const SLICE=2; // milliseconds a frame for a mesh that is not finished
export function guide(scene){
 const view={value:new T.Vector2(0,100)},speed={value:0};
 const material=new T.MeshBasicMaterial({color:0xffffff,transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-12});
 material.defines={GLOW:1};material.customProgramCacheKey=()=>'guide-pace';
 material.onBeforeCompile=s=>{
  s.uniforms.view=view;s.uniforms.speed=speed;
  s.vertexShader='attribute vec2 along;attribute vec2 pace;attribute vec2 beat;varying vec2 way,limit,rhythm;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n way=along;limit=pace;rhythm=beat;');
  s.fragmentShader='uniform vec2 view;uniform float speed;varying vec2 way,limit,rhythm;\n'+s.fragmentShader.replace('#include <map_fragment>',`
   float side=abs(way.y),ahead=way.x-view.x;
   // Few arrows on a free road, more and more of them towards the brakes. Far away they melt into the band instead of flickering.
   float gap=rhythm.y,thick=clamp(gap*.13,.42,.85),blur=fwidth(way.x)+fwidth(side)*1.1,phase=abs(fract(rhythm.x+side*1.1/gap)-.5)*gap;
   float arrow=mix(1.-smoothstep(thick-blur*.5,thick+blur*.5,phase),min(.95,thick*2./gap+.25),smoothstep(gap*.35,gap*.8,blur));
   float rim=1.-smoothstep(1.-max(.06,fwidth(way.y)*1.5),1.,side);
   float shown=smoothstep(2.5,8.,ahead)*(1.-smoothstep(view.y*.7,view.y,ahead));
   // Green: carry on. Yellow: get ready. Red: too fast to be here, brake.
   vec3 pace=mix(vec3(.008,.745,.144),vec3(1.,.60,.0),smoothstep(limit.x-.6,limit.x+.6,speed));
   pace=mix(pace,vec3(.94,.018,.012),smoothstep(limit.y-.5,limit.y+.5,speed));
   diffuseColor.rgb*=pace*mix(.62,1.,arrow)*mix(1.,.86,nightState[0].x);
   diffuseColor.a=rim*shown*mix(.32,.90,arrow);`);
 };
 const mesh=new T.Mesh(new T.BufferGeometry(),material);
 mesh.geometry.setAttribute('position',new T.BufferAttribute(new Float32Array(9),3));mesh.geometry.setAttribute('along',new T.BufferAttribute(new Float32Array(6),2));mesh.geometry.setAttribute('pace',new T.BufferAttribute(new Float32Array(6),2));mesh.geometry.setAttribute('beat',new T.BufferAttribute(new Float32Array(6),2));
 mesh.frustumCulled=false;mesh.renderOrder=1;mesh.visible=false;mesh.name='guide';scene.add(mesh);
 const signs=arrowWall(whole(boardShape([])),wallMaterial(view),'guide-boards');signs.frustumCulled=false;signs.visible=false;scene.add(signs);
 let drawn=false,busy=false;
 /** `course`: {path,from,to}, the car is somewhere between those metres. Null hides the arrows. `bare`: no arrows, `open`: no walls at the bends. */
 return {update(course,car){
  // The very first frame, still behind the loading screen, draws an empty triangle: the
  // shader is then ready and the start of a race does not freeze.
  mesh.visible=course?!course.bare:!drawn;signs.visible=course?!course.plain&&!course.open:!drawn;drawn=true;
  if(!course){
   // The race is over: the graphics card forgets it. Another go only sends it there again.
   if(busy){busy=false;for(const s of shapes.values()){s.geo?.dispose();s.signs?.dispose()}}
   return;
  }
  const {path,plain=false}=course,s=shapeOf(path,plain);busy=true;s.want=specOf(car);work(s,SLICE);
  // For a few frames there is nothing to draw yet.
  if(!s.spec){mesh.geometry.setDrawRange(0,0);signs.visible=false;return}
  mesh.geometry=s.geo;if(!plain)signs.geometry=s.signs;
  speed.value=Math.max(0,car.speed);
  let at=progress(path,car.x,car.z,course.from,course.to),far=course.far||reach(car.speed);
  if(course.back){
   // Driving away from the gate: red arrows come towards him.
   const i=Math.max(1,Math.min(path.length-1,after(path,at))),[u,v]=path[i-1],[s,t]=path[i];
   if((s-u)*Math.sin(car.dir)-(t-v)*Math.cos(car.dir)<0){at-=course.back;far+=course.back;speed.value=TOP*2}
  }
  view.value.set(at,far);
  // Only the visible stretch goes to the graphics card.
  const a=Math.min(path.length-1,after(path,at)),b=Math.max(a,after(path,at+far,true)-1);
  const row=(ACROSS-1)*6;mesh.geometry.setDrawRange(a*row,(b-a)*row);
 },hide(){mesh.visible=signs.visible=false}};
}
