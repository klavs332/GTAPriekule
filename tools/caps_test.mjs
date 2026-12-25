// The caps of free driving: which car takes which one, what it pays, what a saved game keeps, and that nothing stands in their way.
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
const out=await build({stdin:{resolveDir:fileURLToPath(new URL('../src/',import.meta.url)),contents:`export * from './caps.js';export {career,START} from './career.js';export {blocked,onPond,town,inside,places} from './town.js';export {shops} from './places.js';export {missions} from './missions.js';export {specs} from './specs.js'`},
 bundle:true,write:false,format:'esm',platform:'node',loader:{'.bin':'binary','.hdr':'binary','.jpg':'dataurl'}});
const {caps,REWARD,known,touched,career,START,blocked,onPond,town,inside,places,shops,missions,specs}=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].contents).toString('base64'));

test('Twenty-five caps, each on firm open ground and apart from the others',()=>{
 assert.equal(caps.length,25);assert.equal(REWARD,150);
 for(const [i,[x,z]] of caps.entries()){
  assert(!blocked(x,z,1.5),'cap '+(i+1)+' stands free');assert(!onPond(x,z),'cap '+(i+1)+' is dry');
  assert(caps.every(([u,v],k)=>k===i||Math.hypot(u-x,v-z)>50),'cap '+(i+1)+' stands alone');
  assert(!town.zones.some(([kind,p])=>kind==='cemetery'&&inside(x,z,p)),'cap '+(i+1)+' is on no cemetery');
  for(const p of [...shops,...missions])assert(Math.hypot(p.x-x,p.z-z)>12,'cap '+(i+1)+' is clear of '+p.name);
 }
 const [x,z]=places[0].start;assert(Math.hypot(caps[0][0]-x,caps[0][1]-z)<20,'the first one is seen from the start');
});
test('Every car takes a cap with any side, but not from the next lane',()=>{
 const [x,z]=caps[4];
 for(const kind of Object.keys(specs))for(let dir=0;dir<6.28;dir+=.4){
  const at=(ahead,side)=>({kind,dir,x:x-Math.sin(dir)*ahead-Math.cos(dir)*side,z:z+Math.cos(dir)*ahead-Math.sin(dir)*side});
  assert.equal(touched(at(0,0),[]),4,kind);assert.equal(touched(at(2,0),[]),4,kind+' with its nose');assert.equal(touched(at(0,1.2),[]),4,kind+' with its side');
  assert.equal(touched(at(0,2.6),[]),-1,kind+' passes by');assert.equal(touched(at(5,0),[]),-1,kind+' is not there yet');
  assert.equal(touched(at(0,0),[4]),-1,'one that he has is gone');
 }
});
test('Each pays once, the first and the last are told apart, and a saved game keeps them',()=>{
 let text=null;const save=t=>{text=t},c=career({save});
 assert.deepEqual(c.collect(7),{n:1,of:25,money:150,first:true,all:false});assert.equal(c.state.money,START+150);
 assert.equal(c.collect(7),null);assert.equal(c.collect(25),null);assert.equal(c.collect(-1),null);assert.equal(c.state.money,START+150);
 const d=career({saved:text,save});assert.deepEqual(d.state.korki,[7]);assert.equal(d.collect(7),null);
 let last;for(let i=0;i<25;i++)last=d.collect(i)||last;
 assert.deepEqual(last,{n:25,of:25,money:150,first:false,all:true});assert.equal(d.state.money,START+25*150);
 assert.equal(career({saved:text}).state.korki.length,25);
});
test('A career from before the caps, or a broken one, has none',()=>{
 assert.deepEqual(career({saved:'{"version":4,"money":777,"story":2}'}).state.korki,[]);
 assert.deepEqual(known([3,3,'4',-1,25,1.5,null,0]),[3,0]);assert.deepEqual(known('123'),[]);assert.deepEqual(known(undefined),[]);
});
