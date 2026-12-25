// The centre island of the roundabout is a low mound, and a car that comes fast enough leaves the ground on it.
// Nothing here knows how far a car should fly: that follows from its speed, the slope and gravity.
import {clamp} from './height.js';
import {report} from './impacts.js';
const ISLE={x:-298.6,z:73,r:5.77,top:1.3},AXLE=1.3,G=9.81,NEAR=ISLE.r+AXLE; // inside the kerb of roundabout.js
/** Height of the mound above the ground around it. */
export function mound(x,z){const q=((x-ISLE.x)**2+(z-ISLE.z)**2)/ISLE.r**2;return q<1?ISLE.top*(1-q):0}
/** How the car is off the level road now, or null. A car that was put somewhere else since stands on the ground. */
export const aloft=c=>c.air&&Math.hypot(c.x-c.air.x,c.z-c.air.z)<2?c.air:null;
/**
 * Call after the car has moved for `dt`. `c.air` is {y,v,pitch} above the road and whether it is `flying`, `c.thud`
 * how hard it met the ground in m/s until somebody takes it, and `c.leap` the last whole flight, {metres,time}.
 */
export function hop(c,dt){
 let a=aloft(c);
 if(!a){
  if(Math.hypot(c.x-ISLE.x,c.z-ISLE.z)>NEAR){c.air=null;return}
  a=c.air={x:c.x,z:c.z,y:0,v:0,pitch:0,flying:false,from:null,time:0,fresh:true};
 }
 if(!(dt>0))return;
 const f=Math.sin(c.dir),g=-Math.cos(c.dir),nose=mound(c.x+f*AXLE,c.z+g*AXLE),tail=mound(c.x-f*AXLE,c.z-g*AXLE);
 const ground=(nose+tail)/2,rise=a.fresh?0:(ground-a.ground)/dt,was=a.v;
 a.fresh=false;a.ground=ground;a.x=c.x;a.z=c.z;
 a.v-=G*dt;a.y+=a.v*dt;
 if(a.y>ground){
  if(!a.flying){a.flying=true;a.from=[c.x,c.z];a.time=0}
  a.time+=dt;a.pitch*=Math.exp(-dt*1.2);
 }else{
  // Leaves and twigs of the flower bed, once a visit.
  if(c.blows&&nose&&!a.torn&&Math.abs(c.speed)>4){a.torn=true;report({kind:'hedge',x:c.x+f*AXLE,z:c.z+g*AXLE,dx:f,dz:g,speed:Math.abs(c.speed)})}
  if(rise-a.v>1)c.thud=Math.max(c.thud||0,rise-a.v);
  // What throws the car up is taken from its speed over the ground.
  if(rise>0&&rise>was&&Math.abs(c.speed)>1){
   c.speed*=Math.sqrt(clamp(1-(rise*rise-Math.max(0,was)**2)/c.speed**2,.5,1));if(c.phys)c.phys.v=c.speed;
  }
  if(a.flying){c.leap={metres:Math.hypot(c.x-a.from[0],c.z-a.from[1]),time:a.time};a.flying=false}
  a.y=ground;a.v=rise;
  a.pitch+=(Math.atan((nose-tail)/(2*AXLE))-a.pitch)*(1-Math.exp(-dt*25));
  if(!ground&&Math.abs(a.pitch)<.004&&Math.hypot(c.x-ISLE.x,c.z-ISLE.z)>NEAR)c.air=null;
 }
}
