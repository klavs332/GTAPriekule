// Izlasa atsevišķus ātruma mērījumus (src/perf-log.js) un parāda, no kā rodas rāvieni. Visu spēlētāju kopsavilkums ir tools/merijumi.mjs.
// node tools/zurnals.mjs .work/merijumi/<fails>.json.gz [vēl faili]
import fs from 'node:fs';
import zlib from 'node:zlib';
import {pathToFileURL} from 'node:url';
import {hitches} from '../src/perf-log.js';
const sort=l=>[...l].sort((a,b)=>a-b),mid=l=>{const s=sort(l);return s.length?s[s.length>>1]:0},share=(l,p)=>{const s=sort(l);return s.length?s[Math.min(s.length-1,Math.floor(s.length*p))]:0};
const low=(l,p)=>{const s=sort(l).reverse(),n=Math.max(1,Math.round(s.length*p));return 1000*n/s.slice(0,n).reduce((a,b)=>a+b,0)};
const n1=v=>(Math.round(v*10)/10).toString().replace('.',','),ms=v=>n1(v)+' ms';
/** Every hitch with its likely cause. */
export function study(log){
  const C=Object.fromEntries(log.columns.map((c,i)=>[c,i])),PARTS=log.columns.length,rows=new Map();
  for(const {from,rows:list} of log.detail)list.forEach((r,k)=>rows.set(from+k,r));
  const bad=hitches(log.dt),wrong=new Set(bad),calm=[...log.dt.keys()].filter(i=>log.dt[i]>0&&!wrong.has(i)),timed=log.gpu.some(v=>v>=0);
  const usual={dt:mid(calm.map(i=>log.dt[i])),cpu:mid(calm.map(i=>log.cpu[i])),gpu:mid(calm.map(i=>log.gpu[i]).filter(v=>v>=0)),late:mid([...rows].filter(([i])=>!wrong.has(i)).map(([,r])=>r[C.late]))};
  const parts=log.sections.map((_,s)=>mid(log.seconds.map(r=>r[14][s]))),events=new Map();
  for(const e of log.events){if(!events.has(e[1]))events.set(e[1],[]);events.get(e[1]).push(e)}
  const list=bad.map(i=>{
    const dt=log.dt[i],over=dt-usual.dt,row=rows.get(i),next=rows.get(i+1),cpu=log.cpu[i]-usual.cpu,gpu=timed?Math.max(...[i-2,i-1,i].map(k=>log.gpu[k]??-1))-usual.gpu:0;
    const near=[i-1,i,i+1].flatMap(k=>events.get(k)||[]),heavy=row?row[PARTS].reduce((l,v,k,a)=>(k%2?l:[...l,[log.sections[v],a[k+1]-(parts[v]||0)]]),[]).sort((a,b)=>b[1]-a[1]):[];
    const freed=row&&next?row[C.heapMB]-next[C.heapMB]:0,late=next?next[C.late]-usual.late:0,busy=(events.get(i)||[]).reduce((n,e)=>n+(e[2]==='garš darbs'?parseInt(e[3]):0),0);
    let cause;
    // The browser may stop for a new shader in the frame it came in, in the next one, or wherever something else waits for the card.
    if(over>30&&near.some(e=>e[2]==='šeideris'))cause='jauns šeideris';
    else if(cpu>=over*.4)cause='spēles kods: '+(heavy[0]?.[0]||'nav sīkāk');
    else if(late>=over*.4||busy>=over*.4)cause='cits darbs galvenajā pavedienā';
    else if(timed&&gpu>=over*.4)cause='videokarte';
    else cause=timed?'ārpus spēles koda':'ārpus spēles koda vai videokarte (nav mērīta)';
    return {i,dt,over,cause,cpu:log.cpu[i],gpu:log.gpu[i],heavy:heavy.slice(0,3).filter(h=>h[1]>.3),freed:freed>4?freed:0,near,row,at:row?[row[C.x],row[C.z],row[C.speed]]:null};
  });
  return {usual,list,timed,C};
}
/** Reads a record, packed or not. Its text comes from strangers, so nothing in it may steer the terminal. */
export function open(file){
  const b=fs.readFileSync(file),text=(b[0]===0x1f&&b[1]===0x8b?zlib.gunzipSync(b,{maxOutputLength:2e7}):b).toString('utf8');
  return JSON.parse(text,(_,v)=>typeof v==='string'?v.replace(/\p{C}/gu,' ').slice(0,300):v);
}
export function report(log,name=''){
  if(log.format!==1)throw Error(name+': nav zināms žurnāls');
  const out=[],say=(...a)=>out.push(a.join('')),{usual,list,timed}=study(log),drawn=log.dt.filter(v=>v>0),time=drawn.reduce((a,b)=>a+b,0)/1000,o=log.info;
  say('== ',name);
  say('Versija ',o.versija,', grafika ',o.grafika,o.ziema?', ziema':'',o.telefons?', telefons':'','. ',o.videokarte||'videokarte nav zināma');
  say('Ekrāns ',(o.ekrans||[]).join(' x '),', attēls ',(o.attels||[]).join(' x '),', ',o.ekranaHz||'?',' Hz, kodoli ',o.kodoli||'?');say(o.parluks||'');
  if(!drawn.length)return say('Nav neviena kadra'),out.join('\n');
  say('');say('Braukts ',n1(time),' s, ',log.dt.length,' kadri. FPS ',n1(1000*drawn.length/time/1000),', 10 % zemākie ',n1(low(drawn,.1)),', 1 % zemākie ',n1(low(drawn,.01)),', garākais ',ms(share(drawn,1)));
  say('Parasts kadrs ',ms(usual.dt),': spēles kods ',ms(usual.cpu),', videokarte ',timed?ms(usual.gpu):'nav mērīta');
  if(timed&&usual.gpu>usual.dt*.85)say('Pastāvīgi ierobežo videokarte');else if(usual.cpu>usual.dt*.85)say('Pastāvīgi ierobežo spēles kods');
  say('');say('Rāvieni: ',list.length,', ',n1(list.length/time*60),' minūtē');
  const causes=new Map();for(const h of list){const c=causes.get(h.cause)||{n:0,lost:0,worst:0,events:new Map()};c.n++;c.lost+=h.over;c.worst=Math.max(c.worst,h.dt);for(const k of new Set(h.near.map(e=>e[2])))c.events.set(k,(c.events.get(k)||0)+1);causes.set(h.cause,c)}
  for(const [cause,c] of [...causes].sort((a,b)=>b[1].lost-a[1].lost))say('  ',String(c.n).padStart(4),' x ',cause,', kopā lieki ',ms(c.lost),', garākais ',ms(c.worst),c.events.size?'. Blakus: '+[...c.events].sort((a,b)=>b[1]-a[1]).map(([k,n])=>k+' '+n).join(', '):'');
  const spots=new Map();for(const h of list)if(h.at){const k=Math.round(h.at[0]/60)*60+', '+Math.round(h.at[1]/60)*60;spots.set(k,(spots.get(k)||0)+1)}
  const again=[...spots].filter(([,n])=>n>1).sort((a,b)=>b[1]-a[1]).slice(0,6);if(again.length)say('Vietas (x, z ap 60 m): ',again.map(([k,n])=>k+': '+n).join('; '));
  say('');say('Garākie:');
  for(const h of [...list].sort((a,b)=>b.dt-a.dt).slice(0,12))say('  kadrs ',h.i,' ',ms(h.dt),' (kods ',ms(h.cpu),h.gpu>=0?', videokarte '+ms(h.gpu):'',') ',h.cause,h.heavy.length?' ['+h.heavy.map(([s,v])=>s+' +'+n1(v)).join(', ')+']':'',h.freed?' atmiņa -'+Math.round(h.freed)+' MB':'',h.at?' pie '+h.at.map(Math.round).join(', ')+' km/h':'',h.near.length?' {'+h.near.slice(0,4).map(e=>e[2]+' '+e[3]).join('; ')+'}':'');
  say('');say('Kodolaika daļas, vidēji kadrā (smagākā sekunde):');
  const frames=log.seconds.reduce((a,r)=>a+r[2],0),heavy=log.sections.map((s,k)=>[s||'nesadalīts',log.seconds.reduce((a,r)=>a+r[14][k]*r[2],0)/frames,Math.max(...log.seconds.map(r=>r[14][k]))]).filter(r=>r[1]>=.02||r[2]>=.5).sort((a,b)=>b[1]-a[1]);
  for(const [s,mean,most] of heavy.slice(0,24))say('  ',mean.toFixed(2).padStart(6).replace('.',','),' ms  (',n1(most),')  ',s);
  return out.join('\n');
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const files=process.argv.slice(2);if(!files.length){console.error('Lietošana: node tools/zurnals.mjs .work/merijumi/<fails>.json.gz');process.exit(1)}
  for(const f of files)console.log(report(open(f),f)+'\n');
}
