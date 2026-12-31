// What the engine of a player does, in one whole number for the others: they hear the real revs, the hard cut and the
// shots. It shares the flags of a pose in net.js, whose lowest three bits are the brakes, the handbrake and a shot
// just now. An older page sends only those and reads only those.
import {roadSpecs as specs} from './specs.js';
import {piped} from './engine-sound.js';
const STEP=50,clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
/** One more flag of a pose, above the word: he was just put back on the course and nobody hits him, see spare() in contact.js. */
export const SPARED=1<<24;
/** And one more: he stands in a burnout, the driven wheels spin. How fast follows from the revs in first gear. */
export const BURNS=1<<25;
/** `spec` and `tune` are those of the own car, `shots` how many have gone off so far and `force` the strength of the last. */
export function engineWord(e,spec,tune,{shots=0,force=0,paused=false}={}){
 const parts=(piped(tune)?16:0)|(tune?.kompresors?32:0)|(tune?.konuss?64:0)|(shots&3)<<7|Math.round(clamp(force,0,1)*7)<<9;
 if(!e||!spec)return parts;
 const {idle,limiter}=spec.engine,cut=!paused&&e.limiting&&!limiter?.soft;
 // An idling engine always says the same, so that a parked car stays silent on the network.
 const calm=paused||e.rpm<idle*1.15&&e.throttle<.1,revs=clamp(Math.round((calm?idle:e.rpm)/STEP),1,255);
 // Without fuel the load is gone for a moment, but the foot is still down.
 return parts|(cut?8:0)|revs<<12|Math.round((calm?0:cut?1:clamp(e.load,0,1))*15)<<20;
}
/** The word read again: {popping,spared,shots,force,tune,revs}. Without `revs` ({rpm,load,cutting}) the page of the other is an older one. */
export function readWord(word,kind){
 const n=word>>>12&255,S=specs[kind],E=S?.engine;
 return {popping:!!(word&4),...word&SPARED&&{spared:true},...word&BURNS&&n&&S?{burns:true,gas:1,spin:n*STEP*Math.PI/30/(S.gearbox.ratios[0]*S.gearbox.final)*S.wheel.radius}:{},...n&&E?{shots:word>>>7&3,force:(word>>>9&7)/7,tune:{izputejs:!!(word&16),kompresors:!!(word&32),konuss:!!(word&64)},
  revs:{rpm:clamp(n*STEP,E.idle*.6,(E.limiter?.cut||4750)+350),load:(word>>>20&15)/15,cutting:!!(word&8)}}:{}};
}
