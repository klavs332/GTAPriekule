// Pārbauda tools/izlaid.mjs no sākuma līdz galam pagaidu mapēs: "GitHub" un "serveris" te ir tukši vietējie repozitoriji.
// Īsto serveri un GitHub neaiztiek: gh, būve un tools/uz_serveri.mjs ir aizstāti.
import test,{after} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync,spawn} from 'node:child_process';
import {fileURLToPath,pathToFileURL} from 'node:url';
const tools=path.dirname(fileURLToPath(import.meta.url)),tmp=fs.mkdtempSync(path.join(os.tmpdir(),'izlaid-'));
after(()=>fs.rmSync(tmp,{recursive:true,force:true,maxRetries:20,retryDelay:100}));
const NOTES='src/updates.js',PAGE='Priekule.html';
const env=Object.fromEntries(Object.entries(process.env).filter(([k])=>!/^(GIT_|NODE_TEST|NODE_OPTIONS|GH_|GH$|REPO$)/i.test(k)));
Object.assign(env,{GIT_CONFIG_NOSYSTEM:'1',GIT_CONFIG_GLOBAL:path.join(tmp,'gitconfig'),GIT_TERMINAL_PROMPT:'0',GH:path.join(tmp,'gh.mjs'),REPO:'example/game'});
fs.writeFileSync(env.GIT_CONFIG_GLOBAL,'[core]\n\tautocrlf = false\n\teol = lf\n\tlogAllRefUpdates = true\n[gc]\n\tauto = 0\n[maintenance]\n\tauto = false\n[init]\n\tdefaultBranch = main\n');
const git=(cwd,args,input)=>execFileSync('git',args,{cwd,env,input,encoding:'utf8',stdio:['pipe','pipe','pipe']});
const lines=s=>s.split('\n').filter(Boolean);

