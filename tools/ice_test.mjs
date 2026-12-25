// Frozen ponds: in winter a car drives on them, in summer the water still stops it.
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
const out=await build({stdin:{resolveDir:fileURLToPath(new URL('../src/',import.meta.url)),contents:"export * from './town.js';export {move} from './dynamics.js';export {tracks,spray} from './snow.js';export {Scene} from 'three'"},bundle:true,write:false,format:'esm',loader:{'.bin':'binary'}});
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
 for(const kind of ['bmw','golf','golf3','bora','classic','t5']){
  assert.equal(winter.carBlocked(...POND,0,kind),false,kind);
  assert.equal(summer.carBlocked(...POND,0,kind),true,kind);
 }
 assert.equal(winter.surface({x:POND[0],z:POND[1]}).type,winter.ICE);
 assert.equal(summer.surface({x:POND[0],z:POND[1]}).type,2);
 // Placing things still treats the ice as water.
 assert.equal(winter.blocked(...POND),true);
});
test('Streams stay open in winter',()=>{
 let n=0;
 for(const [p,w] of winter.town.streams)if(w>2)for(let i=1;i<p.length;i++){
  const x=(p[i][0]+p[i-1][0])/2,z=(p[i][1]+p[i-1][1])/2;
  if(!winter.onPond(x,z)&&summer.blocked(x,z)){n++;assert.equal(winter.blocked(x,z,.88,false,true,true),true)}
 }
 assert.ok(n>20,'only '+n+' places checked');
});
test('Cars cross the ice, slide on it and leave by the bank',t=>{
 for(const kind of ['bmw','golf','golf3','bora','classic','t5']){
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

test('Tyres follow surveyed streets, including material changes and the verge',()=>{
 for(const T of [summer,winter]){
  for(const [x,z,type] of [[30,-1086,1],[7,-103,1],[105,-912,0],[126,-958,1],[741,-795,0],
   [455,-463,0],[200,-520,2],[2044,-1352.8,1]]){
   assert.equal(T.surface({x,z}).type,type,'ground at '+x+', '+z);
  }
  // The race on Parka iela keeps asphalt grip but still throws gravel dust.
  put(T,'bmw',650,-631,Math.atan2(1,-1.8));
  assert.deepEqual(T.wheelSurfaces(),[0,0,0,0]);
  assert.deepEqual(T.wheelSurfaces(T.car,'look'),[1,1,1,1]);
  const dir=Math.atan2(18.56,40.28);
  put(T,'bmw',97.5,-889,dir,12);
  assert.deepEqual(T.wheelSurfaces(),[0,2,0,2]);
  T.drive(.01,idle);
  assert.ok(T.car.turn>0,'right wheels drag on verge');
  put(T,'bmw',113.32-4*Math.sin(dir),-930.54+4*Math.cos(dir),dir);
  assert.deepEqual(T.wheelSurfaces(),[1,1,0,0],'front axle enters the gravel first');
 }
});

test('Grip, coasting and braking across a verge and on snow',t=>{
 for(const kind of ['bmw','golf','s4']){
  const run=(type,snow,brake=true)=>{
   const c={speed:60/3.6,turn:0,steer:0,slip:0},keys={...idle,back:brake};
   let s=0;
   for(let i=0;i<(brake?1500:100)&&c.speed>.05;i++){
    summer.move(c,.01,keys,type,0,summer.specs[kind],snow);s+=c.speed*.01;
   }
   if(brake)assert.ok(c.speed<=.05);
   return {s,turn:c.turn,speed:c.speed};
  };
  const stops=[run(0,false),run(1,false),run(2,false),run(0,true),run(1,true),run(2,true),run(3,true)].map(r=>r.s);
  t.diagnostic(kind+' 60-0 m: '+stops.map(s=>s.toFixed(1)).join(', '));
  for(let i=1;i<stops.length;i++)assert.ok(stops[i]>stops[i-1]);
  for(const snow of [false,true]){
   const left=run([2,0,2,0],snow,false),right=run([0,2,0,2],snow,false);
   // A driven front axle adds a small steering torque of its own.
   assert.ok(left.turn<0&&right.turn>0&&Math.abs(right.turn+left.turn)<.01);
   assert.ok(run(0,snow,false).speed>right.speed&&right.speed>run(2,snow,false).speed);
   assert.equal(run([0,0,0,0],snow).s,run(0,snow).s);
  }
 }
});

test('A short excursion onto a soft shoulder under hard braking stays controllable',()=>{
 const keys={...idle,back:true};
 for(const kind of ['getz','golf3','xc60'])for(const snow of [false,true])for(const side of [[2,0,2,0],[0,2,0,2]]){
  const c={speed:120/3.6,turn:0,steer:0,slip:0};
  let heading=0;
  // Brake in a straight line, with two tyres off the road for 0.7 seconds.
  for(let i=0;i<240;i++)heading+=summer.move(c,.01,keys,i>=20&&i<90?side:0,0,summer.specs[kind],snow);
  assert.ok(Math.abs(heading)<.16&&Math.abs(c.slip)<.04,kind+' heading '+heading+' slip '+c.slip);
 }
});

test('Each tyre leaves its own trail and loose material stays on its side',()=>{
 const shape={axles:[-1.36,1.36],track:.74};
 for(const T of [summer,winter]){
  const scene=new T.Scene(),spray=T.spray(scene),[cloud]=scene.children;
  const car={x:0,z:0,dir:0,speed:14,slip:0,steer:0,spin:0,kind:'bmw'};
  const hard=T===winter?T.ICE:0,ground=[hard,1,hard,2];
  if(T===winter){
   const marks=T.tracks(scene),mesh=scene.children[1];
   marks.add(car,shape,ground);
   car.z-=.5;marks.add(car,shape,ground);
   const print=mesh.geometry.attributes.imprint;
   assert.equal(print.getX(8),0);
   assert.ok(print.getX(12)>0);
   assert.equal(print.getY(12),2);
   marks.clear();assert.ok(print.array.every(v=>v===0));
  }
  for(let i=0;i<8;i++)spray(.025,car,shape,720,ground);
  assert.ok(cloud.visible&&cloud.geometry.drawRange.count>0);
  for(let i=0;i<cloud.geometry.drawRange.count;i++)assert.ok(cloud.geometry.attributes.position.getX(i)>0);
  for(let i=0;i<80;i++)spray(.025,car,shape,720,null);
  assert.equal(cloud.visible,false);
 }
});
