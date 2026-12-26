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
import {eyeTones,skinTones,original,sculpt} from './appearance.js';
import {recolor} from './wardrobe.js';
import {motion} from './motion.js';
export {team};

export async function portrait(index,style=original(index)){
 const profile=team[style.face],features=sculpt(style),iris=eyeTones[style.eyes][2].slice();
 const actor=await castActor('gatis',{map:profile.map,iris,index:style.face,opening:features.detail[0],
  groom:(...args)=>groom(style.face,...args),shape:(p,row,selected)=>shape(style.face,p,row,selected,features)});
 const {lower,angle,feet,hands}=stance(index,actor,style);
 const cut=hair(style.hair,actor),shirt=clothes(index,style),arms=sleeves(index,actor,style);
 const legs=trousers(index,actor,style),ground=shadow(feet);
 const {geometry:skin,material}=actor.group.getObjectByName('gatis skin');
 if(!light)contours(skin);
 const {position,color}=skin.attributes;
 for(let i=0;i<position.count;i++){
  // The head atlas already carries a painted flush and eye shadow.
  if(position.getY(i)>1.62){
   color.setXYZ(i,.78*color.getX(i)+.22,.62*color.getY(i)+.38,.67*color.getZ(i)+.33);
  }else if(Math.abs(position.getX(i))>.22)color.setXYZ(i,.61,.60,.59);
 }
 arms.traverse(m=>{if(m.isMesh)m.castShadow=m.receiveShadow=true});
 shirt.position.y-=lower;
 actor.group.add(shirt,arms,legs,ground);
 // Preserve the tailored fit while the shoulders rise and the torso turns.
 // The belt, shoes and contact shadows stay with the planted lower body.
 actor.bones.Spine.attach(shirt);
 actor.bones.Spine2.attach(arms);
 const [width,height]=team[index].fit;
 actor.group.scale.set(width,height,width);
 actor.group.name=team[index].name;
 const animate=motion(index,actor,shirt,angle,profile,hands);
 function colors(next){
  material.color.fromArray(skinTones[next.skin][2]);
  iris.splice(0,3,...eyeTones[next.eyes][2]);
  cut.userData.recolor(next.hairColor);
  recolor(shirt,arms,legs,next);
 }
 colors(style);
 function dispose(){
  // Hair ribbons share the actor's materials, the shirt its own maps.
  const used=new Set([...actor.fibres,actor.fibres[0].map]);
  function release(res){if(res&&!used.has(res)){used.add(res);res.dispose()}}
  for(const root of [cut,shirt,arms,legs,ground])root.traverse(m=>{
   if(!m.isMesh)return;
   release(m.geometry);
   if(!used.has(m.material)){release(m.material.map);release(m.material)}
  });
  actor.dispose();
 }
 return {group:actor.group,height,lower,angle,animate,colors,dispose};
}
