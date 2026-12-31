// A drift contest: a minute and a half or two between the walls on the old airfield, or on the streets, where gravel counts too, most points win. The closer to
// a wall the more they are worth. The opponents have already been: only their points count, and nobody has to load
// or draw their cars. Spectators stand behind the walls, see drift-fans.js. No drawing here. race() in rivals.js has
// the same shape, so career-mode.js runs both the same way.
import {surface} from './town.js';
import {trackOf,clearance,scrape} from './drift-tracks.js';
import {drawn} from './rivals.js';
import {winter} from './season.js';
import {par} from './drift-par.js';
import {levelOf} from './difficulty.js';

export const REST=1.2; // seconds without a slide that end a drift
/** One unbroken drift. Points grow with angle, speed and its length. */
export const chain=()=>({points:0,time:0,rest:0,factor:1});
/** Adds one step to it. True when the drift has just come to its end. */
export function slip(s,dt,car,angle=Math.abs(car.slip)*180/Math.PI,least=3.4,worth=1){
 if(car.speed>least&&angle>9){
  s.time+=dt;s.rest=0;s.factor=Math.min(5,1+Math.floor(s.time/2.5));
  s.points+=dt*Math.min(angle,55)*car.speed*.32*s.factor*worth;
 }else if(s.points&&(s.rest+=dt)>REST)return true;
 return false;
}

/**
 * How far the car slides sideways, in degrees. A car that only turns tightly at walking pace also points
 * away from where its middle goes, but its rear wheels roll. And one that turns hard without sliding
 * swings its tail out while its middle goes straight on. A drift is both, so the smaller one counts.
 */
export const rear=car=>Math.min(Math.abs(car.slip),Math.abs(Math.atan2(car.speed*Math.sin(car.slip)-1.35*(car.turn||0),Math.max(1,car.speed*Math.cos(car.slip)))))*180/Math.PI;
const SLOW=5; // m/s, below this nothing counts in a contest
/**
 * One step of a drift anywhere in the town, true when it has just ended. Tyres that grip point the car
 * away from its way in every tight turn, so without snow only what the rear wheels really slide counts.
 */
export const cruise=(s,dt,car,snow=winter)=>snow?slip(s,dt,car):slip(s,dt,car,rear(car),SLOW);
const KNOCK=1.5; // m/s into a wall: gentler ones only stop the points, a harder one costs most of the drift
const KEPT=.2; // of the points still going on that a crash leaves
const AGAIN=1; // seconds after a crash in which the car bouncing along the wall is still the same crash
/** What the points are worth this many metres from a wall: 1 from five metres on, 4 right beside it. */
export const nearness=gap=>1+3*Math.max(0,1-gap/5)**2;

// What each of them scores: [times what a good driver gets out of the player's own car, but never more than
// this share of what one in a hundred gets], and all of it times `score` of the difficulty. The figures are in drift-par.js, made by tools/drift_par.mjs.
// The last figure is the least: the computer hardly slides the front-driven cars on dry
// asphalt, while short pulls on the handbrake alone give more than this. The street of Justs is short and has no walls, so his is low.
export const SHARE={eduards:[1.2,.8,250],klavs:[2,1,450],
 // The strangers of the ordinary contests, easy at first.
 janka:[.8,.6,250],madara:[1.1,.75,300],rolands:[1.3,.85,400],justs:[1.5,.9,250],marks:[1.4,.8,500],sintija:[1.6,.9,600],donats:[1.8,1,700]};
const TRACK={eduards:'likloci',klavs:'brali',
 janka:'cilpa',madara:'angars',rolands:'likloci',justs:'smilsu',marks:'otradi',sintija:'otradi',donats:'otradi'};
/** `level` is the difficulty, see difficulty.js. A newcomer scores what the one whose `seat` he has would. */
export const score=(id,against,snow=winter,track=TRACK[id],level)=>{
 const [good,rare]=(par[track][against]||par[track].bmw)[snow?1:0],[times,most,least]=SHARE[id];
 return Math.round(Math.max(least,Math.min(rare*most,good*times))*levelOf(level).score/10)*10;
};

