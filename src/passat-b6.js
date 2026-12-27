// VW Passat B6 Variant 2.0 TDI, a tired one on steel wheels. Body, lamps and what shows of the cabin are adapted
// from VW Passat Variant (B6) 2005-2010 by Mercedesiarz_2025 (szymonpasterczyk), CC BY 4.0.
// The conversion is in tools/b6.mjs; wheels, badges, plates and the tailpipes are made here.
import * as T from 'three';
import {assembly,contactShadow,enamel,plate} from './car.js';
import {materials,lit} from './bora.js';
import {bmwTyres,finishRubber} from './bmw-tyres.js';
import {golfCaliper} from './golf-brakes.js';
import {finish} from './car-finish.js';
import {vwDash} from './dash-vw.js';
import {b6Panels} from './imported.js';

const pi=Math.PI,RADIUS=.316,TRACK=.770,AXLES=[-1.3545,1.3545];
const noSnow=m=>{m.defines={...m.defines,NO_SNOW:1};return m};

// One round lamp in the wing, amber ring about a red disc, and one in the tailgate, red ring about the reversing lamp.
const cover=`
 float x=abs(carPoint.x),y=carPoint.y,day=clamp(irradiance.g*.53,.034,1.),brake=smoothstep(.35,1.,boraLights.x);
 float outer=length(vec2(x-.660,y-.874)),inner=length(vec2(x-.490,y-.888)),aa=clamp(fwidth(y),.0005,.004);
 float cut=cos(x*760.)*cos(y*760.)*(1.-smoothstep(.001,.0035,fwidth(x)+fwidth(y)));
 float disc=1.-smoothstep(.049-aa,.049+aa,outer),amber=(1.-smoothstep(.070-aa,.070+aa,outer))*(1.-disc);
 float back=1.-smoothstep(.030-aa,.030+aa,inner),ring=(1.-smoothstep(.056-aa,.056+aa,inner))*(1.-back);
 float rim=exp(-abs(outer-.049)*700.)+exp(-abs(outer-.070)*700.)+exp(-abs(inner-.030)*700.)+exp(-abs(inner-.056)*700.);
 vec3 red=vec3(.27,.004,.007)*day*(.62+.14*cut);
 red+=vec3(.20,.004,.006)*day*(disc+ring)*(.8+.3*cut);
 red+=vec3(1.,.014,.002)*(boraLights.y*(.05+.55*disc*exp(-outer*outer*520.)+.34*ring)+brake*(.12+2.1*disc*exp(-outer*outer*420.)+.5*ring));
 red=mix(red,vec3(.36,.11,.05)*day*(.72+.2*cut),amber*.62);
 red=mix(red,vec3(.40,.385,.37)*day*(.8+.2*cut)+vec3(1.,.95,.84)*boraLights.z*1.5,back*.85);
 outgoingLight=outgoingLight*.55+red*(1.-.35*min(1.,rim));
`;
// The dipped beam is the outer reflector, the main beam sits next to the grille.
const bulbs=`
 float day=clamp(irradiance.g*.5,.03,1.),beam=smoothstep(.12,.98,boraLights.y),x=abs(carPoint.x);
 vec2 low=vec2(x-.685,carPoint.y-.677),high=vec2(x-.587,carPoint.y-.667);
 outgoingLight+=vec3(.16,.17,.18)*day+vec3(1.,.9,.7)*beam*(.25+2.3*exp(-1100.*dot(low,low))+.5*exp(-1100.*dot(high,high)));`;

