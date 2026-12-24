// Aizsūta pārbaudītu main uz serveri un tur to izlaiž. Darbojas arī Windows.
//   node tools/uz_serveri.mjs --sagatavo   serveris pārbauda un uzbūvē, bet neizlaiž
//   node tools/uz_serveri.mjs              izlaiž dzīvajā spēlē
// Servera adrese un mape nāk no git remote "origin".
import {execFileSync,spawnSync} from 'node:child_process';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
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

// Windows npm ir .cmd fails, to var palaist tikai caur čaulu.
if(!run('npm test',[],{shell:true}))stop('Testi neizgāja. Nekas nav nosūtīts.');

// Sūta tieši pārbaudīto komitu, arī ja main pa to laiku mainījies.
if(!run('git',['push','origin',commit+':refs/heads/gatavs']))stop('Zars gatavs nav nosūtīts. Ja serverī tas ir aizgājis citā virzienā, noskaidro kāpēc un neizmanto --force.');

const quote=s=>"'"+s.replaceAll("'","'\\''")+"'";
const command='cd '+quote(to.dir)+' && node tools/izlaist.mjs gatavs'+(only?' --sagatavo':'');
if(!run('ssh',[...(to.port?['-p',to.port]:[]),to.host,command]))stop('Serverī neizdevās, skaties ziņas augstāk.');
console.log(only?'Sagatavots, nav izlaists.':'Izlaists: '+commit.slice(0,7)+'.');
