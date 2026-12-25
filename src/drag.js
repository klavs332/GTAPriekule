// The start and the gear changes of a drag. No drawing here; the race itself is in rivals.js.
import {curve} from './dynamics.js';

/** Seconds of the lights: red for `red` plus up to `luck`, then amber. Two false starts and it is over. */
export const LIGHTS={red:1,luck:1.6,amber:.7,most:2};
/**
 * The set of lights. They come on once the player holds the handbrake, and he drives when he lets
 * go of it, but not before green. `light`: 'wait', 'red', 'amber' or 'green'.
 */
export function tree(random=Math.random){
 let left=0;
 const s={light:'wait',early:0,launched:false,reaction:null,since:0,
  /** Seconds until green. */
  get left(){return left},
  /** `hand` is undefined for a driver without one: he leaves on green. True when the lights have just turned green. */
  step(dt,hand){
   if(s.light==='green'){if(!s.launched){s.since+=dt;if(!hand){s.launched=true;s.reaction=s.since}}return false}
   if(s.light==='wait'){
    if(hand===false)return false;
    s.light='red';left=hand===undefined?3:LIGHTS.red+random()*LIGHTS.luck+LIGHTS.amber;return false;
   }
   if(hand===false){s.early++;s.light='wait';return false}
   left=Math.max(0,left-dt);if(left<=LIGHTS.amber)s.light='amber';
   if(left<1e-9){left=0;s.light='green';if(!hand){s.launched=true;s.reaction=0}return true}
   return false;
  }};
 return s;
}

// The green part of the revs at the lights, as shares of the way from idle to the fuel cut. Four driven
// wheels take almost anything, two begin to spin.
const START={middle:.53,four:.36,rear:.20,front:.17};
/** Engine speeds for the start: {idle,low,high,cut}. Below green the start is only ordinary, above it the wheels spin. */
export function startZone(spec){
 const {idle,limiter:{cut}}=spec.engine,span=cut-idle,wide=START[spec.coupling?'four':spec.drive]/2;
 return {idle,low:idle+span*(START.middle-wide),high:idle+span*(START.middle+wide),cut};
}
export const startGrade=(spec,rpm)=>{const z=startZone(spec);return rpm>z.high?'red':rpm>=z.low?'green':'early'};

/** How long the clutch stays open, as a share of what the gearbox needs in normal driving. */
export const PACE={green:.55,early:2,red:4.5};
const zones=new WeakMap();
/**
 * Engine speeds for changing up from `gear` (0 is first): {low,high,cut}. Green ends where the next gear
 * begins to pull harder than this one, or just before the fuel cut. Null in the last gear.
 */
export function zone(spec,gear){
 if(!zones.has(spec))zones.set(spec,[]);
 const known=zones.get(spec);if(known[gear]!==undefined)return known[gear];
 const E=spec.engine,R=spec.gearbox.ratios,cut=E.limiter.cut;
 if(gear<0||gear>=R.length-1)return known[gear]=null;
 const drop=R[gear+1]/R[gear];let best=cut*.6;
 while(best<cut&&curve(E.torque,best)>curve(E.torque,best*drop)*drop)best+=20;
 // The lower the gear the faster the needle runs, so there green is wider.
 const high=Math.min(best+80,cut-130);
 return known[gear]={low:high-cut*.085/drop,high,cut};
}
export const grade=(spec,gear,rpm)=>{const z=zone(spec,gear);return !z?'early':rpm>z.high?'red':rpm>=z.low?'green':'early'};
