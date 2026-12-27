// The centre island of the roundabout is a low mound, and a car that comes fast enough leaves the ground on it.
// Nothing here knows how far a car should fly: that follows from its speed, the slope and gravity.
import {schoolRoof,roofPose,eaves} from './school-roof.js';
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
// Keep the closing speed at touchdown separate from earlier bumps in the same frame.
function landed(c,a,impact){
 c.leap={metres:Math.hypot(c.x-a.from[0],c.z-a.from[1]),time:a.time,impact:Math.max(0,impact)};
}
// Sprung mass above each axle on the Vecpils crest. At rest the spring carries
// its share of gravity. At full droop the wheel leaves the dirt and can no
// longer pull the body down. A rising road compresses the damper faster.
const SPRING=155,DROOP_M=G/SPRING;
function suspension(w,road,dt,torque){
 const slope=(road-w.road)/dt,closing=slope-w.v,travel=w.y-w.road;
 const load=travel>DROOP_M?0:Math.max(0,G-SPRING*travel+closing*(closing>0?13:18));
 const acc=load-G+torque;
 w.y+=dt*(w.v+acc*dt*.5);w.v+=acc*dt;w.road=road;
 if(w.y<road-.085){w.y=road-.085;w.v=Math.max(w.v,slope)}
 const free=Math.max(0,w.y-road-DROOP_M),impact=w.free>0&&!free?closing:0;
 w.free=free;
 return impact;
}
function crestRide(c,a,dt,nose,tail,input){
 const wheel=road=>({road,y:road,v:0,free:0});
 const front=a.front??=wheel(nose),rear=a.rear??=wheel(tail);
 const gas=travel(input.forward),brake=Math.max(travel(input.back),input.hand?.6:0);
 // A pedal changes the angular momentum of the wheels. Its effect on the
 // body is opposite at the two axles and cannot add height to the flight.
 const torque=a.flying?(.76*gas-.88*brake)*Math.exp(-a.time*4)-.48*(front.v-rear.v):0;
 const n=front.road,r=rear.road,steps=Math.ceil(dt/.01),step=dt/steps;
 let impact=0;
 for(let i=1;i<=steps;i++){
  const hit=Math.max(suspension(front,n+(nose-n)*i/steps,step,torque),suspension(rear,r+(tail-r)*i/steps,step,-torque));
  impact=Math.max(impact,hit);
 }
 if(impact>1)c.thud=Math.max(c.thud||0,impact);
 const airborne=front.free>0&&rear.free>0;
 if(airborne){
  if(!a.flying){a.from=[c.x,c.z];a.time=0}
  a.time+=dt;
 }else if(a.flying)landed(c,a,impact);
 a.flying=airborne;a.x=c.x;a.z=c.z;
 a.ground=(nose+tail)/2;a.v=(front.v+rear.v)/2;a.y=(front.free+rear.free)/2;
 a.hill=Math.atan((nose-tail)/(2*AXLE));
 a.pitch=Math.atan((nose+front.free-tail-rear.free)/(2*AXLE))-a.hill;
 a.sag=(front.y+rear.y-nose-tail)/2-a.y;
 a.lean=Math.atan((front.y-rear.y)/(2*AXLE))-a.hill-a.pitch;
 if(!nearCrest(c.x,c.z)&&!front.free&&!rear.free&&Math.abs(a.sag)<.012&&Math.abs(a.lean)<.01)c.air=null;
}
/**
 * Call after the car has moved for `dt`. `c.air` is {y,v,pitch} above the road and whether it is `flying`, `c.thud`
 * how hard it met the ground in m/s until somebody takes it, and `c.leap` the last whole flight, {metres,time,impact}. `input` are the pedals, which tilt a flying car.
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
 if(a.crest)return crestRide(c,a,dt,nose,tail,input);
 // Landing is a downward crossing of the visible roof, including its uphill face.
 const roof=schoolRoof(c.x,c.z),base=Number.isFinite(roof)||a.roof?H(c.x,c.z):0;
 if(Number.isFinite(roof)&&(a.roof||a.flying&&a.y+base+a.v*dt-G*dt*dt<=roof&&
    a.y+H(a.x,a.z)>=Math.max(eaves(),schoolRoof(a.x,a.z)))){
  const pose=roofPose(c,roof);
  if(!a.roof){
   const slope=Math.tan(pose.pitch),closing=c.speed*slope-a.v;
   landed(c,a,closing);
   c.thud=Math.max(c.thud||0,closing);
   c.speed-=Math.max(0,closing)*slope/(1+slope*slope);
   if(c.phys)c.phys.v=c.speed;
  }
  Object.assign(a,{x:c.x,z:c.z,roof:true,flying:false,y:roof-base,ground:roof-base,v:0,turn:0,...pose});
  return;
 }
 if(a.roof){
  a.roof=false;a.departed=true;a.y+=H(a.x,a.z)-base;a.v=Math.min(0,c.speed*Math.tan(a.pitch));
  a.ground=0;a.bank=0;
 }
 const hill=Math.atan((nose-tail)/(2*AXLE));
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
  if(c.blows&&nose&&!a.torn&&Math.abs(c.speed)>4){a.torn=true;report({kind:'hedge',x:c.x+f*AXLE,z:c.z+g*AXLE,dx:f,dz:g,speed:Math.abs(c.speed)})}
  if(rise-a.v>1)c.thud=Math.max(c.thud||0,rise-a.v);
  // What throws the car up is taken from its speed over the ground.
  if(rise>0&&rise>was&&Math.abs(c.speed)>1){
   c.speed*=Math.sqrt(clamp(1-(rise*rise-Math.max(0,was)**2)/c.speed**2,.5,1));if(c.phys)c.phys.v=c.speed;
  }
  if(a.flying){landed(c,a,rise-a.v);a.flying=false}
  a.y=ground;a.v=rise;
  a.pitch+=(hill-a.pitch)*(1-Math.exp(-dt*25));
  if(!ground&&Math.abs(a.pitch)<.004&&Math.hypot(c.x-ISLE.x,c.z-ISLE.z)>NEAR)c.air=null;
 }
}
