// Ko rāvienu skaitītājs (src/hitch-count.js) savācis no visiem spēlētājiem: kur un kāpēc spēle raustās, un vai jaunākā versija ir gludāka.
//   node tools/ravieni.mjs                       no dzīvā servera: PRIEKULE_ADRESE, SSH uz git remote "origin" vai spēles publiskā adrese
//   node tools/ravieni.mjs https://spele.lv      no šīs adreses
//   node tools/ravieni.mjs fails.json            no saglabāta faila
//   ... --dienas=3 --no=0.276 --grafika=full     tikai pēdējās dienas, versijas no šīs un jaunākas, viens grafikas līmenis
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {EDGES,isCover} from '../src/hitch-count.js';
import {levelName} from '../src/fps.js';
const n1=v=>(Math.round(v*10)/10).toString().replace('.',','),sum=(l,f)=>l.reduce((a,r)=>a+f(r),0);
// Iepriekšējās versijas paliek arī saglabātajos pārskatos un ziņās no vēl atvērtām lapām.
const version=v=>v.replace(/^1\.(\d+)$/,'0.$1');
export const newer=(a,b)=>{const [x,y]=[a,b].map(v=>version(v).split('.').map(Number));return x[0]-y[0]||x[1]-y[1]};
/** Adds up the rows of the server. */
export function total(rows){
  const all={s:0,n:0,lapas:0,h:Array(EDGES.length+1).fill(0),c:new Map(),p:new Map(),k:new Map()};
  const add=(map,list,largest)=>{for(const [key,v] of list){const o=map.get(key);map.set(key,o?(o.length>v.length?o:v).map((_,i)=>largest&&i===v.length-1?Math.max(o[i],v[i]):(o[i]||0)+(v[i]||0)):[...v])}};
  for(const r of rows){all.s+=r.s;all.n+=r.n;all.lapas+=r.lapas;r.h.forEach((v,i)=>{all.h[i]+=v});add(all.c,r.c,true);add(all.p,r.p);add(all.k,r.k)}
  const felt=[...all.c].filter(([k])=>!isCover(k)).map(([,v])=>v);all.ravieni=sum(felt,v=>v[0]);all.zuda=sum(felt,v=>v[1]);
  return all;
}
/** The frame time that only this share of the frames goes over, as the upper end of its column. */
export function over(h,share){
  let left=sum(h,v=>v)*share;
  for(let i=h.length-1;i>=0;i--){left-=h[i];if(left<=0)return i<EDGES.length?EDGES[i]:Infinity}
  return EDGES[0];
}
const long=s=>s<90?Math.round(s)+' s':s<5400?Math.round(s/60)+' min':n1(s/3600)+' h';
const brief=t=>[n1(t.n/t.s),n1(t.ravieni/t.s*60),n1(t.zuda/t.s/10)+' %',Number.isFinite(over(t.h,.01))?'līdz '+over(t.h,.01)+' ms':'virs '+EDGES.at(-1)+' ms'];
function table(head,lines){
  const all=[head,...lines],wide=head.map((_,i)=>Math.max(...all.map(l=>String(l[i]).length)));
  return all.map(l=>'  '+l.map((v,i)=>i?String(v).padStart(wide[i]):String(v).padEnd(wide[i])).join('   ')).join('\n');
}
export function report(rows,{least=600}={}){
  if(!rows.length)return 'Skaitītājā vēl nekā nav.';
  const out=[],say=s=>out.push(s),all=total(rows),days=rows.map(r=>r.diena).sort(),HEAD=['FPS','rāvieni/min','zudis laiks','1 % kadru garāki'];
  const group=(title,key,most=12)=>{
    const map=new Map();for(const r of rows){const k=key(r);if(!map.has(k))map.set(k,[]);map.get(k).push(r)}
    return {map,show(sort){const list=[...map].map(([k,l])=>[k,total(l)]).sort(sort).slice(0,most);say('\n'+title+':');say(table(['',...HEAD,'braukts'],list.map(([k,t])=>[k+(t.s<least?' (maz datu)':''),...brief(t),long(t.s)])))}};
  };
  say(`${days[0]} līdz ${days.at(-1)}: braukts ${long(all.s)}, ziņojumi: ${all.lapas}. FPS ${brief(all)[0]}, rāvieni ${brief(all)[1]} minūtē, tajos zudis ${brief(all)[2]} laika.`);
  group('Ierīce un grafika',r=>(r.telefons?'telefons, ':'dators, ')+(levelName[r.grafika]||r.grafika)+(r.dalas?' (pielāgota)':'')).show((a,b)=>b[1].zuda-a[1].zuda);
  group('Pārlūks',r=>r.parluks).show((a,b)=>b[1].zuda-a[1].zuda);
  group('Versija, jaunākā pirmā',r=>version(r.versija)).show((a,b)=>newer(b[0],a[0]));
  for(const phone of [false,true]){
    const own=rows.filter(r=>!!r.telefons===phone);if(!own.length)continue;const t=total(own);
    say('\nKāpēc '+(phone?'telefonā':'datorā')+', smagākais pirmais:');
    say(table(['','zudis','reizes','vidēji','garākais'],[...t.c].filter(([k,[n]])=>n&&!isCover(k)).sort((a,b)=>b[1][1]-a[1][1]).slice(0,16).map(([k,[n,lost,worst]])=>[k,n1(100*lost/(t.zuda||1))+' %',n,Math.round(lost/n)+' ms',worst+' ms'])));
    const fell=[...t.c].filter(([k])=>k.startsWith('nokrita'));if(fell.length)say('Spēle nokrita: '+fell.map(([k,[n]])=>k.slice(9)+' '+n+' x').join('; '));
    for(const [k,[n,lost,worst]] of [...t.c].filter(([k,[n]])=>n&&isCover(k)).sort((a,b)=>b[1][1]-a[1][1]))say(`${k[0].toUpperCase()+k.slice(1)} (spēles vidū, rāvienos neskaita): ${n} x, vidēji ${n1(lost/n/1000)} s, garākais ${n1(worst/1000)} s`);
    // What the game takes the screens for: no iPhone shows more than 120.
    const screens=[...new Set(own.map(r=>r.parluks))].map(b=>[b,[...total(own.filter(r=>r.parluks===b)).c].filter(([k])=>k.startsWith('ekrāns ')).map(([,v])=>v[2]).sort((a,b)=>a-b)]).filter(([,l])=>l.length);
    if(screens.length)say('Nomērītie ekrāni, Hz: '+screens.map(([b,l])=>b+' '+l.join(', ')).join('; '));
    const memory=[...t.c].filter(([k])=>k.startsWith('atmiņa ')).map(([k])=>k.slice(7));if(memory.length)say('Telefonu atmiņa: '+memory.join(', '));
    const offer=[...t.c].filter(([k])=>k.endsWith(' Vienkāršo'));if(offer.length)say('Grafika “Vienkārša”: '+offer.map(([k,[n]])=>k.split(' ')[0]+' '+n+' x').join(', '));
    const spots=[...t.p].filter(([,v])=>v[0]>2).sort((a,b)=>b[1][1]-a[1][1]).slice(0,8);
    if(spots.length)say('Vietas (x, z, kvadrāts 60 m): '+spots.map(([k,[n]])=>k.replace(',',', ')+': '+n+' x').join('; '));
  }
  say('\nVideokartes, kam rāvienos zūd visvairāk:');
  const share=(v,s)=>s?Math.round(v/s)+' %':'-';
  say(table(['','zudis laiks','rāvieni/min','asums','tālums','katrs otrais','pats 30','izvēlēts 30','izvēlēts 140','spēles kods','karte kadrā','karte par ilgu','braukts'],[...all.k].filter(([,v])=>v[0]>=Math.min(least,all.s/20)).sort((a,b)=>b[1][2]/b[1][0]-a[1][2]/a[1][0]).slice(0,12)
    .map(([k,[s,n,lost,told,own,sharp,far,half,spares=0,chosen=0,fast=0,asked=0,busy=0,full=0,judged=0]])=>[k,n1(lost/s/10)+' %',n1(n/s*60),share(sharp,told),share(far,told),share(half,told),share(spares,told),share(chosen,told),share(fast,told),share(own/10,told),asked?n1(busy/asked)+' ms':'-',judged?n1(100*full/judged)+' %':'-',long(s)])));
  return out.join('\n');
}
const GAME='https://priekule.autobums.lv';
/** With curl, because it finds the proxy of a cloud session by itself and fetch() does not. */
export function web(address){
  const url=new URL('/api/ravieni',address).href;let text;
  try{text=execFileSync('curl',['-sS','--fail','--max-time','30','--',url],{encoding:'utf8',maxBuffer:64<<20,stdio:['ignore','pipe','pipe']})}
  catch(e){const why=String(e.stderr||e.message).trim();throw Error(why+(/CONNECT|resolve/.test(why)?'. Mākoņa vides tīklā jāatļauj '+new URL(url).host:''))}
  return JSON.parse(text).rows;
}
/** The rows from an address, a file or, without either, the server itself. */
function read(from){
  if(from&&!/^https?:/.test(from))return JSON.parse(fs.readFileSync(from,'utf8')).rows;
  if(from)return web(from);
  const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),url=execFileSync('git',['remote','get-url','origin'],{cwd:root,encoding:'utf8'}).trim();
  const [,host,port]=/^ssh:\/\/([^/:]+)(?::(\d+))?\//.exec(url)||/^([^/:\\]{2,}):(?!\/\/)/.exec(url)||[];
  if(!host||host.startsWith('-')||/(^|@)github\.com$/i.test(host))return web(GAME);
  return JSON.parse(execFileSync('ssh',[...port?['-p',port]:[],host,'curl -s http://127.0.0.1:3090/api/ravieni'],{encoding:'utf8',maxBuffer:64<<20})).rows;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const args=process.argv.slice(2),flag=name=>args.find(a=>a.startsWith('--'+name+'='))?.split('=')[1],from=args.find(a=>!a.startsWith('--'))||process.env.PRIEKULE_ADRESE;
  try{
    let rows=read(from);const days=Number(flag('dienas')),since=flag('no'),level=flag('grafika');
    if(days)rows=rows.filter(r=>Date.now()-Date.parse(r.diena)<days*864e5);
    if(since)rows=rows.filter(r=>newer(r.versija,since)>=0);
    if(level)rows=rows.filter(r=>r.grafika===level);
    console.log(report(rows));
  }catch(e){console.error('Neizdevās nolasīt: '+e.message);process.exit(1)}
}
