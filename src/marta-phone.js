import {car} from './town.js';
import {shops} from './places.js';
import {SEEN} from './tour.js';
import {write} from './text.js';
import {inbox,messages,subtitles,WAIT} from './marta.js';
import {messageLasts,spokenMessages} from './marta-voices.js';
// The phone of Marta: she rings or a voice message comes in on her card (#tour), and the panel "Marta" plays all
// of them again. What she says and when is in marta.js. tour-mode.js calls step() while the tour itself is silent.
const $=id=>document.getElementById(id),put=(id,text)=>write($(id),text);
const time=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');
const REST=5; // seconds the way there is still offered after her last word

/** `host` as in tour-mode.js, with picture(): what marta.js wants to know about the game. */
export function martaPhone(host){
 const {sound}=host,body=document.body.dataset,box=inbox(host.read('martaZinas'),text=>host.save('martaZinas',text));
 let on=null,talking=false,quiet=0,left=0,beat=0,led=false,shown=false,before='';
 /** Without sound her words are written instead, see `mute` in style.css. */
 const silent=()=>!!(sound.muted||sound.failed||!sound.ctx);
 // Measure once when the silent phone card opens or changes width, never in the driving loop.
 const caption=$('tourCaption');
 let page=null,needsFit=false;
 function fit(){
  page=null;
  if(!shown||!talking||!caption.clientWidth)return;
  const pen=document.createElement('canvas').getContext('2d'),css=getComputedStyle(caption),width=caption.clientWidth-2;
  pen.font=css.fontSize+' '+css.fontFamily;
  page=subtitles(on.text,s=>pen.measureText(s).width<=width);
 }
 if(globalThis.ResizeObserver)new ResizeObserver(fit).observe(caption);
 function card(open){
  if(open===shown)return;
  shown=open;$('tour').hidden=!open;$('tourAbout').hidden=!open;
  if(!open){delete body.tour;page=null;return}
  needsFit=true;body.tour='phone';put('tourAway','');put('tourText',talking?on.text:'');$('tourKeys').hidden=true;put('tourTopic',on.title);
 }
 function labels(){
  const mute=silent()&&talking,changed=$('tour').classList.contains('mute')!==mute;
  $('tour').classList.toggle('mute',mute);$('tourAbout').classList.toggle('talks',talking);$('tourAbout').classList.toggle('rings',!talking&&!!on?.call);
  const way=talking&&!!on.go&&!led;
  put('tourSkip',talking?on.call?'Nolikt':'Aizvērt':on.call?'Noraidīt':'Vēlāk');
  $('tourNext').firstChild.data=talking?'Rādīt ceļu':on.call?'Atbildēt':'Klausīties';$('tourNext').hidden=talking&&!way;
  const remaining=Math.max(0,left-(way?REST:0));
  if(changed||needsFit){needsFit=false;fit()}
  if(mute&&page)put('tourCaption',page(1-remaining/messageLasts(on.id)));
  put('tourCount',talking?time(remaining):on.call?'zvana':'balss ziņa · '+time(messageLasts(on.id)));
 }
 function hide(){
  card(false);$('tourNext').hidden=false;put('tourSkip','Izlaist');on=null;talking=false;
 }
 function play(m){
  on=m;talking=true;led=false;left=messageLasts(m.id)+(m.go?REST:0);
  put('tourCaption','');page=null;needsFit=true;
  if(shown)put('tourText',m.text);
  sound.say(spokenMessages.get(m.id),true);
 }
 /** Hung up, or she has said it all. */
 function end(){sound.say(null);box.heard(on.id);hide();list()}
 /** Cut off by something else: it still counts as new. */
 function cut(){if(!on)return;if(talking)sound.say(null);else box.later();hide()}
 function missed(told){
  const {call}=on;box.arrive(false);hide();
  if(told)host.notify(call?'Neatbildēts zvans. Martu vari noklausīties pauzes izvēlnē':'Martas ziņa gaida pauzes izvēlnē',3600);
 }
 /** The golden button: answer or listen, afterwards the way to the nearest of the shops. */
 function yes(){
  if(!talking){const m=on;box.arrive(false);play(m);return labels()}
  if(!on.go||led)return;
  const near=on.go.map(id=>shops.find(s=>s.id===id)).reduce((a,b)=>Math.hypot(b.x-car.x,b.z-car.z)<Math.hypot(a.x-car.x,a.z-car.z)?b:a);
  led=true;left=Math.max(.1,left-REST);host.lead(near.id);host.notify('Zilganais punkts kartē: '+near.name,3600,near.short||near.name);labels();
 }
 function no(){if(talking)end();else missed(true)}
 /** The panel "Marta": every message, played with a tap. */
 function list(){
  if($('marta').hidden)return;
  $('martaList').replaceChildren(...messages.map(m=>{
   const b=document.createElement('button'),now=talking&&on===m,fresh=box.unheard.includes(m.id);
   b.innerHTML='<svg viewBox="0 0 24 24"><use href="#'+(now?'stop-icon':'play-icon')+'"/></svg>';b.dataset.id=m.id;b.classList.toggle('talks',now);b.classList.toggle('new',fresh);
   for(const [tag,text] of [['b',m.title],['em',now?'Runā':(fresh?'Jauna · ':'')+time(messageLasts(m.id))],...now&&silent()?[['span',m.text]]:[]]){const e=document.createElement(tag);e.textContent=text;b.append(e)}
   b.onclick=()=>{if(now)return end();cut();play(m);list()};
   return b;
  }));
  $('martaCalls').checked=!box.off;
 }
 $('martaCalls').onchange=()=>{box.switch();list()};
 return {
  list,yes,no,cut,
  /** Something of hers is on the screen or in the air. */
  get on(){return !!on},
  /** The card asks or offers something, so Enter is meant for it. */
  get asks(){return shown&&!$('tourNext').hidden},
  get unheard(){return box.unheard.length},
  step(dt,now){
   const free=!now.busy&&!now.panel;
   // Four times a second is enough to notice that she has something to say.
   if(!on&&free&&(quiet+=dt)>=.25){
    const waited=quiet;quiet=0;
    if(host.read('pamaciba')===SEEN){
     const picture=host.picture();
     // Whoever was far already when these messages came into the game is left in peace.
     if(box.fresh){box.fresh=false;if(picture.beaten||picture.won>=5)box.settle()}
     const m=box.step(waited,{...picture,free});
     if(m){on=m;talking=false;left=m.call?WAIT.ring:WAIT.note;beat=0}
    }
   }
   if(on){
    // A race or the pause cut her off. Beside any other panel she goes on.
    if(now.busy&&!now.panel||now.panel==='menu'&&before!=='menu'||!talking&&now.panel)cut();
    else{
     left-=dt;
     if(!talking&&(beat-=dt)<=0){beat=on.call?3:1e9;sound.ring(on.call)}
     if(left<=(talking&&on.go&&!led&&now.panel?REST:0)){if(talking)end();else missed(true)}
     else{card(!now.panel);if(shown)labels()}
    }
   }
   before=now.panel;
  }
 };
}
