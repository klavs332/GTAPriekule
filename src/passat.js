// VW Passat B5.5 1.8 T saloon. Body, lamps and what shows of the cabin are adapted from
// Volkswagen Passat V (B5) 2001-2005 by szymonpasterczyk, CC BY 4.0. The conversion is in tools/b55.mjs;
// wheels, badges, plates and the exhaust are made here. Factory size 4.703 x 1.746 x 1.462, wheelbase 2.703 m.
import * as T from 'three';
import {toCreasedNormals} from 'three/addons/utils/BufferGeometryUtils.js';
import {detail} from './bodywork.js';
import {assembly,contactShadow,enamel,lacquer,plate} from './car.js';
import {materials} from './bora.js';
import {finishRubber} from './bmw-tyres.js';
import {golfCaliper} from './golf-brakes.js';
import {finish} from './car-finish.js';
import {resurface} from './cast-wheels.js';
import {wheelMesh} from './bmw-rims.js';
import {passatInterior} from './audi-interior.js';
import {passatPanels} from './imported.js';

const pi=Math.PI,RADIUS=.316,HUB=.313,TRACK=.745,AXLES=[-1.3515,1.3515],ARCH=.372;
const noSnow=m=>{m.defines={...m.defines,NO_SNOW:1};return m};
/** Reflex silver, LA7W, matched by eye. */
export const passatLook={color:'#a4a9af',plate:'PASSAT'};

// Deep red lens with a round lamp above and one below, and a clear band between them: reversing lamp
// on the inside, indicator with an amber bulb on the outside.
const cover=`
 float x=abs(carPoint.x),y=carPoint.y,day=clamp(irradiance.g*.53,.034,1.),brake=smoothstep(.35,1.,boraLights.x);
 float aa=clamp(fwidth(y),.0005,.004),top=length(vec2(x-.626,y-.897)),low=length(vec2(x-.626,y-.722)),near=min(top,low);
 float band=smoothstep(.766-aa,.766+aa,y)*(1.-smoothstep(.852-aa,.852+aa,y)),outside=smoothstep(.626-aa,.626+aa,x);
 float cut=cos(x*760.)*cos(y*760.)*(1.-smoothstep(.001,.0035,fwidth(x)+fwidth(y)));
 float disc=(1.-smoothstep(.040-aa,.040+aa,near))*(1.-band),bowl=exp(-near*near*900.);
 float edge=max(exp(-abs(y-.766)*800.),exp(-abs(y-.852)*800.));edge=max(edge,band*exp(-abs(x-.626)*800.));edge=max(edge,(1.-band)*exp(-abs(near-.040)*700.));
 vec3 red=vec3(.30,.004,.008)*day*(.62+.16*cut)+vec3(.20,.003,.006)*day*disc*(.5+.6*bowl);
 red+=vec3(1.,.014,.002)*(boraLights.y*(.06+.55*disc*bowl)+brake*(.14+2.1*disc*bowl));
 vec3 glassy=vec3(.40,.39,.38)*day*(.76+.24*cut)+vec3(1.,.95,.84)*boraLights.z*1.5*(1.-outside);
 glassy=mix(glassy,vec3(.42,.20,.07)*day,.55*outside*exp(-pow((x-.670)*34.,2.)-pow((y-.809)*34.,2.)));
 outgoingLight=outgoingLight*.55+mix(red,glassy,band)*(1.-.45*edge);
`;
// The dipped beam is the outer reflector, the main beam sits next to the grille.
const bulbs=`
 float day=clamp(irradiance.g*.5,.03,1.),beam=smoothstep(.12,.98,boraLights.y),x=abs(carPoint.x);
 vec2 low=vec2(x-.621,carPoint.y-.660),high=vec2(x-.524,carPoint.y-.666);
 outgoingLight+=vec3(.16,.17,.18)*day+vec3(1.,.9,.7)*beam*(.25+2.3*exp(-1100.*dot(low,low))+.5*exp(-1100.*dot(high,high)));`;

