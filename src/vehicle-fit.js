import * as T from 'three';
import {threeVehicle} from './vehicles.mjs';
import {specs} from './specs.js';
import {buildDash,contactShadow,plain} from './car.js';
import {finish} from './car-finish.js';

// The origin stays exactly where it is in the model. In particular, the T5's
// rear axle is 1.975 m behind the origin, while the front is only 1.725 m ahead.
export const models={
 xc60:{index:0,front:2.34,rear:2.44,half:.94,eye:[1.36,.04],dial:240},
 cls500:{index:1,front:2.50,rear:2.46,half:.94,eye:[1.12,.16],dial:280},
 t5:{index:2,front:2.64,rear:3.14,half:1.04,eye:[1.57,-.61],dial:200}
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

export function fitVehicle(kind,remote,phone){
 const {index,front,rear,half,eye,dial}=models[kind],{engine,drive}=specs[kind];
 const {root:group,nodes,materials,wheels,info,lights}=threeVehicle(T,index,remote?2:phone?1:0);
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
 reversingLamps(materials.facet);
 group.traverse(o=>{
  if(!o.isMesh)return;
  o.castShadow=o.userData.moves=['paint','satin','rubber','cargo','bumper'].includes(o.name);
  if(o.material.transparent)o.material.forceSinglePass=true;
 });
 const spec={track:info.track/2,axles:info.axles,radius:info.wheelRadius,drive,dial,revs:engine.fuel==='petrol'?8000:6000};
 contactShadow(group,[-front,rear],half,spec);
 // The supplied cabin is for exterior views. Match the game's working gauges,
 // wheel and mirrors to the driver's eye instead of looking through the seats.
 const cockpit=new T.Vector3(-.355,...eye);
 const dash=remote?null:buildDash(chassis,{shadow:plain(0x101114),red:plain(0xb72322)},
  {revs:spec.revs,redline:engine.limiter.cut,speed:dial});
 if(dash)dash.group.position.set(0,eye[0]-1.145,eye[1]-.26);
 group.traverse(o=>{if(o.material)o.material.defines={...o.material.defines,NO_SNOW:1}});
 function illuminate(brake,head,reverse){
  lights(head>=1,brake);
  materials.facet.emissiveIntensity=reverse?1.8:0;
 }
 return {group,chassis,cabin,dash,spec,cockpit,street,illuminate,paint:materials.paint.color,rearView:rear+.08,
  wheels:wheels.map((wheel,i)=>{
   wheel.rotation.order='YXZ';
   return {front:i<2,pivot:wheel,rolling:wheel};
  })};
}
