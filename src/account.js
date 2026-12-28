import {progress} from './saves.js';
import {idle} from './idle.js';
// The account keeps a copy of the progress on the server (`accounts` in server/server.mjs). The game itself always plays from
// the browser's storage, so a guest needs no server and a lost connection stops nobody. What the guest had is put aside while
// somebody is signed in, and comes back when he signs out.
// Every copy has a mark. `known` are the marks this browser has sent or received, with what was in them. If the server has
// another one, some other device has played: when nothing is new here, its progress is taken, otherwise the player decides.
const ROOT='priekule.',KEY=ROOT+'konts',GUEST=ROOT+'viesis',EVERY=60000,KNOWN=12;
const ALSO=new Set(['vieta','name','speletajs','leciens','pamaciba','martaZinas']);
const own=key=>ALSO.has(key)||progress(key.replace(/^s[23]\./,''));
/** The ghosts, some 15 kB each, stay on the device where they were driven. */
export const travels=key=>own(key)&&!/^(s[23]\.)?spoks\./.test(key);
/** A short fingerprint of a text (FNV, twice). Only to notice a change. */
const print=text=>{let a=0x811c9dc5,b=0x1234567;for(let i=0;i<text.length;i++){const c=text.charCodeAt(i);a=Math.imul(a^c,16777619);b=Math.imul(b^c,0x5bd1e995)^b>>>13}return (a>>>0).toString(36)+(b>>>0).toString(36)+text.length};
const newMark=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>(n%36).toString(36)).join('');

/** {status, ...answer}, status 0 without an answer. */
async function post(body){
 const text=JSON.stringify(body),stop=new AbortController(),timer=setTimeout(()=>stop.abort(),15000);
 // A short request also gets through when the page is being closed.
 try{const r=await fetch('/api/konts',{method:'POST',cache:'no-store',signal:stop.signal,keepalive:text.length<30000,headers:{'Content-Type':'application/json'},body:text});return {...await r.json().catch(()=>({})),status:r.status}}
 catch{return {status:0}}finally{clearTimeout(timer)}
}

/**
 * `storage` is localStorage. `close` stops this page from storing anything, `flush` stores what the career still holds,
 * `changed` redraws the panel, `say` tells the player.
 */
