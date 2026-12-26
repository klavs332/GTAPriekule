// Strādā spēles serverī: ik pēc 10 s paskatās, vai GitHub main ir jauna versija, un izlaiž to. Uzstāda server/sargs.sh.
//   node tools/serveris.mjs            skatās un izlaiž
//   node tools/serveris.mjs --raksti   vienreiz pasaka, ko darītu, un neko nemaina
// GitHub servera atslēgu nav, un serverim nav GitHub atslēgu: repozitorijs ir publisks, un serveris to tikai lasa.
// Izlaiž tikai versijas komitu, kura spēles kods GitHub ir zaļš. Lapu uzbūvē pats un salīdzina ar iekomitēto (tools/izlaist.mjs).
import {execFileSync,spawnSync} from 'node:child_process';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {onlyVersion,tester} from './makonis.mjs';

/** Ko izlaist: {commit} vai {wait: iemesls, again: vai mēģināt vēlreiz bez jauna komita}. `git` un `api` kā tools/makonis.mjs. */
export function next(git,api,live,main){
  const commit=git('log','-1','--no-merges','--grep=^Versija [0-9]','--format=%H',live+'..'+main,'--','Priekule.html');
  if(!commit)return {wait:'jaunas versijas nav'};
  const name=git('log','-1','--format=%s',commit).split(':')[0];
  // Citādi pazustu tas, kas dzīvajā jau ir.
  if(git('merge-base',live,commit)!==live)return {wait:name+' neturpina dzīvo versiju'};
  if(!onlyVersion(git('diff','--name-only',commit+'^1',commit).split('\n').filter(Boolean)))return {wait:name+' maina ne tikai versiju'};
  const state=tester(git,api)(commit,api('actions/workflows/testi.yml/runs?branch=main&per_page=50').workflow_runs);
  return state==='zaļi'||state==='iepriekš'?{commit,name}:{wait:name+': testi '+state,again:state!=='sarkani'};
}

/** Gaida, kamēr serverī neviens nebrauc kopīgās sacīkstēs: restarts tās pārtrauktu. Ne ilgāk par `most` sekundēm, un negaida, ja serveris neatbild.
 *  `races` pasaka, cik sacīkšu tagad notiek. Atbild, cik sekundes gaidīja. */
export const WAIT=1200;
export async function quiet(races,{most=WAIT,every=2,say=()=>{},pause=s=>new Promise(r=>setTimeout(r,s*1000))}={}){
  for(let waited=0;;waited+=every){
    let n=0;try{n=await races()}catch{}
    if(!(n>0)||waited>=most)return waited;
    if(!waited)say('Notiek sacīkstes ('+n+'), gaidu līdz tās beidzas');
    await pause(every);
  }
}

async function guard(show){
  const here=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),REPO='klavs332/GTAPriekule',URL='https://github.com/'+REPO+'.git',REF='refs/izlaide/main';
  // Dzīvās spēles repozitorijs, arī ja šis fails ir tā worktree.
  const root=path.dirname(execFileSync('git',['rev-parse','--path-format=absolute','--git-common-dir'],{cwd:here,encoding:'utf8'}).trim());
  const git=(...a)=>execFileSync('git',a,{cwd:root,encoding:'utf8',maxBuffer:1<<28,timeout:180000,stdio:['ignore','pipe','pipe'],env:{...process.env,GIT_TERMINAL_PROMPT:'0'}}).trim();
  const api=what=>JSON.parse(execFileSync('curl',['-fsS','-m','20','https://api.github.com/repos/'+REPO+'/'+what],{encoding:'utf8',maxBuffer:1<<26,stdio:['ignore','pipe','pipe']}));
  const pause=s=>new Promise(r=>setTimeout(r,s*1000));
  let seen='',bad=0,last='';const say=s=>{if(s!==last)console.log(last=s)};
  for(;;){
    let rest=10;
    try{
      const main=git('ls-remote',URL,'refs/heads/main').split('\t')[0],live=git('rev-parse','refs/heads/main');
      if(main&&main+live!==seen){
        git('fetch','--quiet',URL,'+refs/heads/main:'+REF);
        const now=git('rev-parse',REF),todo=next(git,api,live,now);
        if(show)return console.log(todo.commit?'izlaistu '+todo.name+' '+todo.commit.slice(0,7):todo.wait);
        if(todo.commit){
          say('Izlaiž '+todo.name+' '+todo.commit.slice(0,7));
          const at=path.join(root,'.work/izlaide');
          git('-C',at,'checkout','--quiet','--force','--detach',todo.commit);
          const r=spawnSync(process.execPath,[at+'/tools/izlaist.mjs',todo.commit,'--parbaudits','--atri'],{cwd:root,encoding:'utf8',timeout:600000+WAIT*1000});
          if(r.status!==0)throw Error('Neizdevās, dzīvajā ir iepriekšējā versija:\n'+((r.stdout||'')+(r.stderr||'')).trim().split('\n').slice(-8).join('\n'));
          console.log('DZĪVAJĀ '+todo.name);
          // Citādi to pašu versiju izlaistu bez gala un iztērētu GitHub jautājumus.
          if(git('rev-parse','refs/heads/main')!==todo.commit)throw Error(todo.name+' ir dzīvajā, bet main servera mapē nav pabīdīts. Pabīdi ar roku: git merge --ff-only '+todo.commit.slice(0,7));
          return; // systemd palaiž no jauna, un tad strādā arī jaunais šī faila kods
        }
        say(todo.wait);
        // Bez pieteikšanās GitHub ļauj 60 jautājumus stundā.
        if(todo.again)rest=120;else seen=now+live;
      }
      bad=0;
    }catch(e){
      if(show)throw e;
      say(String(e.stderr||'').trim()||e.message);rest=Math.min(900,30*2**Math.min(bad++,5));
    }
    await pause(rest);
  }
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)await guard(process.argv.includes('--raksti'));
