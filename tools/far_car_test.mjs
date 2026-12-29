// The far shape of a car: far fewer draw calls, and what stays in its own material is all there and in its place.
//   node tools/far_car_test.mjs
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
// A canvas that swallows everything drawn on it.
const paper=()=>new Proxy(function(){},{apply:()=>paper(),get:(t,k)=>k==='measureText'?()=>({width:10}):k==='getImageData'||k==='createImageData'?(a,b,w=a,h=b)=>({width:w|0,height:h|0,data:new Uint8ClampedArray((w|0)*(h|0)*4)}):k===Symbol.toPrimitive?()=>0:paper()});
globalThis.document={createElement:()=>({width:1,height:1,style:{},getContext:paper,toDataURL:()=>''})};
/** The game as this device gets it: `search` is what stands in the address. */
async function game(search){
 globalThis.location={search,hash:'',href:''};globalThis.matchMedia=q=>({matches:/coarse/.test(q),addEventListener(){}});
 const out=await build({stdin:{resolveDir:fileURLToPath(new URL('../src/',import.meta.url)),contents:`
  export {makeCar} from './cars.js';export {roadSpecs as specs} from './specs.js';export {farCar,isFar,isFarthest,wholeCars} from './far-car.js';export {homeCar} from './parked.js';export {poor} from './device.js';export {Box3,Vector3,Mesh,BoxGeometry,MeshBasicMaterial} from 'three';export const asked='${search}'`},
  bundle:true,write:false,format:'esm',platform:'node',target:'es2022',loader:{'.jpg':'dataurl','.hdr':'binary','.bin':'binary'}});
 return import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].contents).toString('base64'));
}
const weak=await game('?atrs'),phone=await game('?viegls');
/** The meshes the camera sees, by material: how many, their triangles and the space they fill. */
function seen({group},{Box3,Vector3}){
 const all=new Map();let draws=0;const at=new Vector3();
 const walk=o=>{
  if(!o.visible)return;
  if(o.isMesh&&o.layers.mask&1){
   const {position:p}=o.geometry.attributes,id=[].concat(o.material).map(m=>m.uuid).join(),e=all.get(id)??{name:o.material.name,pane:/(^| )(glass|windscreen|tinted)$/.test(o.material.name||o.name),tri:0,box:new Box3()};
   draws++;e.tri+=(o.geometry.index||p).count/3;for(let i=0;i<p.count;i++)e.box.expandByPoint(at.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld));all.set(id,e);
  }
  o.children.forEach(walk);
 };
 group.updateMatrixWorld(true);walk(group);return {draws,all};
}

