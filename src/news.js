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
export function showNews(){
 const list=$('updateList');
 if(!list.childElementCount){
   $('updateVersion').textContent='v'+latest.version;
   $('updateDate').textContent=latest.date;
   put(list,'h2',latest.title);
   notes(list,latest);
   put(list,'h2','Iepriekšējās versijas').className='history';
   for(const u of updates.slice(1)){
     const box=put(list,'details'),head=put(box,'summary');
     put(head,'b',u.title);put(head,'small','v'+u.version+(u.date?' · '+u.date:''));
     notes(box,u);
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
   const page=await (await fetch(location.pathname)).text(),shell=page.length<3e6;
   if(shell)for(const [name] of page.matchAll(/(?<=data-id=")[\w-]+(?=" )|(?<=loadGame\("\/d\/)[\w.-]+/g))await (await fetch('/d/'+name)).arrayBuffer();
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
