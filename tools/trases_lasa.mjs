// Izraksta trašu kodus no tā, ko zīmētājs (tools/trases.html) claude.ai lapā noglabājis krātuvē `zimejumi`.
//   node tools/trases_lasa.mjs <fails> [pārlūks]   fails: krātuves ieraksti, pa vienam JSON rindā vai sarakstā
// Ja zīmēts vairākos pārlūkos, ņem to, kurā mainīts pēdējais. Kodus raksta pats zīmētājs, tāpēc tie ir tādi paši kā "Kopēt trasi".
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {createRequire} from 'node:module';
const [,,file,want]=process.argv;if(!file)throw Error('Norādi failu ar krātuves ierakstiem');
const docs=[],take=v=>{if(Array.isArray(v))return v.forEach(take);if(!v||typeof v!=='object')return;if(typeof v.json==='string'&&v.device&&v.key)docs.push(v);else Object.values(v).forEach(take)};
const raw=fs.readFileSync(file,'utf8');try{take(JSON.parse(raw))}catch{for(const l of raw.split('\n'))try{take(JSON.parse(l))}catch{}}
if(!docs.length)throw Error('Failā nav neviena zīmējuma');
const last={};for(const d of docs)if(!(last[d.device]>d.at))last[d.device]=d.at;
const device=want||Object.keys(last).sort((a,b)=>last[a]<last[b]?1:-1)[0],mine=docs.filter(d=>d.device===device);
const state={v:4,store:{},drawn:{},older:{},lists:{}},when={};
for(const {key,json,at} of mine){const v=JSON.parse(json),i=key.indexOf(':');if(i<0)Object.assign(state,v);else{state[key.slice(0,i)][key.slice(i+1)]=v;when[key]=at}}
const page=fs.readFileSync(new URL('./trases.html',import.meta.url),'utf8'),end=page.lastIndexOf('}</script>'),dir=fs.mkdtempSync(path.join(os.tmpdir(),'trases-')),copy=path.join(dir,'trases.html');
fs.writeFileSync(copy,page.slice(0,end)+';window.__={drawn,store,lists,BOSSES,RACES,MODES,enter,raceOf,turnTo,text,listText};'+page.slice(end));
const {chromium}=createRequire(import.meta.url)('playwright'),browser=await chromium.launch();
try{
 const p=await browser.newPage({viewport:{width:1200,height:800}});p.on('pageerror',e=>console.log('Kļūda lapā: '+e.message));
 await p.addInitScript(s=>localStorage.setItem('trases',s),JSON.stringify(state));await p.goto('file://'+copy);await p.waitForTimeout(300);
 const out=await p.evaluate(()=>{
  const drawn=Object.keys(__.drawn),bosses=__.BOSSES.filter(b=>__.lists[b.id]&&(__.lists[b.id].off.length||__.lists[b.id].extra.length||__.lists[b.id].need)).map(b=>__.listText(b));
  const races=drawn.map(id=>{__.enter(__.raceOf(id));let t;try{t=__.text()}catch{t=__.raceOf(id).boss.name+' · '+(__.drawn[id].name||__.raceOf(id).n)+': iesākta, vēl nav pabeigta'}return ['drawn:'+id,t]});
  const modes=Object.keys(__.store).filter(m=>m!=='starti').map(m=>{__.turnTo(m);let t;try{t=__.text()}catch{t=__.MODES[m].name+': iesākta, vēl nav pabeigta'}return ['store:'+m,t]});return {bosses,races,modes}});
 const say=([k,t])=>console.log('\n--- '+(when[k]||'')+'\n'+t);
 console.log('Pārlūki: '+Object.entries(last).map(([d,at])=>d+(d===device?' (šis)':'')+' '+at).join(', '));
 console.log('\n=== Mainītie bosu saraksti: '+out.bosses.length);for(const b of out.bosses)console.log('\n'+b);
 console.log('\n=== Zīmējumi bosu sacīkstēs: '+out.races.length);out.races.forEach(say);
 console.log('\n=== Zīmējumi bez bosa: '+out.modes.length);out.modes.forEach(say);
}finally{await browser.close();fs.rmSync(dir,{recursive:true,force:true})}
