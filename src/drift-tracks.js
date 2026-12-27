// The drift tracks on the old airfield: walls of concrete barriers and the way between them.
// They stand only during a contest, see drift.js. No drawing here, that is in drift-walls.js.
// Drawn in metres along the runway and across it, like airfield.js.
import {runwayPoint} from './airfield.js';
import {dimensions} from './vehicle-dimensions.js';
import {dent} from './contact.js';
import {clamp} from './height.js';
import {drawn,likloci,smilsu} from './drift-drawn.js';

export const THICK=.3; // half the width of a barrier
const PI=Math.PI,at=(d,t,r,a)=>[d+r*Math.cos(a),t+r*Math.sin(a)];
/** Points on a circle from angle `a` to `b`. */
const arc=(d,t,r,a,b)=>{const n=Math.max(3,Math.ceil(Math.abs(b-a)*r/2.4));return Array.from({length:n+1},(_,i)=>at(d,t,r,a+(b-a)*i/n))};
/** Points along the runway from `a` to `b`, `f` tells how far across. */
const along=(a,b,f,step=3)=>{const n=Math.max(1,Math.round(Math.abs(b-a)/step));return Array.from({length:n+1},(_,i)=>{const d=a+(b-a)*i/n;return [d,f(d)]})};

/** A round stack of tyres to slide about. Everything built of tyres carries this mark. */
const tyres=p=>Object.assign(p,{tyres:true}),post=(d,t,r=1.6)=>tyres(Array.from({length:9},(_,i)=>at(d,t,r,i*PI/4)));
const EDGE=20.7,END=21.7,FAR=400-END,TIP=24; // the outer walls; the middles of the turning places; where the middle wall starts
/** Swings `count` times between the ends of the middle wall. */
const swing=(a,b,count)=>d=>Math.sin((clamp(d,a,b)-a)/(b-a)*count*2*PI);
const posts=(a,b,count,t)=>Array.from({length:count*2},(_,i)=>post(a+(b-a)*(i+.5)/(count*2),t));
const west=()=>tyres(arc(END,0,EDGE,PI/2,PI*1.5)),east=()=>tyres(arc(FAR,0,EDGE,-PI/2,PI/2));
const westWay=arc(END,0,10.2,PI/2,PI*1.5),eastWay=arc(FAR,0,10.2,-PI/2,PI/2);
/** Taxiway and apron: the outer wall from the right side of the taxiway round to its left side. */
const [LEFT,MID,RIGHT]=[143.6,153.5,163.4],[A,B,T]=[134,193,85.5];
const apron=()=>[[[RIGHT,30],[RIGHT,57.5],[168.5,66.8],[175,70.5],[B,70.5]],tyres(arc(B,T,15,-PI/2,PI/2)),along(B,A,()=>100.5),tyres(arc(A,T,15,PI/2,PI*1.5)),[[A,70.5],[140.5,66.8],[LEFT,57.5],[LEFT,30],[141,24.8],[135,EDGE]]];
/** Where the taxiway meets the runway its middle wall closes the lane, with a round corner of tyres. */
const corner=()=>tyres(arc(MID-12.3,13,12,0,-PI/2));

