// The spectators of a drift contest, a draw call for each kind of them. Where they stand is in drift-fans.js.
import * as T from 'three';
import {roadHeight} from './height.js';
import {part} from './device.js';
const {light,pick}=part('sikumi');
import {fansOf} from './drift-fans.js';
import {fit} from './in-view.js';
import {plainMaterial} from './instances.js';
import {onlookers,plainOnlookers} from './onlookers.js';

const REACH=pick(75,100,130,220),FACES=pick(0,0,9,24),MOVED=5; // metres: seen at all, seen with a face, between two looks
const MOST=pick(60,130,200),EVERY=light?2:1,KINDS=pick(4,8,8);
export function driftCrowd(scene){
 const make=(g,most,sharp)=>{
  const mesh=new T.InstancedMesh(g,plainMaterial('many'),most);mesh.name='drift-crowd';mesh.receiveShadow=true;mesh.castShadow=sharp;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  // One under the ground until the first frame, so that the shaders are ready before a contest.
  mesh.setMatrixAt(0,new T.Matrix4().makeTranslation(0,-500,0));mesh.count=1;mesh.frustumCulled=false;scene.add(mesh);return mesh;
 };
 const plain=plainOnlookers().slice(0,KINDS).map(g=>make(g,MOST,false)),fine=FACES?onlookers().map(({near})=>make(near,40,true)):[],all=[...plain,...fine];
 const pose=new T.Object3D();let shown=null,list=[],from=null,drawn=false,away=false;
 function sort(x,z){
  from=[x,z];for(const m of all)m.count=0;
  for(const o of list){
   const d=Math.hypot(o.x-x,o.z-z);if(d>REACH)continue;
   const m=d<FACES?fine[o.kind]:plain[o.kind%KINDS];if(m.count>=m.instanceMatrix.count)continue;
   m.setMatrixAt(m.count++,o.matrix);
  }
  for(const m of all){m.visible=m.count>0;if(!m.count)continue;m.frustumCulled=true;fit(m,0);m.instanceMatrix.clearUpdateRanges();m.instanceMatrix.addUpdateRange(0,m.count*16);m.instanceMatrix.needsUpdate=true}
 }
 /** `track` of the contest that is going on, or null. */
 return (track,car)=>{
  if(!track){
   // Drawn once to have the shaders, and from the second frame on only at a contest.
   if(!away){for(const m of all)m.visible=!drawn;away=drawn;drawn=true}
   shown=null;return;
  }
  drawn=true;away=false;
  if(track!==shown){
   shown=track;from=null;const height=roadHeight();
   list=fansOf(track).filter((_,i)=>i%EVERY===0).map(({x,z,dir,kind},i)=>{
    pose.position.set(x,height(x,z),z);pose.rotation.set(0,dir,0);pose.scale.setScalar(.94+.11*(i*.618%1));pose.updateMatrix();return {x,z,kind,matrix:pose.matrix.clone()};
   });
  }
  if(!from||Math.hypot(car.x-from[0],car.z-from[1])>MOVED)sort(car.x,car.z);
 };
}
