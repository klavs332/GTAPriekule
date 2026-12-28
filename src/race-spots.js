import {closest} from './town.js';
import {events,seasonal} from './career.js';
import {routes,ligoRoute,iceRoute} from './routes.js';
import {trackOf} from './drift-tracks.js';
import {arenas} from './leader.js';
import {kindOf} from './race-kinds.js';
import {meetSpot} from './together.js';
import {depots} from './deliveries.js';
// Where the ordinary races of the career, and E.Z on his own track, wait in the free drive: on the road at the start of each course. So do the two races with other players, and the depots of deliveries.js, where there is work.
/** Metres from the middle of a start to its ring of light. The car has to stand inside. */
export const RING=6.5;
/** Where the race of the players at Līgo is called: on the way to the paddock, in front of its grid, clear of E.Z. */
const gonkaSpot={id:'gonka',kind:'gonka',event:{id:'gonka',type:'gonka',together:true,course:'ligo5',name:'Līgo gonka'},x:1989,z:-1276.5,dir:.8223,night:false,loose:true,wide:4.7};
/** In summer the start of the race on the ice lies under water, so its ring waits on the road past the quarry. */
const ashore=()=>{const {x,z,s}=closest(iceRoute.start.x,iceRoute.start.z,true);return {x,z,dir:s.dir,wide:Math.min(9,s.r.w),loose:!!s.r.dirt}};
let made;
/** [{id,kind,event,x,z,dir,night,loose,wide}, …]: `dir` is the way the race goes, `loose` gravel, `wide` the metres of road. */
export function raceSpots(){
 return made??=events.filter(e=>!e.away&&(!e.boss||e.id===ligoRoute.id)).map(e=>{
  if(seasonal(e))return {id:e.id,kind:kindOf(e),event:e,night:false,...ashore()};
  const drift=e.type==='drifts',ligo=e.id===ligoRoute.id,course=ligo?ligoRoute:arenas[e.id]||routes[e.route||e.id],track=drift&&trackOf(e.id),{x,z,dir}=drift?track.grid()[0]:course.start,loose=ligo||!drift&&!!course.rough?.[course.first];
  return {id:e.id,kind:kindOf(e),event:e,x,z,dir,night:!!e.night,loose,wide:drift&&!track.town||e.winter?9:Math.min(9,closest(x,z,true).s?.r.w||7)};
 }).concat(meetSpot,gonkaSpot,depots);
}
/** The race whose ring the point is in, or undefined. */
export const nearRace=(x,z)=>raceSpots().find(s=>(x-s.x)**2+(z-s.z)**2<RING*RING);
