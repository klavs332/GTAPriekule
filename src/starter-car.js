// What the two weakest cars, the Žigulis and the Twingo, have in common: materials, tyres, plates and what closes the body from below.
import {each} from './steps.js';
import * as T from 'three';
import {assembly,contactShadow,enamel,plain,plate} from './car.js';
import {rubberMap} from './bmw-tyres.js';
import {finish} from './car-finish.js';
import {lit,tyre} from './bora.js';
import {carPanels} from './imported.js';

const pi=Math.PI;
export const noSnow=m=>{m.defines={...m.defines,NO_SNOW:1};return m};
const DAY='float day=clamp(irradiance.g*.53,.034,1.),beam=smoothstep(.12,.98,boraLights.y),brake=smoothstep(.35,1.,boraLights.x),x=abs(carPoint.x),y=carPoint.y;';

/** `colours`: role: [colour, shine, reflection, finish]. `lamps`: role: [colour, GLSL], which knows day, beam, brake, x and y. */
function materials(id,color,street,lights,colours,lamps){
 const std=(c,shine,spec)=>noSnow(enamel(c,shine,spec)),m={
  paint:std(color,430,0x303030),black:std(0x141517,16,0x161616),chrome:std(0xb9bfc4,190,0x838383),mirror:std(0x46525a,70,0x808080),
  floor:plain(0x070809),dark:std(0x0b0c0d,6,0x080808)
 };
 m.paint.userData.body='paint';
 finish(m.paint,'paint',street);finish(m.mirror,'mirror',street);finish(m.chrome,'alloy',street);finish(m.black,'plastic');
 for(const [role,[c,shine,spec,kind]] of Object.entries(colours))m[role]=finish(std(c,shine,spec),kind);
 const glass=noSnow(new T.MeshPhongMaterial({color:0x0a0f14,shininess:305,side:T.DoubleSide,opacity:.62,transparent:true,depthWrite:false}));
 glass.forceSinglePass=true;glass.name='glass';m.glass=finish(glass,'glass',street);
 for(const [role,[c,code]] of Object.entries(lamps))m[role]=lit(finish(std(c,150,0x5a5a5a),role==='lamp'?'alloy':'tail'),role==='amber'?'blinker':role,lights,DAY+code,id);
 return m;
}

/**
 * `size`: {axles,radius,arch,track,hub} with the height of the arch's middle, `rim` the edge of the rim and `wide` the tyre against 215 mm.
 * `wheel(assembly,side,mats,low,part)` fills the tyre, `trim(parts,mats,low)` adds badges and pipes, `dash(chassis,spec,paint)` is the driver's place.
 */
export function*starterCar({remote,phone,low,color,number,tucked},{id,name,size,drive,revs,redline,dial,colours,lamps,rim,wide,plates:places,wheel:hub,trim,dash:cockpit,shadow,rearView,floor}){
 const group=new T.Group(),chassis=new T.Group(),outside=new T.Group(),cabin=new T.Group();
 group.name=name;group.add(chassis);chassis.add(outside,cabin);
 const lights={value:new T.Vector3(.25,0,0)},street=remote||phone?null:{townView:{value:null},useTownView:{value:false}},lod=low?1:0;
 const mats=materials(id,color,street,lights,colours,lamps);yield;
 const {model,part}=yield*carPanels(id,{chassis,cabin,lod,mats});
 const {axles,radius,arch,track,middle}=size,spec={axles,radius,arch,track,drive,revs,redline,dial};
 const rubber=['rubber','tread'].map(k=>{
  const m=tucked(noSnow(enamel(0x434446,k==='tread'?6:8,k==='tread'?0x080808:0x111111)),spec,chassis);
  m.map=rubberMap(k==='tread'?'tread':'tyre');return finish(m,'rubber');
 });
 const [wall,crown]=tyre(low,r=>rim+(r-217)*(radius*1000-rim)/(305-217),wide);
 const wheels=yield*each([-1,1].flatMap(side=>axles.map(z=>[side,z])),([side,z])=>{
  const pivot=new T.Group(),wheel=assembly(pivot),turn=[0,side<0?pi:0,0];group.add(pivot);pivot.position.set(side*track,radius,z);
  wheel.add(wall.clone(),rubber[0],null,turn);wheel.add(crown.clone(),rubber[1],null,turn);
  hub(wheel,side,mats,low);
  const rolling=wheel.finish();
  const put=(role,mat)=>{const o=new T.Mesh(part('wheel',role),mat);o.name=name+' '+role;o.receiveShadow=true;o.rotation.y=side<0?pi:0;rolling.add(o)};
  if(id==='zigulis'){put('rim',mats.rim);put('cap',mats.chrome)}
  for(const o of rolling.children)if(o.material.userData.follow)o.onBeforeRender=o.material.userData.follow;
  return {pivot,rolling,front:z<0};
 });
 yield;
 const parts=assembly(outside),label=plate(number);
 for(const [y,z,turn,tilt] of places){
  parts.box(mats.black,[0,y,z],[.536,.122,.012],.005,[tilt,turn,0,'YXZ']);
  parts.add(new T.PlaneGeometry(.52,.112),label,[0,y,z+Math.sign(z)*.007],[tilt,turn,0,'YXZ']);
 }
 trim(parts,mats,low);yield;
 // Dark liners over the wheels and a floor, so no daylight shows through the arches.
 for(const s of [-1,1])for(const z of axles){
  const arc=x=>Array.from({length:15},(_,i)=>{const a=-.15+(pi+.3)*i/14;return [s*x,middle+(arch+.012)*Math.sin(a),z+(arch+.012)*Math.cos(a)]});
  parts.strip(mats.floor,arc(track+.055),arc(.42));parts.box(mats.floor,[s*.42,.42,z],[.03,.44,.72]);
 }
 for(const [at,extent] of floor)parts.box(mats.floor,at,extent);
 yield*parts.steps();
 const dash=remote?null:yield*cockpit(chassis,spec,mats.paint);
 yield;
 yield*contactShadow(group,shadow,.82,model);
 yield;return {group,chassis,cabin,dash,wheels,lights,spec,rearView,paint:mats.paint.color,street};
}