/** Blotches from 0 to 1, always the same at the same place. */
const blot=(x,y,z)=>{
 const h=(a,b,c)=>{const s=Math.sin(a*127.1+b*311.7+c*74.7)*43758.5453;return s-Math.floor(s)},i=[x,y,z].map(Math.floor),f=[x,y,z].map((v,k)=>{const t=v-i[k];return t*t*(3-2*t)});
 let n=0;for(let k=0;k<8;k++){const o=[k&1,k>>1&1,k>>2&1];n+=h(i[0]+o[0],i[1]+o[1],i[2]+o[2])*o.reduce((p,b,j)=>p*(b?f[j]:1-f[j]),1)}
 return n;
};
/** Black paint flaking off the steel. `more` 0..1 is how far the rust has got, it starts at edges, bolts and holes. */
function*flaked(g,more){
 const p=g.attributes.position,c=new Float32Array(p.count*3),black=new T.Color(0x26282a),brown=new T.Color(0x3b2417),light=new T.Color(0x5f3b22),t=new T.Color();
 for(let i=0;i<p.count;i++){
  if(i%2500===2499)yield;
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i),n=.45*blot(x*31+5,y*31,z*31)+.3*blot(x*95,y*95+9,z*95)+.25*blot(x*240,y*240,z*240+4),e=T.MathUtils.smoothstep(n,.72-more*.50,.98-more*.50);
  t.copy(black).lerp(brown,e).lerp(light,e*T.MathUtils.smoothstep(blot(x*60,y*60,z*60+3),.55,.9)*.7);c.set([t.r,t.g,t.b],i*3);
 }
 g.setAttribute('color',new T.BufferAttribute(c,3));return g;
}
/**
 * Pressed steel wheel, 6.5J x 16, as under the hubcaps this car lost long ago. The outside looks along +x. The
 * disc is dished towards the hub, with a ring of oval holes on the shoulder. Radius and depth in metres.
 */
function steelWheel(low){
 const n=low?30:60,holes=10,out={steel:[],dark:[],bolt:[]};
 const lathe=(profile,seg=n)=>new T.LatheGeometry(profile.map(([r,d])=>new T.Vector2(r,-d)),seg).rotateZ(pi/2);
 const fine=(list,k)=>list.flatMap((a,i)=>i?Array.from({length:k},(_,j)=>a.map((v,q)=>list[i-1][q]+(v-list[i-1][q])*(j+1)/k)):[a]);
 const step=low?1:2;
 out.steel.push(lathe(fine([[.2005,-.085],[.196,-.05],[.186,-.02],[.186,.028],[.196,.055],[.2005,.070],[.2035,.082],[.2115,.087],[.2175,.089],[.2185,.093],[.2165,.0965],[.211,.0945]].reverse(),step)));
 const dish=[[.188,.026],[.178,.034],[.166,.045],[.152,.0515],[.136,.052],[.118,.047],[.100,.037],[.088,.030],[.074,.028],[.052,.0285],[.040,.032],[.0345,.038],[.033,.046],[.030,.047]];
 const face=new T.LatheGeometry(fine([...dish].reverse(),low?1:2).map(([r,d])=>new T.Vector2(r,d)),low?40:100),p=face.attributes.position,deep=(r)=>{for(let i=1;i<dish.length;i++)if(r>=dish[i][0]){const [a,b]=[dish[i-1],dish[i]];return b[1]+(a[1]-b[1])*(r-b[0])/(a[0]-b[0])}return .047};
 // Lathe turns about y: outward is +y here, +x after the turn below.
 face.rotateZ(-pi/2);
 // Embossed ribs between the holes stiffen the disc.
 for(let i=0;i<p.count;i++){
  const y=p.getY(i),z=p.getZ(i),r=Math.hypot(y,z),a=Math.atan2(z,y)*holes/(2*pi),near=Math.abs(a-Math.round(a))*2;
  p.setX(i,p.getX(i)+.0035*(1-T.MathUtils.smoothstep(near,.0,.9))*T.MathUtils.smoothstep(r,.095,.12)*(1-T.MathUtils.smoothstep(r,.160,.176)));
 }
 face.computeVertexNormals();out.steel.push(face);
 for(let i=0;i<holes;i++){
  const a=2*pi*(i+.5)/holes,r=.146,oval=g=>g.scale(1,.78,1.12).rotateY(pi/2).rotateZ(0);
  const put=(g,d)=>g.rotateX(a).translate(deep(r)+d,0,0).translate(0,r*Math.cos(a),r*Math.sin(a));
  out.dark.push(put(oval(new T.CircleGeometry(.0165,low?8:20)),.0022));
  if(!low)out.steel.push(put(oval(new T.TorusGeometry(.0175,.0024,5,14)),.0016));
 }
 for(let i=0;i<5;i++){
  const a=2*pi*i/5;out.bolt.push(new T.CylinderGeometry(.0085,.0095,.015,6).rotateZ(-pi/2).translate(.036,.056*Math.cos(a),.056*Math.sin(a)));
 }
 out.dark.push(new T.CircleGeometry(.0315,low?10:24).rotateY(pi/2).translate(.044,0,0));
 out.dark.push(new T.CircleGeometry(.187,low?20:40).rotateY(pi/2).translate(.0,0,0));
 if(!low){ // valve
  out.dark.push(new T.CylinderGeometry(.0032,.0045,.034,7).rotateZ(-pi/2-.35).translate(.068,.184,0));
 }
 return out;
}

