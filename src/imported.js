// Cars modelled by others, converted by tools/car_model.mjs. The authors are named in the menu and docs/auto.md.
import * as T from 'three';
import {enamel} from './car.js';
import {finish,probeReady} from './car-finish.js';
import {bmwLamps} from './bmw-lamps.js';
import {fitGrille} from './bmw-grille.js';
import {shapeFender} from './bmw-fender.js';
import {bmwRims} from './bmw-rims.js';
import {bmwTyres,finishRubber,wheelCentre} from './bmw-tyres.js';
import {bmwBrakes,finishBrake} from './bmw-brakes.js';
import {bmwDetails,bmwPlate,shapeFront} from './bmw-details.js';
import {fitGolfHatch} from './golf-hatch.js';
import golf from '../data/cars/golf.bin';
import golfVisibility from '../data/cars/golf.ao.bin';
import bora from '../data/cars/bora.bin';
import boraVisibility from '../data/cars/bora.ao.bin';
import e91 from '../data/cars/e91.bin';
import e91Visibility from '../data/cars/e91.ao.bin';
import e39 from '../data/cars/e39.bin';
import e39Visibility from '../data/cars/e39.ao.bin';
import b6 from '../data/cars/b6.bin';
import b6Visibility from '../data/cars/b6.ao.bin';
import passat from '../data/cars/passat.bin';
import passatVisibility from '../data/cars/passat.ao.bin';
import tt from '../data/cars/tt.bin';
import ttVisibility from '../data/cars/tt.ao.bin';
import golf3 from '../data/cars/golf3.bin';
import golf3Visibility from '../data/cars/golf3.ao.bin';
import e90 from '../data/cars/e90.bin';
import e90Visibility from '../data/cars/e90.ao.bin';
import m4 from '../data/cars/m4.bin';
import m4Visibility from '../data/cars/m4.ao.bin';
import bmw from '../data/cars/bmw.bin';
import visibility from '../data/cars/bmw.ao.bin';
const files={e91:{raw:e91,visibility:e91Visibility},bmw:{raw:bmw,visibility},golf:{raw:golf,visibility:golfVisibility},bora:{raw:bora,visibility:boraVisibility},tt:{raw:tt,visibility:ttVisibility},e39:{raw:e39,visibility:e39Visibility},b6:{raw:b6,visibility:b6Visibility},passat:{raw:passat,visibility:passatVisibility},e90:{raw:e90,visibility:e90Visibility},golf3:{raw:golf3,visibility:golf3Visibility},m4:{raw:m4,visibility:m4Visibility}},open=new Map(),pi=Math.PI;
export const ready=kind=>kind in files;
function read(kind){
 if(!open.has(kind)){
  const {raw,visibility}=files[kind],data=raw.byteOffset%4?raw.slice():raw,n=new DataView(data.buffer,data.byteOffset).getUint32(0,true);
  const model=JSON.parse(new TextDecoder().decode(data.subarray(4,4+n)));
  let at=0;
  for(const p of model.parts){
   p.cavity=visibility.subarray(at,at+p.count).map(v=>255-v);
   at+=p.count;
  }
  if(at!==visibility.length)throw Error('Rebuild visibility with node tools/car_ao.mjs '+kind);
  open.set(kind,{...model,kind,data:data.subarray(4+n),maps:{},shapes:new Map(),images:[probeReady]});
 }
 return open.get(kind);
}
const cut=(d,C,at,n)=>new C(d.data.buffer,d.data.byteOffset+at,n);
function shape(d,p,lod){
 const key=d.parts.indexOf(p)+' '+lod;
 if(!d.shapes.has(key)){
  const q=cut(d,Uint16Array,p.pos,p.count*3),pos=new Float32Array(q.length);
  for(let i=0;i<q.length;i++)pos[i]=p.lo[i%3]+(p.hi[i%3]-p.lo[i%3])*q[i]/65535;
  const [at,n,bytes]=p.lods[lod];
  let g=new T.BufferGeometry();
  g.setAttribute('position',new T.BufferAttribute(pos,3));
  g.setAttribute('normal',new T.BufferAttribute(cut(d,p.normal16?Int16Array:Int8Array,p.nor,p.count*3),3,true));
  g.setAttribute('cavity',new T.BufferAttribute(p.cavity,1,true));
  if(p.uv!=null)g.setAttribute('uv',new T.BufferAttribute(cut(d,Float32Array,p.uv,p.count*2),2));
  g.setIndex(new T.BufferAttribute(cut(d,bytes===2?Uint16Array:Uint32Array,at,n),1));
  if(d.kind==='golf')fitGolfHatch(g,p.role,p.group);
  if(d.kind==='bmw'&&p.group==='body'){
   // The two LODs share packed normals in the source file. Do not write
   // through to the source buffer when fitting a new panel.
   if(p.role==='paint')g.setAttribute('normal',g.attributes.normal.clone());
   shapeFront(p.role,g);
   if(p.role==='paint')shapeFender(g,lod);
   g=fitGrille(g,p.role,lod);
  }
  d.shapes.set(key,g);
 }
 return d.shapes.get(key).clone();
}
function picture(d,role){
 if(!d.pictures[role]||typeof Image==='undefined')return null;
 if(!d.maps[role]){
  const [at,n,type]=d.pictures[role],map=d.maps[role]=new T.Texture(),img=new Image(),url=URL.createObjectURL(new Blob([d.data.slice(at,at+n)],{type}));
  map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;map.flipY=false;map.anisotropy=4;map.userData.shared=true;
  d.images.push(new Promise((resolve,reject)=>{
   img.onload=()=>{map.image=img;map.needsUpdate=true;URL.revokeObjectURL(url);resolve()};
   img.onerror=()=>{URL.revokeObjectURL(url);reject(Error('Missing texture '+role))};img.src=url;
  }));
 }
 return d.maps[role];
}
function panels(d,{chassis,cabin,lod,mats,change}){
 const make=(p,parent)=>{
  const role=p.role;
  const m=new T.Mesh(change?change(p,shape(d,p,lod)):shape(d,p,lod),mats[role]);
  m.name=p.group+' '+role;
  m.userData.hull=['paint','glass','black'].includes(role)&&p.group!=='wheel';
  m.receiveShadow=true;
  if(role==='glass'||role==='clear')m.renderOrder=3;
  parent.add(m);return m};
 for(const p of d.parts)if(p.group==='body'||p.group==='cabin')make(p,p.group==='body'?chassis:cabin);
 return make;
}

