import {car,gates} from './town.js';
import {shops,isRow,row,atRow,spot} from './places.js';
import {garage} from './cars.js';
import {specs} from './specs.js';
import {gain,peak,piped} from './tuning.js';
import {paintOf,neonOf} from './paints.js';
import {seat,YARD} from './garages.js';
// The player's four garages on the screen: looking round from one car to the next, selling one to make room,
// driving in, and watching the chosen car roll out. Whose garage is whose is in career.js, the doors and
// the cars behind them in garages.js.
const $=id=>document.getElementById(id),shop=shops.find(isRow),{middle,back,count}=row;
const IN=6.2,OUT=-5; // from here the car counts as inside; where it stops after rolling out
const SHUT=1.5,LIFT=.95,ROLL=2.7; // seconds: the old one is shut in, the next door opens, the car rolls out
const PAN=.95,SURE=5,READY=.6; // seconds the camera takes to the next garage; how long a sale waits for its second press; when he seems to stay
const ease=t=>{t=Math.min(1,Math.max(0,t));return t*t*t*(t*(6*t-15)+10)},mix=(a,b,k)=>a.map((n,i)=>n+(b[i]-n)*k);
const blend=(a,b,k)=>({from:mix(a.from,b.from,k),to:mix(a.to,b.to,k)});