/** Drawn by hand, from the end of the runway round the hangar's apron and over the road to the old strip. Not a lap: there is a finish. */
const bends=()=>({id:'likloci',name:'Eduarda līkloči',time:100,...drawn(likloci)});
function eight(){
 // Half the runway, up the taxiway, an eight round two big stacks on the apron and down again.
 const s=swing(TIP,MID,2),mid=d=>3.5*s(d),r=9.5,beta=Math.acos(r/((B-A)/2)),low=d=>-10.4+4.6*s(d);
 return {id:'astotnieks',name:'Lielais astotnieks',time:90,
  walls:[along(TIP,MID,mid),[[MID,0],[MID,66]],post(TIP,0),post(MID,0),post(MID,66),post(A,T,3),post(B,T,3),...posts(TIP,MID,2,-10.4),corner(),
   along(END,156,()=>-EDGE),tyres(arc(156,-6,14.7,-PI/2,0)),[[170.7,-6],[170.7,15],[165.4,24],[RIGHT,30]],...apron(),along(135,END,()=>EDGE),west()],
  way:[...along(44,140,low,4),[148,-9.8],[155.6,-7],[160,0],[160.2,11],[159,26],[158.6,42],[158.7,56],[161,65],[167.5,71.6],[177,75.4],...arc(B,T,r,-1.5,PI-beta),...arc(A,T,r,-beta,-2*PI),
   [144.6,78],[147.4,69],[148.5,58],[148.5,42],[148.5,28],[146.5,17.5],[139.5,11.4],...along(130,28,d=>10.6+4*s(d),4),...westWay,...along(28,40,low,4)]};
}
/** For beginners: round the half of the runway beyond the taxiway, two wide turns and a gentle swing between them. */
function loop(){
 const from=END+180,s=swing(from,FAR,1),mid=d=>2.6*s(d),low=d=>-10.6+1.8*s(d),high=d=>10.6+1.8*s(d),out=(a,b,side)=>along(a,b,()=>side*EDGE);
 return {id:'cilpa',name:'Skrejceļa cilpa',time:60,
  walls:[along(from,FAR,mid),post(from,0,2),post(FAR,0,2),out(from,FAR,-1),east(),out(FAR,from,1),tyres(arc(from,0,EDGE,PI/2,PI*1.5))],
  way:[...along(from+30,FAR-6,low,4),...arc(FAR,0,10.2,-PI/2,PI/2),...along(FAR-6,from+6,high,4),...arc(from,0,10.2,PI/2,PI*1.5),...along(from+6,from+26,low,4)]};
}
/** Small and tight: only the apron, an eight round its two stacks. */
function hangar(){
 const r=9.2,beta=Math.acos(r/((B-A)/2));
 return {id:'angars',name:'Angāra astotnieks',time:60,
  walls:[along(A,B,()=>70.5),tyres(arc(B,T,15,-PI/2,PI/2)),along(B,A,()=>100.5),tyres(arc(A,T,15,PI/2,PI*1.5)),post(A,T,3),post(B,T,3)],
  way:[...arc(B,T,r,beta-PI,PI-beta),...arc(A,T,r,-beta,beta-2*PI)]};
}
/** The whole airfield the other way round, from the near end of the runway. */
function reversed(){
 const {walls,way}=both(),back=[...way].reverse(),i=back.findIndex(([d,t],k)=>t>5&&t<16&&d>36&&d<60&&back[k+1][0]>d);
 return {id:'otradi',name:'Viss lidlauks otrādi',time:120,walls,way:[...back.slice(i),...back.slice(0,i)]};
}
function both(){
 // Everything there is: the runway from end to end, the taxiway and round the apron.
 const s=swing(TIP,400-TIP,5),mid=d=>3*s(d),low=d=>-10.4+4.8*s(d),high=d=>10.6+3.6*s(d);
 return {id:'abi',name:'Viss lidlauks',time:120,
  walls:[along(TIP,400-TIP,mid),[[MID,mid(MID)],[MID,66]],post(TIP,0),post(400-TIP,0),post(MID,66),along(A+2,B-2,()=>T),post(A+2,T),post(B-2,T),...posts(TIP,400-TIP,5,-10.4),
   corner(),tyres(arc(MID+12.3,13,12,-PI/2,-PI)),along(END,FAR,()=>-EDGE),east(),along(FAR,172,d=>EDGE-1.9*(1-s(d))*clamp((FAR-d)/20,0,1)*clamp((d-172)/20,0,1)),[[172,EDGE],[165.4,24.8],[RIGHT,30]],...apron(),along(135,END,()=>EDGE),west()],
  way:[...along(60,372,low,4),...eastWay,...along(372,177,high,4),[168,11.4],[161,17],[158.6,27],[158.6,42],[158.7,56],[161,65],[167.5,72],[177,76.8],[186,77.8],...arc(B-2,T,7.8,-1.4,1.5),...along(184,143,()=>93.2,6),...arc(A+2,T,7.8,1.7,PI*2-1.6),
   [142.4,76.4],[146.8,70],[148.5,59],[148.5,42],[148.5,28],[146.5,17.5],[139.5,11.4],...along(130,28,high,4),...westWay,...along(28,56,low,4)]};
}
/** A curve along the points, about a metre between its own and without kinks. Closed unless told otherwise. */
function smooth(list,closed=true){
 const n=list.length,last=closed?n:n-1,marks=[0];for(let i=1;i<=last;i++)marks.push(marks[i-1]+Math.hypot(list[i%n][0]-list[i-1][0],list[i%n][1]-list[i-1][1]));
 const m=Math.round(marks[last]),at=i=>{const far=marks[last]*i/(closed?m:m-1);let k=1;while(k<last&&marks[k]<far)k++;const t=(far-marks[k-1])/(marks[k]-marks[k-1]),a=list[k-1],b=list[k%n];return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]};
 let out=Array.from({length:m},(_,i)=>at(i));
 // A hand is less steady than a formula, so what it has drawn is smoothed more.
 for(let pass=0;pass<(closed?3:6);pass++)out=out.map((q,i)=>{const w=closed?2:Math.min(2,i,m-1-i),sum=[0,0];for(let o=-w;o<=w;o++){const a=out[(i+o+m)%m];sum[0]+=a[0]/(2*w+1);sum[1]+=a[1]/(2*w+1)}return sum});
 return out;
}
/** On the streets, with or without walls, instead of on the airfield. */
const street=()=>({id:'smilsu',name:'Drifts Vaiņode-Smilšu',time:90,...drawn(smilsu)});
/** `town`: the points are those of the town map. */
function build({id,name,time,walls,way,closed=true,town=false}){
 const world=p=>town?p:runwayPoint(...p),p=smooth(way,closed).map(world),n=p.length,marks=[0],pieces=[];
 for(let i=1;i<(closed?n+1:n);i++)marks.push(marks[i-1]+Math.hypot(p[i%n][0]-p[i-1][0],p[i%n][1]-p[i-1][1]));
 for(const w of walls)for(let i=1;i<w.length;i++){
  const [a,b]=[world(w[i-1]),world(w[i])],length=Math.hypot(b[0]-a[0],b[1]-a[1]);if(length<.05)continue;
  // Barriers are three metres long at most.
  const m=Math.ceil(length/3.01),dx=(b[0]-a[0])/m,dz=(b[1]-a[1])/m;
  for(let k=0;k<m;k++)pieces.push({x:a[0]+dx*k,z:a[1]+dz*k,dx,dz,inv:1/(dx*dx+dz*dz),tyres:!!w.tyres});
 }
 const heading=i=>{const a=p[closed?(i+n-1)%n:Math.max(0,i-1)],b=p[closed?(i+1)%n:Math.min(n-1,i+1)];return Math.atan2(b[0]-a[0],a[1]-b[1])};
 return {id,name,time,length:marks.at(-1),track:p,marks,walls:pieces,town,heading,p:closed?[...p,p[0]]:p,closed,
  grid(){const [x,z]=p[0];return [{x,z,dir:heading(0)}]},
  /** The arrows on the road need a little more than a lap, see guide.js. */
  path:Array.from({length:closed?n+Math.min(n,90):n},(_,i)=>[...p[i%n],marks[i%n]+(i>=n?marks[n]:0)])};
}
const made={},plans={eduards2:bends,eriks2:eight,klavs2:both,
 drifts1:loop,drifts2:hangar,drifts3:bends,drifts4:street,drifts5:reversed};
