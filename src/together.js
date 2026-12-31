import {race,drags,circuits} from './rivals.js';
import {sharedTree} from './drag.js';
import {signSVG} from './race-kinds.js';
import {routes,gonkaRoute,iceRoute,besideOf} from './routes.js';
import {contacts} from './group-contact.js';
import {winter} from './season.js';
import {blocked,car} from './town.js';
import {prepare} from './guide.js';
import {peak} from './tuning.js';
import {resultsOrder} from './results-order.js';
import {FILLS,crew,pickBots} from './group-bots.js';
// Races against real people: one invites, whoever wants to joins, and the server starts them all at the same moment.
// Everybody drives on his own computer. The others are the cars that come over the network. On the streets they drive through each other,
// at Līgo (`solid` on the route) they collide: every page works out the blow for its own car, see group-contact.js.
// The server's half is `begin` and `racing` in server/server.mjs.
/** Radars and the knock-out are rules of the career. Here everybody just drives to the finish. */
const plain=r=>r.radars.length?{...r,radars:[],gates:r.gates.map(g=>({...g,radar:false}))}:r;
/** Two races of the career on the very same road are one course here. */
const same=(a,b)=>a.length===b.length&&a.laps===b.laps&&a.p.length===b.p.length&&a.p.every(([x,z],i)=>x===b.p[i][0]&&z===b.p[i][1]);
/** The courses by groups, short ones first in each. They come from the career (rivals.js), so nobody has to add a new one here. At Līgo the players have a race of their own. */
export const courseGroups=(all=>[['No starta līdz finišam',r=>!r.laps],['Apļi',r=>r.laps&&!r.solid],['Autotrases · auto saduras',r=>r.laps&&r.solid]]
 .map(([name,is])=>({name,courses:all.filter(is).sort((a,b)=>a.length-b.length)})).filter(g=>g.courses.length))
 ([...circuits,gonkaRoute,...circuits.includes(iceRoute)?[]:[iceRoute]].map(plain).filter((r,i,all)=>all.findIndex(o=>same(o,r))===i));
export const courses=courseGroups.flatMap(g=>g.courses);
/** The straights for a drag of two, the same as against the people of the town. Drags 1 is there twice, for Mārtiņš and before him. The one nearest to whoever challenges is taken. */
export const straights=drags.filter(id=>id!=='arvids-drags1').map(id=>routes[id]);
export const straightNear=(x,z)=>straights.reduce((a,b)=>Math.hypot(b.start.x-x,b.start.z-z)<Math.hypot(a.start.x-x,a.start.z-z)?b:a);
/** The place on the road where such a race is called, see race-spots.js. */
export const meetSpot={id:'kopa',kind:'kopa',event:{id:'kopa',type:'kopa',together:true,name:'Kopīgās sacīkstes'},x:-291.49,z:162.95,dir:-.144,night:false,loose:false,wide:7.4};
/** Eight places before the start line, closer to each other than against the opponents of the career. */
export function gridOf(route){
 const out=[];
 for(let i=route.first;i>=2;i-=3)for(const side of [1,-1]){
  const [x,z,half]=route.track[i],dir=route.heading(i),off=side*besideOf(half),X=x+Math.cos(dir)*off,Z=z+Math.sin(dir)*off;
  if([-1.12,0,1.12].some(d=>blocked(X+d*Math.sin(dir),Z-d*Math.cos(dir),.88,false,true,winter||route===iceRoute)))continue;
  out.push({x:X,z:Z,dir});
 }
 return out;
}
/**
 * The race of one of them, in the shape of race() in rivals.js. `drivers` are the others, [{id,name,metres,time}], and change while it goes on:
 * `time` is undefined on the way, null for whoever has given up. The clock is the real one from `startAt` (milliseconds of `now()`),
 * so a pause does not stop it. `crowd` gives the cars of the network, as they are at the moment `picture()`. `tell` hears {metres}, at Līgo with `joker` once he has been round it, now and then and {time,penalty} once at the end, null without a finish: `lap` is his best one so far. The time is without the seconds of the `penalty` for the Joker.
 * `bots()`: the crew of group-bots.js while this page drives it, else null.
 */
export function groupRace({route,slot,drivers,startAt,tell,crowd=()=>[],bots=()=>null,now=()=>performance.now(),picture=now}){
 // Only those who are still on their way are in anybody's way.
 const near=()=>{const on=new Set(drivers.filter(d=>d.time===undefined).map(d=>d.id));return crowd().filter(o=>on.has(o.id))},touch=route.solid?contacts({now:picture}):null;
 const s=race({id:straights.includes(route)?route.id:'kopa',route,entries:[],crowd:route.solid?near:undefined,signal:straights.includes(route)?sharedTree(()=>(startAt-now())/1000):null}),step=s.step,places=gridOf(route);let told=0,over=false;
 s.group=new Set(drivers.map(d=>d.id));s.grid=places[slot%places.length];s.count=Math.max(0,(startAt-now())/1000);
 const lap=()=>s.bestLap===null?null:{lap:Math.round(s.bestLap*100)/100},mine=()=>route.length-s.left,first=()=>[{me:true,name:'Tu',time:s.result?s.result.time:undefined,metres:mine(),lap:s.bestLap},...drivers]
  // Home first, by the clock, then those on the way, and at the end who has given up.
  .sort((a,b)=>(a.time===null)-(b.time===null)||(a.time??Infinity)-(b.time??Infinity)||b.metres-a.metres);
 Object.defineProperty(s,'field',{get:first});s.others=()=>bots()?.others()||[];
 s.step=(dt,player,struck,hand)=>{
  const t=(now()-startAt)/1000;
  // At the lights of a drag he picks his revs meanwhile.
  if(s.state==='countdown'){s.count=Math.max(0,-t);if(t<0&&!s.lights){touch?.step(dt,player,near());return 0}if(!s.lights)s.count=1e-10}
  else if(s.state==='run')s.time=t-dt;
  step(dt,player,struck,hand);
  let hit=touch&&s.state!=='done'?touch.step(dt,player,near()):0; // before the start it learns who only stands there
  const team=bots();
  if(team){
   hit=Math.max(hit,team.step(touch&&s.state!=='done'?player:null));
   for(const d of drivers)if(d.bot&&d.time===undefined)Object.assign(d,team.metres(d.id));
  }
  const list=first();s.place=1+list.findIndex(d=>d.me);
  if(s.state==='done'&&!over){over=true;tell({time:s.result.time===null?null:s.result.time-(s.result.penalty||0),penalty:s.result.penalty||0,...lap()})}
  else if(s.state==='run'&&now()-told>400){told=now();tell({metres:Math.max(0,Math.round(mine())),...s.joker?.done&&{joker:true},...lap()})}
  return hit;
 };
 return s;
}

