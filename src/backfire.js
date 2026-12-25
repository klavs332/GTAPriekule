import {program} from './tuning.js';
// Pops in the exhaust of a petrol car that Gatis has chipped. His program keeps on injecting a little
// after the throttle shuts; pushed hard until then, the exhaust is hot enough to set it alight.
// The state follows the engine's own clock, so it is the same at any frame rate. No drawing here.
const fires=new WeakMap();
export const spits=(spec,t)=>spec?.engine.fuel==='petrol'&&program(t||{})>0;
/** Call once a frame: how strong a pop goes off right now, 0 to 1. Mostly it is 0. */
export function backfire(e,spec,t,random=Math.random){
 if(!e||!spits(spec,t))return 0;
 let s=fires.get(e);if(!s)fires.set(e,s={time:e.time,hot:0,left:0,next:0,force:0});
 const dt=Math.min(.25,Math.max(0,e.time-s.time)),revs=e.rpm/spec.engine.limiter.cut;s.time=e.time;
 // A good second of full throttle at higher revs heats it through; short stabs of the pedal do not.
 if(e.throttle>.6){s.left=0;s.hot=revs>.45?Math.min(1,s.hot+dt/1.1):Math.max(0,s.hot-dt/2);return 0}
 if(e.throttle<.15&&s.hot>.5){
  const keen=t.stage2?1:0;
  s.force=(.5+.5*Math.min(1,Math.max(0,(revs-.4)/.5)))*(.75+.25*s.hot)*(keen?1:.85);
  s.left=2+keen+Math.floor(random()*2);s.next=e.time+.05+random()*.07;s.hot=0;
 }else s.hot=Math.max(0,s.hot-dt/.8);
 if(!s.left||e.time<s.next)return 0;
 if(revs<.28)return s.left=0; // slow revs: nothing left to burn
 const force=s.force*(.75+.25*random());
 s.left--;s.force*=.82;s.next=e.time+.07+random()**2*.38;return force;
}
