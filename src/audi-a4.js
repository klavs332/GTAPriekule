import * as T from 'three';
import {enamel,plate} from './car.js';
import {finish} from './car-finish.js';
import {a4Panels} from './imported.js';

// GT Cars: Hyperspeed's Audi A4 Avant Quattro (B6), see tools/a4.mjs.
// The game provides the four wheel assemblies and the cockpit.
export const a4Body={
 color:'#adb4bf',plate:'A4 B6',badge:'A4',dial:260,
 axles:[-1.325,1.325],track:.758,radius:.317,arch:.366
};
export function*buildAvant({outside,cabin,spec,lod,mats,kit}){
 const glass=finish(enamel(0x101d24,295,0x353639),'glass');
 const clear=finish(enamel(0x8699a6,290,0x474747),'clear');
 clear.opacity=.17;
 for(const m of [glass,clear]){m.transparent=true;m.depthWrite=false}
 const rear=enamel(0xffffff,100,0x474747),lamp=enamel(0xffffff,85,0x929292);
 const tail=enamel(0xffffff,170,0x494949);
 tail.transparent=true;tail.depthWrite=false;tail.opacity=.36;
 const badge=enamel(0xffffff,77);badge.alphaTest=.45;
 const inside=enamel(0xbbbdbe,12,0x161717);
 const chrome=finish(enamel(0xb7bdc5,230,0x939597),'alloy');
 const panels={paint:mats.paint,black:mats.black,mirror:kit==='sport'?chrome:mats.paint,chrome,glass,clear,badge,lamp,rear,tail,inside};
 for(const m of Object.values(panels))m.defines={...m.defines,NO_SNOW:1};
 yield*a4Panels({chassis:outside,cabin,mats:panels,lod});
 const label=plate(spec.plate);
 for(const [z,y,turn] of [[-2.257,.46,Math.PI],[2.234,.801,0]]){
  const o=new T.Mesh(new T.PlaneGeometry(.516,.111),label);
  o.name='numurs';o.position.set(0,y,z);o.rotation.y=turn;outside.add(o);
 }
 return (brake,head,reverse)=>{
  lamp.emissive.setRGB(.82,.93,1).multiplyScalar(head*.74);
  rear.emissive.setRGB(1,.018,.006).multiplyScalar(brake?1.5:.12+head*.13);
  if(reverse)rear.emissive.addScalar(.25);
 };
}
