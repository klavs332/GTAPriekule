import {stickerPrice,unpack} from './stickers.js';
import {stickerShop} from './sticker-shop.js';
import {tankerStop} from './tanker-stop.js';
import {bossShot} from './boss-shots.js';
import {available,loadCar} from './car-assets.js';
import {car,surface,spawn,lotFences} from './town.js';
import {career,PLATE,TRIP,TRIAL,DAY,RESPRAY,NEON,WHEELS,LEVELS as HEIGHTS,events,ladder,lots,lotOf,lotWith,rank,townOf,shownTo,kingOf,keeper,rounds,bossOf,CARDS,DOUBLE,typeName,byPoints,isDrag,racesOf,common,seasonal} from './career.js';
import {parts,tyres,remap,stage2,tanks,gain,turboGain,peak,soot,piped,fits,wants,missing,covered,program,characters,characterOf,shed,nimble,ride,braking,balance,BALANCE,BARS,bars,tuned,stock,INCHES,coilovers,dearness} from './tuning.js';
import {carBars} from './car-bars.js';
import {BAR,HEAT,health,lamps,remapRange,stage2Range,strength,systems} from './condition.js';
import {warner} from './chime.js';
import {backfire} from './backfire.js';
import {engineWord} from './engine-word.js';
import {spare,sparing,SPARE,RESCUE} from './contact.js';
import {aloft} from './jump.js';
import {dyno} from './dyno.js';
import {bosses,gatis,shops as talk,police as radio,pick,suits} from './dialogue.js';
import {receiver} from './police-radio.js';
import {police,units,LEVELS} from './police.js';
import {badge} from './police-badge.js';
import {damageCount,treesDown} from './impacts.js';
import {plateOf,written,LONGEST} from './number-plate.js';
import {HG,shops,desk,nearShop,lotAt as placeAt} from './places.js';
import {PACKED_ICE,iceWidth} from './gramzda-ice.js';
import {CLAY} from './vecpils.js';
import {routes,storyRoute,masterRoutes,vecpilsRoute,iceRoute,gonkaRoute} from './routes.js';
import {gonka,trials} from './ligo.js';
import {courseList,courseOf,scored} from './courses.js';
import {raceCourse,prepare as arrows,laid} from './guide.js';
import {whereabouts} from './ride-show.js';
import {zone,grade,startZone,startGrade} from './drag.js';
import {letGo} from './dynamics.js';
import {CHIRP} from './audio.js';
import {drawn,warning,race as newRace,rivals,lineup,powerOf,brings,bump} from './rivals.js';
import {contest,score} from './drift.js';
import {trackOf} from './drift-tracks.js';
import {leader,arenas,DUEL} from './leader.js';
import {onStreet} from './roam.js';
import {fansOf} from './drift-fans.js';
import {roadSpecs as specs,loanVehicles} from './specs.js';
import {resultsOrder} from './results-order.js';
import {trackLeaders,boardsPanel,drawBoard,knownCourses,lapOf,SHOWN} from './track-leaders.js';
import {styles,styleOf,rimIcon,finishes,finishOf,OFFSET} from './rim-styles.js';
import {keeper as colourKeeper,row as colourRow} from './own-colours.js';
import {paints,paintOf,mixedId,neons,neonOf} from './paints.js';
import {colourWheel} from './colour-wheel.js';
import {kitsOf,kitOf} from './kits.js';
import {garage} from './cars.js';
import {winter} from './season.js';
import {sky} from './night.js';
import {ghosts} from './ghost.js';
import {follow,raceBoard} from './race-board.js';
import {overtakes} from './overtakes.js';
import {calls} from './calls.js';
import {garageMode} from './garage-mode.js';
import {levelOf,behind,ahead,easier,harder,BEATEN} from './difficulty.js';
import {nextStep,waysTo} from './car-guide.js';
import {signSVG,kindOf} from './race-kinds.js';
import {raceSpots,nearRace,RING} from './race-spots.js';
import {racerOf} from './street-racers.js';
import {streetFolk} from './street-stand.js';
import {write as words,hide} from './text.js';
// The career on the screen: races, workshops, fuel and the rolling road. The rules
// are in career.js, the opponents in rivals.js. game.js calls step() and paint().
const $=id=>document.getElementById(id),write=(id,text)=>words($(id),text),
 never={...loanVehicles,getz:'Hyundai Getz'},nameOf=kind=>never[kind]||garage.find(g=>g.id===kind).name; // never: not in the garage
const euro=n=>Math.round(n).toLocaleString('lv')+' €',litres=n=>n.toFixed(n<10?1:0).replace('.',',')+' l';
const percent=n=>'+'+Math.round(n*100)+' %';
const DYNO=30;
export const DARK=.5;
const jobs={turbo:['Dambja iela 4 · Turbīnas un sprauslas',''],gatis:['Čipošana un jaudas stends',''],degviela:['Degvielas uzpilde',''],placis:['Auto placis',''],krasotava:['Krāsa, buferi, diski, neons, uzlīmes un rūsa',''],garazas:['Angārs taviem auto',''],riepas:['Riepu montāža',''],dome:['Personalizētas numurzīmes','']};
const type=shop=>shop.id.replace(/\d+$/,''),lotAt=shop=>lots.find(l=>l.id===shop.id),placeOf=lot=>shops.find(p=>p.id===lot.id),whoOpens=shop=>ladder.find(e=>e.id===lotAt(shop).boss).whom;

