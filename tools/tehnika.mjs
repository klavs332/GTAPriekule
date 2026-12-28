// Finds how the opponents handle their cars, the figures of src/rival-skill.js, by driving whole routes without a screen. For after a change of the physics.
//   node tools/tehnika.mjs                      all six tables against the ones in the file: how quick and how long off the road, half a minute each
//   node tools/tehnika.mjs snow.all 300         looks for 300 seconds for better figures for four driven wheels on snow and prints them
//   ROUTES=gatis,lauku CARS=e36,tt node ...     on other routes, in other cars. Check with some it has not been trained on
//   PACE=.8                                     another driver than the best one
// A change is kept when the time is shorter, and every second off the road costs OFF per cent of it. The figures go into the file by hand.
import os from 'node:os';
import {Worker,isMainThread,workerData,parentPort} from 'node:worker_threads';
import {build} from 'esbuild';
const OFF=1.6,BLOW=.6,FREE=.2,KIND={front:'golf,civic,passat,golf3,b6,xc60',rear:'bmw,m4,e39,zigulis,cls500,c5',all:'s4,g63,tt,a4,gc8,audi80'};
const list=(name,or)=>(process.env[name]||or).split(',');
const big={hibrids:true,lielsprauslas:true,stage2:41,amortizatori:true},blown={kompresors:true,lielsprauslas:true,stage2:39,amortizatori:true}; // the second one for the V8s
if(isMainThread){
 const [which,secs=0]=process.argv.slice(2),out=await build({stdin:{resolveDir:'src',contents:"export * from './town.js';export * from './rivals.js';export {SKILL} from './rival-skill.js';export {routes} from './routes.js';export {tuned,fits} from './tuning.js';export {restoreObjects,takeHits} from './impacts.js'"},bundle:true,write:false,format:'esm',logLevel:'error',loader:{'.bin':'binary','.hdr':'binary','.jpg':'dataurl'}});
 const crew=Array.from({length:os.availableParallelism()},()=>new Worker(new URL(import.meta.url),{workerData:out.outputFiles[0].contents}));
 const ask=(w,m)=>new Promise(ok=>{w.once('message',ok);w.postMessage(m)}),mean=l=>l.reduce((a,b)=>a+b,0)/l.length;
 for(const table of which?[which]:['dry','snow'].flatMap(s=>Object.keys(KIND).map(k=>s+'.'+k))){
  const [season,wheels]=table.split('.'),cases=list('ROUTES','ralfs,garnizons,kiwi,anda,uguns,nakts2,parka').flatMap((id,i)=>list('CARS',KIND[wheels]).map((kind,j)=>({id,kind,strong:!((i+j)%2),season,wheels})));
  const run=async skill=>{const got=[];let next=0;await Promise.all(crew.map(async w=>{while(next<cases.length){const i=next++;got[i]=await ask(w,{...cases[i],skill})}}));return got};
  const first=await run(null),score=l=>mean(l.map((o,i)=>o.t/first[i].t*100+OFF*Math.max(0,o.off-FREE)+BLOW*o.blows));
  const say=l=>`${score(l).toFixed(2)}: time ${mean(l.map((o,i)=>o.t/first[i].t*100)).toFixed(2)} %, off the road ${mean(l.map(o=>o.off)).toFixed(2)} s`;
  console.log(table,say(first),mean(first.map(o=>o.t)).toFixed(1)+' s');if(!+secs)continue;
  let best=score(first),skill=await ask(crew[0],{table});const flat=Object.entries(skill).flatMap(([k,v])=>Array.isArray(v)?v.map((_,i)=>[k,i]):[[k]]),end=Date.now()+secs*1000;
  while(Date.now()<end){
   const other=structuredClone(skill),turned=v=>+(v*(.7+Math.random()*.6)).toFixed(4),what=[];
   for(let n=1+(Math.random()<.5)+(Math.random()<.3);n--;){const [k,i]=flat[Math.floor(Math.random()*flat.length)];if(i==null)other[k]=turned(other[k]);else other[k][i]=turned(other[k][i]);what.push(k)}
   other.used=Math.min(.99,other.used);const got=await run(other),s=score(got);if(s<best-.01){best=s;skill=other;console.log(say(got),what.join(' '))}
  }
  console.log(JSON.stringify(skill).replace(/"/g,''));
 }
 process.exit();
}
const T=await import('data:text/javascript;base64,'+Buffer.from(workerData).toString('base64')),kept=structuredClone(T.SKILL);
parentPort.on('message',({table,id,kind,strong,season,wheels,skill})=>{
 if(table){const [s,w]=table.split('.');return parentPort.postMessage(kept[s][w])}
 Object.assign(T.SKILL[season][wheels],structuredClone(skill||kept[season][wheels]));T.restoreObjects();
 const snow=season==='snow',route=T.routes[id],line=T.racingLine(route),spec=T.tuned(T.specs[kind],{...strong&&(T.fits(kind,'kompresors')?blown:big),...snow&&strong&&{radzes:true}});
 const car={...T.car,...route.grid(1)[0],speed:0,slip:0,turn:0,steer:0,kind,spec,phys:null};let n=8,t=0,off=0,blows=0;const random=()=>(n=n*16807%2147483647)/2147483647;
 const him=T.pilot(car,route,{pace:Number(process.env.PACE||.95),slip:.03,bold:.5},{snow,random,at:route.first});
 for(;him.index<route.last&&t<400;t+=.01){
  if(T.drive(.01,him.step(.01,1,[],true),undefined,snow,car)>1)blows++;
  const i=him.index,at=(car.x-line.x[i])*line.cx[i]+(car.z-line.z[i])*line.cz[i]+line.off[i];if(Math.max(line.low[i]-at,at-line.high[i])>.8)off+=.01;
 }
 T.takeHits();parentPort.postMessage({t,off,blows});
});
