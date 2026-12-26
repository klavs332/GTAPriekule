// Paņem no spēles servera visu spēlētāju ātruma mērījumus (src/perf-share.js) un parāda, kam un no kā spēle rausta.
//   node tools/merijumi.mjs                 pēdējās 7 dienas
//   node tools/merijumi.mjs 1               pēdējā diena
//   node tools/merijumi.mjs 7 iphone        tikai tie, kuru platformā, videokartē vai grafikas līmenī ir šis vārds
//   node tools/merijumi.mjs 7 v=1.280       tikai no šīs versijas uz augšu
//   node tools/merijumi.mjs --mape <mape>   jau lejupielādēti faili, bez servera
// Atslēga: mākonī vides noslēpums (Bearer) adresei priekule.autobums.lv, datorā PRIEKULE_ATSLEGA vai fails ~/.priekule-atslega.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFile} from 'node:child_process';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {study,open} from './zurnals.mjs';
const HOST=process.env.PRIEKULE_ADRESE||'https://priekule.autobums.lv';
const mid=l=>{const s=[...l].sort((a,b)=>a-b);return s.length?s[s.length>>1]:0},sum=l=>l.reduce((a,b)=>a+b,0),n1=v=>(Math.round(v*10)/10).toString().replace('.',',');
const version=v=>String(v).split('.').reduce((n,p)=>n*1e4+(+p||0),0);

