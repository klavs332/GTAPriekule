// BMW E90 335d saloon. Adapted from BMW 3 Series (E90) 2004-2012 by DEMON_SCARY1235
// (szymonpasterczyk), CC BY 4.0. The conversion is in tools/e90.mjs.
import {each} from './steps.js';
import * as T from 'three';
import {assembly,contactShadow,enamel,plain,plate} from './car.js';
import {rubberMap} from './bmw-tyres.js';
import {bmwBrakes,finishBrake} from './bmw-brakes.js';
import {finish} from './car-finish.js';
import {lit,tyre} from './bora.js';
import {e90Panels} from './imported.js';
import {e90Cabin} from './e90-cabin.js';
import {e90} from './spec-e90.js';

const RADIUS=.318,TRACK=.745,AXLES=[-1.38,1.38],pi=Math.PI;
const noSnow=m=>{m.defines={...m.defines,NO_SNOW:1};return m};
// Round lamps of one side: across, up, radius of the ring, its place.
export const RINGS=[[.625,.645,.051,-1.873],[.497,.635,.045,-1.944]];

/** Also for the nose of the older Touring, see touring.js. */
export function materials(color,street,lights){
 const std=(c,shine,spec)=>noSnow(enamel(c,shine,spec));
 const m={
  paint:std(color,460,0x303030),black:std(0x0d0e10,24,0x242424),chrome:std(0xbfc4c8,190,0x838383),mirror:std(0x46525a,70,0x808080),
  trim:std(0x141517,8,0x101010),seat:std(0x1b1a1c,8,0x121212),rim:std(0xb2b6ba,120,0x9a9a9a),floor:plain(0x070809),dark:std(0x0b0c0d,6,0x080808),
  rotor:std(0x44484c,60,0x474849),caliper:std(0x383c40,20,0x333333)
 };
 m.paint.defines.GOLF_METALLIC=1;m.paint.userData.body='paint';
 finish(m.paint,'paint',street);finish(m.mirror,'mirror',street);finish(m.chrome,'alloy',street);finish(m.black,'hardware');
 finish(m.trim,'matte');finish(m.seat,'matte');finish(m.rim,'alloy');
 for(const k of ['rotor','caliper'])finishBrake(finish(m[k],k),k);
 const beam='float beam=smoothstep(.12,.98,e90Lights.y);',brake='float brake=smoothstep(.35,1.,e90Lights.x);';
 // `code` reads boraLights, the name lit() gives to brake, beam and reverse.
 const lamp=(name,c,shine,spec,role,code)=>m[name]=lit(finish(std(c,shine,spec),role),'e90-'+name,lights,(beam+brake+code).replaceAll('e90Lights','boraLights'));
 lamp('reflector',0xaeb3b8,130,0x8a8a8a,'alloy','outgoingLight+=vec3(1.,.92,.76)*beam*.30*step(carPoint.z,0.);');
 lamp('headlight',0xc6d2dc,200,0xb0b0b0,'alloy',`
  float day=clamp(irradiance.g*.5,.03,1.);
  outgoingLight+=vec3(.10,.12,.15)*day+vec3(.94,.97,1.)*beam*2.4*step(.5,carPoint.y);`);
 lamp('ring',0xdfe4e8,90,0x666666,'alloy','outgoingLight=outgoingLight*.7+vec3(1.,.93,.80)*(.42+1.1*smoothstep(.05,.5,boraLights.y));');
 lamp('corner',0xc9ccce,150,0x777777,'alloy','outgoingLight*=.9;');
 lamp('amber',0xc0600f,90,0x555555,'blinker','');
 lamp('bed',0x7a0a0e,90,0x666666,'tail','outgoingLight+=vec3(1.5,.03,.008)*brake;');
 lamp('stop',0xa01014,90,0x666666,'tail','outgoingLight+=vec3(2.2,.05,.012)*brake;');
 lamp('strip',0x9a0c10,90,0x666666,'tail','outgoingLight+=vec3(1.5,.03,.008)*(.75*beam+brake);');
 lamp('reverse',0xd8dadc,90,0x666666,'tail','outgoingLight+=vec3(1.,.95,.84)*2.*boraLights.z;');
 const pane=(role,c,shine,opacity)=>{
  const p=noSnow(new T.MeshPhongMaterial({color:c,shininess:shine,side:T.DoubleSide,opacity,transparent:true,depthWrite:false}));
  p.forceSinglePass=true;p.name=role;return m[role]=finish(p,role,role==='glass'?street:null);
 };
 pane('glass',0x0a0f14,305,.78);pane('clear',0x9aa1a8,260,.15);
 // Red cover: the band across it is the running light, the field below it the brake light.
 lit(pane('tail',0x6d0408,200,.62),'e90-tail',lights,(beam+brake+`
  float band=smoothstep(.812,.822,carPoint.y)*(1.-smoothstep(.862,.872,carPoint.y)),field=1.-smoothstep(.80,.815,carPoint.y);
  float day=clamp(irradiance.g*.53,.034,1.),cut=cos(carPoint.x*800.)*cos(carPoint.y*800.)*(1.-smoothstep(.001,.0035,fwidth(carPoint.x)+fwidth(carPoint.y)));
  outgoingLight=outgoingLight*.6+vec3(.30,.003,.006)*day*(.75+.2*cut)+vec3(1.,.016,.004)*(band*(.9*beam+.8*brake)+field*(.16*beam+1.5*brake));
 `).replaceAll('e90Lights','boraLights'));
 return m;
}

