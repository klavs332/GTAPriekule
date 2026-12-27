// VW Bora Mk4, black and slightly lowered. Adapted from Volkswagen Bora/Jetta MK4 2005
// by szymonpasterczyk (Merc_TV), CC BY 4.0. The conversion is in tools/bora.mjs.
import {each} from './steps.js';
import * as T from 'three';
import {assembly,contactShadow,enamel,plain,plate} from './car.js';
import {vwDash} from './dash-vw.js';
import {wheelMesh} from './bmw-rims.js';
import {rubberMap} from './bmw-tyres.js';
import {golfCaliper} from './golf-brakes.js';
import {finish} from './car-finish.js';
import {boraPanels} from './imported.js';

const RADIUS=.305,TRACK=.752,AXLES=[-1.279,1.279];
const noSnow=m=>{m.defines={...m.defines,NO_SNOW:1};return m};

/** Adds to a finished material: `code` may change outgoingLight and reads boraLights (brake, beam, reverse). */
export function lit(m,name,lights,code,id='bora'){
 const before=m.onBeforeCompile;
 m.name=name;m.customProgramCacheKey=()=>id+'-'+name;
 m.onBeforeCompile=(sh,r)=>{
  before.call(m,sh,r);sh.uniforms.boraLights=lights;
  sh.fragmentShader='uniform vec3 boraLights;\n'+sh.fragmentShader.replace('#include <opaque_fragment>',`{ ${code} }\n#include <opaque_fragment>`);
 };
 return m;
}
// Red cover with the smoked indicator band across it and the clear reversing window at its inner foot.
const cover=`
 float x=abs(carPoint.x),y=carPoint.y,day=clamp(irradiance.g*.53,.034,1.);
 float brake=smoothstep(.35,1.,boraLights.x),aa=clamp(fwidth(y),.0004,.004);
 float band=smoothstep(BAND0-aa,BAND0+aa,y)*(1.-smoothstep(BAND1-aa,BAND1+aa,y));
 float white=(1.-smoothstep(BACK0-aa,BACK0+aa,y))*(1.-smoothstep(BACKX-aa,BACKX+aa,x));
 float cut=cos(x*900.)*cos(y*900.)*(1.-smoothstep(.001,.0035,fwidth(x)+fwidth(y)));
 float line=max(exp(-abs(y-BAND0)*900.),exp(-abs(y-BAND1)*900.));
 vec3 red=vec3(.40,.004,.008)*day*(.62+.16*cut);
 vec2 up=vec2((x-.585)*13.,(y-HIGH)*26.),low=vec2((x-.60)*12.,(y-STOP)*24.);
 float tail=exp(-dot(up,up)),stop=exp(-dot(low,low));
 red+=vec3(1.,.014,.002)*(.24*boraLights.y*(.35+.9*tail+.5*stop)+brake*(.28+1.7*stop+.7*tail));
 vec3 amber=vec3(.30,.10,.018)*day*(.72+.22*cut);
 vec3 clearLens=vec3(.36,.355,.34)*day*(.8+.2*cut)+vec3(1.,.95,.84)*boraLights.z*1.5;
 vec3 lens=mix(mix(red,amber,band),clearLens,white)*(1.-.45*line);
 outgoingLight=outgoingLight*.55+lens;
`.replace(/BAND0/g,'.728').replace(/BAND1/g,'.786').replace(/BACK0/g,'.664').replace(/BACKX/g,'.570').replace(/HIGH/g,'.820').replace(/STOP/g,'.695');

const boraBulbs=`
  float day=clamp(irradiance.g*.5,.03,1.),beam=smoothstep(.12,.98,boraLights.y);
  outgoingLight+=vec3(.16,.17,.18)*day+vec3(1.,.9,.7)*beam*(.35+2.2*exp(-900.*dot(vec2(abs(carPoint.x)-.575,carPoint.y-.592),vec2(abs(carPoint.x)-.575,carPoint.y-.592))));`;
