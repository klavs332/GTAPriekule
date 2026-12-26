import {H} from './height.js';
import {light,pick} from './device.js';
import {festive} from './season.js';
import {puffCloud} from './puffs.js';
// Diesel smoke of every car near the camera in one point cloud, and in the cold the white breath of a warm
// engine. Where a car's tailpipe ends: sideways, height, back from the middle.
const pipes={bmw:[-.43,.25,2.34],golf:[-.444,.221,1.826],bora:[-.35,.19,2.2],golf3:[-.42,.232,1.92],golf3t:[-.42,.232,1.92],e91:[-.474,.309,2.359],s4:[-.415,.279,2.27],audi80:[-.42,.21,2.30],audi80r:[.22,.262,2.40],passat:[-.46,.25,2.27],b6:[-.495,.206,2.35],superb:[-.50,.255,2.51],tt:[-.32,.285,1.95],e90:[-.505,.295,2.34],m4:[-.38,.317,2.49],g63:[-1.04,.40,.80],e36:[-.367,.258,2.32],e39:[-.465,.262,2.45],e46t:[-.43,.25,2.30],xc60:[-.55,.27,2.42],t5:[-.55,.30,3.05]};
const NEAR=140;
export function exhaust(scene){
 const limit=pick(110,180,300,420),owed=new Map(),how={drag:2.1,lift:.18,grow:.75,fade:1.5,soon:18,rise:0,largest:260};
 const soot=puffCloud(scene,{name:'Priekule · izplūdes dūmi',limit,tint:[.085,.08,.077],dark:[.014,.014,.014],...how});
 const breath=festive?puffCloud(scene,{name:'Priekule · izplūdes tvaiks',limit:pick(50,90,160,240),tint:[.88,.905,.94],dark:[.10,.11,.135],solid:.35,...how,largest:320}):null;
 /** `cars`: [{id,kind,x,z,dir,speed,soot}], soot from tuning.js. `pipesOf(id)`: the tailpipes of a body kit, if there is one. */
 return (dt,cars,camera,height,pipesOf=()=>null)=>{
  for(const c of cars){
   const at=pipesOf(c.id)?.[0]||pipes[c.kind],near=at&&Math.hypot(c.x-camera.position.x,c.z-camera.position.z)<NEAR;
   if(!near||!(c.soot>.02||festive)){owed.delete(c.id);continue}
   const f=Math.sin(c.dir),g=-Math.cos(c.dir),back=at[2],much=light?.45:1;
   if(festive&&dt>0){
    // It hangs behind a standing car and is torn away at speed.
    const v=Math.abs(c.speed);let n=dt*(9+3*Math.min(6,v))*much;
    for(;Math.random()<n;n--){
     const late=Math.random()*dt*c.speed,x=c.x-f*(back+late)-g*at[0],z=c.z-g*(back+late)+f*at[0],out=.7+Math.random()*.8;
     breath.add(x,H(x,z)+at[1],z,f*(c.speed*.3-out)+(Math.random()-.5)*.4,.12+Math.random()*.25,g*(c.speed*.3-out)+(Math.random()-.5)*.4,
      .9+Math.random()*1.5,.12+Math.random()*.08,.8+Math.random()*.9,.20/(1+v*.035));
    }
   }
   if(!(c.soot>.02))continue;
   let due=Math.min(6,(owed.get(c.id)||0)+dt*(14+70*c.soot)*much);
   for(;due>=1;due--){
    // Spread over the distance driven since the last frame, or fast cars leave gaps.
    const late=Math.random()*dt*c.speed,x=c.x-f*(back+late)-g*at[0],z=c.z-g*(back+late)+f*at[0],out=1.4+Math.random()*1.3+c.soot*2.2;
    soot.add(x,H(x,z)+at[1],z,f*(c.speed*.30-out)+(Math.random()-.5)*.8,.25+Math.random()*.55,g*(c.speed*.30-out)+(Math.random()-.5)*.8,
     .7+Math.random()*.8+c.soot*1.3,.16+Math.random()*.14,1.1+c.soot*2.4,Math.min(.8,.16+c.soot*.95));
   }
   owed.set(c.id,due);
  }
  soot.update(dt,height);breath?.update(dt,height);
 };
}
