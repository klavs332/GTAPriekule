import {asset} from './stream.js';
// The video calls of a race against Gatis or Tomass: a small picture with his face at the wheel comes up while he talks, at the
// start and when one of the two overtakes the other. The pictures are made by tools/film_calls.js, 12 a second, 8 in a row.
import {clips as voices} from './film/clips.js';
import g_iet from './film/frames/zvans-g_iet.jpg';
import g_garam1 from './film/frames/zvans-g_garam1.jpg';
import g_garam2 from './film/frames/zvans-g_garam2.jpg';
import g_aiz1 from './film/frames/zvans-g_aiz1.jpg';
import g_aiz2 from './film/frames/zvans-g_aiz2.jpg';
import g_sef from './film/frames/zvans-g_sef.jpg';
import t_iet from './film/frames/zvans-t_iet.jpg';
import t_garam1 from './film/frames/zvans-t_garam1.jpg';
import t_garam2 from './film/frames/zvans-t_garam2.jpg';
import t_aiz1 from './film/frames/zvans-t_aiz1.jpg';
import t_aiz2 from './film/frames/zvans-t_aiz2.jpg';
import t_gati from './film/frames/zvans-t_gati.jpg';
const pictures={g_iet,g_garam1,g_garam2,g_aiz1,g_aiz2,g_sef,t_iet,t_garam1,t_garam2,t_aiz1,t_aiz2,t_gati};
export const FPS=12,ROW=8,WIDE=160,HIGH=200;
/** clip: [who, words, seconds, who answers]. */
export const said={
 g_iet:['Gatis','Kas zaudē, tas visiem pērk alu!',3.56],
 g_garam1:['Gatis','Hahaha! Čau, čempion! Alu man aukstu!',4.61],
 g_garam2:['Gatis','Skaties, kā tavas atslēgas aizbrauc!',4.36],
 g_aiz1:['Gatis','Ē, ē, kur tu? Man Audi uz spēles!',3.74,'t_gati'],
 g_aiz2:['Gatis','Bļāviens! Es viņam pats to čipu ieliku!',3.53],
 g_sef:['Gatis','Šef, es viņam tikai eļļu nomainīju!',3.28],
 t_iet:['Tomass','Sēdekli neregulē. Drīz tur sēdēšu es.',4],
 t_garam1:['Tomass','Paldies par ceļu. Atslēgas noliec uz jumta.',3.56],
 t_garam2:['Tomass','Tu bremzē vai jau raudi?',3.42],
 t_aiz1:['Tomass','Gati! Kāpēc viņš ir man priekšā?',3.02,'g_sef'],
 t_aiz2:['Tomass','Bļāviens! Šis uzvalks maksā vairāk nekā tava mašīna!',4.32],
 t_gati:['Tomass','Gati, ja zaudēsi, kājām iesi.',3.6]
};
/** What each of them says when: at the start, when he overtakes the player, when the player overtakes him. Barons is Tomass. */
const gatis={start:['g_iet'],passing:['g_garam1','g_garam2'],passed:['g_aiz1','g_aiz2']},tomass={start:['t_iet'],passing:['t_garam1','t_garam2'],passed:['t_aiz1','t_aiz2']};
const callers={Gatis:gatis,Tomass:tomass,Barons:tomass},races={gatis:'Gatis',dubults:'Tomass',barons:'Barons'};
const early={passed:['t_aiz2']}; // nobody knows yet who gives the orders to Gatis

/** Which calls come in one race: `talk` of the event, see career.js. Every line is heard once before one comes again. */
export function script(talk){
 const first=races[talk],used={};if(!first)return null;
 return moment=>({
  start:()=>callers[first].start[0],
  passing:who=>next(who,'passing'),passed:who=>next(who,'passed')
 })[moment.what]?.(moment.who)||null;
 function next(who,what){const list=talk==='dubults'&&who==='Tomass'&&early[what]||callers[who]?.[what];if(!list)return null;const n=used[who+what]=(used[who+what]??-1)+1;return list[n%list.length]}
}

/** `host`: {$, sound, words()} . */
export function calls({$,sound,words}){
 const sheets=new Map();let ask=null,now=null,t=0,drawn=-1,after=null,wait=0;
 function load(clip){
  if(sheets.has(clip))return sheets.get(clip);
  const sheet={image:new Image(),waiting:true};sheets.set(clip,sheet);
  // Start the video clock only once both the voice and the frames
  // have arrived. A missed call cannot interrupt the next race.
  Promise.all([asset(pictures[clip]),asset(voices[clip])]).then(([url])=>{
   if(sheets.get(clip)!==sheet)return;
   sheet.image.src=url;return sheet.image.decode?.();
  }).catch(()=>{}).finally(()=>{sheet.waiting=false});
  return sheet;
 }
 function ring(clip){
  if(load(clip).waiting){hang();after=clip;wait=0;return}
  $('callFace').getContext('2d').clearRect(0,0,WIDE,HIGH);
  now=clip;t=0;drawn=-1;after=said[clip][3]||null;$('callName').textContent=said[clip][0];$('callText').textContent=words()?said[clip][1]:'';$('call').hidden=false;$('chat').hidden=true;if(after)load(after);sound.say(voices[clip]);
 }
 function hang(){if(now)sound.say(null);now=after=null;$('call').hidden=true}
 return {
  /** A race begins. */
  begin(talk){hang();ask=script(talk);sheets.clear();if(!ask)return;const s=ask({what:'start'});load(s);wait=.35;after=s},
  /** He or the player has gone by. True when somebody calls about it. */
  moment(who,what){
   if(!ask)return false;if(now&&said[now][0]===who&&t<1.2)return true;
   const clip=ask({what,who});if(!clip)return false;ring(clip);return true;
  },
  get busy(){return !!(now||after)},
  step(dt){
   if(!now){if(after&&(wait-=dt)<=0&&!load(after).waiting){const c=after;after=null;ring(c)}return}
   t+=dt;const n=Math.min(Math.floor(t*FPS),Math.ceil((said[now][2]+.25)*FPS)-1),sheet=sheets.get(now)?.image;
   if(n!==drawn&&sheet?.complete&&sheet.naturalWidth){drawn=n;$('callFace').getContext('2d').drawImage(sheet,n%ROW*WIDE,Math.floor(n/ROW)*HIGH,WIDE,HIGH,0,0,WIDE,HIGH)}
   if(t>said[now][2]+.3){const reply=after;hang();if(reply){after=reply;wait=.25}}
  },
  end(){ask=null;hang();sheets.clear()}
 };
}
