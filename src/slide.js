import {clamp} from './height.js';
// Two-axle tyre model for snow and ice, in metres, seconds and radians.
// The rear steps out under power (BMW) or on the handbrake (both), and a drift
// is held on the throttle and steering like on a real packed-snow road.
// `boost` scales the summer engine, `power` and `push` the winter one.
export const drives={
 bmw:{rear:1,power:9,push:1.35,boost:1.5,a:1.36,b:1.36},
 golf:{rear:0,power:7,push:1.25,boost:1.35,a:1.02,b:1.49},
 bora:{rear:0,power:6.4,push:1.2,boost:1.3,a:1.06,b:1.498},
 golf3:{rear:0,power:5.2,push:1.15,boost:1.1,a:.955,b:1.52},
 golf3t:{rear:0,power:5.2,push:1.15,boost:1.1,a:.955,b:1.52},
 s4:{rear:0,power:8.2,push:1.45,boost:1.5,a:1.095,b:1.512},
 audi80:{rear:0,power:6.6,push:1.3,boost:1.35,a:1.115,b:1.482},
 audi80r:{rear:0,power:12,push:1.5,boost:1.5,a:1.115,b:1.482},
 passat:{rear:0,power:6.5,push:1.2,boost:1.3,a:1.10,b:1.603},
 tt:{rear:0,power:8,push:1.4,boost:1.45,a:.98,b:1.442},
 superb:{rear:0,power:8.8,push:1.45,boost:1.5,a:1.24,b:1.601},
 e39:{rear:1,power:9.6,push:1.4,boost:1.45,a:1.36,b:1.47},
 classic:{rear:1,power:5.6,push:1,boost:1,a:1.30,b:1.36}
};
const G=9.81,grips=[.50,.44,.36,.26]; // packed snow on asphalt, gravel road, deep snow, ice
/** One of `values` for the ground `type`, or their mean over the four wheels. For the red car, which has no axles to tell apart. */
export const meanOn=(type,values)=>typeof type==='number'?values[type]:(values[type[0]]+values[type[1]]+values[type[2]]+values[type[3]])/4;
const thick=[.0042,.006,.009,.0042],deep=[0,0,1,0];
/** Lateral tyre force per unit load. Falls off gently past its peak. */
const bite=slip=>Math.sin(1.55*Math.atan(6.2*slip));

/**
 * Advances speed, slip angle, yaw rate and steering of `c`.
 * Returns the heading change; the caller moves the body and tests collisions.
 */
export function slide(c,dt,input,type,slope,spec=drives.bmw){
 let u=c.speed*Math.cos(c.slip),w=c.speed*Math.sin(c.slip),r=c.turn||0;
 const mu=meanOn(type,grips),{a,b}=spec,wheelbase=a+b;
 const v=Math.hypot(u,w),way=u<-.3?-1:1;
 c.braking=input.hand||(input.forward&&u<-.4)||(input.back&&u>.4);
 c.gas=c.braking?0:input.forward||input.back?1:0;
 // Keyboard steering: full lock is available when slow, and the front wheels
 // point where the car travels, as when the driver lets the wheel run back.
 const beta=v>1.5&&u>0?Math.atan2(w,u):0;
 const turn=+input.right- +input.left,lock=clamp(.66/(1+v*.035),.26,.62);
 const target=clamp(turn*lock+beta*(turn?.62:.88),-.70,.70);
 c.steer+=(target-c.steer)*(1-Math.exp(-dt*9));
 const front=Math.atan2(w+a*r,Math.max(1.4,Math.abs(u)))-c.steer*way;
 const back=Math.atan2(w-b*r,Math.max(1.4,Math.abs(u)));
 const nf=G*b/wheelbase,nr=G*a/wheelbase; // axle loads per kilogram
 let drive=c.braking?0:input.forward?spec.power*input.forward:-3.2*input.back;
 if(u<-7&&drive<0)drive=0;
 let capF=1,capR=1,fx=0;
 if(drive){
  const load=mu*(spec.rear?nr:nf),asked=Math.abs(drive)/load,used=Math.min(asked,.93);
  fx=Math.sign(drive)*used*load*spec.push;
  // A spinning driven axle keeps only part of its sideways hold.
  const left=Math.sqrt(1-used*used)*.68+.30;
  if(spec.rear)capR=left;else capF=left;
  c.spin+=((asked>1?Math.sign(drive)*Math.min(9,(asked-1)*4.5):0)-c.spin)*(1-Math.exp(-dt*5));
 }else c.spin*=Math.exp(-dt*8);
 // Locked wheels cannot happen here: the brakes take .8 of the grip and leave the rest for steering, as ABS does.
 c.abs=c.braking&&!input.hand&&v>1.5&&(input.forward||input.back)>.6;
 const roll=v>.02?1/v:0;
 if(input.hand){ // locked rear wheels drag against the direction of travel
  const lockForce=mu*nr*.92*Math.min(1,v/1.2);
  fx-=lockForce*u*roll*.7;w-=dt*lockForce*w*roll*.2;capR=.05;c.spin=-u;
 }else if(c.braking){
  fx-=mu*G*.80*(input.forward||input.back)*Math.sign(u)*Math.min(1,Math.abs(u)/.5);capF*=.72;capR*=.8;
 }
 const Ff=-mu*nf*capF*bite(front),Fr=-mu*nr*capR*bite(back);
 const off=meanOn(type,deep),drag=(.22+.55*off)*Math.min(1,v)+v*v*meanOn(type,thick)+off*v*.045;
 u+=dt*(fx-Ff*Math.sin(c.steer)+w*r-drag*u*roll-7*slope*Math.min(1,v));
 w+=dt*(Ff*Math.cos(c.steer)+Fr-u*r-drag*w*roll);
 r+=dt*(a*Ff*Math.cos(c.steer)-b*Fr)/(a*b*1.12);
 r*=Math.exp(-dt*(input.hand?.2:.55+(turn?0:1.1)));
 // At parking speed the tyres roll without sliding.
 const crawl=clamp(1-(Math.hypot(u,w)-.6)/2.2,0,1);
 if(crawl){
  const k=1-Math.exp(-dt*14*crawl);
  r+=(u*Math.tan(c.steer)/wheelbase-r)*k;w+=(b*r-w)*k;
 }
 if(!c.gas&&Math.hypot(u,w)<.05)u=w=r=0;
 r=clamp(r,-2.4,2.4);
 const speed=Math.min(38,Math.hypot(u,w)),sign=u<0?-1:1;
 c.speed=sign*speed;c.slip=speed>.04?Math.atan(w/(Math.abs(u)<1e-4?sign*1e-4:u)):0;
 c.turn=r;
 return r*dt;
}
