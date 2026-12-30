// Builds the whole town with the ultra graphics in every season, without drawing it. Nobody sees that level
// in the other tests, and there a part without its surface leaves the player with no game at all.
//   node tools/ultra_test.mjs
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {fork} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const season=process.argv[2]?.startsWith('?')?process.argv[2]:'';
if(season){
 const {build}=await import('esbuild');
 const parts={landmarks:'landmark',shops:'shops',flats:'flats','centre-blocks':'centreBlocks',verges:'verges',trees:'vegetation',parked:'parked',buildings:'architecture','wall-photos':'photoWalls',props:'props',schoolyard:'schoolyard',
  holiday:'decorations','liepajas-yards':'liepajasYards',yards:'yards','street-life':'streetLife',greenery:'greenery','airfield-yard':'airfieldYard',drifts:'drifts','ligo-scene':'ligoScene'};
 const out=await build({stdin:{resolveDir:'src',contents:`export * from './town.js';export {plus} from './device.js';export {streetMirror} from './street-mirror.js';export {kings} from './places.js';export * as T from 'three';`+Object.entries(parts).map(([f,n])=>`export {${n} as part_${n}} from './${f}.js';`).join('')},
  bundle:true,write:false,format:'esm',loader:{'.bin':'binary','.hdr':'binary','.jpg':'dataurl'}});
 // The painted canvases do not matter here.
 const ctx=new Proxy({},{get:(o,k)=>k in o?o[k]:k==='measureText'?()=>({width:10}):k==='getImageData'||k==='createImageData'?(a,b,w=a,h=b)=>({data:new Uint8ClampedArray(Math.max(4,w*h*4))}):()=>({addColorStop(){}}),set:(o,k,v)=>(o[k]=v,true)});
 globalThis.location={search:season,hash:'',href:season};
 globalThis.document={createElement:()=>({width:0,height:0,style:{},getContext:()=>ctx}),createElementNS:()=>({style:{},addEventListener(){},removeEventListener(){}})};
 const wrong=[];console.error=(...a)=>wrong.push(a.join(' '));
 const G=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].contents).toString('base64'));
 assert.equal(G.plus,season.includes('ultraplus'));
 const scene=new G.T.Scene(),{town}=G,excluded=new Set([G.kings.store,G.kings.canopy]),count={};
 // Nothing is drawn: every call to the graphics card does nothing.
 const renderer=new Proxy({capabilities:{getMaxAnisotropy:()=>8,maxTextureSize:16384},shadowMap:{},domElement:{addEventListener(){}}},{get:(o,k)=>k in o?o[k]:()=>null});
 for(const b of town.buildings){const m=G.part_landmark(b.i,b.measure);if(m){scene.add(m);excluded.add(b.i)}}
 const updates=[];
 const make={shops:excluded,flats:excluded,centreBlocks:excluded,verges:excluded,architecture:excluded,yards:excluded};
 for(const n of Object.values(parts).slice(1)){
  const from=scene.children.length;
  try{updates.push(n==='vegetation'?G.part_vegetation(scene,town.trees,G.trunks,renderer):G['part_'+n](scene,town,make[n]))}catch(e){wrong.push(n+': '+e.stack.split('\n').filter(l=>!l.includes('base64')||l.length<300).slice(0,3).join(' ').slice(0,300))}
  count[n]=scene.children.length-from;
 }
 // Some parts are only made when the car comes near.
 for(const f of updates)for(const [x,z] of [[-330,90],[-190,-520],[-330,-880],[1930,-1400]])try{f?.(x,z)}catch(e){wrong.push('update: '+e.message)}
 // What is built on the way must not bring a shader of its own: the picture stands still for it. It needs a sample() in the scene, see shader-work.js.
 const shaders=add=>scene.traverse(o=>{for(const m of [o.material].flat())if(m)add([m.type,!!o.isInstancedMesh,!!o.instanceColor,m.vertexColors,!!m.flatShading,m.side,!!m.map,m.alphaTest>0,m.customProgramCacheKey()].join(),o)});
 const known=new Set();shaders(k=>known.add(k));
 for(const f of updates)f?.(-2640,420);
 let there=false;shaders((k,o)=>{there||=o.parent?.name==='Vecpils';if(!known.has(k))wrong.push('a new shader at Vecpils: '+(o.name||o.parent?.name)+' '+k.slice(0,60))});
 assert(there,'Vecpils is built');
 scene.traverse(o=>{
  const g=o.geometry;if(!g)return;
  const name=o.name||o.parent?.name||'?';
  if(!g.attributes.position)return void wrong.push(name+': no positions');
  if(Object.keys(g.attributes).length>12)wrong.push(name+': too many attributes');
  if(g.attributes.position.array.some(Number.isNaN))wrong.push(name+': a corner that is not a number');
 });
 if(G.plus){
  // At speed even one full round of the reflection may cover more than 25 metres.
  const street=new G.T.Scene(),house=new G.T.Mesh(new G.T.BoxGeometry(8,8,8),new G.T.MeshLambertMaterial());
  street.add(house);
  // At a race start the car is already there, but paging.js is still fetching the house.
  house.layers.mask=0;
  let faces=0,reflected=false;
  const mirror=G.streetMirror({coordinateSystem:G.T.WebGLCoordinateSystem,shadowMap:{},info:{},setRenderTarget(){},render(scene,eye){faces++;reflected||=house.layers.test(eye.layers)}},street);
  const car=new G.T.Object3D();
  mirror(car);assert.equal(faces,6);
  assert(!reflected&&house.layers.mask===0,'the reflection must leave unloaded geometry alone');
  house.layers.enable(0);
  for(let i=0;i<60;i++){
   faces=0;car.position.x+=85/30;mirror(car,1/30,false,1/24);
   assert(faces<=1,'keep the six sides spread across frames while driving');
  }
  faces=0;car.position.x+=150;mirror(car,1/30,false,1/24);
  assert(reflected,'the house returns to the reflection once loaded');
  assert.equal(faces,6,'a teleport still replaces all sides');
 }
 process.send({count,wrong:[...new Set(wrong)]});process.exit(0);
}
for(const [name,query] of [['summer','?ultra'],['winter','?ultra&ziema'],['December','?ultra&decembris'],['summer rain (Ultra+)','?ultraplus&lietus']])
 test('The town of the ultra graphics can be built in '+name,{concurrency:true},async t=>{
  const {count,wrong}=await new Promise((done,fail)=>{
   const child=fork(fileURLToPath(import.meta.url),[query],{execArgv:['--import',new URL('./fast_load.mjs',import.meta.url).href]});child.on('message',done);child.on('error',fail);child.on('exit',c=>c&&fail(new Error('exit '+c)));
  });
  t.diagnostic(JSON.stringify(count));assert.deepEqual(wrong,[]);assert(Object.values(count).reduce((a,b)=>a+b,0)>60);
 });
