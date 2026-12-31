// Kas braucot nonāk videokartē: attēli joslās, auto pa daļām, un katru šeideri pirmoreiz uzzīmē tur, kur to neredz.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {PART,picturesIn} from '../src/strips.js';
import {firstDraws,firstWatch} from '../src/first-draws.js';
import {sample,shaderWork} from '../src/shader-work.js';

/** A graphics card that remembers the rows it got, for pictures whose rows are numbered from the top. */
function card(){
 const props=new Map(),rows=new Map(),log=[];let bound=null;
 const gl=new Proxy({UNPACK_FLIP_Y_WEBGL:'flip',pixelStorei(k,v){gl[k]=v},generateMipmap(){log.push('mipmap')},
  texSubImage2D(_,__,x,y,format,type,strip){log.push(strip.rows.length*strip.width*4);strip.rows.forEach((r,i)=>rows.get(bound).set(gl.flip?y+strip.rows.length-1-i:y+i,r))}},{get:(o,k)=>o[k]??k});
 const get=t=>{if(!props.has(t))props.set(t,{});return props.get(t)};
 const renderer={properties:{get},state:{activeTexture(){},bindTexture(_,t){bound=t}},getContext:()=>gl,
  initTexture(t){const p=get(t);if(p.__version===t.version)return;p.__version=t.version;p.__webglTexture=t;rows.set(t,new Map());log.push(t.source.dataReady?'whole':'room');t.onUpdate?.(t)}};
 return {renderer,rows,log};
}
const canvas=(width,height)=>({width,height,rows:[],getContext(){const c=this;return {drawImage(from,x,y){c.rows=Array.from({length:c.height},(_,i)=>i-y)}}}});
for(const flipY of [true,false])test('A large canvas arrives in strips, every row at its place, flipY '+flipY,()=>{
 for(const [w,h] of [[1024,1024],[3072,144],[1040,224],[511,777]]){
  const {renderer,rows,log}=card(),t=new T.CanvasTexture(canvas(w,h));t.flipY=flipY;let told=0;t.onUpdate=()=>{told++;assert.equal(rows.get(t).size,h,'a phone may only now give the canvas back')};
  const bytes=[...picturesIn(renderer,()=>canvas(0,0))(t)];
  assert.ok(bytes.length>1&&bytes.every(n=>n<=PART));assert.equal(bytes.reduce((a,b)=>a+b),w*h*4);assert.deepEqual(log.filter(Number),bytes);
  for(let y=0;y<h;y++)assert.equal(rows.get(t).get(y),flipY?h-1-y:y);
  assert.equal(told,1);assert.equal(t.source.dataReady,true);assert.deepEqual([log[0],log.at(-1)],['room','mipmap']);
 }
});
test('A small picture, a photograph and one that is there already are not cut up',()=>{
 const {renderer,log}=card(),strips=picturesIn(renderer,()=>canvas(0,0)),small=new T.CanvasTexture(canvas(256,256)),photo=new T.Texture({width:2048,height:2048});photo.needsUpdate=true;
 assert.deepEqual([...strips(small)],[256*256*4]);assert.deepEqual([...strips(photo)],[2048*2048*4]);assert.deepEqual(log,['whole','whole']);
 assert.deepEqual([...strips(photo)],[0]);assert.equal(log.length,2);
 const wide=new T.CanvasTexture(canvas(1024,1024));assert.deepEqual([...strips(wide,Infinity)],[1024*1024*4]);assert.equal(log.at(-1),'whole');
});

