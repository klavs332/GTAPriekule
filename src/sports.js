import {lenses} from './sport-lenses.js';
import * as T from 'three';
import {enamel,plate,assembly,paintedLabel} from './car.js';
import {finish} from './car-finish.js';
import {carPanels} from './imported.js';
import {sportsWheel as makeWheel} from './sport-wheels.js';

export const sports={
 gc8:{color:'#1949ba',plate:'GC-828',dial:280,axles:[-1.26,1.26],track:.736,radius:.307,arch:.348,extent:[-2.11,2.23],plates:[[-2.116,.38],[2.21,.447]]},
 gsx:{color:'#b51b28',plate:'GS-420',dial:260,axles:[-1.28,1.28],track:.728,rearTrack:.704,radius:.313,arch:.353,extent:[-2.21,2.06],plates:[[-2.208,.356],[2.055,.54]]},
 c5:{color:'#edb717',plate:'LS-605',dial:320,axles:[-1.33,1.33],track:.79,radius:.334,arch:.38,extent:[-2.39,2.32],plates:[[-2.34,.313],[2.32,.624]]}
};
export const sportsWheel=id=>makeWheel(id,sports[id].radius);
export function* buildSports(id,{outside,cabin,spec,lod,mats}){
 const glass=finish(enamel(0x101723,280,0x35424f),'glass');
 glass.transparent=true;glass.depthWrite=false;glass.opacity=.66;
 const {lamp,tail,fit}=lenses(id,lod),amber=finish(enamel(0xdd6509,160,0x897362),'blinker');
 if(id==='gc8'){
  const bronze='if(diffuse.b>diffuse.r&&diffuse.r>.5)outgoingLight*=vec3(1.25,.68,.19);';
  mats.alloy.userData.cast={key:'rally-gold',code:bronze,spun:bronze};
 }
 mats.paint.name='paint';glass.name='glass';lamp.name='lamp';tail.name='tail';
 yield*carPanels(id,{chassis:outside,cabin,lod,change:fit,mats:{...mats,chrome:id==='gc8'?mats.barrel:mats.chrome,glass,lamp,amber,tail}});
 const a=assembly(outside);
 a.box(mats.dark,[0,.237,0],[1.3,.09,3.54]);
 for(const x of [-spec.track,spec.track])for(const z of spec.axles)a.add(new T.CylinderGeometry(spec.arch,spec.arch,.145,24,1,true,0,Math.PI),mats.dark,[x,spec.radius,z],[0,0,Math.PI/2]);
 // The original tips lose their circular opening on the simplified mesh.
 const tips=id==='c5'?[-.238,-.126,.126,.238]:id==='gc8'?[-.316]:[-.49];
 const [y,z,r]=id==='c5'?[.249,2.173,.052]:id==='gc8'?[.301,2.255,.067]:[.225,2.03,.057];
 for(const x of tips){
  const n=lod?12:36;
  a.add(new T.CylinderGeometry(r,r,.16,n,1,true),mats.chrome,[x,y,z-.08],[Math.PI/2,0,0]);
  a.add(new T.RingGeometry(r-.005,r,n),mats.chrome,[x,y,z]);
  a.add(new T.CircleGeometry(r-.005,n),mats.dark,[x,y,z-.001]);
 }
 yield*a.steps();
 if(id==='gsx'){
  const badge=paintedLabel(512,80,c=>{
   c.fillStyle='#32080d';c.fillRect(0,0,512,80);
   c.fillStyle='#dad7c7';c.font='bold 31px Arial';c.textAlign='center';
   for(let i=0;i<7;i++)c.fillText('ECLIPSE'[i],61+i*65,52);
  });
  const panel=new T.PlaneGeometry(.56,.087,12,1),p=panel.attributes.position;
  for(let i=0;i<p.count;i++)p.setZ(i,-.31*p.getX(i)**2);
  const mark=new T.Mesh(panel,badge);mark.position.set(0,.794,1.987);outside.add(mark);
 }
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
