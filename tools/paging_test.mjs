// Tālās mājas nav atmiņā un laikus ir atpakaļ, skaties src/paging.js. Un kā telefons glabā virsotnes (slimShape failā src/memory.js).
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
import * as T from 'three';
import {FETCH,LEAVE,paging} from '../src/paging.js';
import {slimShape} from '../src/memory.js';
import {firstDraws} from '../src/first-draws.js';
const settle=()=>new Promise(r=>setTimeout(r,5));
function house(x,source='src/buildings.js',move=v=>v){
 const g=new T.PlaneGeometry(20,20,30,30);g.setAttribute('color',new T.Uint8BufferAttribute(new Uint8Array(g.attributes.position.count*3).map((_,i)=>i%251),3,true));
 const m=move(new T.Mesh(g,new T.MeshBasicMaterial()));m.position.x=x;m.userData.source=source;return m;
}
const town=()=>{const scene=new T.Scene();for(const x of [0,3000])scene.add(house(x));return scene};
const numbers=m=>[...Object.values(m.geometry.attributes),m.geometry.index].map(a=>Array.from(a.array));
test('Far shapes leave the memory and come back exactly as they were, before they can be seen',async()=>{
 const scene=town(),[here,there]=scene.children,was=numbers(there),pages=paging(scene,{haze:()=>300});let gone=0;there.geometry.addEventListener('dispose',()=>gone++);
 pages.update(0,0);assert.equal(pages.state.away,0,'nothing goes before the drive begins');
 pages.begin(0,0);assert.deepEqual(pages.state,{all:2,away:1});assert.equal(gone,1);
 assert(!there.layers.test(new T.Layers())&&here.layers.test(new T.Layers()));assert.equal(there.geometry.attributes.position.array.length,0);assert(pages.ready);
 pages.update(3000-300-FETCH,0);await settle();
 assert.deepEqual(numbers(there),was);assert(there.layers.test(new T.Layers()));
 assert(here.geometry.attributes.position.array.length===0,'and the first house is gone');
 assert(LEAVE>FETCH,'at the border nothing goes back and forth');
});
test('A jump: ready only when what he sees is back',async()=>{
 const redrawn=[],pages=paging(town(),{haze:()=>300,late:()=>redrawn.push(pages.ready)});pages.begin(0,0);pages.update(3000,0);assert(!pages.ready);await settle();assert(pages.ready);
 assert.deepEqual(redrawn,[true],'the shadows are drawn once more, with all of it');
 pages.update(600,0);await settle();pages.update(0,0);await settle();assert.equal(redrawn.length,1,'not when it comes in good time');
});
test('What was knocked over stays, as do the tower, small things and shapes that two share',()=>{
 const scene=town(),fence=house(4000,'src/verges.js'),tower=house(5000,'src/landmarks.js'),twin=house(6000),same=house(6100),small=new T.Mesh(new T.BoxGeometry());
 tower.name='Pils tornītis';same.geometry=twin.geometry;small.position.x=7000;small.userData.source='src/props.js';scene.add(fence,tower,twin,same,small);
 const pages=paging(scene,{haze:()=>300});assert.equal(pages.list.length,3);
 fence.geometry.attributes.position.needsUpdate=true;pages.begin(0,0);assert.equal(pages.state.away,1);assert(fence.geometry.attributes.position.array.length);
});
test('A lost file is asked for again',async()=>{
 let bad=true;const pages=paging(town(),{haze:()=>300,load:b=>bad?Promise.reject(Error('no')):b.arrayBuffer()});
 pages.begin(0,0);pages.update(3000,0);await settle();assert(!pages.ready);bad=false;pages.update(3020,0);await settle();assert(pages.ready);
});
test('On a phone corners take steps the chip can read, colours half the room, and are forgotten once drawn',async()=>{
 const m=house(3000),g=m.geometry,colour=Array.from(g.attributes.color.array,v=>v/255),tint=Float32Array.from({length:g.attributes.position.count*3},(_,i)=>i%13/9);
 const other=house(3000);other.geometry.setAttribute('color',new T.BufferAttribute(tint.slice(),3));
 for(const o of [m,other])slimShape(o.geometry);
 const read=a=>{const out=[];for(let i=0;i<a.count;i++)for(let k=0;k<3;k++)out.push(a.data.array[i*4+k]);return out};
 assert.equal(g.attributes.color.itemSize,3);read(g.attributes.color).forEach((v,i)=>assert.equal(v/255,colour[i]));
 assert(other.geometry.attributes.color.data.isFloat16BufferAttribute);read(other.geometry.attributes.color).forEach((v,i)=>assert(Math.abs(T.DataUtils.fromHalfFloat(v)-tint[i])<.001));
 // Saved first, then drawn, then far away and back.
 const scene=new T.Scene();scene.add(m);const was=read(g.attributes.color),pages=paging(scene,{haze:()=>300,spare:true});await pages.save();
 g.attributes.color.data.onUploadCallback();assert.equal(g.attributes.color.data.array.length,0);
 pages.begin(0,0);assert.equal(pages.state.away,1);pages.update(3000,0);await settle();assert.deepEqual(read(g.attributes.color),was);
});
// Telefonā katru pilsētas daļu pabeidz uzreiz, skaties stands() failā src/world.js.
const there=m=>m.geometry.attributes.position.array.length>0;
function parted(options={}){
 const scene=new T.Scene(),pages=paging(scene,{haze:()=>300,spare:true,...options});
 return {scene,pages,async part(...tops){scene.add(...tops);await pages.reunite(tops);assert(tops.every(there),'whole when slimTown() measures it');await pages.settle(tops,0,0)}};
}
const painted=paint=>x=>{const m=house(x);m.material=paint;return m};
test('A part of the town is saved and let go before the next one is built, and is back before he sees it',async()=>{
 const of=painted(new T.MeshBasicMaterial()),{pages,part}=parted(),[near,far,model]=[0,5000,3000].map(of),was=numbers(far);await part(near,far,model);
 assert(there(near)&&there(model)&&!there(far),'the last of the smallest with this shader is drawn behind the loading screen');
 const next=of(5100);await part(next);assert(there(next)&&!there(model)&&!there(far),'now it is this one');
 pages.update(5000,0);await settle();assert(!there(far),'nothing comes by itself before the drive begins');
 pages.move(5000,0);assert(!pages.ready);await settle();assert(pages.ready&&there(far)&&!there(near),'he begins somewhere else');assert.deepEqual(numbers(far),was);
 pages.move(0,0);await settle();assert(there(near)&&there(next));pages.begin(0,0);assert.deepEqual(pages.state,{all:4,away:3});
});
test('Whatever is drawn behind the loading screen has its shape, for every shader and every shadow',async()=>{
 let seed=7;const random=()=>(seed=seed*16807%2147483647)/2147483647,paints=Array.from({length:9},(_,i)=>new T.MeshBasicMaterial({side:i%2?T.DoubleSide:T.FrontSide}));
 const programs=Array.from({length:7},(_,id)=>({id,isReady:()=>true})),program=m=>programs[paints.indexOf(m)%7],any=()=>paints[Math.floor(random()*9)],{scene,pages,part}=parted({shader:m=>program(m).id});
 for(let i=0;i<6;i++)await part(...Array.from({length:12},()=>{
  const m=house(random()*20000),n=12+Math.floor(random()*8),g=m.geometry=new T.PlaneGeometry(20,20,n,n);m.material=any();m.castShadow=random()<.3;
  // Of its three materials the second has no part of the shape.
  if(random()<.3){m.material=[any(),any(),any()];g.addGroup(0,300,0);g.addGroup(300,0,1);g.addGroup(300,g.index.count-300,2)}
  return m;
 }));
 assert(pages.state.away>30);const used=new Set();
 const renderer={properties:{get:m=>({currentProgram:program(m)})},shadowMap:{},capabilities:{maxSamples:4},getRenderTarget(){},setRenderTarget(){},
  render(world){for(const o of world.children){assert(there(o));for(const m of [].concat(o.material))used.add(program(m))}}};
 firstDraws({renderer,scene,camera:new T.Camera(),samples:4}).all();assert.equal(used.size,7);
 const shades=new Set();
 scene.traverse(o=>{if(o.castShadow)for(const m of [].concat(o.material)){const kind=program(m).id+' '+m.side;if(!shades.has(kind)){shades.add(kind);assert(there(o),'see prime() in light.js')}}});
});
test('What a later part has in common with an earlier one comes back and stays',async()=>{
 const of=painted(new T.MeshBasicMaterial()),{pages,part}=parted(),[one,two,other,last]=[3000,4000,5000,0].map(of),was=[one,two].map(numbers);
 await part(one,two,other,last);assert(![one,two,other].some(there));
 const twin=of(3100),half=of(4100);twin.geometry=one.geometry;half.geometry.setAttribute('position',two.geometry.attributes.position);
 await part(twin,half);assert(there(one)&&there(two)&&!there(other));assert.deepEqual([one,two].map(numbers),was);
 pages.begin(0,0);await settle();assert(there(one)&&there(two)&&there(half)&&!there(other));
});
test('A hedge can be run down and stands again after the town was made smaller for a phone',async()=>{
 const {outputFiles:[{text}]}=await build({stdin:{contents:"export {hedges} from './hedge.js';export {packNormals,slimShape} from './memory.js';export * as T from 'three';",resolveDir:fileURLToPath(new URL('../src',import.meta.url))},
  bundle:true,write:false,format:'esm',loader:{'.bin':'binary','.hdr':'binary','.jpg':'dataurl'},logLevel:'silent'});
 const {hedges,packNormals,slimShape,T}=await import('data:text/javascript;base64,'+Buffer.from(text).toString('base64'));
 const pen=new Proxy({},{get:(o,k)=>k in o?o[k]:k==='getImageData'||k==='createImageData'?(...a)=>({data:new Uint8ClampedArray(a.at(-2)*a.at(-1)*4)}):()=>pen,set:(o,k,v)=>(o[k]=v,true)});
 const had=globalThis.document;globalThis.document={createElement:()=>({getContext:()=>pen})};
 try{
  const scene=new T.Scene(),green=hedges(scene),lean=green.bay({X:0,Z:0,pt:(s,v=0)=>[s,v],from:0,to:12,height:1.5,width:.4,colour:0x557744,wild:.2,seed:7,first:true,last:true});
  const [{geometry:g}]=green.finish().meshes;packNormals(scene);slimShape(g);
  const now=()=>['position','normal'].map(n=>Array.from(g.attributes[n].array)),was=now();
  lean(1.2,1,0,.3,.05);const [P,N]=now();assert(P.some((v,i)=>Math.abs(v-was[0][i])>.5));for(let i=0;i<N.length;i+=3)assert(Math.abs(Math.hypot(N[i],N[i+1],N[i+2])-1)<.01,'the light still falls on it');
  lean(0,0,0,0,0);now().forEach((list,k)=>list.forEach((v,i)=>assert(Math.abs(v-was[k][i])<1e-6)));
 }finally{globalThis.document=had}
});
