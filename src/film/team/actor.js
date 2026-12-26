import {light} from '../../device.js';
import {castActor} from '../actors.js';
import {contours} from './contours.js';
import {shape} from './shape.js';
import {eyeTones,skinTones} from './appearance.js';

// Portraits and story roles share the same face construction. Their clothing,
// grooming and animation differ (a working hand must stay on the tool).
export async function portraitActor(index,profile,{groom,badge,features=profile.shape,eyes=profile.eyes}){
 const iris=eyeTones[eyes][2].slice();
 const actor=await castActor('gatis',{map:profile.map,iris,index,opening:features.detail[0],groom,badge,
  shape:(p,row,selected)=>shape(index,p,row,selected,features)});
 const {geometry:skin,material}=actor.group.getObjectByName('gatis skin');
 if(!light)contours(skin);
 const {position,color}=skin.attributes;
 for(let i=0;i<position.count;i++){
  // The head atlas already carries a painted flush and eye shadow.
  if(position.getY(i)>1.62){
   color.setXYZ(i,.78*color.getX(i)+.22,.62*color.getY(i)+.38,.67*color.getZ(i)+.33);
  }else if(Math.abs(position.getX(i))>.22)color.setXYZ(i,.61,.60,.59);
 }
 material.color.fromArray(skinTones[profile.skin][2]);
 return {actor,material,iris};
}
