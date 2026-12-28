import {H} from './height.js';
import {footing} from './tread.js';
import {winter} from './season.js';
import {roadSpecs as specs} from './specs.js';
import {part} from './device.js';
const {light,pick}=part('dumi');
import {puffCloud} from './puffs.js';
const NEAR=120,clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
/**
 * How hard the front and the rear tyres of a car smoke on dry asphalt, 0..1 each. It follows
 * how fast the rubber rubs over the road in m/s: locked, spinning or sliding sideways.
 */
export function rubbing(c,drive='rear',out=[0,0]){
 const v=Math.abs(c.speed),angle=Math.abs(Math.sin(c.slip||0)),side=angle>.12?v*(angle-.06):0;
 const spin=c.gas?Math.abs(c.spin||0):0,smoke=rub=>clamp((rub-1.6)/7);
 const driven=Math.hypot(side,spin),rear=c.locked||c.hand?v:drive==='front'?Math.hypot(side,c.gas?c.spinRear||0:0):driven;
 out[0]=smoke(drive==='front'?driven*.8:side*.45);out[1]=smoke(rear);return out;
}
/** White smoke from the tyres of every car near the camera, in one point cloud. */
export function tyreSmoke(scene){
 if(winter)return ()=>{};
 const heat=new Map(),rub=[0,0],{cloud,add,update}=puffCloud(scene,{name:'Priekule · riepu dūmi',limit:pick(80,150,320,620),tint:[.86,.865,.875],dark:[.13,.135,.15],solid:.45,
  largest:420,drag:1.8,calm:.5,fade:1.35,rise:.22});
 function emit(dt,id,c,shape,drive){
  if(!shape?.axles){heat.delete(id);return} // his car is not built yet, or not any more
  let h=heat.get(id);if(!h)heat.set(id,h={warm:[0,0],owed:[0,0]});
  const far=c.ghost||Math.hypot(c.x-cloud.userData.x,c.z-cloud.userData.z)>NEAR;
  if(far)rub[0]=rub[1]=0;else rubbing(c,drive,rub);
  const f=Math.sin(c.dir),g=-Math.cos(c.dir),going=c.dir+(c.slip||0),tx=Math.sin(going)*c.speed,tz=-Math.cos(going)*c.speed;
  for(let i=0;i<2;i++){
   // Only a wheel that stands on asphalt smokes.
   let left=false,right=false;
   if(!far&&(rub[i]||h.warm[i]>.04)){
    const a=shape.axles[i],x=c.x-f*a,z=c.z-g*a,w=shape.track;
    left=footing(x+g*w,z-f*w)===0;right=footing(x-g*w,z+f*w)===0;
   }
   if(!left&&!right)rub[i]=0;
   // Rubber has to get hot first, and smokes a moment longer.
   h.warm[i]+=(rub[i]-h.warm[i])*(1-Math.exp(-dt*(rub[i]>h.warm[i]?5:7)));
   const warm=h.warm[i];if(warm<.04){h.owed[i]=0;continue}
   h.owed[i]=Math.min(8,h.owed[i]+dt*(18+72*warm)*(light?.45:1));
   while(h.owed[i]>=1){
    h.owed[i]--;
    const s=Math.random()<.5?-1:1,late=Math.random()*dt,z=shape.axles[i];
    if(!(s<0?left:right))continue;
    const x=c.x-f*z-g*s*shape.track-tx*late,Z=c.z-g*z+f*s*shape.track-tz*late,back=(1+3*warm)*Math.random();
    // Most of it tears apart at once, some hangs over the road and drifts away with the wind.
    const stays=pick(0,0,.12,.25)>Math.random()?1.7:1;
    add(x,H(x,Z)+.16,Z,tx*.42-f*back+(Math.random()-.5)*1.5,.35+Math.random()*.6,tz*.42-g*back+(Math.random()-.5)*1.5,
     Math.min(4.7,(1+Math.random()*.9+warm*1.7)*stays),.32+Math.random()*.25,(1.5+warm*2.5)*Math.sqrt(stays),(.17+warm*.44)/stays);
   }
  }
 }
 /** `shapeOf(id)` gives the model of another car, with its axles and track. */
 return (dt,car,shape,others,shapeOf,camera,height)=>{
  if(dt>0){
   cloud.userData.x=camera.position.x;cloud.userData.z=camera.position.z;
   emit(dt,'me',car,shape,(car.spec||specs[car.kind])?.drive);
   for(const o of others)emit(dt,o.id,o,shapeOf(o.id),(o.spec||specs[o.kind])?.drive);
   if(heat.size>others.length+1){const here=new Set(others.map(o=>o.id));for(const id of heat.keys())if(id!=='me'&&!here.has(id))heat.delete(id)}
  }
  update(dt,height);
 };
}
