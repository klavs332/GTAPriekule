// The scenic camera: the car stands and is seen from one place after another, each picture moving slowly.
// It starts with a key or after two minutes at rest, see game.js. Any key, button or touch ends it.
import {H,clamp} from './height.js';
import {blocked,trunks} from './town.js';

/** Seconds at rest after which it starts by itself. */
export const REST=120;
/** A picture stays for so many seconds. */
export const LONG=9;
/**
 * From where to where the camera goes: [angle round the car, metres away, metres above the ground]. The angle is 0 in front of
 * the car and π behind it, and every picture is also there on the other side. `aim` is what is in the middle: metres ahead of
 * the middle of the car and above the ground. `fov` is for a wide screen.
 */
export const shots=[
 {name:'priekša',from:[.5,6.6,1.25],to:[.95,6.2,1.05],aim:[0,.7],fov:40},
 {name:'drons',from:[2.4,30,15],to:[3.1,24,21],aim:[0,.6],fov:42},
 {name:'zemu',from:[.42,5.2,.5],to:[.12,4.7,.42],aim:[.4,.62],fov:44},
 {name:'sāns',from:[1.3,7.6,.95],to:[1.8,7.2,.9],aim:[0,.7],fov:38},
 {name:'tālumā',from:[.72,34,5.6],to:[.9,31,5],aim:[0,.8],fov:15},
 {name:'aizmugure',from:[2.6,6.3,.75],to:[2.2,6,1],aim:[0,.7],fov:41},
 {name:'celtnis',from:[2.75,8.5,1.1],to:[2.95,11,7.5],aim:[1,.8],fov:50},
 {name:'ritenis',from:[1.02,3.7,.6],to:[.8,3.5,.5],aim:[1.1,.5],fov:40},
 {name:'no augšas',from:[.1,3,15],to:[.75,3,19],aim:[0,.4],fov:44},
 {name:'iela',from:[2.9,8.2,1.7],to:[3.35,7.4,1.5],aim:[7,1.2],fov:58}
];
const HOUSE=13,TOWER=26; // metres: a line of sight above that passes over nearly every house, the camera itself stays out of the high ones too
const ease=k=>k*k*(3-2*k);

/** Where the camera of a picture is at `k`, 0..1, and what it looks at. */
export function place(shot,side,k,{x,z,dir,size=1}){
 const mix=i=>shot.from[i]+(shot.to[i]-shot.from[i])*k,angle=dir+mix(0)*side,far=mix(1)*size,f=Math.sin(dir),g=-Math.cos(dir);
 const a=x+Math.sin(angle)*far,b=z-Math.cos(angle)*far,ground=H(x,z),[ahead,above]=shot.aim,u=x+f*ahead,v=z+g*ahead;
 return {x:a,z:b,y:Math.max(H(a,b)+.35,ground+mix(2)*size),to:{x:u,z:v,y:(ahead>2?H(u,v):ground)+above*size}};
}
/** How much stands between the camera and the car: 0 is a clear view. */
export function hidden(at,car,trees=trunks){
 const eye=H(car.x,car.z)+.8,dx=car.x-at.x,dz=car.z-at.z,far=Math.hypot(dx,dz),n=Math.ceil(far/.5);let bad=0;
 // The last metres are the car itself.
 for(let i=0;i<=n;i++){
  const k=i/n;if(far*(1-k)<2.6)break;
  const x=at.x+dx*k,z=at.z+dz*k,up=at.y+(eye-at.y)*k-H(x,z);
  if(up<.1)bad+=2;
  const start=far*k<3;
  if(up<(start?TOWER:HOUSE)&&blocked(x,z,i?.15:.8,true))bad+=start?20:2;
  else if(up<1.7&&blocked(x,z,.1,false,false))bad++; // a fence hides only a low view
 }
 for(const t of trees){
  // The nearest point of the line on the map, and how high above the foot of the tree it is there.
  if(Math.abs(t.x-at.x)>far+6||Math.abs(t.z-at.z)>far+6)continue;
  const k=clamp(((t.x-at.x)*dx+(t.z-at.z)*dz)/(far*far||1),0,1),off=Math.hypot(at.x+dx*k-t.x,at.z+dz*k-t.z);
  const up=at.y+(eye-at.y)*k-H(t.x,t.z),crown=up>t.height*.25&&up<t.height;
  if(up<t.height&&off<(crown?t.height*.24:.45))bad+=4;
 }
 return bad;
}
/** `still`: the player has asked for less motion, so the pictures only change. */
export function scenicView({still=false,random=Math.random}={}){
 let on=false,time=0,now=null,left=[];
 function next(car){
  if(!left.length){
   left=[...shots];
   for(let i=left.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[left[i],left[j]]=[left[j],left[i]]}
   if(left.at(-1)===now?.shot)left.reverse(); // not the same one twice
  }
  // The first of the remaining pictures with a clear view, or the clearest of them all.
  let best=null;const side=random()<.5?-1:1;
  for(let i=left.length-1;i>=0&&best?.bad!==0;i--)for(const s of [side,-side]){
   const bad=[0,.5,1].reduce((sum,k)=>sum+hidden(place(left[i],s,k,car),car),0);
   if(!best||bad<best.bad)best={shot:left[i],side:s,bad};
   if(!bad)break;
  }
  // What is left are the pictures with a house in the way: all of them once more instead.
  if(best.bad&&left.length<shots.length-1){left=[];return next(car)}
  left.splice(left.indexOf(best.shot),1);now=best;time=0;
 }
 return {
  get on(){return on},get shot(){return now?.shot.name},
  start(){on=true;now=null;left=[]},
  stop(){on=false;now=null},
  /** Puts the camera where it is after `dt` more seconds. `car` is {x,z,dir,size}. */
  film(dt,camera,car){
   if(!now||(time+=dt)>=LONG)next(car);
   const at=place(now.shot,now.side,still?.5:ease(time/LONG)*.5+time/LONG*.5,car);
   camera.position.set(at.x,at.y,at.z);
   // On an upright phone the car still has to fit in.
   camera.fov=Math.min(80,2*Math.atan(Math.tan(now.shot.fov*Math.PI/360)*clamp(1.5/camera.aspect,1,2.2))*180/Math.PI);
   camera.lookAt(at.to.x,at.to.y,at.to.z);
  }
 };
}
