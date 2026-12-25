// Three levels of graphics. Weak phones and iPhones get smaller textures, a shorter view and
// cheaper shadows (light). An ordinary Android phone gets the middle: the full car and houses,
// smooth edges and a longer view, only without the grass blades. Computers get everything.
// ?viegls, ?videjs and ?pilns force a level on any device.
const query=typeof location==='undefined'?'':location.search;
export const touch=typeof matchMedia==='function'&&matchMedia('(pointer:coarse)').matches;
/** The visitor asked their system for less motion: nothing sways in the wind. */
export const calm=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion:reduce)').matches;
// Not "priekule.…": those keys tell game.js that somebody has played here before.
const KEY='priekule-grafika',WEEK=7*864e5;
/** Which level suits the device: 'light', 'medium' or 'full'. */
export function levelFor({query='',touch=false,agent='',memory,cores=0,slow=0,now=0}){
 const forced=/[?&](viegls|videjs|pilns)\b/.exec(query)?.[1];
 if(forced)return {viegls:'light',videjs:'medium',pilns:'full'}[forced];
 if(!touch)return 'full';
 // Safari tells no memory and closes heavy pages, so only Android goes up. Firefox there tells none either.
 if(!/Android/.test(agent)||(memory??4)<4||cores<6)return 'light';
 return now-slow<WEEK?'light':'medium';
}
function tooSlowAt(){try{return Number(localStorage.getItem(KEY))||0}catch{return 0}}
const nav=typeof navigator==='undefined'?{}:navigator;
export const level=levelFor({query,touch,agent:nav.userAgent,memory:nav.deviceMemory,cores:nav.hardwareConcurrency,slow:tooSlowAt(),now:Date.now()});
export const light=level==='light',medium=level==='medium';
/** The first value for a weak phone, the second for an ordinary one, the third for a computer. */
export const pick=(weak,middle,full)=>light?weak:medium?middle:full;

/**
 * Counts driving time under 27 frames a second. After half a minute of it the phone starts with the
 * light graphics for a week. Phones that save power at 30 frames are not counted.
 */
export function slowWatch(remember=()=>{try{localStorage.setItem(KEY,Date.now())}catch{}}){
 let mean=1/60,bad=0,done=false;
 return dt=>{
  if(done||dt<=0||dt>.5)return;
  mean+=(dt-mean)*Math.min(1,dt);
  bad=mean>.037?bad+dt:Math.max(0,bad-dt);
  if(bad>30){done=true;remember()}
 };
}
