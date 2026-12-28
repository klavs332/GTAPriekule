// Jaunumi ir daļa no spēles, tāpēc saraksts ir pieejams arī bez interneta.
import {updates} from './updates.js';
const $=id=>document.getElementById(id);
const latest=updates[0];

// Jaunam spēlētājam pirmo versiju tikai atceras. Vecos saglabājumos versijas vēl nebija.
export function hasNews(read,save){
 const seen=read('versija');
 if(seen)return seen!==latest.version;
 try{if(Object.keys(localStorage).some(k=>k.startsWith('priekule.')))return true}catch{}
 save('versija',latest.version);
 return false;
}

function put(parent,tag,text=''){
 const e=document.createElement(tag);e.textContent=text;parent.append(e);return e;
}
function notes(box,u){
 for(const [group,...lines] of u.changes){
   put(box,'h3',group);const list=put(box,'ul');
   for(const line of lines)put(list,'li',line);
 }
 if(u.numbers){
   const table=put(box,'table'),row=(cells,tag='td')=>{const r=put(table,'tr');for(const c of cells)put(r,tag,c)};
   row(['','Bija','Ir'],'th');for(const r of u.numbers)row(r);
 }
 if(u.tip)put(box,'p','Pamēģini: '+u.tip);
}
/** Versijas pa dienām, jaunākā diena pirmā. Pašai pirmajai versijai datuma nav, tā paliek pie iepriekšējās dienas. */
export function byDay(all){
 const days=[];
 for(const u of all){
   if(!days.length||u.date&&u.date!==days.at(-1).date)days.push({date:u.date,list:[]});
   days.at(-1).list.push(u);
 }
 return days;
}
const MONTHS=['janvāris','februāris','marts','aprīlis','maijs','jūnijs','jūlijs','augusts','septembris','oktobris','novembris','decembris'];
const dayName=date=>{const [d,m]=date.split('.').map(Number);return d+'. '+MONTHS[m-1]};
const count=(n,one,many)=>n+' '+(n%10===1&&n%100!==11?one:many);
/** Saturu uzbūvē tikai atverot: versiju ir simtiem. */
function fold(parent,title,small,fill){
 const box=put(parent,'details'),head=put(box,'summary');
 put(head,'b',title);put(head,'small',small);
 head.onclick=()=>{if(box.childElementCount===1)fill(box)};
 return box;
}
const versions=(box,list)=>{for(const u of list)fold(box,u.title,'v'+u.version,b=>notes(b,u))};
export function showNews(){
 const list=$('updateList');
 if(!list.childElementCount){
   $('updateVersion').textContent='v'+latest.version;
   $('updateDate').textContent=latest.date;
   const [today,...before]=byDay(updates);
   // Augšā, jo vienā dienā mēdz būt vairāk nekā simts versiju.
   if(before.length)fold(list,'Iepriekšējās dienas',count(before.length,'diena','dienas'),box=>{
     for(const day of before)fold(box,dayName(day.date),count(day.list.length,'versija','versijas'),b=>versions(b,day.list)).className='day';
   }).className='days';
   put(list,'h2',latest.title);
   notes(list,latest);
   if(today.list.length>1){
     put(list,'h2','Vēl šajā dienā').className='history';
     versions(list,today.list.slice(1));
   }
 }
 list.scrollTop=0;
 $('updateGo').focus({preventScroll:true});
}

// Serveris marķē spēles lapu pēc tās satura. HEAD nepārsūta pašu spēli.
// Vienai lapai var būt atšķirīgas atzīmes atkarībā no saspiešanas veida.
async function pageTag(){
 try{
   const response=await fetch(location.pathname,{method:'HEAD',cache:'no-store'});
   if(response.ok)return response.headers.get('ETag')?.replace(/^W\//,'').replace(/-(br|gzip)"$/,'"');
 }catch{} // Bez tīkla braucienu var turpināt.
}
// Jauno kodu lejupielādē jau brauciena laikā. Pēc pārlādes atliek tikai palaist.
async function fetchAhead(){
 try{
   const code=codeOf(await (await fetch(location.pathname)).text());
   if(code)await (await fetch(code,{priority:'low'})).arrayBuffer();
 }catch{} // Tad to lejupielādē pēc pārlādes.
}
// Pārlūks, atjaunojot vecu cilni, mēdz paņemt lapu no savas krātuves. Tad tā ir veca jau no paša sākuma.
const codeOf=text=>text.match(/loadGame\("(\/d\/[\w.-]+)"/)?.[1];
async function openedOld(){
 const own=codeOf([...document.scripts||[]].map(s=>s.textContent.slice(0,200)).join('\n'));
 if(!own)return false;
 try{
   const response=await fetch(location.pathname,{cache:'no-cache'}),now=response.ok&&codeOf(await response.text());
   return !!now&&now!==own;
 }catch{return false}
}
export function watchRelease(announce){
 if(!/^https?:$/.test(location.protocol))return;
 let original;
 async function check(){
   if(!original||!document.hidden){
     const tag=await pageTag();
     if(tag){
       const first=!original;original??=tag;
       if(original!==tag||first&&await openedOld()){announce();return fetchAhead()}
     }
   }
   setTimeout(check,60000);
 }
 return check();
}
