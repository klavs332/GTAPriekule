// The cars of others on a phone: every model with the same few shaders, all of them built behind the loading screen.
//   node tools/plain_car_test.mjs
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
const paper=()=>new Proxy(function(){},{apply:()=>paper(),get:(t,k)=>k==='measureText'?()=>({width:10}):k==='getImageData'||k==='createImageData'?(a,b,w=a,h=b)=>({width:w|0,height:h|0,data:new Uint8ClampedArray((w|0)*(h|0)*4)}):k===Symbol.toPrimitive?()=>0:paper(),set:()=>true});
globalThis.document={createElement:()=>({width:1,height:1,style:{},getContext:paper,toDataURL:()=>''})};
globalThis.location={search:'?viegls',hash:'',href:''};globalThis.matchMedia=q=>({matches:/coarse/.test(q),addEventListener(){}});
const out=await build({stdin:{resolveDir:fileURLToPath(new URL('../src/',import.meta.url)),contents:`
 export {makeCar} from './cars.js';export {specs} from './specs.js';export {samples} from './plain-car.js';export {light} from './device.js';export {doors as painted} from './harlequin.js';export {oneCar} from './one-car.js';export {atOnce} from './steps.js'`},
 bundle:true,write:false,format:'esm',platform:'node',target:'es2022',loader:{'.jpg':'dataurl','.hdr':'binary','.bin':'binary'}});
const {makeCar,specs,samples,light,painted,oneCar,atOnce}=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].contents).toString('base64'));
/** What three.js builds a program for. */
const program=({material:m,geometry:g})=>[m.type,m.customProgramCacheKey(),!!m.map,m.vertexColors&&(g.attributes.color?.itemSize??0),m.transparent,m.alphaTest>0,m.side,m.flatShading,JSON.stringify(m.defines||{})].join('|');
const meshes=auto=>{const list=[];auto.group.traverse(o=>{if(o.isMesh&&!Array.isArray(o.material)&&!o.userData.contactShadow&&!o.userData.underglow)list.push(o)});return list};
const uniforms=m=>{const s={uniforms:{},vertexShader:'',fragmentShader:''};m.onBeforeCompile(s);return s.uniforms};

// The Getz is only in the story and has one shader for all of it.
const kinds=Object.keys(specs).filter(k=>k!=='getz');
test('No model of another player asks a phone for a shader that is not there yet',()=>{
 assert.ok(light);
 const ready=new Set(samples().map(program)),used=new Set(),before=new Set();assert.ok(ready.size<=25,'shaders '+ready.size);const joined=new Set();
 for(const kind of kinds){
  const auto=makeCar(kind,{remote:true,plate:'BEMBIS',color:0x224488});
  for(const o of meshes(auto)){const p=program(o);used.add(p);assert.ok(ready.has(p),`${kind} ${o.name} ${o.material.name}: ${p.slice(0,200)}`)}
  // The same close by, where one-car.js joins it.
  atOnce(oneCar(auto).steps());for(const o of meshes(auto))if(o.layers.mask){const p=program(o);if(/joints|one street/.test(p))joined.add(p);assert.ok(ready.has(p)||/\|one car\|/.test(p),`joined ${kind} ${o.name} ${o.material.name}: ${p.slice(0,200)}`)}
  auto.dispose();
  const fine=makeCar(kind,{remote:true,fine:true});for(const o of meshes(fine))before.add(program(o));fine.dispose();
 }
 for(const p of ready)if(/joints|one street/.test(p))assert.ok(joined.has(p),'never used: '+p);
 assert.ok(before.size>used.size*4,`${before.size} -> ${used.size}`);
});
test('The simple car still brakes, shines, changes its colour and keeps rust and its number plate',()=>{
 for(const kind of kinds){
  const auto=makeCar(kind,{remote:true,plate:'BEMBIS'}),lamps=meshes(auto).map(o=>uniforms(o.material)).filter(u=>u.power?.value.length());
  const state=()=>JSON.stringify([lamps.map(u=>[...u.current.value]),meshes(auto).map(o=>o.material.emissive?.getHex()*o.material.emissiveIntensity)]);
  auto.update(.01,0,0,false,false,0,.1);const calm=state();
  auto.update(.01,0,0,true,false,0,.1);assert.notEqual(state(),calm,kind+' brakes');
  auto.update(.01,0,0,false,false,0,1);assert.notEqual(state(),calm,kind+' lights');
  const paint=meshes(auto).filter(o=>o.material.userData.body==='paint');
  if(auto.paint&&paint.length){auto.paint.set(0x123456);assert.ok(paint.some(o=>o.material.color.getHex()===0x123456),kind+' colour')}
  auto.dispose();
 }
 const rusty=makeCar('golf',{remote:true,rust:.6});assert.ok(meshes(rusty).some(o=>/-rust|-rot(?!or)/.test(o.material.customProgramCacheKey())));rusty.dispose();
 for(const kind of kinds){const auto=makeCar(kind,{remote:true,livery:'raibsa'}),drawn=meshes(auto).filter(o=>uniforms(o.material).liveryBase);if(painted[kind])assert.ok(drawn.length,kind+' keeps its four colours');auto.dispose()}
});
test('Throwing the car away frees the pictures of the materials it was built with',()=>{
 const auto=makeCar('civic',{remote:true,plate:'BEMBIS'}),plate=meshes(auto).find(o=>o.name==='numurs').material;let gone=0;
 plate.map.addEventListener('dispose',()=>gone++);auto.dispose();assert.ok(gone>0);
});
test('The driver keeps the full car',()=>{
 for(const kind of ['bmw','e90']){const own=makeCar(kind,{phone:true});assert.ok(meshes(own).every(o=>!o.material.userData.base));own.dispose()}
});
