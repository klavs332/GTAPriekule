import {light} from '../../device.js';
import {contours} from './contours.js';
import {castActor} from '../actors.js';
import {shape} from './shape.js';
import {hair} from './hair.js';
import {stance} from './stance.js';
import {trousers} from './trousers.js';
import {sleeves} from './sleeves.js';
import {shadow} from './floor.js';
import {clothes} from './clothes.js';
import {groom} from './groom.js';
import {team} from './profiles.js';
export {team};

export async function portrait(index){
 const {map,iris,face,lean,turn,pitch,fit,shape:{detail}}=team[index];
 const actor=await castActor('gatis',{map,iris,index,opening:detail[0],
  groom:(...args)=>groom(index,...args),shape:(...args)=>shape(index,...args)});
 const {lower,angle,feet}=stance(index,actor);
 const style=hair(index,actor),shirt=clothes(index),arms=sleeves(index,actor);
 const legs=trousers(index,actor),ground=shadow(feet);
 // Match the palms and exposed forearms to the colour of the new face.
 const skin=actor.group.getObjectByName('gatis skin').geometry;
 if(!light)contours(skin);
 const {position,color}=skin.attributes;
 for(let i=0;i<position.count;i++){
  if(position.getY(i)<1.50&&Math.abs(position.getX(i))>.22)color.setXYZ(i,.64,.59,.56);
 }
 arms.traverse(m=>{if(m.isMesh)m.castShadow=m.receiveShadow=true});
 shirt.position.y-=lower;
 actor.group.add(shirt,arms,legs,ground);
 const [width,height]=fit;
 actor.group.scale.set(width,height,width);
 actor.group.name=team[index].name;
 function animate(time,yaw=0,tilt=0,smile=0){
  const t=time+index*.8,breath=Math.sin(t*1.95);
  const twist=(turn-angle)*.73+.03*Math.sin(t*1.2);
  actor.pose({Neck:[.006,twist*.31,lean*.36],Head:[pitch+.013*Math.sin(t*1.5),twist,lean+.01*Math.sin(t*.92)]},false);
  actor.group.rotation.y=angle-yaw;
  shirt.scale.z=shirt.scale.x*(1+.008*breath);
  const phase=(time+index*1.2)%10.33;
  const blink=n=>Math.max(0,1-Math.abs(phase-n)/(phase<n?.072:.148));
  actor.face({...face,smile:(face.smile||0)*(1-smile)+(index===5?.43:.5)*smile,squint:(face.squint||0)+.16*smile,blink:Math.max(blink(1.95),blink(6.52),blink(6.91))});
  // Brief fixations, the eyes counter-rotate with the nod of the head.
  const glance=.015*Math.tanh(6*Math.cos(t*1.56))+.005*Math.sin(t*2.8);
  actor.look(.41*Math.sin(yaw)-.91*(angle+1.31*twist)+glance,tilt*.79+pitch+.019+.013*Math.sin(t*1.5),2.1);
 }
 function dispose(){
  // Hair ribbons share the actor's materials, the shirt its own maps.
  const used=new Set(actor.fibres);
  function release(res){if(res&&!used.has(res)){used.add(res);res.dispose()}}
  for(const root of [style,shirt,arms,legs,ground])root.traverse(m=>{
   if(!m.isMesh)return;
   release(m.geometry);
   if(!used.has(m.material)){release(m.material.map);release(m.material)}
  });
  actor.dispose();
 }
 return {group:actor.group,height,lower,animate,dispose};
}
