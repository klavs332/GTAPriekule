import {career,ladder} from './career.js';
// The panel "Konts". What is kept where is in account.js.
const $=id=>document.getElementById(id);
const put=(parent,tag,text='')=>{const e=document.createElement(tag);e.textContent=text;parent.append(e);return e};
/** One line about the game that was played last in this progress. */
export function summary(data){
 const slot=['2','3'].includes(data.vieta)?data.vieta:'1',saved=data[(slot>1?'s'+slot+'.':'')+'karjera'];
 if(!saved)return 'Tukšs';
 const s=career({saved}).state;return s.money.toLocaleString('lv')+' € · bosi '+s.beaten+' no '+ladder.length;
}

/** `konts` is account(). `close` leaves the panel. */
export function accountMenu({konts,notify,close,privateDrive}){
 let working=false,sure=false;
 const say=text=>{$('accountSay').textContent=text};
 $('goAccount').hidden=$('nameAccount').hidden=!konts.available;
 function draw(){
  const {email,expired,conflict,savedAt}=konts,signed=!!email&&!expired;
  $('accountState').textContent=conflict?'izvēlies progresu':expired?'jāieiet':email?'':'viesis';
  $('accountText').textContent=conflict?'Šajā kontā ir spēlēts arī citā ierīcē. Ar kuru progresu turpināt? Otrs pazudīs.'
   :expired?'Ieraksti paroli vēlreiz. Līdz tam progress glabājas tikai šajā pārlūkā.'
   :email?email+(savedAt?' · saglabāts '+new Date(savedAt).toLocaleTimeString('lv',{hour:'2-digit',minute:'2-digit'}):' · vēl nav saglabāts')
   :'Tu spēlē kā viesis, un progress ir tikai šajā pārlūkā. Ar kontu to var turpināt citā datorā vai telefonā. Jauns konts sāk ar tavu tagadējo progresu.';
  $('accountForm').hidden=signed;$('accountEmail').readOnly=expired;if(expired)$('accountEmail').value=email;
  $('accountChoice').replaceChildren();
  if(conflict)for(const [title,data,mine] of [['Šajā ierīcē',konts.here(),true],['Kontā',conflict.data,false]]){
   const box=put($('accountChoice'),'div');box.className='save';put(box,'b',title);put(box,'span',summary(data));
   const line=put(box,'div');line.className='actions';put(line,'button','Turpināt ar šo').onclick=()=>run(async()=>{if(!await konts.choose(mine))say('Neizdevās. Pamēģini vēlreiz.')});
  }
  if(!signed||conflict||!privateDrive)$('privateChoice').hidden=true;
  $('accountGuest').hidden=!!email;$('accountSave').hidden=!signed||!!conflict;$('accountLeave').hidden=!email;
  $('accountLeave').textContent=sure?'Iziet un zaudēt nesaglabāto':'Iziet no konta';$('accountLeave').classList.toggle('sure',sure);
  for(const b of $('account').querySelectorAll('button:not([data-close])'))b.disabled=working;
 }
 async function run(job){
  if(working)return;
  working=true;say('');draw();
  try{await job()}finally{working=false;draw()}
 }
 const enter=anew=>{
  if(!$('accountForm').reportValidity())return;
  if(anew&&$('accountPassword').value.length<8)return say('Parolei vajag vismaz 8 zīmes.');
  run(async()=>{
   say(anew?'Veido kontu…':'Pieslēdzas…');
   const why=await konts.enter(anew,$('accountEmail').value,$('accountPassword').value);say(why);
   if(why)return;
   $('accountPassword').value='';
   if(anew){notify('Konts izveidots, progress saglabāts',3600);close()}
  });
 };
 const rides=$('privateChoice').querySelectorAll('[data-ride]');
 if(privateDrive)for(const button of rides)button.onclick=()=>run(async()=>{
  const why=await privateDrive(button.dataset.ride);if(why)say(why);
 });
 $('accountForm').onsubmit=e=>{e.preventDefault();enter(false)};
 $('accountNew').onclick=()=>enter(true);
 $('accountGuest').onclick=()=>close();
 $('accountSave').onclick=()=>run(async()=>say(await konts.push()?'Viss ir saglabāts.':konts.conflict?'':'Neizdevās saglabāt. Pamēģini vēlreiz.'));
 $('accountLeave').onclick=()=>run(async()=>{if(await konts.leave(sure))return;sure=true;say('Pēdējais progress kontā nav nonācis.')});
 draw();
 return {draw,async open(current){
  sure=false;say('');draw();
  $('privateChoice').hidden=true;
  if(privateDrive&&await konts.privateDrive()){
   for(const button of rides)button.hidden=button.dataset.ride===current;
   $('privateChoice').hidden=false;
  }
 }};
}
