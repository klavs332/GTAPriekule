// BMW M5 E60 saloon. Adapted from BMW M5 e60 by stangaub, CC BY 4.0. The conversion is in tools/m5e60.mjs;
// wheels, brakes, seats, gills in the wings, badges and plates are made here.
import {each} from './steps.js';
import * as T from 'three';
import {assembly,contactShadow,enamel,paintedLabel,plain,plate} from './car.js';
import {bmwRims} from './bmw-rims.js';
import {rubberMap} from './bmw-tyres.js';
import {bmwBrakes,finishBrake} from './bmw-brakes.js';
import {finish} from './car-finish.js';
import {lit,tyre} from './bora.js';
import {carPanels} from './imported.js';
import {m5e60Interior} from './m5e60-cabin.js';

export const m5e60Color='#1b2152'; // Interlagos Blue
const RADIUS=.338,TRACK=[.782,.778],AXLES=[-1.4445,1.4445],ARCH=.374,RIM=1.075,pi=Math.PI;
const noSnow=m=>{m.defines={...m.defines,NO_SNOW:1};return m};

function materials(color,street,lights){
 const std=(c,shine,spec)=>noSnow(enamel(c,shine,spec));
 const m={
  paint:std(color,460,0x303030),black:std(0x0d0e10,24,0x242424),grille:std(0x0b0c0d,24,0x202020),slat:std(0x17181a,80,0x4a4a4a),housing:std(0x101114,40,0x262626),
  chrome:std(0xbfc4c8,190,0x838383),mirror:std(0x46525a,70,0x808080),trim:std(0x141517,8,0x101010),seat:std(0x1b1a1c,10,0x141414),pipe:std(0xb4b7ba,150,0x8a8a8a),
  floor:plain(0x070809),dark:std(0x0b0c0d,6,0x080808),wheel:std(0xc4c6c8,110,0x8a8a8a),hardware:std(0x606265,74,0x505054),rotor:std(0x4a4d50,60,0x474849),caliper:std(0x2a2c2f,40,0x333333)
 };
 m.paint.defines.GOLF_METALLIC=1;m.paint.userData.body='paint';
 finish(m.paint,'paint',street);finish(m.mirror,'mirror',street);finish(m.chrome,'alloy',street);finish(m.black,'plastic');finish(m.grille,'plastic');finish(m.slat,'hardware');
 finish(m.housing,'hardware');finish(m.trim,'matte');finish(m.seat,'matte');finish(m.pipe,'alloy');finish(m.wheel,'wheel');finish(m.hardware,'hardware');
 finishBrake(finish(m.rotor,'rotor'),'rotor');finishBrake(finish(m.caliper,'caliper'),'caliper');
 const beam='float beam=smoothstep(.12,.98,boraLights.y);',brake='float brake=smoothstep(.35,1.,boraLights.x);',day='float day=clamp(irradiance.g*.53,.034,1.);';
 // lit() names the lamps boraLights: brake, beam and reverse.
 const lamp=(name,c,shine,spec,role,code)=>m[name]=lit(finish(std(c,shine,spec),role),'m5-'+name,lights,beam+brake+day+code);
 lamp('reflector',0xaab0b5,150,0x9a9a9a,'alloy','outgoingLight+=vec3(.10,.11,.12)*day+vec3(1.,.93,.80)*beam*.42;');
 // The four rings of light burn by day as well.
 lamp('ring',0xe9e6dc,90,0x666666,'alloy','outgoingLight=outgoingLight*.7+vec3(1.,.90,.70)*(.55+.75*smoothstep(.05,.5,boraLights.y));');
 lamp('brow',0xc9cdd0,120,0x7a7a7a,'alloy','outgoingLight+=vec3(.12,.12,.12)*day;');
 lamp('amber',0x9a4a08,120,0x6a6a6a,'tail','outgoingLight+=vec3(.20,.07,.004)*day+vec3(1.,.42,.03)*beam*.10;');
 lamp('lattice',0xb9bdc0,120,0x7a7a7a,'alloy','outgoingLight+=vec3(.05)*day;');
 lamp('reverse',0xc2c0bc,90,0x666666,'tail','outgoingLight+=vec3(.10)*day+vec3(1.,.96,.88)*2.*boraLights.z;');
 lamp('strip',0x8a0a0e,90,0x666666,'tail','outgoingLight+=vec3(1.6,.03,.008)*(.75*beam+.9*brake);');
 const pane=(role,c,shine,opacity)=>{
  const p=noSnow(new T.MeshPhongMaterial({color:c,shininess:shine,side:T.DoubleSide,opacity,transparent:true,depthWrite:false}));
  p.forceSinglePass=true;p.name=role;return m[role]=finish(p,role,role==='glass'?street:null);
 };
 pane('glass',0x0a0f14,305,.76);pane('clear',0x9aa1a8,260,.13);
 // Red cover with five glowing bars of light behind it, brighter round the brake lamp at its inner end.
 lit(pane('tail',0x5e0509,200,.93),'m5-tail',lights,beam+brake+day+`
  float px=abs(carPoint.x),bars=.5+.5*cos((carPoint.y-.834)*200.),fine=1.-smoothstep(.004,.016,fwidth(carPoint.y));bars=mix(.5,smoothstep(.35,.8,bars),fine);
  vec2 a=vec2((px-.555)*17.,(carPoint.y-.828)*22.);float bulb=exp(-dot(a,a)),far=smoothstep(.62,.66,px);
  outgoingLight=outgoingLight*.55+vec3(.34,.004,.008)*day*(.62+.38*bars)+vec3(1.,.016,.004)*(beam*(.10+.55*bars*(1.-.5*bulb))+brake*(.12+1.7*bulb+.35*far));`);
 return m;
}
const letters=(word,w)=>{
 const m=paintedLabel(256,96,g=>{
  g.clearRect(0,0,256,96);g.transform(1,0,-.22,1,14,0);
  ['#48b3fc','#273890','#e62836'].forEach((c,i)=>{g.fillStyle=c;g.fillRect(12+i*17,18,15,60)});
  g.font='900 84px Arial';g.textAlign='left';g.textBaseline='alphabetic';g.fillStyle='#42494f';g.fillText(word,71,81,w);g.fillStyle='#e3e8eb';g.fillText(word,68,78,w);
 });
 m.transparent=true;return m;
};

