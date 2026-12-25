// Visi Node testi, vairāki reizē. node tools/testi.mjs           visi
//                                 node tools/testi.mjs wheel     tikai tie, kuru nosaukumā ir šis vārds
import os from 'node:os';
import path from 'node:path';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),only=process.argv.slice(2);
// Garākie pirmie, lai beigās viens nav jāgaida.
const all=['test','izlaid_test','town_test','getz_test','police_test','guide_test','crash_test','gamepad_test','career_sound_test','life_test','career_test','stasts_test','place_test','saves_test','ghost_test','wheel_test','quality_test','view_test','device_test','ultra_test','news_test','makonis_test','apraksts_test','ice_test','jump_test','sound_check','tyre_smoke_test','segums_test','marks_test','wind_test','fps_test','rain_test','olas_test','backfire_test','tour_test','keys_test'];
const list=all.filter(t=>!only.length||only.some(o=>t.includes(o)));
if(!list.length){console.error('Tādu testu nav. Ir: '+all.join(', '));process.exit(1)}
let bad=0;const began=Date.now(),secs=t=>((Date.now()-t)/1000).toFixed(0)+' s';
const run=name=>new Promise(done=>{
  const t=Date.now(),child=spawn(process.execPath,['tools/'+name+'.mjs'],{cwd:root});let out='';
  child.stdout.on('data',d=>out+=d);child.stderr.on('data',d=>out+=d);
  child.on('error',e=>out+=e);
  child.on('close',code=>{if(code)bad++;console.log((code?'KRĪT   ':'iziet  ')+name+'  '+secs(t));if(code)console.log(out);done()});
});
const work=async()=>{while(list.length)await run(list.shift())};
await Promise.all(Array.from({length:Math.max(1,Math.min(4,os.availableParallelism()-1))},work));
console.log((bad?bad+' krīt':'Viss iziet')+', '+secs(began));
process.exit(bad?1:0);
