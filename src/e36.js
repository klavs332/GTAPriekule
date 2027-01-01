// BMW 328i E36 saloon. Adapted from BMW E36 by Danik Semyvol (daniksemyvol), CC BY 4.0. The conversion is in tools/e36.mjs;
// lamps, tyres, brakes, badges, plates and the tailpipe are made here.
import {compactPanels,quarters,shorter,hatchEdge} from './e36-compact.js';
import {each} from './steps.js';
import * as T from 'three';
import {assembly,contactShadow,enamel,paintedLabel,plain,plate} from './car.js';
import {rubberMap} from './bmw-tyres.js';
import {bmwBrakes,finishBrake} from './bmw-brakes.js';
import {finish} from './car-finish.js';
import {lit as glow,tyre} from './bora.js';
import {carPanels} from './imported.js';
import {e36Interior} from './e36-cabin.js';

export const e36Color='#33295c'; // Techno Violet
const RADIUS=.316,TRACK=.712,AXLES=[-1.35,1.35],ARCH=.352,RIM=.93,pi=Math.PI;
const noSnow=m=>{m.defines={...m.defines,NO_SNOW:1};return m};
const lit=(m,name,lights,code)=>glow(m,name,lights,code,'e36');

/** GLSL: `q`, the point `far` metres behind the glass that the eye looks at through it. The triangle tells how the car stands to the eye. */
export const deep=far=>`
  vec3 A=dFdx(vViewPosition),B=dFdy(vViewPosition),N=cross(A,B),P=dFdx(carPoint),Q=dFdy(carPoint),M=cross(P,Q),V=normalize(vViewPosition);
  float AA=dot(A,A),BB=dot(B,B),AB=dot(A,B),NN=max(dot(N,N),1e-24),VA=dot(V,A),VB=dot(V,B);
  vec3 way=(P*(VA*BB-VB*AB)+Q*(VB*AA-VA*AB)-M*dot(V,N))/NN;
  vec3 q=carPoint+way*min(${far}/max(abs(way.z),.45),.09);`;