/** Shared with the TT, which has other lamps: `cover` paints the tail lens, `bulbs` the headlamps. */
export function materials(color,street,lights,{id='bora',cover:lens=cover,bulbs=boraBulbs,rim=0xb4b8bd,seat=0x232427}={}){
 const std=(c,shine,spec)=>noSnow(enamel(c,shine,spec));
 const m={
  paint:std(color,430,0x303030),black:std(0x101113,24,0x242424),chrome:std(0xb9bfc4,190,0x838383),mirror:std(0x46525a,70,0x808080),
  trim:std(0x17181a,8,0x101010),seat:std(seat,6,0x0e0e0e),rim:std(rim,120,0x9a9a9a),disc:std(0x2c2f31,16,0x1c1c1c),steel:std(0x5c6063,30,0x555555),
  reflector:std(0xa8adb2,120,0x8a8a8a),amber:std(0xc06a16,90,0x555555),floor:plain(0x070809),dark:std(0x0b0c0d,6,0x080808)
 };
 m.paint.defines.GOLF_METALLIC=1;m.paint.userData.body='paint';
 finish(m.paint,'paint',street);finish(m.mirror,'mirror',street);finish(m.chrome,'alloy',street);finish(m.black,'plastic');
 finish(m.trim,'matte');finish(m.seat,'matte');finish(m.rim,'alloy');finish(m.disc,'rotor');finish(m.steel,'hardware');finish(m.amber,'blinker');
 lit(finish(m.reflector,'alloy'),'reflector',lights,`
  float beam=smoothstep(.12,.98,boraLights.y)*step(carPoint.z,0.);
  outgoingLight+=vec3(1.,.9,.7)*beam*.26;`,id);
 const pane=(role,c,shine,opacity,front)=>{
  const p=noSnow(new T.MeshPhongMaterial({color:c,shininess:shine,side:front?T.FrontSide:T.DoubleSide,opacity,transparent:true,depthWrite:false}));
  p.forceSinglePass=true;p.name=role;return m[role]=finish(p,role,role==='glass'?street:null);
 };
 pane('glass',0x0a0f14,305,.8,false);pane('clear',0x9aa1a8,260,.17,false);
 m.headlight=lit(finish(std(0xd8dde2,160,0x9a9a9a),'alloy'),'headlight',lights,bulbs,id);
 m.tail=lit(finish(std(0x340b0e,150,0x6a6a6a),'tail'),'tail',lights,lens,id);
 m.stop=lit(finish(std(0x4a0a0c,60,0x444444),'tail'),'stop',lights,'outgoingLight+=vec3(1.4,.03,.006)*smoothstep(.35,1.,boraLights.x);',id);
 m.reverse=lit(finish(std(0xb9bdc0,60,0x555555),'tail'),'reverse',lights,'outgoingLight+=vec3(1.,.95,.84)*boraLights.z;',id);
 return m;
}

/** 215/40 R17 on the model's own 17 inch rim. Millimetres: across, radius, shade, place on the picture. */
export function tyre(low,grow=r=>r,wide=1){
 const n=low?26:56,wall=wheelMesh(),tread=wheelMesh(),fit=l=>l.map(([x,r,...t])=>[x*wide,grow(r),...t]);
 const side=[[92,217,150,0],[100,226,34,.12],[106,236,9,.25],[108,258,1,.52],[105,276,3,.78],[95,290,0,1]];
 wall.sweep(n,fit(low?[side[0],side[1],side[3],side[5]]:side),-1);
 wall.sweep(n,fit([side[5],side[3],side[1],side[0]].map(([x,...t])=>[-x,...t])),1);
 const half=low?[[95,290],[89,299],[78,303],[0,305]]:[[95,290],[89,299],[78,303],[55,304],[51,298,180],[47,304],[4,305],[0,299,200]];
 const crown=[...half,...half.slice(0,-1).reverse().map(([x,...t])=>[-x,...t])];
 tread.sweep(n,fit(crown.map(([x,r,ao])=>[x,r,ao,(x+95)/190])),9);
 return [wall.geometry(),tread.geometry()];
}

