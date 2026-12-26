// Behind the end of the haze everything has the colour of the haze. A house or a tower still stands out
// a little against the sky, the taller the farther away. Signs, lamps and front gardens do not.
import {Box3,Sphere,Vector3} from 'three';
// Metres of distance for each metre of height.
const SOURCES={landmarks:10,shops:10,flats:10,buildings:10,props:0,verges:0,schoolyard:0};
/** `share` is how much of the usual way one sees at the moment, `goal` where it is going, see viewShare() in quality.js. */
export const sight={share:1,goal:1};
export const reachOf=(end,height,slope)=>end+12+height*slope;
export function hazeEnd(scene){
 const list=[],ball=new Sphere(),box=new Box3(),size=new Vector3();
 for(const o of scene.children){
  const slope=SOURCES[/^src\/(.+)\.js$/.exec(o.userData.source)?.[1]];if(slope===undefined||o.isLight)continue;
  const whole=new Sphere();whole.makeEmpty();let height=0;o.updateMatrixWorld(true);
  o.traverse(m=>{
   const g=m.geometry;if(!g||m.isInstancedMesh)return;
   if(!g.boundingSphere)g.computeBoundingSphere();whole.union(ball.copy(g.boundingSphere).applyMatrix4(m.matrixWorld));
   if(slope){if(!g.boundingBox)g.computeBoundingBox();height=Math.max(height,box.copy(g.boundingBox).applyMatrix4(m.matrixWorld).getSize(size).y)}
  });
  if(!whole.isEmpty())list.push({o,x:whole.center.x,z:whole.center.z,near:whole.radius+reachOf(0,height,slope),mine:false});
 }
 // Most modules set `visible` anew in every frame, some never do: what was hidden here is shown again here.
 return (x,z)=>{
  const end=scene.fog.far;
  for(let i=0;i<list.length;i++){
   const k=list[i],o=k.o,dx=k.x-x,dz=k.z-z,far=end+k.near;
   if(dx*dx+dz*dz>far*far){if(o.visible){o.visible=false;k.mine=true}}
   else if(k.mine){k.mine=false;o.visible=true}
  }
 };
}
