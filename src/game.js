import './unpack.js';
import {REST} from './scenic.js';
import {localityAt} from './extent.js';
import {loadCar,available} from './car-assets.js';
import {PACKED_ICE} from './gramzda-ice.js';
import {SPARED,BURNS} from './engine-word.js';
import {town,car,lineUp,places,drive,surface,wheelGround,ICE,onPond,blocked,carBlocked,spawn,closest,addresses,addressStart,wrap} from './town.js';
import {plunge,sink,sinking,TOW} from './sink.js';
import {atVecpils} from './vecpils.js';
import {gonka,ligoStart,trials} from './ligo.js';
import {dimensions} from './vehicle-dimensions.js';
import {Sound,ahead as waves} from './audio.js';
import {write,hide} from './text.js';
import {raceBoard,soloView} from './race-board.js';
import {Music} from './music.js';
import {mixer} from './mixer.js';
import {cartography} from './map.js';
import {makeWorld} from './world.js';
import {ahead} from './ahead.js';
import {advanceImpacts,inMotion,onlyFresh,restoreObjects,showImpacts,takeHits} from './impacts.js';
import {betweenSteps,simulationClock} from './timing.js';
import {CALM,FAST,appleScreen,evenPace,screenWatch} from './quality.js';
import {BACK,CURVES,FIELD,UP,degreesAcross,savedFit} from './view-fit.js';
import {garage,bmwPaints} from './cars.js';
import {winter,december,rainy,changeable,rememberRain,seasonLink} from './season.js';
import {ownParts,touch,apple,level,basic,poor,ultra,hd,drawn,graphicsChoice,phoneChoice,below,slept,stepDown,phoneFallback,takeFall,cardless,tellCardless,onceADay,loadingAt,underway,diedWhere,diedAt,sceneWatch,cardName} from './device.js';
import {xbox,guestName} from './xbox.js';
import {graphicsKinds,graphicsNames,graphicsSays,cardHelp,simplerOffer} from './graphics-choice.js';
import {graphicsParts,partSteps,partChoice,setPart} from './graphics-parts.js';
import {frameMeter,framePanel} from './fps.js';
import {hiddenTime,loadSays} from './load-time.js';
import {perf} from './perf-log.js';
import {perfPanel} from './perf-panel.js';
import {hitchCount,sendHitches,sweepWatch} from './hitch-count.js';
import {pictureBack} from './webgl.js';
import {missions,errands,from,baked,delivery,better,MISSIONS,BREAK,atBreak} from './missions.js';
import {eggs,pick} from './dialogue.js';
import {updates} from './updates.js';
import {hasNews,showNews,watchRelease} from './news.js';
import {progress} from './loading.js';
import {cover as loadingAgain} from './cover.js';
import {touchButtons,touchSteer,cards,handOf,handChoice,ways} from './touch-steer.js';
import {dualSense} from './dualsense.js';
import {gamepad,labels,travel} from './gamepad.js';
import {wheel} from './wheel.js';
import {wheelSetup} from './wheel-setup.js';
import {ffb} from './ffb.js';
import {feel} from './feel.js';
import {gearbox} from './gearbox.js';
import {grade,PACE} from './drag.js';
import {roadSpecs as specs,tachometer,loanVehicles} from './specs.js';
import {padMenu} from './pad-menu.js';
import {actions,keyBinds} from './key-binds.js';
import {typed} from './cheat.js';
import {keySetup} from './key-setup.js';
import {inMenus,padActions,padFree,padShare} from './pad-binds.js';
import {passengers} from './passenger.js';
import {packBoard,wayOf} from './ride-show.js';
import {DOING,driven,nearby,network,newRoom,roomCode} from './net.js';
import {roomList} from './room-list.js';
import {meeting} from './together.js';
import {RUST_STEPS} from './rust.js';
import {chain,cruise} from './drift.js';
import {careerMode} from './career-mode.js';
import {levels} from './difficulty.js';
import {trialCourse} from './guide.js';
import {bendNote} from './bend-note.js';
import {placePanel,inbox} from './place-panel.js';
import {parsePlace} from './place-report.js';
import {carsIn,lookIn,storyIn,FIRST,STARTERS,TOLD,collection} from './career.js';
import {storyMode,OPENING,DITCH} from './story-mode.js';
const BEGINNING=new Set([...OPENING,DITCH]); // these have the Getz and the place of the first race around them
const oldWorkshopScene='hades-garage'; // links and saved replays from before the rename
/** The acted scenes in the order of the story. */
const TALE=['tomasa-leciens','pie-gaismas','getza-logs','gravis','atlikums','atlikums-golfs','septita-vieta','pirma-vizite','veltas-ieraksts','hg','asas-riepas','kurs-filmeja','prieksnieks','tresa-vieta','tresa-vieta-pec','par-gati','klava-noteikums','visa-priekule','priekules-karalis','pec-titriem'];
import {teamView} from './film/team/view.js';
import {films,scenes} from './film/player.js';
import {H as groundHeight} from './height.js';
import {ACTS} from './story.js';
import {getz} from './ditch.js';
import {REWARD,touched} from './caps.js';
import {capPicture} from './cap.js';
import {tourMode} from './tour-mode.js';
import {tanks} from './tuning.js';
import {LEVEL,saves} from './saves.js';
import {ownError,retries,within} from './own-error.js';
import {savesMenu} from './saves-menu.js';
import {account} from './account.js';
import {physics} from './fizika.js';
import {accountMenu} from './account-menu.js';
import {ligoRecords} from './leaders.js';
import {pageId,watchPlayers} from './live.js';
import {playerName} from './name-badge.js';
import {worldChat} from './world-chat.js';
import {fillWho,whoDrives} from './who-drives.js';
import {falling,setHour,sky} from './night.js';
import {weather} from './weather.js';
import {climate} from './climate.js';
import {thunder} from './storm.js';
import {life} from './life.js';
import {viewpoint,views,sections,sectionStart} from './compare.js';
import {discord} from './discord.js';
const $=id=>document.getElementById(id);
/** Writes only what has changed: the same words anew may still make the browser lay out the line, and these come in every frame. */
const setText=(id,text)=>write($(id),text);
function clock(t){
 const cs=Math.round(t*100);
 return Math.floor(cs/6000)+':'+String(Math.floor(cs/100)%60).padStart(2,'0')+','+String(cs%100).padStart(2,'0');
}
let storage=null;try{storage=localStorage}catch{}
const store=saves(storage),{read,save}=store;
// Before anything is stored by this page: a newer progress from another device is taken while the game still loads.
let flushCareer=()=>{},accountPanel=null;
const ofAccount={close:store.close,flush:()=>flushCareer(),reload(){straight();location.hash='';location.reload()},changed:()=>accountPanel?.draw(),say:s=>tell(s,7000)};
// The start page (start-page.js) has an account already and hands it over with the click on its button.
const front=globalThis.startPage,konts=front?.konts||account({storage,...ofAccount});
if(cardless)front?.noCard();
let message=0;
const waiting=[];
let loading=true;
// For an error in the middle of a drive, see the end of this file.
const CODE=document.currentScript?.src||'',another=retries();let inFrame=false,resume=null;
function notify(s,duration=2100,destination){
 if(loading)return void waiting.push([s,duration,destination]); // shown when the picture is there
 const pin=destination&&matchMedia('(pointer:coarse) and (orientation:landscape) and (max-height:590px)').matches;
 $('toast').classList.toggle('destination',!!pin);$('toastText').textContent=pin?destination:s;$('toast').classList.add('visible');
 clearTimeout(message);
 message=setTimeout(()=>{
   message=0;$('toast').classList.remove('visible');
   if(waiting.length)notify(...waiting.shift());
 },duration);
}
/** The graphics have been slow for half a minute. A level the player has chosen stays until they change it. Below “Ātra” is only what nobody gets unasked. */
let warned=false; // it may first be uneven and later slow as well
function tooHeavy(){
 if(warned)return;warned=true;
 if(poor){simplerOffer.make();if(simplerOffer.open)perf.tell('iesaka Vienkāršo',1,0);return tell('Šim telefonam arī grafika “Ātra” ir par smagu. '+(simplerOffer.open?'Nospied pauzi, tur var ieslēgt “Vienkāršo”':'Iestatījumos pie “Grafika” izmēģini “Vienkārša”'),6000)}
 const lighter=graphicsNames[below(drawn)],what=touch?'telefonam':'datoram';
 if(Object.keys(ownParts).length)return tell(`Tavi grafikas iestatījumi ${what} ir par smagu. Iestatījumos pie “Grafika” samazini kādu vai spied “Viss kā līmenī”`,7000);
 tell((touch?phoneChoice:graphicsChoice).value?`Šī grafika ${what} ir par smagu. Iestatījumos pie “Grafika” izvēlies “${lighter}”, un spēle ies gludāk`
  :`Šī grafika ${what} ir par smagu. Nākamreiz spēle sāksies ar vieglāku un ies gludāk`,7000);
}
/** Loads the game anew. run() puts in one that also keeps the place and the room. */
let restart=()=>{straight();location.reload()};
/** The next loading is the game's own: it goes past the start page, unless that is still open. */
function straight(){if(!front?.open)globalThis.skipStart?.()}
// A failed createShader can reach fail() before Safari dispatches webglcontextlost.
let task='ielāde'; // what he does, for the note about a lost picture
const LOST='priekule-3d-zuda';
let recovering=false,back=-Infinity,sweptAway=false; // back: when the player came back to the page
document.addEventListener('visibilitychange',()=>{if(!document.hidden)back=performance.now()});
function pictureLost(){
 if(xbox){
  if(recovering)return;
  recovering=true;
  // Retry a failed load just once. Don't overwrite the player's chosen graphics.
  if(loading&&!poor){
   straight();const url=new URL(location.href);
   for(const key of ['viegls','videjs','ultra','ultraplus','pilns'])url.searchParams.delete(key);
   url.searchParams.set('xbox','');url.searchParams.set('atrs','');
   location.replace(url);return;
  }
  if(!loading&&stepDown())return restart();
  document.body.classList.add('failed');$('load').hidden=false;
  $('status').textContent='Xbox zaudēja 3D skatu. Aizver citas Edge cilnes un atjauno lapu.';
  return;
 }
 if(touch){
  if(recovering)return;
  // Phones take the picture of a page nobody sees. That is no fault of the graphics: when he is back the game goes on as it was.
  if(document.hidden){
   if(!sweptAway)document.addEventListener('visibilitychange',()=>{pictureLost()},{once:true});
   sweptAway=true;return;
  }
  recovering=true;
  // Safari may tell it only now that he is back.
  if(sweptAway||performance.now()-back<4000)return restart();
  if(phoneFallback())return restart();
  document.body.classList.add('failed');
  $('load').hidden=false;
  $('status').textContent='Telefonā neizdevās parādīt 3D skatu. Aizver citas pārlūka cilnes un atjauno lapu.';
  return;
 }
 if(document.hidden)return;
 if(slept())return restart();
 if(recovering)return;recovering=true;
 // The next game tells it without a name, see hitch-count.js: which graphics, doing what and after how many minutes.
 try{localStorage.setItem(LOST,`dators, ${drawn}, ${task}, ${Math.round(performance.now()/60000)} min`)}catch{}
 if(stepDown())restart();
 else fail(Error('Videokarte pārstāja strādāt. Aizver citas programmas un atjauno lapu.'));
}
/** News about the others waits until the player's own message has been read. */
function tell(s,duration=2600){
 if(!message&&!loading)return notify(s,duration);
 waiting.push([s,duration]);if(waiting.length>4)waiting.shift();
}
/** The same scale as in the cabin: every car has its own top and its own fuel cut. */
let scale=null,scaled='',turned='';
function dial(kind){
 scaled=kind;scale=tachometer(kind);turned='';
 const {top,red}=scale,angle=n=>4.68*n/top-2.34;
 const xy=(a,r)=>[110+r*Math.sin(a),110-r*Math.cos(a)].join(' ');
 let svg='';
 for(let n=0;n<=top;n+=200){
    const a=angle(n),major=n%1000===0,color=n>=red?'#ff785f':'#fafafae6';
    svg+='<path stroke="'+color+'" d="M'+xy(a,major?86:92)+' L'+xy(a,98)+'" stroke-width="'+(major?2.6:1.6)+'"/>';
    if(major)svg+='<text x="'+(110+105*Math.sin(a))+'" y="'+(110-105*Math.cos(a))+'" fill="'+color+'">'+n/1000+'</text>';
 }
 const arc=(from,to)=>'M'+xy(angle(from),81)+' A81 81 0 '+(angle(to)-angle(from)>Math.PI?1:0)+' 1 '+xy(angle(to),81);
 $('dial').innerHTML=svg+'<path stroke="#ffffff40" stroke-width="4" d="'+arc(0,red)+'"/><path stroke="#ff785f99" stroke-width="4" d="'+arc(red,top)+'"/>';
 // The needle lies over the dial in a picture of its own, with its shadow under it, so that the dial itself is drawn only once.
 $('rev').innerHTML='<path class="dark" pathLength="100" d="'+arc(0,top)+'"/><path pathLength="100" d="'+arc(0,top)+'"/>';
}
/** The kilometres as a real counter shows it: tenths of a kilometre, and only those that are full. */
const trip=km=>(Math.floor(km*10+1e-6)/10).toFixed(1).replace('.',',')+' km';
function meters(s,sound,total){
 const speed=Math.abs(car.speed)*3.6;
 const locality=localityAt(car.x,car.z);
 setText('locality',locality);
 const label=s.r?.k==='raceway'?'Autotrase “Līgo”':sinking(car)?'Dīķis':s.type===PACKED_ICE?'Gramzdas ledus trase':s.type===ICE?'Dīķa ledus':s.type===2?'Ārpus ceļa':s.r?.name||((s.type===1)?'Grants ceļš':locality);
 const ref=s.type<2&&s.r?.ref;
 setText('street',label);$('mini').street=label;hide($('road'),!ref);setText('road',ref||'');
 setText('speed',Math.round(speed));setText('gear',car.engine?.manual?car.engine.free?'N':car.engine.gear<0?'R':String(car.engine.gear+1):speed<.3?'N':car.speed<0?'R':String(sound.gear+1));
 $('abs').classList.toggle('on',!!car.abs||!!car.noAbs); // as in a real car the lamp stays on without ABS
 if(scaled!==car.kind)dial(car.kind);
 // A fifth of a hundredth is half a pixel to a pixel and a half of the arc.
 const part=(Math.round(Math.min(100,sound.rpm/scale.top*100)*5)/5).toFixed(1)+' 100';if(part!==turned)$('rev').setAttribute('stroke-dasharray',turned=part);
 setText('distance',trip(total));
}
async function run(){
 const params=new URLSearchParams(location.hash.slice(1));
 if(params.has('komanda')){
   $('load').hidden=$('hud').hidden=true;
   $('overlay').hidden=false;
   for(const card of $('overlay').children)card.hidden=card.id!=='team';
   teamView(()=>{history.replaceState(null,'',location.pathname+location.search);location.reload()},params.get('komanda'));
   return;
 }
 const finish=params.get('bmw');
 const preview=bmwPaints.find(p=>p.id===finish);
 const model=garage.find(g=>g.id===params.get('auto'));
 // #sakums tells the beginning again to someone who has heard it.
 const again=location.hash==='#sakums';if(again)history.replaceState(null,'',location.pathname+location.search);
 // #aina=getza-logs shows one acted scene again and changes nothing in the game that is saved.
 const requested=params.get('aina'),reel=requested===oldWorkshopScene?'hg':Object.hasOwn(scenes,requested||'')?requested:'';if(reel)history.replaceState(null,'',location.pathname+location.search);
 let act;
 /** Which car he sits in, and its files. Asked again after the start page: there he may have gone into a room. */
 async function choose(){
  // The links above only show a car. Otherwise it must have been won, see career.js.
  const mine=read('car'),owned=carsIn(read('karjera'),mine),wanted=preview?'bmw':model?.id??owned.find((k,i,all)=>k===mine||!all.includes(mine))??FIRST;
  if(garage.some(g=>g.id===wanted))car.kind=wanted;
  // A new game begins with its story, see story.js. A link to a place, a car or a room goes straight there.
  act=again?0:location.hash.length>1||roomCode(new URLSearchParams(location.search).get('istaba'))?TOLD:storyIn(read('karjera'));
  if(act<TOLD)car.kind=ACTS[act];else if(BEGINNING.has(reel))car.kind='getz';
  // The workshop, the E46 yard, the driver's car and the car he can
  // immediately return to by skipping the introduction.
  const needed=new Set(['golf','bmw',car.kind]);
  if(storyIn(read('karjera'))<TOLD)STARTERS.forEach(kind=>needed.add(kind));else if(act<TOLD)owned.forEach((kind,i)=>{if(!i||kind===mine)needed.add(kind)});
  await Promise.all([...needed].map(loadCar));
 }
 const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
 // How the player's car is painted and how rusty it is, first from the save.
 let looks=kind=>lookIn(read('karjera'),kind),sound=null,borrowed=null,ownKind='';
 /** What he will see on the road at once, unless he drives alone or goes to a room. */
 const others=async()=>read('viens')==='ja'||roomCode(new URLSearchParams(location.search).get('istaba'))?[]:driven(winter);
 /** The town, and with the start page still open its shaders too. */
 async function build(){
  // On the start page one part of the work waits until the player rests, behind the loading screen it only lets that be drawn.
  const step=(part,wait)=>front?.open?front.pace(Math.max(0,part-.4),wait):progress(part,wait);
  if(!front?.open)loadingAt('pilsēta');
  $('scene').addEventListener('webglcontextlost',e=>{if(e.target.isConnected)pictureLost()});
  world=await makeWorld($('scene'),preview?.color,step,{reducedMotion:calm,look:kind=>preview||model?{}:looks(kind),
   onHeavy(uneven){tooHeavy();if(uneven!==true)steady.settle()},onGlass:(speed,windscreen)=>sound?.glass(speed,windscreen)});
  sits=car.kind;
  if(!front?.open)return;
  let at=null;try{at=JSON.parse(read('resume'))}catch{}
  at=Array.isArray(at)&&at.every(Number.isFinite)&&at.length===3?{x:at[0],z:at[1]}:places[0];
  await world.shadersAhead(at,(part,wait)=>front.open?front.pace(.3+.7*part,wait):progress(.68,wait),()=>!front.open,others);
 }
 // While the start page is open the light work is done, see ahead.js. A computer then goes on with the town and its shaders:
 // those take the graphics card half a minute. A phone would stop answering, so there the town waits for the click.
 let world=null,sits='';
 if(xbox)$('touch').hidden=true;
 if(front){loadingAt('sākuma lapa');await front.opened(xbox?[]:ahead([...new Set(['golf','bmw',read('car')||STARTERS[0]])]),touch||xbox?null:async()=>{await choose();await build()});front.handOver(ofAccount)}
 const began=front?.clicked??0,unseen=hiddenTime(); // the time on the loading screen, without the start page
 try{await choose()}
 catch(error){if(globalThis.loadFailure)return globalThis.loadFailure();throw error}
 if(!world)await build();else if(sits!==car.kind)world.setCar(car.kind);
 sound=new Sound(); // after the click, which lets a page play sounds
 const blur=$('motionBlur'),savedBlur=Number.parseFloat(read('motionBlur'));
 if(Number.isFinite(savedBlur))blur.value=savedBlur;
 else if(calm)blur.value=0;
 function applyBlur(){
   world.setMotionBlur(blur.valueAsNumber/100);
   $('motionBlurValue').value=blur.value+'%';
 }
 applyBlur();
 blur.oninput=()=>{applyBlur();save('motionBlur',blur.value)};
 // As many frames as a fast screen can show, up to 140, even if the picture gets less sharp. Or only 30, so that
 // a weak or hot computer has half the work. Only for computers.
 const screen=screenWatch(),rates=['parasti','140','30'];let rate=rates.includes(read('kadri'))?read('kadri'):rates[0],due=0;
 const steady=evenPace(poor,!touch,apple);let low=0,hertz=0,told=false,noted=0; // low: how many even frames this computer now shows when 60 are too many, told: the world knows how many the screen of this phone shows, noted: so does the counter of the long frames
 /** The phone itself or its browser shows only 30, to spare the battery or because it is hot: fewer pixels change nothing, and the game would be ready in time for 60. */
 const spares=()=>world.capped&&perf.work<14;
 const measured=()=>screen.rate||Number(read('ekrans'))||0,screenNow=()=>apple?appleScreen(measured()):measured();
 // Both selectors use the same wrap-around order for mouse, touch and gamepad.
 function stepChoice(id,values,current,apply){
   const [prev,next]=$(id).querySelectorAll('button');
   const step=by=>{
     const i=Math.max(0,values.indexOf(current()));
     apply(values[(i+by+values.length)%values.length]);
   };
   prev.onclick=()=>step(-1);next.onclick=()=>step(1);
 }
 function frames(){
   hertz=screenNow();
   if(touch)world.pace(steady.shows(hertz),steady.every);else if(rate==='parasti'&&low)world.aim(low,steady.every);else world.aim(rate==='140'?screenNow():rate==='30'?CALM:0);
   $('fastState').textContent=rate==='parasti'?'Parasti':'Līdz '+rate;
 }
 frames();$('fastFrames').hidden=touch;
 stepChoice('frameChoice',rates,()=>rate,value=>{
   rate=value;save('kadri',rate);frames();
   const shows=screenNow();
   notify(rate==='parasti'?'Svarīgāks ir ass attēls un vienmērīga kustība':rate==='30'?'Mazāk kadru: dators mazāk karst un strādā vieglāk':shows&&shows<=66?`Tavs ekrāns tagad rāda ${shows} kadrus sekundē. Lai būtu vairāk, datora ekrāna iestatījumos izvēlies lielāku Hz`
     :'Svarīgāks ir kadru skaits. Ja dators netiks līdzi, attēls būs mazāk ass un kustība mazāk vienmērīga',6000);
 });
 // The graphics of a computer or a phone. Everything in the town is made for one level, so a new one starts with the next loading.
 const chosen=touch?phoneChoice:graphicsChoice,drawnFor=chosen.value;
 const kinds=graphicsKinds(drawn);
 // Single things apart from the level. The simplest graphics have none of them.
 const partRows=Object.keys(graphicsParts).map(name=>({name,steps:partSteps(name)})).filter(p=>p.steps.length>1);
 $('graphicsParts').innerHTML=partRows.map(({name})=>{const {name:title,say}=graphicsParts[name];
   return `<div class="settingChoice"><div><b id="part-${name}-title">${title}</b><small>${say}</small></div><div id="part-${name}" role="group" aria-labelledby="part-${name}-title"><button aria-label="Iepriekšējais">‹</button><output></output><button aria-label="Nākamais">›</button></div></div>`}).join('');
 const sameParts=(a,b)=>partRows.every(({name})=>(a[name]||'')===(b[name]||''));
 function looksLike(){
   const now=chosen.value;
   $('graphicsValue').textContent=graphicsNames[now]||'Auto';
   $('graphicsState').textContent='tagad '+graphicsNames[drawn];$('graphicsNote').textContent=graphicsSays[now]||'';
   const own=partChoice.value,count=Object.keys(own).length,simple=now==='vienkarsa'||!now&&basic;
   for(const {name} of partRows){const out=$('part-'+name).querySelector('output');out.textContent=graphicsParts[name].steps[own[name]]||'Kā līmenī';out.classList.toggle('own',!!own[name])}
   $('graphicsMore').hidden=simple;$('partsReset').disabled=!count;$('partsState').textContent=count?`Mainīts: ${count}`:'Koki, ēnas, tekstūras un citi';
   $('graphicsNow').hidden=(now?now===drawn:now===drawnFor)&&(simple||sameParts(own,ownParts));
 }
 stepChoice('graphics',kinds,()=>chosen.value,kind=>{chosen.value=kind;looksLike()});
 for(const {name,steps} of partRows)stepChoice('part-'+name,steps,()=>partChoice.value[name]||'',step=>{setPart(name,step);looksLike()});
 $('partsReset').onclick=()=>{partChoice.value={};looksLike()};
 looksLike();
 if(cardless){const {title,text,address}=cardHelp();$('graphicsCard').hidden=false;$('graphicsCard').innerHTML=`<b>${title}.</b> ${text} <code>${address}</code>`}
 $('graphicsNow').onclick=()=>reload(winter,net.room?invited:'',december,rainy,true);
 // The same offer as on the start page, but in the drive that is too much for the phone.
 $('simpleGo').onclick=()=>{perf.tell('izvēlas Vienkāršo',1,0);phoneChoice.value='vienkarsa';reload(winter,net.room?invited:'',december,rainy,true)};
 $('simpleStay').onclick=()=>{perf.tell('atsaka Vienkāršo',1,0);simplerOffer.refuse();$('menuSimple').hidden=true};
 // The seat, the field of view and the curve of the screen. While they are being set, the driver's place is seen behind the panel.
 const place=savedFit(read);let adjusting=false,asked=0;
 const sliders=[['field','seatField',FIELD,5,'redzeslauks'],['up','seatUp',UP,1,'sedeklis'],['back','seatBack',BACK,1,'attalums']];
 const cm=v=>(v>0?'+':v<0?'−':'')+Math.abs(v)+' cm';
 function fitView(){
   const {clientWidth:w,clientHeight:h}=$('scene');
   world.setFit(place);
   for(const [name,id] of sliders)$(id).value=place[name];
   $('seatFieldValue').value=degreesAcross(w/Math.max(1,h),place.field,place.curve)+'°';
   $('seatUpValue').value=cm(place.up);$('seatBackValue').value=cm(place.back);
   $('curveState').textContent=place.curve?place.curve+'R':'Nav';$('curve').setAttribute('aria-pressed',String(!!place.curve));
   if(adjusting)still();
 }
 /** One picture behind the open settings, where nothing moves. */
 function still(){asked||=requestAnimationFrame(()=>{asked=0;const {sign,course,track,walls}=signposts();world.draw(0,surface().type,sign,0,0,company().concat(mode.others()),undefined,[],course,track,null,walls)})}
 function adjust(on){
   if(on===adjusting)return;
   adjusting=on;world.peek(on);$('overlay').classList.toggle('peek',on);still();
 }
 for(const [name,id,[min,max],step,key] of sliders){
   Object.assign($(id),{min,max,step});
   $(id).oninput=()=>{place[name]=$(id).valueAsNumber;save(key,place[name]);fitView()};
 }
 $('curve').onclick=()=>{place.curve=CURVES[(CURVES.indexOf(place.curve)+1)%CURVES.length];save('liekums',place.curve);fitView()};
 $('seatReset').onclick=()=>{Object.assign(place,{field:100,up:0,back:0});for(const [name,,,,key] of sliders)save(key,place[name]);fitView()};
 $('curve').hidden=level!=='full';
 // The parts of the settings: one at a time. The one he looked at last is open again until the game is loaded anew.
 const horizontal=matchMedia('(max-width:680px) and (orientation:portrait),(max-width:560px)');
 const orientTabs=()=>$('settingsTabs').setAttribute('aria-orientation',horizontal.matches?'horizontal':'vertical');
 horizontal.addEventListener?.('change',orientTabs);orientTabs();
 const tabs=[...$('settingsTabs').querySelectorAll('[role=tab]')];tabs.find(b=>b.dataset.tab==='skats').hidden=touch;
 function settingsTab(id){
   $('settings').dataset.tab=id;for(const b of tabs)b.setAttribute('aria-selected',String(b.dataset.tab===id));
   $('settingsBody').scrollTop=0;adjust(paused==='settings'&&id==='skats');
 }
 const turnTab=step=>{const list=tabs.filter(b=>!b.hidden),i=list.findIndex(b=>b.dataset.tab===$('settings').dataset.tab);settingsTab(list[(i+step+list.length)%list.length].dataset.tab)};
 for(const b of tabs)b.onclick=()=>settingsTab(b.dataset.tab);
 fitView();
 // The frame rate and the graphics level beside the clock, off until somebody wants to know.
 // 'ja' is that line, 'viss' the panel below it with the lows and the graph.
 const graphicsLevel=basic?'basic':hd||ultra?drawn:poor?'poor':level;
 const rateKinds=['nē','ja','viss'];let fps=null,rateKind;
 function showRate(kind){
   rateKind=rateKinds.includes(kind)?kind:'nē';const on=rateKind!=='nē',all=rateKind==='viss';
   fps=all?framePanel(graphicsLevel,$):on?frameMeter(graphicsLevel,text=>{$('fps').textContent=text}):null;
   $('fps').textContent='';$('fps').hidden=!on||all;$('fpsPanel').hidden=!all;
   for(const [button,state,yes] of [['showFps','fpsState',on],['showFpsAll','fpsAllState',all]]){$(state).textContent=yes?'Rāda':'Nerāda';$(button).setAttribute('aria-pressed',String(yes))}
 }
 const setRate=kind=>{showRate(kind);save('fps',rateKind)},switchRate=()=>setRate(rateKinds[(rateKinds.indexOf(rateKind)+1)%3]);
 showRate(read('fps'));$('showFps').onclick=()=>setRate(fps?'nē':'ja');$('showFpsAll').onclick=()=>setRate(rateKind==='viss'?'ja':'viss');
 // Where the time of every frame goes, saved as a file for those who work on it.
 const recorder=perfPanel({find:$,read,save,address:location.href,say:notify,info:()=>({versija:updates[0].version,grafika:graphicsLevel,dalas:ownParts,ziema:winter,telefons:touch,ekranaHz:hertz,kadruIzvele:rate,videokarte:cardName(),
   parluks:navigator.userAgent,kodoli:navigator.hardwareConcurrency||0,atminaGB:navigator.deviceMemory||0,ekrans:[globalThis.screen.width,globalThis.screen.height,devicePixelRatio],attels:[$('scene').width,$('scene').height]})});
 // Why the frames of all players are uneven, in sums without a name. Always on, for everybody.
 {const counter=hitchCount({swept:apple?sweepWatch():null});if(sendHitches(counter,()=>({versija:updates[0].version,grafika:graphicsLevel,...Object.keys(ownParts).length&&{dalas:true},telefons:touch,ziema:winter,karte:counter.card+(apple?` ${Math.min(globalThis.screen.width,globalThis.screen.height)}x${Math.max(globalThis.screen.width,globalThis.screen.height)}`:''),
  b:[world.sharp,world.far,steady.every>1?1:0,spares()?1:0,rate==='30'?1:0,rate==='140'?1:0].map(v=>Math.round(v*100))}))){perf.count(counter);if(diedAt())counter.tell('nokrita, '+diedAt());
  if(touch&&navigator.deviceMemory)counter.tell(`atmiņa ${navigator.deviceMemory} GB`,0,navigator.deviceMemory); // whether the phones that stand still now and then are those with little
  try{const lost=localStorage.getItem(LOST);if(lost){localStorage.removeItem(LOST);counter.tell('nokrita, '+lost)}}catch{}}}
 // An iPhone at 30 is not slow, it spares its battery or is hot. Only the player can change that.
 if(apple){let seen=0;const watch=setInterval(()=>{
  if(paused||mode.racing||film.active||story.active||Math.abs(car.speed)<1)return;
  seen=spares()?seen+1:0;if(seen<4)return;clearInterval(watch); // by then a shorter view has not helped either
  if(onceADay('priekule-taupa-teikts'))notify('Telefons pats rāda ne vairāk kā 30 kadrus sekundē. Izslēdz akumulatora taupīšanu (Low Power Mode) vai ļauj tam atdzist',9000);
 },5000)}
 // How strong the opponents of the career are, see difficulty.js. A race that is on keeps what it began with.
 let difficulty=store.level;
 function showLevel(){
   for(const b of $('levels').children)b.setAttribute('aria-pressed',String(b.dataset.level===difficulty));
   $('levelSay').textContent=levels[difficulty].say;
 }
 const setLevel=id=>{difficulty=id;save(LEVEL,id);showLevel()};
 for(const [id,{name}] of Object.entries(levels)){
   const b=document.createElement('button');b.dataset.level=id;b.textContent=name;$('levels').append(b);
   b.onclick=()=>{setLevel(id);if(mode.racing)notify('Jaunā grūtība sāksies nākamajā sacīkstē',3600)};
 }
 showLevel();
 const keys=new Set(),map=cartography(go,{drivers:()=>net.id?[{name:read('name'),x:car.x,z:car.z,me:true,badge:net.badge},...net.others()]:[],
   visit(p){go({...p,exact:true});mode.visit(p.id)},
   aim:p=>mode.aim(p),there:name=>notify('Klāt: '+name),focus:e=>menus.at(e)});
 const bend=bendNote($);
 const simulation=simulationClock(),smooth=betweenSteps(),freshHits=onlyFresh();
 let newsPending=false;
 let paused='',race=false,next=0,lap=0,running=false;
 let trial=trials[0],passed=[];const solo=raceBoard($);let soloShown=null;
 const bestKey=t=>'ligo.'+t.key+(winter?'.ziema':'');
 const personal=t=>Number(read(bestKey(t)))||0;
 // The shared leaderboard. Nobody plays from the server before he has said what he is called, also when the leaderboard does not answer.
 const isName=name=>/[\p{L}\p{N}]/u.test(name||'');
 let nameless=false,named=null;
 const leaders=ligoRecords({read,save,trials:[...trials,gonka]});
 /** Keeps a time on Līgo if it is the player's best there, and says which place it gets among everyone's. True for a record. */
 function ligoRecord(t,time){
   const best=personal(t),board=bestKey(t);if(best&&time>=best)return false;
   save(board,time);save(board+'.auto',car.kind);if(t!==gonka)mode.ligo(t,time);
   leaders.sync(true).then(got=>{const b=got?.boards[board];if(b?.place)tell('Līderu tabulā tu esi '+b.place+'. vietā no '+b.count,5000)});
   return true;
 }
 function askName(then){
   named=then;$('nameInput').value=read('name')||(xbox?guestName():'');$('nameSay').textContent='';
   panel('named');if(!xbox)$('nameInput').focus();
 }
 function called(name){save('name',name);$('playerName').value=name;if(net.town)wander();return leaders.sync()}
 $('nameForm').onsubmit=async e=>{
   e.preventDefault();const name=$('nameInput').value.trim();
   if(!isName(name)){$('nameSay').textContent='Ieraksti savu vārdu, ar burtiem vai cipariem.';return $('nameInput').focus()}
   const got=called(name);nameless=false;named?.();if(paused==='named')panel('');
   if((await got)?.same)tell('Tabulā jau ir cits '+name+'. Ja tas neesi tu, sākuma lapā nomaini vārdu',7000);
 };
 // How to steer on a phone: asked before anything else in the very first game. Who tilts it shows every time how he holds it. See touch-steer.js.
 const releaseButtons=touchButtons($('touch').querySelectorAll('[data-key]'),keys);
 const steer=touchSteer({rim:$('rim'),saved:read('sturesana'),save:id=>save('sturesana',id)});
 let unsteered=false,steered=null,silent=false,asks=false;
 function showSteer(){
   const way=steer.way||'pogas';
   document.body.dataset.steer=way;
   $('steers').innerHTML=ways.map(w=>`<button data-way="${w.id}" aria-pressed="${w.id===way}">${w.name}</button>`).join('');
   for(const b of $('steers').children)b.onclick=()=>pickSteer(b.dataset.way);
   showHand();
 }
 // The hand that steers, in the settings and under the cards of the first question.
 function showHand(){
   const hand=document.body.dataset.hand=handOf(read('roka')),{title,list}=handChoice(steer.way);
   for(const box of document.querySelectorAll('.hands')){
     box.innerHTML=`<b>${title}</b><div role="group" aria-label="${title}">${list.map(([id,name])=>`<button data-hand="${id}" aria-pressed="${id===hand}">${name}</button>`).join('')}</div>`;
     for(const b of box.querySelectorAll('button'))b.onclick=()=>{const id=b.dataset.hand;releaseButtons();steer.rest();save('roka',id);showHand();box.querySelector(`[data-hand=${id}]`).focus()};
   }
 }
 function askSteer(then,note=''){
   steered=then;$('steerSay').textContent=note||'Vēlāk to var mainīt iestatījumos.';$('steerSay').classList.toggle('lost',!!note);
   $('steerCards').innerHTML=cards(steer.way,silent);for(const b of $('steerCards').children)b.onclick=()=>pickSteer(b.dataset.way);
   panel('steerPick');
 }
 function holdSteer(then){
   steered=then;steer.listen();panel('steerHold');
   const paint=()=>{if(paused!=='steerHold')return;$('holdPhone').style.transform='rotate('+Math.max(-60,Math.min(60,steer.tilt)).toFixed(1)+'deg)';requestAnimationFrame(paint)};paint();
 }
 function steerDone(id){
   const then=steered;steered=null;steer.choose(id);unsteered=false;showSteer();then?.();
   if(paused==='steerPick'||paused==='steerHold'||paused==='settings')panel('');
 }
 async function pickSteer(id){
   if(paused!=='steerPick')steered=null; // from the settings
   if(id!=='svere')steerDone(id);else if(await tilts())holdSteer(steered);
 }
 async function tilts(){
   if(asks)return false;
   asks=true;const from=paused,ok=await steer.allow();asks=false;silent=!ok;
   if(paused!==from)return false; // he has gone elsewhere meanwhile
   if(!ok)askSteer(steered,'Telefons nedod sensora datus. Izvēlies citu veidu.');
   return ok;
 }
 $('holdGo').onclick=async()=>{if(await tilts()){steer.level();steerDone('svere')}};
 $('holdBack').onclick=()=>askSteer(steered);
 $('steerLevel').onclick=()=>{steer.level();notify('Vidus nostādīts',1400)};
 $('steerSetting').hidden=!touch;showSteer();
 const driftKey=winter?'drift':'drift.vasara',slideRun={...chain(),best:Number(read(driftKey))||0}; // dry roads have a record of their own
 const showers=changeable?climate():weather();thunder.heard=(metres,late)=>sound.thunder(metres,late);let hints=true,begun=null,idleSince=0,lastPaint=-1;
 // The passing cars and walkers of the town. Nothing of it while anything is raced, timed or played together,
 // or in the scripted tests, which must go the same way every time (tools/smoke.mjs).
 const passing=life(),empty=read('satiksme')==='ne',calmTown=()=>!empty&&!race&&errand.i<0&&!net.room&&!mode.racing&&!mode.testing&&!mode.scene&&!film.active&&!mode.chasing&&!ride.busy;
 const errand=errands(winter),errandKey=key=>'misija.'+key+(winter?'.ziema':'');
 let touring=false,restSince=0,rim=0,settled=true; // the scenic camera, see tour()
 let mood=0,sipAt=0,whole=0,puffing=-1; // seconds into a cigarette in free driving, or -1
 // The music in the background goes on through panels and races. It has a slider of its own, and the volume of the game turns it down too.
 const music=new Music();music.setActed(true); // even an early tap waits for the first frame
 // Server-streamed songs from the muzika/ folder: fetch the list and add them.
 fetch('/api/muzika').then(r=>r.ok?r.json():[]).then(list=>{if(list.length)music.addServerSongs(list)}).catch(()=>{});
 function wakeSound(){sound.unlock();music.unlock(sound.ctx,sound.master)}
 // The levels of the music, the engine, the road and the rest, and the style of the music: mixer.js.
 mixer({sound,music,read,save,quiet:()=>!!paused});
 // A phone counts the end of a touch as a click, not its beginning, and only a click may start music.
 window.addEventListener('click',wakeSound,{capture:true});
 // The acted scenes, see film/player.js. Keep the dialogue if a scene cannot load.
 const filmed=sceneWatch(storage,document);
 const unmet=()=>mode.racing&&!mode.group&&world.awaits; // a race with other players has one clock for all and waits for nobody
 const cover=loadingAgain($,()=>world.near&&!world.changing&&!unmet());world.behind(()=>cover.blind&&!film.scene);
 const noFilms=poor&&xbox||world.basicView;
 const film=films({cover,world,sound,$,read,save,fits:!noFilms,floor:groundHeight,golf:()=>world.peer('rival-spainis'),vehicle:()=>({kind:car.kind,look:looks(car.kind)}),
  at:()=>({x:car.x,z:car.z,dir:car.dir,speed:0}),
  put(p){Object.assign(car,{x:p.x,z:p.z,dir:p.dir,speed:p.speed||0,steer:0,slip:0,turn:0,spin:0,spinRear:0,gas:0,braking:false,locked:false,phys:null})}});
 /**
  * The scenes between the races, see career-mode.js. Those he has seen stay away, unless `again`. False when there is nothing to show,
  * otherwise `then` comes after the last one, whether he saw it all or not, and what has been shown never comes by itself again.
  */
 function acted(names,then,again=false){
  const list=names.filter(n=>again||!mode.life.seen(n));
  if(!list.length||noFilms||film.active||touch&&!filmed.begin())return false;
  release();panel('');film.act(list,(skipped,shown)=>{for(const n of list)mode.life.saw(n);release();then?.(skipped,shown)});return true;
 }
 const titles=()=>{$('subtitlesState').textContent=film.subtitles?'Rāda':'Nerāda';$('subtitles').setAttribute('aria-pressed',String(film.subtitles))};
 // What of the way a passenger wants to see, all of it at first. Kept is what he does not.
 const unshown=new Set((read('pasazieris')||'').split(',').filter(Boolean));
 for(const id of ['rideWalls','rideArrows','rideGates']){
  const b=$(id),paint=()=>{const on=!unshown.has(id);b.lastElementChild.textContent=on?'Rāda':'Nerāda';b.setAttribute('aria-pressed',String(on))};
  paint();b.onclick=()=>{if(!unshown.delete(id))unshown.add(id);save('pasazieris',[...unshown].join());paint();still()};
 }
 titles();$('subtitles').hidden=noFilms;$('subtitles').onclick=()=>{film.subtitles=!film.subtitles;titles()};
 $('filmSkip').onclick=()=>film.skip();
 // The order is already saved. Leaving the counter while the actor loads cancels only the picture.
 let fitting=null;
 async function shopFilm(name){
   if(noFilms||calm||fitting)return sound.wrench();
   const job=fitting={cancelled:false},say=$('shopSay'),after=say.textContent;
   const waiting='Meistars jau meklē pareizo atslēgu…';say.textContent=waiting;
   cover.wait('Sagatavo ainu…',()=>false,true);await new Promise(ok=>setTimeout(ok,40));
   const ready=await film.prepare(name);fitting=null;
   if(job.cancelled){if(ready)film.drop(name);return}
   if(say.textContent===waiting)say.textContent=after;
   if(!ready){cover.hide();return sound.wrench()}
   film.play(name,{done(){mode.life.saw(name);panel('shop')}});cover.until(()=>film.begun||!film.active);
   panel('');
 }
 // Svilpe's scene comes once, when he drives away from the counter, however much was fitted. It is built while he still
 // chooses, and again if the car has changed since. In a hurry a second Esc leaves without it.
 let farewell=null,building=false;
 const outfit=()=>JSON.stringify([car.kind,looks(car.kind)]);
 function shopFarewell(name){
   sound.wrench();if(noFilms||calm)return;
   farewell??={name,built:''};farewell.leaving=false;setUp(name);
 }
 async function setUp(name){
   if(building)return;building=true;
   while(farewell&&farewell.built!==outfit()){
     const made=outfit(),ok=await film.prepare(name);
     if(farewell&&ok)farewell.built=made;
     if(!ok){building=false;const left=farewell?.leaving;farewell=null;if(left){cover.hide();panel('')}return}
   }
   building=false;
   if(!farewell)film.drop(name);else if(farewell.leaving)panel('');
 }
 /** He leaves the counter for `next`. True: not yet, the scene is still being built. */
 function partingScene(next){
   const {name,built,leaving}=farewell;
   if(next||leaving&&building){cover.hide();farewell=null;if(!building)film.drop(name);return false}
   if(building||built!==outfit()){farewell.leaving=true;cover.wait('Sagatavo ainu…',()=>false,true);$('shopSay').textContent='Brīdi, vēl pievelku pēdējo skrūvi…';setUp(name);return true}
   farewell=null;film.play(name,{done(){mode.life.saw(name);release()}});cover.until(()=>film.begun||!film.active);return false;
 }
 // The volume: one slider in the settings, one under the loudspeaker. Zero is silence, and then
 // `loud` remembers where the N key returns to.
 const volumes=[$('volume'),$('volumeQuick')],storedLevel=Number(read('skalums')||100);
 let loud=storedLevel>0&&storedLevel<=100?storedLevel:100;
 function setVolume(value){
   sound.setMuted(!value);music.setMuted(!value);if(value)sound.setLevel(value/100);
   for(const s of volumes){s.value=value;$(s.id+'Value').value=value+'%'}
   $('speaker').querySelector('use').setAttribute('href',value?'#sound-icon':'#mute-icon');
 }
 function keepVolume(value){
   if(value)save('skalums',String(loud=value));
   save('mute',value?'no':'yes');
 }
 setVolume(read('mute')==='yes'?0:loud);
 for(const s of volumes){
   s.oninput=()=>setVolume(s.valueAsNumber);
   s.onchange=()=>{keepVolume(s.valueAsNumber);if(paused)sound.sample()};
 }
 // The keys go on driving after a slider or a button on the road has been touched.
 $('volumeBox').onpointerup=$('volumeBox').onclick=()=>{if($('volumeBox').contains(document.activeElement))document.activeElement.blur()};
 function volumeBox(open){$('volumeBox').hidden=!open;$('speaker').setAttribute('aria-expanded',String(open));if(open)$('volumeBox').scrollIntoView({block:'nearest'})}
 function mute(){const value=sound.muted?loud:0;setVolume(value);keepVolume(value);notify(value?'Skaņa ieslēgta':'Skaņa izslēgta')}
 // Which key does what: key-binds.js. The list in the settings where the player changes it: key-setup.js.
 const binds=keyBinds({saved:read('taustini'),save:text=>save('taustini',text)});
 // The gamepad. Reading it is in gamepad.js, moving about in the panels in pad-menu.js.
 // Which button does what on the road: pad-binds.js.
 const touchPanel=dualSense($('padTouch'),$('padTouchSay'));
 const pad=gamepad(undefined,id=>padBinds.keys(id),touchPanel);let away=false,onPad=false;
 const padBinds=keyBinds({saved:read('pultspogas'),save:text=>save('pultspogas',text),list:padActions,ok:padFree,share:padShare,name:n=>labels(pad.id)[n]||''}),keyList=keySetup(binds,padBinds);
 const pressFor=id=>(onPad?padBinds:binds).label(id);
 const menus=padMenu({close,back:()=>paused==='menu'?closePauseDetails():paused==='career'?mode.stepBack():paused==='map'&&map.back(),open:name=>name==='career'?mode.toggle():name==='howto'?mode.guide():panel(name),aimMap:map.aimPad,turned:turnCar,zoom:closer=>$(closer?'plus':'minus').click(),tab:turnTab});
 // A steering wheel, pedals and a shifter: wheel.js. The gear lever of the player: gearbox.js.
 const rig=wheel({saved:read('sture'),save:text=>save('sture',text)}),box=gearbox({manual:read('karba')==='manuala',save:on=>save('karba',on?'manuala':'automats')});
 const force=ffb({turned:()=>rig.value('steer'),saved:read('speks'),save:text=>save('speks',text),facing:()=>rig.facing,
  changed:()=>{setup.force();if(force.state==='check')tell('Stūres spēks ir izslēgts. Ieslēdz to no jauna stūres iestatījumos',6000)}}),hands=feel();
 const setup=wheelSetup(rig,()=>{if(rig.shifts&&!box.manual)shifting()},force);
 addEventListener('pagehide',()=>force.rest());force.resume();
 function letGo(){hands.rest();force.rest()}
 let shift=0;
 // In a drag everyone changes up by himself. When he does it decides how quickly it goes, see drag.js.
 const dragBox=gearbox({manual:true});let lastGear=1,pace=1,left=0;
 function showBox(){
   $('gearState').textContent=box.manual?'Manuālā':'Automātiskā';
   document.body.classList.toggle('manual',box.manual);
 }
 function shifting(){box.set(!box.manual);showBox();notify(box.manual?['Manuālā pārnesumkārba',[['up','augstāk'],['down','zemāk']].filter(([id])=>pressFor(id)).map(([id,way])=>pressFor(id)+' '+way).join(', ')].filter(Boolean).join(': '):'Automātiskā pārnesumkārba')}
 // Anti-lock brakes for the player's own car, whichever it is. The others always have them.
 let abs=read('abs')!=='0';
 function showAbs(){car.noAbs=!abs;$('absState').textContent=abs?'Ieslēgts':'Izslēgts'}
 function switchAbs(){abs=!abs;save('abs',abs?'1':'0');showAbs();notify(abs?'ABS ieslēgts':'ABS izslēgts: stipri bremzējot, riteņi bloķējas')}
 showAbs();$('absMode').onclick=switchAbs;
 showBox();$('gearMode').onclick=shifting;$('goWheel').onclick=()=>panel('wheel');
 function readRig(now){
   const {pressed,lost,took}=rig.poll(now),hit=n=>pressed.has(n);
   if(took)pad.rest();
   if(pressed.size)stir();
   if(pressed.size||rig.on)wake();
   if(pressed.size)wakeSound();
   if(paused==='wheel')setup.paint();
   if(lost&&!paused){panel('menu');$('padLost').hidden=false}
   const prize=mode.scene&&!paused; // first the prize
   if(hit('menu')&&!prize)return paused?close():panel('menu');
   if(paused||prize)return;
   if(hit('up'))shift=1;else if(hit('down'))shift=-1;
   if(film.active)return void(hit('enter')&&film.press());
   if(hit('enter')&&story.talking)story.next();else if(story.held)return;
   else if(hit('enter'))meets.enter()||mode.enter();else if(hit('camera'))camera();else if(hit('reset'))reset();
 }
 /** Keys, gamepad or wheel, whichever is in use, and the gear the player has chosen. */
 function controls(keys){
   // The space bar beside a wheel is only its handbrake: the wheel keeps steering and its force.
   if(pad.active||keys.forward||keys.back||keys.left||keys.right)rig.rest();
   const spec=specs[car.kind]||null,drag=mode.drag&&!!spec;if(drag&&mode.held)shift=0; // first the lights
   const manual=(box.manual||drag)&&!!spec;
   const burns=(car.spec||spec)?.drive==='rear'; // both pedals at a stand spin the rear wheels, see BURN in dynamics.js
   const input=rig.drive(car.speed,manual,rig.on?keys:pad.drive(keys,car.speed,manual,burns),burns);
   const {gear,refused}=(drag?dragBox:box).want(car,spec,shift,rig.lever);
   if(mode.rolling)box.follow(car.phys,(car.engine?.gear??0)+1);
   shift=0;if(refused&&!mode.rolling)notify('Šim ātrumam pārnesums neder',1200);
   if(!drag){lastGear=1;left=0;return gear===null?input:{...input,gear}}
   // An H-pattern passes neutral: what counts is the engine speed when the old gear was left.
   // After a crash there is no need to change down by hand, and the brake is the way back as usual.
   if(rig.lever===null&&(gear>1&&car.speed<1.5||input.back&&!input.forward&&car.speed<1)){dragBox.set(true);lastGear=1;left=0;return input.back&&!input.forward?input:{...input,gear:1,pace:1}}
   if(gear!==lastGear&&!left)left=car.engine?.rpm||0;
   if(gear>lastGear&&left){const how=grade(spec,lastGear-1,left);pace=PACE[how];mode.shifted(how)}
   else if(gear&&gear<lastGear)pace=1;
   if(gear){lastGear=gear;left=0}
   return {...input,gear,pace};
 }
 function showPad(on){
   if(on===onPad)return;
   onPad=on;document.body.classList.toggle('pad',on);
   if(!on)return menus.hide();
   $('padHelp').open=true;if(paused!=='settings')settingsTab('vadiba');$('padLost').hidden=true;
   keyList.paint();$('dynoClose').dataset.hint=labels(pad.id).b;
 }
 function readPad(now){
   // A click into the panorama also takes the focus away, but the game is still in front.
   if(away&&document.activeElement?.tagName!=='IFRAME'){rig.sleep();return pad.sleep()}
   readRig(now);
   const {pressed,found,lost,strange}=pad.poll(),hit=n=>pressed.has(n),does=id=>padBinds.keys(id).some(hit);
   if(strange&&!rig.known)tell('Atrasta stūre vai cita vadība. Iestati to pauzes izvēlnē',4200);
   if(found)tell('Pults pievienota. Vadība: '+labels(pad.id).menu,3400);
   const viewed=(pressed.size||pad.touch?.click)&&stir();
   if(pressed.size||pad.busy||pad.touch?.click){wake();wakeSound()}
   if(lost){showPad(false);if(!paused){panel('menu');$('padLost').hidden=false}}
   showPad(pad.active);
   // The button that is being given away does nothing else until it is let go.
   if(keyList.waitsPad){if(pressed.size){keyList.button(pressed);pad.release()}return}
   if(mode.scene&&!paused)return menus.step(now,'win',pad,pressed); // the prize of a beaten boss
   if(story.choosing&&!paused&&!hit('menu'))return menus.step(now,'firstCar',pad,pressed);
   if(film.active&&!paused&&!hit('menu'))return void(pressed.size&&(hit('a')||hit('b')?film.press():film.wake()));
   if(story.talking&&!paused&&!hit('menu'))return menus.step(now,'talk',pad,pressed);
   if(mode.choosing&&!paused&&!hit('menu')){menus.step(now,'',pad,pressed);return mode.garagePad(now,pad.way,hit)}
   if(hit('menu'))paused?close():panel('menu');
   else if(story.held&&!paused);
   else if(pad.touch?.click||padBinds.keys('map').some(n=>hit(n)&&!(paused&&inMenus(n))))mode.ask(toggleMap)||toggleMap();
   else if(!paused){
     if((box.manual||mode.drag)&&(does('up')||does('down')))shift=does('up')?1:-1;
     if(hit('b')&&mode.testing)mode.cancel();
     else if(does('enter')){if(!meets.enter()&&(!$('prompt').hidden||!guide.answer()))mode.enter()}
     else if(does('ride'))ride.act();
     else if(does('camera'))camera();
     else if(does('career'))mode.toggle();
     else if(does('missions'))toggleStory();
     else if(does('garage'))toggleGarage();
     else if(does('reset'))reset();
     else if(does('gears'))shifting();
     else if(does('abs'))switchAbs();
     else if(does('look'))notify(world.inspect());
     else if(does('scenic')){if(!viewed)scenic()}
     else if(does('clean'))$('hud').classList.toggle('clean');
   }else return menus.step(now,paused,pad,pressed);
   menus.step(now,paused,pad,new Set());
 }
 function release(){
   keys.clear();pad.release();steer.rest();releaseButtons();
 }
 let closeTeam;
 /** The player himself closes the panel. In the paint shop he is asked first about what he has not paid for. */
 function close(){if(!mode.ask(()=>panel('')))panel('')}
 function panel(name){
   if(unsteered){if(name!=='steerPick'&&name!=='steerHold')return}
   else if(nameless&&paused==='account'&&!name)name='named';
   else if(nameless&&name!=='named'&&name!=='account'){$('nameSay').textContent='Vispirms ieraksti savu vārdu.';return $('nameInput').focus()}
   if(!name&&newsPending)name='updates';
   if(farewell&&paused==='shop'&&name!=='shop'&&partingScene(name))return;
   if((story.active||film.active)&&!DURING.has(name)){name='';notify(film.scene?.shop?'Vispirms pabeidz darbu darbnīcā vai izlaid ainu':film.active&&!story.active?'Vispirms noskaties ainu. To var izlaist ar pogu':'Vispirms izbrauc sākumu. To var izlaist pauzes izvēlnē',3600)}
   if(ride.busy&&name&&!ALONG.has(name)){name='';notify('Vispirms izkāp no '+(net.player(ride.driver)?.name||'cita spēlētāja')+' auto',3000)}
   if(paused==='shop'&&name!=='shop')mode.untried();
   if(fitting&&name!=='shop'){fitting.cancelled=true;cover.hide()}
   if(name){showWho(false);cats.close()}
   if(paused==='team'&&name!=='team'){closeTeam();closeTeam=null}
   keyList.stop();volumeBox(false);paused=name;film.hold(!!name);release();simulation.reset();smooth.clear();idleSince=0;
   if(name)stir();
   if(!STAGE.has(name))world.stage(null);
   if(name==='settings')settingsTab($('settings').dataset.tab);else adjust(false);
   $('overlay').hidden=!name;
   for(const card of $('overlay').children)card.hidden=card.id!==name;
   if(name==='menu'){
     $('raceActions').hidden=story.active||film.active||!(race||mode.racing||mode.trying);
     $('menuSimple').hidden=!touch||story.active||film.active||!simplerOffer.open;$('simpleRace').hidden=$('raceActions').hidden;
     $('restartRace').hidden=!!mode.group||mode.trying;$('leaveRaceText').textContent=mode.trying?'Beigt izmēģinājumu':'Iziet no gonkas';
     guide.menu();[$('menuBoss').textContent,$('menuCar').textContent]=mode.lines;$('menuMore').open=false;
     $('fabiaLabel').textContent=car.kind==='fabia'?'Atgriezties savā auto':'Braukt ar Škoda Fabia';
     $('carStats').open=false;mode.carStats()}
   if(name==='menu'||name==='settings')$(name).scrollTop=0;
   $('hud').hidden=!!name;$('padLost').hidden=true;
   if(name==='lobby')lookForRooms();
   if(name==='team')closeTeam??=teamView(()=>panel('story'));
   if(name==='wheel')setup.open();else setup.close();
   if(name==='map'){
     $('best').textContent=[...trials,gonka].filter(personal).map(t=>t.name+' '+clock(personal(t))).join(', ');
     $('exitRace').hidden=!race;map.open();
   }
   if(name)sound.update(0,car,0,false,true);
   if(document.activeElement instanceof HTMLElement)document.activeElement.blur();
   if(name==='updates'){
     showNews();
     if(newsPending){save('versija',updates[0].version);newsPending=false}
   }
   if(name==='menu')$(name).focus({preventScroll:true});
   setStage(name);
 }
 // Behind the pause menu and the blacklist the player's car is seen from all sides. While something is acted or shown, the picture stays as it is.
 /** The panels a passenger can open. The others have to do with his own car, which is not here. */
 const ALONG=new Set(['menu','settings','map','updates','wheel','steerPick','steerHold','howto','buj','spot','named','account','results']);
 const STAGE=new Set(['menu','career','intro','shop']);let staged=false,shot=0,slow=0,resized=false;
 /** The part of the screen that the open panel leaves free, for world.stage(). */
 function freeSpace(name){
   const {clientWidth:W,clientHeight:H}=$('scene');
   const space=name==='career'?'careerSpace':name==='menu'?'pauseSpace':name;
   const r=$(space).getBoundingClientRect();
   let [l,t,right,b]=space!==name?[r.left,r.top,r.right,r.bottom]:r.width<W*.7?[r.right,0,W,H]:[0,0,W,r.top];
   if(right-l<W*.15||b-t<H*.15)return {x:0,y:0,w:.55,h:.7};
   return {x:(l+right)/W-1,y:1-(t+b)/H,w:(right-l)/W,h:(b-t)/H};
 }
 function setStage(name){
   const was=staged;staged=STAGE.has(name)&&!(name==='shop'&&mode.selling)&&!loading&&!film.active&&!story.active&&!mode.testing&&!mode.choosing&&!mode.parked&&!mode.scene&&!sinking(car);
   $('overlay').classList.toggle('stage',staged);
   if(!staged)return world.stage(null);
   world.stage(freeSpace(name),name==='shop');if(!was){shot=0;slow=0}resized=true;
 }
 /** In the paint shop the right stick moves the camera, on every tab. The list follows the mark by itself. */
 function turnCar(pad,dt){
   if(!staged||paused!=='shop'||mode.shop!=='krasotava')return false;
   const x=pad.lookX,y=pad.lookY;if(x||y){world.orbitBy(x*dt*2.4,y*dt*1.1);resized=true}
   return true;
 }
 // In a workshop the car can be turned by hand, also where the picture otherwise stands still.
 $('scene').addEventListener('pointermove',e=>{if(staged&&e.buttons)resized=true});$('scene').addEventListener('wheel',()=>{if(staged)resized=true},{passive:true});
 /** One frame of that backdrop: 30 a second. A weak phone, a slow computer and whoever wants no motion get a single picture. */
 function backdrop(now){
   if(paused==='map')map.live(now);
   if(!staged)return;
   if(refit){refit=false;world.resize();world.stage(freeSpace(paused));resized=true}
   const quiet=poor||calm||empty||slow>3;
   if(world.changing)resized=true; // another car, kit or the first sticker shows only after some more pictures, when its shaders are there
   if(!resized&&(quiet||away||now-shot<30))return;
   if(shot&&!resized)slow=now-shot>110?slow+1:0;
   world.turnStage(quiet||!shot?0:Math.min(.1,(now-shot)/1000));shot=now;resized=false;
   const others=company().concat(mode.others());
   const {sign,course,track,walls}=signposts();world.draw(0,surface().type,sign,0,0,others,{i:errand.goal??-1,act:'',cargo:errand.cargo,mood:0,shop:mode.shop,races:mode.races},[],course,track,calmTown()?passing:null,walls);
 }
 const DURING=new Set(['','menu','settings','wheel','updates','saves','story','team','account','spot','howto','buj','named','laiki','steerPick','steerHold']); // open while the story is told
 function stopRace(){
   race=running=false;next=0;$('race').hidden=true;
 }
 /** After the car has been moved from `from`: a place that is far away takes a moment to draw, and nobody should look at a frozen street. */
 const FAR=250,GRID=12000; // ms: he who starts a race before the others are ready waits so long for them at most
 function jumped(from,title,where){
   const others=unmet();
   if(!loading&&!story.active&&!film.active&&(others||Math.hypot(car.x-from.x,car.z-from.z)>FAR)){idleSince=0;cover.jump(title,where,others?GRID:undefined,mode.racing?'starts':undefined)}
 }
 function go(place,head,keep=false){
   if(ride.busy){panel('');return notify('Vispirms izkāp no auto',3000)}
   const from={x:car.x,z:car.z};
   const lost=!keep&&errand.i>=0,quit=!keep&&mode.jumped();
   if(!keep)stopErrand();
   stopRace();endSlide(false);spawn(place,head);if(place.exact)Object.assign(car,{x:place.x,z:place.z,dir:place.dir});
   // A selected road can end inside a mapped building or at the playing boundary.
   if([-1.12,0,1.12].some(d=>blocked(car.x+d*Math.sin(car.dir),car.z-d*Math.cos(car.dir),.88,false,true,winter))){
     const q=closest(place.x,place.z,true,r=>r.w>=5&&r.p.every(([x,z])=>!blocked(x,z,1.8)));
     spawn(q.s?{x:q.x,z:q.z}:places[0],head);
   }
   world.reset(place===places[0]);panel('');jumped(from,place===ligoStart?'Dodamies uz startu…':'Pārceļamies…',place.name);
   const goal=addresses.get(place.name);
   if(errand.i<0&&!story.active)map.mark(goal);
   if(goal)notify(place.name+' · '+Math.round(Math.hypot(car.x-goal.x,car.z-goal.z))+' m līdz mājai',4000);
   else if(place.name||lost||quit)notify([place.name,quit?'Sacīkste pārtraukta':lost?'Misija pārtraukta':''].filter(Boolean).join(' · '));
 }
 function start(t){
   if(story.active||mode.busy()||ride.busy)return;
   trial=t;
   go(ligoStart);race=true;running=false;next=1;lap=0;
   passed=[];solo.clear();timed();$('race').hidden=false;
   notify(trial.name+' · spied gāzi un seko bultām līdz finišam',3400);
 }
 function reset(){
   if(film.active)return;
   if(story.held)return paused&&panel('');
   if(race)return start(trial);
   if(mode.testing)return mode.cancel();
   if(mode.parked)return; // a car is rolling out of its garage
   if(mode.racing){if(paused)panel('');return mode.rescue()}
   go({x:car.x,z:car.z},car.dir,true);notify('Auto novietots uz ceļa');
 }
 /** The car is at the bottom of a pond: it is pulled out and stands on the road, and that has been paid for. */
 function pulledOut(paid){
   if(race)start(trial);
   else if(mode.racing)mode.rescue(true);
   if(onPond(car.x,car.z))go({x:car.x,z:car.z},car.dir,true); // also after the finish, where nobody is put back on the course
   notify('Auto noslīka! Tas ir atpakaļ uz ceļa · '+(paid?'−'+paid+' €':'maks tukšs'),4200);
 }
 // Errands. The rules are in missions.js, this part only shows them.
 const metres=m=>m<995?Math.round(m/10)*10+' m':(m/1000).toFixed(1).replace('.',',')+' km';
 function showErrand(){
   const m=missions[errand.i],goal=errand.goal;
   $('mission').hidden=!m;$('action').hidden=true;$('cargo').hidden=!errand.cargo;
   if(!m)return map.mark(null);
   $('missionIcon').setAttribute('href','#'+m.icon);$('actionIcon').setAttribute('href','#'+goal.icon);
   $('missionName').textContent=goal.name;$('actionText').textContent=goal.doing;
   map.mark({x:goal.x,z:goal.z,address:goal.name,p:Array.from({length:20},(_,k)=>[goal.x+10*Math.sin(k*.31416),goal.z-10*Math.cos(k*.31416)])});
 }
 function stopErrand(){
   mood=0;$('haze').hidden=true;
   if(errand.i<0)return;
   errand.stop();showErrand();
 }
 function startErrand(i,round=false){
   if(mode.busy())return;
   go(from(i,places[0]),missions[i].head);if(net.room)queue();
   errand.start(i,round);showErrand();notify(missions[i].task,4200);if(missions[i].pickup)tell(pick(eggs.ask),5200);
 }
 function record(key,time){
   const best=Number(read(key))||0;if(best&&best<=time)return false;
   save(key,time);return true;
 }
 // A cigarette at Brāļu kapi in free driving: no clock, no record, and driving off ends it.
 const mayPuff=()=>roaming()&&!mode.chasing&&!film.active&&!sinking(car)&&atBreak(car);
 const rest={offer:BREAK.offer,near:()=>puffing<0&&mayPuff(),start(){
   if(Math.abs(car.speed)>=.6)return notify('Vispirms apstājies');
   puffing=sipAt=0;$('actionIcon').setAttribute('href','#'+BREAK.icon);$('actionText').textContent=BREAK.doing;
 }};
 function puffPaint(dt){
   if(puffing<0)return;
   const off=!mayPuff()||Math.abs(car.speed)>1.5;
   if(!off&&!paused)puffing+=dt;
   if(off||puffing>=BREAK.seconds){puffing=-1;$('action').hidden=true;if(!off)notify(BREAK.done);return}
   hide($('action'),false);$('actionBar').style.transform='scaleX('+(puffing/BREAK.seconds).toFixed(3)+')';
   if(puffing>=sipAt){sipAt=puffing+1.9;sound.sip(BREAK.icon)}
 }
 function errandStep(t,type){
   const event=errand.step(t,car,type);
   if(event==='stop')sipAt=0;
   if(event==='loaded'){whole=errand.cargo.left;sound.win();showErrand();return notify(pick(eggs.load),4800)}
   if(event==='spilt'){eggsGone();showErrand();return notify(pick(eggs.spilt),5200)}
   if(event!=='done')return;
   if(errand.cargo)return deliver();
   const {i,time,round,total}=errand,m=missions[i],fresh=record(errandKey(m.key),time);
   sound.win();net.errand(i,time);mood=m.mood;
   if(errand.next()){showErrand();notify(m.done+' '+clock(time)+(fresh?' · rekords':'')+'. Tālāk: '+missions[errand.i].name,5200);return}
   const all=round&&record(errandKey('abas'),total);
   errand.stop();showErrand();
   notify(m.done+' '+(round?'· abas kopā '+clock(total)+(all?' · rekords':''):clock(time)+(fresh?' · rekords':''))+(m.after?'. '+m.after:''),7000);
 }
 /** Velta has counted what is left: what she bakes of it, what she pays and what she says. */
 function deliver(){
   const {i,time,left}=errand,m=missions[i],late=left<0,n=errand.cargo.left,g=baked(n,late),run={eggs:n,time};
   const fresh=!late&&better(run,delivery(read(errandKey(m.key))));if(fresh)save(errandKey(m.key),n+' '+time.toFixed(2));
   const pay=mode.life.favour(m.key,g);
   sound.win();net.errand(i,time);errand.stop();showErrand();
   notify(eggs.name[g]+'! '+eggCount(n)+' · '+clock(time)+(late?' · par vēlu':fresh?' · rekords':'')+' · +'+pay+' €',5200);
   tell(pick(late&&eggs.late[g]||(g===3&&car.kind==='civic'?eggs.civic:eggs[g])),6500);
 }
 const eggCount=n=>n+(n%10===1&&n%100!==11?' ola':' olas');
 /** The cracks since the last frame are heard and felt. */
 function eggsGone(){
   const n=errand.cargo?.left??0,gone=whole-n;whole=n;if(gone<=0)return;
   sound.crack(gone);if(!calm)pad.rumble(Math.min(.6,.15+gone*.06));
 }
 function errandPaint(dt){
   const m=missions[errand.i];
   mood=Math.max(0,mood-dt);
   hide($('haze'),!mood);if(mood)$('haze').style.opacity=Math.min(1,mood/5).toFixed(2);
   if(!m)return;
   const busy=errand.hold>0,goal=errand.goal,load=errand.cargo;
   hide($('action'),!busy);
   if(busy){
     $('actionBar').style.transform='scaleX('+Math.min(1,errand.hold/goal.seconds).toFixed(3)+')';
     if(!m.pickup&&errand.hold>=sipAt){sipAt=errand.hold+1.9;sound.sip(m.icon)}
   }
   setText('missionInfo',errand.away<10?busy?goal.doing:'Apstājies aplī':Number.isFinite(errand.away)?metres(errand.away):'');
   const {left}=errand,late=left<0;
   setText('missionTime',Number.isFinite(left)?(late?'+':'')+clock(Math.abs(left)).slice(0,-3):clock(errand.time));
   $('missionTime').classList.toggle('late',left<20);
   if(!load)return;
   eggsGone();
   setText('eggsLeft',load.left);$('eggsLoad').style.transform='scaleX('+Math.min(1,load.load).toFixed(2)+')';
   $('cargo').classList.toggle('near',load.load>.7&&load.load<1);$('cargo').classList.toggle('over',load.load>=1);
 }
 function listErrands(){
   for(const [i,b] of [...$('errands').children].entries()){
     const kept=read(errandKey(missions[i].key)),load=missions[i].pickup&&delivery(kept),best=load?load.time:Number(kept);
     b.setAttribute('aria-pressed',String(errand.i===i));b.querySelector('em').textContent=best?(load?eggCount(load.eggs)+' · ':'')+clock(best):'';
   }
   const all=Number(read(errandKey('abas')));
   $('roundBest').textContent=all?'Abas pēc kārtas, labākais laiks '+clock(all):'';
   $('stopMission').hidden=errand.i<0;
 }
 function toggleErrands(){listErrands();panel(paused==='missions'?'':'missions')}
 // The caps, see caps.js. They are there only while he drives freely, and nothing on the screen or the map tells of them before he takes one.
 const roaming=()=>!race&&errand.i<0&&!mode.racing&&!mode.trying&&!mode.testing&&!mode.scene&&!mode.choosing&&!mode.parked&&!story.active&&!ride.busy;
 let capTimer=0;
 function capTaken(i){
   const got=mode.life.collect(i);if(!got)return;
   const count=got.n+' / '+got.of,card=got.first||got.all;
   world.caps.take(i);if(!calm)pad.rumble(.25);
   if(!card){
     sound.cash();capPicture($('capIcon'));$('capCount').textContent=count;$('capPay').textContent='+'+got.money+' €';
     $('capGot').hidden=false;clearTimeout(capTimer);capTimer=setTimeout(()=>{$('capGot').hidden=true},3000);
     return;
   }
   sound.win();endSlide(false);capPicture($('capsPicture'));
   $('capsTitle').textContent=got.all?'Visi korķi savākti!':'Pirmais korķis!';
   $('capsSay').textContent=got.all?'Tu atradi visus '+got.of+' Mežpils korķus. Priekuli tu tagad zini labāk nekā Gatis!':'Priekulē ir izmētāti '+got.of+' sarkani Mežpils korķi. Brauc tiem cauri un savāc!';
   $('capsHow').hidden=got.all;$('capsEach').textContent=REWARD+' €';$('capsPrize').textContent='+'+got.money+' €';$('capsCount').textContent=count;
   $('capsGo').textContent=got.all?'Braukt tālāk':'Savākšu visus!';
   panel('caps');
 }
 // Friends who start at the same place line up along the road instead of standing in one spot.
 let slot=0,arrived=false;
 const taken=([x,z])=>net.others().some(o=>Math.hypot(o.x-x,o.z-z)<5);
 function queue(){
   if(!net.room&&!net.town||!slot&&!taken([car.x,car.z]))return;
   const line=lineUp(16),order=line.map((_,i)=>line[(slot+i)%line.length]);
   [car.x,car.z,car.dir]=order.find(p=>!taken(p))||order[0];world.reset(false);
 }
 // The positions of the others arrive a moment after joining.
 function makeRoom(){
   const {x,z}=car;
   setTimeout(()=>{if(slot>0&&car.x===x&&car.z===z&&errand.i<0&&!race&&taken([x,z]))queue()},1300);
 }
 function rebuild(){
   const count=restoreObjects();world.clearFragments();
   if(paused)panel('');
   if(count&&(dimensions[car.kind]?carBlocked(car.x,car.z,car.dir,car.kind):
    [-1.23,0,1.23].some(d=>blocked(car.x+d*Math.sin(car.dir),car.z-d*Math.cos(car.dir),.9,false,true,winter))))reset();
   notify(count?'Atjaunoti ceļmalas objekti · '+count:'Visi ceļmalas objekti jau ir vietā');
 }
 function zeroTrip(){
   car.km=0;mode.count();if(paused)panel('');
   notify('Brauciena skaitītājs atiestatīts');
 }
 // Points grow with angle, speed and the length of an unbroken drift.
 function sliding(t,hit){
   // Contests score their own drifts. Never carry a free-drive bonus into an event.
   if(race||mode.racing||errand.i>=0||story.active){
     if(slideRun.points)endSlide(false);
     return;
   }
   if(hit>1.4)return endSlide(false);
   if(cruise(slideRun,t,car))endSlide(true);
 }
 function endSlide(keep){
   const s=slideRun,points=Math.round(s.points);
   if(keep&&points>=60&&lab.on)notify('Drifts '+points+' · ar savu fiziku neskaitās',2600);
   else if(keep&&points>=60){
     const record=points>s.best;
     if(record){s.best=points;save(driftKey,points)}
     const pay=mode.testing||mode.trying?0:mode.life.drift(car.kind,points);
     notify((record?'Jauns drifta rekords! ':'Drifts ')+points+(pay?' · +'+pay+' €':''),2600);
   }
   s.points=s.time=s.rest=0;$('drift').hidden=true;
 }
 function driftMeter(){
   // In a contest the same panel shows what is not yet banked, the same figure as on the board. The record is of free driving only.
   if(ride.on)return; // that of the driver, see ride-show.js
   const s=mode.contest||slideRun,off=s.points<25;hide($('drift'),off);if(off)return;
   setText('driftPoints',Math.round(s.points));
   setText('driftInfo',Math.round(Math.abs(car.slip)*180/Math.PI)+'° · ×'+s.factor+(s.best?' · rekords '+s.best:''));
 }
 function chooseCar(id,quiet=false){
   if(!mode.life.has(id))return;
   if(mode.chasing){panel('');return notify('Ne tagad, policija pakaļ!')}
   if(mode.testing)mode.cancel();
   const quit=id!==car.kind&&mode.quit();
   save('car',id);driveVehicle(id);
   panel('');if(!quiet)notify((quit?'Sacīkste pārtraukta · ':'')+garage.find(g=>g.id===id).name);
 }
 function driveVehicle(id){
   net.car(id,shownLook(id));endSlide(false);world.setCar(id);car.phys=null;mode.fit();showGarage();
   // A longer car can reach a wall behind the previous parking spot.
   if(dimensions[id]&&carBlocked(car.x,car.z,car.dir,id,false)){
     spawn({x:car.x,z:car.z},car.dir);world.reset();
   }
 }
 // This loan never changes the saved car, the garage or the public #auto links.
 async function loan(kind,from){
  if(paused!==from)return;
  if(!roaming()||occupied()||nameless||sinking(car))return 'Šī izvēle pieejama brīvajā braukšanā.';
  if(Math.abs(car.speed)>.5)return 'Vispirms apstājies.';
  const back=car.kind===kind;
  const id=back?(mode.life.has(read('car'))?read('car'):mode.life.cars[0]):kind;
  try{await loadCar(id)}catch{return 'Neizdevās ielādēt modeli.'}
  if(id.startsWith('vespa')&&await konts.scooter()!==id)return 'Neizdevās apstiprināt piekļuvi.';
  if(paused!==from||!roaming()||occupied())return;
  driveVehicle(id);panel('');notify(back?'Atkal savā auto':loanVehicles[id]+' · brīvā braukšana');
 }
 // The world is built for one season. Reload and carry on from the same spot.
 function season(snow,morning=false,rain=false){
   if(snow===winter&&morning===december&&rain===rainy)return panel('');
   mode.leaveGarages();
   if(!snow&&onTrip()&&homeward())return mode.goHome();
   if(net.room&&snow!==winter){
     if(morning||rain)return notify('Vispirms istabā izvēlieties vasaras saķeri',3200);
     if(net.host)net.season(snow);else notify('Gadalaiku istabā maina tās saimnieks',3200);
     return;
   }
   if(!snow&&!morning)rememberRain(rain);
   reload(snow,net.available?invited:'',morning,rain);
 }
 // A race on the ice started in another season: the page loads in winter, straight on its grid, and afterwards goes back.
 const TRIP='priekule.ziemasGonka';let wayBack=null;
 try{if(winter)wayBack=JSON.parse(sessionStorage.getItem(TRIP));sessionStorage.removeItem(TRIP)}catch{}
 /** `code`: the room where the others come together who race along, see `tour` in together.js. */
 function winterRace(id,code=''){
   const {x,z,dir}=mode.returnTo||car;
   try{sessionStorage.setItem(TRIP,JSON.stringify({id,code,room:net.room,snow:winter,shoes:mode.shoes,fight:mode.life.pause,at:[x,z,dir],morning:december,rain:rainy}))}catch{}
   reload(true,code);
 }
 /** He is in the room of such a race together. */
 const onTrip=()=>!!wayBack?.code&&net.room===wayBack.code;
 const homeward=()=>!wayBack||net.room&&!onTrip()?'':wayBack.snow?'Atpakaļ uz pilsētu':wayBack.morning?'Atpakaļ uz decembri':'Atpakaļ uz vasaru';
 function goHome(){
   if((mode.shoes==='on'||wayBack.fight)&&!wayBack.snow)try{sessionStorage.setItem(TRIP+'.riepas','ja')}catch{}
   reload(wayBack.snow,wayBack.room,wayBack.morning,wayBack.rain);save('resume',JSON.stringify(wayBack.at));
 }
 function savePosition(){
   const {x,z,dir}=mode.returnTo||car;
   save('resume',JSON.stringify([x,z,dir]));
 }
 function reload(snow,room,morning=false,rain=false,choice=false){
   if(!loading)savePosition();
   straight();const url=new URL(seasonLink(snow,'',morning,rain),location.href);
   if(choice)for(const key of ['vienkarss','atrs','viegls','videjs','ultra','ultraplus','pilns'])url.searchParams.delete(key); // or the address would decide instead of the player
   if(room)url.searchParams.set('istaba',room);else url.searchParams.delete('istaba');
   location.assign(url);
 }
 restart=()=>reload(winter,net.room?invited:'',december,rainy,true);
 // The career. Its rules are in career.js, races and workshops in career-mode.js.
 const mode=careerMode({startLigo:t=>t===gonka?mode.busy()||meets.open('ligo5'):start(t),badge:()=>konts.badge(),traffic:()=>calmTown()?passing.cars:null,rest,online:/^https?:$/.test(location.protocol),meet:id=>meets.open(id),panel,shopFilm,shopFarewell,paused:()=>paused,notify,clock,sound,map,world,read,save,metres,hour:setHour,
   choose:id=>chooseCar(id,true),drive:id=>driveVehicle(id),padName:n=>labels(pad.id)[n],room:()=>!!net.room,garage:()=>toggleGarage(),season(){showGarage();panel('garage')},winterRace,homeward,goHome,away:()=>onTrip(),crowd:()=>!!net.id&&!(winter&&net.room),pickCar:then=>meets.pickCar('',then),key:id=>binds.label(id),button:id=>padBinds.label(id),busy:()=>race||errand.i>=0||!!net.room||story.active,errand:()=>race||errand.i>=0,teleport:p=>go({x:p.x,z:p.z,dir:p.dir,name:p.event.name,exact:true}),told:()=>!story.active&&!ride.busy,guest:()=>ride.busy,arrived:i=>ride.arrived(i),act:acted,words:()=>film.subtitles,waiting:()=>story.waiting||film.active,setLevel,level:()=>difficulty,rolling:()=>story.rolling,
   repainted(){world.setCar(car.kind);net.car(car.kind,shownLook(car.kind))},
   lit(){world.neon(looks(car.kind).neon);net.car(car.kind,shownLook(car.kind))},
   // What he only looks at, on top of what the car has. Nobody else in the room sees it.
   tryOn(change){world.tryOn({...looks(car.kind),...change});resized=true},
   get sprays(){return world.sprays},
   turn(way){world.turnTo(way);resized=true},screenWay:(ways,x,y)=>world.screenWay(ways,x,y),
   wheels(on){world.wheels(on);resized=true},
   framed(){if(staged){world.stage(freeSpace(paused));resized=true}},
   raised(){world.raise(looks(car.kind).height,true);net.car(car.kind,shownLook(car.kind));still()},
   quietGoal(){if(errand.i>=0)stopErrand()},
   leave(){stopErrand();stopRace();endSlide(false);idleSince=0},
   place(p,title){const from={x:car.x,z:car.z};Object.assign(car,{x:p.x,z:p.z,dir:p.dir,speed:0,steer:0,slip:0,turn:0,spin:0,gas:0,braking:false,locked:false,phys:null});world.reset(false);if(title)jumped(from,title)}});
 looks=kind=>borrowed?.kind===kind?borrowed.look:mode.life.look(kind);
 const shownLook=kind=>[mode.life.car(kind)?.krasa??null,Math.round(looks(kind).rust*RUST_STEPS),mode.life.car(kind)?.neonkrasa??null,looks(kind).height||0,looks(kind).rims||0,mode.life.car(kind)?.buferi??null,looks(kind).rimStyle??null,looks(kind).rimColor??null,looks(kind).offset||0,looks(kind).rearOffset??null,looks(kind).plate??null,looks(kind).stickers??null];
 // Whatever a workshop has done to the car, the others hear of it.
 let lookSent='';const tellLook=()=>{if(ride.busy)return;const now=car.kind+shownLook(car.kind);if(now!==lookSent){lookSent=now;net.car(car.kind,shownLook(car.kind))}};
 const story=storyMode({mode,world,map,sound,film,act:acted,notify,metres,panel,
   place(p){Object.assign(car,{x:p.x,z:p.z,dir:p.dir,speed:0,steer:0,slip:0,turn:0,spin:0,gas:0,braking:false,locked:false,phys:null});world.reset(false)},
   spawn(){spawn(places[0]);world.reset(true)},
   // A weak phone needs seconds for the shaders of another car, and the picture is black for less than half a one.
   veil(){if(!poor||!touch&&!xbox||world.basicView||loading||film.active||!world.changing)return;world.hasten(()=>cover.still);cover.jump('Sagatavo auto…','',8000,'auto maiņa')},
   chosen(id){save('car',id);net.car(id);showGarage()},
   describe(id){const {name,detail}=garage.find(g=>g.id===id);return {name,facts:detail}},tip:id=>guide.tip(id),ended:()=>guide.first()});
 const occupied=()=>loading||story.active||film.active||race||mode.racing||mode.trying||mode.testing||mode.scene||mode.chasing||mode.choosing||mode.parked||ride.busy;
 // The physics panel of one account, see fizika.js.
 const lab=physics({car,free:()=>roaming()&&!mode.chasing&&!mode.group,ground:()=>surface().type,snow:winter,name:id=>garage.find(g=>g.id===id)?.name||loanVehicles[id],wheel:()=>rig.on,read,save,notify,hud:$('hud')});
 // Marta, who shows a new player round. She is silent while anything else goes on.
 let views=0;
 const guide=tourMode({map,steer:()=>ways.find(w=>w.id===steer.way)?.sign,sound,read,save,notify,metres,story:()=>story,button:n=>{const a=padActions.find(a=>a.keys[0]===n);return a?padBinds.label(a.id):labels(pad.id)[n]},key:letter=>binds.label(actions.find(a=>a.keys[0]==='Key'+letter).id),lead:id=>mode.lead(id),reveal:e=>mode.reveal(e),
   picture:()=>{const {life}=mode,{state}=life,own=life.car(car.kind);return {won:Object.values(state.wins).reduce((a,b)=>a+b,0),ready:life.ready,beaten:state.beaten,cars:life.cars.length+life.waiting.length,
    tuned:life.cars.some(k=>{const t=life.car(k);return t.ecu||t.stage2||t.turbo||t.sprauslas||t.konuss}),fuel:own?own.fuel/tanks[car.kind]:1,shape:own?own.shape/100:1,heat:mode.heat,winter}},
   open:name=>name==='career'?mode.toggle():panel(name),
   now:()=>({speed:car.speed,x:car.x,z:car.z,panel:paused,shop:mode.shop,view:views,
    busy:occupied()||errand.i>=0||!!net.room})});
 setHour(mode.life.state.hour);
 // The saved games. Opening the game once with #testi adds starts further on in the career.
 if(params.has('testi'))save('testi','ja');
 const showSaves=savesMenu({store,life:mode.life,testing:read('testi')==='ja',notify,
   reload(){straight();location.hash='';location.reload()}}); // a link to a car or a place is done with
 $('replayStory').onclick=()=>{location.hash='sakums';location.reload()};
 $('mapLeaders').onclick=()=>mode.best(race?trial:trials[0]);
 // From the spot where he is now into the scene and back again.
 const rerun=id=>BEGINNING.has(id)||scenes[id].shop?(savePosition(),location.hash='aina='+id,location.reload()):roaming()&&!mode.chasing?acted([id],null,true):notify('Vispirms pabeidz iesākto',3200);
 // The story: its acted scenes in their order, those he has seen can be watched again, the others say when they come.
 const reels=TALE.filter(id=>scenes[id]).map((id,i)=>{
   const li=document.createElement('li'),b=document.createElement('button');
   b.innerHTML='<i>'+String(i+1).padStart(2,'0')+'</i><b></b><span></span><svg><use/></svg>';b.querySelector('b').textContent=scenes[id].title.replace(/[“”]/g,'');
   b.onclick=()=>rerun(id);li.append(b);$('storyList').append(li);return [id,b];
 });
 function toggleStory(){
   if(paused==='story')return panel('');
   let seen=0,next=false;
   for(const [id,b] of reels){
     const had=mode.life.seen(id)||mode.told(id)||(id==='hg'&&mode.life.seen(oldWorkshopScene)),boss=mode.reelOf(id);seen+=had;b.disabled=!had||noFilms||story.active;
     const now=!had&&!next;if(now)next=true;
     b.className=had?'seen':now?'now':'';b.querySelector('use').setAttribute('href',had?'#play-icon':'#lock-icon');
     b.querySelector('span').textContent=had?'Noskatīties vēlreiz':id==='asas-riepas'?'Kad pirmo reizi maini riepas':id==='hg'?'Kad pēc remonta vai uzlabojuma izej no darbnīcas “'+scenes[id].shop.short+'”':boss?(now?'Nākamā aina · ':'')+boss:'Spēles sākumā';
   }
   $('storyNext').textContent=mode.lines[0];$('storyBar').style.transform='scaleX('+seen/reels.length+')';$('storyCount').textContent=seen+' no '+reels.length+' ainām';
   $('storySay').hidden=!noFilms;$('storySay').textContent=world.basicView?'Bez WebGL 2 stāsts turpinās bez filmām.':'Ar grafiku “Ātra” ainas nerāda, bet stāsts iet uz priekšu tāpat.';
   panel('story');
 }
 $('openTeam').onclick=()=>panel('team');
 $('storyGo').onclick=()=>mode.toggle();
 flushCareer=()=>mode.life.flush();
 $('fabiaRide').onclick=async()=>{
  const why=await loan('fabia','menu');
  if(why)$('fabiaLabel').textContent=why;
 };
 accountPanel=accountMenu({konts,notify,scooter:async()=>loan(car.kind.startsWith('vespa')?car.kind:await konts.scooter()||'vespa','account'),close:()=>panel(nameless?'named':'')});
 $('goAccount').onclick=$('nameAccount').onclick=()=>{
  $('scooterRide').textContent=car.kind.startsWith('vespa')?'Atgriezties savā auto':'Braukt ar Vespa';
  panel('account');accountPanel.open()
 };
 // Atverot saiti, lapa paslēpjas, un spēle pati apstājas pauzē (visibilitychange zemāk).
 for(const id of ['goSaves','catsQuiet','catsButton'])$(id).insertAdjacentHTML('afterend',discord());
 for(const link of document.querySelectorAll('#hud .discord')){link.tabIndex=-1;link.onclick=()=>link.blur()} // Enter braucot atver čatu, nevis saiti
 $('goSaves').onclick=()=>{showSaves();panel('saves')};
 // Playing together. The address of the page doubles as the invitation.
 let invited=roomCode(new URLSearchParams(location.search).get('istaba'));
 const net=network({badge:konts.badge,crew:()=>ride.host.poses(),
   state:()=>[car.x,car.z,wrap(car.dir),paused?0:car.speed,car.steer,car.slip,(car.braking?1:0)|(car.locked?2:0)|(mode.popping?4:0)|(car.spared?SPARED:0)|(car.burns&&!paused?BURNS:0)|(car.kind==='vespa70'&&car.body?.nose>.1?64:0)|mode.engineWord(paused)],
   onNotice:s=>tell(s),
   onSeason:(snow,room)=>reload(snow,room),onAlone:()=>wander(),onNear:m=>cats.hear(m),onRace:m=>meets.hear(m),onRide:m=>ride.hear(m),onLost:own=>{ride.end();meets.lost(own)},
   onErrand:(name,i,time)=>missions[i]&&tell(name+' '+missions[i].news+' · '+clock(time),4200),
   onPlayers(list,info){
     const joined=info.online&&$('inRoom').hidden;
     $('goLobby').classList.toggle('live',info.online);
     $('people').textContent=info.online?list.length:'';
     $('inRoom').hidden=!info.online;$('joinRoom').hidden=info.online;
     $('townSay').hidden=!info.town;$('townSay').textContent='Tu esi kopīgajā Priekulē'+(list.length>1?', kopā ar tevi te ir '+list.length+' spēlētāji.':'. Pagaidām citu te nav.');
     slot=info.online||info.town?list.findIndex(p=>p.id===info.me):0;
     // Only on the first arrival: after a break in the connection nobody is moved.
     if(info.town&&!arrived){arrived=true;if(roaming())makeRoom()}
     if(!info.online)return;
     if(joined)makeRoom();
     invited=info.room;$('roomName').textContent=info.room;$('roomTitle').textContent=info.title||'Istaba';
     $('players').replaceChildren(...list.map(p=>{
       const li=document.createElement('li'),b=playerName(p.name,p.badge);
       li.append(b,' · '+(loanVehicles[p.kind]||garage.find(g=>g.id===p.kind)?.name)+(p.id===info.me?' · tu':'')+(p.id===info.host?' · saimnieks':'')+(p.done?' · misijas '+missions.filter((m,i)=>p.done>>i&1).length+'/'+missions.length:'')+(DOING[p.doing]?' · '+DOING[p.doing].text:''));
       return li;
     }));
     const url=new URL(location.href);url.searchParams.set('istaba',info.room);url.hash='';history.replaceState(null,'',url);
   }
 });
 // Whoever is in no room is in the common town, unless he has chosen to drive alone.
 const single=()=>read('viens')==='ja';
 function wander(){if(net.available&&!net.room&&!single()&&isName(read('name')))net.roam(read('name'),car.kind,winter,shownLook(car.kind))}
 const doing=()=>film.active||mode.scene?4:mode.chasing?3:mode.trying?5:race||mode.racing?2:errand.i>=0||story.active?1:0;
 // In the common town strangers are not in the way of a race, a scene or the garages. A weak phone draws only the nearest.
 const inSight=new Set(),MOST=poor?3:touch?6:15;
 function company(){
   const all=ride.on?around().filter(o=>o.id!==ride.driver):around();if(mode.group||ride.race)return all;return net.town?nearby(all,car.x,car.z,MOST,inSight):all;
 }
 /** All of them, for the small map. */
 const around=()=>ride.race?net.others().filter(o=>o.id===ride.driver||(ride.race.ids?ride.race.ids.includes(o.id):!net.town)):mode.group?net.others().filter(o=>mode.group.has(o.id)):net.town&&(film.active||!roaming()&&errand.i<0&&!ride.on)?[]:net.others();
 const singleState=()=>{$('singleState').textContent=single()?'Ieslēgts':'Izslēgts';$('single').setAttribute('aria-pressed',String(single()))};
 singleState();$('single').hidden=!net.available;
 $('single').onclick=()=>{save('viens',single()?'ne':'ja');singleState();if(single()){if(!net.room){net.leave();$('townSay').hidden=true}}else wander()};
 // Races with the others: whoever drives about freely is asked.
 const meets=meeting({lift:id=>ride.offers(id),along:()=>ride.talking,$,net,notify,panel,paused:()=>paused,map,metres,clock,sound,free:()=>roaming()&&!mode.chasing&&!film.active,busy:()=>!!mode.shop||!!mode.races?.active,start:o=>film.active||story.active?null:mode.together(o),
   garage:()=>mode.life.cars.map(kind=>({kind,spec:mode.life.spec(kind)})),
   fuel:kind=>({level:mode.life.car(kind).fuel,capacity:tanks[kind],...mode.life.fuelOffer(kind)}),
   fill:kind=>{
    const r=mode.life.refuel(kind);
    if(r.litres){if(kind===car.kind)mode.fit();sound.pump(r.litres)}
    return r;
   },
   preload:kind=>loadCar(kind).then(()=>true,()=>{notify('Neizdevās ielādēt auto',3000);return false}),
   choose:kind=>{
    if(!roaming()||mode.chasing||film.active||!mode.life.has(kind)||!available(kind,true))return false;
    if(car.kind!==kind)chooseCar(kind,true);
    return car.kind===kind;
   },
   level:()=>difficulty,car,carName:kind=>garage.find(g=>g.id===kind)?.name||'',money:()=>mode.life.state.money,bet:n=>mode.life.bet(n),
   studs:()=>mode.studs(),unasked:()=>mode.unasked(),depart:code=>winterRace('gramzda',code),homeward,goHome:()=>mode.goHome(),alone:()=>mode.offer('gramzda'),
   finished:(route,time)=>{if(route.id==='ligo5'&&ligoRecord(gonka,time))notify('Jauns gonkas rekords! '+clock(time),6000)}});
 // In the car of another player: the page shows that car as if it were the own one, see passenger.js.
 /** The other car comes all at once, behind the loading screen: till then the picture would still show the last one. */
 /** The next gate and the arrows on the road: of the own race, or of the one the passenger sits in. */
 /** `sign`: what of the target stands on the road, the small map has all of it. */
 const shownWay=(target,course)=>({target,track:stage.track||null,walls:stage.walls||null,sign:unshown.has('rideGates')?null:target,course:course&&{...course,bare:unshown.has('rideArrows'),open:unshown.has('rideWalls')}});
 function signposts(){
  if(!ride.on){const target=mode.gate||(next&&trial.gates[next]);return {target,sign:target,track:mode.driftTrack,walls:mode.walls,course:mode.course||(race?trialCourse(trial.path,trial.marks,next):null)}}
  const w=ride.way;if(!w||!stage)return {target:null,course:null,track:stage?.track||null,walls:stage?.walls||null};
  if(stage.timed){const t=trials[w[0]],n=w[1];return t?.gates[n]&&n>0?shownWay(t.gates[n],trialCourse(t.path,t.marks,n)):{target:null,course:null}}
  const {gate,course}=wayOf(stage,w,car.speed);return shownWay(gate,course);
 }
 let stage=null; // what stands beside the road in the race of the driver with whom he rides along
 const swapped=title=>{if(!world.changing)return;world.hasten(()=>cover.still);cover.jump(title,'',8000,'auto maiņa')};
 const ride=passengers({shared:()=>meets.beside,$,net,notify,car,carName:kind=>loanVehicles[kind]||garage.find(g=>g.id===kind)?.name||'',paused:()=>paused,
   free:()=>roaming()&&!occupied()&&!film.active&&!sinking(car)&&!falling()&&!mode.shop,
   // For whoever sits in this car: the cars that the others do not hear of, and what is on the screen.
   sound,racing:()=>!!race||mode.racing,cars:()=>mode.others().concat(mode.group?net.others().filter(o=>net.bot(o.id)):[]),
   showing:()=>race?{b:packBoard(soloShown),r:'laiks',w:[trials.indexOf(trial),next||0]}:mode.showing(packBoard),
   course(id){stage=id==='laiks'?{timed:true}:id?mode.stage(id):null;map.course(stage?.p||null)},covered:()=>cover.on||world.changing,
   leapt(from,to){if(!loading&&Math.hypot(to.x-from.x,to.z-from.z)>FAR){idleSince=0;cover.jump('Dodamies uz startu…','',8000,'starts')}},
   async take(who){
     const {kind}=who;await loadCar(kind);if(!ride.busy)return false;
     const again=!!borrowed;if(!again)ownKind=car.kind;borrowed={kind,look:who};endSlide(false);tour(false);
     world.setCar(kind);world.rust(who.rust||0);car.spec=specs[kind];world.passenger(true);world.reset(false);swapped(again?'Šoferis maina auto…':'Kāp iekšā…');
   },
   async back(at){
     const kind=ownKind;borrowed=null;world.passenger(false);await loadCar(kind);if(ride.busy)return;
     world.setCar(kind);Object.assign(car,{phys:null,body:null,engine:null,spec:null,speed:0,slip:0,steer:0});mode.fit();smooth.clear();
     // On the road behind the other one, not inside him.
     if(at)go({x:at.x-7*Math.sin(at.dir),z:at.z+7*Math.cos(at.dir)},at.dir,true);else go({x:car.x,z:car.z},car.dir,true);
     swapped('Kāp ārā…');notify('Tu izkāpi · atkal savā auto',2600);
   }});
 $('goMeet').onclick=()=>mode.busy()||meets.open();
 function enter(code,made){
   if(mode.busy())return;
   const name=$('playerName').value.trim();
   if(!isName(name)){$('playerName').focus();return notify('Ieraksti savu vārdu, ar burtiem vai cipariem')}
   if(code.length<3)return notify('Ieraksti istabas kodu');
   if(name!==read('name'))called(name);net.join(code,name,car.kind,winter,shownLook(car.kind),made);panel('');
 }
 // Everyone who plays right now, in any room or alone. It does not stop the car.
 let playing=[0,[]],askOften=null,whoSince=0;
 function drawWho(){
   const [n,who]=playing,say=!net.available?'Spēlētājus redz, kad spēle atvērta no servera, nevis no faila datorā.':!n?'Serveris neatbild.':n>who.length&&who.length?'un vēl '+(n-who.length):'';
   $('whoHead').textContent=n?'Tagad spēlē: '+n:'Kas tagad spēlē';$('whoSay').textContent=say;$('whoSay').hidden=!say;
   $('whoRows').replaceChildren(...who.map(([name,kind,me,badge])=>{
     const li=document.createElement('li'),b=playerName(name+(me?' · tu':''),badge),small=document.createElement('small');
     small.textContent=garage.find(g=>g.id===kind)?.name||'';li.classList.toggle('me',!!me);li.append(b,small);return li;
   }));
 }
 function showWho(open){
   if(open===!$('who').hidden)return;
   $('who').hidden=!open;$('live').setAttribute('aria-expanded',String(open));if(open)drawWho();askOften?.(open);
 }
 $('live').onclick=()=>{$('live').blur();showWho($('who').hidden)};
 $('whoClose').onclick=()=>showWho(false);
 // One chat for everyone who plays, in any room or alone. It does not stop the car either.
 const page=net.available?pageId():undefined,cats=worldChat({$,page,badge:konts.badge,available:net.available,name:()=>read('name')||'',read,save,notify,near:s=>net.near(s),opened(){showWho(false);release()}});
 function toggleLobby(){panel(paused==='lobby'?'':'lobby')}
 $('playerName').value=read('name')||'';$('roomInput').value=invited;
 $('createRoom').classList.toggle('gold',!invited);$('joinForm').querySelector('button').classList.toggle('gold',!!invited);
 $('offline').hidden=net.available;$('online').hidden=!net.available;
 $('goLobby').onclick=$('menuTogether').onclick=toggleLobby;
 const drawOthers=()=>fillWho($('menuWho'),whoDrives(...playing,true),kind=>loanVehicles[kind]||garage.find(g=>g.id===kind)?.name);
 $('menuWho').hidden=!net.available;drawOthers();
 $('makeForm').onsubmit=e=>{e.preventDefault();enter(newRoom(),{title:$('roomTitleInput').value,open:$('roomOpen').checked})};
 const lookForRooms=roomList({$,available:net.available,wanted:()=>paused==='lobby'&&!net.room,join:code=>enter(code)});
 $('joinForm').onsubmit=e=>{e.preventDefault();enter(roomCode($('roomInput').value))};
 $('leaveRoom').onclick=()=>{
   net.leave();invited='';const url=new URL(location.href);url.searchParams.delete('istaba');history.replaceState(null,'',url);
   $('roomInput').value='';panel('');notify('Tu izgāji no istabas');wander();
 };
 $('invite').onclick=async()=>{
   const url=location.href;
   try{if(touch&&navigator.share)return await navigator.share({title:'NFS Priekule',url});await navigator.clipboard.writeText(url);notify('Saite nokopēta')}
   catch(e){if(e.name!=='AbortError')prompt('Nokopē saiti',url)}
 };
 function showGarage(){
   for(const b of $('cars').children){
     const {car:id}=b.dataset,open=mode.life.owns(id),back=mode.life.backFor(id);
     b.setAttribute('aria-pressed',String(id===car.kind));b.disabled=!open&&!(back!==null&&mode.life.state.money>=back);b.classList.toggle('locked',!open);
     b.querySelector('span').textContent=open?(mode.life.boxOf(id)>=0?mode.life.boxOf(id)+1+'. vieta · ':'Gaida vietu garāžā · ')+(mode.life.car(id)?.pilnpiedzina?'Pilnpiedziņa 4Motion':garage.find(g=>g.id===id).detail):mode.source(id);b.querySelector('svg').style.display=open?'none':'';
   }
   $('summer').setAttribute('aria-pressed',String(!winter&&!december&&!rainy));$('winter').setAttribute('aria-pressed',String(winter));
   $('december').setAttribute('aria-pressed',String(december));$('rain').setAttribute('aria-pressed',String(rainy));
 }
 /** To the garages and back. During a race and the like only the list of cars and seasons opens. */
 function toggleGarage(){
   if(mode.choosing){const over=paused&&paused!=='garage';panel('');return over?undefined:mode.leaveGarages()}
   if(paused==='garage')return panel('');
   if(mode.busy())return;
   if(story.active||race||mode.racing||mode.testing||mode.chasing){showGarage();return panel('garage')}
   visitGarages();
 }
 function visitGarages(kind){
   panel('');endSlide(false);mode.garages({kind});
 }
 /** A car on the list: its garage, or a sold one bought back. */
 function pickCar(id){
   const back=mode.life.backFor(id);
   if(back!==null){
     const done=mode.life.buyBack(id);if(done==='full')return notify('Garāžas ir pilnas. Vispirms izbūvē jaunu vai pārdod kādu auto',3600);
     if(done!=='ok')return;
     sound.cash();notify('Atpirkts: '+garage.find(g=>g.id===id).name,3600);
   }
   if(mode.chasing){panel('');return notify('Ne tagad, policija pakaļ!')}
   if(mode.testing)mode.cancel();
   const quit=mode.quit()||race;stopRace();if(quit)notify('Sacīkste pārtraukta');
   visitGarages(id);
 }
 for(const {id,name,detail} of garage.filter(g=>collection.includes(g.id)).sort((a,b)=>collection.indexOf(a.id)-collection.indexOf(b.id))){
   const b=document.createElement('button'),title=document.createElement('b'),text=document.createElement('span');
   b.dataset.car=id;title.textContent=name;text.textContent=detail;b.innerHTML='<svg viewBox="0 0 24 24"><use href="#lock-icon"/></svg>';b.append(title,text);
   b.onclick=()=>pickCar(id);$('cars').append(b);
 }
 missions.forEach((m,i)=>{
   const b=document.createElement('button');
   b.innerHTML='<svg><use href="#'+m.icon+'"/></svg><b>'+(i+1)+' · '+m.name+'</b><span>'+m.task+'</span><em></em>';
   b.onclick=()=>startErrand(i);$('errands').append(b);
 });
 $('allMissions').onclick=()=>startErrand(0,true);
 $('stopMission').onclick=()=>{stopErrand();panel('');notify('Brīvais brauciens')};
 // The errands rest for now, see MISSIONS in missions.js. Their panel stays, also for the tests.
 $('goErrands').hidden=!MISSIONS;$('goErrands').onclick=toggleErrands;$('goStory').onclick=toggleStory;
 function toggleUpdates(){panel(paused==='updates'?'':'updates')}
 $('goUpdates').onclick=toggleUpdates;
 $('goBuj').onclick=()=>{panel('buj');$('buj').scrollTop=0};
 $('summer').onclick=()=>season(false);$('winter').onclick=()=>season(true);
 $('december').onclick=()=>season(false,true);$('rain').onclick=()=>season(false,false,true);
 $('goGarage').onclick=toggleGarage;
 function timing(dt){
   if(!race)return;
   if(!running&&Math.abs(car.speed)>.01)running=true;
   if(running)lap+=dt;
   const {at:[u,v],dir}=trial.gates[next],d=Math.hypot(u-car.x,v-car.z);
   if(d<8&&running){
     if(next===trial.gates.length-1){
       if((car.x-u)*Math.sin(dir)-(car.z-v)*Math.cos(dir)>=0){
         const old=personal(trial),record=ligoRecord(trial,lap);keepSplits(old,record);
         stopRace();sound.win();notify((record?'Jauns rekords! ':'Finišs! ')+clock(lap),6000);return;
       }
     }else{next++;passed.push(lap)}
   }
 }
 function timed(){if(race){const best=personal(trial);solo.draw(soloShown=soloView({time:lap,gates:passed,splits:best?splits()?.concat(best)??null:null,best,of:trial.gates.length-1}));}}
 // The times of the record at the checkpoints, for how far ahead of it he is. A record from before they were kept gets those of the next run, brought to its time.
 function splits(){try{const a=JSON.parse(read(bestKey(trial)+'.posmi'));return Array.isArray(a)&&a.length===trial.gates.length-2&&a.every(Number.isFinite)?a:null}catch{return null}}
 function keepSplits(old,record){if(record||!splits())save(bestKey(trial)+'.posmi',JSON.stringify(passed.map(t=>Math.round(t*(record?1:old/lap)*100)/100)))}
 function toggleMap(){panel(paused==='map'?'':'map')}
 function camera(){if(!story.held&&!film.active){views++;notify(world.cycle())}}
 // The scenic camera, see scenic.js: with its key or button, or by itself when nobody has touched anything for a while.
 const canTour=()=>roaming()&&!occupied()&&!paused&&!story.held&&!errand.hold&&puffing<0&&!mood&&!mode.held&&!cover.on&&!sinking(car)&&!falling()&&Math.abs(car.speed)<.15;
 function tour(on){
   if(on===touring)return;
   touring=on;restSince=0;settled=false;rim=rig.value('steer')||0;world.tour(on);$('hud').classList.toggle('scenic',on);
   if(on)notify('Ainaviskā kamera · '+(touch?'pieskaries':'nospied jebko')+', lai atgrieztos',3200);
 }
 /** The player does something. Tells whether that has ended the scenic camera. */
 function stir(){const was=touring;tour(false);restSince=0;return was}
 function scenic(){if(canTour())tour(true);else notify(Math.abs(car.speed)<.15?'Vispirms pabeidz iesākto':'Vispirms apstājies')}
 /** Once a frame, also with the pedals and the rim of a wheel, which press no button. */
 function tourStep(now,input){
   // The button that has started it may still be down: only what comes after that ends it.
   const busy=keys.size||pad.busy||Math.abs((rig.value('steer')||0)-rim)>.05||input.forward>.05||input.back>.05||input.hand>.05||input.clutch>.05;
   if(!busy)settled=true;
   if(!canTour()||busy&&(settled||!touring)){rim=rig.value('steer')||0;stir();return}
   if(touring){idleSince=0;return}
   restSince||=now;if(now-restSince>REST*1000)tour(true);
 }
 function fullscreen(){
   const action=document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.();
   action?.catch(()=>notify(xbox?'Pilnekrānam nospied pogu ar Edge kursoru':'Pilnekrāna režīmam izmanto F11'));
 }
 // Something in the town looks wrong: a picture of it and where it is, see place-panel.js.
 const spot=placePanel({world,car,to:inbox(location.hostname),facts:()=>({version:updates[0].version,hour:mode.life.state.hour,winter,level,origin:location.origin==='null'||location.protocol==='file:'?'':location.origin+location.pathname})});
 function reportPlace(){if(!paused&&!mode.scene){spot.take();panel('spot')}else if(paused==='spot')panel('')}
 $('spotButton').onclick=reportPlace;
 $('camera').onclick=()=>{panel('');camera()};$('goScenic').onclick=()=>{panel('');scenic()};$('speaker').onclick=()=>volumeBox($('volumeBox').hidden);$('radar').onclick=$('goMap').onclick=toggleMap;
 $('menuVersion').textContent='v'+updates[0].version;
 $('goSettings').onclick=()=>panel('settings');
 function closePauseDetails(){
   const open=$('menu').querySelector('details[open]');
   if(!open)return false;
   open.open=false;
   const summary=open.querySelector('summary');
   if(open.contains(document.activeElement))summary.focus({preventScroll:true});
   menus.at(summary);return true;
 }
 $('menuMore').ontoggle=()=>{
   if(!$('menuMore').open)return volumeBox(false);
   $('carStats').open=false;
   $('menuMore').querySelector('div').scrollTop=0;
   menus.at($('goStory'));
 };
 $('carStats').ontoggle=()=>{if($('carStats').open)$('menuMore').open=false};
 $('menu').addEventListener('pointerdown',e=>{
   const open=$('menu').querySelector('details[open]');
   if(open&&!open.contains(e.target))open.open=false;
 });
 $('menuFull').hidden=!document.fullscreenEnabled;
 $('menuFull').onclick=fullscreen;
 const fullState=()=>$('menuFull').setAttribute('aria-pressed',String(!!document.fullscreenElement));
 document.addEventListener('fullscreenchange',fullState);fullState();
 $('pause').onclick=$('backToMenu').onclick=()=>panel('menu');$('reset').onclick=reset;$('start').onclick=()=>start(trials[0]);
 $('joker').onclick=()=>start(trials[1]);
 $('shiftUp').onpointerdown=$('shiftLeft').onpointerdown=()=>{shift=1};$('rebuild').onclick=rebuild;$('zeroTrip').onclick=zeroTrip;
 $('restartRace').onclick=()=>race?start(trial):mode.restartRace();
 $('leaveRace').onclick=$('exitRace').onclick=()=>{
   if(mode.trying){panel('');return void mode.handBack()}
   if(!race&&!mode.quit())return;
   const own=!race;stopRace();panel('');if(own&&mode.goHome())return;notify('Brīvais brauciens');
 };
 document.querySelectorAll('[data-close]').forEach(b=>b.onclick=close);
 $('overlay').onclick=e=>{if(e.target===$('overlay'))close()};
 function wake(){idleSince=0}
 const cheat=typed();let bare=false;
 window.addEventListener('pointerdown',e=>{stir();wake();film.wake();pad.rest();menus.typed(false);wakeSound();keyList.stop()},{capture:true});
 window.addEventListener('pointermove',e=>{if(e.buttons){stir();wake()}});
 window.addEventListener('wheel',stir,{passive:true});
 // In the pause menu the button under a moving mouse is the chosen one, not the one marked before with the keys.
 $('menu').addEventListener('pointermove',e=>{if(!pad.active&&(e.movementX||e.movementY))menus.hide()});
 window.addEventListener('click',wake,{capture:true});
 window.addEventListener('keydown',e=>{
   if(keyList.waits){e.preventDefault();return keyList.key(e)}
   if(e.altKey||e.ctrlKey||e.metaKey||loading)return;
   const viewed=!e.repeat&&stir();
   // HESOYAM, see cheat.js. Its letters are also ordinary keys: H hides the display until the word is done, the rest do nothing.
   if(!e.repeat&&!(e.target instanceof Element&&e.target.closest('input:not([type=range]),select'))){
     const step=cheat.key(e.code,e.timeStamp);
     if(step==='first')bare=$('hud').classList.contains('clean');
     if(step==='done'){$('hud').classList.toggle('clean',bare);mode.cheat()}
     if(step==='next'||step==='done'){e.preventDefault();wake();wakeSound();return}
   }
   pad.rest();showPad(pad.active);menus.typed(true);
   // Arrows, Enter and Backspace in an open panel, see pad-menu.js.
   const open=paused||(mode.scene?'win':story.choosing?'firstCar':'');
   if(open==='shop'&&mode.shopKey(e)){e.preventDefault();wake();return}
   if(open&&menus.key(e,open)){e.preventDefault();wake();wakeSound();return}
   if((e.target instanceof HTMLSelectElement||e.target instanceof HTMLInputElement)&&e.code!=='Escape'&&!e.target.closest('#volumeBox,#fizika input')&&!((e.target===blur||e.target.closest('#volumeSetting,#mixMore'))&&binds.action(e.code)==='pause'))return;
   const k=e.code,act=binds.action(k);
   // Such keys would scroll the page, search it or open the browser's help.
   if(act||!paused&&(k.startsWith('Arrow')||k==='Space'))e.preventDefault();
   // In the garages the arrows go from car to car. A button reached with Tab answers for itself.
   if(mode.choosing&&!paused&&!(['Enter','NumpadEnter','Space'].includes(k)&&document.activeElement?.closest('#stalls'))&&mode.garageKey(k,e.repeat,act)){e.preventDefault();wake();wakeSound();return}
   // Tab shows who is playing: a tap leaves the list open, a long press only while it lasts. In the panels it belongs to the browser.
   if(k==='Tab'&&!e.shiftKey&&!paused&&!mode.scene&&!mode.choosing&&!film.active&&!story.held){
     e.preventDefault();if(e.repeat)return;
     wake();wakeSound();whoSince=$('who').hidden?e.timeStamp:0;return showWho($('who').hidden);
   }
   if(e.repeat)return;
   wake();wakeSound();
   if(viewed&&(act==='scenic'||k==='Escape'))return; // only out of the scenic camera
   if(mode.scene&&!paused&&act!=='mute'&&act!=='full')return; // first the prize
   if(film.active&&!paused&&act!=='mute'&&act!=='full'&&k!=='Escape'&&act!=='pause'){
     if(k==='Enter'||k==='NumpadEnter'||k==='Space'||act==='enter'){e.preventDefault();film.press()}else film.wake();
     return;
   }
   if(story.held&&!paused&&act!=='mute'&&act!=='full'&&k!=='Escape'&&act!=='pause'){ // first what they have to say
     if(k==='Enter'||k==='Space'||act==='enter'){e.preventDefault();story.next()}
     return;
   }
   if(act==='full')return fullscreen();
   if(paused==='shop'){
     const to={map:toggleMap,garage:toggleGarage,lobby:toggleLobby,missions:toggleStory,career:()=>mode.toggle(),news:toggleUpdates,reset}[act];
     if((to||k==='Escape'||act==='pause'||act==='enter')&&mode.ask(to||(()=>panel(''))))return;
   }
   if(mode.choosing&&!paused&&act!=='mute'&&act!=='fps')return;
   if(k==='Escape'&&!paused&&!$('who').hidden)return showWho(false);
   if(k==='Escape'&&!paused&&mode.testing)return mode.cancel();
   if(k==='Escape'&&paused==='career'&&mode.stepBack())return;
   if(k==='Escape'&&paused==='map'&&map.back())return;
   if(k==='Escape'&&paused==='team')return panel('story');
   if(k==='Escape'&&paused==='menu'&&closePauseDetails())return;
   if(k==='Escape'&&paused==='settings')return panel('menu');
   if(k==='Escape'||act==='pause')return panel(paused?'':'menu');
   if(!paused&&lab.key(k)){e.preventDefault();return}
   if(act==='spot')return reportPlace();
   if(act==='fps')return switchRate();
   if(act==='map')return toggleMap();
   if(act==='garage')return toggleGarage();
   if(act==='lobby')return toggleLobby();
    if(act==='missions')return toggleStory();
    if(act==='career')return mode.toggle();
    if(act==='news')return toggleUpdates();
   if(act==='mute')return mute();
   if(act==='reset')return reset();
   if(!paused||paused==='menu'||paused==='settings'){
     if(act==='rebuild')return rebuild();
     if(act==='trip')return zeroTrip();
     if(act==='gears')return shifting();
     if(act==='abs')return switchAbs();
   }
   if(act==='enter'&&paused==='shop')return panel('');
   if(paused)return;
   if((k==='Enter'||k==='NumpadEnter')&&(guide.enter()||!e.target.closest?.('#tour')&&cats.open()))return e.preventDefault();
   if(act==='enter')return meets.enter()||mode.enter();
   if(act==='ride')return ride.act();
   if(act==='camera')return camera();
   if((box.manual||mode.drag)&&(act==='up'||act==='down'))return void(shift=act==='up'?1:-1);
   if(act==='look')return notify(world.inspect());
   if(act==='scenic')return scenic();
   if(act==='clean')return $('hud').classList.toggle('clean');
   keys.add(k);
 });
 window.addEventListener('keyup',e=>{keys.delete(e.code);if(e.code==='Tab'&&whoSince){if(e.timeStamp-whoSince>400)showWho(false);whoSince=0}});
 window.addEventListener('focus',()=>{away=false});
 window.addEventListener('blur',()=>{away=true;release();letGo();if(!paused&&Math.abs(car.speed)>.05)panel('menu')});
 document.addEventListener('visibilitychange',()=>{music.setHidden(document.hidden);if(document.hidden)letGo();if(document.hidden&&!paused&&!loading)panel('menu')});
 let refit=false;
 const fit=()=>{refit=true;wake();map.paint();if(adjusting)fitView()};
 window.addEventListener('resize',fit);
 new ResizeObserver(fit).observe($('scene'));
 // Holding a button must not select text or open the phone's own menu.
 for(const type of ['selectstart','contextmenu','gesturestart','dragstart'])
   document.addEventListener(type,e=>{if(!(e.target instanceof Element&&e.target.closest('input,#roomName,#spotText,a')))e.preventDefault()});
 // The phone keyboard can leave the page scrolled.
 document.addEventListener('focusout',()=>window.scrollTo(0,0));
 car.wades=true;let towed=0; // the ponds are open for the player's car, see sink.js
 const braked={forward:false,back:false,left:false,right:false,hand:true};
 // `keys` holds what is pressed: keys of the keyboard by their code, buttons on the screen by the action.
 const down=id=>keys.has(id)||binds.keys(id).some(code=>keys.has(code));
 function frame(now){inFrame=true;turn(now);inFrame=false}
 resume=()=>requestAnimationFrame(frame);
 let rode=0; // the frame before, for whoever rides along
 let looked=0; // when the picture was last asked whether it is still there
 function turn(now){
   if(recovering)return;
   // An iPhone can lose the 3D view and never say so: the page would stay black.
   if(touch&&now-looked>2000){looked=now;if(world.debug?.renderer?.getContext?.().isContextLost?.())return pictureLost()}
   const came=performance.now();world.beginFrame?.();readPad(now);guide.step(now);mode.prepare();
   if(paused||away||!rig.on)letGo();
   if(paused)cover.step(now,true);
   if(paused){world.rest((paused==='updates'||paused==='menu')&&!occupied(),true);if(screen.see(now)){save('ekrans',String(screen.rate));hertz=screenNow();world.screen(hertz);if(touch||rate==='140')frames()}fps?.rest();perf.rest();steady.rest();backdrop(now);requestAnimationFrame(frame);return}
   screen.rest();
   if(idleSince&&now-idleSince>1900){
    // At rest keep steps and wingbeats smooth without redrawing an entire
    // stationary town at the refresh rate of a gaming monitor.
    const birds=!calm&&!poor&&sky.night<.91&&sky.rain<.88;
    const interval=passing.walking(car)?32:birds?(touch?60:40):120;
    if(now-lastPaint<interval){fps?.rest();perf.rest();steady.rest();requestAnimationFrame(frame);return}
   }
   if(screen.rate!==noted){noted=screen.rate;perf.tell(`ekrāns ${Math.round(noted/10)*10} Hz`,0,noted)}
   if(rate==='30'){if(now<due-2){requestAnimationFrame(frame);return}due=Math.max(due+1000/CALM,now)}
   else if(touch){if(!steady.due(now,hertz,world.spent)){requestAnimationFrame(frame);return}world.pace(steady.shows(hertz),steady.every);if(steady.quick&&!told){told=true;world.screen(Math.max(hertz,60))}}
   // 144 and 72 by turns tremble more than 72 all the time. Whoever has asked for every frame gets every one.
   else if(rate==='parasti'){if(!steady.due(now,hertz,world.spent)){requestAnimationFrame(frame);return}if(steady.low!==low){low=steady.low;frames()}}
   lastPaint=now;perf.pace(rate==='30'?CALM:steady.every);perf.begin(now,came,cover.what);fps?.frame(now);net.picture(now);
   const driver=ride.follow(Math.min(.1,(now-rode)/1000));rode=now;
   if(refit){refit=false;world.resize()}
   const turned=!touch||pad.active||rig.on?0:steer.turn(now);
   const input=controls({forward:down('gas'),back:down('brake'),left:down('left')||Math.max(0,-turned),right:down('right')||Math.max(0,turned),hand:down('hand')});input.abs=abs;
   car.wheel=input.wheel; // a real wheel: the one in the cabin turns with the player's hands
   world.lookBack(!story.held&&!film.active&&(down('behind')||pad.holds('behind')||(rig.value('behind')||0)>.5));
   const v=car.speed;
   let s=surface(),hit=0;let gone=false,tin=-1;
   let material;
   perf.to('fizika');
   const dt=simulation.tick(now,t=>{
     if(cover.still){s=surface();return}
     // A passenger goes where he is driven. Of the town only what stands beside the road is his.
     if(ride.on){passing.step(t,car,{quiet:false,night:sky.night});s=surface();return}
     // While a scene is acted the car stands on its brakes and nothing else in the town goes on.
     if(film.active){if(!film.scene?.shop)drive(t,{...braked,rev:film.rev});s=surface();return}
     smooth.before([car],passing.cars,mode.others());
     let struck=0;
     if(mode.parked||story.rolling||gone);
     else if(sinking(car))gone=sink(car,t);
     else struck=lab.drive(()=>drive(t,mode.rolling&&!story.held?mode.rolling:mode.held||story.held?mode.drag?{...braked,rev:travel(input.forward)}:mode.revs&&!story.held?{...braked,grid:true,forward:input.forward}:braked:input));
     if(!mode.parked&&!story.rolling&&plunge(car)){
       const hard=Math.min(1,.35+car.sink.speed/22);
       towed=mode.life.tow(TOW);sound.splash(hard);if(!calm)pad.rumble(hard);endSlide(false);
     }
     perf.to('satiksme');struck=Math.max(struck,passing.step(t,car,{quiet:calmTown(),night:sky.night}));
     perf.to('karjera un pretinieki');struck=Math.max(struck,mode.step(t,struck,input.hand));perf.to('fizika');
     hit=Math.max(hit,struck);sliding(t,struck);
     if(roaming()&&!gone&&!sinking(car)){
       if(tin<0)tin=touched(car,mode.life.state.korki);
       const paint=mode.life.driveThroughCan(car);
       if(paint){world.tryOn(looks(car.kind));tellLook();sound.spray();notify('Pulveris · '+paint.name,2400)}
     }
     s=surface();timing(t);if(!mode.choosing)errandStep(t,s.type===PACKED_ICE?ICE:s.type);advanceImpacts(t);
     const all=freshHits(takeHits(),now),hits=all.filter(h=>h.kind!=='tower'&&h.kind!=='rubble');
     for(const h of all)if(h.kind==='tower'){sound.collapse();if(!calm)pad.rumble(1);notify('Pils tornītis sabruka! '+(touch?'Pauzē':'Ar '+binds.label('rebuild'))+' to var uzcelt atpakaļ',4200)}
       else if(h.kind==='rubble')sound.rubble(h.speed/14,Math.hypot(h.x-car.x,h.z-car.z));
     material??=hits[0]?.kind;
     world.fragments(t,hits);
   },world.rate);
   showImpacts();
   perf.to('spēles gaita');
   net.drawn(now-simulation.share*10);
   if(gone&&!paused){pulledOut(towed);s=surface()}
   const rub=car.engine?car.scrub:Math.abs(car.slip)*2+(input.hand?.42:0);
   // The rim shakes by the rougher ground of the two front wheels, the gamepad by that of all four.
   const feedback=rig.on&&!away,rumble=pad.active&&!calm&&!winter&&!mode.held&&!mode.parked&&!story.held;
   if(feedback||rumble){
    const [fl,fr,rl,rr]=wheelGround(car,true);
    if(feedback)force.push(now,mode.held||mode.parked||story.held?0:hands.step(dt,car,rig.value('steer')||0,Math.max(fl,fr),material?Math.max(hit,5):hit));
    if(rumble)pad.road(Math.max(fl,fr,rl,rr),car.speed,rub);
   }
   if(hit>1.4||material){
     const hard=Math.max(hit/18,material==='car'||material==='wall'?.14:material?.38:0);
     sound.bump(hard,material);if(!calm)pad.rumble(hard);
   }
   if(car.thud>1.5){sound.bump(Math.min(1,car.thud/9));if(!calm)pad.rumble(Math.min(1,car.thud/9))}
   if(car.leap){
     const {metres:far,time}=car.leap;car.leap=null;
     if(far>=5){
       const best=Number(read('leciens'))||0,record=far>best&&!lab.on;if(record)save('leciens',far.toFixed(1));
       notify((record?'Jauns lēciena rekords! ':'Lēciens ')+far.toFixed(1).replace('.',',')+' m · '+time.toFixed(1).replace('.',',')+' s',2600);
     }
   }
   if(!keys.size&&!pad.busy&&!input.forward&&Math.abs(car.speed)<.001&&!inMotion())idleSince ||= now;else idleSince=0;
   tourStep(now,input);
   begun??=car.km;if(hints&&Math.abs(car.km-begun)>.007){hints=false;$('controls').style.opacity=0}
   const rivals=ride.on?net.round:mode.others(),others=company().concat(rivals);
   world.caps.show(roaming()?mode.life.state.korki:null);
   world.services.can.visible=!mode.life.canTaken;
   if(world.caps.near(car.x,car.z)||others.length||ride.on||passing.driving(car)||mood||errand.hold||puffing>=0||mode.parked||mode.scene||story.held||film.active||sinking(car)||falling())idleSince=0;
   if(film.active)film.step(dt);else{filmed.end();film.tidy(car.x,car.z)}
   music.setActed(film.active);if(!paused&&!film.active){showers(dt,mode.life.state.hour,{racing:!!(mode.course||race)});sound.falling=falling();sound.wet=sky.wet;}setHour(film.hour??mode.life.state.hour);errandPaint(dt);puffPaint(dt);perf.to('karjeras ekrāns');mode.paint(dt);ride.show(dt);ride.host.step(dt);perf.to('stāsts');if(!film.active)story.step(dt);story.paint(calm?0:dt);perf.to('spēles gaita');
   if(tin>=0&&!paused&&roaming())capTaken(tin);
   if(paused){requestAnimationFrame(frame);return} // the finish opened the results
   // The full driving model knows how hard the tyres slide.
   perf.to('skaņa');
   sound.update(dt,car,rub*(winter?.16:1),winter?s.look!==0&&s.look!==ICE:s.look,false,story.rolling||!!sinking(car),film.active||mode.parked||mode.testing?null:sky);
   sound.others(dt,car,film.active?[]:calmTown()?others.concat(passing.cars):driver?others.concat(driver):others,world.seated&&!car.kind.startsWith('vespa'));
   perf.to('spēles gaita');world.services.setGatis(errand.i!==1&&!mode.away);
   const {target,sign,course,track,walls}=signposts();
   bend.paint(film.active||mode.scene||ride.on?null:course,car); // a passenger does not brake
   // The accident moves the car while it is drawn, so there the car must not be put back.
   const putBack=smooth.show(simulation.share,story.rolling||ride.on?[]:[car],passing.cars,ride.on?[]:rivals);
   try{
  task=film.active?'aina':mode.choosing?'garāža':world.looking?'apskate':race||mode.racing?'sacīkste':'brauc';
  perf.where(car.x,car.z,car.speed,passing.cars.length,others.length,task,world.early);
   perf.to('mazā karte');map.radar(target,net.town?around().concat(rivals):others);
   if(!cover.first())world.draw(dt,s.type,sign,hit,(car.speed-v)/Math.max(.001,dt),others,
     {look:pad.active&&!story.held&&!film.active?pad:null,i:story.goal??errand.goal??-1,act:errand.hold?errand.goal.icon:puffing>=0?BREAK.icon:'',cargo:errand.cargo,mood:calm?0:Math.min(1,mood/5),shop:mode.shop,alone:mode.testing,races:mode.races},mode.smoke(driver?others.concat({...driver,id:'me'}):others,film.active),course,track,calmTown()?passing:null,walls);
   }finally{putBack();car.thud=0}
   if(story.rolling)for(const blow of world.crashHits()){
     sound.rollover(blow);
     if(!calm)pad.rumble(blow.strength);
   }
   perf.to('rādītāji');meters(s,sound,mode.mileage);driftMeter();lab.paint(now);timed();recorder.tick();
   if(cover.on)idleSince=0,cover.step(now,false);else hide($('load'),true);
   perf.to('darbi stāvot');world.rest(Math.abs(car.speed)<.2&&!car.gas&&!input.forward&&!occupied(),false,cover.on);perf.end();
   requestAnimationFrame(frame);
 }
 dial(car.kind);
const startSection=/^#posms=(\d+)$/.exec(location.hash);
 const startView=/^#vieta=(\d+)$/.exec(location.hash);
 const selected=params.get('adrese'),reported=parsePlace(location.hash);
 if(location.hash==='#ligo'||location.hash==='#dzokers')start(trials[location.hash==='#dzokers'?1:0]);
 else if(startSection&&sections[+startSection[1]])go(sectionStart(+startSection[1]));
 else if(startView&&views[+startView[1]])go(...viewpoint(+startView[1]));
 else if(addresses.has(selected))go(addressStart(selected));
 else if(reported){
   const [x,z,dir]=reported;
   if(atVecpils(x,z)||blocked(x,z,1.1,false,true,winter)||dimensions[car.kind]&&carBlocked(x,z,dir,car.kind)){
     go({x,z},dir);notify('Tajā vietā auto nevar stāvēt. Tas ir uz tuvākā ceļa',4200);
   }else{spawn(places[0]);Object.assign(car,{x,z,dir});world.reset(false)}
 }
 else if(act<TOLD)story.begin(act);
 else if(reel===DITCH){spawn(places[0]);Object.assign(car,{x:getz.x,z:getz.z,dir:getz.dir});world.wreck(false);world.reset(false);world.overturn()}
 else if(scenes[reel]?.shop){const {x,z,dir}=scenes[reel].shop;spawn(places[0]);Object.assign(car,{x,z,dir});world.reset(false)}
 else if(BEGINNING.has(reel))mode.tale();
 else {
   spawn(places[0]);
   let at=null;
   try{at=JSON.parse(read('resume'))}catch{}
   const known=Array.isArray(at)&&at.length===3&&at.every(Number.isFinite);
   if(known&&!atVecpils(at[0],at[1])&&!blocked(at[0],at[1],1.1,false,true,winter)&&(!dimensions[car.kind]||!carBlocked(...at,car.kind))){
     [car.x,car.z,car.dir]=at;world.reset(false);
   }else if(known&&onPond(at[0],at[1])){ // the ice has melted: carry on from the nearest road
     spawn({x:at[0],z:at[1]},at[2]);world.reset(false);
   }else world.reset(true);
   if(at){save('resume','null');notify(winter?'Ziema · sniegs un ledus, rokasbremze palaiž driftā':december?'Decembra rīts · vasaras saķere':rainy?'Vasaras lietus':'Vasara',4200)}
 }
 if(preview||model)world.inspect();
 nameless=net.available&&!reel&&!isName(read('name'));unsteered=touch&&(!steer.way||steer.way==='svere');
 if((act===0||reel)&&location.hash.length<=1){
   world.draw(0,surface().type,null,0,0,mode.others()); // the Golf stands on the grid
   // Phones build the next set only after the previous scene has ended.
   const reels=noFilms?[]:reel?[reel]:!touch?[...OPENING,DITCH]:filmed.begin()?[OPENING[0]]:[];
   // Without its scene the story is told in words, so the town does not wait long for one.
   for(const name of reels)await within(film.prepare(name),30000);
 }
 loadingAt('šeideri');const took=await world.warm(act<TOLD||reel?undefined:others);
 const home=()=>{straight();location.hash='';location.reload()};
 // The click on the start page counts as the tap that lets a page play sounds.
 if(front)wakeSound();
 if(reel){if(!film.play(reel,{done:home}))return home();globalThis.filmTool?.(film,()=>{world.beginFrame?.();setHour(film.hour);world.draw(1/24,surface().type,null,0,0,mode.others())},()=>mode.others().every(o=>world.peer(o.id)?.group.visible))}else story.open();
 konts.physics?.().then(ok=>ok&&lab.allow());
 loading=false;$('hud').inert=false;frame(0);simulation.reset();$('loadTime').textContent=loadSays(performance.now()-began,{...took,town:took.began-began,hidden:unseen.time(),before:front?.ready,unseen:front?.unseen});
 globalThis.loadBackground?.();front?.done();
 underway();
 const fell=graphicsNames[takeFall()],where=diedWhere()?' '+diedWhere():'';
 if(fell)waiting.unshift([`Spēle iepriekš nokrita${where}, tāpēc grafika tagad ir “${fell}”. Mainīt var iestatījumos`,8000]);
 else if(where)waiting.unshift([`Spēle iepriekš nokrita${where}. Aizver citas cilnes un lietotnes, telefonam pietrūkst atmiņas`,8000]);
 if(tellCardless())waiting.unshift(['Pārlūks neizmanto videokarti, tāpēc spēle iet lēni',5000],['Kā to ieslēgt, rakstīts iestatījumos sadaļā “Grafika”',9000]);
 if(waiting.length)notify(...waiting.shift());
 if(!story.active&&mode.life.waiting.length)tell('Garāžas ir pilnas. '+mode.life.waiting.length+' auto gaida vietu: '+(touch?'atver garāžas un izlem':'spied K un izlem')+', vai izbūvēt jaunu garāžu vai kādu pārdot',6500);
 // First draw the street. An invitation comes before the news.
 if(front)save('versija',updates[0].version); // the start page has shown them
 newsPending=!film.active&&hasNews(read,save);
 function opening(){
   if(wayBack&&!story.active&&!film.active&&invited===(wayBack.code||'')){ // the news come with the next loading
     newsPending=false;if(!invited)return mode.arrive(wayBack.id,wayBack.shoes,wayBack.fight);
     if(wayBack.shoes)mode.shoe(wayBack.shoes);return enter(invited);
   }
   try{if(!winter&&sessionStorage.getItem(TRIP+'.riepas'))tell('Ziemenes noņemtas, atkal vasaras riepas',4200);sessionStorage.removeItem(TRIP+'.riepas')}catch{}
   // The guide goes on after a reload, but not in a room or where a link has led to.
   if(!story.active&&!film.active&&!invited&&location.hash.length<=1)guide.resume();
   if(invited&&net.available){
     if(read('name'))enter(invited);else panel('lobby');
   }else if(front?.lobby&&!story.active)panel('lobby');
   else if(newsPending)panel('updates');
 }
 function watchWho(){
   cats.start();
   askOften=watchPlayers(()=>({name:read('name')||'',kind:car.kind}),(n,who)=>{playing=[n,who];$('live').hidden=!n;$('live').textContent=n+' spēlē';drawOthers();if(!$('who').hidden)drawWho()},page);
   if(!$('who').hidden)askOften?.(true);
 }
 // Whoever is still at the question does not play yet, so the list of players waits as well.
 const begin=()=>{opening();if(!invited)wander();setInterval(()=>{net.doing(doing());meets.paint();ride.paint();if(paused)ride.host.step(.4)},400);setInterval(tellLook,2000);watchWho()},meet=()=>{if(nameless)askName(begin);else begin()};
 if(!unsteered)meet();else if(steer.way)holdSteer(meet);else askSteer(meet);
 watchRelease(()=>{
   $('pause').classList.add('news');
   $('refreshGame').hidden=false;
   $('outdated').hidden=false;
   $('outdatedClose').onclick=()=>$('outdated').classList.add('small'); // one line stays on the screen
   $('outdatedMore').onclick=()=>$('outdated').classList.remove('small');
   // The car comes back to the same place.
   $('refreshGame').onclick=$('outdatedGo').onclick=()=>{if(!story.active&&!film.active)savePosition();home()};
 });
}
/** A computer whose browser gives no 3D view, mostly because the graphics driver has just failed. The game waits and loads itself again. */
async function noPicture(){
 if(recovering)return;recovering=true;
 const say=text=>{document.body.classList.add('failed');$('load').hidden=false;$('status').textContent=text};
 const byHand='Aizver visus pārlūka logus un atver spēli no jauna. Ja nepalīdz, pārlūka iestatījumos ieslēdz grafikas paātrinājumu vai pārstartē datoru.';
 const KEY='priekule.3d';let last=0;try{last=Number(sessionStorage.getItem(KEY))||0}catch{}
 // It has just loaded itself again and there is still no picture: not for ever.
 if(Date.now()-last<60000)return say('Pārlūks nedod 3D skatu. '+byHand);
 say('Videokarte pārstāja atbildēt, un pārlūks uz brīdi izslēdza 3D skatu. Spēle pati mēģina vēlreiz, tas var ilgt līdz 3 minūtēm. Negribi gaidīt? Aizver visus pārlūka logus un atver spēli no jauna.');
 if(!await pictureBack())return say('3D skats neatgriezās. '+byHand);
 try{sessionStorage.setItem(KEY,Date.now())}catch{}
 restart();
}
function fail(error){
 // A picture that does not come tells an event without a message.
 const text=error?.message||'';
 if((touch||xbox)&&(recovering||error instanceof RangeError||/shaderSource|WebGLShader|WebGL context|WebGLProgram|out of memory/i.test(text))){
  console.error(error);
  return pictureLost();
 }
 if(!touch&&!xbox&&/creating WebGL context/i.test(text)){console.error(error);return void noPicture()}
 document.body.classList.add('failed');
 $('load').hidden=false;$('status').textContent=(xbox?'':touch?'Telefonā neizdevās palaist spēli. Aizver citas cilnes un atver lapu vēlreiz. Ja tā ir atvērta Facebook vai Messenger, atver to Safari vai Chrome. '
  :'Neizdevās palaist 3D skatu. Atver failu pārlūkā Chrome vai Edge ar ieslēgtu grafikas paātrinājumu. ')+text;
 console.error(error);
}
window.addEventListener('error',e=>{
 if(!ownError(e,CODE))return;
 if(!loading&&!inFrame)return console.error(e.error); // a button has failed, the picture goes on
 // One frame that broke off must not end the drive. A lost picture is another matter, see fail().
 if(!loading&&resume&&!/WebGL/i.test(e.error.message)&&another()){console.error(e.error);return resume()}
 fail(e.error);
});
globalThis.gameRuns=true; // see loader.js
run().catch(fail);
