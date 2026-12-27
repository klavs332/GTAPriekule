// The sign for a new lamp: once for one event, and never for what is already known.
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
const out=await build({stdin:{resolveDir:fileURLToPath(new URL('../src/',import.meta.url)),contents:"export * from './chime.js';export * from './condition.js';"},
 bundle:true,write:false,format:'esm',platform:'node',loader:{'.bin':'binary','.hdr':'binary','.jpg':'dataurl'}});
const {chiming,warner,lamps,strike,whole}=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].contents).toString('base64'));
/** Rings between `from` and `to` ms at 60 paints a second; `at` gives the lamps of that moment. */
const listen=(w,from,to,at,kind='bmw')=>{const rang=[];for(let t=from;t<to;t+=16)if(w(kind,at(t),t))rang.push(t);return rang};
const on=(...ids)=>ids.map(id=>({id,bad:id===id.toUpperCase()})),none=()=>[];

test('A crash that breaks many things rings once, shortly after',()=>{
 const w=warner(),c={...whole(),motors:89,dzese:61,ella:61,piekare:80.5,riepas:[76,76,76,76]};assert.deepEqual(listen(w,0,1000,()=>lamps(c)),[]);
 strike(c,{x:.7,z:-2,nx:0,nz:1,speed:24});assert.ok(lamps(c).length>=3);
 const rang=listen(w,1000,1200,()=>lamps(c));strike(c,{x:.7,z:0,nx:-1,nz:0,speed:20}); // and into the next tree
 rang.push(...listen(w,1200,60000,()=>lamps(c)));assert.equal(rang.length,1);assert.ok(rang[0]>=1400&&rang[0]<1450);
});
test('A tumble of blows over two seconds is one event as well',()=>{
 const w=warner();listen(w,0,100,none);
 assert.equal(listen(w,100,9000,t=>on(...['motors','ella','riepas','piekare'].slice(0,1+Math.floor((t-100)/600)))).length,1);
});
test('Each later fault rings, and one that turns red rings again',()=>{
 const w=warner();listen(w,0,100,none);
 assert.equal(listen(w,100,5000,()=>on('degviela')).length,1);
 assert.equal(listen(w,5000,10000,()=>on('degviela','temp')).length,1);
 assert.equal(listen(w,10000,15000,()=>[{id:'degviela',bad:true},{id:'temp',bad:false}]).length,1);
 assert.equal(listen(w,15000,20000,()=>on('temp')).length,0,'one that goes out is no news');
});
test('A lamp on the brink rings once, one that comes back much later rings again',()=>{
 const w=warner();listen(w,0,100,none);
 assert.equal(listen(w,100,30000,t=>t%1000<500?on('temp'):[]).length,1);
 listen(w,30000,60000,none);assert.equal(listen(w,60000,65000,()=>on('temp')).length,1);
});
test('Getting into a car with old faults is silent, new ones in it ring',()=>{
 const w=warner();assert.equal(listen(w,0,5000,()=>on('motors','riepas')).length,0,'from the first moment of the game');
 assert.equal(listen(w,5000,9000,()=>on('ella'),'golf').length,0);assert.equal(listen(w,9000,14000,()=>on('ella','bremzes'),'golf').length,1);
});
test('The chime is short, starts and ends without a click and is never over the top',()=>{
 for(const rate of [24000,48000]){
  const d=chiming(rate),top=d.reduce((m,x)=>Math.max(m,Math.abs(x)),0);
  assert.ok(d.length/rate<2.1&&top>.99&&top<=1.0001);assert.ok(Math.abs(d[0])<.001&&Math.abs(d.at(-1))<.001);
 }
});
