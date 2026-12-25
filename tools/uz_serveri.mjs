// Aizsūta main uz serveri un tur to izlaiž. Darbojas arī Windows. Testi iet tikai mākonī: izlaiž, kad tie šim komitam ir zaļi.
//   node tools/uz_serveri.mjs              izlaiž dzīvajā spēlē ar ātro saspiešanu
//   node tools/uz_serveri.mjs --sagatavo   nav obligāti: serveris pamatīgi saspiež iepriekš (ap 2 min), lejupielāde par 8 % mazāka. Neizlaiž
// Versijas komitu (tikai src/updates.js un Priekule.html) otrreiz netestē: pietiek, ka zaļš ir iepriekšējais komits.
// Servera adrese un mape nāk no git remote "origin".
import {execFileSync,spawn,spawnSync} from 'node:child_process';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {onlyVersion,verdict} from './makonis.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const git=(...a)=>execFileSync('git',a,{cwd:root,encoding:'utf8',stdio:['ignore','pipe','inherit']}).trim();
const stop=s=>{console.error(s);process.exit(1)};
const run=(cmd,args,o={})=>{const r=spawnSync(cmd,args,{cwd:root,stdio:'inherit',...o});if(r.error)console.error(r.error.message);return r.status===0};

// Pārrakstīšanās karodziņā nedrīkst beigties ar izlaišanu.
const args=process.argv.slice(2),only=args.includes('--sagatavo'),odd=args.filter(a=>a!=='--sagatavo');
if(odd.length)stop('Nezināms arguments: '+odd.join(' ')+'. Drīkst tikai --sagatavo.');

// ssh://lietotājs@serveris:ports/mape vai lietotājs@serveris:mape
function server(url){
  const full=/^ssh:\/\/([^/:]+)(?::(\d+))?(\/.+)$/.exec(url);
  if(full)return {host:full[1],port:full[2],dir:full[3]};
  const short=/^([^/:\\]{2,}):(?!\/\/)(.+)$/.exec(url);
  return short&&{host:short[1],dir:short[2]};
}
const to=server(git('remote','get-url','--push','origin'));
if(!to||to.host.startsWith('-')||/(^|@)github\.com$/i.test(to.host))stop('Git remote "origin" nav spēles serveris ar SSH adresi.');

const branch=git('branch','--show-current');
if(branch!=='main')stop('Izlaiž tikai no zara main, bet te ir '+(branch||'atsevišķs komits')+'.');
const dirty=git('status','--porcelain');
if(dirty)stop('Ir neiekomitētas izmaiņas:\n'+dirty);
const commit=git('rev-parse','HEAD');

// Ja serverī izlaists kas jaunāks, šī izlaišana to pazaudētu.
if(!run('git',['fetch','--quiet','origin','main']))stop('Neizdevās sasniegt serveri. Nekas nav nosūtīts.');
if(!run('git',['merge-base','--is-ancestor','FETCH_HEAD',commit]))stop('Servera main ir komiti, kuru te nav. Vispirms: git pull origin main');

// Kopīgais main ir GitHub. Ja tur ir kas jaunāks, tas šajā izlaidē nebūs: pasaka, bet neaptur.
try{
  execFileSync('git',['fetch','--quiet','github','main'],{cwd:root,stdio:'ignore',timeout:20000,env:{...process.env,GIT_TERMINAL_PROMPT:'0'}});
  const newer=git('rev-list','--count','--no-merges',commit+'..FETCH_HEAD');
  if(+newer)console.log('Uzmanību: GitHub main ir vēl '+newer+' komiti, kuru šajā izlaidē nebūs (git pull github main).');
}catch{console.log('Uzmanību: GitHub main nevarēja pārbaudīt.')}