function materials(color,street,lights){
 const std=(c,shine,spec)=>noSnow(enamel(c,shine,spec));
 const m={
  paint:std(color,440,0x303030),black:std(0x141517,20,0x1e1e1e),grille:std(0x08090a,30,0x1c1c1c),seam:std(0x050506,4,0x030303),mask:std(0x0b0c0d,60,0x2a2a2a),
  chrome:std(0xc2c7cb,190,0x838383),mirror:std(0x46525a,70,0x808080),trim:std(0x1d1e20,8,0x101010),rim:std(0xb9bcbe,110,0x8a8a8a),
  floor:plain(0x070809),dark:std(0x0b0c0d,6,0x080808),rotor:std(0x44484c,60,0x474849),caliper:std(0x383c40,20,0x333333),
  housing:std(0x101114,40,0x222222),pipe:std(0xa4a7ab,150,0x8a8a8a)
 };
 m.paint.defines.GOLF_METALLIC=1;m.paint.userData.body='paint';
 finish(m.paint,'paint',street);finish(m.mirror,'mirror',street);finish(m.chrome,'alloy',street);finish(m.black,'plastic');finish(m.grille,'plastic');finish(m.mask,'black');
 finish(m.trim,'matte');finish(m.rim,'wheel');finish(m.housing,'hardware');finish(m.pipe,'alloy');
 finishBrake(finish(m.rotor,'rotor'),'rotor');finishBrake(finish(m.caliper,'caliper'),'caliper');
 const beam='float beam=smoothstep(.12,.98,boraLights.y);',brake='float brake=smoothstep(.35,1.,boraLights.x);',day='float day=clamp(irradiance.g*.53,.034,1.);';
 const lamp=(name,c,shine,spec,role,code)=>m[name]=lit(finish(std(c,shine,spec),role),'e36-'+name,lights,beam+brake+day+code);
 lamp('reflector',0xaab0b5,130,0x8a8a8a,'alloy',`
  // Only the bowls shine, the housing around them is dark.
  vec2 bowl=vec2(abs(carPoint.x),carPoint.y)-vec2(abs(carPoint.x)>.49?.565:.416,.603);
  if(carPoint.y>.5)outgoingLight*=mix(1.,.10,smoothstep(.0625,.0655,length(bowl)));
  outgoingLight+=vec3(1.,.86,.62)*beam*.30*step(carPoint.z,0.)*step(length(bowl),.063);`);
 // The low beam is the outer lens; both burn on full.
 lamp('lens',0xd6dce0,190,0xa8a8a8,'alloy',`
  float rib=.90+.10*cos(carPoint.x*900.)*(1.-smoothstep(.0015,.005,fwidth(carPoint.x)));
  outgoingLight=outgoingLight*rib+vec3(.13,.14,.15)*day+vec3(1.,.87,.64)*beam*(abs(carPoint.x)>.49?2.1:.9);`);
 lamp('bed',0x3c0709,80,0x444444,'tail','outgoingLight+=vec3(1.,.02,.006)*(.12*beam+.45*brake);');
 // Ribbed amber glass with the bulb and the bright bowl deep behind it.
 lamp('amber',0x7a3206,150,0x6a6a6a,'tail',deep('.045')+`
  float ribs=.5+.5*cos(carPoint.x*620.)*(1.-smoothstep(.0014,.005,fwidth(carPoint.x)));
  vec2 c=vec2((abs(q.x)-.695)*15.,(q.y-.604)*17.);float r=dot(c,c),bowl=exp(-r*.75),bulb=exp(-r*9.);
  float rim=smoothstep(.0,.006,carPoint.y-.541)*smoothstep(.0,.006,.664-carPoint.y);
  vec3 lens=mix(vec3(.17,.045,.002),vec3(.60,.235,.022),bowl)*(.72+.42*ribs)+vec3(.55,.34,.12)*bulb;
  outgoingLight=outgoingLight*.35+lens*day*mix(.35,1.,rim)+vec3(1.,.42,.03)*beam*(.05+.20*bowl);`);
 const pane=(role,c,shine,opacity)=>{
  const p=noSnow(new T.MeshPhongMaterial({color:c,shininess:shine,side:T.DoubleSide,opacity,transparent:true,depthWrite:false}));
  p.forceSinglePass=true;p.name=role;return m[role]=finish(p,role,role==='glass'?street:null);
 };
 pane('glass',0x0a0f14,305,.74);pane('clear',0x9aa1a8,260,.14);
 // Red below, amber and clear above, one moulding. Behind the ribbed glass lie two chambers with a bowl and a bulb each: the
 // outer one is the tail and the brake lamp, the inner one only glows along. `q` is where the eye meets their back wall.
 const ribs=deep('.050')+`
  float px=abs(carPoint.x),py=carPoint.y,qx=abs(q.x);
  float ribs=cos(py*820.)*cos(px*420.)*(1.-smoothstep(.0014,.0045,fwidth(py)));
  vec2 a=vec2((qx-.655)*11.,(q.y-.725)*22.),b=vec2((qx-.505)*13.,(q.y-.725)*22.);float bulb=exp(-dot(a,a)),inner=exp(-dot(b,b));
  // Dark moulding between the fields and along the edge of the lamp.
  float aa=max(fwidth(py)+fwidth(px),.0008),join=1.-smoothstep(.0012,.0012+aa,abs(py-.7835));
  if(py>.7835)join=max(join,1.-smoothstep(.0012,.0012+aa,abs(px-(.568+(py-.7835)*.235))));
  float rim=smoothstep(.0,.007,py-.667)*smoothstep(.0,.007,.8505-py)*smoothstep(.0,.007,px-(.431+max(py-.669,0.)*.19));
  float edge=mix(.28,1.,rim)*(1.-.80*join),wall=exp(-abs(qx-.580)*190.);`;
 lamp('tail',0x3d0a0d,150,0x6a6a6a,'tail',ribs+`
  float depth=(.30+.75*bulb+.52*inner)*(1.-.55*wall);
  vec3 red=(vec3(.42,.004,.008)*depth*(1.+.22*ribs)+vec3(.30,.05,.04)*(pow(bulb,9.)+.6*pow(inner,9.)))*day;
  red+=vec3(1.,.014,.002)*(beam*.22*(.4+bulb)+brake*(.34+1.8*bulb));
  outgoingLight=outgoingLight*.5+red*edge;`);
 lamp('turn',0x7a3206,150,0x6a6a6a,'tail',ribs+`
  vec2 c=vec2((qx-.655)*12.,(q.y-.817)*30.);float bowl=exp(-dot(c,c)),hot=pow(bowl,9.);
  outgoingLight=outgoingLight*.45+(vec3(.54,.175,.010)*(.30+.85*bowl)*(1.+.20*ribs)+vec3(.45,.26,.08)*hot)*day*edge;`);
 lamp('reverse',0xa9acae,150,0x6a6a6a,'tail',ribs+`
  float line=cos(py*900.)*(1.-smoothstep(.0014,.0045,fwidth(py)));
  vec2 c=vec2((qx-.525)*17.,(q.y-.817)*30.);float bowl=exp(-dot(c,c));
  outgoingLight=(outgoingLight*(.34+.75*bowl)*(.86+.18*line)+vec3(.20)*pow(bowl,9.)*day)*edge;
  outgoingLight+=vec3(1.,.95,.84)*boraLights.z*(.7+1.3*bowl)*edge;`);
 return m;
}
/** "328i" for the boot lid in chrome letters. */
const lettering=label=>{
 const m=paintedLabel(256,80,g=>{
  g.clearRect(0,0,256,80);g.font='bold 82px Arial';g.textAlign='center';g.textBaseline='middle';
  g.fillStyle='#42494f';g.fillText(label,130,44,250);g.fillStyle='#dfe5e8';g.fillText(label,127,41,250);
 });
 m.transparent=true;return m;
};

