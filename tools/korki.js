// Where a car can get to in the finished town, for tools/shot.mjs. Finds places for things to collect.
//   "x=-900&z=-1300&w=1400&h=1200" draws that part of the map, 1 m a pixel (scale=2 for 2 pixels): green can be driven to,
//   the darker the better hidden from the named streets, grey cannot. at=x,z;x,z puts numbers on it.
//   "pick=x,z,radius,kind;..." finds the best place near each: s on the street itself, h hidden behind the houses, e as it is.
//   "try=x,z;x,z" drives a car with the game's own physics to each from the nearest street and says how it went.
import {town,blocked,closest,wrap,inside,onPond,drive} from '../src/town.js';
import {H} from '../src/height.js';
import {makeWorld} from '../src/world.js';
import {shops} from '../src/places.js';
import {missions} from '../src/missions.js';
const X=-1300,Z=-1900,W=3750,D=3150; // the searched part of the map, metres
let free,walls,streets;
const R=1.25,CLIMB=.4; // half a car with some room for the hand; the steepest bank
const say=body=>fetch('/log',{method:'POST',body:String(body)});
export const reachable=(x,z)=>free[(Math.floor(z)-Z)*W+Math.floor(x)-X]===1;
async function explore(){
 if(free)return;
 const start=performance.now();await makeWorld(Object.assign(document.createElement('canvas'),{width:64,height:40}));const built=performance.now();
 free=new Uint8Array(W*D);const from=(Math.floor(-184)-X)+(Math.floor(-780)-Z)*W,queue=new Int32Array(W*D);let n=1;queue[0]=from;free[from]=1;
 const high=new Float32Array(W*D).fill(NaN),level=i=>high[i]=isNaN(high[i])?H(i%W+X+.5,(i/W|0)+Z+.5):high[i];
 for(let k=0;k<n;k++){const i=queue[k],x=i%W;
  for(const d of [1,-1,W,-W]){const j=i+d;if(j<0||j>=W*D||d===1&&x===W-1||d===-1&&!x||free[j])continue;
   const u=j%W+X+.5,v=(j/W|0)+Z+.5;
   if(blocked(u,v,R)||onPond(u,v)){free[j]=2;continue}
   if(Math.abs(level(j)-level(i))>CLIMB)continue;
   free[j]=1;queue[n++]=j}}
 walls=new Uint8Array(W*D);
 for(const b of town.buildings){const [x,z,x2,z2]=b.box;for(let v=Math.floor(z);v<=z2;v++)for(let u=Math.floor(x);u<=x2;u++)if(u>=X&&u<X+W&&v>=Z&&v<Z+D&&inside(u+.5,v+.5,b.p))walls[(v-Z)*W+u-X]=1}
 streets=[];for(const r of town.roads)if(r.name&&r.w>=4)for(let i=1;i<r.p.length;i++){const [a,b]=r.p[i-1],[c,d]=r.p[i],l=Math.hypot(c-a,d-b);for(let t=0;t<l;t+=8){const p=[a+(c-a)*t/l,b+(d-b)*t/l];if(p[0]>X&&p[0]<X+W&&p[1]>Z&&p[1]<Z+D&&reachable(...p))streets.push(p)}}
 await say(`world ${((built-start)/1000).toFixed(0)} s, search ${((performance.now()-built)/1000).toFixed(0)} s, ${n} m2`);
}
/** Metres of named streets within 130 m from which only houses could hide the place. */
export function exposure(x,z){
 let s=0;for(const [u,v] of streets){const d=Math.hypot(u-x,v-z);if(d>130)continue;let clear=true;for(let t=2;t<d&&clear;t+=2)if(walls[(Math.floor(z+(v-z)*t/d)-Z)*W+Math.floor(x+(u-x)*t/d)-X])clear=false;if(clear)s+=8}
 return s;
}
const roomy=(x,z)=>reachable(x,z)&&!blocked(x,z,2.2)&&!onPond(x,z);
const near=(x,z)=>streets.reduce((b,p)=>{const d=Math.hypot(p[0]-x,p[1]-z);return d<b[0]?[d,p]:b},[1e9,null]);
/** The best place around a point: hidden close to a wall, or in the open. */
function pick(x,z,r,kind){
 let best=null;
 for(let u=x-r;u<=x+r;u+=2)for(let v=z-r;v<=z+r;v+=2){const far=Math.hypot(u-x,v-z);if(far>r||!roomy(u,v))continue;
  const q=closest(u,v),off=q.s?q.d-q.s.r.w/2:99;if(kind==='s'&&off>-1)continue;
  const cost=kind==='h'?exposure(u,v)+far*.6+Math.max(0,off-12)*2+(blocked(u,v,4)?0:15):far;
  if(!best||cost<best[0])best=[cost,Math.round(u*10)/10,Math.round(v*10)/10]}
 return best&&best.slice(1);
}
/** Shortest way over the ground from the nearest street, wide of everything where it can be. */
function wayTo(x,z){
 const [,p]=near(x,z),S=2,at=(i,j)=>[p[0]+i*S,p[1]+j*S],key=(i,j)=>i*100000+j,gi=Math.round((x-p[0])/S),gj=Math.round((z-p[1])/S);
 const seen=new Map,cost=new Map([[key(0,0),0]]),open=[[0,0,0]],push=n=>{let i=open.length;open.push(n);while(i){const k=(i-1)>>1;if(open[k][0]<=n[0])break;open[i]=open[k];i=k}open[i]=n},
  pop=()=>{const top=open[0],n=open.pop();if(open.length){let i=0;for(;;){let k=2*i+1;if(k>=open.length)break;if(k+1<open.length&&open[k+1][0]<open[k][0])k++;if(open[k][0]>=n[0])break;open[i]=open[k];i=k}open[i]=n}return top};
 let steps=0;
 while(open.length&&steps++<1500000){const [,i,j]=pop(),k=key(i,j);if(i===gi&&j===gj){const out=[[x,z]];for(let m=seen.get(k);m;m=seen.get(key(...m)))out.push(at(...m));return out.reverse()}
  for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)if(a||b){const [u,v]=at(i+a,j+b);if(!reachable(u,v))continue;const lane=closest(u,v),w=(blocked(u,v,1.9)?4:blocked(u,v,2.8)?1.8:1)*(lane.s&&lane.d<lane.s.r.w/2?1:2.2),c=cost.get(k)+Math.hypot(a,b)*w,m=key(i+a,j+b);
   if(c<(cost.get(m)??1e9)){cost.set(m,c);seen.set(m,[i,j]);push([c+Math.hypot(gi-i-a,gj-j-b),i+a,j+b])}}}
 return null;
}
function tryDrive(x,z){
 const way=wayTo(x,z);if(!way)return 'no way';
 let len=0;for(let i=1;i<way.length;i++)len+=Math.hypot(way[i][0]-way[i-1][0],way[i][1]-way[i-1][1]);
 const b=way[Math.min(3,way.length-1)],c={x:way[0][0],z:way[0][1],dir:Math.atan2(b[0]-way[0][0],way[0][1]-b[1]),speed:0,steer:0,slip:0,turn:0,spin:0,scrub:0,gas:0,km:0,kind:'bmw'};
 let from=way[0].concat(0),k=0,hits=0,back=0,stuck=0,least=1e9,t=0,reverses=0;
 for(;t<240;t+=.02){
  while(k<way.length-1&&Math.hypot(way[k][0]-c.x,way[k][1]-c.z)<4.5)k++;
  const d=Math.hypot(x-c.x,z-c.z);least=Math.min(least,d);if(d<2)break;
  let e=wrap(Math.atan2(way[k][0]-c.x,c.z-way[k][1])-c.dir);
  if(back<=0&&(Math.abs(e)>1.5&&c.speed<2||stuck>1)){back=1.6;stuck=0;reverses++}
  if(d>8)from=[c.x.toFixed(1),c.z.toFixed(1),Math.atan2(x-c.x,c.z-z).toFixed(2)];
  const input={forward:false,back:false,left:false,right:false,hand:false};
  if(back>0){back-=.02;input.back=c.speed>-3?.5:false;input.left=e>.05;input.right=e<-.05}
  else{const want=Math.abs(e)>.4?3:6;input.forward=c.speed<want?.4:false;input.back=c.speed>want+1.5?.4:false;input.left=e<-.06;input.right=e>.06;stuck=Math.abs(c.speed)<.4?stuck+.02:0}
  if(drive(.02,input,undefined,false,c)>1)hits++;
 }
 return `${least<2?'OK':'FAILED '+least.toFixed(1)+' m'} ${len.toFixed(0)} m from the street, ${t.toFixed(0)} s, ${hits} bumps, ${reverses} reverses, stand=${from}`;
}
export async function render(q){
 await explore();
 const list=k=>(q.get(k)||'').split(';').filter(Boolean).map(p=>p.split(',').map(v=>isNaN(v)?v:+v));
 if(q.has('pick'))await say('PICK '+list('pick').map((p,i)=>{const b=pick(...p);return b?`${i+1}:${b} sees ${exposure(...b)} street ${near(...b)[0].toFixed(0)} m`:`${i+1}: NONE ${p}`}).join('\n'));
 if(q.has('try'))for(const [i,p] of list('try').entries())await say(`TRY ${i+1} ${p}: ${tryDrive(...p)}, seen from ${exposure(...p)} m of street, slope ${(Math.abs(H(p[0]+2,p[1])-H(p[0]-2,p[1]))/4).toFixed(2)}`);
 if(q.has('pick')||q.has('try'))return Object.assign(document.createElement('canvas'),{width:8,height:8});
 const n=(k,d)=>q.has(k)?Number(q.get(k)):d,x0=n('x',-900),z0=n('z',-1300),k=n('scale',1),w=n('w',1400),h=n('h',1200),c=document.createElement('canvas');c.width=w;c.height=h;
 const g=c.getContext('2d'),step=4/k<2?2:4;
 for(let z=z0;z<z0+h/k;z+=step)for(let x=x0;x<x0+w/k;x+=step){const e=reachable(x+step/2,z+step/2)?Math.min(1,exposure(x+step/2,z+step/2)/260):-1;g.fillStyle=e<0?'#777':e===0?'#101a60':`rgb(${40+90*e},${70+150*e},${60+60*e})`;g.fillRect((x-x0)*k,(z-z0)*k,step*k,step*k)}
 g.save();g.scale(k,k);g.translate(-x0,-z0);
 const line=(p,col,width,fill)=>{g.beginPath();for(const [u,v] of p)g.lineTo(u,v);if(fill){g.closePath();g.fillStyle=col;g.fill()}else{g.strokeStyle=col;g.lineWidth=width;g.stroke()}};
 for(const [kind,p] of town.zones)if(kind==='water')line(p,'#4aa3e0',1,true);
 for(const r of town.roads)if(r.w>=2.5)line(r.p,r.name?'#fff':'#e8c890',r.name?3:1.4);
 for(const b of town.buildings)line(b.p,'#a33d20',1,true);
 g.restore();g.font='bold 11px sans-serif';g.textAlign='center';
 const text=(t,x,z,col='#ff0')=>{g.lineWidth=3;g.strokeStyle='#000';g.strokeText(t,(x-x0)*k,(z-z0)*k);g.fillStyle=col;g.fillText(t,(x-x0)*k,(z-z0)*k)};
 g.lineWidth=1;const grid=k>1?50:100;for(let v=Math.ceil(x0/grid)*grid;v<x0+w/k;v+=grid){g.fillStyle='#0005';g.fillRect((v-x0)*k,0,1,h);text(v,v,z0+12/k,'#fff')}for(let v=Math.ceil(z0/grid)*grid;v<z0+h/k;v+=grid){g.fillStyle='#0005';g.fillRect(0,(v-z0)*k,w,1);text(v,x0+20/k,v+4/k,'#fff')}
 for(const b of town.buildings)if(b.name)text(b.name,b.x,b.z);for(const s of shops)text(s.short,s.x,s.z,'#0ff');for(const m of missions)text(m.name,m.x,m.z,'#f9f');
 const seen=new Set;for(const r of town.roads)if(r.name&&!seen.has(r.name)&&r.p.length){const [u,v]=r.p[r.p.length>>1];if(u>x0+40&&v>z0+20&&u<x0+w/k-40&&v<z0+h/k-20){seen.add(r.name);text(r.name,u,v,'#fff')}}
 for(const [i,p] of (q.get('at')||'').split(';').filter(Boolean).map(p=>p.split(',').map(Number)).entries()){g.beginPath();g.arc((p[0]-x0)*k,(p[1]-z0)*k,8,0,7);g.fillStyle='#f22';g.fill();text(i+1,p[0],p[1]+4/k,'#fff')}
 return c;
}
