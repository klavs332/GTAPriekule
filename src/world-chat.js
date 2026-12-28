// The chat of everyone who has the game open, in any room or alone. It has its own connection to server/server.mjs:
// the one in net.js exists only in a room. Messages come as [time and number, name, text, optional mark, and for the staff the player's number].
import {badgeLook} from './name-badge.js';
import {worldVoice} from './world-voice.js';
const SHOWN=9000,KEEP=60,FRESH=4,MOST=5,SPAN=10000;
/** Render the same server-verified mark in chat, in the room and on the live list. */
export function playerName(name,badge,number){
 const b=document.createElement('b'),look=badgeLook(badge);
 if(look){
  const chip=document.createElement('span');chip.textContent=look.text;chip.className=look.chip;
  b.className=look.owner;b.append(chip,' ');
 }
 b.append(name);if(number)b.append(' ',numberChip(number));return b;
}
/** The number of a player. The server sends it only to DEV and CM (`playerNumbers` in server/server.mjs). A click copies it. */
export function numberChip(number){
 const s=document.createElement('span');s.className='playerNumber';s.textContent=number;s.title='Spēlētāja ID. Nospied, lai kopētu';
 s.onclick=()=>navigator.clipboard?.writeText(number).then(()=>{s.textContent='Nokopēts';setTimeout(()=>{s.textContent=number},900)},()=>{});
 return s;
}
/**
 * `opened` is called when the player starts writing. Returns start() to connect, open() to write
 * (false where there is no chat) and close().
 */
export function worldChat({$,page,badge,es,available,name,read,save,notify,opened}){
 const box=$('cats'),rows=$('catsRows'),input=$('catsInput'),button=$('catsButton');
 let socket=null,timer=0,retry=0,started=false,known=false,last=0,unread=0,quiet=read('cats')==='ne',sent=[];
 const voice=worldVoice($,()=>socket,notify);
 const isOpen=()=>box.classList.contains('open');
 function show(){
  box.hidden=!isOpen()&&!rows.querySelector('.fresh');
  $('catsNew').textContent=unread?unread>99?'99+':unread:'';button.classList.toggle('news',!!unread);
  $('catsQuiet').textContent=quiet?'Rādīt ziņas braucot':'Nerādīt braucot';
 }
 function add([at,who,text,badge,number],{me=false,old=false}={}){
  if(at<=last)return; // after a new connection the server repeats the last ones
  last=at;
  const li=document.createElement('li'),b=playerName(who,badge,number),time=document.createElement('time');
  time.textContent=new Date(at).toLocaleTimeString('lv',{hour:'2-digit',minute:'2-digit'});
  li.append(time,b,text);li.classList.toggle('me',me);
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
   const listen=ticket=>{if(s===socket&&s.readyState===1)s.send(JSON.stringify({t:'cats',ticket,page,es:es?.()}))};
   const proof=badge?.();if(proof)proof.then(listen);else listen();
  };
  s.onmessage=e=>{
   if(e.data instanceof ArrayBuffer)return voice.play(e.data);
   let m;try{m=JSON.parse(e.data)}catch{return}
   if(m.t==='cats'){retry=0;m.s.forEach(line=>add(line,{old:!known}));known=true;button.hidden=false}
   else if(m.t==='c')add(m.s,{me:!!m.me});
   else if(m.t==='lenak')notify('Pārāk daudz ziņu. Pagaidi 10 sekundes');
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
  if(socket?.readyState!==1)return notify('Čats nav savienots. Pamēģini pēc brīža');
  sent=sent.filter(t=>now-t<SPAN);if(sent.length>=MOST)return notify('Pārāk daudz ziņu. Pagaidi 10 sekundes');
  sent.push(now);socket.send(JSON.stringify({t:'c',name:name(),s:text}));input.value='';close();
 };
 // The letters must not drive the car or open panels.
 input.onkeydown=e=>{e.stopPropagation();if(e.key==='Escape'&&!e.isComposing){e.preventDefault();close()}};
 button.onclick=()=>{button.blur();isOpen()?close():open()};
 $('catsClose').onclick=close;
 $('catsQuiet').onclick=()=>{quiet=!quiet;save('cats',quiet?'ne':'ja');if(quiet)rows.querySelectorAll('.fresh').forEach(li=>li.classList.remove('fresh'));show();input.focus()};
 addEventListener('pointerdown',e=>{if(isOpen()&&!e.target.closest?.('#cats,#catsButton'))close()});
 document.addEventListener('visibilitychange',()=>{if(started&&!document.hidden&&!socket){retry=0;connect()}});
 return {open,close,start(){if(!available||started)return;started=true;show();connect()}};
}
