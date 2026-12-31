// Kas redzams tikai kādā brīdī (policija, cisterna, svītras vājai kartei ar Ultra+), tā šeideri top ielādē, nevis braucot.
import test from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
const out=await build({stdin:{resolveDir:fileURLToPath(new URL('../src/',import.meta.url)),contents:`
 export {policeLights} from './police-lights.js';export {speedView} from './speed-view.js';export {tankerSamples,tankerSteps} from './tanker.js';export {Scene} from 'three';`},
 bundle:true,write:false,format:'esm',platform:'node',loader:{'.bin':'binary','.hdr':'binary','.jpg':'dataurl','.webp':'dataurl','.png':'dataurl'}});
const pen=new Proxy({},{get:()=>()=>({addColorStop(){}}),set:()=>true});
globalThis.document={createElement:()=>({getContext:()=>pen}),getElementById:()=>null};
globalThis.location={search:'?ultraplus',hash:'',href:''};globalThis.matchMedia=()=>({matches:false,addEventListener(){}});
globalThis.Image=class{};
const {policeLights,speedView,tankerSamples,tankerSteps,Scene}=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].contents).toString('base64'));
const materials=scene=>{const all=new Set();scene.traverse(o=>{if(o.material)all.add(o.material)});return all};
test('The lights of the police are in the scene before the first patrol, and hidden',()=>{
 const scene=new Scene(),step=policeLights(scene),before=materials(scene);
 assert.equal(scene.children.length,1);assert.equal(scene.children[0].visible,false);assert.ok(before.size>=4);
 step(.1,[]);assert.equal(scene.children[0].visible,false);
 const unit={police:true,kind:'superb',x:0,z:0,dir:0};step(.1,[unit]);
 assert.equal(scene.children[0].visible,true);assert.deepEqual(materials(scene),before,'the first one uses what was made while loading');
 step(.1,[]);assert.equal(scene.children[0].visible,false);
});
test('With Ultra+ the plain streaks of a slow card are ready as well',()=>{
 const scene=new Scene(),post={deep:true,active:true,grab:()=>null,render(){drawn.push(pass.material)}},drawn=[],view=speedView(scene,post),before=materials(scene);
 const pass=scene.children.find(o=>o.renderOrder===2),camera={},renderer={domElement:{width:1920,height:1080}};
 for(post.deep of [true,false])view.render(renderer,camera,1,0,0);
 assert.equal(new Set(drawn).size,2);for(const m of drawn)assert.ok(before.has(m));
 assert.ok(scene.children.every(o=>!o.visible));
});
test('The tanker is made a piece at a time, and the scene has a sample for each of its shaders',()=>{
 const kind=m=>[m.type,!!m.map,m.vertexColors,m.transparent,m.side,m.fog,JSON.stringify(m.defines||{})].join(),known=new Set(tankerSamples().map(o=>{assert.equal(o.visible,false);assert.equal(o.receiveShadow,true);return kind(o.material)}));
 const work=tankerSteps(()=>0,{night:0});let steps=0,step;while(!(step=work.next()).done)steps++;
 assert.ok(steps>20,'steps '+steps);
 step.value.group.traverse(o=>{if(o.material&&!o.userData.contactShadow)assert.ok(known.has(kind(o.material)),o.material.name)});
});