// Cars whose four wheels are made by the game.
function bodyPanels(kind,options){
 const d=read(kind);
 panels(d,options);
 return d;
}
export const golfPanels=options=>bodyPanels('golf',options);
export const e39Panels=options=>bodyPanels('e39',options);
export const b6Panels=options=>bodyPanels('b6',options);
export const passatPanels=options=>bodyPanels('passat',options);
export const golf3Panels=options=>bodyPanels('golf3',options);
export const e91Panels=options=>bodyPanels('e91',options);
/** The Bora or the TT with one wheel rim, which its own file puts on all four hubs. */
export function boraPanels(options,kind='bora'){
 const d=bodyPanels(kind,options);
 return {model:d,rim:shape(d,d.parts.find(p=>p.group==='wheel'),options.lod)};
}
/** The E90 the same way. `inside` gives a panel of the cabin around the driver by its role. */
export function e90Panels(options){
 const {model,rim}=boraPanels(options,'e90');
 return {model,rim,inside:role=>shape(model,model.parts.find(p=>p.group==='dash'&&p.role===role),options.lod)};
}
/** A car with everything of its own. `part(group,role)` gives any panel that is not hung up here: 'wheel' and 'still'
 * lie around the origin with the outside towards +X, 'dash' is the cabin around the driver. */
export function carPanels(kind,options){
 const model=bodyPanels(kind,options);
 return {model,part:(group,role)=>{
  const p=model.parts.find(q=>q.group===group&&q.role===role);if(!p)throw Error(kind+' has no '+group+' '+role);
  return shape(model,p,options.lod);
 }};
}