export function contest({id,snow=winter,player=null,against=player?.kind||'bmw',level,turn=0}){
 const track=trackOf(id),{walls,marks}=track,n=track.track.length,open=!track.closed,wrap=i=>open?Math.max(0,Math.min(n-1,i)):(i%n+n)%n,near=i=>track.track[wrap(i)];
 const [first]=track.grid();
 const cars=drawn(id,turn).map(r=>({...r,points:score(r.seat||r.id,against,snow,track.id,level)}));
 // `at` counts points of the way since the start, `most` is the farthest so far. Points are only for new
 // road, so nobody collects them by going round in circles. `fresh` is how long ago there was some.
 let run=chain(),points=0,at=0,most=0,fresh=9,lost=0,back=0,touch=0,safe=0,around=[],from=[Infinity,Infinity];
 // Only the walls about him matter; look again every two metres.
 const beside=c=>{if(Math.hypot(c.x-from[0],c.z-from[1])>2){from=[c.x,c.z];around=walls.filter(w=>Math.hypot(w.x-c.x,w.z-c.z)<14)}return around};
 const s={id,drift:true,route:track,grid:first,state:'countdown',count:3,time:0,wrong:false,place:cars.length+1,result:null,cars,left:open?track.length:Infinity,
  /** The finish, if there is one and it is near. */
  get gate(){return open&&s.state==='run'&&s.left<130?{at:near(n-1),dir:track.heading(n-1),last:true,kind:'finish',half:9}:null},
  /** Metres to the nearest wall and what the points are worth there. */
  gap:Infinity,worth:1,
  /** Points that are safe, and the drift that is still going on. */
  get points(){return Math.round(points)},get run(){return run},get at(){return at},
  // The displayed gain must match the change in the rounded total when banked.
  get pending(){return Math.round(points+run.points)-s.points},
  /** What the last crash took from the drift that was going on: {points,time}, or null. The banked points stay. */
  crash:null,
  get field(){return [{me:true,name:'Tu',points:s.points},...cars.map(c=>({name:c.name,points:c.points}))].sort((p,q)=>q.points-p.points||!!p.me-!!q.me)},
  /** For the arrows on the road. */
  get course(){if(s.state==='done')return null;const m=marks[wrap(at)];return {path:track.path,from:m-8,to:m+8,far:42,plain:true}},
  /** Back on the way, facing along it. The drift is lost. */
  back(){run=chain();return [...near(at),track.heading(wrap(at))]},
  step(dt,car,struck=0){
   if(s.state==='countdown'){s.count=Math.max(0,s.count-dt);if(s.count<1e-9){s.count=0;s.state='run'}return 0}
   const hit=scrape(beside(car),car);if(hit)touch=.25;else touch=Math.max(0,touch-dt);
   if(s.state==='done')return hit;
   s.time+=dt;follow(dt,car);
   s.gap=clearance(beside(car),car);s.worth=nearness(s.gap);
   safe=Math.max(0,safe-dt);
   if(Math.max(hit,struck)>KNOCK&&!safe){
    const was=s.pending;run.points*=KEPT;safe=AGAIN;if(was>s.pending)s.crash={points:was-s.pending,time:s.time};
   }
   // Along the wall and touching it the drift lives on, but earns nothing.
   else if(slip(run,dt,car,fresh<1.2&&surface(car).type<(track.town?2:1)?rear(car):0,SLOW,touch?0:s.worth))bank();
   s.place=1+s.field.findIndex(o=>o.me);
   if(open)s.left=track.length-marks[wrap(at)];
   if(s.time>=track.time-1e-6||open&&at>=n-3){
    bank();s.state='done';const order=s.field;s.place=1+order.findIndex(o=>o.me);
    s.result={won:s.place===1,place:s.place,time:s.points,order};
   }
   return hit;
  },
  /** Nobody else is on the airfield. */
  others:()=>[]
 };
 function bank(){points+=run.points;run=chain()}
 function follow(dt,car){
  const find=(from,to,ok=()=>true)=>{let best=Infinity,i=at;if(open){from=wrap(from);to=wrap(to)}for(let k=from;k<=to;k++){const [x,z]=near(k),d=(x-car.x)**2+(z-car.z)**2;if(d<best&&ok(k)){best=d;i=k}}return [i,Math.sqrt(best)]};
  const way=car.dir+car.slip+(car.speed<0?Math.PI:0),facing=i=>Math.cos(track.heading(wrap(i))-way);
  let [i,far]=find(at-9,at+12);
  // He took another way, over a wide place perhaps: look for him on the whole lap.
  lost=far>11?lost+dt:0;if(lost>.6&&Math.abs(car.speed)>2){[i]=find(at-(open?n:n>>1),at+(open?n:n>>1),k=>facing(k)>.4);lost=0}
  at=i;if(at>most){most=at;fresh=0}else fresh+=dt;
  back=Math.abs(car.speed)>3&&facing(at)<-.35?back+dt:0;s.wrong=back>1.2;
 }
 return s;
}
