import {guess} from './nearby.js';
import {roadSpecs as specs} from './specs.js';
import {hostShow,guestShow,crewOf} from './ride-show.js';
// Riding along in the car of another player. Who sits with whom is known to the server (`boarding` in server/server.mjs), this is the page:
// the offer beside a standing car, the question to its driver, and the way the passenger's own car becomes the driver's for as long as he sits in it.
const NEAR=9,SLOW=1,LOST=6,ENTERING=15000; // metres and m/s at which the offer appears, seconds without a word from the driver until the passenger gets out, and ms for which he may be getting in
/** One seat is the driver's, the rest is the same for every car. Nobody rides along on a motor scooter. The server has the same rule. */
export const SEATS=3;
const WHY={aiznemts:'Šis spēlētājs tagad ir aizņemts',pilns:'Šajā auto vairs nav vietas',talu:'Auto ir par tālu vai brauc',ne:'Šoreiz atteica',velak:'Tikko atteica. Pamēģini pēc brīža',laiks:'Neviens neatbildēja'};

/** An engine for the dials and the cabin. It is `off`, so it makes no sound itself: the driver's car is heard as every other one. */
export function dummyEngine(kind){
 const spec=specs[kind],g=guess(spec),engine={rpm:spec.engine.idle,gear:0,shift:0,throttle:0,load:0,boost:0,cutting:false,limiting:false,time:0,events:[],off:true};
 return {engine,step(dt,speed,revs){
  const s=g(dt,speed);engine.time+=dt;engine.gear=speed<-.3?-1:s.gear;
  engine.rpm=revs?.rpm??s.rpm;engine.load=engine.throttle=revs?.load??s.load;
 }};
}

/**
 * `free()` may he get in now, `take(who)` into the car of {id,name,kind,...look}, may return a promise that is false when it did not work,
 * `shared()` the number of the player whose drag is offered in the box at the top: the ride with him is offered there as well, and with nobody else.
 * `back(place)` into his own car again beside {x,z,dir}, or null where nobody knows.
 */
