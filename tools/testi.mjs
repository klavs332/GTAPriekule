// Visi Node testi, vairāki reizē. node tools/testi.mjs           visi
//                                 node tools/testi.mjs wheel     tikai tie, kuru nosaukumā ir šis vārds
//                                 node tools/testi.mjs --dala=2/4  otrā daļa no četrām, mākonī katra savā mašīnā
import os from 'node:os';
import path from 'node:path';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),args=process.argv.slice(2),only=args.filter(a=>!a.startsWith('--'));
// Garākie pirmie, lai beigās viens nav jāgaida.
const all=['test','test:sacikstes','izlaid_test','town_test','getz_test','police_test','guide_test','marta_test','crash_test','gamepad_test','career_sound_test','nearby_test','peers_test','far_car_test','plain_car_test','life_test','ligo_boss_test','career_test','stasts_test','film_test','place_test','race_spots_test','together_test','group_contact_test','leader_test','saves_test','account_test','ghost_test','wheel_test','touch_steer_test','quality_test','perf_log_test','hitch_count_test','view_test','device_test','net_test','ultra_test','news_test','stream_test','start_test','makonis_test','apraksts_test','ice_test','kupenas_test','jump_test','sound_check','tyre_smoke_test','segums_test','marks_test','wind_test','fps_test','rain_test','olas_test','backfire_test','tour_test','keys_test','music_test','tornitis_test','caps_test','field_test','condition_test','chime_test','shader_work_test','hangar_test','first_draws_test','cover_test','paging_test','trees_test','ground_painter_test','ground_steps_test','move_test'];
// Telefona robežām vajag pārlūku, tāpēc tās pārbauda mākonis vai kas tās prasa pēc vārda.
if(process.env.GITHUB_ACTIONS||only.some(o=>'telefona_budzets'.includes(o)))all.unshift('telefona_budzets');
// Lēnāko testu sekundes mākonī. Tikai lai daļas būtu līdzīgas: katrs tests vienmēr ir tieši vienā daļā.
const slow={telefona_budzets:75,ultra_test:47,test:45,'test:sacikstes':45,sound_check:35,police_test:34,town_test:24,olas_test:19,career_test:18,career_sound_test:16,segums_test:15,rain_test:14,wheel_test:12,life_test:11,ligo_boss_test:9,ice_test:9,izlaid_test:6,getz_test:6,ground_steps_test:8};
// test.mjs viens pats bija garāks par visu pārējo, tāpēc tas iet divās daļās: šie testi un visi, kas nav šie. Arī pārdēvēts tests vienmēr ir vienā no tām.
const RACES='^(Every opponent finishes|One kilometre of active|In a drag|Radars:|Knock-out:|Līgo |Changing up in the green|Revs at the lights|Race rules)';
const command=name=>name==='test'?['--test-skip-pattern='+RACES,'tools/test.mjs']:name==='test:sacikstes'?['--test-name-pattern='+RACES,'tools/test.mjs']:['tools/'+name+'.mjs'];
const cost=t=>slow[t]||3;
function split(tests,count){
  const parts=Array.from({length:count},()=>({sum:0,tests:[]}));
  for(const t of [...tests].sort((a,b)=>cost(b)-cost(a))){const p=parts.reduce((a,b)=>b.sum<a.sum?b:a);p.sum+=cost(t);p.tests.push(t)}
  return parts.map(p=>p.tests);
}
let list=all.filter(t=>!only.length||only.some(o=>t.includes(o)));
const flag=args.find(a=>a.startsWith('--'));
if(flag){
  const [,part,count]=/^--dala=([1-9]\d?)\/([1-9]\d?)$/.exec(flag)||[];
  if(!part||+part>+count){console.error('Lietošana: node tools/testi.mjs --dala=2/4');process.exit(1)}
  list=split(list,+count)[part-1];
}
if(!list.length){console.error('Tādu testu nav. Ir: '+all.join(', '));process.exit(1)}
let bad=0;const began=Date.now(),secs=t=>((Date.now()-t)/1000).toFixed(0)+' s';
const run=name=>new Promise(done=>{
  const t=Date.now(),child=spawn(process.execPath,command(name),{cwd:root});let out='';
  child.stdout.on('data',d=>out+=d);child.stderr.on('data',d=>out+=d);
  child.on('error',e=>out+=e);
  child.on('close',code=>{if(code)bad++;console.log((code?'KRĪT   ':'iziet  ')+name+'  '+secs(t));if(code)console.log(out);done()});
});
const work=async()=>{while(list.length)await run(list.shift())};
await Promise.all(Array.from({length:Math.max(1,Math.min(4,os.availableParallelism()-(process.env.CI?0:1)))},work));
console.log((bad?bad+' krīt':'Viss iziet')+', '+secs(began));
process.exit(bad?1:0);
