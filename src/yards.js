// Gardens, driveways, small garages and cars at home around the private houses, and the yards of the
// blocks of flats. Nothing here is surveyed: every house draws its own yard from its number on the
// map, the same for every player, and only what clear.js finds room for is built.
import {H} from './height.js';
import {closest,registerFences,blocked} from './town.js';
import {free,freeLine,claim,patch,dice} from './clear.js';
import {near} from './corners.js';
import {treeSquares} from './tree-squares.js';
import {instances} from './instances.js';
import {COARSE,homeCar,homeFinish} from './parked.js';
import {winter,festive} from './season.js';
import {light,ultra,part} from './device.js';
const {pick}=part('sikumi');
import {yardCars} from './liepajas-map.js';
import {isYardBlock} from './liepajas-doors.js';
import * as shape from './yard-things.js';
import * as more from './yard-more.js';
import {blockYards} from './block-yard.js';
import {designs,yardPlans} from './centre-blocks.js';

const {GARAGE,CARPORT,SHED,TUNNEL,BED,LINE,WOOD}=shape;
const CAR=[1.72,4.3],HALF=1.2; // half the width of a drive
const paints=[0x71818b,0x26374d,0x859e9f,0xb7bbc1,0x783635,0x343338,0xdedbcf,0x254751,0x89857e,0x5e2230,0x8f9aa3,0x1f2a24,0xa39a7f,0x3d5a78,...ultra?[0xaeb3b6,0x9da3a6,0x232527,0x8b2b28,0xe3e1d9,0x4b5a4e]:[]];