/** Everything cars.js needs to finish the car. `emblem` and `medal` are the VW badge, `tucked` hides what a steered tyre would push through the wing. */
export function*buildB6({remote,phone,low,color,number,tucked,emblem,medal}){
 const group=new T.Group(),chassis=new T.Group(),outside=new T.Group(),cabin=new T.Group(),lod=low?1:0;
 group.name='VW Passat B6';group.add(chassis);chassis.add(outside,cabin);
 const lights={value:new T.Vector3(.25,0,0)},street=remote||phone?null:{townView:{value:null},useTownView:{value:false}};
 const mats=materials(color,street,lights,{id:'b6',cover,bulbs,seat:0x2d2e31});
 mats.fittings=mats.paint;
 yield;
 const model=yield*b6Panels({chassis,cabin,lod,mats});
 const spec={axles:AXLES,radius:RADIUS,arch:.365,track:TRACK,drive:'front',revs:6000,dial:260};
 // Tyres: 205/55 R16.
 const [wall,crown]=['tyre','tread'].map(role=>{const m=tucked(noSnow(enamel(0x484b4e,12,0x171717)),spec,chassis);m.name=role;finish(m,'rubber');finishRubber(m,role,lod);return m});
 const steel=noSnow(enamel(0xffffff,14,0x1c1916));steel.vertexColors=true;steel.userData.steel=0x38261b; // its colour while it turns
 const caliper=noSnow(enamel(0x4a2c1c,10,0x100c0a));
 yield;
 const made=steelWheel(low);yield;
 const {tyre,tread}=smallTyre(lod);yield;
 const wheels=[];
 for(const [k,side] of [-1,1].entries())for(const [j,z] of AXLES.entries()){
  const pivot=new T.Group(),wheel=assembly(pivot),turn=[0,side<0?pi:0,0];group.add(pivot);pivot.position.set(side*TRACK,RADIUS,z);
  wheel.add(tyre.clone(),wall,null,turn);wheel.add(tread.clone(),crown,null,turn);
  for(const g of made.steel){yield;wheel.add(yield*flaked(g.clone(),.62+.12*((k*2+j)%3)),steel,null,turn)}
  yield;
  for(const g of made.bolt)wheel.add(yield*flaked(g.clone(),1),steel,null,turn);
  for(const g of made.dark)wheel.add(g.clone(),mats.dark,null,turn);
  const rolling=yield*wheel.steps();
  const brake=new T.Mesh(golfCaliper(side,z<0,low),caliper);brake.position.x=-side*.015;brake.name='B6 caliper';brake.receiveShadow=true;pivot.add(brake);
  for(const o of rolling.children)if(o.material.userData.follow)o.onBeforeRender=o.material.userData.follow;
  wheels.push({pivot,rolling,front:z<0});yield;
 }
 yield;
 const parts=assembly(outside),plates=plate(number);
 for(const [y,z,turn,tilt] of PLATES){
  parts.box(mats.black,[0,y,z],[.536,.122,.014],.005,[tilt,turn,0,'YXZ']);
  parts.add(new T.PlaneGeometry(.52,.112),plates,[0,y,z+Math.sign(z)*.008],[tilt,turn,0,'YXZ']);
 }
 for(const [r,at,tilt] of BADGES)parts.add(medal(r,low?16:36),emblem,at,at[2]<0?[tilt,pi,0,'YXZ']:[tilt,0,0]);
 // TDI on the right of the tailgate, from the right half of the emblem's picture.
 const label=new T.PlaneGeometry(.105,.040),uv=label.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,.52+.46*uv.getX(i),.52+.46*uv.getY(i));
 parts.add(label,emblem,[.47,.782,2.338],[-.13,.21,0,'YXZ']);
 // Twin pipes turned down behind the bumper on the left.
 for(const x of [-.53,-.46]){
  parts.add(new T.CylinderGeometry(.026,.026,.20,low?10:22,1,true),mats.steel,[x,.232,2.26],[pi/2+.30,0,0]);
  parts.add(new T.CircleGeometry(.0255,low?10:22),mats.floor,[x,.206,2.345],[.30,0,0]);
 }
 // Dark liners over the wheels and a floor, so no daylight shows through the arches.
 for(const s of [-1,1])for(const z of AXLES){
  const arc=x=>Array.from({length:15},(_,i)=>{const a=-.15+(pi+.3)*i/14;return [s*x,RADIUS+.014+.365*Math.sin(a),z+.365*Math.cos(a)]});
  parts.strip(mats.floor,arc(.84),arc(.46));parts.box(mats.floor,[s*.46,.44,z],[.03,.48,.76]);
 }
 parts.box(mats.floor,[0,.20,0],[1.50,.05,1.92]);parts.box(mats.floor,[0,.31,-1.5],[.88,.2,1.0]);parts.box(mats.floor,[0,.32,1.55],[.88,.2,1.3]);
 // The radiator closes the grille and the lower intake.
 parts.box(mats.dark,[0,.56,-2.04],[.86,.40,.02]);
 yield*parts.steps();
 const dash=remote?null:yield*vwDash(chassis,spec,{kind:'b6',paint:mats.paint});
 yield;
 yield*contactShadow(group,[-2.25,2.41],.90,model);
 yield;return {group,chassis,cabin,dash,wheels,lights,spec,rearView:2.55,paint:mats.paint.color,street};
}
const PLATES=[[.455,-2.33,pi,-.05],[.672,2.342,0,-.21]];
const BADGES=[[.062,[0,.660,-2.283],-.35],[.052,[0,.897,2.366],-.20]];
/** The shared tyre is an 18 inch one: its bead moves in to the 16 inch rim, the tread comes down a little. */
function smallTyre(lod){
 const {tyre,tread}=bmwTyres(false,lod),out={tyre:tyre.clone(),tread:tread.clone()};
 let R=0,r=1;for(const g of [tyre,tread]){const p=g.attributes.position;for(let i=0;i<p.count;i++){const q=Math.hypot(p.getY(i),p.getZ(i));R=Math.max(R,q);r=Math.min(r,q)}}
 for(const g of Object.values(out)){
  const p=g.attributes.position;
  for(let i=0;i<p.count;i++){const y=p.getY(i),z=p.getZ(i),q=Math.hypot(y,z),k=(.206+(q-r)*(RADIUS-.206)/(R-r))/q;p.setXYZ(i,p.getX(i)*.93,y*k,z*k)}
  g.computeVertexNormals();
 }
 return out;
}
