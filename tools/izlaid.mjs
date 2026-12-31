// Izlaiž jaunāko pārbaudīto GitHub main bez cilvēka un bez Claude: "Kas jauns" top no PR aprakstiem.
//   node tools/izlaid.mjs --versija tikai uztaisa versiju un aizsūta GitHub. To pēc zaļiem testiem dara .github/workflows/izlaist.yml,
//                                   un serveris versiju paņem pats (tools/serveris.mjs). Pārējais ir rezervei, ja tas nestrādā:
//   node tools/izlaid.mjs           vienreiz: izlaiž, ja ir ko, un beidz
//   node tools/izlaid.mjs --sargs   skatās ik pēc 10 s un izlaiž pats, līdz to aptur
//   node tools/izlaid.mjs --raksti  tikai parāda, ko izlaistu un kāds būtu ieraksts
// Strādā savā klonā (Klava datorā ../priekule-izlaide), kurā neviens cits neko nemaina. Nevis worktree: iestatījumi tiem ir kopīgi.
// Netestētu vai sarkanu kodu neizlaiž nekad. Ja jaunākais vēl tiek testēts, izlaiž jaunāko zaļo pirms tā.
import {execFileSync,spawn,spawnSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {tester} from './makonis.mjs';
import {entry,nextVersion,renumber} from './apraksts.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),work=path.join(root,'.work'),lock=path.join(work,'izlaid.lock');
const args=process.argv.slice(2),watch=args.includes('--sargs'),show=args.includes('--raksti'),make=args.includes('--versija'),odd=args.filter(a=>!['--sargs','--raksti','--versija'].includes(a));
const NOTES='src/updates.js',PAGE='Priekule.html',YOUNG=180; // sekundes, cik ilgi gaida citu izlaidēju
const now=()=>new Date().toLocaleTimeString('lv-LV'),say=s=>console.log(now()+'  '+s);
class Stop extends Error{}
const raw=(...a)=>execFileSync('git',a,{cwd:root,encoding:'utf8',maxBuffer:1<<28,stdio:['ignore','pipe','pipe'],env:{...process.env,GIT_TERMINAL_PROMPT:'0'}});
const git=(...a)=>raw(...a).trim(),ok=(...a)=>spawnSync('git',a,{cwd:root,stdio:'ignore'}).status===0;
const lines=s=>s.split('\n').filter(Boolean),inside=(a,b)=>ok('merge-base','--is-ancestor',a,b);

const own='C:/Program Files/GitHub CLI/gh.exe',gh=process.env.GH||(fs.existsSync(own)?own:'gh');
const repo=()=>process.env.REPO||/github\.com[/:]([^/]+\/[^/]+?)(?:\.git)?$/.exec(git('remote','get-url','github'))?.[1];
function api(what){
  const js=gh.endsWith('.mjs'),out=execFileSync(js?process.execPath:gh,[...(js?[gh]:[]),'api','repos/'+repo()+'/'+what],{encoding:'utf8',timeout:30000,maxBuffer:1<<26,stdio:['ignore','pipe','pipe']});
  return JSON.parse(out);
}
const history=commit=>raw('show',commit+':'+NOTES).replaceAll('\r\n','\n');
const firstVersion=notes=>/version:'([^']+)'/.exec(notes)[1];
const newest=commit=>firstVersion(history(commit));

const tested=tester(git,api);

/** Tikai viens izlaidējs šajā mapē. Atbild ar false, ja cits vēl strādā. */
function take(){
  fs.mkdirSync(work,{recursive:true});
  for(let i=0;i<2;i++){
    try{fs.writeFileSync(lock,String(process.pid),{flag:'wx'});return true}catch(e){if(e.code!=='EEXIST')throw e}
    const pid=+fs.readFileSync(lock,'utf8');
    // Pēc avārijas šo numuru var dabūt cita programma, tāpēc vecu atzīmi neņem vērā.
    if(Date.now()-fs.statSync(lock).mtimeMs>30*60000){fs.rmSync(lock,{force:true});continue}
    try{if(pid&&pid!==process.pid){process.kill(pid,0);return false}}catch(e){if(e.code==='EPERM')return false}
    fs.rmSync(lock,{force:true});
  }
  return false;
}