export function yards(scene,town,excluded){
 const reach=pick(75,95,125),small=pick(45,60,80);
 const kind=(name,near,o={})=>instances(scene,{name,near,reach,shadow:light?0:o.reach||reach,...o});
 const things={
  brick:kind('ķieģeļu garāža',shape.brickGarage(),{reach:reach*1.5}),plank:kind('dēļu garāža',shape.plankGarage(),{reach:reach*1.5}),
  carport:kind('nojume',shape.carport(),{reach:reach*1.5}),shed:kind('šķūnītis',shape.shed(),{reach:reach*1.5}),tunnel:kind('plēves siltumnīca',shape.tunnel()),
  potatoes:kind('kartupeļu dobe',shape.bed(true),{reach:small,shadow:0}),greens:kind('sakņu dobe',shape.bed(false),{reach:small,shadow:0}),
  currant:kind('ogu krūms',shape.currant(false),{far:shape.currant(true),lod:32,shadow:light?0:32}),line:kind('veļas aukla',shape.clothesline()),
  bench:kind('dārza sols',shape.bench(),{reach:small}),barrel:kind('ūdens muca',shape.barrel(),{reach:small}),barrow:kind('ķerra',shape.wheelbarrow(),{reach:small,shadow:0}),
  sandbox:kind('smilšu kaste',shape.sandbox(),{reach:small,shadow:0}),compost:kind('komposts',shape.compost(),{reach:small,shadow:0}),
  wood:kind('malkas krāvums',shape.firewood(),{reach:small}),frame:kind('paklāju stienis',shape.carpetFrame()),
  trampoline:kind('batuts',more.trampoline(),{far:more.trampoline(true),lod:pick(14,20,28,38)}),swing:kind('šūpoles',more.swing()),hives:kind('bišu stropi',more.beehives(),{reach:small}),
  trailer:kind('piekabe',more.trailer()),tractor:kind('traktoriņš',more.tractor()),heap:kind('grants kaudze',more.gravelHeap(),{reach:small}),
  kennel:kind('suņu būda',more.kennel(),{reach:small}),tyre:kind('puķu riepa',more.flowerTyre(),{reach:small,shadow:0})
 };
 const cars=[0,1,2].map(t=>instances(scene,{name:'auto pagalmā '+t,near:homeCar(t,false),far:homeCar(t,true),least:homeCar(t,2),last:COARSE,material:homeFinish(),lod:pick(14,22,34,46),reach:pick(110,150,200),shadow:light?0:pick(14,22,34,46)}));

 const trees=treeSquares(town.trees),square=v=>Math.floor(v/64);
 const doors=near(16);for(const {doorPoint:p} of town.buildings)if(p)doors.add(p,p,12.1,p);
 // A thing `w` wide and `d` long, its front looking along (dx,dz).
 const corners=(x,z,dx,dz,w,d)=>{const a=dz*w/2,b=dx*d/2,c=dx*w/2,e=dz*d/2;return [[x-a-b,z+c-e],[x+a-b,z-c-e],[x+a+b,z-c+e],[x-a+b,z+c+e]]};
 /** Is the whole footprint free, with `air` around it, and level within `drop` metres? Discs along it, then its two square ends. */
 function room(x,z,dx,dz,w,d,air=.25,drop=.4,allow=''){
  // The steps in front of a door are not solid for `free`.
  const steps=doors.at(x,z);
  for(let i=0;i<steps.length;i++){
   const g=steps[i][0]-x,h=steps[i][1]-z;if(Math.abs(g)+Math.abs(h)>12)continue;
   if(Math.max(Math.abs(g*dz-h*dx)-w/2,Math.abs(g*dx+h*dz)-d/2)<1.45)return false;
  }
  // The heights of its four corners.
  const a=dz*w/2,b=dx*d/2,c=dx*w/2,g=dz*d/2,h=H(x-a-b,z+c-g),j=H(x+a-b,z-c-g),k=H(x+a+b,z-c+g),l=H(x-a+b,z+c+g);
  if(Math.max(h,j,k,l)-Math.min(h,j,k,l)>drop)return false;
  const half=Math.min(w,d)/2+air,long=Math.max(w,d)/2+air,u=d>=w?dx:dz,v=d>=w?dz:-dx,end=long-half;
  const n=Math.ceil(end/half/1.2);
  for(let i=-n;i<=n;i++)if(blocked(x+u*end*(n?i/n:0),z+v*end*(n?i/n:0),half))return false; // most places fail here, and it is quick
  for(let i=-n;i<=n;i++)if(!free(x+u*end*(n?i/n:0),z+v*end*(n?i/n:0),half,allow))return false;
  const e=long-.3,f=half-.3;
  for(const s of [-1,1])if(!freeLine([x+u*e*s-v*f,z+v*e*s+u*f],[x+u*e*s+v*f,z+v*e*s-u*f],.3,allow))return false;
  return true;
 }
 function book(x,z,dx,dz,w,d,air=.15){
  const half=Math.min(w,d)/2,long=Math.max(w,d)/2-half,[u,v]=d>=w?[dx,dz]:[dz,-dx];
  claim(x-u*long,z-v*long,half+air,x+u*long,z+v*long);
 }
 /** Lies on the slope of the ground. */
 function lay(x,z,dx,dz,w,d){
  const yaw=Math.atan2(dx,dz),n=H(x+dx*d/2,z+dz*d/2)-H(x-dx*d/2,z-dz*d/2),m=H(x+dz*w/2,z-dx*w/2)-H(x-dz*w/2,z+dx*w/2);
  return {x,z,yaw,pitch:-Math.atan2(n,d),roll:Math.atan2(m,w)};
 }
 /** Walls and parked cars do not give way: the barrier is the outline that is seen. */
 function rigid(x,z,dx,dz,w,d){const p=corners(x,z,dx,dz,w-.11,d-.11);registerFences([[...p,p[0]]])}
 /** A long thing that falls when hit. */
 const bar=(x,z,dx,dz,half,radius,height,kind='fence')=>({kind,radius,height,x:x-dz*half,z:z+dx*half,x2:x+dz*half,z2:z-dx*half});

 function car(x,z,dx,dz,rand,type=Math.floor(rand()*3),color=paints[Math.floor(rand()*paints.length)],scale=1){
  const w=CAR[0]*scale,d=(type?4.33:4.14)*scale;
  cars[type].put({...lay(x,z,dx,dz,w,d),y:H(x,z)-.02,color,scale});
  rigid(x,z,dx,dz,w,d);book(x,z,dx,dz,w,d);
  patch(corners(x,z,dx,dz,w-.15,d-.2),'#55524c');
 }
 function garage(x,z,dx,dz,rand,open){
  const [w,d]=open?CARPORT:GARAGE,front=H(x+dx*d/2,z+dz*d/2),yaw=Math.atan2(dx,dz);
  if(open){
   things.carport.put({x,z,yaw,y:front});
   for(const s of [-1,1])for(const j of [-1,0,1]){const [a,b]=[x+dz*s*(w/2-.08)+dx*j*(d/2-.1),z-dx*s*(w/2-.08)+dz*j*(d/2-.1)];registerFences([[[a-.02,b],[a+.02,b]]])}
   patch(corners(x,z,dx,dz,w-.5,d),'#99948a');
   if(rand()<.6)car(x,z,dx,dz,rand);
  }else{
   (rand()<.55?things.brick:things.plank).put({x,z,yaw,y:front,color:[0xffffff,0xf1ece2,0xdfe0dc,0xe8d8c8][Math.floor(rand()*4)]});
   rigid(x,z,dx,dz,w,d);
  }
  book(x,z,dx,dz,w,d);
 }
 /** Wheel ruts, slabs or gravel from the road at `a` to `b`, as seen along (dx,dz) from the road. */
 function drive(x,z,dx,dz,from,to,rand){
  const at=(s,t)=>[x+dx*t+dz*s,z+dz*t-dx*s],style=rand();
  const strip=(s,w,a,b,fill,rim,rough=0)=>{const l=[],r=[];for(let t=a,n=Math.max(1,Math.round((b-a)/1.6)),i=0;i<=n;i++){t=a+(b-a)*i/n;l.push(at(s-w/2-rough*rand(),t));r.unshift(at(s+w/2+rough*rand(),t))}patch([...l,...r],fill,rim)};
  // The mouth widens towards the road, where every car cuts the corner.
  patch([at(-2.1,from-.5),at(2.1,from-.5),at(1.35,from+1.5),at(1.25,from+2.6),at(-1.25,from+2.6),at(-1.4,from+1.4)],style<.42?'#ab8968':'#a39a8b');
  if(style<.42)for(const s of [-.72,.72])strip(s,.62,from+1.5,to,'#ab8968','#8f8a63',.14);
  else if(style<.62)strip(0,2.35,from+1.5,to,'#b08e6c','#8f8a63',.2);
  else if(style<.84)for(let t=from+1.7;t<to-.4;t+=1.56)for(const s of [-.72,.72]){const j=(rand()-.5)*.09;strip(s+j,1.28,t+j,Math.min(to,t+1.44),rand()<.3?'#a5a198':'#b0aca3','#7f8263')}
  else strip(0,2.6,from+1.2,to,'#c0b59c','#8d8672');
 }

 const counts={drives:0,garages:0,cars:0,gardens:0};
 const centre=blockYards(scene,yardPlans,{things,car}); // the surveyed yards first
 const own=new Set(['house','detached','residential','yes']);
 const homes=town.buildings.filter(b=>b.address&&!excluded.has(b.i)&&!b.name&&!b.shop&&!b.shed&&own.has(b.kind)&&b.l<=21&&b.l*b.w>45&&!(b.n>2));
 const plans=[];
 for(const b of homes){
  const rand=dice(b.i^51829);rand();
  const q=closest(b.x,b.z,false,r=>r.w>=3&&r.name&&b.address.startsWith(r.name)&&b.address[r.name.length]===' '&&r.k!=='raceway');
  if(!q.s||q.d<6||q.d>42)continue;
  // Straight in from the street, and along the house where it stands nearly square to it.
  let dx=(b.x-q.x)/q.d,dz=(b.z-q.z)/q.d;
  const edge=Math.atan2(dz,dx),turn=Math.round((edge-b.a)/(Math.PI/2))*Math.PI/2+b.a;
  if(Math.abs(edge-turn)<.35){dx=Math.cos(turn);dz=Math.sin(turn)}
  const U=p=>(p[0]-b.x)*dz-(p[1]-b.z)*dx,V=p=>(p[0]-b.x)*dx+(p[1]-b.z)*dz,at=(u,v)=>[b.x+dz*u+dx*v,b.z-dx*u+dz*v];
  const us=b.p.map(U),vs=b.p.map(V);
  plans.push({b,rand,q,dx,dz,at,U,box:[Math.min(...us),Math.max(...us),Math.min(...vs),Math.max(...vs)]});
 }
 /** The edge of the road straight ahead of a drive `u` metres beside the middle of the house, or -60 and less. */
 function kerb(at,u,v){
  while(v>-60){const p=at(u,v),c=closest(p[0],p[1]);if(!c.s)break;const e=c.d-c.s.r.w/2;if(e<.08)return v-e;v-=Math.max(.05,e*.6)}
  return v;
 }
 // Cars first, everywhere, so that no neighbour's currants take the only way in.
 for(const plan of plans){
  const {rand,q,dx,dz,at,box:[u0,u1,v0,v1]}=plan,wants=rand();
  if(wants>.8)continue;
  const first=rand()<.5?1:-1;let best=null;
  const gate=plan.b.gate&&plan.U(plan.b.gate[1]),ways=[];
  // The gate in the fence decides, if it stands beside the house. Without a fence any side will do.
  if(gate!==undefined&&(gate>u1+1.6||gate<u0-1.6))ways.push(gate);
  else for(const side of [first,-first])for(const gap of [2,2.5,3.1,3.8,4.7])ways.push((side>0?u1:u0)+side*gap);
  // Low boughs reach further than the trunk that `free` knows. Of the trees around, only those beside one of the ways: how far
  // to the side and how far behind, one pair after another.
  const trunks=[],{x:X,z:Z}=plan.b,i=square(X),j=square(Z),left=Math.min(...ways)-2.5,right=Math.max(...ways)+2.5;
  trees(X,Z,109,t=>{
   const x=t[0],z=t[1];if(square(x-45)>i||square(x+45)<i||square(z-45)>j||square(z+45)<j)return false;
   const a=plan.U(t);if(a>left&&a<right)trunks.push(a,(x-X)*dx+(z-Z)*dz);
   return false;
  });
  const open=(u,from,to)=>{for(let i=0;i<trunks.length;i+=2)if(Math.abs(trunks[i]-u)<2.4&&trunks[i+1]>from-1.5&&trunks[i+1]<to+1)return false;return true};
  // Quicker than all of `free`, so it is asked before anything else.
  const passable=(u,from,to,half)=>{for(let v=from;v<to;v+=1){const p=at(u,v);if(blocked(p[0],p[1],half))return false}return true};
  const way=(u,from,to,half)=>freeLine(at(u,from),at(u,to),half,'walk path');
  for(const u of ways){
   if(best)break;
   const v=kerb(at,u,v0),road=closest(...at(u,v));
   if(v<=-60||road.s?.r!==q.s.r&&road.s?.r.name!==q.s.r.name)continue;
   const start=v+HALF+.95,spot=Math.max(v0+2.4,start+2.4);
   if(spot-v>38||spot>v1+3)continue;
   const clear=to=>open(u,start-1,to)&&passable(u,start,to-HALF,HALF)&&room(...at(u,spot),dx,dz,...CAR,.2,.5)&&way(u,start,to-HALF,HALF);
   if(blocked(...at(u,v+.9),1.2)||!clear(spot+2.3))continue;
   best={u,edge:v,spot,to:spot+2.3,garage:null};
   if(wants<.42)for(const back of [v1-GARAGE[1]/2,v1+.6,v1+2.5,v1+4.5]){
    const g=Math.max(spot,back),face=g-GARAGE[1]/2;
    if(face-v>40||face-v<6.5)continue;
    if(!passable(u,start,face-HALF,HALF)||!room(...at(u,g),-dx,-dz,...GARAGE,.3,.4)||!way(u,start,face-HALF,HALF))continue;
    best={...best,garage:g,to:face};break;
   }
  }
  if(!best)continue;
  const {u,edge,spot,to,garage:g}=best;
  counts.drives++;plan.drive=best;
  drive(...at(u,0),dx,dz,edge,to,rand);
  if(g){garage(...at(u,g),-dx,-dz,rand,rand()<.25);counts.garages++}
  // Two of three are out, or behind the garage doors.
  if(rand()<(g?.36:.6)){
   const v=g?Math.min(spot+rand(),to-2.6):spot+rand()*.4-.2;
   if(room(...at(u,v),dx,dz,...CAR,.1,.5,'')&&v-2.2>edge+1.5){car(...at(u,v),...rand()<.7?[dx,dz]:[-dx,-dz],rand);counts.cars++}
  }
  const [a,b]=[at(u,edge+.8),at(u,to-HALF)];claim(...a,HALF+.1,...b);
 }
 // x, z, x, z and so on: every house looks at all the others, and every try at those nearby.
 const middles=new Float64Array(homes.length*2);homes.forEach((b,i)=>{middles[i*2]=b.x;middles[i*2+1]=b.z});
 function around(b){
  const X=b.x,Z=b.z,found=[];
  for(let i=0;i<homes.length;i++){const x=middles[i*2],z=middles[i*2+1];if(Math.abs(x-X)<70&&Math.abs(z-Z)<70&&homes[i]!==b)found.push(x,z)}
  return found;
 }
 for(const plan of plans){
  const {b,rand,dx,dz,at,box:[u0,u1,v0,v1]}=plan,X=b.x,Z=b.z,others=around(b);
  const mine=(x,z)=>{const d=Math.hypot(X-x,Z-z)+1,k=d*d;for(let i=0;i<others.length;i+=2)if((others[i]-x)**2+(others[i+1]-z)**2<k)return false;return true};
  /** Tries places behind the house and to its sides; `build` gets the first that is free. */
  function seek(w,d,build,{air=.35,drop=.35,tries=12,back=1.6,deep=13,aside=7}={}){
   for(let i=0;i<tries;i++){
    const u=u0-aside+rand()*(u1-u0+2*aside),behind=u>u0-1&&u<u1+1,v=(behind?v1+back:v0+2.5)+d/2+rand()*(behind?deep:v1-v0+deep-3);
    const flip=rand()<.5,p=at(u,v),x=p[0],z=p[1],a=flip?dz:-dx,c=flip?-dx:-dz;
    if(mine(x,z)&&room(x,z,a,c,w,d,air,drop)){build(x,z,a,c);return true}
   }
   return false;
  }
  let green=0;
  function tunnel(x,z,a,c){
   green++;const p=lay(x,z,a,c,...TUNNEL);things.tunnel.put({...p,roll:0});rigid(x,z,a,c,...TUNNEL);book(x,z,a,c,...TUNNEL);
  }
  function currants(x,z,a,c,n){
   green++;book(x,z,a,c,1.3,n*1.5);
   for(let i=0;i<n;i++){
    const s=(i-(n-1)/2)*1.5+(rand()-.5)*.2,X=x+a*s,Z=z+c*s,k=.85+rand()*.45;
    things.currant.put({x:X,z:Z,yaw:rand()*6,scale:k,color:[0xffffff,0xe9f2d6,0xf6eedb,0xdcebdd][Math.floor(rand()*4)],solid:{kind:'hedge',radius:.42*k,height:k}});
   }
  }
  function clothesline(x,z,a,c){
   things.line.put({...lay(x,z,a,c,LINE,1.3),pitch:0,solid:bar(x,z,a,c,LINE/2,.06,1.9)});book(x,z,a,c,LINE+.2,1.3);
  }
  // Baznīcas iela 16. Keep the greenhouse and leave room between the washing and the currants
  // for the saloon on blocks (e46-yard.js). Re-rolling this yard would put a shed by the car.
  if(b.i===659613552){
   tunnel(58.51,-348.23,dz,-dx);
   currants(59.56,-353.04,dz,-dx,2);
   currants(64.42,-353.85,dz,-dx,2);
   clothesline(59.50,-358.95,-dx,-dz);
   counts.gardens++;continue;
  }
  if(rand()<.62){
   // Beds lie side by side like in a real kitchen garden, one path between each two.
   const n=2+Math.floor(rand()*3),wide=n*1.75;
   seek(wide,BED[1],(x,z,a,c)=>{
    green++;book(x,z,a,c,wide,BED[1],.1);
    if(!winter)patch(corners(x,z,a,c,wide+.3,BED[1]+.5),'#6d5f4b','#838a55',2);
    for(let i=0;i<n;i++){const s=(i-(n-1)/2)*1.75,full=rand()<.45;if(!festive)(full?things.potatoes:things.greens).put(lay(x+c*s,z-a*s,a,c,...BED))} // under the snow in winter
   },{air:.3,drop:.5});
  }
  if(rand()<.3)seek(...TUNNEL,tunnel,{drop:.35});
  if(rand()<.66){
   const n=2+Math.floor(rand()*4);
   seek(1.3,n*1.5,(x,z,a,c)=>currants(x,z,a,c,n),{drop:.7});
  }
  if(rand()<.24)seek(...SHED,(x,z,a,c)=>{things.shed.put({x,z,y:H(x+a,z+c),yaw:Math.atan2(a,c),color:[0xffffff,0xd9e2dc,0xe6d3c0][Math.floor(rand()*3)]});rigid(x,z,a,c,...SHED);book(x,z,a,c,...SHED,.4)},{drop:.3,deep:9});
  if(rand()<.3)seek(LINE+.2,1.3,clothesline,{drop:.3});
  if(rand()<.24)seek(1.15,1.15,(x,z,a,c)=>{things.compost.put({x,z,yaw:Math.atan2(a,c),solid:{kind:'fence',radius:.55,height:1}});book(x,z,a,c,1.15,1.15)},{back:6});
  if(rand()<.1)seek(1.9,1.9,(x,z,a,c)=>{things.sandbox.put({...lay(x,z,a,c,1.8,1.8),solid:{kind:'fence',radius:.88,height:.3}});book(x,z,a,c,1.9,1.9)});
  if(rand()<.2)seek(.8,1.8,(x,z,a,c)=>{things.barrow.put({x,z,yaw:Math.atan2(a,c),color:[0xffffff,0xffc9a8,0xc9d6ff][Math.floor(rand()*3)],solid:{kind:'sign',radius:.32,height:.6}});book(x,z,a,c,.8,1.8)},{deep:8});
  // Things that lean on the house: never at a door, never at the street side.
  const walls=b.edges.map(e=>{
   const l=Math.hypot(e.dx,e.dz),t=[e.dx/l,e.dz/l],m=[e.a[0]+e.dx/2,e.a[1]+e.dz/2];let n=[t[1],-t[0]];
   if(!blocked(m[0]-n[0]*.5,m[1]-n[1]*.5,.02))n=[-n[0],-n[1]]; // the house itself is on the other side
   return {l,t,n,m};
  }).filter(w=>w.l>2.8&&w.n[0]*dx+w.n[1]*dz>-.6);
  function lean(w,d,build){
   for(let i=0;i<6&&walls.length;i++){
    const e=walls[Math.floor(rand()*walls.length)];if(e.l<w+.5)continue;
    const s=(rand()-.5)*(e.l-w-.3),off=d/2+.16,x=e.m[0]+e.t[0]*s+e.n[0]*off,z=e.m[1]+e.t[1]*s+e.n[1]*off;
    if(b.doorPoint&&Math.hypot(x-b.doorPoint[0],z-b.doorPoint[1])<w/2+1.2)continue;
    if(room(x,z,...e.n,w,d,.02,.25)){build(x,z,...e.n);book(x,z,...e.n,w,d,.1);return}
   }
  }
  if(rand()<.42)lean(WOOD+.1,.46,(x,z,a,c)=>things.wood.put({x,z,yaw:Math.atan2(a,c),solid:bar(x,z,a,c,WOOD/2,.2,1.1)}));
  if(rand()<.4)lean(.62,.62,(x,z)=>things.barrel.put({x,z,yaw:rand()*6,color:[0x3a62a0,0x3a62a0,0x5c6b62,0x8a5238,0x2e3234][Math.floor(rand()*5)],solid:{kind:'sign',radius:.3,height:.88}}));
  if(rand()<.36)lean(1.7,.55,(x,z,a,c)=>things.bench.put({x,z,yaw:Math.atan2(a,c),solid:bar(x,z,a,c,.7,.2,.85)}));
  // Not every house has all of it. These come last, so that nothing above them moves.
  if(rand()<.16)seek(more.TRAMPOLINE,more.TRAMPOLINE,(x,z,a,c)=>{things.trampoline.put({...lay(x,z,a,c,3,3),solid:{kind:'fence',radius:1.5,height:.9}});book(x,z,a,c,3.1,3.1)},{drop:.3});
  if(rand()<.13)seek(...more.SWING,(x,z,a,c)=>{things.swing.put({x,z,yaw:Math.atan2(a,c),color:[0xffffff,0xdfe7e0,0xf0dcc6][Math.floor(rand()*3)],solid:bar(x,z,a,c,1.4,.35,2.1)});book(x,z,a,c,...more.SWING)},{drop:.25});
  if(rand()<.13)seek(...more.TRAILER,(x,z,a,c)=>{things.trailer.put({...lay(x,z,a,c,...more.TRAILER),solid:bar(x,z,c,-a,1.1,.62,.9)});book(x,z,a,c,...more.TRAILER)},{drop:.3,deep:8});
  if(rand()<.055)seek(...more.TRACTOR,(x,z,a,c)=>{things.tractor.put({...lay(x,z,a,c,...more.TRACTOR),color:[0xffffff,0xb9cdf0,0xffffff][Math.floor(rand()*3)]});rigid(x,z,a,c,1.4,3.1);book(x,z,a,c,...more.TRACTOR)},{drop:.3});
  if(rand()<.08)seek(...more.HIVES,(x,z,a,c)=>{things.hives.put({...lay(x,z,a,c,...more.HIVES),solid:bar(x,z,a,c,1.3,.3,.9)});book(x,z,a,c,...more.HIVES,.5)},{back:7,drop:.35});
  if(rand()<.1)seek(more.HEAP,more.HEAP,(x,z,a,c)=>{things.heap.put({...lay(x,z,a,c,2.4,2.4),scale:.8+rand()*.4,color:[0xffffff,0xf3e2c2,0xd9dbe0][Math.floor(rand()*3)],solid:{kind:'hedge',radius:.8,height:.5}});book(x,z,a,c,2.6,2.6)},{deep:8});
  if(rand()<.15)seek(1.7,1.7,(x,z,a,c)=>{things.kennel.put({...lay(x,z,a,c,1,1.2),color:[0xffffff,0xd7e3d4,0xeed2c0][Math.floor(rand()*3)],solid:{kind:'fence',radius:.52,height:1}});book(x,z,a,c,1.5,1.6)},{deep:7,drop:.25});
  if(rand()<.14)seek(1,1,(x,z)=>{things.tyre.put({x,z,yaw:rand()*6,solid:{kind:'hedge',radius:.36,height:.35}});book(x,z,1,0,.8,.8)},{back:-9,deep:9,drop:.2});
  if(green)counts.gardens++;
 }

 // The yards on Liepājas iela were traced from the air, see liepajas-map.js.
 {const rand=dice(6071);for(const [x,z,dir] of yardCars){const dx=Math.sin(dir),dz=-Math.cos(dir);if(room(x,z,dx,dz,...CAR,-.05,.7,'hard path walk')){car(x,z,dx,dz,rand);counts.cars++}}}
 // Blocks of flats: cars beside the drive through the yard, and what stands on the lawn between them.
 const blocks=town.buildings.filter(b=>b.kind==='apartments'&&b.n!==1&&!designs.has(b.i)&&!isYardBlock(b.i));
 // The straight pieces of all drives without a name, measured once and not anew for every block.
 const pieces=[];
 for(const r of town.roads){
  if(r.name||r.w<2.8||r.w>7||r.circle||r.k==='raceway'||r.k==='track')continue;
  for(let i=1;i<r.p.length;i++){
   const [a,c]=r.p[i-1],[u,v]=r.p[i],L=Math.hypot(u-a,v-c);
   if(L>=7)pieces.push({a,c,L,dx:(u-a)/L,dz:(v-c)/L,beside:r.w/2+1.95});
  }
 }
 // A function of its own: written into the loop below it would never be made fast, and leave garbage at each of its half a million throws.
 function besideDrives(b,rand){
  let left=2+Math.floor(rand()*3);
  const reach=b.l/2+16;
  for(let i=0;i<pieces.length&&left;i++){
   const {a,c,L,dx,dz,beside}=pieces[i];
   // Far from the block nothing is placed, but the dice are thrown all the same.
   const far=(a+dx*L/2-b.x)**2+(c+dz*L/2-b.z)**2>(L/2+reach+.01)**2;
   for(let t=3+rand()*3;t<L-3&&left;t+=5.4+rand()*4){
    if(far)continue;
    const x=a+dx*t,z=c+dz*t;if(Math.hypot(x-b.x,z-b.z)>reach)continue;
    for(const s of [1,-1]){
     const off=s*beside,X=x+dz*off,Z=z-dx*off;
     if(rand()<.35||!room(X,Z,dx,dz,...CAR,.12,.45))continue;
     patch(corners(X-dz*s*.35,Z+dx*s*.35,dx,dz,2.7,5.2),'#a39a8b','#8f8a63');car(X,Z,...rand()<.5?[dx,dz]:[-dx,-dz],rand);counts.cars++;left--;break;
    }
   }
  }
 }
 for(const b of blocks){
  const rand=dice(b.i^90217);rand();besideDrives(b,rand);
  const c=Math.cos(b.a),s=Math.sin(b.a);
  function seek(w,d,build){
   for(let i=0;i<26;i++){
    const u=(rand()-.5)*b.l,v=(rand()<.5?1:-1)*(b.w/2+4+rand()*13),x=b.x+c*u-s*v,z=b.z+s*u+c*v,along=rand()<.5,f=along?-s:c,g=along?c:s;
    if(room(x,z,f,g,w,d,.6,.3)){build(x,z,f,g);book(x,z,f,g,w,d,.4);return}
   }
  }
  if(rand()<.8)seek(2.4,.8,(x,z,f,g)=>things.frame.put({...lay(x,z,f,g,2.2,.8),pitch:0,solid:bar(x,z,f,g,1.1,.05,1.6)}));
  if(rand()<.6)seek(1.9,1.9,(x,z,f,g)=>things.sandbox.put({...lay(x,z,f,g,1.8,1.8),solid:{kind:'fence',radius:.88,height:.3}}));
  for(let i=Math.floor(rand()*3);i>0;i--)seek(LINE+.2,1.3,(x,z,f,g)=>things.line.put({...lay(x,z,f,g,LINE,1.3),pitch:0,solid:bar(x,z,f,g,LINE/2,.06,1.9)}));
 }
 doors.clear();
 const all=[...Object.values(things),...cars,...centre.all,centre];
 const update=(x,z)=>{for(const k of all)k.update(x,z)};
 update.counts=counts;update.plans=plans;
 return update;
}
