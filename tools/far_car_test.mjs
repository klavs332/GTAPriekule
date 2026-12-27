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
  export {makeCar} from './cars.js';export {specs} from './specs.js';export {farCar,isFar,wholeCars} from './far-car.js';export {poor} from './device.js';export {Box3,Vector3} from 'three';export const asked='${search}'`},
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
   const {position:p}=o.geometry.attributes,id=[].concat(o.material).map(m=>m.uuid).join(),e=all.get(id)??{name:o.material.name,tri:0,box:new Box3()};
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
  assert.ok(away.draws<=16&&away.draws<near.draws/2,`${kind}: ${near.draws} -> ${away.draws}`);
  for(const name of ['paint','glass','tail']){
   const of=({all})=>[...all.values()].filter(e=>e.name===name),a=of(near),b=of(away);
   assert.equal(b.length,a.length,kind+' '+name);
   a.forEach((e,i)=>{assert.equal(b[i].tri,e.tri,kind+' '+name);for(const end of ['min','max'])assert.ok(e.box[end].distanceTo(b[i].box[end])<1e-3,kind+' '+name)});
  }
  far.show(false);assert.equal(seen(auto,weak).draws,near.draws,kind+': close by it is whole again');
  far.dispose();auto.dispose();
 }
});
test('The weakest phone simplifies a car sooner, and it does not go to and fro at the edge',()=>{
 const edge=(game,was)=>{let m=1;while(!game.isFar(m,51,was))m+=.5;return m};
 assert.ok(weak.poor&&!phone.poor);
 assert.ok(edge(weak,false)>=12&&edge(weak,false)<=16,'poor '+edge(weak,false));
 assert.ok(edge(phone,false)>=15&&edge(phone,false)<=18,'light '+edge(phone,false));
 for(const game of [weak,phone])assert.ok(edge(game,true)<=edge(game,false)-1.5);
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
  car.rims(2,'stars');car.raise(-10,true);
  t.diagnostic('drop '+car.rideOf(-10)+' '+(kit||'stock'));
  assert.ok(car.group.userData.ride<-.07);
  if(kit){assert.equal(car.pipes.length,1);assert.ok(Math.abs(car.pipes[0][3]-.051)<.001)}
  car.raise(0,true);assert.equal(car.group.userData.ride,0);
  car.dispose();
 }
});
