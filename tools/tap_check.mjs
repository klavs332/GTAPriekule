// Tapping the throttle in a slide: how long the driven wheels spin on after the foot comes off, and how
// much of the next four seconds the car stays sideways. Tapped in three rhythms, dry asphalt and snow.
//   node tools/tap_check.mjs [car ...]
import {world,cars} from './drive_check.mjs';
const steer=c=>{const s=-c.slip*57.3;return s<20?'d':s>34?'a':''},rhythms=[[.25,.25],[.4,.2],[.15,.15]];
function tap(kind,snow){
 const spin=c=>c.phys.wr*cars[kind].wheel.radius-c.speed*Math.cos(c.slip);
 const slide=()=>{const w=world(kind,{snow});w.run('w',c=>c.speed*3.6>=50);w.run('wdh',.35);return w.run(c=>'w'+steer(c),1.5)};
 // One lift: until half of the wheelspin is gone, until all of it is, and until the car is straight.
 const w=slide(),from=spin(w.c);let half,gone,straight;
 w.run(steer,3,(c,t)=>{const k=spin(c);if(k<from/2)half??=t;if(k<.2)gone??=t;if(Math.abs(c.slip)<.1)straight??=t});
 const held=gas=>{let n=0,all=0;slide().run((c,t)=>(gas(t)?'w':'')+steer(c),4,c=>{all++;if(Math.abs(c.slip)>.16)n++});return n/all*100};
 const taps=rhythms.map(([on,off])=>held(t=>t%(on+off)<on));
 return {'spin m/s':+from.toFixed(1),'half s':+half?.toFixed(2),'gone s':+gone?.toFixed(2),'straight s':+straight?.toFixed(2),
  'sideways tapping %':Math.round(taps.reduce((a,b)=>a+b)/taps.length),'flat out %':Math.round(held(()=>true))};
}
const list=process.argv.slice(2);
for(const snow of [false,true]){
 console.log(snow?'snow':'dry asphalt');
 console.table(Object.fromEntries(Object.keys(cars).filter(k=>(cars[k].drive==='rear'||cars[k].coupling)&&(!list.length||list.includes(k))).map(k=>[k,tap(k,snow)])));
}
