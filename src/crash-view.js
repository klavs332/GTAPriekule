import * as T from 'three';
import {H,clamp,roadHeight} from './height.js';
import {blocked} from './town.js';
import {winter} from './season.js';
import {part} from './device.js';
const {pick}=part('dumi');
import {fragments} from './debris.js';
import {puffCloud} from './puffs.js';
import {runUp,tumble,hullPoints} from './tumble.js';
import {strandedPose} from './parked.js';
import {getzBody} from './getz.js';
import {wreckShell} from './getz-wreck.js';

// The Getz accident in src/tumble.js, seen from the road and the far bank.
const smooth=(t,a,b)=>{t=clamp((t-a)/(b-a),0,1);return t*t*(3-2*t)};

/** Dust of the gravel road, or snow. */
function dust(scene){
 const {add,clear,update}=puffCloud(scene,{name:'Priekule · putekļi',limit:pick(70,130,240,420),tint:winter?[.95,.98,1]:[.76,.67,.53],dark:winter?[.19,.20,.22]:[.13,.12,.10],
  solid:.6,clear:[.8,4],largest:460,wind:[.3,.1],calm:.9,grow:.6,fade:1.4,floor:H});
 const throwUp=(x,z,vx,vz,much=1)=>add(x,H(x,z)+.12,z,vx+(Math.random()-.5)*2.4*much,.5+Math.random()*1.1*much,vz+(Math.random()-.5)*2.4*much,
  1.1+Math.random()*1.7,.35+Math.random()*.4,1.6+Math.random()*2*much,(.13+Math.random()*.17)*Math.min(1.3,much));
 return {throwUp,clear,update};
}

// Pick the blows from the actual fall. On a slow approach there can be several
// light taps on the way round, on a fast one the car can miss the bank entirely
// for most of a turn.
function impacts(run){
 let side,slam,roof;
 for(const hit of run.hits){
  const turn=Math.abs(run.at(hit.t).roll)/(2*Math.PI);
  if(turn>=1.375)roof??=hit;
  else if(turn>=1){if(!slam||hit.strength>slam.strength)slam=hit}
  else if(turn>1/6)side??=hit;
 }
 roof??=run.hits.at(-1);
 if(side)side.stage=1;
 if(slam)slam.stage=2;
 roof.stage=3;
 const first=side?.t??run.trip+.45,second=slam?.t??roof.t;
 // Stretch the two short moments around contact. Both ramps return to normal
 // speed, and the same clock drives the body, dust and flying glass.
 return age=>age-.74*smooth(age,first-.37,first+1.11)-.32*smooth(age,second+.58,second+1.22);
}

