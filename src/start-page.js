// The first page: the player types his name and sets things up while the game is fetched and prepared behind it. Only the
// click on "Spēlēt" goes on to the loading screen, where the town is built. This file comes with the page itself, before
// the game, so nothing here may import the town, the cars or three.js. The settings are those of the game, under the same keys.
import {breath,sleep} from './breath.js';
import {hiddenTime} from './load-time.js';
import {askedLog,logs} from './perf-link.js';
import {saves,SLOTS} from './saves.js';
import {account} from './account.js';
import {seasonOf,seasonLink,rememberRain} from './season-link.js';
import {touch,graphicsChoice,phoneChoice,lastGraphics,graphicsKinds,graphicsNames,graphicsSays} from './graphics-choice.js';
import {levels,NORMAL} from './difficulty.js';
import {ways} from './touch-steer.js';
import {xbox,guestName} from './xbox.js';
import {gamepad,labels} from './gamepad.js';
import {padMenu} from './pad-menu.js';
import {padActions,padFree,padShare} from './pad-binds.js';
import {keyBinds} from './key-binds.js';
import {gonka,trials} from './ligo.js';
import {installed,pcGear} from './install.js';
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

/** `facts`: {news, cars} from tools/start-facts.mjs. Null when the game starts at once. */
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
 const season=()=>{const s=seasonOf(location.search);return s.winter?'ziema':s.december?'decembris':s.rainy?'lietus':'vasara'};
 const slot=(i=store.active)=>summary(store.career(i),store.car(i),facts.cars);
 const chosen=touch?phoneChoice:graphicsChoice;
 const newest=facts.news.map((u,i)=>`<div><h3>${esc(u.title)}</h3>${i?'':`<p>${esc(u.changes[0]?.[1])}</p>`}</div>`);
 let crowd=null,rooms=null,table=null,track=trials[0].key,snow=season()==='ziema';
 const crowdHTML=()=>`<div class="box"><b>${crowd??'–'}</b><small>${crowd===1?'spēlētājs':'spēlētāji'}</small></div><button type="button" class="box" data-tab="kopa"><b>${rooms?rooms.length:'–'}</b><small>${rooms?.length===1?'atvērta istaba':'atvērtas istabas'}</small></button>`;
 const roomsHTML=()=>!online?'<p>Istabas ir, kad spēle atvērta no servera, nevis no faila datorā.</p>':!rooms?'<p>Meklē istabas…</p>':!rooms.length?'<p>Tagad neviena nav. Izveido savu, un citi to redzēs šeit.</p>'
  :rooms.map(r=>row(esc(r.title||'Istaba '+r.code),r.players+'/'+r.most+' · '+(r.snow?'ziema':'vasara')+' · saimnieks '+esc(r.host),button(r.players>=r.most?'Pilna':'Iebraukt',`data-room="${esc(r.code)}" ${r.players>=r.most?'disabled':''}`))).join('');
 function boardHTML(){
  if(!online)return '<p>Tabula ir redzama, kad spēle atvērta no servera, nevis no faila datorā.</p>';
  if(!table)return `<p>${table===null?'Ielādē…':'Serveris neatbild.'}</p>`;
  const key='ligo.'+track+(snow?'.ziema':''),board=table.boards[key],best=Number(read(key))||0;
  return (board?.top.length?`<ol>${board.top.map(([name,time,car],i)=>`<li><i>${i+1}.</i><span><b>${esc(name)}</b><small>${esc(facts.cars[car]||'')}</small></span><em>${clock(time)}</em></li>`).join('')}</ol>`:'<p>Te vēl neviena nav. Esi pirmais!</p>')+(best?`<p>Tavs rekords: <b>${clock(best)}</b></p>`:'');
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
 const pad=gamepad();
 const xboxKeys=()=>{
  const names=labels(),keys=keyBinds({saved:read('pultspogas'),list:padActions,ok:padFree,share:padShare,name:n=>names[n]});
  return [['Stūre','Kreisā svira'],...padActions.filter(a=>keys.keys(a.id).some(Boolean)).map(a=>[a.name,keys.label(a.id)]),['Pauze','Menu']].map(([name,value])=>`<span>${name}</span><b><kbd>${esc(value)}</kbd></b>`).join('');
 };
 function xboxPanel(){
  return `<div id="startXbox" class="box"><h2><svg viewBox="0 0 32 24" aria-hidden="true"><path d="M11 4H8Q4 4 3 10L1.5 18Q1 24 6 21L11 16H21L26 21Q31 24 30.5 18L29 10Q28 4 24 4H11ZM7 10H13M10 7V13M21 11h.5M24 8h.5"/></svg>Xbox <small id="startPad" role="status"></small></h2>
   <p id="startCursor">Ja svira kustina kursoru, turi nospiestu <b>Menu ☰</b> un ieslēdz spēles vadību (<b>Use game controls</b>).</p>
   <div><kbd>A</kbd> Izvēlēties <kbd>B</kbd> Atpakaļ <kbd>LB</kbd><kbd>RB</kbd> Sadaļas</div>
   ${online&&!installed()?`<div id="startApp"><button type="button" class="edge" data-do="install" hidden>Instalēt spēli</button><p>Ātrai piekļuvei Edge adreses joslā nospied <b>☆</b> un pievieno spēli izlasei.</p></div>`:''}</div>`;
 }
 function padStatus(){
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
 const steering=()=>block('Stūrēšana',pick('sturesana',ways.map(w=>[w.id,w.name]),read('sturesana')||'')+`<p>${esc(ways.find(w=>w.id===read('sturesana'))?.how||'Izvēlies, kā gribi stūrēt. Vēlāk to var mainīt.')}</p>`);
 const fullAtStart=()=>xbox&&document.fullscreenEnabled&&!document.fullscreenElement;
 const playLabel=()=>fullAtStart()?'Spēlēt pilnekrānā':'Spēlēt';
 const sections={
  play:['Spēlēt',()=>{const s=slot(),several=Array.from({length:SLOTS},(_,i)=>store.career(i+1)).filter(c=>c!==null).length;return `<div id="startPlay"><div>
   <h2 id="startHow"><span></span><span></span></h2><div id="startBar"><i></i></div>
   <form id="startForm"><label>Tavs vārds<input id="startName" maxlength="16" autocomplete="nickname" enterkeyhint="go" value="${esc(draft)}" placeholder="Citi to redzēs virs tava auto"></label><small id="startSay" role="status"></small><button id="startGo" class="gold"><span>${playLabel()}</span><kbd>${xbox?'A':'Enter'}</kbd></button></form>
   ${block('Laiks',pick('laiks',[['vasara','Vasara'],['lietus','Lietus'],['decembris','Decembris'],['ziema','Ziema']],season()))}
   ${newHands?steering():''}
   <div class="box">${row(esc(s.title),(several>1||store.active>1?store.active+'. spēle · ':'')+esc(s.text),konts.conflict?button('Izvēlies progresu','data-tab="konts"'):s.begun?button('Mainīt','data-tab="saves"'):konts.available&&!signed()?button('Man ir konts','data-tab="konts"'):button('Mainīt','data-tab="saves"'))}</div></div>
   <div>${xbox?xboxPanel():''}${online?`<h2>Tagad spēlē</h2><div id="startCrowd">${crowdHTML()}</div>`:''}<h2>Kas jauns <small>${esc(facts.news[0].date)}</small></h2><div class="news">${(xbox?newest.slice(0,1):newest).join('')}</div>${button('Visi jaunumi','data-tab="jaun"')}</div></div>`}],
  saves:['Saglabātās spēles',()=>`<p>Katrā ir sava karjera, auto un rekordi. Iestatījumi ir kopīgi.</p>${Array.from({length:SLOTS},(_,n)=>{
   const i=n+1,empty=store.career(i)===null,mine=i===store.active,s=slot(i);
   return `<div class="box${mine?' mine':''}">${row(i+'. spēle'+(mine?' · šī':''),empty?'Tukša':esc(s.title+' · '+s.text),`<span class="two">${mine||empty?'':button('Izvēlēties',`data-slot="${i}"`,'gold')}${mine&&!s.begun?'':button(empty?'Jauna spēle':armed===i?'Tiešām dzēst progresu?':'Sākt no jauna',`data-fresh="${i}"`,armed===i?'edge sure':'edge')}</span>`)}</div>`}).join('')}`],
  kopa:['Spēlēt kopā',()=>`<div id="startRooms">${roomsHTML()}</div>${online?`<form id="startJoin"><label>Istabas kods<input id="startCode" maxlength="8" autocomplete="off" autocapitalize="characters"></label><button class="edge">Pievienoties ar kodu</button></form><div>${button('Izveidot savu istabu','data-do="room"')}<p>Istabas nosaukumu izvēlēsies, kad pilsēta būs gatava.</p></div>`:''}`],
  lideri:['Līderi',()=>`${pick('trase',[...trials,gonka].map(t=>[t.key,t.name]),track)}${pick('sezona',[['vasara','Vasara'],['ziema','Ziema']],snow?'ziema':'vasara')}<div id="startBoard">${boardHTML()}</div>`],
  graf:['Grafika',()=>{const now=chosen.value,drawn=lastGraphics.value;return `${block('Līmenis',pick('grafika',graphicsKinds(drawn).map(k=>[k,graphicsNames[k]||'Auto']),now)+`<p>${esc(graphicsSays[now]||'')}${!now&&graphicsNames[drawn]?' Tagad: '+graphicsNames[drawn]+'.':''}</p>`)}
   ${slider('motionBlur','Kustības izplūdums',number('motionBlur',100))}${touch?'':block('Kadri sekundē',pick('kadri',[['parasti','Parasti'],['140','Līdz 140'],['30','Līdz 30']],read('kadri')||'parasti'))}${block('FPS un grafikas līmenis blakus pulkstenim',pick('fps',[['nē','Nerāda'],['ja','Rāda'],['viss','Ar grafiku']],read('fps')||'nē'))}${logs(read('zurnals'))?block('Veiktspējas žurnāls',pick('zurnals',[['ja','Sākšu spēlē'],['sāk','Sākt līdz ar braukšanu']],read('zurnals'))+'<p>Beidz un saglabā spēlē: Iestatījumi, Grafika.</p>'):''}`}],
  vad:['Vadība',()=>`${touch?steering():xbox?'':pcGear}${block('Pārnesumkārba',pick('karba',[['automats','Automātiskā'],['manuala','Manuālā']],read('karba')||'automats')+'<p>Manuālajā pārnesumus slēdz pats.</p>')}
   ${xbox?`<div><b>Xbox pults</b><div class="keys">${xboxKeys()}</div><p>Pogas maina spēlē. Nospied Menu, tad izvēlies “Iestatījumi” un “Vadība”.</p></div>`:touch?'':`<div><b>Taustiņi</b><div class="keys">${keyList()}</div><p>Taustiņus un pults pogas vari mainīt tajā pašā vadības izvēlnē.</p></div>`}`],
  skana:['Skaņa',()=>slider('skalums','Skaņas skaļums',read('mute')==='yes'?0:number('skalums',100)||100)+slider('muzika','Mūzikas skaļums',number('muzika',60))+'<p>Motoru, riepu un balsu skaļumu atsevišķi maina spēlē, iestatījumos pie “Skaņa”.</p>'],
  spele:['Spēle',()=>{const now=Object.hasOwn(levels,read('grutiba'))?read('grutiba'):NORMAL;return `${block('Pretinieku grūtība',pick('grutiba',Object.entries(levels).map(([id,l])=>[id,l.name]),now)+`<p>${esc(levels[now].say)}.</p>`)}
   ${block('Subtitri ainās',pick('subtitri',[['ja','Rāda'],['ne','Nerāda']],read('subtitri')==='ne'?'ne':'ja'))}${online?block('Citi spēlētāji pilsētā',pick('viens',[['ne','Redzami'],['ja','Braukt vienam']],read('viens')==='ja'?'ja':'ne')):''}`}],
  konts:['Konts',()=>accountHTML()+`<p id="startAccountSay" role="status">${esc(note)}</p>`],
  jaun:['Kas jauns',()=>`<div class="news">${facts.news.map(u=>`<div><h3>${esc(u.title)}</h3><small>Versija ${esc(u.version)} · ${esc(u.date)}</small>${u.changes.map(([group,...lines])=>`<h4>${esc(group)}</h4><ul>${lines.map(l=>`<li>${esc(l)}</li>`).join('')}</ul>`).join('')}</div>`).join('')}</div><p>Vecākas versijas ir spēlē, pauzes izvēlnē pie “Kas jauns”.</p>`],
  vel:['Vēl',()=>`<div class="tiles">${MORE.map(k=>button(sections[k][0],`data-tab="${k}"`)).join('')}</div>`]
 };
 const MORE=['saves','graf','vad','skana','spele','konts','jaun'];
 const ICONS={play:'M8 5l11 7-11 7z',kopa:'M8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zm8 0a3 3 0 1 0 0-6M2 19c0-4 2-5 6-5s6 1 6 5m2-5c4 0 6 1 6 5',lideri:'M7 4h10v5a5 5 0 0 1-10 0zM7 6H3c0 4 2 5 4 5m10-5h4c0 4-2 5-4 5m-5 3v5m-4 1h8',vel:'M4 7h16M4 12h16M4 17h16'};
 if(!Object.hasOwn(sections,tab))tab='play';
 const side=Object.keys(sections).filter(k=>k!=='vel');
 $('startFrame').innerHTML=`<header><div><h1>NFS Priekule</h1><small>Brauc pa īstu Priekuli</small></div><div class="two">${button('Kas jauns','data-tab="jaun"','edge wide')}${document.fullscreenEnabled&&!touch?button('Pilnekrāns','data-do="full"'):''}${konts.available?button('','data-tab="konts" id="startWho"'):''}</div></header>
  <div id="startTabs" role="tablist" aria-label="Sadaļas">${side.map(k=>`<button type="button" role="tab" data-tab="${k}">${sections[k][0]}</button>`).join('')}</div><section id="startBody" role="tabpanel"></section>`;
 $('startDock').innerHTML='<h1>NFS<br>PRIEKULE</h1><button type="button" id="startDockGo" class="gold"><span>Spēlēt</span><small></small><i></i></button>';
 $('startMenu').innerHTML=Object.keys(ICONS).map(k=>`<button type="button" role="tab" data-tab="${k}"><svg viewBox="0 0 24 24"><path d="${ICONS[k]}"/></svg>${k==='kopa'?'Kopā':sections[k][0]}</button>`).join('');
 function fullLabel(){
  if(gone)return;
  const toggle=root.querySelector('[data-do="full"]');
  if(toggle)toggle.textContent=document.fullscreenElement?'Iziet no pilnekrāna':'Pilnekrāns';
  if($('startGo'))$('startGo').firstElementChild.textContent=playLabel();
  $('startDockGo').firstElementChild.textContent=playLabel();
 }
 if(xbox){fullLabel();document.addEventListener('fullscreenchange',fullLabel)}
 function head(){if($('startWho'))$('startWho').textContent=signed()?konts.email.split('@')[0].slice(0,18):konts.expired?'Jāieiet kontā':'Viesis'}
 function paint(){
  const done=part>=1,n=Math.floor(part*100)+' %',what=done?'Gatavs braukšanai':part<.75?'Lejupielādē spēli':'Sagatavo spēli',how=$('startHow');
  if(how){how.children[0].textContent=what;how.children[1].textContent=done?'':n;$('startBar').firstChild.style.transform='scaleX('+part.toFixed(3)+')'}
  $('startDockGo').children[1].textContent=done?what:what+' '+n;$('startDockGo').children[2].style.transform='scaleX('+(done?0:part).toFixed(3)+')';
  $('startHouses').style.clipPath='circle('+(done?100:4+part*66).toFixed(1)+'% at 50% 50%)';
 }
 function draw(){
  if(gone)return;
  const now=document.activeElement,name=now?.dataset?.set,value=now?.dataset?.value;
  $('startBody').innerHTML=(MORE.includes(tab)?button('‹ Vēl','data-tab="vel"','edge back'):'')+(tab==='play'?'':`<h2>${sections[tab][0]}</h2>`)+sections[tab][1]();$('startBody').dataset.tab=tab;
  if(tab==='spele')$('startBody').append(help);
  for(const b of $('startTabs').children)b.setAttribute('aria-selected',String(b.dataset.tab===tab));
  for(const b of $('startMenu').children)b.setAttribute('aria-selected',String(b.dataset.tab===(MORE.includes(tab)?'vel':tab)));
  if(name)root.querySelector(`[data-set="${name}"][data-value="${value}"]`)?.focus();
  for(const b of root.querySelectorAll('[data-do]'))b.disabled=working;
  root.dataset.screen=tab;
  if(xbox){padStatus();appStatus()}
  paint();
 }
 function show(id){tab=id;armed=0;sure=false;note='';draw();$('startScroll').scrollTop=0;if(id==='lideri')board();if(id==='kopa')look()}

 // --- What the buttons do ---
 const set={
  laiks(v){if(v==='vasara'||v==='lietus')rememberRain(v==='lietus');renew(seasonLink(v==='ziema','',v==='decembris',v==='lietus'))},
  grafika(v){
   const same=v&&v===lastGraphics.value;chosen.value=v;
   const url=new URL(location.href);for(const key of ['vienkarss','atrs','viegls','videjs','ultra','ultraplus','pilns'])url.searchParams.delete(key);
   if(same&&url.href===location.href)draw();else renew(url.href);
  },
  trase(v){track=v;draw()},sezona(v){snow=v==='ziema';draw()}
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
  full(){(document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen())?.catch(()=>{})},
  anew:()=>enter($('startAccount'),true),
  push:()=>job(async()=>{note=await konts.push()?'Viss ir saglabāts.':'Neizdevās saglabāt. Pamēģini vēlreiz.'}),
  leave:()=>job(async()=>{if(await konts.leave(sure))return;sure=true;note='Pēdējais progress kontā nav nonācis.'}),
  mine:()=>job(async()=>{if(!await konts.choose(true))note='Neizdevās. Pamēģini vēlreiz.'}),other:()=>job(async()=>{if(!await konts.choose(false))note='Neizdevās. Pamēģini vēlreiz.'}),
  room(){lobby=true;go()},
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
  const name=draft.trim();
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
  for(const i of root.querySelectorAll('img'))i.removeAttribute('src'); // the map and its houses are 30 MB once unpacked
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
 root.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b||b.disabled||gone)return;const d=b.dataset;
  if(b.id==='startDockGo')return go();
  if(d.tab)return show(d.tab);
  if(d.set){if(set[d.set])set[d.set](d.value);else{save(d.set,d.value);draw()}return}
  if(d.slot){if(store.open(+d.slot)){store=saves(storage);renew()}return}
  if(d.fresh)return fresh(+d.fresh);
  if(d.room)return join(d.room,rooms?.find(r=>r.code===d.room)?.snow);
  actions[d.do]?.();
 });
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
 window.addEventListener('keydown',e=>{if(!gone&&e.key==='Enter'&&!e.repeat&&e.target===document.body)go()});
 // Use the same directions, button presses and sliders as the pause menu.
 const menus=padMenu({
  close(){if(tab!=='play')show('play');else menus.at($('startGo')?.getClientRects().length?$('startGo'):$('startDockGo'))},
  tab(step){show(side[(side.indexOf(tab)+step+side.length)%side.length])}
 });
 const rest=()=>{pad.rest();menus.hide()};
 root.addEventListener('pointerdown',rest);
 root.addEventListener('keydown',rest);
 let awake=false,seen=false;
 window.addEventListener('blur',()=>{awake=false;pad.sleep();rest()});
 const pads=setInterval(()=>{
  if(document.hidden||!document.hasFocus())return;
  const previous=pad.id;
  const {pressed,lost}=pad.poll(awake&&!seen);awake=true;
  if(pad.id)seen=true;
  if(xbox&&previous!==pad.id)padStatus();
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
  const [health,list]=await Promise.all([ask('/health'),ask('/api/istabas')]);if(gone)return;
  crowd=health?.live??null;const text=JSON.stringify(rooms);rooms=list?.rooms??null;
  if($('startCrowd')&&!pressed)$('startCrowd').innerHTML=crowdHTML();
  if($('startRooms')&&!pressed&&(!rooms||JSON.stringify(rooms)!==text))$('startRooms').innerHTML=roomsHTML(); // a button that is being pressed stays where it is
 }
 async function board(){if(!online)return;const got=await ask('/api/tabula');table=got?.boards?got:undefined;if(!gone&&$('startBoard'))$('startBoard').innerHTML=boardHTML()}
 const asks=setInterval(look,EVERY);look();
 let since=-Infinity;
 $('load').hidden=true;root.hidden=false;head();show(tab);
 if(!touch&&!xbox&&!draft&&tab==='play')$('startName').focus();
 return {
  konts,quiet,
  get lobby(){return lobby},
  /** How much of the download is here, 0..1. */
  progress(f){if(gone)return;part=Math.max(part,.75*Math.min(1,f));paint()},
  /** The code of the game is about to run: from now on a new season or other graphics need the page anew. */
  running(){running=true},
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
