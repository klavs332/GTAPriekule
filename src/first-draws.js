import * as T from 'three';
import {PART} from './strips.js';
// A graphics driver finishes a shader only when something is drawn with it, on any computer, and that stops the game when such a thing
// first comes into sight. The same moment three.js sends the shape of the thing. So both are done where nobody sees it, onto a picture of 64 points.
const nothing=()=>{};
let count=0,last={},whose=''; // first drawings in the middle of the game so far, in the town and in the hangar, and the shader of the last one
/** How many times meet() has drawn something with a shader that was new to the card. */
export const firstCount=()=>count;
export const firstLast=()=>last;
/** Whose car it was, `userData.whose` of the group that meet() got: savs, citi, placis or fonā, '' for anything else. The counter of long frames tells it. */
export const firstWhose=()=>whose;
const LONG=250,GONE=5000; // milliseconds: a standing player is shown a picture at least every 120, and after so long he was in another window
/**
 * Most cards need a few milliseconds for a first drawing, some drivers a whole second, and all that time the picture stands still. Others stop as soon as
 * they are handed the shader. `drawn` counts both. Call frame() in every frame that he sees, and skip() in one behind a loading screen: `slow` once two
 * pictures soon after such a thing have taken long. Then nobody should make them ahead in his sight. `busy`: the last one may still take long, or it has just done so.
 * `was` is what the visits before found, so that it need not stop twice again, and `tell` hears of each long one from the second on. Such a driver keeps what it
 * has finished, so between two long ones there may be dozens of quick ones: only as long as it is not known to be slow do QUICK in a row forget the first.
 */
