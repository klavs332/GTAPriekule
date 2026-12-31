import {fitter,sportsMaterials} from './sport-lenses.js';
import * as T from 'three';
import {plate,assembly,paintedLabel} from './car.js';
import {carPanels} from './imported.js';
import {eclipseWing} from './eclipse-wing.js';
import {sportsWheel as makeWheel,wheelMaterials} from './sport-wheels.js';

export const sports={
 gc8:{color:'#0b3590',plate:'GC-828',dial:280,axles:[-1.26,1.26],track:.736,radius:.307,arch:.348,extent:[-2.11,2.23],plates:[[-2.108,.50],[2.178,.435,.20]]},
 gsx:{color:'#8c0c14',plate:'GS-420',dial:260,axles:[-1.30,1.21],track:.728,rearTrack:.704,radius:.313,arch:.353,extent:[-2.21,2.06],plates:[[-2.2045,.432],[1.9745,.565,-.165]]},
 c5:{color:'#e0b002',plate:'LS-605',dial:320,axles:[-1.33,1.33],track:.79,radius:.334,arch:.38,extent:[-2.39,2.32],plates:[[-2.3135,.427,-.40],[2.1835,.580,-.19]]}
};
export const sportsWheel=id=>makeWheel(id,sports[id].radius);
/** Triangles of the model the car goes without: its own tailpipes and the skirt of the floor under the bumpers. */
const without=(id,{tips,y,z,r})=>(X,Y,Z,top)=>Z>z-.22&&Math.abs(Y-y)<r+.045&&tips.some(x=>Math.abs(X-x)<r+.03)||id==='gsx'&&top<.245&&Math.abs(Z)>1.5;
const PIPES={gc8:{tips:[-.316],y:.301,z:2.245,r:.056},gsx:{tips:[-.49],y:.232,z:2.03,r:.047},c5:{tips:[-.234,-.128,.128,.234],y:.252,z:2.185,r:.046}};
export function* buildSports(id,{outside,cabin,spec,lod,mats,lights,tucked}){
 const own=sportsMaterials(id,lights,mats),pipes=PIPES[id];
 Object.assign(mats,wheelMaterials(id,tucked),{black:own.black,chrome:own.chrome});
 yield*carPanels(id,{chassis:outside,cabin,lod,change:fitter(id,lod,without(id,pipes)),mats:{...mats,...own}});
 yield;clearCovers(cabin,own.clear);
 // Seats, dash and pillars seen through the windows do not shine.
 for(const o of cabin.children)if(o.name==='cabin black')o.material=own.trim;
 const a=assembly(outside),n=lod?12:36;
 a.box(mats.floor,[0,.29,(spec.axles[0]+spec.axles[1])/2],[1.36,.05,spec.axles[1]-spec.axles[0]-.72]);a.box(mats.floor,[0,.34,spec.axles[0]-.08],[.84,.16,.9]);a.box(mats.floor,[0,.36,spec.axles[1]+.08],[.84,.16,.9]);
 for(const x of [-spec.track,spec.track])for(const z of spec.axles)a.add(new T.CylinderGeometry(spec.arch,spec.arch,.26,24,1,true,0,Math.PI),mats.floor,[x*.93,spec.radius,z],[0,0,Math.PI/2]);
 // Tailpipes with a rolled lip, dark inside.
 for(const x of pipes.tips){
  const {y,z,r}=pipes;
  a.add(new T.CylinderGeometry(r,r*.96,.20,n,1,true),own.pipe,[x,y,z-.10],[Math.PI/2,0,0]);
  a.add(new T.CylinderGeometry(r-.004,r-.004,.09,n,1,true),mats.floor,[x,y,z-.047],[Math.PI/2,0,0]);
  a.add(new T.CircleGeometry(r-.003,n),mats.floor,[x,y,z-.085]);
  a.add(new T.TorusGeometry(r-.002,.0035,lod?4:8,n),own.pipe,[x,y,z]);
 }
 if(id==='gsx'){
  a.add(eclipseWing(lod),mats.paint);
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
 for(const [z,y,tilt=0] of spec.plates){
  const turn=z<0?Math.PI:0;
  a.box(mats.dark,[0,y,z],[.536,.122,.012],.005,[tilt,turn,0,'YXZ']);
  const o=new T.Mesh(new T.PlaneGeometry(.52,.112),label);
  o.name='numurs';o.position.set(0,y-Math.sin(tilt)*.007,z+Math.sign(z)*.0072);o.rotation.set(tilt,turn,0,'YXZ');outside.add(o);
 }
 yield*a.steps();
}
/** The headlamps of the Eclipse stand behind covers that the model has in one piece with its windows. */
function clearCovers(cabin,clear){
 for(const mesh of cabin.children.filter(o=>o.name==='cabin glass')){
  const g=mesh.geometry,p=g.attributes.position,panes=[],covers=[];
  for(let i=0;i<g.index.count;i+=3){const t=[0,1,2].map(k=>g.index.getX(i+k));(t.every(v=>p.getZ(v)<-1.6)?covers:panes).push(...t)}
  if(!covers.length)continue;
  const c=g.clone();c.setIndex(covers);g.setIndex(panes);
  const o=new T.Mesh(c,clear);o.name='lamp cover';o.renderOrder=3;o.receiveShadow=true;cabin.parent.add(o);
 }
}