/** `tools`: {life,host,sound,world,euro,nameOf,fitted} of career-mode.js. */
export function garageMode({life,host,sound,world,euro,nameOf,fitted}){
 const doors=world.services.boxes,{notify}=host,boxes=life.state.boxes;
 let film=null;
 // While he looks round: `at` is the garage, past the last one a car that waits outside. `back` is the car as it
 // was before, `swap` the waiting car that needs a garage, `sure` what the next press sells.
 let show=null;
 doors.moved=open=>sound.door(open);
 const heading=nose=>shop.dir+(nose?0:Math.PI);
 function pose(u,v,nose,speed=0){const [x,z]=spot(shop,u,v);Object.assign(car,{x,z,dir:Math.atan2(Math.sin(heading(nose)),Math.cos(heading(nose))),speed,steer:0,slip:0,turn:0,spin:0,gas:0,braking:false,locked:false,phys:null})}
 const taken=i=>!!boxes[i]&&boxes[i].kind!==car.kind;
 const look=kind=>{const {color,rust,neon,height}=life.look(kind);return {color,neon,height,rust:Math.round(rust*50)/50}};
 /** Every car as it is now. The way into the garages that are taken is shut. */
 function fill(){
  doors.set(boxes.map(b=>b&&{...b,away:b.kind===car.kind,here:!!show&&b.kind===car.kind,...look(b.kind)}));
  gates.forEach((g,i)=>{g.open=!taken(i)});
 }
 function sync(){
  if(show)return fill();
  cancel();fill();
  // The car was changed in the menu while it stood in a garage: that one is taken now.
  const p=atRow(car.x,car.z);if(p&&p.v>1.2&&p.v<back&&taken(p.i))pose(middle(p.i),OUT,false);
 }
 function shut(){if(!show)return;show=null;doors.wait(null);world.ahead(null);world.visit(false);$('stalls').hidden=true;$('hud').classList.remove('scene')}
 /** Whatever was on is over; the car stays where it is, or goes where the caller puts it. */
 function cancel(){
  if(show){shut();fill()}
  if(film){film=null;car.speed=0;car.phys=null;world.visit(false)}
  doors.hold=doors.shot=null;
 }
 const where=()=>{const p=atRow(car.x,car.z);return p&&p.v>-2.2&&p.v<back?{...p,inside:p.v>IN}:null};
 /** What the player reads at the garages: {shop,text}, null elsewhere. */
 function prompt(){
  const p=where();if(!p)return null;
  const n=p.i+1+'. garāža';
  return {shop,text:p.inside?'Atstāt auto · '+n:taken(p.i)?'Paņemt: '+nameOf(boxes[p.i].kind):n+(boxes[p.i]?' ir šim auto':' ir brīva')+' · brauc iekšā'};
 }
 function enter(){
  const p=where();
  if(p&&!p.inside&&taken(p.i))return drive(boxes[p.i].kind);
  if(p?.inside&&life.park(car.kind,p.i,Math.cos(car.dir-shop.dir)>0))sync();
  open();
 }
 /** Power, parts, colour, rust and fuel of a car, all of it as the player left it. */
 function about(kind){
  const t=life.car(kind),list=[];
  if(t)list.push(Math.round(peak(specs[kind]).ps*(1+gain(t,specs[kind])))+' ZS',fitted(t),t.kompresors&&'kompresors',t.konuss&&'konusa filtrs',t.pilnpiedzina&&(t.blokets?'4Motion 50/50':'4Motion'));
  list.push(piped(t)&&'taisnais izpūtējs',paintOf(t.krasa)?.name||'rūpnīcas krāsa',t.neonkrasa&&'neons: '+neonOf(t.neonkrasa).name,t.gaiss&&'koilas',t.rusa>=1&&'rūsa '+Math.round(t.rusa)+' %','bākā '+Math.round(t.fuel)+' l');
  return list.filter(Boolean).join(' · ');
 }

 // --- looking round
 const kindAt=i=>i<count?boxes[i]?.kind:life.waiting[i-count],places=()=>count+(show.swap?0:life.waiting.length);
 const aim=()=>{
  const kind=kindAt(show.at),u=show.at<count?middle(show.at):YARD;
  return doors.near(u,kind?seat(kind,show.at<count&&boxes[show.at].nose):7.9,kind);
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
 const find=kind=>{const i=life.boxOf(kind),w=life.waiting.indexOf(kind);return i>=0?i:w>=0&&!show?.swap?count+w:0};
 /** Puts the cars, the doors and the words in order after a change. */
 function settle(){
  fill();
  // His own car stands in its garage like the others. One that has none stays out of the picture.
  const own=life.boxOf(car.kind);if(own>=0)pose(middle(own),seat(car.kind,boxes[own].nose),boxes[own].nose);else pose(0,-11.5,false);
  world.reset(false);point();
 }
 /** Opens the door here and shuts the others. */
 function point(){
  const i=show.at,kind=kindAt(i);
  if(i<count)doors.now(i);else doors.wait({kind,nose:false,...look(kind)});
  doors.hold=Array.from({length:count},(_,k)=>k===i?1:0);doors.shot=view();write();
 }
 /** On to the garage `by` places away, round and round. */
 function turn(by){
  if(!show)return;
  const n=places();show.from=view();show.t=0;show.sure=null;show.at=((show.at+by)%n+n)%n;point();
 }
 function write(){
  const {at,swap,sure}=show,kind=kindAt(at),out=life.waiting,own=kind===car.kind,stands=at<count,put=(id,text)=>{$(id).textContent=text};
  put('stallNo',stands?at+1+'. garāža':'Gaida vietu ārā');put('stallName',kind?nameOf(kind):'Brīva garāža');
  put('stallInfo',kind?about(kind):'Te vēl ietilpst viens auto');put('stallMoney',euro(life.state.money));
  put('stallSay',swap?'Garāžās nav vietas. Kuru auto pārdot, lai ieliktu '+nameOf(swap)+'?':out.length?'Garāžas ir tikai '+count+'. Vietu ārā '+(out.length%10===1&&out.length%100!==11?'gaida ':'gaida vēl ')+out.length+' auto: '+out.map(nameOf).join(', '):'');
  $('stallSay').hidden=!$('stallSay').textContent;
  const price=kind?euro(life.resale(kind)):'',go=$('stallGo').firstElementChild,sell=$('stallSell').firstElementChild;
  go.textContent=swap?sure==='go'?'Tiešām pārdot?':'Pārdot par '+price:!kind?'Brīva':stands?own&&show.back.kind===kind?'Atpakaļ uz ceļa':'Braukt':'Ielikt garāžā';
  $('stallGo').disabled=!kind;
  sell.textContent=swap?sure==='sell'?'Tiešām pārdot '+nameOf(swap)+'?':'Pārdot '+nameOf(swap)+' · '+euro(life.resale(swap)):sure==='sell'?'Tiešām pārdot?':'Pārdot · '+price;
  $('stallMore').hidden=!!swap;$('stallSell').hidden=!kind;$('stallSell').disabled=!life.sellable;
  $('stallGo').classList.toggle('sure',sure==='go');$('stallSell').classList.toggle('sure',sure==='sell');
  $('stallDots').replaceChildren(...Array.from({length:places()},(_,i)=>{
   const b=document.createElement('button'),k=kindAt(i);b.textContent=i<count?i+1:'+';b.setAttribute('aria-label',(i<count?i+1+'. garāža':'Ārā')+(k?': '+nameOf(k):', brīva'));
   b.setAttribute('aria-pressed',String(i===at));b.classList.toggle('empty',!k);b.onclick=e=>{e.currentTarget.blur();turn(i-show.at)};return b;
  }));
  $('stalls').dataset.car=kind||'';
 }
 /** The first press asks, the second one within a few seconds sells. */
 function sell(which='sell'){
  if(!show||!life.sellable)return;
  const kind=show.swap&&which==='sell'?show.swap:kindAt(show.at),next=which==='go'?show.swap:null;
  if(!kind)return;
  if(show.sure!==which){show.sure=which;show.left=SURE;return write()}
  const mine=kind===car.kind,paid=life.sell(kind,next);if(!paid)return;
  sound.cash();
  // Out of the car that is gone and into the one that took its garage, or the first there is.
  if(mine)host.choose(kindAt(show.at)||life.cars[0]);
  show.sure=show.swap=null;show.at=Math.min(show.at,places()-1);if(!kindAt(show.at)&&show.at>=count)show.at=0;
  if(!life.waiting.length)doors.wait(null);
  settle();
  notify('Pārdots: '+nameOf(kind)+' · +'+euro(paid)+(next?'. '+nameOf(next)+' tagad stāv garāžā':''),4200);
 }
 /** The golden button: into this car, or on with the sale. */
 function take(){
  if(!show)return;
  if(show.swap)return sell('go');
  const kind=kindAt(show.at);if(!kind)return;
  if(show.at>=count){show.from=view();show.t=0;show.swap=kind;show.at=0;return point()}
  if(kind===car.kind)return leave();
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
  if(show)host.quietGoal(); // he goes on from here
  host.choose(kind);
  if(car.kind!==kind)return sync();
  roll(kind,old);
 }
 function roll(kind,old){
  const to=life.boxOf(kind),from=life.boxOf(old),{nose}=boxes[to],near=show&&view(),start=seat(kind,nose);
  cancel();pose(middle(to),start,nose);world.reset(false);fill();
  // From the picture of this garage its door is open already. Else the old car is seen being shut in first.
  const quick=!!near||from<0;
  if(!quick){doors.now(from);for(let i=0;i<count;i++)doors.snap(i,i===from?1:0)}
  world.visit(true);film={from,to,nose,t:near?SHUT+LIFT*.7:from<0?SHUT:0,start,first:near||(from<0?doors.near(middle(to),start,kind):doors.frame(middle(from),seat(old,boxes[from].nose))),quick};
  film.begin=quick?film.t:SHUT-.25;frame(0);
  if(kind!==old)notify((from<0?'':nameOf(old)+' paliek '+(from+1)+'. garāžā. ')+'Tālāk brauc '+nameOf(kind),4200);
 }
 /** Sets the doors, the car and the camera for this moment of the film. */
 function frame(speed){
  const {from,to,t,nose,start,first,begin,quick}=film,hold=Array(count).fill(0);
  if(!quick&&t<.25)hold[from]=1;
  if(t>=SHUT)hold[to]=1;
  const v=start+(OUT-start)*ease((t-SHUT-LIFT)/ROLL);
  pose(middle(to),v,nose,speed);doors.shot=blend(first,doors.frame(middle(to),v),ease((t-begin)/1.1));doors.hold=hold;
 }
 /** One step of the picture; false when the player drives himself. */
 function step(dt){
  if(show){
   show.t+=dt;doors.shot=view();
   // The car he stays at is built and its shaders made while nothing on the screen moves.
   const kind=show.t>PAN+READY&&!show.swap&&show.at<count&&kindAt(show.at);
   if(kind&&kind!==car.kind&&show.made!==kind){show.made=kind;world.ahead(kind)}
   if(show.sure&&(show.left-=dt)<=0){show.sure=null;write()}
   return true;
  }
  if(!film)return false;
  const {start,nose}=film,length=SHUT+LIFT+ROLL,way=t=>ease((t-SHUT-LIFT)/ROLL)*(start-OUT),before=way(film.t);
  film.t+=dt;
  if(film.t>=length){film.t=length;frame(0);cancel();return true}
  frame((way(film.t)-before)/dt*(nose?-1:1));return true;
 }
 function skip(){
  if(!film)return;
  const {from,to,nose}=film;pose(middle(to),OUT,nose);
  cancel();if(from>=0)doors.snap(from,0);world.reset(false);
 }
 return {sync,cancel,prompt,enter,step,skip,open,leave,key,pad,get moving(){return !!film||!!show},get choosing(){return !!show}};
}
