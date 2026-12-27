// Tālās mājas nav atmiņā un laikus ir atpakaļ, skaties src/paging.js. Un kā telefons glabā virsotnes (slimShape failā src/memory.js).
import assert from 'node:assert/strict';
import {test} from 'node:test';
import * as T from 'three';
import {FETCH,LEAVE,paging} from '../src/paging.js';
import {slimShape} from '../src/memory.js';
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
