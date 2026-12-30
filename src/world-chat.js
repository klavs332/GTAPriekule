// The chat of everyone who has the game open, in any room or alone. It has its own connection to server/server.mjs:
// the one in net.js exists only in a room or the common town. What is written to those nearby goes over that one. Messages come as [time and number, name, text, optional mark].
import {badgeLook} from './name-badge.js';
import {worldVoice} from './world-voice.js';
const SHOWN=9000,KEEP=60,FRESH=4,MOST=5,SPAN=10000,SLOW='Pārāk daudz ziņu. Pagaidi 10 sekundes';
/** Whom a message can be for. The server shows STAFF only to those with a DEV or CM mark, and only they get such messages. */
const TO={all:{button:'catsAll',whom:'visiem'},near:{button:'catsNear',whom:'tuvākajiem',tag:'Tuvumā'},staff:{button:'catsStaff',whom:'komandai',tag:'STAFF'}};
/** Render the same server-verified mark in chat, in the room and on the live list. */
export function playerName(name,badge){
 const b=document.createElement('b'),look=badgeLook(badge);
 if(look){
  const chip=document.createElement('span');chip.textContent=look.text;chip.className=look.chip;
  b.className=look.owner;b.append(chip,' ');
 }
 b.append(name);return b;
}
/**
 * `opened` is called when the player starts writing. Returns start() to connect, open() to write
 * (false where there is no chat) and close(). `near` sends a text to those nearby, false where that is impossible,
 * and hear() takes what the server says about such messages.
 */
export function worldChat({$,page,badge,available,name,read,save,notify,opened,near}){
 const box=$('cats'),rows=$('catsRows'),input=$('catsInput'),button=$('catsButton');
 let socket=null,timer=0,retry=0,started=false,known=false,last=0,unread=0,quiet=read('cats')==='ne',sent=[],to='all';
 const voice=worldVoice($,()=>socket,notify);
 const isOpen=()=>box.classList.contains('open');
 function show(){
  box.hidden=!isOpen()&&!rows.querySelector('.fresh');
  $('catsNew').textContent=unread?unread>99?'99+':unread:'';button.classList.toggle('news',!!unread);
  $('catsQuiet').textContent=quiet?'Rādīt ziņas braucot':'Nerādīt braucot';
 }
 /** Whom the next message is for, a key of TO. */
 function choose(who){
  to=who;for(const [key,way] of Object.entries(TO))$(way.button).setAttribute('aria-pressed',String(key===who));
  input.placeholder='Raksti '+TO[who].whom;input.setAttribute('aria-label','Ziņa '+TO[who].whom);
 }
 function add([at,who,text,badge],{me=false,old=false,from='all'}={}){
  if(from==='all'){if(at<=last)return;last=at} // after a new connection the server repeats the last ones
  const li=document.createElement('li'),b=playerName(who,badge),time=document.createElement('time');
  time.textContent=new Date(at).toLocaleTimeString('lv',{hour:'2-digit',minute:'2-digit'});
  li.append(time);if(TO[from].tag){const tag=document.createElement('em');tag.textContent=TO[from].tag;li.append(tag,' ')}
  li.append(b,text);li.classList.toggle('me',me);li.classList.toggle('staff',from==='staff');
  const low=rows.scrollHeight-rows.scrollTop-rows.clientHeight<40;
  rows.append(li);while(rows.children.length>KEEP)rows.firstChild.remove();
  if(!old){
   if(!me&&!isOpen())unread++;
   if(!quiet||me){
    li.classList.add('fresh');const fresh=rows.querySelectorAll('.fresh');if(fresh.length>FRESH)fresh[0].classList.remove('fresh');
    setTimeout(()=>{li.classList.remove('fresh');show()},SHOWN);
   }
  }
  show();if(isOpen()&&(low||me))rows.scrollTop=rows.scrollHeight;
 }
 function connect(){
  clearTimeout(timer);
  if(socket||document.hidden)return;
  const s=socket=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host+'/ws');
  s.binaryType='arraybuffer';
  s.onopen=()=>{
   const listen=ticket=>{if(s===socket&&s.readyState===1)s.send(JSON.stringify({t:'cats',ticket,page}))};
   const proof=badge?.();if(proof)proof.then(listen);else listen();
  };
  s.onmessage=e=>{
   if(e.data instanceof ArrayBuffer)return voice.play(e.data);
   let m;try{m=JSON.parse(e.data)}catch{return}
   if(m.t==='cats'){retry=0;m.s.forEach(line=>add(line,{old:!known}));known=true;button.hidden=false;$('catsStaff').hidden=!m.staff;if(!m.staff&&to==='staff')choose('all')}
   else if(m.t==='c')add(m.s,{me:!!m.me});
   else if(m.t==='cs')add(m.s,{me:!!m.me,from:'staff'});
   else if(m.t==='lenak')notify(SLOW);
  };
  s.onclose=()=>{socket=null;voice.stop();timer=setTimeout(connect,Math.min(30000,1000*2**retry++))};
 }
 function open(){
  if(!available||!started)return false;
  if(isOpen()){input.focus();return true}
  opened();box.classList.add('open');button.setAttribute('aria-expanded','true');unread=0;show();
  rows.scrollTop=rows.scrollHeight;if(!matchMedia('(pointer:coarse)').matches)input.focus({preventScroll:true});return true;
 }
 function close(){
  if(!isOpen())return;
  box.classList.remove('open');button.setAttribute('aria-expanded','false');input.blur();show();
 }
 $('catsForm').onsubmit=e=>{
  e.preventDefault();
  const text=input.value.trim(),now=performance.now();
  if(!text)return close();
  // What could not be sent stays in the box.
  if(to!=='near'&&socket?.readyState!==1)return notify('Čats nav savienots. Pamēģini pēc brīža');
  sent=sent.filter(t=>now-t<SPAN);if(sent.length>=MOST)return notify(SLOW);
  if(to!=='near')socket.send(JSON.stringify({t:to==='staff'?'cs':'c',name:name(),s:text}));
  else if(!near(text))return notify('Tuvākajiem var rakstīt kopīgajā Priekulē vai istabā');
  sent.push(now);input.value='';close();
 };
 // The letters must not drive the car or open panels.
 input.onkeydown=e=>{e.stopPropagation();if(e.key==='Escape'&&!e.isComposing){e.preventDefault();close()}};
 button.onclick=()=>{button.blur();isOpen()?close():open()};
 $('catsClose').onclick=close;
 for(const who in TO)$(TO[who].button).onclick=()=>{choose(who);input.focus()};
 $('catsQuiet').onclick=()=>{quiet=!quiet;save('cats',quiet?'ne':'ja');if(quiet)rows.querySelectorAll('.fresh').forEach(li=>li.classList.remove('fresh'));show();input.focus()};
 addEventListener('pointerdown',e=>{if(isOpen()&&!e.target.closest?.('#cats,#catsButton'))close()});
 document.addEventListener('visibilitychange',()=>{if(started&&!document.hidden&&!socket){retry=0;connect()}});
 function hear(m){
  if(m.t==='lenak')return notify(SLOW);
  add(m.s,{me:!!m.me,from:'near'});if(m.me&&!m.heard)notify('Tuvumā neviena nav, ziņu neviens nesaņēma');
 }
 return {open,close,hear,start(){if(!available||started)return;started=true;show();connect()}};
}