test('From afar every car is a few draw calls, and its paint, windows and lamps are where they were',()=>{
 for(const kind of Object.keys(weak.specs)){
  const auto=weak.makeCar(kind,{remote:true,plate:'BEMBIS'});auto.group.position.set(40,2,-7);auto.group.rotation.y=.7;
  const near=seen(auto,weak),far=weak.farCar(auto);
  let steps=0;while(!far.work(0))assert.ok(++steps<5000,kind);
  assert.equal(seen(auto,weak).draws,near.draws,kind+': nothing changes until it is shown');
  far.show(true);const away=seen(auto,weak);
  auto.group.traverse(o=>{if(o.isMesh&&o.castShadow&&o.layers.mask&1)assert.ok(o.userData.moves,kind+': the shadow of '+o.name+' drives along')});
  assert.ok(away.draws<=16&&away.draws<=near.draws/2+1,`${kind}: ${near.draws} -> ${away.draws}`);
  for(const name of ['paint','glass','tail']){
   const of=({all})=>[...all.values()].filter(e=>e.name===name),a=of(near),b=of(away);
   assert.equal(b.length,a.length,kind+' '+name);
   a.forEach((e,i)=>{assert.equal(b[i].tri,e.tri,kind+' '+name);for(const end of ['min','max'])assert.ok(e.box[end].distanceTo(b[i].box[end])<1e-3,kind+' '+name)});
  }
  for(const [id,e] of near.all)if(e.pane)assert.equal(away.all.get(id)?.tri,e.tri,kind+': all of its windows');
  far.show(false);assert.equal(seen(auto,weak).draws,near.draws,kind+': close by it is whole again');
  far.dispose();auto.dispose();
 }
});
test('Of a far car only what is drawn is gone through, and close by every part is in its place again',t=>{
 const walked=o=>{let n=1;for(const c of o.awake?o.awake():o.children)n+=walked(c);return n},total=g=>{let n=0;g.traverse(()=>n++);return n};
 const drawn=g=>{const all=[];g.traverse(o=>{if(o.isMesh&&o.layers.mask)all.push(o)});return all};
 // Where a part is by its own numbers and those of its parents, whatever was worked out before.
 const right=(o,kind)=>{const e=o.matrixWorld.clone();o.updateWorldMatrix(true,false);o.matrixWorld.elements.forEach((v,i)=>assert.ok(Math.abs(v-e.elements[i])<1e-6,kind+' '+o.name))};
 const list=[];
 for(const kind of Object.keys(weak.specs))for(const round of [false,true]){
  const auto=weak.makeCar(kind,{remote:!round,plate:'BEMBIS'}),{group}=auto,far=weak.farCar(auto,round);far.work(Infinity);if(!round)while(!far.shrink(9));
  group.updateMatrixWorld();const all=total(group);assert.equal(walked(group),all,kind);
  for(const level of round?[1]:[1,2]){
   far.show(true,level===2);const few=walked(group);assert.ok(few<=all,kind);if(!round)list.push([all,few]);
   const reached=new Set();const walk=o=>{reached.add(o);for(const c of o.awake?o.awake():o.children)walk(c)};walk(group);
   for(const o of drawn(group))assert.ok(reached.has(o),kind+': '+o.name+' is still drawn');
   group.position.x+=30;group.rotation.y+=.8;auto.lean(.05,.02,0);auto.update(.1,9,.2,false,false,0,1);group.updateMatrixWorld();for(const o of drawn(group))right(o,kind);
  }
  // Something is hung on a branch that was left out, and taken off again.
  const {pivot}=auto.wheels[0],thing=new weak.Mesh(new weak.BoxGeometry(),new weak.MeshBasicMaterial());pivot.add(thing);group.position.z+=4;group.updateMatrixWorld();
  const seen=o=>o===thing||(o.awake?o.awake():o.children).some(seen);assert.ok(seen(group),kind+': a new part is there at once');right(thing,kind);
  far.show(true);group.position.z+=4;group.updateMatrixWorld();assert.ok(seen(group),kind);right(thing,kind);
  pivot.remove(thing);assert.ok(!seen(group),kind+': and gone at once');far.show(true);
  group.position.x-=12;far.show(false);group.updateMatrixWorld();assert.equal(walked(group),total(group),kind);group.traverse(o=>right(o,kind));
  far.dispose();auto.dispose();
 }
 const mean=i=>Math.round(list.reduce((n,r)=>n+r[i],0)/list.length);assert.ok(mean(1)<mean(0)/3,mean(0)+' -> '+mean(1));t.diagnostic('parts gone through: '+mean(0)+' -> '+mean(1));
});
test('Every car, also a new one, has a third level: far fewer triangles, its size and its lamps',t=>{
 const count=({all})=>[...all.values()].reduce((n,e)=>n+e.tri,0),size=({all},{Box3})=>[...all.values()].filter(e=>e.tri>2).reduce((b,e)=>b.union(e.box),new Box3());
 const list=[];
 for(const kind of Object.keys(phone.specs)){
  const auto=phone.makeCar(kind,{remote:true,plate:'BEMBIS'}),near=seen(auto,phone),far=phone.farCar(auto);far.work(Infinity);
  far.show(true,true);assert.ok(far.shown&&!far.coarse,kind+': the second level until the third is made');
  const second=seen(auto,phone);let steps=0;while(!far.shrink(0))assert.ok(++steps<5000,kind);
  far.show(true,true);assert.ok(far.coarse,kind);const third=seen(auto,phone);
  assert.ok(third.draws<=second.draws,`${kind}: ${second.draws} -> ${third.draws} draws`);
  assert.ok(count(third)<Math.max(5000,count(second)*.5),`${kind}: ${count(second)} -> ${count(third)} triangles`);
  for(const name of ['tail','lamp','blinker'])assert.deepEqual([...third.all.values()].filter(e=>e.name===name).map(e=>e.tri),[...second.all.values()].filter(e=>e.name===name).map(e=>e.tri),kind+' '+name);
  const a=size(second,phone),b=size(third,phone);for(const end of ['min','max'])for(const k of ['x','y','z'])assert.ok(Math.abs(a[end][k]-b[end][k])<(k==='y'?.45:.2),`${kind} keeps its size: ${end} ${k}, only the aerial may go`);
  far.show(true);assert.deepEqual([seen(auto,phone).draws,count(seen(auto,phone))],[second.draws,count(second)],kind+': back to the second');
  far.show(true,true);far.show(false);assert.deepEqual([seen(auto,phone).draws,count(seen(auto,phone))],[near.draws,count(near)],kind+': close by it is whole again');
  list.push([near,second,third].map(e=>[e.draws,Math.round(count(e))]));far.dispose();auto.dispose();
 }
 t.diagnostic('draws and triangles on average: '+[0,1,2].map(l=>[0,1].map(k=>Math.round(list.reduce((n,r)=>n+r[l][k],0)/list.length)).join('/')).join(' -> '));
 for(const type of [0,1,2]){const [a,b,c]=[false,true,2].map(l=>phone.homeCar(type,l).index.count/3);t.diagnostic(`parked ${type}: ${a} -> ${b} -> ${c}`);assert.ok(b<a/3&&c<b*.7)}
});
test('The coarse shape of a second car of the same kind is there at once, in its own colour',()=>{
 const make=color=>{const auto=phone.makeCar('golf',{remote:true,color,plate:'X'}),far=phone.farCar(auto);far.work(Infinity);let steps=1;while(!far.shrink(0))steps++;let mesh;auto.group.traverse(o=>{if(o.name==='coarse car')mesh=o});return {steps,g:mesh.geometry}};
 const a=make('#ff0000'),b=make('#0000ff');assert.ok(b.steps<=2,b.steps+' steps');
 assert.deepEqual(b.g.attributes.position.array,a.g.attributes.position.array);assert.notEqual(b.g.attributes.position.array,a.g.attributes.position.array,'each has a copy to throw away');
 assert.notDeepEqual(b.g.attributes.color.array,a.g.attributes.color.array);
});
test('The weakest phone simplifies a car sooner, and it does not go to and fro at the edge',()=>{
 const edge=(game,was)=>{let m=1;while(!game.isFar(m,51,was))m+=.5;return m};
 assert.ok(weak.poor&&!phone.poor);
 assert.ok(edge(weak,false)>=12&&edge(weak,false)<=16,'poor '+edge(weak,false));
 assert.ok(edge(phone,false)>=15&&edge(phone,false)<=18,'light '+edge(phone,false));
 for(const game of [weak,phone])assert.ok(edge(game,true)<=edge(game,false)-1.5);
 for(const game of [weak,phone])assert.ok(!game.isFarthest(24,51,false)&&game.isFarthest(26,51,false)&&!game.isFarthest(26,20,false));
 // Zoomed in, the same car is bigger in the picture.
 assert.ok(!weak.isFar(20,20,false)&&weak.isFar(20,51,false));
});

