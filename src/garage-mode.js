import {ROOM} from './career.js';
import {available,loadCar} from './car-assets.js';
import {car,gates} from './town.js';
import {shops,isRow,row,atRow,spot} from './places.js';
import {garage} from './cars.js';
import {specs} from './specs.js';
import {gain,peak,piped} from './tuning.js';
import {styleOf} from './rim-styles.js';
import {paintOf,neonOf} from './paints.js';
import {kitOf} from './kits.js';
import {seat,YARD} from './garages.js';
import {rollOut,CRANK} from './roll-out.js';
// The player's garages on the screen: looking round from one car to the next, selling one to make room,
// driving in, and watching the chosen car roll out. Whose garage is whose is in career.js, the doors and
// the cars behind them in garages.js. The twenty inside spaces are fixed. top is only for the four street entrances.
const $=id=>document.getElementById(id),shop=shops.find(isRow),{middle,back,count}=row;
const IN=6.2,OUT=-5; // from here the car counts as inside; where it stops after rolling out
const SHUT=1.5,LIFT=.95,ROLL=2.7; // seconds: the old one is shut in, the next door opens, the car rolls out
const PAN=.65,SURE=5,READY=.6; // seconds the camera takes to the next garage; how long a sale waits for its second press; when he seems to stay
const ease=t=>{t=Math.min(1,Math.max(0,t));return t*t*t*(t*(6*t-15)+10)},mix=(a,b,k)=>a.map((n,i)=>n+(b[i]-n)*k);
const blend=(a,b,k)=>({from:mix(a.from,b.from,k),to:mix(a.to,b.to,k)});

