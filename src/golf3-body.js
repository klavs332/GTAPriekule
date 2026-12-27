// The body both VW Golf Mk3 share, five doors. Body, lamps and what shows of the cabin are adapted from
// Volkswagen Golf 3 by DR1KING100K, CC BY 4.0. The conversion is in tools/golf3.mjs; front seats, plates and
// wheels are made here and in golf3.js and golf3-turquoise.js. Factory size 4.020 x 1.695 x 1.425, wheelbase 2.475 m.
import {each} from './steps.js';
import * as T from 'three';
import {assembly,contactShadow,enamel,plate} from './car.js';
import {detail} from './bodywork.js';
import {lit,materials} from './bora.js';
import {golf3Dash} from './dash-simple.js';
import {rubberMap} from './bmw-tyres.js';
import {finish} from './car-finish.js';
import {golf3Panels} from './imported.js';

const pi=Math.PI,RADIUS=.289,TRACK=.732,AXLES=[-1.2375,1.2375],ARCH=.338,HUB=.300;
const noSnow=m=>{m.defines={...m.defines,NO_SNOW:1};return m};

// Amber on top, the ribbed reversing band below it, ruby at the foot with the brake lamp towards the plate.
const cover=`
 float x=abs(carPoint.x),y=carPoint.y,day=clamp(irradiance.g*.53,.034,1.),brake=smoothstep(.35,1.,boraLights.x);
 float aa=clamp(fwidth(y),.0004,.004),amber=smoothstep(.893-aa,.893+aa,y),pale=smoothstep(.836-aa,.836+aa,y)*(1.-amber);
 float rib=cos(y*6.2832/.0072)*(1.-smoothstep(.0012,.0036,fwidth(y))),grid=cos(x*820.)*(1.-smoothstep(.001,.0035,fwidth(x)));
 float line=max(exp(-abs(y-.836)*900.),exp(-abs(y-.893)*900.));line=max(line,.7*(1.-amber)*(1.-pale)*exp(-abs(x-.634)*900.));
 vec2 stop=vec2((x-.585)*17.,(y-.790)*22.),low=vec2((x-.690)*17.,(y-.790)*22.);
 vec3 red=vec3(.42,.004,.008)*day*(.66+.16*rib+.06*grid);
 red+=vec3(1.,.014,.004)*(boraLights.y*(.07+.60*exp(-dot(low,low)))+brake*(.30+2.4*exp(-dot(stop,stop))));
 vec3 band=mix(vec3(.26,.022,.026),vec3(.34,.15,.145),.5+.5*rib)*day+vec3(1.,.93,.82)*boraLights.z*1.4*exp(-pow((x-.64)*13.,2.));
 vec3 top=vec3(.62,.19,.012)*day*(.72+.14*rib+.08*grid);
 outgoingLight=outgoingLight*.5+mix(mix(red,band,pale),top,amber)*(1.-.5*line);
`;
// The dipped beam is the outer reflector, the main beam sits next to the grille.
const bulbs=`
 float day=clamp(irradiance.g*.5,.03,1.),beam=smoothstep(.12,.98,boraLights.y),x=abs(carPoint.x);
 vec2 low=vec2(x-.545,carPoint.y-.636),high=vec2(x-.392,carPoint.y-.634);
 outgoingLight+=vec3(.16,.17,.18)*day+vec3(1.,.9,.7)*beam*(.22+2.3*exp(-1000.*dot(low,low))+.6*exp(-1000.*dot(high,high)));`;
// Wide arches of grey plastic over the wings, with a rounded edge that catches the light.
const arches=`
 float r=min(length(vec2(carPoint.z-1.2375,carPoint.y-HUB)),length(vec2(carPoint.z+1.2375,carPoint.y-HUB))),aa=clamp(fwidth(r),.0004,.006);
 float arch=(1.-smoothstep(.382-aa,.382+aa,r))*step(.70,abs(carPoint.x)),seam=exp(-abs(r-.382)*700.)*step(.70,abs(carPoint.x));
 float shade=.55+.5*smoothstep(.338,.352,r)*(1.-smoothstep(.366,.382,r));
 vec3 plastic=vec3(.080,.083,.087)*(irradiance*.9*shade+.10)+reflectedLight.directSpecular*.05;
 outgoingLight=mix(outgoingLight,plastic,arch)*(1.-.5*seam);
`.replace(/HUB/g,HUB.toFixed(3));

