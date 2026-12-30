import * as T from 'three';
import {threeVehicle} from './vehicles.mjs';
import {specs,tachometer} from './specs.js';
import {clsBody} from './cls-body.js';
import {plate,contactShadow} from './car.js';
import {clsDash,t5Dash,xc60Dash} from './dash-more.js';
import {finish} from './car-finish.js';
import {policeFilm} from './t5-police.js';
import {dimensions} from './vehicle-dimensions.js';

export const models={
 xc60:{index:0,eye:[1.36,.04],dial:240},
 cls500:{index:1,eye:[1.12,.16],dial:280},
 t5:{index:2,eye:[1.57,-.61],dial:200},
 t5vp:{index:3,eye:[1.57,-.61],dial:200,base:'t5'}
};

// Front and rear prismatic reflectors share a material. Illuminate only the
// clear reversing lenses at the back, without changing their daytime colour.
function reversingLamps(material){
 material.emissive.setHex(0xfff9ea);
 material.onBeforeCompile=shader=>{
  shader.vertexShader='varying float rearLens;\n'+shader.vertexShader.replace('#include <begin_vertex>',
   '#include <begin_vertex>\n rearLens=step(1.8,position.z);');
  shader.fragmentShader='varying float rearLens;\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>',
   '#include <emissivemap_fragment>\n totalEmissiveRadiance*=rearLens;');
 };
}

// Where the painted plates of a model are covered by the name of its owner: height, z, turn, tilt.
const NAMED={xc60:[[.523,-2.344,Math.PI,0],[.852,2.2385,0,0]],t5vp:[[.444,-2.642,Math.PI,0],[.876,2.592,0,0]],cls500:[[.393,-2.406,Math.PI,-.03],[.798,2.412,0,-.10]]};
export function*fitVehicle(kind,remote,phone,color,number){
 const {index,eye,dial,base=kind}=models[kind],{engine,drive}=specs[base],{front,rear,half}=dimensions[kind];
 const {root:group,nodes,materials,wheels,info,lights}=yield*threeVehicle(T,index,remote?2:phone?1:0);
 yield;
 const chassis=new T.Group(),cabin=new T.Group();
 // Seats, pillars and mirror housings also occur in Body. Switch the entire
 // exterior off in first person so none can obscure the working dashboard.
 group.add(chassis);chassis.add(cabin);
 cabin.add(nodes.Body,nodes.Cabin);
 if(nodes.Cargo)cabin.add(nodes.Cargo);
 const street=remote||phone?null:{townView:{value:null},useTownView:{value:false}};
 for(const [name,role] of Object.entries({paint:'paint',windscreen:'glass',tinted:'glass',glass:'glass',chrome:'alloy',alloy:'alloy',clear:'clear'})){
  if(materials[name])finish(materials[name],role,street);
 }
 if(kind==='cls500'){
  number??=info.plate;
  nodes.Cabin.scale.set(.88,.9,.95);
  yield*clsBody(nodes.Body,materials,remote||phone);
 }
 if(kind==='t5vp'){
  number??=info.plate;
  yield*policeFilm(T,nodes.Body.getObjectByName('paint'));
 }
 if(color!=null)materials.paint.color.set(color);
 materials.paint.userData.body='paint';
 reversingLamps(materials.facet);
 group.traverse(o=>{
  if(!o.isMesh)return;
  o.castShadow=o.userData.moves=['paint','satin','rubber','cargo','bumper'].includes(o.name);
  if(o.material.transparent)o.material.forceSinglePass=true;
 });
 const spec={track:info.track/2,axles:info.axles,radius:info.wheelRadius,drive,dial,revs:tachometer(base).top};
 yield;yield*contactShadow(group,[-front,rear],half,spec);yield;
 // The supplied cabin is for exterior views. Match the game's working gauges,
 // wheel and mirrors to the driver's eye instead of looking through the seats.
 const cockpit=new T.Vector3(-.355,...eye);
 const dash=remote?null:yield*{xc60:xc60Dash,cls500:clsDash,t5:t5Dash}[base](chassis,spec,
  {revs:spec.revs,redline:engine.limiter.cut,paint:materials.paint});
 group.traverse(o=>{
  if(o.material)o.material.defines={...o.material.defines,NO_SNOW:1};
  if(o.castShadow)o.userData.moves=true;
 });
 if(number&&NAMED[kind]){const m=plate(number);for(const [y,z,turn,tilt] of NAMED[kind]){const o=new T.Mesh(new T.PlaneGeometry(.525,.118),m);o.position.set(0,y,z);o.rotation.set(tilt,turn,0,'YXZ');o.userData.moves=true;o.name='numurs';cabin.add(o)}}
 function illuminate(brake,head,reverse){
  lights(head>=1,brake);
  materials.facet.emissiveIntensity=reverse?1.8:0;
 }
 return {group,chassis,cabin,dash,spec,cockpit,street,illuminate,paint:materials.paint.color,rearView:rear+.08,
  wheels:wheels.map((wheel,i)=>{
   // Steering and spin need separate axes so the brake caliper can stay upright.
   const pivot=new T.Group();
   pivot.position.copy(wheel.position);wheel.position.set(0,0,0);
   wheel.parent.add(pivot);pivot.add(wheel);
   return {front:i<2,pivot,rolling:wheel};
  })};
}
