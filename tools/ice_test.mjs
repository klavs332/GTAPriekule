// Frozen ponds: in winter a car drives on them, in summer the water still stops it. And the ground under every single wheel.
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
import {PACKED_ICE} from '../src/gramzda-ice.js';
const out=await build({stdin:{resolveDir:fileURLToPath(new URL('../src/',import.meta.url)),contents:"export * from './town.js';export {move} from './dynamics.js';export {plunge,sink,sinking,openWater,DOWN} from './sink.js';export {spray} from './snow.js';export {tyreSmoke} from './tyre-smoke.js';export {Scene,PerspectiveCamera} from 'three'"},bundle:true,write:false,format:'esm',loader:{'.bin':'binary'}});
// The season is read once from the address, so each one is its own copy of the game.
const load=async search=>{
 globalThis.location={search,pathname:'/'};
 return import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].contents).toString('base64')+'#'+search);
};
const winter=await load('?ziema'),summer=await load('');delete globalThis.location;
const POND=[-125,-545],idle={forward:false,back:false,left:false,right:false,hand:false}; // the big one in Aizputes iela
const put=(T,kind,x,z,dir=0,speed=0)=>Object.assign(T.car,{x,z,dir,speed,slip:0,steer:0,turn:0,spin:0,phys:null,engine:null,body:null,kind,spec:null});
const run=(T,keys,seconds,until)=>{let t=0;for(;t<seconds&&!until?.(T.car);t+=.01)T.drive(.01,{...idle,...keys});return t};

test('A pond is ice in winter and water in summer',()=>{
 for(const kind of ['bmw','golf','golf3','bora','t5']){
  assert.equal(winter.carBlocked(...POND,0,kind),false,kind);
  assert.equal(summer.carBlocked(...POND,0,kind),true,kind);
 }
 assert.equal(winter.surface({x:POND[0],z:POND[1]}).type,winter.ICE);
 assert.equal(summer.surface({x:POND[0],z:POND[1]}).type,2);
 // Placing things still treats the ice as water.
 assert.equal(winter.blocked(...POND),true);
});
test('In summer the player drives into every pond, goes down and comes back on the road',t=>{
 const T=summer,ponds=T.town.zones.filter(([k])=>k==='water').map(([,p])=>p);let n=0;
 for(const kind of ['golf','t5'])for(const p of ponds){
  // From the bank towards the middle, wherever a car finds a way in.
  const mx=p.reduce((a,b)=>a+b[0],0)/p.length,mz=p.reduce((a,b)=>a+b[1],0)/p.length;
  for(const [x,z] of p.filter((_,i)=>i%5===0)){
   const l=Math.hypot(mx-x,mz-z),dir=Math.atan2(mx-x,z-mz),a=x-(mx-x)/l*5,b=z-(mz-z)/l*5;
   if(T.carBlocked(a,b,dir,kind))continue;
   put(T,kind,a,b,dir,6);T.car.wades=true;
   let wet=false;for(let i=0;i<400&&!(wet=T.plunge(T.car));i++)T.drive(.01,{...idle,forward:true});
   if(!wet)continue; // a tree or a fence stood there
   let time=0,deep=0;while(!T.sink(T.car,.01)){time+=.01;deep=Math.max(deep,T.sinking(T.car).depth);assert.ok(T.openWater(T.car.x,T.car.z),'out of the pond');assert.ok(time<9)}
   assert.ok(Math.abs(time-T.DOWN)<.05&&deep>2.5&&Math.abs(T.car.speed)<1,kind+' '+time+' '+deep);
   T.spawn({x:T.car.x,z:T.car.z},T.car.dir);n++;
   assert.ok(!T.sinking(T.car)&&!T.onPond(T.car.x,T.car.z)&&T.closest(T.car.x,T.car.z).d<4&&!T.carBlocked(T.car.x,T.car.z,T.car.dir,kind),'back on the road '+[T.car.x,T.car.z,kind]);
   break;
  }
 }
 T.car.wades=false;t.diagnostic(n+' of '+2*ponds.length+' times into the water');
 assert.ok(n>=ponds.length,'only '+n);
});
test('The others still stop at the bank, and the ice carries the player',()=>{
 put(summer,'golf',...POND);summer.car.wades=false;assert.equal(summer.plunge(summer.car),false);
 put(winter,'golf',...POND);winter.car.wades=true;assert.equal(winter.plunge(winter.car),false);winter.car.wades=false;
});
test('Streams stay open in winter',()=>{
 let n=0;
 for(const [p,w] of winter.town.streams)if(w>2)for(let i=1;i<p.length;i++){
  const x=(p[i][0]+p[i-1][0])/2,z=(p[i][1]+p[i-1][1])/2;
  if(!winter.onPond(x,z)&&summer.blocked(x,z)){n++;assert.equal(winter.blocked(x,z,.88,false,true,true),true)}
 }
 assert.ok(n>20,'only '+n+' places checked');
});
test('On ice full throttle can spin the car, but lifting early saves the slide',()=>{
 for(const kind of ['bmw','a4'])for(const ice of [winter.ICE,PACKED_ICE]){
  const ground=[ice,ice,ice,ice];
  function corner(forward,release=500){
   const c={speed:50/3.6,turn:0,steer:0,slip:0,spin:0},keys={...idle,right:true,forward};
   for(let i=0;i<500;i++){
    winter.move(c,.01,i<release?keys:idle,ground,0,winter.specs[kind],true);
    if(c.speed<0)return true; // the tail has overtaken the nose
   }
   return false;
  }
  assert.ok(corner(1),kind+' on '+ice);
  assert.ok(!corner(.65)&&!corner(1,150),kind+' on '+ice);
 }
});
test('Cars cross the ice, slide on it and leave by the bank',t=>{
 for(const kind of ['bmw','golf','golf3','bora','t5']){
  put(winter,kind,...POND,Math.PI);
  let ice=0;run(winter,{forward:true},40,c=>{if(winter.surface().type===winter.ICE){ice++;return false}return !winter.onPond(c.x,c.z)});
  assert.ok(!winter.onPond(winter.car.x,winter.car.z)&&ice>100,kind+' stays on the pond');
  // Brakes on ice need far more room than on a snowy street.
  const stop=type=>{put(winter,kind,...POND,0,8);let s=0;for(let i=0;i<4000&&winter.car.speed>.1;i++){winter.drive(.01,{...idle,back:true},type);s+=winter.car.speed*.01;winter.car.x=POND[0];winter.car.z=POND[1]}return s};
  const ground=[stop(0),stop(winter.ICE)];
  assert.ok(ground[1]>ground[0]*1.4,kind+' '+ground);
  t.diagnostic(`${kind} 29-0 km/h: snowy street ${ground[0].toFixed(1)} m, ice ${ground[1].toFixed(1)} m`);
 }
});

