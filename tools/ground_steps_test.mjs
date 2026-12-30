// Zemes gabalus taisa pa daļām starp kadriem. Rezultātam jābūt tam pašam, ko dod viens piegājiens, un nevienai daļai nedrīkst būt garai.
//   node tools/ground_steps_test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
globalThis.location??={search:'?pilns',hash:''};
const ctx=new Proxy({},{get:(o,k)=>k in o?o[k]:k==='createImageData'?(w,h)=>({data:new Uint8ClampedArray(w*h*4)}):()=>({addColorStop(){}}),set:(o,k,v)=>{o[k]=v;return true}});
globalThis.document??={createElement:()=>({width:0,height:0,style:{},getContext:()=>ctx})};
const out=await build({stdin:{resolveDir:fileURLToPath(new URL('../src/',import.meta.url)),contents:`export * from './water.js';export {hollow,hollowTile,wetTile,bedAt} from './water-bed.js';
 export {paintYards,yardPlan} from './liepajas-ground.js';export {grass} from './grass.js';export {town} from './town.js';export {H} from './height.js';export {Scene} from 'three'`},
 bundle:true,write:false,format:'esm',loader:{'.bin':'binary','.hdr':'binary','.jpg':'dataurl'}});
const load=again=>import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].text+'\n//'+again).toString('base64'));
const G=await load(1),W=160,whole=work=>{for(;;){const {done,value}=work.next();if(done)return value}};
/** Not deepEqual: what it writes about two different lists this long takes gigabytes. */
const same=(a,b,what)=>{const at=a.length===b.length?a.findIndex((v,i)=>v!==b[i]):Math.min(a.length,b.length);assert.ok(at<0,`${what}: ${a[at]} and ${b[at]} at ${at} of ${a.length}, ${b.length}`)};
const near=(a,b,by)=>Math.abs(a-b)<=by,inner=v=>Math.abs(v/4-Math.round(v/4))>.01;
const wet=[],[x0,z0,x1,z1]=G.town.bounds;for(let i=Math.floor(x0/W);i<=x1/W;i++)for(let j=Math.floor(z0/W);j<=z1/W;j++)if(G.wetTile(i*W,j*W))wet.push([i*W,j*W]);

