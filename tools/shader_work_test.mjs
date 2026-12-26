// Šeideri braukšanas laikā: pa vienam kadrā, nekad negaidot, un gatavie paliek.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {shaderWork,compileParts} from '../src/shader-work.js';
import {plainCaches} from './three-caches.mjs';
function rig({tells=true,driving=true,build=300}={}){
 let now=0,early=0;const programs=[],of=new Map(),sent=[];
 const renderer={extensions:{has:()=>tells},info:{programs},properties:{get:m=>({programs:of.get(m)})},compile(what){
  const all=new Set();what.traverse(o=>{all.add(o.material);if(of.has(o.material))return;
   const at=now+build,p={usedTimes:1,name:o.material.name,asked:0,isReady:()=>!tells||now>=at,getUniforms(){if(now<at)early++;p.asked++}};programs.push(p);of.set(o.material,new Map([['a',p]]))});return all}};
 const prepare=shaderWork({renderer,upload:function*(m){for(const x of m){sent.push(x.name);yield}},driving:()=>driving,clock:()=>now});
 return {prepare,programs,sent,frame(ready){now+=16;return ready()},get early(){return early},get now(){return now}};
}
const group=n=>{const list=Array.from({length:n},(_,i)=>({isMesh:true,material:{name:'m'+i}}));return {traverse:f=>list.forEach(f)}};
for(const tells of [true,false])test('One new shader a frame, asked for only when built, '+(tells?'the browser tells':'the browser cannot tell'),()=>{
 const r=rig({tells}),ready=r.prepare(group(10));let frames=0;assert.equal(r.programs.length,0);
 for(;;){const n=r.programs.length,done=r.frame(ready);frames++;assert.ok(r.programs.length-n<=1);if(done)break;assert.ok(frames<100)}
 assert.equal(r.early,0);assert.ok(r.programs.every(p=>p.asked===1&&p.usedTimes===2));assert.equal(r.sent.length,10);assert.equal(ready(),true)});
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
 const make=name=>{const f=new Function('const vec3array=new Float32Array(3);'+cut('arraysEqual')+cut('copyArray')+cut(name)+'return '+name)(),u={cache:[]};return v=>{sent.length=0;f.call(u,gl,v);assert.ok(u.cache.every(n=>typeof n==='number'));return sent.join()}};
 const flag=make('setValueV1i');assert.equal(flag(true),'uniform1i 1');assert.equal(flag(true),'');assert.equal(flag(false),'uniform1i 0');assert.equal(make('setValueV1i')(false),'uniform1i 0','also when it is the first');
 const one=make('setValueV1f');assert.equal(one(0),'uniform1f 0');assert.equal(one(0),'');assert.equal(one(.5),'uniform1f 0.5');
 const three=make('setValueV3f');assert.equal(three({x:0,y:0,z:0}),'uniform3fv 0,0,0');assert.equal(three({x:0,y:0,z:0}),'');assert.equal(three({x:0,y:0,z:2}),'uniform3fv 0,0,2');
 assert.equal(three({r:0,g:0,b:2}),'');assert.equal(three({r:.5,g:0,b:2}),'uniform3fv 0.5,0,2');assert.equal(three([.5,0,2]),'');assert.equal(three([1,0,2]),'uniform3fv 1,0,2');
 assert.equal(make('setValueV3f')([0,0,0]),'uniform3fv 0,0,0');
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
