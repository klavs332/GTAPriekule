// Visi Node testi, vairāki reizē. node tools/testi.mjs           visi
//                                 node tools/testi.mjs wheel     tikai tie, kuru nosaukumā ir šis vārds
//                                 node tools/testi.mjs --dala=2/4  otrā daļa no četrām, mākonī katra savā mašīnā
import os from 'node:os';
import path from 'node:path';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),args=process.argv.slice(2),only=args.filter(a=>!a.startsWith('--'));
// Garākie pirmie, lai beigās viens nav jāgaida.
const all=['test','test:sacikstes','test:smagie','izlaid_test','town_test','getz_test','police_test','guide_test','marta_test','crash_test','gamepad_test','pads_test','career_sound_test','turbo_balance','nearby_test','peers_test','far_car_test','plain_car_test','life_test','ligo_boss_test','career_test','stasts_test','film_test','place_test','race_spots_test','together_test','race_board_test','group_contact_test','leader_test','saves_test','track_leaders_test','account_test','ghost_test','wheel_test','touch_steer_test','quality_test','perf_log_test','step_test','hitch_count_test','hud_text_test','view_test','device_test','graphics_parts_test','net_test','ultra_test','ultra_test:ziema','ultra_test:decembris','ultra_test:lietus','news_test','stream_test','start_test','makonis_test','apraksts_test','ice_test','kupenas_test','jump_test','sound_check','burnout_test','tyre_smoke_test','segums_test','marks_test','wind_test','fps_test','rain_test','climate_test','olas_test','backfire_test','tour_test','keys_test','ride_show_test','music_test','tornitis_test','caps_test','field_test','condition_test','chime_test','shader_work_test','hangar_test','first_draws_test','late_shaders_test','yard_e46_test','cover_test','paging_test','trees_test','seldom_test','ground_painter_test','ground_steps_test','ground_home_test','move_test','fizika_test','idrive_test'];
// Telefona robežām vajag pārlūku, tāpēc tās pārbauda mākonis vai kas tās prasa pēc vārda.
if(process.env.GITHUB_ACTIONS||only.some(o=>'telefona_budzets'.includes(o)))all.unshift('telefona_budzets');
// Lēnāko testu sekundes mākonī. Tikai lai daļas būtu līdzīgas: katrs tests vienmēr ir tieši vienā daļā.
const slow={ground_home_test:12,telefona_budzets:89,'test:sacikstes':90,test:85,sound_check:75,turbo_balance:30,'test:smagie':65,police_test:55,career_test:45,peers_test:38,olas_test:40,ultra_test:35,'ultra_test:ziema':35,'ultra_test:decembris':35,'ultra_test:lietus':35,rain_test:33,career_sound_test:33,life_test:27,town_test:25,segums_test:26,ligo_boss_test:22,wheel_test:20,leader_test:18,guide_test:15,ground_steps_test:14,far_car_test:15,condition_test:16,plain_car_test:13,place_test:13,field_test:15,ice_test:12,account_test:12,backfire_test:9,kupenas_test:8,hangar_test:7,getz_test:6};
// test.mjs viens pats bija garāks par visu pārējo, tāpēc tas iet trīs daļās: sacīkstes, smagākie un visi, kas nav šie. Arī pārdēvēts tests vienmēr ir vienā no tām.
const RACES='^(Every opponent finishes|One kilometre of active|In a drag|Radars:|Knock-out:|Līgo |Changing up in the green|Revs at the lights|Race rules)';
// Ultra pilsētu būvē četros gadalaikos, un katrs ir savs tests. "ultra_test" ir vasara un viss, kas nav pārējie trīs.
const ULTRA={ziema:'in winter$',decembris:'in December$',lietus:'in summer rain'};
const HEAVY='^(Registry joins|The school has three|Every kit of the paint shop|Golf and BMW reach|Turning tightly at walking)';
const command=name=>name==='test'?['--test-skip-pattern='+RACES+'|'+HEAVY,'tools/test.mjs']:name==='test:smagie'?['--test-name-pattern='+HEAVY,'tools/test.mjs']:name==='test:sacikstes'?['--test-name-pattern='+RACES,'tools/test.mjs']
  :name==='ultra_test'?['--test-skip-pattern='+Object.values(ULTRA).join('|'),'tools/ultra_test.mjs']:name.startsWith('ultra_test:')?['--test-name-pattern='+ULTRA[name.slice(11)],'tools/ultra_test.mjs']:name==='sound_check'?['tools/sound_check.mjs','quick']:['tools/'+name+'.mjs']; // quick: visas pārbaudes, tikai bez .wav failiem
const cost=t=>slow[t]||3;
// Pēdējās daļas mašīna mākonī pēc tam palaiž arī servera testu, tāpēc tai tiek mazāk.
function split(tests,count){
  const parts=Array.from({length:count},(_,i)=>({sum:i===count-1?60:0,tests:[]}));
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
// Mākonī parāda arī garākos gabalus failā, lai redzētu, ko dalīt tālāk.
const long=out=>{for(const [,n,ms] of out.matchAll(/^✔ (.*) \((\d+)[\d.]*ms\)/gm))if(ms>=5000)console.log('         '+(ms/1000).toFixed(0)+' s  '+n)};
// Kļūdā mēdz būt visa spēle vienā rindā (data: adrese). No vairākiem megabaitiem mākoņa žurnāls iestrēgst, un sarkana testa vietā ir 20 minūtes gaidīšanas.
const short=out=>out.replace(/^(.{2000}).+$/gm,'$1 …');
const run=name=>new Promise(done=>{
  const t=Date.now(),child=spawn(process.execPath,['--import','./tools/fast_load.mjs',...command(name)],{cwd:root});let out='';
  child.stdout.on('data',d=>out+=d);child.stderr.on('data',d=>out+=d);
  child.on('error',e=>out+=e);
  child.on('close',code=>{if(code)bad++;console.log((code?'KRĪT   ':'iziet  ')+name+'  '+secs(t));if(code)console.log(short(out));else if(process.env.GITHUB_ACTIONS)long(out);done()});
});
const work=async()=>{while(list.length)await run(list.shift())};
await Promise.all(Array.from({length:Math.max(1,Math.min(4,os.availableParallelism()-(process.env.CI?0:1)))},work));
console.log((bad?bad+' krīt':'Viss iziet')+', '+secs(began));
process.exit(bad?1:0);