export function account({storage,close,flush,reload,changed,say,ask=post,available=typeof location!=='undefined'&&/^https?:$/.test(location.protocol),page=globalThis}){
 const get=key=>{try{return storage.getItem(key)}catch{return null}};
 const put=(key,value)=>{try{storage.setItem(key,value);return true}catch{return false}};
 const stored=()=>{try{const s=JSON.parse(get(KEY));return typeof s?.email==='string'&&Array.isArray(s.known)?s:null}catch{return null}};
 const take=which=>{let keys=[];try{keys=Object.keys(storage)}catch{}return Object.fromEntries(keys.filter(k=>k.startsWith(ROOT)&&which(k.slice(ROOT.length))).sort().map(k=>[k.slice(ROOT.length),get(k)]))};
 const copy=()=>take(travels),printOf=data=>print(JSON.stringify(Object.entries(data).filter(([k])=>travels(k)).sort(([a],[b])=>a<b?-1:1)));
 /** Puts `data` in place of what `which` picks. If it does not fit, everything stays as it was. */
 function replace(data,which){
  const old=take(which),clear=()=>{for(const k of Object.keys(take(which)))storage.removeItem(ROOT+k)};
  clear();
  if(Object.entries(data).every(([k,v])=>!which(k)||put(ROOT+k,v)))return true;
  clear();for(const [k,v] of Object.entries(old))put(ROOT+k,v);
  return false;
 }
 let me=stored(),confirmed=null,conflict=null,busy=null,gone=false,savedAt=0;const epoch=()=>me?.epoch;
 const keep=()=>put(KEY,JSON.stringify(me));
 const away=()=>{gone=true;close();reload()};
 /** Somebody has signed in or out in another tab: this one holds the wrong career. */
 function moved(){
  if(gone)return true;
  const now=stored();if(now?.epoch!==epoch()){away();return true}
  me=now;return false; // with the marks another tab may have added
 }
 const fail=status=>status===401?(me.token='',keep(),say('Kontā jāieiet vēlreiz. Pauzē atver “Konts”'),changed()):0;
 /** The server holds what this browser does not know, or what it does. `now` is the print of what is here. */
 function settle(answer,now){
  const {mark,history=[],data}=answer;
  if(me.known.some(([m])=>m===mark)){if(me.known.some(([m,p])=>m===mark&&p===now)){confirmed=now;savedAt=Date.now()}return}
  if(me.known.some(([m,p])=>p===now&&history.includes(m))){if(!adopt(answer))say('Pārlūks neļauj saglabāt konta progresu');return}
  if(!conflict)say('Šajā kontā ir spēlēts arī citā ierīcē. Pauzē atver “Konts” un izvēlies, ar ko turpināt');
  conflict={mark,data,history};changed();
 }
 /** Takes the progress of the server and starts the game anew with it. */
 function adopt({mark,data},which=travels){
  // Both or nothing, or the page would load itself over and over.
  const before=get(KEY),old=take(which);
  if(!replace(data,which))return false;
  me={...me,epoch:newMark(),known:[[mark,printOf(copy())]]};
  if(!keep()){replace(old,which);if(before!==null)put(KEY,before);me=stored();return false}
  away();return true;
 }
 async function request(body){const mine=busy=ask(body),answer=await mine;if(busy===mine)busy=null;return answer}
 /** Looks whether another device has saved. `now`: the print of what was here before this page changed anything. */
 async function check(now){
  if(!me?.token||conflict||busy||moved())return;
  const answer=await request({do:'lasit',token:me.token});
  if(!me||moved())return;
  if(answer.status===200)settle(answer,now??printOf(copy()));else fail(answer.status);
 }
 /** Sends what is new. True when the server has everything. */
 async function push(last=false){
  while(busy&&!last)await busy;
  if(!me?.token||conflict||moved())return false;
  flush();const data=copy(),now=printOf(data);
  if(now===confirmed)return true;
  const mark=newMark();me.known.push([mark,now]);if(me.known.length>KNOWN)me.known.splice(1,1);keep();
  const answer=await request({do:'glabat',token:me.token,mark,bases:me.known.map(([m])=>m),data});
  if(!me||moved())return false;
  if(answer.status===200){
   const at=me.known.findIndex(([m])=>m===mark);if(at>0)me.known.splice(0,at);
   keep();confirmed=now;savedAt=Date.now();changed();return true;
  }
  if(answer.status===409)settle(answer,now);else fail(answer.status);
  changed();return false;
 }
 const WHY={400:'Pārbaudi e-pastu un paroli. Parolei vajag vismaz 8 zīmes.',403:'Nepareizs e-pasts vai parole.',409:'Šāds konts jau ir. Spied “Ieiet”.',413:'Progress ir par lielu.',429:'Par daudz mēģinājumu. Pamēģini pēc dažām minūtēm.',503:'Konti šajā serverī pašlaik nestrādā.'};
 /** '' when done, otherwise what went wrong. */
 async function enter(anew,email,password){
  email=email.trim().toLowerCase();if(moved())return '';
  const again=me; // the same account, the server only wants the password once more
  if(again&&again.email!==email)return 'Vispirms izej no šī konta.';
  flush();const data=copy(),mark=newMark();
  const answer=await ask({do:anew?'jauns':'ienakt',email,password,...(anew?{mark,data}:{})});
  if(answer.status!==200)return WHY[answer.status]||'Serveris neatbild. Pamēģini vēlreiz.';
  if(moved())return '';
  if(again&&!anew){me.token=answer.token;keep();settle(answer,printOf(copy()));if(!conflict&&!gone)await push();changed();return ''}
  // What the guest has must be safe before anything else takes its place. The ghosts only if they fit.
  if(!again&&!put(GUEST,JSON.stringify(take(own)))&&!put(GUEST,JSON.stringify(copy())))return 'Pārlūks neļauj saglabāt spēli.';
  me={email,token:answer.token,epoch:newMark(),known:[[mark,printOf(data)]]};
  const failed=()=>{me=again;if(!again)storage.removeItem(GUEST);return 'Pārlūks neļauj saglabāt spēli.'};
  if(anew){if(!keep())return failed();confirmed=printOf(data);savedAt=Date.now();changed();return ''}
  return adopt(answer,own)?'':failed();
 }
 /** Back to the guest. False if the last progress did not reach the server; `anyway` leaves it. */
 async function leave(anyway=false){
  if(!me||moved())return true;
  if(!await push()&&!anyway)return false;
  if(gone)return true;
  const token=me.token;let guest={};try{guest=JSON.parse(get(GUEST))||{}}catch{}
  if(!replace(guest,own))return false;
  storage.removeItem(KEY);storage.removeItem(GUEST);me=null;gone=true;close();
  if(token)await ask({do:'iziet',token});
  reload();return true;
 }
 /** The player has chosen between this device and the account. */
 async function choose(mine){
  if(!conflict||moved())return true;
  const other=conflict;
  if(!mine){flush();return adopt(other)}
  conflict=null;confirmed=null;me.known=[[other.mark,'']];keep();changed();return push();
 }
 if(available){
  if(me)check(printOf(copy()));
  const timer=setInterval(()=>idle(()=>push()),EVERY);timer.unref?.();
  page.addEventListener?.('storage',e=>{if(e.key===KEY||e.key===null)moved()});
  // career-mode.js stores the career on pagehide as well; flush() makes the order unimportant.
  page.addEventListener?.('pagehide',()=>push(true));
  page.document?.addEventListener('visibilitychange',()=>page.document.hidden?push(true):check());
 }
 /** What only some accounts may do. The server knows whose they are. */
 async function may(what){
  if(!available||!me?.token||conflict||moved())return false;
  const token=me.token,a=await ask({do:what,token});
  return !moved()&&me?.token===token&&!conflict&&a.status===200&&a.allowed===true;
 }
 return {available,enter,leave,choose,push,check,here:copy,
  scooter:()=>may('vespa'),
  /** Whether this account may change the physics, see fizika.js. */
  physics:()=>may('fizika'),
  /** The statistics of all players for DEV and CM, {all,found,players}, or null for everybody else: the server decides. */
  async players(q=''){
   if(!available||!me?.token||gone)return null;
   const {status,...answer}=await ask({do:'statistika',token:me.token,q});return status===200?answer:null;
  },
  // A single socket may redeem this badge. Its ticket cannot read or change the save.
  badge:()=>me?.token&&!gone?ask({do:'zime',token:me.token}).then(a=>a.ticket).catch(()=>undefined):undefined,
  get email(){return me?.email||''},get expired(){return !!me&&!me.token},get conflict(){return conflict},get savedAt(){return savedAt}};
}
