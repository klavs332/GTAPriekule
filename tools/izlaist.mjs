// Izlaiž spēli dzīvajā serverī. Ņem tikai iekomitētu kodu, būvē to atsevišķā mapē.
//   node tools/izlaist.mjs              pašreizējais komits
//   node tools/izlaist.mjs zars         cits zars, tags vai komits
//   node tools/izlaist.mjs --sagatavo   visas pārbaudes un būve, bet neizlaiž
//   --parbaudits                        testi šim komitam jau izieti citā datorā: tikai uzbūvē un salīdzina ar iekomitēto lapu
//   --atri                              ātra saspiešana, ja lapa nav sagatavota iepriekš
//   --tulit                         negaida, kamēr beidzas spēlētāju sacīkstes
//   node tools/izlaist.mjs atpakal      atgriež iepriekšējo versiju
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {quiet as raceless} from './serveris.mjs';
const here=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
// server/priekule-izlaist reads the build from the main folder only, also when this runs in another worktree.
const root=path.dirname(execFileSync('git',['rev-parse','--path-format=absolute','--git-common-dir'],{cwd:here,encoding:'utf8'}).trim()),at=path.join(root,'.work/izlaide'),started=Date.now();
const run=(cmd,args,o={})=>execFileSync(cmd,args,{cwd:root,encoding:'utf8',stdio:['ignore','pipe','inherit'],maxBuffer:1<<28,...o});
const say=s=>console.log(((Date.now()-started)/1000).toFixed(0).padStart(4)+' s  '+s);
const live=(...a)=>{
  try{process.stdout.write(run('sudo',['-n','/usr/local/sbin/priekule-izlaist',...a],{stdio:['ignore','pipe','pipe']}))}
  catch(e){console.error((e.stdout||'')+(e.stderr||''));console.error('Neizdevās. Ja prasa paroli, vienreiz palaid: sudo sh '+root+'/server/atlauja.sh');process.exit(1)}
};
const args=process.argv.slice(2),only=args.includes('--sagatavo'),tested=args.includes('--parbaudits'),fast=args.includes('--atri'),want=args.find(a=>!a.startsWith('--'))||'HEAD';
if(want==='atpakal'){live('atpakal');process.exit()}

const commit=run('git',['rev-parse','--verify',want+'^{commit}'],{cwd:here}).trim();
const dirty=run('git',['status','--porcelain','--untracked-files=no'],{cwd:here}).trim();
if(dirty)say('Uzmanību: neiekomitētas izmaiņas šajā izlaidē nebūs:\n'+dirty);
if(!fs.existsSync(at+'/.git')){run('git',['worktree','prune']);run('git',['worktree','add','--detach',at,commit])}
run('git',['checkout','-q','--force','--detach',commit],{cwd:at});
if(!fs.existsSync(at+'/node_modules'))fs.symlinkSync(path.join(root,'node_modules'),at+'/node_modules');
const {updates}=await import(pathToFileURL(at+'/src/updates.js'));
const version=updates[0].version;say('Versija '+version+', komits '+commit.slice(0,7));

const node=(...a)=>run('node',a,{cwd:at,stdio:['ignore','pipe','pipe']});
try{
  if(!tested){node('tools/testi.mjs');say('testi iziet')}
  const page=at+'/Priekule.html',sent=fs.readFileSync(page);
  node('tools/build.mjs');say('uzbūvēts');
  if(tested&&!sent.equals(fs.readFileSync(page)))throw Error('Uzbūvētā lapa nav tā pati, kas iekomitēta un pārbaudīta.');
  node('tools/pack.mjs',...(fast?['--atri']:[]));say('saspiests');
}catch(e){
  console.error(String(e.stdout||'').split('\n').filter(l=>/^not ok|^\s+error:|FAIL|fail |KRĪT|✖/.test(l)).join('\n')||e.message,e.stderr||'');
  console.error('Pārbaude neizgāja, dzīvā spēle nav mainīta.');process.exit(1);
}
if(only){say('Sagatavots, nav izlaists.');process.exit()}
if(!args.includes('--tulit')){
  const waited=await raceless(async()=>(await (await fetch('http://127.0.0.1:3090/health',{signal:AbortSignal.timeout(5000)})).json()).races,{say});
  if(waited)say('Gaidīja '+waited+' s');
}
live();
const served=Buffer.from(await (await fetch('http://127.0.0.1:3090/',{headers:{'accept-encoding':'gzip'}})).arrayBuffer());
if(!served.equals(fs.readFileSync(at+'/Priekule.html'))){console.error('Serveris atdod citu lapu, nevis versiju '+version+'. main nav pārbīdīts.');process.exit(1)}
// Pārlūki saņem mazo lapu un datus atsevišķi. Arī tiem visiem jābūt.
const small=await (await fetch('http://127.0.0.1:3090/',{headers:{'accept-encoding':'br'}})).text();
for(const [url] of small.matchAll(/(?<=data-id=")[\w-]+(?=" )|(?<=loadGame\("\/d\/)[\w.-]+/g)){
  const r=await fetch('http://127.0.0.1:3090/d/'+url,{headers:{'accept-encoding':'br'}});await r.arrayBuffer();
  if(!r.ok){console.error('Serveris neatdod /d/'+url+'. Atgriezt: node tools/izlaist.mjs atpakal');process.exit(1)}
}
say('Versija '+version+' ir dzīvajā.');
// main vienmēr ir tas, ko redz spēlētāji. Tags paliek pie versijas pirmā komita.
// Ja galvenajā mapē ir atvērts pats main, git to ar fetch nekustina. Tad pabīda kopā ar mapes failiem, svešas izmaiņas neaiztiekot.
const quiet={stdio:['ignore','pipe','pipe']};
try{run('git',['fetch','-q','.',commit+':main'],quiet)}catch{
  try{
    if(run('git',['branch','--show-current'],quiet).trim()!=='main')throw Error();
    run('git',['merge','-q','--ff-only',commit],quiet);
  }catch{say('main nav pārbīdīts, izdari to ar roku.')}
}
try{run('git',['tag','v'+version,commit],{stdio:['ignore','pipe','pipe']})}catch{say('Tags v'+version+' jau ir.')}
