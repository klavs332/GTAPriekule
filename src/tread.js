// What a tyre does to the ground under it, without anything drawn: marks.js draws it, feel.js, gamepad.js and
// audio.js let it be felt and heard. Types as in surface(): 0 paved, 1 gravel, 2 grass and earth, 3 ice.
import {surface} from './town.js';
const clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v;

const spot={x:0,z:0};
/** The ground that is seen under one wheel, and .5 more on the red gravel of the race track. */
export function footing(x,z){
 spot.x=x;spot.z=z;
 const {look,r}=surface(spot);
 return look===1&&r?.k==='raceway'?1.5:look;
}

/**
 * How fast the treads of both axles rub over the ground, m/s: [along, across] in front, then behind.
 * Along is positive when the wheels turn faster than the car goes, across to the right. `out` is reused.
 * Opponents and friends tell less about themselves, so theirs is worked out from the way they go.
 */
export function rubbing(c,axles,spec,out=[0,0,0,0]){
 const v=c.speed,u=v*Math.cos(c.slip||0),w=v*Math.sin(c.slip||0),r=c.turn||0,st=c.steer||0,p=c.phys,R=spec?.wheel?.radius;
 const wf=w-axles[0]*r,wr=w-axles[1]*r; // axles[0] lies ahead and is negative
 out[1]=wf*Math.cos(st)-u*Math.sin(st);out[3]=wr;
 if(p&&R){out[0]=p.wf*R-u;out[2]=p.wr*R-u}
 else{
  const spin=c.gas?c.spin||0:0,all=!!spec?.coupling,drag=c.braking?-.07*u:0;
  out[0]=(spec?.drive==='front'?spin:0)+drag;
  out[2]=(spec?.drive==='front'?all?c.spinRear||spin*.8:0:spin)+drag;
  // The red car knows no wheelspin. Pulling away on loose ground its rear wheels scratch all the same.
  if(!spec&&c.gas&&!c.phys)out[2]+=Math.max(0,2.4-.6*Math.abs(u))*Math.sign(u||1);
 }
 if(c.locked||c.hand)out[2]=-u;
 return out;
}

export const RUBBER=0,GRAVEL=1,TURF=2,CARRIED=3;
/**
 * The mark of one wheel on ground `type`. `slide` is how many metres its tread has rubbed for each metre it moved on
 * (0 rolls, 1 is locked, much more spins on the spot), `rub` how fast in m/s, `load` the soil it carries, 0..1.
 * press: how plain the rolled track is, or how black the rubber; dig: how much is torn up; wide: metres more on each side.
 */
export function imprint(type,slide,rub,load=0,out={}){
 out.sort=type>=3?-1:type>=2?TURF:type>=1?GRAVEL:RUBBER;out.press=out.dig=out.wide=0;
 if(type>=3)return out;
 if(type>=2){
  // The sward holds until the tyre shears it, then the ground opens at once.
  out.press=.55;out.dig=clamp((slide-.09)/.5)*clamp(rub/.9);
  out.wide=.05*out.dig+Math.min(.10,.007*Math.max(0,slide-1));
 }else if(type>=1){
  out.press=.42;out.dig=clamp((slide-.05)/.45)*clamp(rub/.8);
  out.wide=.05*out.dig+Math.min(.09,.006*Math.max(0,slide-1));
 }else{
  out.press=slide>.10?clamp((rub-1.3)/8)*.42+(rub>1.3?.14:0):0;
  if(!out.press&&load>.04){out.sort=CARRIED;out.press=clamp(load*1.15)}
 }
 return out;
}
/** Soil on the tread after `d` metres on ground `type`: turf fills it, everything else wipes it off again. */
export function carry(load,type,dig,d){
 if(type>=2&&type<3)return Math.min(1,load+d*(.02+.45*dig));
 return load*Math.exp(-d/(type>=1?2.5:6.5));
}
