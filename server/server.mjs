// NFS Priekule: serves the game and relays car positions between players.
// Node.js 18 or newer, no packages. PORT, HOST and GAME can be set in the environment.
// The leaderboards are kept in the folder STATE_DIRECTORY. Without it they live only as long as the server runs,
// and fill up again as the players come back: every page sends its own records. Accounts need the folder and are off without it.
import {spawn} from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import {monitorEventLoopDelay} from 'node:perf_hooks';
import {pipeline} from 'node:stream';
import v8 from 'node:v8';
import vm from 'node:vm';
import zlib from 'node:zlib';
import {createHash,randomBytes,scrypt,timingSafeEqual} from 'node:crypto';
import {fileURLToPath,pathToFileURL} from 'node:url';

const KINDS=new Set(['bmw','golf','bora','golf3','golf3t','gc8','gsx','c5','civic','xc60','e91','e46t','cls500','t5','s4','audi80','passat','b6','a4','tt','superb','e36','e39','e90','m4','g63']);
// The server ships without the game's car models or career saves. Validate
// possible drivetrains here. The garage checks ownership and fitted 4Motion.
const AWD=new Set(['gc8','gsx','s4','a4','audi80','tt','superb','g63']),RWD=new Set(['c5','bmw','e91','e46t','cls500','e36','e39','e90','m4']);
export function raceCar(kind,drive){
 if(!KINDS.has(kind)||kind==='t5')return false;
 if(drive==='AWD'&&(kind==='golf'||kind==='bora'))return true;
 return drive===(AWD.has(kind)?'AWD':RWD.has(kind)?'RWD':'FWD');
}
const LIMIT={room:16,rooms:200,listed:50,grid:8,sockets:800,address:48,message:1024,late:4096,rate:40,flood:1000,quiet:30000,empty:600000,mission:3000};
/** Every leaderboard, by the key under which the page keeps the player's own record (src/leaders.js). A result outside from..to
 * did not come from the game. `more`: the bigger result is the better one, otherwise it is a time and the smaller one is. */
export const BOARDS=Object.fromEntries(Object.entries({'ligo.main':{from:25,to:3600},'ligo.joker':{from:25,to:3600},'ligo.gonka':{from:120,to:900}}).flatMap(([k,limits])=>[[k,limits],[k+'.ziema',limits]]));
/** The chat everyone hears, whatever room they are in (src/world-chat.js). The last messages wait in memory for those who come later.
 * `each` and `address`: how many messages one page and one address may send in ten seconds. */
export const CHAT={length:160,keep:40,age:3600000,each:5,address:20};
/** Races of the players (src/together.js), in milliseconds: how long others may join, from the start signal to green, for those behind the first one home, and at most.
 * `ask`: how long somebody may think about a stake in a drag, `again`: how long he has peace from the same player after a no,
 * `close`: how long after the first finish of a drag the other one's time may still be on its way here. */
export const MEET={gather:20000,pick:15000,ask:30000,again:30000,close:600,count:5000,late:60000,most:900000};
const TOP=20,SHOWN=100,BODY=4096,PLAYERS=5000,POSTS=30;
const round=(v,n)=>Math.round(v*n)/n;
/** The smallest delay of the last five to ten seconds, which marks how far apart two clocks are (also in src/net.js). A phone that slept has another one. */
function quickest(){
  let from=-Infinity,now=Infinity,before=Infinity;
  return (lag,at)=>{
    if(Math.abs(lag-Math.min(now,before))>1500)from=-Infinity,now=before=Infinity;
    if(at-from>5000){before=now;now=lag;from=at}else now=Math.min(now,lag);
    return Math.min(now,before);
  };
}

// Match src/extent.js without requiring the game files on standalone servers.
const validPosition=(x,z)=>x>=-6000&&x<=7800&&z<=6000&&z>=(x<=-3000?-7500:-6000);

/** Cleans a pose, or returns null when it could not come from the game. The flags also say what the engine does, see src/engine-word.js. */
export function cleanPose(p){
  if(!Array.isArray(p)||p.length!==7||!p.every(Number.isFinite))return null;
  const [x,z,dir,speed,steer,slip,flags]=p;
  if(!validPosition(x,z)||Math.abs(speed)>130||Math.abs(dir)>100||Math.abs(steer)>2||Math.abs(slip)>4)return null;
  return [round(x,100),round(z,100),round(dir,1000),round(speed,100),round(steer,100),round(slip,1000),flags&0xffffff];
}
const plain=(s,length)=>(typeof s==='string'?s:'').normalize('NFC').replace(/[^\p{L}\p{N} ._-]/gu,'').replace(/\s+/g,' ').trim().slice(0,length).trim();
export const cleanName=s=>plain(s,16)||'Viesis';
/** What a room is called in the list. '' when its maker gave no name. */
export const cleanTitle=s=>plain(s,24);
/** Colour id, tenths of rust and, when there is light under the car, its id. The page knows the colours; an unknown one is the factory colour there. */
const cleanId=id=>typeof id==='string'&&/^[a-z]{1,12}$/.test(id)?id:null;
/** After it the height of the air suspension, -10 to 10, the inches the wheels are bigger, -2 to 2 and the id of the body kit. What is as from the factory or unknown is left out. */
const level=(n,most)=>Number.isInteger(n)&&Math.abs(n)<=most?n||0:0;
const cleanTail=(neon,height,rims,kit,style,color,offset,rear)=>rear!==null&&rear!==offset?[neon,height,rims,kit,style,color,offset,rear]:offset?[neon,height,rims,kit,style,color,offset]:color?[neon,height,rims,kit,style,color]:style?[neon,height,rims,kit,style]:kit?[neon,height,rims,kit]:rims?[neon,height,rims]:height?[neon,height]:neon?[neon]:[];
export const cleanLook=l=>Array.isArray(l)?[cleanId(l[0]),Number.isInteger(l[1])&&l[1]>=0&&l[1]<=10?l[1]:0,...cleanTail(cleanId(l[2]),level(l[3],10),level(l[4],2),cleanId(l[5]),cleanId(l[6]),cleanId(l[7]),level(l[8],4),Number.isInteger(l[9])&&Math.abs(l[9])<=4?l[9]:null)]:[null,0];
/** What a player has written: one line, no invisible characters except those that hold an emoji together, no towers of accents. '' if nothing is left. */
export const cleanText=s=>(typeof s==='string'?s:'').normalize('NFC').replace(/[\p{Cc}\p{Zl}\p{Zp}]/gu,' ').replace(/[^\P{C}\u200d]/gu,'').replace(/(\p{M}{2})\p{M}+/gu,'$1').replace(/\s+/g,' ').trim().slice(0,CHAT.length).replace(/[\ud800-\udbff]$/,'').trim();
export const cleanRoom=s=>typeof s==='string'&&/^[A-Z0-9]{3,8}$/.test(s)?s:null;

/** Who has the game open right now. A page repeats its id every 20 seconds (src/live.js); one that has gone silent is forgotten. */
export function presence({quiet=50000,most=5000,perAddress=24,clock=()=>performance.now()}={}){
  const seen=new Map(),badges=new Map();
  const sweep=()=>{const now=clock();for(const [id,p] of seen)if(now-p.at>quiet)seen.delete(id)};
  return {
    // Only the authenticated chat socket can mark its page. An older socket may close after reconnect.
    badge(id,socketId){if(typeof id==='string'&&/^[a-z0-9]{12}$/.test(id))badges.set(id,socketId)},
    unbadge(id,socketId){if(badges.get(id)===socketId)badges.delete(id)},
    count(){sweep();return seen.size},
    /** Everyone's name and car, whoever asks comes first and is marked with 1. The ids stay here. */
    who(id){
      sweep();const own=seen.get(id),row=(p,me=0)=>badges.has(p.id)?[p.name,p.kind,me,true]:me?[p.name,p.kind,me]:[p.name,p.kind];
      return [...own?[row(own,1)]:[],...[...seen.values()].filter(p=>p!==own).map(p=>row(p))].slice(0,SHOWN);
    },
    here(id,address,name='Viesis',kind=null){
      sweep();
      if(!seen.has(id)){
        if(seen.size>=most)return;
        let n=0;for(const p of seen.values())if(p.address===address)n++;
        if(n>=perAddress)return;
      }
      seen.set(id,{id,at:clock(),address,name,kind});
    },
    gone(id){seen.delete(id)}
  };
}

/** The results of all players. `folder` is where they are kept, nothing is written without it. */
export function leaderboards(folder){
  const file=folder&&path.join(folder,'tabula.json'),players=new Map();let timer=null;
  const better=(board,a,b)=>BOARDS[board].more?a>b:a<b;
  const fits=(board,r)=>Object.hasOwn(BOARDS,board)&&Array.isArray(r)&&Number.isFinite(r[0])&&r[0]>=BOARDS[board].from&&r[0]<=BOARDS[board].to;
  if(file)try{
    for(const [key,p] of Object.entries(JSON.parse(fs.readFileSync(file,'utf8')).players))players.set(key,{name:cleanName(p.name),results:p.results});
  }catch(e){
    // A damaged file must not stop the game. It is put aside, for a person to look at.
    if(e.code!=='ENOENT'){console.error('Rezultātu tabulu nevar nolasīt: '+e.message);try{fs.renameSync(file,file+'.bojats')}catch{}players.clear()}
  }
  function flush(){
    if(!timer)return;clearTimeout(timer);timer=null;
    try{fs.writeFileSync(file+'.jauns',JSON.stringify({players:Object.fromEntries(players)}));fs.renameSync(file+'.jauns',file)}
    catch(e){console.error('Rezultātu tabulu nevar saglabāt: '+e.message)}
  }
  /** The id is a secret of the player's browser, so neither the file nor other players get to see it. */
  const keyOf=id=>createHash('sha256').update(id).digest('base64url').slice(0,22);
  return {
    flush,
    /** What a page sent. False if there is nothing in it to go by. */
    put({id,name,results}={}){
      if(typeof id!=='string'||!/^[A-Za-z0-9_-]{16,40}$/.test(id)||typeof name!=='string'||!/[\p{L}\p{N}]/u.test(name))return false;
      const key=keyOf(id),old=players.get(key),p=old||{name:'',results:{}};let changed=false;
      for(const [board,r] of Object.entries(results&&typeof results==='object'?results:{}))if(fits(board,r)){
        const value=round(r[0],100);
        if(!p.results[board]||better(board,value,p.results[board][0])){p.results[board]=[value,KINDS.has(r[1])?r[1]:null];changed=true}
      }
      if(!old&&(!changed||players.size>=PLAYERS))return true;
      if(p.name!==cleanName(name)){p.name=cleanName(name);changed=true}
      players.set(key,p);
      if(changed&&file)timer??=setTimeout(flush,1000);
      return true;
    },
    /** The best of every board, and the place of the player with this id. `same`: somebody else already has this name. */
    show(id,name){
      const own=typeof id==='string'?keyOf(id):'',boards={};
      for(const board of Object.keys(BOARDS)){
        const all=[...players].filter(([,p])=>p.results[board]).sort(([,a],[,b])=>a.results[board][0]===b.results[board][0]?0:better(board,a.results[board][0],b.results[board][0])?-1:1);
        boards[board]={count:all.length,place:all.findIndex(([key])=>key===own)+1,top:all.slice(0,TOP).map(([,p])=>[p.name,...p.results[board]])};
      }
      const like=s=>s.toLocaleLowerCase('lv'),wanted=name&&like(cleanName(name));
      return {boards,same:!!wanted&&[...players].some(([key,p])=>key!==own&&like(p.name)===wanted)};
    }
  };
}

/** The long frames of all players, added up by day, version and kind of computer (src/hitch-count.js). Nothing in it says whose page it was.
 * `columns`: of the frame times, as in EDGES there; `posts`: reports a minute from one address; `days` and `rows`: how much is kept;
 * `names`, `places`, `cards`: how many of them one row holds, the rest go together. Anybody can read and send them, so every word is checked. */
