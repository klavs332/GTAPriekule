import {team} from './profiles.js';
import {wardrobe} from './wardrobe.js';

// Swatches are sRGB examples. The face and body share the same linear tint,
// preserving the freckles, lips, blush and variation in the original maps.
export const skinTones=[
 ['Gaišs',0xe8b797,[1,1,1]],
 ['Saulains',0xd39b78,[.79,.724,.677]],
 ['Zeltains',0xbe815d,[.70,.615,.565]],
 ['Bronzas',0xa06848,[.54,.425,.36]],
 ['Brūns',0x81503b,[.36,.27,.235]],
 ['Tumšs',0x58372a,[.20,.14,.12]]
];
export const eyeTones=[
 ['Tumši brūnas',0x4c3025,[.41,.2,.13]],
 ['Brūnas',0x915535,[.78,.38,.18]],
 ['Lazdu',0xb19155,[.9,.68,.26]],
 ['Zaļas',0x728a65,[.46,.79,.43]],
 ['Zilas',0x678eaf,[.47,.73,1]],
 ['Pelēkas',0x94a2a3,[.72,.8,.82]]
];
export const hairCuts=['Īss griezums','Uz sāniem','Viļņaini','Ar celiņu','Atglausti','Īsi, uz augšu'];
export const shapes=['Dabiskas','Maigākas','Platāks žoklis','Ovālas'];

// Work in the same millimetres as the face profiles, before computing
// normals and expression targets. Leave lids, lashes and teeth in place.
export function sculpt({face,form}){
 const base=team[face].shape;
 const outline=base.outline.slice(),cheek=base.cheek.slice(),contour=base.contour.slice();
 if(form===1){
  outline[1]+=2.6;cheek[1]+=1.7;cheek[2]+=.7;contour[1]*=.36;contour[2]*=.73;
 }else if(form===2){
  outline[1]+=1.4;outline[2]+=4;outline[3]+=3;contour[3]+=1.35;
 }else if(form===3){
  outline[0]-=1.6;outline[2]-=2.2;outline[3]-=1.8;contour[2]*=.55;
 }
 return {...base,outline,cheek,contour};
}

export function original(index){
 const {top,pants,topColor,pantsColor,shoeColor}=wardrobe[index];
 return {face:index,form:0,skin:team[index].skin,eyes:team[index].eyes,
  hair:index,hairColor:team[index].hair.tone,top,pants,topColor,pantsColor,shoeColor};
}
const geometryFields=['face','form','hair','top','pants'];
export const sameModel=(a,b)=>geometryFields.every(field=>a[field]===b[field]);

const limits={face:team.length,form:shapes.length,skin:skinTones.length,eyes:eyeTones.length,
 hair:hairCuts.length,top:wardrobe.length,pants:wardrobe.length};
const key=index=>'priekule-komanda-'+team[index].name;
export function readStyle(index){
 const style=original(index);
 try{
  const saved=JSON.parse(localStorage.getItem(key(index)));
  if(saved)for(const field of Object.keys(style)){
   const value=saved[field];
   if(Number.isInteger(value)&&value>=0&&value<(limits[field]??0x1000000))style[field]=value;
  }
 }catch{}
 return style;
}
export function keepStyle(index,style){
 try{
  if(style)localStorage.setItem(key(index),JSON.stringify(style));
  else localStorage.removeItem(key(index));
  return true;
 }catch{return false}
}
