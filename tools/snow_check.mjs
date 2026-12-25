// Golf 4 on snow with the real driving code: front drive, 4Motion, and 4Motion with every power part.
//   node tools/snow_check.mjs          one line of figures for each manoeuvre
//   node tools/snow_check.mjs trace    also speed, angle, steering and clutch every half second
import {build} from 'esbuild';
const out=await build({stdin:{resolveDir:'src',contents:"export {move} from './dynamics.js';export {golf} from './spec-golf.js';export {tuned,stock} from './tuning.js'"},bundle:true,write:false,format:'esm',loader:{'.bin':'binary'}});
const {move,golf,tuned,stock}=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].contents).toString('base64'));
const DT=.01,DEG=180/Math.PI,trace=process.argv[2]==='trace';
const keys=k=>({forward:k.includes('w'),back:k.includes('s'),left:k.includes('a'),right:k.includes('d'),hand:k.includes('h')});
const four=tuned(golf,{...stock(),pilnpiedzina:true});
const tunes={
 'front drive':tuned(golf,stock()),
 '4Motion':four,
 '4Motion tuned':tuned(golf,{turbo:true,sprauslas:true,ecu:15,pilnpiedzina:true}),
 '4Motion as in 1.28':{...four,coupling:{...four.coupling,snow:{...four.coupling.snow,deep:2,lead:0,castor:golf.steering.castor,save:0,feel:0,slide:4}}},
 '4Motion as in 1.23':{...four,coupling:{...four.coupling,snow:undefined}}
};
/** A car already rolling at `start` km/h, then `script(car,t)` gives the keys. */
function drive(spec,script,{start=0,seconds=5,type=0,until,each}={}){
 const c={dir:0,speed:0,slip:0,steer:0,turn:0,spin:0};
 for(let n=0;n<60/DT&&c.speed*3.6<start;n++)move(c,DT,keys('w'),type,0,spec,true);
 let t=0,s=0,slip=0,spin=0;
 while(t<seconds){
  const k=script(c,t);
  c.dir+=move(c,DT,keys(k),type,0,spec,true);t+=DT;s+=Math.abs(c.speed)*DT;
  slip=Math.max(slip,Math.abs(c.slip)*DEG);spin=Math.max(spin,c.spin*3.6);
  each?.(c,t,k);
  if(until?.(c))break;
 }
 return {t,s,slip,spin,dir:c.dir*DEG,kmh:c.speed*3.6,end:Math.abs(c.slip)*DEG};
}
/** Someone holding a right-hand slide with the arrow keys. */
const holding=c=>{const s=-c.slip*DEG;return 'w'+(s<14?'d':s>26?'a':'')};
for(const [name,spec] of Object.entries(tunes)){
 console.log('\n'+name);
 const show=(what,script,o)=>{
  const log=[];let n=0;
  const r=drive(spec,script,{...o,each(c,t,k){
   if(trace&&n++%50===0)log.push(`${t.toFixed(1)} ${k} ${(c.speed*3.6).toFixed(0)} km/h ${(c.slip*DEG).toFixed(0)}° steer ${(c.steer*DEG).toFixed(0)}° clutch ${(c.phys.joined||0).toFixed(2)} spin ${c.spin.toFixed(1)}/${(c.spinRear||0).toFixed(1)}`);
  }});
  console.log(`  ${what}: ${r.t.toFixed(2)} s, ${r.s.toFixed(0)} m, ${r.kmh.toFixed(0)} km/h, turned ${r.dir.toFixed(0)}°, slip max ${r.slip.toFixed(0)}° end ${r.end.toFixed(0)}°, wheelspin ${r.spin.toFixed(0)} km/h`);
  if(log.length)console.log('     '+log.join('\n     '));
 };
 const to50={seconds:60,until:c=>c.speed*3.6>=50};
 show('0-50',()=>'w',to50);
 show('0-50 gravel road',()=>'w',{...to50,type:1});
 show('0-50 deep snow',()=>'w',{...to50,type:2});
 for(const start of [30,50,70,110])show('bend on the throttle '+start,()=>'wd',{start});
 show('two seconds of bend, then straight on 50',(c,t)=>t<2?'wd':'w',{start:50});
 show('lift-off 60',(c,t)=>t<1.2?'wd':'d',{start:60,seconds:4});
 show('held slide 45',holding,{start:45,seconds:8});
 show('handbrake, then held slide 45',(c,t)=>t<.6?'dh':holding(c),{start:45,seconds:8});
 show('straight 90, tap',(c,t)=>t<.25?'wd':'w',{start:90,seconds:4});
 show('brakes 50-0',()=>'s',{start:50,seconds:20,until:c=>c.speed<.1});
}
