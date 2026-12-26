// Long work cut into small steps, so that the picture goes on in between: a car of another player takes a tenth of a second to build.
// The work is a generator. Every `yield` in it is a place where the game may draw a frame before it goes on.
import {light} from './device.js';

/** All of it at once. */
export function atOnce(steps){let step;do step=steps.next();while(!step.done);return step.value}
const SLICE=light?5:3,GAP=5;let end=-Infinity;
/** Milliseconds left in this frame for what nobody waits for: cars that stand on a lot, in a garage or a yard. All of them share the same few. */
export function left(now=performance.now()){if(now>end+GAP)end=now+SLICE;return Math.max(0,end-now)}
/** What `make(item,i)` makes of each item, one at a step. */
export function*each(list,make){const out=[];for(const [i,item] of list.entries()){out.push(make(item,i));yield}return out}
/**
 * The work at hand: `work(ms)` goes on for about so long and tells whether it is done, `made` is then the result.
 */
export function gradual(steps,clock=()=>performance.now()){
 let done=false,made;
 return {
  get made(){return made},
  work(ms=0){
   const end=clock()+ms;
   while(!done){const step=steps.next();if(step.done){done=true;made=step.value}else if(clock()>=end)break}
   return done;
  }
 };
}
