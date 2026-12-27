// The cars of the other players: built in small steps while the game goes on, the nearest one first.
//   node tools/peers_test.mjs
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {resolveObjectURL} from 'node:buffer';
import {daylightGrid} from '../src/cabin-light.js';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
// A canvas that swallows everything drawn on it.
const paper=()=>new Proxy(function(){},{apply:()=>paper(),get:(t,k)=>k==='measureText'?()=>({width:10}):k==='getImageData'||k==='createImageData'?(a,b,w=a,h=b)=>({width:w|0,height:h|0,data:new Uint8ClampedArray((w|0)*(h|0)*4)}):k===Symbol.toPrimitive?()=>0:paper(),set:()=>true});
globalThis.document={createElement:()=>({width:1,height:1,style:{},getContext:paper,toDataURL:()=>''})};
const out=await build({stdin:{resolveDir:fileURLToPath(new URL('../src/',import.meta.url)),contents:`
 export {cabinFinish,later,cabinWork} from './cabin-finish.js';
 export {peers} from './peers.js';export {makeCar,carSteps} from './cars.js';export {atOnce,gradual,each} from './steps.js';export {specs} from './specs.js';
 export {kitsOf} from './kits.js';export {Scene,PerspectiveCamera} from 'three'`},
 bundle:true,write:false,format:'esm',platform:'node',target:'es2022',loader:{'.jpg':'dataurl','.hdr':'binary','.bin':'binary'}});
const {cabinFinish,later,cabinWork,peers,makeCar,carSteps,atOnce,gradual,each,specs,kitsOf,Scene,PerspectiveCamera}=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].contents).toString('base64'));
/** The same for two cars only when every shape in them is. */
function print(car){
 const h=createHash('sha1');car.group.updateMatrixWorld(true);
 car.group.traverse(o=>{
  h.update([o.type,o.name,o.visible,o.castShadow,o.matrixWorld.elements.map(v=>v.toFixed(6))].join());
  if(o.isMesh)for(const a of [...Object.values(o.geometry.attributes),o.geometry.index])if(a)h.update(new Uint8Array(a.array.buffer,a.array.byteOffset,a.array.byteLength));
 });
 return h.digest('hex');
}
// One millisecond passes with every look at the clock, so a frame always gets through the same number of steps.
let time=0;Object.defineProperty(globalThis,'performance',{value:{now:()=>++time},configurable:true});

