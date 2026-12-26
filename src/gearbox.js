import {fits} from './dynamics.js';
// Which gear the player wants. null leaves it to the automatic gearbox; otherwise
// -1 is reverse, 0 neutral and 1, 2, … the gears. The clutch and the shift itself are in dynamics.js.
export function gearbox({manual=false,save=()=>{}}={}){
 let on=manual,gear=1,lever=false,seen;
 return {
  get manual(){return on},
  set(value){on=!!value;save(on);gear=1;lever=false},
  /** The car rolled up to its start by itself: the player goes on in the gear it is in. */
  follow(phys,n){seen=phys;gear=n;lever=false},
  /**
   * One frame. `step` is +1, -1 or 0 from paddles, bumpers or keys, `held` the gear an H-pattern
   * shifter stands in (0 between the gears, null without one). Returns {gear, refused}.
   */
  want(car,spec,step=0,held=null){
   if(!on||!spec)return {gear:null,refused:false};
   // A new start or another car begins in first.
   if(car.phys!==seen||!car.phys){seen=car.phys;gear=1}
   if(step)lever=false;else if(held)lever=true;
   if(lever)return {gear:held??0,refused:false};
   let refused=false;
   if(step){
    const next=Math.max(-1,Math.min(spec.gearbox.ratios.length,gear+step));
    if(fits(spec,car.speed,next))gear=next;else refused=true;
   }
   return {gear,refused};
  }
 };
}
