import {castActor} from '../actors.js';
import {shape} from './shape.js';
import {hair} from './hair.js';
import {stance} from './stance.js';
import {trousers} from './trousers.js';
import {sleeves} from './sleeves.js';
import {shadow} from './floor.js';
import {clothes} from './clothes.js';

// The portraits use the same head rig. Each has its own sculpt, diffuse
// map, iris tint, haircut, clothes and expression at rest.
export const team=[
 {name:'Gatis',map:()=>import('./gatis.jpg'),iris:[.95,.32,.13],face:{press:.14,browDown:.06,squint:.09},turn:.105,lean:-.06},
 {name:'Eduards',map:()=>import('./eduards.jpg'),iris:[.79,.64,.41],face:{smile:.3,browUp:.2},turn:.12,lean:.06},
 {name:'Kristiāns',map:()=>import('./kristians.jpg'),iris:[.72,.24,.1],face:{press:.23,browDown:.22},turn:-.065,lean:-.02},
 {name:'Klāvs',map:()=>import('./klavs.jpg'),iris:[.9,1,.85],face:{press:.1,squint:.07},turn:-.12,lean:.055},
 {name:'Ēriks',map:()=>import('./eriks.jpg'),iris:[.79,.49,.28],face:{press:.16,browDown:.14},turn:-.29,lean:.017},
 {name:'Tomass',map:()=>import('./tomass.jpg'),iris:[.81,.94,.98],face:{smile:.39,browUp:.16,squint:.14},turn:.025,lean:-.045}
];

export async function portrait(index){
 const {map,iris,face,lean,turn}=team[index];
 const actor=await castActor('gatis',{map,iris,shape:(p,row)=>shape(index,p,row)});
 const {lower,angle,feet}=stance(index,actor);
 const style=hair(index,actor),shirt=clothes(index),arms=sleeves(index,actor);
 const legs=trousers(index,actor),ground=shadow(feet);
 // Match the palms and exposed forearms to the colour of the new face.
 const {position,color}=actor.group.getObjectByName('gatis skin').geometry.attributes;
 for(let i=0;i<position.count;i++){
  if(position.getY(i)<1.50&&Math.abs(position.getX(i))>.22)color.setXYZ(i,.64,.59,.56);
 }
 arms.traverse(m=>{if(m.isMesh)m.castShadow=m.receiveShadow=true});
 shirt.position.y-=lower;
 actor.group.add(shirt,arms,legs,ground);
 const [width,height]=[[1,.99],[.92,1],[.98,.96],[.94,.985],[1.025,1.025],[.91,.944]][index];
 actor.group.scale.set(width,height,width);
 actor.group.name=team[index].name;
 function animate(time,yaw=0,tilt=0,smile=0){
  const t=time+index*.8,breath=Math.sin(t*1.95);
  const twist=(turn-angle)*.73+.03*Math.sin(t*1.2);
  actor.pose({Neck:[.006,twist*.31,lean*.36],Head:[-.02+.013*Math.sin(t*1.5),twist,lean+.01*Math.sin(t*.92)]},false);
  actor.group.rotation.y=angle-yaw;
  shirt.scale.z=shirt.scale.x*(1+.008*breath);
  const phase=(time+index*1.2)%10.33;
  const blink=n=>Math.max(0,1-Math.abs(phase-n)/(phase<n?.072:.148));
  actor.face({...face,smile:(face.smile||0)*(1-smile)+.58*smile,squint:(face.squint||0)+.18*smile,blink:Math.max(blink(1.95),blink(6.52),blink(6.91))});
  actor.look(.38*Math.sin(yaw)-angle-1.31*twist+.017*Math.tanh(Math.cos(t*2.35)*5),tilt*.79+.012+.008*Math.sin(3*t),1.25);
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
