// Drifting on a part of the throttle, as with a trigger or a real pedal: can a slide be started, and can it be held.
// The share is how far the trigger is pressed. Stock and tuned, dry asphalt and snow.
//   node tools/half_check.mjs [car ...]
import {build} from 'esbuild';
const out=await build({stdin:{resolveDir:'src',contents:"export {move} from './dynamics.js';export {specs} from './specs.js';export {tuned,stock} from './tuning.js';export {pedals} from './gamepad.js'"},bundle:true,write:false,format:'esm',platform:'node',loader:{'.bin':'binary'}});
export const {move,specs:cars,tuned,stock,pedals}=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].contents).toString('base64'));
const dt=1/120,deg=57.3;
/** One car on a level field. `run(press, turn, seconds, each)`; press and turn are numbers or functions of the car. */
export function field(spec,snow=false,type=0){
 const c={x:0,z:0,dir:0,speed:0,slip:0,steer:0,turn:0,spin:0,km:0};
 return {c,run(gas,turn,until,each,hand=false){
  for(let t=0;typeof until==='number'?t<until:!until(c)&&t<40;t+=dt){
   const g=typeof gas==='function'?gas(c,t):gas,s=typeof turn==='function'?turn(c):turn;
   move(c,dt,{...pedals(g,0,c.speed,false),left:s<0?-s:0,right:s>0?s:0,hand},type,0,spec,snow);each?.(c,t);
  }
  return this}};
}
const angle=c=>-c.slip*deg,keys=c=>angle(c)<20?1:angle(c)>34?-1:0;
export const chip=spec=>tuned(spec,{...stock(),turbo:true,sprauslas:true,ecu:15,izputejs:true});
/** The largest angle in 3 s of steering in at `kmh`, having cruised there on the same throttle. */
export function starts(spec,gas,snow,kmh){let most=0;field(spec,snow).run(1,0,c=>c.speed*3.6>=kmh-4).run(gas,0,1).run(gas,1,3,c=>most=Math.max(most,angle(c)));return most}
/** Thrown out by the handbrake: per cent of the next 6 s spent sideways, the mean angle, and the speed at the end. */
export function holds(spec,gas,snow,kmh=55){
 let n=0,all=0,sum=0,gear=0,rpm=0;const f=field(spec,snow).run(1,0,c=>c.speed*3.6>=kmh).run(1,1,.35,null,true).run(1,keys,1);
 f.run(gas,keys,6,c=>{all++;sum+=angle(c);rpm+=c.engine.rpm;gear=c.engine.gear+1;if(angle(c)>9.2)n++});
 return {part:n/all*100,mean:sum/all,rpm:rpm/all,gear,kmh:f.c.speed*3.6};
}
if(process.argv[1].endsWith('half_check.mjs')){
 const list=process.argv.slice(2),press=[.25,.4,.5,.6,.75,1];
 for(const snow of [false,true])for(const [name,make] of [['stock',s=>s],['tuned',chip]]){
  console.log((snow?'snow':'dry asphalt')+', '+name+': start at 30 and at 50 km/h °, held % / ° / rpm gear');
  console.table(Object.fromEntries(Object.keys(cars).filter(k=>(cars[k].drive==='rear'||cars[k].coupling)&&(!list.length||list.includes(k))).map(k=>[k,Object.fromEntries(press.map(g=>{
   const s=make(cars[k]),h=holds(s,g,snow);return [g*100+'%',`${starts(s,g,snow,30).toFixed(0)} ${starts(s,g,snow,50).toFixed(0)} | ${h.part.toFixed(0)}% ${h.mean.toFixed(0)}° ${(h.rpm/1000).toFixed(1)}k g${h.gear} ${h.kmh.toFixed(0)}`]}))])));
 }
}
