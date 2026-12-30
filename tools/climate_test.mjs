// The weather of climate.js: what may follow what, that nothing jumps, and that only computers in summer have it.
import test from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import esbuild from 'esbuild';
const {outputFiles:[{text}]}=await esbuild.build({stdin:{contents:`
 export {climate,KINDS,RACING,heldBy,morning} from './climate.js';export {changeable} from './season.js';export {sky,setWeather} from './night.js';
 export {storm,thunder} from './storm.js';export {damp} from './mist.js';export {Scene,PerspectiveCamera} from 'three';`,resolveDir:fileURLToPath(new URL('../src',import.meta.url))},
 bundle:true,format:'esm',write:false,loader:{'.bin':'binary','.png':'dataurl','.webp':'dataurl','.jpg':'dataurl'},logLevel:'silent'});
let n=0;
async function load(search,coarse=false){
 globalThis.location={search,pathname:'/',hash:''};globalThis.matchMedia=q=>({matches:coarse&&/coarse/.test(q),addEventListener(){}});
 return import('data:text/javascript;base64,'+Buffer.from(text+'\n//'+n++).toString('base64'));
}
const pc=await load('');
const dice=(s=7)=>()=>(s=s*16807%2147483647)/2147483647;
test('only a computer in summer has changing weather',async()=>{
 assert.equal(pc.changeable,true);
 for(const [q,coarse] of [['',true],['?xbox'],['?ziema'],['?decembris'],['?lietus'],['?atrs']]){
  const m=await load(q,coarse);assert.equal(m.changeable,false,q+coarse);
  m.climate({set(){assert.fail(q)}})(1,12);
  const scene=new m.Scene();m.storm(scene);assert.equal(scene.children.length,0,q);
 }});
test('fair for the first minutes, then the weather goes round without jumps and rain needs clouds',()=>{
 const step=pc.climate({random:dice(),set(){}}),time={},DT=.5;let old={...step.now},t=0,fog=0,mornings=0,lastHour=10;
 for(;t<150*1440;t+=DT){
  const hour=(10+t/60)%24;step(DT,hour);const w=step.now;
  if(t<240)assert.ok(!w.clouds&&!w.mist&&!w.wet);
  for(const k in w){assert.ok(w[k]>=0&&w[k]<=1.5,k+w[k]);assert.ok(Math.abs(w[k]-old[k])<.09,k+' jumps '+old[k]+' '+w[k])}
  if(w.fall)assert.ok(w.clouds>.6);if(w.storm)assert.ok(w.fall>0);
  if(w.mist)assert.ok(hour>3&&hour<10,'fog at '+hour);
  if(lastHour<6&&hour>=6){mornings++;if(w.mist>.5)fog++}lastHour=hour;
  time[step.kind]=(time[step.kind]||0)+DT;old={...w};
 }
 const share=k=>time[k]/t;console.log(Object.keys(time).map(k=>k+' '+(share(k)*100).toFixed(0)+' %').join(', '),'· fog on',fog,'of',mornings,'mornings');
 for(const k in pc.KINDS)assert.ok(share(k)>.02,k);
 assert.ok(share('skaidrs')>.35);assert.ok(share('negaiss')<.1);assert.ok(fog/mornings>.15&&fog/mornings<.6)});
test('fog is thinner while somebody races',()=>{
 const run=racing=>{const s=pc.climate({random:()=>.01,set(){}});let most=0;for(let h=2;h<9;h+=.005){s(.3,h,{racing});most=Math.max(most,s.now.mist)}return most};
 assert.ok(run(false)>.95);assert.ok(run(true)<=pc.RACING+1e-9)});
test('the address can hold one weather',()=>{
 assert.equal(pc.heldBy('?laiks=negaiss'),'negaiss');assert.equal(pc.heldBy('?laiks=toString'),'');
 const s=pc.climate({held:'negaiss',set(){}});for(let i=0;i<5;i++)s(.1,12);assert.equal(s.now.storm,1);for(let i=0;i<9999;i++)s(1,12);assert.equal(s.kind,'negaiss')});
test('thunder follows the lightning, which never flickers fast and goes out',()=>{
 pc.setWeather({clouds:1,fall:1.5,wet:1,mist:0,wind:1,storm:1,bow:0});
 const scene=new pc.Scene(),camera=new pc.PerspectiveCamera(),heard=[],starts=[],step=pc.storm(scene,{random:dice(3)});pc.thunder.heard=(m,s)=>heard.push([m,s]);
 let last=0;for(let t=0;t<600;t+=1/60){step(1/60,camera);const f=pc.sky.flash;assert.ok(f>=0&&f<=1.2);if(f>last+.05&&!last)starts.push(t);last=f}
 assert.ok(heard.length>25&&heard.length<90,heard.length);for(const [m,s] of heard)assert.ok(Math.abs(m/343-s)<1e-9);
 for(let i=1;i<starts.length;i++)assert.ok(starts[i]-starts[i-1]>.5);
 pc.setWeather({clouds:1,fall:1,wet:1,mist:0,wind:0,storm:0,bow:0});for(let i=0;i<300;i++)step(1/60,camera);
 assert.equal(pc.sky.flash,0);assert.equal(scene.children[0].visible,false)});
