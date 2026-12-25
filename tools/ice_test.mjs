// Frozen ponds: in winter a car drives on them, in summer the water still stops it.
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
const out=await build({stdin:{resolveDir:fileURLToPath(new URL('../src/',import.meta.url)),contents:"export * from './town.js'"},bundle:true,write:false,format:'esm',loader:{'.bin':'binary'}});
// The season is read once from the address, so each one is its own copy of the game.
const load=async search=>{
 globalThis.location={search,pathname:'/'};
 return import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].contents).toString('base64')+'#'+search);
};
const winter=await load('?ziema'),summer=await load('');delete globalThis.location;
const POND=[-125,-545],idle={forward:false,back:false,left:false,right:false,hand:false}; // the big one in Aizputes iela
const put=(T,kind,x,z,dir=0,speed=0)=>Object.assign(T.car,{x,z,dir,speed,slip:0,steer:0,turn:0,spin:0,phys:null,engine:null,body:null,kind,spec:null});
const run=(T,keys,seconds,until)=>{let t=0;for(;t<seconds&&!until?.(T.car);t+=.01)T.drive(.01,{...idle,...keys},T.surface().type);return t};

test('A pond is ice in winter and water in summer',()=>{
 for(const kind of ['bmw','golf','golf3','bora','classic','t5']){
  assert.equal(winter.carBlocked(...POND,0,kind),false,kind);
  assert.equal(summer.carBlocked(...POND,0,kind),true,kind);
 }
 assert.equal(winter.surface({x:POND[0],z:POND[1]}).type,winter.ICE);
 assert.equal(summer.surface({x:POND[0],z:POND[1]}).type,2);
 // Placing things still treats the ice as water.
 assert.equal(winter.blocked(...POND),true);
});
test('Streams stay open in winter',()=>{
 let n=0;
 for(const [p,w] of winter.town.streams)if(w>2)for(let i=1;i<p.length;i++){
  const x=(p[i][0]+p[i-1][0])/2,z=(p[i][1]+p[i-1][1])/2;
  if(!winter.onPond(x,z)&&summer.blocked(x,z)){n++;assert.equal(winter.blocked(x,z,.88,false,true,true),true)}
 }
 assert.ok(n>20,'only '+n+' places checked');
});
test('Cars cross the ice, slide on it and leave by the bank',t=>{
 for(const kind of ['bmw','golf','golf3','bora','classic','t5']){
  put(winter,kind,...POND,Math.PI);
  let ice=0;run(winter,{forward:true},40,c=>{if(winter.surface().type===winter.ICE){ice++;return false}return !winter.onPond(c.x,c.z)});
  assert.ok(!winter.onPond(winter.car.x,winter.car.z)&&ice>100,kind+' stays on the pond');
  // Brakes on ice need far more room than on a snowy street.
  const stop=type=>{put(winter,kind,...POND,0,8);let s=0;for(let i=0;i<4000&&winter.car.speed>.1;i++){winter.drive(.01,{...idle,back:true},type);s+=winter.car.speed*.01;winter.car.x=POND[0];winter.car.z=POND[1]}return s};
  const ground=[stop(0),stop(winter.ICE)];
  assert.ok(ground[1]>ground[0]*1.4,kind+' '+ground);
  t.diagnostic(`${kind} 29-0 km/h: snowy street ${ground[0].toFixed(1)} m, ice ${ground[1].toFixed(1)} m`);
 }
});
