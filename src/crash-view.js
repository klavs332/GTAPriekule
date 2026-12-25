import * as T from 'three';
import {H,clamp,roadHeight} from './height.js';
import {blocked} from './town.js';
import {winter} from './season.js';
import {pick} from './device.js';
import {fragments} from './debris.js';
import {puffCloud} from './puffs.js';
import {runUp,tumble,hullPoints} from './tumble.js';
import {strandedPose} from './parked.js';
import {getzBody} from './getz.js';

// What is seen of the accident in src/tumble.js: the dust and clods it throws up and the camera
// that watches it from the roadside.
const smooth=(t,a,b)=>{t=clamp((t-a)/(b-a),0,1);return t*t*(3-2*t)};

/** Dust of the gravel road, or snow. */
function dust(scene){
 const {add,clear,update}=puffCloud(scene,{name:'Priekule · putekļi',limit:pick(70,130,240,420),tint:winter?[.95,.98,1]:[.76,.67,.53],dark:winter?[.19,.20,.22]:[.13,.12,.10],
  solid:.6,clear:[.8,4],largest:460,wind:[.3,.1],calm:.9,grow:.6,fade:1.4,floor:H});
 const throwUp=(x,z,vx,vz,much=1)=>add(x,H(x,z)+.12,z,vx+(Math.random()-.5)*2.4*much,.5+Math.random()*1.1*much,vz+(Math.random()-.5)*2.4*much,
  1.1+Math.random()*1.7,.35+Math.random()*.4,1.6+Math.random()*2*much,(.13+Math.random()*.17)*Math.min(1.3,much));
 return {throwUp,clear,update};
}

/** The accident on screen. `begin` with the pose and speed of the car; `step` moves it on and returns the pose. */
export function crashView(scene,{reducedMotion=false}={}){
 const cloud=dust(scene),bits=fragments(scene),ground=roadHeight(),aim=new T.Vector3(),look=new T.Vector3();
 let run=null,points=null,t=0,next=0,owed=0,shake=0,eye=null,hits=[],end=null,age=0;
 // Open spots around the wreck, [along the road, across it], best first. The car must be in sight all the way.
 function stand(){
  const c=Math.cos(end.dir),s=Math.sin(end.dir),mid=run.at(run.time*.45),from=run.at(0);
  // Positive along is the side it comes from.
  const side=Math.sign((from.x-end.x)*c+(from.z-end.z)*s)||1;
  const spots=[[-8.5,-6.6],[-8,7.5],[-10,-9],[-9,10],[7,-9],[3,-11]].map(([u,v])=>[end.x+side*u*c+v*s,end.z+side*u*s-v*c]);
  const clear=([x,z],p)=>{for(let k=1;k<=24;k++)if(blocked(x+(p.x-x)*k/28,z+(p.z-z)*k/28,.3,true))return false;return !blocked(x,z,.5,true)};
  const [x,z]=spots.find(p=>clear(p,end)&&clear(p,mid)&&clear(p,run.at(.5)))||spots.find(p=>clear(p,end))||spots[0];
  return new T.Vector3(x,Math.max(H(x,z)+1.25,end.y+.35),z);
 }
 return {
  runUp,
  get progress(){return run?Math.min(1,t/run.time):null},
  begin(start){
   points??=hullPoints(getzBody(true,''));end=strandedPose();
   run=tumble(start,end,ground,points);t=next=owed=shake=age=0;hits=[];eye=stand();cloud.clear();bits.reset();
  },
  stop(){if(run){run=null;cloud.clear();bits.reset()}},
  /** Strengths 0..1 of the blows since the last call, for the sound. */
  hits(){return hits.splice(0)},
  step(dt){
   const before=run.at(t);t=Math.min(run.time,t+dt);age+=dt;
   const p=run.at(t),dx=Math.sin(p.way),dz=-Math.cos(p.way),blows=[];
   while(next<run.hits.length&&run.hits[next].t<=t){
    const h=run.hits[next++],much=.6+h.strength;hits.push(h.strength);shake=Math.max(shake,h.strength);
    for(let i=0;i<Math.round(pick(7,11,17)*much);i++)cloud.throwUp(h.x+(Math.random()-.5)*2.4,h.z+(Math.random()-.5)*2.4,dx*before.v*.35,dz*before.v*.35,much);
    blows.push({kind:'soil',x:h.x,z:h.z,dx,dz,speed:6+14*h.strength});
    if(!winter)blows.push({kind:'hedge',x:h.x,z:h.z,dx,dz,speed:4+6*h.strength}); // torn grass
   }
   bits.update(dt,blows);
   // Broadside on the gravel all four wheels plough.
   owed=Math.min(9,owed+dt*pick(28,45,75)*p.slide*Math.min(1,p.v/9));
   const f=Math.sin(p.dir),g=-Math.cos(p.dir);
   for(;owed>=1;owed--){
    const s=Math.random()<.5?-.71:.71,z=Math.random()<.35?-1.185:1.27;
    cloud.throwUp(p.x-f*z-g*s,p.z-g*z+f*s,dx*p.v*.4,dz*p.v*.4,.8);
   }
   return p;
  },
  /** After `step`: dust for the current picture and, once the tail is out, the camera. Returns true if it took the camera. */
  film(dt,camera,height,body){
   cloud.update(dt,height*.955*Math.min(4,.477/Math.tan(camera.fov*Math.PI/360)));
   if(t<.45)return false;
   look.set(0,.7,0).applyMatrix4(body.matrixWorld);
   // The first look is exact, then the operator follows with a little delay.
   if(t-dt<.45)aim.copy(look);else aim.lerp(look,1-Math.exp(-dt*(reducedMotion?5:11)));
   shake*=Math.exp(-dt*6);
   camera.position.copy(eye);
   if(!reducedMotion)camera.position.lerp(aim,.13*smooth(age,run.trip,run.time+4)); // a slow step closer
   const away=camera.position.distanceTo(aim),wide=2*Math.atan(Math.max(2.75,3.9/camera.aspect)/away)*180/Math.PI;
   camera.fov=reducedMotion?clamp(wide,20,70):clamp(wide,13,70);
   camera.lookAt(aim);
   if(!reducedMotion&&shake>.02){
    const k=shake*.011;camera.rotateX(k*Math.sin(age*61));camera.rotateZ(k*Math.sin(age*47+1));
   }
   return true;
  }
 };
}
