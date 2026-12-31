// What the key R is for the player: an opponent who is stuck stands on the course again. He does not wait until all is lost, he
// reckons how long it would take him to drive out by himself. When that is more than WAIT seconds in all, he is put back,
// and as with the player only below RESCUE km/h: before that he brakes.
// pilot() in rivals.js asks in every step, so it is the same in the career and in the races of the players.
import {blocked,wrap} from './town.js';
import {RESCUE} from './contact.js';
const STEP=2; // metres between two points of a route
/** Seconds that getting out may take, those he has lost already and those still to come. */
export const WAIT=5;
// On his way is who gets on by so many points of the route. Before SURE seconds without that nobody can tell whether he is stuck at all.
// START: more seconds for whoever begins from a standstill, on the grid or after a rescue. He looks again every LOOK seconds, and twice in a row
// it must be too long. AWAY: so many points further on the last rescue has helped.
// WORTH: with less than this to go he drives on, as starting from a standstill costs him as much.
const PROGRESS=5,SURE=2,START=3,LOOK=.25,AWAY=15,WORTH=2;
// Seconds it still takes him, fitted to a thousand moments of cars put beside the road, turned round and behind fences: whether he stands or crawls
// and how far he has to turn (radians beyond the first) say nearly all, the metres to the road little. Two of 66 whom this gives up would have made it.
const COST={still:3,slow:1,turn:1.2,metre:.06,shut:1};
const clear=(x,z,dir,snow,r=.88)=>[-1.12,0,1.12].every(d=>!blocked(x+d*Math.sin(dir),z-d*Math.cos(dir),r,false,true,snow));

/** Seconds this car still needs until it drives along the route again. `i` is its place there. */
export function needs(car,route,line,i,snow){
 const x=line.x[i],z=line.z[i],dx=car.x-x,dz=car.z-z,across=dx*line.cx[i]+dz*line.cz[i]+line.off[i],far=Math.hypot(dx,dz);
 const off=Math.max(0,line.low[i]-across,across-line.high[i],far-(line.high[i]-line.low[i])),turn=Math.abs(wrap(route.heading(i)-car.dir));
 let shut=false;
 if(off>1)for(let m=1.5;m<far&&!shut;m++)shut=blocked(x+dx*m/far,z+dz*m/far,.6,false,true,snow);
 const speed=Math.abs(car.speed);
 return (speed<1?COST.still:speed<2.5?COST.slow:0)+Math.max(0,turn-1)*COST.turn+off*COST.metre+(shut?COST.shut:0);
}
/** Where he may stand: {x,z,dir,i} on his line or in the middle of the road, with nobody within `ROOM` metres, or null when it is full there.
 * Never further along than he was. Each time it did not help (`again`) he starts further back. In a drag he keeps to his `lane`. */
const ROOM=6,BACK=3,TRIES=20;
export function spotFor(route,line,i,near,{again=0,lane=null,snow}){
 for(let d=again;d<again+TRIES;d++){
  const k=Math.max(0,i-d*BACK),dir=route.heading(k),[mx,mz]=route.track[k],off=lane===null?0:lane-line.off[k];
  for(const [x,z] of [[line.x[k]+line.cx[k]*off,line.z[k]+line.cz[k]*off],...lane===null?[[mx,mz]]:[]])
   if(clear(x,z,dir,snow)&&near.every(o=>Math.hypot(o.x-x,o.z-z)>ROOM))return {x,z,dir,i:k};
 }
 return null;
}
/** Watches over one driver who begins at point `at`. */
export function watcher(route,line,at){
 let mark=at,lost=-START,since=0,sure=0,again=0,free=0,brakes=false; // `free`: past this point the last rescue has helped
 return {
  /** How often he has been put back without getting away from there. */
  get again(){return again},
  /** He has given up but is still too fast to be put back. */
  get brakes(){return brakes},
  /** Every step he drives: is it time to put him back? */
  step(dt,car,i,snow){
   const fast=Math.abs(car.speed)*3.6>=RESCUE;
   if(i>=mark+PROGRESS){mark=i;lost=0;sure=0;brakes=false;if(i>=free)again=0;return false}
   lost+=dt;if(brakes&&!fast){brakes=false;return true}
   if(lost<SURE||(since+=dt)<LOOK)return false;
   since=0;
   const need=needs(car,route,line,i,snow);
   sure=lost+need>WAIT&&(need>WORTH||lost>WAIT)?sure+1:0;
   brakes=sure>1&&fast;return sure>1&&!fast;
  },
  placed(i){if(!again)free=i+AWAY;mark=i;lost=-START;sure=0;brakes=false;again++}
 };
}