// ---- Aizstājēji
const page=src=>Object.keys(src).filter(f=>/^src\/.*\.js$/.test(f)).sort().map(f=>src[f].replaceAll('\r','')).join('\n');
// Katrs aizstājējs atbild ar {status,stdout,stderr}. Pirmajā testā tie ir īsti procesi, pārējos preload.mjs tos izsauc uz vietas: katrs node process te maksā līdz pussekundei.
fs.writeFileSync(path.join(tmp,'stubs.mjs'),`import fs from 'node:fs';import {execFileSync,spawnSync} from 'node:child_process';
const real=execFileSync,bad=stderr=>({status:1,stdout:'',stderr}),good=(stdout='')=>({status:0,stdout,stderr:''});
export function build(){
 const {MOVE,TOGETHER,BUILD_FAIL}=process.env;
 if(BUILD_FAIL){fs.writeFileSync('Priekule.html','half');return bad('build broke')}
 fs.writeFileSync('Priekule.html',fs.readdirSync('src').filter(f=>f.endsWith('.js')).sort().map(f=>fs.readFileSync('src/'+f,'utf8').replaceAll('\\r','')).join('\\n'));
 if(MOVE&&!fs.existsSync(MOVE)){fs.writeFileSync(MOVE,'');real('git',['--git-dir=../github.git','update-ref','refs/heads/main','refs/heads/next'])}
 if(TOGETHER){fs.mkdirSync(TOGETHER,{recursive:true});fs.writeFileSync(TOGETHER+'/'+process.pid,'');
  for(const end=performance.now()+15000;fs.readdirSync(TOGETHER).length<2&&performance.now()<end;)Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0,20)}
 return good();
}
// Tie paši nosacījumi, ar kuriem atsakās īstais tools/uz_serveri.mjs.
export function deploy(args){
 const refused=s=>bad('DEPLOY REFUSED: '+s),git=(...a)=>real('git',a,{encoding:'utf8',stdio:['ignore','pipe','pipe']}).trim();
 if(args.length)return refused('arguments');
 const [branch,...dirty]=git('status','--porcelain','--branch').split('\\n');
 if(!/^## main(\\.\\.\\.|$)/.test(branch))return refused('not on main: '+branch);
 if(dirty.length)return refused('dirty '+dirty);
 const head=git('rev-parse','HEAD');
 if(spawnSync('git',['--git-dir=../github.git','merge-base','--is-ancestor',head,'main']).status)return refused('not on GitHub main');
 if(process.env.DEPLOY_FAIL)return refused('on demand');
 // Serveris lapu uzbūvē no jauna un salīdzina ar iekomitēto.
 build();if(git('status','--porcelain'))return refused('the page is not the one the server builds');
 try{git('push','--quiet','origin',head+':refs/heads/main')}catch(e){return refused('live has other commits '+e.stderr)}
 fs.appendFileSync('../deploys.log',head+'\\n');return good();
}
export function gh(args){
 const db=JSON.parse(fs.readFileSync('../gh.json','utf8')),base='repos/example/game/',what=args[1]?.startsWith(base)?args[1].slice(base.length):'';let m,out;
 if(db.down)return bad('error connecting to api.github.com');
 if(args[0]!=='api'||args.length!==2)out=null;
 else if(what==='actions/workflows/testi.yml/runs?branch=main&per_page=50')out={total_count:db.runs.length,workflow_runs:db.runs};
 else if(m=/^commits\\/([0-9a-f]{40})\\/statuses$/.exec(what))out=db.statuses[m[1]]||[];
 else if(m=/^pulls\\/(\\d+)$/.exec(what))out=db.pulls[m[1]];
 return out?good(JSON.stringify(out)):bad('gh: Not Found (HTTP 404) '+args.join(' '));
}
export const exit=r=>{process.stdout.write(r.stdout);process.stderr.write(r.stderr);process.exitCode=r.status};
`);
fs.writeFileSync(path.join(tmp,'preload.mjs'),`import cp from 'node:child_process';import {syncBuiltinESMExports} from 'node:module';
import {build,deploy,gh} from './stubs.mjs';
const {spawnSync,execFileSync}=cp,answer=(cmd,args)=>cmd!==process.execPath?null:args[0]===process.env.GH?gh(args.slice(1)):args[0]==='tools/build.mjs'?build():args[0]==='tools/uz_serveri.mjs'?deploy(args.slice(1)):null;
cp.spawnSync=(cmd,args,o)=>answer(cmd,args)||spawnSync(cmd,args,o);
cp.execFileSync=(cmd,args,o)=>{const r=answer(cmd,args);if(!r)return execFileSync(cmd,args,o);if(r.status)throw Object.assign(Error('Command failed'),r);return r.stdout};
syncBuiltinESMExports();
`);
fs.writeFileSync(env.GH,"import {gh,exit} from './stubs.mjs';exit(gh(process.argv.slice(2)));\n");
const build="import {build,exit} from '../../../stubs.mjs';exit(build());\n",deploy="import {deploy,exit} from '../../../stubs.mjs';exit(deploy(process.argv.slice(2)));\n";
// Tikai kamēr īstā tools/apraksts.mjs nav.
const describe=`export const nextVersion=v=>{const [a,b]=v.split('.');return a+'.'+(+b+1)};
export const entry=(prs,{version})=>' '+JSON.stringify({title:prs.map(p=>p.title).join(', ')||'Labojumi',changes:[['Spēle',...prs.map(p=>p.body)]]}).replace('{',"{version:'"+version+"',date:'25.12.2026.',")+',\\n';
`;
// Pulkstenis pēc 10 minūtēm: cits izlaidējs sen vairs nestrādā.
const later=path.join(tmp,'later.mjs');
fs.writeFileSync(later,`const D=Date,by=600000;globalThis.Date=class extends D{constructor(...a){a.length?super(...a):super(D.now()+by)}static now(){return D.now()+by}};`);
const LATER={LATER:'1'};