/** `host`: {panel,paused,notify,clock,sound,map,world,read,save,leave,place,choose,busy,level}. */
const TALE={id:'sakums',name:'Pirmā gonka',story:true}; // the race of story-mode.js
/** What "Vēlreiz" opens after a race with the others: the same track at Līgo, or the choice of courses. */
const meetOf=r=>({together:true,course:r.loose?r.id:undefined});
const AWAY={x:0,z:0,dir:0,speed:0,slip:0,spec:null};
/** The acted scenes of the career, see film/scenes-career.js: what follows the victory over a boss, before his prize. */
export const AFTER={arvids:['septita-vieta'],velta:['veltas-ieraksts'],eduards:['kurs-filmeja'],dubults:['prieksnieks'],gatis:['tresa-vieta-pec'],klavs:['klava-noteikums'],barons:['priekules-karalis','pec-titriem']};
/** What comes before a race, when `when(state)` holds. */
export const BEFORE={gatis:[['tresa-vieta',()=>true]],klavs:[['par-gati',()=>true]],barons2:[['visa-priekule',()=>true]]};
/** Which boss must be beaten before a scene can be seen again by somebody who has not come across it, null for the beginning. */
const REELS={'pirma-vizite':'arvids','tresa-vieta':'gatis','par-gati':'gatis','visa-priekule':'barons',...Object.fromEntries(Object.entries(AFTER).flatMap(([id,list])=>list.map(name=>[name,id])))};
export function careerMode(host){
 const {panel,notify,clock,sound,map,world}=host;
 const life=career({saved:host.read('karjera'),driving:host.read('car'),save:text=>host.save('karjera',text)}),s=life.state;
 let boxes=null,race=null,event=null,group=null,test=null,shop=null,contact=0,empty=null,finished=0,asked=null,said=0,starting=false,rotted=false;
 const own=()=>life.has(car.kind)||life.lent===car.kind?life.car(car.kind):null,player=()=>nameOf(car.kind);
 const isLow=()=>own().fuel<tanks[car.kind]*.15;
 // The kilometres of the car he sits in. `car.km` is its trip counter: drive() adds to it, and another car brings its own.
 let counting=null,reading=0;
 function count(){
  const now=car.kind+(life.lent===car.kind?' aizdots':'');
  if(now!==counting){counting=now;reading=car.km=life.mileage(car.kind).trip;return}
  if(car.km===reading)return;
  const far=Math.max(0,car.km-reading);if(car.km>=TRIP)car.km-=TRIP; // less than before: it has been set to zero
  reading=car.km;life.travel(car.kind,far,car.km);
 }
 function fit(){
  count();
  sound.tune(own(),own()?gain(own(),specs[car.kind]):0);car.spec=life.spec(car.kind);empty=own()?own().fuel<=0:null;boxes?.sync();
 }
 fit();
 const board=raceBoard($);let views=null,cash=NaN; // what the board of this race shows, see race-board.js; and the money last shown
 let popped=-1e9,shots=0,force=0,counted=new Map();const lit=new Set(); // when the own exhaust last went off, how often and how hard, how often the others' did, and whose is alight
 const ghost=ghosts(host);let passes=null;const phone=calls({$,sound,words:()=>host.words()});

 // --- a car lot is fenced off until its boss is beaten: on the ground, for the car and on the map
 let shutAt=-1;
 function lock(){
  if(shutAt!==s.beaten){
   shutAt=s.beaten;const shut=lots.filter(l=>!life.lotOpen(l)).map(l=>l.id);
   for(const f of lotFences)f.shut=shut.includes(f.shop.id);
   world.services.setShut(shut);map.pins([...shops,desk].map(p=>({...p,type:type(p),shut:shut.includes(p.id)})));
  }
  for(const f of lotFences)f.step(car.x,car.z);
 }
 lock();
 /** The shut lot at whose fence the car stands. */
 const barred=()=>{const p=placeAt(car.x,car.z,3);return p&&lotFences.some(f=>f.shop===p&&f.shut)?p:null};

 // --- a car of the lot, lent for a minute: {left,price,back: his own car and where it stands,near: that one is being made ready}
 let lent=null;
 /** Says why nothing else goes on meanwhile. */
 const trying=()=>{if(lent){if(host.paused())panel('');notify('Vispirms beidz izmēģinājuma braucienu',3200)}return !!lent};

 // --- the ordinary races also wait where they start, on the map and as a ring on the road
 const spots=raceSpots().filter(p=>!p.event.together||host.online);let ring=null,aimed=null,known='',street=false;const folk=streetFolk(spots); // the ring he stands in, {id,goal} of the one marked on the map, and whether the card was opened from a ring
 const waits=e=>'pēc '+(e.after-s.beaten)+(e.after-s.beaten===1?' uzvarēta bosa':' uzvarētiem bosiem');
 /** Why a race on the map is still shut. */
 const shutBy=e=>{
  if(!e.boss)return 'Atvērsies '+waits(e)+'.';
  const i=ladder.indexOf(e),{left:n,of}=life.asks(e);return i>s.beaten?'Vispirms uzvari '+ladder[i-1].whom+'.':'Uzvari vēl '+n+(of?' no '+of+' sacīkstēm.':n===1?' parastu sacīksti.':' parastas sacīkstes.');
 };
 const free=()=>host.told()&&!lent&&!race&&!test&&!scene&&!patrol.chasing&&!boxes.moving&&!host.errand();
 function openRaces(){
  const now=free()?s.beaten+':'+life.ready+':'+spots.filter(p=>s.wins[p.id]).length:'';if(now===known)return;
  known=now;for(const p of spots){p.shut=!p.event.together&&!life.open(p.id);p.won=s.wins[p.id]>0;p.pay=p.event.together?'':euro(p.won?p.event.again:p.event.prize)}
  map.races(now?spots:[],tellRace);
 }
 /** The card of a race on the map. */
 function tellRace(p,box){
  const e=p.event,r=e.together?null:route(e),head=document.createElement('div'),words=document.createElement('div'),b=document.createElement('b'),small=document.createElement('small'),dl=document.createElement('dl');
  head.className='raceHead';head.innerHTML=signSVG(p.kind,{shut:p.shut,chosen:!p.shut,night:p.night,won:p.won});
  b.textContent=e.name;small.textContent=r?typeName(e)+' · '+r.name:'Ar citiem spēlētājiem, visi startē reizē';words.append(b,small);head.append(words);
  for(const [k,v] of [...!r?[...e.type==='gonka'?[['Trase','Autotrase “Līgo”'],['Apļi','5, vienā Džokers']]:[['Trase','izvēlies pats']],['Brauc','2 līdz 8']]:[e.type==='drifts'?['Laiks',r.time+' s']:r.free?['Trase','nav']:['Garums',(r.laps?r.laps+' × ':'')+host.metres(r.length/(r.laps||1))],['Balva',p.pay]],...(e.ps?[['Auto',nameOf(racerOf(e.id).kind)+', '+e.ps+' ZS']]:[]),...(p.night?[['Kad','tikai naktī']]:[]),...(seasonal(e)?[['Kad','ziemā, spēle pārslēdzas pati']]:[]),['Līdz startam',host.metres(Math.hypot(p.x-car.x,p.z-car.z))]]){const t=document.createElement('dt'),d=document.createElement('dd');t.textContent=k;d.textContent=v;dl.append(t,d)}
  box.replaceChildren(head,dl);
  if(p.shut){const t=document.createElement('p');t.textContent=shutBy(e);box.append(t);return}
  const button=(text,act,gold)=>{const x=document.createElement('button');x.textContent=text;x.classList.toggle('gold',!!gold);x.onclick=act;box.append(x)};
  button('Atzīmēt kā mērķi',()=>{panel('');lead({x:p.x,z:p.z,r:RING,name:e.name});aimed={id:p.id,goal:map.goal}},true);
  button('Teleportēties uz turieni',()=>host.teleport(p));
 }

 // --- the police: in night races, and in the free drive when someone fells trees
 const scanner=receiver(sound);
 function dispatch(key,spot){
  const detail=spot?[spot.street,spot.side>0?'labā josla':'kreisā josla'].filter(Boolean).join(', '):'';
  scanner.send(key,detail);
 }
 const patrol=police({snow:winter,bump,dispatch});let fallen=0,timber=0,look=0,track=false,awaited=false;
 function chased(dt,struck){
  const now=damageCount(),felled=now>fallen,down=treesDown(),trees=Math.max(0,down-timber);fallen=now;timber=down;
  if(look--<=0){look=20;const q=surface(car);track=q.r?.k==='raceway'}
  // Halfway to a call his car is built already, so that it does not happen in the frame he comes.
  if(!race&&!patrol.chasing)if(patrol.heat>LEVELS[0]/2){if(!awaited){awaited=true;world.expect(units)}}else if(!patrol.heat)awaited=false;
  scanner.step(dt,patrol,car);
  const what=patrol.step(dt,car,{struck,felled,trees,near:race&&!race.drift?race.cars.map(c=>c.car):[],free:!race&&!track&&!host.busy()});
  if(what==='caught')caught();
  else if(what==='call'){
   const unit=patrol.cars.at(-1).look;
   scanner.send(unit.unmarked?unit.kind:'call',unit.unmarked?nameOf(unit.kind):'');
  }else if(what==='seen')scanner.send('seen',player());
  else if(what==='escaped'){scanner.send(what);notify(pick(radio.escaped),3600)}
  return patrol.hit;
 }
 /** The fine. In a race it is also the end of the race, and that one is lost. */
 function caught(say=pick(radio.caught)){
  scanner.send('caught');
  const cost=life.fine(patrol.top||patrol.last?.level);patrol.end();
  if(!race||race.state==='done')return notify(say+' Sods '+euro(cost),5600);
  asked=event;$('resultsLevel').hidden=true;$('resultsAgain').hidden=false;$('resultsAgain').textContent='Vēlreiz';$('resultsGo').textContent='Braukt tālāk';$('resultsEvent').textContent=event.name;$('resultsTitle').textContent='Pieķerts!';$('resultsSay').textContent=say;
  $('resultsOrder').replaceChildren();facts('resultsFacts',[['Sods',euro(cost)],['Sacīkste','zaudēta'],['Tavā makā',euro(s.money)]]);
  busted=true;
 }
 let busted=false;
 /** The end of the last race in words, for a passenger: [number, text]. */
 let ended=null,lately=null,flashes=0;
 const ending=(place,won,time)=>{ended=[(ended?.[0]||0)+1,(won?'uzvara!':time===null?'nefinišēja':place+'. vieta')+(time?' · '+clock(time):'')]};
 function paintPolice(){
  if(host.guest())return; // there it is the driver's, see ride-show.js
  const message=patrol.chasing?scanner.text:'';
  hide($('dispatch'),!message);
  if(message)write('transmission',message);
  const said=badge(patrol,!!race,host.metres);
  hide($('police'),!said);if(!said)return;
  if($('police').dataset.state!==said.state){$('police').dataset.state=said.state;$('policeIcon').setAttribute('href','#police-'+said.state)}
  write('policeLevel',patrol.chasing?'●'.repeat(patrol.level)+'○'.repeat(LEVELS.length-patrol.level):'');
  write('policeText',said.text);write('policeMore',said.more);
  $('policeBar').style.transform='scaleX('+said.bar.toFixed(3)+')';
 }

 // --- races
 const route=e=>e.story?storyRoute:e.type==='drifts'?trackOf(e.id):masterRoutes[e.id]?masterRoutes[e.id]:e.id===vecpilsRoute.id?vecpilsRoute:e.winter?iceRoute:arenas[e.id]||routes[e.route||e.id],points=n=>n.toLocaleString('lv')+' p.',result=(e,n)=>byPoints(e)?points(n):clock(n);
 /** Under which race the ghost of this course is kept: two races on the same road share it. */
 const trace=e=>e.trace||e.id,past=e=>' · pēc '+({Drags:'draga',Drifts:'drifta','Apļi':'apļiem',Radari:'radariem',Duelis:'dueļa'}[typeName(e)]||'sprinta');
 // --- the best of all players on every course, see track-leaders.js. A duel has no course, so it has none
 const leaders=trackLeaders({read:host.read,save:host.save,badge:host.badge});let power=null,asking=0;
 const horses=()=>{const spec=own()?life.spec(car.kind):car.spec||specs[car.kind];return spec?peak(spec).ps:null};
 /** Līgo alone and the race of the players there can be started from the board. */
 const starts=Object.fromEntries([...trials,gonka].map(t=>['ligo.'+t.key,{text:t.laps?'Aicināt uz gonku':'Braukt · '+t.name,act:()=>host.startLigo(t),off:snow=>snow!==winter||!!t.laps&&!host.online}]));
 const every=courseList(),courses=()=>knownCourses(every,s.beaten,host.read).map(c=>({...c,go:starts[c.id]})),ligoCourse=t=>courses().find(c=>c.id==='ligo.'+t.key);
 const inWords=(c,n)=>c.points?points(n):clock(n),boards=boardsPanel({$,leaders,courses,winter,carName:nameOf,write:inWords});
 $('goTimes').onclick=$('careerTimes').onclick=()=>{boards.open();panel('laiki')};
 if(leaders.waiting)setTimeout(()=>leaders.board(courses()[0],winter),20000); // driven without a connection the last time
 function resultsPage(board){$('resultsMain').hidden=board;$('resultsTimes').hidden=!board;$('resultsNow').setAttribute('aria-pressed',String(!board));$('resultsTop').setAttribute('aria-pressed',String(board));$('results').scrollTop=0}
 $('resultsNow').onclick=()=>resultsPage(false);$('resultsTop').onclick=()=>resultsPage(true);
 /** The second page of the results is the board of course `c`, null without one. `n`: the result he has just driven, 0 for one that does not count, `lap`: his best lap. A course of laps opens in the order of the laps. It is asked for when the race is over. */
 async function tellBoard(c,n,lap){
  let byLap=!c?.total;const seen=()=>c.laps&&byLap?lapOf(c):c,show=(board,state)=>{$('resultsTop').textContent='Top '+SHOWN+(board?.place?' · tu '+board.place+'. vietā':'');drawBoard({head:$('resultsHead'),rows:$('resultsRows'),say:$('resultsPlace')},board,{course:seen(),sort(on){byLap=on;bring()},write:v=>inWords(c,v),carName:nameOf,own:leaders.own(seen(),winter),state})};
  const bring=async()=>{const mine=++asking;show(null,'Ielādē…');const board=await leaders.board(seen(),winter);if(mine===asking)show(board)};asking++;
  $('resultsTabs').hidden=!c;resultsPage(false);if(!c)return;
  show(null,'Ielādē…');if(n===undefined)return;
  if(n>0)leaders.add(c,winter,n,car.kind,power,c.laps?lap:null);
  if(c.laps&&lap>0)leaders.add(lapOf(c),winter,lap,car.kind,power,n);
  await bring();
 }
 /** With the others it is always a time, so it has no place on a course where points count. */
 const groupCourse=r=>{if(r.id===gonkaRoute.id)return ligoCourse(gonka);const c=[...events,...ladder.flatMap(rounds)].filter(scored).map(courseOf).find(c=>c.id===r.id);return c&&!c.points?c:null};
 /** In the middle of the races of a boss going on is the golden button, and leaving says what it is. */
 function between(on){$('resultsAgain').classList.toggle('gold',on);$('resultsGo').classList.toggle('gold',!on);$('resultsCareer').hidden=on}
 /** Between two races of a boss he has gone somewhere else. */
 function walkOff(){between(false);const boss=life.walkOff();if(boss)notify(boss.name+': cīņa pārtraukta, nauda nav ieskaitīta. Nākamreiz jāsāk no pirmās sacīkstes',5200)}
 // The circuit has no exit onto a public road. Both kinds of race use
 // the same return point, including when a meeting ends on disconnection.
 let returnTo=null;
 function grid(r){
  if(r.away)returnTo={x:car.x,z:car.z,dir:car.dir};
  // Together all start by the same clock, there nothing may stand still.
  host.place(race.grid,group?'':'Dodamies uz startu…');map.course(r.free?null:r.p);
 }
 function stop(){
  if(!race)return false;
  patrol.finish();ghost.stop();passes=null;phone.end();
  if(race.drift)$('drift').hidden=true;
  $('lights').hidden=$('shifts').hidden=$('trap').hidden=true;mark=null;caughtBy=null;
  const quit=group;group=null;lend(false);if(shoes&&!host.homeward())shoe(null);
  how=null;race=event=null;$('race').hidden=$('count').hidden=true;map.course(null);
  if(returnTo){host.place(returnTo,'Pārceļamies…');returnTo=null}
  quit?.left();return true;
 }
 /** Who starts and in what: the strangers in cars about as quick as this one, whatever is in its tank. Other ones after every win. */
 const starters=e=>e.story?undefined:loanVehicles[car.kind]?[]:lineup(e.id,specs[car.kind]&&(own()?tuned(specs[car.kind],life.fitted(car.kind)):specs[car.kind]),{snow:winter||!!e.winter,turn:s.wins[e.id]||0});
 /** Everything slow about a start is done while its card is being read, so that the lights do not stutter. */
 let gridCars=[],entering=null;
 function getReady(e){
  const drift=e.type==='drifts',list=drift?[]:starters(e).map(({kind,color,plate,livery,kit})=>({kind,color,plate,livery,kit}));
  if(e.night&&!(drift&&!route(e).town))list.push(units[0],units[1]);
  if(!drift&&!route(e).free&&ghost.on&&own()&&ghost.has(trace(e),car.kind,winter,route(e).length))list.push({kind:car.kind,ghost:true});
  gridCars=list;
  world.expect(list);
  if(drift||route(e).free)setTimeout(()=>drift?fansOf(route(e)):onStreet(car.x,car.z,car.dir),30);else arrows(route(e),car,{line:isDrag(e)});
 }
 const bit=(tag,text,name='')=>{const b=document.createElement(tag);b.textContent=text;b.className=name;return b},signOf=x=>x.by&&x.type==='ielas'?'drags':kindOf(x);
 /** The player's car against theirs: side by side with one, a list with the strongest on top with more. `value`: their points instead, in a drift contest. */
 function versus(foes,mine,value){
  const box=$('introVersus'),bar=(n,top)=>{const u=bit('u',''),i=bit('i','');i.style.width=Math.round(n/top*90)+'%';u.append(i);return u};
  box.className=foes.length>1?'field':'pair';
  if(foes.length>1){
   const rows=foes.map(x=>({name:x.name,car:x.car,n:value?value(x):x.ps}));if(!value&&mine)rows.push({name:'Tu',car:player(),n:mine,me:true});
   rows.sort((a,b)=>b.n-a.n);
   // More than four go down the first column and then the second, without "no Skrundas", or the list would push the map out.
   const many=rows.length>4;box.classList.toggle('many',many);box.style.setProperty('--rows',Math.ceil(rows.length/2));
   return box.replaceChildren(...rows.map(x=>{const d=bit('div','',x.me?'me':'');d.append(bit('b',many?x.name.replace(/ no .*/,''):x.name),bit('span',x.car),bit('em',value?points(x.n):x.n+' ZS'),bar(x.n,rows[0].n));return d}));
  }
  const [x]=foes,more=mine-x.ps,top=Math.max(mine||0,x.ps),row=(...list)=>{const d=bit('div','');d.append(...list);return d},side=(who,what)=>row(bit('small',who),bit('b',what));
  box.replaceChildren(row(side('Tu',player()),bit('strong','VS'),side(x.name,x.car)),...(mine?[row(bar(mine,top),bar(x.ps,top)),
   row(bit('em',mine+' ZS'),bit('span',more?'Tev ir par '+Math.abs(more)+' ZS '+(more>0?'vairāk':'mazāk'):'Jauda ir vienāda',more<0?'less':''),bit('em',x.ps+' ZS'))]:[]));
 }
 function show(e){
  if(trying())return;
  if(e.together)return host.meet(e.course);
  const lines=bosses[e.talk],dark=!e.night||sky.night>=DARK,r=route(e),again=s.wins[e.id],boss=bossOf(e),drift=e.type==='drifts',first=life.before(e.id);
  if(first)return show(first);
  const live=!!boss&&boss===life.next(),mine=specs[car.kind]?Math.round(peak(own()?life.spec(car.kind):specs[car.kind]).ps):null;
  const foes=boss?(loanVehicles[car.kind]?rivals(e.id):starters(e)).map(x=>({...brings(x,isDrag(e),host.level()),id:x.id,name:x.name,car:x.car,fit:x.fit})):starters(e).map(x=>({id:x.id,seat:x.seat,name:x.name,car:x.equal?nameOf(x.kind):x.car,ps:powerOf(x)}));
  asked=e;$('introName').textContent=e.name;$('introName').classList.toggle('long',e.name.length>11);
  // A boss has his place on the list there, any other race its sign.
  if(boss)$('introRank').textContent=rank(boss);else $('introRank').innerHTML=signSVG(signOf(e),{night:!!e.night,won:!!again});
  $('introSpec').hidden=!!boss&&!boss.likes;$('introSpec').replaceChildren(...(boss?['Specialitāte: ',bit('b',boss.likes)]:[e.level]));
  $('introRounds').hidden=!boss;$('introRounds').replaceChildren(...(boss?rounds(boss):[]).map((x,i)=>{
   const b=document.createElement('button'),won=life.won(x.id),wait=life.before(x.id),name=i+1+'. '+typeName(x);
   b.innerHTML=signSVG(signOf(x),{shut:!!wait&&!won,won,chosen:x===e});b.append(name);b.setAttribute('aria-label',name+(won?', uzvarēta':wait?past(rounds(boss)[i-1]):''));b.setAttribute('aria-pressed',String(x===e));b.disabled=!!wait;b.onclick=()=>show(x);return b;
  }));
  $('introSay').hidden=!!boss;$('introSay').textContent=boss?'':pick(suits(lines.intro,specs[car.kind]?.engine));
  const most=drift?Math.max(...drawn(e.id,again||0).map(x=>score(x.seat||x.id,car.kind,undefined,r.id,host.level()))):0;
  versus(foes,mine,drift&&foes.length>1?x=>score(x.seat||x.id,car.kind,undefined,r.id,host.level()):null);
  $('introCourse').textContent=r.name.replace(' (R)','');$('introLength').textContent=r.free?'starts ar '+Math.round(DUEL.roll*3.6)+' km/h':drift||isDrag(e)?Math.round(r.length)+' m':(r.length/1000).toFixed(1).replace('.',',')+' km';
  // All the money of a boss comes at once, when he is beaten in every race of his.
  const all=boss?rounds(boss):[],lot=live&&lotOf(boss);
  $('introPrize').querySelector('use').setAttribute('href',live&&(boss.wins||boss.keys)?'#key-icon':lot?'#placis-icon':'#cup-icon');
  $('introWin').textContent=live?'Pārspēj '+boss.whom+(all.length===2?' abās':' visās '+all.length):again?'Uzvara (atkārtoti)':'Uzvara';
  $('introGet').textContent=live?boss.wins?'Tavs jaunais auto: '+nameOf(boss.wins):'2 kārtis no 5'+(boss.keys&&!life.owns(boss.keys)?', vienā '+nameOf(boss.keys)+' atslēgas':'')+(lot?'. Atveras '+placeOf(lot).name.replace(/^A/,'a'):''):boss?boss.name+' jau ir pārspēts':'Ja zaudē, bet finišē: '+euro(e.lost);
  $('introPay').textContent=euro(live?all.reduce((sum,x)=>sum+(s.wins[x.id]?x.again:x.prize),0):again?e.again:e.prize);
  facts('introFacts',[...foes.flatMap(x=>[...(x.fit?[['Pretinieka auto',x.fit]]:[]),...(!drift&&x.shod?.radzes?[['Pretinieka riepas','radžotas ziemas riepas']]:!drift&&x.shod?.riepas?[['Pretinieka riepas','sliki']]:[])]),
   ...(drift?[['Laiks',r.time+' sekundes'],['Punkti',r.walls.length?'jo tuvāk sienai, jo vairāk, līdz ×4':'par leņķi, ātrumu un drifta garumu'],...(r.town?[['Finišs','ielas galā, tad punkti ir gala']]:[]),['Jāpārspēj',points(most)]]:r.free?[['Brauc','divreiz pa '+DUEL.time/60+' min, ceļu izvēlas līderis'],['1. brauciens','kuru izlozē, tas ved un krāj punktus'],['2. brauciens','ved otrs un šos punktus dedzina'],['Kurš uzvar','otrs, ja sadedzina visus, citādi pirmais'],['Uzvar uzreiz','par '+DUEL.far+' m priekšā vai '+DUEL.hold+' s pēc apdzīšanas']]:[...(r.ground===PACKED_ICE?[...seasonal(e)?[['Gadalaiks','ziema, spēle pārslēdzas pati']]:[],['Apļi',r.laps+' × '+r.length/r.laps+' m'],['Trase',iceWidth+' m plata, malās kupenas'],[masterRoutes[e.id]?'Riepas':'Saķere ar radzēm',(masterRoutes[e.id]?'radzes iedod uz šo sacīksti, saķere ':'')+percent(tyres.radzes.snow[PACKED_ICE]-1)]]:r.loose?[['Apļi',r.laps+(r.ground===CLAY?', māla segums':', viss pa granti')],...(r.joker?.penalty?[['Džokers','īsākais loks vienā aplī pēc izvēles, citādi +'+r.joker.penalty+' s']]:[])]:r.laps?[['Apļi',r.laps+', katrs '+r.length/r.laps+' m'],...e.type!=='izkrisana'?[]:[['Noteikums','katrā aplī izkrīt tas, kurš līniju šķērso pēdējais'],['Kurš uzvar','kas pēc '+r.laps+' apļiem paliek vienīgais']]]:[])]),...(isDrag(e)?[['Starts','turi rokasbremzi, atlaid pie zaļā'],['Apgriezieni','pirms starta ar gāzi turi zaļajā zonā'],['Pārnesumi','slēdz augšup zaļajā zonā ('+(onPad()?'RB':coarse?'poga ekrānā':'Q')+')'],['Noteikums','paliec labajā joslā']]:[]),...(s.best[e.id]?[[byPoints(e)?'Tavs rekords':'Tavs labākais laiks',result(e,s.best[e.id])]]:[]),]);
  $('introFacts').hidden=!$('introFacts').children.length;$('introBack').textContent=boss&&life.fight===boss?'Pārtraukt cīņu':'Atpakaļ';
  $('introWait').hidden=dark;$('introGo').hidden=!dark;
  $('ghostChoice').hidden=drift||!!r.free||!own()||!ghost.has(trace(e),car.kind,winter,r.length);$('ghostOn').checked=ghost.on;
  $('introCar').hidden=!e.winter||life.cars.length<2;$('introAll').hidden=!e.winter||!!boss||!host.crowd();$('introMore').hidden=$('introCar').hidden&&$('introAll').hidden;
  if(seasonal(e))gridCars=[];else getReady(e); // the others are built after the change to winter
  panel('intro');const [g]=drift?r.grid():[],c=$('introMap'),box=c.parentElement;c.height=Math.round(840*Math.min(1,box.clientHeight/box.clientWidth||.476));map.sketch(c,r.p,g&&[g.x,g.z],true,r.free?r.start.dir:null);
 }
 function start(e){
  if(!e.story&&!life.has(car.kind)){host.garage();return}
  if(e.night&&sky.night<DARK)return show(e);
  if(patrol.chasing){panel('');return notify('Vispirms tiec vaļā no policijas',3200)}
  if(e.winter&&!masterRoutes[e.id]&&!shoeing()&&own())return studs(()=>{show(e);$('introGo').click()}); // the opponents come on the same tyres as he does
  if(seasonal(e))return host.winterRace(e.id);
  const first=(BEFORE[e.id]||[]).filter(([,when])=>!s.wins[e.id]&&when(s)).map(([name])=>name);
  if(first.length&&host.act(first,()=>start(e)))return;
  launch(e);
 }
 // --- before a race on the ice: with the studded tyres or without. `shoes`: what he has said about which car, {how: 'on' or 'off',kind}. It holds for the whole trip
 // from another season, and for whoever drives in the winter anyway until the race is over. In summer they are never on the car, see tuned().
 let shoes=null,answered=null;
 const shoeing=()=>shoes?.kind===car.kind?shoes.how:null;
 function shoe(how){shoes=how?{how,kind:car.kind}:null;life.unshod(how==='off'?car.kind:null);if(own())car.spec=life.spec(car.kind)}
 /** Against E.Z on the ice nobody is asked: he gets studs for the race, and after it the car has what it came on. */
 let lending=false;
 function lend(on){if(on===lending)return;lending=on;life.lendStuds(on?car.kind:null);if(own())car.spec=life.spec(car.kind)}
 /** Asks, and `then` goes on once he has answered. */
 function studs(then){
  const {snow}=tyres.radzes,price=life.cost(car.kind,tyres.radzes),has=own().radzes,poor=!has&&s.money<price,better=percent(snow[PACKED_ICE]-1);
  answered=then;
  $('studsSay').textContent='Radžotās ziemas riepas uz Gramzdas ledus tur par '+better.replace('+','')+' labāk. '+(winter&&!host.homeward()?'':'Kad atgriezīsies vasarā, tās noņemsies pašas.');
  $('studsMoney').textContent=has?'Tev tās jau ir.':'Tev to vēl nav. Tās maksā '+euro(price)+' un paliek tavas. Makā ir '+euro(s.money)+'.';
  $('studsNo').textContent='Braukt ar parastajām';$('studsGo').textContent=has?'Uzmontēt':poor?'Nepietiek naudas':'Nopirkt un uzmontēt';
  $('studsGo').disabled=poor;$('studsGo').classList.toggle('gold',!poor);$('studsNo').classList.toggle('gold',poor);
  panel('studs');
 }
 function answer(how){if(!answered)return;const then=answered;answered=null;shoe(how);panel('');then()}
 $('studsNo').onclick=()=>answer('off');
 $('studsGo').onclick=()=>{
  if(!own().radzes){if(life.buyTyres(car.kind,'radzes')!=='ok')return;sound.cash();fit()}
  answer('on');
 };
 function showBoard(stake=0){views=follow(race,{metres:host.metres,stake});board.clear();board.draw(lately=views.view());$('race').hidden=false}
 let against; // the difficulty the race that is on began with
 /** Clearly beaten in a race on time, or clearly the best: weaker or stronger opponents from the next one on. Points, duels and knock-outs have no seconds to compare. */
 function offerLevel(run,e){
  const {won,time}=run.result,level=host.level(),to=(won?harder:easier)(level),gap=byPoints(e)||run.duel||run.knock||run.foul?null:won?ahead(run.result):behind(run.result,run.time),on=!!to&&against===level&&gap>BEATEN;
  $('resultsLevel').hidden=!on;if(!on)return;
  const {name}=levelOf(to),by=gap.toFixed(1).replace('.',',')+' s';
  $('offerSay').textContent=won?'Tu biji par '+by+' ātrāks nekā nākamais. Vai gribi stiprākus pretiniekus?':(time?'Uzvarētājs bija par '+by+' ātrāks.':'Uzvarētājs finišēja krietni pirms tevis.')+' Vai gribi vieglākus pretiniekus?';
  $('offerGo').hidden=false;$('offerGo').textContent=(won?'Palielināt':'Samazināt')+' uz “'+name+'”';
  $('offerGo').onclick=()=>{
   host.setLevel(to);$('offerGo').hidden=true;$('offerSay').textContent='Pretinieku grūtība tagad ir “'+name+'”. To vari mainīt iestatījumos.';
   $($('resultsAgain').hidden?'resultsGo':'resultsAgain').focus(); // a beaten boss is not raced again
  };
 }
 // In the career the driver waits at the start for the pictures of his passengers, but not for long. Together with others one clock is for all.
 const PATIENCE=3000;let startNo=0,patience=null; // ms, the number of the start, and until when he waits: 0 before the first step, null when there is nobody to wait for
 function holding(){
  if(patience===null)return false;const now=performance.now();
  if(host.arrived(startNo)||patience&&now>patience){patience=null;return false}
  if(!patience){patience=now+PATIENCE;notify('Gaidām pasažieri…',PATIENCE)}
  return true;
 }
 /** The arrows on the road, until the finish. */
 const wayNow=()=>race?.drift?race.course:!race||race.drag||race.duel||!laid(race.route.leg?.(race.left).route||race.route,race.state==='countdown'?4:2)?null:raceCourse(race); // down the middle they would lead into the other lane of a drag
 // Restart the active event directly, even if dawn has broken since the start.
 function launch(e){
  const worn=shoeing();boxes.cancel();starting=true;host.leave();starting=false;stop();if(worn)shoe(worn);lend(!!e.winter&&!!masterRoutes[e.id]);
  event=e;finished=0;dropped=null;startNo++;patience=e.story||host.arrived(startNo)?null:0;power=horses();tellBoard(scored(e)?courseOf(e):null);
  if(bossOf(e))bossShot(bossOf(e).id).catch(()=>{}); // it is there when he wins
  const r=route(e),snow=winter,level=e.story?undefined:host.level(); // the story goes its own way
  against=level;
  race=e.type==='drifts'?contest({id:e.id,snow,player:car,level,turn:s.wins[e.id]||0}):r.free?leader({id:e.id,snow,player:car,level,entries:starters(e)}):newRace({id:e.id,again:s.wins[e.id]>0,route:r,snow,player:car,level,entries:starters(e)});
  if(!race.drift){if(!r.free)ghost.begin(trace(e),car.kind,snow,r.length);passes=overtakes()}
  phone.begin(e.story?'':e.talk);
  patrol.end();fallen=damageCount();if(e.night&&!(race.drift&&!r.town))patrol.start(r.length,race.drift?r.time:undefined); // nobody lives by the airfield
  grid(r);showBoard();panel('');
  if(own()?.fuel<tanks[car.kind]*.12)notify('Bākā maz degvielas. Var nepietikt līdz finišam',4200);
 }
 /** A race with the other players, see together.js: `o` is {race,route,left,over,quiet}, quiet when it decides itself who has won. Returns how to end it from outside, or null when he cannot come. */
 function together(o){
  if(!host.told()||lent||test||scene||race||patrol.chasing||host.waiting())return null;
  boxes.cancel();starting=true;host.leave();starting=false;stop();walkOff();
  event=o.route;race=o.race;group=o;startNo++;patience=null;asked=meetOf(o.route);finished=0;dropped=null;passes=null;power=horses();tellBoard(groupCourse(o.route));phone.begin('');
  patrol.end();fallen=damageCount();grid(o.route);
  showBoard(o.stake);panel('');
  return ()=>{if(group===o){if(race.state!=='done')ending(race.place,false,null);else ending(race.place,race.place===1&&race.result.time!==null,race.result.time);group=null;stop()}};
 }
 // --- the radars: nothing stands by the road, only the screen flashes and shows the speed for a while
 const TRAP=5;let caughtBy=null,shownFor=0,beepIn=0,heard=0; // seconds, and the radar the detector has begun for
 const EVERY=[0,.9,.5,5*CHIRP]; // seconds between two bursts of the detector
 function paintTraps(dt){
  const f=race.flash,box=$('trap');
  if(f&&f!==caughtBy){
   caughtBy=f;flashes++;shownFor=TRAP;sound.shutter();$('trapSpeed').textContent=f.speed;$('trapPoints').textContent='+'+points(f.points);
   $('trapMore').textContent=(f.worth>1?' · pēc līkuma ×'+String(f.worth).replace('.',','):'')+f.others.map(o=>' · '+o.name.split(' ')[0]+' '+o.speed).join('');
   box.hidden=true;void box.offsetWidth; // starts the flash again
   box.hidden=false;
  }else if(!box.hidden&&(shownFor-=dt)<=0)box.hidden=true;
  // The radar detector: denser bursts as the radar comes near, at last one long warble. Quiet in a standing car.
  const ahead=race.state==='run'&&Math.abs(car.speed)>2?race.radar:null,near=ahead?warning(ahead.left,Math.abs(car.speed),ahead.no===heard):0;
  if(ahead)heard=near?ahead.no:0;
  if(!near)beepIn=0;else if((beepIn=Math.min(beepIn,EVERY[near])-dt)<=0){beepIn=EVERY[near];sound.detector(near+2)}
 }
 // --- the knock-out: who has dropped out
 let dropped=null;
 function paintKnock({just}){
  if(just!==dropped&&(dropped=just)&&!just.me&&race.state==='run')notify('Izkrita '+just.name+'! '+(race.field.length===2?'Paliekat divi, šis aplis izšķir visu':'Vēl '+race.field.length+' trasē'),3600);
 }
 // --- follow the leader: whose lot it is, and the second run
 let lot=null,turn=null,told=null; // the race whose lot is told, the race whose second run stands ready, and the one whose first run is told to be over
 function paintDuel({run,mine,points:n}){
  // The second run begins at the start again, the other way round.
  if(lot!==race){lot=race;notify('Izloze: '+(mine?'pirmais ved tu. Krāj punktus!':'pirmais ved pretinieks. Turies klāt!'),3600)}
  if(run===2&&turn!==race){turn=race;host.place(race.grid)}
  if(race.state==='break'&&told!==race){told=race;notify('Pirmais brauciens galā: '+points(n)+(mine?' Tagad seko un neļauj tos sadedzināt!':' Tagad ved tu, dedzini tos!'),4200)}
 }
 // --- the lights and the gears of a drag
 let mark=null,how=null; // the last gear change, and the start
 const coarse=matchMedia('(pointer:coarse)').matches,onPad=()=>document.body.classList.contains('pad');
 const LEAST=.4;let arced=''; // where the arc begins in the gears, as a share of the fuel cut, and the zone it shows now
 /**
  * The arc round the speedometer and its pointer, at the lights and in every gear. One even scale up to the fuel cut, so the pointer
  * runs just as the engine does, and green is drawn as wide as it is. Below `from` the pointer waits at the left end.
  */
 function pointer({low,high,cut},rpm,from=cut*LEAST){
  const angle=n=>Math.max(-90,Math.min(90,180*(n-from)/(cut-from)-90)),xy=a=>(110+96*Math.sin(a*Math.PI/180)).toFixed(2)+' '+(110-96*Math.cos(a*Math.PI/180)).toFixed(2);
  const ends=[-90,angle(low),angle(high),90],shown=ends.map(a=>a.toFixed(1)).join();
  if(shown!==arced){
   arced=shown;
   // A lamp is about six degrees, and every part has only whole ones.
   ['shiftEarly','shiftGreen','shiftRed'].forEach((id,i)=>{
    $(id).setAttribute('d','M'+xy(ends[i])+'A96 96 0 0 1 '+xy(ends[i+1]));$(id).setAttribute('pathLength',10*Math.max(1,Math.round((ends[i+1]-ends[i])/6)));
   });
  }
  $('shiftPointer').style.transform='rotate('+angle(rpm).toFixed(1)+'deg)';
 }
 function paintDrag(dt){
  const l=race.lights,on=!!l&&race.state!=='done';
  hide($('lights'),!on||l.launched&&race.time>1.4);
  if(!on)return hide($('shifts'),true);
  $('lights').dataset.on=l.light;$('lights').dataset.start=l.launched&&how||'';
  write('lightsText',l.light==='wait'?(l.early?'Par agru! Vēlreiz turi':'Turi')+' rokasbremzi ('+(onPad()?host.button('hand')||'?':coarse?'P':host.key('hand')||'?')+')':l.light!=='green'?'Turi...':l.launched?'Reakcija '+l.reaction.toFixed(2).replace('.',',')+' s'+(how?{green:' · zaļš starts!',red:' · sarkans starts, par daudz apgriezienu',early:' · par maz apgriezienu'}[how]:''):'Atlaid!');
  const e=car.engine,z=e&&car.spec&&l.launched?zone(car.spec,e.gear):null;
  hide($('shifts'),!car.spec||!e);$('shifts').toggleAttribute('data-start',!l.launched);if($('shifts').hidden)return;
  if(!l.launched){
   // Still at the lights: the same arc, from idle to the fuel cut, shows the revs for the start.
   const now=startGrade(car.spec,e.rpm);
   $('shifts').dataset.zone=now;$('shifts').dataset.mark=now==='early'?'':now;
   const start=startZone(car.spec);pointer(start,e.rpm,start.idle);
   write('shiftText',{early:'Uzgāzē līdz zaļajam',green:'Labi, turi zaļajā!',red:'Par daudz apgriezienu'}[now]);return;
  }
  if(mark&&(mark.time-=dt)<=0)mark=null;
  const now=z?grade(car.spec,e.gear,e.rpm):'last';
  $('shifts').dataset.zone=now;$('shifts').dataset.mark=mark?.how||'';
  if(z)pointer(z,e.rpm);
  write('shiftText',mark?{green:'Precīzi!',red:'Par vēlu, lēna pārslēgšana',early:'Par agru, lēna pārslēgšana'}[mark.how]:now==='last'?'Pēdējais pārnesums':(e.gear+1)+'. pārnesums'+(now==='green'?' · slēdz!':''));
 }
 /** What the other one got wrong in a drag, in words. */
 const slips=({start,late,soon})=>[{red:'sarkans starts',early:'vājš starts'}[start],late&&(late>1?late+' pārslēgšanas sarkanajā':'pārslēdza sarkanajā'),soon&&(soon>1?soon+' pārslēgšanas par agru':'pārslēdza par agru')].filter(Boolean).join(', ')||'nevienas';
 function over(){
  if(group){const c=groupCourse(group.route);if(c)tellBoard(c,race.result.time||0,race.result.time?race.bestLap:null);const g=group,won=race.place===1&&race.result.time!==null;ending(race.place,won,race.result.time);group=null;asked=meetOf(g.route);stop();if(won&&!g.quiet)sound.win();return g.over()}
  if(event.story)return start(event); // the ditch was missed: once more
  const e=event,run=race,drift=e.type==='drifts',traps=!!race.table,result=(ending(race.place,race.result.won,drift||traps||race.duel?undefined:race.result.time),race.result),pay=life.finish(e.id,result.won,traps?result.points:result.time||(result.laps?run.time:0)),lines=bosses[e.talk],left=pay.left,foe=life.fight;
  if(scored(e))tellBoard(courseOf(e),run.foul||!result.time?0:traps?result.points:result.time,result.time||result.out?run.bestLap:null);
  ghost.finish(result.won,result.time,traps?pay.record:null);
  stop();
  // The last one ends in a scene, and nothing comes between it and the finish.
  if(pay.beat&&e.talk==='barons'&&host.act(AFTER.barons))return;
  if(result.won)sound.win();
  asked=left||e;between(!!foe);$('resultsAgain').textContent=left?'Tagad '+typeName(left).toLowerCase():'Vēlreiz';$('resultsEvent').textContent=e.name+(bossOf(e)||e.type&&!e.name.startsWith(typeName(e))?' · '+typeName(e):'');$('resultsAgain').hidden=pay.beat;$('resultsGo').textContent=pay.car?'Saņemt atslēgas':pay.beat?'Vilkt kārtis':foe?'Pārtraukt cīņu':e.winter&&host.homeward()||'Braukt tālāk';
  $('resultsTitle').textContent=pay.champion?kingOf(e)+'!':result.won?'Uzvara!':run.foul?'Diskvalificēts':result.out?'Izkriti '+result.out+'. aplī':result.time||drift?result.place+'. vieta':'Neizdevās finišēt';
  $('resultsSay').textContent=left?'Lai uzvarētu bosu, viņš jāpārspēj visās viņa trasēs.':run.foul==='start'?'Divreiz aizbrauci pirms zaļās gaismas.':run.foul?'Tu iebrauci pretinieka joslā. Dragā jāpaliek savā.':result.why==='far'&&!result.won?'Līderis atrāvās par '+DUEL.far+' m.':result.why==='passed'&&!result.won?'Tevi apdzina, un '+DUEL.hold+' sekundēs netiki atpakaļ priekšā.':result.why==='left'?'Laiks beidzās, un '+points(result.points)+' no '+result.most.toLocaleString('lv')+(result.won?' tev palika.':' palika nesadedzināti.'):pick(result.won?lines.win:lines.lose);
  resultsOrder($('resultsOrder'),result.order.map(o=>({me:o.me,name:o.me?'Tu':o.name,lap:o.lap,time:run.duel?!!o.me!==result.mine?'':result.why==='burnt'?'viss sadedzināts':result.why==='left'?'palika '+points(result.points):points(result.points):run.knock?o.out?'izkrita '+o.out+'. aplī':o.time?clock(o.time):'vēl trasē':traps&&o.time!==null?points(o.points)+(o.late?' (sods −'+o.late+')':''):drift?points(o.points):o.time?clock(o.time):'nefinišēja'})),clock);
  facts('resultsFacts',[...(run.drag&&run.foul!=='start'?[['Tavs 0–100 km/h',run.sprint===null?'netika, lielākais '+Math.floor(run.top*3.6)+' km/h':run.sprint.toFixed(2).replace('.',',')+' s'],...run.cars.map(c=>['Pretinieka kļūdas',slips(c.gears.log)])]:[]),...(traps?[['Tavi radari, km/h',result.hits.map(v=>v??'–').join(' · ')],...(result.time?[['Tavs laiks',clock(result.time)]]:[])]:[]),...(result.penalty?[['Sods par Džokeru','+'+result.penalty+' s']]:[]),...(pay.car?[['Tavs jaunais auto',nameOf(pay.car)]]:[]),...(pay.lot?[['Atvērts',placeOf(pay.lot).name]]:[]),[foe?'Ieskaitīs, kad boss pārspēts':'Nopelnīts',euro(foe?life.purse:pay.money)],...(pay.double===null?[]:[['Dubultā nauda',pay.double?'vēl '+pay.double+(pay.double===1?' uzvarai':' uzvarām'):'šī bija pēdējā']]),['Tavā makā',euro(s.money)],
   ...(pay.record?[[byPoints(e)?'Jauns rekords':'Jauns labākais laiks',traps?points(result.points):drift?points(result.time):clock(result.time)]]:[]),...pay.unlocked.map(u=>['Atvērts',u.name]),...(foe?[['Ja tagad aizbrauksi','naudu nedabūsi un sāksi no pirmās']]:[]),...(patrol.chasing?[['Policija','vēl dzenas pakaļ']]:[])]);
  offerLevel(run,e);
  panel('results');
 }

 // --- what a beaten boss brings: two cards out of five, and from Barons his car
 let scene=null;
 const FITTED={turbo:'Turbīna',sprauslas:'Sprauslas',konuss:'Gaisa filtrs',izputejs:'Taisnais izpūtējs',kluci:'Bremžu kluči',bremzuDiski:'Lielie bremžu diski',amortizatori:'Sporta piekare',stabilizatori:'Stabilizatori',salons:'Tukšs salons',kausi:'Kausa sēdekļi',stikli:'Vieglie stikli',sporta:'Sporta riepas'};
 const KINDS={auto:['Bosa karte','key-icon'],nauda:['Skaidra nauda','cup-icon'],detala:['Detaļa','wrench-icon'],gatis:['Gata kupons','part-ecu'],dubulta:['Dubultā nauda','cup-icon']};
 /** What is written on a card: {kind,icon,title,text}. One drawn before the page was closed says only what it was. */
 const face=(c,e,lost)=>{
  const [kind,icon]=KINDS[c.id];
  if(lost&&(c.car||c.money||c.part)){const f=face(c,e);return {...f,text:c.car?'Var nopirkt auto placī':'Šo neizvilki'}}
  if(c.car)return {kind,icon,title:nameOf(c.car),text:'Auto ir tavs, bez uzlabojumiem'};
  if(c.have)return {kind,icon,title:euro(c.money),text:nameOf(c.have)+' tev jau ir, te puse no cenas'};
  if(c.part){const icon=partIcon(tyres[c.part]?'riepas':c.part);return c.coupon?{kind:'Detaļas kupons',icon,title:FITTED[c.part],text:'Tev jau ir. Citam auto uzliks par velti'}:{kind,icon,title:FITTED[c.part],text:'Jau ielikts: '+nameOf(c.kind)}}
  if(c.coupon)return {kind,icon,title:'Čips par velti',text:'Un Gatis noteikti neatsaka'};
  if(c.double)return {kind,icon,title:'×2',text:c.double+' nākamās uzvaras ārpus bosiem'};
  if(c.money)return {kind:c.id==='auto'?'Lielā nauda':kind,icon:KINDS.nauda[1],title:euro(c.money),text:'Jau tavā makā'};
  return {kind:c.id==='auto'&&!e.keys?'Lielā nauda':kind,icon,title:'Izvilkta',text:'Balvu jau saņēmi'};
 };
 /**
  * The car he has won is built a little at a time while he reads the results, and he gets the keys when it is finished: in one frame it held
  * a computer up for half a second and a phone for more than one. True when it can be his at once.
  */
 function unwrapped(kind){
  if(kind===car.kind)return true;
  if(!available(kind,true))return false;
  const built=world.ahead(kind);return world.finished(kind)&&built;
 }
 function handOver(){
  const e=life.prize,lot=lotOf(e),full=!!e.wins&&life.waiting.includes(e.wins);
  // A saved game may open directly on the prize presentation.
  if(e.wins&&!full&&!unwrapped(e.wins))return;
  if(e.wins&&!full)host.choose(e.wins);host.place({x:car.x,z:car.z,dir:car.dir});
  // A part goes on the car he came in, also when the keys were drawn first. `won`: the car that still has to be built.
  scene={e,lot,mine:car.kind,car:e.wins||null,won:null};
  $('winRank').textContent=rank(e)===1?kingOf(e):(e.town?e.town+' · ':'')+rank(e)+'. vieta ir tava';
  $('winName').textContent=e.wins?nameOf(e.wins):e.car;
  $('winSay').textContent=e.wins?full?'Auto ir tavs, bet angārs pilns. Nopērc vietu vai izvēlies, kuru auto pārdot.':'Atslēgas tavas.':'Izvēlies divas kārtis.'+(lot?' '+placeOf(lot).name+' ir vaļā, tur var pirkt auto.':'');
  $('winCards').hidden=!!e.wins;$('winGo').hidden=!e.wins;
  $('winCards').replaceChildren(...(e.wins?[]:CARDS.map((_,i)=>{
   const b=document.createElement('button');b.style.setProperty('--k',i-(CARDS.length-1)/2);b.setAttribute('aria-label',(i+1)+'. aizklātā kārts');
   b.innerHTML='<span><span class="back"><i>Priekule</i></span><span class="front"><em></em><svg viewBox="0 0 24 24"><use/></svg><b></b><small></small></span></span>';b.onclick=()=>draw(i);return b;
  })));
  if(!e.wins)for(const c of life.hand)turnUp(c.i,c,'mine');
  $('hud').classList.add('scene');$('win').hidden=false;world.show(true);
  // His car on a neutral ground comes over the city, and goes away again as slowly when the player drives on.
  const pic=$('winCar'),now=scene;pic.classList.remove('on');$('winShot').classList.add('on');
  bossShot(e.id).then(async url=>{if(!url||scene!==now)return;pic.src=url;await pic.decode();if(scene===now)pic.classList.add('on')}).catch(()=>{}); // without it the ground is dark
 }
 /** Shows the face of a card. */
 function turnUp(i,c,how){
  const b=$('winCards').children[i],{kind,icon,title,text}=face(c,scene.e,how==='lost'),front=b.querySelector('.front');
  front.children[0].textContent=kind;front.querySelector('use').setAttribute('href','#'+icon);front.children[2].textContent=title;front.children[3].textContent=text;
  b.classList.add('open',how);b.classList.toggle('boss',c.id==='auto');b.classList.toggle('good',['gatis','dubulta'].includes(c.id));b.disabled=true;b.setAttribute('aria-label',kind+': '+title+'. '+text);
  return title;
 }
 function draw(i){
  const r=life.draw(i,scene.mine);if(!r)return;
  const title=turnUp(i,r.card,'mine');(scene.got??=[]).push(title);
  if(r.card.car){scene.car=r.card.car;scene.won=life.waiting.includes(r.card.car)?null:r.card.car}
  if(r.card.part&&!r.card.coupon)fit();
  if(r.card.car)sound.win();else if(r.card.money)sound.cash();else if(r.card.coupon==='gatis')sound.laptop();else sound.wrench();
  if(r.left){$('winSay').textContent=title+'! Vēl viena.';return}
  $('winSay').textContent='Tev: '+scene.got.join(' un ')+(life.waiting.includes(scene.car)?'. Angārs pilns, auto gaida ārā.':'.');
  for(const b of $('winCards').children)b.disabled=true;
  $('winGo').hidden=false;
  // His own two first, then what he left lying.
  const now=scene;setTimeout(()=>{if(scene===now)r.rest.forEach((c,k)=>c&&turnUp(k,c,'lost'))},900);
 }
 $('winGo').onclick=()=>{
  const {lot,e,car:kind,won}=scene||{},full=kind&&life.waiting.includes(kind);life.accept();scene=null;if(lot)lead(placeOf(lot));$('win').hidden=true;$('winShot').classList.remove('on');$('hud').classList.remove('scene');world.show(false);
  if(won)notify(nameOf(won)+' stāv tavā garāžā',4200);
  const rest=()=>{if(full)boxes.open({swap:kind})};if(!(e?.id==='gatis'&&host.act(['par-gati'],rest)))rest();
 };
 /** Back on the course beside where the car is. False when no race is on. Only a car that has all but stopped is put back, so that nobody
  * brakes with it. `pulled`: the game does it itself, for a car out of a pond. */
 function rescue(pulled=false){
  if(!race)return false;
  if(race.state==='run'&&!pulled&&Math.abs(car.speed)*3.6>=RESCUE)notify('Vispirms nobremzē! Atpakaļ trasē var zem '+RESCUE+' km/h');
  else if(race.state==='run'){const [x,z,dir]=race.back(car);spawn({x,z,dir});car.x=x;car.z=z;car.dir=dir;world.reset(false);spare(car);notify('Atpakaļ trasē · '+SPARE+' s bez sadursmēm')}
  return true;
 }

 // --- the workshops
 function facts(id,rows){
  $(id).replaceChildren(...rows.flatMap(([a,b])=>{const t=document.createElement('dt'),d=document.createElement('dd');t.textContent=a;d.textContent=b;return [t,d]}));
 }
 const partIcon=id=>({sadale:'lamp-motors',turbo:'turbo-icon',hibrids:'turbo-icon',lielsprauslas:'part-sprauslas',pilnpiedzina:'part-piedzina',blokets:'part-piedzina',kausi:'seat-icon',salons:'part-svars',riepas:'riepas-icon',motors:'lamp-motors',dzese:'lamp-temp',ella:'lamp-ella',bremzes:'part-bremzuDiski',piekare:'part-amortizatori',buferi:'bumper-icon',neons:'neon-icon',remonts:'wrench-icon',load:'box-icon',krasa:'paint-icon'})[id]||'part-'+id;
 /** What a part or a remap costs for his car, or that it is paid with a coupon. */
 const priced=item=>life.coupon(item)?'Kupons':euro(life.cost(car.kind,item));
 function choice(box,{icon,sign,title,text,side='',disabled=false,won=false,act}){
  const b=document.createElement('button');
  if(sign)b.innerHTML=sign;
  if(icon){b.innerHTML='<svg viewBox="0 0 24 24"><use href="#'+icon+'"/></svg>'}
  for(const [tag,value] of [['b',title],['span',text],['em',side]]){const x=document.createElement(tag);x.textContent=value;b.append(x)}
  b.disabled=disabled;b.classList.toggle('won',won);b.onclick=act;box.append(b);
 }
 // The categories of the turbo workshop and of the paint shop. The others have a single list.
 const kilos=n=>Math.round(n).toLocaleString('lv')+' kg';let tab='motors',words='';
 function tabs(k){
  $('shopMine').hidden=true;
  const row=$('shopTabs'),list=k==='turbo'?[['motors','Motors'],...(fits(car.kind,'blokets')?[['piedzina','Piedziņa']]:[]),['svars','Svars'],['piekare','Piekare'],['bremzes','Bremzes'],['stavoklis','Stāvoklis',null,life.mendCost(car.kind)]]:k==='krasotava'?[['krasa','Krāsa','paint-icon'],['buferi','Buferi','bumper-icon'],['diski','Diski','riepas-icon'],['neons','Neons','neon-icon'],...(car.kind.startsWith('vespa')?[]:[['uzlimes','Uzlīmes','sticker-icon']]),['remonts','Remonts','wrench-icon',life.rustCost(car.kind)||life.repairCost(car.kind)]]:k==='placis'?[['pirkt','Pirkt','car-icon'],['izmeginat','Izmēģināt','key-icon']]:[];
  if(!list.some(([id])=>id===tab))tab=list[0]?.[0]||'motors';
  row.hidden=!list.length;row.replaceChildren(...list.map(([id,name,icon,due])=>{
   const b=document.createElement('button');if(!icon&&k==='turbo')icon=partIcon(id==='stavoklis'?'remonts':id);if(icon)b.innerHTML='<svg viewBox="0 0 24 24"><use href="#'+icon+'"/></svg>';b.append(name);b.classList.toggle('due',!!due);b.dataset.tab=id;b.setAttribute('aria-pressed',String(id===tab));
   b.onclick=()=>{tab=id;if(k==='placis'){order=null;world.ahead(null);sale(lotAt(shop),pick(id==='pirkt'?talk.placis.hello:talk.placis.trial))}else counter(words);row.querySelector('[data-tab='+id+']').focus({preventScroll:true})};return b;
  }));
 }
 const ready=()=>shop&&Math.abs(car.speed)<.6&&!race&&!test&&!patrol.chasing;
 const delivery=tankerStop({traffic:()=>host.traffic?.(),car,life,fit,sound,notify});
 function enter(){
  if(race?.state==='home')return race.skip();
  if(lent)return handBack();
  if(boxes.moving)return boxes.skip();
  if(ring&&!shop){
   if(ring.shut)return notify('Atvērsies '+waits(ring.event),3200);
   if(Math.abs(car.speed)>=.6)return notify('Vispirms apstājies');
   show(ring.event);street=true;return;
  }
  if(!shop&&!ring&&free()&&delivery.enter())return;
  if(!shop&&!race&&!test&&host.rest.near())return host.rest.start();
  if(!shop||race||test)return;
  if(patrol.chasing)return notify('Ne tagad, policija pakaļ!');
  if(Math.abs(car.speed)>=.6)return notify('Vispirms apstājies');
  const k=type(shop),kind=car.kind,lot=lotAt(shop);
  if(k==='garazas')return boxes.enter();
  if(lot){
   if(!life.lotOpen(lot))return notify(pick(talk.placis.closed)+' Vispirms uzvari '+whoOpens(shop)+'.',3600);
   tab='pirkt';sale(lot,pick(talk.placis.hello));return panel('shop');
  }
  if(k==='dome'){
   if(!life.owns(kind))return notify('Numurus maina tikai tavam auto. Atbrauc ar savējo',3600);
   if(!life.registry)return notify('Dome strādā '+HOURS+'. Tagad ir '+clockText(),4200);
   counter(pick(talk.dome.hello));return panel('shop');
  }
  if(!own())return notify(player()+' iztiek bez darbnīcas un bez uzpildes. Atbrauc ar citu auto',3600);
  // He looks over his shoulder the first time, as long as they still have a race to drive.
  if(k==='gatis'&&!s.wins.gatis&&s.beaten<ladder.findIndex(x=>x.id==='gatis')&&host.act(['pirma-vizite'],enter))return;
  tab='motors';
  // What the shop talks about: its own part, or whatever it has for this car.
  const about=k==='turbo'?pick([['turbo','kompresors','izputejs'].find(p=>fits(kind,p)),['sprauslas','lielsprauslas'].find(p=>fits(kind,p)&&!covered(own(),p))||'lielsprauslas']):k;
  counter(pick(k==='gatis'?s.busy>0?gatis.still:gatis.hello:k==='krasotava'&&own()&&life.rustsBack(kind)?talk.krasotava.rotten:suits(own()[about]&&talk[about].have||talk[about].hello,specs[kind]?.engine)));panel('shop');
 }
 /** The cars for sale. Whoever buys one drives off in it. */
 function sale(lot,say){
  tabs('placis');$('shopBuy').hidden=true;
  // His own car as it is with its parts, but sound and with fuel, like those that stand here.
  const mine=specs[car.kind]&&(own()?tuned(specs[car.kind],life.fitted(car.kind)):specs[car.kind]),beside=$('shopMine');beside.hidden=!mine;
  if(mine)beside.replaceChildren(bit('b','Tavs auto: '+nameOf(car.kind)),carBars(mine));
  const box=$('offers');$('shopKind').textContent=jobs.placis[0];$('shopName').textContent=placeOf(lot).short;$('shopSay').textContent=say;box.replaceChildren();
  const trial=tab==='izmeginat';
  for(const c of lot.cars.filter(life.sells)){
   const have=life.owns(c.kind),room=life.full?Math.max(...life.cars.map(life.resale)):0;
   choice(box,{title:nameOf(c.kind)+(c.name?' · '+c.name:''),text:(have?'Tev tāds jau ir':c.tuned?fitted(c.tuned):garage.find(g=>g.id===c.kind).detail),side:have?'✓':euro(trial?TRIAL.price:c.price),disabled:have||(trial?s.money<TRIAL.price:s.money+room<c.price),act:()=>trial?bought(lot,c,null,null,borrow):life.full?trade(lot,c):bought(lot,c)});
   if(specs[c.kind])box.lastChild.append(carBars(tuned(specs[c.kind],{...stock(),...c.tuned}),mine));
  }
  facts('shopFacts',[['Tavā makā',euro(s.money)],trial?['Izmēģinājums','1 minūte · '+euro(TRIAL.price)]:['Garāžās',life.cars.length+' no '+s.boxes.length]]);
 }
 /**
  * The new car is made with its shaders while the panel is open, a little in every frame, and only then paid for:
  * made at the moment he gets in, it stopped the picture. `first` is what has to be done before, false calls it off. `then` is borrow() for a trial drive.
  */
 let order=null;
 function bought(lot,c,instead,first,then=pay){
  for(const b of $('offers').querySelectorAll('button'))b.disabled=true;
  $('shopSay').textContent='Brīdi, pabraucam '+nameOf(c.kind)+' priekšā…';
  const pending=order={kind:c.kind,made:false,act(){if(!first||first())then(lot,c,instead)}};
  if(!available(c.kind)){
   pending.loading=true;
   loadCar(c.kind).then(()=>{pending.loading=false},()=>{
    if(order!==pending)return;
    order=null;
    if(host.paused()==='shop')sale(lot,'Neizdevās ielādēt auto. Mēģini vēlreiz.');
   });
  }
 }
 /** Every frame, also behind an open panel. */
 function prepare(){
  // The car from the card takes the place of his own behind the cards as soon as it is built.
  if(scene?.won){if(unwrapped(scene.won)){const kind=scene.won;scene.won=null;host.choose(kind)}return}
  if(!order){
   if(!host.paused())return boxes.prepare();
   const won=host.paused()==='results'&&life.prize?.wins;
   // Nothing moves behind the results, so more than one piece fits into a frame.
   if(won&&won!==car.kind&&!life.waiting.includes(won)&&available(won,true)){const end=performance.now()+10;do world.finished(won);while(!world.ahead(won)&&performance.now()<end)}
   return;
  }
  if(host.paused()!=='shop'){order=null;return world.ahead(null)}
  if(order.loading)return;
  if(!order.made){order.made=true;return world.ahead(order.kind)}
  if(world.finished(order.kind)){const {act}=order;order=null;act()}
 }
 function pay(lot,c,instead){
  const paid=instead&&life.resale(instead);if(life.buyCar(lot,c,instead)!=='ok')return;
  host.choose(c.kind);sound.cash();notify('Nopirkts: '+nameOf(c.kind)+(instead?', pārdots: '+nameOf(instead)+' par '+euro(paid):'')+'. '+pick(talk.placis.sold),5200);
 }
 /** Out of the lot in one of its cars. His own waits where it stands, and the clock goes only while he drives. */
 function borrow(lot,c){
  if(host.room()){panel('');return notify('Istabā ar draugiem auto izmēģināt nevar. Vispirms izej no istabas',4200)}
  const back={kind:car.kind,x:car.x,z:car.z,dir:car.dir};if(life.lend(lot,c)!=='ok')return;
  host.quietGoal();lent={left:TRIAL.seconds,price:c.price,back,near:false};
  host.drive(c.kind);panel('');sound.cash();notify(nameOf(c.kind)+' ir tavs uz vienu minūti · −'+euro(TRIAL.price),4200);
 }
 /** The lent car goes back to the lot and he into his own, by himself or because the time is up. */
 function handBack(){
  if(!lent)return false;
  const {left,price,back}=lent,name=nameOf(car.kind),chased=patrol.chasing;
  if(chased)caught();else patrol.end();
  lent=null;life.giveBack();$('mission').hidden=$('trialEnd').hidden=true;
  host.place(back,'Atpakaļ uz placi…');host.drive(back.kind);
  if(!chased)notify((left>0?'Izmēģinājums beigts. ':'Minūte galā! ')+name+' maksā '+euro(price),4800);
  return true;
 }
 function paintTrial(){
  if(lent.left<=0)return handBack();
  hide($('mission'),false);hide($('trialEnd'),false);hide($('cargo'),true);$('missionIcon').setAttribute('href','#key-icon');
  write('missionName',player());write('missionInfo','Izmēģinājums');
  const n=Math.ceil(lent.left);write('missionTime',Math.floor(n/60)+':'+String(n%60).padStart(2,'0'));$('missionTime').classList.toggle('late',n<=10);
 }
 $('trialEnd').onclick=()=>{$('trialEnd').blur();handBack()};
 /** All garages are taken: he has one more built, or one of his cars goes in part payment. */
 function trade(lot,c){
  const box=$('offers');$('shopSay').textContent='Garāžās nav vietas, tev jau ir '+life.cars.length+' auto. Kuru atdosi, lai ņemtu '+nameOf(c.kind)+' par '+euro(c.price)+'?';box.replaceChildren();
  const room=life.waiting.length?null:life.roomPrice; // one that waits outside would move in first
  if(room!==null)choice(box,{title:'Pirkt '+(s.boxes.length+1)+'. vietu',text:'Paturi visus. Kopā ar auto '+euro(room+c.price),side:euro(room),disabled:s.money<room+c.price,act:()=>bought(lot,c,null,()=>life.addRoom()==='ok')});
  for(const kind of life.cars){
   const paid=life.resale(kind),rest=c.price-paid;
   choice(box,{title:'Pārdot '+nameOf(kind),text:(kind===car.kind?'Ar šo atbrauci. ':'')+(rest>0?'Vēl jāpiemaksā '+euro(rest):'Vēl dabūsi '+euro(-rest)),side:'+'+euro(paid),disabled:s.money<rest,act:()=>bought(lot,c,kind)});
  }
  choice(box,{title:'Nevienu',text:'Atpakaļ pie auto, ko te pārdod',act:()=>sale(lot,pick(talk.placis.hello))});
 }
 const rubber={sporta:'Sporta riepas',trases:'Trases riepas'};
 const fitted=t=>[[t.turbo,'turbīna'],[t.hibrids,'hibrīdturbīna'],[t.sprauslas,'sprauslas'],[t.lielsprauslas,'lielās sprauslas'],[t.ecu,'čips +'+t.ecu+' %'],[t.stage2,'Stage 2 +'+t.stage2+' %'],[t.pilnpiedzina||t.blokets,'pilnpiedziņa'+(t.blokets?' 50/50':'')],[shed(t),'−'+shed(t)+' kg'],[t.amortizatori||t.atsperes||t.stabilizatori,t.amortizatori?'sporta piekare':t.atsperes?'sporta atsperes':'stabilizatori'],[t.torque>1,'slepenā programma'],[t.load,'bagāžnieks pilns ar kartupeļiem'],[t.kluci,'sporta bremžu kluči'],[t.bremzuDiski,'lielie bremžu diski'],[t.balanss,'bremžu balanss'],[t.riepas,rubber[t.riepas]?.toLowerCase()],[t.radzes,'radžotās ziemas riepas']].filter(([on])=>on).map(([,name])=>name).join(', ');
 boxes=garageMode({life,host,sound,world,euro,nameOf,fitted});boxes.sync();
 /** Marks a shop on the map and shows the way. `told`: somebody says it already. */
 function lead(p,told=false){
  host.quietGoal();
  map.mark({x:p.x,z:p.z,address:p.name,p:Array.from({length:20},(_,i)=>[p.x+p.r*Math.sin(i*.31416),p.z-p.r*Math.cos(i*.31416)])});if(!told)notify('Zilganais punkts kartē: '+p.name,3600,p.short||p.name);
 }
 // In the paint shop everything he picks is on the car beside the panel at once and stays there from one tab to the next.
 // A single button at the bottom pays for all of it. Unpaid it comes off again when he leaves.
 let tried=false,plan=null;
 const bare=()=>{if(tried){tried=false;host.tryOn({})}},untried=()=>{if(leaving)unask();plan=null;decals.forget();bare()};
 const wears=()=>{const t=own();return {krasa:t.krasa,buferi:t.buferi,diski:t.diski,dizains:t.dizains,diskukrasa:t.diskukrasa,iznesums:t.iznesums,aizmugure:t.aizmugure,neons:t.neonkrasa,uzlimes:t.uzlimes}};
 const padSign=n=>{const k=document.createElement('kbd');k.className='onpad';k.dataset.pad=n;k.textContent=host.padName(n);return k};
 const decals=stickerShop({colours:life.colours,turn:way=>host.turn(way),screenWay:(ways,x,y)=>host.screenWay(ways,x,y),end:padSign});
 /** Puts the plan on the car, and writes under the list what it costs. */
 function wear(paid=true){
  const now=wears();
  if(Object.keys(now).some(k=>now[k]!==plan[k])){
   const paint=paintOf(plan.krasa);
   tried=true;host.tryOn({color:paint?.color,livery:paint?.livery,stickers:plan.uzlimes||undefined,kit:plan.buferi||undefined,rims:plan.diski,rimStyle:plan.dizains,rimColor:plan.diskukrasa,offset:plan.iznesums,rearOffset:plan.aizmugure,neon:neonOf(plan.neons)?.color});
  }else bare();
  if(paid)bill();
 }
 const paintName=id=>paintOf(id)?.name||'rūpnīcas krāsa',kitName=id=>kitOf(car.kind,id)?.name||'rūpnīcas',neonName=id=>neonOf(id)?.name||'izslēgts';
 const offsetName=n=>n?(n>0?'+':'−')+Math.abs(n)+' cm':'0 cm';
 const wheelName=o=>(styleOf(o.dizains)?.name||'Rūpnīcas')+(o.diski?' '+inches(o.diski):'')+(o.diskukrasa?' · '+finishOf(o.diskukrasa).name:'')+(o.iznesums!==o.aizmugure?' · priekšā '+offsetName(o.iznesums)+', aizmugurē '+offsetName(o.aizmugure):o.iznesums?' · '+offsetName(o.iznesums):'');
 const inches=n=>n?(n>0?'+':'−')+Math.abs(n)+(Math.abs(n)===1?' colla':' collas'):'rūpnīcas';
 /** What the plan changes: [tab, words, euros]. */
 function changes(){
  const t=own(),list=[];if(!plan||!t)return list;
  if(plan.krasa!==t.krasa)list.push(['krasa','Krāsa: '+paintName(plan.krasa),RESPRAY]);
  if(plan.buferi!==t.buferi)list.push(['buferi','Buferi: '+kitName(plan.buferi),life.kitPrice(car.kind,plan.buferi)]);
  const wheels=plan.diski!==t.diski||plan.dizains!==t.dizains;
  if(wheels||plan.diskukrasa!==t.diskukrasa||plan.iznesums!==t.iznesums||plan.aizmugure!==t.aizmugure)list.push(['diski','Diski: '+wheelName(plan),wheels&&(plan.diski||plan.dizains)?WHEELS:0]);
  if(plan.neons!==t.neonkrasa)list.push(['neons','Neons: '+neonName(plan.neons),t.neons?0:NEON]);
  if(plan.uzlimes!==t.uzlimes)list.push(['uzlimes','Uzlīmes: '+(unpack(plan.uzlimes).length||'nav'),stickerPrice(t.uzlimes,plan.uzlimes)]);
  return list;
 }
 const lines=list=>list.map(([,text,price])=>{const li=document.createElement('li'),b=document.createElement('b');li.textContent=text;b.textContent=euro(price);li.append(b);return li});
 function bill(){
  const list=changes(),sum=list.reduce((n,x)=>n+x[2],0),short=sum-s.money,line=$('shopBill');
  $('shopBuy').hidden=!list.length;
  line.replaceChildren(...lines(list));
  $('shopPay').textContent=short>0?'Trūkst '+euro(short):(list.length>1?'Uzlikt visu · ':'Uzlikt · ')+euro(sum);$('shopPay').disabled=short>0;
  for(const b of $('shopTabs').children)b.classList.toggle('changed',list.some(([id])=>id===b.dataset.tab));
 }
 $('shopUndo').onclick=()=>{untried();counter(words);$('shopTabs').querySelector('[aria-pressed=true]')?.focus({preventScroll:true})};
 /** He wants to leave the paint shop with something on the car that is not paid for. The panel asks first, `then` is where he was going. */
 let leaving=null;
 function ask(then){
  if(leaving){stay();return true}
  const list=host.paused()==='shop'&&shop?.id==='krasotava'?changes():[];if(!list.length)return false;
  const sum=list.reduce((n,x)=>n+x[2],0),short=sum-s.money,keep=$('shopKeep');
  leaving=then;$('shopAskBill').replaceChildren(...lines(list));
  keep.textContent=short>0?'Trūkst '+euro(short):'Saglabāt'+(sum?' · '+euro(sum):'');keep.disabled=short>0;
  $('shop').dataset.screen='ask';$('shopAsk').hidden=false;$('shop').scrollTop=0;host.framed();return true;
 }
 function unask(){leaving=null;$('shopAsk').hidden=true;delete $('shop').dataset.screen}
 /** Back to the counter, with everything still on the car. */
 function stay(){unask();host.framed()}
 $('shopStay').onclick=stay;
 $('shopDrop').onclick=()=>{const then=leaving;unask();untried();then?.()};
 $('shopKeep').onclick=()=>{const then=leaving,sum=changes().reduce((n,x)=>n+x[2],0);unask();$('shopPay').onclick();if(changes().length)return;then?.();notify('Izmaiņas saglabātas'+(sum?' · −'+euro(sum):''),3200)};
 $('shopPay').onclick=()=>{
  const list=changes(),done=new Set(list.map(([id])=>id)),kind=car.kind,{krasa,buferi,diski,dizains,diskukrasa,iznesums,aizmugure,neons:light,uzlimes}=plan||{};
  if(!list.length||list.reduce((n,x)=>n+x[2],0)>s.money)return;
  if(done.has('krasa'))life.respray(kind,krasa);if(done.has('buferi'))life.dress(kind,buferi);
  if(done.has('diski'))life.rims(kind,diski,dizains,diskukrasa,iznesums,aizmugure);if(done.has('neons'))life.light(kind,light);if(done.has('uzlimes'))life.stick(kind,uzlimes);
  // The car already looks like this, only the others in the room and the shop have to hear of it.
  const say=talk.krasotava,lines=done.has('buferi')?buferi?say.kit:say.plain:done.has('krasa')?say.sold:done.has('uzlimes')?uzlimes?say.stickers:say.peeled:done.has('diski')&&(dizains||diskukrasa||iznesums||aizmugure)?['Diski gatavi!']:done.has('diski')?say[diski>0?'bigger':diski<0?'smaller':'usual']:light?say.neon:['Neons izslēgts'];
  plan=null;tried=false;if(done.has('diski'))fit();
  if(done.has('krasa'))sound.spray();else sound.wrench();
  if(done.size===1&&done.has('neons'))host.lit();else host.repainted();
  counter(pick(lines));$('shopTabs').querySelector('[aria-pressed=true]')?.focus({preventScroll:true});
 };
 /** A row of things to pick from: `list` of {id,name,...}, `fill` dresses each button. */
 function picks(box,style,list,key,fill,after=()=>{}){
  const row=document.createElement('div');row.className=style;
  for(const o of list){
   const b=document.createElement('button');b.setAttribute('aria-label',o.label);b.title=o.label;b.setAttribute('aria-pressed',String(o.id===plan[key]));fill(b,o);
   b.onclick=()=>{plan[key]=o.id;for(const x of row.children)x.setAttribute('aria-pressed',String(x===b));wear();after()};row.append(b);
  }
  box.append(row);return row;
 }
 const note=box=>{const p=document.createElement('p');p.className='note';box.append(p);return p};
 /** The paint shop: colour, bumpers, wheels and neon to be tried on for nothing, and the rust. */
 function rustShop(box,rows){
   const kind=car.kind,t=own();
   const cost=life.rustCost(kind),back=life.rustsBack(kind);
   rows.push(['Rūsa',(t.rusa>0&&t.rusa<1?'<1':Math.round(t.rusa))+' %']);
   choice(box,{icon:partIcon('remonts'),title:'Salabot virsbūvi no rūsas',text:back?(cost?'Izgriezt, iemetināt, nošpaktelēt. Bet godīgi: pēc vienas dienas ('+DAY/60+' min braukšanas) šis auto atkal būs sarūsējis':'Rūsas nav, bet pēc dienas tā būs atpakaļ'):cost?'Izgriezt, iemetināt, nošpaktelēt. Rūsa pazūd un vairs neatgriežas, ātrums nemainās':t.bezrusas?'Rūsas nav un vairs nebūs':'Rūsas vēl nav. Ziemā sāls to atradīs',side:cost?euro(cost):'✓',disabled:!cost||s.money<cost,
    act(){if(life.derust(kind)==='ok'){tried=false;world.rust(0);sound.spray();host.repainted();counter(pick(talk.krasotava[back?'again':'rust']))}}});
 }
 function bodyShop(box,rows,repair){
  const t=own(),kind=car.kind;plan??=wears();
  if(tab==='krasa'){
   rows.push(['Krāsa tagad',paintName(t.krasa)]);
   const say=()=>{text.textContent=plan.krasa===t.krasa?'Izvēlies gatavu krāsu vai sajauc savu, un auto to uzreiz pielaiko. Pārkrāsot maksā '+euro(RESPRAY)+'.':paintName(plan.krasa)[0].toUpperCase()+paintName(plan.krasa).slice(1)+(t.rusa>=1?'. Rūsa paliek, to labo cilnē “Remonts”.':'.')};
   const inHand=()=>{const p=paintOf(plan.krasa);return p?.livery?null:p?.color};
   const swatchRow=into=>picks(into,'swatches',[{id:null,label:'Rūpnīcas krāsa'},...colourRow(life.colours.list,paints).map(p=>({id:mixedId(p.color),...p,label:p.name}))],'krasa',(b,o)=>{if(o.color)b.style.background=o.color;else b.textContent='Rūpn.'},()=>{say();wheel.set(inHand());keep.set(inHand())});
   let swatches=swatchRow(box);
   const keep=colourKeeper(life.colours,()=>{const next=swatchRow(document.createElement('div'));swatches.replaceWith(next);swatches=next});
   // While the finger is still on the wheel the bill waits: it would push the wheel away from under it.
   const wheel=colourWheel((color,done)=>{
    plan.krasa=mixedId(color);keep.set(color);for(const b of swatches.children)b.setAttribute('aria-pressed','false');
    say();if(done||host.sprays)wear(done);
   });
   wheel.set(inHand());keep.set(inHand());swatches.before(wheel.element,keep.element);
   const text=note(box);say();
  }else if(tab==='buferi'){
   const list=kitsOf(kind);rows.push(['Buferi tagad',kitName(t.buferi)]);
   if(!list.length){note(box).textContent=kind==='g63'?'Šim jau ir pilns Brabus komplekts. Vairāk tur nav kur skrūvēt.':'Šim auto citu buferu nav.';return}
   const ways=document.createElement('div');ways.className='ways';
   ['Priekša','Sāns','Aizmugure'].forEach((name,i)=>{const b=document.createElement('button');b.textContent=name;b.onclick=()=>host.turn(i);ways.append(b)});box.append(ways);
   picks(box,'kits',[{id:null,name:'Rūpnīcas',text:'Kā auto nāca no rūpnīcas'},...list].map(o=>({...o,label:'Buferi: '+o.name})),'buferi',(b,o)=>{
    const price=life.kitPrice(kind,o.id);
    for(const [tag,value] of [['b',o.name],['span',o.text],['em',o.id===t.buferi?'Uzlikts':price?euro(price):o.id?'Tavs, 0 €':'0 €']]){const x=document.createElement(tag);x.textContent=value;b.append(x)}
   });
   note(box).textContent='Maina tikai izskatu. Reiz nopirktu komplektu pēc tam uzliek par velti.';
  }else if(tab==='diski'){
   const rubber=n=>n?'gumija par '+Math.round(Math.abs(n)*12.7)+' mm '+(n>0?'plānāka':'biezāka'):'gumija kā no rūpnīcas';rows.push(['Diski tagad',wheelName(t)]);
   const say=()=>{text.textContent=wheelName(plan)+' · '+rubber(plan.diski)+'. Krāsa un iznesums bez maksas. Komplekts '+euro(WHEELS)+'.'};
   const tabs=document.createElement('div');tabs.className='rimTabs';
   const row=document.createElement('div'),end=padSign;
   row.className='padRow';row.append(end('lt'),tabs,end('rt'));box.append(row);
   const options=[{id:null,name:'Rūpnīcas'},...styles].map(s=>({...s,label:'Dizains: '+s.name}));
   const designs=picks(box,'rimStyles',options,'dizains',(b,o)=>{b.innerHTML=rimIcon(o);b.append(o.name)},()=>say());
   const tint=()=>{
    const color=finishOf(plan.diskukrasa)?.color;
    [...designs.children].forEach((b,i)=>b.firstChild.style.fill=color||options[i].color||'#bbb');
   };
   const colors=picks(box,'rimColors',[{id:null,name:'Oriģinālā'},...finishes].map(f=>({...f,label:'Disku krāsa: '+f.name})),'diskukrasa',(b,o)=>{
    if(o.color)b.style.setProperty('--tone',o.color);else b.textContent='↺';
   },()=>{tint();say()});
   tint();
   const sizes=picks(box,'swatches sizes',Array.from({length:2*INCHES+1},(_,i)=>({id:i-INCHES,label:'Diski: '+inches(i-INCHES)})),'diski',(b,o)=>{b.textContent=o.id?(o.id>0?'+':'−')+Math.abs(o.id)+'″':'0″'},()=>say());
   const depth=document.createElement('div');
   for(const [key,title] of [['iznesums','Priekšējā ass'],['aizmugure','Aizmugurējā ass']]){
    const label=document.createElement('label'),value=document.createElement('b'),slider=document.createElement('input');
    label.className='height';slider.setAttribute('aria-label',title+' · iznesums');
    Object.assign(slider,{type:'range',min:-OFFSET,max:OFFSET,step:1,value:plan[key]});
    const tell=()=>{value.textContent=title+'  ·  '+offsetName(plan[key]);slider.setAttribute('aria-valuetext',offsetName(plan[key]))};
    slider.oninput=()=>{plan[key]=Number(slider.value);tell();wear();say()};
    label.append(value,slider);depth.append(label);tell();
   }
   const hint=note(depth),out=document.createElement('span');
   out.style.float='right';out.textContent='Uz āru →';hint.append(out,'← Dziļāk arkā');
   box.append(depth);
   const panes=[designs,colors,sizes,depth];
   ['Dizains','Krāsa','Izmērs','Iznesums'].forEach((label,i)=>{
    const b=document.createElement('button');b.textContent=label;b.setAttribute('aria-label','Diski: '+label);
    b.onclick=()=>panes.forEach((pane,j)=>{pane.hidden=i!==j;tabs.children[j].setAttribute('aria-pressed',String(i===j))});
    tabs.append(b);
   });
   tabs.firstChild.click();
   const text=note(box);say();
  }else if(tab==='uzlimes'){
   decals.show(box,plan.uzlimes,(word,done)=>{plan.uzlimes=word;wear(done)});
  }else if(tab==='neons'){
   rows.push(['Neons tagad',t.neons?neonName(t.neonkrasa):'nav']);
   picks(box,'swatches big',[{id:null,label:'Neons izslēgts'},...neons.map(n=>({...n,label:'Neons: '+n.name}))],'neons',(b,o)=>{if(o.id){b.style.background=o.color;b.style.boxShadow='0 0 12px '+o.color}else b.textContent=t.neons?'Izsl.':'Bez'});
   note(box).textContent=t.neons?'Lampas jau ir tavas, krāsu maini par velti.':'Gaisma zem auto, naktī redzama pa gabalu. Lampas maksā '+euro(NEON)+' vienreiz, krāsu pēc tam maini par velti.';
  }else{
   rustShop(box,rows);
   repair();
  }
 }
 /** The tyre workshop: three sets to buy. The summer ones can be changed for one another later, free of charge. */
 function tyreShop(box,rows){
  const t=own(),kind=car.kind,on=set=>{const [road,gravel]=tyres[set].dry;return 'Vasarai. Saķere uz asfalta '+percent(road-1)+(gravel>1?', uz grants '+percent(gravel-1):', uz grants kā rūpnīcas riepām')};
  // A set bought for the other season goes on the shelf.
  const done=(lines,snow=false)=>{
   fit();
   if(snow!==winter){sound.wrench();return counter(snow?'Radzes plauktā. Uzlikšu, kad uzsnigs.':'Vasaras komplektu noliku plauktā. Ziemenes atstāju virsū.')}
   counter(pick(lines));host.shopFilm('asas-riepas');
  };
  const summer=(set,title,text)=>{
   const has=!set||t[set],worn=t.riepas===set,price=set?life.cost(kind,tyres[set]):0;
   choice(box,{icon:partIcon('riepas'),title,text:worn?'Uzliktas. '+text:has?'Stāv plauktā, uzlikt neko nemaksā. '+text:text,side:worn?'✓':has?euro(0):priced(tyres[set]),disabled:worn||!has&&s.money<price,act(){
    if(has?life.wearTyres(kind,set):life.buyTyres(kind,set)==='ok')done(has?talk.riepas.off:talk.riepas.sold)}});
  };
  summer('sporta',rubber.sporta,on('sporta')+'. Bremzē īsāk, līkumos turas labāk');
  summer('trases',rubber.trases+' (semi-slick)',on('trases')+'. Gandrīz bez protektora');
  const {snow}=tyres.radzes,price=life.cost(kind,tyres.radzes);
  choice(box,{icon:partIcon('riepas'),title:'Radžotās ziemas riepas',text:(t.radzes?'Ir. Ziemā uzliekas pašas':'Ziemai, tad uzliekas pašas')+'. Saķere sniegā '+percent(snow[0]-1)+', uz ledus '+percent(snow[3]-1)+', Gramzdas trasē '+percent(snow[PACKED_ICE]-1),side:t.radzes?'✓':euro(price),disabled:t.radzes||s.money<price,
   act(){if(life.buyTyres(kind,'radzes')==='ok')done(talk.riepas.snow,true)}});
  if(t.sporta||t.trases)summer(null,'Rūpnīcas riepas','Tās, ar kurām auto atnāca. Vieglāk slīd driftā');
  rows.push(['Tagad uzliktas',winter?t.radzes?'radžotās ziemas':'parastās ziemas':t.riepas?rubber[t.riepas].toLowerCase():'rūpnīcas riepas']);
  const hold=(winter?t.radzes&&snow[0]:tyres[t.riepas]?.dry[0])||1;rows.push([winter?'Saķere sniegā':'Saķere uz asfalta',hold>1?percent(hold-1):'kā no rūpnīcas']);
 }
 /** Centimetres of a level of the coilovers on this car, in words. */
 const height=level=>{const cm=Math.round(world.rideOf(level)*100);return cm?(cm>0?'+':'−')+Math.abs(cm)+' cm':'kā no rūpnīcas'};
 // Only completed work gets a scene, one for all of it, when the player leaves the counter.
 function serviced(reply){
  counter(reply);
  if(shop.id==='turbo')host.shopFarewell('hg');else sound.wrench();
 }
 /** Coilovers, in the turbo workshop: bought once for a car, then set with a slider there and nowhere else. */
 function coilShop(box,rows){
  const t=own();
  const price=life.cost(car.kind,coilovers);
  if(!t.gaiss)return choice(box,{icon:partIcon('amortizatori'),title:'Regulējamās koilas',text:'Auto augstumu pēc tam maini šeit, no pašas zemes līdz bezceļam. Braukšana nemainās',side:euro(price),disabled:s.money<price,act(){if(life.fitAir(car.kind)==='ok'){serviced(pick(talk.koilas.sold))}}});
  const row=document.createElement('label'),name=document.createElement('b'),slider=document.createElement('input');row.className='height';
  Object.assign(slider,{type:'range',min:-HEIGHTS,max:HEIGHTS,step:1,value:t.augstums});slider.setAttribute('aria-label','Auto augstums');
  const tell=()=>{name.textContent='Auto augstums: '+height(t.augstums)};
  slider.oninput=()=>{life.raise(car.kind,Number(slider.value));tell();host.raised()};
  row.append(name,slider);tell();box.append(row);
  }
 /** The anti-roll bars, once they are fitted: which end slides first, set with a slider here for nothing. */
 function barShop(box){
  const t=own();if(!t?.stabilizatori)return;
  const row=document.createElement('label'),name=document.createElement('b'),slider=document.createElement('input'),note=document.createElement('span');row.className='height';
  Object.assign(slider,{type:'range',min:-BARS,max:BARS,step:1,value:t.sanslide});slider.setAttribute('aria-label','Stabilizatori, pa kreisi vairāk slīd aizmugure, pa labi priekša');
  const tell=()=>{
   const n=bars(t);name.textContent='Stabilizatori: '+(n?(n>0?'vairāk slīd priekša, ':'vairāk slīd aizmugure, ')+Math.abs(n)+' no '+BARS:'vidū');slider.setAttribute('aria-valuetext',name.textContent);
   note.textContent=n?n>0?'Auto līkumā ir mierīgāks, bet griežas mazāk':'Auto labprātāk griežas līkumā, bet aizmugure izslīd vieglāk':'Priekša un aizmugure slīd kā no rūpnīcas';
  };
  slider.oninput=()=>{life.bars(car.kind,Number(slider.value));tell();fit()};
  row.append(name,slider,note);tell();box.append(row);
 }
 /** The brake balance: bought once for this car, then moved with a slider here for nothing. */
 function balanceShop(box,rows,offer){
  const t=own(),share=()=>Math.round(specs[car.kind].brakes.front*100)+balance(t);
  if(!t?.balanss)return offer('balanss',{title:'Regulējams bremžu balanss',text:'Pats izvēlies, cik stipri bremzē priekša un cik aizmugure. Pēc tam maini šeit bez maksas',have:''});
  const row=document.createElement('label'),name=document.createElement('b'),slider=document.createElement('input'),note=document.createElement('span');row.className='height';
  Object.assign(slider,{type:'range',min:-BALANCE,max:BALANCE,step:1,value:t.balansa});slider.setAttribute('aria-label','Bremžu balanss, pa labi vairāk uz priekšu');
  const tell=()=>{
   const n=balance(t);name.textContent='Balanss: priekšā '+share()+' %, aizmugurē '+(100-share())+' %';slider.setAttribute('aria-valuetext',name.textContent);
   note.textContent=n?n>0?'Vairāk uz priekšu: bremzējot līkumā auto ir stabilāks, bet griežas mazāk':'Vairāk uz aizmuguri: bremzējot auto labprātāk griežas līkumā, bet pakaļa slīd vieglāk':'Kā no rūpnīcas: taisnē apstājas visātrāk';
  };
  slider.oninput=()=>{life.balance(car.kind,Number(slider.value));tell();fit()};
  row.append(name,slider,note);tell();box.append(row);
 }
 /** The fault codes a program depends on, in one line. */
 const faults=t=>['motors','dzese','ella'].filter(id=>health(t.stavoklis,id)<systems[id].warn).map(id=>systems[id].code).join(', ')||'nav';
 const tells={motors:'Svarīgākais čipošanai. Slims motors velk vājāk',dzese:'Ja tek, motors ar čipu pārkarst',ella:'Bez eļļas spiediena motors dilst pats',bremzes:'Bremzēšanas spēks',piekare:'Līka svira velk stūri uz sāniem',riepas:'Tukša riepa tur sliktāk un velk uz savu pusi'};
 /** Svilpe's computer: every system with its state, repaired one by one or all at once. */
 function garageCheck(box,rows){
  const t=own();if(!t)return;
  const now=t.stavoklis,all=life.mendCost(car.kind),left=Math.round(strength({...now,temp:HEAT.calm})*100);
  rows.push(['Motora jauda',left+' %'],['Kļūdu kodi',Object.keys(systems).filter(id=>health(now,id)<systems[id].warn).map(id=>systems[id].code).join(', ')||'nav']);
  const fix=id=>{const done=life.mend(car.kind,id);if(done==='ok'||done==='part'){fit();serviced(done==='ok'?'Gatavs. Lampiņa nodzisusi.':'Paņēmu pusi no tavas naudas un izdarīju, cik par to sanāk. Pārējo, kad nopelnīsi.')}};
  const price=id=>{const cost=life.mendCost(car.kind,id),asks=life.mendPrice(car.kind,id);return cost?euro(asks):'✓'},part=cost=>cost>s.money?'. Daļēji, pilnībā '+euro(cost):'',broke=s.money<2;
  choice(box,{icon:partIcon('remonts'),title:'Salabot visu',text:all?'Motors, šķidrumi, bremzes, piekare un riepas'+part(all):'Viss ir kārtībā',side:price(),disabled:!all||broke,act:()=>fix()});
  for(const id of Object.keys(systems)){
   const cost=life.mendCost(car.kind,id),now100=Math.round(health(now,id));
   choice(box,{icon:partIcon(id),title:systems[id].name+' · '+(id==='riepas'?(now100/100*BAR).toFixed(1).replace('.',',')+' bar':now100+' %'),text:tells[id]+part(cost),side:price(id),disabled:!cost||broke,act:()=>fix(id)});
   const row=box.lastChild;row.classList.add('system');row.classList.toggle('warn',now100<systems[id].warn);row.classList.toggle('bad',now100<systems[id].bad);row.style.setProperty('--state',now100+'%');
  }
 }
 // The lamps in the speedometer. They come on without a word, only with a chime. The page is touched only when one of them changes.
 let poured='',glow='';const warned=warner(),bulbs=[...document.querySelectorAll('[data-lamp]')];
 function paintLamps(){
  if(host.paused())return;
  const t=own(),list=t?lamps(t.stavoklis):[];
  if(t&&isLow())list.push({id:'degviela',bad:t.fuel<=0,text:t.fuel>0?'Maz degvielas':'Bāka tukša'});
  if(warned(car.kind,list,performance.now()))sound.chime();
  const now=car.kind+list.map(l=>l.id+l.bad).join();if(now===glow)return;
  glow=now;
  for(const b of bulbs){const l=list.find(l=>l.id===b.dataset.lamp);b.setAttribute('class',l?l.bad?'bad':'warn':'')}
  $('lamps').setAttribute('aria-label',list.map(l=>l.text).join('. '));
 }
 const LESSON='Pirmais bojājums! Salabo to pie Svilpes darbnīcā “'+HG+'”, Dambja ielā 4, cilnē “Stāvoklis”. Vietu atradīsi kartē';let seen=0,again=0;
 /** The first fault ever: once, how it is repaired. At once when he is `free`, after a race or an errand otherwise. Another
  *  notice can take its place, so it counts as told when it has stood there for three seconds, and is tried again until then. */
 function firstFault(dt,free){
  const toast=$('toast'),shows=toast.classList.contains('visible');again-=dt;
  if(shows&&toast.textContent===LESSON){if((seen+=dt)>3){s.remonts=true;life.store()}return}
  seen=0;
  if(free&&!shows&&again<=0&&own()&&lamps(own().stavoklis).length){again=10;notify(LESSON,9000)}
 }
 const HOURS='no '+PLATE.open+'.00 līdz '+PLATE.close+'.00',clockText=()=>String(Math.floor(s.hour)).padStart(2,'0')+':'+String(Math.floor(s.hour%1*6)*10).padStart(2,'0');
 /** At the council he writes on the plate itself what he wants on it. */
 function plateShop(box,rows){
  const kind=car.kind,now=life.look(kind).plate;
  rows.push(['Tagadējais numurs',now],['Darba laiks',HOURS]);
  const form=document.createElement('form');form.className='plateForm';
  form.innerHTML='<label><i>LV</i><input maxlength="'+LONGEST+'" autocomplete="off" autocapitalize="characters" spellcheck="false" enterkeyhint="done" aria-label="Tava numurzīme"></label><p class="note" aria-live="polite"></p><button type="button" class="gold"></button>';
  const input=form.querySelector('input'),text=form.querySelector('p'),buy=form.querySelector('button');input.placeholder=now;
  const why={have:'Šāds numurs šim auto jau ir.',taken:'Šāds numurs jau ir citam tavam auto.',shut:'Dome šodien jau slēgta.',money:'Trūkst '+euro(PLATE.price-s.money)+'.'};
  const say=()=>{
   // Wide letters get smaller, so that the whole plate is seen while he writes.
   input.style.fontSize='';const room=input.clientWidth-16,wide=input.scrollWidth-16;
   if(room>0&&wide>room)input.style.fontSize=Math.floor(parseFloat(getComputedStyle(input).fontSize)*room/wide)+'px';
   const bar=life.plateBar(kind,input.value),typed=written(input.value);
   text.textContent=typed.length>1&&!plateOf(typed)?(/[ĀČĒĢĪĶĻŅŠŪŽ]/.test(typed)?'Burtus ar garumzīmēm un mīkstinājumiem nevar izmantot.':'Der tikai burti no A līdz Z, cipari un pa vienai domuzīmei vai atstarpei starp tiem.'):why[bar]||'2 līdz '+LONGEST+' burti bez garumzīmēm vai cipari. Numuru redzēs visi. Pārdodot auto, tas pazūd.';
   buy.textContent=bar==='money'?'Trūkst '+euro(PLATE.price-s.money):'Reģistrēt · '+euro(PLATE.price);buy.disabled=!!bar;
  };
  input.oninput=say;form.onsubmit=e=>{e.preventDefault();if(buy.disabled)input.blur();else buy.focus()}; // Enter alone does not spend so much
  buy.onclick=()=>{
   if(life.register(kind,input.value)!=='ok'){sound.refuse();return say()}
   sound.cash();host.repainted();notify('Jaunais numurs: '+life.look(kind).plate,4200);counter(pick(talk.dome.sold));
  };
  box.append(form);say();
 }
 /** Fills in the counter of the shop where the car stands. */
 function counter(say){
  const k=type(shop),t=own(),box=$('offers'),cost=life.repairCost(car.kind);words=say;if(leaving)unask();if(k!=='krasotava')untried();host.wheels(k==='krasotava'&&(tab==='diski'||tab==='uzlimes'));
  $('shopKind').textContent=k==='turbo'?'Dambja iela 4 · Mehāniķis Svilpe':jobs[k][0];
  $('shopName').textContent=k==='turbo'?shop.short:k==='dome'?'Priekules dome':shop.name;$('shopSay').textContent=say;box.replaceChildren();tabs(k);$('shopBuy').hidden=true;
  const rows=[['Tavā makā',euro(s.money)]];
  const repair=()=>choice(box,{icon:partIcon('remonts'),title:'Apkope un sadauzītā labošana',text:cost?'Virsbūve '+Math.round(t.shape)+' %. Jauda no tā nemainās, bet Gatim patīk vesels auto':'Virsbūve ir kārtībā',side:cost?euro(cost):'✓',disabled:!cost||s.money<cost,
   act:()=>{if(life.repair(car.kind)==='ok'){world.straighten();serviced('Gatavs. Nākamreiz skaties, kur brauc.')}}});
  // Only what goes on the car that stands here. Bought parts stay on the list with a tick.
  const offer=(id,{title,text,have})=>fits(car.kind,id)&&choice(box,{icon:partIcon(id),title,text:t[id]?have:covered(t,id)?'Nevajag, lielākā detaļa jau ir vietā':text,side:t[id]?'✓':covered(t,id)?'':priced(parts[id]),disabled:covered(t,id)||wants(car.kind,id)&&!t[wants(car.kind,id)]||s.money<life.cost(car.kind,parts[id]),
   act(){if(life.buy(car.kind,id)==='ok'){fit();serviced(pick(suits(talk[id].sold,specs[car.kind]?.engine)))}}});
  if(k==='turbo'&&tab==='svars'){
   const less=shed(t),now=life.spec(car.kind),kg=now.mass.kg;
   rows.push(['Auto svars',kilos(kg)+(less?' (−'+less+' kg)':'')],['Jauda uz tonnu',Math.round(peak(now).ps/kg*1000)+' ZS'],['Saķere uz asfalta, māla un grants',less?percent(nimble(kg+less,t)-1):'kā no rūpnīcas']);
   for(const [id,title,what,done] of [['salons','Tukšs salons','Aizmugures sēdekļi, paklāji un skaņas izolācija ārā','Izmests'],['kausi','Kausa sēdekļi','Divi viegli sporta sēdekļi rūpnīcas vietā','Ieskrūvēti'],
    ['stikli','Plastmasas stikli','Sānu un aizmugures stikli no polikarbonāta','Ielikti'],['karbons','Karbona pārsegs un bagāžnieka vāks','Skārda vietā karbons','Uzlikts']])
    offer(id,{title,text:'−'+parts[id].kg+' kg. '+what,have:done+', −'+parts[id].kg+' kg'});
  }else if(k==='turbo'&&tab==='bremzes'){
   rows.push(['Bremzēšanas spēks',braking(t)?'+'+braking(t)+' %':'kā no rūpnīcas']);
   for(const [id,title] of [['kluci','Sporta bremžu kluči'],['bremzuDiski','Lielie bremžu diski']]){
    const bonus='+'+parts[id].braking+' % bremzēšanas spēka';
    offer(id,{title,text:bonus+'. Abus uzlabojumus var apvienot',have:'Uzlikti, '+bonus});
   }
   balanceShop(box,rows,offer);
  }else if(k==='turbo'&&tab==='piekare'){
   const now=ride(t),minus=n=>'−'+Math.round((1-n)*100)+' %';
   rows.push(['Sasvere līkumā',now.roll<1?minus(now.roll):'kā no rūpnīcas'],['Saķere uz asfalta no piekares',now.grip>1?percent(now.grip-1):'kā no rūpnīcas'],['Uz māla un grants',now.loose>1?percent(now.loose-1):'kā no rūpnīcas']);
   const does=id=>{const n=parts[id].ride;return 'Saķere uz asfalta '+percent(n.grip-1)+', uz māla un grants '+percent(n.loose-1)};
   offer('atsperes',{title:'Sporta atsperes',text:does('atsperes')+'. Zemāks smaguma centrs',have:t.amortizatori?'Noņemtas, vietā stāv sporta piekare':'Uzliktas'});
   offer('amortizatori',{title:'Sporta piekare',text:does('amortizatori')+'. Zemākais smaguma centrs, auto klausa ātrāk',have:'Uzlikta'});
   offer('stabilizatori',{title:'Resnāki stabilizatori',text:does('stabilizatori')+'. Pats izvēlies, vai līkumā vairāk slīd priekša vai aizmugure',have:'Uzlikti'});
   barShop(box);
   if(own())coilShop(box,rows);
  }else if(k==='turbo'&&tab==='piedzina'){
   offer('pilnpiedzina',{title:'4Motion pilnpiedziņa',text:'Velk visi četri riteņi, labāks starts sniegā un uz grants. Jauda nemainās, auto kļūst '+specs[car.kind]?.haldex?.kg+' kg smagāks',have:'Uzlikta. Aizmugure pieslēdzas pati, kad vajag'});
   offer('blokets',{title:'Haldex vienmēr ieslēgts',text:(t.pilnpiedzina||!wants(car.kind,'blokets')?'':'Vispirms vajag 4Motion. ')+'Aizmugure velk visu laiku: 50 % priekšā, 50 % aizmugurē. Jauda nemainās',have:'Uzlikts. Vienmēr velk 50/50'});
  }else if(k==='turbo'&&tab==='stavoklis'){
   garageCheck(box,rows);if(t)rustShop(box,rows);
  }else if(k==='turbo'){
   if(own())rows.push(['Papildu jauda kopā',percent(gain(t,specs[car.kind]))]);
   const power=id=>percent(parts[id].gain)+' jaudas · tikai šim auto ('+player()+')';
   // The bigger part takes the place of the smaller one: what it adds is counted from the factory one.
   const big=(id,small)=>percent(parts[id].gain)+' jaudas'+(fits(car.kind,small)?' (parasto '+percent(parts[small].gain)+' vietā)':'')+(missing(car.kind,t).join()===id?'. Atver Stage 2 pie Gata':'. Viena no divām detaļām Stage 2');
   offer('turbo',{title:car.kind==='civic'?'Turbo komplekts':'Uzlabota turbīna',text:car.kind==='civic'?percent(turboGain(specs.civic,{turbo:true}))+' jaudas':power('turbo'),have:t.hibrids?'Noņemta, vietā stāv hibrīds':'Jau uzstādīta šim auto'});
   offer('hibrids',{title:'Lielā hibrīdturbīna',text:car.kind==='civic'?percent(turboGain(specs.civic,{hibrids:true}))+' jaudas rūpnīcas motoram. Ar Stage 2 un visiem uzlabojumiem līdz 600 ZS':big('hibrids','turbo')+'. Iegriežas vēlāk, velk stiprāk',have:'Uzlikta. Iegriežas vēlāk, velk stiprāk'});
   offer('kompresors',{title:car.kind==='cls500'?'Rūpnīcas kompresors':'Kompresors',text:percent(parts.kompresors.gain)+' jaudas. Velk uzreiz un gaudo līdzi apgriezieniem un gāzei',have:'Uzlikts. Gaudo līdzi apgriezieniem un gāzei'});
   offer('sprauslas',{title:'Uzlabotas sprauslas',text:power('sprauslas'),have:t.lielsprauslas?'Noņemtas, vietā stāv lielās':'Jau uzstādītas šim auto'});
   offer('lielsprauslas',{title:'Lielās High-Flow sprauslas',text:big('lielsprauslas','sprauslas'),have:'Uzliktas. Lej vairāk, nekā prasīts'});
   const C=specs[car.kind].sadale;if(C)offer('sadale',C.gain?{title:'Lielāka sadalene',text:percent(C.gain)+' jaudas un ierobežotājs '+C.cut+' apgr./min. Tukšgaitā motors “čopo”. Viena no divām detaļām Stage 2',have:'Uzlikta · '+C.cut+' apgr./min'}:{title:'Sporta sadalene',text:'Nevienmērīga V8 tukšgaita un '+C.cut+' apgr./min ierobežotājs',have:'Uzlikta · '+C.cut+' apgr./min'});
   offer('konuss',{title:'Konusa gaisa filtrs',text:'+'+parts.konuss.ps+' ZS. '+(specs[car.kind].sound.konuss?'Kastes vairs nav: gāzē dzirdi, kā motors rauj gaisu':'Dīzelim skaņa nemainās'),have:'Uzlikts, +'+parts.konuss.ps+' ZS'});
   if(own())repair();
   const {ps}=parts.izputejs,price=life.cost(car.kind,parts.izputejs);
   if(fits(car.kind,'izputejs'))choice(box,{icon:partIcon('izputejs'),title:'Taisnais izpūtējs',text:!t.izputejs?'+'+ps+' ZS. Bez klusinātāja: skaļāks, zemāks un niknāks':piped(t)?'Uzlikts, +'+ps+' ZS. Var atlikt kluso, tas neko nemaksā':'Noņemts, stāv plauktā. Uzlikt neko nemaksā, +'+ps+' ZS',
    side:!t.izputejs?priced(parts.izputejs):piped(t)?'✓':'0 €',disabled:!t.izputejs&&s.money<price,act(){
     if(!t.izputejs){if(life.buy(car.kind,'izputejs')!=='ok')return}else life.swapPipe(car.kind);
     fit();serviced(pick(talk.izputejs[piped(t)?'sold':'off']));
    }});
  }else if(k==='dome')plateShop(box,rows);
  else if(k==='krasotava'){
   bodyShop(box,rows,repair);wear();
  }else if(k==='riepas'){
   tyreShop(box,rows);
  }else if(k==='gatis'){
   rows.push(['Programma',program(t)?(t.stage2?'Stage 2 · +':'+')+program(t)+' %':'rūpnīcas'],['Virsbūve',Math.round(t.shape)+' %'],['Motora kļūdas',faults(t)],['Gatis',gatis.moods[Math.min(2,Math.floor(s.mood*3))].replace('Garīgais: ','')]);
   const can=remapRange(t.stavoklis),span=r=>r.high>r.low?'+'+r.low+' līdz +'+r.high+' %':'+'+r.low+' %';
   // What the program does at the red line: asked once, then a single row to change it.
   const petrol=specs[car.kind].engine.fuel==='petrol',now=characterOf(specs[car.kind],t),open=life.undecided(car.kind);
   const does={liesmas:['Liesmas','Atlaid gāzi, un izpūtējs šauj. Jo lielāki apgriezieni, jo vairāk'],hardcut:['Hardcut','Pie sarkanās zonas motors cērt degvielu un skan kā ložmetējs'],gluds:['Gludi','Pie sarkanās zonas griežas vienmērīgi, bez sitieniem']};
   const decide=what=>{if(life.decide(car.kind,what)){fit();sound.laptop();counter(pick(gatis.decided[what]))}};
   if(now)rows.push(['Pie sarkanās zonas',open?'vēl jāizvēlas':does[now][0].toLowerCase()]);
   if(open){$('shopSay').textContent=say+' '+gatis.asks[petrol?'petrol':'diesel'];for(const what of characters(specs[car.kind]))choice(box,{icon:partIcon('ecu'),title:does[what][0],text:does[what][1],side:'0 €',act:()=>decide(what)})}
   const chip=life.cost(car.kind,remap);
   choice(box,{icon:partIcon('ecu'),title:'Čipot',text:(can?'Gatis pats izlemj, cik: '+span(can)+(can.low<remap.whole[0]?' (veselam motoram +'+remap.whole.join(' līdz +')+' %)':'')+'. ':'Motors par slimu. Vispirms salabo pie Svilpes. ')+(program(t)?'':petrol?'Klāt hardcut vai liesmas, izvēlies pats. ':'Klāt hardcut, ja gribi. ')+(t.stage2?'Stage 2 pazūd':t.ecu?'Vecā programma pazūd':'Tikai šim auto'),side:priced(remap),disabled:!can||s.money<chip,act(){
    const r=life.remap(car.kind);if(r.result!=='ok'){sound.refuse();return counter(r.say||'Bez naudas nečipoju.')}
    fit();sound.laptop();counter(r.say+(r.before>r.n?' '+gatis.worse:''));notify('Programma: +'+r.n+' %'+(r.before?' (bija +'+r.before+' %)':''),4200);
   }});
   const big=stage2Range(t.stavoklis),need=missing(car.kind,t),names={sadale:'lielākā sadalene',hibrids:'lielā hibrīdturbīna',kompresors:'kompresors',lielsprauslas:'lielās High-Flow sprauslas'};
   const kit=car.kind==='civic'&&need.length>0,price=kit?life.stage2Price(car.kind):life.cost(car.kind,stage2);
   const packageText='Cenā iekļauta programma un '+need.map(p=>names[p]).join(' un ')+'.'+(s.money<price?' Pietrūkst '+euro(price-s.money)+'.':'');
   choice(box,{icon:partIcon('ecu'),title:kit?'Stage 2 ar detaļām':'Stage 2',text:kit&&big?packageText:need.length&&!kit?'Vispirms vajag: '+need.map(p=>names[p]).join(' un '):!big?'Motors par slimu Stage 2. Vispirms salabo pie Svilpes. ':'Cik sanāks, tik sanāks: '+span(big)+(big.low<stage2.whole[0]?' (veselam motoram +'+stage2.whole.join(' līdz +')+' %)':'')+' no rūpnīcas jaudas. '+(program(t)?'Vecā programma pazūd':'Tikai šim auto'),side:euro(price),disabled:(!kit&&!!need.length)||!big||s.money<price,act(){
    const r=life.stage2(car.kind,kit);if(r.result!=='ok'){sound.refuse();return counter(r.say||'Bez naudas nečipoju.')}
    fit();sound.laptop();counter(r.say+(r.before>r.n?' '+gatis.worse:''));notify('Stage 2: +'+r.n+' %'+(r.before?' (bija +'+r.before+' %)':''),4200);
   }});
   if(now&&!open){const other=characters(specs[car.kind]).find(w=>w!==now);choice(box,{icon:partIcon('ecu'),title:'Pārslēgt: '+does[other][0].toLowerCase(),text:does[other][1]+'. Tagad: '+does[now][0].toLowerCase(),side:'0 €',act:()=>decide(other)})}
   choice(box,{icon:partIcon('stends'),title:'Jaudas stends',text:'Izmēra jaudu un griezes momentu',side:euro(DYNO),disabled:s.money<DYNO,act:measure});
  }else{
   const DIESEL=life.price(car.kind),petrol=specs[car.kind].engine.fuel==='petrol',room=tanks[car.kind]-t.fuel,full=Math.min(s.money,Math.round(room*DIESEL)),fill=litre=>{
    const r=life.refuel(car.kind,litre);fit();if(r.litres)sound.pump(r.litres);else sound.refuse();counter(r.result==='credit'?pick(talk[k].credit):r.result==='money'?'Bez naudas neleju. Bākā vēl ir, ar ko nopelnīt.':pick(talk[k].sold));
   };
   rows.push(['Bākā',litres(t.fuel)+' no '+tanks[car.kind]+' l'],[petrol?'Benzīns':'Dīzelis',DIESEL.toFixed(2).replace('.',',')+' €/l']);
   const none=room<.05,broke=s.money<DIESEL;
   if(broke)choice(box,{title:'Uz krīta',text:'Desmit litri, ja bāka gandrīz tukša',side:'0 €',disabled:t.fuel>=10,act:()=>fill()});
   else{
    choice(box,{title:'Pilnu bāku',text:none?'Bāka ir pilna':litres(Math.min(room,s.money/DIESEL)),side:none?'✓':euro(full),disabled:none,act:()=>fill()});
    if(room>10&&s.money>=10*DIESEL)choice(box,{title:'10 litri',text:'Līdz nākamajai reizei',side:euro(10*DIESEL),act:()=>fill(10)});
   }
  }
  // Why the same part costs more here than on the last car.
  const dear=dearness(specs[car.kind]);if(own()&&dear>=1.05&&(k==='turbo'&&tab!=='stavoklis'||k==='riepas'||k==='gatis'))rows.push(['Detaļu cenas šim auto','× '+dear.toFixed(1).replace('.',',')+' pēc jaudas']);
  facts('shopFacts',rows);if(host.paused()==='shop')host.framed();
 }

 // --- the rolling road
 function measure(){
  if(s.money<DYNO)return;
  s.money-=DYNO;life.store();sound.cash();
  // Onto the rollers, whichever way the car was parked.
  Object.assign(car,{x:shop.x,z:shop.z,dir:shop.dir,speed:0,slip:0,steer:0,turn:0,gas:0,braking:false});world.reset(false);
  test=dyno(life.spec(car.kind));test.before=own().run;$('dynoChange').hidden=true;said=0;world.services.setDyno(true,0);panel('');
  $('dyno').hidden=false;$('dynoSay').textContent='';$('dynoClose').textContent='Pārtraukt';
 }
 function endTest(){
  if(!test)return false;
  if(test.phase!=='done')car.phys=null;
  test=null;sound.rollers(null);car.engine=null;car.phys=null;car.spin=0;$('dyno').hidden=true;world.services.setDyno(false);return true;
 }
 function graph(){
  const c=$('dynoGraph'),g=c.getContext('2d'),W=c.width,H=c.height,L=66,R=W-66,B=H-46,T=44,old=test.before,E=life.spec(car.kind).engine,p=peak(life.spec(car.kind));
  const x=n=>L+(n-1000)/(E.limiter.cut+200-1000)*(R-L),top=Math.ceil(Math.max(p.nm,old?.nm||0)*1.12/50)*50,y=v=>B-v/top*(B-T);
  g.clearRect(0,0,W,H);g.lineWidth=1.5;g.font='600 20px "Segoe UI",sans-serif';g.textAlign='right';
  const every=top>400?100:50;
  for(let v=0;v<=top;v+=every){g.strokeStyle='#ffffff1c';g.beginPath();g.moveTo(L,y(v));g.lineTo(R,y(v));g.stroke();g.fillStyle='#c5c5c9';g.fillText(v,L-10,y(v)+7)}
  g.textAlign='center';for(let n=1000;n<=E.limiter.cut;n+=1000)g.fillText(n,x(n),B+30);
  g.textAlign='left';g.fillText('Nm · ZS',L-52,20);g.textAlign='right';g.fillText('apgr./min',R+40,B+30);
  if(old){
   // The last run of this car, thin and pale. Its figures are in the legend, clear of the labels.
   g.save();g.lineWidth=2.5;g.setLineDash([9,7]);
   for(const [i,colour,scale] of [[2,'#9fd0ee',1],[1,'#f0cd98',1.35962]]){g.strokeStyle=colour;g.beginPath();for(const q of old.points)g.lineTo(x(q[0]),y(q[i]*scale));g.stroke()}
   g.strokeStyle='#dbdbdf';g.beginPath();g.moveTo(L+170,13);g.lineTo(L+210,13);g.stroke();
   g.setLineDash([]);g.lineWidth=5;g.beginPath();g.moveTo(L+560,13);g.lineTo(L+600,13);g.stroke();
   g.textAlign='left';g.fillStyle='#dbdbdf';g.fillText('Iepriekš '+old.ps+' ZS · '+old.nm+' Nm',L+220,20);g.fillText('Tagad',L+610,20);g.restore();
  }
  for(const [i,colour,scale] of [[2,'#3a9ad9',1],[1,'#e0962b',1.35962]]){
   g.strokeStyle=colour;g.lineWidth=5;g.lineJoin='round';g.beginPath();for(const q of test.points)g.lineTo(x(q[0]),y(q[i]*scale));g.stroke();
   const last=test.points.at(-1);if(!last)continue;
   const [n,v]=test.phase==='done'||test.phase==='coast'||test.phase==='cut'?i===2?[test.at,test.nm]:[test.rpm,test.ps]:[last[0],last[i]*scale];
   g.fillStyle=colour;g.beginPath();g.arc(x(n),y(v),8,0,7);g.fill();
   if(test.phase!=='sweep'){g.fillStyle='#fff';g.textAlign='center';g.fillText(i===2?Math.round(v)+' Nm':Math.round(v)+' ZS',x(n),y(v)-15)}
  }
 }
 function paintTest(){
  const {now,engine,phase}=test,over=phase==='coast'||phase==='done';
  if(over&&!said){
   said=1;const base=peak(specs[car.kind]);$('dynoSay').textContent='Gatis: “'+pick(gatis.dyno(test.ps/base.ps-1).filter(x=>fits(car.kind,'turbo')||!x.includes('turbīna')))+'”';
   $('dynoClose').textContent='Nobraukt no stenda';
   // From here on the run is complete, also when the driver leaves before it idles.
   const old=test.before,by=n=>(n>0?'+':n<0?'−':'±')+Math.abs(n);
   if(old){$('dynoChange').hidden=false;$('dynoDiff').textContent=by(Math.round(test.ps)-old.ps)+' ZS · '+by(Math.round(test.nm)-old.nm)+' Nm'}
   life.measured(car.kind,test);
  }
  write('dynoState',{start:'Uzsilda',sweep:'Mēra',cut:life.spec(car.kind).engine.limiter.soft?'Ierobežotājs':'Hardcut!',coast:'Rezultāts',done:'Rezultāts'}[phase]);
  write('dynoPower',over?Math.round(test.kw)+' kW / '+Math.round(test.ps)+' ZS pie '+Math.round(test.rpm/10)*10:Math.round(now.kw)+' kW / '+Math.round(now.kw*1.35962)+' ZS');
  write('dynoTorque',over?Math.round(test.nm)+' Nm pie '+Math.round(test.at/10)*10:Math.round(now.nm)+' Nm');
  $('dynoRpm').parentElement.hidden=over;write('dynoRpm',Math.round(engine.rpm/10)*10);
  // The result may stay on the screen for a minute: the graph is drawn only when it has something new.
  if(test.shown!==phase+test.points.length){test.shown=phase+test.points.length;graph()}
 }

 // --- menus
 // The career is one screen after another: the blacklist, the chosen boss with his races. The workshops are a side step.
 const rows=new Map();let chosen=null,screen='list'; // the boss whose screen it is, and which one is open
 const prizeOf=e=>e.wins?nameOf(e.wins):euro(rounds(e).reduce((sum,x)=>sum+x.prize,0))+' un 2 kārtis';
 const before={boss:'list',races:'list',shops:'list'},titles={list:'Melnais saraksts',boss:'Izaicinājums',races:'Citas sacīkstes',shops:'Darbnīcas'};
 function leaf(to){
  screen=to;$('career').dataset.screen=to;$('careerTitle').textContent=titles[to];$('careerBack').hidden=!before[to];$('careerSide').scrollTop=0;
  if(to==='list')rows.get(chosen)?.scrollIntoView({block:'nearest'});
 }
 /** The races of no boss, from the list or from the screen of a boss who asks for them. */
 const races=from=>{before.races=from;leaf('races')};
 /** One screen back. False at the first one. */
 function stepBack(){if(!before[screen])return false;leaf(before[screen]);return true}
 /** `back`: from the card of a race to the screen it was opened from. */
 function toggle(back){
  street=false;
  if(host.paused()==='career')return panel('');
  if(trying())return;
  if(!race)walkOff();
  if(back!==true&&host.paused()!=='intro'||!chosen){chosen=life.next()||ladder.at(-1);screen='list'}
  $('careerCar').textContent=[euro(s.money),player(),specs[car.kind]&&Math.round(peak(own()?life.spec(car.kind):specs[car.kind]).ps)+' ZS'].filter(Boolean).join(' · ');
  const t=own();
  $('careerParts').textContent=player()+(t?': '+percent(gain(t,specs[car.kind]))+' jaudas ('+[['turbo','turbīna','hibrids','hibrīdturbīna'],['sprauslas','sprauslas','lielsprauslas','lielās sprauslas'],['kompresors','kompresors'],['sadale','sadalene']].filter(([id,,big])=>fits(car.kind,id)||big&&fits(car.kind,big)).map(([id,name,big,more])=>(t[big]?more+' ✓':name+' '+(t[id]?'✓':'–'))+', ').join('')+(t.stage2?'Stage 2 +'+t.stage2+' %':'čips '+(t.ecu?'+'+t.ecu+' %':'–'))+')':'')+(piped(own())?' · taisnais izpūtējs':'')+(t?.konuss?' · konusa filtrs':'')+(t?.pilnpiedzina||t?.blokets?' · 4Motion'+(t.blokets?' 50/50':''):'')+(shed(t)?' · −'+shed(t)+' kg':'')+(t?.amortizatori?' · sporta piekare':t?.atsperes?' · sporta atsperes':'')+(t?.stabilizatori?' · stabilizatori':'')+(t?.kluci?' · sporta bremžu kluči':'')+(t?.bremzuDiski?' · lielie bremžu diski':'')+(t?.riepas?' · '+rubber[t.riepas].toLowerCase():'')+(t?.radzes?' · radžotās ziemas riepas':'');
  $('quitRace').hidden=!race;$('blacklist').replaceChildren();rows.clear();$('shopList').replaceChildren();
  let town='Priekule';
  for(const e of shownTo(s.beaten)){
   // Another town has its name above its bosses.
   if(townOf(e)!==town){const h=document.createElement('h2');h.textContent=town=townOf(e);$('blacklist').append(h)}
   const i=ladder.indexOf(e),beaten=i<s.beaten,next=e===life.next(),b=document.createElement('button');
   for(const [tag,text] of [['i',rank(e)],['b',e.name],['span',beaten?'Pārspēts':'Balva: '+prizeOf(e)]]){const x=document.createElement(tag);x.textContent=text;b.append(x)}
   const {have,need,of}=life.asks(e);
   b.insertAdjacentHTML('beforeend','<div class="dots"><em>'+(of&&i<=s.beaten?have+' / '+of:next?have+' / '+need:'')+'</em><svg viewBox="0 0 24 24"><use href="#'+(beaten?'cup-icon':next?'flag-icon':'lock-icon')+'"/></svg></div>');
   b.classList.toggle('won',beaten);b.classList.toggle('next',next);b.classList.toggle('later',!beaten&&!next);
   b.onclick=()=>{chosen=e;paintBoss();leaf('boss')};$('blacklist').append(b);rows.set(e,b);
  }
  for(const p of [...shops,desk]){
   const k=type(p),lot=lotAt(p),shut=lot&&!life.lotOpen(lot);
   choice($('shopList'),{icon:shut?'lock-icon':k+'-icon',title:p.name,text:shut?'Atver: uzvari '+whoOpens(p):lot?[...new Set(lot.cars.filter(life.sells).map(c=>nameOf(c.kind)))].join(', ')+' · rādīt kartē':jobs[k][0]+' · rādīt kartē',
    side:host.metres(Math.hypot(p.x-car.x,p.z-car.z)),disabled:shut,act(){panel('');if(!race)lead(p)}});
  }
  paintBoss();paintOthers();panel('career');leaf(screen);
 }
 /** One race on the screen of a boss: its sign, what kind it is, its name, and the best result or the prize. */
 function raceRow(x,{name,kind=typeName(x),open,note=''}){
  const b=document.createElement('button'),wins=life.won(x.id);
  b.innerHTML=signSVG(signOf(x),{shut:!open,night:!!x.night,won:wins});
  for(const [tag,text] of [['span',kind+(x.night?', naktī':'')+note],['b',name],['em',wins?'✓ '+(s.best[x.id]?result(x,s.best[x.id]):'uzvarēta'):euro(x.prize)]]){const n=document.createElement(tag);n.textContent=text;b.append(n)}
  b.classList.toggle('won',wins);b.disabled=!open||!!race;b.onclick=()=>show(x);return b;
 }
 /** The chosen boss: his own races on top, below them those that have to be won first and how many are. */
 function paintBoss(){
  const e=chosen,i=ladder.indexOf(e),next=e===life.next(),beaten=i<s.beaten,{have,need,of,left}=life.asks(e),his=rounds(e),done=his.filter(x=>life.won(x.id)).length;
  for(const [x,b] of rows)b.setAttribute('aria-pressed',String(x===e));
  $('bossRank').textContent=rank(e);$('nextTitle').textContent=e.name;$('bossCar').textContent=e.car+' · '+(e.likes?'specialitāte: '+e.likes:e.level);
  $('bossPrize').textContent=(beaten?'Pārspēts · balva: ':'Balva: ')+prizeOf(e);
  $('bossDone').textContent=done+' no '+his.length;$('bossDone').classList.toggle('all',done===his.length);
  $('bossRounds').replaceChildren(...his.map((x,k)=>{const wait=life.before(x.id);return raceRow(x,{name:route(x).name,open:life.open(x.id)&&!wait,note:wait&&!life.won(x.id)?past(his[k-1]):''})}));
  const go=$('bossGo');go.disabled=!!race||!life.open(e.id);go.onclick=()=>show(life.round(e));
  go.textContent=beaten?'Braukt vēlreiz':!next?'Vispirms uzvari '+ladder[i-1].whom:left?'Uzvari vēl '+left+(left===1?' sacīksti':' sacīkstes'):'Izaicināt '+e.whom;
  // A boss without races of his own takes any of the others, which have a screen to themselves: see paintOthers().
  const list=racesOf(e);$('racesHead').hidden=!of&&!next;$('toRaces').hidden=!!of||!next;
  $('nextRaces').textContent=of?have+' no '+of+' uzvarētas':next?have+' no '+need:'';$('nextRaces').classList.toggle('all',have>=need);
  const parts=of||need;$('bossNeed').hidden=!of&&!next;$('bossNeed').classList.toggle('all',have>=need);
  $('bossNeed').replaceChildren(...Array.from({length:parts},(_,k)=>{const u=document.createElement('u');u.className=k<have?'done':k<need?'must':'';return u}));
  $('eventsTitle').hidden=!of&&!next;
  $('eventsTitle').textContent=beaten?'Var braukt arī tālāk, par naudu':next&&!left?'Pietiek, lai izaicinātu '+e.whom:of?'Lai izaicinātu '+e.whom+', uzvari jebkuras '+need+' no '+of:'Lai izaicinātu '+e.whom+', uzvari '+(left===1?'vienu':left)+' no citām sacīkstēm';
  $('events').replaceChildren(...list.map(x=>{const open=life.open(x.id);return raceRow(x,{name:x.name,open,note:open?'':' · atvērsies '+waits(x)})}));
 }
 /** The ordinary races that belong to no boss: what can be driven now and is not won yet on top, what is still shut at the end. */
 function paintOthers(){
  const e=life.next(),asks=e&&!racesOf(e).length&&life.asks(e),order=x=>!life.open(x.id)?2+x.after:s.wins[x.id]>0?1:0,list=events.filter(common).sort((a,b)=>order(a)-order(b)),open=list.filter(x=>life.open(x.id)).length;
  $('othersOpen').textContent=open+' vaļā';
  $('othersTitle').textContent=asks?.left?'Uzvari '+(asks.left===1?'vienu':'vēl '+asks.left)+', un '+e.name+' tevi pieņems':'Brauc par naudu, kad gribi';
  $('others').replaceChildren(...list.map(x=>{const free=life.open(x.id);return raceRow(x,{name:x.name,open:free,note:free?'':' · atvērsies '+waits(x)})}));
 }
 /** How to get every car: the next step on top, then all of them with the way there. */
 function guide(){
  if(trying())return;
  street=false;if(!race)walkOff();
  const free=!race&&!test&&host.told()&&!patrol.chasing,{title,text,go}=nextStep(life,nameOf);
  $('howTitle').textContent=title;$('howText').textContent=text;
  $('howGo').hidden=!go||!free;$('howGo').textContent=go==='boss'?'Uz sacīksti':'Izvēlēties sacīksti';
  $('howGo').onclick=go==='boss'?()=>show(life.round(life.next())):()=>{toggle();if(racesOf(chosen).length){leaf('boss');$('racesHead').scrollIntoView({block:'start'})}else races('list')};
  $('howCars').replaceChildren();
  for(const w of waysTo(life)){
   const act={buy:()=>{panel('');lead(placeOf(w.lot))},boss:life.ready&&(()=>show(life.round(w.boss)))}[w.state];
   choice($('howCars'),{icon:w.state==='own'?'car-icon':w.state==='locked'?'lock-icon':w.state==='boss'?'flag-icon':'key-icon',title:nameOf(w.kind),text:w.text,side:w.side,disabled:!act||!free,won:w.state==='own',act});
   $('howCars').lastChild.classList.add(w.state);
  }
  panel('howto');$('howto').scrollTop=0;
 }
 $('goHowto').onclick=$('settingsHowto').onclick=guide;
 $('goCareer').onclick=toggle;$('careerBack').onclick=stepBack;$('goShops').onclick=()=>leaf('shops');$('goRaces').onclick=()=>races('list');$('toRaces').onclick=()=>races('boss');$('careerGarage').onclick=()=>host.garage();
 // A second finger may not produce a click while the first holds the brake.
 // Cancel the tap's follow-up click so it cannot also press a button in the newly opened panel.
 $('prompt').addEventListener('touchstart',e=>{e.preventDefault();enter()},{passive:false});
 $('prompt').onclick=enter;$('dynoClose').onclick=endTest;
 /** After a race on the ice whoever came for it from another season goes back there. */
 const goHome=()=>{if(!asked?.winter&&!host.away()||!host.homeward())return false;host.goHome();return true};
 $('resultsGo').addEventListener('click',goHome);
 $('introBack').onclick=()=>{const back=!street;panel('');if(!goHome()&&back)toggle(true)};
 $('ghostOn').onchange=()=>{ghost.on=$('ghostOn').checked};
 $('introGo').onclick=async()=>{
  // The player can press start faster than a slow connection can
  // deliver the grid. Never start a timed race with invisible cars.
  const list=gridCars;
  if(entering===list)return;
  if(!list.every(o=>available(o.kind))){
   entering=list;notify('Ielādē pretinieku auto…',1700);
   try{await Promise.all(list.map(o=>loadCar(o.kind)))}
   catch{if(list===gridCars&&host.paused()==='intro')notify('Neizdevās ielādēt auto. Mēģini vēlreiz.',3500);return}
   finally{if(entering===list)entering=null}
   if(list!==gridCars||host.paused()!=='intro')return;
  }
  start(asked);
 };
 $('introAll').onclick=()=>host.meet(asked.id);$('introCar').onclick=()=>{const e=asked;host.pickCar(()=>show(e))};
 $('introWait').onclick=()=>{if(life.wait(22.5).length)rotted=true;host.hour(s.hour);show(asked)};
 $('resultsAgain').onclick=()=>show(asked);$('resultsCareer').onclick=()=>{panel('');toggle()};
 $('quitRace').onclick=()=>{stop();panel('');if(!goHome())notify('Sacīkste pārtraukta')};
 // A phone may end a page in the background without another word.
 addEventListener('pagehide',()=>life.flush());document.addEventListener('visibilitychange',()=>{if(document.hidden)life.flush()});

 return {
  /** The panel with the best of all players, at Līgo and there at trial `t` if it is given. */
  best(t){boards.open(t&&'ligo.'+t.key);panel('laiki')},
  /** A record of the player alone at Līgo. */
  ligo(t,time){const c=ligoCourse(t);if(leaders.add(c,winter,time,car.kind,horses()))leaders.board(c,winter)},
  life,toggle,enter,guide,stepBack,
  /** A map jump arrives before the next frame updates the prompt. A blocked landing may have put us on a road instead. */
  visit(id){
   const here=nearShop(car.x,car.z);
   if(here?.id!==id||!free()||host.paused())return;
   shop=here;
   // At the hangar start with the car we came in, regardless of which door is opposite the pin.
   if(type(shop)==='garazas')boxes.open();else enter();
  },
  /** Opens the screen of the career that `e` is on, for the guide of tour-mode.js. */
  reveal(e){const to=e.closest('[data-on]')?.dataset.on;if(to&&to!==screen)leaf(to);if(e.id==='events')$('racesHead').scrollIntoView({block:'start'})},
  /** Two short lines for the pause menu: who is next on the blacklist, and the car. */
  get lines(){const e=life.next();return [e?life.ready?e.name+' tevi gaida!':(e.town?e.town+', ':'')+rank(e)+'. vieta: '+e.name+' · '+life.asks(e).have+' / '+e.need.races:'Tu esi '+kingOf(ladder.at(-1)),player()]},
  carStats(){
   const t=own(),spec=t?life.spec(car.kind):car.spec||specs[car.kind];
   $('carStats').hidden=!spec;if(!spec)return;
   const e=spec.engine,p=peak(spec),litres=e.displacement.toFixed(1).replace('.',',');
   $('statsName').textContent=player();
   $('statsEngine').textContent=litres+' '+(car.kind==='a4'?'TDI V6 · dīzelis':(e.layout||'R'+e.cylinders)+' · '+(e.fuel==='petrol'?'benzīns':'dīzelis'));
   $('statsPower').textContent=Math.round(p.ps);
   $('statsTorque').textContent=Math.round(p.nm);
   const list=$('statsParts');list.replaceChildren();
   let name,section,items;
   const group=(id,title)=>{section=id;name=title;items=null};
   const add=(icon,label)=>{
    if(!items){
     const block=document.createElement('li'),heading=document.createElement('strong');
     block.dataset.group=section;heading.textContent=name;items=document.createElement('ul');
     block.append(heading,items);list.append(block);
    }
    const row=document.createElement('li');
    row.innerHTML='<svg aria-hidden="true"><use href="#'+partIcon(icon)+'"/></svg>';
    row.append(label);items.append(row);
   };
   if(t){
    group('motor','Motors un jauda');
    if(t.stage2||t.ecu)add('ecu',(t.stage2?'Stage 2':'Čips')+' +'+(t.stage2||t.ecu)+' %');
    if(t.torque>1)add('ecu','Slepenā programma');
    if(t.hibrids||t.turbo)add('turbo',t.hibrids?'Hibrīdturbīna':'Turbīna');
    if(t.kompresors)add('kompresors','Kompresors');
    if(t.lielsprauslas||t.sprauslas)add('sprauslas',t.lielsprauslas?'Lielās sprauslas':'Sprauslas');
    if(t.sadale)add('sadale','Sporta sadalene · '+specs[car.kind].sadale.cut+' apgr./min');
    if(t.konuss)add('konuss','Konusa filtrs');
    if(piped(t))add('izputejs','Taisnais izpūtējs');
    group('drive','Piedziņa un piekare');
    if(t.pilnpiedzina||t.blokets)add('piedzina',t.blokets?'4Motion 50/50':'4Motion');
    if(t.amortizatori)add('amortizatori','Sporta piekare');
    else if(t.atsperes)add('atsperes','Sporta atsperes');
    if(t.stabilizatori)add('stabilizatori','Stabilizatori'+(bars(t)?bars(t)>0?', vairāk slīd priekša':', vairāk slīd aizmugure':''));
    if(t.gaiss)add('amortizatori','Koilas');
    group('brakes','Bremzes');
    if(t.kluci)add('kluci','Sporta kluči');
    if(t.bremzuDiski)add('bremzuDiski','Lielie bremžu diski');
    if(t.balanss)add('balanss','Bremžu balanss '+(Math.round(specs[car.kind].brakes.front*100)+balance(t))+' % priekšā');
    group('wheels','Riteņi');
    if(t.dizains||t.diski||t.diskukrasa||t.iznesums||t.aizmugure)add('riepas',wheelName(t));
    if(winter?t.radzes:t.riepas)add('riepas',winter?'Radžotas riepas':rubber[t.riepas]);
    group('body','Virsbūve un salons');
    if(t.krasa)add('krasa',paintName(t.krasa));
    for(const [id,label] of [['salons','Tukšs salons'],['kausi','Kausa sēdekļi'],['stikli','Plastmasas stikli'],['karbons','Karbona detaļas']])
     if(t[id])add(id,label+' −'+parts[id].kg+' kg');
    if(t.load)add('load','Kartupeļi');
    if(t.buferi)add('buferi',kitName(t.buferi));
    if(t.neonkrasa)add('neons','Neons');
   }
   if(!list.childElementCount){const note=document.createElement('li');note.textContent='Bez uzlabojumiem';list.append(note)}
  },
  /** How to get this car, for the garage. */
  source(kind){
   const e=keeper(kind),lot=lotWith(kind),price=life.backFor(kind);
   if(price!==null)return 'Pārdots · atpirkt par '+euro(price);
   const offers=lot?.cars.filter(c=>c.kind===kind)||[];
   return !e?'':!lot?'Uzvari: '+e.name:life.lotOpen(lot)&&offers.some(life.sells)?'Pērc: '+placeOf(lot).short+' · no '+euro(Math.min(...offers.map(c=>c.price))):offers.some(c=>c.after)?'Uzvari '+e.whom+', tad kārtīs vai placī':'Placis '+placeOf(lot).short+': uzvari '+e.whom;
  },
  /** The new car is being shown: nothing else goes on. */
  get scene(){return !!scene},
  get chasing(){return patrol.chasing},get heat(){return patrol.heat},
  /** The way to the shop with this id, for the guide of tour-mode.js. */
  /** A goal he has chosen on the map himself: it goes away when he gets there. */
  aim(p){panel('');lead(p,true);map.goal.mine=true;notify('Mērķis: '+p.name+'. Seko oranžajai līnijai',3600,p.short||p.name)},
  lead(id){lead([...shops,desk].find(p=>p.id===id),true)},
  /** The word has been typed, see cheat.js. An open counter shows at once what he can pay for now. */
  cheat(){
   const got=life.cheat();sound.cash();notify('HESOYAM! +'+euro(got),3600);
   if(host.paused()==='shop'&&shop)type(shop)==='placis'?sale(lotAt(shop),pick(talk.placis.hello)):counter(words);
  },
  /** Whether he is far enough to see this scene again, also in a career older than the scenes. */
  /** When a scene comes, in words. */
  reelOf(id){const e=ladder.find(e=>e.id===REELS[id]);return e&&(id==='pirma-vizite'?'pirmajā reizē pie Gata':Object.values(AFTER).some(l=>l.includes(id))?'pēc uzvaras pār '+(e.whom||e.name):'pirms izaicinājuma: '+e.name)},
  told:id=>id==='asas-riepas'||id==='hg'?false:id in REELS?ladder.findIndex(x=>x.id===REELS[id])<s.beaten:s.story>=2,
  prepare,rescue,fit,together,
  /** The page has been loaded anew in winter for this race: straight to the grid. */
  arrive(id,how,fight){const e=events.concat(ladder.flatMap(rounds)).find(e=>e.id===id);life.resume(fight);if(how)shoe(how);if(e&&!seasonal(e)){show(e);$('introGo').click()}},goHome,
  /** The card of a race, when nobody else came along to it. */
  offer(id){const e=events.find(e=>e.id===id);if(e)show(e)},
  /** The question about the tyres for a race together, and what he has answered. */
  studs(){if(own()&&!shoeing())studs(()=>{})},get shoes(){return shoeing()},shoe,
  /** The race did not come about: whoever drives in the winter anyway has his studs back. */
  unasked(){if(!host.homeward())shoe(null)},
  restartRace(){if(race&&!group&&!event.story)launch(event)},
  /** What a passenger sees of all this, see packBoard and guestShow in ride-show.js, or null when there is nothing. */
  showing(pack){
   const text=id=>$(id).textContent,on=id=>!$(id).hidden,q=on('police')?[$('police').dataset.state||'',text('policeLevel'),text('policeText'),text('policeMore'),Math.round(100*(Number(/[\d.]+/.exec($('policeBar').style.transform)?.[0])||0))/100,patrol.siren.on?Math.round(Math.min(9999,patrol.siren.distance)):-1]:null;
   const e=ended&&{e:ended};if(!race)return q||ended?{...q&&{q},...e}:null;
   return {b:pack(lately),r:event.id,w:whereabouts(race,wayNow()),i:startNo,...race.group&&{g:[...race.group]},...on('count')&&{c:text('count')},
    n:patience!==null?null:race.lights&&race.state==='countdown'?{red:2,amber:1}[race.lights.light]??null:race.state==='countdown'?Math.ceil(race.count):race.state==='run'?0:null,
    ...on('lights')&&{l:[$('lights').dataset.on||'',$('lights').dataset.start||'',race.lights?.launched?text('lightsText'):'']},...on('trap')&&{t:[text('trapSpeed'),text('trapPoints'),text('trapMore'),flashes]},
    ...on('drift')&&{d:[text('driftPoints'),text('driftInfo')]},...q&&{q},...e};
  },
  /** What of a race stands beside the road, for whoever only rides along: {route,walls,track,p}, or null. */
  stage(id){
   const e=events.concat(ladder.flatMap(rounds)).find(e=>e.id===id),r=e?route(e):[vecpilsRoute,...Object.values(routes),...Object.values(masterRoutes),...Object.values(arenas)].find(r=>r.id===id);
   if(r&&e?.type!=='drifts'&&!r.free)arrows(r,car,{line:!!e&&isDrag(e)});
   return r?{route:r,walls:e?.type==='drifts'?null:r.walls||null,track:e?.type==='drifts'?r:null,p:r.free?null:r.p||null}:null;
  },
  /** The numbers of those he races against together, or null. */
  get group(){return group?.race.group||null},quit:stop,garages:boxes.open,
  /** He looks round in his garages, see garage-mode.js: every key and button goes there. */
  get choosing(){return boxes.choosing},leaveGarages:boxes.leave,garageKey:boxes.key,garagePad:boxes.pad,
  /** The race the story begins with, and the metres left in it. */
  tale(){start(TALE)},get left(){return race?.left??Infinity},
  get returnTo(){return returnTo},
  /** He drives a car of a lot for a minute. `busy` also tells him that something else has to wait. */
  get trying(){return !!lent},busy:trying,handBack,
  get racing(){return !!race},get testing(){return !!test},
  /** The car stands on the rollers and must not be driven. */
  get parked(){return !!test||boxes.moving},
  /** Held on the brakes, as on the starting grid. */
  get held(){return !!scene||race?.state==='countdown'||!!race?.armed},
  /** On the grid he may already rev the engine, but the car stays where it is until the start. */
  get revs(){return !scene&&race?.state==='countdown'},
  /** A drag, where the player changes the gears himself. */
  /** The pedals of a rolling start, or null. */
  get rolling(){return race?.rolling||null},
  get drag(){return !!race?.drag&&race.state!=='done'&&!!car.spec},
  /** How good the last gear change was, for the bar. */
  shifted(how){mark={how,time:.9}},
  /** Gatis is out: he is the one racing. */
  get away(){return !!event&&bossOf(event)?.id==='gatis'},
  /** The workshop at the car, whose ring is lit. */
  get shop(){return shop?.id||''},/** A key pressed in a workshop: the arrows move a sticker. */shopKey:e=>shop?.id==='krasotava'&&tab==='uzlimes'&&!leaving&&decals.key(e),
  /** Is it a car lot? What stands there for sale is not the car behind the panel. */
  get selling(){return !!shop&&type(shop)==='placis'},
  untried,/** True: the paint shop asks first whether to keep what is on the car, and does `then` afterwards. */ask,
  /** The races that wait on the road: {list, active: at the car, goal: marked on the map}. Null while something else goes on. */
  get races(){
   if(aimed&&map.goal!==aimed.goal)aimed=null;
   return known?{list:spots,active:ring?.id||'',goal:aimed?.id||'',folk:folk.near}:null;
  },
  get gate(){return race?.gate||null},
  /** The arrows on the road, until the finish. */
  get course(){return wayNow()},
  /** The drift going on in a contest, not banked yet: {points,factor}, or null outside of one. */
  get contest(){return race?.drift?{points:race.pending,factor:race.run.factor}:null},
  /** The track of a contest with its walls. */
  get driftTrack(){return race?.drift?race.route:null},
  /** The tyres beside the way of this race, or null. */
  get walls(){return !race||race.drift?null:race.route.walls||null},
  others(){
   const list=(race?race.others():[]).concat(patrol.others()),own=race?.state==='run'?ghost.pose(race.time,car):null;
   return own?[...list,own]:list;
  },
  /** For the siren: {on,distance} of the nearest patrol. */
  get siren(){return patrol.siren},
  /** Any jump across the map: the race is off. */
  jumped(){if(starting)return false;endTest();boxes.cancel();const off=stop();
   // After the notice about the new place, which would cover this one.
   if(patrol.chasing)setTimeout(()=>caught(radio.map));return off},
  cancel:endTest,
  /** Takes the trip counter over at once, see count(). */
  count,
  /** All the kilometres of the car he sits in. */
  get mileage(){return life.mileage(car.kind).total},
  /** One step of the simulation after the player's car has moved. Returns a bump, if any. */
  step(dt,struck,hand){
   count();sparing(car,dt);
   if(scene)return 0;
   if(life.fight&&!race&&!host.paused())walkOff(); // on the road again without the next race
   if(boxes.step(dt))return 0;
   if(lent){
    if(!world.changing)lent.left-=dt; // not while the picture still shows the old one
    // His own car is made again in time, so that the picture does not stop when he is back in it.
    if(!lent.near&&lent.left<20){lent.near=true;world.ahead(lent.back.kind)}
   }
   if(test){
    test.step(dt);if(life.step(dt,car.kind,test.engine).length)rotted=true;car.engine=test.engine;car.spin=test.wheel;car.gas=0;
    if(test.phase==='done')car.spin=0;
    return 0;
   }
   life.corrode(car.kind,Math.abs(car.speed)*dt,winter);
   life.hurt(car.kind,car.blows,car.leap);
   if(life.step(dt,car.kind,car.engine,car.speed).length)rotted=true;life.hit(car.kind,struck);
   if(own())car.spec=life.spec(car.kind); // the same object until a fault can be felt
   if(empty===false&&own()?.fuel<=0){fit();notify('Bāka tukša! Čunčini līdz uzpildei',5200)}
   const push=Math.max(folk.step(dt,car,!!known),race?.state==='countdown'?0:chased(dt,struck));
   if(!race||busted||host.waiting())return push;
   if(holding())return push;
   const armed=race.armed;
   contact=Math.max(push,race.step(dt,host.rolling()?AWAY:car,struck,!!hand)||0);
   // The handbrake is off: the revs of this moment make the start.
   if(armed&&race.lights.launched&&car.spec&&car.engine){how=startGrade(car.spec,car.engine.rpm);letGo(car,how)}
   life.hit(car.kind,contact);
   if(race.state==='run'&&!race.duel)ghost.step(race.time,race.left,car);
   if(race.state==='done')finished+=dt;
   return contact;
  },
  /** Everything on the screen that changes while driving. */
  paint(dt){
   if(!host.guest())sound.countdown(patience!==null?null:race?.lights&&race.state==='countdown'?{wait:null,red:2,amber:1}[race.lights.light]:race?.state==='countdown'?Math.ceil(race.count):race?.state==='run'?0:null);if(test){sound.rollers(car.spin);world.services.setDyno(true,car.spin)}
   if(!host.guest())sound.siren(patrol.siren);
   paintPolice();
   if(busted){busted=false;stop();return panel('results')}
   if(race?.state==='done'&&finished>1.1)return over();
   if(lent)paintTrial();
   if(race){
    const {state,time,count,table,knock,duel,field}=race,n=Math.ceil(count); // each of them is put together anew when it is asked for
    hide($('count'),patience!==null||race.lights||state!=='countdown'&&time>1);paintDrag(dt);write('count',state==='countdown'?String(n):'Aiziet!');$('count').classList.toggle('go',state!=='countdown');
    if(table)paintTraps(dt);else if(knock)paintKnock(knock);else if(duel)paintDuel(duel);
    board.draw(lately=views.view(dt,state==='run'&&!race.drift?ghost.gap(time,race.left):null));
    const pass=state==='run'&&passes?passes.step(dt,field):null;
    if(!host.paused())phone.step(dt);
    if(pass)phone.moment(pass.name,pass.moment);
   }
   if(test)paintTest();
   if(!host.guest())world.rust(life.look(car.kind).rust);
   if(host.told()&&life.prize&&!scene&&!race&&!test&&!patrol.chasing&&!host.waiting()&&!boxes.choosing&&!host.act(AFTER[s.prize]||[]))handOver();
   const busy=!host.told()||lent||race||scene||patrol.chasing||boxes.moving,box=busy?null:boxes.prompt();
   if(rotted&&!busy&&!test){rotted=false;notify(pick(talk.krasotava.back),5200)}
   if(!s.remonts)firstFault(dt,!busy&&!test&&!host.paused()&&!host.errand());
   lock();shop=busy?null:box?.shop||nearShop(car.x,car.z)||!nearRace(car.x,car.z)&&barred()||null;
   const ok=ready();
   openRaces();{const near=known&&!shop?nearRace(car.x,car.z):null;ring=near&&spots.includes(near)?near:null}
   const home=race?.state==='home',rest=!busy&&!test&&!shop&&!ring&&host.rest.near();
   const deliveryPrompt=delivery.prompt(!busy&&!test&&!shop&&!ring&&!rest&&!host.errand());
   hide($('prompt'),!deliveryPrompt&&!home&&!ring&&!rest&&(!shop||test));
   if(deliveryPrompt){$('prompt').classList.toggle('far',!deliveryPrompt.action);write('promptText',deliveryPrompt.text)}
   if(rest){const still=Math.abs(car.speed)<.6;$('prompt').classList.toggle('far',!still);write('promptText',(still?'':'Apstājies · ')+host.rest.offer)}
   if(home){$('prompt').classList.remove('far');write('promptText','Negaidīt pārējos')}
   if(shop&&!test){$('prompt').classList.toggle('far',!ok);write('promptText',(ok?'':'Apstājies · ')+(box?.text||shop.name+(shop===desk&&!life.registry?' · atvērta '+HOURS:barred()?' · slēgts: uzvari '+whoOpens(shop):'')))}
   if(ring){const still=Math.abs(car.speed)<.6,{shut,event:e}=ring;$('prompt').classList.toggle('far',!still||shut);write('promptText',shut?e.name+' · atvērsies '+waits(e):(still?'':'Apstājies · ')+(e.ps?'Izaicināt '+e.whom+' · '+e.ps+' ZS · '+euro(s.wins[e.id]?e.again:e.prize):e.name))}
   if(cash!==s.money)write('money',euro(cash=s.money));
   write('time',clockText());world.services.setOffice(life.registry);
   paintLamps();const t=host.guest()?null:own();$('fuel').toggleAttribute('hidden',!t);
   const share=car.fuelFraction=t?t.fuel/tanks[car.kind]:1;write('fuelText',t?litres(t.fuel)+(t.straujupite?' · +5%':''):'');
   if(t){const low=isLow(),dash=(Math.round(share*500)/5).toFixed(1)+' 100';if(dash+low!==poured){poured=dash+low;$('fuelBar').setAttribute('stroke-dasharray',dash);$('fuel').setAttribute('class',t.fuel<=0?'empty':low?'low':'')}}
  },
  /** Whether the exhaust has just gone off, for the other players. */
  get popping(){return performance.now()-popped<120},
  /** What the own engine does, for the ears of the other players. */
  engineWord:paused=>engineWord(car.engine,car.spec||specs[car.kind],own(),{shots,force,paused}),
  /** Cars that smoke or spit fire: the player's, the opponents' and the other players'. Their shots are heard as well, unless `quiet`. */
  smoke(others,quiet=false){
   const t=host.guest()?null:own(),list=[],known=new Map();
   if(t){
    const spec=life.spec(car.kind),bang=backfire(car.engine,spec,t);if(bang){popped=performance.now();shots++;force=bang;sound.pop(bang,piped(t))}
    list.push({id:'me',kind:car.kind,x:car.x,z:car.z,dir:car.dir,speed:car.speed,soot:soot(car.engine,spec,t),bang,up:aloft(car)?.y});
   }
   for(const o of others){
    let bang=0;
    if(o.engine){const tune=o.tune||{sprauslas:true,ecu:8};bang=backfire(o.engine,o.spec,tune);list.push({...o,soot:soot(o.engine,o.spec,tune),bang})}
    else{
     // Two shots can follow so closely that `popping` never goes out between them, so they are counted.
     if(o.shots===undefined)bang=o.popping&&!lit.has(o.id)?.8:0;
     else{known.set(o.id,o.shots);if((counted.get(o.id)??o.shots)!==o.shots)bang=o.force}
     if(o.kit||bang||o.popping||lit.has(o.id))list.push({...o,bang});o.popping?lit.add(o.id):lit.delete(o.id);
    }
    if(bang&&!quiet&&!o.ghost)sound.shot(car,o,bang,piped(o.tune));
   }
   counted=known;
   return list;
  }
 };
}
