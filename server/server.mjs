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
import {Readable,pipeline} from 'node:stream';
import v8 from 'node:v8';
import vm from 'node:vm';
import zlib from 'node:zlib';
import {createHash,randomBytes,scrypt,timingSafeEqual} from 'node:crypto';
import {fileURLToPath,pathToFileURL} from 'node:url';

const KINDS=new Set(['zigulis','twingo','bmw','golf','bora','golf3','golf3t','gc8','gsx','c5','civic','xc60','e91','e91d','e46t','cls500','t5','s4','audi80','passat','b6','a4','tt','superb','e36','e36ti','e39','e90','m4','m5e60','g63']);
// The Fabia is a public free-roam loan. KINDS also admits cars to races and leaderboards.
const canDrive=(kind,c)=>KINDS.has(kind)||kind==='fabia'||kind==='vespa'&&c.scooter?.()||kind==='vespa70'&&c.racer?.();
// The server ships without the game's car models or career saves. Validate
// possible drivetrains here. The garage checks ownership and fitted 4Motion.
const AWD=new Set(['golf','gc8','gsx','s4','a4','audi80','tt','superb','g63']),RWD=new Set(['zigulis','c5','bmw','e91','e91d','e46t','cls500','e36','e36ti','e39','e90','m4','m5e60']);
export function raceCar(kind,drive){
 if(!KINDS.has(kind)||kind==='t5')return false;
 if(drive==='AWD'&&kind==='bora')return true;
 return drive===(AWD.has(kind)?'AWD':RWD.has(kind)?'RWD':'FWD');
}
const LIMIT={room:16,rooms:200,listed:50,grid:8,sockets:800,address:48,message:1024,late:4096,rate:40,flood:1000,quiet:30000,empty:600000,mission:3000};
/** Every leaderboard, by the key under which the page keeps the player's own record (src/leaders.js), as they were before the boards of all courses. What is in them also stands there: adopt() in courseBoards(). A result outside from..to
 * did not come from the game. `more`: the bigger result is the better one, otherwise it is a time and the smaller one is. */
export const BOARDS=Object.fromEntries(Object.entries({'ligo.main':{from:25,to:3600},'ligo.joker':{from:25,to:3600},'ligo.gonka':{from:120,to:900}}).flatMap(([k,limits])=>[[k,limits],[k+'.ziema',limits]]));
/** Every course of the career with its length in metres, /3 when that is three laps, * where points count and not time. The game keeps the same ones (src/track-leaders.js), and
 * tools/track_leaders_test.mjs compares them. Whoever comes from a page with another length has driven another course. */
export const COURSES=Object.fromEntries(`
  arvids:2306 velta:1830 eduards:5548* anda:3700 dubults:6604* eriks:6200/4 ligo:3842/4 gatis:4194 brali:529* barons:4700 ralfs:3768/3 skaidrite:4000
  komandieris:3868 arvids-drags1:402 arvids-drags3:402 dzirnavas:2342 parka:2628/3 piecas:1830 kiwi:2760/3 radars1:5550* uguns:2984 cilpa:416* lauku:4116/3
  radars3:4000* angars:179* radars4:6562* zalu:5284/2 tomasa-drags:402 smilsu:436* dzirnavu:3704/4 komandants:4960 uzvaras:7416/3 diena1:1574 grants1:5512
  garnizons:7604/2 grants2:4618 mineralu:1908/3 vainode:6162 serviss:3474 varti:4448 judu:1203* baznicas:8676/3 valnu:4288 paplaka:3000 kingu:7398/3
  gramzda:2802/3 vecpils:2862/3 diena2:2656 nakts1:2028 nakts2:2830 nakts3:3356 drags1:402 drags2:402 drags3:402 drags4:402 drags5:402 radars2:5548*
  izkrit1:2856/3 likloci:648* otradi:1036* iela1:402 iela2:402 iela3:402 iela4:402 iela5:402 iela6:402 iela7:402 iela8:402 arvids2:402 velta2:3690/3
  dubults2:4744 eriks2:7746/3 ligo2:3608/4 ligo3:3736/4 gatis2:3344 gatis3:4684 klavs2:4632 klavs3:4272 barons2:402 ralfs2:402 skaidrite2:402 komandieris2:402
  ligo.main:930 ligo.joker:1020 ligo.gonka:4478/5`.trim().split(/\s+/).map(s=>{const [,id,length,laps,more]=/^(.+):(\d+)(?:\/(\d+))?(\*?)$/.exec(s);return [id,{length:+length,laps:+laps||0,more:!!more}]}));
/** `kept`: results of one course in one season, `shown`: of them on the page, `posts`: letters a minute from one address, `body`: characters of a letter,
 * `fastest`: metres a second nobody keeps up from start to finish, `since`: the day before which there were no boards. */
export const TRACKS={kept:100,shown:10,posts:90,body:6144,fastest:75,since:20261201};
/** The chat everyone hears, whatever room they are in (src/world-chat.js). The last messages wait in memory for those who come later.
 * `each` and `address`: how many messages one page and one address may send in ten seconds.
 * `near`: metres within which a message to those nearby is heard. */
export const CHAT={length:160,near:50,keep:40,age:3600000,each:5,address:20};
/** Races of the players (src/together.js), in milliseconds: how long others may join, from the start signal to green, for those behind the first one home, and at most.
 * `ask`: how long somebody may think about a stake in a drag, `again`: how long he has peace from the same player after a no,
 * `close`: how long after the first finish of a drag the other one's time may still be on its way here.
 * `tour`: how long everybody in the game may come along to a race in another season, `travel`: how long those are waited for whose page is loading, `ready`: from the last one there to the start signal.
 * `silent`: how long nothing is heard of the drivers of the computer until another page drives them. */
