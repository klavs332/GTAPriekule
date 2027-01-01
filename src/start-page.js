// The first page: the player types his name and sets things up while the game is fetched and prepared behind it. Only the
// click on "Spēlēt" goes on to the loading screen, where the town is built. This file comes with the page itself, before
// the game, so nothing here may import the town, the cars or three.js. The settings are those of the game, under the same keys.
import {breath,sleep} from './breath.js';
import {hiddenTime} from './load-time.js';
import {askedLog,logs} from './perf-link.js';
import {LEVEL,saves,SLOTS} from './saves.js';
import {account} from './account.js';
import {seasonOf,seasonLink,rememberRain} from './season-link.js';
import {touch,graphicsChoice,phoneChoice,lastGraphics,graphicsKinds,graphicsNames,graphicsSays,cardHelp,simplerOffer} from './graphics-choice.js';
import {graphicsParts,partSteps,partChoice,setPart} from './graphics-parts.js';
import {levels} from './difficulty.js';
import {handOf,handChoice,ways} from './touch-steer.js';
import {xbox,guestName} from './xbox.js';
import {gamepad,labels} from './gamepad.js';
import {padMenu} from './pad-menu.js';
import {padActions,padFree,padShare} from './pad-binds.js';
import {keyBinds} from './key-binds.js';
import {trackLeaders,boardsPanel,knownCourses} from './track-leaders.js';
import {installed,pcGear} from './install.js';
import {bujHTML,bujPictures} from './buj.js';
import {discord} from './discord.js';
import {fillWho,whoBox,whoDrives} from './who-drives.js';
const SKIP='priekule.uzreiz',TAB='priekule.lapa',QUIET=700,EVERY=10000,LIGHT=.8; // LIGHT: of the bar, when the town begins
const $=id=>document.getElementById(id),online=/^https?:$/.test(globalThis.location?.protocol);
const esc=text=>String(text??'').replace(/[&<>"]/g,c=>'&#'+c.charCodeAt(0)+';');
const session={get(key){try{const v=sessionStorage.getItem(key);sessionStorage.removeItem(key);return v}catch{return null}},set(key,v){try{sessionStorage.setItem(key,v)}catch{}}};
const clock=t=>{const cs=Math.round(t*100);return Math.floor(cs/6000)+':'+String(Math.floor(cs/100)%60).padStart(2,'0')+','+String(cs%100).padStart(2,'0')};
/** The game loads itself anew: for the season, a saved game or a new version. Then nobody has to click once more. */
export const skipStart=()=>session.set(SKIP,'1');
/** A link to a place, a scene or a room goes straight there, and so does a loading of the game's own. */
export const straight=(hash,search,skip)=>!!skip||hash.length>1||new URLSearchParams(search).has('istaba');
/** What a saved game holds, in one line. The career itself (career.js) is not here yet. */
export function summary(saved,car,names){
 let s=null;try{s=JSON.parse(saved)}catch{}
 if(!s||!Object.keys(s).length||s.story===0)return {title:'Jauna spēle',text:'Sākas ar ievadfilmu',begun:!!s&&Object.keys(s).length>0};
 const money=Number.isFinite(s.money)?Math.round(s.money).toLocaleString('lv')+' €':'',n=Number.isInteger(s.beaten)?s.beaten:0;
 return {title:names[car||'golf3']||'VW Golf 3',text:[money,n===1?'uzvarēts 1 boss':'uzvarēti '+n+' bosi'].filter(Boolean).join(' · '),begun:true};
}

/** `facts`: {news, cars, courses} from tools/start-facts.mjs and {buj} from tools/buj.mjs. Null when the game starts at once. */
export function startPage(facts){
 const root=$('front');
 if(straight(location.hash,location.search,session.get(SKIP))||!root)return null;
 // Share one install offer between the two Spēle tabs.
 const help=$('installHelp'),settings=help.parentElement;
 let storage=null;try{storage=localStorage}catch{}
 let store=saves(storage),tab=session.get(TAB)||'play',draft=store.read('name')||(xbox?guestName():''),lobby=false,gone=false,running=false,built=false,part=0,armed=0;
 const read=key=>store.read(key),save=(key,value)=>store.save(key,value);
 const log=askedLog(location.href);if(log&&!(log==='ja'&&logs(read('zurnals'))))save('zurnals',log);
 const newHands=touch&&!read('sturesana'); // he has not chosen how to steer, so it is asked on the first tab
 const isName=name=>/[\p{L}\p{N}]/u.test(name);
 const reload=()=>{session.set(TAB,tab);location.reload()};
 // The game takes the account over once it runs, see game.js.
 let note='',working=false,sure=false,on={close:()=>store.close(),flush(){},reload,changed:()=>{if(tab==='konts'||tab==='play')draw();head()},say(text){note=text}};
 const konts=account({storage,close:()=>on.close(),flush:()=>on.flush(),reload:()=>on.reload(),changed:()=>on.changed(),say:text=>on.say(text)});
 /** The season, the graphics and the saved game are fixed once the code of the game has run. By then it is all in the browser's cache. */
 function renew(url=location.href){
  if(!running){history.replaceState(null,'',url);return draw()}
  session.set(TAB,tab);if(new URL(url,location.href).href===location.href)location.reload();else location.replace(url);
 }

 // --- The parts of the page ---
 const button=(text,data='',kind='edge')=>`<button type="button" class="${kind}" ${data}>${text}</button>`;
 const pick=(name,list,now)=>`<div class="picks" role="group">${list.map(([value,text])=>`<button type="button" data-set="${name}" data-value="${value}" aria-pressed="${value===now}">${text}</button>`).join('')}</div>`;
 const block=(title,body)=>`<div><b>${title}</b>${body}</div>`,row=(title,small,end='')=>`<div class="row"><span><b>${title}</b><small>${small}</small></span>${end}</div>`;
 const slider=(name,title,value)=>`<div><label for="start-${name}">${title} <output>${value} %</output></label><input id="start-${name}" data-slide="${name}" type="range" min="0" max="100" step="5" value="${value}"></div>`;
 const number=(key,other)=>{const n=Number.parseFloat(read(key));return n>=0&&n<=100?n:other};
 let partsBuilt=JSON.stringify(partChoice.value);
 let partsOpen=false; // the list of single things stays open while the page is drawn again
 const partsHTML=()=>{const own=partChoice.value,count=Object.keys(own).length;return chosen.value==='vienkarsa'?'':`<details id="startParts" ${partsOpen?'open':''}><summary>Pielāgot sīkāk<small>${count?'Mainīts: '+count:'Koki, ēnas, tekstūras un citi'}</small></summary>${
  Object.entries(graphicsParts).map(([name,p])=>{const steps=partSteps(name);return steps.length>1?block(p.name,`<small>${p.say}</small>`+pick('dala-'+name,steps.map(s=>[s,p.steps[s]||'Kā līmenī']),own[name]||'')):''}).join('')}${count?button('Viss kā līmenī','data-do="level"'):''}</details>`};
 const season=()=>{const s=seasonOf(location.search);return s.winter?'ziema':s.december?'decembris':s.rainy?'lietus':'vasara'};
 const slot=(i=store.active)=>summary(store.career(i),store.car(i),facts.cars);
 const chosen=touch?phoneChoice:graphicsChoice;
 let drivers,rooms=null;
 const roomsHTML=()=>!online?'<p>Istabas ir, kad spēle atvērta no servera, nevis no faila datorā.</p>':!rooms?'<p>Meklē istabas…</p>':!rooms.length?'<p>Tagad neviena nav. Izveido savu, un citi to redzēs šeit.</p>'
  :rooms.map(r=>row(esc(r.title||'Istaba '+r.code),r.players+'/'+r.most+' · '+(r.snow?'ziema':'vasara')+' · saimnieks '+esc(r.host),button(r.players>=r.most?'Pilna':'Iebraukt',`data-room="${esc(r.code)}" ${r.players>=r.most?'disabled':''}`))).join('');
 /** The same boards as in the pause, with elements of their own: `start-timesRows` and so on. */
 const leaders=trackLeaders({read,save,badge:()=>konts.badge()});
 const boardHTML=()=>`<div id="startBoard"><div id="start-timesKinds" role="group" aria-label="Sacīkšu veids"></div><select id="start-timesCourse" aria-label="Trase"></select><div id="start-timesSeasons" class="pick" role="group" aria-label="Gadalaiks"></div>
  <div id="start-timesHead" class="timesHead" role="group" aria-label="Kārtot pēc" hidden></div><ol id="start-timesRows" class="times"></ol><p id="start-timesSay" role="status"></p><div id="start-timesActions" hidden></div></div>`;
 function board(){
  let beaten=0;try{beaten=JSON.parse(store.career(store.active)).beaten||0}catch{}
  boardsPanel({$:id=>$('start-'+id),leaders,courses:()=>knownCourses(facts.courses,beaten,read),winter:season()==='ziema',carName:id=>facts.cars[id],write:(c,n)=>c.points?n.toLocaleString('lv')+' p.':clock(n)}).open();
 }
 const signed=()=>!!konts.email&&!konts.expired;
 function accountHTML(){
  if(!konts.available)return '<p>Konts strādā, kad spēle atvērta no servera, nevis no faila datorā.</p>';
  if(konts.conflict)return `<p>Šajā kontā ir spēlēts arī citā ierīcē. Ar kuru progresu turpināt? Otrs pazudīs.</p>${[['Šajā ierīcē',konts.here(),'mine'],['Kontā',konts.conflict.data,'other']].map(([title,data,which])=>{
   const n=['2','3'].includes(data.vieta)?'s'+data.vieta+'.':'',s=summary(data[n+'karjera'],data[n+'car'],facts.cars);return `<div class="box">${row(title,esc(s.title+' · '+s.text),button('Turpināt ar šo',`data-do="${which}"`))}</div>`}).join('')}`;
  if(signed())return `<p>${esc(konts.email)}${konts.savedAt?' · saglabāts '+new Date(konts.savedAt).toLocaleTimeString('lv',{hour:'2-digit',minute:'2-digit'}):''}</p><div class="two">${button('Saglabāt tagad','data-do="push"')}${button(sure?'Iziet un zaudēt nesaglabāto':'Iziet no konta','data-do="leave"')}</div>`;
  return `<p>${konts.expired?'Ieraksti paroli vēlreiz. Līdz tam progress glabājas tikai šajā pārlūkā.':'Ar kontu progresu var turpināt citā datorā vai telefonā. Jauns konts sāk ar tavu tagadējo progresu.'}</p>
   <form id="startAccount"><label>E-pasts<input name="email" type="email" required maxlength="254" autocomplete="username" value="${esc(konts.email)}" ${konts.expired?'readonly':''}></label><label>Parole, vismaz 8 zīmes<input name="password" type="password" required maxlength="200" autocomplete="current-password"></label>
   <div class="two"><button class="gold">Ieiet</button>${konts.expired?button('Iziet no konta','data-do="leave"'):button('Izveidot kontu','data-do="anew"')}</div></form>`;
 }
 const pad=gamepad(),pc=!xbox&&!touch,guest=pc?guestName():'';
 const padTitle=()=>/xbox|xinput|045e/i.test(pad.id)?'Xbox pults':'Spēļu pults';
 const padKeys=()=>{
  const names=labels(pad.id),keys=keyBinds({saved:read('pultspogas'),list:padActions,ok:padFree,share:padShare,name:n=>names[n]});
  return [['Stūre','Kreisā svira'],...padActions.filter(a=>keys.keys(a.id).some(Boolean)).map(a=>[a.name,keys.label(a.id)]),['Pauze',names.menu]].map(([name,value])=>`<span>${name}</span><b><kbd>${esc(value)}</kbd></b>`).join('');
 };
 function xboxPanel(){
  return `<div id="startXbox" class="box"><h2><svg viewBox="0 0 32 24" aria-hidden="true"><path d="M11 4H8Q4 4 3 10L1.5 18Q1 24 6 21L11 16H21L26 21Q31 24 30.5 18L29 10Q28 4 24 4H11ZM7 10H13M10 7V13M21 11h.5M24 8h.5"/></svg>Xbox <small id="startPad" role="status"></small></h2>
   <p id="startCursor">Ja svira kustina kursoru, turi nospiestu <b>Menu ☰</b> un ieslēdz spēles vadību (<b>Use game controls</b>).</p>
   <div><kbd>A</kbd> Izvēlēties <kbd>B</kbd> Atpakaļ <kbd>LB</kbd><kbd>RB</kbd> Sadaļas</div>
   ${online&&!installed()?`<div id="startApp"><button type="button" class="edge" data-do="install" hidden>Instalēt spēli</button><p>Ātrai piekļuvei Edge adreses joslā nospied <b>☆</b> un pievieno spēli izlasei.</p></div>`:''}</div>`;
 }
 function padStatus(){
  if(pc){
   const names=labels(pad.id),hint=$('pcPad'),keys=$('pcPadKeys');
   if(hint){
    hint.hidden=!pad.id;
    const status=pad.id?padTitle()+' pievienota':'';
    if(hint.textContent!==status)hint.textContent=status;
    if(pad.active&&!draft.trim())$('startSay').textContent='';
    $('startName').placeholder=pad.active?guest:'Tavs vārds';
    $('startGo').querySelector('kbd').textContent=pad.active?names.a:'Enter';
   }
   if(keys){
    keys.hidden=!pad.id;
    keys.innerHTML=pad.id?`<b>${padTitle()}</b><div class="keys">${padKeys()}</div><p>Pogas maina spēlē. Nospied ${names.menu} un izvēlies “Opcijas” → “Vadība” → “Spēļu pults”.</p>`:'';
   }
   return;
  }
  if(!$('startPad'))return;
  $('startPad').textContent=pad.id?'Pults pievienota':'Nospied pogu uz pults';
  $('startCursor').hidden=!!pad.id;
 }
 function appStatus(){
  const app=$('startApp');if(!app)return;
  app.hidden=added;app.firstElementChild.hidden=!window.installOffer;app.lastElementChild.hidden=!!window.installOffer;
 }
 let added=false;
 const keyList=()=>{const binds=keyBinds({saved:read('taustini')});return ['gas','brake','left','right','hand','camera','map','career','garage','reset'].map(id=>{const a=binds.keys(id).filter(Boolean).map(binds.name);return `<span>${KEYS[id]}</span><b>${a.map(k=>`<kbd>${esc(k)}</kbd>`).join(' ')||'nav'}</b>`}).join('')};
 const KEYS={gas:'Gāze',brake:'Bremzes un atpakaļgaita',left:'Stūre pa kreisi',right:'Stūre pa labi',hand:'Rokasbremze',camera:'Kamera',map:'Karte',career:'Karjera un sacīkstes',garage:'Garāžas un gadalaiks',reset:'Atpakaļ uz ceļa'};
 const steering=()=>block('Stūrēšana',pick('sturesana',ways.map(w=>[w.id,w.name]),read('sturesana')||'')+`<p>${esc(ways.find(w=>w.id===read('sturesana'))?.how||'Izvēlies, kā gribi stūrēt. Vēlāk to var mainīt.')}</p>`)+hand();
 const hand=()=>{const {title,list}=handChoice(read('sturesana'));return block(title,pick('roka',list,handOf(read('roka'))))};
 const fullAtStart=()=>xbox&&document.fullscreenEnabled&&!document.fullscreenElement;
 const playLabel=()=>fullAtStart()?'Spēlēt pilnekrānā':slot().begun?'Turpināt':'Sākt spēli';
 const icon=id=>`<svg aria-hidden="true"><use href="#${id}-icon"/></svg>`;
 const weather=[['vasara','Vasara'],['lietus','Lietus'],['decembris','Decembris'],['ziema','Ziema']];
 let bare=false; // the browser draws without the graphics card, as the game has found out
 const cardPanel=()=>{const {title,text,address}=cardHelp();return `<div id="startNoCard" class="box" role="status"><h2>${title}</h2><p>${text}</p><div class="row"><code>${address}</code>${button('Kopēt adresi','data-do="address"','edge')}</div></div>`};
 const simplerPanel=()=>`<div id="startSimple" class="box" role="status"><h2>Telefons netiek līdzi</h2><p>Grafika “Vienkārša” ies gludāk: bez krūmiem un pagalmiem, tuvāka migla.</p><div class="two">${button('Ieslēgt “Vienkāršo”','data-do="simpler"','gold')}${button('Palikt pie “Ātrās”','data-do="stay"')}</div></div>`;
 function home(){
  const s=slot(),now=season(),heavy=touch&&simplerOffer.open; // a small phone has room for only one box
  return `<div id="startPlay">
   <header>
    <form id="startForm"><label><input id="startName" aria-label="Tavs vārds" maxlength="16" autocomplete="nickname" enterkeyhint="go" value="${esc(draft)}" placeholder="Tavs vārds">${icon('edit')}</label>
     <small id="startSay" role="status"></small></form>
    ${pc?'<span id="pcPad" role="status" hidden></span>':''}
    <div class="profileLinks">
     <button data-tab="konts" id="startWho">${icon('person')}Konts</button>
     <button data-tab="saves">${icon('save')}Saglabātās spēles</button>
     ${discord()}
    </div>
   </header>
   <div class="startPrep"><div id="startHow" role="status"><span></span><span></span></div><div id="startBar"><i></i></div></div>
   ${bare?cardPanel():''}
   ${heavy?simplerPanel():''}
   ${xbox?xboxPanel():''}
   ${newHands?`<div class="box steering">${steering()}</div>`:''}
   ${online&&!newHands&&!heavy?whoBox('startWhoDrives',`<button type="button" data-tab="kopa">${icon('people')}Spēlēt kopā</button>`):''}
   <div class="driveInfo">
    <button id="startSlot" data-tab="${konts.conflict?'konts':'saves'}"><span><i>${store.active}. spēle</i>${esc(s.title)} <b>›</b></span><small>${konts.conflict?'Izvēlies progresu':esc(s.text)}</small></button>
    <div class="weather" role="group" aria-label="Laiks">${weather.map(([v,title])=>`<button data-set="laiks" data-value="${v}" aria-pressed="${v===now}">${icon(v)}${title}</button>`).join('')}</div>
   </div>
   <nav aria-label="Galvenā izvēlne">
    <button id="startGo" type="submit" form="startForm">${icon('play')}<span>${playLabel()}</span><i></i><kbd>${xbox?'A':'Enter'}</kbd></button>
    <button data-tab="vel">${icon('settings')}Opcijas</button>
    <button data-tab="lideri">${icon('cup')}Līderi</button>
    <button data-tab="jaun">${icon('news')}Kas jauns</button>
    <button data-tab="buj">${icon('help')}BUJ</button>
   </nav>
  </div>`;
 }
 const sections={
  play:['Sākums',home],
  saves:['Saglabātās spēles',()=>`<p>Katrā ir sava karjera, auto, rekordi un pretinieku grūtība. Pārējie iestatījumi ir kopīgi.</p>${Array.from({length:SLOTS},(_,n)=>{
   const i=n+1,empty=store.career(i)===null,mine=i===store.active,s=slot(i);
   return `<div class="box${mine?' mine':''}">${row(i+'. spēle'+(mine?' · šī':''),empty?'Tukša':esc(s.title+' · '+s.text),`<span class="two">${mine||empty?'':button('Izvēlēties',`data-slot="${i}"`,'gold')}${mine&&!s.begun?'':button(empty?'Jauna spēle':armed===i?'Tiešām dzēst progresu?':'Sākt no jauna',`data-fresh="${i}"`,armed===i?'edge sure':'edge')}</span>`)}</div>`}).join('')}`],
  kopa:['Spēlēt kopā',()=>`<div id="startRooms">${roomsHTML()}</div>${online?`<form id="startJoin"><label>Istabas kods<input id="startCode" maxlength="8" autocomplete="off" autocapitalize="characters"></label><button class="edge">Pievienoties ar kodu</button></form><div>${button('Izveidot savu istabu','data-do="room"')}<p>Istabas nosaukumu izvēlēsies, kad pilsēta būs gatava.</p></div>`:''}`],
  lideri:['Trašu līderi',()=>'<p>Top 10 starp visiem spēlētājiem</p>'+boardHTML()],
  graf:['Grafika',()=>{const now=chosen.value,drawn=lastGraphics.value;return `${bare?cardPanel():''}${block('Līmenis',pick('grafika',graphicsKinds(drawn).map(k=>[k,graphicsNames[k]||'Auto']),now)+`<p>${esc(graphicsSays[now]||'')}${!now&&graphicsNames[drawn]?' Tagad: '+graphicsNames[drawn]+'.':''}</p>`)}
   ${partsHTML()}
   ${slider('motionBlur','Kustības izplūdums',number('motionBlur',100))}${touch?'':block('Kadri sekundē',pick('kadri',[['parasti','Parasti'],['140','Līdz 140'],['30','Līdz 30']],read('kadri')||'parasti'))}${block('FPS un grafikas līmenis blakus pulkstenim',pick('fps',[['nē','Nerāda'],['ja','Rāda'],['viss','Ar grafiku']],read('fps')||'nē'))}${logs(read('zurnals'))?block('Veiktspējas žurnāls',pick('zurnals',[['ja','Sākšu spēlē'],['sāk','Sākt līdz ar braukšanu']],read('zurnals'))+'<p>Beidz un saglabā spēlē: Iestatījumi, Grafika.</p>'):''}`}],
  vad:['Vadība',()=>`${touch?steering():xbox?'':pcGear}${block('Pārnesumkārba',pick('karba',[['automats','Automātiskā'],['manuala','Manuālā']],read('karba')||'automats')+'<p>Manuālajā pārnesumus slēdz pats.</p>')}
   ${xbox?`<div><b>Xbox pults</b><div class="keys">${padKeys()}</div><p>Pogas maina spēlē. Nospied Menu, tad izvēlies “Iestatījumi” un “Vadība”.</p></div>`:touch?'':`<div id="pcPadKeys" hidden></div><div><b>Taustiņi</b><div class="keys">${keyList()}</div><p>Taustiņus un pults pogas vari mainīt tajā pašā vadības izvēlnē.</p></div>`}`],
  skana:['Skaņa',()=>slider('skalums','Skaņas skaļums',read('mute')==='yes'?0:number('skalums',100)||100)+slider('muzika','Mūzikas skaļums',number('muzika',60))+'<p>Motoru, riepu un balsu skaļumu atsevišķi maina spēlē, iestatījumos pie “Skaņa”.</p>'],
  spele:['Spēle',()=>{const now=store.level;return `${block('Pretinieku grūtība',pick(LEVEL,Object.entries(levels).map(([id,l])=>[id,l.name]),now)+`<p>${esc(levels[now].say)}.</p>`)}
   ${block('Subtitri ainās',pick('subtitri',[['ja','Rāda'],['ne','Nerāda']],read('subtitri')==='ne'?'ne':'ja'))}${online?block('Citi spēlētāji pilsētā',pick('viens',[['ne','Redzami'],['ja','Braukt vienam']],read('viens')==='ja'?'ja':'ne')):''}`}],
  konts:['Konts',()=>accountHTML()+`<p id="startAccountSay" role="status">${esc(note)}</p>`],
  jaun:['Kas jauns',()=>`<div class="news">${facts.news.map(u=>`<div><h3>${esc(u.title)}</h3><small>Versija ${esc(u.version)} · ${esc(u.date)}</small>${u.changes.map(([group,...lines])=>`<h4>${esc(group)}</h4><ul>${lines.map(l=>`<li>${esc(l)}</li>`).join('')}</ul>`).join('')}</div>`).join('')}</div><p>Vecākas versijas ir spēlē, pauzes izvēlnē pie “Kas jauns”.</p>`],
  buj:['BUJ',()=>'<p>Biežāk uzdotie jautājumi. Pieskaries jautājumam, lai redzētu atbildi.</p>'+bujHTML(facts.buj)],
  vel:['Opcijas',()=>`<div class="tiles">${options.map(k=>button(sections[k][0],`data-tab="${k}"`)).join('')}${document.fullscreenEnabled&&!touch?button(document.fullscreenElement?'Iziet no pilnekrāna':'Pilnekrāns','data-do="full"'):''}</div>`]
 };
 const options=['graf','vad','skana','spele',...(online?['kopa']:[])];
 if(!Object.hasOwn(sections,tab))tab='play';
 const side=Object.keys(sections);
 $('startFrame').innerHTML=`<div id="startTabs" role="tablist" aria-label="Sadaļas">${side.map(k=>`<button type="button" role="tab" data-tab="${k}">${sections[k][0]}</button>`).join('')}</div><section id="startBody" role="tabpanel"></section>`;
 function fullLabel(){
  if(gone)return;
  const toggle=root.querySelector('[data-do="full"]');
  if(toggle)toggle.textContent=document.fullscreenElement?'Iziet no pilnekrāna':'Pilnekrāns';
  if($('startGo'))$('startGo').querySelector('span').textContent=playLabel();
 }
 document.addEventListener('fullscreenchange',fullLabel);
 function head(){
  const who=$('startWho');
  if(who)who.title=signed()?konts.email.split('@')[0].slice(0,18):konts.expired?'Jāieiet kontā':'Viesis';
 }
 function paint(){
  const done=part>=1,n=Math.floor(part*100)+' %',what=done?'Gatavs braukšanai':part<.75?'Lejupielādē spēli':'Sagatavo spēli',how=$('startHow');
  if(how){how.children[0].textContent=what;how.children[1].textContent=done?'':n;$('startBar').firstChild.style.transform='scaleX('+part.toFixed(3)+')'}
  if(how)how.parentElement.classList.toggle('ready',done);
 }
 function draw(){
  if(gone)return;
  const now=document.activeElement,name=now?.dataset?.set,value=now?.dataset?.value;
  const back=options.includes(tab)?button('‹ Opcijas','data-tab="vel"'):'';
  const heading=tab==='play'?'':`<div class="startTitle">${button('‹ Sākums','data-tab="play"','edge back')}${back}<h2>${sections[tab][0]}</h2></div>`;
  $('startBody').innerHTML=heading+sections[tab][1]();$('startBody').dataset.tab=tab;if(tab==='lideri')board();
  head();
  if(tab==='spele')$('startBody').append(help);
  for(const b of $('startTabs').children)b.setAttribute('aria-selected',String(b.dataset.tab===tab));
  if(name)root.querySelector(`[data-set="${name}"][data-value="${value}"]`)?.focus();
  for(const b of root.querySelectorAll('[data-do]'))b.disabled=working;
  root.dataset.screen=tab;
  if(!touch)padStatus();
  if(xbox)appStatus();
  others();paint();
 }
 const others=()=>fillWho($('startWhoDrives'),whoDrives(drivers?.n,drivers?.who),kind=>facts.cars[kind]);
 /** Whether the game behind this page was built with other single things than are set now. He sets several, so it loads anew only once: when he leaves the list. */
 const partsChanged=()=>running&&chosen.value!=='vienkarsa'&&JSON.stringify(partChoice.value)!==partsBuilt;
 function show(id){if(id!==tab&&partsChanged()){tab=id;return renew(ownGraphics())}tab=id;armed=0;sure=false;note='';draw();$('startScroll').scrollTop=0;if(id==='kopa'||id==='play')look()}

 // --- What the buttons do ---
 /** This page without a level in its address, which would decide instead of the player. */
 const ownGraphics=()=>{const url=new URL(location.href);for(const key of ['vienkarss','atrs','viegls','videjs','ultra','ultraplus','pilns'])url.searchParams.delete(key);return url.href};
 const set={
  laiks(v){if(v==='vasara'||v==='lietus')rememberRain(v==='lietus');renew(seasonLink(v==='ziema','',v==='decembris',v==='lietus'))},
  grafika(v){
   const same=v&&v===lastGraphics.value;chosen.value=v;const url=ownGraphics();
   if(same&&url===location.href&&!partsChanged())draw();else renew(url);
  }
 };
 const slides={
  skalums(v){if(v)save('skalums',String(v));save('mute',v?'no':'yes')},muzika:v=>save('muzika',String(v)),motionBlur:v=>save('motionBlur',String(v))
 };
 async function job(work){
  if(working)return;working=true;note='';for(const b of root.querySelectorAll('[data-do]'))b.disabled=true;
  try{await work()}finally{working=false;if(tab==='konts')draw();head()}
 }
 const enter=(form,anew)=>{
  if(!form.reportValidity())return;
  const email=form.email.value,password=form.password.value;
  if(anew&&password.length<8)return void($('startAccountSay').textContent='Parolei vajag vismaz 8 zīmes.');
  $('startAccountSay').textContent=anew?'Veido kontu…':'Pieslēdzas…';
  job(async()=>{note=await konts.enter(anew,email,password)||(anew?'Konts izveidots, progress saglabāts.':'')});
 };
 const actions={
  level(){partChoice.value={};draw()},
  full(){(document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen())?.catch(()=>{})},
  anew:()=>enter($('startAccount'),true),
  push:()=>job(async()=>{note=await konts.push()?'Viss ir saglabāts.':'Neizdevās saglabāt. Pamēģini vēlreiz.'}),
  leave:()=>job(async()=>{if(await konts.leave(sure))return;sure=true;note='Pēdējais progress kontā nav nonācis.'}),
  mine:()=>job(async()=>{if(!await konts.choose(true))note='Neizdevās. Pamēģini vēlreiz.'}),other:()=>job(async()=>{if(!await konts.choose(false))note='Neizdevās. Pamēģini vēlreiz.'}),
  room(){lobby=true;go()},
  simpler(){set.grafika('vienkarsa')},stay(){simplerOffer.refuse();draw()},
  async address(){
   const b=root.querySelector('[data-do=address]');
   try{await navigator.clipboard.writeText(cardHelp().address);b.textContent='Nokopēts'}
   catch{getSelection().selectAllChildren(b.previousElementSibling)} // then he copies it himself
  },
  async install(){
   const o=window.installOffer;if(!o)return;
   window.installOffer=null;
   try{await o.prompt();if((await o.userChoice).outcome==='accepted')added=true}catch{}
   if(xbox)appStatus();else draw();
  }
 };
 function fresh(i){
  if(store.career(i)!==null&&armed!==i){armed=i;return draw()}
  armed=0;const other=i!==store.active;
  // An empty career is a new one, see career.js.
  if(!store.restart(i,'{}')){note='Pārlūks neļauj saglabāt spēli.';return draw()}
  store=saves(storage);if(other||built)renew();else draw();
 }
 /** Into a room: the address of the page is its invitation. A room in another season needs the game anew. */
 function join(code,winter){
  code=code.toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,8);if(code.length<3)return $('startCode')?.focus();
  if(!named())return;
  const other=winter!==undefined&&winter!==(season()==='ziema'),url=new URL(other?seasonLink(winter):location.href,location.href);url.searchParams.set('istaba',code);
  if(other&&running){gone=true;return location.assign(url)}
  history.replaceState(null,'',url);go();
 }
 function named(){
  const name=draft.trim()||(pad.active?guest:'');
  if(isName(name)){save('name',name);return true}
  if(!online)return true; // alone nobody needs one
  if(tab!=='play')show('play');
  $('startSay').textContent='Ieraksti savu vārdu, ar burtiem vai cipariem.';$('startName').focus();return false;
 }
 let release,clickedAt=0,readyAt=0,unseen=0;const away=hiddenTime(),clicked=new Promise(done=>{release=done});
 function go(){
  if(gone||!named())return;
  gone=true;clickedAt=performance.now();skipStart(); // until the town is there: if the page has to load itself again, it goes on by itself
  // Only a click lets a page play sounds, and by the time the game is there it is long past.
  try{const Audio=window.AudioContext||window.webkitAudioContext;window.startAudio=new Audio({latencyHint:'interactive'});window.startAudio.resume().catch(()=>{})}catch{}
  // A real click can grant fullscreen now. An emulated gamepad click may be denied, so keep playing in the window.
  if(fullAtStart())document.documentElement.requestFullscreen({navigationUI:'hide'}).catch(()=>{});
  document.removeEventListener('fullscreenchange',fullLabel);
  help.open=false;settings.append(help);
  clearInterval(asks);clearInterval(pads);root.hidden=true;$('startFrame').replaceChildren();$('load').hidden=false;
  for(const i of root.querySelectorAll('img'))i.removeAttribute('src');
  setTimeout(release,40); // the loading screen is drawn first
 }
 let last=0,pressed=false;const busy=()=>{last=performance.now()};
 for(const type of ['keydown','input','wheel'])root.addEventListener(type,busy,{passive:true});
 $('startScroll').addEventListener('scroll',busy,{passive:true});
 root.addEventListener('pointerdown',()=>{pressed=true;busy()});for(const type of ['pointerup','pointercancel'])window.addEventListener(type,()=>{pressed=false;busy()});
 window.addEventListener('blur',()=>{pressed=false}); // let go outside the window
 /** Waits until the player is not doing anything, so that no work gets between his fingers and the page. */
 async function quiet(){
  if(document.hidden)return breath(); // nobody is there to be disturbed
  while(!gone&&!document.hidden){
   const left=pressed&&performance.now()-last<5000?200:last+QUIET-performance.now();
   if(!last||left<=0)break;
   await Promise.race([sleep(left),clicked]);
  }
  if(document.hidden)return breath();
  if(!gone)await Promise.race([clicked,new Promise(done=>window.requestIdleCallback?requestIdleCallback(done,{timeout:400}):setTimeout(done,17))]);
 }
 bujPictures(root,facts.buj);
 root.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b||b.disabled||gone)return;const d=b.dataset;
  if(d.tab)return show(d.tab);
  if(d.set?.startsWith('dala-')){setPart(d.set.slice(5),d.value);return draw()}
  if(d.set){if(set[d.set])set[d.set](d.value);else{save(d.set,d.value);draw()}return}
  if(d.slot){if(store.open(+d.slot)){store=saves(storage);renew()}return}
  if(d.fresh)return fresh(+d.fresh);
  if(d.room)return join(d.room,rooms?.find(r=>r.code===d.room)?.snow);
  actions[d.do]?.();
 });
 root.addEventListener('toggle',e=>{if(e.target.id==='startParts')partsOpen=e.target.open},true);
 root.addEventListener('input',e=>{
  const {target}=e,name=target.dataset.slide;
  if(target.id==='startName'){draft=target.value;$('startSay').textContent=''}
  if(name){target.parentElement.querySelector('output').textContent=target.value+' %';slides[name](target.valueAsNumber)}
 });
 root.addEventListener('change',e=>{if(e.target.id==='startName'&&isName(draft.trim()))save('name',draft.trim())});
 root.addEventListener('submit',e=>{
  e.preventDefault();const {id}=e.target;
  if(id==='startForm')go();else if(id==='startJoin')join($('startCode').value);else enter(e.target,false);
 });
 window.addEventListener('keydown',e=>{
  if(gone||e.repeat)return;
  if(e.key==='Escape'&&tab!=='play')show(options.includes(tab)?'vel':'play');
  if(e.key==='Enter'&&e.target===document.body&&tab==='play')go();
 });
 // Use the same directions, button presses and sliders as the pause menu.
 const menus=padMenu({
  close(){if(tab!=='play')show('play');else menus.at($('startGo'))},
  tab(step){show(side[(side.indexOf(tab)+step+side.length)%side.length])}
 });
 const rest=()=>{const active=pad.active;pad.rest();menus.hide();if(pc&&active&&tab==='play')padStatus()};
 root.addEventListener('pointerdown',rest);
 root.addEventListener('keydown',rest);
 let awake=false,seen=false;
 window.addEventListener('blur',()=>{awake=false;pad.sleep();pad.rest();menus.hide();if(pc)padStatus()});
 const pads=setInterval(()=>{
  if(document.hidden||!document.hasFocus())return;
  const previous=pad.id,active=pad.active;
  const {pressed,lost}=pad.poll(awake&&!seen);awake=true;
  if(pad.id)seen=true;
  if(!touch&&(previous!==pad.id||pc&&active!==pad.active))padStatus();
  if(lost)menus.hide();
  if(!pad.active)return;
  if(pressed.size||pad.way||pad.scroll)busy();
  if(pad.way&&root.contains(document.activeElement))document.activeElement.blur();
  menus.step(performance.now(),'front',pad,pressed);
 },32);
 if(xbox){
  window.addEventListener('beforeinstallprompt',appStatus);
  window.addEventListener('appinstalled',()=>{added=true;appStatus()});
 }

 // --- What the server knows ---
 async function ask(path){try{const r=await fetch(path,{cache:'no-store',signal:globalThis.AbortSignal?.timeout?.(5000)});return r.ok?await r.json():undefined}catch{}}
 async function look(){
  if(!online||gone||document.hidden)return;
  if(tab==='play'&&$('startWhoDrives')){drivers=await ask('/api/brauc');if(!gone)others();return}
  if(tab!=='kopa')return;
  const list=await ask('/api/istabas');if(gone)return;
  const text=JSON.stringify(rooms);rooms=list?.rooms??null;
  if($('startRooms')&&!pressed&&(!rooms||JSON.stringify(rooms)!==text))$('startRooms').innerHTML=roomsHTML(); // a button that is being pressed stays where it is
 }
 const asks=setInterval(look,EVERY);
 let since=-Infinity;
 $('load').hidden=true;root.hidden=false;show(tab);
 if(!touch&&!xbox&&!draft&&tab==='play')$('startName').focus();
 return {
  konts,quiet,
  get lobby(){return lobby},
  /** How much of the download is here, 0..1. */
  progress(f){if(gone)return;part=Math.max(part,.75*Math.min(1,f));paint()},
  /** The game has found that the browser draws without the graphics card. */
  noCard(){if(gone||bare)return;bare=true;$('startPlay')?.querySelector('.startPrep').insertAdjacentHTML('afterend',cardPanel())},
  /** The code of the game is about to run: from now on a new season or other graphics need the page anew. */
  running(){running=true;partsBuilt=JSON.stringify(partChoice.value)},
  /** The game does its light work, step by step, whenever the player rests. Comes back after the click. */
  get open(){return !gone},
  /** When he clicked, on the clock of the page. */
  get clicked(){return clickedAt},
  /** When everything here was ready, or 0 if he did not wait for it. */
  get ready(){return readyAt},
  /** For how much of that the tab was not on the screen. */
  get unseen(){return unseen},
  /** Between two pieces of heavy work on this page: how far it is, 0..1, and time for the player. `wait`: only the graphics card is working. */
  async pace(f,wait=false){
   part=Math.max(part,Math.min(.999,LIGHT+(1-LIGHT)*f));
   // Several short batches fit into one idle turn. Do not spend a whole frame waiting after each.
   if(!wait&&performance.now()-since<8)return;
   if(!gone)paint();
   await (wait?sleep(100):quiet());
   since=performance.now();
  },
  /** `heavy`: the town and its shaders are made here as well, see run() in game.js. Then any other saved game needs the page anew. */
  async opened(steps,heavy=null){
   running=true;
   for(let i=0;i<steps.length&&!gone;i++){
    if(!i||performance.now()-since>12){await quiet();since=performance.now();if(gone)break}
    try{await steps[i]()}catch(e){console.warn(e)} // the town tries again and tells what is wrong
    part=Math.max(part,.75+((heavy?LIGHT:1)-.75)*(i+1)/steps.length);if(!gone)paint();
   }
   if(heavy&&!gone){built=true;await heavy()}
   if(!gone){part=1;readyAt=performance.now();unseen=away.time();paint();window.loadBackground?.()}
   await clicked;
  },
  handOver(hooks){on=hooks},
  /** The town is there. */
  done(){session.get(SKIP)}
 };
}