/** The track of a contest. */
export const trackOf=id=>made[id]??=build((plans[id]||bends)());

/** Stacks side by side along the pieces of wall that are made of tyres. */
export function stacks(walls){
 const out=[],GAP=.655;let left=0,end=null;
 for(const w of walls){
  if(!w.tyres){end=null;continue}
  const length=Math.hypot(w.dx,w.dz);if(!end||Math.hypot(w.x-end[0],w.z-end[1])>.01)left=0;
  for(;left<length-.05;left+=GAP)out.push({x:w.x+w.dx*left/length,z:w.z+w.dz*left/length});
  left-=length;end=[w.x+w.dx,w.z+w.dz];
 }
 return out;
}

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
 * `bounce` is the share of that speed which comes back, `drag` the share lost along the wall. Returns how fast it went into them.
 */
export function scrape(walls,c,bounce=.2,drag=.25){
 const {half,offsets}=body(c.kind),reach=half+THICK;let hit=0;
 for(const off of offsets){
  const f=Math.sin(c.dir),g=-Math.cos(c.dir),x=c.x+f*off,z=c.z+g*off;let near=null,least=reach*reach;
  for(const s of walls){const t=clamp(((x-s.x)*s.dx+(z-s.z)*s.dz)*s.inv,0,1),u=x-s.x-t*s.dx,v=z-s.z-t*s.dz,d=u*u+v*v;if(d<least){least=d;near=[u,v]}}
  if(!near)continue;
  const d=Math.sqrt(least)||1e-3,nx=near[0]/d,nz=near[1]/d;
  c.x+=nx*(reach-d);c.z+=nz*(reach-d);
  const way=c.dir+c.slip;let vx=Math.sin(way)*c.speed,vz=-Math.cos(way)*c.speed;const into=-(vx*nx+vz*nz);
  if(into<=0)continue;
  // A little bounce, and the wall rubs off some of the speed along it.
  const slide=vx*-nz+vz*nx,rub=Math.sign(slide)*Math.min(Math.abs(slide),drag*into);
  dent(c,f*off-nx*half,g*off-nz*half,nx,nz,into,slide);
  vx+=(1+bounce)*into*nx+rub*nz;vz+=(1+bounce)*into*nz-rub*nx;
  const u=vx*f+vz*g,w=-vx*g+vz*f,total=Math.hypot(u,w),sign=u<0?-1:1;
  c.speed=sign*total;c.slip=total>.04?Math.atan(w/(Math.abs(u)<1e-4?sign*1e-4:u)):0;
  c.turn=clamp((c.turn||0)+off*(f*nz-g*nx)*into*.22,-1.8,1.8);
  hit=Math.max(hit,into);
 }
 return hit;
}
