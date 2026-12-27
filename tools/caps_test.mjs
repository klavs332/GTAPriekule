// The caps of free driving: which car takes which one, what it pays, what a saved game keeps, and that nothing stands in their way.
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
const out=await build({stdin:{resolveDir:fileURLToPath(new URL('../src/',import.meta.url)),contents:`export * from './caps.js';export {doors} from './harlequin.js';export {harlequins} from './paints.js';export {collection,career,START} from './career.js';export {blocked,onPond,town,inside,places} from './town.js';export {shops,paintCan} from './places.js';export {missions} from './missions.js';export {specs} from './specs.js'`},
 bundle:true,write:false,format:'esm',platform:'node',loader:{'.bin':'binary','.hdr':'binary','.jpg':'dataurl'}});
const {caps,REWARD,known,touched,doors,harlequins,collection,career,START,blocked,onPond,town,inside,places,shops,paintCan,missions,specs}=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].contents).toString('base64'));

test('Twenty-four caps, each on firm open ground and apart from the others',()=>{
 assert.equal(caps.length,24);assert.equal(REWARD,150);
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
 assert.deepEqual(c.collect(7),{n:1,of:24,money:150,first:true,all:false});assert.equal(c.state.money,START+150);
 assert.equal(c.collect(7),null);assert.equal(c.collect(24),null);assert.equal(c.collect(-1),null);assert.equal(c.state.money,START+150);
 const d=career({saved:text,save});assert.deepEqual(d.state.korki,[7]);assert.equal(d.collect(7),null);
 let last;for(let i=0;i<24;i++)last=d.collect(i)||last;
 assert.deepEqual(last,{n:24,of:24,money:150,first:false,all:true});assert.equal(d.state.money,START+24*150);
 assert.equal(career({saved:text}).state.korki.length,24);
});
test('A career from before the caps, or a broken one, has none',()=>{
 assert.deepEqual(career({saved:'{"version":4,"money":777,"story":2}'}).state.korki,[]);
 assert.deepEqual(known([3,3,'4',-1,24,1.5,null,0]),[3,0]);assert.deepEqual(known('123'),[]);assert.deepEqual(known(undefined),[]);
});

test('Pulveris swaps the four panel colours for free once per pass, including in reverse',()=>{
 let saved;const c=career({save:text=>saved=text,random:()=>0}),{x,z}=paintCan;
 const car={kind:'golf3',dir:0,x,z:z+5,speed:14},money=c.state.money;
 assert(!blocked(x,z,1.5));
 assert.equal(c.driveThroughCan(car),null);
 assert.equal(c.driveThroughCan({...car,x:x+2,z}),null);
 assert.equal(c.driveThroughCan({...car,kind:'t5',z}),null);
 car.z=z+2;
 const first=c.driveThroughCan(car);
 assert.equal(c.look(car.kind).livery,first.id);
 assert.equal(new Set(first.tones).size,4);
 assert.equal(c.canTaken,true);
 for(const d of [1,0,-1,-2,-3,-2]){car.z=z+d;assert.equal(c.driveThroughCan(car),null)}
 car.z=z-5;assert.equal(c.driveThroughCan(car),null);assert.equal(c.canTaken,false);
 car.speed=-6;car.z=z-2;
 const second=c.driveThroughCan(car);
 assert.notEqual(second.id,first.id);
 assert.equal(career({saved}).look(car.kind).livery,second.id);
 assert.ok(first.tones.every((colour,i)=>colour!==second.tones[i]));
 assert.equal(c.state.money,money);assert.equal(c.look('golf').color,undefined);
});

test('Every garage car can keep the four-colour finish and return to plain paint',()=>{
 for(const kind of collection){
  assert.ok(doors[kind],kind);
  for(const p of harlequins){
   const c=career({saved:JSON.stringify({money:500,cars:{[kind]:{krasa:p.id}}})});
   assert.equal(c.look(kind).livery,p.id,kind);
   assert.equal(c.respray(kind,'balts'),'ok');
   assert.equal(c.look(kind).livery,undefined);
  }
 }
});