/** Everything cars.js needs to finish the car. `emblem` is the maker's, `medal` its round plate. */
export function*buildM5e60({remote,phone,low,color,number,tucked,emblem,medal}){
 const group=new T.Group(),chassis=new T.Group(),outside=new T.Group(),cabin=new T.Group();
 group.name='BMW M5 E60';group.add(chassis);chassis.add(outside,cabin);
 const lights={value:new T.Vector3(.25,0,0)};
 const street=remote||phone?null:{townView:{value:null},useTownView:{value:false}};
 const mats=materials(color,street,lights),lod=low?1:0;
 // From far away the thinned bars and honeycombs are plain dark openings.
 if(low)mats.slat=mats.grille=mats.floor;
 yield;
 const {model}=yield*carPanels('m5e60',{chassis,cabin,lod,mats});
 const spec={axles:AXLES,radius:RADIUS,arch:ARCH,track:TRACK[1],drive:'rear',revs:9000,redline:8250,dial:330};
 const rubber=['rubber','tread'].map(k=>{
  const m=tucked(noSnow(enamel(0x434446,k==='tread'?6:8,k==='tread'?0x080808:0x111111)),spec,chassis);
  m.map=rubberMap(k==='tread'?'tread':'tyre');return finish(m,'rubber');
 });
 // 255/40 and 285/35 R19 round double-spoke rims, a size up from those of the E46.
 const grow=r=>241*RIM+(r-217)*(RADIUS*1000-241*RIM)/(305-217),shoes=[tyre(low,grow,1.26),tyre(low,grow,1.36)];
 yield;
 const made=yield*each([false,true],rear=>({...bmwRims(rear,lod),...bmwBrakes(rear,lod)}));
 const wheels=yield*each([-1,1].flatMap(side=>[0,1].map(rear=>[side,rear])),([side,rear])=>{
  const pivot=new T.Group(),wheel=assembly(pivot),turn=[0,side<0?pi:0,0],[wall,crown]=shoes[rear];group.add(pivot);pivot.position.set(side*TRACK[rear],RADIUS,AXLES[rear]);
  wheel.add(wall.clone(),rubber[0],null,turn);wheel.add(crown.clone(),rubber[1],null,turn);
  if(!low)wheel.add(medal(.033,14),emblem,[side*.0985,0,0],[0,side*pi/2,0]);
  const rolling=wheel.finish();
  const put=(role,to)=>{const o=new T.Mesh(made[rear][role].clone(),mats[role]);o.name='M5 '+role;o.receiveShadow=true;o.rotation.y=side<0?pi:0;to.add(o);return o};
  for(const role of ['wheel','hardware'])put(role,rolling).scale.set(1,RIM,RIM);
  const disc=put('rotor',rolling),grip=put('caliper',pivot);
  for(const o of [disc,grip]){o.scale.set(1,1.16,1.16);o.position.x=side*-.006}
  if(side<0)grip.rotation.x=pi;
  pivot.traverse(o=>{if(o.material?.userData.follow)o.onBeforeRender=o.material.userData.follow});
  return {pivot,rolling,front:!rear};
 });
 yield;
 const parts=assembly(outside),plates=plate(number);
 for(const [y,z,turn,tilt] of PLATES){
  parts.box(mats.black,[0,y,z],[.536,.122,.014],.005,[tilt,turn,0,'YXZ']);
  parts.add(new T.PlaneGeometry(.52,.112),plates,[0,y,z+Math.sign(z)*.008],[tilt,turn,0,'YXZ']);
 }
 for(const [at,turn] of BADGES)parts.add(medal(.041,low?16:26),emblem,at,turn);
 // A plain, rounded pull over each door handle: thinned out, the model's own were ragged.
 if(!low)for(const s of [-1,1])for(const [x,y,z,turn] of HANDLES)parts.box(mats.paint,[s*x,y,z],[.026,.040,.196],.0125,[0,s*turn,0]);
 const name=letters('M5',150);parts.add(new T.PlaneGeometry(.125,.047),name,...BOOT);
 // The gill behind each front wheel: a dark mouth, a chrome bar with the name and two blades.
 for(const s of [-1,1]){
  const [x,y,z]=GILL,turn=[0,s*pi/2+s*GILL_TURN,0,'YXZ'];
  parts.box(mats.black,[s*x,y,z],[.232,.060,.010],.004,turn);
  parts.box(mats.chrome,[s*(x+.004),y,z],[.226,.011,.010],.004,turn);
  for(const h of [-.018,.018])parts.box(mats.slat,[s*(x+.003),y+h,z],[.222,.005,.010],.002,turn);
  parts.add(new T.PlaneGeometry(.066,.025),name,[s*(x+.0098),y,z+.070],turn);
 }
 // Nothing shines through the kidneys and the lower intakes.
 parts.box(mats.floor,[0,.64,-2.06],[.70,.20,.02]);parts.box(mats.floor,[0,.31,-1.99],[1.10,.22,.02]);
 for(const s of [-1,1])parts.box(mats.floor,[s*.66,.31,-1.88],[.30,.20,.02]);
 // Dark liners over the wheels and a floor, so no daylight shows through the arches.
 for(const s of [-1,1])for(const z of AXLES){
  const arc=x=>Array.from({length:15},(_,i)=>{const a=-.15+(pi+.3)*i/14;return [s*x,RADIUS+.012+ARCH*Math.sin(a),z+ARCH*Math.cos(a)]});
  parts.strip(mats.floor,arc(.84),arc(.47));parts.box(mats.floor,[s*.47,.42,z],[.03,.46,.76]);
 }
 parts.box(mats.floor,[0,.20,0],[1.52,.05,2.0]);parts.box(mats.floor,[0,.30,-1.55],[.88,.2,.9]);parts.box(mats.floor,[0,.33,1.60],[.88,.2,1.2]);
 for(const [x,y] of PIPES){const n=low?12:24;parts.add(new T.CircleGeometry(.034,n),mats.floor,[x,y,2.36])}
 yield*parts.steps();
 // What shows of the cabin through the dark glass: four seats, the shelf behind them and, where the driver's place is not built, a dashboard.
 const seats=assembly(cabin),r=low?.02:.04;
 for(const s of [-1,1]){
  if(remote){seats.box(mats.seat,[s*.37,.80,.30],[.50,.62,.14],r,[.20,0,0]);seats.box(mats.seat,[s*.37,1.17,.40],[.25,.17,.10],r,[.14,0,0])}
  seats.box(mats.seat,[s*.36,.80,1.20],[.60,.56,.16],r,[.26,0,0]);seats.box(mats.seat,[s*.36,1.12,1.32],[.24,.14,.09],r,[.2,0,0]);
 }
 seats.box(mats.trim,[0,.965,1.62],[1.30,.03,.52],.01);
 if(remote)seats.box(mats.trim,[0,.86,-.68],[1.42,.22,.50],.05);
 yield*seats.steps();
 const dash=remote?null:yield*m5e60Interior(chassis,spec,{paint:mats.paint});
 yield;
 yield*contactShadow(group,[-2.28,2.53],.93,model);
 yield;return {group,chassis,cabin,dash,wheels,lights,spec,rearView:2.63,paint:mats.paint.color,street};
}
// Measured on the panels: the rear plate lies in the recess of the boot lid, the badges and the name 2-3 mm off the paint.
const PLATES=[[.455,-2.300,pi,0],[.782,2.422,0,-.09]],BADGES=[[[0,.793,-2.125],[-1.12,pi,0,'YXZ']],[[0,.930,2.451],[0,0,0]]],BOOT=[[.44,.930,2.4195],[-.05,.17,0,'YXZ']];
const HANDLES=[[.893,.810,.136,-.02],[.879,.830,1.062,-.05]];
const GILL=[.905,.735,-.90],GILL_TURN=0,PIPES=[[-.56,.291],[-.45,.285],[.45,.285],[.56,.291]];
