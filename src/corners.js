// Rounded corners. Where two road edges meet, a circle is laid against both of them and the
// asphalt runs out to its arc, at junctions and on the inside of sharp bends alike.
// Paint, kerbs, planting and the grip under the wheels all use the shapes made here.
import {island} from './roundabout.js';
import {getz} from './ditch.js';
import {put} from './cell-list.js';

/** The point of the piece a-b that is nearest to [x,z]. */
export function foot(x,z,p,q){
 const a=p[0],b=p[1],dx=q[0]-a,dz=q[1]-b,t=Math.min(1,Math.max(0,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1)));
 return [a+dx*t,b+dz*t];
}
const none=[];
/** Line pieces in a grid, for "what is near this point". */
export function near(size){
 const cells=new Map(),key=(i,j)=>i*4096+j;
 return {
  add(a,b,pad,item){
   const I=Math.floor((Math.max(a[0],b[0])+pad)/size),from=Math.floor((Math.min(a[1],b[1])-pad)/size),J=Math.floor((Math.max(a[1],b[1])+pad)/size);
   for(let i=Math.floor((Math.min(a[0],b[0])-pad)/size);i<=I;i++)for(let j=from;j<=J;j++)put(cells,key(i,j),item);
  },
  at:(x,z)=>cells.get(key(Math.floor(x/size),Math.floor(z/size)))||none,
  /** When all is in its place and nobody asks any more: what lies in memory for nothing makes every clean-up of it longer. */
  clear(){cells.clear()}
 };
}
const REACH=34,LONGEST=15,LEAST=1.5,EDGE=.35,TAU=Math.PI*2;
const drivable=r=>r.w>=2.5&&!r.circle&&!r.bridge&&r.k!=='raceway';
const id=p=>p[0].toFixed(2)+','+p[1].toFixed(2);
/** Radius in metres: streets like in town, yards and tracks tighter, bends wider. */
const radius=(a,b,bend)=>{const w=Math.min(a.real,b.real);return bend?14:w>=5.5?8:w>=4.5?6.5:4.5};

