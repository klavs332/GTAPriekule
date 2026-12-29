import {clamp} from './height.js';
import {curve} from './dynamics.js';
// The engine of the car that rolls out of the garage by itself, see garage-mode.js. The film moves the car, not the
// driving model, so here the engine only follows the wheels: revs from speed and gear, load from what the car weighs
// and how hard it pulls away. `engine` looks like car.engine, so the sound, the smoke and the rev counter work by themselves.
const RPM=60/(2*Math.PI);
export const CRANK=.55; // seconds the starter turns before the engine fires

/** `off` on the engine: it does not run, so it is not heard. */
export function rollOut(spec){
 const {engine:E,gearbox:B,wheel:W,mass:M}=spec;
 const engine={rpm:0,gear:0,shift:0,throttle:0,load:0,boost:0,cutting:false,limiting:false,time:0,events:[],off:true};
 let last=0,ran=0;
 return {engine,
  /** One step at `speed` m/s, negative in reverse. `on`: the engine has fired. */
  step(dt,speed,on){
   if(!(dt>0))return;
   engine.time+=dt;
   if(!on)return;
   if(engine.off){engine.off=false;engine.rpm=E.idle*.5}
   ran+=dt;
   const v=Math.abs(speed),pull=(v-last)/dt;last=v;
   const revs=g=>v/W.radius*(g<0?B.reverse:B.ratios[g])*B.final*RPM;
   if(speed<0)engine.gear=-1;
   else{
    if(engine.gear<0)engine.gear=0;
    while(engine.gear<B.ratios.length-1&&revs(engine.gear)>E.limiter.cut*.8)engine.gear++;
   }
   const ratio=(engine.gear<0?B.reverse:B.ratios[engine.gear])*B.final,away=pull>.05;
   // It catches with a flare of revs. Pulling away the clutch slips until the wheels have caught up.
   const free=ran<.28?E.idle*1.7:away?E.idle+(E.launch[0]-E.idle)*.5:E.idle;
   const goal=Math.min(E.limiter.cut*.95,Math.max(free,revs(engine.gear)));
   engine.rpm+=(goal-engine.rpm)*(1-Math.exp(-dt/(goal>engine.rpm?.08:.16)));
   const need=away?M.kg*pull*W.radius/ratio/curve(E.torque,engine.rpm):0;
   const load=clamp(Math.max(need,ran<.28?.5:.05),0,1);
   engine.load+=(load-engine.load)*(1-Math.exp(-dt/.06));engine.throttle=engine.load;
   const boost=engine.load*curve(E.boost,engine.rpm);
   engine.boost+=(boost-engine.boost)*(1-Math.exp(-dt/(boost>engine.boost?curve(E.spool,engine.rpm):.3)));
  }};
}