export function passengers({$,net,notify,car,carName,free,paused,take,back,shared=()=>0,sound,racing=()=>false,cars=()=>[],showing=()=>null,course=()=>{},leapt=()=>{},covered=()=>false}){
 let driver=null,asked=null,asks=[],ready=false,silent=0,last=null,motor=null,shown='',side=null,seat='',rows=[];
 const inside=new Map(),since=new Map(); // of the passengers here: the last start they have the picture of, and when they got in
 let told=null,want=null,wantAt=0; // of the passenger himself: what he has told the driver, and the start he has to tell of next
 const now=()=>performance.now(),left=q=>Math.max(1,Math.ceil((q.until-now())/1000));
 const riders=()=>net.mates.filter(p=>p.ride===net.id&&net.id);
 const host=hostShow({send:net.race,riders:()=>riders().map(p=>p.id),cars,showing}),show=guestShow({$,sound,notify,name:()=>driver?.name||'',course});
 function beside(only=shared()){
  if(!net.id||!free()||riders().length||Math.abs(car.speed)>SLOW)return null;
  let best=null,least=NEAR;
  for(const o of net.others()){
   const d=Math.hypot(o.x-car.x,o.z-car.z),p=net.player(o.id);
   if(p&&(!only||only===o.id)&&d<least&&Math.abs(o.speed)<SLOW&&(o.doing||0)<2&&!o.kind.startsWith('vespa')&&specs[o.kind]&&net.mates.filter(m=>m.ride===o.id).length<SEATS){least=d;best=p}
  }
  return best;
 }
 /** Tells the driver when the picture is there. A moment after a new start, so that the car has got there as well. */
 function settle(){
  const i=show.start;if(i!==want){want=i;wantAt=now()}
  if(told!==i&&now()-wantAt>500&&!covered()){told=i;net.race({t:'bw',i})}
 }
 /** Out of the car on this page. The server has said so, or the connection is gone. */
 function end(){
  if(!driver)return;
  const at=ready?last:null,was=ready;driver=null;ready=false;motor=null;last=null;show.clear();net.fellows(rows=[]);if(was)back(at);
 }
 async function begin(id){
  const p=net.player(id);asked=null;if(!p)return net.race({t:'bx'});
  const mine=driver={id,name:p.name};silent=0;last=null;ready=false;told=want=null;
  const ok=await Promise.resolve(take({...p})).catch(()=>false);
  if(driver!==mine){return} // out again while the car was loading
  if(ok===false){driver=null;net.race({t:'bx'});return notify('Neizdevās ielādēt auto',3000)}
  motor=dummyEngine(car.kind);seat=p.kind;ready=true;notify('Tu esi pasažieris · pie stūres '+p.name,3600);
 }
 /** The driver has taken another of his cars, for a race on a circuit perhaps. */
 async function change(){
  const p=net.player(driver.id),mine=driver;if(!p||p.kind===seat)return;seat=p.kind;
  const ok=await Promise.resolve(take({...p})).catch(()=>false);if(driver!==mine)return;
  if(ok===false){net.race({t:'bx'});return notify('Neizdevās ielādēt auto',3000)}
  motor=dummyEngine(car.kind);
 }
 function hear(m){
  if(m.t==='bv'){if(driver)show.hear(m.v);return}
  if(m.t==='bw'){inside.set(m.id,m.i);return paint()}
  if(m.t==='bk'){if(driver)net.fellows(crewOf(rows=(m.new?[]:rows).concat(m.c)));return}
  if(m.t==='b'){
   const p=net.player(m.id);
   if(m.id===net.id){m.in?begin(m.in):end()}
   else if(m.in===net.id){inside.delete(m.id);since.set(m.id,now());asks=asks.filter(q=>q.id!==m.id);if(p)notify(p.name+' iekāpa pie tevis')}
   else if(m.from===net.id&&p)notify(p.name+' izkāpa');
  }else if(m.t==='br'){const p=net.player(m.id);if(p)asks=asks.filter(q=>q.id!==m.id).concat({id:m.id,name:p.name,until:now()+m.left})}
  else if(m.t==='bq')asks=asks.filter(q=>q.id!==m.id);
  else if(m.t==='bn'){asked=null;notify(WHY[m.why]||WHY.aiznemts,3000)}
  paint();
 }
 /** What the box says now: [key, title, the main button, whether it can be pressed, the other button]. */
 function says(){
  side=null;asks=asks.filter(q=>q.until>now()&&net.player(q.id));if(asked&&(asked.until<now()||!net.player(asked.id)))asked=null;
  if(driver)return ['on','Pie stūres '+driver.name,'Izkāpt',true,''];
  if(asks.length)return ['ask',asks[0].name+' grib iekāpt pie tevis','Ielaist · '+left(asks[0])+' s',true,'Nē'];
  if(asked)return ['wait',asked.name,'Gaidi atbildi · '+left(asked)+' s',false,'Atsaukt'];
  const with_=riders();if(with_.length&&racing())return null; // nothing to press in the middle of a race
  const late=with_.find(p=>!inside.has(p.id)&&now()-since.get(p.id)<ENTERING);if(late)return ['host',late.name+' vēl kāpj iekšā…','',false,'Izlaist'];
  if(with_.length)return ['host',(with_.length>1?'Pasažieri: ':'Pasažieris: ')+with_.map(p=>p.name).join(', '),'',false,'Izlaist'];
  side=beside();return side&&['side',side.name+' · '+carName(side.kind),'Iekāpt kā pasažierim',true,''];
 }
 function paint(){
  let s=paused()?null:says();if(s?.[0]==='side'&&shared())s=null;const key=s?s.join('|'):'';if(key===shown)return;shown=key;
  $('rideCall').hidden=!s;if(!s)return;
  const [,title,go,can,no]=s;$('rideTitle').textContent=title;$('rideGo').hidden=!go;$('rideText').textContent=go;$('rideGo').disabled=!can;$('rideGo').classList.toggle('keyless',!can);$('rideCall').classList.toggle('quiet',s[0]==='on');$('rideNo').hidden=!no;$('rideNo').textContent=no;
 }
 /** The key and the main button. */
 function act(){
  if(paused())return;const [what]=says()||[];
  if(what==='on')net.race({t:'bx'});
  else if(what==='ask')net.race({t:'ba',id:asks.shift().id});
  else if(what==='side'){asked={id:side.id,name:side.name,until:now()+20000};net.race({t:'br',to:side.id})}
  paint();
 }
 function no(){
  const [what]=says()||[];
  if(what==='ask')net.race({t:'bn',id:asks.shift().id});
  else if(what==='wait'){asked=null;net.race({t:'bn'})}
  else if(what==='host')for(const p of riders())net.race({t:'bx',id:p.id});
  paint();
 }
 $('meetRide').onclick=()=>{act();$('meetRide').blur()};$('rideGo').onclick=()=>{act();$('rideGo').blur()};$('rideNo').onclick=()=>{no();$('rideNo').blur()};
 return {hear,paint,act,end,/** Whether he could get in with this player now. */offers:id=>!!beside(id),/** Something about a ride is going on, so nothing else is offered. */get talking(){return !!(driver||asked||asks.length)},
  /** He sits in another car: that one is drawn and followed, his own does not exist meanwhile. */
  get on(){return ready},/** Also while that car is still being loaded. */get busy(){return !!driver},get driver(){return ready?driver.id:0},
  /** What the driver races in, see ride-show.js. */
  get race(){return ready?show.race:null},/** How far he is there. */get way(){return ready?show.way:null},/** The driver's side, as often as you like. */host,/** What is on the driver's screen, on that of the passenger. */show:dt=>{if(ready){show.step(dt);settle()}},/** Whether all the passengers have the picture of this start. */arrived:i=>riders().every(p=>inside.get(p.id)===i),
  /** Call once a frame before anything is worked out: puts the car where the driver has it. Returns the driver's car, or null while nothing is heard of him. */
  follow(dt){
   if(!ready)return null;
   const o=net.others().find(o=>o.id===driver.id);
   if(!o){car.speed=0;if((silent+=dt)>LOST){net.race({t:'bx'});end()}return null}
   silent=0;if(last&&Math.hypot(o.x-last.x,o.z-last.z)>60)leapt(last,o);if(net.player(o.id)?.kind!==seat)change();motor.step(dt,o.speed,o.revs);
   Object.assign(car,{x:o.x,z:o.z,dir:o.dir,speed:o.speed,steer:o.steer,slip:o.slip,braking:o.braking,locked:o.hand,gas:0,turn:0,spin:o.spin||0,spared:null,phys:null,body:null,sink:null,engine:motor.engine,wheel:undefined});
   last={x:o.x,z:o.z,dir:o.dir};return o;
  }};
}