/** Everything cars.js needs to finish the car. `badge` is the maker's emblem, `medal` its round plate. */
export function*buildE90({remote,phone,low,color,number,tucked,emblem,medal}){
 const group=new T.Group(),chassis=new T.Group(),outside=new T.Group(),cabin=new T.Group();
 group.name='BMW E90';group.add(chassis);chassis.add(outside,cabin);
 const lights={value:new T.Vector3(.25,0,0)};
 const street=remote||phone?null:{townView:{value:null},useTownView:{value:false}};
 const mats=materials(color,street,lights),lod=low?1:0;
 yield;
 const {model,rim,inside}=yield*e90Panels({chassis,cabin,lod,mats});
 const spec={axles:AXLES,radius:RADIUS,arch:.362,track:TRACK,drive:'rear',revs:6000,dial:280};
 const rubber=['rubber','tread'].map(k=>{
  const m=tucked(noSnow(enamel(0x434446,k==='tread'?6:8,k==='tread'?0x080808:0x111111)),spec,chassis);
  m.map=rubberMap(k==='tread'?'tread':'tyre');return finish(m,'rubber');
 });
 // 18 inch tyres around the model's own rims, 255 mm wide behind.
 const grow=r=>232+(r-217)*(RADIUS*1000-232)/(305-217),shoes=[tyre(low,grow,1.06),tyre(low,grow,1.16)];
 const wheels=yield*each([-1,1].flatMap(side=>AXLES.map(z=>[side,z])),([side,z])=>{
  const rear=z>0,pivot=new T.Group(),wheel=assembly(pivot),turn=[0,side<0?pi:0,0],[wall,crown]=shoes[+rear];group.add(pivot);pivot.position.set(side*TRACK,RADIUS,z);
  wheel.add(wall.clone(),rubber[0],null,turn);wheel.add(crown.clone(),rubber[1],null,turn);
  wheel.add(new T.CylinderGeometry(.20,.20,.005,low?20:40),mats.dark,[side*-.05,0,0],[0,0,pi/2]);
  if(!low)wheel.add(medal(.034,24),emblem,[side*.0935,0,0],[0,side*pi/2,0]);
  const rolling=wheel.finish(),cast=new T.Mesh(rim.clone(),mats.rim);cast.name='E90 rim';cast.receiveShadow=true;cast.rotation.y=side<0?pi:0;rolling.add(cast);
  for(const [role,g] of Object.entries(bmwBrakes(rear,lod))){
   const o=new T.Mesh(g,mats[role]);o.name='E90 '+role;o.receiveShadow=true;o.rotation.y=side<0?pi:0;
   if(role==='caliper'){if(side<0)o.rotation.x=pi;pivot.add(o)}else rolling.add(o);
  }
  pivot.traverse(o=>{if(o.material?.userData.follow)o.onBeforeRender=o.material.userData.follow});
  return {pivot,rolling,front:!rear};
 });
 yield;
 const parts=assembly(outside),plates=plate(number);
 for(const [y,z,turn,tilt] of [[.462,-2.139,pi,0],[.757,2.274,0,-.118]]){
  parts.box(mats.black,[0,y,z],[.536,.122,.014],.005,[tilt,turn,0,'YXZ']);
  parts.add(new T.PlaneGeometry(.52,.112),plates,[0,y,z+Math.sign(z)*.008],[tilt,turn,0,'YXZ']);
 }
 // The round badges cover the wells of the model's own and lie along the panels. The lettering is on the boot.
 parts.add(medal(.041,40),emblem,[0,.757,-1.991],[-1.10,pi,0,'YXZ']);parts.add(medal(.041,40),emblem,[0,.9385,2.302],[.04,0,0]);
 const word=new T.PlaneGeometry(.104,.04),uv=word.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,.52+.46*uv.getX(i),.52+.46*uv.getY(i));
 parts.add(word,emblem,[.31,.907,2.281],[-.06,.11,0]);
 for(const s of [-1,1])for(const [x,y,r,z] of RINGS)parts.add(new T.TorusGeometry(r,.0042,low?5:8,low?18:40),mats.ring,[s*x,y,z],[0,s*-.10,0]);
 // Dark liners over the wheels and a floor, so no daylight shows through the arches.
 for(const s of [-1,1])for(const z of AXLES){
  const arc=x=>Array.from({length:15},(_,i)=>{const a=-.15+(pi+.3)*i/14;return [s*x,RADIUS+.012+.362*Math.sin(a),z+.362*Math.cos(a)]});
  parts.strip(mats.floor,arc(.80),arc(.45));parts.box(mats.floor,[s*.45,.42,z],[.03,.46,.74]);
 }
 parts.box(mats.floor,[0,.20,0],[1.50,.05,1.95]);parts.box(mats.floor,[0,.30,-1.50],[.86,.2,.9]);parts.box(mats.floor,[0,.40,1.52],[.86,.2,1.2]);
 // The intakes beside the plate have a wall behind them that follows the bumper.
 parts.box(mats.floor,[0,.32,-1.90],[.60,.16,.03]);for(const s of [-1,1])parts.box(mats.floor,[s*.47,.325,-1.945],[.42,.13,.012],0,[0,s*-.27,0]);
 yield*parts.steps();
 let dash=null;
 if(!remote)dash=e90Cabin(chassis,{inside,paint:mats.paint,spec,emblem,medal,full:{torque:e90.engine.torque,model:'335d',saloon:true,automatic:true}});
 yield;
 yield*contactShadow(group,[-2.13,2.38],.9,model);
 yield;return {group,chassis,cabin,dash,wheels,lights,spec,rearView:2.42,paint:mats.paint.color,street};
}