/** The device in words out of the name that the browser gives itself. */
export function platform({parluks:ua='',telefons}={}){
  const system=/iPhone|iPad|iPod/.test(ua)||telefons&&/Macintosh/.test(ua)?'iPhone/iPad':/Android/.test(ua)?'Android':/Windows/.test(ua)?'Windows':/CrOS/.test(ua)?'ChromeOS':/Mac OS X|Macintosh/.test(ua)?'Mac':/Linux/.test(ua)?'Linux':'cits';
  const browser=/FBAN|FBAV|Instagram|Messenger/.test(ua)?'Facebook lietotne':/Edg/.test(ua)?'Edge':/OPR\//.test(ua)?'Opera':/SamsungBrowser/.test(ua)?'Samsung':/Firefox|FxiOS/.test(ua)?'Firefox':/Chrome|CriOS/.test(ua)?'Chrome':/Safari/.test(ua)?'Safari':'cits';
  return system+' · '+browser;
}
/** ANGLE wraps the name of the card into the names of the driver. */
export const card=name=>(/ANGLE \([^,]*, (.+?)(?: \(0x[0-9A-Fa-f]+\))?(?: Direct3D.*| vs_.*|, .*)?\)$/.exec(name||'')?.[1]||name||'nav zināma').replace(/^ANGLE Metal Renderer: /,'').slice(0,60);
/** One record in numbers. Null when there is hardly anything in it. */
export function digest(log){
  const {list,usual,timed}=study(log),drawn=log.dt.filter(v=>v>0),ms=sum(drawn);if(drawn.length<100)return null;
  const slow=[...drawn].sort((a,b)=>b-a).slice(0,Math.max(1,Math.round(drawn.length*.01))),causes=new Map();
  for(const h of list)causes.set(h.cause,(causes.get(h.cause)||0)+h.over/ms*6e4);
  const all=sum(log.seconds.map(r=>r[2]))||1,limit=timed&&usual.gpu>usual.dt*.85?'videokarte':usual.cpu>usual.dt*.85?'spēles kods':usual.dt>22?'nav skaidrs':'';
  return {info:log.info,platform:platform(log.info),card:card(log.info.videokarte),fps:1000*drawn.length/ms,low:1000*slow.length/sum(slow),hitches:list.length/ms*6e4,lost:sum(list.map(h=>h.over))/ms*6e4,causes,limit,
    parts:log.sections.map((name,k)=>[name||'nesadalīts',sum(log.seconds.map(r=>r[14][k]*r[2]))/all]),
    spots:new Set(list.filter(h=>h.at).map(h=>Math.round(h.at[0]/60)*60+', '+Math.round(h.at[1]/60)*60)),
    shaders:list.flatMap(h=>h.near.filter(e=>e[2]==='šeideris').map(e=>e[3]))};
}
/** Every record counts the same, so that one hopeless device does not speak for everybody. */
export function overview(records){
  const out=[],say=(...a)=>out.push(a.join('')),n=records.length;if(!n)return 'Nav neviena mērījuma';
  const causesOf=list=>{const m=new Map();for(const r of list)for(const [c,v] of r.causes){const o=m.get(c)||{sum:0,n:0};o.sum+=v/list.length;o.n++;m.set(c,o)}return [...m].sort((a,b)=>b[1].sum-a[1].sum)};
  const row=(name,l)=>{const [top]=causesOf(l);say('  ',String(l.length).padStart(4),'  ',n1(mid(l.map(r=>r.fps))).padStart(5),'  ',n1(mid(l.map(r=>r.low))).padStart(6),'  ',n1(mid(l.map(r=>r.hitches))).padStart(8),'  ',name,top?'. Galvenais: '+top[0]:'')};
  const table=(title,key,most=12)=>{const m=new Map();for(const r of records){const k=key(r);m.set(k,[...m.get(k)||[],r])}say('');say(title);say('   sk.    FPS  1% zem.  rāv./min');for(const [k,l] of [...m].sort((a,b)=>b[1].length-a[1].length).slice(0,most))row(k,l)};
  say('Mērījumi: ',n,', versijas ',[...new Set(records.map(r=>r.info.versija))].sort((a,b)=>version(a)-version(b)).join(', '));
  say('FPS ',n1(mid(records.map(r=>r.fps))),', 1 % zemākie ',n1(mid(records.map(r=>r.low))),', rāvieni ',n1(mid(records.map(r=>r.hitches))),' minūtē (vidējais spēlētājs, mediāna)');
  say('');say('Kāpēc rausta (lieks laiks minūtē, vidēji; cik mērījumos):');for(const [c,o] of causesOf(records).slice(0,14))say('  ',Math.round(o.sum)+' ms',', ',o.n,' no ',n,'  ',c);
  const limits=new Map();for(const r of records)if(r.limit)limits.set(r.limit,(limits.get(r.limit)||0)+1);
  if(limits.size)say('Pastāvīgi par lēnu: ',[...limits].map(([k,v])=>k+' '+v+' no '+n).join(', '));
  table('Pa platformām',r=>r.platform);table('Pa grafikas līmeņiem',r=>(r.info.telefons?'telefons ':'dators ')+r.info.grafika);table('Pa videokartēm',r=>r.card);table('Spēles sākumā un vēlāk',r=>r.info.dala||'?');table('Pa versijām',r=>r.info.versija,6);
  const parts=new Map();for(const r of records)for(const [k,v] of r.parts)parts.set(k,[...parts.get(k)||[],v]);
  say('');say('Kodolaiks kadrā (mediāna / lēnākajai desmitdaļai):');
  for(const [k,l] of [...parts].map(([k,l])=>[k,l.sort((a,b)=>a-b)]).sort((a,b)=>sum(b[1])-sum(a[1])).slice(0,12))say('  ',n1(mid(l)),' / ',n1(l[Math.min(l.length-1,Math.floor(l.length*.9))]),' ms  ',k);
  const count=lists=>{const m=new Map();for(const l of lists)for(const k of new Set(l))m.set(k,(m.get(k)||0)+1);return [...m].filter(([,v])=>v>1).sort((a,b)=>b[1]-a[1]).slice(0,8)};
  const spots=count(records.map(r=>r.spots)),shaders=count(records.map(r=>r.shaders));
  if(spots.length)say('Vietas, kur rausta vairākiem (x, z ap 60 m): ',spots.map(([k,v])=>k+': '+v).join('; '));
  if(shaders.length)say('Šeideri, kas aiztur vairākiem: ',shaders.map(([k,v])=>k+': '+v).join('; '));
  const waits=records.filter(r=>Number.isFinite(r.info.ielade?.kopa));
  if(waits.length){const s=k=>n1(mid(waits.map(r=>+r.info.ielade[k]||0))/1000)+' s';say('Ielāde pēc “Spēlēt”: ',s('kopa'),' (pilsēta ',s('pilseta'),', šeideri ',s('seideri'),', pirmā zīmēšana ',s('pirma'),')')}
  const fell=records.filter(r=>r.info.krita).length;if(fell)say('Iepriekšējā reizē telefonā spēle nokrita: ',fell);
  say('');say('Lēnākie (sīkāk: node tools/zurnals.mjs <fails>):');
  for(const r of [...records].sort((a,b)=>b.lost-a.lost).slice(0,6))say('  ',r.file||'','  ',r.platform,', ',r.card,', ',r.info.grafika,': ',n1(r.fps),' FPS, ',n1(r.hitches),' rāvieni minūtē');
  return out.join('\n');
}
/** With curl, because it knows the proxy of a cloud session by itself. The key goes in by the standard input, where no other program sees it. */
function get(address,key,file){
  return new Promise((ok,no)=>{
    const own=execFile('curl',['-sS','--max-time','60','-H','@-','-w','%{http_code}','-o',file,HOST+address],(e,code,err)=>{if(e)no(Error(String(err).trim()||e.message));else ok(Number(code))});
    own.stdin.end(key?'Authorization: Bearer '+key+'\n':'');
  });
}
const HELP='Vajag mērījumu atslēgu (iedod Eduards vai Klavs). Mākonī: palūdz Claude pieprasīt noslēpumu adresei '+new URL(HOST).host+' (request_credential, Bearer). Datorā: ieliec to failā ~/.priekule-atslega vai mainīgajā PRIEKULE_ATSLEGA. Repozitorijā un sarunā to neraksti.';
async function download(folder,since){
  const at=path.join(os.homedir(),'.priekule-atslega'),key=(process.env.PRIEKULE_ATSLEGA||(fs.existsSync(at)?fs.readFileSync(at,'utf8'):'')).trim();
  fs.mkdirSync(folder,{recursive:true});const index=path.join(folder,'saraksts.tmp'),code=await get('/api/merijumi',key,index);
  if(code===401||code===403||code===429)throw Error((code===429?'Par daudz nepareizu mēģinājumu, pagaidi 10 minūtes. ':'')+HELP);
  if(code!==200)throw Error('Serveris atbild '+code);
  const {files}=JSON.parse(fs.readFileSync(index,'utf8'));fs.rmSync(index);
  const names=files.map(f=>String(f.name)).filter(f=>/^[\dT-]{15}-[0-9a-f]{12}\.json\.gz$/.test(f)&&f>=since),left=names.filter(f=>!fs.existsSync(path.join(folder,f)));
  await Promise.all(Array.from({length:6},async()=>{for(let f;f=left.pop();){const file=path.join(folder,f),code=await get('/api/merijumi/'+f,key,file+'.tmp');if(code===200)fs.renameSync(file+'.tmp',file);else fs.rmSync(file+'.tmp',{force:true})}}));
  return names.filter(f=>fs.existsSync(path.join(folder,f)));
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const args=process.argv.slice(2),own=args.indexOf('--mape'),given=own>=0?path.resolve(args.splice(own,2)[1]||'.'):'';
  const days=Number(args.find(a=>/^\d+$/.test(a)))||7,from=args.find(a=>/^v=/.test(a))?.slice(2),word=args.find(a=>!/^\d+$|^v=/.test(a))?.toLowerCase();
  const folder=given||path.join(path.dirname(fileURLToPath(import.meta.url)),'..','.work','merijumi');
  try{
    const names=given?fs.readdirSync(folder).filter(f=>/\.json(\.gz)?$/.test(f)):await download(folder,new Date(Date.now()-days*864e5).toISOString().slice(0,16).replace(':','')),records=[];let bad=0;
    for(const f of names){
      try{
        const r=digest(open(path.join(folder,f)));if(!r)continue;
        if(from&&version(r.info.versija)<version(from)||word&&![r.platform,r.card,r.info.grafika].join(' ').toLowerCase().includes(word))continue;
        r.file=path.relative(process.cwd(),path.join(folder,f));records.push(r);
      }catch{bad++}
    }
    console.log(overview(records)+(bad?'\nNesalasāmi faili: '+bad:''));
  }catch(e){console.error(e.message);process.exit(1)}
}
