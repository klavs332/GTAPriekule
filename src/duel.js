import {town,route,closest} from './town.js';
import {winter} from './season.js';
import {rivals} from './story.js';

const STEP=2,LANE=1.5;
const nodes=new Map();
const key=([x,z])=>x+','+z;
/** Roads that share a point are connected; roundabouts keep their direction. */
function graph(){
 if(nodes.size)return nodes;
 const at=p=>{const k=key(p);if(!nodes.has(k))nodes.set(k,{p,to:[]});return nodes.get(k)};
 for(const r of town.roads)if(r.w>=3.5&&r.k!=='raceway'&&!r.outside)for(let i=1;i<r.p.length;i++){
  const a=at(r.p[i-1]),b=at(r.p[i]);
  // Wide streets first, so that nobody races through back yards.
  const cost=Math.hypot(a.p[0]-b.p[0],a.p[1]-b.p[1])*(r.name?1:1.6);
  a.to.push([b,cost]);if(!r.one)b.to.push([a,cost]);
 }
 return nodes;
}
function path([from,to]){
 const all=[...graph().values()],near=([x,z])=>all.reduce((a,b)=>Math.hypot(a.p[0]-x,a.p[1]-z)<=Math.hypot(b.p[0]-x,b.p[1]-z)?a:b);
 const start=near(from),end=near(to),cost=new Map([[start,0]]),back=new Map(),open=new Set([start]);
 while(open.size){
  let n=null;for(const o of open)if(!n||cost.get(o)<cost.get(n))n=o;
  open.delete(n);if(n===end)break;
  for(const [m,d] of n.to){const c=cost.get(n)+d;if(c<(cost.get(m)??Infinity)){cost.set(m,c);back.set(m,n);open.add(m)}}
 }
 if(!cost.has(end))throw Error('No road for a race');
 const list=[];for(let n=end;n;n=back.get(n))list.unshift(n.p);
 return list;
}
const courses=[];
/** Even points along the road, with the rival's speed and time at each of them. */
export function course(k){
 if(courses[k])return courses[k];
 const r=rivals[k],raw=r.via==='raceway'?route:path(r.via),even=[raw[0]];
 let left=STEP;
 for(let i=1;i<raw.length;i++){
  let [x,z]=raw[i-1];const [u,v]=raw[i];
  for(let d=Math.hypot(u-x,v-z);d>=left;d=Math.hypot(u-x,v-z)){x+=(u-x)*left/d;z+=(v-z)*left/d;even.push([x,z]);left=STEP}
  left-=Math.hypot(u-x,v-z);
 }
 const line=even.map((_,i)=>{
  const n=Math.min(4,i,even.length-1-i);let x=0,z=0;
  for(let j=i-n;j<=i+n;j++){x+=even[j][0];z+=even[j][1]}
  return [x/(2*n+1),z/(2*n+1)];
 });
 const last=line.length-1,dirs=line.map((_,i)=>{const a=line[Math.max(0,i-1)],b=line[Math.min(last,i+1)];return Math.atan2(b[0]-a[0],a[1]-b[1])});
 const ease=winter?.42:1,speed=line.map((_,i)=>{
  const a=Math.max(0,i-3),b=Math.min(last,i+3),turn=dirs[b]-dirs[a],bend=Math.abs(Math.atan2(Math.sin(turn),Math.cos(turn)))/((b-a)*STEP);
  return Math.min(r.top*(winter?.72:1),Math.sqrt(r.grip*ease/Math.max(bend,1e-4)));
 });
 speed[0]=0;
 for(let i=last-1;i>=0;i--)speed[i]=Math.min(speed[i],Math.sqrt(speed[i+1]**2+2*9*ease*STEP));
 for(let i=1;i<=last;i++){const v=speed[i-1];speed[i]=Math.min(speed[i],Math.sqrt(v*v+2*STEP*Math.max(.2,7.2*r.boost*ease-.18-.0053*v*v)))}
 const time=[0];for(let i=1;i<=last;i++)time.push(time[i-1]+2*STEP/Math.max(.5,speed[i]+speed[i-1]));
 // The shape of the drive comes from the road, its pace from the wanted finishing time.
 const wanted=winter?r.snow:r.time,f=wanted?wanted/time[last]:1;
 for(let i=0;i<=last;i++){time[i]*=f;speed[i]/=f}
 return courses[k]={line,dirs,speed,time,length:last*STEP,total:time[last]};
}
/** A race against one rival. step() returns 'go', 'win', 'lose' or ''. */
export function duel(){
 const s={k:-1,count:0,time:0,at:0,away:0,lost:false};
 return Object.assign(s,{
  start(k){Object.assign(s,{k,count:3,time:0,at:0,away:0});return course(k)},
  stop(){s.k=-1;s.count=0},
  step(t,car){
   if(s.k<0)return '';
   if(s.count>0){s.count-=t;return s.count<=0?'go':''}
   const c=course(s.k),last=c.line.length-1;s.time+=t;
   const far=i=>Math.hypot(c.line[i][0]-car.x,c.line[i][1]-car.z);
   // Progress only counts along the road, so a short cut across a field is worthless.
   let best=s.at,d=far(best);
   for(let i=s.at+1;i<=Math.min(last,s.at+12);i++){const e=far(i);if(e<d){d=e;best=i}}
   s.away=d;if(d<14)s.at=best;
   if(s.at>=last-2&&d<14)return s.time<=c.total?'win':'lose';
   // Nobody has to drive to the end of a race that is already lost.
   return s.time>c.total+3?'lose':'';
  },
  remaining:()=>s.k<0?0:Math.max(0,course(s.k).length-s.at*STEP),
  leading(){return s.time<=course(s.k).time[s.at]||s.count>0},
  /** The rival in the form the other players' cars are drawn from. */
  rival(){
   if(s.k<0)return null;
   const c=course(s.k),last=c.line.length-1,r=rivals[s.k];
   let a=0,b=last;while(b-a>1){const m=a+b>>1;if(c.time[m]<=s.time)a=m;else b=m}
   const f=Math.min(1,(s.time-c.time[a])/(c.time[b]-c.time[a])),mix=q=>q[a]+(q[b]-q[a])*f;
   const turn=Math.atan2(Math.sin(c.dirs[b]-c.dirs[a]),Math.cos(c.dirs[b]-c.dirs[a])),dir=c.dirs[a]+turn*f;
   const x=c.line[a][0]+(c.line[b][0]-c.line[a][0])*f,z=c.line[a][1]+(c.line[b][1]-c.line[a][1])*f;
   return {id:'rival',name:r.name,kind:r.kind,x:x-Math.cos(dir)*LANE,z:z-Math.sin(dir)*LANE,dir,speed:s.time>=c.total?0:mix(c.speed),
    steer:Math.max(-.5,Math.min(.5,turn*2.6/STEP)),slip:0,braking:false,hand:false};
  }
 });
}
/** Start on the right of the line, beside the rival. */
export function grid(k){
 const {line,dirs}=course(k),[x,z]=line[0],dir=dirs[1],q=closest(x,z),side=Math.min(LANE,(q.s?.r.w??6)*.25);
 return {x:x+Math.cos(dir)*side,z:z+Math.sin(dir)*side,dir};
}
