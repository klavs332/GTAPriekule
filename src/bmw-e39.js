// BMW 540i E39 with the M Sport package. Adapted from BMW E39 Free by Black Snow (BlackSnow02),
// CC BY 4.0. The conversion is in tools/e39.mjs; wheels, badges, tailpipes and plates are made here.
import {each} from './steps.js';
import * as T from 'three';
import {assembly,contactShadow,enamel,paintedLabel,plain,plate} from './car.js';
import {bmwRims} from './bmw-rims.js';
import {bmwTyres,finishRubber} from './bmw-tyres.js';
import {bmwBrakes,finishBrake} from './bmw-brakes.js';
import {e46Interior} from './bmw-interior.js';
import {finish} from './car-finish.js';
import {lit as glow} from './bora.js';
import {e39Panels} from './imported.js';

const pi=Math.PI,AXLES=[-1.415,1.415],TRACK=[.752,.762],RADIUS=.323;
// The E46 wheels are 18 inch as well, their tyres 4 mm lower than 235/40 and 265/35.
const SIZE=RADIUS/.3186;
// The program of every lamp carries the car's name, or the Bora beside it would share its own.
const lit=(m,name,lights,code)=>glow(m,name,lights,code,'e39');
const noSnow=m=>{m.defines={...m.defines,NO_SNOW:1};return m};

// Red cover: ribs, a darker frame, the lit field of the tail lamp and the brighter one of the brakes.
const cover=`
 float x=abs(carPoint.x),y=carPoint.y,day=clamp(irradiance.g*.53,.034,1.),brake=smoothstep(.35,1.,boraLights.x);
 float ribs=cos(y*1050.)*(1.-smoothstep(.0012,.004,fwidth(y)));
 vec2 a=vec2((x-.655)*11.,(y-.765)*22.),b=vec2((x-.47)*13.,(y-.765)*22.);
 vec3 red=vec3(.40,.004,.008)*day*(.70+.14*ribs);
 red+=vec3(1.,.014,.002)*(boraLights.y*.22*(.4+exp(-dot(a,a)))+brake*(.30+1.8*exp(-dot(a,a))+.5*exp(-dot(b,b))));
 outgoingLight=outgoingLight*.55+red;
`;
function materials(color,street,lights,fine){
 const std=(c,shine,spec)=>noSnow(enamel(c,shine,spec));
 const m={
  paint:std(color,430,0x303030),black:std(0x111214,24,0x242424),gloss:std(0x07080a,120,0x303030),chrome:std(0xb9bfc4,190,0x838383),mirror:std(0x46525a,70,0x808080),
  trim:std(0x17181a,8,0x101010),seat:std(0x6d5138,8,0x141210),wood:std(0x2c120b,120,0x444444),reflector:std(0x9fa5aa,120,0x8a8a8a),
  floor:plain(0x070809),dark:std(0x0b0c0d,6,0x080808),
  wheel:std(0xd0d0ce,94,0x777878),hardware:std(0x606265,74,0x505054),rotor:std(0x44484c,60,0x474849),caliper:std(0x383c40,20,0x333333)
 };
 m.paint.defines.GOLF_METALLIC=1;m.paint.userData.body='paint';
 for(const [role,as,local] of [['paint','paint',1],['gloss','black'],['mirror','mirror',1],['chrome','alloy',1],['black','plastic'],['trim','matte'],['seat','matte'],['wood','hardware'],
  ['wheel','wheel'],['hardware','hardware'],['rotor','rotor'],['caliper','caliper']])finish(m[role],as,local?street:null);
 finishBrake(m.rotor,'rotor');finishBrake(m.caliper,'caliper');
 for(const [role,c,opacity,front] of [['glass',0x0a0f14,.8,false],['clear',0x9aa1a8,.17,false]]){
  const p=noSnow(new T.MeshPhongMaterial({color:c,shininess:300,side:front?T.FrontSide:T.DoubleSide,opacity,transparent:true,depthWrite:false}));
  p.forceSinglePass=true;p.name=role;m[role]=finish(p,role,role==='glass'?street:null);
 }
 lit(finish(m.reflector,'alloy'),'reflector',lights,`
  float beam=smoothstep(.12,.98,boraLights.y)*step(carPoint.z,0.);
  outgoingLight+=vec3(1.,.9,.7)*beam*.22;`);
 // Two round projectors a side: the outer one is the low beam.
 m.headlight=lit(finish(std(0xd8dde2,160,0x9a9a9a),'alloy'),'headlight',lights,`
  float day=clamp(irradiance.g*.5,.03,1.),beam=smoothstep(.12,.98,boraLights.y);
  outgoingLight+=vec3(.16,.17,.18)*day+vec3(1.,.9,.7)*beam*1.5;`);
 m.tail=lit(finish(std(0x340b0e,150,0x6a6a6a),'tail'),'tail',lights,cover);
 m.lens=lit(finish(std(0x8d9092,150,0x6a6a6a),'tail'),'lens',lights,`
  float rib=cos(carPoint.y*1050.)*(1.-smoothstep(.0012,.004,fwidth(carPoint.y)));outgoingLight*=.82+.18*rib;
  outgoingLight+=vec3(1.,.95,.84)*boraLights.z*(1.-step(.80,carPoint.y));`); // the small window in the red is the reversing lamp
 m.stop=lit(finish(std(0x4a0a0c,60,0x444444),'tail'),'stop',lights,'outgoingLight+=vec3(1.4,.03,.006)*smoothstep(.35,1.,boraLights.x);');
 return m;
}
/** "540i" for the boot lid in chrome letters. */
const model=()=>{
 const m=paintedLabel(256,80,g=>{
  g.clearRect(0,0,256,80);g.font='bold 82px Arial';g.textAlign='center';g.textBaseline='middle';
  g.fillStyle='#42494f';g.fillText('540i',130,44,250);g.fillStyle='#dfe5e8';g.fillText('540i',127,41,250);
 });
 m.transparent=true;return m;
};