/** 205/55 R16 on the factory's seven-spoke alloy. */
function*passatWheel(wheel,side,mats){
 const low=detail.grid<1,R=.2135,n=low?30:60,{alloy,dark,disc,chrome}=mats;
 // Millimetres: across, radius, shade, place on the picture.
 const wall=wheelMesh(),tread=wheelMesh(),flank=[[90,212,150,0],[96,221,40,.12],[105,232,9,.25],[108,256,1,.52],[105,280,3,.78],[94,301,0,1]];
 const outer=low?[flank[0],flank[1],flank[3],flank[5]]:flank,turn=[0,side<0?pi:0,0];
 wall.sweep(n,outer,-1);wall.sweep(n,[...outer].reverse().map(([x,...t])=>[-x,...t]),1);
 const half=low?[[94,301],[88,310],[76,314],[0,316]]:[[94,301],[88,310],[76,314],[55,315],[51,309,180],[47,315],[4,316],[0,310,200]];
 tread.sweep(n,[...half,...half.slice(0,-1).reverse().map(([x,...t])=>[-x,...t])].map(([x,r,shade=0])=>[x,r,shade,(x+94)/188]),9);
 wheel.add(wall.geometry(),mats.rubber,null,turn);wheel.add(tread.geometry(),mats.tread,null,turn);
 // Drawn point by point: a coarse arc would cut across the windows on the light model.
 const face=new T.Shape(Array.from({length:n},(_,i)=>new T.Vector2((R-.010)*Math.cos(2*pi*i/n),(R-.010)*Math.sin(2*pi*i/n))));
 for(let i=0;i<7;i++){
  // Broad spokes: the windows between them start narrow at the hub and end round at the rim.
  const a=(i+.5)*2*pi/7,P=(r,t)=>new T.Vector2(r*Math.cos(a+t),r*Math.sin(a+t)),hole=new T.Path();
  hole.moveTo(...P(.079,-.12));hole.quadraticCurveTo(...P(.070,0),...P(.079,.12));
  hole.bezierCurveTo(...P(.11,.19),...P(.14,.215),...P(.168,.225));hole.quadraticCurveTo(...P(.190,.225),...P(.1925,.13));
  hole.quadraticCurveTo(...P(.196,0),...P(.1925,-.13));hole.quadraticCurveTo(...P(.190,-.225),...P(.168,-.225));
  hole.bezierCurveTo(...P(.14,-.215),...P(.11,-.19),...P(.079,-.12));face.holes.push(hole);
 }
 yield;
 const g=new T.ExtrudeGeometry(face,{depth:.018,bevelEnabled:true,bevelThickness:.006,bevelSize:.0045,bevelSegments:low?1:2,curveSegments:low?4:7}),p=g.getAttribute('position');
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),out=p.getZ(i)-.018+.088;
  p.setXYZ(i,side*out,y,side*-x);
 }
 yield;wheel.add(toCreasedNormals(g,.7),alloy);yield;
 const ring=(l,m)=>wheel.add(new T.LatheGeometry(l.map(([r,d])=>new T.Vector2(r,side*d)),n),m,null,[0,0,-pi/2]);
 ring([[R-.017,.088],[R-.022,.06],[R-.03,-.08]],mats.barrel);ring([[R-.004,.084],[R+.003,.098],[R-.003,.105],[R-.012,.100],[R-.018,.082]],alloy);
 wheel.add(new T.CylinderGeometry(.144,.144,.012,n),disc,[side*.03,0,0],[0,0,pi/2]);
 wheel.add(new T.CylinderGeometry(R-.018,R-.018,.004,n),dark,[side*.008,0,0],[0,0,pi/2]);
 for(let i=0;i<5;i++){
  const a=2*pi*i/5+.3,y=.056*Math.cos(a),z=.056*Math.sin(a);
  wheel.add(new T.CylinderGeometry(.0115,.0115,.004,low?7:12),dark,[side*.0875,y,z],[0,0,pi/2]);
  if(!low)wheel.add(new T.CylinderGeometry(.008,.008,.006,6),chrome,[side*.0875,y,z],[0,0,pi/2]);
 }
 wheel.add(new T.CylinderGeometry(.034,.037,.012,low?14:32),alloy,[side*.090,0,0],[0,0,-side*pi/2]);
 const cap=new T.CircleGeometry(.030,low?12:32),uv=cap.getAttribute('uv');for(let i=0;i<uv.count;i++)uv.setX(i,uv.getX(i)/2);
 wheel.add(cap,mats.emblem,[side*.0966,0,0],[0,side*pi/2,0]);
}

// The shapes of a wheel are worked out once for each side and level: they were more than half of the work of a Passat.
const made=new Map();
function*passatRim(side,mats){
 const names=Object.keys(mats),key=[side,detail.grid<1,...names.map(n=>!!mats[n].map)].join();
 if(!made.has(key)){
  const wheel=assembly(new T.Group());yield*passatWheel(wheel,side,mats);
  const {children}=yield*wheel.steps();
  for(const o of children)if(o.material===mats.alloy){yield*resurface(o.geometry);yield}
  made.set(key,children.map(o=>[names.find(n=>mats[n]===o.material),o.geometry]));
 }
 const rim=new T.Group();
 for(const [name,geometry] of made.get(key)){const mesh=new T.Mesh(geometry.clone(),mats[name]);mesh.castShadow=mesh.receiveShadow=!mats[name].isMeshBasicMaterial;rim.add(mesh)}
 return rim;
}