/** Aizsūta versijas komitu uz GitHub. Ja main pa to laiku aizgājis tālāk, to ievieno, nevis pārraksta. */
function share(version){
  let why='';
  for(let i=0;i<5;i++){
    git('fetch','--quiet','github','main');
    const main=git('rev-parse','FETCH_HEAD');
    if(inside(version,main))return;
    // Citā mapē izlaidējs paspēja pirmais. Divas vienādas versijas saplūstu bez konflikta.
    if(newest(main)!==newest(version+'^'))throw new Stop('GitHub main jau ir cita versija.');
    let send=version;
    if(!inside(main,version)){
      try{git('checkout','--quiet','--detach',main);git('merge','--quiet','--no-ff','-m','Pievienota '+git('log','-1','--format=%s',version).split(':')[0].toLowerCase(),version);send=git('rev-parse','HEAD')}
      catch{spawnSync('git',['merge','--abort'],{cwd:root,stdio:'ignore'});throw new Stop('GitHub main pa šo laiku ielikta cita versija. Mēģinās vēlreiz.')}
      finally{git('checkout','--quiet','--force','main')}
    }
    const r=spawnSync('git',['push','--quiet','github',send+':refs/heads/main'],{cwd:root,encoding:'utf8',stdio:['ignore','ignore','pipe']});
    if(r.status===0)return;
    why=(r.stderr||'').trim().slice(-600);
  }
  throw new Stop('GitHub main nevarēja aizsūtīt.'+(why&&'\n'+why));
}
/** Uzbūvē lapu tieši tādu, kādu to no tā paša komita uzbūvēs serveris. */
function build(){
  const list=path.join(root,'package-lock.json'),packages=fs.existsSync(list)?fs.readFileSync(list,'utf8'):'',mark=path.join(work,'pakotnes');
  if(fs.existsSync(path.join(root,'node_modules'))&&(!fs.existsSync(mark)||fs.readFileSync(mark,'utf8')!==packages)){
    const r=spawnSync('npm ci --prefer-offline --no-audit --no-fund',{cwd:root,encoding:'utf8',shell:true});
    if(r.status)throw new Stop('npm ci neizdevās: '+(r.stderr||'').trim().slice(-400));
    fs.writeFileSync(mark,packages);
  }
  const r=spawnSync(process.execPath,['tools/build.mjs','--catalog'],{cwd:root,encoding:'utf8'});
  if(r.status)throw new Stop('Būve neizdevās: '+(r.stderr||'').trim().slice(-600));
}
function deploy(version){
  const r=spawnSync(process.execPath,['tools/uz_serveri.mjs'],{cwd:root,encoding:'utf8',maxBuffer:1<<26});
  if(r.status)throw new Stop('Serverī neizdevās, dzīvajā ir iepriekšējā versija:\n'+((r.stdout||'')+(r.stderr||'')).trim().split('\n').slice(-12).join('\n'));
  say('DZĪVAJĀ '+version);
}

