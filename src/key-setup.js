import {free,groups} from './key-binds.js';
import {padFree,padGroups} from './pad-binds.js';
// The two lists in the settings where the player changes the keys and the buttons of the gamepad, and those
// named elsewhere on the page.
const $=id=>document.getElementById(id);
let waiting=null; // only one list at a time waits to be answered
/** `o`: {binds, groups, ids of the list, the line, the button and the <details>, the words, repaint()}. */
function bindList({binds,groups,box,line,back,part,help,ask,none,lost,again,repaint}){
 let task=null;const slots=[],names=new Map(groups.flatMap(([,list])=>list.map(([id,name])=>[id,name]))),nameOf=id=>names.get(id),name=code=>binds.name(code);
 const make=(tag,text,to)=>{const e=document.createElement(tag);e.textContent=text;to?.append(e);return e};
 for(const [title,list] of groups){
  make('h2',title,$(box));
  for(const [id,text,usual] of list){
   const row=make('div','',$(box));row.dataset.action=id;make('span',text,row);
   for(const slot of [0,1]){
    const b=make('button','',row);slots.push({b,id,slot,empty:slot||!usual?'+':'nav'});
    b.onclick=()=>{waiting?.stop();waiting=me;task={id,slot};b.blur();say(nameOf(id)+': '+ask);paint()};
   }
  }
 }
 function say(text=help){$(line).textContent=text}
 function paint(){
  for(const {b,id,slot,empty} of slots){
   const waits=task?.id===id&&task.slot===slot,code=binds.keys(id)[slot];
   b.textContent=waits?'…':name(code)||empty;
   b.classList.toggle('waits',waits);b.classList.toggle('none',!code);
   b.setAttribute('aria-label',nameOf(id)+', '+(slot+1)+'. vieta: '+(name(code)||'nav'));
  }
  $(back).hidden=!binds.changed;repaint();
 }
 function done(text){task=waiting=null;say(text);paint()}
 function clear(){const {id,slot}=task;binds.clear(id,slot);done(nameOf(id)+': '+(binds.label(id)?'noņemts':none))}
 $(back).onclick=()=>{binds.reset();done(again)};
 $(part).addEventListener('toggle',()=>{if(!$(part).open)me.stop()});
 const me={
  paint,say,clear,
  stop(){if(task)done()},
  get task(){return task},
  /** The answer: this key or button. */
  take(code){
   const {id,slot}=task,from=binds.set(id,slot,code);
   done([nameOf(id)+': '+name(code),...from.map(other=>nameOf(other)+(binds.label(other)?' tagad: '+binds.label(other):lost))].join('. '));
  }
 };
 say();paint();
 return me;
}
/** `keys` and `pad` are two of keyBinds(), each with the `name` of a key or a button. */
export function keySetup(keys,pad){
 const list=bindList({binds:keys,groups,box:'keyList',line:'keySay',back:'keyReset',part:'keyHelp',help:'Uzspied uz taustiņa un nospied jaunu. Katrai darbībai var būt divi.',
  ask:'nospied taustiņu. Esc atceļ, Backspace noņem',none:'vairs nav neviena taustiņa',lost:' palika bez taustiņa',again:'Visi taustiņi atkal kā sākumā',repaint(){
   // Every place that tells which key to press: <kbd data-bind="map"> and a title that ends with it.
   document.querySelectorAll('[data-bind]').forEach(e=>{e.textContent=keys.label(e.dataset.bind)||e.dataset.none||''});
   document.querySelectorAll('[data-tip]').forEach(e=>{
    const key=keys.label(e.dataset.tip);e.dataset.title??=e.title.replace(/ \([^()]*\)$/,'');e.title=e.dataset.title+(key?' ('+key+')':'');
   });
  }});
 const buttons=bindList({binds:pad,groups:padGroups,box:'padList',line:'padSay',back:'padReset',part:'padHelp',help:'Izvēlies pogu sarakstā un nospied jaunu uz pults. Katrai darbībai var būt divas.',
  ask:'nospied pogu uz pults. Tā pati poga to noņem, Menu atceļ',none:'vairs nav nevienas pogas',lost:' palika bez pogas',again:'Visas pogas atkal kā sākumā',repaint(){
   // data-pad is a button by its name, for the menus. data-button is an action and follows the player.
   document.querySelectorAll('[data-pad]').forEach(e=>{e.textContent=e.dataset.pad.split(' ').map(pad.name).join(' / ')});
   document.querySelectorAll('[data-button]').forEach(e=>{e.textContent=pad.label(e.dataset.button)});
  }});
 return {
  /** Another gamepad may have other names on its buttons. */
  paint:buttons.paint,
  stop(){waiting?.stop()},
  /** Whether a list waits for a key or a button. */
  get waits(){return !!waiting},
  get waitsPad(){return waiting===buttons},
  /** A key pressed while one of them waits. */
  key(e){
   const code=e.code;if(!waiting||e.repeat)return;
   if(code==='Escape')return waiting.stop();
   if(code==='Backspace'||code==='Delete')return waiting.clear();
   if(waiting===buttons)return waiting.say('Nospied pogu uz pults. Esc atceļ, Backspace noņem');
   if(!free(code))return waiting.say('Šo taustiņu vajag izvēlnēm vai pārlūkam. Nospied citu');
   waiting.take(code);
  },
  /** The buttons of the gamepad pressed in this frame while its list waits. */
  button(pressed){
   if(pressed.has('menu'))return buttons.stop();
   const n=[...pressed].find(padFree);if(!n)return;
   const {id,slot}=buttons.task;
   if(pad.keys(id)[slot]===n)buttons.clear();else buttons.take(n);
  }
 };
}