const PLATES=[[.462,-2.314,pi,0],[.802,2.252,0,-.19]];
const BADGES=[[.047,[0,.945,2.257],-.22]];
/** Everything cars.js needs to finish the car. `emblem` and `medal` are the VW badge, `tucked` hides what a steered tyre would push through the wing. */
export function*buildPassat({remote,phone,low,color,number,tucked,emblem,medal}){
 const group=new T.Group(),chassis=new T.Group(),outside=new T.Group(),cabin=new T.Group(),lod=low?1:0;
 group.name='VW Passat';group.add(chassis);chassis.add(outside,cabin);
 const lights={value:new T.Vector3(.25,0,0)},street=remote||phone?null:{townView:{value:null},useTownView:{value:false}};
 const mats=materials(color,street,lights,{id:'passat',cover,bulbs,seat:0x3b3e43});
 mats.fittings=mats.paint;
 yield;
 const model=yield*passatPanels({chassis,cabin,lod,mats});
 const spec={axles:AXLES,radius:RADIUS,arch:ARCH,track:TRACK,drive:'front',revs:8000,dial:260};
 const [rubber,tread]=['tyre','tread'].map(role=>{const m=tucked(noSnow(enamel(0x484b4e,role==='tyre'?8:6,0x111111)),spec,chassis);m.name=role;finish(m,'rubber');finishRubber(m,role,1);return m});
 const own={rubber,tread,emblem,dark:mats.dark,alloy:finish(noSnow(enamel(0x8f9395,55,0x9a9a9a)),'alloy'),barrel:noSnow(enamel(0x25282a,14,0x222222)),
  disc:finish(noSnow(enamel(0x1d1f21,16,0x1c1c1c)),'rotor'),chrome:noSnow(lacquer(0xcfd5da))};
 const caliper=noSnow(enamel(0x54585b,24,0x2a2a2a));
 const wheels=[];
 for(const side of [-1,1])for(const z of AXLES){
  const pivot=new T.Group(),rolling=yield*passatRim(side,own);group.add(pivot);pivot.add(rolling);pivot.position.set(side*TRACK,HUB,z);
  const brake=new T.Mesh(golfCaliper(side,z<0,low),caliper);brake.position.x=-side*.015;brake.name='Passat caliper';brake.receiveShadow=true;pivot.add(brake);
  for(const o of rolling.children)if(o.material.userData.follow)o.onBeforeRender=o.material.userData.follow;
  wheels.push({pivot,rolling,front:z<0});yield;
 }
 yield;
 const parts=assembly(outside),plates=plate(number);
 for(const [y,z,turn,tilt] of PLATES){
  parts.box(mats.black,[0,y,z],[.536,.122,.014],.005,[tilt,turn,0,'YXZ']);
  parts.add(new T.PlaneGeometry(.52,.112),plates,[0,y,z+Math.sign(z)*.008],[tilt,turn,0,'YXZ']);
 }
 for(const [r,at,tilt] of BADGES)parts.add(medal(r,low?16:36),emblem,at,[tilt,0,0]);
 // PASSAT on the left of the boot lid, 1.8T on the right, both from the emblem's picture.
 for(const [x,w,h,[u0,v0,u1,v1]] of [[-.400,.165,.037,[.52,.56,.98,.92]],[.420,.072,.034,[.60,.08,.90,.44]]]){
  const g=new T.PlaneGeometry(w,h),uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,u0+(u1-u0)*uv.getX(i),v0+(v1-v0)*uv.getY(i));
  parts.add(g,emblem,[x,.945,2.231],[-.22,Math.sign(x)*.14,0,'YXZ']);
 }
 // The third brake lamp stands behind the rear window.
 parts.box(mats.stop,[0,1.075,1.80],[.30,.018,.014],.004,[.45,0,0]);
 // The exhaust ends out of sight, low on the left.
 parts.add(new T.CylinderGeometry(.027,.027,.16,low?10:24,1,true),mats.steel,[-.46,.268,2.16],[pi/2,0,0]);
 // Dark liners over the wheels and a floor, so no daylight shows through the arches.
 for(const s of [-1,1])for(const z of AXLES){
  const arc=x=>Array.from({length:15},(_,i)=>{const a=-.15+(pi+.3)*i/14;return [s*x,RADIUS+.006+ARCH*Math.sin(a),z+ARCH*Math.cos(a)]});
  parts.strip(mats.floor,arc(.80),arc(.45));parts.box(mats.floor,[s*.45,.44,z],[.03,.48,.76]);
 }
 parts.box(mats.floor,[0,.205,0],[1.46,.05,1.92]);parts.box(mats.floor,[0,.31,-1.5],[.86,.2,1.0]);parts.box(mats.floor,[0,.40,1.50],[.86,.2,1.3]);
 // The radiator closes the grille and the lower intake.
 parts.box(mats.dark,[0,.50,-2.02],[.90,.50,.02]);
 yield*parts.steps();
 const dash=remote?null:yield*passatInterior(chassis,spec,{paint:mats.paint});
 yield;
 yield*contactShadow(group,[-2.2,2.32],.87,model);
 yield;return {group,chassis,cabin,dash,wheels,lights,spec,rearView:2.45,paint:mats.paint.color,street};
}