// ---- Vēsture, ko raksta tieši repozitorijā (viens git izsaukums vienam PR)
const data=s=>'data '+Buffer.byteLength(s)+'\n'+s+'\n';
function write(repo,commits){
 let s='';commits.forEach((c,i)=>{
  const who=' Test <test@example.com> '+Math.floor(Date.now()/1000-(c.ago??3600))+' +0000\n';
  s+='commit '+c.ref+'\nmark :'+(i+1)+'\nauthor'+who+'committer'+who+data(c.msg)+(c.from?'from '+c.from+'\n':'')+(c.merge?'merge '+c.merge+'\n':'');
  for(const [f,text] of Object.entries(c.files))s+='M 100644 inline '+f+'\n'+data(text);
  s+='\n';
 });
 return lines(git(repo,['fast-import','--quiet'],s+commits.map((_,i)=>'get-mark :'+(i+1)+'\n').join('')));
}
const read=(repo,ref='main')=>{
 const names=lines(git(repo,['ls-tree','-r','--name-only',ref])).filter(f=>f.startsWith('src/')||f===PAGE),out=execFileSync('git',['cat-file','--batch'],{cwd:repo,env,input:names.map(f=>ref+':'+f+'\n').join('')});
 const src={};let at=0;
 for(const f of names){const nl=out.indexOf(10,at),size=+out.toString('utf8',at,nl).split(' ')[2];src[f]=out.toString('utf8',nl+1,nl+1+size);at=nl+size+2}
 return src;
};
const notes=async text=>(await import('data:text/javascript;base64,'+Buffer.from(text).toString('base64'))).updates;
const entry=(v,title)=>` {version:'${v}',date:'25.12.2026.',title:'${title}',changes:[\n  ['Spēle','${title}']\n ]}`;