/** `tucked` hides the part of a steered tyre that would cut the wing, `emblem` is the badge picture: roundel on its
 * left half, the names on the right. `wheel` adds what is inside the tyre, `sporty` is the car with the grey arches. */
export function*golf3Body({remote,phone,color,number,tucked,emblem,kind,name,tyre,wheel:hub,sporty=false,spoiler}){
 const low=detail.grid<1,lod=low?1:0,sides=n=>low?Math.max(6,Math.round(n*.3)):n;
 const group=new T.Group(),chassis=new T.Group(),outside=new T.Group(),cabin=new T.Group();
 group.name=name;group.add(chassis);chassis.add(outside,cabin);
 const lights={value:new T.Vector3(.25,0,0)},street=remote||phone||low?null:{townView:{value:null},useTownView:{value:false}};
 const mats=materials(color,street,lights,{id:'golf3',cover,bulbs,seat:sporty?0x26282d:0x31353a});
 if(sporty)lit(mats.paint,'paint',lights,arches,'golf3t');
 mats.emblem=emblem;mats.black.specular.set(0x121212);mats.black.shininess=14;
 mats.fittings=sporty?mats.paint:mats.black;
 mats.sunroof=sporty?finish(noSnow(enamel(0x0c1013,260,0x3a3a3a)),'plastic'):mats.paint;
 yield;
 const model=yield*golf3Panels({chassis,cabin,lod,mats});
 const spec={axles:AXLES,radius:RADIUS,arch:ARCH,track:TRACK,drive:'front',revs:6000,dial:220};
 const rubber=['rubber','tread'].map(k=>{
  const m=tucked(noSnow(enamel(0x434446,k==='tread'?6:8,k==='tread'?0x080808:0x111111)),spec,chassis);
  m.map=rubberMap(k==='tread'?'tread':'tyre');return finish(m,'rubber');
 });
 const [wall,crown]=tyre;
 const wheels=yield*each([-1,1].flatMap(side=>AXLES.map(z=>[side,z])),([side,z])=>{
  const pivot=new T.Group(),wheel=assembly(pivot),turn=[0,side<0?pi:0,0];group.add(pivot);pivot.position.set(side*TRACK,RADIUS,z);
  wheel.add(wall.clone(),rubber[0],null,turn);wheel.add(crown.clone(),rubber[1],null,turn);
  hub(wheel,side,z<0,mats,pivot);
  const rolling=wheel.finish();
  for(const o of rolling.children)if(o.material.userData.follow)o.onBeforeRender=o.material.userData.follow;
  return {pivot,rolling,front:z<0};
 });
 yield;
 const parts=assembly(outside),plates=plate(number);
 for(const [y,z,turn,tilt] of [[.412,-2.062,pi,0],[.748,1.893,0,-.06]]){
  parts.box(mats.black,[0,y,z],[.536,.122,.012],.005,[tilt,turn,0,'YXZ']);
  parts.add(new T.PlaneGeometry(.52,.112),plates,[0,y,z+Math.sign(z)*.007],[tilt,turn,0,'YXZ']);
 }
 // TDI on the right of the tailgate, across from the name on the left.
 const word=new T.PlaneGeometry(.115,.041),uv=word.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,.52+.46*uv.getX(i),.02+.46*uv.getY(i));
 if(!sporty)parts.add(word,emblem,[.600,.682,1.8465],[-.03,.155,0,'YXZ']);
 parts.add(new T.CylinderGeometry(.021,.021,.16,sides(24),1,true),mats.steel,[-.42,.232,1.80],[pi/2,0,0]);
 parts.add(new T.CircleGeometry(.0195,sides(24)),mats.floor,[-.42,.232,1.85]);
 yield;
 // The plain black apron under the front bumper, along its lower edge.
 const nose=new T.CatmullRomCurve3([[-.790,-1.585],[-.740,-1.772],[-.690,-1.848],[-.575,-1.914],[-.437,-1.951],[-.256,-1.977],[0,-1.990],[.256,-1.977],[.437,-1.951],[.575,-1.914],[.690,-1.848],[.740,-1.772],[.790,-1.585]].map(([x,z])=>new T.Vector3(x,0,z))).getPoints(low?20:60);
 const lip=[[.276,-.012],[.270,.004],[.225,.007],[.205,.002],[.200,-.012],[.206,-.10]].map(([y,d])=>nose.map((p,i)=>{
  const a=nose[Math.max(0,i-1)],b=nose[Math.min(nose.length-1,i+1)],l=Math.hypot(b.x-a.x,b.z-a.z);
  return [p.x+(b.z-a.z)/l*d,y,p.z-(b.x-a.x)/l*d]}));
 const apron=new T.BufferGeometry(),n=nose.length,index=[];
 for(let i=1;i<lip.length;i++)for(let j=1;j<n;j++){const a=(i-1)*n+j-1,c=a+n;index.push(a,a+1,c,a+1,c+1,c)}
 apron.setAttribute('position',new T.Float32BufferAttribute(lip.flat(2),3));apron.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(lip.length*n*2),2));
 apron.setIndex(index);apron.computeVertexNormals();parts.add(apron,mats.black);
 // Dark liners over the wheels and a floor, so no daylight shows through the arches.
 for(const s of [-1,1])for(const z of AXLES){
  const arc=x=>Array.from({length:15},(_,i)=>{const a=-.15+(pi+.3)*i/14;return [s*x,HUB+(ARCH+.006)*Math.sin(a),z+(ARCH+.006)*Math.cos(a)]});
  parts.strip(mats.floor,arc(.79),arc(.45));parts.box(mats.floor,[s*.45,.44,z],[.03,.46,.74]);
 }
 parts.box(mats.floor,[0,.225,0],[1.42,.05,1.76]);parts.box(mats.floor,[0,.32,-1.34],[.82,.2,.95]);parts.box(mats.floor,[0,.34,1.30],[.82,.2,1.0]);
 // The radiator closes the grille and the lower intake.
 parts.box(mats.dark,[0,.64,-1.845],[.66,.16,.02]);parts.box(mats.dark,[0,.33,-1.86],[1.30,.18,.02]);
 yield*parts.steps();
 // Front seats and wheel seen through the glass. The rest of the cabin came with the body.
 const inside=assembly(cabin);
 for(const x of [-.36,.36]){
  inside.box(mats.seat,[x,.58,.05],[.48,.17,.5],.06);inside.box(mats.seat,[x,.83,.33],[.41,.56,.12],.05,[.2,0,0]);
  for(const s of [-1,1])inside.box(mats.trim,[x+s*.205,.82,.305],[.07,.48,.16],.03,[.2,0,0]);
  inside.box(mats.trim,[x,1.175,.405],[.25,.15,.085],.036,[.12,0,0]);
 }
 inside.add(new T.TorusGeometry(.185,.014,10,sides(40)),mats.trim,[-.355,.905,-.24],[-.35,0,0]);
 inside.box(mats.trim,[-.355,.900,-.245],[.2,.07,.03],.012,[-.35,0,0]);
 inside.box(mats.trim,[0,1.245,-.25],[.22,.06,.02],.008);
 if(spoiler)inside.add(spoiler,mats.black);
 yield*inside.steps();
 const dash=remote?null:yield*golf3Dash(chassis,spec,{paint:mats.paint,kind});
 yield;
 yield*contactShadow(group,[-2.05,1.97],.85,model);
 yield;return {group,chassis,cabin,dash,wheels,lights,spec,rearView:2.08,paint:mats.paint.color,street};
}