export const HITCH={columns:14,body:6144,posts:6,days:21,rows:1200,names:160,places:60,cards:40,seconds:1200};
/** The graphics card without the driver around it. Only what is known by its name gets into the file. */
export function cardFamily(name){
  if(typeof name!=='string')return 'nav zināma';
  if(/SwiftShader|llvmpipe|Basic Render/i.test(name))return 'bez videokartes';
  const m=/(?:RTX|GTX|GT|MX) ?\d{3,4}(?: ?(?:Ti|Super|Laptop))*|Radeon(?:\(TM\)|\(R\))? ?(?:RX |Pro |R\d |HD |Vega |\d{3}M)[ \w]{0,12}|Radeon|Arc(?:\(TM\))? \w{4,5}|(?:Iris|UHD|HD)[ \w()]{0,6} Graphics(?: \d{3,4})?|Apple (?:M\d+(?: (?:Pro|Max|Ultra))?|GPU(?: \d{3,4}x\d{3,4})?)|Adreno(?: \(TM\))? \d{3,4}|Mali-\w{2,6}|Xclipse \d{3,4}|PowerVR \w[ \w]{0,12}/i.exec(name.slice(0,300).replace(/Direct3D.*|OpenGL.*|\(0x.*|\/PCI.*/i,''));
  return m?m[0].replace(/\((?:TM|R)\)/gi,'').replace(/\s+/g,' ').trim():'cita';
}
export const browserOf=agent=>[[/iPhone|iPad|CriOS|FxiOS/,'iOS'],[/Edg/,'Edge'],[/OPR\//,'Opera'],[/SamsungBrowser/,'Samsung'],[/Firefox\//,'Firefox'],[/Chrome\//,'Chrome'],[/Safari\//,'Safari']].find(([like])=>like.test(agent||''))?.[1]||'cits';
export function hitchSums(folder,{clock=()=>Date.now()}={}){
  const file=folder&&path.join(folder,'ravieni.json'),rows=new Map();let timer=null;
  const day=()=>new Date(clock()).toISOString().slice(0,10),keyOf=r=>[r.diena,r.versija,r.grafika,r.telefons,r.ziema,r.parluks].join('|');
  if(file)try{for(const r of JSON.parse(fs.readFileSync(file,'utf8')).rows)rows.set(keyOf(r),{...r,c:new Map(r.c),p:new Map(r.p),k:new Map(r.k)})}
  catch(e){if(e.code!=='ENOENT'){console.error('Rāvienu skaitītāju nevar nolasīt: '+e.message);rows.clear()}}
  const show=()=>[...rows.values()].map(r=>({...r,c:[...r.c],p:[...r.p],k:[...r.k]}));
  function flush(){
    if(!timer)return;clearTimeout(timer);timer=null;
    try{fs.writeFileSync(file+'.jauns',JSON.stringify({rows:show()}));fs.renameSync(file+'.jauns',file)}catch(e){console.error('Rāvienu skaitītāju nevar saglabāt: '+e.message)}
  }
  const whole=(v,most)=>Number.isInteger(v)&&v>=0&&v<=most;
  /** The last number of a row is the largest one, all others are added. */
  function add(map,key,most,values,largest=false){
    if(!map.has(key)&&map.size>=most)key='pārējais';
    const old=map.get(key);
    map.set(key,old?values.map((v,i)=>largest&&i===values.length-1?Math.max(old[i],v):Math.round(((old[i]||0)+v)*10)/10):values);
  }
  return {
    flush,show,
    /** False if it did not come from the game. */
    put(m,agent){
      if(!m||typeof m!=='object'||!/^\d{1,3}\.\d{1,5}$/.test(m.versija)||!['poor','light','medium','full','ultra','ultraplus'].includes(m.grafika))return false;
      const {s,n,h,c,p}=m,ms=s*1000;
      if(!Number.isFinite(s)||s<1||s>HITCH.seconds||!whole(n,s*400)||!Array.isArray(h)||h.length!==HITCH.columns||!h.every(v=>whole(v,n))||h.reduce((a,b)=>a+b,0)!==n)return false;
      if(!Array.isArray(c)||c.length>24||!c.every(r=>Array.isArray(r)&&r.length===4&&typeof r[0]==='string'&&/^[\p{Ll}\p{Lu}\d .,-]{1,60}$/u.test(r[0])&&whole(r[1],n)&&whole(r[2],ms)&&whole(r[3],ms)))return false;
      if(!Array.isArray(p)||p.length>12||!p.every(r=>Array.isArray(r)&&r.length===4&&Number.isInteger(r[0])&&Number.isInteger(r[1])&&validPosition(r[0],r[1])&&whole(r[2],n)&&whole(r[3],ms)))return false;
      // The game's own milliseconds, and the picture when it was sent: how sharp, how far one sees and whether every second frame is left out, in per cent.
      const {j=0,b=[]}=m,told=Array.isArray(b)&&b.length===3;if(!whole(j,ms*2)||!Array.isArray(b)||b.length&&!told||!b.every(v=>whole(v,100)))return false;
      const row={diena:day(),versija:m.versija,grafika:m.grafika,telefons:!!m.telefons,ziema:!!m.ziema,parluks:browserOf(agent),lapas:0,s:0,n:0,h:Array(HITCH.columns).fill(0),c:new Map(),p:new Map(),k:new Map()},key=keyOf(row);
      const old=rows.get(key)||row;
      old.lapas++;old.s=Math.round((old.s+s)*10)/10;old.n+=n;h.forEach((v,i)=>{old.h[i]+=v});
      for(const [name,...sums] of c)add(old.c,name,HITCH.names,sums,true);
      for(const [x,z,...sums] of p)add(old.p,x+','+z,HITCH.places,sums);
      add(old.k,cardFamily(m.karte),HITCH.cards,[s,c.reduce((a,r)=>a+r[1],0),c.reduce((a,r)=>a+r[2],0),...told?[s,j,...b.map(v=>v*s)]:[0,0,0,0,0]]);
      rows.delete(key);rows.set(key,old); // the oldest are the first to go
      const past=new Date(clock()-HITCH.days*864e5).toISOString().slice(0,10);
      for(const [k,r] of rows)if(r.diena<past||rows.size>HITCH.rows)rows.delete(k);
      if(file){timer??=setTimeout(flush,30000);timer.unref?.()}
      return true;
    }
  };
}

/** Accounts that carry the progress from one device to another (src/account.js). Nobody checks whose the e-mail is and nothing is
 * ever sent to it: it is only the name of the account. The file does not hold it either, just its digest and that of the password.
 * `tries`: how often a minute one address may sign in or up; `fresh`: how many accounts it may open in an hour;
 * `wrong`: how many wrong passwords one account takes in ten minutes; `calls`: everything one address asks in a minute. */
export const ACCOUNT={size:220000,most:5000,devices:10,history:20,password:8,tries:12,fresh:12,wrong:20,calls:240,waiting:20};
export const cleanEmail=s=>{const t=typeof s==='string'?s.normalize('NFC').trim().toLowerCase():'';return t.length<=254&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(t)?t:null};
const digest=s=>createHash('sha256').update(s).digest('hex');
const same=(a,b)=>{const x=Buffer.from(a,'hex'),y=Buffer.from(b,'hex');return x.length===y.length&&timingSafeEqual(x,y)};
// Cosmetic only. Match the same account keys as the save files; never publish email addresses.
const developers=new Set(["7d4bc54088a09817ea59688b398a5e0295fb4dd4e0ac5c129a19a40657ee5404","63b8e56bb21efcb67e2b7f51a831b61312d856a8e885c664c79ce6b477f0e75f","69658e741f29433f830cf63f0b2049a314f7b835320db9c762ebaf5b9b74f16c"]);
export function accounts(folder,badges=developers){
  const tickets=new Map();
  function takeBadge(ticket){
    const t=tickets.get(ticket);if(!t)return false;
    tickets.delete(ticket);
    try{return t.until>Date.now()&&!!load(t.key)?.tokens.includes(t.own)}catch{return false}
  }
  const dir=folder&&path.join(folder,'konti');let count=0,line=Promise.resolve(),waiting=0;
  const tries=new Map(),fresh=new Map(),calls=new Map(),wrong=new Map(),more=(map,key)=>{const n=(map.get(key)||0)+1;map.set(key,n);return n};
  if(dir)try{fs.mkdirSync(dir,{recursive:true,mode:0o700});count=fs.readdirSync(dir).filter(f=>f.endsWith('.json')).length}
  catch(e){console.error('Kontu mapi nevar atvērt: '+e.message)}
  const fileOf=key=>path.join(dir,key+'.json');
  /** Null when there is no such account. A file that cannot be read is an error, not a free place. */
  const load=key=>{try{return JSON.parse(fs.readFileSync(fileOf(key),'utf8'))}catch(e){if(e.code==='ENOENT')return null;throw e}};
  const store=(key,a)=>{const f=fileOf(key);fs.writeFileSync(f+'.jauns',JSON.stringify(a),{mode:0o600});fs.renameSync(f+'.jauns',f)};
  /** One at a time: each takes 16 MB and a while. Null when too many wait already. */
  function hashed(password,salt){
    if(waiting>=ACCOUNT.waiting)return null;
    waiting++;
    const job=line.then(()=>new Promise((ok,no)=>scrypt(password.normalize('NFC'),salt,32,{N:16384,r:8,p:5},(e,b)=>e?no(e):ok(b.toString('hex')))));
    line=job.catch(()=>{}).then(()=>{waiting--});return job;
  }
  const isMark=m=>typeof m==='string'&&/^[a-z0-9]{8,24}$/.test(m);
  const cleanData=d=>d&&typeof d==='object'&&!Array.isArray(d)&&Object.keys(d).length<=400&&Object.entries(d).every(([k,v])=>/^[\w.-]{1,60}$/.test(k)&&typeof v==='string')?d:null;
  const shown=a=>({mark:a.mark,history:a.history,data:a.data});
  function device(key,a){const secret=randomBytes(32).toString('hex');a.tokens=[...a.tokens,digest(secret)].slice(-ACCOUNT.devices);return key+'.'+secret}
  function mark(a,m){a.mark=m.mark;a.history=[...a.history,m.mark].slice(-ACCOUNT.history);a.data=m.data;a.at=Date.now()}
  return {
    takeBadge,minute(){tries.clear();calls.clear();for(const [id,t] of tickets)if(t.until<=Date.now())tickets.delete(id)},tenMinutes(){wrong.clear()},hour(){fresh.clear()},
    /** Answers [status, body]. */
    async ask(m,address){
      if(!dir)return [503,{}];
      if(!m||typeof m!=='object')return [400,{}];
      if(more(calls,address)>ACCOUNT.calls)return [429,{}];
      if(m.do==='jauns'||m.do==='ienakt'){
        const email=cleanEmail(m.email),password=m.password,anew=m.do==='jauns';
        if(!email||typeof password!=='string'||password.length>200||anew&&(password.length<ACCOUNT.password||!isMark(m.mark)||!cleanData(m.data)))return [400,{}];
        if(more(tries,address)>ACCOUNT.tries)return [429,{}];
        const key=digest(email);
        if(anew){
          if(load(key))return [409,{}];
          if(count>=ACCOUNT.most)return [503,{}];
          if(more(fresh,address)>ACCOUNT.fresh)return [429,{}];
          const salt=randomBytes(16).toString('hex'),hash=await hashed(password,salt);if(!hash)return [429,{}];
          if(load(key))return [409,{}]; // two at once
          const a={salt,hash,tokens:[],history:[]},token=device(key,a);mark(a,m);store(key,a);count++;
          return [200,{token,mark:a.mark}];
        }
        if((wrong.get(key)||0)>=ACCOUNT.wrong)return [429,{}];
        // An unknown e-mail takes just as long as a wrong password.
        const known=load(key),hash=await hashed(password,known?.salt||'00');if(!hash)return [429,{}];
        if(!known||!same(hash,known.hash)){more(wrong,key);return [403,{}]}
        const a=load(key),token=device(key,a);store(key,a);
        return [200,{token,...shown(a)}];
      }
      const [,key,secret]=/^([0-9a-f]{64})\.([0-9a-f]{64})$/.exec(typeof m.token==='string'?m.token:'')||[];
      const a=key&&load(key),own=a&&digest(secret);
      if(!a||!a.tokens.some(t=>same(t,own)))return [401,{}];
      if(m.do==='zime'){
        if(!badges.has(key))return [200,{}];
        const ticket=randomBytes(24).toString('hex');
        tickets.set(ticket,{key,own,until:Date.now()+30000});
        return [200,{ticket}];
      }
      if(m.do==='lasit')return [200,shown(a)];
      if(m.do==='iziet'){a.tokens=a.tokens.filter(t=>t!==own);store(key,a);return [200,{}]}
      if(m.do==='glabat'){
        if(!isMark(m.mark)||!cleanData(m.data)||!Array.isArray(m.bases))return [400,{}];
        // Another device has saved in the meantime: the page decides what to do, nothing is overwritten here.
        if(!m.bases.includes(a.mark))return [409,shown(a)];
        mark(a,m);store(key,a);return [200,{mark:a.mark}];
      }
      return [400,{}];
    }
  };
}

function frame(data,opcode=1){
  const body=Buffer.from(data),n=body.length;
  const head=n<126?Buffer.from([0x80|opcode,n]):n<65536?Buffer.from([0x80|opcode,126,n>>8,n&255]):null;
  if(!head)throw new RangeError('message too long');
  return Buffer.concat([head,body]);
}

const assetId=bytes=>createHash('sha256').update(bytes).digest('base64url').slice(0,20);
/** Takes the game page apart: a small page, the code and the data, see tools/build.mjs. Null when it is another kind of page.
 * A file is its bytes, or while the page is big, where they are in it: [from, to, 1 if as base64, 2 if also packed]. */
function pieces(page){
  const open='<script type="text/plain" class="dati" data-id="',end='</script>',files=new Map(),pieces=[];
  let at=0;
  for(;;){
    const from=page.indexOf(open,at);if(from<0)break;
    const text=page.indexOf('>',from)+1,to=page.indexOf(end,text);
    const id=page.toString('latin1',from+open.length,page.indexOf('"',from+open.length));
    if(!text||to<0||!/^[\w-]{20}$/.test(id))return null;
    files.set('/d/'+id,[text,to,page.subarray(from,text).includes(' data-packed=')?2:1]);
    pieces.push(page.subarray(at,text));at=to;
  }
  const game=page.lastIndexOf('<script>/*spele*/'),to=page.indexOf(end,game);
  if(!files.size||game<at||to<0)return null;
  const url='/d/'+assetId(page.subarray(game+8,to))+'.js';
  pieces.push(page.subarray(at,game),Buffer.from('<script>loadGame("'+url+'")'),page.subarray(to));
  // The offline page carries both covers. Online, <picture> fetches just the one that fits and keeps it across releases.
  const shell=Buffer.concat(pieces).toString().replace(/data:image\/webp;base64,([A-Za-z0-9+/=]+)/g,(_,text)=>{
    const image=Buffer.from(text,'base64'),path='/d/'+assetId(image)+'.webp';
    files.set(path,image);
    return path;
  });
  return {shell:Buffer.from(shell),files:new Map([[url,[game+8,to,0]],...files])};
}
function plainBytes(file,cut){
  if(!Array.isArray(file))return file;
  const [from,to,as]=file,bytes=cut(from,to);if(!as)return bytes;
  const data=Buffer.from(bytes.toString('latin1'),'base64');
  return as===2?zlib.inflateRawSync(data):data;
}
/** The same with the bytes of every file. */
export function split(page){
  const apart=pieces(page);if(!apart)return null;
  return {shell:apart.shell,files:new Map([...apart.files].map(([url,file])=>[url,plainBytes(file,(a,b)=>page.subarray(a,b))]))};
}
const brotli=(data,quality)=>new Promise((ok,no)=>zlib.brotliCompress(data,{params:{[zlib.constants.BROTLI_PARAM_QUALITY]:quality,[zlib.constants.BROTLI_PARAM_SIZE_HINT]:data.length}},(e,b)=>e?no(e):ok(b)));
function cutOf(fd,from,to){
  const b=Buffer.allocUnsafeSlow(to-from);
  for(let n=0;n<b.length;){const got=fs.readSync(fd,b,n,b.length-n,from+n);if(!got)throw Error('Priekule.html ir mainīts');n+=got}
  return b;
}
const gains=(data,bytes)=>bytes.length<data.length*.97; // pictures and sounds are packed already, trying harder gives nothing
/** Never leaves half a file under its real name. */
async function keep(at,bytes,quick){await fs.promises.writeFile(at+'.jauns',bytes);await fs.promises.rename(at+'.jauns',at);return {path:at,size:bytes.length,quick}}
/** The name of a file is the checksum of what is in it. Kept files are sent for days, so a wrong one must never get there. */
const right=(at,data)=>{if(!path.basename(at).startsWith(assetId(data)))throw Error('Faila '+path.basename(at)+' saturs neatbilst nosaukumam');return data};
/** What the process of `outside` does: the page is its standard input, for every finished file it writes a line. */
async function packer(quality,jobs){
  for(const [from,to,text,quickAt,at] of jobs){
    const data=right(at,plainBytes([from,to,text],(a,b)=>cutOf(0,a,b))),bytes=await brotli(data,quality),quick=quality<11&&gains(data,bytes);
    await keep(quick?quickAt:at,bytes,quick);process.stdout.write(bytes.length+' '+(quick?1:0)+'\n');
  }
}
/** How long the files of earlier versions stay, in milliseconds, and how much they may take on the disk. */
export const KEPT={time:3*86400000,size:400e6};
/** The files of a split page, compressed: quickly at first, then thoroughly, one at a time. With a `folder` they are kept there:
 * a restart does not compress them again, the memory stays free, and a page that was opened before a release still gets the files
 * of its own version. Without it they wait in memory. `fd` is the open page, closed here in the end. */
function shelf(files,fd,folder){
  const dir=folder&&path.join(folder,'faili'),cut=(from,to)=>cutOf(fd,from,to),ready=new Map(),old=new Map(),names=new Set([...files.keys()].map(url=>url.slice(3)));
  let stopped=false;const children=new Set();
  const touch=()=>{const now=new Date();for(const f of ready.values())if(f.path)try{fs.utimesSync(f.path,now,now)}catch{}};
  if(dir)try{
    fs.mkdirSync(dir,{recursive:true});
    // `<name>.br` is final, `<name>.5.br` was made in a hurry.
    const list=fs.readdirSync(dir).map(f=>{const at=path.join(dir,f),stat=fs.statSync(at),[,name,quick]=/^([\w-]{20}(?:\.js|\.webp)?)(\.5)?\.br$/.exec(f)||[];return {path:at,size:stat.size,at:stat.mtimeMs,name,quick:!!quick}});
    const best=new Map(list.filter(f=>!f.quick).map(f=>[f.name,f]));let room=KEPT.size;
    for(const f of list.sort((a,b)=>b.at-a.at)){
      const own=names.has(f.name),spare=!f.name||!f.size||f.quick&&best.has(f.name);
      if(spare||!own&&(Date.now()-f.at>KEPT.time||(room-=f.size)<0))fs.rmSync(f.path,{force:true});
      else(own?ready:old).set('/d/'+f.name,f);
    }
    touch();
  }catch(e){console.error('Saspiesto failu mapi nevar lietot: '+e.message)}
  const nameOf=(url,quality)=>path.join(dir,url.slice(3)+(quality<11?'.5':'')+'.br');
  async function pack(url,quality){
    const data=plainBytes(files.get(url),cut),bytes=await brotli(data,quality),quick=quality<11&&gains(data,bytes);
    if(dir)try{right(url,data);return await keep(nameOf(url,quick?5:11),bytes,quick)}catch(e){console.error('Saspiesto failu nevar saglabāt: '+e.message)}
    return {bytes,size:bytes.length,quick};
  }
  /** The same in a process of its own that ends right after. The compressor takes up to 150 MB, and inside the server that memory did
   * not come back: the service went over MemoryMax and was killed again and again. It also lets the players' messages go first. */
  const outside=(urls,quality,tell)=>new Promise((ok,no)=>{
    if(stopped||!urls.length)return ok();
    const jobs=urls.map(url=>[...files.get(url),nameOf(url,5),nameOf(url,11)]);
    const own=spawn(process.execPath,[fileURLToPath(import.meta.url),'--saspied',String(quality),JSON.stringify(jobs)],{stdio:[fd,'pipe','inherit']});
    children.add(own);try{os.setPriority(own.pid,quality<11?0:10)}catch{}
    let text='',n=0;own.stdout.setEncoding('utf8').on('data',s=>{
      text+=s;for(let at;(at=text.indexOf('\n'))>=0;text=text.slice(at+1)){const [size,quick]=text.slice(0,at).split(' ').map(Number);tell(urls[n],{path:jobs[n][quick?3:4],size,quick:!!quick});n++}
    });
    own.on('error',no);own.on('close',code=>{children.delete(own);code||n<urls.length?no(Error('saspiešana beidzās ar '+code)):ok()});
  });
  const waiting=new Map(),coming=new Map(),tell=(url,f)=>{ready.set(url,f);waiting.get(url)?.(f)};
  for(const url of files.keys())if(!ready.has(url))coming.set(url,new Promise(ok=>waiting.set(url,ok)));
  (async()=>{
    await null; // first the whole page leaves the memory, see createServer
    const missing=[...coming.keys()],big=missing.filter(url=>dir&&Array.isArray(files.get(url)));
    await outside(big,5,tell).catch(e=>{if(!stopped)console.error(e.message)});
    for(const url of missing)if(!stopped&&!ready.has(url))tell(url,await pack(url,5));
    for(const url of files.keys())if(!stopped&&ready.get(url).quick){
      if(ready.get(url).path&&Array.isArray(files.get(url)))await outside([url],11,tell).catch(e=>{if(!stopped)console.error(e.message)}); // the quick copy stays
      else ready.set(url,await pack(url,11));
    }
  })().catch(e=>{if(!stopped)console.error(e)}).finally(()=>fs.closeSync(fd));
  return {touch,stop(){stopped=true;for(const c of children)c.kill()},get:url=>ready.get(url)||coming.get(url)||old.get(url)};
}

/** Gives the memory of the whole page back at once. Node does not know that the service may take only so much, and would keep it for minutes. */
let tidy=()=>{};try{v8.setFlagsFromString('--expose-gc');tidy=vm.runInNewContext('gc')}catch{} // without it the memory comes back later
/** The page as it is sent. The page itself is some 90 MB, so it does not stay in memory: `folder` or the memory holds only compressed copies. */
function load(game,folder){
  const fd=fs.openSync(game,'r');let page=fs.readFileSync(fd);const apart=pieces(page);
  // Files packed from another build, or damaged ones, are ignored.
  const packed=(ext,unpack)=>{try{const b=fs.readFileSync(game+ext);return unpack(b,{maxOutputLength:page.length}).equals(page)?b:null}catch{return null}};
  const whole=b=>({size:b.length,send:res=>res.end(b)});
  // The end of a gzip file tells the checksum and the length: no need to unpack it on a small server, or to hold it in memory.
  const gz=()=>{
    if(!zlib.crc32){const b=packed('.gz',zlib.gunzipSync);return b&&whole(b)}
    let file;
    try{
      file=fs.openSync(game+'.gz','r');const {size}=fs.fstatSync(file),ends=Buffer.alloc(10);
      fs.readSync(file,ends,0,2,0);fs.readSync(file,ends,2,8,Math.max(0,size-8));
      if(size>18&&ends.readUInt16BE(0)===0x1f8b&&ends.readUInt32LE(2)===zlib.crc32(page)&&ends.readUInt32LE(6)===page.length)
        return {size,send:to=>pipeline(fs.createReadStream('',{fd:file,autoClose:false,start:0}),to,()=>{})}; // open as long as the server runs
    }catch{}
    if(file!==undefined)fs.closeSync(file);return null;
  };
  // The icon lives in the page, so there is no extra file to install.
  const icon=page.toString('latin1',0,200000).match(/rel="icon" href="data:image\/png;base64,([A-Za-z0-9+/=]+)"/);
  const br=apart?zlib.brotliCompressSync(apart.shell):packed('.br',zlib.brotliDecompressSync);
  let files=null;if(apart)files=shelf(apart.files,fd,folder);else fs.closeSync(fd);
  // Browsers that take Brotli get the small page and keep the rest. Others, and curl, get everything in one file.
  const sent={icon:icon&&Buffer.from(icon[1],'base64'),size:page.length,hash:assetId(page),files,br:br&&whole(br),gzip:gz()||whole(zlib.gzipSync(page,{level:9}))};
  page=null; // the functions above would hold it
  return sent;
}
const accepts=(header,name)=>(header||'').split(',').some(e=>{const [n,q]=e.split(';').map(s=>s.trim());return n.toLowerCase()===name&&!/^q=0(\.0*)?$/i.test(q||'')});

// The same app, including when Edge needs the explicit console link on every launch.
const manifest=(start_url,display)=>JSON.stringify({id:'/',start_url,scope:'/',name:'NFS Priekule',short_name:'NFS Priekule',lang:'lv',display,background_color:'#131417',theme_color:'#131417',
  icons:[{src:'/icon.png',sizes:'512x512',type:'image/png',purpose:'any'}]});
const MANIFEST=manifest('/','standalone'),XBOX_MANIFEST=manifest('/?xbox','fullscreen');

// tools/pack.mjs writes the radio index here and the MP3 bytes to the unused
// whole-page .br slot of a split release. Local development uses muzika/ directly.
const radio=/*RADIO*/{};
/** The MP3 files in `muzika/` next to the game. Rescanned every minute, so new files appear without a restart. */
function muzika(game,packed){
  const dir=path.join(path.dirname(game),'muzika');
  // A standalone copy may have been installed without its matching radio archive.
  if(Object.keys(packed).length){
    let fd;
    try{
      fd=fs.openSync(game+'.br','r');
      const size=fs.fstatSync(fd).size;
      if(cutOf(fd,0,7).toString()!=='RADIO1\n'||Object.values(packed).some(s=>s.offset+s.size>size))packed={};
    }catch{packed={}}finally{if(fd!==undefined)fs.closeSync(fd)}
  }
  let list=[],at=0;
  function scan(){
    at=Date.now();
    const files=new Set(Object.keys(packed));
    try{
      for(const f of fs.readdirSync(dir,{withFileTypes:true}))if(f.isFile()&&/\.mp3$/i.test(f.name))files.add(f.name);
    }catch{}
    list=[...files].sort().map(file=>({
      file,name:file.replace(/(?:\.instrumental)?\.mp3$/i,'').replace(/[_-]+/g,' '),
      style:/\.instrumental\.mp3$/i.test(file)?'bezvokala':'vokals'
    }));
  }
  scan();
  return {
    list(){if(Date.now()-at>60000)scan();return list},
    /** Serve a song by the address in the list. Returns false when it is not there. Whatever a stranger asks for must not throw: that would stop the server for everybody. */
    serve(address,req,res){
      let name;try{name=decodeURIComponent(address)}catch{return false}
      if(!this.list().some(s=>s.file===name))return false;
      const song=packed[name],range=req.headers.range;
      const full=song?game+'.br':path.join(dir,name),offset=song?.offset??0;
      let size=song?.size;
      if(!song){
        let stat;try{stat=fs.statSync(full)}catch{return false}
        if(!stat.isFile())return false;
        size=stat.size;
      }
      let start=0,end=size-1;
      res.setHeader('Content-Type','audio/mpeg');
      res.setHeader('Accept-Ranges','bytes');
      res.setHeader('Cache-Control','public, max-age=86400');
      if(range){
        const m=range.match(/bytes=(\d+)-(\d*)/);
        if(!m){res.writeHead(416,{'Content-Range':'bytes */'+size}).end();return true}
        start=parseInt(m[1]);if(m[2])end=Math.min(parseInt(m[2]),size-1);
        if(start>end){res.writeHead(416,{'Content-Range':'bytes */'+size}).end();return true}
        res.writeHead(206,{'Content-Range':'bytes '+start+'-'+end+'/'+size,'Content-Length':end-start+1});
      }else res.writeHead(200,{'Content-Length':size});
      if(req.method==='HEAD'||!size)return res.end(),true;
      pipeline(fs.createReadStream(full,{start:start+offset,end:end+offset}),res,()=>{});
      return true;
    }
  };
}

/** The old address and the new one. PARCELTS=1 (server/domens.sh) makes the old one send everybody on. */
export const MOVE={from:'priekule.autobums.lv',to:'https://nfspriekule.lv'};
// The server is deployed as one file. Keep the whole intro here so the old address needs no game assets.
function driveThroughTunnel(still){
  const canvas=document.querySelector('canvas'),ctx=canvas.getContext('2d');
  if(!ctx)return;
  const car=document.querySelector('#car'),start=performance.now();
  const flames=document.querySelector('#flames');
  let w,h,sky,road;
  function resize(){
    const scale=Math.min(devicePixelRatio,1600/innerWidth,1500/innerHeight);
    w=canvas.width=Math.round(innerWidth*scale);h=canvas.height=Math.round(innerHeight*scale);
    ctx.translate(w/2,h*.61);
    sky=ctx.createRadialGradient(0,0,0,0,0,h*.53);
    sky.addColorStop(0,'#ffecb4');sky.addColorStop(.08,'#ff793d');sky.addColorStop(.28,'#774051');
    sky.addColorStop(.56,'#1b2b44');sky.addColorStop(1,'#060914');
    road=ctx.createLinearGradient(0,0,0,h*.4);
    road.addColorStop(0,'#ff9b56');road.addColorStop(.18,'#573041');road.addColorStop(.5,'#182036');road.addColorStop(1,'#050813');
  }
  resize();addEventListener('resize',resize);
  function line(color,width,x,y,u,v){
    ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.stroke();
  }
  const ramp=x=>Math.min(1,Math.max(0,x));
  function frame(now){
    const t=still?3:(now-start)/1000,boost=ramp((t-.93)/1.35),exit=ramp((t-4.32)/.93);
    const distance=t*.32+boost*boost*1.1+Math.max(0,t-2.28)*2.75;
    const size=Math.min(innerWidth*.88,innerHeight*.82)*(.51+.49*(1-boost)**3-.51*exit**3);
    const fire=Math.sin(boost*Math.PI)+Math.sin(exit*Math.PI);
    flames.style.opacity=fire;
    flames.setAttribute('transform','translate(0 207) scale(1 '+fire*(1+.13*Math.sin(t*84))+')');
    car.style.width=size+'px';
    const drift=still?0:Math.sin(3*t-1.5)*(1-ramp(t/3));
    car.style.transform='translate('+(-50+10*drift)+'%,-34%) rotate('+drift*4+'deg)';
    ctx.fillStyle=sky;ctx.fillRect(-w/2,-h,w,h);
    ctx.fillStyle=road;ctx.fillRect(-w/2,0,w,h);
    // Road markings and the illuminated ribs of the tunnel, projected towards the viewer.
    for(const side of [-1,1]){
      ctx.save();ctx.scale(side,1);
      const far=Math.max(w,h);
      for(const y of [-.84,-.74,-.47,-.22,-.16,-.10,.09,.13,.17,.3]){
        line('#10152266',h*.01,0,0,far,far*y);
      }
      for(let i=32;i>=0;i--){
        const z=i+1-(distance%1),x=h*.81/z,y=x*.15;
        if(x>far*3)continue;
        ctx.globalAlpha=Math.min(1,5/z);
        line('#070b1799',x*.043,x,y,x,-x*.58);
        line('#0c112099',x*.043,x,-x*.58,x*.69,-x*.89);
        line('#0c112099',x*.043,x*.69,-x*.89,0,-x*.89);
        const next=x*z/(z+.64);
        for(const [a,b,color] of [[.45,-.89,'#a8e8ff'],[1,-.38,'#66cfff'],[1,.06,'#ff6c21'],[.93,.15,'#ff9748'],[.48,.15,'#b4d7ed']]){
          ctx.globalAlpha*=.14;
          line(color,x*.054,x*a,x*b,next*a,next*b);
          ctx.globalAlpha*=6;
          line(color,x*.012,x*a,x*b,next*a,next*b);
          line('#fff',x*.003,x*a,x*b,next*a,next*b);
          ctx.globalAlpha=Math.min(1,5/z);
        }
        line('#ff793755',x*.04,x*.99,y*1.25,x*.96,y*1.65);
      }
      // Light trails stretch on acceleration.
      for(let i=1;i<=86;i++){
        const f=(i*.618+distance*.21)%1,x=far*f*f,slope=Math.sin(i*37)*.68+.03;
        ctx.globalAlpha=f*(.25+.65*boost);
        line(i%3?'#ff8b47':'#bdeaff',.5+i%4*.00075*h,x,x*slope,x*(1.02+boost*.16),x*slope*(1.02+boost*.16));
      }
      // Sparks leave the tyres on launch and fade as they fly past the camera.
      for(let i=1;i<=65;i++){
        const f=(i*.397+t*(.8+i%6*.12))%1,x=size*w/innerWidth*.32+f*f*far*.7;
        const y=h*.117+f*h*(.16+.2*Math.sin(i*51));
        ctx.globalAlpha=(1-f)*Math.min(1,fire+boost*.6);
        line(i%3?'#ff8b21':'#fff3ba',1+i%3,x,y,x+f*h*.065,y+f*h*.014);
      }
      ctx.restore();
    }
    // A burst of light as the car heads into the tunnel.
    if((boost>0&&boost<1)||exit>0){
      ctx.fillStyle='rgba(255,215,163,'+(.34*Math.sin(boost*Math.PI)**6+.95*exit**6)+')';
      ctx.fillRect(-w/2,-h,w,h*2);
    }
    if(!still&&t<5.6)requestAnimationFrame(frame);
  }
  frame(start);
}

const moveIntro=host=>`
<style>
*{box-sizing:border-box}
body{margin:0;background:#060813;color:white;font:700 14px Arial,sans-serif;overflow:hidden}
canvas,.shade{position:fixed;inset:0;width:100%;height:100%}
.shade{background:linear-gradient(#030612dc,rgba(4,8,18,.54) 35%,transparent 58%,transparent 72%,#030612ee),radial-gradient(ellipse at 50% 58%,transparent 40%,#03061299)}
header{position:fixed;inset:4% 4.5% auto;display:flex;align-items:center;justify-content:space-between}
strong{font:bold italic clamp(14px,2vw,24px) Arial;letter-spacing:-.06em}
strong:before,b:before,b:after{content:"";display:inline-block;width:.23em;height:.75em;transform:skew(-22deg);background:#ff722b;box-shadow:-.36em 0 #ff722b,-.72em 0 #ff722b;margin:0 .4em 0 .9em}
button{color:white;background:#09101eb3;border:1px solid #fff5;border-radius:4px;padding:0 16px;height:42px;font:inherit;cursor:pointer}
button:hover,button:focus-visible{background:#ff712c;color:#060813}
main{position:fixed;left:50%;width:min(90vw,132vh);transform:translate(-50%,-50%);text-align:center}
b{display:block;font-size:clamp(11px,min(2.6vw,2.4vh),22px);letter-spacing:.3em;text-transform:uppercase;margin-bottom:min(2.3vh,3vw)}
b:before,b:after{margin:0 1.4em}
b:after{margin:0 .5em 0 1.7em}
a{display:block;color:white;text-decoration:none}
a svg{overflow:visible;display:block;width:100%;filter:drop-shadow(0 5px 0 #140e19) drop-shadow(0 0 24px #ff5b211f)}
#old{position:fixed;top:33%;left:50%;width:100%;text-align:center;font:bold italic min(7vw,10vh) Arial;letter-spacing:-.05em;transform:translate(-50%,-50%);animation:depart 1.35s both}
#old b{color:#ff9157}
main{top:30%;animation:arrive .64s 1.73s both}
del{display:inline-block;position:relative;font:bold italic clamp(17px,min(6.6vw,5.3vh),52px)/1 Arial;letter-spacing:-.04em;color:#e3e7ed;text-decoration:none}
del:after{content:"";position:absolute;inset:67% -6% auto;height:.13em;background:#ff6925;transform:rotate(-2.5deg);transform-origin:left;clip-path:polygon(0 16%,100% 0,95% 78%,1% 100%);animation:strike .35s 2.44s both}
main b{display:flex;align-items:center;justify-content:center;gap:1.15em;margin:min(2.4vh,4vw) 0 min(2vh,3vw);font-size:clamp(10px,min(2.7vw,2.1vh),20px);animation:point .3s 2.58s both}
main b:before,main b:after{margin:0;width:1.6em;height:1.45em;box-shadow:none;transform:none;clip-path:polygon(0 0,50% 30%,100% 0,100% 26%,50% 56%,0 26%,0 45%,50% 75%,100% 45%,100% 71%,50% 100%,0 71%);animation:arrows .52s 2.7s 5 alternate}
@keyframes strike{from{transform:rotate(-2.5deg) scaleX(0)}}
@keyframes point{from{opacity:0;transform:translateY(-.45em)}}
@keyframes arrows{from{opacity:.42;transform:translateY(-.45em)}}
#car{position:fixed;top:61%;left:50%;width:min(42vw,42vh);transform:translate(-50%,-34%);overflow:visible}
footer{position:fixed;bottom:6%;width:100%;text-align:center;font-size:clamp(12px,1.8vh,17px);letter-spacing:.02em}
footer div{margin:14px auto 0;width:min(64vw,320px);height:4px;background:#ffffff30;transform:skew(-26deg)}
footer div:after{content:"";display:block;width:100%;height:100%;background:#ff722b;box-shadow:0 0 12px #ff5f21;transform-origin:left;animation:rev 5.6s linear both}
@keyframes rev{from{transform:scaleX(0)}}
@keyframes depart{0%,74%{opacity:1;transform:translate(-50%,-50%);filter:blur(0)}to{opacity:0;transform:translate(-50%,-50%) scale(2.6);filter:blur(8px)}}
@keyframes arrive{from{opacity:0;transform:translate(-50%,-50%) scale(.75)}65%{opacity:1;transform:translate(-50%,-50%) scale(1.05)}}
/* A slanted print wipe, followed by the three slices of the new wordmark. */
canvas{transform-origin:50% 61%;animation:bank 2.8s both}
@keyframes bank{0%{transform:scale(1.34) rotate(-5deg)}44%{transform:scale(1.15) rotate(3deg)}64%{transform:scale(1.38) rotate(-6deg)}}
.print,.finish{position:fixed;inset:0;pointer-events:none;overflow:hidden}
.print{animation:cut 1.05s 1s both;background:#ff6424}
.print:before,.print:after,.finish:before{content:"";position:absolute;inset:-50%;transform:rotate(-12deg) skewX(-20deg)}
.print:before{background:radial-gradient(circle,#110d1a 26%,transparent 29%) 0 0/7px 7px;mask-image:linear-gradient(90deg,black,transparent 56%,black)}
.print:after{background:repeating-linear-gradient(90deg,#090b15 0 2%,transparent 2% 3%,#090b15 3% 3.5%,transparent 3.5% 5%,#090b15 5% 15%,transparent 15% 34%);animation:stripes 1.05s 1s both}
.print svg{position:absolute;left:50%;top:50%;width:min(85vw,132vh);overflow:visible;animation:hit 1.05s 1s both}
@keyframes cut{0%{clip-path:polygon(0 0,0 0,-55% 100%,-55% 100%)}32%,63%{clip-path:polygon(0 0,155% 0,100% 100%,-55% 100%)}100%{clip-path:polygon(155% 0,155% 0,100% 100%,100% 100%)}}
@keyframes stripes{0%{transform:translateX(-22%) skew(-24deg)}32%,62%{transform:translateX(5%) skew(-24deg);opacity:0}100%{transform:translateX(42%) skew(-24deg)}}
@keyframes hit{0%{transform:translate(-130%,-50%) rotate(-9deg) scale(2)}34%{transform:translate(-50%,-50%) rotate(-9deg) scale(.93)}64%{transform:translate(-50%,-50%) rotate(-9deg)}100%{transform:translate(50%,-50%) rotate(-9deg) scale(1.5)}}
.slice{--accent:#ff712b;animation:slide .58s 1.76s both}
.slice:nth-of-type(2){--x:90%;animation-delay:1.85s}
.slice:nth-of-type(3){animation-delay:1.94s}
@keyframes slide{from{transform:translateX(var(--x,-90%));opacity:0}70%{transform:translateX(1%);opacity:1}}
.echo{--accent:none;fill:none;stroke:#ff854b;stroke-width:1.8;animation:echo .8s 2.17s both}
.echo.down{--y:115%}
@keyframes echo{from{opacity:0}18%{opacity:.95}to{opacity:0;transform:translateY(var(--y,-115%))}}
.shade{animation:darken .65s 4.9s both}
@keyframes darken{to{background-color:#060813}}
.finish{animation:flag .72s 4.88s both;background:#080a14}
.finish:before{background:repeating-conic-gradient(#fff6e8 0 25%,#0a0c17 25% 50%) 0 0/min(22vw,28vh) min(22vw,28vh);animation:race .72s 4.88s both}
@keyframes flag{0%{clip-path:polygon(-60% 0,0 0,-60% 100%,-120% 100%)}to{clip-path:polygon(160% 0,225% 0,165% 100%,100% 100%)}}
@keyframes race{from{transform:translateX(-22%) rotate(-12deg) skewX(-20deg)}}
@media(max-height:460px){header{top:2%}footer{bottom:3%}footer div{margin-top:7px}main{top:32%}#old{top:36%}}
@media(prefers-reduced-motion:reduce){main,del:after,main b,main b:before,main b:after,canvas,.shade,.slice,footer div:after{animation:none}#old,.print,.echo,.finish{display:none}}
</style>
<canvas aria-hidden="true"></canvas><div class="shade"></div>
<header><strong>NFS PRIEKULE</strong><button type="button" id="skip">Izlaist &nbsp; »</button></header>
<div id="old" aria-hidden="true"><b>Spēle pārceļas</b>${MOVE.from}</div>
<main><del>${MOVE.from}</del><b>Jaunā adrese</b>
<a id="a" href="https://${host}/" aria-label="${host}">
<svg viewBox="0 0 1040 104" aria-hidden="true">
 <defs>
 <g id="address">
 <g transform="translate(24 2) skewX(-12)" fill-rule="evenodd">
  <path d="M0 100V0H26L54 53V0H78V100H52L24 48V100Z"/>
  <path d="M85 100V0H155V22H112V41H147V63H112V100Z"/>
  <path d="M162 100V78H210V62H174L162 50V12L174 0H237V22H190V38H225L237 50V88L225 100Z"/>
  <path d="M244 100V0H309L322 13V54L309 67H271V100ZM271 22V45H295V22Z"/>
  <path d="M329 100V0H394L407 13V50L393 64L412 100H382L365 66H356V100ZM356 22V44H380V22Z"/>
  <path d="M417 0H444V100H417Z M451 0H520V22H478V39H514V60H478V78H520V100H451Z"/>
  <path d="M527 0H554V39H561L580 0H610L584 48L611 100H580L561 60H554V100H527Z"/>
  <path d="M616 0H643V78H667V0H694V87L681 100H629L616 87Z"/>
  <path d="M701 0H728V78H764V100H701Z M771 0H840V22H798V39H834V60H798V78H840V100H771Z"/>
  <path fill="var(--accent)" d="M847 77H872V100H847Z M879 0H906V78H942V100H879Z M930 0H959L971 69L984 0H1012L988 100H954Z"/>
 </g></g>
 <clipPath id="top"><rect width="1040" height="37"/></clipPath>
 <clipPath id="mid"><rect y="36" width="1040" height="34"/></clipPath>
 <clipPath id="base"><rect y="69" width="1040" height="35"/></clipPath>
 </defs>
 <use class="slice" clip-path="url(#top)" href="#address" fill="white"/>
 <use class="slice" clip-path="url(#mid)" href="#address" fill="white"/>
 <use class="slice" clip-path="url(#base)" href="#address" fill="white"/>
 <use class="echo" href="#address"/><use class="echo down" href="#address"/>
</svg></a></main>
<svg id="car" viewBox="-300 0 600 250" aria-hidden="true">
 <defs>
  <linearGradient id="body" x2="0" y2="1">
   <stop stop-color="#b2ecff"/><stop offset=".08" stop-color="#264766"/><stop offset=".28" stop-color="#0d1930"/>
   <stop offset=".38" stop-color="#3d6588"/><stop offset=".45" stop-color="#10162a"/><stop offset=".66" stop-color="#060811"/>
   <stop offset=".7" stop-color="#273b58"/><stop offset="1" stop-color="#040611"/>
  </linearGradient>
  <radialGradient id="red"><stop stop-color="#ff2213"/><stop offset=".5" stop-color="#ff1313" stop-opacity=".45"/><stop offset="1" stop-color="#ff051d" stop-opacity="0"/></radialGradient>
  <radialGradient id="fire"><stop stop-color="white"/><stop offset=".35" stop-color="#6fffff"/><stop offset="1" stop-color="#1960ff" stop-opacity="0"/></radialGradient>
  <g id="jet">
   <ellipse cx="176" cy="24" rx="66" ry="78" fill="url(#fire)"/>
   <path fill="#edffff" d="M140 0H160L182 85ZM175 0H193L228 72Z"/>
  </g>
  <g id="half">
   <rect x="179" y="146" width="72" height="100" rx="14" fill="#03040b"/>
   <path fill="#0c1521" stroke="#77a6c1" stroke-width="2" d="M189 96L240 72Q294 64 274 82L223 90L209 100Z"/>
   <path fill="url(#body)" d="M-1 7Q117 5 146 16Q161 21 217 87Q256 94 259 123L257 157Q269 178 254 222L206 230H-1Z"/>
   <path fill="#060911" d="M-1 17Q117 16 136 24L183 80H-1Z"/>
   <path fill="#060811" d="M87 90L99 41H119L111 90ZM-1 37H244L261 30V56L-1 50Z"/>
   <path stroke="#bcecff" fill="none" stroke-width="3" d="M-2 37H244L261 30M155 25L217 87Q251 93 258 115"/>
   <path fill="#060710" d="M-1 101H243L226 152L150 157H-1Z"/>
   <path fill="#02040b" d="M-1 200L132 199L156 179L249 173L244 218L131 226H-1Z"/>
   <path fill="none" stroke="#ff6a2b" stroke-width="4" d="M259 168L257 203L247 218L198 223M39 219L44 233M81 216L90 230"/>
   <ellipse cx="153" cy="127" rx="155" ry="54" fill="url(#red)"/>
   <ellipse cx="153" cy="127" rx="222" ry="6" fill="url(#red)"/>
   <path stroke="#fd2224" stroke-width="13" fill="none" d="M77 118H228L214 137H106L98 130"/>
   <path stroke="#ffefdf" stroke-width="5" fill="none" d="M77 118H228L214 137H106L98 130"/>
   <circle cx="150" cy="207" r="15" fill="#02040b" stroke="#839cc2" stroke-width="4"/>
   <circle cx="184" cy="207" r="15" fill="#02040b" stroke="#839cc2" stroke-width="4"/>
   <ellipse cx="161" cy="282" rx="90" ry="59" fill="url(#red)" opacity=".55"/>
  </g>
 </defs>
 <ellipse cy="235" rx="295" ry="30" fill="#040511" opacity=".8"/>
 <use href="#half"/><use href="#half" transform="scale(-1 1)"/>
 <g id="flames" opacity="0"><use href="#jet"/><use href="#jet" transform="scale(-1 1)"/></g>
 <rect x="-53" y="144" width="106" height="29" fill="#dae5e9" rx="3"/>
 <path fill="#1350a9" d="M-53 144H-41V173H-53Z"/>
 <text y="165" x="6" font-size="18" text-anchor="middle" fill="#080c17">PRIEKULE</text>
</svg>
<footer>Atveram spēli jaunajā adresē<div></div></footer>
<div class="print" aria-hidden="true">
 <svg viewBox="0 0 480 110">
  <defs><path id="go" fill-rule="evenodd" d="M0 105L29 5H70L98 105H68L64 84H34L29 105ZM40 62H58L49 25Z
    M105 5H133V105H105Z M141 5H220V26L176 82H220V105H140V84L184 28H141Z
    M228 5H256V105H228Z
    M264 5H344V28H292V44H336V66H292V82H344V105H264Z M351 5H436V29H408V105H379V29H351Z
    M446 5H478L473 73H451Z M448 81H476V105H448Z"/></defs>
  <g transform="translate(12 0) skewX(-11)">
   <g fill="none" stroke="#13101a" stroke-width="1.5"><use href="#go" y="-112"/><use href="#go" y="112"/></g>
   <use href="#go" x="-4" y="5" fill="#fff5db"/><use href="#go" fill="#080b13"/>
  </g>
 </svg>
</div>
<div class="finish" aria-hidden="true"></div>`;

/** A plain redirect would lose the progress of every guest, because the browser keeps it for each address apart. So this page
 * takes it along behind the #, where src/move-in.js picks it up. Nothing is erased here. Firefox takes links of up to 1 MB:
 * if there is more, the largest ghosts stay behind. */
export const movePage=(to,intro=true)=>`<!DOCTYPE html><html lang="lv"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>NFS Priekule</title><link rel="canonical" href="${to}/">
${intro?moveIntro(new URL(to).host):`<a id="a" href="${to}/">${to}</a>`}
<script>(function(){
var to=${JSON.stringify(to)},l=location,path=l.pathname+l.search,hash=l.hash,d={},i,k;
if(l.pathname==='/parcelt'){path=new URLSearchParams(l.search).get('uz')||'/';if(path[0]!=='/')path='/';i=path.indexOf('#');hash=i<0?'':path.slice(i);if(i>=0)path=path.slice(0,i)}
try{for(i=0;i<localStorage.length;i++){k=localStorage.key(i);d[k]=localStorage.getItem(k)}}catch(e){}
function text(){return new TextEncoder().encode(JSON.stringify({h:hash,d:d}))}
var ghosts=Object.keys(d).filter(function(k){return /^priekule\\.(s[23]\\.)?spoks\\./.test(k)}).sort(function(a,b){return d[a].length-d[b].length}),b=text(),size=b.length,s='',n;
if(size>675000){while(size>675000&&ghosts.length){k=ghosts.pop();size-=k.length+d[k].length;delete d[k]}b=text()}
for(n=0;n<b.length;n+=8192)s+=String.fromCharCode.apply(null,b.subarray(n,n+8192));
var sent=btoa(s).replace(/\\+/g,'-').replace(/\\//g,'_').replace(/=+$/,'');
var url=to+path+'#parcelt='+sent,link=document.getElementById('a');link.href=url;
if(l.pathname==='/parcelt')return l.replace(url);
var timer,still=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
function go(){clearTimeout(timer);l.replace(url)}
link.onclick=function(e){e.preventDefault();go()};
document.getElementById('skip').onclick=go;
document.onkeydown=function(e){if(e.key==='Escape')go()};
timer=setTimeout(go,still?2200:5600);
${intro?`(${driveThroughTunnel})(still);`:''}
})()</script></html>`;

export function createServer({game,data='',trustProxy=false,tick=66,meet=MEET,packedRadio=radio,move=null}){
  const page=load(game,data);tidy();
  const leaders=leaderboards(data),live=presence(),konti=accounts(data),posts=new Map(),felt=hitchSums(data),reports=new Map(),music=muzika(game,packedRadio);
  const rooms=new Map(),clients=new Set(),addresses=new Map(),started=performance.now();
  let nextId=1,said=[],spoken=new Map();
  // `races` there: gathering or on the way. A release waits for them, see quiet() in tools/serveris.mjs.
  // For /health, only asked on the server itself: seconds since the start, memory in MB, and of the last whole minute the share of one processor core and the longest delay of an answer in ms.
  const late=monitorEventLoopDelay({resolution:20});late.enable();
  let used=process.cpuUsage(),minute={cpu:null,aizture:null};
  const state=()=>({darbojas:Math.round((performance.now()-started)/1000),atmina:Math.round(process.memoryUsage.rss()/1048576),...minute});

  const addressOf=req=>trustProxy&&req.headers['x-forwarded-for']?.split(',').pop().trim()||req.socket.remoteAddress;
  // Only pages from this same site.
  const sameSite=req=>{try{return new URL(req.headers.origin).host===req.headers.host}catch{return false}};
  function table(req,res){
    const answer=(code,body)=>{if(!res.headersSent)res.writeHead(code,{'Content-Type':'application/json','Cache-Control':'no-store',...(code>=400?{Connection:'close'}:{})}).end(JSON.stringify(body))};
    if(req.method==='GET')return answer(200,leaders.show());
    if(req.method!=='POST')return answer(405,{});
    const address=addressOf(req),used=(posts.get(address)||0)+1;posts.set(address,used);
    if(!sameSite(req))return answer(403,{});
    if(used>POSTS)return answer(429,{});
    let text='';req.setEncoding('utf8');
    req.on('data',s=>{if(text.length<=BODY)text+=s;if(text.length>BODY)answer(413,{})});
    req.on('end',()=>{
      if(text.length>BODY)return;
      let m;try{m=JSON.parse(text)}catch{}
      if(!m||typeof m!=='object'||!leaders.put(m))return answer(400,{});
      answer(200,leaders.show(m.id,m.name));
    });
  }

  function hitch(req,res){
    const answer=(code,body)=>{if(!res.headersSent)res.writeHead(code,{'Content-Type':'application/json','Cache-Control':'no-store',...(code>=400?{Connection:'close'}:{})}).end(JSON.stringify(body))};
    if(req.method==='GET')return answer(200,{rows:felt.show()});
    if(req.method!=='POST')return answer(405,{});
    const address=addressOf(req),used=(reports.get(address)||0)+1;reports.set(address,used);
    if(!sameSite(req))return answer(403,{});
    if(used>HITCH.posts)return answer(429,{});
    let text='';req.setEncoding('utf8');
    req.on('data',s=>{if(text.length<=HITCH.body)text+=s;if(text.length>HITCH.body)answer(413,{})});
    req.on('end',()=>{
      if(text.length>HITCH.body)return;
      let m;try{m=JSON.parse(text)}catch{}
      answer(felt.put(m,req.headers['user-agent'])?200:400,{});
    });
  }

  function account(req,res){
    const answer=(code,body)=>{if(!res.headersSent)res.writeHead(code,{'Content-Type':'application/json','Cache-Control':'no-store',...(code===413?{Connection:'close'}:{})}).end(JSON.stringify(body))};
    if(req.method!=='POST')return answer(405,{});
    if(!sameSite(req))return answer(403,{});
    let size=0;const parts=[];
    req.on('data',b=>{size+=b.length;if(size<=ACCOUNT.size)parts.push(b);else{parts.length=0;answer(413,{})}});
    req.on('end',async()=>{
      if(size>ACCOUNT.size)return;
      let m;try{m=JSON.parse(Buffer.concat(parts).toString('utf8'))}catch{}
      try{answer(...await konti.ask(m,addressOf(req)))}
      catch(e){console.error('Konts: '+e.message);answer(500,{})}
    });
  }

  const server=http.createServer((req,res)=>{
    const url=req.url.split('?')[0];
    res.setHeader('X-Content-Type-Options','nosniff');
    res.setHeader('X-Frame-Options','SAMEORIGIN');
    res.setHeader('Referrer-Policy','strict-origin-when-cross-origin');
    if(url==='/api/tabula')return table(req,res);
    if(url==='/api/konts')return account(req,res);
    if(url==='/api/ravieni')return hitch(req,res);
    if(url==='/api/klat'){
      const answer=(code,body)=>res.writeHead(code,{'Content-Type':'application/json','Cache-Control':'no-store'}).end(JSON.stringify(body));
      if(req.method!=='POST')return answer(405,{});
      if(!sameSite(req))return answer(403,{});
      const ask=new URLSearchParams(req.url.split('?')[1]),id=ask.get('id')||'';
      if(!/^[a-z0-9]{12}$/.test(id))return answer(400,{});
      if(ask.has('prom')){live.gone(id);return answer(200,{n:live.count()})}
      // The name comes in the body, so that it is not written into the web server's log.
      let text='';req.setEncoding('utf8');
      req.on('data',s=>{if(text.length<=BODY)text+=s;if(text.length>BODY&&!res.headersSent){res.setHeader('Connection','close');answer(413,{})}});
      req.on('end',()=>{
        if(text.length>BODY)return;
        let m;try{m=JSON.parse(text)}catch{}
        live.here(id,addressOf(req),cleanName(m?.name),KINDS.has(m?.kind)?m.kind:null);
        answer(200,{n:live.count(),who:live.who(id)});
      });
      return;
    }
    // Only rooms whose maker opened them to everyone, and only while somebody is there. The code of any other room stays a secret.
    if(url==='/api/istabas'){
      if(req.method!=='GET'){res.writeHead(405).end();return}
      const open=[...rooms.values()].filter(r=>r.open&&r.players.size).sort((a,b)=>b.players.size-a.players.size).slice(0,LIMIT.listed);
      res.setHeader('Content-Type','application/json');res.setHeader('Cache-Control','no-store');
      res.end(JSON.stringify({rooms:open.map(r=>({code:r.code,title:r.title,snow:r.snow,players:r.players.size,most:LIMIT.room,host:r.players.get(hostOf(r)).name}))}));return;
    }
    if(url==='/api/muzika'){
      res.setHeader('Content-Type','application/json');res.setHeader('Cache-Control','no-cache');
      res.end(JSON.stringify(music.list()));return;
    }
    if(req.method!=='GET'&&req.method!=='HEAD'){res.writeHead(405).end();return}
    if(/^\/x(box)?\/?$/i.test(url)){res.writeHead(302,{Location:'/?xbox=1&atrs=1'}).end();return}
    if(url==='/health'){res.setHeader('Content-Type','application/json');res.end(JSON.stringify({ok:true,players:[...rooms.values()].reduce((n,r)=>n+r.players.size,0),live:live.count(),races:[...rooms.values()].reduce((n,r)=>n+!!r.meet+(r.runs?.size||0),0),konti:!!data,...req.headers['x-forwarded-for']?{}:{serveris:state()}}));return}
    if(url==='/icon.png'&&page.icon){res.setHeader('Cache-Control','max-age=86400');res.setHeader('Content-Type','image/png');res.end(page.icon);return}
    if(url==='/manifest.webmanifest'&&page.icon){res.setHeader('Content-Type','application/manifest+json');res.end(req.url==='/manifest.webmanifest?xbox'?XBOX_MANIFEST:MANIFEST);return}
    // Pages that are still open at the old address keep their connection and their files, only a new visit goes on.
    if(move&&req.headers.host===move.from&&(url==='/'||url==='/Priekule.html'||url==='/parcelt')){
      res.setHeader('Access-Control-Allow-Origin',move.to);res.setHeader('Cache-Control','no-store');
      res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'}).end(req.method==='HEAD'?undefined:movePage(move.to,url!=='/parcelt'));return;
    }
    const file=page.files?.get(url);
    if(file){
      if(!accepts(req.headers['accept-encoding'],'br')){res.writeHead(406).end();return}
      res.setHeader('Content-Type',url.endsWith('.js')?'text/javascript; charset=utf-8':url.endsWith('.webp')?'image/webp':'application/octet-stream');
      res.setHeader('Cache-Control','public, max-age=31536000, immutable');res.setHeader('Vary','Accept-Encoding');res.setHeader('Content-Encoding','br');
      Promise.resolve(file).then(f=>{
        res.setHeader('Content-Length',f.size);
        if(req.method==='HEAD'||f.bytes)res.end(req.method==='HEAD'?undefined:f.bytes);else pipeline(fs.createReadStream(f.path),res,()=>{});
      }).catch(()=>res.destroy());return;
    }
    if(url.startsWith('/muzika/')&&music.serve(url.slice(8),req,res))return;
    if(url!=='/'&&url!=='/Priekule.html'){res.writeHead(404,{'Content-Type':'text/plain; charset=utf-8'}).end('Nav atrasts');return}
    const type=['br','gzip'].find(t=>page[t]&&accepts(req.headers['accept-encoding'],t)),etag='"'+page.hash+(type?'-'+type:'')+'"';
    res.setHeader('ETag',etag);res.setHeader('Cache-Control','no-cache');res.setHeader('Vary','Accept-Encoding');
    if(req.headers['if-none-match']?.split(',').some(t=>t.trim().replace(/^W\//,'')===etag)){res.writeHead(304).end();return}
    if(type)res.setHeader('Content-Encoding',type);
    res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Content-Length':type?page[type].size:page.size});
    if(req.method==='HEAD')return res.end();
    if(type)return page[type].send(res);
    // Hardly any client wants it plain, so it is unpacked on the way out.
    const plain=zlib.createGunzip();pipeline(plain,res,()=>{});page.gzip.send(plain);
  });
  server.requestTimeout=120000;server.headersTimeout=15000;

  const write=(c,data)=>{
    if(c.socket.destroyed)return;
    // A stalled phone must not make the server hoard old positions.
    if(c.socket.writableLength>262144){c.socket.destroy();return}
    c.socket.write(data);
  };
  const send=(c,m)=>write(c,frame(JSON.stringify(m)));
  const all=(room,m,except)=>{const data=frame(JSON.stringify(m));for(const c of room.players.values())if(c!==except)write(c,data)};
  /** The common town of a season: the fullest one with a free place, so that people meet, or a new one. Its code is nothing that a player could type. */
  function townOf(snow){
    let best=null,n=1;
    for(const r of rooms.values())if(r.town&&r.snow===snow&&r.players.size<LIMIT.room&&(!best||r.players.size>best.players.size))best=r;
    if(best||rooms.size>=LIMIT.rooms)return best;
    while(rooms.has('pilseta '+n))n++;
    best={code:'pilseta '+n,title:'',open:false,town:true,snow,players:new Map(),empty:Date.now()};rooms.set(best.code,best);return best;
  }
  const hostOf=room=>room.players.keys().next().value??0;

  // Races with each other. A room gathers one at a time, `room.meet`, and any number of them are on the way, `room.runs`.
  // `in`: number of the player -> {c,name,kind,time}, the time undefined on the way and null when he has given up.
  let races=1;
  const calling=g=>({t:'rn',no:g.no,by:g.by,name:g.in.get(g.by).name,r:g.r,
    ...g.drive&&{drive:g.drive},...g.picking&&{pick:true,cars:[...g.in.values()].map(p=>p.kind)},left:Math.max(0,Math.round(g.at-performance.now())),in:[...g.in.keys()]});
  const those=(g,m,except)=>{const data=frame(JSON.stringify(m));for(const p of g.in.values())if(p.c!==except&&p.c.room===g.room)write(p.c,data)};
  const enlist=(g,c,kind=c.kind)=>{if(c.asked)settle(c.asked,'aiznemts');c.meet=g;g.in.set(c.id,{c,name:c.name,kind,time:undefined})};
  /** Who has won a drag of two and with it the stake, 0 for nobody. */
  function winner(g){
    if(g.won!==undefined)return g.won;
    const [a,b]=[...g.in].map(([id,p])=>[p.time??Infinity,id]).sort((a,b)=>a[0]-b[0]);return a[0]===b[0]?0:a[1];
  }
  function standings(g){
    const end=[...g.in.values()].every(p=>p.time!==undefined);
    those(g,{t:'rr',no:g.no,end,...(g.to&&end?{w:winner(g)}:{}),in:[...g.in].map(([id,p])=>[id,p.name,p.time===undefined?'on':p.time])});
    if(end)g.room.runs.delete(g);
  }
  // One player challenges another to a drag: such a race has `to`, waits in `room.asks` for an answer and concerns nobody else.
  // They haggle over the stake, `euro`: whoever has the `turn` says yes to it, names another one or says no.
  const isStake=n=>Number.isInteger(n)&&n>=0&&n<=1e6;
  function offer(g,euro,turn){
    g.euro=euro;g.turn=turn;g.at=performance.now()+meet.ask;
    for(const p of [...g.in.values()].map(p=>p.c).concat(g.to))send(p,{t:'rc',no:g.no,by:g.by,to:g.to.id,r:g.r,e:euro,turn:turn.id,left:meet.ask});
  }
  /** It does not come about: 'ne' he said no, 'atsauc' the one who asked has changed his mind, 'laiks' he said nothing, 'aiznemts' he does something else, '' one of them is gone. */
  function settle(g,why){
    g.room.asks.delete(g);g.to.asked=null;const by=[...g.in.values()][0]?.c;g.in.clear();
    if(by){by.meet=null;if(why==='ne')(by.refused??=new Map()).set(g.to.id,performance.now()+meet.again)}
    for(const c of [by,g.to])if(c?.room===g.room)send(c,{t:'rx',no:g.no,why});
  }
  function challenge(c,m){
    const room=c.room,to=room.players.get(m.to),now=performance.now();
    if(c.meet||c.asked||!to||to===c||typeof m.r!=='string'||!/^[a-z0-9]{1,16}$/.test(m.r)||!isStake(m.e))return;
    if(to.meet||to.asked||to.doing)return send(c,{t:'rx',no:0,why:'aiznemts'});
    if(c.refused?.get(to.id)>now)return send(c,{t:'rx',no:0,why:'velak'});
    const g={no:races++,room,r:m.r,by:c.id,to,at:0,start:0,end:0,in:new Map()};
    enlist(g,c);to.asked=g;(room.asks??=new Set()).add(g);offer(g,m.e,to);
  }
  function begin(g){
    // Everyone gets the whole garage window, even the last person to join.
    if(g.drive&&!g.picking&&g.in.size>=2){
      g.picking=true;g.at=performance.now()+(meet.pick??MEET.pick);
      return all(g.room,calling(g));
    }
    if(g.room.meet===g)g.room.meet=null;
    if(g.in.size<2){for(const p of g.in.values())p.c.meet=null;return all(g.room,{t:'rx',no:g.no,why:'viens'})}
    g.start=performance.now()+meet.count;g.end=g.start+meet.most;(g.room.runs??=new Set()).add(g);
    // The places on the grid are drawn by lot.
    const order=[...g.in];for(let i=order.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[order[i],order[j]]=[order[j],order[i]]}
    (g.to?m=>those(g,m):m=>all(g.room,m))({t:'rs',no:g.no,r:g.r,...g.drive&&{drive:g.drive},...(g.to?{e:g.euro}:{}),left:meet.count,n:Math.round(g.start-started),in:order.map(([id,p])=>[id,p.name,p.kind])});
  }
  /** He does not come along, or has given up. */
  function drop(c,time=null){
    const g=c.meet;if(!g)return;c.meet=null;
    if(g.start){
      g.in.get(c.id).time=time;
      // Whoever gives up a drag has lost it, and it is over. Before the green light it has not been one.
      if(g.to&&time===null)for(const [id,p] of g.in)if(p.time===undefined){p.time=null;p.c.meet=null;g.won=performance.now()<g.start?0:id}
      return standings(g);
    }
    if(g.to)return settle(g,'');
    g.in.delete(c.id);
    if(g.picking&&g.in.size<2)return begin(g);
    if(!g.in.size){g.room.meet=null;return all(g.room,{t:'rx',no:g.no})}
    if(g.by===c.id)g.by=g.in.keys().next().value;
    all(g.room,calling(g));
  }
  function racing(c,m){
    const room=c.room,g=c.meet,now=performance.now(),talk=c.asked||(g?.to&&!g.start?g:null);
    if(m.t==='rc')return challenge(c,m);
    if(talk&&m.no===talk.no){
      const to=talk.to,by=room.players.get(talk.by);
      if(m.t==='rq')settle(talk,c===to?'ne':'atsauc');
      else if(c!==talk.turn||!isStake(m.e))return;
      // A yes belongs to one stake, not to another one that is just on its way.
      else if(m.t==='ra'&&m.e===talk.euro){room.asks.delete(talk);to.asked=null;enlist(talk,to);begin(talk)}
      else if(m.t==='ro'&&m.e!==talk.euro)offer(talk,m.e,c===to?by:to);
      return;
    }
    if(m.t==='rn'){
      if(g||typeof m.r!=='string'||!/^[a-z0-9]{1,16}$/.test(m.r))return;
      // Where the cars collide the page names a class. A new track needs no change here.
      const circuit=m.drive!=null||m.r==='ligo5'||m.r==='vecpils';
      if(circuit&&!raceCar(m.kind,m.drive))return;
      if(room.meet){
        if(!room.meet.drive&&!circuit)return racing(c,{t:'rj',no:room.meet.no});
        return send(c,calling(room.meet));
      }
      const next=room.meet={no:races++,room,r:m.r,drive:circuit?m.drive:null,by:c.id,at:now+meet.gather,start:0,end:0,in:new Map()};
      enlist(next,c,circuit?m.kind:c.kind);all(room,calling(next));
    }else if(m.t==='rj'){
      const next=room.meet;
      if(g||!next||next.no!==m.no||next.picking||now>=next.at||next.in.size>=LIMIT.grid)return;
      if(next.drive&&!raceCar(m.kind,next.drive))return;
      enlist(next,c,next.drive?m.kind:c.kind);all(room,calling(next));
    }else if(!g||g.no!==m.no)return;
    else if(m.t==='rg'){if(!g.start&&!g.picking&&g.by===c.id&&g.in.size>1)begin(g)}
    else if(m.t==='rv'){
      if(!g.picking||g.start||now>=g.at||!raceCar(m.kind,g.drive))return;
      g.in.get(c.id).kind=m.kind;
      send(c,{t:'rv',no:g.no,kind:m.kind});
    }
    else if(m.t==='rq')drop(c);
    else if(m.t==='rm'){if(g.start&&Number.isInteger(m.m)&&m.m>=0&&m.m<=20000)those(g,{t:'rm',no:g.no,id:c.id,m:m.m},c)}
    else if(m.t==='rf'&&g.start&&Number.isFinite(m.s)){
      // His own clock decides, as long as it agrees with the one here.
      const since=(now-g.start)/1000;if(since<1||m.s<=0)return;
      g.end=Math.min(g.end,now+(g.to?meet.close:meet.late));drop(c,round(Math.min(since,Math.max(since-2,m.s)),100));
    }
  }
  function leave(c){
    const room=c.room;if(!room)return;
    c.room=null;room.players.delete(c.id);room.empty=Date.now();if(c.asked)settle(c.asked,'');drop(c);
    all(room,{t:'-',id:c.id,host:hostOf(room)});
  }
  function refuse(c,why){send(c,{t:'no',why});c.socket.end(frame(Buffer.alloc(0),8))}
  function handle(c,m){
    if(!m||typeof m!=='object')return;
    if(m.t==='p'){
      const pose=c.room&&cleanPose(m.p);if(!pose)return;
      // The page tells its own time. The quickest message so far shows how its clock differs from this one, so the others learn
      // when the car was there, whatever the network and the beat of the relay did to the message. An older page tells none.
      const now=performance.now()-started;c.when=now;
      if(Number.isFinite(m.at)){
        c.when=m.at+(c.clock??=quickest())(now-m.at,now);
      }
      c.pose=pose;c.fresh=true;
    }
    else if(m.t==='join'&&!c.room){
      const town=m.town===true?townOf(m.snow===true):null,code=town?town.code:cleanRoom(m.room);
      if(m.town===true&&!town)return refuse(c,'Serverī ir par daudz istabu');
      if(!code)return refuse(c,'Istabas kodam jābūt 3–8 burtiem vai cipariem');
      let room=rooms.get(code);
      if(!room){
        if(rooms.size>=LIMIT.rooms)return refuse(c,'Serverī ir par daudz istabu');
        rooms.set(code,room={code,title:cleanTitle(m.title),open:m.open===true,snow:m.snow===true,players:new Map(),empty:Date.now()});
      }
      if(room.players.size>=LIMIT.room)return refuse(c,'Istaba ir pilna');
      c.name=cleanName(m.name);c.kind=KINDS.has(m.kind)?m.kind:'bmw';c.look=cleanLook(m.look);
      if((m.snow===true)!==room.snow){send(c,{t:'hi',id:0,room:code,snow:room.snow,host:0,players:[]});return}
      c.dev=konti.takeBadge(m.ticket);c.room=room;room.players.set(c.id,c);
      send(c,{t:'hi',id:c.id,room:code,title:room.title,open:room.open,...town&&{town:true},snow:room.snow,host:hostOf(room),players:[...room.players.values()].map(p=>[p.id,p.name,p.kind,p.look,...p.dev?[p.doing,true]:p.doing?[p.doing]:[]])});
      all(room,{t:'+',p:[c.id,c.name,c.kind,c.look,...c.dev?[0,true]:[]]},c);
      if(room.meet)send(c,calling(room.meet));
    }
    else if(m.t==='car'&&c.room&&KINDS.has(m.kind)){
      if(c.meet?.start&&c.meet.drive&&c.meet.in.get(c.id).kind!==m.kind)return;
      const look=cleanLook(m.look);if(m.kind===c.kind&&look.join()===c.look.join())return;
      c.kind=m.kind;c.look=look;all(c.room,{t:'k',id:c.id,kind:c.kind,look});
    }
    else if(c.room&&/^r[a-z]$/.test(m.t))racing(c,m);
    // What the player is busy with, a number from DOING in src/net.js. The others see it over the car.
    else if(m.t==='d'&&c.room&&Number.isInteger(m.d)&&m.d>=0&&m.d<=9&&m.d!==c.doing){c.doing=m.d;all(c.room,{t:'d',id:c.id,d:m.d},c)}
    else if(m.t==='m'&&c.room&&Number.isInteger(m.i)&&m.i>=0&&m.i<=2&&Number.isFinite(m.s)&&m.s>=1&&m.s<=36000){
      const now=performance.now();if(now-c.mission<LIMIT.mission)return;
      c.mission=now;all(c.room,{t:'m',id:c.id,i:m.i,s:round(m.s,10)},c);
    }
    // One chat for the whole server. The page listens on a connection of its own, so it works in a room and alone.
    else if(m.t==='cats'&&!c.chat){
      c.chatDev=konti.takeBadge(m.ticket);c.chat=true;const since=Date.now()-CHAT.age;said=said.filter(s=>s[0]>since);
      if(c.chatDev)live.badge(c.page=m.page,c.id);
      send(c,{t:'cats',s:said});
    }
    else if(m.t==='c'&&c.chat){
      const text=cleanText(m.s);if(!text)return;
      const used=spoken.get(c.address)||0;
      if(c.said>=CHAT.each||used>=CHAT.address)return send(c,{t:'lenak'});
      c.said++;spoken.set(c.address,used+1);
      // The time is also the message's own number, so no two are the same.
      const line=[Math.max(Date.now(),(said.at(-1)?.[0]||0)+1),cleanName(m.name),text,...c.chatDev?[true]:[]];
      said.push(line);if(said.length>CHAT.keep)said.shift();
      const data=frame(JSON.stringify({t:'c',s:line}));
      for(const o of clients)if(o.chat&&o!==c)write(o,data);
      send(c,{t:'c',s:line,me:1});
    }
    else if(m.t==='season'&&c.room&&!c.room.town&&hostOf(c.room)===c.id&&(m.snow===true)!==c.room.snow){c.room.snow=m.snow===true;all(c.room,{t:'season',snow:c.room.snow})}
  }

  function read(c,chunk){
    c.buffer=c.buffer.length?Buffer.concat([c.buffer,chunk]):chunk;
    for(;;){
      const b=c.buffer;if(b.length<2)return;
      const opcode=b[0]&15;let n=b[1]&127,at=2;
      // Browsers always mask, and nothing the game sends needs fragments or extensions.
      if(!(b[0]&128)||b[0]&112||!(b[1]&128)||n===127)return c.socket.destroy();
      if(n===126){if(b.length<4)return;n=b.readUInt16BE(2);at=4}
      if(n>LIMIT.message)return c.socket.destroy();
      if(b.length<at+4+n)return;
      const mask=b.subarray(at,at+4),data=Buffer.from(b.subarray(at+4,at+4+n));
      for(let i=0;i<n;i++)data[i]^=mask[i&3];
      c.buffer=b.subarray(at+4+n);c.heard=Date.now();
      if(opcode===8){c.socket.end(frame(Buffer.alloc(0),8));return}
      if(opcode===9){if(n<=125)write(c,frame(data,10));continue}
      if(opcode===10)continue;
      if(opcode!==1)return c.socket.destroy();
      // Skip positions that pile up after a network stall; cut off a real flood.
      if(++c.count>LIMIT.flood)return c.socket.destroy();
      let m;try{m=JSON.parse(data.toString('utf8'))}catch{return c.socket.destroy()}
      if(c.count<=LIMIT.rate*2||m?.t!=='p')handle(c,m);
      if(c.socket.destroyed)return;
    }
  }

  server.on('upgrade',(req,socket,head)=>{
    socket.on('error',()=>socket.destroy());
    const deny=code=>socket.end(`HTTP/1.1 ${code}\r\nConnection: close\r\n\r\n`);
    const key=req.headers['sec-websocket-key'];
    if(req.url.split('?')[0]!=='/ws'||!/^websocket$/i.test(req.headers.upgrade||'')||req.headers['sec-websocket-version']!=='13'||!/^[A-Za-z0-9+/]{22}==$/.test(key||''))return deny('400 Bad Request');
    if(!sameSite(req))return deny('403 Forbidden');
    const address=addressOf(req);
    const used=addresses.get(address)||0;
    if(clients.size>=LIMIT.sockets||used>=LIMIT.address)return deny('503 Service Unavailable');
    addresses.set(address,used+1);
    socket.setNoDelay(true);socket.setTimeout(0);
    socket.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: '+
      createHash('sha1').update(key+'258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64')+'\r\n\r\n');
    const c={id:nextId++,socket,address,chat:false,said:0,buffer:Buffer.alloc(0),heard:Date.now(),count:0,room:null,pose:null,fresh:false,doing:0,meet:null,mission:-Infinity};
    clients.add(c);
    socket.on('data',chunk=>read(c,chunk));
    socket.on('end',()=>socket.end());
    socket.on('close',()=>{
      clients.delete(c);if(c.chatDev)live.unbadge(c.page,c.id);leave(c);
      const n=addresses.get(address)-1;if(n>0)addresses.set(address,n);else addresses.delete(address);
    });
    if(head.length)read(c,head);
  });

  const relay=setInterval(()=>{
    const n=Math.round(performance.now()-started);
    for(const room of rooms.values()){
      if(room.meet&&performance.now()>=room.meet.at)begin(room.meet);
      for(const g of room.asks||[])if(performance.now()>=g.at)settle(g,'laiks');
      for(const g of room.runs||[])if(performance.now()>=g.end){for(const p of g.in.values())if(p.time===undefined){p.time=null;if(p.c.meet===g)p.c.meet=null}standings(g)}
      if(room.players.size<2)continue;
      const p=[];
      for(const c of room.players.values())if(c.fresh&&c.pose){p.push([c.id,...c.pose,Math.max(0,Math.round(n-c.when))]);c.fresh=false}
      if(!p.length)continue;
      // Where the last positions still wait, more of them would only arrive too late.
      const data=frame(JSON.stringify({t:'s',n,p}));for(const c of room.players.values())if(c.socket.writableLength<LIMIT.late)write(c,data);
    }
  },tick);
  let beat=0;
  const watch=setInterval(()=>{
    const now=Date.now();beat++;
    if(beat%30===0){
      posts.clear();reports.clear();konti.minute();
      const {user,system}=process.cpuUsage(used);used=process.cpuUsage();minute={cpu:Math.round((user+system)/600000),aizture:Math.round(late.max/1e6)};late.reset();
    }
    if(beat%300===0)konti.tenMinutes();
    if(beat%1800===0){konti.hour();page.files?.touch()}
    if(beat%5===0){spoken.clear();for(const c of clients)c.said=0}
    for(const c of clients){
      c.count=0;
      if(now-c.heard>LIMIT.quiet)c.socket.destroy();
      else if(beat%5===0)write(c,frame(Buffer.alloc(0),9));
    }
    for(const [code,room] of rooms)if(!room.players.size&&now-room.empty>LIMIT.empty)rooms.delete(code);
  },2000);
  server.on('close',()=>{clearInterval(relay);clearInterval(watch);late.disable();page.files?.stop()});
  server.stop=()=>{leaders.flush();felt.flush();for(const c of clients)c.socket.destroy();server.closeAllConnections?.();return new Promise(r=>server.close(r))};
  return server;
}

const started=process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href;
if(started&&process.argv[2]==='--saspied')await packer(+process.argv[3],JSON.parse(process.argv[4]));
else if(started){
  const here=path.dirname(fileURLToPath(import.meta.url));
  const game=process.env.GAME||[path.join(here,'Priekule.html'),path.join(here,'..','Priekule.html')].find(f=>fs.existsSync(f));
  if(!game){console.error('Nav atrasts Priekule.html');process.exit(1)}
  const port=Number(process.env.PORT)||8080,host=process.env.HOST||'127.0.0.1';
  const server=createServer({game,data:process.env.STATE_DIRECTORY,trustProxy:process.env.TRUST_PROXY==='1',move:process.env.PARCELTS==='1'?MOVE:null});
  server.listen(port,host,()=>console.log(`Priekule: http://${host}:${port}`));
  for(const s of ['SIGINT','SIGTERM'])process.on(s,()=>server.stop().then(()=>process.exit(0)));
}