/** A renderer that counts what every picture sends and which shaders it uses first. */
function stage(){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(),programs=new Map(),frames=[],there=new WeakSet(),used=new WeakSet();
 scene.add(new T.HemisphereLight(),new T.Mesh());
 const program=m=>{if(!programs.has(m))programs.set(m,{isReady:()=>true,usedTimes:1,getUniforms(){}});return programs.get(m)};
 const renderer={extensions:{has:()=>true},info:{programs:[]},capabilities:{maxSamples:4},shadowMap:{autoUpdate:true},properties:{get:m=>({currentProgram:program(m),programs:new Map([['a',program(m)]])})},
  target:null,getRenderTarget(){return this.target},setRenderTarget(t){this.target=t},
  compile(what){const all=new Set();what.traverse(o=>{if(o.isMesh)all.add(o.material)});return all},
  render(world,view){
   assert.equal(world,scene);assert.equal(view,camera);assert.ok(this.target,'never onto the screen');assert.equal(this.shadowMap.autoUpdate,false);
   const f={bytes:0,fresh:0,things:[]};frames.push(f);
   for(const o of world.children){
    if(o.isLight)continue;
    assert.ok(o.visible&&o.layers.test(view.layers)&&!o.frustumCulled&&!o.children.length);o.onBeforeRender();
    const send=a=>{const l=a.data||a;if(there.has(l))return;there.add(l);f.bytes+=l.array.byteLength};
    Object.values(o.geometry.attributes).forEach(send);
    const [material]=[].concat(o.material);if(!material.visible)continue;
    if(o.geometry.index)send(o.geometry.index);f.things.push(o);
    if(!used.has(program(material))){used.add(program(material));f.fresh++}
   }}};
 return {scene,camera,renderer,frames,used,program};
}
/** A car of `n` meshes with `shaders` materials and shapes of `points` corners. */
function auto(n=40,shaders=12,points=3000){
 const group=new T.Group(),materials=Array.from({length:shaders},()=>new T.MeshBasicMaterial());
 for(let i=0;i<n;i++){
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(new Float32Array(points*3),3));g.setAttribute('normal',new T.Float32BufferAttribute(new Float32Array(points*3),3));
  g.setIndex(new T.BufferAttribute(new Uint16Array(points),1));group.add(new T.Mesh(g,materials[i%shaders]));
 }
 return group;
}
test('A car meets the card in portions: a frame gets at most one new shader and no more bytes than a part',()=>{
 const s=stage(),{meet}=firstDraws({...s,samples:4});let now=0;
 const prepare=shaderWork({...s,upload:()=>[],meet,driving:()=>true,clock:()=>now}),car=auto(),wheel=car.children[3];
 let asked=0;const task=()=>asked++;wheel.onBeforeRender=task;wheel.layers.mask=0;car.visible=false;car.children[5].visible=false;
 const ready=prepare(car);let count=0;
 for(let i=0;!ready();i++){now+=16;const f=s.frames.splice(0);count+=f.length;assert.ok(i<200);
  assert.ok(f.reduce((a,b)=>a+b.fresh,0)<=1);assert.ok(f.reduce((a,b)=>a+b.bytes,0)<=PART*1.5)}
 for(const o of car.children){assert.ok(s.used.has(s.program(o.material)))}
 assert.ok(count>12);assert.equal(asked,0);assert.equal(wheel.onBeforeRender,task);assert.equal(wheel.layers.mask,0);assert.equal(car.children[5].visible,false);assert.ok(!Object.hasOwn(car.children[4],'onBeforeRender'));
 assert.equal(s.scene.children.length,2);assert.equal(s.renderer.target,null);assert.equal(s.renderer.shadowMap.autoUpdate,true);assert.equal(s.scene.matrixWorldAutoUpdate,true);
 // All of it is there now, but for the hidden part.
 s.frames.length=0;now+=16;const again=prepare(car);assert.equal(again(),true);assert.equal(s.frames.length,0);
 // Thrown away and made again from the same numbers it has to be sent once more.
 for(const o of car.children)o.geometry.dispose();assert.ok([...meet(car)].length>0);
});
test('Of a car that nobody will see only the shaders are used, each with one thing',()=>{
 const s=stage(),{meet}=firstDraws({...s,samples:0}),car=auto();
 assert.deepEqual([...meet(car,false)],Array(12).fill(PART));assert.ok(s.frames.every(f=>f.things.length===1&&f.fresh===1));
});
test('While the game loads every shader has its turn once, also those of lists that are still empty, sprites and things with a task of their own',()=>{
 const s=stage(),{all}=firstDraws({...s,samples:4}),box=()=>new T.BoxGeometry();
 const list=new T.InstancedMesh(box(),new T.MeshBasicMaterial(),5);list.count=0;
 const busy=new T.Mesh(box(),new T.MeshBasicMaterial());busy.onBeforeRender=()=>assert.fail('its task needs the real picture');
 // Two of its three materials have a part.
 const many=new T.Mesh(box(),[1,2,3].map(()=>new T.MeshBasicMaterial()));many.geometry.clearGroups();many.geometry.addGroup(0,6,0);many.geometry.addGroup(6,30,2);
 s.scene.add(list,busy,many,new T.Sprite());s.scene.updateMatrixWorld();const {children}=s.scene;all();
 assert.equal(s.scene.children,children);assert.equal(list.count,0);
 assert.equal(s.frames.length,1);assert.deepEqual(s.frames[0].things.map(o=>o.id).sort(),s.scene.children.slice(1).map(o=>o.id).sort());
 all();assert.equal(s.frames.length,1);
});
test('A phone gets the first drawings a few in a picture, and the hidden sample of a thing that comes later is among them',()=>{
 const s=stage(),{parts}=firstDraws({...s,samples:0}),late=sample(new T.MeshBasicMaterial(),'vēlāk');
 s.scene.add(...auto(20,9).children,late);s.scene.updateMatrixWorld();
 let steps=0;for(const _ of parts([],4))steps++;
 assert.ok(steps>1);assert.equal(s.frames.length,steps);assert.ok(s.frames.every(f=>f.things.length<=4));
 assert.ok(s.used.has(s.program(late.material)));assert.equal(late.visible,false);
});
test('Two long pictures soon after a first drawing tell of a slow driver, other long ones do not',()=>{
 let n=5,now=0;const w=firstWatch(()=>n),frames=(k,ms=16)=>{for(let i=0;i<k;i++)w.frame(now+=ms)};
 frames(3);frames(4,900);assert.equal(w.slow,false,'nothing was drawn for the first time');
 for(let i=0;i<20;i++){n++;frames(1,120)}frames(20);assert.equal(w.slow,false,'a quick driver, seldom drawn while he stands');
 n++;frames(1);frames(9);frames(1,900);assert.equal(w.slow,false,'long after it');
 n++;frames(1);frames(1,60000);assert.equal(w.slow,false,'he was in another window');
 n++;frames(2);frames(1,900);frames(1,900);assert.equal(w.slow,false,'one pause counts once');
 n++;frames(1,900);assert.equal(w.slow,true);frames(500);assert.equal(w.slow,true);
 // The next visit begins with that, and quick ones do not change it. Each long one is told.
 let told=0;const next=firstWatch(()=>n,true,()=>told++),one=(watch,ms)=>{watch.frame(now+=16);n++;watch.frame(now+=16);watch.frame(now+=ms);for(let k=0;k<6;k++)watch.frame(now+=16)};
 for(let i=0;i<99;i++)one(next,16);assert.equal(next.slow,true);assert.equal(told,0);one(next,900);assert.equal(told,1);
 // A single long one is forgotten.
 const other=firstWatch(()=>n);one(other,900);for(let i=0;i<50;i++)one(other,16);one(other,900);assert.equal(other.slow,false);one(other,900);assert.equal(other.slow,true);
 // A long picture under the loading screen says nothing. After one that he saw there is peace for some seconds, after a quick one only until the card has shown it.
 const last=firstWatch(()=>n);for(let i=0;i<9;i++){last.frame(now+=16);n++;last.skip();last.frame(now+=900)}assert.equal(last.slow,false);
 one(last,16);assert.equal(last.busy,false);n++;last.frame(now+=16);assert.equal(last.busy,true);last.frame(now+=900);for(let i=0;i<9;i++)last.frame(now+=16);
 assert.equal(last.busy,true);last.frame(now+=4000);assert.equal(last.busy,false)});
