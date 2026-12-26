import {near} from './corners.js';
import {H} from './height.js';
import {calm,poor,level,pick} from './device.js';
import {festive} from './season.js';
import {breeze} from './wind.js';
import {sky} from './night.js';
import {kinds,seeded} from './tree-shapes.js';
import {birds} from './birds.js';
import {puffCloud} from './puffs.js';
import {flecks,LEAF} from './flecks.js';

// A gust arrives in the trees, shakes a few leaves loose and carries them
// downwind. Use the same drawing and ground contact as for leaves behind a car.
function fallingLeaves(scene,trunks){
 const trees=near(32),bits=flecks(scene),random=seeded(71);
 for(const trunk of trunks){
  if(!trunk.tree||trunk.height<4||random()>.32)continue;
  const kind=kinds[trunk.tree.type];
  if(kind.cone||kind.bare)continue;
  const p=[trunk.x,trunk.z];
  trees.add(p,p,29,trunk);
 }
 let due=0;
 return (dt,car)=>{
  const list=trees.at(car.x,car.z);
  if(!list.length||sky.wet>.55)return;
  due=Math.min(4,due+dt*pick(0,0,9,15)*(1-sky.wet));
  while(due>=1){
   due--;
   const tree=list[Math.floor(random()*list.length)],{x,z,height}=tree;
   if(tree.down||(x-car.x)**2+(z-car.z)**2>29**2)continue;
   const gust=breeze(x,z);
   if(random()>gust*.8)continue;
   const h=Math.min(height*.42,5),r=Math.min(height*.18,2.4),a=random()*6.28;
   bits.add(LEAF,x+r*Math.cos(a),H(x,z)+h,z+r*Math.sin(a),1.6*gust,-.3,1.2*gust,h+2,.055+.047*random());
  }
 };
}

function chimneys(scene,buildings){
 const homes=near(100),random=seeded(177),reach=pick(64,92,139,170);
 for(const {stove} of buildings)if(stove&&random()<.53){
  const spot=[stove.x,stove.z];
  homes.add(spot,spot,reach,{...stove,phase:random()*6.28,due:random()});
 }
 const smoke=puffCloud(scene,{name:'Priekule · skursteņu dūmi',limit:pick(100,190,420,620),
  tint:[.79,.815,.84],dark:[.15,.17,.22],drag:.8,lift:.06,calm:.27,wind:[.98,.735],rise:0,grow:.91,fade:1.55,solid:.89});
 let time=0;
 return (dt,car,height)=>{
  time+=dt;
  for(const s of homes.at(car.x,car.z)){
   const d=Math.hypot(s.x-car.x,s.z-car.z);
   if(d>=reach)continue;
   const gust=breeze(s.x,s.z),thick=(.19+.07*Math.sin(time*.7+s.phase))*Math.min(1,(reach-d)/24);
   s.due=Math.min(3,s.due+dt*(d<65?6:3));
   while(s.due>=1){
    s.due--;
    const drift=.15+gust*.69,eddy=(random()-.5)*.24;
    smoke.add(s.x,s.y,s.z,.8*drift-eddy,.95+random()*.45,.6*drift+eddy,4+random()*2,.46,3.8+random()*2,thick);
   }
  }
  smoke.update(dt,height);
 };
}

/** Before spray() draws the shared flecks. A separate picture of the map has no moving subjects. */
export function outdoors(scene,town,trunks,reducedMotion){
 if(reducedMotion||calm||poor)return ()=>{};
 const flock=birds(scene,town.roads);
 const weather=festive?chimneys(scene,town.buildings):level==='full'?fallingLeaves(scene,trunks):null;
 return (dt,car,others,life,height)=>{
  flock(dt,car,others,life);
  weather?.(dt,car,height);
 };
}
