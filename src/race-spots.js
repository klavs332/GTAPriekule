import {closest} from './town.js';
import {events} from './career.js';
import {routes,ligoRoute} from './routes.js';
import {trackOf} from './drift-tracks.js';
import {arenas} from './leader.js';
import {kindOf} from './race-kinds.js';
import {meetSpot} from './together.js';
// Where the ordinary races of the career, and E.Z on his own track, wait in the free drive: on the road at the start of each course.
/** Metres from the middle of a start to its ring of light. The car has to stand inside. */
export const RING=6.5;
let made;
/** [{id,kind,event,x,z,dir,night,loose,wide}, …]: `dir` is the way the race goes, `loose` gravel, `wide` the metres of road. */
export function raceSpots(){
 return made??=events.filter(e=>!e.boss||e.id===ligoRoute.id).map(e=>{
  const drift=e.type==='drifts',loose=e.id===ligoRoute.id,{x,z,dir}=drift?trackOf(e.id).grid()[0]:(loose?ligoRoute:arenas[e.id]||routes[e.route||e.id]).start;
  return {id:e.id,kind:kindOf(e),event:e,x,z,dir,night:!!e.night,loose,wide:drift?9:Math.min(9,closest(x,z,true).s?.r.w||7)};
 }).concat(meetSpot);
}
/** The race whose ring the point is in, or undefined. */
export const nearRace=(x,z)=>raceSpots().find(s=>(x-s.x)**2+(z-s.z)**2<RING*RING);
