import {car} from './town.js';
import {clamp} from './height.js';
import {shops} from './places.js';
import {SEEN,steps,tips,tour} from './tour.js';
import {lasts,spokenTour} from './tour-voices.js';
import {martaPhone} from './marta-phone.js';
import {calm,touch} from './device.js';
// The guide on the screen: the card of Marta, what lights up, the places on the map and her voice. What she
// says and when it goes on is in tour.js. game.js calls step() with every frame, also while a panel is open.
const $=id=>document.getElementById(id),seen=e=>!!e?.getClientRects().length;
const put=(id,text)=>{if($(id).textContent!==text)$(id).textContent=text};

/** `host`: {map, sound, read, save, notify, metres, story, button(name), now(), open(name), lead(id), key(letter), picture()}. `now` is what tour.step() wants to know. */
export function tourMode(host){
 const {map,sound,story}=host,body=document.body.dataset,phone=martaPhone(host);
 let t=null,tip=null,shown=false,lit=null,led=null,last=0,kept=-1;
 // As in the story: before the first key or tap there is no sound, and that key only starts the line.
 let unsaid=false,began=-1e9,line='';
 function label(){$('tourNext').firstChild.data=unsaid?'Klausīties':'Tālāk'}
 // Her voice goes past the road, whose sound is shut off while a panel is open.
 function speak(){unsaid=false;began=performance.now();label();sound.say(spokenTour.get(line),true)}
 function say(id){
  line=id;sound.say(null);unsaid=!sound.ctx&&!sound.failed&&!sound.muted;label();
  if(!unsaid)sound.say(spokenTour.get(id),true);
 }
 function light(e){
  if(e===lit)return;
  lit?.classList.remove('lit');lit=e||null;
  if(!lit)return;
  lit.classList.add('lit');const fold=lit.closest('details');if(fold)fold.open=true;
  // In a long panel it has to be found first. The button that closes it is at the very top.
  const card=lit.closest('.card'),smooth={behavior:calm?'auto':'smooth'};
  if(card&&seen(lit))lit.matches('[data-close]')?card.scrollTo({top:0,...smooth}):lit.scrollIntoView({block:'start',...smooth});
 }
 /** What to press: one chip for the keys or the screen, one for the gamepad. style.css shows the right one. */
 function chips(keys=[]){
  const chip=(what,signs,kind)=>{
   const e=document.createElement('span');e.className=kind;e.append(what+' ');
   for(const s of signs)if(s){const k=document.createElement('kbd');k.textContent=s;e.append(k)}
   return e;
  };
  $('tourKeys').replaceChildren(...keys.map(k=>k[3]==='‹ ›'?[...k.slice(0,3),host.steer?.()||k[3]]:k).flatMap(([what,key,button,finger])=>[
   ...((touch?finger:key)?[chip(what,touch?finger.split(' '):key.split(' ').map(host.key),'onkey')]:[]),...(button?[chip(what,[host.button(button)],'onpad')]:[])]));
  $('tourKeys').hidden=!keys.length;
 }
 /** The card, at the place that suits what is open: 'race' and 'van' for the tips, else the panel or 'drive'. */
 function show(where,id,text,keys){
  shown=true;$('tour').hidden=false;body.tour=where;put('tourCount','');put('tourAway','');
  put('tourText',text);chips(keys);say(id);
 }
 /** `mute`: whether to cut her off. Not when somebody else has begun to talk already. */
 function hide(mute=true){
  if(!shown)return;
  shown=unsaid=false;$('tour').hidden=true;delete body.tour;delete body.step;light(null);map.paint();if(mute)sound.say(null); // the open map gets its usual size back
 }
 function lose(){if(led&&map.goal?.x===led.x&&map.goal.z===led.z)map.mark(null);led=null}
 function over(){t=null;hide();lose();host.save('pamaciba',SEEN);menu()}
 function begin(from){phone.cut();tip=null;hide();t=tour(lasts,from);kept=-1;menu()}
 function skip(){over();host.notify('Martu vienmēr atradīsi pauzes izvēlnē',3600)}
 /** The button "Tālāk". Where a panel has to be opened or closed it does just that. */
 function next(){
  if(!t||!shown)return;
  if(unsaid)return sound.ctx?speak():undefined;
  if(performance.now()-began<450)return; // the tap that has just started her voice
  const {until,panel,go}=t.now;
  if(until==='open'&&!go)host.open(panel);else if(until==='close')host.open('');else t.next();
 }
 function menu(){$('goTour').hidden=story().active;$('goTourText').textContent=t?'Beigt pamācību':'Zvanīt Martai'+(phone.unheard?' · '+phone.unheard:'')}
 function tipStep(dt,now){
  if(story().talking||!story().active){tip=null;return hide(!story().talking)}
  if(story().held){tip=null;return hide()}
  if(now.panel)return hide(); // said again afterwards
  if(!shown){tip.left=lasts(tip.id)+2.5;return show(tip.id,tip.id,tip.text,tip.keys)}
  if(!unsaid&&(tip.left-=dt)<=0){tip=null;hide()}
 }
 // The browser calls a button chosen with the keys as soon as any key is pressed, also when it was clicked.
 let tabbed=false;addEventListener('keydown',e=>{if(e.code==='Tab')tabbed=true},true);addEventListener('pointerdown',()=>{tabbed=false},true);
 // A button that is only tapped must not take the keys away from the car.
 for(const id of ['tourSkip','tourNext'])$(id).onmousedown=e=>e.preventDefault();
 $('tourNext').onclick=()=>phone.on?phone.yes():next();$('tourSkip').onclick=()=>phone.on?phone.no():skip();
 $('goTour').onclick=()=>{
  if(t){host.open('');return skip()}
  host.open('marta');phone.list();
 };
 $('martaTour').onclick=()=>{
  begin(0);host.open('');if(host.now().busy)host.notify('Marta sāks, kad brauksi brīvi un viens',3600);
 };
 return {
  menu,
  get on(){return !!t},
  /** The story is over, told or skipped. False if he has seen the guide already. */
  first(){if(host.read('pamaciba')===SEEN)return false;begin(0);return true},
  /** Goes on where the last visit ended. Nobody who has never begun gets it here. */
  resume(){const at=host.read('pamaciba');if(at&&at!==SEEN)begin(at)},
  /** One of `tips`, during the story. It begins with the next frame, when the last line of the story is off. */
  tip(id){phone.cut();if(!t&&host.read('pamaciba')!==SEEN)tip={...tips[id]}},
  /** Enter while driving. True if it was meant for the card; a button reached with Tab answers for itself. */
  enter(){
   if(tabbed&&document.activeElement?.matches('button'))return false;
   if(phone.asks){phone.yes();return true}
   if(!t||!shown)return false;next();return true;
  },
  /** The gamepad's button for E, when no workshop or race wants it. */
  answer(){if(!phone.asks)return false;phone.yes();return true},
  step(at){
   const dt=clamp((at-last)/1000,0,.1),now=host.now();last=at;
   if(!phone.on)$('tour').classList.toggle('mute',!!(sound.muted||sound.failed)); // style.css writes her words only then
   if(unsaid&&(sound.ctx||sound.muted||sound.failed))speak();
   if(tip)tipStep(dt,now);
   else if(t){
    const fresh=t.step(unsaid?0:dt,now),it=t.now;
    if(!it)over();
    else{
     if(t.at!==kept)host.save('pamaciba',String(kept=t.at));
     if(led&&!it.go)lose();
     if(t.quiet)hide();
     else{
      if(fresh){
       const [id,text]=t.line;show(it.inside||'drive',id,text,it.keys);body.step=it.id;
       put('tourCount',t.at+1+' / '+steps.length);
       if(it.inside==='map')$('map').scrollTop=0;
       light(it.light?$(it.light):it.until==='close'?$(it.panel).querySelector('.head [data-close]'):null);
      }
      if(it.go){
       // Whoever jumps about on the map or goes back to the road loses the dot.
       if(fresh||!map.goal){host.lead(t.shop);led=shops.find(s=>s.id===t.shop)}
       const away=Math.hypot(led.x-car.x,led.z-car.z);put('tourAway',away>led.r?host.metres(away):'');
      }
     }
    }
   }
   else phone.step(dt,now);
   if(now.panel==='map')map.follow(shown&&t?.now.pins||null,dt);
  }
 };
}