/** `tools`: {life,host,sound,world,euro,nameOf,fitted} of career-mode.js. */
export function garageMode({life,host,sound,world,euro,nameOf,fitted}){
 const doors=world.services.boxes,{notify}=host,boxes=life.state.boxes;
 const top=Array.from({length:count},(_,i)=>i),doorOf=i=>i%count;
 let film=null,selection=0;
 // While he looks round: `at` is the garage, past the last one a car that waits outside, and at the very end the garage he can have built. `back` is the car as it
 // was before, `swap` the waiting car that needs a garage, `sure` what the next press sells.
 let show=null;
 doors.moved=open=>sound.door(open);
 const heading=nose=>shop.dir+(nose?0:Math.PI);
 function pose(u,v,nose,speed=0){const [x,z]=spot(shop,u,v);Object.assign(car,{x,z,dir:Math.atan2(Math.sin(heading(nose)),Math.cos(heading(nose))),speed,steer:0,slip:0,turn:0,spin:0,gas:0,braking:false,locked:false,phys:null})}
 /** Is another car in garage `i`? */
 const taken=i=>!!boxes[i]&&boxes[i].kind!==car.kind;
 const look=kind=>{const outfit=life.look(kind);return {...outfit,rust:Math.round(outfit.rust*50)/50}};
 /** Every car as it is now. The way into the garages that are taken is shut. */
 function fill(){
  // His own garage is up whenever he drives.
  const own=life.boxOf(car.kind);if(!show&&own>=0)top[doorOf(own)]=own;
  // Nor does a door stay with a garage that was only looked at before it was built.
  if(!show)top.forEach((n,i)=>{if(n>=boxes.length)top[i]=i});
  doors.set(top.map(n=>{const b=boxes[n];return b?{...b,away:b.kind===car.kind,here:!!show&&b.kind===car.kind,...look(b.kind)}:null}),top.map(n=>({no:n+1,free:n<boxes.length?'BRĪVA':'VAR PIRKT'})));
  doors.inventory(boxes.map(b=>b&&{...b,...look(b.kind)}));
  gates.forEach((g,i)=>{g.open=!taken(top[i])});
 }
 function sync(){
  if(show)return fill();
  cancel();fill();
  // The car was changed in the menu while it stood in a garage: that one is taken now.
  const p=atRow(car.x,car.z);if(p&&p.v>1.2&&p.v<back&&taken(top[p.i]))pose(middle(p.i),OUT,false);
 }
 function shut(){if(!show)return;studioOff();overview(false);doors.focus(-1);show=null;doors.wait(null);world.ahead(null);world.visit(false);$('stalls').hidden=true;$('hud').classList.remove('scene')}
 /** Whatever was on is over; the car stays where it is, or goes where the caller puts it. */
 function cancel(){
  selection++;
  if(show){shut();fill()}
  if(film){film=null;car.speed=0;car.phys=null;world.visit(false)}
  doors.hold=doors.shot=null;
 }
 /** The garage he stands at or in, `i` its number and not that of the door. */
 const where=()=>{const p=atRow(car.x,car.z);return p&&p.v>-2.2&&p.v<back?{...p,i:top[p.i],inside:p.v>IN}:null};
 /** What the player reads at the garages: {shop,text}, null elsewhere. */
 function prompt(){
  const p=where();if(!p)return null;
  const n=p.i+1+'. vieta';
  return {shop,text:p.inside?'Atstāt auto · '+n:taken(p.i)?'Angārs · '+nameOf(boxes[p.i].kind):n+(boxes[p.i]?' ir šim auto':' ir brīva')+' · brauc iekšā'};
 }
 function enter(){
  const p=where();
  if(p&&!p.inside&&taken(p.i))return open({kind:boxes[p.i].kind});
  if(p?.inside&&life.park(car.kind,p.i,Math.cos(car.dir-shop.dir)>0))sync();
  open();
 }
 /** Power, parts, colour, rust and fuel of a car, all of it as the player left it. */
 function about(kind){
  const t=life.car(kind),list=[];
  if(t)list.push(Math.round(peak(specs[kind]).ps*(1+gain(t,specs[kind])))+' ZS',fitted(t),t.kompresors&&'kompresors',t.konuss&&'konusa filtrs',(t.pilnpiedzina||t.blokets)&&(t.blokets?'4Motion 50/50':'4Motion'));
  list.push(piped(t)&&'taisnais izpūtējs',paintOf(t.krasa)?.name||'rūpnīcas krāsa',t.buferi&&kitOf(kind,t.buferi).name+' buferi',t.neonkrasa&&'neons: '+neonOf(t.neonkrasa).name,t.gaiss&&'koilas',styleOf(t.dizains)?.name,t.diski&&'diski '+(t.diski>0?'+':'−')+Math.abs(t.diski)+'″',t.rusa>=1&&'rūsa '+Math.round(t.rusa)+' %','bākā '+Math.round(t.fuel)+' l','nobraukti '+Math.floor(life.mileage(kind).total)+' km');
  return list.filter(Boolean).join(' · ');
 }

 // --- looking round
 const kindAt=i=>i<boxes.length?boxes[i]?.kind:show?.swap?undefined:life.waiting[i-boxes.length],places=()=>boxes.length+(show.swap?0:life.waiting.length)+(life.roomPrice===null?0:1);
 /** Is this the garage that is not there yet? */
 const plan=i=>life.roomPrice!==null&&i===places()-1;
 /** The garage behind a door for this place in the round, -1 for a car that waits outside. */
 const garageAt=i=>i<boxes.length?i:plan(i)?boxes.length:-1;
 const aim=()=>{
  const kind=kindAt(show.at),n=garageAt(show.at),u=n<0?YARD:middle(doorOf(n));
  return doors.near(u,kind?seat(kind,!!boxes[n]?.nose):7.9,kind);
 };
 /** The picture right now, on its way from one car to the next. */
 const view=()=>show.from?blend(show.from,aim(),ease(show.t/PAN)):aim();
 /**
  * Takes the player to his garages, at once and from anywhere. `kind` is the car to begin with, else his own;
  * `swap` a new car without a garage: he is asked which one to sell for it.
  */
 function open({kind=car.kind,swap=null}={}){
  if(show)return turn(find(kind)-show.at);
  const back={...car};
  cancel();world.visit(true);show={at:0,t:PAN,from:null,back,swap:life.waiting.includes(swap)?swap:null,sure:null,left:0,way:null,pause:0};
  show.at=show.swap?0:find(kind);
  $('hud').classList.add('scene');$('stalls').hidden=false;settle();
 }
 const find=kind=>{const i=life.boxOf(kind),w=life.waiting.indexOf(kind);return i>=0?i:w>=0&&!show?.swap?boxes.length+w:0};
 /** Puts the cars, the doors and the words in order after a change. */
 function settle(){
  fill();stand();point();
 }
 /** His own car stands in its garage like the others. One that has none, or is below, stays out of the picture. */
 function stand(){
  const own=life.boxOf(car.kind);
  if(own>=0&&top[doorOf(own)]===own)pose(middle(doorOf(own)),seat(car.kind,boxes[own].nose),boxes[own].nose);else pose(0,-11.5,false);
  world.reset(false);
 }
 const studio=$('stallStudio'),wide=$('stallWide');
 function overview(on){doors.wide=on;$('stalls').classList.toggle('overview',on);wide.setAttribute('aria-pressed',String(on))}
 wide.onclick=()=>{wide.blur();if(show){studioOff();overview(!doors.wide)}};
 function studioOff(){
  if(!show.studio)return;
  show.studio=show.posing=false;world.studioCar(null);
  studio.setAttribute('aria-pressed','false');studio.textContent='Studija';
 }
 studio.onclick=()=>{
  studio.blur();
  if(!show)return;
  if(show.studio)return studioOff();
  const kind=kindAt(show.at);
  if(!kind||!available(kind,true))return;
  overview(false);world.studioCar(kind);show.studio=show.posing=true;
  studio.setAttribute('aria-pressed','true');studio.textContent='Gatavo…';
 };
 /** Opens the door here and shuts the others. */
 function point(){
  studioOff();
  selection++;
  const n=garageAt(show.at),i=n<0?-1:doorOf(n),kind=kindAt(show.at);
  wide.hidden=n<0;overview(false);doors.focus(n);doors.wait(i<0?{kind,nose:false,...look(kind)}:null);
  doors.hold=Array(count).fill(0);doors.shot=view();write();
 }
 /** On to the garage `by` places away, round and round. */
 function turn(by){
  if(!show)return;
  const n=places();show.from=view();show.t=0;show.sure=show.due=show.heir=null;show.at=((show.at+by)%n+n)%n;
  point();
 }
 function write(){
  const {at,swap,sure}=show,kind=kindAt(at),out=life.waiting,n=boxes.length,stands=at<n,price1=plan(at)?life.roomPrice:null,put=(id,text)=>{$(id).textContent=text};
  put('stallCapacity','Angārs '+n+'/'+ROOM.most);
  put('stallNo',stands||price1!==null?garageAt(at)+1+'. vieta':'Gaida vietu ārā');put('stallName',kind?nameOf(kind):price1!==null?'Pirkt vietu':'Brīva vieta');
  put('stallInfo',kind?about(kind):price1===null?'Te vēl ietilpst viens auto':'Paplašini angāru par vienu vietu'+(life.state.money<price1?'. Tev pietrūkst '+euro(price1-life.state.money):''));put('stallMoney',euro(life.state.money));
  put('stallSay',swap?'Angārs ir pilns. '+(life.roomPrice===null?'Kuru auto pārdot':'Pērc vietu vai izvēlies, kuru auto pārdot')+', lai ieliktu '+nameOf(swap)+(life.roomPrice===null?'?':''):out.length?'Angārā ir vietas tikai '+n+'. Vietu ārā '+(out.length%10===1&&out.length%100!==11?'gaida ':'gaida vēl ')+out.length+' auto: '+out.map(nameOf).join(', '):'');
  $('stallSay').hidden=!$('stallSay').textContent;
  const price=kind?euro(life.resale(kind)):'',go=$('stallGo').firstElementChild,sell=$('stallSell').firstElementChild;
  go.textContent=show.due==='go'?'Pārdod…':price1!==null?'Pirkt · '+euro(price1):swap?sure==='go'?'Tiešām pārdot?':'Pārdot par '+price:!kind?'Brīva':stands?'Izbraukt':'Ielikt garāžā';
  $('stallGo').disabled=price1!==null?life.state.money<price1:!kind;
  sell.textContent=show.due==='sell'?'Pārdod…':swap?sure==='sell'?'Tiešām pārdot '+nameOf(swap)+'?':'Pārdot '+nameOf(swap)+' · '+euro(life.resale(swap)):sure==='sell'?'Tiešām pārdot?':'Pārdot · '+price;
  $('stallMore').hidden=!!swap;$('stallSell').hidden=!kind&&!swap;$('stallSell').disabled=!life.sellable;
  $('stallGo').classList.toggle('sure',sure==='go');$('stallSell').classList.toggle('sure',sure==='sell');
  $('stallDots').replaceChildren(...Array.from({length:places()},(_,i)=>{
   const b=document.createElement('button'),k=kindAt(i);b.textContent=i<n?i+1:k?'…':'+';b.setAttribute('aria-label',i>=n&&!k?'Pirkt vietu':(i<n?i+1+'. vieta':'Ārā')+(k?': '+nameOf(k):', brīva'));
   b.setAttribute('aria-pressed',String(i===at));b.classList.toggle('empty',!k);b.onclick=e=>{e.currentTarget.blur();turn(i-show.at)};return b;
  }));
  const dots=$('stallDots'),lit=dots.children[at];dots.scrollLeft=lit.offsetLeft-(dots.children[0].offsetLeft||0)-dots.clientWidth/2+lit.offsetWidth/2;
  studio.hidden=!kind;
  studio.disabled=!!kind&&!available(kind);
  $('stalls').dataset.car=kind||'';
 }
 /** The first press asks, the second one within a few seconds sells. */
 function sell(which='sell'){
  if(!show||doors.depart||!life.sellable)return;
  const kind=show.swap&&which==='sell'?show.swap:kindAt(show.at),next=which==='go'?show.swap:null;
  if(!kind)return;
  if(show.due)return;
  // Whoever sells the car he drives gets into another one. That one is made while he thinks it over.
  const mine=kind===car.kind,heir=mine?next||life.waiting[0]||life.cars.find(k=>k!==kind):null;
  if(show.sure!==which){show.sure=which;show.left=SURE;write();if(heir)show.heir=heir;return}
  if(heir&&!(show.made===heir&&world.finished(heir))){show.heir=heir;show.due=which;return write()}
  const paid=life.sell(kind,next);if(!paid)return;
  sound.cash();
  // Out of the car that is gone and into the one that took its garage, or the first there is.
  if(mine)host.choose(kindAt(show.at)||life.cars[0]);
  show.sure=show.swap=null;show.at=Math.min(show.at,places()-1);if(!kindAt(show.at)&&show.at>=boxes.length)show.at=0;
  if(!life.waiting.length)doors.wait(null);
  settle();
  notify('Pārdots: '+nameOf(kind)+' · +'+euro(paid)+(next?'. '+nameOf(next)+' tagad stāv garāžā':''),4200);
 }
 /** One more garage. The car that needs one moves straight in. */
 function build(){
  const price=life.roomPrice,next=show.swap;if(life.addRoom(next)!=='ok')return;
  sound.cash();show.swap=show.sure=null;show.at=boxes.length-1;if(!life.waiting.length)doors.wait(null);
  const kind=kindAt(show.at);settle();
  notify(boxes.length+'. vieta nopirkta · −'+euro(price)+(kind?'. Tajā stāv '+nameOf(kind):''),4200);
 }
 /** The golden button: into this car, on with the sale, or a new garage. */
 function take(){
  if(!show||doors.depart||show.due)return;
  if(plan(show.at))return build();
  if(show.swap)return sell('go');
  const kind=kindAt(show.at);if(!kind)return;
  if(show.at>=boxes.length){show.from=view();show.t=0;show.swap=kind;show.at=0;return point()}
  if(kind===car.kind){host.quietGoal();return roll(kind,kind)}
  drive(kind);
 }
 /** Back to where he came from, or out of the garage when that car has been sold. */
 function leave(){
  if(!show)return;
  if(show.swap&&life.waiting.length&&show.back.kind===car.kind)notify(nameOf(show.swap)+' gaida pie garāžām, kamēr atbrīvosi vietu',4200);
  if(show.back.kind!==car.kind)return roll(car.kind,car.kind);
  const {back}=show;cancel();Object.assign(car,back);world.reset(false);sync();
 }
 /** A key while he looks round, `what` is what it does on the road, see key-binds.js. True if it was used. */
 function key(code,again,what){
  const own={Enter:take,NumpadEnter:take,Space:take,KeyX:()=>sell(),Delete:()=>sell(),KeyG:more,Escape:leave,Backspace:leave}[code];
  const way={ArrowLeft:-1,KeyA:-1,ArrowRight:1,KeyD:1}[code]||!own&&{left:-1,right:1}[what];
  if(way){if(!again||show.t>PAN*.6)turn(way);return true}
  const act=own||{enter:take,garage:leave,pause:leave}[what];
  if(act&&!again)act();return !!act;
 }
 /** The same for one frame of the gamepad: `way` is where it points, `hit` tells of a button. */
 function pad(now,way,hit){
  const first=show.way===null;
  if(way!==show.way){show.way=way;show.pause=now+450;if(!first)step1(way)}else if(way&&now>=show.pause){show.pause=now+700;step1(way)}
  if(first)return;
  if(hit('a'))take();else if(hit('b'))leave();else if(hit('x'))sell();else if(hit('y'))more();
 }
 const step1=way=>{if(way==='left'||way==='right')turn(way==='left'?-1:1)};
 const more=()=>host.season();
 for(const [id,act] of [['stallPrev',()=>turn(-1)],['stallNext',()=>turn(1)],['stallGo',take],['stallSell',()=>sell()],['stallMore',more],['stallBack',leave]])$(id).onclick=e=>{e.currentTarget.blur();act()};

 // --- rolling out
 /** Out of one car and into another. The first one is shut into its garage, the other rolls out of its own. */
 function drive(kind){
  const old=car.kind;if(kind===old||!life.has(kind))return;
  if(!available(kind)){
   const token=++selection,view=show;
   loadCar(kind).then(()=>{
    if(token!==selection||view!==show||old!==car.kind)return;
    const p=where();
    if(show||p&&!p.inside&&boxes[p.i]?.kind===kind)drive(kind);
   },()=>{if(token===selection)notify('Neizdevās ielādēt auto. Mēģini vēlreiz.',3500)});
   return;
  }
  // A quick press can beat the preview. Keep drawing the hangar while the full car is built.
  if(show){
   show.made=kind;
   if(!world.ahead(kind)){doors.depart=kind;return}
   doors.depart=null;
   host.quietGoal();
  }
  host.choose(kind);
  if(car.kind!==kind)return sync();
  roll(kind,old);
 }
 function roll(kind,old){
  const slot=life.boxOf(kind),was=life.boxOf(old),to=doorOf(slot),{nose}=boxes[slot],near=show&&aim(),start=seat(kind,nose);
  // Out of the same door as the old one: that has gone down already.
  const from=was<0||was!==slot&&doorOf(was)===to?-1:doorOf(was);
  cancel();pose(middle(to),start,nose);world.reset(false);fill();
  // When looking round, begin inside with the chosen door shut.
  const quick=!!near||from<0;
  if(!quick){doors.now(from);for(let i=0;i<count;i++)doors.snap(i,i===from?1:0)}
  world.visit(true);film={from,to,nose,t:quick?SHUT:0,start,first:near||(from<0?doors.near(middle(to),start,kind):doors.frame(middle(from),seat(old,boxes[was].nose))),quick};
  film.begin=quick?SHUT+.74:SHUT-.25;film.motor=rollOut(car.spec||specs[kind]);car.engine=film.motor.engine;frame(0);
  if(kind!==old)notify((was<0?'':nameOf(old)+' paliek '+(was+1)+'. vietā. ')+'Tālāk brauc '+nameOf(kind),4200);
 }
 /** Sets the doors, the car and the camera for this moment of the film. */
 function frame(speed){
  const {from,to,t,nose,start,first,begin,quick}=film,hold=Array(count).fill(0);
  if(!quick&&t<.25)hold[from]=1;
  if(t>=SHUT&&!world.changing)hold[to]=1;
  const v=start+(OUT-start)*ease((t-SHUT-LIFT)/ROLL);
  pose(middle(to),v,nose,speed);const outside=doors.frame(middle(to),v);
  // Pull straight through the open gate before swinging to the side.
  if(quick){
   const u=middle(to),k=ease((t-begin)/1.12);
   outside.from[0]=u+(outside.from[0]-u)*ease((k-.35)/.65);
   doors.shot=blend({...first,from:[u+(first.from[0]-u)*(1-ease((t-SHUT)/.76)),...first.from.slice(1)]},outside,k);
  }else doors.shot=blend(first,outside,ease((t-begin)/1.1));
  doors.hold=hold;
 }
 /** Before the steps: take the chosen car when ready, or prepare a replacement for a sale. */
 function prepare(){
  if(!show)return;
  if(doors.depart)return drive(doors.depart);
  const {heir,due}=show;
  if(heir&&!available(heir,true))return;
  if(heir){show.heir=null;if(show.made!==heir){show.made=heir;world.ahead(heir)}}
  else if(due&&world.finished(show.made)){show.due=null;sell(due)}
 }
 /** One step of the picture; false when the player drives himself. */
 function step(dt){
  if(show){
   if(studio.disabled&&available(kindAt(show.at)))studio.disabled=false;
   if(show.posing&&world.posed){show.posing=false;studio.textContent='Studija'}
   show.t+=dt;doors.shot=view();
   // The car he stays at is built and its shaders made while nothing on the screen moves.
   const kind=!doors.wide&&show.t>PAN+READY&&!show.swap&&show.at<boxes.length&&kindAt(show.at);
   if(kind&&kind!==car.kind&&show.made!==kind&&available(kind,true)){show.made=kind;world.ahead(kind)}
   if(show.sure&&!show.due&&(show.left-=dt)<=0){show.sure=null;write()}
   return true;
  }
  if(!film)return false;
  const {start,nose}=film,length=SHUT+LIFT+ROLL,way=t=>ease((t-SHUT-LIFT)/ROLL)*(start-OUT),before=way(film.t);
  // The next door stays shut until the car behind it can be drawn.
  if(!world.changing)film.t+=dt;else if(film.t<SHUT)film.t=Math.min(film.t+dt,SHUT);
  // The old car is shut in and the new one can be drawn: he turns the key.
  if(film.t>SHUT&&!film.key){film.key=true;sound.starter(CRANK)}
  if(film.t>=length){film.t=length;frame(0);cancel();return true}
  const speed=(way(film.t)-before)/dt*(nose?-1:1);
  film.motor.step(dt,speed,film.t>=SHUT+CRANK);frame(speed);return true;
 }
 function skip(){
  if(!film)return;
  const {from,to,nose}=film;pose(middle(to),OUT,nose);
  cancel();if(from>=0)doors.snap(from,0);world.reset(false);
 }
 return {sync,cancel,prompt,enter,prepare,step,skip,open,leave,key,pad,get moving(){return !!film||!!show},get choosing(){return !!show}};
}