// ---- Kopīgais sākums: 1.50 ir dzīvajā un GitHub
const start=path.join(tmp,'start');
{
 const files={'.gitignore':'node_modules/\n.work/\n','.gitattributes':'* text=auto\nPriekule.html -text -diff\n','tools/build.mjs':build,'tools/uz_serveri.mjs':deploy,'tools/testi.mjs':'// Kas jauns te ir labs.\\n','src/game.js':'export const game=1;\n',
  [NOTES]:'// Kas jauns: jaunākā versija augšā.\nexport const updates=[\n'+entry('1.50','Audi S4')+',\n'+entry('1.49','Līgo trase')+'\n];\n'};
 const take=f=>{if(files['tools/'+f])return;const real=path.join(tools,f),s=files['tools/'+f]=f==='apraksts.mjs'&&!fs.existsSync(real)?describe:fs.readFileSync(real,'utf8').replaceAll('\r','');for(const m of s.matchAll(/^import\s[^;]*?['"]\.\/([\w-]+\.mjs)['"]/gm))take(m[1])};
 for(const f of ['izlaid.mjs','makonis.mjs','apraksts.mjs'])take(f);
 files[PAGE]=page(files);
 for(const r of ['github','origin']){fs.mkdirSync(start+'/'+r+'.git',{recursive:true});git(start+'/'+r+'.git',['init','-q','--bare','--template='])}
 write(start+'/github.git',[{ref:'refs/heads/main',msg:'Versija 1.50\n',files}]);
 git(start+'/github.git',['push','-q','../origin.git','main']);
 for(const c of ['a','b']){
  git(start,['clone','-q','--template=','-o','github','github.git',c]);
  for(const x of [['remote','set-url','github','../github.git'],['remote','add','origin','../origin.git'],['config','user.name','Test'],['config','user.email','test@example.com'],['config','priekule.izlaide','true'],['fetch','-q','origin']])git(start+'/'+c,x);
 }
}

let boxes=0;
function box(){
 const dir=path.join(tmp,'box'+ ++boxes),hub=dir+'/github.git',live=dir+'/origin.git',db={runs:[],statuses:{},pulls:{}},green=new Set,checked=new Set,made=[];
 fs.cpSync(start,dir,{recursive:true});green.add(fs.readFileSync(hub+'/refs/heads/main','utf8').trim());
 const save=()=>fs.writeFileSync(dir+'/gh.json',JSON.stringify(db));save();
 const b={dir,hub,live,db,save,made,green,
  /** state: 'pr' (tested at the PR), 'success', 'failure', 'busy' or 'none'. */
  state(sha,state){
   db.runs=db.runs.filter(r=>r.head_sha!==sha);
   if(state==='pr')db.statuses[sha]=[{context:'testi-pr',state:'success'}];
   else if(state!=='none')db.runs.unshift({head_sha:sha,head_branch:'main',event:'push',status:state==='busy'?'in_progress':'completed',conclusion:state==='busy'?null:state});
   if(state==='pr'||state==='success')green.add(sha);
   save();
  },
  pr(n,state='pr',to='main'){
   const files={['src/p'+n+'.js']:'export const p'+n+'='+n+';\n'};
   const [branch,sha]=write(hub,[{ref:'refs/heads/pr'+n,msg:'Darbs '+n+'\n',from:'refs/heads/main^0',files},{ref:'refs/heads/'+to,msg:'Merge pull request #'+n+' from klavs332/pr'+n+'\n\nDarbs '+n+'\n',from:'refs/heads/main^0',merge:':1',files}]);
   db.pulls[n]={number:n,title:'Jaunums'+n+' spēlē',body:'Spēlētājs redzēs jaunumu'+n+' uz ceļa.',state:'closed',merged:true,merge_commit_sha:sha,user:{login:'klavs332'}};
   if(to==='main')made.push(branch,sha);b.state(sha,state);return sha;
  },
  /** A version commit another releaser pushed to GitHub but did not deploy. */
  version(v,ago,wrong){
   const src=read(hub);src[NOTES]=src[NOTES].replace('updates=[\n',()=>'updates=[\n'+entry(v,'Cita sesija')+',\n');
   const [sha]=write(hub,[{ref:'refs/heads/main',msg:'Versija '+v+'\n',from:'refs/heads/main^0',ago,files:{[NOTES]:src[NOTES],[PAGE]:wrong||page(src)}}]);made.push(sha);return sha;
  },
  run(extra={},clone='a',...args){
   const load=[...(extra.LATER?[later]:[]),...(extra.REAL?[]:[path.join(tmp,'preload.mjs')])].map(f=>'--import='+pathToFileURL(f).href);
   return new Promise(done=>{
    const p=spawn(process.execPath,[...load,'tools/izlaid.mjs',...args],{cwd:dir+'/'+clone,env:{...env,...extra},stdio:['ignore','pipe','pipe']});let out='';
    const slow=setTimeout(()=>{out+='\nTIMEOUT';p.kill()},45000);
    p.stdout.on('data',d=>out+=d);p.stderr.on('data',d=>out+=d);p.on('close',code=>{clearTimeout(slow);done({code,out})});
   });
  },
  tip:repo=>fs.readFileSync(repo+'/refs/heads/main','utf8').trim(),
  tipsEver:repo=>lines(fs.readFileSync(repo+'/logs/refs/heads/main','utf8')).map(l=>l.split(' ')[1]).reverse(),
  tips:()=>b.tip(hub)+' '+b.tip(live),
  deploys:()=>fs.existsSync(dir+'/deploys.log')?lines(fs.readFileSync(dir+'/deploys.log','utf8')):[],
  /** Everything in a clone that a person could miss: commit, branch, index and files. */
  folder:(clone='a')=>{const at=dir+'/'+clone,all={};for(const f of fs.readdirSync(at,{recursive:true})){const g=f.replaceAll('\\','/');if(!g.startsWith('.git/')&&g!=='.git'&&fs.statSync(at+'/'+g).isFile())all[g]=fs.readFileSync(at+'/'+g,'utf8')}
   return {all,head:git(at,['log','-1','--format=%H %D','HEAD','--decorate-refs=refs/heads/*']),status:git(at,['status','--porcelain'])}},
  /** Always true, whatever happened; then exactly which PRs and versions are live and shared. */
  async check(prs,versions,shared=versions){
   for(const repo of [hub,live]){
    const parents=new Map(lines(git(repo,['rev-list','--all','--reflog','--parents'])).map(l=>{const [c,...p]=l.split(' ');return [c,p]}));
    const past=tip=>{const seen=new Set([tip]);for(const c of seen)for(const p of parents.get(c)||[])seen.add(p);return seen};
    const moves=b.tipsEver(repo);
    for(let i=1;i<moves.length;i++)assert.ok(past(moves[i-1]).has(moves[i]),path.basename(repo)+' main was rewritten');
    if(repo===hub){const all=past(moves[0]);for(const c of [...made,b.tip(live),...b.deploys()])assert.ok(all.has(c),'commit lost from GitHub main: '+c)}
   }
   // Every commit that has ever been live: its game code is a green commit, only the notes and the page are new.
   for(const tip of new Set(b.tipsEver(live))){
    if(checked.has(tip))continue;checked.add(tip);
    const log=git(live,['log','--first-parent','-m','--name-only','--format=%x01%H',tip]).split('\x01').slice(1).map(lines);
    if(!green.has(tip))assert.deepEqual(log[0].slice(1).sort(),[PAGE,NOTES],'a version commit changes exactly two files');
    const code=log.find(([sha,...files])=>green.has(sha)||files.some(f=>f!==NOTES&&f!==PAGE));
    assert.ok(code&&green.has(code[0]),'untested code went live: '+code?.[0]);
   }
   const now=read(live);assert.equal(now[PAGE],page(now),'the live page is built from the live sources');
   assert.deepEqual(Object.keys(now).map(f=>/^src\/p(\d+)\.js$/.exec(f)?.[1]).filter(Boolean).map(Number),prs,'live PRs');
   const ours=await notes(now[NOTES]),theirs=await notes(git(hub,['show','main:'+NOTES]));
   assert.deepEqual(ours.map(u=>u.version),[...versions,'1.50','1.49'],'live versions');
   assert.deepEqual(theirs.map(u=>u.version),[...shared,'1.50','1.49'],'GitHub versions');
   assert.equal(lines(git(hub,['log','--full-history','--no-merges','--format=%H','main','--',NOTES])).length,shared.length+1,'one commit per version on GitHub main');
   return ours;
  },
  clean(clone='a'){assert.equal(git(dir+'/'+clone,['status','--porcelain']),'','clean tree');assert.equal(git(dir+'/'+clone,['branch','--show-current']).trim(),'main')}
 };
 return b;
}
const ok=(r,code=0)=>assert.equal(r.code,code,'exit code\n'+r.out);
const about=(u,yes,no=[])=>{const s=JSON.stringify(u),has=n=>new RegExp('aunum\\p{L}*'+n+'(?!\\d)','u').test(s);for(const n of yes)assert.ok(has(n),'the notes tell about PR '+n+': '+s);for(const n of no)assert.ok(!has(n),'the notes must not tell about PR '+n+': '+s)};

const all=[],it=(name,f)=>all.push([name,f]);
it('releases green work, then has nothing to do; leftover notes and page are restored',async b=>{
 b.pr(1);b.pr(2,'success');
 for(const f of [NOTES,PAGE])fs.writeFileSync(b.dir+'/a/'+f,'leftover');
 ok(await b.run({REAL:'1'}));const [u]=await b.check([1,2],['1.51']);about(u,[1,2]);b.clean();
 assert.equal(b.tip(b.hub),b.tip(b.live),'no merge commit when main did not move');
 const before=b.tips();ok(await b.run());assert.equal(b.tips(),before);assert.equal(b.deploys().length,1);
});
it('releases the green commit under untested ones, and those later',async b=>{
 b.pr(1);const two=b.pr(2,'busy');
 ok(await b.run());about((await b.check([1],['1.51']))[0],[1],[2]);b.clean();
 b.state(two,'success');ok(await b.run());about((await b.check([1,2],['1.52','1.51']))[0],[2],[1]);
 b.pr(3);b.pr(4,'none');ok(await b.run());about((await b.check([1,2,3],['1.53','1.52','1.51']))[0],[3],[1,2,4]);b.clean();
});
it('never releases red work, but does not let it block the green',async b=>{
 b.pr(1,'failure');const before=b.tips();ok(await b.run());assert.equal(b.tips(),before,'only red');
 b.pr(2);b.pr(3,'failure');ok(await b.run());await b.check([1,2],['1.51']);
 const after=b.tips();ok(await b.run());assert.equal(b.tips(),after,'red on top of live');
});
it('does nothing when nothing is new, or nothing is tested',async b=>{
 const before=b.tips();ok(await b.run());assert.equal(b.tips(),before);
 b.pr(1,'none');const waiting=b.tips();ok(await b.run());assert.equal(b.tips(),waiting);
 await b.check([],[]);assert.deepEqual(b.deploys(),[]);
});
it('leaves a young version commit to the other releaser, finishes an old one unchanged, but only when tested',async b=>{
 const one=b.pr(1),v=b.version('1.51',20),before=b.tips();
 ok(await b.run());assert.equal(b.tips(),before,'the other releaser is working');
 b.db.statuses={};b.state(one,'busy');b.green.delete(one);await b.run(LATER);assert.equal(b.tips(),before,'untested');
 b.state(one,'success');ok(await b.run(LATER));assert.equal(b.tip(b.live),v);assert.equal(b.tip(b.hub),v);await b.check([1],['1.51']);
});
it('an old version commit of red code does not block a green fix for ever',async b=>{
 b.pr(1,'failure');b.version('1.51',900);b.pr(2);
 ok(await b.run());ok(await b.run(LATER));
 const now=read(b.live);assert.ok(now['src/p2.js'],'the green fix on top is never released');
});
it('finishes an old version commit when newer work is already on top',async b=>{
 b.pr(1);b.version('1.51',900);b.pr(2);
 for(let i=0;i<2;i++)ok(await b.run(LATER));
 about((await b.check([1,2],['1.52','1.51']))[0],[2],[1]);
});
it('GitHub main moves between the fetch and the push',async b=>{
 b.pr(1);const two=b.pr(2,'none','next');
 ok(await b.run({MOVE:b.dir+'/moved'}));assert.ok(fs.existsSync(b.dir+'/moved'));
 b.made.push(two);await b.check([1],['1.51']);b.clean();
 b.state(two,'success');ok(await b.run());await b.check([1,2],['1.52','1.51']);
});
it('a failed build changes nothing, a failed deploy is finished without a second version',async b=>{
 b.pr(1);b.pr(2,'busy');const before=b.tips();
 ok(await b.run({BUILD_FAIL:'1'}),1);assert.equal(b.tips(),before);
 ok(await b.run({DEPLOY_FAIL:'1'}),1);await b.check([],[],['1.51']);
 ok(await b.run(LATER));await b.check([1],['1.51']);b.clean();
});
it('a version with a wrongly built page is built again under the same number',async b=>{
 b.pr(1);b.version('1.51',900,'wrong page');const before=b.tips();
 ok(await b.run(LATER));assert.notEqual(b.tips(),before);assert.equal(b.tip(b.live),b.tip(b.hub));
 const now=read(b.live);assert.equal(now['Priekule.html'],page(now));assert.match(now[NOTES],/version:'1\.51'/);assert.doesNotMatch(now[NOTES],/version:'1\.52'/);b.clean();
});
it('--versija on GitHub makes the version and does not touch the server',async b=>{
 const old=b.tip(b.live);b.pr(1);b.pr(2,'busy');
 ok(await b.run({},'a','--versija'));assert.equal(b.tip(b.live),old);assert.deepEqual(b.deploys(),[]);
 let now=read(b.hub);assert.match(now[NOTES],/version:'1\.51'/);const made=b.tips();
 ok(await b.run({},'a','--versija'));assert.equal(b.tips(),made,'nothing new is green');
 b.pr(3);ok(await b.run({},'a','--versija'));now=read(b.hub);assert.match(now[NOTES],/version:'1\.52'/);assert.equal(b.tip(b.live),old);
});
it('a live lock stops it, a stale or broken one does not',async b=>{
 b.pr(1);const lock=b.dir+'/a/.work/izlaid.lock',before=b.tips();fs.mkdirSync(path.dirname(lock),{recursive:true});
 fs.writeFileSync(lock,String(process.pid));let r=await b.run();ok(r);assert.match(r.out,/cits izlaiž/);assert.equal(b.tips(),before);assert.equal(fs.readFileSync(lock,'utf8'),String(process.pid),'the lock of another stays');
 fs.writeFileSync(lock,'');r=await b.run({BUILD_FAIL:'1'});ok(r,1);assert.doesNotMatch(r.out,/cits izlaiž/);
 const dead=spawn(process.execPath,['-e','']);await new Promise(d=>dead.on('close',d));
 fs.writeFileSync(lock,String(dead.pid));ok(await b.run());await b.check([1],['1.51']);
});
it('refuses a clone that is not marked for releasing, and changed files; both keep the work',async b=>{
 b.pr(1);const a=b.dir+'/a',before=b.tips();
 git(a,['config','--unset','priekule.izlaide']);fs.writeFileSync(a+'/'+NOTES,'my unsaved notes');
 let was=b.folder();ok(await b.run(),1);assert.deepEqual(b.folder(),was);
 git(a,['config','priekule.izlaide','true']);git(a,['restore',NOTES]);fs.writeFileSync(a+'/src/game.js','mine');
 was=b.folder();ok(await b.run(),1);assert.deepEqual(b.folder(),was);assert.equal(b.tips(),before);
});
it('--raksti only prints, also in an unmarked clone with unsaved work',async b=>{
 b.pr(1);const a=b.dir+'/a';git(a,['config','--unset','priekule.izlaide']);git(a,['switch','-qc','work']);
 fs.writeFileSync(a+'/'+NOTES,'my unsaved notes');fs.writeFileSync(a+'/src/game.js','mine');fs.writeFileSync(a+'/new.txt','new');
 const was=b.folder(),before=b.tips(),r=await b.run({},'a','--raksti');
 ok(r);assert.match(r.out,/1\.51/);about(r.out,[1]);assert.deepEqual(b.folder(),was);assert.equal(b.tips(),before);assert.deepEqual(b.deploys(),[]);
});
it('an untracked file, which the deploy refuses, leaves no half-made release',async b=>{
 b.pr(1);const before=b.tips(),file=b.dir+'/a/mine.txt';fs.writeFileSync(file,'mine');
 const r=await b.run();assert.equal(fs.readFileSync(file,'utf8'),'mine');
 if(r.code)assert.equal(b.tips(),before,'a version was pushed that cannot be deployed\n'+r.out);else await b.check([1],['1.51']);
});
it('refuses when live has work GitHub does not, and when GitHub cannot be asked',async b=>{
 b.pr(1);b.db.down=true;b.save();const before=b.tips();ok(await b.run(),1);assert.equal(b.tips(),before);
 b.db.down=false;b.save();
 write(b.live,[{ref:'refs/heads/main',msg:'Tikai serverī\n',from:'refs/heads/main^0',files:{'src/live.js':'1\n'}}]);
 const ahead=b.tips();ok(await b.run(),1);assert.equal(b.tips(),ahead);
});
it('works in a checkout with Windows line ends',async b=>{
 const a=b.dir+'/a';git(a,['config','core.autocrlf','true']);git(a,['rm','-rq','--cached','.']);git(a,['reset','-q','--hard']);
 assert.match(fs.readFileSync(a+'/'+NOTES,'utf8'),/\r\n/);
 b.pr(1);ok(await b.run());await b.check([1],['1.51']);b.clean();assert.doesNotMatch(read(b.live)[NOTES],/\r/);
 assert.doesNotMatch(fs.readFileSync(a+'/src/game.js','utf8')+fs.readFileSync(a+'/'+NOTES,'utf8'),/\r/,'the page is built from the same bytes as on the server');
});
for(const busy of [false,true])it('two releasers at once make one version'+(busy?', also under untested work':''),async b=>{
 b.pr(1);if(busy)b.pr(2,'busy');const both={TOGETHER:b.dir+'/together'};
 // Dažādi komitu laiki: vienādi komiti slēptu sadursmi.
 const rs=await Promise.all([b.run(both,'a'),b.run({...both,GIT_COMMITTER_DATE:Math.floor(Date.now()/1000-9)+' +0000'},'b')]);
 assert.ok(fs.readdirSync(both.TOGETHER).length>=2,'both built at the same time');
 for(const r of rs)assert.doesNotMatch(r.out,/TIMEOUT/);
 ok(await b.run(LATER,'b'));
 await b.check([1],['1.51']);
});
test('Releasing',{concurrency:4},t=>Promise.all(all.map(([name,f])=>t.test(name,()=>f(box())))));
