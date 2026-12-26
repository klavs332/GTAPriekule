// The centre island of the roundabout is a low mound, and a car that comes fast enough leaves the ground on it.
// Nothing here knows how far a car should fly: that follows from its speed, the slope and gravity.
import {nearCrest} from './vecpils.js';
import {H,clamp} from './height.js';
import {report} from './impacts.js';
import {travel} from './gamepad.js';
const ISLE={x:-298.6,z:73,r:5.77,top:1.3},AXLE=1.3,G=9.81,NEAR=ISLE.r+AXLE; // inside the kerb of roundabout.js
/** Height of the mound above the ground around it. */
export function mound(x,z){const q=((x-ISLE.x)**2+(z-ISLE.z)**2)/ISLE.r**2;return q<1?ISLE.top*(1-q):0}
/** How the car is off the level road now, or null. A car that was put somewhere else since stands on the ground. */
export const aloft=(c,dt=0)=>c.air&&Math.hypot(c.x-c.air.x,c.z-c.air.z)<Math.max(2,Math.abs(c.speed||0)*dt+.5)?c.air:null;
/** Height of the mound under the front and the rear axle. */
const axles=(x,z,f,g,height=mound)=>[height(x+f*AXLE,z+g*AXLE),height(x-f*AXLE,z-g*AXLE)];
/** Seconds until a flying car meets the ground, on the mound or behind it. */
export function hangs(c){
 const {y,v,crest}=c.air,f=Math.sin(c.dir),g=-Math.cos(c.dir);let t=0,ground;
 do{t+=.02;const d=c.speed*t,[nose,tail]=axles(c.x+f*d,c.z+g*d,f,g,crest?H:mound);ground=(nose+tail)/2-(crest?c.air.ground:0)}while(t<5&&y+v*t-G*t*t/2>ground);
 return t;
}
// Rally drivers hold the car level in the air with the pedals: wheels that spin up turn the body the other way and lift
// the nose, braked ones drop it. Without gas the nose slowly goes down. The angle stays far from turning over.
const LIFT=.32,DIVE=.30,DROOP=.09,PULL=15,CALM=5.5;
function balance(a,dt,input){
 const gas=Math.min(1,travel(input.forward)),brake=Math.min(1,Math.max(travel(input.back),input.hand?.6:0));
 const goal=input.forward===undefined?0:brake?-DIVE*brake:LIFT*gas-DROOP*(1-gas);
 a.turn+=((goal-a.pitch)*PULL-a.turn*CALM)*dt;a.pitch+=a.turn*dt;
}
/**
 * Call after the car has moved for `dt`. `c.air` is {y,v,pitch} above the road and whether it is `flying`, `c.thud`
 * how hard it met the ground in m/s until somebody takes it, and `c.leap` the last whole flight, {metres,time}. `input` are the pedals, which tilt a flying car.
 */
export function hop(c,dt,input={}){
 let a=aloft(c,dt);
 if(!a){
  const crest=nearCrest(c.x,c.z);
  if(!crest&&Math.hypot(c.x-ISLE.x,c.z-ISLE.z)>NEAR){c.air=null;return}
  a=c.air={crest,x:c.x,z:c.z,y:0,v:0,pitch:0,turn:0,flying:false,from:null,time:0,fresh:true};
 }
 if(!(dt>0))return;
 const f=Math.sin(c.dir),g=-Math.cos(c.dir),[nose,tail]=axles(c.x,c.z,f,g,a.crest?H:mound);
 // The Vecpils lip is part of the road mesh. Integrate in world space,
 // then return just the clearance and tilt above the local road to stance().
 const hill=Math.atan((nose-tail)/(2*AXLE));
 if(a.crest){
  a.y+=a.ground??(nose+tail)/2;
  a.pitch+=a.hill??hill;
  a.hill=hill;
 }
 const ground=(nose+tail)/2,rise=a.fresh?0:(ground-a.ground)/dt,was=a.v;
 a.fresh=false;a.ground=ground;a.x=c.x;a.z=c.z;
 a.v-=G*dt;a.y+=a.v*dt;
 if(a.y>ground){
  if(!a.flying){a.flying=true;a.from=[c.x,c.z];a.time=0;a.turn=0}
  a.time+=dt;balance(a,dt,input);
  // Neither axle goes into the ground: the one that lands first sets the car straight.
  const free=clamp(a.pitch,Math.asin(clamp((nose-a.y)/AXLE,-1,1)),Math.asin(clamp((a.y-tail)/AXLE,-1,1)));
  if(free!==a.pitch){a.pitch=free;a.turn=0}
 }else{
  // Leaves and twigs of the flower bed, once a visit.
  if(!a.crest&&c.blows&&nose&&!a.torn&&Math.abs(c.speed)>4){a.torn=true;report({kind:'hedge',x:c.x+f*AXLE,z:c.z+g*AXLE,dx:f,dz:g,speed:Math.abs(c.speed)})}
  if(rise-a.v>1)c.thud=Math.max(c.thud||0,rise-a.v);
  // What throws the car up is taken from its speed over the ground.
  if(rise>0&&rise>was&&Math.abs(c.speed)>1){
   c.speed*=Math.sqrt(clamp(1-(rise*rise-Math.max(0,was)**2)/c.speed**2,.5,1));if(c.phys)c.phys.v=c.speed;
  }
  if(a.flying){c.leap={metres:Math.hypot(c.x-a.from[0],c.z-a.from[1]),time:a.time};a.flying=false}
  a.y=ground;a.v=rise;
  a.pitch=a.crest?hill:a.pitch+(hill-a.pitch)*(1-Math.exp(-dt*25));
  if(!a.crest&&!ground&&Math.abs(a.pitch)<.004&&Math.hypot(c.x-ISLE.x,c.z-ISLE.z)>NEAR)c.air=null;
 }
 if(a.crest){
  a.y-=ground;a.pitch-=hill;
  if(!a.flying&&!nearCrest(c.x,c.z))c.air=null;
 }
}
