// Drivers of the computer in a race of the players: they take the places on the grid that nobody has wanted. One page drives them all,
// the server names it (`wheel`), and the others see them come over the network like any other player. When that page is gone or
// asleep the server names another one, which goes on from where they were last. The server's half is `drive` in server/server.mjs.
// They are the strangers of rivals.js in cars about as quick as that of the player who drives them. Here is no comeback: with several people on the road there is nobody to wait for.
import {bosses,body,follow,stopwatch,lapLines,rivalSpec,driverOf,bump} from './rivals.js';
import {specs} from './specs.js';
import {field,twins} from './field.js';
import {drive} from './town.js';
import {contacts} from './group-contact.js';
import {winter} from './season.js';
import {engineWord,SPARED} from './engine-word.js';
const STEP=2,TICK=.01; // metres between two points of a route, seconds of one step
const SEND=95,AHEAD=.03,LATE=.1,ASLEEP=150; // ms between two messages, s that they may be before the clock or behind it, ms without a picture until they drive on by themselves
/** How many cars there are to be, for the choice before the invitation. 0: only the players. */
export const FILLS=[0,4,6,8];
const crowd=['ilze','lauksaimnieks','ivo','zane','vietejais','vainodnieks','maiznieks','pensionars','liepajnieks','leisis',
 'mareks','sandra','oskars','baiba','andris','dace','reinis','agnese','jurgis','evita'];
const short=who=>bosses[who].name.replace(/ (no|ar) .*/,'');
const strangerOf=name=>crowd.find(who=>short(who)===name)||crowd[0];
/** `count` of them against the car `spec`, [[name,kind,colour]] as it goes over the network. With `alike` all have its driven wheels, as in a race of one class. */
export function pickBots(count,spec,{alike=false,snow=winter,random=Math.random}={}){
 const rest=[...crowd],who=[];while(who.length<count)who.push(...rest.splice(Math.floor(random()*rest.length),1));
 const turn=Math.floor(random()*1e6),cars=alike?twins('kopa',count,spec,{snow,turn}):field('kopa',who.map(w=>bosses[w].kind),spec,{snow,turn});
 return who.map((w,i)=>[short(w),cars[i].kind,bosses[w].color||'#d8c9a4']);
}
/** The parts with which this kind of car is as quick as `spec`. */
const partsOf=(kind,spec,snow)=>field('kopa',[kind],spec,{snow,only:s=>s===specs[kind]})[0].tune;

/**
 * They at the wheel of this page. `list`: [{id,name,kind,color,place:{x,z,dir},metres,speed,joker,time}], `place` on the grid or where he was last seen.
 * `people()` are the cars of the players who are still on their way, {id,x,z,dir,speed}, the own one without `id`. `send` hears {p} with the poses {l:[id,seconds]} when one has done a better lap, and {f:[id,seconds]} when one is home.
 * The clock is the real one from `startAt`, so they drive on while this page shows a menu.
 */
