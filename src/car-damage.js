import {bodyDents} from './dents.js';
import {bumper} from './bumpers.js';

// Use the speed lost into the obstacle, in m/s. Sliding fast along a wall only scuffs the paint.
export function carDamage({car,kind,size,scene,ground,blocked,glass,onGlass,shatter}){
 const dents=bodyDents(car,size.height),ends=new Map(),broken=new Set();
 function hit(dt,blows){
  let loose;
  if(blows)for(const blow of blows){
   const {speed,x,z,nx,nz}=blow;
   const normal=Math.hypot(nx,nz);
   if(speed<11||!Number.isFinite(speed+x+z+nx+nz)||!normal)continue;
   const end=Math.sign(z),length=end<0?size.front:size.rear;
   const headOn=Math.abs(z)>.6*length&&-nz*end>.55*normal;
   const pane=headOn?(end<0?0:1):(x<0?2:4)+(z>glass.post?1:0);
   // The T5 carries an open load behind its double cab.
   if(!(kind==='t5'&&pane===1)&&!broken.has(pane)){
    broken.add(pane);
    const hole=glass.breakPane(pane,x,z);
    onGlass?.(speed,pane===0);
    // The laminated windscreen crazes but holds together.
    if(pane!==0)shatter(car.chassis,size,pane,hole);
   }
   if(headOn&&speed>=16&&!ends.has(end)){
    const part=bumper(car,kind,scene,ground,blocked,end,blow);
    ends.set(end,part);
    (loose??=[]).push(part);
   }
  }
  const pending=dents.hit(dt,blows,loose);
  for(const part of ends.values())part.update(dt,pending);
 }
 function clear(){
  for(const part of ends.values())part.dispose();
  ends.clear();broken.clear();
 }
 return {
  hit,/** A bumper has come loose. */get torn(){return ends.size>0},
  repair(){clear();dents.repair();glass.repair()},
  dispose(){clear();dents.dispose();glass.dispose()}
 };
}
