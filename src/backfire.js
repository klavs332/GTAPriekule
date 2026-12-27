import {characterOf} from './tuning.js';
// Shots from the exhaust of a petrol car that Gatis has chipped for flames. His program keeps on injecting a little
// after the throttle shuts; pushed hard until then, the exhaust is hot enough to set it alight.
// The state follows the engine's own clock, so it is the same at any frame rate. No drawing here.
const fires=new WeakMap();
export const spits=(spec,t)=>characterOf(spec,t)==='liesmas';
/** How many times it pops: 4 from the red line, 2 from about 5000 rpm in an engine that revs to 6800, 1 or none from lower. */
export const count=revs=>Math.min(4,Math.max(0,Math.round(4-(1-revs)*7.5)));
/** Call once a frame: how strong a pop goes off right now, 0 to 1. Mostly it is 0. */
export function backfire(e,spec,t,random=Math.random){
 if(!e)return 0;
 const limiter=spec?.id==='civic'&&(t?.ecu||t?.stage2);
 if(!limiter&&!spits(spec,t))return 0;
 let s=fires.get(e);if(!s)fires.set(e,s={time:e.time,hot:0,left:0,next:0,first:false,gap:0,force:0,revs:0});
 const dt=Math.min(.25,Math.max(0,e.time-s.time)),revs=e.rpm/spec.engine.limiter.cut;s.time=e.time;
 // A good second of full throttle at higher revs heats it through; short stabs of the pedal do not.
 if(limiter&&s.cut!==e.lastCut&&e.time-e.lastCut<.085){s.cut=e.lastCut;s.left=0;return t.stage2?.84:.64}
 if(!spits(spec,t))return 0;
 if(e.throttle>.6){s.left=0;s.revs=revs;s.hot=revs>.45?Math.min(1,s.hot+dt/1.1):Math.max(0,s.hot-dt/2);return 0}
 if(e.throttle<.15&&s.hot>.5){
  s.force=(.5+.5*Math.min(1,Math.max(0,(s.revs-.4)/.5)))*(.75+.25*s.hot)*(t.stage2?1:.85);
  s.left=count(s.revs);s.first=true;s.gap=.115;s.next=e.time+.05+random()*.07;s.hot=0;
 }else s.hot=Math.max(0,s.hot-dt/.8);
 if(!s.left||e.time<s.next)return 0;
 if(revs<.28)return s.left=0; // slow revs: nothing left to burn
 // The first one is the big one, what follows is uneven: a weak one, then a stronger one again.
 const force=s.force*(s.first?1:.5+.42*random());
 s.left--;s.first=false;
 // Slower and slower: the fewer times the engine turns, the longer until there is enough to go off again.
 s.next=e.time+s.gap*Math.max(.4,revs)**-1.5*(.93+.14*random());s.gap*=1.55;return force;
}
