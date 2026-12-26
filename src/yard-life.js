// Life in the yards of the private houses, for the strongest computers only: one to four of the things in
// yard-life-things.js at each house. Drawn by lot from the number of the house, the same for everybody.
// Nothing here is solid. It is put out after everything else in the town stands, so it takes only the room
// that is left and moves nothing that a car can hit.
import {H} from './height.js';
import {closest} from './town.js';
import {free,claim,dice} from './clear.js';
import {near} from './corners.js';
import {instances} from './instances.js';
import {obstacles} from './impacts.js';
import {festive,winter} from './season.js';
import * as shape from './yard-life-things.js';

const {BIKE,BIN,STACK,POTS,HOSE,LADDER,CANS,TOYS,TEA}=shape;
const BINS=[0x46584b,0x41524a,0x3a4a3f,0x303335,0x303335,0x3a3c3b,0x9c8440,0x5d4a38],BOXES=[0x4d6350,0x6b4038,0x4a5a68,0x83878a,0x6f6250,0x3b3f40,0x8a7a4a];

/** `plans`, `things`, `corners` and `lay` come from yards.js. Returns the kinds made here. */
export function yardLife(scene,{town,plans,things,corners,lay}){
 const kind=(name,geometry,reach=60,o={})=>instances(scene,{name,near:geometry,reach,shadow:reach,...o});
 const own={
  bike:kind('velosipēds pie sienas',shape.bicycle(false),75,{far:shape.bicycle(false,true),lod:26}),step:kind('dāmu velosipēds',shape.bicycle(true),75,{far:shape.bicycle(true,true),lod:26}),
  bin:kind('atkritumu tvertne',shape.wheelieBin(),75),box:kind('pastkastīte pie vārtiem',shape.gateBox(),70),
  stack:kind('malka zem pārklāja',shape.tarpStack(),100,{far:shape.tarpStack(true),lod:30}),pots:kind('puķpodi pie durvīm',shape.flowerPots(),45),
  hose:kind('dārza šļūtene',shape.hose(),40),ladder:kind('pieslietas kāpnes',shape.ladder(),80),cans:kind('lejkanna un spaiņi',shape.wateringCan(),45),
  toys:kind('rotaļlietas',shape.toys(),45),tea:kind('dārza galds',shape.gardenSet(),70)
 };
 const doors=town.buildings.filter(b=>b.doorPoint).map(b=>b.doorPoint);
 const trees=near(32),panels=near(16);
 for(const t of town.trees)trees.add(t,t,3,t);
 for(const o of obstacles)if(o.kind==='fence'||o.kind==='hedge')panels.add([o.x,o.z],[o.x2,o.z2],6,o);
 const yawOf=(x,z)=>Math.atan2(x,z);
 /** Is there room for `w` by `d` metres with the front along (ax,az)? `gap` metres stay free before every door. */
 function fits(x,z,ax,az,w,d,{allow='',drop=.22,gap=1.1,air=.03}={}){
  for(const [a,b] of doors){
   if(Math.abs(a-x)+Math.abs(b-z)>9)continue;
   if(Math.max(Math.abs((a-x)*az-(b-z)*ax)-w/2,Math.abs((a-x)*ax+(b-z)*az)-d/2)<gap)return false;
  }
  if(trees.at(x,z).some(t=>Math.hypot(t[0]-x,t[1]-z)<Math.min(w,d)/2+(t.spruce?2.2:.7)))return false;
  const levels=corners(x,z,ax,az,w,d).map(q=>H(...q));if(Math.max(...levels)-Math.min(...levels)>drop)return false;
  const half=Math.min(w,d)/2,long=Math.max(w,d)/2-half,[u,v]=d>=w?[ax,az]:[az,-ax],n=Math.ceil(long/half/.8);
  for(let i=-n;i<=n;i++){const s=n?long*i/n:0;if(!free(x+u*s,z+v*s,half+air,allow))return false}
  return true;
 }
 function book(x,z,ax,az,w,d){const half=Math.min(w,d)/2,long=Math.max(w,d)/2-half,[u,v]=d>=w?[ax,az]:[az,-ax];claim(x-u*long,z-v*long,half+.1,x+u*long,z+v*long)}
 const counts={};
 for(const {b,dx,dz,at,box:[u0,u1,v0,v1],drive} of plans){
  const rand=dice(b.i^77261);rand();
  const any=list=>list[Math.floor(rand()*list.length)],put=(name,o)=>{own[name].put(o);counts[name]=(counts[name]||0)+1};
  // Tells which way round the outline runs, for the outsides of its walls.
  const turn=Math.sign(b.p.reduce((s,[x,z],i)=>{const [u,v]=b.p[(i+1)%b.p.length];return s+x*v-u*z},0));
  // Under a wall: between two windows or towards a corner, where the walls of buildings.js have nothing.
  const spots=[];
  for(const [i,a] of b.p.entries()){
   const c=b.p[(i+1)%b.p.length],l=Math.hypot(c[0]-a[0],c[1]-a[1]);if(l<2.4)continue;
   const t=[(c[0]-a[0])/l,(c[1]-a[1])/l],n=[t[1]*turn,-t[0]*turn],street=-(n[0]*dx+n[1]*dz),bays=Math.max(1,Math.round(l/3.47));
   for(const s of [1.55,l-1.55,...Array.from({length:bays-1},(_,k)=>l*(k+1)/bays)])if(s>.8&&s<l-.8)spots.push({x:a[0]+t[0]*s,z:a[1]+t[1]*s,n,l,s,street});
  }
  /** Against the house; `toward` is how much the side to the street counts. */
  function lean(name,[w,d],toward,o={},build=null){
   const list=spots.filter(p=>p.s>w/2+.55&&p.l-p.s>w/2+.55).map(p=>[p,rand()+toward*p.street]).sort((a,b)=>b[1]-a[1]);
   for(const [{x,z,n}] of list){
    const off=.12+d/2,X=x+n[0]*off,Z=z+n[1]*off;if(!fits(X,Z,...n,w,d,{gap:1.0}))continue;
    // What leans is measured from the wall, the rest from its own middle.
    const [p,q]=build?[X,Z]:[x+n[0]*.11,z+n[1]*.11];
    put(name,{...lay(X,Z,...n,w,d),x:p,z:q,y:H(X,Z),pitch:0,...o});book(X,Z,...n,w,d);return true;
   }
   return false;
  }
  /** On the grass beside or behind the house. `square` stands along the house and looks at the street or aside. */
  function lawn(name,[w,d],back,o={},square=false){
   for(let i=0;i<14;i++){
    const [x,z]=at(u0-6+rand()*(u1-u0+12),v0+rand()*(v1-v0+back)),a=square?yawOf(-dx,-dz)+(rand()-.5)*.12+(rand()<.3?Math.PI/2:0):rand()*6.28,ax=Math.sin(a),az=Math.cos(a);
    if(plans.some(q=>q.b!==b&&Math.hypot(q.b.x-x,q.b.z-z)<Math.hypot(b.x-x,b.z-z)+1)||!fits(x,z,ax,az,w,d,{air:.25}))continue;
    put(name,{...lay(x,z,ax,az,w,d),...o});book(x,z,ax,az,w,d);return true;
   }
   return false;
  }
  // The two wings of the fence as verges.js has built them: u along it from the middle of the gate.
  const wings=[[],[]];let gate=null;
  if(b.gate){
   const [[a,c],[x,z]]=b.gate,l=Math.hypot(x-a,z-c)||1,inX=(x-a)/l,inZ=(z-c)/l,put=([p,q])=>[(p-x)*inZ-(q-z)*inX,(p-x)*inX+(q-z)*inZ];
   gate={at:(u,v)=>[x+inZ*u+inX*v,z-inX*u+inZ*v],inX,inZ};
   for(const o of panels.at(x,z)){
    const [p,m]=put([o.x,o.z]),[q,k]=put([o.x2,o.z2]);
    if(Math.abs(m)<.12&&Math.abs(k)<.12&&p*q>0&&Math.min(Math.abs(p),Math.abs(q))<7)wings[p>0?1:0].push([Math.min(Math.abs(p),Math.abs(q)),Math.max(Math.abs(p),Math.abs(q)),o]);
   }
   for(const w of wings)w.sort((a,b)=>a[0]-b[0]);
  }
  const fence=(side,u)=>wings[side].find(([a,b])=>u>=a-.05&&u<=b+.05)?.[2];
  // The letter box stands in front of the fence, a hand's width beside the gate post.
  if(gate&&rand()<.82)for(const side of rand()<.6?[1,0]:[0,1]){
   if(!wings[side].length)continue;
   const u=wings[side][0][0]+.34,o=fence(side,u);if(!o)continue;
   const [x,z]=gate.at(side?u:-u,-o.radius-.13),q=closest(x,z);
   if(q.s&&q.d<q.s.r.w/2+1||!free(x,z,.09,'fence hedge path claim'))continue;
   put('box',{x,z,yaw:yawOf(-gate.inX,-gate.inZ)+(rand()-.5)*.08,color:any(BOXES),roll:(rand()-.5)*.05});claim(x,z,.15);break;
  }
  /** Inside the front fence, beside the gate. */
  function atFence(name,[w,d],o,leans){
   for(const side of rand()<.5?[1,0]:[0,1])for(const more of [.35,1.3,2.4]){
    if(!wings[side].length)continue;
    const u=wings[side][0][0]+more+w/2,p=[fence(side,u-w*.4),fence(side,u),fence(side,u+w*.4)];
    if(p.some(q=>!q||q.kind!=='fence'||q.height<.8))continue;
    const [x,z]=gate.at(side?u:-u,.12+d/2),n=[gate.inX,gate.inZ];if(!fits(x,z,...n,w,d,{allow:'fence',gap:1.2}))continue;
    const [X,Z]=leans?gate.at(side?u:-u,.05):[x,z];
    put(name,{...lay(x,z,...n,w,d),x:X,z:Z,y:H(x,z),pitch:0,...o});book(x,z,...n,w,d);return true;
   }
   return false;
  }
  const worn=()=>any([0xffffff,0xe6ddd0,0xc9d2dc,0xb9b4ac]);
  const make={
   bike(){if(winter&&rand()<.65)return false;const name=rand()<.5?'bike':'step',o={color:worn()};return rand()<.45&&atFence(name,BIKE,o,true)||lean(name,BIKE,.35,o)},
   bin(){const o={color:any(BINS)},two=rand()<.35;if(!(rand()<.4&&atFence('bin',BIN,o)||lean('bin',BIN,.3,o,1)))return false;
    if(two){const last=own.bin.items.at(-1),yaw=2*Math.atan2(last.q.y,last.q.w),ax=Math.sin(yaw),az=Math.cos(yaw);
     for(const s of [.72,-.72]){const x=last.x+az*s,z=last.z-ax*s;if(!fits(x,z,ax,az,BIN[0]-.12,BIN[1],{allow:'fence claim',gap:1}))continue;put('bin',{...lay(x,z,ax,az,...BIN),pitch:0,yaw:yaw+(rand()-.5)*.16,color:any(BINS)});book(x,z,ax,az,...BIN);break}}
    return true},
   // Beside the steps, clear of the path.
   pots(){
    if(!b.doorPoint)return false;
    const [x,z]=b.doorPoint,p=spots.length&&spots.reduce((a,q)=>{const d=Math.abs((x-q.x)*q.n[0]+(z-q.z)*q.n[1])+.02*Math.hypot(x-q.x,z-q.z);return !a||d<a[1]?[q,d]:a},null);
    if(!p||p[1]>.4)return false;const [nx,nz]=p[0].n;
    for(const s of rand()<.5?[1,-1]:[-1,1])for(const u of [1.42,1.62]){
     const X=x+nz*s*u+nx*.68,Z=z-nx*s*u+nz*.68;
     if(fits(X,Z,nx,nz,...POTS,{gap:.1,drop:.15})){put('pots',{...lay(X,Z,nx,nz,...POTS),yaw:yawOf(nx,nz)+(rand()-.5)*1.4,scale:.9+rand()*.3});book(X,Z,nx,nz,...POTS);return true}
    }
    return false;
   },
   stack:()=>lawn('stack',STACK,9,{color:any([0xffffff,0xf1e7dc,0xdfe3e6])},true),
   hose:()=>!winter&&lean('hose',HOSE,.05,{color:any([0xffffff,0xe9dfb4,0xd6e0d2])}),
   cans:()=>!winter&&lean('cans',CANS,.2,{},1),
   toys:()=>!festive&&lawn('toys',TOYS,5),
   tea:()=>!winter&&lawn('tea',TEA,6,{color:any([0xffffff,0xffffff,0x8fa08c])}),
   ladder(){
    for(const [list,w,d,scale] of [[things.shed,2.6,2.1,.76],[things.plank,3.5,5.7,.80],[things.brick,3.5,5.7,1]])for(const o of list.items){
     if(Math.hypot(o.x-b.x,o.z-b.z)>26||o.ladder)continue;
     const yaw=2*Math.atan2(o.q.y,o.q.w),ax=Math.sin(yaw),az=Math.cos(yaw);
     for(const s of rand()<.5?[1,-1]:[-1,1])for(const t of [0,-.22,.22]){
      const n=[az*s,-ax*s],W=LADDER[0]*scale,D=LADDER[1]*scale,X=o.x+n[0]*(w/2+.06+D/2)+ax*t*d,Z=o.z+n[1]*(w/2+.06+D/2)+az*t*d;
      if(!fits(X,Z,...n,W,D-.1,{allow:'claim'}))continue;
      o.ladder=true;put('ladder',{x:o.x+n[0]*(w/2+.02)+ax*t*d,z:o.z+n[1]*(w/2+.02)+az*t*d,y:H(X,Z),yaw:yawOf(...n),scale,color:worn()});book(X,Z,...n,W,D);return true;
     }
    }
    return false;
   }
  };
  const chance={bin:1.2,bike:1,pots:.9,ladder:.9,stack:.45,cans:.5,hose:.5,toys:.35,tea:.45};
  let left=1+Math.floor(rand()*3.6);
  for(const [name] of Object.entries(chance).map(([name,c])=>[name,rand()**(1/c)]).sort((a,b)=>b[1]-a[1])){if(!left)break;if(make[name]())left--}
 }
 return {all:Object.values(own),counts};
}
