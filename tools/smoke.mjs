import fs from 'node:fs';
import {updates} from '../src/updates.js';
import {byDay} from '../src/news.js';
import {steps} from '../src/tour.js';
const VERSION=+/const VERSION=(\d+)/.exec(fs.readFileSync('src/career.js','utf8'))[1];
/** The names of the acted scenes between the races. */
const ACTED=[1,2,3].flatMap(n=>[...fs.readFileSync('src/film/career'+n+'.js','utf8').matchAll(/^ id:'([a-z-]+)'/gm)].map(m=>m[1]));
if(ACTED.length!==14)throw Error('Career scenes changed: update tools/smoke.mjs, found '+ACTED.length);
// Test the built, offline HTML in a headless browser, one frame at a time.
const html=fs.readFileSync('Priekule.html','utf8');
// The start page decides whether to offer touch steering before the game script runs.
const early=`
// Simulate how the window was opened. A room link must also work in an ordinary browser tab.
if(location.search==='?xbox&istaba=DRAUGI'){
 sessionStorage.setItem('priekule.uzreiz','1');
}else if(location.search.includes('xbox')){
 Object.defineProperty(navigator,'userAgent',{value:'Mozilla/5.0 (Windows NT 10.0; Xbox One) Edg/133.0 HeadlessChrome'});
}else if(location.search==='?ios17'){
 Object.defineProperty(navigator,'standalone',{value:true});
}else{
 const media=window.matchMedia.bind(window);
 window.matchMedia=q=>media(q==='(display-mode: standalone)'?'all':q);
}
// Exercise the iPhone startup path in Chrome, including a refused WebGL power preference.
if(location.search==='?ios17'){
 localStorage.setItem('priekule.name','Tests');
 Object.defineProperty(navigator,'userAgent',{value:'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 Version/17.5 Mobile/15E148 Safari/604.1'});
 const match=window.matchMedia.bind(window);
 window.matchMedia=q=>q==='(pointer:coarse)'?match('all'):match(q);
}
if(location.search==='?ios17'||location.search.includes('xbox')){
 const fetchFile=window.fetch;
 window.fetch=(url,options)=>{
  if(String(url).startsWith('/d/')&&options?.priority==='low')window.prefetched=true;
  return fetchFile(url,options);
 };
}
`;
const prep=`<script>
let captured;const opened=location.hash; // #sakums does not stay in the address
localStorage.setItem('priekule.versija',location.hash==='#test'?'0.0':${JSON.stringify(updates[0].version)});
// A new game has no name yet, and #sakums is asked for it.
const software=location.search==='?xbox=1&atrs=1',legacy=location.search==='?xbox&atrs';
const consoleStart=location.search==='?xbox'||software||legacy;
if(location.hash!=='#sakums'&&!consoleStart)localStorage.setItem('priekule.name','Tests');
// The scripted crash is recorded with the turquoise Golf 3.
// Every car is needed, so everyone on the blacklist is beaten already.
if(['#test','#snow','#december'].includes(location.hash))localStorage.setItem('priekule.karjera','{"version":3,"beaten":7,"owned":["golf3t","bora","golf","audi80","passat","b6","e91","e91d","bmw","a4","civic","tt","superb","e36","e36ti","e39","gsx","gc8","c5","e90","m4","m5e60","g63","zigulis","twingo"]}');
localStorage.setItem('priekule.car',location.hash==='#test'?'golf3t':'bmw');
if(location.hash==='#test')localStorage.setItem('priekule.motionBlur','55');
// The scenes between the races are built while the page goes on by itself, and here the frames come one after another without a pause.
// They count as seen, so that what comes after them is tested; the scenes have tools/film_test.mjs.
{const k='priekule.karjera',old=JSON.parse(localStorage.getItem(k)||(opened==='#sakums'?'{"version":${VERSION},"story":0}':opened?'null':'{"version":${VERSION},"story":2}'));if(opened==='#pults')old.cars=Object.fromEntries(['bmw','golf3'].map(k=>[k,{stavoklis:{dzese:59}}]));if(old)localStorage.setItem(k,JSON.stringify({...old,films:${JSON.stringify(ACTED)}}))}
// Nobody unexpected in the way.
 localStorage.setItem('priekule.satiksme','ne');
 window.requestAnimationFrame=f=>{captured=f;return 1};
// The frames come without a pause here, so nothing the browser hands over later would ever arrive. The shapes of far places, see
// src/paging.js, are therefore given back at once.
{const Plain=window.Blob,at=v=>({then(f){f?.(v);return this},catch(){return this},finally(f){f();return this}});
 window.Blob=class extends Plain{
  constructor(parts,options){super(parts,options);if(!options&&parts?.length&&parts.every(ArrayBuffer.isView))this.shape=parts}
  arrayBuffer(){
   if(!this.shape)return super.arrayBuffer();
   const all=new Uint8Array(this.size);let n=0;for(const p of this.shape){all.set(new Uint8Array(p.buffer,p.byteOffset,p.byteLength),n);n+=p.byteLength}
   window.shapesBack=(window.shapesBack||0)+1;return at(all.buffer);
  }};
}
// For #sture: a wheel that takes USB standard forces, and turns when it is pushed.
const ffbWheel={level:0,running:false,sent:0};
if(location.hash==='#sture'){
 const u=n=>0x0f0000|n,item=(usages,reportSize,logicalMinimum,logicalMaximum,isArray=false)=>({usages:[].concat(usages),isArray,isRange:false,isConstant:false,reportSize,reportCount:1,logicalMinimum,logicalMaximum,unitExponent:0,unitFactorTimeExponent:0});
 const block=item(u(0x22),8,1,40),dev={vendorId:0x346e,productId:5,opened:false,async open(){this.opened=true},async close(){this.opened=false},collections:[{usagePage:1,usage:4,children:[],
  outputReports:[{reportId:1,items:[block,item([u(0x26),u(0x40)],8,1,2,true),item(u(0x50),16,0,32767),item(u(0x52),8,0,255)]},{reportId:5,items:[block,item(u(0x70),16,-32767,32767)]},{reportId:10,items:[block,item([u(0x79),u(0x7a),u(0x7b)],8,1,3,true),item(u(0x7c),8,0,255)]},{reportId:12,items:[item([u(0x97),u(0x99),u(0x9a)],8,1,3,true)]}],
  featureReports:[{reportId:17,items:[item([u(0x26),u(0x40)],8,1,2,true)]},{reportId:18,items:[block,item([u(0x8c),u(0x8d),u(0x8e)],8,1,3,true)]}]}],
  async sendReport(id,data){const w=ffbWheel;w.sent++;if(id===1)w.gain=data[4]/255;if(id===5)w.level=new DataView(data.buffer).getInt16(1,true)/32767;if(id===10)w.running=data[1]===1;if((id===5||id===10)&&w.running)w.turn?.(w.level*w.gain)},
  async sendFeatureReport(){},async receiveFeatureReport(id){return new DataView(Uint8Array.of(id,1,1).buffer)}};
 Object.defineProperty(navigator,'hid',{value:{addEventListener(){},getDevices:async()=>[],requestDevice:async()=>[dev]}});
}
const key=code=>window.dispatchEvent(new KeyboardEvent('keydown',{code}));
const release=code=>window.dispatchEvent(new KeyboardEvent('keyup',{code}));
const press=code=>{key(code);release(code)};
// The list of every car and the seasons is one button away from the garages. K then goes straight back to the road.
const garages=()=>{press('KeyK');el('stallMore').click()};
const el=id=>document.getElementById(id);
// The blacklist: choose a boss, then challenge him.
const boss=i=>{press('KeyO');el('blacklist').children[i].click();el('bossGo').click()};
// After a far jump the game stands still behind the loading screen, see src/cover.js: frames until it is gone. Tells the time then.
const landed=t=>{for(let i=0;i<20&&!el('load').hidden;i++)captured(t+=50);check(el('load').hidden,'the loading screen goes away');return t};
// Before a race it also waits for the cars of the others. They are built between the frames, so real time has to pass, and 12 s are the most.
const met=async t=>{for(let i=0;i<250&&!el('load').hidden;i++){captured(t+=50);await new Promise(done=>setTimeout(done,20))}check(el('load').hidden,'the race begins');return t};
function check(ok,id){if(!ok)throw new Error('test failed: '+id)}
// One change per actual poll, including when a busy browser takes longer than usual.
async function xboxStart(){
 const pad={id:'Xbox',mapping:'standard',index:0,axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))};
 const poll=n=>new Promise(done=>{
  pad.buttons.forEach((b,i)=>{b.pressed=i===n;b.value=+b.pressed});
  navigator.getGamepads=()=>{done();return [pad]};
 });
 const hit=async n=>{await poll(n);await poll()};
 const guest=el('startName').value;
 check(guest.startsWith('Viesis ')&&el('startApp')&&document.querySelector('link[rel=manifest]').href.endsWith('?xbox'),'Xbox start and install');
 check(!el('startApp').lastElementChild.hidden,'Edge favorites without an install offer');
 const offer=new Event('beforeinstallprompt',{cancelable:true});let prompts=0;
 offer.prompt=()=>{prompts++};offer.userChoice=Promise.resolve({outcome:'dismissed'});window.dispatchEvent(offer);
 const install=el('startApp').firstElementChild;
 check(!install.hidden,'late install offer');install.click();await poll();
 check(prompts===1&&install.hidden&&!el('startApp').lastElementChild.hidden,'single use offer and favorites after dismissal');
 await hit(5);check(el('startBody').dataset.tab==='saves','RB changes section');
 await hit(1);check(document.querySelector('#front .aim')===el('startGo'),'B goes back to Play');
 await hit(13);check(document.querySelector('#front .aim')?.dataset.set==='laiks','down to weather');
 // The browser may reject a gamepad click for fullscreen and refuse high-performance WebGL.
 let requests=0;
 Object.defineProperty(document,'fullscreenEnabled',{value:true});
 document.documentElement.requestFullscreen=async()=>{requests++;throw Error('Requires activation')};
 const scene=el('scene'),create=scene.getContext.bind(scene);
 scene.getContext=(kind,options)=>{
  if(kind==='webgl2'&&(software||legacy||options?.powerPreference==='high-performance'))return null;
  if(kind==='webgl'&&software)return null;
  return create(kind,options);
 };
 await hit(1);await poll(0);
 check(requests===1,'fullscreen on Play');
 check(el('front').hidden&&localStorage.getItem('priekule.name')===guest,'A starts without a keyboard');
 setTimeout(test,100);
}
function test(){
  if(location.search==='?xbox&istaba=DRAUGI'){
   if(!window.gameRuns){setTimeout(test,100);return}
   try{
    check(!window.startPage&&el('front').hidden,'browser goes straight to the room without installation');
    window.dispatchEvent(new Event('appinstalled'));
    check(window.gameRuns&&el('front').hidden,'installing in another window leaves the game running');
    return finish('PASSED');
   }catch(e){return finish(String(e))}
  }
  // Without a link the page begins with the start page: type a name there, choose and play, see src/start-page.js.
  if(window.startPage&&!el('front').hidden){
   if(!el('startHow').textContent.includes('Gatavs')){setTimeout(test,100);return}
   try{
    if(consoleStart)return xboxStart().catch(e=>finish(String(e)));
    if(location.search==='?ios17'){
     const scene=el('scene'),create=scene.getContext.bind(scene);
     scene.getContext=(kind,options)=>options?.powerPreference?null:create(kind,options);
     document.querySelector('#startBody [data-set=sturesana][data-value=pogas]').click();
     el('startGo').click();setTimeout(test,100);return;
    }
    el('startName').value='Lapa';el('startName').dispatchEvent(new Event('input',{bubbles:true}));
    for(const b of el('startTabs').children){b.click();check(el('startBody').textContent.length>20,'start page '+b.textContent)}
    el('startTabs').children[7].click();document.querySelector('#startBody [data-value=gruti]').click();
    el('startTabs').children[0].click();check(el('startName').value==='Lapa'&&el('load').hidden,'the name stays');el('startGo').click();
   }catch(e){return finish(String(e))}
   setTimeout(test,100);return;
  }
  if(!captured||!el('load').hidden){
   if(el('status').textContent.includes('Neizdevās'))return finish(el('status').textContent);
   setTimeout(test,100);return;
  }
  // The sale of his own car needs the Golf 3, which comes after the first frame. Nothing can arrive during the test, as it never lets go of the page.
  if(opened==='#garazas'&&!test.golf3){
   const id=document.querySelector('.dati[data-files*="cars/golf3.bin"]').dataset.id;
   test.golf3=performance.getEntriesByName(location.origin+'/d/'+id).some(e=>e.responseEnd>0);setTimeout(test,100);return;
  }
  // The frames below leave no time for a download, so the cars for sale are fetched first.
  if(opened==='#placis'&&!test.fetched){test.fetched=true;window.loadBackground().then(test,e=>finish('Error: '+e.message));return}
  try{
   const mode=opened.slice(1);
   if(!['karjera','izputejs','kompresors','stage2','krasotava','pults','boss','placis','garazas','riepas','sakums'].includes(mode))check(el('road').textContent==='P135'&&el('speed').textContent==='0','initial road');
   if(mode!=='test')check(el('updates').hidden,'no repeat for the same version');
   if(!mode){
     if(location.search==='?ios17'){
      check(!window.prefetched,'no speculative file downloads on iOS 17');
      check(el('overlay').hidden&&localStorage.getItem('priekule-grafika-pedeja')==='viegla','iPhone starts with light graphics');
      const gas=document.querySelector('[data-key=gas]');
      gas.setPointerCapture=()=>{}; // synthetic pointer
      gas.dispatchEvent(new PointerEvent('pointerdown',{pointerType:'touch'}));
      for(let i=1;i<=21;i++)captured(i*48);
      gas.dispatchEvent(new PointerEvent('lostpointercapture',{pointerType:'touch'}));
      check(+el('speed').textContent>0&&!gas.classList.contains('on'),'iPhone accelerator and release');finish('PASSED');return;
     }
     if(consoleStart){
      check(!window.prefetched,'no speculative file downloads on Xbox');
      if(software||legacy){
       const photo=document.querySelector('.dati[data-files*="priekule_2016_2018.webp"]');
       check(photo&&!performance.getEntriesByName(location.origin+'/d/'+photo.dataset.id).length,'no aerial map without WebGL 2');
      }
      check(el('overlay').hidden&&localStorage.getItem('priekule-grafika-pedeja')===(software||legacy?'atra':'viegla'),'light graphics, ready to drive');
      const sample=()=>{
       const c=el('scene'),ctx=c.getContext('2d');
       check(ctx&&c.width>100&&c.height>100,'software 3D canvas');
       return ctx.getImageData(0,Math.floor(c.height*.65),c.width,1).data;
      };
      const before=software&&sample();
      if(software)check(new Set(before).size>16,'a road and a car, not a blank sky');
      const pad=navigator.getGamepads()[0];pad.buttons[0]={pressed:false,value:0};pad.buttons[7]={pressed:true,value:1};
      for(let i=1;i<=21;i++)captured(i*48);
      if(legacy)check(el('scene').getContext('webgl')?.getError()===0,'WebGL 1 draws without errors');
      if(software)check(sample().some((v,i)=>v!==before[i]),'the picture moves when driving without WebGL');
      check(+el('speed').textContent>0,'RT drives from the Xbox start page');finish('PASSED');return;
     }
     check(window.startPage&&localStorage.getItem('priekule.name')==='Lapa'&&localStorage.getItem('priekule.limenis')==='gruti','what was set on the start page');
     check(el('overlay').hidden,'nothing is asked twice');
     key('KeyW');for(let i=1;i<=21;i++)captured(i*48);release('KeyW');check(+el('speed').textContent>0,'drive from the start page');
     finish('PASSED');return;
   }
   if(mode==='december'){
     garages();check(!el('stalls').hidden&&!el('garage').hidden,'the garages and the seasons');
     for(const id of ['summer','december','winter'])
       check(el(id).getAttribute('aria-pressed')===String(id==='december'),'December view '+id);
     press('KeyK');check(el('stalls').hidden&&el('overlay').hidden&&!el('hud').classList.contains('scene'),'back on the road');
     for(const [name,street] of [['Raiņa 3/5','Raiņa iela'],['Galvenā 1','Galvenā iela'],['Aizputes 14A','Aizputes iela']]){
       press('KeyM');el('address').value=name;el('find').requestSubmit();el('racePop').lastChild.click();captured(1);
       check(el('overlay').hidden&&el('street').textContent===street,'December address '+name);
     }
     key('KeyW');for(let i=1;i<=21;i++)captured(i*48);release('KeyW');
     check(+el('speed').textContent>0&&el('drift').hidden,'drive in December');
     finish('PASSED');return;
   }
   if(mode==='map'){press('KeyM');return}
   if(mode==='driver'){press('KeyC');captured(1);el('toast').hidden=true;return}
   if(mode.startsWith('place')){
     press('KeyM');el('destinations').children[Number(mode[5])].click();el('racePop').lastChild.click();
     if(mode.endsWith('c'))press('KeyC');
     captured(1);el('toast').hidden=true;return;
   }
   if(mode==='snow'){
     // Winter build of the world: accelerate, throw the car sideways, score.
     garages();check(el('cars').querySelector('[data-car=bmw]').getAttribute('aria-pressed')==='true','the BMW is used');check(el('winter').getAttribute('aria-pressed')==='true','winter is on');press('KeyK');
     let t=1;const run=n=>{for(let i=0;i<n;i++)captured(t+=50)};
     const slide=()=>{run(1);key('KeyW');run(110);key('KeyD');key('Space');run(14);release('Space');run(26)};
     // The far start comes with the loading screen, and nothing moves behind it.
     el('start').click();check(!el('load').hidden,'loading screen at a jump');t=landed(t);slide();
     check(!el('race').hidden&&el('drift').hidden,'no free-drive points during a race');
     release('KeyW');release('KeyD');
     el('start').click();el('exitRace').click();slide();
     const before=Number(el('speed').textContent);check(before>5,'moving on snow');
     check(!el('drift').hidden&&Number(el('driftPoints').textContent)>=25,'drift points');
     // The new start straight is lined with tyres. Hold the same slide
     // through impact and make sure it costs both points and speed.
     run(19);
     check(el('drift').hidden&&Number(el('speed').textContent)<before,'Līgo tyre wall ends the slide');
     release('KeyW');release('KeyD');press('KeyC');run(3);
     press('KeyM');el('destinations').children[7].click();el('racePop').lastChild.click();run(1);
     check(el('street').textContent==='Priekules lidlauks','winter runway');
     finish('PASSED');return;
   }
   if(mode==='misija'){
     // The errands are out of the menu for now (MISSIONS in src/missions.js), but they still work. Both, moved to one spot a short drive from the start.
     let t=1;const run=n=>{for(let i=0;i<n;i++)captured(t+=50)},info=()=>el('missionInfo').textContent;
     run(1);el('goErrands').click();check(!el('missions').hidden&&el('errands').children.length===3,'errand list');
     el('allMissions').click();run(1);check(!el('mission').hidden&&el('missionName').textContent==='Klusuma brīdis','first errand');
     key('KeyW');for(let i=0;i<120&&info()!=='Apstājies aplī';i++)run(1);release('KeyW');check(info()==='Apstājies aplī','arrive');
     key('Space');run(40);release('Space');check(!el('action').hidden&&el('actionText').textContent==='Uzpīpē','action');
     run(120);check(el('missionName').textContent==='Vakars pie Gata','second errand');
     check(Number(localStorage.getItem('priekule.misija.0'))>0,'errand record');
     run(170);check(el('mission').hidden&&el('action').hidden&&!el('haze').hidden&&el('toast').textContent.includes('abas kopā'),'round finished');
     el('goErrands').click();check(el('stopMission').hidden&&el('roundBest').textContent.length>9,'round record');el('goErrands').click();
     run(480);check(el('haze').hidden,'haze clears');
     el('goErrands').click();el('errands').children[1].click();run(1);check(el('missionName').textContent==='Vakars pie Gata','single errand');
     el('goErrands').click();el('stopMission').click();run(1);check(el('mission').hidden,'stop errand');
     // Eggs for Velta: load them, brake hard on the way back, and what is left is kept and paid.
     const eggs=()=>Number(el('eggsLeft').textContent),purse=()=>JSON.parse(localStorage.getItem('priekule.karjera')).money;
     el('goErrands').click();el('errands').children[2].click();run(1);check(el('missionName').textContent==='Kiwi Market'&&el('cargo').hidden&&el('missionTime').textContent==='2:20','to the shop '+el('missionTime').textContent);
     key('KeyW');for(let i=0;i<120&&info()!=='Apstājies aplī';i++)run(1);release('KeyW');key('Space');run(130);release('Space');
     check(!el('cargo').hidden&&eggs()===30&&el('missionName').textContent==='Piegāde Veltai','thirty eggs '+eggs());
     key('KeyS');for(let i=0;i<200&&info()!=='Apstājies aplī';i++)run(1);release('KeyS');key('Space');run(20);press('KeyR');run(1);release('Space');key('Space');
     const before=purse();for(let i=0;i<200&&!el('mission').hidden;i++)run(1);release('Space');
     const kept=/^(\\d+) [\\d.]+$/.exec(localStorage.getItem('priekule.misija.olas'));
     check(el('mission').hidden&&kept&&+kept[1]>0&&+kept[1]<=30&&purse()>before,'eggs delivered '+localStorage.getItem('priekule.misija.olas')+' '+before+' '+purse());
     el('goErrands').click();check(/ola/.test(el('errands').children[2].querySelector('em').textContent),'the eggs are remembered');el('goErrands').click();
     finish('PASSED');return;
   }
   if(mode==='sakums'){
     // A new game: the race, the ditch, the van, and the Golf 3 as the pay.
     let t=1;const run=n=>{for(let i=0;i<n;i++)captured(t+=50)},text=id=>el(id).textContent,saved=()=>{const o=JSON.parse(localStorage.getItem('priekule.karjera')||'{}');return {...o,films:(o.films||[]).filter(f=>!${JSON.stringify(ACTED)}.includes(f))}};
     const until=(f,n,what)=>{for(let i=0;i<n&&!f();i++)run(1);check(f(),what+' '+text('distance')+' '+text('missionInfo')+' '+text('talkText'))},hear=()=>{for(let i=0;i<9&&!el('talk').hidden;i++){press('Enter');run(1)}};
     // Nobody plays without a name, and no key leads past the question. This server has no leaderboard at all.
     const asked=()=>!el('overlay').hidden&&!el('named').hidden,answer=name=>{el('nameInput').value=name;el('nameForm').requestSubmit()};
     check(asked(),'asked for a name');for(const code of ['Escape','KeyM','KeyL','KeyK','KeyO']){el('nameInput').blur();press(code);check(asked(),'the name cannot be passed by with '+code)}
     for(const name of ['','   ','...']){answer(name);check(asked()&&!localStorage.getItem('priekule.name'),'not a name: "'+name+'"')}
     answer('Tests');check(el('overlay').hidden&&localStorage.getItem('priekule.name')==='Tests','the name lets in');
     // It opens with the acted scene. Nothing of the game is seen or moves, and it can be skipped.
     const acted=()=>document.body.classList.contains('filming');
     run(2);check(acted()&&!el('film').hidden&&el('talk').hidden,'the story begins with the scene');key('KeyW');run(30);check(acted()&&text('speed')==='0','nobody drives during the scene');release('KeyW');
     press('KeyO');check(el('career').hidden,'no career yet');press('Escape');check(!el('menu').hidden&&el('hud').hidden&&text('menuCar')==='Hyundai Getz','the scene can be paused');press('Escape');run(20);press('Enter');run(2);
     check(acted()&&saved().films.join()==='tomasa-leciens','from the jump to Gaisma');run(20);press('Enter');run(2);
     check(acted()&&saved().films.join()==='tomasa-leciens,pie-gaismas','the next scene follows');run(20);press('Enter');run(2);
     check(!acted()&&el('film').hidden&&el('scene').style.filter===''&&el('talk').hidden&&saved().films.join()==='tomasa-leciens,pie-gaismas,getza-logs'&&saved().story===0,'skipped and remembered, the story stands');check(!el('race').hidden,'the race');run(80);
     press('Escape');el('goGarage').click();check(el('garage').hidden&&el('stalls').hidden,'no other car during the story');
     key('KeyW');until(acted,900,'ends in the ditch');release('KeyW');check(saved().story===1&&el('talk').hidden,'kept after the crash');
     press('KeyC');press('KeyR');run(20);check(acted(),'he hangs in his belt');press('Enter');run(1);check(!acted()&&saved().films.length===4&&Number(el('curtain').style.opacity)>.98,'black after the ditch '+el('curtain').style.opacity);until(()=>!el('talk').hidden,90,'the van');hear();check(!el('mission').hidden&&text('missionName').includes('Gaismu'),'the load');
     key('Space');until(()=>!el('talk').hidden,200,'unloaded');release('Space');check(text('talkName').includes('Vija'),'the shop');hear();
     until(()=>!el('talk').hidden,90,'the pay');hear();run(3);
     // Now he chooses his first car. Nothing is his before he takes it, and the game cannot be driven past it.
     const firsts=()=>[...el('firstCars').children],picked=()=>firsts().filter(b=>b.getAttribute('aria-pressed')==='true').map(b=>b.dataset.car).join();
     check(!el('firstCar').hidden&&firsts().map(b=>b.dataset.car).join()==='zigulis,twingo,golf3'&&picked()==='zigulis'&&saved().story===1&&saved().first==='golf3','the first cars '+picked()+saved().story);
     key('KeyW');run(30);release('KeyW');check(text('speed')==='0'&&!el('firstCar').hidden,'nobody drives before he has chosen');
     firsts()[1].click();run(2);check(picked()==='twingo'&&saved().story===1,'looks at the other one');
     el('firstCarGo').click();run(3);check(el('firstCar').hidden&&el('talk').hidden&&el('mission').hidden&&saved().story===2&&saved().first==='twingo'&&saved().boxes[0].kind==='twingo'&&localStorage.getItem('priekule.car')==='twingo','the own car');
     garages();const open=[...el('cars').children].filter(b=>!b.disabled).map(b=>b.dataset.car).join();check(open==='twingo','only the first car '+open);press('KeyK');
     key('KeyW');run(60);release('KeyW');check(Number(text('speed'))>5,'it drives');
     // Marta shows him round: every step in its order, by doing what she asks. Her lines are waited for in longer frames.
     const step=()=>document.body.dataset.step,guide=()=>localStorage.getItem('priekule.pamaciba'),told=[],shown=id=>getComputedStyle(el(id)).display!=='none';
     const look=()=>{captured(t+=100);if(step()&&told.at(-1)!==step())told.push(step())},reach=id=>{for(let i=0;i<500&&step()!==id;i++)look();check(step()===id&&!el('tour').hidden,'the guide comes to '+id+': '+step()+' '+text('tourText'))};
     check(!el('tour').hidden&&step()==='hello'&&text('tourCount')==='1 / ${steps.length}'&&guide()==='0','the guide begins with the own car '+step()+guide());
     press('KeyR');reach('gas');check(el('speed').classList.contains('lit')&&text('tourKeys').includes('Gāze W'),'what to press '+text('tourKeys'));press('KeyH');check(!shown('tour'),'hidden with the rest');press('KeyH');check(shown('tour'),'and back');
     key('KeyW');reach('brake');release('KeyW');key('KeyS');for(let i=0;i<99&&text('speed')!=='0';i++)look();release('KeyS');reach('camera');press('KeyC');reach('map');
     press('Escape');look();check(el('tour').hidden&&text('goTourText')==='Beigt pamācību','silent behind the pause menu');press('Escape');reach('map');
     press('KeyM');reach('garages');check(el('rings').textContent==='Angārs','the garages are ringed');reach('turbo');check(el('rings').children.length===2,'two places');reach('mapEnd');check(!el('rings').children.length&&el('map').querySelector('[data-close]').classList.contains('lit'),'the way out of the map');
     press('KeyM');reach('career');press('KeyO');reach('next');for(const [id,lit] of [['next','nextBoss'],['bosses','blacklist'],['races','events'],['shops','shopList']]){reach(id);check(el(lit).classList.contains('lit')&&document.querySelectorAll('.lit').length===1,'lights '+lit)}
     reach('careerEnd');press('KeyO');reach('go');check(/^\\d.* k?m$/.test(text('tourAway'))&&text('tourText').includes('Svilpe'),'how far it is: '+text('tourAway')+text('tourText'));
     // The map opens the workshop directly and the guide follows.
     press('KeyM');el('address').value='H.G.';el('find').requestSubmit();el('racePop').lastChild.click();reach('shop');
     check(!el('shop').hidden&&text('shopName')==='H.G.','at Dambja iela 4');press('KeyE');reach('cars');reach('end');
     for(let i=0;i<150&&!el('tour').hidden;i++)look();check(el('tour').hidden&&guide()==='ja'&&!document.querySelector('.lit'),'all is told '+guide());
     check(told.join()===${JSON.stringify(steps.map(s=>s.id).join())},'every step in its order: '+told.join());
     // Once more out of the pause menu, only as far as the button "Tālāk" goes: whoever closes the map early goes on to the career.
     press('Escape');check(text('goTourText')==='Zvanīt Martai'&&el('menu').scrollHeight===el('menu').clientHeight,'the pause menu does not scroll '+[el('menu').scrollHeight,el('menu').clientHeight,innerHeight]);el('goTour').click();check(!el('marta').hidden&&el('martaList').children.length===9,'what Marta can tell');el('martaTour').click();reach('hello');
     for(const id of ['gas','brake','camera','map']){press('Enter');look();check(step()===id,'on to '+id+' '+step())}
     el('tourNext').click();look();check(!el('map').hidden&&step()==='garages'&&guide()==='5','opens the map');press('KeyM');look();check(step()==='career'&&guide()==='12','the rest of the map is skipped '+step()+guide());
     el('tourSkip').click();look();check(el('tour').hidden&&guide()==='ja','the guide is over for good');
     // Then she rings by herself. The call is answered with Enter, a race of its own or the end of it is not waited for.
     const kept=()=>JSON.parse(localStorage.getItem('priekule.martaZinas')||'{}'),phone=()=>document.body.dataset.tour==='phone'&&!el('tour').hidden;
     for(let i=0;i<400&&!phone();i++)look();check(phone()&&text('tourTopic')==='Kā pelnīt naudu'&&el('tourNext').textContent.startsWith('Atbildēt'),'Marta rings '+text('tourTopic'));
     press('Enter');look();check(phone()&&el('tourNext').hidden&&text('tourSkip')==='Nolikt'&&kept().sent.join()==='nauda','she talks');press('Escape');look();check(!phone()&&text('goTourText')==='Zvanīt Martai · 1'&&kept().unheard.join()==='nauda','cut off, so it is still new');
     el('goTour').click();el('martaList').children[0].click();check(el('martaList').children[0].classList.contains('talks'),'played in the list');el('martaList').children[0].click();check(!kept().unheard.length,'heard');press('Escape');look();
     finish('PASSED');return;
   }
   if(mode==='karjera'){
     // The page starts on Gatis' rolling road with some money, see below.
     let t=1;const run=n=>{for(let i=0;i<n;i++)captured(t+=50)},text=id=>el(id).textContent,saved=()=>JSON.parse(localStorage.getItem('priekule.karjera'));
     const offer=(name)=>[...el('offers').children].find(b=>b.textContent.startsWith(name));
     const tapPrompt=()=>{
       const r=el('promptText').getBoundingClientRect(),target=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);
       check(el('prompt').contains(target),'the prompt can be touched');
       check(!target.dispatchEvent(new Event('touchstart',{bubbles:true,cancelable:true})),'no extra click after the tap');
     };
     run(2);check(!el('prompt').hidden&&text('promptText').includes('Gatis'),'prompt at the workshop');
     check(!el('fuel').hasAttribute('hidden')&&text('fuelText').endsWith(' l')&&!el('lamps').querySelector('.warn,.bad'),'fuel gauge');
     tapPrompt();check(!el('shop').hidden&&offer('Čipot')&&!offer('Uzlabota')&&el('shopTabs').hidden,'tap opens the workshop');check(offer('Stage 2').disabled&&offer('Stage 2').textContent.includes('hibrīdturbīna un'),'Stage 2 is locked');
     for(let i=0;i<3&&!saved().cars?.golf3.ecu;i++){offer('Čipot').click();if(saved().busy){const s=saved();check(s.money===5000,'no charge when busy');press('KeyE');for(let k=0;k<100&&saved().busy>0;k++)run(20);press('KeyE')}}
     const tune=saved().cars.golf3.ecu;check(tune>=4&&tune<=15&&saved().money===4550&&!saved().cars.golf.ecu,'remap '+tune);
     check(text('shopSay').includes('hardcut')&&offer('Hardcut')&&offer('Gludi')&&!offer('Pārslēgt'),'Gatis asks once');offer('Hardcut').click();
     check(saved().cars.golf3.raksturs==='hardcut'&&!offer('Hardcut')&&offer('Pārslēgt: gludi')&&text('shopFacts').includes('hardcut'),'the answer is kept');
     offer('Jaudas stends').click();run(120);check(!el('dyno').hidden&&text('dynoState')==='Mēra','dyno runs');
     run(130);const ps=Number(/(\\d+) ZS/.exec(text('dynoPower'))[1]);check(Math.abs(ps-90*(1+tune/100))<3&&text('dynoSay').startsWith('Gatis'),'dyno result '+ps);
     el('dynoClose').click();run(1);check(el('dyno').hidden,'dyno closes');
     garages();const cars=[...el('cars').children];check(cars.length===30&&cars[0].dataset.car==='golf3'&&!cars[0].disabled&&cars[0].getAttribute('aria-pressed')==='true'&&cars.slice(1).every(b=>b.disabled&&b.classList.contains('locked')),'an old game has the Golf 3 and no T5');
     const row=kind=>cars.find(b=>b.dataset.car===kind).textContent;check(row('golf3t').includes('Kvantas')&&row('golf3t').includes('Mārtiņu')&&row('b6').includes('Mārtiņu')&&row('civic').includes('Uzvari Veltu, tad kārtīs vai placī'),'who has the key');press('KeyK');
     {const seen=id=>el(id).getClientRects().length>0;press('KeyO');el('blacklist').children[0].click();check(seen('events')&&seen('nextBoss')&&!seen('blacklist'),'the boss and his races');press('Escape');el('goRaces').click();check(seen('others')&&!seen('blacklist')&&!seen('nextBoss')&&el('others').firstChild.textContent.includes('Pirmais izaicinājums')&&!el('others').firstChild.disabled,'the other races are one step away');press('Escape');check(seen('blacklist'),'back to the ten')}
     check(!el('career').hidden&&el('blacklist').children.length===10&&[...el('blacklist').children].every(b=>{b.click();return el('bossGo').disabled})&&(el('blacklist').children[0].click(),el('events').children.length===4)&&[...el('events').children].every(b=>!b.disabled),'no boss before he is impressed');
     check(text('nextRaces')==='0 no 4 uzvarētas','what he wants');
     el('events').children[2].click();check(!el('intro').hidden&&text('introName')==='Dzirnavu līkumi'&&text('introSay').length>9,'introduction');
     el('introGo').click();run(2);check(!el('race').hidden&&!el('count').hidden,'countdown');
     key('KeyW');run(20);check(text('speed')==='0','held on the grid');run(120);release('KeyW');
     check(Number(text('speed'))>5&&text('raceTimer')!=='0:00,0','race runs');
     key('KeyW');for(let i=0;i<300&&Number(text('speed'))<20;i++)run(1);release('KeyW');press('KeyR');run(1);check(text('toast').includes('Vispirms nobremzē')&&Number(text('speed'))>12,'R is no brake '+text('toast')+text('speed'));
     key('KeyS');for(let i=0;i<300&&Number(text('speed'))>7;i++)run(1);release('KeyS');press('KeyR');run(1);check(text('toast').includes('Atpakaļ trasē · 3 s bez sadursmēm')&&!el('race').hidden,'R keeps the race '+text('toast'));
     press('KeyO');el('quitRace').click();run(1);check(el('race').hidden,'quit the race');
     {const here=text('street');press('KeyO');el('blacklist').children[1].click();
      [...el('others').children].find(b=>b.textContent.includes('Vecpils autokross')).click();
      el('introGo').click();run(3);check(text('street')==='Vecpils autokross'&&text('raceLap')==='1/3','on the closed circuit');
      press('KeyO');el('quitRace').click();run(3);check(el('race').hidden&&text('street')===here,'back from Vecpils');}
     press('KeyO');el('blacklist').children[1].click();check([...el('others').children].find(b=>b.textContent.includes('Pusnakts sprints')).disabled===false&&[...el('others').children].every(b=>!b.disabled),'every other race is open');press('KeyO');
     const word=()=>{for(const l of 'HESOYAM')press('Key'+l)},purse=saved().money,clean=el('hud').classList.contains('clean');word();run(1);
     check(saved().money===purse+15000&&text('toast').includes('HESOYAM')&&el('hud').classList.contains('clean')===clean&&el('career').hidden&&el('overlay').hidden,'the cheat word and nothing else: '+saved().money);
     press('Escape');word();check(saved().money===purse+30000&&!el('menu').hidden,'also in the menu');press('Escape');
     // The same race from the free drive: its card on the map, the goal, the jump to its ring and E.
     const pickRace=id=>{press('KeyM');run(1);document.querySelector('#legend [data-id='+id+']').click()},pop=()=>[...el('racePop').querySelectorAll('button')];
     press('KeyM');run(1);{const row=id=>document.querySelector('#legend [data-id='+id+']').textContent;check(row('diena1').includes('250 €')&&!row('diena1').includes('Pabeigta')&&!row('drags2').includes('Slēgta')&&row('ligo').includes('Slēgta'),'the list tells what a race pays: '+row('diena1')+' / '+row('drags2')+' / '+row('ligo'))}press('KeyM');
     pickRace('ligo');check(!el('racePop').hidden&&!pop().length&&el('racePop').textContent.includes('Vispirms uzvari'),'a race that is still shut');press('KeyM');
     pickRace('diena1');check(pop().length===2&&el('racePop').textContent.includes('Pirmais izaicinājums'),'card of a race');pop()[0].click();run(2);check(el('overlay').hidden&&el('race').hidden,'marked as the goal');
     pickRace('diena1');pop()[1].click();t=landed(t);run(2);check(!el('prompt').hidden&&text('promptText')==='Pirmais izaicinājums'&&el('race').hidden,'in the ring: '+text('promptText'));
     press('KeyE');check(!el('intro').hidden&&text('introName')==='Pirmais izaicinājums','E opens the race');el('introBack').click();run(1);check(el('overlay').hidden,'back to the street, not to the menu');
     const hand=document.querySelector('[data-key=hand]');
     hand.setPointerCapture=()=>{}; // synthetic pointer
     hand.dispatchEvent(new PointerEvent('pointerdown',{pointerType:'touch',pointerId:1,isPrimary:true,bubbles:true}));
     check(hand.classList.contains('on'),'holding the handbrake');
     tapPrompt();check(!el('intro').hidden&&text('introName')==='Pirmais izaicinājums'&&!hand.classList.contains('on'),'another finger opens the race and releases the brake');
     el('introBack').click();run(1);
     const visit=id=>{press('KeyM');run(1);el(id).firstElementChild.click();pop()[1].click();run(2)};
     visit('lotItems');check(el('shop').hidden&&el('overlay').hidden,'a closed lot stays closed');
     visit('fuelItems');check(!el('shop').hidden&&text('shopName').includes('Kings'),'straight to the pump');press('Escape');
     visit('garageItems');check(!el('stalls').hidden&&el('stalls').dataset.car==='golf3','straight into the hangar with the current car');
     press('Escape');run(1);check(el('stalls').hidden&&text('promptText').includes('vieta'),'back at the hangar doors');
     press('Escape');el('goSaves').click();const games=()=>[...el('saveList').children];check(!el('saves').hidden&&games().length===3&&games()[0].className==='save mine'&&games()[1].textContent.includes('Tukša')&&el('saveFromRow').hidden,'saved games');
     const kept=localStorage.getItem('priekule.karjera'),again=()=>games()[0].querySelector('button');again().click();check(again().textContent==='Tiešām dzēst progresu?'&&localStorage.getItem('priekule.karjera')===kept,'asks before clearing');
     finish('PASSED');return;
   }
   if(mode==='boss'){
     // Everything the first boss asks for is done. The race itself is cut short below.
     let t=1;const run=n=>{for(let i=0;i<n;i++)captured(t+=50)},text=id=>el(id).textContent,saved=()=>JSON.parse(localStorage.getItem('priekule.karjera'));
     run(2);check(!el('win').hidden&&text('winRank').includes('10. vieta')&&text('winName')==='Renault Twingo'&&text('winSay').includes('divas kārtis')&&el('winShot').classList.contains('on')&&text('winSay').includes('Pie Kvantas'),'the car lot is open');
     press('KeyK');key('KeyW');run(60);release('KeyW');check(el('garage').hidden&&el('stalls').hidden&&text('speed')==='0','nothing else goes on');
     check(el('winGo').hidden&&el('winCards').children.length===5&&!document.querySelector('#winCards .open'),'five closed cards');
     // The prize can also be taken with a gamepad.
     const pad={id:'Xbox (STANDARD GAMEPAD)',index:0,connected:true,mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))};navigator.getGamepads=()=>[pad];
     const hit=n=>{for(const v of [1,0]){pad.buttons[n]={pressed:!!v,value:v};run(1)}};
     hit(9);check(el('menu').hidden||el('overlay').hidden,'no pause menu over the prize');hit(15);check(document.querySelector('.aim')===el('winCards').children[1],'the mark is on the second prize');hit(0);
     const second=el('winCards').children[1],{kartis}=saved();check(el('winGo').hidden&&saved().prize==='arvids'&&kartis.got.join()==='1'&&second.matches('.open.mine')&&second.querySelector('b').textContent,'the first card, and it is stored');
     run(2);hit(0);check(!el('winGo').hidden&&saved().prize===null&&saved().kartis===null&&document.querySelectorAll('#winCards .mine').length===2,'the second card');
     hit(0);run(2);check(el('win').hidden&&!el('hud').classList.contains('scene'),'back to driving');let top=0;key('KeyW');for(let i=0;i<60;i++){run(1);top=Math.max(top,Number(text('speed')))}release('KeyW');check(top>5,'the car drives on '+top+' '+text('distance')); // a wall stands ahead
     garages();const open=[...el('cars').children].filter(b=>!b.disabled).map(b=>b.dataset.car).join();check(open==='golf3'&&[...el('cars').children][1].textContent.includes('Pērc: Pie Kvantas'),'for sale now '+open);press('KeyK');
     press('KeyO');check(text('nextTitle').includes('Velta')&&!el('bossGo').disabled&&el('blacklist').children[0].classList.contains('won'),'the next boss waits');
     press('KeyO');boss(1);check(text('introName')==='Velta'&&text('introSpec')==='Specialitāte: Apļi'&&text('introVersus').includes('Honda Civic')&&text('introGet').includes('Honda Civic')&&/^[1-9][0-9]+/.test(text('introPay')),'her car, what can be won and all the money');el('introGo').click();run(90);check(!el('race').hidden,'the race against her');
     press('KeyO');el('quitRace').click();run(1);
     (async()=>{
     // The drag against Mārtiņš: the handbrake, the lights, and the gears by hand.
     boss(0);el('introRounds').children[1].click();check(text('introFacts').includes('zaļajā zonā')&&text('introFacts').includes('sliki'),'the rules of a drag, and slicks');el('introGo').click();t=await met(t);run(5);
     const lamp=()=>el('lights').dataset.on;check(!el('lights').hidden&&lamp()==='wait'&&el('count').hidden,'the lights wait for the handbrake');
     key('Space');run(5);check(lamp()==='red','red');release('Space');run(2);check(lamp()==='wait'&&text('lightsText').includes('Par agru'),'too early');
     key('Space');key('KeyW');for(let i=0;i<100&&lamp()!=='green';i++)run(1);check(lamp()==='green'&&text('speed')==='0'&&!el('shifts').hidden&&el('shifts').dataset.zone==='red','green, still on the handbrake, revs too high');
     release('KeyW');for(let i=0;i<60&&el('shifts').dataset.zone!=='green';i++)run(1);check(el('shifts').dataset.zone==='green'&&text('speed')==='0','the revs fall into the green');key('KeyW');
     release('Space');run(4);check(text('lightsText').startsWith('Reakcija')&&text('lightsText').includes('zaļš starts')&&!el('shifts').hidden,'away');
     const zoneNow=()=>el('shifts').dataset.zone;for(let i=0;i<200&&zoneNow()!=='green';i++)run(1);check(zoneNow()==='green'&&text('gear')==='1','green in first');
     press('KeyQ');run(2);check(text('shiftText')==='Precīzi!','a good change '+text('shiftText'));run(12);check(text('gear')==='2','second');
     press('KeyQ');run(2);check(el('shifts').dataset.mark==='early','too soon');release('KeyW');
     press('KeyO');el('quitRace').click();run(1);check(el('lights').hidden&&el('shifts').hidden,'the lights are gone');
     press('KeyO');[...el('others').children].find(b=>b.textContent.includes('Pusnakts sprints')).click();check(el('introGo').hidden&&!el('introWait').hidden,'night race by day');
     el('introWait').click();check(!el('introGo').hidden,'after dark');el('introGo').click();run(90);check(!el('race').hidden,'night race');
     finish('PASSED');
     })().catch(err=>finish(err.stack));
     return;
   }
   if(mode==='placis'){
     // On the first car lot, open and with some money.
     let t=1;const run=n=>{for(let i=0;i<n;i++)captured(t+=50)},saved=()=>JSON.parse(localStorage.getItem('priekule.karjera')),offers=()=>[...el('offers').children];
     // The car is made behind the panel first, for a few seconds at most.
     const arrives=kind=>{for(const end=performance.now()+9000;localStorage.getItem('priekule.car')!==kind&&performance.now()<end;)run(1);run(2)};
     run(40);check(el('promptText').textContent.includes('Pie Kvantas'),'prompt at the lot');press('KeyE');
     check(!el('shop').hidden&&offers().length===11&&offers()[8].textContent.includes('318ti Compact')&&offers()[8].disabled&&offers()[3].textContent.includes('Golf 3')&&!offers()[4].disabled&&offers()[5].textContent.includes('Passat B6')&&!offers()[5].disabled&&offers()[6].disabled,'what is for sale: '+el('offers').textContent);
     // First a minute in the Bora: it is never his, and meanwhile there are no races.
     el('shopTabs').querySelector('[data-tab=izmeginat]').click();offers()[4].click();for(const end=performance.now()+9000;el('mission').hidden&&performance.now()<end;)run(1);
     check(!el('mission').hidden&&el('missionName').textContent.includes('Bora')&&saved().money===1990&&saved().owned.join()==='xc60,e91'&&localStorage.getItem('priekule.car')==='golf3','a trial drive '+saved().money);
     press('KeyO');check(el('career').hidden&&el('toast').textContent.includes('izmēģinājum'),'no races meanwhile');
     press('KeyE');run(2);check(el('mission').hidden&&el('promptText').textContent.includes('Pie Kvantas')&&saved().money===1990&&saved().owned.join()==='xc60,e91','back at the lot');press('KeyE');
     offers()[4].click();check(saved().money===1990&&offers().every(b=>b.disabled),'not paid before it is there');arrives('bora');check(saved().money===590&&saved().owned.join()==='xc60,e91,bora'&&localStorage.getItem('priekule.car')==='bora'&&el('toast').textContent.includes('VW Bora'),'the Bora is bought '+saved().money);
     press('KeyE');check(offers()[4].disabled&&offers()[4].textContent.includes('jau ir'),'only once');
     // That was the fourth: the next one has to be paid for with one of them, and what it brings counts.
     check(!offers()[3].disabled,'dearer than the purse, but not with a car in part payment');offers()[3].click();
     check(offers().length===6&&offers()[0].disabled&&offers()[0].textContent.includes('Pirkt 5. vietu')&&el('shopSay').textContent.includes('Kuru atdosi')&&saved().money===590,'which one: '+el('offers').textContent);
     offers()[1].click();arrives('golf3t');check(saved().money>0&&saved().money<590&&saved().boxes.map(b=>b.kind).join()==='golf3t,xc60,e91,bora'&&saved().sold.join()==='golf3'&&localStorage.getItem('priekule.car')==='golf3t','the first Golf 3 for the one with grey arches '+saved().money);
     let top=0;key('KeyS');for(let i=0;i<40;i++){run(1);top=Math.max(top,Number(el('speed').textContent))}release('KeyS');check(top>3,'and drives off '+top);
     garages();check([...el('cars').children].find(b=>b.dataset.car==='golf').textContent.match(/Uzvari|Placis/),'the way to the next car');press('KeyK');
     press('KeyO');const list=[...el('shopList').children];check(list.length===10&&!list[9].disabled&&list[9].textContent.includes('Priekules dome')&&!list[8].disabled&&list[8].textContent.includes('Ašās riepas')&&!list[7].disabled&&list[7].textContent.includes('Angārs')&&!list[6].disabled&&list[6].textContent.includes('Pulveris')&&!list[3].disabled&&list[4].disabled&&list[4].textContent.includes('Eduardu'),'the other lots are shut');press('KeyO');
     finish('PASSED');return;
   }
   if(mode==='izputejs'){
     // At the turbo workshop with the Golf and enough money.
     let t=1;const run=n=>{for(let i=0;i<n;i++)captured(t+=50)},saved=()=>JSON.parse(localStorage.getItem('priekule.karjera')),offer=()=>[...el('offers').children].find(b=>b.textContent.startsWith('Taisnais izpūtējs'));
     press('KeyN');run(2);press('KeyE');check(!el('shop').hidden&&offer()&&!offer().disabled&&offer().textContent.includes('1350'),'pipe on offer');
     const icons=[...el('offers').children].map(b=>b.querySelector('svg use')?.getAttribute('href'));
     check(icons.every(id=>id&&el(id.slice(1)))&&icons.includes('#part-konuss')&&icons.includes('#turbo-icon')&&icons.includes('#part-izputejs'),'workshop part icons '+icons);
     offer().click();check(saved().money===3050&&saved().cars.golf.izputejs===true&&offer().textContent.includes('Uzlikts'),'pipe bought');
     const tab=id=>el('shopTabs').querySelector('[data-tab='+id+']').click(),four=()=>[...el('offers').children].find(b=>b.textContent.startsWith('Haldex'));const names=()=>[...el('offers').children].map(b=>b.querySelector('b').textContent).join('|');check(names()==='Uzlabota turbīna|Lielā hibrīdturbīna|Uzlabotas sprauslas|Lielās High-Flow sprauslas|Konusa gaisa filtrs|Apkope un sadauzītā labošana|Taisnais izpūtējs','only what fits the Golf: '+names());tab('piedzina');check(names()==='Haldex vienmēr ieslēgts','the drive has its own category: '+names());check(!four().disabled,'the lock on offer');four().click();check(saved().money===2450&&saved().cars.golf.blokets===true&&four().disabled&&four().textContent.includes('Uzlikts'),'the lock bought');
     // Weight and suspension, only here.
     tab('bremzes');check(names()==='Sporta bremžu kluči|Lielie bremžu diski|Regulējams bremžu balanss','brakes: '+names());
     tab('piekare');check(names()==='Sporta atsperes|Sporta piekare|Resnāki stabilizatori|Regulējamās koilas'&&el('offers').children[1].textContent.includes('2700 €'),'suspension: '+names());
     // The coilovers: bought here, and the slider here is the only way to change the height.
     el('offers').children[3].click();const height=el('offers').querySelector('.height input');check(saved().money===1910&&saved().cars.golf.gaiss&&!!height,'coilovers '+saved().money);
     // The slider asks for one picture of its own beside the loop of the game. Here only the last request is kept.
     const loop=captured;height.value='-10';height.dispatchEvent(new Event('input'));check(captured!==loop,'the slider shows the car');captured(t+=50);captured=loop;
     check(saved().cars.golf.augstums===-10&&el('offers').querySelector('.height').textContent.includes('−'),'down to the road: '+el('offers').querySelector('.height').textContent);
     tab('svars');check(el('offers').children.length===4&&el('shopFacts').textContent.includes('kg'),'weight: '+names());el('offers').children[0].click();
     check(saved().money===860&&saved().cars.golf.salons===true&&el('shopFacts').textContent.includes('−45 kg')&&el('offers').children[0].textContent.includes('✓'),'the seats are out '+el('shopFacts').textContent);
     // Reporting a place: the picture, the tapped spot, the data, and driving goes on.
     check(!document.body.classList.contains('filming'),'no scene between the purchases');press('Escape');run(1);check(!el('shop').hidden&&el('shopSay').textContent.includes('skrūvi'),'he waits for the scene');press('Escape');run(1);check(el('shop').hidden,'a second Esc leaves');press('KeyH');check(getComputedStyle(el('spotButton')).display!=='none','the button stays when the rest is hidden');press('KeyH');el('spotButton').click();
     check(!el('spot').hidden&&el('hud').hidden&&el('spotPicture').width>300,'the picture of the place');const before=el('spotText').textContent,pic=el('spotPicture').getBoundingClientRect();
     const draw=(...line)=>line.forEach(([u,v],i)=>{for(const type of [i?'pointermove':'pointerdown',...i===line.length-1?['pointerup']:[]])el('spotPicture').dispatchEvent(new PointerEvent(type,{pointerId:7,pointerType:'mouse',clientX:pic.left+pic.width*u,clientY:pic.top+pic.height*v}))});
     draw([.5,.85]);el('spotNote').value='Te ir caurums';for(const type of ['input','change'])el('spotNote').dispatchEvent(new Event(type));
     const told=el('spotText').textContent;check(told!==before&&told.includes('Te ir caurums')&&/-?\\d+[.,]\\d+/.test(told)&&/#skats=-?[\\d.]+,-?[\\d.]+,-?[\\d.]+/.test(told),'the data of the place '+told);
     draw([.2,.7],[.4,.7],[.4,.9],[.2,.9],[.2,.71]);const two=el('spotText').textContent;check(two.includes('2. ATZĪME')&&two.includes('laukums')&&two.includes('Apvilktā mala')&&el('spotNote').value===''&&el('spotMarks').children.length===2,'an outline '+two);
     el('spotUndo').click();check(el('spotMarks').children.length===1&&el('spotNote').value==='Te ir caurums'&&!el('spotText').textContent.includes('2. ATZĪME'),'the outline is taken back');
     el('spotIn').click();check(el('spotScale').textContent==='1,6×','closer '+el('spotScale').textContent);
     press('Escape');check(el('overlay').hidden&&!el('hud').hidden,'the panel closes');
     key('KeyW');run(20);release('KeyW');check(Number(el('speed').textContent)>0,'drives with the pipe');
     press('KeyO');check(el('careerParts').textContent.includes('taisnais izpūtējs'),'pipe in the career menu');check(el('careerParts').textContent.includes('4Motion'),'4Motion in the career menu');press('KeyO');
     garages();check([...el('cars').children].find(b=>b.dataset.car==='golf').textContent.includes('4Motion'),'4Motion in the garage');
     finish('PASSED');return;
   }
   if(mode==='stage2'){
     // The Golf 3 at Gatis' with both big parts.
     let t=1;const run=n=>{for(let i=0;i<n;i++)captured(t+=50)},saved=()=>JSON.parse(localStorage.getItem('priekule.karjera')),offer=name=>[...el('offers').children].find(b=>b.textContent.startsWith(name));
     run(2);press('KeyE');check(!offer('Stage 2').disabled&&offer('Čipot'),'both stages on offer');
     offer('Stage 2').click();const n=saved().cars.golf3.stage2;check(n>=30&&n<=45&&saved().money===3800&&saved().cars.golf3.ecu===0,'Stage 2 '+n);
     check(el('shopFacts').textContent.includes('Stage 2 · +'+n+' %')&&el('toast').textContent.includes('bija +7 %')&&el('shopSay').textContent.length>9,'what Gatis says');
     offer('Jaudas stends').click();run(250);const ps=Number(/(\\d+) ZS/.exec(el('dynoPower').textContent)[1]);check(Math.abs(ps-90*(1.21+n/100))<4,'the rolling road '+ps);el('dynoClose').click();run(1);
     press('KeyO');check(el('careerParts').textContent.includes('Stage 2 +'+n)&&el('careerParts').textContent.includes('hibrīdturbīna ✓'),'in the career menu');press('KeyO');
     finish('PASSED');return;
   }
   if(mode==='krasotava'){
     // The rusty Golf 3 at the paint shop.
     let t=1;const run=n=>{for(let i=0;i<n;i++)captured(t+=50)},saved=()=>JSON.parse(localStorage.getItem('priekule.karjera')),offer=name=>[...el('offers').children].find(b=>b.textContent.startsWith(name));
     run(2);press('KeyE');check(!el('shop').hidden&&el('shopName').textContent.includes('Pulveris')&&el('shopTabs').children.length===6&&el('shopBuy').hidden,'the paint shop opens');
     const card=name=>el('offers').querySelector('[aria-label="'+name+'"]'),tab=name=>[...el('shopTabs').children].find(b=>b.textContent===name).click(),pay=()=>{el('shopPay').click();run(2)};
     check(card('Rūpnīcas krāsa').getAttribute('aria-pressed')==='true','no colour chosen yet');
     tab('Remonts');check(el('shopFacts').textContent.includes('25 %'),'the rust is told');offer('Salabot virsbūvi').click();run(2);check(saved().money===4850&&saved().cars.golf3t.rusa<.1&&!el('shop').hidden&&el('overlay').classList.contains('stage'),'rust repaired beside the car '+saved().money);
     check(offer('Salabot virsbūvi').disabled,'nothing left to repair');tab('Krāsa');card('Laima zaļš').click();check(!el('shopBuy').hidden&&el('shopBill').textContent.includes('Laima zaļš')&&!saved().cars.golf3t.krasa&&saved().money===4850,'trying a colour is free');
     // Tried in one tab, it stays while he looks at the next one, and all of it is paid for together.
     tab('Buferi');check(card('Buferi: Rūpnīcas').getAttribute('aria-pressed')==='true'&&card('Buferi: R'),'the kits of a Golf 3');card('Buferi: GTI').click();run(2);check(el('shopBill').children.length===2&&el('shopPay').textContent.includes('1000')&&!saved().cars.golf3t.buferi,'the bill '+el('shopPay').textContent);
     pay();check(saved().money===3850&&saved().cars.golf3t.krasa==='laims'&&saved().cars.golf3t.buferi==='gti'&&!saved().cars.golf.krasa&&!el('shop').hidden&&el('shopBuy').hidden,'painted and dressed '+saved().money);
     card('Buferi: Rūpnīcas').click();pay();check(saved().cars.golf3t.buferi===null&&card('Buferi: GTI').textContent.includes('Tavs'),'the factory bumpers again');card('Buferi: GTI').click();pay();check(saved().money===3850&&saved().cars.golf3t.buferi==='gti','a kit is paid for once');
     tab('Neons');card('Neons: violets').click();pay();check(saved().money===3450&&saved().cars.golf3t.neonkrasa==='violets'&&!el('shop').hidden,'neon fitted '+saved().money);
     card('Neons: zils').click();pay();check(saved().money===3450&&saved().cars.golf3t.neonkrasa==='zils','another colour is free');
     tab('Diski');card('Dizains: Siets').click();run(1);check(!saved().cars.golf3t.dizains&&el('shopBill').textContent.includes('Siets'),'preview only');
     card('Diski: Krāsa').click();card('Disku krāsa: Bronza').click();
     card('Diski: Iznesums').click();const offset=card('Priekšējā ass · iznesums');offset.value=-2;offset.dispatchEvent(new Event('input'));
     const rearOffset=card('Aizmugurējā ass · iznesums');rearOffset.value=3;rearOffset.dispatchEvent(new Event('input'));
     card('Diski: Izmērs').click();card('Diski: +2 collas').click();pay();
     check(saved().cars.golf3t.diskukrasa==='bronza'&&saved().cars.golf3t.iznesums===-2&&saved().cars.golf3t.aizmugure===3,'finish and offset saved');
     check(saved().money===3100&&saved().cars.golf3t.dizains==='siets'&&saved().cars.golf3t.diski===2&&!el('shop').hidden,'bigger wheels fitted '+saved().money);
     card('Dizains: Duets').click();card('Diski: Izmērs').click();card('Diski: rūpnīcas').click();el('shopUndo').click();check(el('shopBuy').hidden&&card('Dizains: Siets').getAttribute('aria-pressed')==='true'&&card('Diski: +2 collas').getAttribute('aria-pressed')==='true','taken back');
     // A sticker: put on, moved with the arrows of the panel and of the keyboard, painted, paid for once, then moved for nothing and taken off.
     tab('Uzlīmes');card('Uzlīme: Klasiskās liesmas').click();run(2);check(el('shopPay').textContent.includes('100')&&!saved().cars.golf3t.uzlimes,'a sticker on trial '+el('shopPay').textContent);
     pay();const first=saved().cars.golf3t.uzlimes;check(saved().money===3000&&first.length===25&&first.startsWith('lab'),'a sticker bought '+saved().money+' '+first);
     card('1. uzlīme: Klasiskās liesmas').click();card('Pabīdīt augšup').click();press('ArrowUp');press('ArrowRight');card('Uzlīmes: Krāsa').click();card('Uzlīmes krāsa: Koši zils').click();pay();
     const second=saved().cars.golf3t.uzlimes;check(saved().money===3000&&parseInt(second.slice(5,7),36)-parseInt(first.slice(5,7),36)===4&&second.slice(3,5)!==first.slice(3,5)&&second.slice(13,19)==='1f4bff','moved and painted for nothing '+second);
     card('1. uzlīme: Klasiskās liesmas').click();card('Noņemt uzlīmi').click();el('shopUndo').click();check(card('1. uzlīme: Klasiskās liesmas')&&el('shopBuy').hidden,'taken back');
     card('1. uzlīme: Klasiskās liesmas').click();card('Noņemt uzlīmi').click();pay();check(saved().cars.golf3t.uzlimes===''&&saved().money===3000,'taken off');
     // Two stickers: the order says which one lies on top, and changing it costs nothing.
     card('Uzlīme: Klasiskās liesmas').click();card('Jauna uzlīme').click();card('Uzlīmes: Līnijas').click();card('Uzlīme: Līnija').click();run(2);check(card('Uzlīmi virs citas').disabled,'the new one is on top');
     card('Uzlīmi zem citas').click();check(card('1. uzlīme: Līnija').getAttribute('aria-pressed')==='true'&&card('Uzlīmi zem citas').disabled&&!card('Uzlīmi virs citas').disabled,'now it is below');
     // Leaving with something unpaid: back, then kept and paid, then dropped.
     press('KeyE');run(1);check(!el('shop').hidden&&!el('shopAsk').hidden&&el('shopKeep').textContent.includes('200'),'asks before leaving '+el('shopKeep').textContent);
     press('Escape');check(!el('shop').hidden&&el('shopAsk').hidden&&card('1. uzlīme: Līnija')&&!el('shopBuy').hidden,'back at the counter');
     press('Escape');el('shopKeep').click();run(1);check(el('shop').hidden&&saved().money===2800&&saved().cars.golf3t.uzlimes.length===50&&saved().cars.golf3t.uzlimes.startsWith('sab'),'kept and paid '+saved().money);
     // A colour of his own: mixed for the car, kept, there for the stickers too, and thrown out again.
     press('KeyE');run(1);tab('Krāsa');const count=()=>el('offers').querySelectorAll('.swatches button').length,keep=()=>el('offers').querySelector('.keepColour'),had=count();
     const red=card('Sarkans');red.value=18;red.dispatchEvent(new Event('change'));const code=keep().textContent.slice(-7);keep().click();
     check(saved().krasas.join()===code.toLowerCase()&&card('Mana krāsa '+code)?.getAttribute('aria-pressed')==='true'&&count()===had&&!card('Vecā zelta')&&keep().textContent.includes('Izdzēst'),'a colour kept '+saved().krasas+' '+code);
     card('Rūpnīcas krāsa').click();check(keep().disabled,'no colour in hand');card('Mana krāsa '+code).click();check(el('shopBill').textContent.includes(code),'and used again');
     tab('Uzlīmes');card('1. uzlīme: Līnija').click();card('Uzlīmes: Krāsa').click();card('Uzlīmes krāsa: Mana krāsa '+code).click();check(keep().textContent.includes('Izdzēst '+code),'for a sticker as well');
     keep().click();check(saved().krasas.length===0&&!card('Uzlīmes krāsa: Mana krāsa '+code)&&keep().textContent.includes('Saglabāt'),'thrown out');el('shopUndo').click();press('KeyE');run(1);check(el('shop').hidden&&saved().money===2800,'nothing was bought');
     press('KeyE');run(1);tab('Krāsa');card('Rūpnīcas krāsa').click();press('KeyE');check(!el('shopAsk').hidden,'asks again');el('shopDrop').click();run(2);check(el('shop').hidden&&saved().cars.golf3t.krasa==='laims'&&saved().money===2800,'leaves without paying for what he only tried');
     let top=0;key('KeyS');for(let i=0;i<40;i++){run(1);top=Math.max(top,Number(el('speed').textContent))}release('KeyS');check(top>3,'drives on '+top);
     finish('PASSED');return;
   }
   if(mode==='riepas'){
     // The Golf 3 in the yard of the tyre workshop: two summer sets, back to the factory one, and the studs.
     let t=1;const run=n=>{for(let i=0;i<n;i++)captured(t+=50)},saved=()=>JSON.parse(localStorage.getItem('priekule.karjera')),offer=name=>[...el('offers').children].find(b=>b.textContent.startsWith(name));
     run(2);press('KeyE');check(!el('shop').hidden&&el('shopName').textContent.includes('Ašās riepas')&&el('shopFacts').textContent.includes('rūpnīcas riepas'),'the tyre workshop opens');
     check(!offer('Rūpnīcas riepas')&&!offer('Sporta riepas').disabled,'nothing to swap yet');
     offer('Sporta riepas').click();check(saved().money===3800&&saved().cars.golf3.riepas==='sporta'&&offer('Sporta riepas').disabled&&el('shopFacts').textContent.includes('+8 %'),'sports tyres '+saved().money);
     offer('Trases riepas').click();check(saved().money===2300&&saved().cars.golf3.riepas==='trases'&&el('shopFacts').textContent.includes('+16 %'),'semi-slicks '+saved().money);
     offer('Rūpnīcas riepas').click();check(saved().money===2300&&saved().cars.golf3.riepas===null&&saved().cars.golf3.trases,'the factory set again');
     offer('Sporta riepas').click();offer('Radžotās ziemas riepas').click();check(saved().money===1400&&saved().cars.golf3.riepas==='sporta'&&saved().cars.golf3.radzes,'swapped for free, studs bought '+saved().money);
     check(!el('offers').querySelector('.height')&&![...el('offers').children].some(b=>/koilas|piekare/i.test(b.textContent)),'no coilovers here');press('KeyE');run(1);
     press('KeyO');check(el('careerParts').textContent.includes('sporta riepas · radžotās ziemas riepas'),'in the career menu');press('KeyO');
     let top=0;key('KeyS');for(let i=0;i<40;i++){run(1);top=Math.max(top,Number(el('speed').textContent))}release('KeyS');check(top>3,'drives on '+top);
     finish('PASSED');return;
   }
   if(mode==='garazas'){
     // The Bora stands in the first garage: look round from there, take the Golf 3, then swap back.
     let t=1;const run=n=>{for(let i=0;i<n;i++)captured(t+=50)},saved=()=>JSON.parse(localStorage.getItem('priekule.karjera')),here=()=>el('stalls').dataset.car,
      boxes=()=>saved().boxes.map(b=>b?b.kind+(b.nose?'+':''):'-').join(' ');
     run(3);check(el('promptText').textContent==='Atstāt auto · 1. vieta','the prompt inside: '+el('promptText').textContent);
     press('KeyE');check(boxes()==='bora+ golf3 golf -'&&!el('stalls').hidden&&here()==='bora'&&el('stallGo').textContent.includes('Izbraukt'),'parked: '+boxes()+' '+here());
     const wide=el('stallWide');wide.click();run(1);check(wide.getAttribute('aria-pressed')==='true'&&here()==='bora','all bays at once');wide.click();
     const studio=el('stallStudio'),lit=()=>studio.getAttribute('aria-pressed')==='true';
     studio.click();run(1);check(lit()&&here()==='bora','studio shows the parked Bora');
     studio.click();check(!lit(),'back to the same garage');
     studio.click();
     press('ArrowRight');run(25);check(!lit()&&here()==='golf3'&&el('stallNo').textContent==='2. vieta','the next garage');
     // Finish the camera pan, but leave before PAN + READY. Adding 25 steps of .05 can exceed 1.25
     // and start building the very Golf that the quick-choice check below needs to be unprepared.
     press('ArrowRight');run(16);
     check(here()==='golf'&&el('stallInfo').textContent.includes('Laima zaļš')&&el('stallInfo').textContent.includes('turbīna'),'the garage remembers: '+el('stallInfo').textContent);
     press('ArrowRight');check(here()===''&&el('stallGo').disabled&&el('stallSell').hidden&&studio.hidden,'an empty one');
     press('ArrowRight');run(25);check(here()===''&&el('stallNo').textContent==='5. vieta'&&!el('stallGo').disabled&&el('stallGo').textContent.includes('Pirkt'),'a garage to build: '+el('stallGo').textContent);
     press('ArrowRight');check(here()==='bora','round and round');
     // The first press on the sale only asks, and going on takes the question back.
     press('ArrowRight');press('KeyX');check(el('stallSell').textContent.includes('Tiešām')&&saved().money===5000,'asks first');press('ArrowRight');press('ArrowLeft');check(!el('stallSell').textContent.includes('Tiešām'),'forgotten');
     press('KeyX');press('KeyX');check(saved().money>5000&&saved().sold.join()==='golf3'&&boxes()==='bora+ - golf -','sold: '+saved().money+' '+boxes());
     // GPU preparation uses real time, unlike the simulated frames of the drive.
     function exitSpeed(){
      const speed=()=>Number(el('speed').textContent);
      for(const end=performance.now()+9000;!speed()&&performance.now()<end;)run(1);
      let top=speed();for(let i=0;i<75;i++){run(1);top=Math.max(top,speed())}
      return top;
     }
     // Take the Golf before its preview starts. Changing places must cancel that request.
     press('ArrowRight');press('Enter');
     check(!el('stalls').hidden&&localStorage.getItem('priekule.car')==='bora','a quick choice does not build the whole car on the key press');
     press('ArrowLeft');run(3);
     check(!el('stalls').hidden&&localStorage.getItem('priekule.car')==='bora'&&here()==='','leaving the selected place cancels the exit');
     press('ArrowRight');press('Enter');let top=exitSpeed();
     check(el('stalls').hidden&&localStorage.getItem('priekule.car')==='golf'&&top>5&&el('speed').textContent==='0','the Golf rolls out '+top);
     garages();const [first]=el('cars').children,bora=el('cars').querySelector('[data-car=bora]');check(bora.textContent.includes('1. vieta')&&first.textContent.includes('atpirkt par 850 €')&&!first.disabled,'the list says where: '+first.textContent);
     first.click();check(!el('stalls').hidden&&here()==='golf3'&&boxes()==='bora+ golf3 golf -','bought back: '+boxes());
     press('Escape');check(el('stalls').hidden&&localStorage.getItem('priekule.car')==='golf','back in the Golf');run(1);
     press('KeyE');check(!el('stalls').hidden&&here()==='golf','from the forecourt');press('ArrowLeft');press('ArrowLeft');press('Enter');
     top=exitSpeed();
     check(boxes()==='bora+ golf3 golf -'&&localStorage.getItem('priekule.car')==='bora'&&top>5&&el('speed').textContent==='0','rolled out: '+boxes()+' '+top);
     check(saved().cars.golf.krasa==='laims'&&saved().cars.golf.turbo===true&&saved().cars.bora.ecu===7,'nothing is lost');
     top=0;key('KeyS');for(let i=0;i<40;i++){run(1);top=Math.max(top,Number(el('speed').textContent))}release('KeyS');check(top>3,'drives on '+top);
     press('KeyK');run(3);check(el('stallCapacity').textContent==='Angārs 4/20','four places at first');
     press('Enter');top=exitSpeed();
     check(el('stalls').hidden&&top>5&&localStorage.getItem('priekule.car')==='bora','driving out in the same car');
     // A fifth space for money.
     const had=saved().money;press('KeyK');check(el('stalls').hidden===false,'looking round');press('ArrowLeft');run(25);press('Enter');run(3);
     check(saved().money===had-1000&&saved().boxes.length===5&&el('stallNo').textContent==='5. vieta'&&el('stallName').textContent==='Brīva vieta','built: '+saved().money+' '+boxes());
     press('ArrowRight');check(el('stallGo').textContent.includes('1250')||el('stallGo').textContent.includes('1 250'),'the next one costs more: '+el('stallGo').textContent);
     // The car he drives: the next one is made first, then he sits in it.
     for(let i=0;i<9&&here()!=='bora';i++)press('ArrowRight');run(1);const purse=saved().money;press('KeyX');run(1);press('KeyX');
     for(const end=performance.now()+9000;saved().money===purse&&performance.now()<end;)run(1);
     check(saved().money>purse&&saved().sold.join()==='bora'&&localStorage.getItem('priekule.car')==='golf3'&&!el('stalls').hidden,'his own car is sold: '+boxes()+' '+localStorage.getItem('priekule.car'));
     press('Escape');run(2);
     for(let i=0;i<115&&!el('stalls').hidden;i++)run(1);check(el('stalls').hidden,'back on the road');
     finish('PASSED');return;
   }
   if(mode==='kompresors'){
     // The Mercedes at the turbo workshop.
     let t=1;const run=n=>{for(let i=0;i<n;i++)captured(t+=50)},saved=()=>JSON.parse(localStorage.getItem('priekule.karjera')),names=()=>[...el('offers').children].map(b=>b.querySelector('b').textContent).join('|'),last=()=>[...el('offers').children].at(-1);
     press('KeyN');run(2);press('KeyE');check(!el('shop').hidden,'the workshop takes the Mercedes without a drive: '+el('toast').textContent);
     check(names()==='Rūpnīcas kompresors|Lielās High-Flow sprauslas|Konusa gaisa filtrs|Apkope un sadauzītā labošana|Taisnais izpūtējs','only what fits the Mercedes: '+names());
     el('offers').children[0].click();check(saved().money===4000&&saved().cars.cls500.kompresors===true&&!saved().cars.golf.kompresors&&el('offers').children[0].textContent.includes('Uzlikts'),'supercharger bought');
     last().click();check(saved().money===2300&&saved().cars.cls500.izputejs===true&&!saved().cars.golf.izputejs,'pipe for the Mercedes alone');
     press('Escape');press('Escape');press('KeyO');check(el('careerParts').textContent.includes('kompresors ✓')&&!el('careerParts').textContent.includes('turbīna'),'supercharger in the career menu');press('KeyO');
     // Another car from the garage is served at once as well.
     garages();[...el('cars').children].find(b=>b.dataset.car==='golf').click();check(!el('stalls').hidden&&el('stalls').dataset.car==='golf','the list leads to its garage');
     press('Enter');
     // Wait for the model before skipping the roll-out. While the hangar is open E still means "take".
     for(const end=performance.now()+9000;!el('stalls').hidden&&performance.now()<end;)run(1);
     check(localStorage.getItem('priekule.car')==='golf'&&el('stalls').hidden,'in the Golf');
     run(4);press('KeyE');run(2);
     // The row of garages stays by the paint shop. Return to H.G. in the Golf.
     press('KeyM');el('address').value='HG';el('find').requestSubmit();el('racePop').lastChild.click();run(2);
     check(!el('shop').hidden&&names().includes('Taisnais izpūtējs')&&!names().includes('kompresors'),'the Golf has its own list: '+names()+el('toast').textContent);
     [...el('offers').children].find(b=>b.textContent.startsWith('Taisnais izpūtējs')).click();check(saved().money===950&&saved().cars.golf.izputejs===true,'pipe for the Golf');
     press('Escape');press('Escape');let top=0;key('KeyS');for(let i=0;i<40;i++){run(1);top=Math.max(top,Number(el('speed').textContent))}release('KeyS');check(top>3,'drives on, a wall is ahead: '+top);
     finish('PASSED');return;
   }
   if(mode==='pults'){
     // A pretend gamepad and no keys: the workshop, a short race, the menus, and the pad unplugged at speed.
     let t=1,plugged=true;const run=n=>{for(let i=0;i<n;i++)captured(t+=50)},text=id=>el(id).textContent;
     const pad={id:'Xbox (STANDARD GAMEPAD)',index:0,connected:true,mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))};
     navigator.getGamepads=()=>[plugged?pad:null,null];
     const N={a:0,b:1,x:2,y:3,rb:5,lt:6,rt:7,view:8,menu:9,up:12,down:13,left:14,right:15};
     const set=(n,v)=>{pad.buttons[N[n]]={pressed:v>0,value:v}},hit=(...l)=>{for(const n of l){set(n,1);run(1);set(n,0);run(1)}},aim=()=>document.querySelector('.aim');
     run(2);check(!document.body.classList.contains('pad'),'an idle pad changes nothing');
     hit('y');check(document.body.classList.contains('pad')&&text('toast')==='Vadītāja vieta','camera');hit('y','y');
     hit('x');check(!el('shop').hidden&&aim()?.textContent.startsWith('Čipot'),'workshop');
     hit('down');check(aim().textContent.startsWith('Jaudas stends')&&getComputedStyle(aim()).outlineStyle==='solid','the mark moves and shows');
     hit('a');run(30);check(!el('dyno').hidden,'dyno');hit('b');check(el('dyno').hidden,'leaves the dyno');
     hit('up');check(!el('career').hidden&&aim()===el('blacklist').children[0],'career');
     hit('a');run(1);check(aim()===el('events').children[0],'the boss, who wants his races first');hit('b');run(1);check(!el('career').hidden&&aim()===el('blacklist').children[0],'back to the ten');
     const course=()=>{for(let i=0;i<4&&aim()!==el('events').children[2];i++)hit('down')};hit('a');run(1);course();check(aim()===el('events').children[2],'the third of his races');
     hit('a');check(!el('intro').hidden&&aim()===el('introGo'),'introduction');
     hit('b');check(!el('career').hidden&&el('intro').hidden,'one step back');
     // Always the same race: with other dice an opponent now and then pushes the car off the road, and nobody steers here.
     const dice=Math.random;Math.random=()=>.5;
     course();hit('a','a');Math.random=dice;check(!el('race').hidden&&!el('count').hidden,'countdown');
     set('rt',1);run(20);check(text('speed')==='0','held on the grid');
     // Both cars he may sit in here have a leak from the start. Where it is repaired is told once, but not in a race.
     const free=()=>{el('toast').classList.remove('visible');run(2);return text('toast').includes('Pirmais bojājums')},told=()=>JSON.parse(localStorage.getItem('priekule.karjera')).remonts===true;
     check(el('lamps').querySelector('.warn')&&!told()&&!free()&&!told(),'no word about the fault in a race: '+localStorage.getItem('priekule.car')+' '+text('toast'));
     for(let i=0;i<400&&el('results').hidden;i++)run(1);set('rt',0);
     check(!el('results').hidden&&text('resultsOrder').includes('Tu')&&!text('resultsOrder').includes('nefinišēja'),'finished the race '+el('results').hidden+text('resultsTitle')+text('resultsOrder')+text('raceTimer')+' '+text('speed')+text('raceInfo')+text('distance'));
     run(1);check(aim()?.textContent==='Braukt tālāk','results');
     hit('rb');run(1);check(!el('resultsTimes').hidden&&el('resultsMain').hidden&&aim()?.textContent==='Braukt tālāk','the ten best with RB '+aim()?.textContent);
     hit('rb');run(1);check(el('resultsTimes').hidden&&!el('resultsMain').hidden&&aim()?.textContent==='Braukt tālāk','and the result again');
     hit('left');check(aim()===el('resultsCareer'),'to the left');hit('a');check(!el('career').hidden,'career from the results');hit('b');check(el('overlay').hidden,'closed');
     const waits=()=>{el('toastText').textContent='';for(let i=0;i<250;i++)if(free())return true;return false};
     check(waits()&&!told(),'after it he hears where it is repaired: '+text('toast'));check(waits()&&!told(),'again when something took its place');run(70);check(told(),'he has read it');check(!waits(),'only once');
     hit('menu');check(!el('menu').hidden&&aim().matches('[data-close]'),'pause on resume');
     hit('down');check(aim()===el('goSettings'),'settings just below resume with the pad');
     hit('a');check(!el('settings').hidden&&el('padHelp').open&&el('padHelp').getClientRects().length>0,'pad help is open');
     const slot=(id,n=0)=>el('padList').querySelector('[data-action='+id+']').querySelectorAll('button')[n];
     for(let i=0;i<40&&aim()!==slot('camera');i++)hit(aim().closest('#padList')?'left':'down','down');check(aim()===slot('camera'),'the list of buttons can be reached '+aim()?.textContent);
     hit('a');check(slot('camera').textContent==='…','waits for a button');hit('x');check(slot('camera').textContent==='X'&&slot('enter').textContent==='Y'&&aim()===slot('camera')&&text('padSay').includes('tagad: Y')&&document.querySelector('#prompt .onpad').textContent==='Y','they change places '+text('padSay'));
     slot('map').click();hit('a');check(slot('map').textContent==='A'&&slot('hand').textContent==='View'&&!el('settings').hidden,'A for the map');slot('gas',1).click();hit('menu');check(slot('gas',1).textContent==='+'&&!el('settings').hidden,'Menu only stops the waiting');
     hit('menu');check(el('overlay').hidden,'on the road');hit('x');check(text('toast')==='Vadītāja vieta'&&el('shop').hidden,'the camera is on X '+text('toast'));hit('x','x');
     hit('a');check(!el('map').hidden,'A opens the map');hit('b');check(el('map').hidden,'and B closes it');
     hit('menu');el('goSettings').click();run(1);el('padReset').click();check(slot('camera').textContent==='Y'&&slot('map').textContent==='View'&&el('padReset').hidden,'the usual buttons again');
     hit('b','down');check(aim()===el('goSettings'),'back to the pause menu and down');hit('down');check(aim()===el('goCareer'),'then the blacklist');hit('down');check(aim()===el('goGarage'),'the garage is next');
     hit('a');check(el('overlay').hidden&&!el('stalls').hidden&&el('stalls').dataset.car==='golf3','the garages, first the own car');hit('right');const next=el('stalls').dataset.car;hit('left');check(next!=='golf3'&&el('stalls').dataset.car==='golf3','to the next car and back');
     hit('y');check(!el('garage').hidden&&aim().dataset.car==='golf3','the seasons and the list, at the own car');hit('b');check(el('overlay').hidden&&!el('stalls').hidden,'back to the garages');hit('b');check(el('stalls').hidden&&el('overlay').hidden,'resume');
     hit('view');check(!el('map').hidden&&aim()?.matches('#legend summary'),'map');
     // No panel of the pause has a list to choose from, so one is put above the legend of the map.
     const list=document.createElement('select');for(let i=0;i<5;i++)list.add(new Option('Vieta '+i,i));el('legend').before(list);
     hit('up');check(aim()===list,'a list '+(aim()?.outerHTML||'').slice(0,90));
     hit('a','down','down');check(list.selectedIndex===2,'chooses in a list');hit('b');check(list.selectedIndex===0&&!el('map').hidden,'gives it up');
     hit('menu');
     hit('view');el('destinations').children[0].click();run(1);check(el('racePop').contains(aim())&&!el('map').hidden,'the mark goes to the card');hit('b');check(el('racePop').hidden&&!el('map').hidden,'B closes the card first');el('destinations').children[0].click();el('racePop').lastChild.click();run(1);set('rt',.6);pad.axes[0]=.38;run(50);const fast=Number(text('speed'));check(fast>5,'drives on part of the throttle '+fast);
     plugged=false;run(1);check(!el('menu').hidden&&!el('padLost').hidden&&!document.body.classList.contains('pad'),'unplugged: pause');
     press('Escape');run(60);check(Number(text('speed'))<fast,'nothing stays pressed');
     // On that drive from Zviedru vārti lies the first cap: its card stops the game, and the golden button goes on.
     check(!el('caps').hidden&&text('capsTitle')==='Pirmais korķis!'&&text('capsCount')==='1 / 24'&&JSON.parse(localStorage.getItem('priekule.karjera')).korki.join()==='0','the first cap '+text('capsTitle')+localStorage.getItem('priekule.karjera').slice(0,200));
     plugged=true;set('rt',0);pad.axes[0]=0;run(3);check(aim()===el('capsGo'),'the pad is at the button '+aim()?.id);hit('a');check(el('caps').hidden&&el('overlay').hidden,'on the road again');hit('y');check(document.body.classList.contains('pad'),'plugged in again');
     key('KeyW');run(1);check(!document.body.classList.contains('pad'),'the keyboard takes over');release('KeyW');
     // The same panels with the keys alone.
     const keysTo=(...l)=>{for(const k of l){press(k);run(1)}};
     keysTo('Escape');check(!aim()&&!el('menu').hidden,'nothing is marked in the pause menu at first');keysTo('ArrowDown');check(aim()?.matches('#menu [data-close]'),'the first arrow marks resume');
     keysTo('ArrowDown');check(aim()===el('goSettings'),'settings just below resume with the keyboard');
     keysTo('ArrowDown','ArrowDown');check(aim()===el('goGarage'),'arrows move the mark');
     keysTo('Enter');check(!el('stalls').hidden&&el('overlay').hidden,'Enter opens the garages');
     keysTo('KeyG');check(!el('garage').hidden&&aim()?.dataset.car==='golf3','the list of cars');
     keysTo('Backspace');check(el('garage').hidden&&!el('stalls').hidden,'Backspace goes one step back');keysTo('Backspace');check(el('stalls').hidden,'and out');keysTo('Escape');
     el('goSettings').click();document.querySelector('#settingsTabs [data-tab=grafika]').click();run(1);for(let i=0;i<13&&aim()!==el('motionBlur');i++)keysTo('ArrowDown');
     const blurred=el('motionBlur').valueAsNumber;keysTo('ArrowLeft');check(aim()===el('motionBlur')&&el('motionBlur').valueAsNumber===blurred-5,'arrows change a slider, the mark is on '+(aim()?.id||aim()?.textContent));keysTo('ArrowRight');
     keysTo('Escape','Escape');check(el('overlay').hidden,'Escape closes');
     keysTo('KeyM','ArrowUp');check(aim()===list,'up to the list '+aim()?.id);
     keysTo('Enter','ArrowDown','ArrowDown');check(list.selectedIndex===2,'arrows choose in a list '+aim()?.id);
     keysTo('Escape');check(list.selectedIndex===0&&!el('map').hidden,'Escape gives the list up');list.remove();keysTo('Escape');check(el('overlay').hidden,'closed');
     window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyO'}));run(1);const kept=aim();
     window.dispatchEvent(new KeyboardEvent('keydown',{code:'ArrowUp',repeat:true}));run(1);check(kept&&aim()===kept,'a key held since the drive does nothing');keysTo('KeyO');
     finish('PASSED');return;
   }
   if(mode==='sture'){
     // A pretend wheel base: shown to the game part by part, then driven with the paddles.
     let t=1,plugged=true;const run=n=>{for(let i=0;i<n;i++)captured(t+=50)},text=id=>el(id).textContent;
     const base={id:'MOZA R3 Base (Vendor: 346e Product: 0005)',index:0,connected:true,mapping:'',axes:[0,0,-1,0,0,-1],buttons:Array.from({length:32},()=>({pressed:false,value:0}))};
     navigator.getGamepads=()=>[plugged?base:null];
     const push=(i,v)=>{base.buttons[i]={pressed:!!v,value:v}},axis=(i,v)=>{base.axes[i]=v;run(16)};
     run(2);press('Escape');el('goSettings').click();el('goWheel').click();run(1);check(!el('wheel').hidden&&text('wheelFound').includes('MOZA R3 Base'),'wheel found');
     el('wheelStart').click();run(16);check(text('teachName')==='Stūre','asks for the wheel');
     axis(0,1);check(text('teachSay').includes('taisni'),'asks to straighten');axis(0,0);check(text('teachName')==='Gāze','asks for the throttle');
     axis(2,1);axis(2,-1);axis(5,1);axis(5,-1);check(text('teachName')==='Sajūgs','asks for the clutch');el('teachSkip').click();run(2);
     push(12,1);run(2);push(12,0);run(2);push(13,1);run(2);push(13,0);run(2);
     check(text('teachName').startsWith('1. pārnesums'),'asks for the lever');el('teachSkip').click();run(1);check(text('teachName')==='Rokasbremze','no lever, no more gears');el('teachSkip').click();run(1);
     check(!el('wheelList').hidden&&text('gearState')==='Manuālā'&&localStorage.getItem('priekule.sture').includes('"b":12'),'remembered, manual gearbox on');
     base.axes[0]=-.5;run(1);check(el('wheelParts').querySelector('u').style.transform.includes('-25'),'the bar follows the wheel');base.axes[0]=0;
     check(text('forceGo')==='Ieslēgt spēku'&&el('forceRow').hidden,'force is off at first');press('Escape');el('start').click();base.axes[2]=1;run(50);check(text('gear')==='1'&&Number(text('speed'))>5,'drives in first '+text('speed'));
     push(12,1);run(2);push(12,0);run(12);check(text('gear')==='2','paddle up '+text('gear'));
     push(13,1);run(2);push(13,0);run(12);check(text('gear')==='1','paddle down '+text('gear'));
     plugged=false;run(1);check(!el('menu').hidden&&!el('padLost').hidden,'unplugged: pause');
     press('Escape');press('KeyR');run(3);press('KeyZ');run(1);press('KeyZ');key('KeyW');run(50);release('KeyW');check(text('gear')==='R'&&Number(text('speed'))>1,'reverse with the keys '+text('gear')+text('speed'));
     press('KeyY');run(2);key('KeyW');run(50);release('KeyW');check(text('gear')!=='R'&&text('gearState')==='Automātiskā','automatic again');
     // The force: found out by a small push, there in a bend and gone in the pause.
     (async()=>{
      const later=ms=>new Promise(r=>setTimeout(r,ms)),w=ffbWheel;plugged=true;base.axes=[0,0,-1,0,0,-1];run(3);press('KeyR');run(3);
      press('Escape');el('goSettings').click();el('goWheel').click();axis(0,.02);axis(0,0);w.turn=v=>base.axes[0]-=v*.2;el('forceGo').click();
      for(let i=0;i<100&&text('forceGo')!=='Izslēgt';i++)await later(50);
      check(text('forceSay').startsWith('Ieslēgts.')&&!el('forceRow').hidden,'force on: '+text('forceSay'));check(JSON.parse(localStorage.getItem('priekule.speks')).way===-1,'turned round');
      check(w.level===0&&!w.running,'quiet in the panel');w.turn=null;base.axes[0]=0;
      press('Escape');if(!el('overlay').hidden)press('Escape');check(el('overlay').hidden,'drives');
      const roll=async n=>{for(let i=0;i<n;i++){run(1);await 0;await 0;await 0;await 0;await 0;await 0}};
      base.axes[2]=1;await roll(60);base.axes[0]=.2;await roll(8);check(Number(text('speed'))>10&&w.running&&w.level>.02,'pulls back in a right bend, way -1: '+[text('speed'),w.level,w.running]);
      key('Space');let held=true,pull=0;for(let i=0;i<12;i++){await roll(1);held&&=w.running;pull=Math.max(pull,Math.abs(w.level))}check(held&&pull>.02,'the space bar is a handbrake, the force stays: '+[pull,held]);release('Space');await roll(2);
      press('Escape');run(1);await later(20);check(w.level===0&&!w.running,'no force in the pause');
      const n=w.sent;run(20);await later(20);check(w.sent===n,'silent in the pause');
      finish('PASSED');
     })().catch(err=>finish(err.stack));
     return;
   }
   if(mode!=='test')return;
   check(!el('updates').hidden&&!el('overlay').hidden&&el('hud').hidden,'new version opens after loading');
   check(el('updateVersion').textContent==='v${updates[0].version}'&&el('updateList').querySelector('h2').textContent===${JSON.stringify(updates[0].title)},'latest version first');
   check(document.activeElement===el('updateGo')&&el('updateGo').getBoundingClientRect().bottom<=innerHeight,'continue in sight');
   el('updateGo').click();check(el('overlay').hidden&&localStorage.getItem('priekule.versija')==='${updates[0].version}','update seen');
   press('KeyI');check(!el('updates').hidden&&el('updateList').querySelectorAll('details:not(.days)').length===${byDay(updates)[0].list.length-1},'only the latest day is listed');
   const earlier=el('updateList').querySelector('.days');earlier.querySelector('summary').click();check(earlier.querySelectorAll('.day').length===${byDay(updates).length-1},'earlier days');
   const day=earlier.querySelector('.day');day.querySelector('summary').click();check(day.querySelectorAll('details').length===${byDay(updates)[1].list.length},'releases of an earlier day');
   press('KeyI');check(el('overlay').hidden,'resume with I');
   // Steer into the yield sign on the right of Vaiņodes iela. Check
   // the impact before reaching the pedestrian railing just behind it.
   // Steered for 0.55 s the car only just reached it; around 0.68 s it hits it with room on both sides.
   captured(1);key('KeyW');captured(501);key('KeyD');captured(1181);
   release('KeyD');captured(1701);captured(2301);release('KeyW');
   check(Number(el('speed').textContent)>0,'drive after sign impact');
   press('KeyB');check(el('toast').textContent.startsWith('Atjaunoti ceļmalas objekti'),'real collision and reset');
   press('KeyB');check(el('toast').textContent.startsWith('Visi ceļmalas objekti'),'no ghost collision');
   press('KeyJ');check(el('toast').textContent==='Brauciena skaitītājs atiestatīts','trip reset after collision');
   const ids=['golf3','zigulis','twingo','golf3t','bora','b6','e36ti','civic','passat','xc60','e91','e36','a4','bmw','golf','tt','e91d','audi80','e46t','s4','e39','gsx','gc8','e90','superb','m5e60','m4','c5','g63','cls500'];
   garages();check(!el('garage').hidden&&el('cars').children.length===ids.length,'garage');
   check(el('cars').children[ids.indexOf('golf3t')].getAttribute('aria-pressed')==='true','saved car is used');
   // Only four at a time: each one that waits outside takes the place of the one driven before it.
   const boxes=()=>JSON.parse(localStorage.getItem('priekule.karjera')).boxes?.map(b=>b?.kind)||[last];let last='golf3t';
   for(const i of [3,0,1,2,4,5,6,7,8,9,10,11,13,14,15,16,17,18,19,20,21,22,23,12]){
     if(el('garage').hidden)garages();
     el('cars').children[i].click();captured(2310+i);
     check(el('overlay').hidden&&el('stalls').dataset.car===ids[i],'look at car '+i+' '+el('stalls').dataset.car);
     if(el('stallNo').textContent.includes('Gaida')){
       press('Enter');check(el('stallSay').textContent.includes('kuru auto pārdot'),'which one to sell for car '+i);
       while(el('stalls').dataset.car!==last)press('ArrowRight');
       press('Enter');check(el('stallGo').textContent.includes('Tiešām')&&boxes().includes(last),'asks first');
       // The new car is made first, for a few seconds at most.
       press('Enter');for(const end=performance.now()+9000;boxes().includes(last)&&performance.now()<end;)captured(2310+i);
       check(el('stalls').dataset.car===ids[i]&&boxes().includes(ids[i])&&!boxes().includes(last)&&boxes().length===4,'sold and replaced '+boxes());
     }
     press('Enter');press('KeyE');captured(2311+i);last=ids[i];
     check(el('stalls').hidden&&localStorage.getItem('priekule.car')===ids[i],'choose car '+i);
     if(!['golf3t','passat','e36'].includes(ids[i])){
       press('KeyR');captured(2350);key('KeyW');captured(2850);captured(3350);release('KeyW');
       check(Number(el('speed').textContent)>0,'drive '+ids[i]);
       press('KeyC');captured(3400);press('KeyC');captured(3450);press('KeyC');
     }
   }
   press('KeyM');el('destinations').children[0].click();el('racePop').lastChild.click();captured(2401);
   // Google is only for the tools, no key opens it.
   let link='';window.open=url=>link=url;press('KeyG');press('KeyV');
   check(!link&&el('overlay').hidden&&!document.querySelector('iframe'),'no Google view');
   press('KeyM');check(!el('map').hidden,'map');
   check(el('destinations').children.length===18,'landmarks');
   el('destinations').children[7].click();el('racePop').lastChild.click();captured(.6);
   check(el('overlay').hidden&&el('street').textContent==='Priekules lidlauks','start on the runway');
   checkBlur();
   press('KeyM');
   el('destinations').children[1].click();check(!el('mapCard').hidden&&/km|m$/.test(el('racePop').querySelector('dd').textContent),'the card of a place');el('racePop').querySelector('button').click();check(el('overlay').hidden&&el('toast').textContent.includes('Mērķis'),'a goal of his own');press('KeyM');
   el('address').value='Vaiņodes iela';el('find').requestSubmit();check(el('racePop').textContent.includes('Vaiņodes iela')&&el('racePop').textContent.includes('851 m'),'a street and its registered length '+el('racePop').textContent);
   for(const street of ['Baznīcas iela','Aizputes iela']){
     el('address').value=street;el('find').requestSubmit();el('racePop').lastChild.click();captured(.65);
     check(el('overlay').hidden&&el('street').textContent===street,'start on a street '+street+' '+el('street').textContent);
     press('KeyM');
   }
   check(el('houses').options.length===1013+22+19+44,'address count');
   el('address').value='mezupes pamatskola';el('find').requestSubmit();
   check(el('racePop').textContent.includes('Mežupes pamatskola'),'school without diacritics');
   el('address').value='purmsati darza 8';el('find').requestSubmit();
   check(el('racePop').textContent.includes('Purmsāti, Dārza iela 8'),'village address without diacritics');
   el('address').value='bunka liela 5';el('find').requestSubmit();
   check(el('racePop').textContent.includes('Bunka, Lielā iela 5'),'Bunka address without accents');
   el('address').value='Bunkas dome';el('find').requestSubmit();
   check(el('racePop').textContent.includes('Bunkas dome pie kultūras nama'),'Bunka landmark');
   el('address').value='Gramzda Meza 3';el('find').requestSubmit();
   check(el('racePop').textContent.includes('Gramzda, Meža iela 3'),'Gramzda address');
   el('address').value='Aizputes 16';el('find').requestSubmit();el('racePop').lastChild.click();captured(.75);
   check(el('overlay').hidden&&el('street').textContent==='Aizputes iela'&&el('toast').textContent.includes('Aizputes iela 16'),'address start');
   press('KeyM');
   check(el('full').width>300,'canvas');el('plus').click();el('minus').click();
   el('destinations').children[1].click();el('racePop').lastChild.click();check(el('overlay').hidden,'go to church');
   press('KeyC');{const t=landed(1);captured(t+1);key('KeyW');captured(t+600);release('KeyW')} // the clutch takes a moment
   check(Number(el('speed').textContent)>0,'accelerate');
   check(el('street').textContent!=='Vaiņodes iela'&&el('street').textContent!=='Ārpus ceļa','on church approach');
   press('Escape');check(!el('menu').hidden&&el('menu').scrollHeight===el('menu').clientHeight,'pause without scrolling');
   el('goStory').click();check(!el('story').hidden&&el('storyList').children.length>14&&/ no /.test(el('storyCount').textContent),'the story '+el('storyList').children.length+' '+el('storyCount').textContent);press('Escape');
   el('goSettings').click();check(!el('settings').hidden&&!el('keyHelp').open,'settings');
   {const loop=captured;
    for(const b of document.querySelectorAll('#settingsTabs button')){
     b.click();
     check([...el('settingsBody').children].filter(s=>s.getClientRects().length).every(s=>s.dataset.on===b.dataset.tab)&&el('settingsBody').clientHeight>200,'part of the settings '+b.dataset.tab);
     if(b.dataset.tab==='grafika'){
      const [prev,next]=el('graphics').querySelectorAll('button'),value=el('graphicsValue'),before=value.textContent;
      next.click();check(value.textContent!==before,'next graphics level');
      prev.click();check(value.textContent===before,'back to the selected graphics level');
     }
    }
    captured=loop} // the driver's view asks for a picture of its own
   {
     const volume=el('volume'),to=v=>{volume.value=v;volume.dispatchEvent(new Event('input'));volume.dispatchEvent(new Event('change'))},icon=()=>el('speaker').querySelector('use').getAttribute('href');
     check(volume.value==='100','full volume at first');to(40);
     check(el('volumeValue').value==='40%'&&el('volumeQuick').value==='40'&&localStorage.getItem('priekule.skalums')==='40','volume in settings');
     to(0);check(icon()==='#mute-icon'&&localStorage.getItem('priekule.mute')==='yes'&&localStorage.getItem('priekule.skalums')==='40','zero is silence');to(40);check(icon()==='#sound-icon','and back');
   }
   {
     const m=el('musicVolume');check(m.value==='60','music in the background at first');m.value=25;m.dispatchEvent(new Event('input'));m.dispatchEvent(new Event('change'));
     check(el('musicVolumeValue').value==='25%'&&localStorage.getItem('priekule.muzika')==='25'&&el('volume').value==='40','the music has a volume of its own');
     check(el('volumeBox').querySelectorAll('input').length===7&&el('mixAll').querySelectorAll('input').length===5,'a slider for every kind of sound');
     const quick=el('volumeBox').querySelector('[data-mix=motors]'),same=el('mixAll').querySelector('[data-mix=motors]');quick.value=140;quick.dispatchEvent(new Event('input'));quick.dispatchEvent(new Event('change'));
     check(same.value==='140'&&JSON.parse(localStorage.getItem('priekule.skanas')).motors===140,'the engine louder in both places');
     const rap=()=>[...document.querySelectorAll('[data-style=vokals]')];rap()[0].click();check(rap().every(b=>b.getAttribute('aria-pressed')==='true')&&localStorage.getItem('priekule.stils')==='vokals','the style of the music');
   }
   const chosen=()=>[...el('levels').children].filter(b=>b.getAttribute('aria-pressed')==='true').map(b=>b.textContent).join();
   check(chosen()==='Normāli','a career from before keeps the usual opponents');el('levels').children[2].click();check(chosen()==='Grūti'&&el('levelSay').textContent.includes('uz robežas')&&localStorage.getItem('priekule.limenis')==='gruti','harder ones');el('levels').children[1].click();
   el('settingsHowto').click();check(!el('howto').hidden&&el('howCars').children.length===ids.length&&el('howTitle').textContent.length>9,'how to get every car');press('Escape');press('Escape');el('goSettings').click();
   el('keyHelp').querySelector('summary').click();check(el('keyHelp').open,'keyboard guide');
   const slot=(id,n=0)=>el('keyList').querySelector('[data-action='+id+']').querySelectorAll('button')[n],chip=()=>document.querySelector('#goMap kbd').textContent;
   slot('map').click();check(slot('map').textContent==='…','waits for a key');press('F5');check(slot('map').textContent==='…'&&el('keySay').textContent.includes('Nospied citu'),'not a key of the browser');
   press('KeyC');check(slot('map').textContent==='C'&&slot('camera').textContent==='M'&&chip()==='C'&&el('radar').title==='Karte (C)','the two keys change places '+el('keySay').textContent);
   slot('gas',1).click();press('KeyL');check(slot('gas',1).textContent==='L'&&slot('lobby').textContent==='↑'&&JSON.parse(localStorage.getItem('priekule.taustini')).gas[1]==='KeyL','kept');
   slot('hand').click();press('Escape');check(slot('hand').textContent==='Atstarpe'&&!el('settings').hidden,'Esc only stops the waiting');
   press('Escape');press('Escape');check(el('overlay').hidden,'on the road');press('KeyC');check(!el('map').hidden,'the new key opens the map');press('KeyC');check(el('map').hidden,'and closes it');
   press('Escape');el('goSettings').click();el('keyReset').click();check(chip()==='M'&&slot('gas',1).textContent==='↑'&&el('keyReset').hidden,'the usual keys again');
   el('backToMenu').click();check(!el('menu').hidden,'back from settings');
   el('goSettings').click();el('rebuild').click();check(el('overlay').hidden,'resume');
   press('KeyJ');check(el('toast').textContent==='Brauciena skaitītājs atiestatīts','zero trip');
   press('KeyR');captured(700);check(Number(el('speed').textContent)===0,'reset');
   press('KeyC');el('start').click();captured(800);check(!el('race').hidden&&el('street').textContent.includes('Līgo'),'race');
   check(el('raceTimer').textContent==='0:00,0'&&el('raceLap').textContent==='1/12'&&el('toast').textContent.includes('Pamataplis'),'stationary grid');
   {const t=landed(800);key('KeyW');captured(t+300);captured(t+600);release('KeyW')} // allow the clutch to engage on the uphill grid
   check(Number(el('speed').textContent)>0&&el('raceTimer').textContent!=='0:00,0','timer follows motion');
   press('Escape');check(!el('raceActions').hidden&&!el('restartRace').hidden,'time trial pause actions');
   el('restartRace').click();captured(1420);
   check(el('overlay').hidden&&!el('race').hidden&&el('raceTimer').textContent==='0:00,0'&&Number(el('speed').textContent)===0,'restart from pause');
   press('Escape');el('leaveRace').click();press('Escape');
   check(el('race').hidden&&el('raceActions').hidden,'no race actions in free drive');press('Escape');
   press('KeyM');el('joker').click();captured(1450);
   check(el('toast').textContent.includes('Džokers')&&el('raceTimer').textContent==='0:00,0','separate joker start');
   press('KeyR');captured(1500);check(el('toast').textContent.includes('Džokers'),'restart keeps the selected route');
   press('KeyM');el('exitRace').click();check(el('race').hidden,'exit');
   press('KeyN');check(el('volume').value==='0','N is silence');
   press('KeyN');check(el('volume').value==='40','N returns to the chosen volume');
   press('Escape');el('menuMore').querySelector('summary').click();
   check(el('menuMore').open&&el('speaker').getClientRects().length>0,'the speaker is in More');
   el('speaker').click();check(!el('volumeBox').hidden&&el('volumeQuick').getClientRects().length>0,'the sliders in the menu');
   el('speaker').click();check(el('volumeBox').hidden,'and away');
   press('Escape');check(!el('menuMore').open&&!el('menu').hidden,'back from More');press('Escape');
   check(el('load').hidden,'webgl');
   {
     // A drift between the barriers of the second field, straight into the first wall.
     let t=1000;const run=n=>{for(let i=0;i<n;i++)captured(t+=50)},text=id=>el(id).textContent;
     boss(8);check(el('introCourse').textContent.includes('Brāļu kapu')&&el('introRounds').children.length===3&&el('introFacts').textContent.includes('par leņķi'),'the drift of Klāvs '+el('introCourse').textContent+el('introFacts').textContent);el('introBack').click();
     el('blacklist').children[9].click();[...el('others').children].find(b=>b.textContent.includes('Lielais fināls')).click();
     check(el('introCourse').textContent.includes('Viss lidlauks')&&el('introFacts').textContent.includes('jo tuvāk sienai'),'what a drift is about');
     el('introGo').click();run(70);check(!el('race').hidden&&text('raceLapName')==='Vēl'&&text('raceMain').endsWith(' p.'),'the drift');
     key('KeyW');run(80);release('KeyW');const far=el('distance').textContent;check(!el('race').hidden&&el('street').textContent.includes('lidlauks'),'the walls hold him '+far);
     press('Escape');check(!el('raceActions').hidden&&!el('restartRace').hidden,'career pause actions');
     el('restartRace').click();run(2);
     check(el('overlay').hidden&&!el('race').hidden&&!el('count').hidden,'same contest counts down again');
     press('Escape');el('leaveRace').click();run(1);check(el('overlay').hidden&&el('race').hidden,'the walls are gone');
     // The card of E.Z names his engine, and all three of his races.
     boss(6);
     check(el('introName').textContent==='E.Z'&&el('introCourse').textContent.includes('Vecpils')&&el('introRounds').children.length===3&&/2[.]2 turbo.*[0-9]{3} ZS/.test(el('introVersus').textContent)&&el('introSpec').textContent.includes('Grants')&&el('introFacts').textContent.includes('māla segums'),'the 2.2 turbo '+el('introFacts').textContent);el('introBack').click();
     // The last of the contests against strangers: three of them, newcomers among them, on the same field the other way round.
     // Every boss has his own races on his screen. Once all are beaten, the first on the list has them all.
     check(!el('career').hidden&&el('nextTitle').textContent==='E.Z','back at his screen');el('blacklist').children[9].click();
     [...el('others').children].find(b=>b.textContent.includes('Lielais fināls')).click();
     check(el('introVersus').children.length===3&&['Marks','Sintija','Donāts'].some(x=>el('introVersus').textContent.includes(x))&&el('introCourse').textContent.includes('otrādi')&&el('introFacts').textContent.includes('Jāpārspēj'),'three to beat');
     el('introGo').click();run(70);check(!el('race').hidden&&el('racePlace').textContent==='4/4','the final');
     press('KeyO');el('quitRace').click();run(1);check(el('race').hidden,'the final is off');
     // The radars: the next one in the bar, points instead of the clock, and the card only once a radar has caught him.
     press('KeyO');[...el('others').children].find(b=>b.textContent.includes('Radaru skrējiens (R)')).click();
     check(el('introSpec').textContent.startsWith('Radari')&&el('introVersus').children.length===4&&!/Radari|Punkti|Sods/.test(el('introFacts').textContent),'the radars, without a list of rules');
     el('introGo').click();run(90);check(el('racePlace').textContent.endsWith('/4')&&el('raceTime').hidden&&text('raceMain')==='Radars 0/10'&&el('trap').hidden&&el('raceOrder').children.length===4&&text('raceOrder').includes('0 p.'),'the radars '+el('race').textContent);
     press('KeyO');el('quitRace').click();run(1);check(el('race').hidden,'the radars are off');
     // The knock-out: the laps, the line instead of the finish, and all four on the board.
     press('KeyO');[...el('others').children].find(b=>b.textContent.includes('Pēdējais paliek ārā')).click();
     check(['3, katrs 952 m','izkrīt'].every(x=>el('introFacts').textContent.includes(x)),'the rules of the knock-out');
     el('introGo').click();run(90);check(el('racePlace').textContent.endsWith('/4')&&el('raceLap').textContent==='1/3'&&/ k?m$/.test(text('raceMain'))&&el('raceOrder').children.length===4&&getComputedStyle(el('race')).right!=='auto'&&el('race').getBoundingClientRect().right>innerWidth*.8,'the knock-out '+el('raceInfo').textContent);
     press('KeyO');el('quitRace').click();run(1);check(el('race').hidden,'the knock-out is off');
     // Follow the leader: no course and no checkpoint, only the gap and the points of both.
     press('KeyO');el('blacklist').children[3].click();[...el('events').children].find(b=>b.textContent.includes('Līdera duelis')).click();
     check(['izlozē','dedzina','200 m','10 s'].every(x=>el('introFacts').textContent.includes(x))&&el('introLength').textContent==='starts ar 50 km/h'&&el('ghostChoice').hidden,'the rules of the duel '+el('introFacts').textContent);
     // His car may be one that has not been built yet, and the duel begins only once it is there.
     (async()=>{
     el('introGo').click();t=await met(t);run(90);const lead=el('racePlace').textContent==='1/2',rows=[...el('raceOrder').children].map(o=>o.textContent);check(/^[12]\\/2$/.test(el('racePlace').textContent)&&text('raceLap')==='1/2'&&/^1:5\\d$/.test(text('raceMain'))&&text('raceInfo')===(lead?'Krāj punktus!':'Turies klāt!')&&rows.length===2&&/p\\.līderis$/.test(rows[0])&&rows[lead?0:1].startsWith(lead?'1Tu':'2Tu')&&/^\\D*2\\D+\\d+ m$/.test(rows[1]),'the duel '+el('race').textContent);
     press('KeyR');run(3);check(!el('race').hidden,'put back in a duel');
     press('KeyO');el('quitRace').click();run(1);check(el('race').hidden,'the duel is off');
     finish('PASSED');
     })().catch(err=>finish(err.stack));return;
   }
   finish('PASSED');
  }catch(err){finish(err.stack)}
}
function checkBlur(){
   const slider=el('motionBlur');
   check(slider.value==='55'&&el('motionBlurValue').value==='55%','restore blur setting');
   let t=1;key('KeyW');while(t<20000&&+el('speed').textContent<150)captured(t+=250);release('KeyW');
   check(+el('speed').textContent>115,'reach blur speed, got '+el('speed').textContent);
   // Resuming with zero elapsed time gives two views of the same frame.
   const gl=el('scene').getContext('webgl2');
   function sample(value){
     press('Escape');el('goSettings').click();document.querySelector('#settingsTabs [data-tab=grafika]').click();
     check(slider.getClientRects().length>0,'blur in settings');
     slider.value=value;slider.dispatchEvent(new Event('input'));
     check(localStorage.getItem('priekule.motionBlur')===String(value),'save blur setting');
     press('KeyP');captured(t);
     const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight,pixels=new Uint8Array(w*h*4);
     gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
     check(gl.getError()===gl.NO_ERROR,'speed render');
     return {w,h,pixels};
   }
   sample(0); // the first frame after letting go of the key still changes by itself
   const off=sample(0),on=sample(100);
   let edge=0,middle=0;
   for(let i=0;i<on.pixels.length;i++){
     if(Math.abs(on.pixels[i]-off.pixels[i])<=3)continue;
     const p=i>>2,far=Math.hypot(p%on.w/on.w-.5,Math.floor(p/on.w)/on.h-.5);
     if(far<.14)middle++;else if(far>.4)edge++;
   }
   check(window.undrawn||edge>2000,'moving scenery, changed values '+edge);
   check(middle===0,'sharp center, changed values '+middle);
}
function finish(report){
 // The guide belongs to a new game: it never begins by itself for those who have played before.
 if(report==='PASSED'&&opened!=='#sakums'&&(localStorage.getItem('priekule.pamaciba')!==null||!el('tour').hidden))report='test failed: the guide began by itself';
 document.body.textContent='REPORT '+report+' ENDREPORT';document.title='done'}
setTimeout(test,120);
</script>`;
fs.mkdirSync('.work',{recursive:true});
const page=html.replace('<script id="loader">',tag=>tag+early).replace('<script>',()=>prep+'<script>');
fs.writeFileSync('.work/smoke.html',page);
// The story: the race begins just before the ditch, and the shop waits where the van stands.
let shorter=0;const count=(s,by)=>{shorter++;return by};
const told=page.replace(/id:"sakums",name:"[^"]*"/,s=>count(s,s+',skip:1130')).replace(/x:-181\.4,z:-797/,s=>count(s,'x:-280.4,z:79'));
if(shorter!==2)throw Error('Story data changed: update tools/smoke.mjs');
fs.writeFileSync('.work/smoke-sakums.html',told);
let moved=0;
const near=page.replace(/x:(654\.8,z:938\.2|454\.8,z:-493\.6)/g,()=>{moved++;return 'x:-294,z:82'}).replace(/x:97\.6,z:-612\.2/,()=>{moved++;return 'x:-309,z:-827'}); // the shop is just along the yard
if(moved!==3)throw Error('Errand places changed: update tools/smoke.mjs');
fs.writeFileSync('.work/smoke-misija.html',near);
// The career page starts at Gatis', without the drive there.
const place=/id:"gatis"[^}]*?x:(-?[\d.]+),z:(-?[\d.]+)[^}]*?dir:(-?[\d.]+)/.exec(html);
const career=page.replace("localStorage.setItem('priekule.car',location.hash==='#test'?'golf3t':'bmw');",'').replace('let captured;',()=>`let captured;localStorage.setItem('priekule.car','golf3');localStorage.setItem('priekule.karjera','{"version":3,"money":5000}');localStorage.setItem('priekule.resume','[${place?.slice(1).map(Number).join()}]');`);
if(!place)throw Error('Workshop data changed: update tools/smoke.mjs');
fs.writeFileSync('.work/smoke-karjera.html',career);
// The first boss has just been beaten and the second one is ready to race.
fs.writeFileSync('.work/smoke-boss.html',career.replace('{"version":3,"money":5000}','{"version":3,"money":900,"beaten":1,"prize":"arvids","kartis":{"order":["detala","nauda","gatis","auto","dubulta"],"got":[]},"races":1,"wins":{"arvids":1}}'));
fs.writeFileSync('.work/smoke-stage2.html',career.replace('{"version":3,"money":5000}','{"version":2,"money":5000,"cars":{"golf3":{"ecu":7,"hibrids":true,"lielsprauslas":true}}}'));
const lot=/id:"placis1"[^}]*?x:(-?[\d.]+),z:(-?[\d.]+)[^}]*?dir:(-?[\d.]+)/.exec(html);
if(!lot)throw Error('Car lot data changed: update tools/smoke.mjs');
fs.writeFileSync('.work/smoke-placis.html',career.replace('{"version":3,"money":5000}','{"version":3,"money":2040,"beaten":1,"owned":["xc60","e91"]}').replace(/'priekule\.resume','[^']*'/,()=>`'priekule.resume','[${lot.slice(1).map(Number).join()}]'`));
// The same at the turbo workshop, for the straight pipe of the Golf.
const turbo=/id:"turbo"[^}]*?x:(-?[\d.]+),z:(-?[\d.]+)[^}]*?dir:(-?[\d.]+)/.exec(html);
if(!turbo)throw Error('Workshop data changed: update tools/smoke.mjs');
const turboPage=(page,car,save)=>page.replace("localStorage.setItem('priekule.car','golf3')","localStorage.setItem('priekule.car','"+car+"')").replace('{"version":3,"money":5000}',save)
 .replace(/'priekule\.resume','[^']*'/,()=>`'priekule.resume','[${turbo.slice(1).map(Number).join()}]'`);
