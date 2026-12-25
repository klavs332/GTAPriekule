import {car,gates} from './town.js';
import {shops,isRow,row,atRow,spot} from './places.js';
import {garage} from './cars.js';
import {specs} from './specs.js';
import {gain,peak,piped} from './tuning.js';
import {paintOf} from './paints.js';
import {seat} from './garages.js';
// The player's six garages on the screen: driving in, choosing the next car and watching it roll out.
// Whose garage is whose is in career.js, the doors and the cars behind them in garages.js.
const $=id=>document.getElementById(id),shop=shops.find(isRow),{middle,back}=row;
const IN=6.2,OUT=-5; // from here the car counts as inside; where it stops after rolling out
const SHUT=1.5,LIFT=.95,ROLL=2.7; // seconds: the old one is shut in, the next door opens, the car rolls out
const ease=t=>{t=Math.min(1,Math.max(0,t));return t*t*t*(t*(6*t-15)+10)},mix=(a,b,k)=>a.map((n,i)=>n+(b[i]-n)*k);

/** `tools`: {life,host,sound,world,choice,facts,euro,nameOf,fitted} of career-mode.js. */
export function garageMode({life,host,sound,world,choice,facts,euro,nameOf,fitted}){
 const doors=world.services.boxes,{notify,panel}=host,boxes=life.state.boxes;
 let film=null;
 doors.moved=open=>sound.door(open);
 const heading=nose=>shop.dir+(nose?0:Math.PI);
 function pose(u,v,nose,speed=0){const [x,z]=spot(shop,u,v);Object.assign(car,{x,z,dir:Math.atan2(Math.sin(heading(nose)),Math.cos(heading(nose))),speed,steer:0,slip:0,turn:0,spin:0,gas:0,braking:false,locked:false,phys:null})}
 const taken=i=>!!boxes[i]&&boxes[i].kind!==car.kind;
 /** Shows every car as it is now and shuts the way into the garages that are taken. */
 function sync(){
  cancel();
  doors.set(boxes.map(b=>{if(!b)return null;const {color,rust}=life.look(b.kind);return {...b,away:b.kind===car.kind,color,rust:Math.round(rust*50)/50}}));
  gates.forEach((g,i)=>{g.open=!taken(i)});
  // The car was changed in the menu while it stood in a garage: that one is taken now.
  const p=atRow(car.x,car.z);if(p&&p.v>1.2&&p.v<back&&taken(p.i))pose(middle(p.i),OUT,false);
 }
 function cancel(){if(film){film=null;car.speed=0;car.phys=null}doors.hold=doors.shot=null}
 const where=()=>{const p=atRow(car.x,car.z);return p&&p.v>-2.2&&p.v<back?{...p,inside:p.v>IN}:null};
 /** What the player reads at the garages: {shop,text}, null elsewhere. */
 function prompt(){
  const p=where();if(!p)return null;
  const n=p.i+1+'. garāža';
  return {shop,text:p.inside?'Atstāt auto · '+n:taken(p.i)?'Paņemt: '+nameOf(boxes[p.i].kind):n+(boxes[p.i]?' ir šim auto':' ir brīva')+' · brauc iekšā'};
 }
 function enter(){
  const p=where();
  if(!life.has(car.kind))return notify('Garāžā var likt tikai savu auto',3200);
  if(p&&!p.inside&&taken(p.i))return drive(boxes[p.i].kind);
  if(!p?.inside)return list();
  if(!life.park(car.kind,p.i,Math.cos(car.dir-shop.dir)>0))return;
  sync();
  if(life.cars.length>1)return list(true);
  notify(p.i+1+'. garāža tagad ir tava. Tev vēl nav cita auto, ar ko braukt tālāk',4600);
 }
 /** Power, parts, colour, rust and fuel of a car, all of it as the player left it. */
 function about(kind){
  const t=life.fitted(kind),own=life.car(kind),list=[];
  if(own)list.push(Math.round(peak(specs[kind]).ps*(1+gain(t)))+' ZS',fitted(t),t.kompresors&&'kompresors',t.pilnpiedzina&&'4Motion');
  list.push(piped(t)&&'taisnais izpūtējs',paintOf(t.krasa)?.name||'rūpnīcas krāsa',t.rusa>=1&&'rūsa '+Math.round(t.rusa)+' %',own&&'bākā '+Math.round(t.fuel)+' l');
  return list.filter(Boolean).join(' · ');
 }
 function list(leaving=false){
  const box=$('offers');$('shopKind').textContent=shop.name;$('shopName').textContent=leaving?'Ar ko brauksi tālāk?':'Tavas garāžas';
  $('shopSay').textContent=leaving?nameOf(car.kind)+' paliek '+(life.boxOf(car.kind)+1)+'. garāžā tieši tāds, kāds ir.':'Iebrauc brīvā garāžā un atstāj auto, vai paņem kādu no saviem.';
  box.replaceChildren();
  const offer=(kind,side)=>{
   const colour=paintOf(life.fitted(kind).krasa)?.color||garage.find(g=>g.id===kind).color;
   choice(box,{title:nameOf(kind),text:kind===car.kind?leaving?'Tikko iebrauca':'Tagad brauc ar šo':about(kind),side,disabled:kind===car.kind,act:()=>drive(kind)});
   if(colour)box.lastChild.style.borderLeft='6px solid '+colour;
  };
  boxes.forEach((b,i)=>b?offer(b.kind,i+1+'. garāža'):choice(box,{title:'Brīva',text:'Te var iebraukt',side:i+1+'. garāža',disabled:true}));
  for(const kind of life.cars)if(life.boxOf(kind)<0)offer(kind,kind===car.kind?'':'ārā');
  facts('shopFacts',[['Garāžās',boxes.filter(Boolean).length+' no '+boxes.length],['Tavi auto',String(life.cars.length)]]);
  panel('shop');
 }
 /** Out of one car and into another. The first one is shut into its garage, the other rolls out of its own. */
 function drive(kind){
  const old=car.kind,to=life.boxOf(kind),nose=to>=0&&boxes[to].nose;
  if(kind===old||!life.has(kind))return;
  const from=life.house(old,to);
  host.choose(kind);
  if(car.kind!==kind)return sync();
  const rolls=to>=0&&from!==to;
  if(from<0&&!rolls)return; // all six are taken and neither car has one: changed on the spot
  const place=rolls?[middle(to),seat(kind,nose),nose]:[middle(from)<0?5.4:-5.4,-3.3,false];
  pose(...place);world.reset(false);
  doors.now(from);for(let i=0;i<row.count;i++)doors.snap(i,i===from?1:0);
  film={from,to:rolls?to:-1,nose,old,kind,t:0,start:place[1]};show(0);
  notify(nameOf(old)+' paliek '+(from+1)+'. garāžā. Tālāk brauc '+nameOf(kind),4200);
 }
 /** Sets the doors, the car and the camera for this moment of the film. */
 function show(speed){
  const {from,to,t,nose,start,old}=film,hold=Array(row.count).fill(0),first=doors.frame(middle(from),seat(old,boxes[from].nose));
  if(t<.25)hold[from]=1;
  if(to<0)doors.shot=first;
  else{
   if(t>SHUT)hold[to]=1;
   const v=start+(OUT-start)*ease((t-SHUT-LIFT)/ROLL),next=doors.frame(middle(to),v),k=ease((t-SHUT+.25)/1.1);
   pose(middle(to),v,nose,speed);doors.shot={from:mix(first.from,next.from,k),to:mix(first.to,next.to,k)};
  }
  doors.hold=hold;
 }
 /** One step of the film; false when none is on. */
 function step(dt){
  if(!film)return false;
  const {to,start,nose}=film,length=to<0?SHUT+.1:SHUT+LIFT+ROLL,way=t=>ease((t-SHUT-LIFT)/ROLL)*(start-OUT),before=way(film.t);
  film.t+=dt;
  if(film.t>=length){film.t=length;if(to>=0)show(0);cancel();return true}
  show(to<0?0:(way(film.t)-before)/dt*(nose?-1:1));return true;
 }
 function skip(){
  if(!film)return;
  const {from,to,nose}=film;if(to>=0)pose(middle(to),OUT,nose);
  cancel();doors.snap(from,0);world.reset(false);
 }
 return {sync,cancel,prompt,enter,step,skip,get moving(){return !!film}};
}