/** What is left of the body's mirror feet is torn along the glass. It goes to the parts that only show from outside. */
function mirrorFoot(chassis,cabin){
 for(const mesh of chassis.children.filter(o=>o.name==='body black'||o.name==='body paint')){
  const {attributes,index}=mesh.geometry,p=attributes.position,keep=[],away=[];
  for(let i=0;i<index.count;i+=3){
   const t=[0,1,2].map(k=>index.getX(i+k));
   (t.some(v=>p.getY(v)>.905)&&t.every(v=>Math.abs(p.getX(v))>.66&&p.getY(v)>.84&&p.getZ(v)>-.85&&p.getZ(v)< -.50)?away:keep).push(...t);
  }
  if(!away.length)continue;
  const g=new T.BufferGeometry(),part=new T.Mesh(g,mesh.material);
  for(const [name,a] of Object.entries(attributes))g.setAttribute(name,a);
  g.setIndex(away);mesh.geometry.setIndex(keep);
  part.name=mesh.name;part.receiveShadow=true;part.userData={...mesh.userData};cabin.add(part);
 }
}
/** Everything cars.js needs to finish the car. `tucked` hides the part of a steered tyre that would cut the wing. */
export function*buildBora({remote,phone,low,color,number,tucked}){
 const group=new T.Group(),chassis=new T.Group(),outside=new T.Group(),cabin=new T.Group();
 group.name='VW Bora';group.add(chassis);chassis.add(outside,cabin);
 const lights={value:new T.Vector3(.25,0,0)};
 const street=remote||phone?null:{townView:{value:null},useTownView:{value:false}};
 const mats=materials(color,street,lights),lod=low?1:0;
 yield;
 const {model,rim}=yield*boraPanels({chassis,cabin,lod,mats});
 const spec={axles:AXLES,radius:RADIUS,arch:.352,track:TRACK,drive:'front',revs:6000,dial:240};
 const rubber=['rubber','tread'].map(k=>{
  const m=tucked(noSnow(enamel(0x434446,k==='tread'?6:8,k==='tread'?0x080808:0x111111)),spec,chassis);
  m.map=rubberMap(k==='tread'?'tread':'tyre');return finish(m,'rubber');
 });
 const [wall,crown]=tyre(low),caliper=noSnow(enamel(0xffffff,44,0x272324));caliper.vertexColors=true;
 const wheels=yield*each([-1,1].flatMap(side=>AXLES.map(z=>[side,z])),([side,z])=>{
  const pivot=new T.Group(),wheel=assembly(pivot),turn=[0,side<0?Math.PI:0,0];group.add(pivot);pivot.position.set(side*TRACK,RADIUS,z);
  wheel.add(wall.clone(),rubber[0],null,turn);wheel.add(crown.clone(),rubber[1],null,turn);
  const disc=z<0?.144:.128;
  wheel.add(new T.CylinderGeometry(disc,disc,.016,low?20:40),mats.disc,[side*.012,0,0],[0,0,Math.PI/2]);
  wheel.add(new T.CylinderGeometry(.19,.19,.005,low?20:40),mats.dark,[side*-.03,0,0],[0,0,Math.PI/2]);
  const rolling=wheel.finish(),cast=new T.Mesh(rim.clone(),mats.rim);cast.name='Bora rim';cast.receiveShadow=true;cast.rotation.y=side<0?0:Math.PI;rolling.add(cast);
  const brake=new T.Mesh(golfCaliper(side,z<0,low),caliper);brake.position.x=-side*.015;brake.name='Bora caliper';brake.receiveShadow=true;pivot.add(brake);
  for(const o of rolling.children)if(o.material.userData.follow)o.onBeforeRender=o.material.userData.follow;
  return {pivot,rolling,front:z<0};
 });
 yield;
 const parts=assembly(outside),plates=plate(number);
 // The rear plate sits in the hollow of the boot lid.
 for(const [y,z,turn,tilt] of [[.40,-2.135,Math.PI,-.03],[.704,2.126,0,-.275]]){
  parts.box(mats.black,[0,y,z],[.536,.122,.014],.005,[tilt,turn,0,'YXZ']);
  parts.add(new T.PlaneGeometry(.52,.112),plates,[0,y,z+Math.sign(z)*.008],[tilt,turn,0,'YXZ']);
 }
 // Dark liners over the wheels and a floor, so no daylight shows through the arches.
 for(const s of [-1,1])for(const z of AXLES){
  const arc=x=>Array.from({length:15},(_,i)=>{const a=-.15+(Math.PI+.3)*i/14;return [s*x,RADIUS+.012+.352*Math.sin(a),z+.352*Math.cos(a)]});
  parts.strip(mats.floor,arc(.80),arc(.45));parts.box(mats.floor,[s*.45,.42,z],[.03,.46,.74]);
 }
 parts.box(mats.floor,[0,.19,0],[1.46,.05,1.75]);parts.box(mats.floor,[0,.30,-1.45],[.86,.2,.9]);parts.box(mats.floor,[0,.30,1.45],[.86,.2,1.1]);
 // The radiator closes the grille and the lower intake.
 parts.box(mats.dark,[0,.585,-1.90],[.78,.17,.02]);parts.box(mats.dark,[0,.245,-1.97],[.72,.12,.02]);for(const s of [-1,1])parts.box(mats.dark,[s*.55,.245,-1.90],[.36,.12,.02],0,[0,s*-.3,0]);
 yield*parts.steps();
 let dash=null;
 if(!remote){
  mirrorFoot(chassis,cabin);
  dash=yield*vwDash(chassis,spec,{kind:'bora',paint:mats.paint});
 }
 yield;
 yield*contactShadow(group,[-2.15,2.23],.87,model);
 yield;return {group,chassis,cabin,dash,wheels,lights,spec,rearView:2.32,paint:mats.paint.color,street};
}