test('Tiles dug by turns come out as each of them alone',async()=>{
 assert.ok(G.hollow&&wet.length>50,wet.length+' tiles with water');
 const some=wet.filter((_,i)=>i%9===0).slice(0,12),B=await load(2),alone=some.map(([x,z])=>whole(G.withWater(x,z,W)));
 const works=some.map(([x,z])=>B.withWater(x,z,W)),turns=[];
 for(let left=works.length;left;)works.forEach((w,i)=>{if(turns[i]!==undefined)return;const {done,value}=w.next();if(done){turns[i]=value;left--}});
 some.forEach((at,i)=>{for(const part of ['geo','water']){
  const a=part==='geo'?alone[i].geo:alone[i].water?.geometry,b=part==='geo'?turns[i].geo:turns[i].water?.geometry;assert.equal(!a,!b);if(!a)continue;
  same(a.index.array,b.index.array,at+' '+part);for(const k in a.attributes)same(a.attributes[k].array,b.attributes[k].array,at+' '+part+' '+k)}});
});
test('Every point of a hollowed tile lies on its bed, and nothing is left over',()=>{
 for(const [x,z] of wet.filter((_,i)=>i%11===0)){
  const {geo,water}=whole(G.withWater(x,z,W)),p=geo.attributes.position.array,n=geo.attributes.normal.array,used=new Uint8Array(p.length/3);
  for(let i=0;i<p.length;i+=3){
   // On the lines between the cells the bed is that of one of the two, a little apart from the other.
   if(inner(p[i])&&inner(p[i+2]))assert.ok(near(p[i+1],G.bedAt(p[i]+x+80,p[i+2]+z+80),.002),`${x},${z}: ${p[i+1]} in place of ${G.bedAt(p[i]+x+80,p[i+2]+z+80)} at ${p[i]},${p[i+2]}`);
   assert.ok(near(n[i]**2+n[i+1]**2+n[i+2]**2,1,.001));
  }
  // The whole square is covered once: no hole and no triangle twice.
  const list=geo.index.array;let area=0;
  for(let i=0;i<list.length;i+=3){const [a,b,c]=[list[i]*3,list[i+1]*3,list[i+2]*3],s=(p[b+2]-p[a+2])*(p[c]-p[a])-(p[b]-p[a])*(p[c+2]-p[a+2]);assert.ok(s>0);area+=s/2;used[a/3]=used[b/3]=used[c/3]=1}
  assert.ok(near(area,W*W,.5),x+','+z+': '+area);assert.ok(used.subarray(1681).every(Boolean));
  if(water){const g=water.geometry,most=g.attributes.position.count;assert.ok(g.index.count>0&&g.index.array.every(k=>k<most))}
 }
});
test('A dry tile has no work',()=>{
 const [x,z]=[-280,-1120].map(v=>Math.floor(v/W)*W),dry=[];for(let i=-8;i<8;i++)for(let j=-8;j<8;j++)if(!G.wetTile(x+i*W,z+j*W))dry.push([x+i*W,z+j*W]);
 assert.ok(dry.length);for(const at of dry)assert.equal(whole(G.withWater(...at,W)),null);
});
/** Everything the pen was told, and the longest list between two pauses. */
function record(M,x,z){
 const said=[];let from=0,most=0;const pen=new Proxy({},{get:(_,k)=>(...a)=>{said.push(k,...a)},set:(_,k,v)=>{said.push(k,v);return true}});
 for(const _ of M.paintYards(pen,x,z,W,true,false)){most=Math.max(most,said.length-from);from=said.length}
 return {said,most:Math.max(most,said.length-from)};
}
test('The yards of Liepājas iela are the same drawn up beforehand and by the first tile that needs them',async()=>{
 const B=await load(3),prepared=G.yardPlan();let steps=0;for(let i=0;i<300;i++){prepared.next();steps++}
 // He came nearer than the preparation had got: the tile goes on where it stopped.
 const tiles=[[-480,-960],[-320,-960],[-480,-800],[-640,-1120]];let strokes=0;
 for(const [x,z] of tiles){const a=record(G,x,z),b=record(B,x,z);same(a.said,b.said,x+','+z);strokes+=a.said.length;assert.ok(a.most<6000,`${x},${z}: ${a.most} words without a pause`)}
 assert.ok(strokes>50000,strokes+' words');assert.equal(prepared.next().done,true);
 assert.equal(record(G,0,0).said.length,0);
});
test('Grass is the same whichever way he came, also over the zero lines of the map',t=>{
 const lawn=()=>.4,tufts=way=>{const scene=new G.Scene(),g=G.grass(scene,lawn,{});for(const [x,z] of way)g.update(x,z);
  return scene.children.filter(m=>m.geometry.attributes.spot).map(m=>({n:m.geometry.instanceCount,at:m.geometry.attributes.spot.array.slice(0,m.geometry.instanceCount*4)}))};
 // The grass on the way grows for a millisecond or so a step and the rest waits for the next one. The clock stands still here, or a slow machine would compare a lawn that is not finished.
 const clock=performance.now;performance.now=()=>0;t.after(()=>{performance.now=clock});
 const way=[];for(let i=0;i<=400;i++)way.push([-6.37+Math.sin(i/400*Math.PI*2)*19,4.1+(1-Math.cos(i/400*Math.PI*2))*-14]);
 const straight=tufts([way[0]]),round=tufts(way);assert.equal(straight.length,3);
 straight.forEach((a,i)=>{assert.ok(a.n>100);assert.equal(a.n,round[i].n);same(a.at,round[i].at,'layer '+i)});
});