/** The accident on screen. `begin` with the pose and speed of the car; `step` moves it on and returns the pose. */
export function crashView(scene,{reducedMotion=false}={}){
 const cloud=dust(scene),bits=fragments(scene),ground=roadHeight(),aim=new T.Vector3(),look=new T.Vector3();
 let run=null,points=null,t,next,owed,shake,end,age,elapsed,clock,road,bank,eye,damage,stage,shown,steam,first=0;
 const vapour=puffCloud(scene,{name:'Priekule · tvaiks',limit:42,tint:[.83,.88,.95],dark:[.18,.21,.24],
  solid:.35,calm:.8,wind:[.54,.18],lift:.25,floor:H});
 const hits=[];
 const shell=body=>{if(stage!==shown){damage??=wreckShell(body);damage(stage);shown=stage}};
 // Open spots around the wreck, [along the road, across it], best first.
 function stand(spots,early){
  const c=Math.cos(end.dir),s=Math.sin(end.dir),from=run.at(0);
  const side=Math.sign((from.x-end.x)*c+(from.z-end.z)*s)||1;
  const clear=([x,z],p)=>{for(let k=1;k<=24;k++)if(blocked(x+(p.x-x)*k/28,z+(p.z-z)*k/28,.3,true))return false;return !blocked(x,z,.5,true)};
  const options=spots.map(([u,v])=>[end.x+side*u*c+v*s,end.z+side*u*s-v*c]);
  const [x,z]=options.find(o=>[early,run.trip+.45,run.over-.4,run.time].every(t=>clear(o,run.at(t))))||options.find(o=>clear(o,end))||options[0];
  return new T.Vector3(x,H(x,z)+1.15,z);
 }
 function stop(){
  if(!run)return;
  damage?.(0);damage=null;run=null;hits.length=0;cloud.clear();vapour.clear();bits.reset();
 }
 return {
  runUp,stop,
  get progress(){return run?Math.min(1,t/run.time):null},
  /** The first blow is felt from the driver's seat, the rest is seen from outside. */
  get within(){return !!run&&!reducedMotion&&t<first},
  /** It lies there already: for a scene that is shown again. */
  rest(start,body){this.begin(start);this.step(60);hits.length=0;shell(body)},
  begin(start){
   stop();
   points??=hullPoints(getzBody(true,''));end=strandedPose();
   run=tumble(start,end,ground,points);clock=impacts(run);first=(run.hits.find(h=>Math.abs(run.at(h.t).roll)>.5)?.t??run.trip)+.16;
   t=next=owed=shake=age=stage=shown=steam=elapsed=0;eye=null;
   road=stand([[-8.5,-6.6],[-8,7.5],[-10,-9],[-9,10],[7,-9],[3,-11]],.45);
   road.y=Math.max(road.y,end.y+.35);
   if(!reducedMotion)bank=stand([[-5.8,5.3],[-7,6],[-4,7],[-7,-1]],run.trip+.2);
  },
  /** One sound per contact, with the type of damage it did. */
  hits(){return hits.splice(0)},
  step(dt){
   age+=dt;
   const now=reducedMotion?age:clock(age);
   elapsed=now-t;t=now;
   const p=run.at(t),dx=Math.sin(p.way),dz=-Math.cos(p.way),blows=[];
   while(next<run.hits.length&&run.hits[next].t<=t){
    const h=run.hits[next++],at=run.at(h.t),much=.6+h.strength;
    const dx=Math.sin(at.way),dz=-Math.cos(at.way);
    hits.push(h);shake=Math.max(shake,h.strength);
    for(let i=0;i<Math.round(pick(7,11,17)*much);i++)cloud.throwUp(h.x+(Math.random()-.5)*2.4,h.z+(Math.random()-.5)*2.4,dx*at.v*.35,dz*at.v*.35,much);
    blows.push({kind:'soil',x:h.x,z:h.z,dx,dz,speed:6+14*h.strength});
    if(!winter)blows.push({kind:'hedge',x:h.x,z:h.z,dx,dz,speed:4+6*h.strength});
    if(h.stage){
     stage=h.stage;
     if(stage<3)blows.push({kind:'getz',x:h.x,z:h.z,dx,dz,speed:6+at.v*.54});
    }
   }
   bits.update(elapsed,blows);
   // Broadside on the gravel all four wheels plough.
   owed=Math.min(9,owed+elapsed*pick(28,45,75)*p.slide*Math.min(1,p.v/9));
   const f=Math.sin(p.dir),g=-Math.cos(p.dir);
   for(;owed>=1;owed--){
    const s=Math.random()<.5?-.71:.71,z=Math.random()<.35?-1.185:1.27;
    cloud.throwUp(p.x-f*z-g*s,p.z-g*z+f*s,dx*p.v*.4,dz*p.v*.4,.8);
   }
   p.elapsed=elapsed;
   return p;
  },
  /** After the suspension and ordinary collision dents have been applied. */
  film(dt,camera,height,body){
   shell(body);
   if(stage===3){
    look.set(-.58,.42,-1.69).applyMatrix4(body.matrixWorld);
    steam+=elapsed*pick(8,12,16);
    for(;steam>=1;steam--)vapour.add(look.x,look.y,look.z,.42+Math.random()*.38,1.05+Math.random(),Math.random()*.42,
     1.6+Math.random(),.16,1.6,.24);
   }
   const close=!reducedMotion&&t>run.trip+.2;
   if(t>=.45){
    look.set(0,.69,0).applyMatrix4(body.matrixWorld);
    const spot=close?bank:road;
    if(eye!==spot){eye=spot;aim.copy(look)}
    else aim.lerp(look,1-Math.exp(-dt*(reducedMotion?5:close?15:11)));
    camera.position.copy(eye);
    const settle=smooth(t,run.over-.48,run.time+.95);
    if(close){
     // Follow the bank around the nose to see the folded roof as the dust clears.
     camera.position.x-=3.1*Math.sin(end.dir)*settle;
     camera.position.z+=3.1*Math.cos(end.dir)*settle;
     camera.position.y+=.88*settle;
     camera.position.lerp(aim,.13*settle);
    }
    const half=reducedMotion?Math.max(2.75,3.9/camera.aspect):
     Math.max(close?2.26-.29*settle:1.94,(close?3.1-.34*settle:3.1)/camera.aspect);
    const wide=2*Math.atan(half/camera.position.distanceTo(aim))*180/Math.PI;
    camera.fov=clamp(wide,reducedMotion?20:9,70);
    camera.lookAt(aim);
    if(!reducedMotion){
     shake*=Math.exp(-dt*7);
     camera.rotateX(shake*.029*Math.sin(age*61));
     camera.rotateZ(shake*.042*Math.sin(age*47+1)+(close?.061*(1-settle):0));
    }
   }
   const zoom=height*.955*Math.min(4,.477/Math.tan(camera.fov*Math.PI/360));
   cloud.update(elapsed,zoom);vapour.update(elapsed,zoom);
   return t>=.45;
  }
 };
}
