// A real leap over the roundabout is seen from beside the road and in slow motion, until the car is down again.
// A small hop over the edge of the mound changes nothing.
import {Vector3} from 'three';
import {H,clamp} from './height.js';
import {blocked} from './town.js';
import {aloft,hangs} from './jump.js';
const LEAST=.7,SLOWEST=.35,WATCH=2.8,AFTER=.45; // seconds in the air, share of the time, seconds on the screen, seconds after landing

/** How slowly the time goes by in a leap of `time` seconds: a long one must not take for ever. */
export const pace=time=>clamp(time/WATCH,SLOWEST,.6);
/** Where the camera stands for a leap from (x,z) that goes on for `far` metres, or null when houses are in the way. */
export function besides(x,z,dir,far){
 const f=Math.sin(dir),g=-Math.cos(dir),ways=[0,.5,1].map(k=>[x+f*far*k,z+g*far*k]);
 const clear=(a,b)=>!blocked(a,b,.5,true)&&ways.every(([u,v])=>{for(let k=1;k<24;k++)if(blocked(a+(u-a)*k/24,b+(v-b)*k/24,.25,true,false))return false;return true});
 for(const out of [11,13,9,15])for(const along of [.6,.4,.8])for(const side of [1,-1]){
  const a=x+f*far*along-g*side*out,b=z+g*far*along+f*side*out;
  if(clear(a,b))return [a,b];
 }
 return null;
}
export function leapView(){
 const eye=new Vector3(),aim=new Vector3(),look=new Vector3();
 let on=false,rate=1,slow=1,after=0,seen=false,x=0,z=0;
 return {
  /** How fast the time of the next frame goes by, 1 is as usual. */
  get rate(){return rate},
  /** Call once a frame with the seconds on the screen. Returns whether the leap is on. */
  step(dt,car,off=false){
   const air=aloft(car),flying=!!air?.flying;
   if(off||air?.crest||on&&Math.hypot(car.x-x,car.z-z)>12)on=false;
   else if(flying&&!on){
    const time=hangs(car);
    if(time>LEAST){
     const at=besides(car.x,car.z,car.dir,Math.abs(car.speed)*time);
     on=true;slow=pace(time);seen=!!at;
     if(at){eye.set(at[0],H(...at)+1.15,at[1]);aim.set(car.x,H(car.x,car.z)+air.y+.6,car.z)}
    }
   }
   if(on){if(flying)after=0;else if((after+=dt)>AFTER)on=false}
   x=car.x;z=car.z;
   const goal=on&&flying?slow:1;
   rate=on?goal+(rate-goal)*Math.exp(-dt*(goal<1?14:7)):1;
   return on;
  },
  /** Puts the camera beside the road. False when there is no room for it. */
  film(dt,camera,body){
   if(!on||!seen)return false;
   look.set(0,.62,0).applyMatrix4(body.matrixWorld);aim.lerp(look,1-Math.exp(-dt*16));
   camera.position.copy(eye);
   const half=Math.max(2.5,3.7/camera.aspect);
   camera.fov=clamp(2*Math.atan(half/eye.distanceTo(aim))*180/Math.PI,12,62);
   camera.lookAt(aim);
   return true;
  }
 };
}