export function crew({route,list,spec,startAt,send,people=()=>[],level,snow=winter,now=()=>performance.now(),picture=now,random=Math.random}){
 const born=(now()-startAt)/1000;let T=Math.max(0,born),marked=now(),sent=-Infinity;
 const cars=list.map(o=>{
  const {id,name,kind,color,place,metres=0,speed=0}=o,who=strangerOf(name),b={...bosses[who],id:who,kind,color,tune:partsOf(kind,spec,snow),equal:true};
  // At Līgo each takes the Joker in a lap of his own.
  let road=route;
  if(route.joker){const n=route.lapAt(route.length-metres),all=route.joker.routes;road=o.joker?all[Math.max(0,n-2)]:all[Math.min(all.length-1,n-1+Math.floor(random()*(route.laps-n+1)))]}
  const car=body(kind,rivalSpec(b,undefined,snow,level),place);car.speed=speed;
  let at=road.first+Math.round(metres/STEP);
  if(!metres){let best=Infinity;for(let i=0;i<=road.first;i++){const [x,z]=road.track[i],d=(x-place.x)**2+(z-place.z)**2;if(d<best){best=d;at=i}}}
  const loop=road.joker?road.gates.find((g,i)=>road.joker.lapOf(i)===road.joker.lap)?.i:Infinity,made=follow(car,road,driverOf(b,undefined,snow,level),{snow,random,at,level:null});
  if(o.time!=null)made.track.time=o.time;
  // Taken over on the way: nobody here knows when the lap he is in began, so that one does not count.
  const done=lapLines(road).filter(g=>g.i<=at).length;
  return {id,name,kind,color,plate:b.plate,lap:done,watch:stopwatch(metres?NaN:0),best:Infinity,tune:b.tune,car,road,loop,joker:!!o.joker,...made,react:T+.12+random()*.25,touch:route.solid?contacts({now:picture,quiet:true}):null};
 });
 function tick(player){
  T+=TICK;let hit=0;const all=people(),far=all.filter(o=>o.id!==undefined);
  for(const c of cars){
   const {car,track,pilot}=c,home=track.time!==null,near=[...all];for(const o of cars)if(o!==c)near.push(o.car);
   const input=pilot.step(TICK,home?.6:1,near,T>=c.react&&!(home&&pilot.index>=c.road.last+20));
   if(Math.abs(car.speed)>=.01||!input.hand||input.forward){
    drive(TICK,input,undefined,snow,car);
    if(!home&&c.lapped(c.lap)){
     c.lap++;c.watch.over(T);const s=c.watch.laps.at(-1);
     if(s<c.best){c.best=s;send({l:[c.id,Math.round(s*100)/100]})}
    }
    if(!home&&track.over){track.time=T;send({f:[c.id,Math.round(T*100)/100]})}
    if(pilot.index>=c.loop)c.joker=true;
   }
   if(c.touch&&!home)c.touch.step(TICK,car,far);
  }
  if(route.solid)for(let i=0;i<cars.length;i++){
   if(player)hit=Math.max(hit,bump(player,cars[i].car));
   for(let j=0;j<i;j++)bump(cars[j].car,cars[i].car);
  }
  return hit;
 }
 function tell(){
  const t=now();if(t-sent<SEND)return;sent=t;
  send({at:Math.round(Math.min(t,startAt+T*1000)),p:cars.map(({id,car:c,track,joker,tune})=>[id,...[[c.x,100],[c.z,100],[Math.atan2(Math.sin(c.dir),Math.cos(c.dir)),1000],[c.speed,100],[c.steer,100],[c.slip,1000]].map(([v,n])=>Math.round(v*n)/n),
   (c.braking?1:0)|(c.locked?2:0)|(c.spared?SPARED:0)|engineWord(c.engine,c.spec,tune),Math.round(track.metres),+joker])});
 }
 const clock=()=>(now()-startAt)/1000;
 // In a menu, in the background and once the player is home nobody calls step().
 const alone=setInterval(()=>{
  if(now()-marked<ASLEEP)return;
  for(let k=0;k<200&&T<clock();k++)tick(null);
  tell();
 },50);
 return {
  /** With every step of the player's race: {hit}, how hard he touched one of them, m/s. `player` null: they drive through him. */
  step(player){
   marked=now();const to=clock();let hit=0;
   if(to>0){if(T<to+AHEAD)hit=tick(player);for(let k=0;k<3&&T<to-LATE;k++)hit=Math.max(hit,tick(player))}
   tell();return hit;
  },
  stop(){clearInterval(alone)},
  metres:id=>{const c=cars.find(c=>c.id===id);return c&&{metres:c.track.metres,joker:c.joker}},
  /** In the shape of others() in rivals.js. */
  others:()=>cars.map(({id,name,kind,color,plate,tune,car:c})=>({id,name,kind,color,plate,x:c.x,z:c.z,dir:c.dir,speed:c.speed,steer:c.steer,slip:c.slip,braking:c.braking,hand:c.locked,spin:c.spin,gas:c.gas,spared:!!c.spared,engine:c.engine,spec:c.spec,tune,real:c}))
 };
}