test('In a pack only the closest cars are whole, and two side by side do not take turns',()=>{
 const pack=(game,cars,most)=>{const w=game.wholeCars(most);for(const c of cars)w.add(...c);return cars.map(c=>!w.far(...c))};
 assert.deepEqual(pack(phone,[[9,true],[5,true],[7,true],[12,true]]),[false,true,true,false]);
 assert.deepEqual(pack(weak,[[9,true],[5,true],[7,true]]),[false,true,false]);
 assert.deepEqual(pack(phone,[[9,true],[5,true],[7,true]],Infinity),[true,true,true],'a computer draws all of them');
 // Whole already: a car a metre closer does not take its place, one that is clearly closer does.
 assert.deepEqual(pack(weak,[[8,false],[7,true]]),[true,false]);
 assert.deepEqual(pack(weak,[[8,false],[5,true]]),[false,true]);
});

test('Civic coilovers clear the road with stock and EG Sport bumpers',t=>{
 for(const kit of [undefined,'eg'])for(const remote of [false,true]){
  const car=weak.makeCar('civic',{kit,remote});
  // Its tyres were once drawn as large as the way to the axle.
  for(const {pivot} of car.wheels){const {y}=new weak.Box3().setFromObject(pivot).getSize(new weak.Vector3());assert.ok(y>.55&&y<.66,'tyre '+y)}
  car.rims(2,'stars');car.raise(-10,true);
  t.diagnostic('drop '+car.rideOf(-10)+' '+(kit||'stock'));
  assert.ok(car.group.userData.ride<-.07);
  if(kit){assert.equal(car.pipes.length,1);assert.ok(Math.abs(car.pipes[0][3]-.051)<.001)}
  car.raise(0,true);assert.equal(car.group.userData.ride,0);
  car.dispose();
 }
});

