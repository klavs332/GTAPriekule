// A car that drives into a pond in summer floats for a moment, dips its nose and goes down.
// Only the player's car does this (`car.wades`, set in game.js). For everybody else the bank is still a wall.
import {clamp} from './height.js';
import {carBlocked,closest,onPond} from './town.js';
import {winter} from './season.js';
/** What it costs to be pulled out, in euros, and the seconds from the splash until the car is back on the road. */
export const TOW=100,DOWN=3.6;
const FLOAT=.5,DEEP=2.7,NOSE=.27,DRAG=1.5,ROLL=2.3; // metres, metres, radians, 1/s, m/s that carry it down the bank
const ease=(t,a,b)=>{t=clamp((t-a)/(b-a),0,1);return t*t*(3-2*t)};
/** Open water: a pond without a road across it. */
export function openWater(x,z){
 if(winter||!onPond(x,z))return false;
 const q=closest(x,z);return !q.s||q.d>q.s.r.w/2+1;
}
/** How the car is going down now, or null. A car that was put somewhere else since stands on the ground. */
export const sinking=c=>c.sink&&Math.hypot(c.x-c.sink.x,c.z-c.sink.z)<2?c.sink:null;
/** Call after the car has moved. True once, when its middle has come over the water. */
export function plunge(c){
 if(!c.wades||sinking(c)||!openWater(c.x,c.z))return false;
 c.sink={x:c.x,z:c.z,time:0,depth:0,pitch:0,roll:0,way:c.speed<0?-1:1,speed:Math.abs(c.speed),side:c.steer<0?-1:1};return true;
}
/** One step on the way down, instead of driving. True when it is gone. */
export function sink(c,dt){
 const s=sinking(c);if(!s)return false;
 s.time+=dt;
 let v=Math.abs(c.speed)*Math.exp(-dt*DRAG);if(s.time<1.3)v=Math.max(v,Math.min(ROLL,s.time*6));
 const way=c.dir+(c.slip||0),x=c.x+Math.sin(way)*v*s.way*dt,z=c.z-Math.cos(way)*v*s.way*dt;
 if(openWater(x,z)&&!carBlocked(x,z,c.dir,c.kind,false,false,true)){c.x=s.x=x;c.z=s.z=z}else v=0;
 c.speed=v*s.way;c.turn=c.spin=c.spinRear=c.scrub=c.gas=0;c.braking=c.locked=false;
 s.depth=FLOAT*ease(s.time,0,.45)+.07*Math.sin(s.time*5)*ease(s.time,.2,.6)*(1-ease(s.time,1.2,1.8))+(DEEP-FLOAT)*ease(s.time,1,DOWN);
 s.pitch=-s.way*NOSE*ease(s.time,.1,1.7);s.roll=s.side*.1*ease(s.time,.6,2.8);
 return s.time>=DOWN;
}