test('Work in steps gives the same result, a little at a time',()=>{
 const work=function*(){return yield*each([1,2,3,4,5,6],v=>v*v)};
 assert.deepEqual(atOnce(work()),[1,4,9,16,25,36]);
 const g=gradual(work());let frames=1;while(!g.work(2)){assert.equal(g.made,undefined);frames++}
 assert.deepEqual(g.made,[1,4,9,16,25,36]);assert.ok(frames>=3,frames+' frames');assert.ok(g.work(2)&&g.made.length===6,'asked again it stays');
});
test('Every car is built in many steps, and what is built in between does not change it',()=>{
 const kinds=Object.keys(specs),dress=kind=>({remote:true,color:0x224488,height:-6,rims:1,neon:0xff00ff,rust:.4,kit:kitsOf(kind)[0]?.id});
 // Two at a time, a step of each in turns: the other one is a car in full detail.
 for(const [i,kind] of kinds.entries()){
  const other=kinds[(i+1)%kinds.length],a=carSteps(kind,dress(kind)),b=carSteps(other);let x,y,n=0,cabin=0;
  do{if(!x?.done){x=a.next();n++}if(!y?.done){y=b.next();cabin++}}while(!x.done||!y.done);
  if(kind!=='getz')assert.ok(n>40,kind+' takes only '+n+' steps'); // the Getz is only in the story, built before it begins
  assert.equal(print(x.value),print(makeCar(kind,dress(kind))),kind);
  // His own car has a cabin as well, at once it took a fifth of a second. The two with a cabin of their own are quick.
  assert.equal(print(y.value),print(makeCar(other)),other+' in full detail');
  if(!['e90','m4'].includes(other)){const outside=carSteps(other,{remote:true});let m=0;while(!outside.next().done)m++;assert.ok(cabin>m+30,other+': the cabin takes only '+(cabin-m)+' steps')}
 }
});
const o=(id,z,more={})=>({id,name:id,kind:'golf3',color:0x224488,plate:'AA-1',x:0,z,dir:0,speed:10,steer:0,...more});
function street(){
 const scene=new Scene(),camera=new PerspectiveCamera(51,1.8,.1,500),company=peers(scene);let frame=0;
 const go=(list,dt=1/60)=>{camera.position.set(0,2,++frame*.3);company.update(dt,list,camera)};
 return {scene,company,go,until(list,done){let n=0;while(!done()){assert.ok(n++<2000,'never');go(list)}return n}};
}
test('A player who comes into view is built over many frames, the nearest first',()=>{
 const {scene,company,go,until}=street(),list=[o('far',-250),o('near',-30,{kind:'m4'})];
 go(list);assert.ok(!company.shape('near')&&!company.shape('far'),'not in one frame');
 // Whatever is begun is finished, but the next one is the nearest.
 const n=until(list,()=>company.shape('near'));assert.ok(n>5&&!company.shape('far'),n+' frames');
 until(list,()=>company.shape('far'));
 assert.equal(scene.children.filter(c=>c===company.shape('near').group||c===company.shape('far').group).length,2);
});
test('One who leaves before his car is ready does no harm, and the car waits for the next like it',()=>{
 const {scene,company,go,until}=street();
 for(let i=0;i<8;i++)go([o('a',-30)]);
 for(let i=0;i<400;i++)go([]);
 assert.equal(scene.children.length,0);
 go([o('b',-30)]);assert.ok(company.shape('b'),'at once, as it is there already');
 until([o('b',-30),o('c',-60)],()=>company.shape('c'));
 assert.notEqual(company.shape('b'),company.shape('c'));
});
test('A still picture shows its cars at once',()=>{
 const {company,go}=street(),list=[o('a',-30),o('b',-40,{color:0xff0000})];
 for(let i=0;i<5;i++)go(list); // one of them is begun
 go(list,0);go(list,0);assert.ok(company.shape('a')&&company.shape('b'));
});
test('With a new colour or rust the old car drives on until the new one is there',()=>{
 const {scene,company,go,until}=street(),was=o('a',-30);until([was],()=>company.shape('a'));
 const old=company.shape('a'),now={...was,x:5,rust:.3},cars=()=>scene.children.filter(c=>c.isGroup).length;
 go([now]);assert.equal(company.shape('a'),old);assert.equal(old.group.position.x,5,'and still moves');
 const n=until([now],()=>{assert.ok(company.shape('a'));assert.equal(cars(),1);return company.shape('a')!==old});assert.ok(n>5,n+' frames');
 const next=company.shape('a');go([{...now,name:'Cits'}]);assert.equal(company.shape('a'),next,'a new name needs no new car');
});
test('Height and rims are those of the player, also when a car is used again',()=>{
 const {company,go,until}=street(),low=o('a',-30,{height:-8,rims:2});
 until([low],()=>company.shape('a'));const car=company.shape('a'),ride=car.group.userData.ride;
 assert.ok(ride<-.01,'lowered by '+ride);
 go([]);go([o('b',-30)]);assert.equal(company.shape('b'),car);assert.ok(Math.abs(car.group.userData.ride)<1e-9,'the next one is not lowered');
});
test('The police T5 and the longer loaded Doka have independent bodies',()=>{
 const {company,go}=street();
 const list=[o('block',-12,{kind:'t5vp',police:true,braking:true}),o('load',-22,{kind:'t5'})];
 go(list,0);go(list,0);
 const van=company.shape('block'),truck=company.shape('load');
 assert.deepEqual(van.axles,[-1.725,1.675]);
 assert.ok(Math.abs(truck.axles[1]-van.axles[1]-.30)<1e-6);
 assert.ok(truck.group.getObjectByName('Cargo'));
 assert.ok(!van.group.getObjectByName('Cargo'));
 const body=van.group.getObjectByName('paint');
 assert.ok(body.material.map&&body.geometry.attributes.uv);
 assert.ok(body.geometry.attributes.uv.array.every(Number.isFinite));
 assert.ok(van.group.getObjectByName('tail').material.emissiveIntensity>1);
});
test('New rims are seen from afar too',()=>{
 const {company,go,until}=street(),far=()=>{const all=[];company.shape('a')?.group.traverse(m=>{if(m.name==='far car')all.push(m)});assert.ok(all.length<2);return all[0]?.layers.mask?all[0]:null};
 until([o('a',-150)],far);const before=far();
 const list=[o('a',-150,{rims:2})];until(list,()=>far()&&far()!==before);
 assert.ok([...far().geometry.attributes.position.array].some((v,i)=>v!==before.geometry.attributes.position.array[i]));
 const after=far();for(let i=0;i<50;i++)go(list);assert.equal(far(),after,'made once');
});

test('Cabin lighting is identical in a worker, on entry, and after a worker error',async t=>{
 const solid=Uint8Array.from({length:12*9*8},(_,i)=>+(i%7===0)),grid={solid,NX:12,NY:9,NZ:8};
 const expected=atOnce(daylightGrid(grid,true));
 const original=globalThis.Worker;
 t.after(()=>{if(original===undefined)delete globalThis.Worker;else globalThis.Worker=original});
 let w;
 globalThis.Worker=class{
  constructor(url){w=this;this.source=resolveObjectURL(url).text()}
  postMessage(data){this.grid=structuredClone(data)}
  terminate(){this.stopped=true}
 };
 const start=()=>{const job=daylightGrid(grid);assert.equal(job.next().value,true);return job};
 const job=start();
 // A second car must not start another worker while the first is busy.
 assert.deepEqual(atOnce(daylightGrid(grid)),expected);
 const run=new Function('postMessage','let onmessage;'+await w.source+';return onmessage');
 run(data=>w.onmessage({data}))({data:w.grid});
 assert.ok(w.stopped);assert.deepEqual(job.next(),{done:true,value:expected});
 const cancelled=start();cancelled.return();assert.ok(w.stopped);
 const inside=start();let step=inside.next(true);assert.ok(w.stopped);
 while(!step.done)step=inside.next(true);
 assert.deepEqual(step.value,expected);
 const error=start();w.onerror();assert.deepEqual(atOnce(error),expected);assert.ok(w.stopped);
 globalThis.Worker=class{constructor(){throw Error('disabled')}};
 assert.deepEqual(atOnce(daylightGrid(grid)),expected);
});

test('Abandoning a partly built preview also cancels its cabin lighting',t=>{
 const original=globalThis.Worker;
 t.after(()=>{if(original===undefined)delete globalThis.Worker;else globalThis.Worker=original});
 let stopped=0;
 globalThis.Worker=class{postMessage(){}terminate(){stopped++}};
 const pending=[],look=cabinFinish({screen:[.7,-.8,1.3,-.4],belt:[.7,.8],rail:[1.3,.7],post:.12,roof:1.4});
 later(()=>look.settle(new Scene()),pending);
 assert.equal(pending.length,1);
 cabinWork(1000);
 pending[0]();assert.equal(stopped,1);
 cabinWork();assert.equal(stopped,1);
});