let grid=near(24);
/** `space(x,z)` is how far a point is from the nearest house, wall, water or post. */
export function roundCorners(town,space){
 const nodes=new Map(),lanes=near(24),corners=[];
 for(const r of town.roads){
  if(r.w>=2)for(let i=1;i<r.p.length;i++)lanes.add(r.p[i-1],r.p[i],24,{a:r.p[i-1],b:r.p[i],r});
  if(!drivable(r))continue;
  r.p.forEach((p,i)=>{for(const step of [-1,1])if(r.p[i+step]){
   const [u,v]=r.p[i+step],len=Math.hypot(u-p[0],v-p[1]);if(len<.01)continue;
   const k=id(p);if(!nodes.has(k))nodes.set(k,{p,arms:[]});
   nodes.get(k).arms.push({r,i,step,x:(u-p[0])/len,z:(v-p[1])/len});
  }});
 }
 // The centre line away from the node, on into the next road where that runs straight on.
 function walk(arm){
  const line=[];let {r,i,step}=arm,x=arm.x,z=arm.z,d=0;
  for(;;){
   while(r.p[i+step]&&d<REACH){
    const a=r.p[i],b=r.p[i+step],len=Math.hypot(b[0]-a[0],b[1]-a[1]);
    if(len>.01){x=(b[0]-a[0])/len;z=(b[1]-a[1])/len;line.push({a,b,w:r.w,x,z});d+=len}
    i+=step;
   }
   if(d>=REACH)return line;
   const next=nodes.get(id(r.p[i]))?.arms.filter(o=>o.x*x+o.z*z>.85).sort((a,b)=>b.x*x+b.z*z-a.x*x-a.z*z)[0];
   if(!next)return line;
   ({r,i,step}=next);
  }
 }
 // The line that stays R metres outside one edge of the road.
 function aside(line,side,R){
  const out=[];
  for(let i=0;i<line.length;i++){const {a,b,w,x,z}=line[i],o=w/2+R;out.push([a[0]-z*side*o,a[1]+x*side*o],[b[0]-z*side*o,b[1]+x*side*o])}
  return out;
 }
 function meet(A,B){
  for(let i=1;i<A.length;i++)for(let j=1;j<B.length;j++){
   const a=A[i-1][0],b=A[i-1][1],c=B[j-1][0],d=B[j-1][1],ux=A[i][0]-a,uz=A[i][1]-b,vx=B[j][0]-c,vz=B[j][1]-d,cross=ux*vz-uz*vx;
   if(Math.abs(cross)<1e-9)continue;
   const s=((c-a)*vz-(d-b)*vx)/cross,t=((c-a)*uz-(d-b)*ux)/cross;
   if(s>=0&&s<=1&&t>=0&&t<=1)return [a+ux*s,b+uz*s];
  }
  return null;
 }
 // Where the circle touches a road: its edge, the point on the centre line and the way there.
 function touch(c,line){
  const x=c[0],z=c[1];let best=null,last=0,passed=0;
  for(let i=0;i<line.length;i++){
   const s=line[i],centre=foot(x,z,s.a,s.b),d=Math.hypot(centre[0]-x,centre[1]-z)-s.w/2;
   if(!best||d<best.d-1e-6){last=i;best={d,centre,line:null,reach:passed+Math.hypot(centre[0]-s.a[0],centre[1]-s.a[1])}}
   passed+=Math.hypot(s.b[0]-s.a[0],s.b[1]-s.a[1]);
  }
  if(best)best.line=line.slice(0,line.indexOf(line[last])).map(q=>q.b);
  return best;
 }
 for(const {p,arms} of nodes.values()){
  if(arms.length<2||Math.hypot(p[0]-island.x,p[1]-island.z)<50||Math.hypot(p[0]-getz.x,p[1]-getz.z)<30)continue;
  arms.sort((a,b)=>Math.atan2(a.z,a.x)-Math.atan2(b.z,b.x));
  for(let n=0;n<arms.length;n++){
   const from=arms[n],to=arms[(n+1)%arms.length],bend=arms.length===2;
   const angle=(Math.atan2(to.z,to.x)-Math.atan2(from.z,from.x)+TAU)%TAU;
   if(angle<.42||angle>(bend?2.8:2.88))continue;
   const A=walk(from),B=walk(to);let found=null;
   for(let R=Math.min(radius(from.r,to.r,bend),LONGEST*Math.tan(angle/2));R>=LEAST&&!found;R-=.5){
    const c=meet(aside(A,1,R),aside(B,-1,R));if(!c)continue;
    const a=touch(c,A),b=touch(c,B);
    if(Math.abs(a.d-R)>.06||Math.abs(b.d-R)>.06||a.reach>LONGEST+9||b.reach>LONGEST+9)continue;
    // Another road that comes closer than these two would be cut by the arc.
    if(lanes.at(c[0],c[1]).some(s=>{const p=foot(c[0],c[1],s.a,s.b);return Math.hypot(p[0]-c[0],p[1]-c[1])<s.r.w/2+R-.07}))continue;
    const start=Math.atan2(a.centre[1]-c[1],a.centre[0]-c[0]);
    let turn=(Math.atan2(b.centre[1]-c[1],b.centre[0]-c[0])-start+TAU)%TAU;if(turn>Math.PI)turn-=TAU;
    if(Math.abs(turn)<.12)continue;
    const steps=Math.max(3,Math.ceil(Math.abs(turn)*R/.8));
    const arc=r=>Array.from({length:steps+1},(_,i)=>[c[0]+Math.cos(start+turn*i/steps)*r,c[1]+Math.sin(start+turn*i/steps)*r]);
    const inner=[b.centre,...b.line.reverse(),p,...a.line,a.centre];
    const edge=arc(R);
    if(edge.some(q=>space(q[0],q[1])<EDGE))continue;
    // On a winding road the circle can end up behind the junction.
    const m=edge[steps>>1];if((m[0]-c[0])*(p[0]-c[0])+(m[1]-c[1])*(p[1]-c[1])<.4*R*Math.hypot(p[0]-c[0],p[1]-c[1]))continue;
    found={c,R,arc,edge,inner,bend,node:p,roads:[from.r,to.r],dirt:!!(from.r.dirt||to.r.dirt),fill:(r=R)=>[...arc(r),...inner]};
   }
   if(found)corners.push(found);
  }
 }
 grid=near(24);
 for(const c of corners){
  const p=c.shape=c.fill(),x=p.map(q=>q[0]),z=p.map(q=>q[1]);
  c.box=[Math.min(...x),Math.min(...z),Math.max(...x),Math.max(...z)];
  grid.add([c.box[0],c.box[1]],[c.box[2],c.box[3]],3,c);
 }
 return town.corners=corners;
}
// Between the two touching points as seen from the centre, and how far out.
function inWedge({c,edge},x,z){
 const a=edge[0],b=edge[edge.length-1],u=x-c[0],v=z-c[1],ax=a[0]-c[0],az=a[1]-c[1],bx=b[0]-c[0],bz=b[1]-c[1],side=Math.sign(ax*bz-az*bx);
 return (ax*v-az*u)*side>=0&&(u*bz-v*bx)*side>=0;
}
function within(x,z,p){
 let yes=false;
 for(let i=0,j=p.length-1;i<p.length;j=i++){
  const b=p[i][1],v=p[j][1];if((b>z)!==(v>z)){const a=p[i][0];if(x<(p[j][0]-a)*(z-b)/(v-b)+a)yes=!yes}
 }
 return yes;
}
/** The corner whose asphalt reaches [x,z], or comes within `gap` metres of it. */
export function cornerAt(x,z,gap=0){
 const list=grid.at(x,z);
 for(let i=0;i<list.length;i++){
  const c=list[i];
  if(x<c.box[0]-gap||x>c.box[2]+gap||z<c.box[1]-gap||z>c.box[3]+gap)continue;
  const d=Math.hypot(x-c.c[0],z-c.c[1]);
  if(d>=c.R?within(x,z,c.shape):d>c.R-gap&&inWedge(c,x,z))return c;
 }
 return null;
}
