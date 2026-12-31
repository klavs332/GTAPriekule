// Collisions as rigid bodies on the ground: a blow at one point of the car changes its speed and,
// the farther it misses the middle, its spin. Metres, seconds, kilograms and radians.
import {clamp} from './height.js';
import {dimensions} from './vehicle-dimensions.js';
import {roadSpecs as specs} from './specs.js';
const TWIST=.5; // panels crumple between two cars and take part of the turning
const PLAIN={front:2.2,rear:2.2,half:.86},SPIN=3.4; // rad/s, more than a car on its wheels ever turns
export const sizeOf=c=>dimensions[c.kind]||PLAIN;
const weigh=c=>{const M=(c.spec||specs[c.kind])?.mass,kg=M?.kg||1500;return {m:kg,I:M?.yaw||kg*1.6}};
export const massOf=c=>weigh(c).m;
/** How much of the speed comes back: a nudge springs off the bumper, a crash only bends metal. */
export const spring=v=>clamp(.34-.022*v,.08,.34);

/** Speed over the ground [x,z] of the middle of the car. */
export const world=c=>{const d=c.dir+(c.slip||0);return [Math.sin(d)*c.speed,-Math.cos(d)*c.speed]};
export function setWorld(c,vx,vz){
 const f=Math.sin(c.dir),g=-Math.cos(c.dir),u=vx*f+vz*g,w=-vx*g+vz*f,total=Math.hypot(u,w),sign=u<0?-1:1;
 c.speed=sign*total;c.slip=total>.04?Math.atan(w/(Math.abs(u)<1e-4?sign*1e-4:u)):0;
}
/** Speed of the point (rx,rz) from the middle, which also moves because the car turns. */
export function pointSpeed(c,rx,rz){
 const [vx,vz]=world(c),r=c.turn||0;return [vx-r*rz,vz+r*rx];
}
/** 1/kg that a push along (nx,nz) at (rx,rz) meets there. `twist` 0..1: how much of it turns the car. */
const yielding=({m,I},rx,rz,nx,nz,twist=1)=>1/m+twist*(rx*nz-rz*nx)**2/I;
/** A push of (jx,jz) N s at (rx,rz). */
function push(c,jx,jz,rx,rz,twist=1){
 const {m,I}=weigh(c),[vx,vz]=world(c),f=Math.sin(c.dir),g=-Math.cos(c.dir);
 setWorld(c,vx+jx/m,vz+jz/m);
 const turn=twist*(rx*jz-rz*jx)/I;
 c.turn=clamp((c.turn||0)+turn,-SPIN,SPIN);
 // The body lurches on its springs.
 const p=c.phys,S=(c.spec||specs[c.kind])?.suspension;
 if(p&&S){
  p.pitchRate=clamp(p.pitchRate+(jx*f+jz*g)/m*.09,-1.1,1.1);
  p.rollRate=clamp(p.rollRate-(jz*f-jx*g)/m*.11,-1.3,1.3);
 }
}
const SNOW={dense:190,firm:1200,half:.86,twist:.3,crawl:1.6,climb:.85}; // kg/m3 of a ploughed bank, J to press a m3 together, half a car, share of the push that turns it, m/s that are always left, share of the snow under the tail that driven wheels climb over
/** At Gramzda a powered rear axle can catch the bank and kick back towards the ice. */
function rearGrip(c,{volume,rearIce,inX,inZ}){
 const p=c.phys,s=c.spec||specs[c.kind];
 if(rearIce<=volume*.5||c.speed<=0||!c.gas||c.locked||c.braking)return 0;
 if(!(p?.wr>0&&p.nmR>0&&(s.drive==='rear'||s.coupling)))return 0;
 const f=Math.sin(c.dir),g=-Math.cos(c.dir),len=Math.hypot(inX,inZ);
 if(f*inX+g*inZ<=0)return 0; // nose pointing into the bank
 const grip=Math.min(1,p.nmR/(s.wheel.radius*s.mass.kg*2)),bite=Math.min(1,rearIce*4)*grip;
 const into=against(c,-s.mass.b*f,-s.mass.b*g,inX/len,inZ/len,{rub:0,soft:0,twist:.55,left:v=>v*(1-1.22*bite)});
 if(!into)return 0;
 // Only the part of the tyre's motion that can pull the car forward supplies thrust.
 const j=s.mass.kg*bite*Math.min(into*.2,p.wr*s.wheel.radius*.05);
 push(c,j*f,j*g,0,0);
 return rearIce*grip;
}
/**
 * The car ploughs through loose snow: `volume` m3 of it, on average `side` metres to the right of its middle.
 * The snow is carried along, so it takes speed by its mass, and pressing it together takes a little work as well.
 * With one side in the bank the car is drawn towards it. Tail first and under power the wheels climb onto the bank
 * instead of pushing it, in reverse as well as in a slide; locked or braked wheels plough. Below walking pace it always gets through: nobody stays stuck.
 */
export function wade(c,snow){
 let {volume,side}=snow;
 const kicked=snow.rearIce?rearGrip(c,snow):0;
 volume-=kicked||(snow.rear&&c.gas&&!c.locked&&!c.braking?snow.rear*SNOW.climb:0);
 const v=Math.abs(c.speed);if(!(volume>0)||v<=SNOW.crawl)return 0;
 const {m}=weigh(c),lost=Math.min(v-SNOW.crawl,v*(1-Math.exp(-volume*SNOW.dense/m))+volume*SNOW.firm/(m*v));
 const [vx,vz]=world(c),j=-m*lost/v,off=clamp(side,-SNOW.half,SNOW.half);
 push(c,vx*j,vz*j,Math.cos(c.dir)*off,Math.sin(c.dir)*off,SNOW.twist);
 return lost;
}
/** Only the player's car has a list `blows`, from which dents.js bends the bodywork. In car space, z to the rear. */
export function dent(c,rx,rz,nx,nz,speed,slide){
 if(!c.blows||speed<1.5||c.blows.length>15)return;
 const f=Math.sin(c.dir),g=-Math.cos(c.dir);
 c.blows.push({x:-rx*g+rz*f,z:-(rx*f+rz*g),nx:-nx*g+nz*f,nz:-(nx*f+nz*g),speed,slide});
}
/**
 * The car against something that stands. (nx,nz) points from it to the car, (rx,rz) from the middle of the
 * car to the point of contact. `left(v)` is the speed into it that remains, negative when it throws the car back.
 * Returns how fast they met, 0 when they were already parting.
 */