const VERGE=[-161,-1746.4,.0123],HALVES=[-375.9,-440.3,-1.071]; // the edge of the Lithuanian road, and Vaļņu iela where its gravel begins
test('Every wheel feels its own ground, the front ones first',()=>{
 for(const T of [summer,winter]){
  put(T,'bmw',...VERGE);assert.deepEqual([...T.wheelGround()],[0,2,0,2],'right wheels on the verge');
  put(T,'bmw',...HALVES);assert.deepEqual([...T.wheelGround()],[1,1,0,0],'front axle on the gravel');
  // Parka iela past Brīvības iela is unpaved to the eye, and the races that run on it keep the grip of asphalt.
  put(T,'bmw',832.6,-956.3,2.494);assert.deepEqual([...T.wheelGround()],[0,0,0,0]);assert.deepEqual([...T.wheelGround(T.car,true)],[1,1,1,1]);
  for(const [kind,car] of [['bmw',{}],[{}]])for(let i=0;i<40;i++){ // the middle of the car says the same as surface()
   const x=-200+i*37,z=-900+i*23;assert.equal(T.wheelGround({kind,x,z,dir:0,spec:{mass:{length:1e-9,track:1e-9}},...car})[3],T.surface({x,z}).type);
  }
 }
});
test('On one kind of ground a list changes nothing, on two the car is drawn to the softer side',t=>{
 for(const kind of ['bmw','golf','s4','t5'])for(const snow of [false,true]){
  const go=(type,keys,n=100)=>{const c={speed:60/3.6,turn:0,steer:0,slip:0};let way=0;for(let i=0;i<n;i++)way+=summer.move(c,.01,{...idle,...keys},type,0,summer.specs[kind],snow);return {way,...c}};
  for(const type of snow?[0,1,2,3]:[0,1,2])for(const keys of [{forward:true,right:true},{back:true},{hand:true,left:true}]){
   const a=go(type,keys),b=go([type,type,type,type],keys);assert.deepEqual([a.way,a.speed,a.slip],[b.way,b.speed,b.slip],kind+' '+type);
  }
  const left=go([2,0,2,0],{}),right=go([0,2,0,2],{});
  // The drag of the big VR6 tugs at the steered wheels of the Golf, half a degree a second at most.
  assert.ok(left.way<-.003&&right.way>.003&&Math.abs(left.way+right.way)<(kind==='golf'?.008:.004),kind+' '+left.way+' '+right.way);
  assert.ok(right.way<.05,'gently');assert.ok(go(0,{}).speed>right.speed&&right.speed>go(2,{}).speed);
  t.diagnostic(kind+(snow?' snow':' dry')+', a second with two wheels off at 60 km/h turns it by '+(right.way*57.3).toFixed(1)+' degrees');
 }
});
test('Two wheels on the verge: nobody spins, braking or coasting, and with keys the car comes back',()=>{
 for(const kind of Object.keys(summer.specs))for(const snow of [false,true])for(const kmh of [40,80,120]){
  const spec=summer.specs[kind],what=kind+(snow?' snow ':' dry ')+kmh,start=()=>({speed:kmh/3.6,turn:0,steer:0,slip:0,dir:0,x:0});
  const step=(c,keys,type)=>{c.dir+=summer.move(c,.01,{...idle,...keys},type,0,spec,snow);c.x+=Math.sin(c.dir+c.slip)*c.speed*.01};
  for(const keys of [{},{back:true}])for(const side of [[2,0,2,0],[0,2,0,2]]){
   const c=start();for(let i=0;i<240;i++)step(c,keys,i>=20&&i<90?side:0);assert.ok(Math.abs(c.dir)<.08&&Math.abs(c.slip)<.04,what+' '+c.dir+' '+c.slip);
  }
  if(snow&&kmh===120)continue; // there a key alone throws it off its line on the road as well
  const c=start(),half=spec.mass.track/2,l=spec.mass.length/2,off=x=>x>.24?2:0;let key=0,slip=0;c.x=.4-half;
  for(let i=0;i<700;i++){
   const f=Math.sin(c.dir),g=Math.cos(c.dir),w=[off(c.x+l*f-half*g),off(c.x+l*f+half*g),off(c.x-l*f-half*g),off(c.x-l*f+half*g)];
   if(i>=100&&i%15===0){const e=c.x+Math.sin(c.dir+c.slip)*c.speed*.7+c.turn*c.speed*.12+2;key=e>.5?-1:e<-.5?1:0} // looks up six times a second, after a second of sleep
   step(c,{left:key<0,right:key>0},w);slip=Math.max(slip,Math.abs(c.slip));
  }
  assert.ok(c.x<-.8&&c.x>-4.5&&slip<.4,what+' at '+c.x.toFixed(1)+', slid '+(slip*57.3).toFixed(0));
 }
});
test('Dust, snow and smoke come only from the wheels that stand on that ground',t=>{
 const shape={axles:[-1.36,1.36],track:.744},side=(cloud,x,z,dir)=>{const p=cloud.geometry.attributes.position,l=[0,0];for(let i=0;i<cloud.geometry.drawRange.count;i++)l[(p.getX(i)-x)*Math.cos(dir)+(p.getZ(i)-z)*Math.sin(dir)>0?1:0]++;return l};
 let n=7;t.mock.method(Math,'random',()=>(n=n*16807%2147483647)/2147483647);
 // The edge of a ground: from a place on it to the right until only the left wheels are left there.
 const edge=(T,x,z,dir,type)=>{for(let d=0;d<120;d+=.1){const c={kind:'bmw',x:x+Math.cos(dir)*d,z:z+Math.sin(dir)*d,dir},w=T.wheelGround(c,true);if(w[0]===type&&w[2]===type&&w[1]!==type&&w[3]!==type)return [c.x,c.z,dir]}throw Error('no edge')};
 const go=(T,draw,place,n)=>{put(T,'bmw',...place);for(let i=0;i<n;i++)draw()};
 {const T=summer,scene=new T.Scene(),powder=T.spray(scene),cloud=scene.children.at(-1),bits=scene.children[0],place=edge(T,2044,-1352.8,T.closest(2044,-1352.8).s.dir,1);
  go(T,()=>powder(.02,{...T.car,speed:60},shape,720,0,true),place,12);for(const what of [cloud,bits]){const [l,r]=side(what,...place);assert.ok(l>2&&r===0,'dust '+l+' '+r)}}
 {const T=winter,scene=new T.Scene(),powder=T.spray(scene),cloud=scene.children.at(-1),bits=scene.children[0],place=edge(T,...POND,0,T.ICE);
  go(T,()=>powder(.02,{...T.car,speed:60,slip:.3},shape,720,0,false),place,12);for(const what of [cloud,bits]){const [l,r]=side(what,...place);assert.ok(r>2&&l===0,'snow '+l+' '+r)}}
 {const T=summer,scene=new T.Scene(),smoke=T.tyreSmoke(scene),cloud=scene.children[0],camera=new T.PerspectiveCamera();camera.position.set(VERGE[0],2,VERGE[1]);
  go(T,()=>smoke(.02,{...T.car,speed:0,spin:14,gas:1},shape,[],()=>null,camera,720),VERGE,30);const [l,r]=side(cloud,...VERGE);assert.ok(l>5&&r===0,'smoke '+l+' '+r)}
});
