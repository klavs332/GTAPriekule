// What the plate about the police says: how close a call is, and in a chase whether they see the player.
import {LEVELS,LOST} from './police.js';

/** From this heat on the plate shows, and from the second one somebody is already reporting him. */
const SHOWN=30,REPORTED=LEVELS[0]/2;
/** Out of sight for this long before the plate believes it: trees and houses pass by all the time. */
const BLIND=1.5;

/**
 * null when there is nothing to say, otherwise {state,text,more,bar}. `bar` goes from 0 to 1, and
 * more of it is always worse for him: hiding empties it.
 * `metres` writes a distance.
 */
export function badge(patrol,racing,metres){
 if(!patrol.chasing){
  if(racing||patrol.heat<=SHOWN)return null;
  const told=patrol.heat>REPORTED;
  return {state:told?'told':'suspect',text:told?'Tiek ziņots':'Aizdomīgs',more:'',bar:Math.min(1,patrol.heat/LEVELS[0])};
 }
 if(patrol.held>0)return {state:'held',text:'Tiek aizturēts',more:'',bar:patrol.grip};
 // Before the patrol has found him there is nothing to count down yet.
 if(!patrol.seen)return {state:'wanted',text:'Meklēts',more:'',bar:1};
 if(patrol.blind>BLIND)return {state:'wanted',text:'Meklēts',more:Math.max(1,Math.ceil(LOST-patrol.out))+' s',bar:1-patrol.escape};
 return {state:'chase',text:'Pakaļdzīšanās',more:metres(patrol.distance),bar:1};
}
