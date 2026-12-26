// Balss ainai: ierunā repliku (ElevenLabs) vai ņem gatavu ierakstu, un uzreiz iedod skaņu laikus lūpām.
//   node tools/balss.mjs saki --kas=tomass --fails=cits --teksts="A tu zini citu veidu?"     ieraksts src/film/voices/cits.mp3 un rinda ainai
//   node tools/balss.mjs saki ... --meginajumi=3        trīs varianti .work/balss, izvēlies un pārkopē (katrs maksā)
//   node tools/balss.mjs laiki --fails=alu --teksts="Alu tu nedabūsi."                      tikai laiki (Gata paša ieraksts)
//   node tools/balss.mjs troksnis --fails=durvis2 --teksts="old car door slams" --ilgi=1.2   troksnis
//   node tools/balss.mjs atlikums
// Atslēga: mākonī to pieliek pats tīkls, datorā mainīgais ELEVENLABS_API_KEY. Spēlē nekāda pieprasījuma nav, tikai gatavs MP3.
import fs from 'node:fs';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {options} from './film-lib.mjs';
/** Who speaks with what voice. Gatis speaks himself: his lines are recorded, then `laiki`. */
const CAST={tomass:'bIHbv24MWmeRgasZH58o',vija:'pFZP5JQG7iQjIQuC4Bku',marta:'OJnzRL2uKAiSCLcAg9fP'},MODEL='eleven_v4',API='https://api.elevenlabs.io/v1/';
// In the cloud requests go through a proxy, which node only uses when it is told so before it starts.
if(process.argv[1]?.endsWith('balss.mjs')&&process.env.HTTPS_PROXY&&!process.env.NODE_USE_ENV_PROXY)process.exit(spawnSync(process.execPath,process.argv.slice(1),{stdio:'inherit',env:{...process.env,NODE_USE_ENV_PROXY:'1',NODE_NO_WARNINGS:'1'}}).status??1);
const opt=options(),what=process.argv[2],text=String(opt.teksts||''),name=String(opt.fails||''),file=path.join('src/film/voices',name+'.mp3');
const ask=async(where,o={})=>{const r=await fetch(API+where,{...o,headers:{...o.headers,...process.env.ELEVENLABS_API_KEY&&{'xi-api-key':process.env.ELEVENLABS_API_KEY}}});if(!r.ok)throw Error('ElevenLabs '+r.status+': '+(await r.text()).slice(0,400));return r};
const post=(where,body)=>ask(where,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)});
const fail=s=>{console.error(s);process.exit(1)};
const need=()=>{if(!/^[a-z0-9_]+$/.test(name)||!text)fail('Vajag --fails=nosaukums (a-z, 0-9, _) un --teksts="..."')};

/** Letters with their times -> 'a.07 t.19 _.45 ...' for mouths() of voice.js. `from`, `to` in seconds. */
export function sounds(letters){
 const out=[];let end=null;
 for(const {c,from,to} of letters){
  const k=c.toLowerCase();if(!/[a-zāčēģīķļņšūž]/.test(k))continue;
  if(end!==null&&from-end>.07)out.push('_'+num(end)); // he takes a breath
  out.push(k+num(from));end=to;
 }
 if(end!==null)out.push('_'+num(end));return out.join(' ');
}
const num=t=>t.toFixed(2).replace(/^0/,'');
/** The sound itself: how long it is, and how loud a voice is in it (louder: the jaw goes further). */
function heard(at){
 const r=spawnSync('ffmpeg',['-loglevel','error','-i',at,'-f','f32le','-ac','1','-ar','16000','-'],{maxBuffer:1<<28});if(r.status)throw Error(String(r.stderr));
 const b=r.stdout,x=new Float32Array(b.buffer.slice(b.byteOffset,b.byteOffset+b.length)),parts=[];for(let i=0;i+320<=x.length;i+=320){let s=0;for(let k=0;k<320;k++)s+=x[i+k]**2;parts.push(Math.sqrt(s/320))}
 const loud=parts.filter(p=>p>.01).sort((a,b)=>a-b),mid=loud[Math.floor(loud.length*.7)]||0;let last=parts.length;while(last&&parts[last-1]<.008)last--;
 return {seconds:x.length/16000,end:last*.02,open:Math.max(.55,Math.min(1,.55+(mid-.05)*2.6))};
}
async function times(at){
 const form=new FormData();form.append('file',new Blob([fs.readFileSync(at)]),'a.mp3');form.append('text',text);
 const {characters}=await (await ask('forced-alignment',{method:'POST',body:form})).json();return characters.map(c=>({c:c.text,from:c.start,to:c.end}));
}
function tell(at,letters){
 const {seconds,end,open}=heard(at),line=sounds(letters);
 console.log(`${at}, ${seconds.toFixed(2)} s, balss beidzas ${end.toFixed(2)} s\nAinas failā:\nimport ${name} from './voices/${name}.mp3';\n {t:0,end:${end.toFixed(2)},who:'${opt.kas||'gatis'}',text:'${text.replace(/'/g,"\\'")}',clip:'${name}'},\n ${name}:[${open.toFixed(2).replace(/^0/,'')},'${line}'],`);
}
if(process.argv[1]?.endsWith('balss.mjs')){
 if(what==='atlikums'){const s=await (await ask('user/subscription')).json();console.log(`Atlikušas ${s.character_limit-s.character_count} zīmes no ${s.character_limit}, atjauno ${new Date(s.next_character_count_reset_unix*1000).toISOString().slice(0,10)}`)}
 else if(what==='laiki'){need();if(!fs.existsSync(file))fail('Nav '+file);tell(file,await times(file))}
 else if(what==='troksnis'){
  need();const r=await post('sound-generation?output_format=mp3_44100_64',{text,duration_seconds:Number(opt.ilgi)||null,prompt_influence:.5});save(file,Buffer.from(await r.arrayBuffer()));console.log(file+', '+heard(file).seconds.toFixed(2)+' s');
 }else if(what==='saki'){
  need();const voice=CAST[opt.kas]||opt.balss;if(!voice)fail('Kas runā? --kas='+Object.keys(CAST).join('|')+' vai --balss=<id>. Gatis runā pats: ieraksti un palaid “laiki”.');
  const tries=Math.max(1,Math.min(5,Number(opt.meginajumi)||1));
  for(let i=1;i<=tries;i++){
   const j=await (await post(`text-to-speech/${voice}/with-timestamps?output_format=mp3_44100_64`,{text,model_id:opt.modelis||MODEL,language_code:'lv',seed:i})).json(),a=j.alignment,at=tries>1?path.join('.work/balss',`${name}-${i}.mp3`):file;
   save(at,Buffer.from(j.audio_base64,'base64'));tell(at,a.characters.map((c,k)=>({c,from:a.character_start_times_seconds[k],to:a.character_end_times_seconds[k]})));
  }
 }else fail(fs.readFileSync(new URL(import.meta.url),'utf8').split('\nimport')[0]);
}
function save(at,bytes){if(fs.existsSync(at)&&!opt['pari']&&!at.startsWith('.work'))fail(at+' jau ir. Lai pārrakstītu: --pari');fs.mkdirSync(path.dirname(at),{recursive:true});fs.writeFileSync(at,bytes)}
