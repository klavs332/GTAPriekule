// The three E46 of the yard at Baznīcas iela 16 on a cheap phone: no shader of their own, or the card stops for each while one drives past.
//   node tools/yard_e46_test.mjs
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
const paper=()=>new Proxy(function(){},{apply:()=>paper(),get:(t,k)=>k==='measureText'?()=>({width:10}):k==='getImageData'||k==='createImageData'?(a,b,w=a,h=b)=>({width:w|0,height:h|0,data:new Uint8ClampedArray((w|0)*(h|0)*4)}):k===Symbol.toPrimitive?()=>0:paper(),set:()=>true});
globalThis.document={createElement:()=>({width:1,height:1,style:{},getContext:paper,toDataURL:()=>''})};
globalThis.matchMedia=q=>({matches:/coarse/.test(q),addEventListener(){}});
async function yard(level){
 globalThis.location={search:'?'+level,hash:'',href:''};
 const out=await build({stdin:{resolveDir:fileURLToPath(new URL('../src/',import.meta.url)),contents:`
  export {yardE46,e46Cars} from './e46-yard.js';export {samples} from './plain-car.js';export {poor,light} from './device.js';export {files} from './car-assets.js';export {Scene} from 'three'`},
  bundle:true,write:false,format:'esm',platform:'node',target:'es2022',loader:{'.jpg':'dataurl','.hdr':'binary','.bin':'binary'}});
 const G=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].contents).toString('base64')+'#'+level);
 const scene=new G.Scene(),{x,z}=G.e46Cars[1];G.yardE46(scene).finish(x,z);
 const near=scene.getObjectByName('BMW E46 pagalmā'),list=[];near.traverse(o=>{if(o.isMesh)list.push(o)});
 return {...G,list,cars:near.children.length};
}
/** What three.js builds a program for. */
const program=({material:m,geometry:g})=>[m.type,m.customProgramCacheKey(),!!m.map,m.vertexColors&&(g.attributes.color?.itemSize??0),m.transparent,m.alphaTest>0,m.side,m.flatShading,JSON.stringify(m.defines||{})].join('|');
test('With the cheapest graphics of a phone the cars in the yard have only shaders that are built while loading',async()=>{
 const {poor,samples,list,cars}=await yard('atrs');assert.ok(poor);assert.equal(cars,3);
 const ready=new Set(samples().map(program));
 // The shadow under a car is the one of all cars, and his own has it from the start.
 for(const o of list)if(!o.material.isMeshBasicMaterial)assert.ok(ready.has(program(o)),o.material.name+': '+program(o));
 // The paint stays that of each car.
 assert.equal(new Set(list.filter(o=>o.material.name==='paint').map(o=>o.material.color.getHexString())).size,3);
});
test('A computer builds them on its start page, a part at a time and out of sight',async()=>{
 const {Scene,yardE46}=await yard('viegls'),scene=new Scene(),update=yardE46(scene),steps=update.early();let step,count=0;
 while(!(step=steps.next()).done)count++;
 assert.ok(count>3,'steps '+count);assert.equal(step.value.children[0].children.length,3);assert.equal(step.value.parent,null);
 update(0,9999);assert.equal(scene.getObjectByName('BMW E46 pagalmā'),undefined);
 update(46,-367);assert.equal(scene.getObjectByName('BMW E46 pagalmā').visible,true);
});
test('On the start page it waits for a model the server is still sending',async()=>{
 const {Scene,yardE46,files}=await yard('viegls'),file=files.e46t,{raw,visibility}=file;
 file.raw={load:async()=>raw};file.visibility={load:async()=>visibility};
 const steps=yardE46(new Scene()).early();let step=steps.next();assert.deepEqual(step,{value:true,done:false});
 while(!(step=steps.next()).done)await new Promise(r=>setTimeout(r));
 assert.equal(step.value.children[0].children.length,3);
});
test('One level up they keep the lamps of their model',async()=>{
 const {poor,light,list}=await yard('viegls');assert.ok(light&&!poor);
 assert.ok(list.some(o=>/e46-tail/.test(o.material.customProgramCacheKey())));
});
