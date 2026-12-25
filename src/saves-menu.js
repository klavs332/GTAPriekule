import {career,fresh,ladder,FIRST} from './career.js';
import {garage} from './cars.js';
import {SLOTS} from './saves.js';
// The panel with the saved games. What is stored where is in saves.js.
const $=id=>document.getElementById(id);
const put=(parent,tag,text='')=>{const e=document.createElement(tag);e.textContent=text;parent.append(e);return e};

/** `host`: {store, life, testing, notify, reload}. Returns what redraws the panel. */
export function savesMenu({store,life,testing,notify,reload}){
 const from=$('saveFrom');let armed=0; // the slot whose button asks once more
 from.append(new Option('No paša sākuma','0'));
 ladder.forEach((e,i)=>from.append(new Option('Testam: gatavs sacīkstei ar '+e.whom,String(i+1))));
 from.append(new Option('Testam: visi bosi pārspēti',String(ladder.length+1)));
 $('saveFromRow').hidden=!testing;
 const failed=()=>notify('Pārlūks neļauj saglabāt spēli',3600);
 function restart(slot){
  if(store.career(slot)!==null&&armed!==slot){armed=slot;return draw()}
  if(store.restart(slot,fresh(testing?Number(from.value):0)))reload();else failed();
 }
 function row(slot){
  const saved=store.career(slot),mine=slot===store.active,box=document.createElement('div');
  box.className='save'+(mine?' mine':'');
  put(box,'b',slot+'. spēle'+(mine?' · šī':''));
  if(saved===null)put(box,'span','Tukša');
  else{
   const s=career({saved}).state,car=garage.find(g=>g.id===(store.car(slot)||FIRST));
   put(box,'span',s.money.toLocaleString('lv')+' € · bosi '+s.beaten+' no '+ladder.length+(car?' · '+car.name:''));
  }
  const line=put(box,'div');line.className='actions';
  if(!mine&&saved!==null){const b=put(line,'button','Spēlēt');b.className='gold';b.onclick=()=>store.open(slot)?reload():failed()}
  const b=put(line,'button',saved===null?'Jauna spēle':armed===slot?'Tiešām dzēst progresu?':'Sākt no jauna');
  b.classList.toggle('sure',armed===slot);b.dataset.slot=slot;b.onclick=()=>restart(slot);
  return box;
 }
 function draw(){$('saveList').replaceChildren(...Array.from({length:SLOTS},(_,i)=>row(i+1)))}
 from.onchange=()=>{armed=0;draw()};
 return ()=>{armed=0;life.store();draw()};
}
