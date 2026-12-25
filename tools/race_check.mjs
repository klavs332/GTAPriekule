// Drives every race without a screen, a computer driver in the player's seat.
//   node tools/race_check.mjs                all races, both cars, four tunes, summer and winter
//   node tools/race_check.mjs arvids t5      with this car of the player's
//   node tools/race_check.mjs klavs summer   only some of it; SEEDS=5 repeats each race
// "vidējs" is an average player (pace .70, .09 misjudged), "labs" a good one (.86, .03).
//   node tools/race_check.mjs times          everyone alone on the road: quick, for balancing
// Cells: seconds ahead of the best opponent, negative when beaten, for average / good.
import {build} from 'esbuild';
const out=await build({stdin:{resolveDir:'src',contents:"export * from './town.js';export * from './rivals.js';export * from './drag.js';export {routes,ligoRoute} from './routes.js';export {tuned,peak,tyres} from './tuning.js';export {restoreObjects,takeHits,advanceImpacts} from './impacts.js'"},bundle:true,write:false,format:'esm',loader:{'.bin':'binary','.hdr':'binary','.jpg':'dataurl'}});
const T=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].contents).toString('base64'));
export const tools=T;
export const players={average:{pace:.70,slip:.09},good:{pace:.86,slip:.03}};
/** `scale` multiplies the engine, `tune` are parts from the workshops. */
export function run(id,kind,scale,who,snow,seed,tune=null){
 const base=tune&&T.specs[kind]?T.tuned(T.specs[kind],tune):T.specs[kind],spec=base&&{...base,engine:{...base.engine,torque:base.engine.torque.map(([n,t])=>[n,t*scale]),clutch:base.engine.clutch*scale}};
 T.restoreObjects();
 const r=T.race({id,snow,against:kind,seed}),car={...T.car,...r.grid,speed:0,slip:0,turn:0,steer:0,kind,spec:spec||T.bases.classic,phys:null};
 let n=seed;const random=()=>(n=(n*16807)%2147483647)/2147483647;random();
 const me=T.pilot(car,r.route,players[who],{snow,random,at:r.route.first}),log=[];car.spec=spec;
 let hits=0,top=0,t=0;
 while(r.state!=='done'&&t<900){
  t+=.01;const input=me.step(.01,1,r.cars.map(c=>c.car),r.state!=='countdown'&&r.time>.25);
  if(r.state!=='countdown')T.drive(.01,input,undefined,snow,car);
  if(r.step(.01,car)>1)hits++;top=Math.max(top,car.speed);T.advanceImpacts(.01);T.takeHits();
 }
 const best=Math.min(...r.result.order.filter(o=>!o.me).map(o=>o.time??999));
 return {time:r.result.time,best,margin:r.result.time===null?-99:best-r.result.time,won:r.result.won,hits,top:top*3.6};
}
/** Seconds one driver needs alone, with `flat` never off the throttle, with `sharp` starting and changing up in the green as in a drag. `spec` as in the race. */
export function lap(route,kind,spec,driver,snow,seed,flat=false,sharp=false){
 T.restoreObjects();
 const start=route.grid(1)[0],car={...T.car,...start,speed:0,slip:0,turn:0,steer:0,kind,spec:spec||T.bases.classic,phys:null};
 let n=seed*7919+1,t=0;const random=()=>(n=(n*16807)%2147483647)/2147483647;random();
 const me=T.pilot(car,route,driver,{snow,random,at:route.first}),lever=sharp&&spec?T.gears(car,0,()=>.5):null;
 car.spec=spec; // the red coupe has none of its own, only its driver needs one
 if(lever)for(let i=0;i<200;i++)T.drive(.01,lever.hold(true),0,snow,car);
 for(;me.index<route.last&&t<400;t+=.01){const input=me.step(.01,1,[],true);if(flat)Object.assign(input,{forward:true,back:false});if(lever)Object.assign(input,lever.step(.01));T.drive(.01,input,undefined,snow,car)}
 T.takeHits();return t;
}
if(process.argv.includes('times')&&process.argv[1].endsWith('race_check.mjs')){
 const args=process.argv.slice(2),seeds=Number(process.env.SEEDS||3),mean=f=>{let s=0;for(let i=1;i<=seeds;i++)s+=f(i);return s/seeds};
 for(const {id,drag} of T.races)for(const snow of [false,true])for(const kind of ['bmw','golf']){
  if(args.includes(snow?'summer':'winter')||args.some(a=>T.routes[a])&&!args.includes(id))continue;
  const route=T.routes[id],base=T.specs[kind],cells=args.includes('rivals')?'':['average','good'].map(w=>w+' '+[1,1.12,1.2,1.27].map(k=>mean(i=>lap(route,kind,{...base,engine:{...base.engine,torque:base.engine.torque.map(([n,t])=>[n,t*k]),clutch:base.engine.clutch*k}},players[w],snow,i)).toFixed(1)).join(' ')).join(' | ');
  console.log(id.padEnd(8),snow?'winter':'summer',kind.padEnd(4),cells,'|',T.rivals(id).map(b=>b.id+' '+mean(i=>drag?lap(route,b.kind,T.dragSpec(b.id,kind,snow),T.SPRINT,snow,i,false,true):lap(route,b.kind,T.rivalSpec(b.id,kind,snow),T.driverOf(b,kind,snow),snow,i)).toFixed(1)).join(', '));
 }
 process.exit();
}
if(process.argv[1].endsWith('race_check.mjs')){
 const only=process.argv.slice(2),cars=Object.keys({...T.specs,classic:1}).filter(k=>only.includes(k)),seeds=Number(process.env.SEEDS||3),tunes=[1,1.12,1.2,1.27],mean=a=>a.reduce((x,y)=>x+y,0)/a.length;
 const ids=T.races.map(r=>r.id).filter(i=>!only.some(o=>T.routes[o])||only.includes(i));
 for(const snow of [false,true]){
  if(only.includes(snow?'summer':'winter'))continue;
  const rows={};
  for(const id of ids)for(const kind of cars.length?cars:['bmw','golf']){
   const row=rows[id+' '+kind]={};
   for(const k of tunes){
    const [a,g]=['average','good'].map(w=>Array.from({length:seeds},(_,s)=>run(id,kind,k,w,snow,s*77+5)));
    if(k===1)row.time=mean(g.map(r=>r.time??999)).toFixed(0)+' s, '+mean(g.map(r=>r.top)).toFixed(0)+' km/h';
    row['+'+Math.round(k*100-100)+'%']=[a,g].map(l=>mean(l.map(r=>r.margin)).toFixed(1)+' ('+l.filter(r=>r.won).length+')').join(' / ');
   }
  }
  console.log(snow?'winter':'summer','- mean margin in s and wins of '+seeds+', average / good driver');console.table(rows);
 }
}