// Mākoņa testi un būve serverī notiek reizē. Izlaiž tikai tad, ja abi izdevušies.
const began=Date.now(),secs=()=>((Date.now()-began)/1000).toFixed(0).padStart(4)+' s  ';
const quote=s=>"'"+s.replaceAll("'","'\\''")+"'";
const ssh=line=>[...(to.port?['-p',to.port]:[]),to.host,line];
// Skriptu ņem no tā paša komita: servera mapē var būt atvērts sens zars.
const command=(...o)=>'cd '+quote(to.dir)+' && { [ -e .work/izlaide/.git ] || git worktree add -q --detach .work/izlaide gatavs; } && git -C .work/izlaide checkout -q --force --detach gatavs && node .work/izlaide/tools/izlaist.mjs gatavs '+o.join(' ');
const during=(name,cmd,args)=>new Promise(done=>{
  const child=spawn(cmd,args,{cwd:root,stdio:['ignore','pipe','pipe']});let out='';
  child.stdout.on('data',d=>out+=d);child.stderr.on('data',d=>out+=d);child.on('error',e=>out+=e);
  child.on('close',code=>{console.log(secs()+name+(code?': NEIZDEVĀS':': labi')+'\n'+out.trimEnd());done(code===0)});
});
// Mākoņa testu rezultāts šim komitam vai, ja tas ir tikai versijas komits, iepriekšējam. Repozitorijs ir publisks, tāpēc pieteikties nevajag.
async function test(){
  const repo=/github\.com[/:]([^/]+\/[^/]+?)(?:\.git)?$/.exec(git('remote','get-url','github'))?.[1];
  if(!repo){console.log('Git remote "github" nav GitHub adrese.');return false}
  const link='https://github.com/'+repo+'/actions';
  const before=git('rev-list','--parents','-n','1',commit).split(' ').slice(1);
  const base=before.length===1&&onlyVersion(git('diff','--name-only',before[0],commit).split('\n').filter(Boolean))?before[0]:null;
  // "Kas jauns" ir vienīgais, kas versijas komitā ir jauns. To pārbauda te, ap sekundi.
  if(base&&!await during('Kas jauns',process.execPath,['tools/testi.mjs','news']))return false;
  const ask=async sha=>{
    const r=await fetch('https://api.github.com/repos/'+repo+'/actions/workflows/testi.yml/runs?head_sha='+sha,{signal:AbortSignal.timeout(15000)});
    if(!r.ok)throw Error('GitHub atbild '+r.status);
    return (await r.json()).workflow_runs;
  };
  for(let last='';Date.now()-began<600000;await new Promise(r=>setTimeout(r,8000))){
    let state;
    try{state=verdict(...await Promise.all([ask(commit),...(base?[ask(base)]:[])]))}
    catch(e){if(last!==e.message)console.log(secs()+'mākoni nevar nolasīt, mēģina vēlreiz: '+(last=e.message));continue}
    if(state==='zaļi'){console.log(secs()+'mākoņa testi ir zaļi');return true}
    if(state==='iepriekš'){console.log(secs()+'mākoņa testi ir zaļi komitam '+base.slice(0,7)+', šis maina tikai versiju');return true}
    if(state==='sarkani'){console.log('Mākoņa testi nav zaļi: '+link);return false}
    if(state==='nav'&&Date.now()-began>90000){console.log('Mākonī šim komitam testu nav. Vispirms: git push github main');return false}
    if(last!=='gaida')console.log(secs()+'gaida mākoņa testus: '+(last='gaida',link));
  }
  console.log('Mākoņa testi 10 minūtēs nav beigušies: '+link);return false;
}
async function prepare(){
  // Sūta tieši šo komitu, arī ja main pa to laiku mainījies.
  if(!run('git',['push','--quiet','origin',commit+':refs/heads/gatavs']))stop('Zars gatavs nav nosūtīts. Ja serverī tas ir aizgājis citā virzienā, noskaidro kāpēc un neizmanto --force.');
  return during('serveris','ssh',ssh(command('--sagatavo','--parbaudits',...(only?[]:['--atri']))));
}
const [prepared,good]=await Promise.all([prepare(),test()]);
if(!good)stop('Bez zaļiem testiem neizlaiž. Dzīvā spēle nav mainīta.');
if(!prepared)stop('Serverī neizdevās. Dzīvā spēle nav mainīta.');
if(only){console.log(secs()+'Sagatavots, nav izlaists.');process.exit()}
if(!run('ssh',ssh(command('--parbaudits','--atri'))))stop('Serverī neizdevās, skaties ziņas augstāk.');
console.log(secs()+'Izlaists: '+commit.slice(0,7)+'.');
