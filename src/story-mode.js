import {car} from './town.js';
import {STARTERS,TOLD} from './career.js';
import {ACTS,drop,steps,tale} from './story.js';
import {spoken} from './voices.js';
import {getz} from './ditch.js';
import {storyRoute} from './routes.js';
import {tanks} from './tuning.js';
import {light,touch} from './device.js';
// The beginning of the game on the screen. What happens when is in story.js, the race itself is
// one of career-mode.js. game.js calls step() while driving, paint() with every frame.
const $=id=>document.getElementById(id);
export const OPENING=['tomasa-leciens','pie-gaismas','getza-logs'],DITCH='gravis',MORNING='atlikums',PAID='atlikums-golfs'; // acted instead of the talk, see film/
const ditch=(()=>{let best=Infinity,at=0;storyRoute.track.forEach(([x,z],i)=>{const d=(x-getz.x)**2+(z-getz.z)**2;if(d<best){best=d;at=i}});return storyRoute.length-(at-storyRoute.first)*2})(); // metres from it to the finish
const ring={x:drop.x,z:drop.z,address:drop.name,p:Array.from({length:20},(_,k)=>[drop.x+drop.r*Math.sin(k*.31416),drop.z-drop.r*Math.cos(k*.31416)])};

/** Two sets with their actors at once are too much for the memory of an iPhone. Then only the first is built while the game loads. */
export const ONE_BY_ONE=light&&touch;

