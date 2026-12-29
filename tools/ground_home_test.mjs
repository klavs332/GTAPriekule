// Kad sacīksti sāk no jauna, auto pārlec atpakaļ uz startu. Starta zemei tur jau jābūt, citādi kadrs apstājas un videokarte saņem desmitiem megabaitu.
//   node tools/ground_home_test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
const ctx=new Proxy({},{get:(o,k)=>k in o?o[k]:k==='createImageData'||k==='getImageData'?(a,b,w=a,h=b)=>({data:new Uint8ClampedArray(w*h*4)}):()=>({addColorStop(){}}),set:(o,k,v)=>{o[k]=v;return true}});
globalThis.document={createElement:()=>({width:0,height:0,style:{},getContext:()=>ctx}),createElementNS:()=>({addEventListener(){},removeEventListener(){}})};
globalThis.location={search:'?pilns',hash:''};
const out=await build({stdin:{resolveDir:fileURLToPath(new URL('../src/',import.meta.url)),contents:`export {ground} from './ground.js';export {perf} from './perf-log.js';export {Scene} from 'three'`},
 bundle:true,write:false,format:'esm',loader:{'.bin':'binary','.hdr':'binary','.jpg':'dataurl'}});
/** The game as a computer or a phone with the graphics of `query` runs it, and what it paints. */
async function game(phone,query){
 globalThis.matchMedia=q=>({matches:phone&&q==='(pointer:coarse)'});globalThis.location.search=query;
 const G=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].text+'\n//'+phone+query).toString('base64'));
 const made=[],scene=new G.Scene(),land=G.ground(scene);G.perf.event=(what,which)=>{if(what==='zeme gatava')made.push(which)};land.gently(true);
 return {jump(x,z){made.length=0;land(x,z);return [...made]},
  /** Drives there and stands until nothing is left to paint. */
  drive(from,to){const n=Math.ceil(Math.hypot(to[0]-from[0],to[1]-from[1])/20);for(let i=0;i<=n;i++)land(from[0]+(to[0]-from[0])*i/n,from[1]+(to[1]-from[1])*i/n);return this.stand(to)},
  stand(at){made.length=0;for(let quiet=0;quiet<40;quiet++){const n=made.length;land(...at);if(made.length>n)quiet=0}return [...made]},
  get tiles(){return scene.children.length},
  get water(){const all=[];scene.traverse(o=>{if(o.material?.name==='ūdens')all.push(o)});return all}};
}
const start=[1159,165],finish=[-240,-600];
test('A race begun again finds the ground of its start, sharp on a computer and plain on a phone',async()=>{
 for(const [phone,query] of [[false,'?pilns'],[true,'?atrs']]){
  const g=await game(phone,query);
  assert.ok(g.jump(...start).length>30,'the first time all of it is painted');assert.ok(g.stand(start).filter(t=>/smalki/.test(t)).length===9,'nine sharp ones around him');
  g.drive(start,finish);
  assert.deepEqual(g.jump(...start),[],query+': nothing in the frame of the start');
  const later=g.stand(start);assert.ok(phone?later.every(t=>/smalki/.test(t))&&later.length<=9:!later.length,query+': '+later);
 }
});
test('Only the last place he has jumped to is kept',async()=>{
 const g=await game(false,'?pilns');g.jump(...start);g.stand(start);g.jump(...finish);g.stand(finish);const seen=g.tiles;
 assert.ok(g.jump(...start).length>30);g.stand(start);assert.ok(Math.abs(g.tiles-seen)<12,g.tiles+' and '+seen);
});
test('The shader of the water is there from the start, wherever he begins: the first pond may not stop the picture',async()=>{
 const g=await game(false,'?pilns');const [first,...more]=g.water;
 assert.equal(first.name,'paraugs · ūdens');assert.equal(first.visible,false);assert.equal(more.length,0);
 g.jump(-150,-500);g.stand([-150,-500]);
 const ponds=g.water.filter(o=>o!==first);assert.ok(ponds.length);assert.ok(ponds.every(o=>o.material===first.material&&o.receiveShadow===first.receiveShadow));
});
test('The drawing at Zviedru vārti is read only where it shows, and with one look below the ordinary graphics',async()=>{
 const out=await build({stdin:{resolveDir:fileURLToPath(new URL('../src/',import.meta.url)),contents:"export {asphaltDetail} from './circle-surface.js'"},bundle:true,write:false,format:'esm',loader:{'.bin':'binary','.jpg':'dataurl','.hdr':'binary'}});
 const code=Buffer.from(out.outputFiles[0].contents).toString('base64');
 for(const level of ['atrs','viegls','videjs','pilns','ultra']){
  globalThis.location.search='?'+level;
  const {asphaltDetail:shader}=await import(`data:text/javascript;base64,${code}#${level}`),[before,inside]=shader.split('if(laid>0.){');
  assert.ok(inside,level);assert.doesNotMatch(before,/texture/,level+': something is read where nothing shows');
  assert.equal(/texture2DGradEXT/.test(shader),level==='pilns'||level==='ultra',level);
 }
});
