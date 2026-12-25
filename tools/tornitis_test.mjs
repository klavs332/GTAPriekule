// Pils tornītis: what fells it, how it falls and that it can be put back.
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
const out=await build({stdin:{resolveDir:fileURLToPath(new URL('../src/',import.meta.url)),contents:`
 export * as T from 'three';export {towerFall} from './tower-fall.js';export {H} from './height.js';
 export {car,drive,blocked,carBlocked} from './town.js';export {tower,restoreObjects,damageCount,takeHits,advanceImpacts,inMotion} from './impacts.js'`},
 bundle:true,write:false,format:'esm',platform:'node',loader:{'.bin':'binary','.hdr':'binary','.jpg':'dataurl'}});
const {T,towerFall,H,car,drive,carBlocked,tower,restoreObjects,damageCount,takeHits,advanceImpacts,inMotion}=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].contents).toString('base64'));
const X=-322.28,Z=27.68,keys={forward:false,back:false,left:false,right:false,hand:false};
// A stand-in as tall and as wide as the model, which needs a browser for its flag.
const shape=new T.CylinderGeometry(2.85,2.85,15,8,1).translate(0,7.5,0),group=new T.Group(),scene=new T.Scene();
shape.setAttribute('color',new T.BufferAttribute(new Float32Array(shape.attributes.position.count*4).fill(1),4));
group.add(new T.Mesh(shape,Array.from({length:3},()=>new T.MeshBasicMaterial())));group.position.set(X,H(X,Z),Z);scene.add(group);
const fall=towerFall(scene,group),whole=group.children[0];
/** Drives at the tower from `from` metres away, coming from the roundabout. */
function ram(kmh,{kind='golf',from=9,gas=false,blows=[]}={}){
 restoreObjects();takeHits();const dir=Math.atan2(X+313,-(Z-60));
 Object.assign(car,{x:X-Math.sin(dir)*from,z:Z+Math.cos(dir)*from,dir,speed:kmh/3.6,slip:0,turn:0,steer:0,gas:0,phys:null,air:null,kind,spec:null,blows});
 assert.ok(!carBlocked(car.x,car.z,dir,kind));
 for(let i=0;i<600&&!tower.down;i++)drive(.01,{...keys,forward:gas});
 return tower.down;
}
test('A gentle nudge leaves it standing, some 40 km/h brings it down',t=>{
 for(const kind of ['golf','bmw','t5']){assert.ok(!ram(20,{kind}),kind);assert.ok(ram(45,{kind}),kind)}
 assert.ok(!ram(60,{blows:null}),'only the player');
 // From a standstill at the kerb of the roundabout, over the grass.
 assert.ok(ram(0,{from:36,gas:true}));t.diagnostic('no apļa malas ar gāzi: '+(takeHits().find(h=>h.kind==='tower').speed*3.6).toFixed(0)+' km/h');
});
test('Every block falls, comes to rest on the ground and the tower can be put back',t=>{
 ram(50);assert.ok(inMotion()&&damageCount()===1);assert.ok(takeHits().some(h=>h.kind==='tower'));
 let time=0,landed=0;while(inMotion()&&time<20){advanceImpacts(.01);time+=.01;landed+=takeHits().filter(h=>h.kind==='rubble').length}
 t.diagnostic('krīt '+time.toFixed(1)+' s, '+landed+' triecieni');
 assert.ok(time>3&&time<13,'time '+time);assert.ok(landed>8);
 fall.paint(.01,600);assert.ok(!whole.visible);
 let top=0,far=0;for(const k of fall.blocks){
  for(const v of [...k.p.toArray(),...k.q.toArray()])assert.ok(Number.isFinite(v));
  const h=k.p.y+group.position.y-H(X+k.p.x,Z+k.p.z);top=Math.max(top,h);far=Math.max(far,Math.hypot(k.p.x,k.p.z));assert.ok(h>-1.3,'under the ground '+h);
 }
 t.diagnostic('augstākais '+top.toFixed(1)+' m, tālākais '+far.toFixed(1)+' m');assert.ok(top<3.2&&far<24);
 assert.ok(carBlocked(X,Z,0,'golf'),'the stump stays');
 restoreObjects();assert.ok(!tower.down&&whole.visible&&!inMotion());
 assert.ok(ram(50),'a second time');
});
test('A car pushes the rubble aside and always gets out of it again',()=>{
 // The blocks fall differently every time, and behind them stand trees.
 for(let n=0;n<20;n++){
  ram(50);for(let i=0;i<2000&&inMotion();i++)advanceImpacts(.01);
  const k=fall.blocks.filter(k=>k.loose&&k.ring<99).reduce((a,b)=>Math.hypot(a.p.x,a.p.z)>Math.hypot(b.p.x,b.p.z)?a:b),from=k.p.clone();
  const out=Math.atan2(k.p.x,-k.p.z)+Math.PI/2,x=X+k.p.x,z=Z+k.p.z,step=input=>{drive(.01,{...keys,...input},0);advanceImpacts(.01)};
  Object.assign(car,{x:x-Math.sin(out)*5,z:z+Math.cos(out)*5,dir:out,speed:10,slip:0,turn:0,phys:null});
  for(let i=0;i<150;i++)step({forward:true});
  assert.ok(k.p.distanceTo(from)>1,'moved');
  const at=[car.x,car.z];for(let i=0;i<500;i++)step({back:true});
  assert.ok(Math.hypot(car.x-at[0],car.z-at[1])>3,'stuck');
 }
 restoreObjects();
});