const painter=/id:"krasotava"[^}]*?x:(-?[\d.]+),z:(-?[\d.]+)[^}]*?dir:(-?[\d.]+)/.exec(html);
if(!painter)throw Error('Workshop data changed: update tools/smoke.mjs');
fs.writeFileSync('.work/smoke-krasotava.html',career.replace("'priekule.car','golf3'","'priekule.car','golf3t'").replace('"money":5000}','"money":5000,"owned":["golf3t"]}').replace(/'priekule\.resume','[^']*'/,()=>`'priekule.resume','[${painter.slice(1).map(Number).join()}]'`));
const fitter=/id:"riepas"[^}]*?x:(-?[\d.]+),z:(-?[\d.]+)[^}]*?dir:(-?[\d.]+)/.exec(html);
if(!fitter)throw Error('Workshop data changed: update tools/smoke.mjs');
fs.writeFileSync('.work/smoke-riepas.html',career.replace(/'priekule\.resume','[^']*'/,()=>`'priekule.resume','[${fitter.slice(1).map(Number).join()}]'`));
// The Bora with its nose in the first garage by the paint shop, 5.4 m to the left and 7.9 m ahead of the middle.
const row=/id:"garazas"[^}]*?x:(-?[\d.]+),z:(-?[\d.]+)[^}]*?dir:(-?[\d.]+)/.exec(html);
if(!row)throw Error('Workshop data changed: update tools/smoke.mjs');
{const [x,z,dir]=row.slice(1).map(Number),f=Math.sin(dir),g=-Math.cos(dir);
fs.writeFileSync('.work/smoke-garazas.html',career.replace('{"version":3,"money":5000}','{"version":3,"money":5000,"owned":["golf","bora"],"cars":{"golf":{"krasa":"laims","turbo":true},"bora":{"ecu":7}},"boxes":[{"kind":"bora"}]}').replace("localStorage.setItem('priekule.car','golf3')","localStorage.setItem('priekule.car','bora')").replace(/'priekule\.resume','[^']*'/,()=>`'priekule.resume','[${x+5.4*g+7.9*f},${z-5.4*f+7.9*g},${dir}]'`))}
fs.writeFileSync('.work/smoke-izputejs.html',turboPage(career,'golf','{"version":2,"beaten":6,"money":3700}'));
fs.writeFileSync('.work/smoke-kompresors.html',turboPage(career,'cls500','{"version":2,"beaten":7,"money":7800,"cars":{"cls500":{"ecu":0}},"boxes":[null,{"kind":"golf"}]}'));
// The gamepad: the same page as the career, with a race of the first boss cut down to a straight.
let cut=0;const short=career.replace(/(id:"dzirnavas",name:[^}]*?length:)2342/g,(s,a)=>{cut++;return a+'60'});
if(cut!==1)throw Error('Race data changed: update tools/smoke.mjs');
fs.writeFileSync('.work/smoke-pults.html',short);
