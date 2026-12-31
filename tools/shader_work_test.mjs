// Šeideri braukšanas laikā: pa vienam kadrā, nekad negaidot, un gatavie paliek.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {Group,Mesh,Scene,PointLight} from 'three';
import {shaderWork,compileParts,handedCount,handedWhose} from '../src/shader-work.js';
import {plainCaches} from './three-caches.mjs';
/** `queue`: the browser builds one after another, not all side by side. */
function rig({tells=true,driving=true,build=300,queue=false}={}){
 let now=0,early=0,line=queue?1:0;const programs=[],of=new Map(),sent=[];
 const renderer={extensions:{has:()=>tells},info:{programs},properties:{get:m=>({programs:of.get(m)})},compile(what){
  const all=new Set();what.traverse(o=>{all.add(o.material);if(of.has(o.material))return;
   const at=line?(line=Math.max(line,now)+build):now+build,p={program:{},usedTimes:1,name:o.material.name,asked:0,isReady:()=>!tells||now>=at,getUniforms(){if(now<at)early++;p.asked++}};programs.push(p);of.set(o.material,new Map([['a',p]]))});return all}};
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
test('Nothing of a car is handed over while it has to wait, and each one after that is counted',()=>{
 let wait=true;const r=rig(),g=Object.assign(group(3),{userData:{whose:'placis'}}),ready=r.scene({wait:()=>wait})(g),before=handedCount();
 for(let i=0;i<9;i++)assert.equal(r.frame(ready),false);
 assert.equal(r.programs.length,0);assert.equal(g.userData.waits,true);assert.equal(handedCount(),before);
 wait=false;while(!r.frame(ready))assert.ok(r.now<2000);assert.equal(handedCount(),before+3);assert.equal(handedWhose(),'placis')});
test('Behind the loading screen the browser gets all at once',()=>{
 const r=rig({driving:false}),ready=r.prepare(group(10));assert.equal(r.programs.length,10);assert.equal(r.frame(ready),false);while(!r.frame(ready));assert.equal(r.early,0)});
test('A shader that is never finished does not hide a car for good',()=>{
 const r=rig({build:1e9}),ready=r.prepare(group(2));while(!r.frame(ready))assert.ok(r.now<10000);assert.equal(r.early,2)});
test('A slow computer builds a car for longer than the patience lasts: as long as something gets done, nobody asks',()=>{
 const r=rig({build:1200,queue:true}),a=r.prepare(group(30)),b=r.scene()(group(30));let A=false,B=false,frames=0;
 while(!(A&&B)){A=r.frame(a);B=b();assert.ok(++frames<6000)}
 assert.ok(r.now>60*1200);assert.equal(r.early,0);assert.ok(r.programs.every(p=>p.asked===1))});
test('Shaders of a car that has gone do not count for ever',()=>{
 const r=rig({build:1e9}),gone=r.prepare(group(3)),ready=r.prepare(group(2));for(let i=0;i<9;i++)r.frame(gone);for(const p of r.programs)p.program=undefined;
 while(!r.frame(ready))assert.ok(r.now<70000);assert.equal(r.early,2)});
test('Where the browser cannot tell, two cars at once do not wait for each other in the picture',()=>{
 const r=rig({tells:false}),a=r.prepare(group(10)),b=r.prepare(group(25));let A=false,B=false;
 for(let i=0;!(A&&B);i++){assert.ok(i<300);A=r.frame(a);B=b()}assert.equal(r.early,0)});
test('Uniforms: each value goes to the card once, and the lists of what it has hold numbers only',()=>{
 const text=plainCaches(fs.readFileSync(new URL('../node_modules/three/build/three.module.js',import.meta.url),'utf8')),cut=name=>text.slice(text.indexOf('function '+name+'('),text.indexOf('\n}',text.indexOf('function '+name+'('))+2);
 // A built-in material keeps the wrapper, a ShaderMaterial may replace it between draws.
 const Uniforms=new Function(text.slice(text.indexOf('class WebGLUniforms {'),text.indexOf('function WebGLShader('))+'return WebGLUniforms')();
 for(const lookup of [false,true]){
  const values={tint:{value:1},light:{value:2,needsUpdate:false}},got=[];
  const seq=Uniforms.seqWithValue(['tint','missing','light'].map(id=>({id,setValue(_,v){got.push(v)}})),values,lookup);
  Uniforms.upload(null,seq,values);
  if(lookup)values.tint={value:3};else values.tint.value=3;
  values.light.needsUpdate=true;
  Uniforms.upload(null,seq,values);
  assert.deepEqual(got,[1,3,2]);
 }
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

// three.js draws the back and the front of such a material apart and looks for its shader anew both times, in every frame.
test('Nothing see-through is drawn twice in every frame',()=>{
 const twice=[];
 for(const file of fs.readdirSync('src').filter(f=>f.endsWith('.js'))){
  const lines=fs.readFileSync('src/'+file,'utf8').split('\n');
  lines.forEach((line,i)=>{if(line.includes('transparent:true')&&line.includes('DoubleSide')&&!/forceSinglePass(:|=)true/.test(lines.slice(i,i+3).join('\n')))twice.push(file+':'+(i+1))});
 }
 assert.deepEqual(twice,[],'forceSinglePass:true is missing');
});
