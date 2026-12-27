import * as T from 'three';
import {assembly,enamel,plate} from './car.js';
import {finish} from './car-finish.js';
import {lens} from './car-lens.js';
import {carPanels} from './imported.js';

// 1991 Honda Civic EG6 by rifdanzz, CC BY 4.0. See tools/hatch-saloon.mjs.
export const civicBody={color:'#d32329',plate:'EG-160',dial:240,axles:[-1.285,1.285],track:.7375,radius:.289,arch:.335};
export function*civicWheel(w,s,m){
 const rot=[0,0,Math.PI/2],ring=(mat,r,h,x)=>w.add(new T.CylinderGeometry(r,r,h,40),mat,[s*x,0,0],rot);
 ring(m.tread,.287,.158,0);
 w.add(new T.TorusGeometry(.252,.037,10,44),m.rubber,[s*.059,0,0],[0,Math.PI/2,0]);
 ring(m.black,.207,.166,0);ring(m.steel,.132,.011,.085);
 w.add(new T.TorusGeometry(.192,.012,8,40),m.alloy,[s*.088,0,0],[0,Math.PI/2,0]);
 yield;
 for(let i=0;i<6;i++){
  const a=i*Math.PI/3;
  w.box(m.alloy,[s*.093,.115*Math.cos(a),.115*Math.sin(a)],[.016,.158,.039],.006,[a,0,0]);
 }
 ring(m.alloy,.059,.02,.094);ring(m.dark,.027,.005,.105);
 for(let i=0;i<4;i++)w.add(new T.CylinderGeometry(.008,.008,.01,6),m.chrome,[s*.106,.04*Math.cos(i*Math.PI/2),.04*Math.sin(i*Math.PI/2)],rot);
}
civicWheel.whole=.289;
export function*buildCivic({outside,cabin,spec,lod,mats}){
 const glass=finish(enamel(0x102432,280,0x353639),'glass');
 glass.transparent=true;glass.depthWrite=false;glass.opacity=.48;
 const lamp=enamel(0xb9c5cc,190,0x999999),amber=enamel(0xe68620,110),tail=enamel(0x981221,120);
 mats.paint.name='paint';glass.name='glass';lamp.name='lamp';tail.name='tail';
 yield*carPanels('civic',{chassis:outside,cabin,lod,mats:{...mats,glass,lamp,amber,tail}});
 for(const o of outside.children)if(o.name==='body lamp'||o.name==='body tail')lens(o,'civic');
 const a=assembly(outside);
 for(const [z,y] of [[-2.013,.573],[1.899,.847]]){
  a.box(mats.black,[0,y,z],[.074,.06,.008],.004);
  for(const s of [-1,1])a.box(mats.chrome,[s*.022,y,z+Math.sign(z)*.006],[.009,.049,.004],0,[0,0,-s*.105]);
  a.box(mats.chrome,[0,y,z+Math.sign(z)*.006],[.045,.009,.004]);
 }
 a.box(mats.dark,[0,.299,0],[1.35,.095,3.54]);
 for(const x of [-.7,.7])for(const z of spec.axles)a.add(new T.CylinderGeometry(.33,.33,.15,28),mats.dark,[x,.293,z],[0,0,Math.PI/2]);
 for(const x of [-.778,.778])a.box(mats.black,[x,.783,.374],[.024,.028,.132],.009);
 a.rod(mats.chrome,[.46,.21,1.68],[.46,.21,2.006],.047,24);
 a.rod(mats.dark,[.46,.21,2.006],[.46,.21,2.009],.039,24);
 yield*a.steps();
 const label=plate(spec.plate);
 for(const [z,y,turn] of [[-2.084,.411,Math.PI],[1.902,.727,0]]){
  const o=new T.Mesh(new T.PlaneGeometry(.48,.103),label);
  o.name='numurs';o.position.set(0,y,z);o.rotation.y=turn;outside.add(o);
 }
 return (brake,head,reverse)=>{
  lamp.emissive.setRGB(1,.92,.78).multiplyScalar(head);
  tail.emissive.setRGB(1,.008,.002).multiplyScalar(brake?1.6:.09+head*.2);
  if(reverse)tail.emissive.addScalar(.25);
 };
}