const QUICK=40,BREAK=3000; // BREAK: milliseconds of peace after a long one
export function firstWatch(drawn=firstCount,was=false,tell=()=>{}){
 let last=null,had=0,left=0,times=was?2:0,quick=0,stopped=-Infinity;
 return {
  get slow(){return times>1},
  get busy(){return left>0||last-stopped<BREAK},
  skip(){last=null;left=0},
  frame(now){
   const gap=last===null?0:now-last;
   if(last===null)had=drawn();
   last=now;
   if(drawn()!==had){had=drawn();left=4} // the card is up to a few frames behind the game
   if(left){left--;if(gap>LONG&&gap<GONE){quick=left=0;stopped=now;if(++times>1)tell()}else if(!left&&++quick===QUICK){quick=0;if(times<2)times=0}}
  }
 };
}
/** `samples` as many as the picture on the screen has. `wait(group)`: this one gets no first drawing now, see meet(). */
export function firstDraws({renderer,scene,camera,samples,wait=()=>false}){
 const drawn=new WeakSet(),sent=new WeakSet();let target=null;
 const forget=({target:{attributes,index}})=>{for(const a of Object.values(attributes))sent.delete(a.data||a);if(index)sent.delete(index)};
 const drawable=o=>o.isMesh||o.isPoints||o.isLine||o.isSprite;
 /** The shaders of a thing nothing was drawn with yet. A mesh of several materials may have no part for some of them. */
 function fresh(o){
  if(!drawable(o)||o.isInstancedMesh&&!o.instanceMatrix.count)return [];
  const list=Array.isArray(o.material)?o.geometry.groups.filter(g=>g.count).map(g=>o.material[g.materialIndex]):[o.material];
  return list.map(m=>m&&renderer.properties.get(m).currentProgram).filter(p=>p?.isReady()&&!drawn.has(p));
 }
 /** Draws these things and no others, each without the task it may have before it is drawn. */
 function draw(list){
  const own=name=>o=>Object.getOwnPropertyDescriptor(o,name),before=list.map(o=>[o.visible,o.frustumCulled,o.children,o.layers.mask,o.count,own('onBeforeRender')(o),own('onAfterRender')(o)]);
  if(!target){
   // As in post.js: the very programs of the screen.
   target=new T.WebGLRenderTarget(64,64,{samples:Math.min(samples,renderer.capabilities.maxSamples),colorSpace:T.SRGBColorSpace});
   target.isXRRenderTarget=true;target.texture.internalFormat='RGBA8';
  }
  const {shadowMap}=renderer,{autoUpdate}=shadowMap,was=renderer.getRenderTarget(),{children,matrixWorldAutoUpdate}=scene;
  try{
   for(const o of list){o.visible=true;o.frustumCulled=false;o.children=[];o.layers.mask=1;o.onBeforeRender=o.onAfterRender=nothing;if(o.isInstancedMesh)o.count||=1}
   // In the scene itself: under the lamps of another one three.js would look for every shader again, now and once more in the town.
   scene.children=[...children.filter(o=>o.isLight),...list];shadowMap.autoUpdate=scene.matrixWorldAutoUpdate=false;
   renderer.setRenderTarget(target);renderer.render(scene,camera);return true;
  }catch(e){console.warn('Pirmā zīmēšana: '+e.message)}
  finally{
   Object.assign(scene,{children,matrixWorldAutoUpdate});renderer.setRenderTarget(was);shadowMap.autoUpdate=autoUpdate;
   list.forEach((o,i)=>{
    const [visible,frustumCulled,kids,mask,count,...tasks]=before[i];Object.assign(o,{visible,frustumCulled,children:kids});o.layers.mask=mask;if(o.isInstancedMesh)o.count=count;
    ['onBeforeRender','onAfterRender'].forEach((name,k)=>{if(tasks[k])Object.defineProperty(o,name,tasks[k]);else delete o[name]});
   });
  }
 }
 /** One small thing with every shader there is in the scene and in `cars`, `most` in one picture. */
 function*parts(cars=[],most=Infinity){
  const best=new Map(),weight=o=>{const g=o.geometry;return (g.index||g.attributes.position)?.count??Infinity};
  const see=o=>{for(const p of fresh(o))if(!(weight(best.get(p)??o)<weight(o)))best.set(p,o)};
  scene.traverse(see);for(const auto of cars)auto.group.traverse(see);
  const list=[...new Set(best.values())];
  // The player can leave the start page between batches. Leave the rest for warm().
  for(let i=0;i<list.length;i+=most){
   const batch=list.slice(i,i+most),programs=batch.flatMap(fresh);
   if(draw(batch))for(const p of programs)drawn.add(p);
   yield (i+batch.length)/list.length;
  }
 }
 const all=cars=>{for(const _ of parts(cars));};
 const carrier=new T.Mesh(new T.BufferGeometry(),new T.MeshBasicMaterial({visible:false}));carrier.geometry.boundingSphere=new T.Sphere();
 /**
  * For what comes into the picture in the middle of a drive, a little in each frame. A car is fifty meshes, two megabytes and a dozen shaders,
  * and otherwise all of that falls into the frame that shows it. Yields the bytes sent, see shaderWork(). Without `shapes` only the shaders.
  * While it has to wait() with a new shader it yields null, and `userData.waits` tells that. Another one may draw with the same shader meanwhile.
  */
 function*meet(group,shapes=true){
  const seen=new Set(),hid=[],numbers=[];let bytes=0;
  const walk=(o,on)=>{on&&=o.visible||o===group;if(drawable(o)){if(on&&shapes)seen.add(o);else hid.push(o)}for(const c of o.children)walk(c,on)};walk(group,true);
  // three.js sends the numbers of whatever is in sight before it looks whether its material shows. So one mesh that shows nothing carries them all.
  const send=()=>{const n=bytes;carrier.geometry.attributes={...numbers};draw([carrier]);carrier.geometry.attributes={};numbers.length=bytes=0;return n};
  for(const {geometry} of seen){
   geometry.addEventListener('dispose',forget);
   for(const a of Object.values(geometry.attributes)){
    const list=a.data||a,size=list.array?.byteLength;if(!size||sent.has(list))continue;
    if(bytes&&bytes+size>PART)yield send();
    sent.add(list);numbers.push(a);bytes+=size;
   }
  }
  if(bytes)yield send();
  // Now each new shader has a frame of its own. The other meshes only miss the order of their corners.
  const plain=[];
  for(const o of [...seen,...hid]){
   const {index}=o.geometry;let news;while((news=fresh(o)).length&&wait(group)){group.userData.waits=true;yield null}
   if(news.length){count++;last=news.at(-1);whose=group.userData?.whose||'';for(const p of news)drawn.add(p);if(index)sent.add(index);draw([o]);yield PART}
   else if(index&&seen.has(o)&&!sent.has(index)){sent.add(index);plain.push(o)}
  }
  while(plain.length){draw(plain.splice(0,PART>>15));yield PART}
 }
 return {all,parts,meet};
}