/** `host`: {mode, world, map, sound, film, notify, metres, place, spawn, panel, chosen, describe, tip, ended}. `describe` gives the name of a car and what it can do. `ended` tells whether the guide goes on from here. */
export function storyMode(host){
 const {mode,world,map,sound}=host;let s=null,shown=null,van=false;
 // The browser is silent until the first key or tap. So that nobody misses the first line, that key only starts it.
 let unsaid=false,began=-1e9;
 function speak(){unsaid=false;began=performance.now();$('talkNext').firstChild.data='Tālāk';sound.say(spoken.get(shown))}
 let taken=false; // the first car has been chosen in this telling
 /** The car the story ends in: the one he took, or another when he has sold it since and only hears the story again. */
 const home=()=>{const {life}=mode,{first}=life.state;return life.choosing&&!taken?STARTERS[0]:life.has(first)?first:life.cars[0]};
 let offer=null; // {told,kind} while he chooses his first car
 function swap(kind){world.setCar(kind);car.phys=null;car.spec=null;mode.fit()}
 /** Another car in another place: what the graphics card needs for it is done behind the loading screen. */
 const veil=()=>host.veil?.();
 function goal(on){
  map.mark(on?ring:null);$('mission').hidden=!on;$('missionTime').textContent='';
  if(on){$('missionIcon').setAttribute('href','#box-icon');$('actionIcon').setAttribute('href','#box-icon');$('missionName').textContent=steps.van;$('actionText').textContent=steps.unload}
  else $('action').hidden=true;
 }
 function scene(act){
  world.wreck(act>0);world.sit(false);
  if(act===0){swap(ACTS[0]);mode.tale()}
  else if(act===1){swap(ACTS[1]);host.spawn();veil();goal(true);acted(MORNING)}
  else{goal(false);swap(home());if(!mode.life.choosing)host.chosen(home());host.place(car);veil();world.show(true)}
 }
 /** Vija hands him the load and later the keys. What she says is then heard in the scene, not in the talk. */
 const acted=name=>host.act?.([name],(_,shown)=>{if(shown)s?.pass()});
 const filming=()=>!!host.film?.active;
 /** The scene at the window. Whether he saw all of it or not, the race is next. */
 function show(){
  const list=OPENING.filter(name=>host.film?.ready(name));if(s.act!==0||!list.length)return;
  const over=skipped=>{while(s.line)s.next();if(!skipped)world.sit(true)};
  const next=()=>{
   const name=list.shift();
   host.film.play(name,{done(skipped){
    if(!s)return;
    mode.life.saw(name);if(list.length)return next();
    // What a small phone had no room for beside the first scene is built now, behind a black picture. If that fails, they talk.
    if(ONE_BY_ONE&&name!==OPENING.at(-1))return host.film.act([OPENING.at(-1)],(left,shown)=>{if(!s||!shown)return;mode.life.saw(OPENING.at(-1));over(left)});
    over(skipped);
   }});
  };
  next();
 }
 /** What he sees from the wreck. It ends in black, and the morning after comes out of that. */
 function lie(){
  if(host.film?.ready(DITCH))host.film.play(DITCH,{done(){if(s){mode.life.saw(DITCH);s.pass()}}});
 }
 function next(){
  if(!s?.line||filming())return;
  if(unsaid&&sound.ctx)return speak();
  s.next();
 }
 /** The first cars stand before him one by one. He looks at each before he takes one. */
 function choose(told){
  host.film?.drop();sound.say(null);shown=null;unsaid=false;
  if(s.act<2){mode.quit();goal(false);world.wreck(true);swap(STARTERS[0]);host.spawn();veil()}
  s.pass();s.scene='over';
  offer={told,kind:null};$('talk').hidden=$('skipStory').hidden=true;$('curtain').style.opacity=0;
  $('firstCarFrom').textContent=steps.from;$('firstCarTitle').textContent=steps.pick;
  $('firstCars').replaceChildren(...STARTERS.map(kind=>{
   const b=document.createElement('button'),{name,facts}=host.describe(kind);b.dataset.car=kind;
   for(const [tag,text] of [['b',name],['span',facts]]){const e=document.createElement(tag);e.textContent=text;b.append(e)}
   b.onclick=()=>look(kind);return b;
  }));
  $('firstCar').hidden=false;look(STARTERS[0]);
 }
 /** The car stands between the title and the buttons, so that they never cover it, and the camera goes slowly to and fro. */
 function stand(dt){
  const top=$('firstCar').firstElementChild.getBoundingClientRect().bottom,foot=$('firstCar').lastElementChild.getBoundingClientRect().top,H=innerHeight;
  world.stage({x:0,y:1-(top+foot)/H,w:1,h:Math.max(.2,(foot-top)/H)});world.turnStage(dt);
 }
 function look(kind){
  if(!offer||offer.kind===kind)return;
  offer.kind=kind;if(car.kind!==kind)swap(kind);
  for(const b of $('firstCars').children)b.setAttribute('aria-pressed',b.dataset.car===kind);
 }
 $('firstCarGo').onclick=()=>{
  if(!offer||!mode.life.begin(offer.kind))return;
  const {told}=offer;offer=null;taken=true;$('firstCar').hidden=true;world.stage(null);swap(home());host.chosen(home());end(told);
 };
 function end(told){
  if(mode.life.choosing&&!taken)return choose(told);
  host.film?.drop();
  const act=s.act,missed=!told&&!OPENING.concat(DITCH).every(mode.life.seen),bus=mode.life.car(ACTS[1]);s=null;Object.assign(bus,{fuel:tanks[ACTS[1]],shape:100});shown=null;unsaid=false;sound.say(null);$('talk').hidden=$('skipStory').hidden=true;$('curtain').style.opacity=0;
  $('hud').classList.remove('tale','talking');goal(false);world.wreck(true);mode.life.tell(TOLD);
  if(told)world.show(false);
  else{mode.quit();if(act<2){swap(home());host.chosen(home());host.spawn();veil()}else world.show(false)}
  if(missed)host.notify(steps.recap,11000);
  else if(!host.ended())host.notify(steps.end,6500);
 }
 $('talkNext').onclick=()=>{if(performance.now()-began>450)next()};$('talkSkip').onclick=$('skipStory').onclick=()=>{if(!s)return;host.panel('');end(false)};
 return {
  /** From the act a stored career had reached. */
  begin(act){s=tale(act);taken=false;van=false;$('hud').classList.add('tale');$('skipStory').hidden=false;scene(act)},
  /** When the loading screen goes: the film begins, or they talk. */
  open(){if(s)show()},
  get active(){return !!s},
  /** He is choosing his first car. */
  get choosing(){return !!offer},
  get talking(){return !!s?.line&&!filming()},
  /** The car stands on its brakes. */
  get held(){return !!s&&s.scene!=='drive'},
  /** The Getz is on its way into the ditch, or lies there: nobody drives it and the others drive on. */
  get rolling(){return !!world.crashing||!!s&&s.act===0&&s.scene==='dark'},
  /** The race waits on its grid until everybody has spoken. */
  get waiting(){return !!s&&s.act===0&&s.scene==='talk'&&!world.crashing},
  get goal(){return s?.act===1&&s.scene==='drive'?drop:null},
  next,
  step(dt){
   if(!s)return;
   const what=s.step(dt,{left:mode.left-ditch,slip:world.crashRunUp(Math.abs(car.speed)),away:Math.hypot(car.x-getz.x,car.z-getz.z),crash:world.crashing,goal:Math.hypot(car.x-drop.x,car.z-drop.z),speed:car.speed});
   if(what==='race'){host.notify(steps.race,3400);host.tip('race')}
   else if(what==='slip'){sound.snap();world.crash()}
   else if(what==='crashed'){mode.life.tell(1);lie()}
   else if(what==='unloaded'){goal(false);if(!acted(PAID))sound.win()}
   else if(what==='swap'){mode.quit();scene(s.act)}
   else if(what==='over')end(true);
   if(s?.act===1&&s.scene==='drive'&&!van){van=true;host.tip('van')}
  },
  paint(dt){
   if(!s)return;
   if(!filming())$('curtain').style.opacity=s.black.toFixed(2);
   const line=filming()?null:s.line;$('hud').classList.toggle('talking',!!line||s.scene!=='drive');
   if(offer)return stand(dt);
   if(unsaid&&sound.ctx)speak();
   if(line!==shown){
    shown=line;$('talk').hidden=!line;
    if(line){const [i,n]=s.count;$('talkName').textContent=line[0];$('talkName').hidden=!line[0];$('talkText').textContent=line[1];$('talkText').classList.toggle('thought',!line[0]);$('talkCount').textContent=i+' / '+n}
    sound.say(null);unsaid=!!line&&!sound.ctx&&!sound.failed&&!sound.muted;
    if(line&&!unsaid)sound.say(spoken.get(line));
    $('talkNext').firstChild.data=unsaid?'Klausīties':'Tālāk';
   }
   if(s.act===1&&s.scene==='drive'){
    $('missionInfo').textContent=s.away<drop.r?steps.stop:Number.isFinite(s.away)?host.metres(s.away):'';
    $('action').hidden=!s.hold;$('actionBar').style.transform='scaleX('+Math.min(1,s.hold/drop.seconds).toFixed(3)+')';
   }
  }
 };
}
