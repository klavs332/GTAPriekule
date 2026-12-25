// What a tyre does to the ground under it, without anything drawn: marks.js draws it, feel.js, gamepad.js and
// audio.js let it be felt and heard. Types as in surface(): 0 paved, 1 gravel, 2 grass and earth, 3 ice.
import {surface,town,aabb} from './town.js';
import {near} from './corners.js';
import {gravelAt} from './neighbourhoods.js';
import {pavedAt} from './paving.js';
import {hardGround} from './forecourts.js';
import {centrePads} from './stops-centre.js';
import {gatePads,gateBays} from './stops-gates.js';
import {gravelPads} from './stops-gravel.js';
import {groundPatches} from './clear.js';
import {walks,visualRoads} from './sidewalks.js';
import {gateWalk} from './circle-surface.js';
const clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v;

/** What a painted colour is, by the same differences as in the shader of ground.js. */
export function groundOf(fill){
 const [r,g,b]=[1,3,5].map(i=>parseInt(fill.slice(i,i+2),16));
 if(g-r>5&&g-b>18)return 2;
 if(r-g>=24&&r>125)return 1;
 return r<125&&r-b>28?2:0; // dug earth
}
// surface() knows the roads. Yards, drives and paths are only painted, and nobody tears turf out of a paved yard.
let yards=null;
function survey(){
 yards=near(24);
 const area=(p,type,box=aabb(p))=>yards.add([box[0],box[1]],[box[2],box[3]],0,{p,type,box});
 const line=(p,half,type)=>{for(let i=1;i<p.length;i++)yards.add(p[i-1],p[i],half,{a:p[i-1],b:p[i],half,type})};
 // In the order in which ground.js paints them: the last one shows.
 for(const [k,p] of town.zones)if(k==='parking'||k==='industrial')area(p,0);
 hardGround.forEach((p,i)=>area(p,i===7?1:0));
 for(const p of [...gateBays,...gatePads,...centrePads])area(p,0);
 for(const p of gravelPads)area(p,1);
 for(const {p,w,kind,i} of town.frontPaths)line(p,w/2,kind==='drive'&&i%2===0?1:0);
 for(const {p,fill,box} of groundPatches)area(p,groundOf(fill),box);
 for(const b of town.buildings)if(b.path&&!b.approach)line(b.path,.6,0);
 for(const {p} of walks)area(p,0);
 for(const r of visualRoads)if(r.w<2.4)line(r.p,r.w/2,r.dirt&&!r.paving?1:0);
 area(gateWalk,0);
}
function within(x,z,p){
 let yes=false;
 for(let i=0,j=p.length-1;i<p.length;j=i++){const b=p[i][1],v=p[j][1];if((b>z)!==(v>z)&&x<(p[j][0]-p[i][0])*(z-b)/(v-b)+p[i][0])yes=!yes}
 return yes;
}
/** What is off the road at this point: 2 on a lawn, 0 or 1 in a yard. */
export function yardAt(x,z){
 if(!yards)survey();
 let type=2;
 for(const o of yards.at(x,z)){
  if(o.p){const [a,b,c,d]=o.box;if(x>=a&&x<=c&&z>=b&&z<=d&&within(x,z,o.p))type=o.type;continue}
  const dx=o.b[0]-o.a[0],dz=o.b[1]-o.a[1],t=clamp(((x-o.a[0])*dx+(z-o.a[1])*dz)/(dx*dx+dz*dz||1));
  if((o.a[0]+dx*t-x)**2+(o.a[1]+dz*t-z)**2<o.half**2)type=o.type;
 }
 return type;
}
/**
 * What is really seen at [x,z], where surface() said `s`. Many a side street is painted as gravel after what was
 * seen there, although the map, and with it the grip, has it down as asphalt.
 */
export function seen({type,r,q},x,z){
 if(type===2)return yardAt(x,z);
 if(type>2||!r||q.d>r.w/2+.24||r.k==='airfield')return type;
 return gravelAt(r,z)&&!pavedAt(x,z)?1:type&&!gravelAt(r,z)?0:type;
}
const spot={x:0,z:0};
/** The ground under one wheel: its type, and .5 more on the red gravel of the race track. */
export function footing(x,z){
 spot.x=x;spot.z=z;
 const s=surface(spot),type=seen(s,x,z);
 return type===1&&s.r?.k==='raceway'?1.5:type;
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