/** The outside and the wheels. The caller adds seats, dashboard and shadow. */
export function texturesReady(kind){
 return ready(kind)?Promise.all(read(kind).images):Promise.resolve();
}
export function importedBody(kind,{spec,group,chassis,cabin,lights,lod,noSnow,tucked,change,longer=0}){
 const d=read(kind);
 const street=lod?null:{townView:{value:null},useTownView:{value:false}};
 const mats={
  paint:enamel(spec.color,460,0x303030),glass:enamel(0x0a0f14,305,0x2b2b2b),clear:enamel(0x9aa4ab,190,0x353535),
  tail:enamel(0xffffff,78,0x373737),lamp:enamel(0xb9c4c9,90,0x888888),
  black:enamel(0x1e2022,36,0x1e1e1e),chrome:enamel(0xaeb4b8,190,0x838383),mirror:enamel(0x46525a),
  tyre:tucked(enamel(0x4c5052,23,0x1d1e20)),rearTyre:tucked(enamel(0x4c5052,23,0x1d1e20)),tread:tucked(enamel(0x43484b,14,0x19191b)),
  wheel:enamel(0xd0d0ce,94,0x777878),hardware:enamel(0x606265,74,0x505054),
  rotor:enamel(0x44484c,60,0x474849),alloy:enamel(0x9a9da0,98,0x656565),
  badge:enamel(0xffffff,60,0x444444),blinker:enamel(0xffffff,70,0x464646),caliper:enamel(0x383c40,20,0x333333)
 };
 mats.paint.userData.body='paint';
 for(const [role,m] of Object.entries(mats)){
  m.name=role;
  const rubber=role==='tyre'||role==='rearTyre'||role==='tread';
  if(!rubber)m.map=picture(d,role);
  noSnow(m);
  if(longer)m.defines={...m.defines,TOURING:1};
  if(role!=='lamp')finish(m,rubber?'rubber':role,['paint','glass','mirror','chrome'].includes(role)?street:null);
  if(rubber)finishRubber(m,role==='rearTyre'?'rear':role,lod);
  if(role==='rotor'||role==='caliper')finishBrake(m,role);
  if(role==='glass'||role==='clear'){m.transparent=true;m.depthWrite=false}
 }
 const make=panels(d,{chassis,cabin,lod,mats,change});
 const cap=d.parts.find(p=>p.group==='wheel'&&p.role==='badge');
 const wheels=[-1,1].flatMap(side=>d.axles.map(z=>{
  const rear=z>0,key='rims '+rear+' '+lod;
  const pivot=new T.Group(),rolling=new T.Group(),still=new T.Group();
  pivot.name=(rear?'rear':'front')+(side<0?' left':' right');
  rolling.name='axle';still.name='carrier';
  const {track,height}=wheelCentre(rear);
  group.add(pivot);pivot.position.set(side*track,height,z);pivot.add(rolling,still);
  // The disc follows the axle. Its caliper only steers with the carrier.
  const turned=new T.Group();rolling.add(turned);if(side<0)turned.rotation.y=still.rotation.y=pi;
  if(!d.shapes.has(key))d.shapes.set(key,{...bmwRims(rear,lod),...bmwTyres(rear,lod),...bmwBrakes(rear,lod)});
  for(const [role,g] of Object.entries(d.shapes.get(key))){
   const fixed=role==='caliper',mat=rear&&role==='tyre'?mats.rearTyre:mats[role];
   const mesh=new T.Mesh(g.clone(),mat);
   mesh.name=role==='wheel'?'wheel rim':(fixed?'still ':'wheel ')+role;mesh.receiveShadow=true;
   if(fixed&&side<0)mesh.rotation.x=pi;
   if(mat.userData.follow)mesh.onBeforeRender=mat.userData.follow;
   (fixed?still:turned).add(mesh);
  }
  make(cap,turned).geometry.translate(-.01935,.000776,.000077);
  return {pivot,rolling,front:z<0};
 }));
 if(kind==='bmw'){
  const plates=spec.plates.map(([y,z,turn,tilt])=>{
   const p=bmwPlate(spec.plate);p.position.set(0,y,z>0?z+longer:z);p.rotation.set(tilt,turn,0,'YXZ');
   p.receiveShadow=true;chassis.add(p);return p;
  });
  bmwDetails({chassis,plates,lod,noSnow,finish,longer});
  bmwLamps({chassis,cabin,lights,mats,lod,touring:longer>0});
 }
 return {mats,wheels,model:d,street};
}
