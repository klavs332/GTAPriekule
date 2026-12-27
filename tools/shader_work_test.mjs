// Šeideri braukšanas laikā: pa vienam kadrā, nekad negaidot, un gatavie paliek.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {Group,Mesh,Scene,PointLight} from 'three';
import {shaderWork,compileParts} from '../src/shader-work.js';
import {plainCaches} from './three-caches.mjs';
import {sharedCode} from './three-shared.mjs';
function rig({tells=true,driving=true,build=300}={}){
 let now=0,early=0;const programs=[],of=new Map(),sent=[];
 const renderer={extensions:{has:()=>tells},info:{programs},properties:{get:m=>({programs:of.get(m)})},compile(what){
  const all=new Set();what.traverse(o=>{all.add(o.material);if(of.has(o.material))return;
   const at=now+build,p={usedTimes:1,name:o.material.name,asked:0,isReady:()=>!tells||now>=at,getUniforms(){if(now<at)early++;p.asked++}};programs.push(p);of.set(o.material,new Map([['a',p]]))});return all}};
 const scene=more=>shaderWork({...more,renderer,upload:function*(m){for(const x of m){sent.push(x.name);yield}},driving:()=>driving,clock:()=>now});
 return {prepare:scene(),scene,compile:renderer.compile,programs,sent,frame(ready){now+=16;return ready()},get early(){return early},get now(){return now}};
}
const group=n=>{const list=Array.from({length:n},(_,i)=>({isMesh:true,material:{name:'m'+i}}));return {traverse:f=>list.forEach(f)}};
for(const tells of [true,false])test('One new shader a frame, asked for only when built, '+(tells?'the browser tells':'the browser cannot tell'),()=>{
 const r=rig({tells}),ready=r.prepare(group(10));let frames=0;assert.equal(r.programs.length,0);
 for(;;){const n=r.programs.length,done=r.frame(ready);frames++;assert.ok(r.programs.length-n<=1);if(done)break;assert.ok(frames<100)}
 assert.equal(r.early,0);assert.ok(r.programs.every(p=>p.asked===1&&p.usedTimes===2));assert.equal(r.sent.length,10);assert.equal(ready(),true)});
for(const tells of [true,false])test('Two cars wait for the same unfinished program, parallel compile '+tells,()=>{
 const r=rig({tells}),g=group(1),a=r.prepare(g),b=r.scene()(g);
 assert.equal(r.frame(a),false);
 // The other car may even finish asking before the first one gets another turn.
 assert.equal(r.frame(b),false);
 while(!r.frame(b))assert.ok(r.now<1000);
 assert.equal(a(),true);assert.equal(r.early,0);assert.equal(r.programs.length,1);assert.equal(r.programs[0].usedTimes,2);
});
test('An acted scene hands everything over at once, its shadows too, and nobody asks before all is built',()=>{
 const r=rig({driving:false}),scene=group(6),dark=group(2);
 const ready=r.scene({shadows:g=>{assert.equal(g,scene);return r.compile(dark)}})(scene);
 assert.equal(r.programs.length,8);let frames=0;
 while(!r.frame(ready))assert.ok(++frames<100);
 assert.ok(r.now>=300);assert.equal(r.early,0);assert.ok(r.programs.every(p=>p.asked===1&&p.usedTimes===2));
});
test('Street and hangar share a single shader budget even across a long frame',()=>{
 const r=rig(),a=r.prepare(group(1)),b=r.scene()(group(1));
 r.prepare.beginFrame();a();r.frame(b);assert.equal(r.programs.length,1);
 r.prepare.beginFrame();b();assert.equal(r.programs.length,2);
});
test('A second car of the same kind is there in the next frame',()=>{
 const r=rig(),g=group(10),first=r.prepare(g);while(!r.frame(first));
 assert.equal(r.frame(r.prepare(g)),true);assert.equal(r.programs.length,10);assert.ok(r.programs.every(p=>p.usedTimes===2))});
test('Behind the loading screen the browser gets all at once',()=>{
 const r=rig({driving:false}),ready=r.prepare(group(10));assert.equal(r.programs.length,10);assert.equal(r.frame(ready),false);while(!r.frame(ready));assert.equal(r.early,0)});
test('A shader that is never finished does not hide a car for good',()=>{
 const r=rig({build:1e9}),ready=r.prepare(group(2));while(!r.frame(ready))assert.ok(r.now<10000);assert.equal(r.early,2)});
test('Where the browser cannot tell, two cars at once do not wait for each other in the picture',()=>{
 const r=rig({tells:false}),a=r.prepare(group(10)),b=r.prepare(group(25));let A=false,B=false;
 for(let i=0;!(A&&B);i++){assert.ok(i<300);A=r.frame(a);B=b()}assert.equal(r.early,0)});
