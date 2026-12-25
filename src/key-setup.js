import {actions,free,groups,label} from './key-binds.js';
// The list of keys in the settings, where the player changes them, and the keys named elsewhere on the page.
const $=id=>document.getElementById(id);
const HELP='Uzspied uz taustiņa un nospied jaunu. Katrai darbībai var būt divi.';
export function keySetup(binds){
 let task=null;const slots=[];
 const make=(tag,text,to)=>{const e=document.createElement(tag);e.textContent=text;to?.append(e);return e},nameOf=id=>actions.find(a=>a.id===id).name;
 for(const [title,list] of groups){
  make('h2',title,$('keyList'));
  for(const [id,name] of list){
   const row=make('div','',$('keyList'));row.dataset.action=id;make('span',name,row);
   for(const slot of [0,1]){
    const b=make('button','',row);slots.push({b,id,slot});
    b.onclick=()=>{task={id,slot};b.blur();say(nameOf(id)+': nospied taustiņu. Esc atceļ, Backspace noņem');paint()};
   }
  }
 }
 function say(text=HELP){$('keySay').textContent=text}
 function paint(){
  for(const {b,id,slot} of slots){
   const waits=task?.id===id&&task.slot===slot,code=binds.keys(id)[slot];
   b.textContent=waits?'…':label(code)||(slot?'+':'nav');
   b.classList.toggle('waits',waits);b.classList.toggle('none',!code);
   b.setAttribute('aria-label',nameOf(id)+', '+(slot+1)+'. taustiņš: '+(label(code)||'nav'));
  }
  $('keyReset').hidden=!binds.changed;
  // Every place that tells which key to press: <kbd data-bind="map"> and a title that ends with it.
  document.querySelectorAll('[data-bind]').forEach(e=>{e.textContent=binds.label(e.dataset.bind)||e.dataset.none||''});
  document.querySelectorAll('[data-tip]').forEach(e=>{
   const key=binds.label(e.dataset.tip);e.dataset.title??=e.title.replace(/ \([^()]*\)$/,'');e.title=e.dataset.title+(key?' ('+key+')':'');
  });
 }
 function stop(){if(task){task=null;say();paint()}}
 $('keyReset').onclick=()=>{task=null;binds.reset();say('Visi taustiņi atkal kā sākumā');paint()};
 $('keyHelp').ontoggle=()=>{if(!$('keyHelp').open)stop()};
 say();paint();
 return {
  stop,
  get waits(){return !!task},
  /** A key pressed while the list waits for one. */
  key(e){
   if(!task||e.repeat)return;
   const {id,slot}=task,code=e.code;
   if(code==='Escape')return stop();
   if(code==='Backspace'||code==='Delete'){binds.clear(id,slot);task=null;say(nameOf(id)+': '+(binds.label(id)?'taustiņš noņemts':'vairs nav neviena taustiņa'));return paint()}
   if(!free(code))return say('Šo taustiņu vajag izvēlnēm vai pārlūkam. Nospied citu');
   const from=binds.set(id,slot,code);task=null;
   say(nameOf(id)+': '+label(code)+(from?'. '+nameOf(from)+(binds.label(from)?' tagad: '+binds.label(from):' palika bez taustiņa'):''));paint();
  }
 };
}
