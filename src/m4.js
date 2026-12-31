// BMW M4 F82 coupe. Adapted from Bmw M4 F82 by 3D Cars Studio (3DC_STUDIO), CC BY 4.0. The conversion is in tools/m4.mjs.
import {each} from './steps.js';
import * as T from 'three';
import {assembly,contactShadow,enamel,plain,plate} from './car.js';
import {rubberMap} from './bmw-tyres.js';
import {bmwBrakes,finishBrake} from './bmw-brakes.js';
import {finish} from './car-finish.js';
import {lit,tyre} from './bora.js';
import {carPanels} from './imported.js';
import {m4Cabin} from './m4-cabin.js';

export const m4Color='#0c4f96'; // Yas Marina Blue
const RADIUS=.334,TRACK=.765,AXLES=[-1.406,1.406],ARCH=.376,pi=Math.PI;
const noSnow=m=>{m.defines={...m.defines,NO_SNOW:1};return m};

function materials(color,street,lights){
 const std=(c,shine,spec)=>noSnow(enamel(c,shine,spec));
 const m={
  paint:std(color,460,0x303030),carbon:std(0x111214,460,0x303030),black:std(0x0d0e10,24,0x242424),chrome:std(0xbfc4c8,190,0x838383),mirror:std(0x46525a,70,0x808080),
  trim:std(0x141517,8,0x101010),seat:std(0x1b1a1c,8,0x121212),rim:std(0xffffff,120,0x9a9a9a),pipe:std(0xa9acb0,150,0x8a8a8a),floor:plain(0x070809),dark:std(0x0b0c0d,6,0x080808),
  rotor:std(0x4a4d50,60,0x474849),bell:std(0x8d9094,60,0x555555),bolt:std(0x8a8d91,90,0x777777),caliper:std(0x0c2350,90,0x3a3f48)
 };
 m.paint.defines.GOLF_METALLIC=1;m.paint.userData.body='paint';m.rim.vertexColors=true;
 finish(m.paint,'paint',street);finish(m.mirror,'mirror',street);finish(m.chrome,'alloy',street);finish(m.black,'hardware');
 finish(m.trim,'matte');finish(m.seat,'matte');finish(m.rim,'alloy');finish(m.pipe,'alloy');finish(m.bell,'alloy');finish(m.bolt,'alloy');finish(m.caliper,'gloss');
 // On the turning disc the dark flanks of the spokes darken the average.
 m.rim.name='M4 rim';m.rim.userData.cast={key:'m4-rim',code:'outgoingLight*=mix(.10,1.,smoothstep(.12,.5,vColor.r));',spun:'outgoingLight*=.62;'};
 m.carbon.userData.sticky=true; // stickers go on it as on paint
 finishBrake(finish(m.rotor,'rotor'),'rotor');
 // Carbon under clear lacquer: a twill of four millimetres that melts into an even black farther away.
 lit(finish(m.carbon,'paint',street),'m4-carbon',lights,`
  vec2 at=(carPoint.y>1.2?carPoint.xz:vec2(carPoint.x+carPoint.z,carPoint.y))*250.;
  float near=1.-smoothstep(.25,.9,max(fwidth(at.x),fwidth(at.y))),over=step(.5,fract((floor(at.x)+floor(at.y))*.25));
  outgoingLight*=mix(1.,.72+.56*over,near);`);
 const beam='float beam=smoothstep(.12,.98,boraLights.y);',brake='float brake=smoothstep(.35,1.,boraLights.x);';
 // lit() names the lamps boraLights: brake, beam and reverse.
 const lamp=(name,c,shine,spec,role,code)=>m[name]=lit(finish(std(c,shine,spec),role),'m4-'+name,lights,beam+brake+code);
 lamp('reflector',0x34383c,130,0x8a8a8a,'alloy','outgoingLight+=vec3(.80,.88,1.)*beam*.10*step(carPoint.z,0.);');
 lamp('headlight',0xc6d2dc,200,0xb0b0b0,'alloy',`
  float day=clamp(irradiance.g*.5,.03,1.);outgoingLight+=vec3(.08,.10,.13)*day+vec3(.90,.96,1.)*beam*2.2;`);
 // The two angular rings of light, on by day as well.
 lamp('ring',0xe4e9ee,90,0x666666,'alloy','outgoingLight=outgoingLight*.6+vec3(.90,.96,1.)*(.62+1.0*smoothstep(.05,.5,boraLights.y));');
 lamp('bed',0x5e070b,90,0x555555,'tail','outgoingLight+=vec3(1.5,.03,.008)*(.10*beam+.45*brake);');
 lamp('strip',0x9a0c10,90,0x666666,'tail','outgoingLight+=vec3(1.7,.03,.008)*(.10+.85*beam+.8*brake);');
 lamp('reverse',0xc8cacc,90,0x666666,'tail','outgoingLight+=vec3(1.,.97,.90)*2.*boraLights.z;');
 const pane=(role,c,shine,opacity)=>{
  const p=noSnow(new T.MeshPhongMaterial({color:c,shininess:shine,side:T.DoubleSide,opacity,transparent:true,depthWrite:false}));
  p.forceSinglePass=true;p.name=role;return m[role]=finish(p,role,role==='glass'?street:null);
 };
 pane('glass',0x0a0f14,305,.78);pane('clear',0x9aa1a8,260,.13);
 lit(pane('tail',0x6d0408,200,.50),'m4-tail',lights,beam+brake+`
  float day=clamp(irradiance.g*.53,.034,1.);
  outgoingLight=outgoingLight*.6+vec3(.24,.002,.005)*day+vec3(1.,.016,.004)*(.06*beam+.22*brake);`);
 return m;
}

