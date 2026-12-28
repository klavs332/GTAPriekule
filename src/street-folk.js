// Draws the one who waits beside his car, see street-stand.js: a single figure that turns to the player and waves when he comes.
// The car itself is drawn by peers.js like that of any other driver.
import * as T from 'three';
import {roadHeight} from './height.js';
import {light,calm,part} from './device.js';
const {pick}=part('sikumi');
import {plainMaterial} from './instances.js';
import {standing,plainFigure} from './onlookers.js';
const REACH=pick(90,120,160,200),WAVE=[6,45]; // metres: seen at all, and from where to where he waves
const ARMS=[[2.55,.45,.14],[.10,.16]];
export function streetFigure(scene,prepare=()=>()=>true){
 const ground=roadHeight(),shapes=new Map(),m=new T.Mesh(new T.BufferGeometry(),plainMaterial());let ready=null,clock=0,dir=null,shown='';
 m.name='Priekule · izaicinātājs';m.visible=false;m.castShadow=!light;m.receiveShadow=true;m.rotation.order='YXZ';scene.add(m);
 const shape=(id,[wear,seed,top])=>{if(!shapes.has(id))shapes.set(id,light?plainFigure(top,ARMS):standing(wear,seed,...ARMS,top));return shapes.get(id)};
 return {hide(){m.visible=false},
  /** `folk` is `near` of street-stand.js, or null. */
  update(dt,folk,eye){
   const o=folk?.man,away=o?Math.hypot(o.x-eye.x,o.z-eye.z):Infinity;
   if(!o||o.hidden||away>REACH){m.visible=false;return}
   if(shown!==folk.id){shown=folk.id;m.geometry=shape(folk.id,o.look);dir=o.dir;ready=prepare(m)}
   if(ready?.())ready=null;
   if(!(m.visible=!ready))return;
   clock+=dt;const turn=Math.atan2(Math.sin(o.dir-dir),Math.cos(o.dir-dir));dir+=turn*(dt?1-Math.exp(-dt*4):1);
   const wave=!calm&&away>WAVE[0]&&away<WAVE[1]?1:0;
   m.position.set(o.x,ground(o.x,o.z)+.01,o.z);
   m.rotation.set(0,Math.PI-dir+wave*.10*Math.sin(clock*5),wave*.035*Math.sin(clock*5)+.008*Math.sin(clock*1.3));
  }};
}