/** Metres within which a standing player is offered a drag with another one, and the euros that he is first shown as a stake. */
export const BESIDE=15,STAKE=100;
/** The next round sum up or down from `n`, for the buttons beside the stake. */
export function nudge(n,way){
 const step=v=>v<500?50:v<2000?100:v<10000?500:5000,by=step(way>0?n:n-1);
 return Math.max(0,way>0?Math.floor(n/by)*by+by:Math.ceil(n/by)*by-by);
}

/**
 * The invitation, the card where a race is called, the challenge to a drag, and the results. `host`: {$, net, notify, panel, paused, map, metres, clock, sound,
 * free() may he be asked now, start(o) into the race, finished(route,time) he has come home, busy() something at the car already wants the same key,
 * car, carName(kind), money() in his purse, bet(n) puts n euros into it or takes them out and returns the change}.
 */
export function meeting({$,net,notify,panel,paused,map,metres,clock,sound,free,start,busy,car,carName,garage,fuel,fill,preload,choose,money,bet,finished=()=>{},studs=()=>{},unasked=()=>{},depart=()=>{},homeward=()=>'',goHome=()=>{},alone=()=>{},level=()=>undefined,lift=()=>false,along=()=>false}){
 let dare=null; // a drag of two that is being agreed on: {no,who:{id,name,kind},euro,ask: it is his turn to answer,first: he has asked for it,at}
 let card=null; // the open card of the stake: {who,answer: it is about `dare`}
 let last=STAKE; // euros he has offered before
 // The stakes that lie on the table, by the number of the race: {euro,startAt}. Whoever closes the page has lost his.
 const held=new Map(),euro=n=>n.toLocaleString('lv')+' €',purse=()=>Math.max(0,Math.floor(money()));
 let seats=0,team=null; // how many cars the computer fills up to, and its drivers while this page drives them: {no,crew}
 let call=null,chosen=courses[0],run=null,shown='',unknown=0;
 // The flag only opens the invitation. Joining still takes an explicit tap on meetGo.
 let expanded=false;
 // A race in the winter to which people come from any season: {no,by,name,route,at,in}. Whoever comes along gets the code of a room (`go`), and there
 // `waiting`, {here,want,at}, counts until all have loaded the page. Then it is a race like any other.
 let tour=null,waiting=null,going=false;
 const abroad=route=>route===iceRoute&&!(winter&&net.room),aboard=()=>!!tour?.in.includes(net.id),rest=o=>Math.max(0,Math.ceil((o.at-now())/1000));
 function expand(value){
  expanded=value;$('meetPeek').setAttribute('aria-expanded',String(value));
  $('meetCall').classList.toggle('expanded',value);
 }
 $('meetPeek').onclick=()=>expand(!expanded);
 const now=()=>performance.now(),inside=()=>call?.in.includes(net.id),left=()=>Math.max(0,Math.ceil((call.at-now())/1000));
 /** What the button of the invitation does now: 'join', 'go' or ''. */
 const deed=()=>!call?'':call.pick?inside()&&left()?'pick':'':!inside()?call.in.length<8?'join':'':call.by===net.id&&(call.in.length>1||call.fill)?'go':'';
 const wait=()=>Math.max(0,Math.ceil((dare.at-now())/1000)),open2=p=>p&&!p.doing;
 // Class follows the fitted car, including a Golf or Bora converted to 4Motion.
 const classes={AWD:'Pilnpiedziņa',RWD:'Aizmugurējā',FWD:'Priekšpiedziņa'};
 const drive=spec=>spec.coupling?'AWD':spec.drive==='rear'?'RWD':'FWD';
 const eligible=d=>garage().filter(o=>drive(o.spec)===d);
 const first=d=>{const cars=eligible(d);return cars.find(o=>o.kind===car.kind)||cars[0]};
 let category=null,iceClass=''; // on the ice everybody may come in what he likes, unless the one who calls names a class
 function showClass(){
  const ice=chosen===iceRoute,all=ice?{'':'Jebkura piedziņa',...classes}:classes;
  $('meetClass').hidden=!chosen.solid&&!ice;$('meetInvite').disabled=false;
  if(!chosen.solid&&!ice)return;
  category??=drive((garage().find(o=>o.kind===car.kind)||garage()[0]).spec);
  function select(d){
   if(ice)iceClass=d;else category=d;
   Object.keys(all).forEach((key,i)=>$('meetDrives').children[i].setAttribute('aria-pressed',String(key===d)));
   const n=eligible(d).length;
   $('meetInvite').disabled=!n;
   if(!d){$('meetInvite').disabled=false;return void($('meetHint').textContent='Katrs brauc ar to auto, ko pats izvēlas.')}
   $('meetHint').textContent=n?ice&&abroad(chosen)?'Tavā garāžā ir '+n+' šīs klases auto. To izvēlēsies uzreiz pēc aicinājuma.':'Tavā garāžā ir '+n+' šīs klases auto. Izvēlei pirms starta būs 15 sekundes.':'Tavā garāžā nav '+d+' auto. Izvēlies citu klasi.';
  }
  $('meetDrives').replaceChildren(...Object.entries(all).map(([d,label])=>{
   const b=document.createElement('button'),title=document.createElement('b'),info=document.createElement('span');
   title.textContent=d||'Visi';info.textContent=label;b.append(title,info);b.onclick=()=>select(d);return b;
  }));
  select(ice?iceClass:category);
 }
 /** The choice whether the computer takes the places that nobody wants. For a race to which people come from another season there is none. */
 function showFill(){
  $('meetFill').hidden=abroad(chosen);
  $('meetFills').replaceChildren(...FILLS.map(n=>{
   const b=document.createElement('button'),title=document.createElement('b'),info=document.createElement('span');
   title.textContent=n||'Nē';info.textContent=n?'auto kopā':'tikai spēlētāji';b.append(title,info);b.setAttribute('aria-pressed',String(n===seats));b.onclick=()=>{seats=n;showFill()};return b;
  }));
  $('fillHint').textContent=seats?'Ja piesakās mazāk par '+seats+' spēlētājiem, pārējās vietas aizpilda un vada dators. Var sākt arī viens.':'Brauc tikai īsti spēlētāji. Vajag vismaz divus.';
 }
 /** The cars of his garage with these driven wheels, or all of them. `then` goes on in the one he has chosen. */
 function pickCar(d,then){
  const cars=d?eligible(d):garage(),choosing={};if(cars.length<2&&cars[0]?.kind===car.kind)return then();
  pickCar.open=choosing;$('carPickFor').textContent='Gramzdas ledus aplis'+(d?' · '+d:'');
  $('carRows').replaceChildren(...cars.map(({kind,spec})=>{
   const b=document.createElement('button'),name=document.createElement('b'),text=document.createElement('span');
   name.textContent=carName(kind);text.textContent=drive(spec)+' · '+Math.round(peak(spec).ps)+' ZS';b.append(name,text);b.setAttribute('aria-pressed',String(kind===car.kind));
   b.onclick=async()=>{
    if(kind!==car.kind){text.textContent='Ielādē…';if(!await preload(kind)||pickCar.open!==choosing||paused()!=='carPick')return void(text.textContent=drive(spec)+' · '+Math.round(peak(spec).ps)+' ZS')}
    panel('');if(choose(kind))then();
   };
   return b;
  }));
  panel('carPick');
 }
 function closePick(){if(paused()==='racePick')panel('')}
 let pending=null;
 const litres=n=>n.toFixed(1).replace('.',',')+' l';
 function markPick(){
  const {kind,drive:d}=call;
  for(const b of $('pickCars').children){
   b.setAttribute('aria-pressed',String(b.value===kind));
   b.children[1].textContent=b.value===pending?'Ielādē…':b.value===kind?'Izvēlēts':d;
  }
  const offer=fuel(kind),button=$('pickFill');
  $('pickTank').textContent='Bākā '+litres(offer.level)+' no '+offer.capacity+' l';
  button.disabled=!!pending||!offer.litres;
  button.textContent=offer.result==='have'?'Bāka pilna':offer.result==='money'?'Nepietiek naudas':offer.result==='credit'?'Uz krīta · '+litres(offer.litres):'Uzpildīt '+litres(offer.litres)+' · '+euro(offer.cost);
 }
 $('pickFill').onclick=()=>{
  if(!call?.pick||!inside()||!left()||pending||paused()!=='racePick')return;
  const r=fill(call.kind);markPick();
  if(r.litres)$('pickHint').textContent=carName(call.kind)+' · uzpildīti '+litres(r.litres)+(r.cost?' par '+euro(r.cost):r.result==='credit'?' uz krīta':'');
 };
 function showPick(){
  const {no,route,drive:d}=call;
  $('pickTrack').textContent=route.name+' · '+d;
  $('pickHint').textContent='Kad laiks beigsies, startēsi ar atzīmēto auto.';
  $('pickCars').replaceChildren(...eligible(d).map(({kind})=>{
   const b=document.createElement('button'),name=document.createElement('b'),mark=document.createElement('span');
   name.textContent=carName(kind);b.append(name,mark);
   b.value=kind;
   b.onclick=async()=>{
    if(call?.no!==no||!left()||!inside())return;
    pending=kind;markPick();
    const ready=await preload(kind);
    if(call?.no!==no||pending!==kind||!left()||!inside())return;
    if(ready)net.race({t:'rv',no,kind});
    else{pending=null;markPick()}
   };
   return b;
  }));
  markPick();$('pickClock').textContent=left()+' s';panel('racePick');
 }
 $('pickLeave').onclick=()=>{if(call?.pick&&inside())net.race({t:'rq',no:call.no});closePick()};
 $('pickDone').onclick=closePick;
 /** The nearest player who stands beside this one and could be challenged. */
 function beside(){
  if(!net.id||call||dare||run&&!run.over||busy()||!free()||Math.abs(car.speed)>1.5)return null;
  let best=null,least=BESIDE;
  for(const o of net.others()){const d=Math.hypot(o.x-car.x,o.z-car.z);if(d<least&&Math.abs(o.speed)<6&&open2(o)){least=d;best=o}}
  return best;
 }
 // --- the card where he names his stake
 const value=()=>Math.min(purse(),+$('betEuro').value.replace(/\D/g,'')||0);
 function stakeCard(p){
  if(!open2(p))return notify('Šis spēlētājs tagad ir aizņemts',3200);
  const answer=!!dare?.ask&&dare.who.id===p.id,most=purse();card={who:p,answer};
  $('betWho').textContent=p.name;$('betNo').textContent=answer?'Nē':'Atpakaļ';$('betEuro').value=Math.min(answer?dare.euro:last,most);
  $('betQuick').replaceChildren(...[0,...[100,500,1000,5000].filter(n=>n<most),most].filter((n,i,all)=>all.indexOf(n)===i).slice(-5).map(n=>{
   const b=document.createElement('button');b.textContent=!n?'Bez naudas':n===most?'Visu':euro(n);b.onclick=()=>{$('betEuro').value=n;paintCard()};return b;
  }));
  panel('bet');paintCard();
 }
 function paintCard(){
  if(!card)return;
  const n=value(),{who,answer}=card;
  $('betSay').textContent=carName(who.kind)+(answer?' · piedāvā '+(dare.euro?euro(dare.euro):'braukt bez naudas')+' · atbildi '+wait()+' s laikā':'');
  $('betSum').textContent=(n?'Uzvarēsi: +'+euro(n)+'. Zaudēsi: −'+euro(n)+'.':'Brauksiet bez naudas.')+' Tev ir '+euro(purse())+'.'+(answer&&dare.euro>purse()?' Viņa likmei nepietiek, piedāvā mazāku.':'');
  $('betGo').textContent=answer&&n===dare.euro?n?'Braukt par '+euro(n):'Braukt':(answer?'Piedāvāt ':'Izaicināt · ')+(n?euro(n):'bez naudas');
 }
 $('betEuro').oninput=()=>{const text=$('betEuro').value.replace(/\D/g,''),n=text===''?'':String(value());if($('betEuro').value!==n)$('betEuro').value=n;paintCard()};
 $('betEuro').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();e.stopPropagation();$('betGo').click()}};
 $('betLess').onclick=()=>{$('betEuro').value=nudge(value(),-1);paintCard()};$('betMore').onclick=()=>{$('betEuro').value=Math.min(purse(),nudge(value(),1));paintCard()};
 $('betNo').onclick=()=>{const no=card?.answer;panel('');if(no)refuse()};
 $('betGo').onclick=()=>{
  if(!card)return;
  const n=value(),{who,answer}=card;last=n;panel('');
  if(!answer)net.race({t:'rc',to:who.id,r:straightNear(car.x,car.z).id,e:n});
  else if(dare?.ask)net.race({t:n===dare.euro?'ra':'ro',no:dare.no,e:n});
 };
 /** No to the other one, or his own challenge taken back. */
 function refuse(){if(dare){net.race({t:'rq',no:dare.no});dare=null;paint()}}
 /** Not along any more, or no longer waiting for the others. */
 function getOff(){if(waiting)goHome();else if(aboard()){net.race({t:'rt',no:tour.no,in:0});tour=null;unasked();paint()}}
 let side=null; // who is offered at the moment
 /** The box at the top as it speaks of a drag, or false when it does not. */
 function paintDare(){
  side=dare||paused()||aboard()||waiting||along()?null:beside();const both=!!side&&lift(side.id); // the same box also offers to ride along with him
  if(paused()||!side&&!dare||dare?.ask&&!free())return false;
  const [title,text,no]=side?[side.name+' · '+carName(side.kind),'Izaicināt uz dragu','']
   :!dare.ask?[dare.who.name+' · '+(dare.euro?'likme '+euro(dare.euro):'bez naudas'),'Gaidi atbildi · '+wait()+' s','Atsaukt']
   :[dare.who.name+(dare.first?' piedāvā ':' izaicina uz dragu ')+(dare.euro?(dare.first?'':'par ')+euro(dare.euro):'bez naudas')+' · '+carName(dare.who.kind),'Atbildēt · '+wait()+' s','Nē'],idle=!!dare&&!dare.ask,key=['d',title,text,busy(),both].join('|');
  if(key===shown)return true;shown=key;
  $('meetCall').classList.toggle('invitation',false);$('meetCall').classList.toggle('both',both);
  $('meetRide').hidden=!both;$('meetTitle').textContent=title;$('meetText').textContent=text;$('meetGo').disabled=idle;$('meetNo').hidden=!no;$('meetNo').textContent=no;
  $('meetGo').classList.toggle('keyless',idle||busy());$('meetCall').hidden=false;return true;
 }
 /** The same box for a race to which people come from any season, or false when there is none. */
 function paintTour(){
  const mine=aboard();if(!waiting&&!tour||paused()||!mine&&!waiting&&(call&&inside()||!free()))return false;
  const n=tour?.in.length,none=!!tour?.drive&&!mine&&!first(tour.drive),full=n>=8,go=mine&&!going&&tour.by===net.id&&n>1;
  const [title,text,able,no]=waiting?['Gaidām pārējos: '+waiting.here+' no '+waiting.want,'Sāksim, kad visi būs klāt · '+rest(waiting)+' s',false,homeward()]
   :[(mine?'':tour.name+' aicina: ')+'Gramzdas ledus aplis'+(mine?'':' · '+metres(tour.route.length))+' · ziemā'+(tour.drive?' · '+tour.drive:'')+' · piesakušies: '+n,(going?'Dodamies uz ziemu':none?'Nav '+tour.drive+' auto':go?'Sākt tagad':mine?n>1?'Tu brauc':'Gaidi citus':full?'Vietu vairs nav':'Piedalīties')+(going?'':' · '+rest(tour)+' s'),go||!mine&&!full&&!none,mine&&!going?'Izstāties':''];
  const key=['t',title,text,no,busy()].join('|');if(key===shown)return true;shown=key;
  $('meetCall').classList.toggle('invitation',!mine&&!waiting);$('meetSeconds').textContent=rest(waiting||tour)+' s';
  $('meetTitle').textContent=title;$('meetText').textContent=text;$('meetGo').disabled=!able;$('meetNo').hidden=!no;$('meetNo').textContent=no;
  $('meetGo').classList.toggle('keyless',!able||busy());$('meetCall').hidden=false;return true;
 }
 /** Everybody is asked along, whatever their season. */
 function callAll(d=''){
  if(!net.id)return notify('Kopīgajām sacīkstēm vajag savienojumu ar citiem. Izslēdz “Braukt vienam” vai pagaidi brīdi',4200);
  panel('');if(!aboard()){net.race({t:'rt',r:iceRoute.id,...d&&{drive:d}});pickCar(d,studs)}
 }
 function hearTour(m){
  if(m.wait){tour=null;waiting={here:m.wait[0],want:m.wait[1],at:now()+m.left};return}
  if(m.go){
   if(!aboard())return;
   // Whoever is still at the question about the tyres has a moment to answer.
   const till=now()+12000,d=tour.drive;going=true;
   const leave=async()=>{
    if(!going)return;if(['studs','carPick'].includes(paused())&&now()<till)return void setTimeout(leave,300);
    // He has not chosen, and his car is of another class.
    const o=d&&!eligible(d).some(o=>o.kind===car.kind)&&first(d);if(o&&await preload(o.kind))choose(o.kind);
    depart(m.go);
   };
   return leave();
  }
  if(m.end!==undefined){
   if(waiting){waiting=null;notify('Pārējie neatbrauca. Vari braukt pret datoru',4200);return alone()}
   if(m.end==='velak')return notify('Tikko jau aicināji. Pamēģini pēc brīža',3200);
   if(tour?.no!==m.no)return;
   const mine=aboard();tour=null;if(mine){unasked();notify('Šoreiz neviens nepieteicās. Vari braukt pret datoru',4200)}return;
  }
  const route=courses.find(r=>r.id===m.r);if(!route)return;
  const fresh=tour?.no!==m.no;if(fresh){expand(false);going=false}
  tour={no:m.no,by:m.by,name:m.name,route,drive:m.drive,at:now()+m.left,in:m.in};
  if(fresh&&(m.by===net.id||free())&&!paused())sound.detector(1);
 }
 function paint(){
  net.predict?.(run&&!run.over&&run.route.solid?run.race.group:null);
  if(run?.who&&run.over)again();
  if(paused()!=='bet')card=null;else if(card?.answer)paintCard();
  if(paintDare())return;
  $('meetRide').hidden=true;$('meetCall').classList.toggle('both',false);if(paintTour())return;
  if(call?.pick&&paused()==='racePick')$('pickClock').textContent=left()+' s';
  const on=!!call&&(inside()||!call.pick&&free())&&!paused();
  if(!on){if(shown){shown='';$('meetCall').hidden=true}return}
  const missing=call.drive&&!inside()&&!first(call.drive),what=missing?'':deed(),n=call.in.length,title=(inside()?call.route.name:call.name+' aicina: '+call.route.name+' · '+metres(call.route.length))+(call.drive?' · '+call.drive:'')+' · piesakušies: '+n+(call.fill>n?' · ar datoru '+call.fill:''),
   text=(missing?'Nav '+call.drive+' auto':what==='pick'?'Izvēlēties auto':what==='join'?'Piedalīties':what==='go'?call.drive?'Sākt auto izvēli':'Sākt tagad':inside()?n>1||call.fill?'Tu brauc':'Gaidi citus':'Vietu vairs nav')+' · '+left()+' s',key=[title,text,what,busy()].join('|');
  if(key===shown)return;shown=key;$('meetNo').hidden=true;
  $('meetCall').classList.toggle('invitation',!inside());
  $('meetSeconds').textContent=left()+' s';
  $('meetTitle').textContent=title;
  $('meetText').textContent=text;$('meetGo').disabled=!what;$('meetGo').classList.toggle('keyless',!what||busy());$('meetCall').hidden=false;
 }
 function act(){
  if(dare){if(!dare.ask)return false;stakeCard(net.player(dare.who.id));return true}
  if(side){stakeCard(side);return true}
  if(waiting)return false;
  if(tour&&!(call&&inside())){
   if(going||aboard()&&(tour.by!==net.id||tour.in.length<2)||!aboard()&&(tour.in.length>=8||tour.drive&&!first(tour.drive)))return false;
   if(aboard())net.race({t:'rt',no:tour.no,go:1});else{net.race({t:'rt',no:tour.no,in:1});pickCar(tour.drive,studs)}
   return true;
  }
  const what=deed();if(!what)return false;
  if(what==='pick'){showPick();return true}
  if(what==='join'&&call.drive){
   const o=first(call.drive);if(!o)return true;
   preload(o.kind);net.race({t:'rj',no:call.no,kind:o.kind});return true;
  }
  net.race(what==='join'?{t:'rj',no:call.no}:{t:'rg',no:call.no});return true;
 }
 /** `id`: the course that is chosen when the card opens. */
 function open(id){
  // From the results of a drag the same button asks for another one, or answers it.
  if(run?.who&&paused()==='results'){
   const p=net.player(dare?.ask?dare.who.id:run.who.id);return p?stakeCard(p):notify(run.who.name+' vairs nav šeit',3200);
  }
  if(!net.id)return notify('Kopīgajām sacīkstēm vajag savienojumu ar citiem. Izslēdz “Braukt vienam” vai pagaidi brīdi',4200);
  if(call){if(call.pick&&inside())return showPick();if(!inside())act();return panel('')}
  chosen=courses.find(r=>r.id===id)||chosen;$('meetSay').textContent=say();
  const buttons=new Map();
  $('meetCourses').replaceChildren(...courseGroups.flatMap(g=>{const head=document.createElement('h3');head.textContent=g.name+' · '+g.courses.length;return [head,...g.courses.map(r=>{
   const b=document.createElement('button'),name=document.createElement('b'),text=document.createElement('span');
   name.textContent=r.name;text.textContent=metres(r.length)+' · '+(r.laps&&!r.solid?r.laps+' apļi · ':'')+r.about;b.setAttribute('aria-pressed',String(r===chosen));
   b.onclick=()=>{chosen=r;showClass();showFill();if(!$('meetClass').hidden)$('meetClass').scrollIntoView?.({block:'center'});for(const x of buttons.values())x.setAttribute('aria-pressed',String(x===b));map.sketch($('meetMap'),r.p);$('meetSay').textContent=say()};b.append(name,text);buttons.set(r,b);return b;
  })]}));
  const free1=net.mates.filter(open2).sort((a,b)=>a.name.localeCompare(b.name,'lv'));
  $('duelSign').innerHTML=signSVG('ielas',{chosen:true});$('duelNone').hidden=free1.length>0;
  $('duelRows').replaceChildren(...free1.map(p=>{
   const b=document.createElement('button'),name=document.createElement('b'),text=document.createElement('span');
   name.textContent=p.name;text.textContent=carName(p.kind);b.onclick=()=>stakeCard(net.player(p.id));b.append(name,text);return b;
  }));
  $('meet').classList.toggle('only',id===iceRoute.id); // from its own card there is nothing else to choose here
  showClass();showFill();panel('meet');map.sketch($('meetMap'),chosen.p);
  if(chosen.solid||id===iceRoute.id)$('meetClass').scrollIntoView?.({block:'center'});
  else if(id)buttons.get(chosen).scrollIntoView?.({block:'center'});
 }
 const say=()=>abroad(chosen)?'Šī trase ir ziemā. Aicinājumu redz visi, kas tagad brauc, un viņiem ir 30 sekundes, lai pieteiktos. Spēle pati pārslēgsies uz ziemu un pēc tam atpakaļ.':'Izvēlies trasi un aicini. Citiem ir 20 sekundes, lai pieteiktos. '+(chosen.joker?'Šeit auto saduras, un vienā no '+chosen.laps+' apļiem katram jāizbrauc Džokers'+(chosen.joker.penalty?', citādi laikam pieskaita '+chosen.joker.penalty+' s.':'.'):chosen.solid?'Šeit auto saduras. Pēc finiša atgriezīsies Priekulē.':'Auto brauc cits citam cauri.');
 $('meetInvite').onclick=()=>{
  if(abroad(chosen))return callAll(iceClass);
  const m={t:'rn',r:chosen.id,...seats&&{fill:seats}};
  const d=chosen.solid?category:chosen===iceRoute?iceClass:'';
  if(d){
   const o=first(d);if(!o)return;
   m.drive=d;m.kind=o.kind;preload(o.kind);
  }
  net.race(m);panel('');
 };
 $('meetGo').onclick=()=>{$('meetGo').blur();act()};$('meetNo').onclick=()=>{$('meetNo').blur();dare?refuse():getOff()};
 const headline=()=>run.who?'Drags · tu pret '+run.who.name:'Kopīgās sacīkstes · '+run.route.name;
 const seconds=n=>n.toFixed(2).replace('.',',')+' s';
 /** A drag is over: the stake goes to `winner`, or back to both when that is 0. */
 function settle(no,winner){
  const b=held.get(no);if(!b)return;held.delete(no);
  if(b.euro&&winner!==undefined&&(winner===net.id||!winner))bet(winner?2*b.euro:b.euro);
 }
 /** The button for another drag, on the results of the last one. */
 function again(){
  if(paused()!=='results'||$('resultsEvent').textContent!==headline())return;
  $('resultsAgain').hidden=false;$('resultsAgain').textContent=dare?.ask&&dare.who.id===run.who.id?'Revanšs '+(dare.euro?'par '+euro(dare.euro):'bez naudas')+' · '+wait()+' s':'Revanšs';
 }
 function dragResults(){
  const {end,who,race:s,euro:n}=run,mine=s.result?.time,his=run.drivers[0].time;
  $('resultsEasier').hidden=true;$('resultsEvent').textContent=headline();$('resultsGo').textContent='Braukt tālāk';
  $('resultsTitle').textContent=!end?'Tu esi finišā':{won:'Uzvara!',lost:'Zaudēji',even:mine!=null?'Neizšķirts':'Drags nenotika'}[end];
  $('resultsSay').textContent=!end?'Salīdzinām laikus.':mine==null&&his==null?end==='won'?who.name+' padevās.':end==='lost'?'Tu nefinišēji.':'Likme ir atpakaļ pie tevis.':who.name+': '+carName(who.kind);
  $('resultsOrder').replaceChildren(...s.field.map((d,i)=>{
   const li=document.createElement('li'),name=document.createElement('span'),time=document.createElement('span');if(d.me)li.className='me';
   name.textContent=(i+1)+'. '+d.name;time.textContent=d.time!=null?seconds(d.time):end?'līdz finišam '+Math.max(1,Math.round(s.route.length-d.metres))+' m':'';li.append(name,time);return li;
  }));
  $('resultsFacts').replaceChildren(...[['Likme',!n?'bez naudas':!end?euro(n):{won:'+'+euro(n),lost:'−'+euro(n),even:'atmaksāta'}[end]],...(s.lights?.reaction!=null?[['Tava reakcija',seconds(s.lights.reaction)]]:[]),['Tavs 0–100 km/h',s.sprint===null?'netika':seconds(s.sprint)]]
   .flatMap(([a,b])=>{const t=document.createElement('dt'),d=document.createElement('dd');t.textContent=a;d.textContent=b;return [t,d]}));
  again();
 }
 function results(){
  if(run.who)return dragResults();
  const list=run.race.field,place=1+list.findIndex(d=>d.me),me=list[place-1],on=list.filter(d=>d.time===undefined).length;
  $('resultsEasier').hidden=true;$('resultsEvent').textContent=headline();$('resultsAgain').hidden=false;$('resultsAgain').textContent='Jaunas sacīkstes';$('resultsGo').textContent=homeward()||'Braukt tālāk';
  $('resultsTitle').textContent=me.time==null?'Neizdevās finišēt':place===1?'Uzvara!':place+'. vieta';
  $('resultsSay').textContent=on?'Vēl trasē: '+on+'. Tabula mainās pati.':'Visi ir galā.';
  resultsOrder($('resultsOrder'),list.map(d=>({me:d.me,name:d.name+(d.bot?' · dators':''),lap:d.lap,time:d.time===undefined?'vēl trasē':d.time===null?'nefinišēja':clock(d.time)})),clock);
  const fine=run.race.result?.penalty;
  $('resultsFacts').replaceChildren(...fine?[['dt','Sods par Džokeru'],['dd','+'+fine+' s']].map(([tag,text])=>{const el=document.createElement(tag);el.textContent=text;return el}):[]);
 }
 /** The players of this race who are still on the road, for the drivers of the computer: the own car has no `id`. */
 function onRoad(mine){
  const on=new Set(mine.drivers.filter(d=>!d.bot&&d.time===undefined).map(d=>d.id)),list=net.others().filter(o=>on.has(o.id));
  if(run===mine&&!mine.over&&mine.race.state!=='done')list.unshift(car);return list;
 }
 function dismiss(){team?.crew.stop();team=null}
 /** Who the drivers of the computer are, [[name,kind,colour]] in the order of their numbers. */
 function introduce(mine,cars){
  mine.drivers.filter(d=>d.bot).forEach((d,i)=>{if(cars[i]){[d.name,d.kind,d.color]=cars[i];preload(d.kind)}});
  if(team?.no!==mine.no)net.bots?.(mine.drivers.filter(d=>d.bot&&d.kind));
 }
 /** From now on this page drives them: from the grid, or from where they were seen last. */
 function takeWheel(mine){
  if(team?.no===mine.no)return;
  dismiss();
  const {route,no,startAt,drivers}=mine,mates=drivers.filter(d=>d.bot),grid=gridOf(route),spec=car.spec||garage().find(o=>o.kind===car.kind)?.spec;if(!spec||!mates.length)return;
  const last=new Map(net.others().map(o=>[o.id,o]));
  if(!mates[0].kind){const cars=pickBots(mates.length,spec,{alike:!!mine.drive});net.race({t:'rb',no,cars});introduce(mine,cars)}
  team={no,crew:crew({route,spec,startAt,level:level(),people:()=>onRoad(mine),picture:()=>net.pictured??now(),send:o=>net.race({t:'rb',no,...o}),
   list:mates.map(d=>{const o=last.get(d.id);return {...d,place:o||grid[d.slot%grid.length],speed:o?.speed||0,metres:o?d.metres:0}})})};
  net.bots?.([]); // the own ones do not come over the network
 }
 return {
  open,paint,callAll,pickCar,
  /** The number of the player who is offered a drag at the moment, or 0. */
  get beside(){return side?.id||0},
  /** The key at the car. True when the invitation took it. */
  enter:()=>!!(call||dare||side||tour)&&!$('meetCall').hidden&&!busy()&&act(),
  /** The connection is gone: the numbers of the players mean nothing any more. A stake comes back, unless he has gone away himself (`own`) after the green light. */
  lost(own=false){
   for(const [no,b] of [...held]){const back=!own||now()<b.startAt;settle(no,back?0:undefined);if(run?.no===no&&run.over){run.end=back?'even':'lost';if(paused()==='results')results()}}
   if(paused()==='bet')panel('');
   closePick();dismiss();call=dare=side=waiting=null;if(!going)tour=null;if(run&&!run.over){const r=run;run=null;r.stop();notify('Savienojums pārtrūka, kopīgās sacīkstes beigušās',4200)}paint()},
  /** What the server says about the races of this town or room. */
  hear(m){
   if(m.t==='rb'&&m.p){if(run?.no===m.no)for(const o of m.p){const d=run.drivers.find(d=>d.id===o[0]);if(d){d.metres=o[8]||0;d.joker=!!o[9]}}return}
   if(m.t==='rr'&&m.end&&run?.no===m.no){dismiss();net.bots?.([])}
   if(m.t==='rt')hearTour(m);
   else if(m.t==='rc'){
    const mine=m.by===net.id,p=net.player(mine?m.to:m.by),route=straights.find(r=>r.id===m.r);if(!p||!route)return;
    // What the open card says no longer holds, and nobody should press yes to something else.
    if(paused()==='bet')panel('');
    dare={no:m.no,first:mine,ask:m.turn===net.id,who:{id:p.id,name:p.name,kind:p.kind},euro:m.e,at:now()+m.left};
    if(dare.ask&&free())sound.detector(1);
   }else if(m.t==='rx'&&(m.no===0||dare?.no===m.no)){
    const d=dare;if(m.no){dare=null;if(card?.answer&&paused()==='bet')panel('')}
    const why={aiznemts:'Šis spēlētājs tagad ir aizņemts',velak:'Šis spēlētājs tikko atteicās. Pamēģini pēc brīža',ne:d?.who.name+' šoreiz atteicās',atsauc:d?.who.name+' pārdomāja',laiks:d?.ask?'Laiks atbildēt beidzās':d?.who.name+' neatbildēja'}[m.why];
    if(why&&(!m.no||why!=='Laiks atbildēt beidzās'||free()))notify(why,3600);
   }else if(m.t==='rv'){
    if(call?.no!==m.no||!call.pick||!inside())return;
    call.kind=m.kind;
    if(pending===m.kind)pending=null;
    if(paused()==='racePick'){$('pickHint').textContent='Kad laiks beigsies, startēsi ar atzīmēto auto.';markPick()}
   }else if(m.t==='rn'){
    const route=courses.find(r=>r.id===m.r);
    // Somebody with a newer page drives where this one knows no road yet.
    if(!route){if(unknown!==m.no&&free())notify(m.name+' aicina uz jaunu trasi. Pārlādē lapu, lai to dabūtu',6000);unknown=m.no;return}
    waiting=null;const fresh=call?.no!==m.no,opening=m.pick&&(fresh||!call.pick);
    if(fresh)expand(false);
    call={no:m.no,by:m.by,name:m.name,route,at:now()+m.left,in:m.in,fill:m.fill||0,drive:m.drive,pick:m.pick,kind:m.cars?.[m.in.indexOf(net.id)]};
    if(inside()){
     prepare(route,car,{ms:3});if(fresh&&route===iceRoute)studs();
     if(opening){pending=null;preload(call.kind);showPick()}
    }else closePick();
    if(fresh&&(m.by===net.id||free())&&!paused())sound.detector(1);
   }else if(m.t==='rx'){if(call?.no!==m.no)return;const mine=inside(),picking=call.pick;if(mine&&call.route===iceRoute)unasked();call=null;closePick();if(mine&&m.why)notify(picking?'Sacīkstēm vajag vismaz divus braucējus.':'Šoreiz neviens nepieteicās. Pamēģini vēlreiz, kad ir vairāk spēlētāju',4200)}
   else if(m.t==='rs'){
    if(call?.no===m.no){closePick();call=null}
    const who=dare?.no===m.no?dare.who:null;if(who)dare=null;
    const slot=m.in.findIndex(p=>p[0]===net.id),route=(who?straights:courses).find(r=>r.id===m.r);if(slot<0||!route)return;
    if(m.drive){
     const kind=m.in[slot][2];
     if(!eligible(m.drive).some(o=>o.kind===kind)||!choose(kind)){
      net.race({t:'rq',no:m.no});notify('Ar izvēlēto auto šobrīd nevar startēt',3600);return;
     }
    }
    dismiss();net.bots?.([]);
    // The drivers of the computer stand behind the players. Their names follow at once from the page that drives them.
    const drivers=[...m.in.filter(p=>p[0]!==net.id).map(([id,name])=>({id,name,metres:0,time:undefined})),...(m.bots||[]).map((id,i)=>({id,name:'Dators',bot:true,slot:m.in.length+i,metres:0,time:undefined}))],no=m.no,startAt=net.when(m.n)??now()+m.left,mine=run={no,route,drivers,over:false,who,startAt,euro:0,drive:m.drive};
    if(who){mine.euro=-bet(-m.e)||0;held.set(no,{euro:mine.euro,startAt})}
    mine.race=groupRace({route,slot,drivers,startAt,bots:()=>team?.no===no?team.crew:null,crowd:()=>net.others(),picture:()=>net.pictured??performance.now(),tell:o=>net.race('time' in o?o.time===null?{t:'rq',no}:{t:'rf',no,s:o.time,...o.penalty&&{e:o.penalty},...o.lap&&{l:o.lap}}:{t:'rm',no,m:o.metres,...o.joker&&{j:1},...o.lap&&{l:o.lap}})});
    // `stop`: takes him out of the race on the screen. `left`: he has given up himself.
    mine.stop=start({race:mine.race,route,quiet:!!who,stake:mine.euro,left(){if(!mine.over){mine.over=true;dismiss();net.bots?.([]);net.race({t:'rq',no});if(run===mine)run=null}},
     over(){mine.over=true;if(mine.race.result?.time)finished(route,mine.race.result.time);results();panel('results');paint()}});
    if(!mine.stop){run=null;net.race({t:'rq',no})}
    else if(m.wheel===net.id)takeWheel(mine);
   }else if(m.t==='rr'&&m.end&&held.has(m.no)&&run?.no!==m.no){
    // He has given up himself.
    const {euro:n}=held.get(m.no);settle(m.no,m.w);if(n)notify(m.w?'Tu padevies, likme '+euro(n)+' zaudēta':'Likme '+euro(n)+' ir atmaksāta',4200);
   }else if(run?.no===m.no){
    if(m.t==='rb'){
     if(m.wheel===net.id)takeWheel(run);
     else if(m.wheel&&team){dismiss();introduce(run,run.drivers.filter(d=>d.bot).map(d=>[d.name,d.kind,d.color]))}
     else if(m.cars)introduce(run,m.cars);
    }
    else if(m.t==='rm'){const d=run.drivers.find(d=>d.id===m.id);if(d){d.metres=m.m;if(m.j)d.joker=true}}
    else if(m.t==='rr'){
     for(const [id,,time,lap] of m.in){const d=run.drivers.find(d=>d.id===id);if(d){d.time=time==='on'?undefined:time;d.lap=lap}}
     if(m.end&&run.who&&!run.end){run.end=m.w===net.id?'won':m.w?'lost':'even';settle(m.no,m.w);if(run.end==='won')sound.win();if(run.over&&paused()!=='results')notify(run.end==='won'?'Uzvara pret '+run.who.name+'!':run.end==='lost'?'Zaudēji pret '+run.who.name:'Neizšķirts',4200)}
     // The minute after the first one is up, or the other one of a drag is home, and he is still on the way.
     if(m.end&&!run.over&&run.race.state!=='done'){run.over=true;run.race.result={time:null};run.stop();results();panel('results')}
     else if(run.over&&paused()==='results'&&$('resultsEvent').textContent===headline())results();
    }
   }
   paint();
  }
 };
}