export function against(c,rx,rz,nx,nz,{rub=.35,twist=1,soft=1,left=v=>-spring(v)*v}={}){
 const [vx,vz]=pointSpeed(c,rx,rz),into=-(vx*nx+vz*nz);
 if(into<=1e-6)return 0;
 const w=weigh(c),lost=into-left(into),j=lost/yielding(w,rx,rz,nx,nz,twist);
 // Friction never does more than stop the sliding.
 const tx=-nz,tz=nx,slide=vx*tx+vz*tz,most=rub*j,k=clamp(-slide/yielding(w,rx,rz,tx,tz,twist),-most,most);
 dent(c,rx,rz,nx,nz,lost*soft,slide);
 push(c,j*nx+k*tx,j*nz+k*tz,rx,rz,twist);
 return into;
}

const box=c=>{
 const {front,rear,half}=sizeOf(c),f=Math.sin(c.dir),g=-Math.cos(c.dir),o=(front-rear)/2;
 return {x:c.x+f*o,z:c.z+g*o,f,g,long:(front+rear)/2,half};
};
const reach=(b,x,z)=>b.long*Math.abs(b.f*x+b.g*z)+b.half*Math.abs(b.f*z-b.g*x);
const corners=b=>[[1,1],[1,-1],[-1,-1],[-1,1]].map(([a,s])=>[b.x+a*b.long*b.f-s*b.half*b.g,b.z+a*b.long*b.g+s*b.half*b.f]);
const within=(b,[x,z])=>{const u=x-b.x,v=z-b.z;return Math.abs(u*b.f+v*b.g)<b.long+.04&&Math.abs(v*b.f-u*b.g)<b.half+.04};
/** Where two cars overlap: {nx,nz} from a to b, `over` metres deep, {x,z} the middle of the contact. Null when apart. */
export function overlap(a,b){
 if(Math.abs((a.air?.y||0)-(b.air?.y||0))>1.3)return null; // one flies over the other
 const dx=b.x-a.x,dz=b.z-a.z;if(dx*dx+dz*dz>49)return null;
 const A=box(a),B=box(b),u=B.x-A.x,v=B.z-A.z;let best=null;
 for(const [x,z] of [[A.f,A.g],[-A.g,A.f],[B.f,B.g],[-B.g,B.f]]){
  const d=u*x+v*z,over=reach(A,x,z)+reach(B,x,z)-Math.abs(d);
  if(over<=0)return null;
  if(!best||over<best.over-1e-6)best={over,nx:d<0?-x:x,nz:d<0?-z:z};
 }
 const inside=[...corners(A).filter(p=>within(B,p)),...corners(B).filter(p=>within(A,p))],n=inside.length;
 best.x=n?inside.reduce((s,p)=>s+p[0],0)/n:(A.x+B.x)/2;best.z=n?inside.reduce((s,p)=>s+p[1],0)/n:(A.z+B.z)/2;
 return best;
}
/** Seconds in which nobody hits a car that has just been put back on the course. */
export const SPARE=3;
/** km/h: only below this speed is a car put back on the course, the player's as well as an opponent's. */
export const RESCUE=10;
/** From now on the others go through `c`: for SPARE seconds, and as long after them as it is still inside one of them. Whoever finds that two
 * cars overlap says so with `touch` instead of parting them. */
export function spare(c){c.spared={left:SPARE,touch:false}}
/** Once before each step of all cars: is it over? */
export function sparing(c,dt){
 const s=c.spared;if(!s)return;
 s.left-=dt;if(s.left<1e-9&&!s.touch)c.spared=null;
 s.touch=false;
}
/** Two cars trade momentum where they touch. Returns how fast they met, 0 when parting. */
export function trade(a,b,{nx,nz,x,z},damage=true){
 const ax=x-a.x,az=z-a.z,bx=x-b.x,bz=z-b.z,[ux,uz]=pointSpeed(a,ax,az),[wx,wz]=pointSpeed(b,bx,bz);
 const vx=ux-wx,vz=uz-wz,closing=vx*nx+vz*nz;if(closing<=0)return 0;
 const A=weigh(a),B=weigh(b),both=(x,z)=>yielding(A,ax,az,x,z,TWIST)+yielding(B,bx,bz,x,z,TWIST);
 const j=(1+spring(closing))*closing/both(nx,nz),tx=-nz,tz=nx;
 const slide=-(vx*tx+vz*tz); // relative speed along the surface, in each car's own tangent
 const k=clamp(slide/both(tx,tz),-.15*j,.15*j),share=2*B.m/(A.m+B.m);
 if(damage){
  dent(a,ax,az,-nx,-nz,closing*share*.7,slide);dent(b,bx,bz,nx,nz,closing*(2-share)*.7,slide);
 }
 push(a,-j*nx+k*tx,-j*nz+k*tz,ax,az,TWIST);push(b,j*nx-k*tx,j*nz-k*tz,bx,bz,TWIST);
 return closing;
}