/** Riding along with another player, see src/passenger.js: metres and m/s at which somebody can get in, how many, and how long a question and a no last. */
export const RIDE={near:14,slow:1.5,seats:3,ask:20000,again:15000,cars:12};
/** What the page of a driver shows to his passengers, see src/ride-show.js: only short lines, numbers and lists of them, at most four deep. */
const VIEW=new Set(['b','i','c','n','l','t','d','q','g','r','e','w']),short=(s,n)=>s.replace(/[\p{Cc}\p{Zl}\p{Zp}]/gu,' ').slice(0,n);
const shown=(v,deep=0)=>v===null||Number.isFinite(v)?v:typeof v==='string'?short(v,80):Array.isArray(v)&&v.length<=16&&deep<3?v.map(o=>shown(o,deep+1)??null):null;
export const cleanView=v=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.entries(v).filter(([k])=>VIEW.has(k)).map(([k,o])=>[k,shown(o)])):null;
/** The cars that only the driver's page knows: [number, name, kind, colour, plate, drawing, kit, police]. */
export const cleanCrew=list=>Array.isArray(list)&&list.length<=RIDE.cars&&list.every(o=>Array.isArray(o)&&Number.isInteger(o[0])&&o[0]>0&&o[0]<1000&&typeof o[2]==='string'&&/^[a-z0-9]{1,12}$/.test(o[2]))
  ?list.map(([n,name,kind,color,plate,livery,kit,police])=>{const id=s=>typeof s==='string'&&/^[a-z0-9-]{1,20}$/i.test(s)?s:null;
    return [n,cleanName(name),kind,typeof color==='string'&&/^#[0-9a-f]{6}$/i.test(color)?color:null,plain(plate,12)||null,id(livery),id(kit),police===1||police===2?police:0]}):null;
const crewPoses=list=>{if(!Array.isArray(list)||list.length>RIDE.cars)return null;const out=[];for(const o of list){const pose=Array.isArray(o)&&Number.isInteger(o[0])&&o[0]>0&&o[0]<1000&&cleanPose(o.slice(1));if(!pose)return null;out.push([o[0],...pose])}return out.length?out:null};
export const MEET={gather:20000,tour:30000,travel:90000,ready:4000,pick:15000,ask:30000,again:30000,close:600,count:5000,late:60000,most:900000,silent:3000};
/** The races for which people come from another season, by the id of the course, and the name of their room. */
const TOURS={gramzda:'Gramzdas ledus aplis'};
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
  return [round(x,100),round(z,100),round(dir,1000),round(speed,100),round(steer,100),round(slip,1000),flags&0x3ffffff];
}
const plain=(s,length)=>(typeof s==='string'?s:'').normalize('NFC').replace(/[^\p{L}\p{N} ._-]/gu,'').replace(/\s+/g,' ').trim().slice(0,length).trim();
export const cleanName=s=>plain(s,16)||'Viesis';
/** What a room is called in the list. '' when its maker gave no name. */
export const cleanTitle=s=>plain(s,24);
/** Colour id, tenths of rust and, when there is light under the car, its id. The page knows the colours; an unknown one is the factory colour there. */
const cleanId=id=>typeof id==='string'&&/^[a-z]{1,12}$/.test(id)?id:null;
/** After it the height of the air suspension, -10 to 10, the inches the wheels are bigger, -2 to 2 and the id of the body kit, then the number plate and last the stickers. What is as from the factory or unknown is left out. */
const level=(n,most)=>Number.isInteger(n)&&Math.abs(n)<=most?n||0:0;
const cleanTail=(neon,height,rims,kit,style,color,offset,rear,plate,stickers)=>stickers?[neon,height,rims,kit,style,color,offset,rear===offset?null:rear,plate,stickers]:plate?[neon,height,rims,kit,style,color,offset,rear===offset?null:rear,plate]:rear!==null&&rear!==offset?[neon,height,rims,kit,style,color,offset,rear]:offset?[neon,height,rims,kit,style,color,offset]:color?[neon,height,rims,kit,style,color]:style?[neon,height,rims,kit,style]:kit?[neon,height,rims,kit]:rims?[neon,height,rims]:height?[neon,height]:neon?[neon]:[];
/** Up to twelve stickers of the paint shop in one word, see src/stickers.js. */
const cleanStickers=w=>typeof w==='string'&&/^(?:[a-z]{2}[blrtfeBLRTFE][0-9a-z]{10}[0-9a-f]{12}){1,12}$/.test(w)?w:null;
export const cleanLook=l=>Array.isArray(l)?[cleanId(l[0]),Number.isInteger(l[1])&&l[1]>=0&&l[1]<=10?l[1]:0,...cleanTail(cleanId(l[2]),level(l[3],10),level(l[4],2),cleanId(l[5]),cleanId(l[6]),cleanId(l[7]),level(l[8],4),Number.isInteger(l[9])&&Math.abs(l[9])<=4?l[9]:null,typeof l[10]==='string'&&/^(?=.{2,10}$)[A-Z0-9]+(?:[ -][A-Z0-9]+)*$/.test(l[10])?l[10]:null,cleanStickers(l[11]))]:[null,0];
/** What a player has written: one line, no invisible characters except those that hold an emoji together, no towers of accents. '' if nothing is left. */
export const cleanText=s=>(typeof s==='string'?s:'').normalize('NFC').replace(/[\p{Cc}\p{Zl}\p{Zp}]/gu,' ').replace(/[^\P{C}\u200d]/gu,'').replace(/(\p{M}{2})\p{M}+/gu,'$1').replace(/\s+/g,' ').trim().slice(0,CHAT.length).replace(/[\ud800-\udbff]$/,'').trim();
export const cleanRoom=s=>typeof s==='string'&&/^[A-Z0-9]{3,8}$/.test(s)?s:null;

/** Who has the game open right now. A page repeats its id every 20 seconds (src/live.js); one that has gone silent is forgotten. */
export function presence({quiet=50000,most=5000,perAddress=24,clock=()=>performance.now()}={}){
  const seen=new Map(),badges=new Map();
  const sweep=()=>{const now=clock();for(const [id,p] of seen)if(now-p.at>quiet)seen.delete(id)};
  return {
    // Only the authenticated chat socket can mark its page. An older socket may close after reconnect.
    badge(id,socketId,badge){if(typeof id==='string'&&/^[a-z0-9]{12}$/.test(id))badges.set(id,{socketId,badge})},
    unbadge(id,socketId){if(badges.get(id)?.socketId===socketId)badges.delete(id)},
    count(){sweep();return seen.size},
    /** Everyone's name and car, whoever asks comes first and is marked with 1. The ids stay here. */
    who(id){
      sweep();const own=seen.get(id),row=(p,me=0)=>badges.has(p.id)?[p.name,p.kind,me,badges.get(p.id).badge]:me?[p.name,p.kind,me]:[p.name,p.kind];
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
export function courseBoards(folder,now=()=>Date.now(),badgeOf=()=>false){
  // Whose account has a mark by the name (DEV, CM): {key of the player: key of the account}. What it is now is looked up each time, so whoever loses it has none here either.
  const marked=new Map();
  const file=folder&&path.join(folder,'trases.json'),boards=new Map();let timer=null; // key: [{key,name,r:[result,car,power,day,length,other]}], the best first
  // A course of laps has two boards: `kiwi` by the time of all laps and `kiwi.aplis` by the best one. `other` is the other time of the same run, null for whoever was knocked out before the end.
  const lapped=key=>/\.aplis(\.ziema)?$/.test(key);
  const courseOf=key=>{const id=key.replace(/(\.aplis)?(\.ziema)?$/,''),c=Object.hasOwn(COURSES,id)?COURSES[id]:null;return c&&(c.laps||!lapped(key))?c:null};
  const day=t=>+new Date(t).toISOString().slice(0,10).replaceAll('-','');
  // `old`: from the time when only Līgo had a board. Then neither the power nor the day was kept, nor the best lap, and not always the car.
  function fits(key,r,old=false){
    const c=courseOf(key);if(!c||!Array.isArray(r))return false;
    const [value,car,power,at,length,other=null]=r,lap=lapped(key),within=(t,metres)=>Number.isFinite(t)&&t>=metres/TRACKS.fastest&&t<=3600,round1=c.length/(c.laps||1),limits=BOARDS[key];
    if(limits&&!(value>=limits.from&&value<=limits.to))return false;
    if(old&&limits&&at===null)return length===c.length&&power===null&&other===null&&(car===null||KINDS.has(car));
    if(c.laps?lap?other!==null&&!(within(other,c.length)&&other>=value):!(within(other,round1/2)&&other<=value):other!==null)return false;
    return Number.isFinite(value)&&(c.more?value>=1&&value<=1e6:within(value,lap?round1/2:c.length))&&KINDS.has(car)
      &&(power===null||Number.isInteger(power)&&power>=20&&power<=2000)&&Number.isInteger(at)&&at>=TRACKS.since&&at<=day(now()+86400000)&&length===c.length;
  }
  function add(board,key,name,r){
    const more=courseOf(board).more,list=boards.get(board)||[],better=(a,b)=>more?a>b:a<b,mine=[round(r[0],100),...r.slice(1,5),r[5]?round(r[5],100):null],old=list.findIndex(o=>o.key===key);
    // The same run may first have come without its power and day.
    if(old>=0){const was=list[old].r;if(!better(mine[0],was[0])&&!(mine[0]===was[0]&&was[3]===null&&mine[3]!==null))return false;list.splice(old,1)}
    const after=list.findIndex(o=>better(mine[0],o.r[0]));list.splice(after<0?list.length:after,0,{key,name,r:mine});
    list.length=Math.min(list.length,TRACKS.kept);boards.set(board,list);return list.some(o=>o.key===key);
  }
  if(file)try{
    const {trases,zimes}=JSON.parse(fs.readFileSync(file,'utf8'));
    for(const [own,account] of Object.entries(zimes||{}))if(/^[0-9a-f]{64}$/.test(account))marked.set(own,account); // the accounts are not open yet: the list is asked later
    for(const [board,list] of Object.entries(trases))for(const [key,name,...r] of list)if(fits(board,r,true))add(board,key,cleanName(name),r);
  }catch(e){
    if(e.code!=='ENOENT'){console.error('Trašu tabulas nevar nolasīt: '+e.message);try{fs.renameSync(file,file+'.bojats')}catch{}boards.clear()}
  }
  function flush(){
    if(!timer)return;clearTimeout(timer);timer=null;
    try{fs.writeFileSync(file+'.jauns',JSON.stringify({trases:Object.fromEntries([...boards].map(([k,list])=>[k,list.map(o=>[o.key,o.name,...o.r])])),...marked.size&&{zimes:Object.fromEntries(marked)}}));fs.renameSync(file+'.jauns',file)}
    catch(e){console.error('Trašu tabulas nevar saglabāt: '+e.message)}
  }
  return {
    flush,
    /** Results of the old Līgo leaderboard, as [key, name, board, [seconds, car]]. */
    adopt(all){for(const [key,name,board,[value,car]] of all){const r=[value,car,null,null,courseOf(board)?.length,null];if(fits(board,r,true))add(board,key,name,r)}},
    /** Takes the results of a page, if it brings any, and answers with one board, or null when the letter makes no sense. `account`: the key of the account that the page has proved to be its own. */
    ask({id,name,course,results}={},account=''){
      if(typeof course!=='string'||!courseOf(course))return null;
      let own='';
      if(id!==undefined){
        if(typeof id!=='string'||!/^[A-Za-z0-9_-]{16,40}$/.test(id)||typeof name!=='string'||!/[\p{L}\p{N}]/u.test(name))return null;
        own=createHash('sha256').update(id).digest('base64url').slice(0,22);const called=cleanName(name);let changed=false;
        for(const [board,r] of Object.entries(results&&typeof results==='object'?results:{}).slice(0,60))if(fits(board,r)&&add(board,own,called,r))changed=true;
        for(const list of boards.values())for(const o of list)if(o.key===own&&o.name!==called){o.name=called;changed=true}
        if(account&&badgeOf(account)&&marked.get(own)!==account){marked.set(own,account);changed=true}
        if(changed&&file)timer??=setTimeout(flush,3000);
      }
      const list=boards.get(course)||[];
      const place=list.findIndex(o=>o.key===own)+1,badge=o=>badgeOf(marked.get(o.key))||false,line=o=>[o.name,...o.r.slice(0,4),o.r[5],...badge(o)?[badge(o)]:[]];
      // Whoever is further down gets his own line as well.
      return {count:list.length,place,top:list.slice(0,TRACKS.shown).map(line),...place>TRACKS.shown&&{mine:line(list[place-1])}};
    }
  };
}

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
    /** Everything in it, or only what belongs to the player with this id, for adopt(). */
    results(id){const own=id&&keyOf(id);return [...players].filter(([key])=>!own||key===own).flatMap(([key,p])=>Object.entries(p.results).map(([board,r])=>[key,p.name,board,r]))},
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
const isCover=name=>/^ielādes ekrāns(,|$)/.test(name); // the same as in src/hitch-count.js: a loading screen is no long frame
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
  const day=()=>new Date(clock()).toISOString().slice(0,10),keyOf=r=>[r.diena,r.versija,r.grafika,r.telefons,r.ziema,r.parluks,...r.dalas?['dalas']:[]].join('|');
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
      if(!m||typeof m!=='object'||!/^\d{1,3}\.\d{1,5}$/.test(m.versija)||!['basic','poor','light','medium','hd','full','ultra','ultraplus'].includes(m.grafika))return false;
      const {s,n,h,c,p}=m,ms=s*1000;
      if(!Number.isFinite(s)||s<1||s>HITCH.seconds||!whole(n,s*400)||!Array.isArray(h)||h.length!==HITCH.columns||!h.every(v=>whole(v,n))||h.reduce((a,b)=>a+b,0)!==n)return false;
      if(!Array.isArray(c)||c.length>24||!c.every(r=>Array.isArray(r)&&r.length===4&&typeof r[0]==='string'&&/^[\p{Ll}\p{Lu}\d .,-]{1,60}$/u.test(r[0])&&whole(r[1],n)&&whole(r[2],ms)&&whole(r[3],ms)))return false;
      if(!Array.isArray(p)||p.length>12||!p.every(r=>Array.isArray(r)&&r.length===4&&Number.isInteger(r[0])&&Number.isInteger(r[1])&&validPosition(r[0],r[1])&&whole(r[2],n)&&whole(r[3],ms)))return false;
      // The game's own milliseconds, and the picture when it was sent, in per cent: how sharp, how far one sees, whether every second frame is left out,
      // and in newer versions whether the device itself shows only 30, whether the player has chosen that and whether he has chosen 140.
      const {j=0,b=[]}=m,told=Array.isArray(b)&&[3,5,6].includes(b.length);if(!whole(j,ms*2)||!Array.isArray(b)||b.length&&!told||!b.every(v=>whole(v,100)))return false;
      // How many frames of a computer's graphics card were timed, their milliseconds together and, in newer versions, how many of them took it nearly the whole frame or more.
      const {g=[0,0]}=m;if(!Array.isArray(g)||![2,3].includes(g.length)||!whole(g[0],n)||!whole(g[1],g[0]*1000)||g.length>2&&!whole(g[2],g[0]))return false;
      const row={diena:day(),versija:m.versija,grafika:m.grafika,...m.dalas===true&&{dalas:true},telefons:!!m.telefons,ziema:!!m.ziema,parluks:browserOf(agent),lapas:0,s:0,n:0,h:Array(HITCH.columns).fill(0),c:new Map(),p:new Map(),k:new Map()},key=keyOf(row);
      const old=rows.get(key)||row;
      old.lapas++;old.s=Math.round((old.s+s)*10)/10;old.n+=n;h.forEach((v,i)=>{old.h[i]+=v});
      for(const [name,...sums] of c)add(old.c,name,HITCH.names,sums,true);
      for(const [x,z,...sums] of p)add(old.p,x+','+z,HITCH.places,sums);
      add(old.k,cardFamily(m.karte),HITCH.cards,[s,...[1,2].map(i=>c.reduce((a,r)=>isCover(r[0])?a:a+r[i],0)),...told?[s,j,...[0,1,2,3,4,5].map(i=>(b[i]||0)*s)]:Array(8).fill(0),g[0],g[1],...g.length>2?[g[2],g[0]]:[0,0]]);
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
// What the pages get is the value: `true` is the golden DEV, 'cm' the green CM (src/name-badge.js). One account has one mark.
const developers=["7d4bc54088a09817ea59688b398a5e0295fb4dd4e0ac5c129a19a40657ee5404","63b8e56bb21efcb67e2b7f51a831b61312d856a8e885c664c79ce6b477f0e75f","69658e741f29433f830cf63f0b2049a314f7b835320db9c762ebaf5b9b74f16c"];
const managers=["22431843984a651fbf5a41ba5c2f3f3c2f6ce48e35e958d61acdc25e66863446"];
const badged=new Map([...managers.map(key=>[key,'cm']),...developers.map(key=>[key,true])]);
// Account keys are independent of badges. Changing a badge must not change who can ride.
const scooterRiders=new Set([
 '22431843984a651fbf5a41ba5c2f3f3c2f6ce48e35e958d61acdc25e66863446',
 '63b8e56bb21efcb67e2b7f51a831b61312d856a8e885c664c79ce6b477f0e75f',
 '69658e741f29433f830cf63f0b2049a314f7b835320db9c762ebaf5b9b74f16c'
]);
// Who may change the physics while he drives, see src/fizika.js. Only his own car in free driving, so nothing here depends on it.
const tuners=new Set([developers[0]]);
// Only developers ride the 70 cc Vespa. The usual scooter has its own list.
const racers=new Set(developers);
export function accounts(folder,badges=badged,riders=scooterRiders,physics=tuners,fast=racers){
  const tickets=new Map();
  function takeRights(ticket){
    const t=tickets.get(ticket);if(!t)return {};
    tickets.delete(ticket);
    const valid=()=>{try{return !!load(t.key)?.tokens.includes(t.own)}catch{return false}};
    if(t.until<=Date.now()||!valid())return {};
    return {key:t.key,badge:badges.get(t.key)||false,scooter:riders.has(t.key)?valid:null,racer:fast.has(t.key)?valid:null};
  }
  const takeBadge=ticket=>takeRights(ticket).badge||false;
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
    takeRights,takeBadge,badgeOf:key=>badges.get(key)||false,minute(){tries.clear();calls.clear();for(const [id,t] of tickets)if(t.until<=Date.now())tickets.delete(id)},tenMinutes(){wrong.clear()},hour(){fresh.clear()},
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
      if(m.do==='vespa')return [200,{allowed:riders.has(key)}];
      if(m.do==='vespa70')return [200,{allowed:fast.has(key)}];
      if(m.do==='fizika')return [200,{allowed:physics.has(key)}];
      if(m.do==='zime'){
        if(!badges.has(key)&&!riders.has(key)&&!fast.has(key))return [200,{}];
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
  const shell=Buffer.concat(pieces).toString().replace(/data:image\/(webp|jpeg);base64,([A-Za-z0-9+/=]+)/g,(_,type,text)=>{
    const image=Buffer.from(text,'base64'),path='/d/'+assetId(image)+'.'+type;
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
/** The bytes of a file that stays open for everybody. A stream made by fs would close it when a visitor leaves halfway, even with
 * autoClose:false. Its number then went to the next connection, and the server took the words of a stranger for its own. */
async function* shared(fd,size){
  for(let at=0;at<size;){
    const b=Buffer.allocUnsafe(Math.min(65536,size-at)),n=await new Promise((ok,no)=>fs.read(fd,b,0,b.length,at,(e,n)=>e?no(e):ok(n)));
    if(!n)throw Error('Priekule.html.gz ir mainīts');
    at+=n;yield b.subarray(0,n);
  }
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
    const list=fs.readdirSync(dir).map(f=>{const at=path.join(dir,f),stat=fs.statSync(at),[,name,quick]=/^([\w-]{20}(?:\.js|\.webp|\.jpeg)?)(\.5)?\.br$/.exec(f)||[];return {path:at,size:stat.size,at:stat.mtimeMs,name,quick:!!quick}});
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
      text+=s;for(let at;n<urls.length&&(at=text.indexOf('\n'))>=0;text=text.slice(at+1)){const [size,quick]=text.slice(0,at).split(' ').map(Number);tell(urls[n],{path:jobs[n][quick?3:4],size,quick:!!quick});n++}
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
        return {size,send:to=>pipeline(Readable.from(shared(file,size),{objectMode:false}),to,()=>{})}; // open as long as the server runs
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

// tools/pack.mjs writes the media index here and the MP3 and MP4 bytes to the unused
// whole-page .br slot of a split release. Local development reads muzika/ and server/.
const radio=/*RADIO*/{};
const PLATES='numurzimes.mp4';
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
    const files=new Set(Object.keys(packed).filter(name=>name!==PLATES));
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
    intro(req,res){return media(PLATES,path.join(path.dirname(game),'server',PLATES),'video/mp4',req,res)},
    /** Serve a song by the address in the list. Returns false when it is not there. Whatever a stranger asks for must not throw: that would stop the server for everybody. */
    serve(address,req,res){
      let name;try{name=decodeURIComponent(address)}catch{return false}
      if(!this.list().some(s=>s.file===name))return false;
      return media(name,path.join(dir,name),'audio/mpeg',req,res);
    }
  };
  function media(name,local,type,req,res){
    const part=packed[name],range=req.headers.range;
    const full=part?game+'.br':local,offset=part?.offset??0;
    let size=part?.size;
    if(!part){
      let stat;try{stat=fs.statSync(full)}catch{return false}
      if(!stat.isFile())return false;
      size=stat.size;
    }
    let start=0,end=size-1;
    res.setHeader('Content-Type',type);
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
}

/** The old address and the new one. PARCELTS=1 (server/domens.sh) makes the old one send everybody on. */
export const MOVE={from:'priekule.autobums.lv',to:'https://nfspriekule.lv'};
// The old domain serves this page on its own. No game code or assets are needed for the handover.
const plates=host=>`
<style>
*{box-sizing:border-box}
body{margin:0;min-height:100vh;overflow:hidden;background:radial-gradient(ellipse at center,#13264b,#040711 72%) #040711;color:#fff;font:600 16px system-ui,sans-serif}
video{position:fixed;left:50%;top:50%;width:min(100vw,177.78vh);transform:translate(-50%,-50%);opacity:0}
nav{position:fixed;inset:max(16px,env(safe-area-inset-top)) 4% auto;display:flex;justify-content:space-between;align-items:center}
button{color:white;background:#040914cf;border:1px solid #ffffff50;border-radius:6px;min-height:44px;padding:0 16px;font:inherit;cursor:pointer}
button:hover,button:focus-visible{background:#fff;color:#09172b}
#skip{margin-left:auto}
main{position:fixed;left:0;right:0;top:50%;text-align:center;transform:translateY(-50%)}
del{color:#cad6e5;text-decoration-color:#fa5947;font-size:clamp(16px,3vw,34px)}
small{display:block;color:#aec6ec;font-size:clamp(12px,1.5vw,17px);letter-spacing:.18em;text-transform:uppercase;margin-top:1.6em}
a{display:inline-block;font-size:min(12vw,14vh);font-weight:800;letter-spacing:-.05em;color:white;text-decoration:none}
.waiting del{text-decoration:none}
.waiting main div{display:none}
.playing video{opacity:1}
.playing main{top:93%;pointer-events:none}
.playing main div{opacity:0;transform:translateY(12px);transition:opacity .28s,transform .28s}
.playing main:focus-within div,.playing.arrived main div{opacity:1;transform:none;pointer-events:auto}
.playing a{font-size:clamp(18px,3.8vh,40px);text-shadow:0 1px 5px #000}
.playing del,.playing small{display:none}
@media(max-aspect-ratio:1/1){
 video{width:119vw;mask-image:linear-gradient(transparent,#000 6%,#000 94%,transparent)}
 .playing main{top:calc(74% + 13vw)}
 .playing small{display:block;margin:0 0 .4em}
 .playing a{font-size:min(10vw,6vh)}
}
@media(max-aspect-ratio:3/4){
 .playing main{inset:0;transform:none}
 .playing main div{position:absolute;inset:calc(62% + 19vw) 0 auto}
 .playing del{display:block;position:absolute;inset:auto 0 calc(60% + 17vw);font-size:6.5vw;text-decoration:none}
 .playing del span{position:relative}
 .playing del span::after{content:"";position:absolute;inset:76% -3% auto;height:.11em;background:#fa4939;transform:rotate(-5deg) scaleX(0);transition:transform .35s;transform-origin:left}
 .playing.replaced del span::after{transform:rotate(-5deg) scaleX(1)}
}
</style>
<body hidden>
<video id="film" playsinline preload="none" aria-label="Priekules aplī BMW E46 maina priekšējo numurzīmi"></video>
<main><del><span>${MOVE.from}</span></del><div><small>Spēles jaunā adrese</small><a id="a" href="https://${host}/"><span>${host}</span></a></div></main>
<nav><button id="sound" hidden>Ieslēgt skaņu</button><button id="skip">Izlaist</button></nav>`;

// Try with sound first. Mobile browsers generally allow only muted playback before the first tap.
function playPlates(go,limit,src){
  const film=document.getElementById('film'),sound=document.getElementById('sound');
  let failed=false;
  function fallback(){
    if(failed)return;
    failed=true;
    film.pause();sound.hidden=true;
    document.body.classList.remove('waiting','playing','replaced','arrived');
    limit(2200);
  }
  function label(){sound.textContent=film.muted?'Ieslēgt skaņu':'Izslēgt skaņu'}
  film.onended=go;
  film.onerror=fallback;
  film.onplaying=()=>{
    if(failed){film.pause();return}
    document.body.classList.remove('waiting');
    document.body.classList.add('playing');
    label();sound.hidden=false;
  };
  film.ontimeupdate=()=>{
    document.body.classList.toggle('replaced',film.currentTime>=3.4);
    document.body.classList.toggle('arrived',film.currentTime>=4.4);
  };
  sound.onclick=()=>{
    film.muted=!film.muted;label();
    if(film.paused)film.play().catch(fallback);
  };
  document.body.classList.add('waiting');
  film.src=src;
  film.play().catch(()=>{
    if(failed)return;
    film.muted=true;
    film.play().catch(fallback);
  });
}

/** A plain redirect would lose the progress of every guest, because the browser keeps it for each address apart. So this page
 * takes it along behind the #, where src/move-in.js picks it up. Nothing is erased here. Firefox takes links of up to 1 MB:
 * if there is more, the largest ghosts stay behind.
 * Keep old icons on the same origin with their own saves. Only a browser visit to the old site gets the film,
 * never the automatic /parcelt trip to collect progress. */
export const movePage=to=>`<!DOCTYPE html><html lang="lv"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>NFS Priekule</title><link rel="canonical" href="${to}/">
${plates(new URL(to).host)}
<script>(function(){
var to=${JSON.stringify(to)},l=location,path=l.pathname+l.search,hash=l.hash,d={},i,k,url,seen='priekule-adrese-video',icon=l.pathname!=='/parcelt'&&(navigator.standalone===true||matchMedia('(display-mode: standalone)').matches);
if(icon)return l.replace(path+(l.search?'&':'?')+'ikona=1'+hash);
if(l.pathname==='/parcelt'){path=new URLSearchParams(l.search).get('uz')||'/';if(path[0]!=='/')path='/';i=path.indexOf('#');hash=i<0?'':path.slice(i);if(i>=0)path=path.slice(0,i)}
try{for(i=0;i<localStorage.length;i++){k=localStorage.key(i);if(k!==seen)d[k]=localStorage.getItem(k)}}catch(e){}
function text(){return new TextEncoder().encode(JSON.stringify({h:hash,d:d}))}
var ghosts=Object.keys(d).filter(function(k){return /^priekule\\.(s[23]\\.)?spoks\\./.test(k)}).sort(function(a,b){return d[a].length-d[b].length}),b=text(),size=b.length,s='',n;
if(size>675000){while(size>675000&&ghosts.length){k=ghosts.pop();size-=k.length+d[k].length;delete d[k]}b=text()}
for(n=0;n<b.length;n+=8192)s+=String.fromCharCode.apply(null,b.subarray(n,n+8192));
var sent=btoa(s).replace(/\\+/g,'-').replace(/\\//g,'_').replace(/=+$/,'');
url=to+path+'#parcelt='+sent;
if(l.pathname==='/parcelt')return l.replace(url);
// Remember it before playback: a reload, a skip or a second tab must not restart it.
try{if(localStorage.getItem(seen))return l.replace(url);localStorage.setItem(seen,'1')}catch(e){return l.replace(url)}
var link=document.getElementById('a');link.href=url;
document.body.hidden=false;
var timer,still=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
function go(){clearTimeout(timer);l.replace(url)}
function limit(ms){clearTimeout(timer);timer=setTimeout(go,ms)}
link.onclick=function(e){e.preventDefault();go()};
document.getElementById('skip').onclick=go;
document.onkeydown=function(e){if(e.key==='Escape')go()};
limit(still?2200:9000);
if(!still)(${playPlates})(go,limit,'/${PLATES}');
})()</script></html>`;

// Public guides stay small even when the game is served as a single file.
const site='https://nfspriekule.lv';
const guides=[
  ['priekule','Priekule','No pilsētas ielām līdz lidlaukam',
    'Spēlē NFS Priekule vari sākt pie Zviedru vārtiem, izmēģināt Baznīcas un Vaiņodes ielas apli un aizbraukt līdz Priekules lidlaukam.',
    'Kā atrast skrejceļu?',
    'Izbrauc uz Purmsātu ceļa un meklē angāru. Gar angāru un siena ruļļiem var nokļūt uz skrejceļa. Ja gribi turpināt braucienu ārpus pilsētas, atgriezies uz ceļa un dodies uz Purmsātiem.'],
  ['bunka','Bunka','Pa V1206 līdz Bunkas kultūras namam',
    'Lai spēlē NFS Priekule aizbrauktu uz Bunku, no Priekules dodies pa V1206. Lai sāktu braucienu pašā Bunkā, izvēlies starta vietu “Bunkas dome pie kultūras nama”.',
    'Vai vari atrast ceļu atpakaļ?',
    'Pie domes apgriez auto un pamēģini aizbraukt atpakaļ uz Priekuli bez kartes. Ja apmaldies, datorā nospied M un atrodi ceļu starp Bunku un Priekuli.'],
  ['vainode','Vaiņode','Centra aplis un Brīvības ielas taisne',
    'Spēlē NFS Priekule vari sacensties Vaiņodes centra aplī un Brīvības ielas taisnē. Lai pirms sacīkstēm izpētītu ielas, sāc pie Vaiņodes stacijas.',
    'Kuras sacīkstes izvēlēties?',
    'Ralfa centra aplī vari atkārtoti trenēt tos pašus līkumus. Garākam braucienam izvēlies Skaidrītes sacīkstes cauri Vaiņodei. Ja gribi pārbaudīt auto paātrinājumu, meklē Komandiera braucienu Brīvības ielā.'],
  ['purmsati','Purmsāti','Pa V1211 uz Mežupes pamatskolu',
    'Lai spēlē NFS Priekule nokļūtu Purmsātos, no Priekules brauc pa V1211. Atrodi Purmsātu muižu, izbrauc Jauno un Dārza ielu un sameklē Mežupes pamatskolu.',
    'Kā sākt tuvāk skolai?',
    'Starta vietu sarakstā izvēlies “Mežupes pamatskola”. Ja gribi iepazīt arī ceļu līdz skolai, sāc no vietas “Purmsāti” un mēģini atrast pagalmu pēc kartes.'],
  ['gramzda','Gramzda','Ledus aplis Gramzdas karjerā',
    'Spēlē NFS Priekule ledus trase atrodas Gramzdas karjerā. Brauc no Priekules pa P114 vai izvēlies starta vietu “Gramzdas karjers”. Pie apļa izvēlies auto un piedziņas klasi.',
    'Kā sagatavoties braucienam uz ledus?',
    'Kad spēle piedāvā ziemas riepas, uzmontē tās. Pirmo apli izbrauc lēnāk un atceries, kur auto sāk slīdēt. Nākamajā aplī pirms šiem līkumiem atlaid gāzi agrāk.'],
  ['vecpils','Vecpils','Autokross un Džokera aplis',
    'Vecpils autokross spēlē NFS Priekule ir trīs apļu sacīkstes pa māla segumu. Vienā no apļiem jāizbrauc Džokera atzars. Trasi vari izvēlēties karjerā vai kopīgajās sacīkstēs.',
    'Kāpēc finišā pieskaita desmit sekundes?',
    'Ja izlaid Džokeru, spēle rezultātam pieskaita desmit sekundes. Pirmajā braucienā izmēģini atzaru uzreiz, lai atlikušajos divos apļos vari koncentrēties uz līkumiem.']
];
const gameInfo={
  '@type':'VideoGame','@id':site+'/#spele',name:'NFS Priekule',url:site+'/',
  inLanguage:'lv',genre:'Autosacīkstes',gamePlatform:'Tīmekļa pārlūks'
};
const guidePages=new Map();
const navigation=guides.map(([slug,name])=>`<a href="/${slug}">${name}</a>`).join(' ');
function guide(path,title,name,intro,body){
  const url=site+path;
  const schema={'@context':'https://schema.org','@type':'WebPage',url,name:title,
    inLanguage:'lv',description:intro,about:gameInfo};
  guidePages.set(path,`<!doctype html>
<html lang="lv"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title><meta name="description" content="${intro}">
<link rel="canonical" href="${url}">
<link rel="icon" href="/icon.png">
<script type="application/ld+json">${JSON.stringify(schema).replaceAll('<','\\u003c')}</script>
<style>
:root{color-scheme:dark;--gold:#ffcb60}
body{background:#131417;color:#f8f6ef;margin:auto;max-width:660px;padding:clamp(24px,6vh,72px) 6vw;font:17px/1.55 system-ui}
a{color:var(--gold);text-underline-offset:.2em}
header{display:flex;align-items:center;gap:9px;font:bold clamp(10px,3vw,13px) system-ui;letter-spacing:.13em;text-transform:uppercase}
header:before{content:"";width:24px;height:17px;transform:skew(-22deg);background:repeating-linear-gradient(90deg,var(--gold) 0 5px,transparent 5px 8px)}
header a{text-decoration:none}header a:last-child{margin-left:auto;letter-spacing:.04em}header span{color:#babcc1;border-left:1px solid #67686c;padding-left:12px}
h1{font:italic 900 clamp(40px,10vw,76px)/1 system-ui;letter-spacing:-.04em;margin:28px 0 18px;text-wrap:balance}
h2{font-size:1.28em;line-height:1.25;margin:1.35em 0 .4em;text-wrap:balance}
p{color:#d3d4d7;margin:0 0 1em}main>p:first-of-type{font-size:1.1em;color:#f8f6ef}
.play{display:inline-block;background:var(--gold);color:#131417;font-weight:bold;padding:12px 22px;text-decoration:none;border-radius:6px}
nav{border-top:1px solid #494950;margin-top:30px;padding-top:10px}
nav a{display:inline-block;padding:10px 12px 10px 0}
</style></head><body>
<header><a href="/">NFS Priekule</a><span>Ceļvedis</span><a href="/">Spēlēt →</a></header>
<main><h1>${name}</h1><p>${intro}</p>
${body}
<a class="play" href="/">Spēlēt NFS Priekule →</a>
</main><nav aria-label="Spēles ceļveži"><a href="/par-speli">Par spēli</a> ${navigation}</nav></body></html>`);
}
guide('/par-speli','NFS Priekule – braukšanas spēle Dienvidkurzemē','NFS Priekule',
  'NFS Priekule ir latviešu valodā veidota braukšanas spēle pārlūkā. Vari izbraukt Priekules ielas, sacensties ar citiem braucējiem un kopā ar draugiem iepazīt Dienvidkurzemi.',
  `<h2>Kā sākt spēlēt?</h2>
<p>Datorā, telefonā vai planšetē atver <a href="/">nfspriekule.lv</a>, ieraksti vārdu un sāc spēli. Konts un instalēšana nav obligāti. Datorā stūrē ar bultiņām vai WASD un atver karti ar taustiņu M.</p>
<h2>Kur aizbraukt pirmajā reizē?</h2>
<p>Sāc pie Zviedru vārtiem <a href="/priekule">Priekulē</a>. Kartē izvēlies “Priekules lidlauks” un spied “Atzīmēt kā mērķi”. Seko oranžajai līnijai. No lidlauka vari turpināt ceļu uz <a href="/purmsati">Purmsātiem</a>.</p>
<p>Ja gribi sacensties, izmēģini <a href="/vainode">Vaiņodes centra apli</a>, <a href="/gramzda">Gramzdas karjera ledu</a> vai <a href="/vecpils">Vecpils autokrosu</a>.</p>
<h2>Vai spēles karte atbilst īstajai Priekulei?</h2>
<p>Ielu un ēku izvietojuma pamatā ir OpenStreetMap un Valsts zemes dienesta dati. Spēlē vari atpazīt Zviedru vārtus, Priekules luterāņu baznīcu un ceļu uz <a href="/bunka">Bunku</a>. Ēku izskats un sacīkšu trases ir pielāgotas spēlei. <a href="https://github.com/klavs332/GTAPriekule/blob/main/docs/avoti.md">Kā veidota karte</a></p>
<h2>Kā spēlēt ar draugiem?</h2>
<p>Sākuma lapā izvēlies “Spēlēt kopā” un izveido istabu. Spied “Uzaicināt draugus” un nosūti saiti vai istabas kodu. Vienā istabā var būt līdz ${LIMIT.room} spēlētājiem.</p>`);
for(const [slug,name,heading,intro,question,tip] of guides){
  guide('/'+slug,`${name} – ${heading} | NFS Priekule`,name,intro,
    `<h2>${question}</h2><p>${tip}</p>`);
}
const sitemap=`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${['/',...guidePages.keys()].map(path=>`<url><loc>${site}${path}</loc></url>`).join('\n')}
</urlset>`;

export function createServer({game,data='',badges,riders=scooterRiders,physics,fast,trustProxy=false,tick=66,meet=MEET,packedRadio=radio,move=null}){
  const page=load(game,data);tidy();
  const leaders=leaderboards(data),tracks=courseBoards(data,undefined,key=>konti.badgeOf(key)),trackPosts=new Map(),live=presence(),konti=accounts(data,badges,riders,physics,fast),posts=new Map(),felt=hitchSums(data),reports=new Map(),music=muzika(game,packedRadio);
  tracks.adopt(leaders.results());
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
      tracks.adopt(leaders.results(m.id));answer(200,leaders.show(m.id,m.name));
    });
  }

  /** The boards of all courses, see src/track-leaders.js. */
  function trackTable(req,res){
    const answer=(code,body)=>{if(!res.headersSent)res.writeHead(code,{'Content-Type':'application/json','Cache-Control':'no-store',...(code>=400?{Connection:'close'}:{})}).end(JSON.stringify(body))};
    if(req.method!=='POST')return answer(405,{});
    const address=addressOf(req),used=(trackPosts.get(address)||0)+1;trackPosts.set(address,used);
    if(!sameSite(req))return answer(403,{});
    if(used>TRACKS.posts)return answer(429,{});
    let text='';req.setEncoding('utf8');
    req.on('data',s=>{if(text.length<=TRACKS.body)text+=s;if(text.length>TRACKS.body)answer(413,{})});
    req.on('end',()=>{
      if(text.length>TRACKS.body)return;
      let m;try{m=JSON.parse(text)}catch{}
      const got=m&&typeof m==='object'?tracks.ask(m,konti.takeRights(m.ticket).key):null;answer(got?200:400,got||{});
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
    if(url==='/api/trases')return trackTable(req,res);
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
    // The same list for the start page, which is not playing yet and so does not count itself.
    if(url==='/api/brauc'){
      if(req.method!=='GET'){res.writeHead(405).end();return}
      res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store'}).end(JSON.stringify({n:live.count(),who:live.who('')}));return;
    }
    // Only rooms whose maker opened them to everyone, and only while somebody is there. The code of any other room stays a secret.
    if(url==='/api/istabas'){
      if(req.method!=='GET'){res.writeHead(405).end();return}
      const open=[...rooms.values()].filter(r=>r.open&&r.players.size).sort((a,b)=>b.players.size-a.players.size).slice(0,LIMIT.listed);
      res.setHeader('Content-Type','application/json');res.setHeader('Cache-Control','no-store');
      // What drives in the town now, [car, its look, 1 in winter] and nobody's name or number plate: the start page gets these cars ready, see around() in src/world.js.
      const cars=new Map();for(const r of rooms.values())if(r.town)for(const p of r.players.values()){const row=[p.kind,cleanLook(p.look.map((v,i)=>i===10?null:v)),+r.snow];cars.set(JSON.stringify(row),row)}
      res.end(JSON.stringify({cars:[...cars.values()].slice(0,LIMIT.listed),rooms:open.map(r=>({code:r.code,title:r.title,snow:r.snow,players:r.players.size,most:LIMIT.room,host:r.players.get(hostOf(r)).name}))}));return;
    }
    if(url==='/api/muzika'){
      res.setHeader('Content-Type','application/json');res.setHeader('Cache-Control','no-cache');
      res.end(JSON.stringify(music.list()));return;
    }
    if(req.method!=='GET'&&req.method!=='HEAD'){res.writeHead(405).end();return}
    if(/^\/x(box)?\/?$/i.test(url)){res.writeHead(302,{Location:'/?xbox=1&atrs=1'}).end();return}
    if(url==='/health'){res.setHeader('Content-Type','application/json');res.end(JSON.stringify({ok:true,players:[...rooms.values()].reduce((n,r)=>n+r.players.size,0),live:live.count(),races:[...rooms.values()].reduce((n,r)=>n+!!r.meet+!!(r.tour?.until&&r.players.size)+(r.runs?.size||0),tours.size),konti:!!data,...req.headers['x-forwarded-for']?{}:{serveris:state()}}));return}
    if(url==='/icon.png'&&page.icon){res.setHeader('Cache-Control','max-age=86400');res.setHeader('Content-Type','image/png');res.end(page.icon);return}
    if(url==='/manifest.webmanifest'&&page.icon){res.setHeader('Content-Type','application/manifest+json');
      // Chrome on Android renews the icon on the home screen when its address changes, so the address follows the picture.
      res.end((req.url==='/manifest.webmanifest?xbox'?XBOX_MANIFEST:MANIFEST).replace('/icon.png','/icon.png?'+assetId(page.icon).slice(0,8)));return}
    if(move&&req.headers.host===move.from&&url==='/'+PLATES){
      if(!music.intro(req,res))res.writeHead(404).end();
      return;
    }
    // Pages that are still open at the old address keep their connection and their files, only a new visit goes on.
    if(move&&req.headers.host===move.from&&(url==='/parcelt'||(url==='/'||url==='/Priekule.html')&&!new URLSearchParams(req.url.split('?')[1]).has('ikona'))){
      res.setHeader('Access-Control-Allow-Origin',move.to);res.setHeader('Cache-Control','no-store');
      res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'}).end(req.method==='HEAD'?undefined:movePage(move.to));return;
    }
    if(url==='/robots.txt'||url==='/sitemap.xml'||guidePages.has(url)){
      const [type,body]=url==='/robots.txt'?['text/plain',`User-agent: *\nAllow: /\nSitemap: ${site}/sitemap.xml\n`]:
        url==='/sitemap.xml'?['application/xml',sitemap]:['text/html',guidePages.get(url)];
      res.writeHead(200,{'Content-Type':type+'; charset=utf-8','Content-Length':Buffer.byteLength(body)})
        .end(req.method==='HEAD'?undefined:body);
      return;
    }
    const file=page.files?.get(url);
    if(file){
      if(!accepts(req.headers['accept-encoding'],'br')){res.writeHead(406).end();return}
      res.setHeader('Content-Type',url.endsWith('.js')?'text/javascript; charset=utf-8':url.endsWith('.webp')?'image/webp':url.endsWith('.jpeg')?'image/jpeg':'application/octet-stream');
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
    ...g.fill&&{fill:g.fill},...g.drive&&{drive:g.drive},...g.picking&&{pick:true,cars:[...g.in.values()].map(p=>p.kind)},left:Math.max(0,Math.round(g.at-performance.now())),in:[...g.in.keys()]});
  const those=(g,m,except)=>{const data=frame(JSON.stringify(m));for(const p of g.in.values())if(p.c!==except&&p.c.room===g.room)write(p.c,data)};
  // A race in another season (`TOURS`, the client's half is `tour` in src/together.js). It is offered to everyone who plays, whatever their season,
  // or in a room to that room alone. Whoever comes along gets the code of a new winter room, loads the page there, and when all have arrived they start.
  const tours=new Set(),period=k=>meet[k]??MEET[k];
  const tourFor=room=>[...tours].find(g=>!g.room||g.room===room);
  const touring=g=>({t:'rt',no:g.no,by:g.by,name:g.in.get(g.by).name,r:g.r,...g.drive&&{drive:g.drive},left:Math.max(0,Math.round(g.at-performance.now())),in:[...g.in.keys()]});
  const invited=(g,m,except)=>{const data=frame(JSON.stringify(m));for(const c of clients)if(c.room&&(!g.room||c.room===g.room)&&!except?.has(c.id))write(c,data)};
  function board(g,c){
    if(c.meet||c.tour||g.in.size>=LIMIT.grid)return;
    if(c.asked)settle(c.asked,'aiznemts');
    c.tour=g;g.in.set(c.id,c);invited(g,touring(g));
  }
  function alight(c){
    const g=c.tour;if(!g)return;c.tour=null;g.in.delete(c.id);
    if(!g.in.size){tours.delete(g);return invited(g,{t:'rt',no:g.no,end:'atsauc'})}
    if(g.by===c.id)g.by=g.in.keys().next().value;
    invited(g,touring(g));
  }
  function depart(g){
    tours.delete(g);for(const c of g.in.values())c.tour=null;
    if(g.in.size<2||rooms.size>=LIMIT.rooms)return invited(g,{t:'rt',no:g.no,end:'viens'});
    let code;do code=Array.from(randomBytes(8),n=>'ABCDEFGHJKLMNPRSTUVZ23456789'[n%28]).join('');while(rooms.has(code));
    rooms.set(code,{code,title:g.title,open:false,snow:true,players:new Map(),empty:Date.now(),tour:{r:g.r,want:g.in.size,until:performance.now()+period('travel')}});
    for(const c of g.in.values())send(c,{t:'rt',no:g.no,go:code});
    invited(g,{t:'rt',no:g.no,end:''},g.in);
  }
  /** Somebody has come to the room of such a race, has gone, or the time is up. */
  function gather(room){
    const t=room.tour,now=performance.now(),n=room.players.size,late=now>=t.until;if(!t.until)return;
    if(n<t.want&&!late)return all(room,{t:'rt',wait:[n,t.want],left:Math.round(t.until-now)});
    t.until=0;if(n<2)return all(room,{t:'rt',end:'viens'});
    const g=room.meet={no:races++,room,r:t.r,drive:null,by:hostOf(room),at:now+period('ready'),start:0,end:0,in:new Map()};
    for(const c of [...room.players.values()].slice(0,LIMIT.grid))enlist(g,c);
    all(room,calling(g));
  }
  function tour(c,m){
    const g=tourFor(c.room),now=performance.now();
    if(m.r!==undefined){
      if(!Object.hasOwn(TOURS,m.r)||c.meet||c.tour||c.room.tour?.until)return;
      if(g)return board(g,c);
      if(c.toured>now)return send(c,{t:'rt',no:0,end:'velak'});
      c.toured=now+period('again');
      const next={no:races++,r:m.r,title:TOURS[m.r],drive:['AWD','RWD','FWD'].includes(m.drive)?m.drive:null,room:c.room.town?null:c.room,by:c.id,at:now+period('tour'),in:new Map()};
      tours.add(next);board(next,c);
    }else if(!g||g.no!==m.no)return;
    else if(m.in===1)board(g,c);
    else if(c.tour!==g)return;
    else if(m.in===0)alight(c);
    else if(m.go===1&&g.by===c.id&&g.in.size>1)depart(g);
  }
  const enlist=(g,c,kind=c.kind)=>{if(c.asked)settle(c.asked,'aiznemts');c.meet=g;g.in.set(c.id,{c,name:c.name,kind,time:undefined})};
  // Drivers of the computer: `g.fill` cars there are to be, and where fewer people come `g.bots` take the places, number -> their time. One page drives
  // them, `g.wheel` (src/group-bots.js), and the server passes on what it says. When that page is gone or silent another one goes on with them.
  const least=g=>g.fill?1:2;
  function drive(g,c){g.wheel=c;g.fed=Math.max(g.start,performance.now())}
  function hand(g){
    const free=[...g.in.values()].filter(p=>p.c!==g.wheel&&p.time!==null&&p.c.room===g.room),next=free.find(p=>p.time===undefined)||free[0];
    if(next){drive(g,next.c);return those(g,{t:'rb',no:g.no,wheel:next.c.id})}
    // Nobody is there to see them.
    if(!g.in.has(g.wheel.id)||g.in.get(g.wheel.id).time===null||g.wheel.room!==g.room)retire(g);
  }
  function retire(g){for(const [id,time] of g.bots||[])if(time===undefined)g.bots.set(id,null)}
  /** The best lap of one who is still driving, `p` a player or a car of the computer. He tells it himself, it only has to fit into the time that has passed. */
  function lapped(g,p,s){
    if(Number.isFinite(s)&&s>=1&&s<=(performance.now()-g.start)/1000+1)p.lap=Math.min(p.lap??Infinity,round(s,100));
  }
  function steer(g,m){
    const {bots}=g,now=performance.now();g.fed=Math.max(g.fed,now);
    if(Array.isArray(m.cars)&&!g.cars&&m.cars.length===bots.size&&m.cars.every(o=>Array.isArray(o)&&KINDS.has(o[1])&&(!g.drive||raceCar(o[1],g.drive))&&/^#[0-9a-f]{6}$/.test(o[2]))){
      g.cars=m.cars.map(([name,kind,color])=>[cleanName(name),kind,color]);
      return those(g,{t:'rb',no:g.no,cars:g.cars},g.wheel);
    }
    if(Array.isArray(m.p)&&m.p.length<=bots.size){
      const p=[];
      for(const o of m.p){
        const pose=Array.isArray(o)&&bots.has(o[0])&&cleanPose(o.slice(1,8));if(!pose||!Number.isInteger(o[8])||o[8]<0||o[8]>20000)return;
        p.push([o[0],...pose,o[8],+(o[9]===1)]);
      }
      const n=now-started,at=Number.isFinite(m.at)?m.at+(g.wheel.clock??=quickest())(n-m.at,n):n,data=frame(JSON.stringify({t:'rb',no:g.no,n:Math.round(at),p}));
      for(const q of g.in.values())if(q.c!==g.wheel&&q.c.room===g.room&&q.c.socket.writableLength<LIMIT.late)write(q.c,data);
    }
    if(Array.isArray(m.l)&&bots.has(m.l[0])&&bots.get(m.l[0])===undefined){
      const laps=g.laps??=new Map(),p=laps.get(m.l[0])||{};lapped(g,p,m.l[1]);laps.set(m.l[0],p);
    }
    if(Array.isArray(m.f)&&bots.has(m.f[0])&&bots.get(m.f[0])===undefined&&Number.isFinite(m.f[1])){
      const since=(now-g.start)/1000;if(since<1||m.f[1]<=0)return;
      bots.set(m.f[0],round(Math.min(since,Math.max(since-2,m.f[1])),100));standings(g);
    }
  }
  /** Who has won a drag of two and with it the stake, 0 for nobody. */
  function winner(g){
    if(g.won!==undefined)return g.won;
    const [a,b]=[...g.in].map(([id,p])=>[p.time??Infinity,id]).sort((a,b)=>a[0]-b[0]);return a[0]===b[0]?0:a[1];
  }
  function standings(g){
    // They do not drive on for nobody.
    if(g.bots&&[...g.in.values()].every(p=>p.time===null))retire(g);
    const end=[...g.in.values()].every(p=>p.time!==undefined)&&[...g.bots?.values()||[]].every(t=>t!==undefined);
    those(g,{t:'rr',no:g.no,end,...(g.to&&end?{w:winner(g)}:{}),in:[...[...g.in].map(([id,p])=>[id,p.name,p.time,p.lap]),...[...g.bots||[]].map(([id,time],i)=>[id,g.cars?.[i][0]||'Dators',time,g.laps?.get(id)?.lap])].map(([id,name,time,lap])=>[id,name,time===undefined?'on':time,...lap?[lap]:[]])});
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
    if(to.meet||to.asked||to.tour||to.doing||to.ride)return send(c,{t:'rx',no:0,why:'aiznemts'});
    if(c.refused?.get(to.id)>now)return send(c,{t:'rx',no:0,why:'velak'});
    const g={no:races++,room,r:m.r,by:c.id,to,at:0,start:0,end:0,in:new Map()};
    enlist(g,c);to.asked=g;(room.asks??=new Set()).add(g);offer(g,m.e,to);
  }
  function begin(g){
    // Everyone gets the whole garage window, even the last person to join.
    if(g.drive&&!g.picking&&g.in.size>=least(g)){
      g.picking=true;g.at=performance.now()+(meet.pick??MEET.pick);
      return all(g.room,calling(g));
    }
    if(g.room.meet===g)g.room.meet=null;
    if(g.in.size<least(g)){for(const p of g.in.values())p.c.meet=null;return all(g.room,{t:'rx',no:g.no,why:'viens'})}
    g.start=performance.now()+meet.count;g.end=g.start+meet.most;(g.room.runs??=new Set()).add(g);
    if(g.fill>g.in.size){g.bots=new Map(Array.from({length:g.fill-g.in.size},()=>[nextId++,undefined]));drive(g,(g.in.get(g.by)||[...g.in.values()][0]).c)}
    // The places on the grid are drawn by lot.
    const order=[...g.in];for(let i=order.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[order[i],order[j]]=[order[j],order[i]]}
    (g.to?m=>those(g,m):m=>all(g.room,m))({t:'rs',no:g.no,r:g.r,...g.drive&&{drive:g.drive},...(g.to?{e:g.euro}:{}),left:meet.count,n:Math.round(g.start-started),...g.bots&&{bots:[...g.bots.keys()],wheel:g.wheel.id},in:order.map(([id,p])=>[id,p.name,p.kind])});
  }
  /** He does not come along, or has given up. */
  function drop(c,time=null){
    const g=c.meet;if(!g)return;c.meet=null;
    if(g.start){
      g.in.get(c.id).time=time;
      // Whoever gives up a drag has lost it, and it is over. Before the green light it has not been one.
      if(g.to&&time===null)for(const [id,p] of g.in)if(p.time===undefined){p.time=null;p.c.meet=null;g.won=performance.now()<g.start?0:id}
      if(g.bots&&g.wheel===c&&time===null)hand(g);
      return standings(g);
    }
    if(g.to)return settle(g,'');
    g.in.delete(c.id);
    if(g.picking&&g.in.size&&g.in.size<least(g))return begin(g);
    if(!g.in.size){g.room.meet=null;return all(g.room,{t:'rx',no:g.no})}
    if(g.by===c.id)g.by=g.in.keys().next().value;
    all(g.room,calling(g));
  }
  // One player in the car of another. `c.ride` is the number of the driver, `c.hail` the question he has not answered yet: {to,at}.
  const aboard=c=>[...c.room.players.values()].filter(p=>p.ride===c.id);
  /** Why `c` cannot get into the car of `to` now, or ''. */
  function noSeat(c,to){
    if(!to||to===c||c.ride||to.ride||aboard(c).length||c.meet||c.asked||c.tour||c.doing||to.meet||to.asked||to.tour||to.doing>1||to.kind.startsWith('vespa'))return 'aiznemts';
    if(aboard(to).length>=RIDE.seats)return 'pilns';
    return c.pose&&to.pose&&Math.hypot(c.pose[0]-to.pose[0],c.pose[1]-to.pose[1])<=RIDE.near&&Math.abs(c.pose[3])<=RIDE.slow&&Math.abs(to.pose[3])<=RIDE.slow?'':'talu';
  }
  function unseat(c){if(!c.ride)return;c.ride=0;c.fresh=false;c.pose=null;if(c.room)all(c.room,{t:'b',id:c.id,in:0})}
  function unhail(c){const to=c.hail?.to;c.hail=null;if(to?.room===c.room)send(to,{t:'bq',id:c.id})}
  function boarding(c,m){
    const room=c.room,now=performance.now(),other=room.players.get(m.id);
    // The passenger has the picture: 0 of the car he got into, otherwise of the start with this number.
    if(m.t==='bw'){const to=room.players.get(c.ride);if(to&&Number.isInteger(m.i)&&m.i>=0&&m.i<1e6)send(to,{t:'bw',id:c.id,i:m.i})}
    else if(m.t==='bk'||m.t==='bv'){
      const to=c.ride?[]:aboard(c);if(!to.length)return;
      const say=m.t==='bk'?{t:'bk',new:m.new===1?1:0,c:cleanCrew(m.c)}:{t:'bv',v:cleanView(m.v)};if(m.t==='bk'&&!say.c)return;
      const data=frame(JSON.stringify(say));for(const p of to)if(p.socket.writableLength<LIMIT.late)write(p,data);
    }else if(m.t==='br'){
      const to=room.players.get(m.to),why=c.hail?.at>now?'aiznemts':noSeat(c,to)||(c.unwanted?.get(to.id)>now?'velak':'');
      if(why)return send(c,{t:'bn',why});
      c.hail={to,at:now+RIDE.ask};send(to,{t:'br',id:c.id,left:RIDE.ask});
    }else if(m.t==='bn'&&m.id===undefined){if(c.hail)unhail(c)}
    else if((m.t==='ba'||m.t==='bn')&&other?.hail?.to===c){
      const late=other.hail.at<now;other.hail=null;
      if(m.t==='bn'){(other.unwanted??=new Map()).set(c.id,now+RIDE.again);return send(other,{t:'bn',why:'ne'})}
      const why=late?'laiks':noSeat(other,c);if(why)return send(other,{t:'bn',why});
      if(c.hail)unhail(c);
      other.ride=c.id;other.fresh=false;all(room,{t:'b',id:other.id,in:c.id});
    }else if(m.t==='bx'){if(m.id===undefined)unseat(c);else if(other?.ride===c.id)unseat(other)}
  }
  function racing(c,m){
    const room=c.room,g=c.meet,now=performance.now(),talk=c.asked||(g?.to&&!g.start?g:null);
    if(m.t==='rt')return tour(c,m);
    if((c.tour||room.tour?.until)&&/^r[cnj]$/.test(m.t))return; // he is on his way to another race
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
      const next=room.meet={no:races++,room,r:m.r,fill:Number.isInteger(m.fill)&&m.fill>1&&m.fill<=LIMIT.grid?m.fill:0,drive:circuit?m.drive:null,by:c.id,at:now+meet.gather,start:0,end:0,in:new Map()};
      enlist(next,c,circuit?m.kind:c.kind);all(room,calling(next));
    }else if(m.t==='rj'){
      const next=room.meet;
      if(g||!next||next.no!==m.no||next.picking||now>=next.at||next.in.size>=LIMIT.grid)return;
      if(next.drive&&!raceCar(m.kind,next.drive))return;
      enlist(next,c,next.drive?m.kind:c.kind);all(room,calling(next));
    }else if(m.t==='rb'){
      // Whoever is home already still drives them.
      for(const run of room.runs||[])if(run.no===m.no&&run.bots&&run.wheel===c)steer(run,m);
    }else if(!g||g.no!==m.no)return;
    else if(m.t==='rg'){if(!g.start&&!g.picking&&g.by===c.id&&g.in.size>=least(g))begin(g)}
    else if(m.t==='rv'){
      if(!g.picking||g.start||now>=g.at||!raceCar(m.kind,g.drive))return;
      g.in.get(c.id).kind=m.kind;
      send(c,{t:'rv',no:g.no,kind:m.kind});
    }
    else if(m.t==='rq')drop(c);
    else if(m.t==='rm'){if(g.start)lapped(g,g.in.get(c.id),m.l);if(g.start&&Number.isInteger(m.m)&&m.m>=0&&m.m<=20000)those(g,{t:'rm',no:g.no,id:c.id,m:m.m,...m.j===1&&{j:1}},c)}
    else if(m.t==='rf'&&g.start&&Number.isFinite(m.s)){
      // His own clock decides, as long as it agrees with the one here.
      const since=(now-g.start)/1000;if(since<1||m.s<=0)return;
      lapped(g,g.in.get(c.id),m.l);g.end=Math.min(g.end,now+(g.to?meet.close:meet.late));// The seconds for a Joker he has not taken come on top.
      drop(c,round(Math.min(since,Math.max(since-2,m.s))+(Number.isInteger(m.e)&&m.e>0&&m.e<=100?m.e:0),100));
    }
  }
  function leave(c){
    const room=c.room;if(!room)return;
    if(c.hail)unhail(c);for(const p of aboard(c))unseat(p);c.ride=0;
    c.room=null;room.players.delete(c.id);room.empty=Date.now();if(c.asked)settle(c.asked,'');drop(c);alight(c);
    for(const g of room.runs||[])if(g.bots&&g.wheel===c){hand(g);standings(g)}
    all(room,{t:'-',id:c.id,host:hostOf(room)});if(room.tour?.until&&room.players.size)gather(room);
  }
  function refuse(c,why){send(c,{t:'no',why});c.socket.end(frame(Buffer.alloc(0),8))}
  /** The cleaned text of a message of any chat, or '' if there is nothing to say or he has said too much. */
  function spoke(c,s){
    const text=cleanText(s),used=spoken.get(c.address)||0;if(!text)return '';
    if(c.said>=CHAT.each||used>=CHAT.address){send(c,{t:'lenak'});return ''}
    c.said++;spoken.set(c.address,used+1);return text;
  }
  /** Where he is: a passenger where his driver is. */
  const placeOf=c=>c.ride?c.room.players.get(c.ride)?.pose:c.pose;
  function handle(c,m){
    if(!m||typeof m!=='object')return;
    if(m.t==='p'){
      const pose=c.room&&!c.ride&&cleanPose(m.p);if(!pose)return;
      // The page tells its own time. The quickest message so far shows how its clock differs from this one, so the others learn
      // when the car was there, whatever the network and the beat of the relay did to the message. An older page tells none.
      const now=performance.now()-started;c.when=now;
      if(Number.isFinite(m.at)){
        c.when=m.at+(c.clock??=quickest())(now-m.at,now);
      }
      c.pose=pose;c.fresh=true;c.crew=m.o&&aboard(c).length?crewPoses(m.o):null;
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
      c.name=cleanName(m.name);c.look=cleanLook(m.look);
      if((m.snow===true)!==room.snow){send(c,{t:'hi',id:0,room:code,snow:room.snow,host:0,players:[]});return}
      const rights=konti.takeRights(m.ticket);
      c.badge=rights.badge;c.scooter=rights.scooter;c.racer=rights.racer;
      c.kind=canDrive(m.kind,c)?m.kind:'bmw';
      c.room=room;room.players.set(c.id,c);
      send(c,{t:'hi',id:c.id,room:code,title:room.title,open:room.open,...town&&{town:true},snow:room.snow,host:hostOf(room),players:[...room.players.values()].map(p=>[p.id,p.name,p.kind,p.look,...p.badge?[p.doing,p.badge]:p.doing?[p.doing]:[]])});
      all(room,{t:'+',p:[c.id,c.name,c.kind,c.look,...c.badge?[0,c.badge]:[]]},c);
      for(const p of room.players.values())if(p.ride)send(c,{t:'b',id:p.id,in:p.ride});
      if(room.meet)send(c,calling(room.meet));
      if(room.tour?.until)gather(room);
      else{const g=tourFor(room);if(g)send(c,touring(g))}
    }
    else if(m.t==='car'&&c.room&&!c.ride&&canDrive(m.kind,c)){
      if(c.meet?.start&&c.meet.drive&&c.meet.in.get(c.id).kind!==m.kind)return;
      const look=cleanLook(m.look);if(m.kind===c.kind&&look.join()===c.look.join())return;
      if(m.kind.startsWith('vespa'))for(const p of aboard(c))unseat(p);
      c.kind=m.kind;c.look=look;all(c.room,{t:'k',id:c.id,kind:c.kind,look});
    }
    else if(c.room&&/^b[a-z]$/.test(m.t))boarding(c,m);
    else if(c.room&&/^r[a-z]$/.test(m.t)){if(!c.ride)racing(c,m)}
    // What the player is busy with, a number from DOING in src/net.js. The others see it over the car.
    else if(m.t==='d'&&c.room&&Number.isInteger(m.d)&&m.d>=0&&m.d<=9&&m.d!==c.doing){
      c.doing=m.d;all(c.room,{t:'d',id:c.id,d:m.d},c);
      // The try-out of a car is for the driver alone. Errands, races, scenes and the police they go through together.
      if(m.d>4)for(const p of aboard(c))unseat(p);
    }
    else if(m.t==='m'&&c.room&&Number.isInteger(m.i)&&m.i>=0&&m.i<=2&&Number.isFinite(m.s)&&m.s>=1&&m.s<=36000){
      const now=performance.now();if(now-c.mission<LIMIT.mission)return;
      c.mission=now;all(c.room,{t:'m',id:c.id,i:m.i,s:round(m.s,10)},c);
    }
    // One chat for the whole server. The page listens on a connection of its own, so it works in a room and alone.
    else if(m.t==='cats'&&!c.chat){
      c.chatBadge=konti.takeBadge(m.ticket);c.chat=true;const since=Date.now()-CHAT.age;said=said.filter(s=>s[0]>since);
      if(c.chatBadge)live.badge(c.page=m.page,c.id,c.chatBadge);
      send(c,{t:'cats',s:said,...c.chatBadge&&{staff:1}});
    }
    else if(m.t==='voice'&&c.chat)c.voice=m.on===true;
    else if(m.t==='c'&&c.chat){
      const text=spoke(c,m.s);if(!text)return;
      // The time is also the message's own number, so no two are the same.
      const line=[Math.max(Date.now(),(said.at(-1)?.[0]||0)+1),cleanName(m.name),text,...c.chatBadge?[c.chatBadge]:[]];
      said.push(line);if(said.length>CHAT.keep)said.shift();
      const data=frame(JSON.stringify({t:'c',s:line}));
      for(const o of clients)if(o.chat&&o!==c)write(o,data);
      send(c,{t:'c',s:line,me:1});
    }
    // Among those with a mark. The mark is the one the server gave to this connection, so nobody else can write here or get any of it. Nothing is kept.
    else if(m.t==='cs'&&c.chat&&c.chatBadge){
      const text=spoke(c,m.s);if(!text)return;
      const line=[Date.now(),cleanName(m.name),text,c.chatBadge],data=frame(JSON.stringify({t:'cs',s:line}));
      for(const o of clients)if(o.chat&&o.chatBadge&&o!==c)write(o,data);
      send(c,{t:'cs',s:line,me:1});
    }
    // To those nearby: over the connection of the car, because only that one has a room and a place. Nobody further away gets it and nothing is kept.
    else if(m.t==='l'&&c.room&&placeOf(c)){
      const at=placeOf(c),text=spoke(c,m.s);if(!text)return;
      const line=[Date.now(),c.name,text,...c.badge?[c.badge]:[]],data=frame(JSON.stringify({t:'l',s:line}));let heard=0;
      for(const o of c.room.players.values()){const p=o!==c&&placeOf(o);if(p&&Math.hypot(p[0]-at[0],p[1]-at[1])<=CHAT.near){write(o,data);heard++}}
      send(c,{t:'l',s:line,me:1,heard});
    }
    else if(m.t==='season'&&c.room&&!c.room.town&&!c.room.tour&&hostOf(c.room)===c.id&&(m.snow===true)!==c.room.snow){c.room.snow=m.snow===true;all(c.room,{t:'season',snow:c.room.snow})}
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
      if(opcode===2&&c.chat&&n===1024){
        // 62.5 packets per two-second window, with room for jitter. Never echo or store voice.
        if(++c.count>LIMIT.flood)return c.socket.destroy();
        if(!c.voice||c.count>80)continue;
        const packet=Buffer.alloc(1028);
        packet.writeUInt32BE(c.id>>>0);data.copy(packet,4);
        const speech=frame(packet,2);
        for(const peer of clients)if(peer.voice&&peer!==c&&peer.socket.writableLength<LIMIT.late)write(peer,speech);
        continue;
      }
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
    const c={id:nextId++,socket,address,chat:false,said:0,buffer:Buffer.alloc(0),heard:Date.now(),count:0,room:null,pose:null,fresh:false,doing:0,meet:null,tour:null,toured:0,mission:-Infinity};
    clients.add(c);
    socket.on('data',chunk=>read(c,chunk));
    socket.on('end',()=>socket.end());
    socket.on('close',()=>{
      clients.delete(c);if(c.chatBadge)live.unbadge(c.page,c.id);leave(c);
      const n=addresses.get(address)-1;if(n>0)addresses.set(address,n);else addresses.delete(address);
    });
    if(head.length)read(c,head);
  });

  const relay=setInterval(()=>{
    const n=Math.round(performance.now()-started);
    for(const g of tours)if(performance.now()>=g.at)depart(g);
    for(const room of rooms.values()){
      if(room.tour?.until&&performance.now()>=room.tour.until)gather(room);
      if(room.meet&&performance.now()>=room.meet.at)begin(room.meet);
      for(const g of room.asks||[])if(performance.now()>=g.at)settle(g,'laiks');
      for(const g of room.runs||[])if(performance.now()>=g.end){for(const p of g.in.values())if(p.time===undefined){p.time=null;if(p.c.meet===g)p.c.meet=null}retire(g);standings(g)}
      for(const g of room.runs||[])if(g.bots&&performance.now()-g.fed>(meet.silent??MEET.silent)){g.fed=performance.now();hand(g)}
      if(room.players.size<2)continue;
      // The cars round a driver go to his passengers in the same beat as his own place, so that both are seen at the same moment.
      for(const c of room.players.values())if(c.crew){
        const data=frame(JSON.stringify({t:'bp',n,a:Math.max(0,Math.round(n-c.when)),p:c.crew}));c.crew=null;
        for(const p of aboard(c))if(p.socket.writableLength<LIMIT.late)write(p,data);
      }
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
      posts.clear();trackPosts.clear();reports.clear();konti.minute();
      const {user,system}=process.cpuUsage(used);used=process.cpuUsage();minute={cpu:Math.round((user+system)/600000),aizture:Math.round(late.max/1e6)};late.reset();
    }
    if(beat%300===0)konti.tenMinutes();
    if(beat%1800===0){konti.hour();page.files?.touch()}
    if(beat%5===0){spoken.clear();for(const c of clients)c.said=0}
    for(const c of clients){
      c.count=0;
      if(now-c.heard>LIMIT.quiet||c.kind?.startsWith('vespa')&&!canDrive(c.kind,c))c.socket.destroy();
      else if(beat%5===0)write(c,frame(Buffer.alloc(0),9));
    }
    for(const [code,room] of rooms)if(!room.players.size&&now-room.empty>LIMIT.empty)rooms.delete(code);
  },2000);
  server.on('close',()=>{clearInterval(relay);clearInterval(watch);late.disable();page.files?.stop()});
  server.stop=()=>{leaders.flush();tracks.flush();felt.flush();for(const c of clients)c.socket.destroy();server.closeAllConnections?.();return new Promise(r=>server.close(r))};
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