async function once(){
  // Te neiekomitētais un neaizsūtītais tiek atmests, tāpēc mapei jābūt atzīmētai: git config priekule.izlaide true
  if(!show){
  if(spawnSync('git',['config','--local','--get','priekule.izlaide'],{cwd:root,encoding:'utf8'}).stdout.trim()!=='true')throw new Stop('Šī mape nav izlaidējam. Tam ir sava: ../priekule-izlaide');
  if(git('branch','--show-current')!=='main')git('checkout','--quiet','main');
  const other=lines(raw('status','--porcelain','--untracked-files=no')).map(l=>l.slice(3)).filter(f=>f!==NOTES&&f!==PAGE);
  // Tādus uz_serveri.mjs neizlaiž, un tad versija paliktu pusceļā.
  const extra=lines(raw('status','--porcelain')).filter(l=>l.startsWith('??')).map(l=>l.slice(3));
  if(extra.length)throw new Stop('Mapē ir lieki faili: '+extra.join(', '));
  if(other.length)throw new Stop('Mapē ir neiekomitētas izmaiņas: '+other.join(', '));
  git('checkout','--quiet','--force','HEAD','--',NOTES,PAGE);
  // Ar Windows rindu galiem lapa iznāk citāda nekā serverī, un tas to neizlaiž.
  if(fs.readFileSync(path.join(root,NOTES),'utf8').includes('\r\n')){
    git('config','core.autocrlf','false');git('config','core.eol','lf');git('rm','-r','--quiet','--cached','.');git('reset','--quiet','--hard');
  }
  }
  if(!make)git('fetch','--quiet','--tags','origin','+main:refs/remotes/origin/main');git('fetch','--quiet','github','+main:refs/remotes/github/main');
  const main=git('rev-parse','github/main');
  // GitHub neredz serveri, tāpēc tur skaita no pēdējās uztaisītās versijas.
  const live=make?git('log','-1','--no-merges','--grep=^Versija [0-9]','--format=%H',main,'--',PAGE):git('rev-parse','origin/main');
  if(!inside(live,main))throw new Stop('Dzīvajā ir komiti, kuru nav GitHub main. Vispirms tos ievieno GitHub main.');
  // Neaizsūtīts versijas komits no pārtrauktas reizes nav vajadzīgs: ierakstu uztaisa no jauna.
  const chain=lines(git('rev-list','--first-parent',live+'..'+main));
  if(!chain.length||!lines(git('diff','--name-only',live,main)).length)return 'nekā jauna';
  const {workflow_runs:runs}=api('actions/workflows/testi.yml/runs?branch=main&per_page=50');

  let after=live; // izlaižamajā jābūt arī iesāktajai versijai, ja tās kods izrādījās sarkans
  // Versija jau ir GitHub, bet ne dzīvajā: to laiž cits vai izlaišana ir pārtrūkusi.
  if(!make&&newest(main)!==newest(live)){
    const version=git('log','-1','--no-merges','--format=%H',live+'..'+main,'--',NOTES,PAGE),age=Date.now()/1000-+git('log','-1','--format=%ct',version);
    if(age<YOUNG)return 'versiju '+newest(main)+' cits izlaiž';
    const state=tested(version,runs);
    if(state==='gaida')return 'versija '+newest(main)+' gaida testus ('+state+')';
    if(state!=='zaļi')after=version;
    else{
    if(show)return 'pabeigtu iesākto versiju '+newest(main);
    say('Pabeidz iesākto versiju '+newest(main));git('reset','--quiet','--hard',version);
    // Ja lapa bija uzbūvēta nepareizi, serveris to neņems nekad. Tad to uzbūvē no jauna, versijas numurs paliek.
    build();
    if(raw('status','--porcelain','--untracked-files=no').trim()){git('commit','--quiet','-m','Versija '+newest(main)+': lapa uzbūvēta no jauna','--',PAGE);share(git('rev-parse','HEAD'))}
    deploy(git('log','-1','--format=%s'));return '';
    }
  }

  const states=[];let good='';
  for(const c of chain){
    if(!inside(after,c))continue;
    const state=tested(c,runs);states.push(c.slice(0,7)+' '+state);
    if(state==='zaļi'){good=c;break}
  }
  if(!good)return 'gaida zaļus testus: '+(states.slice(0,3).join(', ')||'nav');
  if(!lines(git('diff','--name-only',live,good)).filter(f=>f!==NOTES&&f!==PAGE).length)return 'gaida zaļus testus: '+states.slice(0,3).join(', ');

  const numbers=lines(git('log','--first-parent','--reverse','--format=%s',live+'..'+good)).map(s=>/^Merge pull request #(\d+) /.exec(s)?.[1]).filter(Boolean);
  const prs=numbers.map(n=>{try{const {number,title,body}=api('pulls/'+n);return {number,title,body:body||''}}catch{return null}}).filter(Boolean);
  const old=renumber(history(good)),version=nextVersion(firstVersion(old)),text=entry(prs,{version,date:new Date()});
  if(show){console.log(text);return 'izlaistu '+version+' no '+good.slice(0,7)+' (PR '+numbers.join(', ')+')'}
  say('Izlaiž '+version+' no '+good.slice(0,7)+', PR '+(numbers.join(', ')||'nav'));
  git('reset','--quiet','--hard',good);
  const file=path.join(root,NOTES),mark='export const updates=[\n';
  if(old.split(mark).length!==2)throw new Stop(NOTES+' sākums nav atrasts.');
  fs.writeFileSync(file,old.replace(mark,()=>mark+text));
  const {updates}=await import(pathToFileURL(file)+'?'+good);
  if(updates[0].version!==version||!updates[0].title||!updates[0].changes?.length)throw new Stop('"Kas jauns" ieraksts nav derīgs.');
  build();
  git('add',NOTES,PAGE);
  const title='Versija '+version+': '+updates[0].title;
  git('commit','--quiet','-m',title);
  if(make){
    // To pašu pirms izlaišanas pārbauda tools/uz_serveri.mjs.
    const r=spawnSync(process.execPath,['tools/testi.mjs','news'],{cwd:root,encoding:'utf8'});
    if(r.status)throw new Stop('"Kas jauns" pārbaude neiziet:\n'+(r.stdout||'').slice(-600));
    share(git('rev-parse','HEAD'));say('GATAVA '+title);return '';
  }
  share(git('rev-parse','HEAD'));deploy(title);return '';
}

async function single(){
  if(!take()){say('Šajā mapē cits izlaiž.');return 0}
  try{const s=await once();if(s)say(s);return 0}
  catch(e){say('NEIZDEVĀS '+(e instanceof Stop?e.message:String(e.stderr||'').trim()||e.message));return 1}
  finally{fs.rmSync(lock,{force:true})}
}
// Katru reizi jauns process, lai vienmēr strādā jaunākais kods. Vienu un to pašu ziņu neatkārto.
async function guard(){
  let last='',bad=0;say('Sargs strādā');
  for(;;){
    const {code,out}=await new Promise(done=>{
      const child=spawn(process.execPath,[fileURLToPath(import.meta.url)],{cwd:root,stdio:['ignore','pipe','pipe']});let out='';
      const add=d=>{out+=d;for(const l of String(d).split('\n'))if(/DZĪVAJĀ|Izlaiž \d|Pabeidz/.test(l))console.log(l)};
      child.stdout.on('data',add);child.stderr.on('data',d=>out+=d);child.on('error',e=>out+=e);child.on('close',code=>done({code,out}));
    });
    bad=code?bad+1:0;
    const text=out.trim().replace(/^\d\d:\d\d:\d\d  /,'');
    if(code&&text!==last)say(text);
    last=code?text:'';
    // Kļūdas gadījumā mēģina arvien retāk, līdz reizei 5 minūtēs.
    await new Promise(r=>setTimeout(r,Math.min(300,10*2**Math.min(bad,5))*1000));
  }
}
if(odd.length){console.error('Nezināms arguments: '+odd.join(' '));process.exit(1)}
if(watch)await guard();else process.exitCode=await single();
