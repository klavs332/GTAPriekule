import {detail} from './bodywork.js';
import * as T from 'three';
import {enamel,plate,assembly} from './car.js';
import {finish} from './car-finish.js';
import {carPanels} from './imported.js';
import {civicWheel} from './civic.js';

export const sports={
 gc8:{color:'#1949ba',plate:'GC-828',dial:280,axles:[-1.26,1.26],track:.736,radius:.307,arch:.348,extent:[-2.11,2.23],plates:[[-2.116,.38],[2.21,.447]]},
 gsx:{color:'#b51b28',plate:'GS-420',dial:260,axles:[-1.28,1.28],track:.755,radius:.313,arch:.353,extent:[-2.21,2.06],plates:[[-2.208,.356],[2.055,.495]]},
 c5:{color:'#edb717',plate:'LS-605',dial:320,axles:[-1.33,1.33],track:.79,radius:.334,arch:.38,extent:[-2.39,2.32],plates:[[-2.34,.38],[2.32,.624]]}
};
export function sportsWheel(id){
 const r=sports[id].radius;
 function* wheel(w,s,m){
  if(id==='gc8')m.alloy.color.setHex(0xdba247);
  yield*civicWheel(w,s,m,r,id==='gc8'?10:5,detail.grid<1);
 }
 wheel.whole=r;return wheel;
}
export function* buildSports(id,{outside,cabin,spec,lod,mats}){
 const glass=finish(enamel(0x192d42,280,0x35424f),'glass');
 glass.transparent=true;glass.depthWrite=false;glass.opacity=.53;
 const lamp=enamel(0xc9d2db,190,0x999999),amber=enamel(0xed8610,110),tail=enamel(0xb90e1b,120);
 mats.paint.name='paint';glass.name='glass';lamp.name='lamp';tail.name='tail';
 yield*carPanels(id,{chassis:outside,cabin,lod,mats:{...mats,glass,lamp,amber,tail}});
 const a=assembly(outside);
 a.box(mats.dark,[0,.237,0],[1.3,.09,3.54]);
 for(const x of [-spec.track,spec.track])for(const z of spec.axles)a.add(new T.CylinderGeometry(spec.arch,spec.arch,.145,24,1,true,0,Math.PI),mats.dark,[x,spec.radius,z],[0,0,Math.PI/2]);
 if(id==='gc8')a.rod(mats.dark,[-.296,.307,2.14],[-.296,.307,2.228],.047,32);
 if(id==='gsx'){
  a.add(new T.CylinderGeometry(.062,.062,.27,32,1,true),mats.chrome,[-.49,.225,1.89],[Math.PI/2,0,0]);
  a.rod(mats.dark,[-.49,.225,1.83],[-.49,.225,2.015],.056,32);
 }
 yield*a.steps();
 const label=plate(spec.plate);
 for(const [z,y] of spec.plates){
  const o=new T.Mesh(new T.PlaneGeometry(.438,.105),label);
  o.name='numurs';o.position.set(0,y,z);o.rotation.y=z<0?Math.PI:0;outside.add(o);
 }
 return (brake,head,reverse)=>{
  lamp.emissive.setRGB(1,.92,.78).multiplyScalar(head);
  tail.emissive.setRGB(1,.008,.002).multiplyScalar(brake?1.6:.09+head*.2);
  if(reverse)tail.emissive.addScalar(.25);
 };
}