/** Everything cars.js needs to finish the car. `emblem` and `medal` are its BMW badge, `tucked` hides what a steered tyre would push through the wing. */
export function*buildE39({remote,phone,low,color,number,tucked,emblem,medal}){
 const group=new T.Group(),chassis=new T.Group(),outside=new T.Group(),cabin=new T.Group();
 group.name='BMW 540i';group.add(chassis);chassis.add(outside,cabin);
 const lights={value:new T.Vector3(.25,0,0)},lod=low?1:0;
 const street=remote||phone?null:{townView:{value:null},useTownView:{value:false}};
 const mats=materials(color,street,lights);yield;
 const body=yield*e39Panels({chassis,cabin,lod,mats});
 const spec={axles:AXLES,radius:RADIUS,arch:.372,track:TRACK[1],drive:'rear',revs:8000,redline:6100,dial:260};
 const rubber=(c,shine,key)=>{const m=tucked(noSnow(enamel(c,shine,0x19191b)),spec,chassis);m.name=key;finish(m,'rubber');finishRubber(m,key,lod);return m};
 const tyres=[rubber(0x4c5052,23,'tyre'),rubber(0x4c5052,23,'rear')],tread=rubber(0x43484b,14,'tread');
 yield;
 const made=yield*each([false,true],rear=>({...bmwRims(rear,lod),...bmwTyres(rear,lod),...bmwBrakes(rear,lod),cap:medal(.031,low?16:32).rotateY(pi/2).translate(.0975,0,0)}));
 const wheels=yield*each([-1,1].flatMap(side=>[0,1].map(rear=>[side,rear])),([side,rear])=>{
  const pivot=new T.Group(),rolling=new T.Group(),turned=new T.Group(),still=new T.Group();
  group.add(pivot);pivot.position.set(side*TRACK[rear],RADIUS,AXLES[rear]);pivot.add(rolling,still);rolling.add(turned);
  if(side<0)turned.rotation.y=still.rotation.y=pi;
  turned.scale.setScalar(SIZE);still.scale.setScalar(SIZE);
  for(const [role,g] of Object.entries(made[rear])){
   const fixed=role==='caliper',mat=role==='tyre'?tyres[rear]:role==='tread'?tread:role==='cap'?emblem:mats[role],mesh=new T.Mesh(g.clone(),mat);
   mesh.name='E39 '+role;mesh.receiveShadow=true;if(fixed&&side<0)mesh.rotation.x=pi;
   if(mat.userData.follow)mesh.onBeforeRender=mat.userData.follow;
   (fixed?still:turned).add(mesh);
  }
  return {pivot,rolling,front:!rear};
 });
 yield;
 const parts=assembly(outside),plates=plate(number);
 for(const [y,z,turn,tilt] of [[.445,-2.277,pi,-.06],[.745,2.415,0,-.10]]){
  parts.box(mats.black,[0,y,z],[.536,.122,.014],.005,[tilt,turn,0,'YXZ']);
  parts.add(new T.PlaneGeometry(.52,.112),plates,[0,y,z+Math.sign(z)*.008],[tilt,turn,0,'YXZ']);
 }
 // Badges on the bonnet and the boot lid, and the name of the model where the M5's was.
 parts.add(medal(.041,low?16:32),emblem,[0,.729,-2.1405],[-1.06,pi,0,'YXZ']);
 parts.add(medal(.041,low?16:32),emblem,[0,.9025,2.4285],[.12,0,0]);
 parts.add(new T.PlaneGeometry(.145,.045),model(),[.385,.872,2.400],[.11,.113,0,'YXZ']);
 // Both tailpipes of the 540i come out on the left.
 for(const x of [-.505,-.425]){
  parts.add(new T.CylinderGeometry(.033,.033,.20,low?12:28,1,true),mats.chrome,[x,.262,2.315],[pi/2,0,0]);
  parts.add(new T.CircleGeometry(.031,low?12:28),mats.floor,[x,.262,2.385]);
  parts.add(new T.TorusGeometry(.0325,.0022,6,low?12:28),mats.chrome,[x,.262,2.415]);
 }
 // Dark liners over the wheels and a floor, so no daylight shows through the arches.
 for(const s of [-1,1])for(const z of AXLES){
  const arc=x=>Array.from({length:15},(_,i)=>{const a=-.15+(pi+.3)*i/14;return [s*x,RADIUS+.012+.372*Math.sin(a),z+.372*Math.cos(a)]});
  parts.strip(mats.floor,arc(.82),arc(.46));parts.box(mats.floor,[s*.46,.44,z],[.03,.48,.78]);
 }
 parts.box(mats.floor,[0,.21,0],[1.52,.05,2.0]);parts.box(mats.floor,[0,.31,-1.5],[.88,.2,1.0]);parts.box(mats.floor,[0,.32,1.55],[.88,.2,1.3]);
 yield*parts.steps();
 let dash=null;
 if(!remote){
  dash=yield*e46Interior(chassis,spec,{kind:'e39',paint:mats.paint});
 }
 yield;
 yield*contactShadow(group,[-2.26,2.48],.90,body);
 yield;return {group,chassis,cabin,dash,wheels,lights,spec,rearView:2.55,paint:mats.paint.color,street};
}