const within=(o,group)=>{for(;o;o=o.parent)if(o===group)return true;return false};
test('His own car from behind: what is hidden behind the glass is one, what he sees of the car stays its own',t=>{
 const list=[];
 for(const kind of Object.keys(weak.specs)){if(kind==='getz')continue; // that of the story stays whole, see world.js
  const auto=weak.makeCar(kind,{plate:'BEMBIS'}),near=seen(auto,weak),shade=[];auto.group.traverse(o=>{if(o.isMesh&&o.castShadow&&o.visible)shade.push(o)});
  const far=weak.farCar(auto,true);far.work(Infinity);far.show(true);
  const slim=seen(auto,weak);assert.ok(slim.draws<=near.draws,kind+': '+near.draws+' -> '+slim.draws);
  for(const o of shade)assert.ok(o.layers.mask&1,kind+': the shadow of '+o.name+' '+o.material.name);assert.ok(!far.mesh.castShadow&&far.mesh.receiveShadow,kind);
  auto.group.traverse(o=>{const m=o.material;if(o.isMesh&&o.visible&&!Array.isArray(m)&&!m.transparent&&(m.userData.plate||m.name==='badge'||m.shininess>=300||/^(tail|stop|blinker|chrome|mirror)$/.test(m.name)&&!within(o,auto.cabinGroup)||o.name==='cabin chrome'))assert.ok(o.layers.mask&1,kind+': '+o.name+' '+m.name)});
  if(kind==='vespa'){let turns=0;auto.group.traverse(o=>{if(o.userData.turns)o.traverse(p=>{if(p.isMesh&&p.visible){turns++;assert.ok(p.layers.mask&1,'the handlebar and the arms go on turning')}})});assert.ok(turns>9,turns)}
  far.show(false);assert.equal(seen(auto,weak).draws,near.draws,kind+': from the driver\'s seat it is whole again');
  list.push([kind,near.draws,slim.draws]);far.dispose();
 }
 const mean=i=>Math.round(list.reduce((n,r)=>n+r[i],0)/list.length);assert.ok(mean(2)<mean(1)*.8,mean(1)+' -> '+mean(2));
 t.diagnostic('draws of his own car: '+mean(1)+' -> '+mean(2)+' | '+list.map(r=>r.join(' ')).join(', '));
});