/** Two panels in one, each in its own shade. */
function twoTone(parts){
 const pos=[],nor=[],cav=[],col=[],idx=[];
 for(const [g,shade] of parts){
  const {position:p,normal:n,cavity:c}=g.attributes,base=pos.length/3;
  for(let i=0;i<p.count;i++){pos.push(p.getX(i),p.getY(i),p.getZ(i));nor.push(n.getX(i),n.getY(i),n.getZ(i));cav.push(c.getX(i));col.push(shade,shade,shade*1.03)}
  for(const i of g.index.array)idx.push(base+i);
 }
 const g=new T.BufferGeometry();
 for(const [k,a,size] of [['position',pos,3],['normal',nor,3],['cavity',cav,1],['color',col,3]])g.setAttribute(k,new T.Float32BufferAttribute(a,size));
 g.setIndex(idx);return g;
}

/** Everything cars.js needs to finish the car. `badge` is the maker's emblem, `medal` its round plate. */
export function*buildM4({remote,phone,low,color,number,tucked,emblem,medal}){
 const group=new T.Group(),chassis=new T.Group(),outside=new T.Group(),cabin=new T.Group();
 group.name='BMW M4';group.add(chassis);chassis.add(outside,cabin);
 const lights={value:new T.Vector3(.25,0,0)};
 const street=remote||phone?null:{townView:{value:null},useTownView:{value:false}};
 const mats=materials(color,street,lights),lod=low?1:0;
 yield;
 const {model,part}=yield*carPanels('m4',{chassis,cabin,lod,mats});
 chassis.traverse(o=>{if(o.isMesh&&o.material===mats.carbon)o.userData.hull=true});
 const spec={axles:AXLES,radius:RADIUS,arch:ARCH,track:TRACK,drive:'rear',revs:8000,dial:330};
 const rubber=['rubber','tread'].map(k=>{
  const m=tucked(noSnow(enamel(0x434446,k==='tread'?6:8,k==='tread'?0x080808:0x111111)),spec,chassis);
  m.map=rubberMap(k==='tread'?'tread':'tyre');return finish(m,'rubber');
 });
 // Low 19 inch tyres around the model's own rims, wider behind.
 const grow=r=>267+(r-217)*(RADIUS*1000-267)/(305-217),shoes=[tyre(low,grow,1.32),tyre(low,grow,1.38)];
 yield;
 const rim=twoTone([[part('wheel','rim'),.10],[part('wheel','face'),.70]]);
 const wheels=yield*each([-1,1].flatMap(side=>AXLES.map(z=>[side,z])),([side,z])=>{
  const rear=z>0,pivot=new T.Group(),wheel=assembly(pivot),turn=[0,side<0?pi:0,0],[wall,crown]=shoes[+rear];group.add(pivot);pivot.position.set(side*TRACK,RADIUS,z);
  wheel.add(wall.clone(),rubber[0],null,turn);wheel.add(crown.clone(),rubber[1],null,turn);
  wheel.add(new T.CylinderGeometry(.262,.262,.005,low?20:40),mats.dark,[side*-.062,0,0],[0,0,pi/2]);
  if(!low)wheel.add(medal(.033,24),emblem,[side*.0905,0,0],[0,side*pi/2,0]);
  const rolling=wheel.finish();
  const put=(name,g,mat,to)=>{const o=new T.Mesh(g,mat);o.name='M4 '+name;o.receiveShadow=true;o.rotation.y=side<0?pi:0;to.add(o);return o};
  put('rim',rim.clone(),mats.rim,rolling);
  // The big disc is that of the E46, a fifth larger.
  const disc=put('disc',bmwBrakes(rear,lod).rotor,mats.rotor,rolling);disc.scale.set(1,1.22,1.22);disc.position.x=side*-.012;
  put('bell',part('wheel','bell'),mats.bell,rolling);
  if(!low)put('bolt',part('wheel','bolt'),mats.bolt,rolling);
  const caliper=put('caliper',part('still',rear?'caliperRear':'caliper'),mats.caliper,pivot);if(side<0)caliper.rotation.x=pi;
  pivot.traverse(o=>{if(o.material?.userData.follow)o.onBeforeRender=o.material.userData.follow});
  return {pivot,rolling,front:!rear};
 });
 yield;
 const parts=assembly(outside),plates=plate(number);
 for(const [y,z,turn,tilt] of [[.440,-2.206,pi,0],[.775,2.372,0,-.10]]){
  parts.box(mats.black,[0,y,z],[.536,.122,.014],.005,[tilt,turn,0,'YXZ']);
  parts.add(new T.PlaneGeometry(.52,.112),plates,[0,y,z+Math.sign(z)*.008],[tilt,turn,0,'YXZ']);
 }
 // The round badges. The lettering on the boot belongs to the model.
 parts.add(medal(.041,40),emblem,[0,.728,-2.082],[-.62,pi,0,'YXZ']);parts.add(medal(.041,40),emblem,[0,.962,2.388],[-.10,0,0]);
 // Dark liners over the wheels and a floor, so no daylight shows through the arches.
 for(const s of [-1,1])for(const z of AXLES){
  const arc=x=>Array.from({length:15},(_,i)=>{const a=-.15+(pi+.3)*i/14;return [s*x,RADIUS+.012+ARCH*Math.sin(a),z+ARCH*Math.cos(a)]});
  parts.strip(mats.floor,arc(.80),arc(.45));parts.box(mats.floor,[s*.45,.42,z],[.03,.46,.76]);
 }
 parts.box(mats.floor,[0,.20,0],[1.50,.05,1.95]);parts.box(mats.floor,[0,.30,-1.52],[.86,.2,.9]);parts.box(mats.floor,[0,.40,1.56],[.86,.2,1.2]);
 // Behind the kidneys and the intakes.
 parts.box(mats.floor,[0,.42,-1.90],[1.20,.36,.03]);
 yield*parts.steps();
 let dash=null;
 if(!remote)dash=m4Cabin(chassis,{inside:(role,group='dash')=>part(group,role),paint:mats.paint,spec,emblem,medal});
 yield;
 yield*contactShadow(group,[-2.21,2.48],.92,model);
 yield;return {group,chassis,cabin,dash,wheels,lights,spec,rearView:2.53,paint:mats.paint.color,street};
}
