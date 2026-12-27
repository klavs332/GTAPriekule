// A car that stands in a lot, a workshop or a garage, seen from down the street. Close by it is about 50 draw calls, and a street of workshops
// has a dozen such cars. From afar it gets the simple shape of the moving ones, see far-car.js, at the same distances.
import {farCar,isFar} from './far-car.js';
import {left} from './steps.js';

const BEHIND=9; // metres that the camera may be nearer to it than the player's car
const known=new WeakMap(); // auto -> its far shape
let busy=null; // one of them is made at a time
/**
 * Call it in every frame for each parked `auto` that is in the scene, the player at `x`,`z`. `prepare` as in peers.js. `close`: a film or
 * a visit shows it from near by. The shape is made when it is first needed, in small steps.
 */
export function standFar(auto,x,z,prepare,close=false){
 if(auto.group.matrixWorldNeedsUpdate)return; // just put there: nobody knows yet where it stands
 let p=known.get(auto);
 const {elements:e}=auto.group.matrixWorld,far=!close&&isFar(Math.max(0,Math.hypot(e[12]-x,e[14]-z)-BEHIND),51,!!p?.far.shown);
 if(!p){
  if(!far||busy||!auto.group.visible)return;
  known.set(auto,p={far:farCar(auto),made:false,ready:null});busy=p;
 }
 if(!p.made){
  if(busy&&busy!==p)return;
  busy=p;if(!p.far.work(Math.min(1,left())))return;
  busy=null;p.made=true;
  // It never moves and throws no shadow, like the car itself, see park() in garages.js.
  auto.chassis.traverse(o=>{if(o.userData.moves)o.castShadow=o.userData.moves=false});
  auto.group.matrixWorldNeedsUpdate=true;p.ready=prepare(p.far.mesh);
 }
 if(p.ready?.())p.ready=null;
 p.far.show(far&&!p.ready);
}
/** It is taken out of the scene and may be shown elsewhere, whole. */
export function standNear(auto){known.get(auto)?.far.show(false)}
/** Before the car itself is thrown away. */
export function forgetFar(auto){
 const p=known.get(auto);if(!p)return;
 if(busy===p)busy=null;
 p.far.show(false);p.far.dispose();known.delete(auto);
}
