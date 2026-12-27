import * as T from 'three';
import {assembly,enamel,plate} from './car.js';
import {finish} from './car-finish.js';
import {lens} from './car-lens.js';
import {carPanels} from './imported.js';

// 1991 Honda Civic EG6 by rifdanzz, CC BY 4.0. See tools/hatch-saloon.mjs.
export const civicBody={color:'#d32329',plate:'EG-160',dial:240,axles:[-1.285,1.285],track:.7375,radius:.289,arch:.335};
export function*civicWheel(w,s,m,z,radius=.289,spokes=6,light=false){
 const rot=[0,0,Math.PI/2],ring=(mat,r,h,x)=>w.add(new T.CylinderGeometry(r,r,h,light?14:40),mat,[s*x,0,0],rot);
 // Keep the centre open when the workshop replaces the stock wheel.
 w.add(new T.CylinderGeometry(radius,radius,.144,light?18:48,1,true),m.tread,[0,0,0],rot);
 const wall=[[.199,-.085],[.218,-.093],[radius-.031,-.096],[radius-.011,-.088],[radius,-.072]];
 for(const sign of [1,-1])w.add(new T.LatheGeometry(wall.map(([r,y])=>new T.Vector2(r,y)),light?18:48),m.rubber,[0,0,0],[0,0,sign*Math.PI/2]);
 ring(m.black,.207,.166,0);ring(m.steel,.132,.011,.085);
 w.add(new T.TorusGeometry(.192,.012,light?4:8,light?16:40),m.alloy,[s*.088,0,0],[0,Math.PI/2,0]);
 yield;
 for(let i=0;i<spokes;i++){
  const a=i*2*Math.PI/spokes;
  w.box(m.alloy,[s*.093,.115*Math.cos(a),.115*Math.sin(a)],[.016,.158,.039],light?0:.006,[a,0,0]);
 }
 ring(m.alloy,.059,.02,.094);ring(m.dark,.027,.005,.105);
 for(let i=0;i<4;i++)w.add(new T.CylinderGeometry(.008,.008,.01,6),m.chrome,[s*.106,.04*Math.cos(i*Math.PI/2),.04*Math.sin(i*Math.PI/2)],rot);
}
civicWheel.whole=.289;
export function*buildCivic({kit,outside,cabin,spec,lod,mats}){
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
 for(const x of [-.7,.7])for(const z of spec.axles)a.add(new T.CylinderGeometry(.33,.33,.15,16,1,true,0,Math.PI),mats.dark,[x,.293,z],[0,0,Math.PI/2]);
 for(const x of [-.778,.778])a.box(mats.black,[x,.783,.374],[.024,.028,.132],.009);
 if(kit!=='eg'){
  const tube=(mat,r,length,z)=>a.add(new T.CylinderGeometry(r,r,length,40,1,true),mat,[.46,.217,z],[Math.PI/2,0,0]);
  tube(mats.chrome,.055,.29,1.861);
  a.add(new T.TorusGeometry(.051,.004,8,40),mats.chrome,[.46,.217,2.006]);
  a.rod(mats.dark,[.46,.217,1.70],[.46,.217,1.945],.048,36);
  a.add(new T.CylinderGeometry(.047,.047,.061,40,1,true).scale(-1,1,1),mats.dark,[.46,.217,1.9755],[Math.PI/2,0,0]);
 }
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