/** Everything cars.js needs to finish the car. `badge` is the maker's emblem, `medal` its round plate. */
export function*buildE36({remote,phone,low,color,number,tucked,emblem,medal,compact=false}){
 const group=new T.Group(),chassis=new T.Group(),outside=new T.Group(),cabin=new T.Group();
 group.name=compact?'BMW 318ti Compact':'BMW 328i';group.add(chassis);chassis.add(outside,cabin);
 const lights={value:new T.Vector3(.25,0,0)};
 const street=remote||phone?null:{townView:{value:null},useTownView:{value:false}};
 const mats=materials(color,street,lights),lod=low?1:0;
 yield;
 const {model,part}=yield*carPanels('e36',{chassis,cabin,lod,mats});
 if(compact)yield*compactPanels(chassis,cabin);
 const cut=compact?shorter:0;
 const spec={axles:AXLES,radius:RADIUS,arch:ARCH,track:TRACK,drive:'rear',revs:7000,redline:6500,dial:compact?240:260};
 const rubber=['rubber','tread'].map(k=>{
  const m=tucked(noSnow(enamel(0x434446,k==='tread'?6:8,k==='tread'?0x080808:0x111111)),spec,chassis);
  m.map=rubberMap(k==='tread'?'tread':'tyre');return finish(m,'rubber');
 });
 // 225/45 R17 around the model's own rims.
 const shoe=tyre(low,r=>226+(r-217)*(RADIUS*1000-226)/(305-217),1.10);
 const wheels=yield*each([-1,1].flatMap(side=>AXLES.map(z=>[side,z])),([side,z])=>{
  const rear=z>0,pivot=new T.Group(),wheel=assembly(pivot),turn=[0,side<0?pi:0,0],[wall,crown]=shoe;group.add(pivot);pivot.position.set(side*TRACK,RADIUS,z);
  wheel.add(wall.clone(),rubber[0],null,turn);wheel.add(crown.clone(),rubber[1],null,turn);
  if(!low)wheel.add(medal(.031,24),emblem,[side*CAP,0,0],[0,side*pi/2,0]);
  const rolling=wheel.finish();
  const put=(name,g,mat,to)=>{const o=new T.Mesh(g,mat);o.name='E36 '+name;o.receiveShadow=true;o.rotation.y=side<0?pi:0;to.add(o);return o};
  put('rim',part('wheel','rim'),mats.rim,rolling).scale.set(1,RIM,RIM);
  const {rotor,caliper}=bmwBrakes(rear,lod),disc=put('disc',rotor,mats.rotor,rolling),grip=put('caliper',caliper,mats.caliper,pivot);
  for(const o of [disc,grip]){o.scale.set(1,.90,.90);o.position.x=side*-.010}
  if(side<0)grip.rotation.x=pi;
  pivot.traverse(o=>{if(o.material?.userData.follow)o.onBeforeRender=o.material.userData.follow});
  return {pivot,rolling,front:!rear};
 });
 yield;
 const parts=assembly(outside),plates=plate(number),n=low?14:30;
 for(const [y,end,turn,tilt] of PLATES){
  const z=end>0?end-cut:end;
  parts.box(mats.black,[0,y,z],[.536,.122,.014],.005,[tilt,turn,0,'YXZ']);
  parts.add(new T.PlaneGeometry(.52,.112),plates,[0,y,z+Math.sign(z)*.008],[tilt,turn,0,'YXZ']);
 }
 parts.add(medal(.041,low?16:36),emblem,BADGES[0],[-1.16,pi,0,'YXZ']);parts.add(medal(.041,low?16:36),emblem,[0,.90,BADGES[1][2]-cut],[.19,0,0]);
 parts.add(new T.PlaneGeometry(.145,.045),lettering(compact?'318ti':'328i'),[.44,.892,BADGES[2][2]-cut],[.06,.07,0,'YXZ']);
 // Lenses of the four round lamps, each a shallow dome in its bowl, inside a dark housing.
 for(const s of [-1,1]){
  for(const [x,z] of [[.416,-1.905],[.565,-1.875]]){
   const dome=new T.SphereGeometry(.090,n,low?4:8,0,2*pi,0,.70).rotateX(-pi/2).translate(0,0,.0689);
   parts.add(dome,mats.lens,[s*x,.603,z]);parts.add(new T.TorusGeometry(.0595,.0030,6,n),mats.chrome,[s*x,.603,z+.001]);
  }
 }
 // One flat oval tailpipe on the left, as on every 328i.
 // They come out of the black foot of the bumper, on hangers under the floor.
 for(const x of compact?[-.40]:[-.40,-.335]){
  parts.add(new T.CylinderGeometry(.027,.027,.62,n,1,true),mats.pipe,[x,PIPE,1.98-cut],[pi/2,0,0]);
  parts.add(new T.CylinderGeometry(.0245,.0245,.07,n,1,true).scale(-1,1,1),mats.floor,[x,PIPE,2.256-cut],[pi/2,0,0]);
  parts.add(new T.CircleGeometry(.0250,n),mats.floor,[x,PIPE,2.222-cut]);parts.add(new T.TorusGeometry(.0258,.0024,6,n),mats.pipe,[x,PIPE,2.29-cut]);
 }
 // Dark liners over the wheels and a floor, so no daylight shows through the arches.
 for(const s of [-1,1])for(const z of AXLES){
  const arc=x=>Array.from({length:15},(_,i)=>{const a=-.15+(pi+.3)*i/14;return [s*x,RADIUS+.012+ARCH*Math.sin(a),z+ARCH*Math.cos(a)]});
  parts.strip(mats.floor,arc(.76),arc(.44));parts.box(mats.floor,[s*.44,.42,z],[.03,.46,.74]);
 }
 for(const s of [-1,1]){
  parts.box(mats.amber,[s*.8435,.60,-.82],[.010,.020,.046],.004);
  parts.box(mats.floor,[s*.68,.28,0],[.10,.09,1.9]);
 }
 parts.box(mats.floor,[0,.20,0],[1.42,.05,1.95]);parts.box(mats.floor,[0,.30,-1.42],[.84,.2,.9]);parts.box(mats.floor,[0,.32,1.50-cut/2],[.84,.2,1.2-cut]);
 if(compact){
  quarters(parts,mats.paint);
  // Rear wiper follows the lower edge of the glass.
  const wiper=(x,y,z)=>[x,...hatchEdge(y,z,x)];
  parts.box(mats.black,wiper(0,1.042,1.892),[.058,.040,.035],.009);
  parts.box(mats.black,wiper(.121,1.060,1.858),[.263,.016,.018],.005,[0,.21,.095]);
  parts.box(mats.black,wiper(.255,1.075,1.828),[.431,.022,.018],.006,[0,.18,.048]);
 }
 yield*parts.steps();
 const dash=remote?null:yield*e36Interior(chassis,spec,{paint:mats.paint});
 yield;
 yield*contactShadow(group,[-2.10,2.34-cut],.85,model);
 yield;return {group,chassis,cabin,dash,wheels,lights,spec,rearView:2.40-cut,paint:mats.paint.color,street};
}
const PIPE=.288,CAP=.092,PLATES=[[.425,-2.105,pi,0],[.70,2.262,0,-.10]],BADGES=[[0,.738,-1.9235],[0,.90,2.261],[.44,.892,2.241]];