test('Uniforms: each value goes to the card once, and the lists of what it has hold numbers only',()=>{
 const text=plainCaches(fs.readFileSync(new URL('../node_modules/three/build/three.module.js',import.meta.url),'utf8')),cut=name=>text.slice(text.indexOf('function '+name+'('),text.indexOf('\n}',text.indexOf('function '+name+'('))+2);
 const sent=[],gl=new Proxy({},{get:(_,name)=>(at,...v)=>sent.push(name+' '+v.map(v=>ArrayBuffer.isView(v)?[...v]:v))});
 const make=name=>{const f=new Function('const vec3array=new Float32Array(3);'+cut('arraysEqual')+cut('copyArray')+cut('sameNumbers')+cut('sameList')+cut(name)+'return '+name)(),u={cache:[],kept:null};return v=>{sent.length=0;f.call(u,gl,v);assert.ok(u.cache.every(n=>typeof n==='number'));return sent.join()}};
 const flag=make('setValueV1i');assert.equal(flag(true),'uniform1i 1');assert.equal(flag(true),'');assert.equal(flag(false),'uniform1i 0');assert.equal(make('setValueV1i')(false),'uniform1i 0','also when it is the first');
 const one=make('setValueV1f');assert.equal(one(0),'uniform1f 0');assert.equal(one(0),'');assert.equal(one(.5),'uniform1f 0.5');
 const three=make('setValueV3f');assert.equal(three({x:0,y:0,z:0}),'uniform3fv 0,0,0');assert.equal(three({x:0,y:0,z:0}),'');assert.equal(three({x:0,y:0,z:2}),'uniform3fv 0,0,2');
 assert.equal(three({r:0,g:0,b:2}),'');assert.equal(three({r:.5,g:0,b:2}),'uniform3fv 0.5,0,2');assert.equal(three([.5,0,2]),'');assert.equal(three([1,0,2]),'uniform3fv 1,0,2');
 assert.equal(make('setValueV3f')([0,0,0]),'uniform3fv 0,0,0');
 const place=make('setValueM4'),elements=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];assert.equal(place({elements}),'uniformMatrix4fv false,'+elements);assert.equal(place({elements}),'');
 elements[12]=.1;assert.ok(place({elements}));assert.equal(place({elements}),'','kept as the card has it, in 32 bits');
 const list=make('setValueV1fArray');assert.ok(list([1,2]));assert.equal(list([1,2]),'');assert.ok(list([1,3]));
});
test('The numbers of the whole picture are read from one block, in both texts or in neither',()=>{
 const readShared=new Function(sharedCode+'return readShared')();
 const both=body=>'#version 300 es\n#define X\nuniform mat4 viewMatrix;\n'+body;
 const {texts,used}=readShared([both('uniform mat4 projectionMatrix;uniform vec3 cameraPosition;void main(){}'),both('uniform vec3 cameraPosition;struct DirectionalLight{vec3 direction;vec3 color;};uniform DirectionalLight directionalLights[2];void main(){vec3 a=directionalLights[1].color;}')]);
 for(const t of texts){assert.ok(!/uniform mat4 viewMatrix|uniform vec3 cameraPosition/.test(t));assert.equal(t.split('uniform FrameNumbers').length,2)}
 assert.ok(texts[1].includes('vec3 a=frameSuns[3].xyz'));assert.deepEqual([...used].sort(),['cameraPosition','directionalLights','projectionMatrix','viewMatrix']);
 const many=readShared([both('void main(){}'),both('struct DirectionalLight{vec3 direction;vec3 color;};uniform DirectionalLight directionalLights[3];void main(){vec3 a=directionalLights[2].color;}')]);
 assert.ok(!many.used.has('directionalLights')&&many.texts[1].includes('directionalLights[2].color'),'more lamps than there is room for');
});
test('Phone prepares the whole town in batches with the original lights and stops on context loss',async()=>{
 const scene=group(270),camera={},seen=new Set(),sizes=[];
 let lost=false;
 const renderer={getContext:()=>({isContextLost:()=>lost}),compile(batch,view,target){
  assert.equal(view,camera);assert.equal(target,scene);
  let count=0;batch.traverse(o=>{seen.add(o);count++});sizes.push(count);
 }};
 await compileParts(renderer,scene,camera,()=>{});
 assert.deepEqual(sizes,[128,128,14]);assert.equal(seen.size,270);
 sizes.length=0;
 await assert.rejects(compileParts(renderer,scene,camera,()=>{lost=true}),/WebGL context lost/);
 assert.deepEqual(sizes,[128]);
});

test('Every batch sees the original lights and gives the scene back even on failure',async()=>{
 const scene=new Scene(),lamp=new PointLight(),hidden=new Group(),group=new Group(),mesh=new Mesh();
 hidden.visible=false;hidden.add(new PointLight());group.add(lamp);scene.add(hidden,group,mesh);
 for(let i=0;i<130;i++)group.add(new Mesh(mesh.geometry,mesh.material));
 const {children}=scene;let calls=0;
 const renderer={getContext:()=>({isContextLost:()=>false}),compile(batch,camera,target){
  assert.equal(target,scene);const lights=[];
  target.traverseVisible(o=>{assert.ok(!o.isMesh);if(o.isLight)lights.push(o)});
  assert.deepEqual(lights,[lamp]);if(++calls===2)throw Error('compile failed');
 }};
 await assert.rejects(compileParts(renderer,scene,{},()=>assert.equal(scene.children,children)),/compile failed/);
 assert.equal(scene.children,children);assert.equal(lamp.parent,group);
});
