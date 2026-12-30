// BMW 330d E46 touring from after the 2001 facelift. Adapted from BMW 3 Series touring (E46) 2001 by Luquita (speedmodel),
// CC BY 4.0. The conversion is in tools/e46t.mjs; the light in the lamps, tyres, brakes, badges and plates are made here.
import {each} from './steps.js';
import * as T from 'three';
import {assembly,contactShadow,enamel,paintedLabel,plain,plate} from './car.js';
import {rubberMap} from './bmw-tyres.js';
import {bmwBrakes,finishBrake} from './bmw-brakes.js';
import {finish} from './car-finish.js';
import {lit as glow,tyre} from './bora.js';
import {deep} from './e36.js';
import {carPanels} from './imported.js';
import {e46Interior} from './bmw-interior.js';

const RADIUS=.316,TRACK=.7333,AXLES=[-1.3625,1.3625],ARCH=.352,LIP=228,pi=Math.PI;
const noSnow=m=>{m.defines={...m.defines,NO_SNOW:1};return m};

function materials(color,street,lights){
 const std=(c,shine,spec)=>noSnow(enamel(c,shine,spec));
 const m={
  paint:std(color,460,0x303030),black:std(0x141517,26,0x202020),grille:std(0x0a0b0c,30,0x1c1c1c),
  chrome:std(0xc2c7cb,190,0x838383),mirror:std(0x46525a,70,0x808080),trim:std(0x1c1d1f,8,0x121212),rim:std(0xb4b8bb,110,0x8a8a8a),bolts:std(0x585c60,60,0x555555),
  floor:plain(0x070809),rotor:std(0x44484c,60,0x474849),caliper:std(0x383c40,20,0x333333),housing:std(0x121316,40,0x262626),pipe:std(0x8d9195,130,0x7a7a7a)
 };
 m.paint.userData.body=m.paint.name='paint'; // the yard at Baznīcas iela 16 finds the paint by its name
 for(const [role,as,local] of [['paint','paint',1],['mirror','mirror',1],['chrome','alloy',1],['black','plastic'],['grille','plastic'],['trim','matte'],['rim','wheel'],['bolts','hardware'],['housing','hardware'],['pipe','alloy']])finish(m[role],as,local?street:null);
 finishBrake(finish(m.rotor,'rotor'),'rotor');finishBrake(finish(m.caliper,'caliper'),'caliper');
 const start='float beam=smoothstep(.12,.98,boraLights.y),brake=smoothstep(.35,1.,boraLights.x),day=clamp(irradiance.g*.53,.034,1.);';
 const lamp=(role,name,c,shine,spec,as,code)=>m[role]=glow(finish(std(c,shine,spec),as),name,lights,start+code,'e46t');
 // The outer bowl is the dipped beam, both burn on full.
 lamp('reflector','reflector',0xb4babf,150,0x8a8a8a,'alloy',`
  float x=abs(carPoint.x);bool outer=x>.508;
  vec2 p=(vec2(x,carPoint.y)-vec2(outer?.590:.427,.648))/.072;float d=dot(p,p);
  if(x<.68){
   float ribs=1.+.10*cos(atan(p.y,p.x)*28.)*smoothstep(.10,.5,d)*(1.-smoothstep(.002,.006,fwidth(x)));
   outgoingLight=outgoingLight*ribs+vec3(.05,.053,.058)*day;
   outgoingLight+=vec3(1.,.90,.70)*beam*(outer?1.:.45)*(.32+2.4*exp(-d*3.2));
  }`);
 lamp('bulb','lens',0xe2e6e8,190,0xa8a8a8,'alloy','outgoingLight+=vec3(1.,.92,.74)*beam*2.4;');
 lamp('fog','fog',0xb4babf,150,0x8a8a8a,'alloy','outgoingLight+=vec3(.06,.063,.067)*day;');
 // Ribbed amber glass with the bulb and the bright bowl deep behind it.
 lamp('amber','amber',0x7a3206,150,0x6a6a6a,'tail',deep('.045')+`
  float ribs=.5+.5*cos(carPoint.x*620.)*(1.-smoothstep(.0014,.005,fwidth(carPoint.x)));
  vec2 c=vec2((abs(q.x)-.715)*15.,(q.y-.645)*17.);float r=dot(c,c),bowl=exp(-r*.75),bulb=exp(-r*9.);
  outgoingLight=outgoingLight*.35+(mix(vec3(.17,.045,.002),vec3(.60,.235,.022),bowl)*(.72+.42*ribs)+vec3(.55,.34,.12)*bulb)*day+vec3(1.,.42,.03)*beam*(.05+.20*bowl);`);
 const pane=(role,c,shine,opacity)=>{
  const p=noSnow(new T.MeshPhongMaterial({color:c,shininess:shine,side:T.DoubleSide,opacity,transparent:true,depthWrite:false}));
  p.forceSinglePass=true;p.name=role;return m[role]=finish(p,role,role==='glass'?street:null);
 };
 // The heater wires of the shared glass start further back here: behind the side windows lies another one before the tailgate.
 const glass=pane('glass',0x0a0f14,305,.74),before=glass.onBeforeCompile,key=glass.customProgramCacheKey();
 glass.customProgramCacheKey=()=>key+'-e46t';
 glass.onBeforeCompile=(sh,r)=>{before.call(glass,sh,r);sh.fragmentShader=sh.fragmentShader.replace('if(carPoint.z>1.31)','if(carPoint.z>1.80&&abs(carPoint.x)<.63)')};
 pane('clear',0x9aa1a8,260,.14);
 // Behind the ribbed red glass lie three bowls with a bulb each: two on the wing, one on the tailgate that only glows along.
 const ribs=deep('.050')+`
  float px=abs(carPoint.x),py=carPoint.y,qx=abs(q.x);
  float ribs=cos(py*820.)*cos(px*420.)*(1.-smoothstep(.0014,.0045,fwidth(py)));`;
 lamp('ruby','tail',0x3d0a0d,150,0x6a6a6a,'tail',ribs+`
  vec2 a=vec2((qx-.708)*17.,(q.y-.762)*19.),b=vec2((qx-.645)*17.,(q.y-.762)*19.),c=vec2((qx-.520)*14.,(q.y-.752)*21.);
  float bulb=exp(-dot(a,a)),next=exp(-dot(b,b)),inner=exp(-dot(c,c)),wing=smoothstep(.585,.600,px),wall=exp(-abs(qx-.677)*190.)*wing;
  float depth=(.30+.70*bulb+.62*next+.45*inner)*(1.-.45*wall);
  vec3 red=(vec3(.42,.004,.008)*depth*(1.+.22*ribs)+vec3(.30,.05,.04)*(pow(bulb,9.)+pow(next,9.)+.6*pow(inner,9.)))*day;
  red+=vec3(1.,.014,.002)*(beam*.22*(.4+bulb+.6*inner)+brake*wing*(.34+1.7*next+.9*bulb));
  outgoingLight=outgoingLight*.5+red;`);
 lamp('turn','turn',0xa9acae,150,0x6a6a6a,'tail',ribs+`
  float line=cos(py*900.)*(1.-smoothstep(.0014,.0045,fwidth(py)));
  vec2 c=vec2((qx-.665)*13.,(q.y-.858)*20.);float bowl=exp(-dot(c,c));
  outgoingLight=outgoingLight*(.30+.65*bowl)*(.86+.18*line)+vec3(.30,.17,.07)*pow(bowl,12.)*day;`);
 lamp('reverse','reverse',0xa9acae,150,0x6a6a6a,'tail',ribs+`
  vec2 c=vec2((qx-.52)*13.,(q.y-.80)*28.);float bowl=exp(-dot(c,c));
  outgoingLight=outgoingLight*(.34+.6*bowl)*(.9+.14*ribs)+vec3(1.,.95,.84)*boraLights.z*(.7+1.3*bowl);`);
 lamp('stop','stop',0x4a0a0c,60,0x444444,'tail','outgoingLight+=vec3(1.4,.03,.006)*brake*(1.+.22*cos(carPoint.x*620.)*(1.-smoothstep(.002,.009,fwidth(carPoint.x))));');
 return m;
}
/** "330d" for the tailgate in chrome letters. */
const lettering=()=>{
 const m=paintedLabel(256,80,g=>{
  g.clearRect(0,0,256,80);g.font='bold 78px Arial';g.textAlign='center';g.textBaseline='middle';
  g.fillStyle='#42494f';g.fillText('330d',130,43,250);g.fillStyle='#dfe5e8';g.fillText('330d',127,40,250);
 });
 m.transparent=true;return m;
};

/** Everything cars.js needs to finish the car. `emblem` is the maker's, `medal` its round plate. */
export function*buildE46t({remote,phone,low,color,number,tucked,emblem,medal}){
 const group=new T.Group(),chassis=new T.Group(),outside=new T.Group(),cabin=new T.Group();
 group.name='BMW E46 Touring';group.add(chassis);chassis.add(outside,cabin);
 const lights={value:new T.Vector3(.25,0,0)};
 const street=remote||phone?null:{townView:{value:null},useTownView:{value:false}};
 const mats=materials(color,street,lights),lod=low?1:0;
 yield;
 const {model,part}=yield*carPanels('e46t',{chassis,cabin,lod,mats});
 const spec={axles:AXLES,radius:RADIUS,arch:ARCH,track:TRACK,drive:'rear',revs:6000,dial:260};
 const rubber=['rubber','tread'].map(k=>{
  const m=tucked(noSnow(enamel(0x434446,k==='tread'?6:8,k==='tread'?0x080808:0x111111)),spec,chassis);
  m.map=rubberMap(k==='tread'?'tread':'tyre');return finish(m,'rubber');
 });
 // 225/45 R17 around the model's own rims.
 const shoe=tyre(low,r=>LIP+(r-217)*(RADIUS*1000-LIP)/(305-217),1.0);
 const wheels=yield*each([-1,1].flatMap(side=>AXLES.map(z=>[side,z])),([side,z])=>{
  const rear=z>0,pivot=new T.Group(),wheel=assembly(pivot),turn=[0,side<0?pi:0,0],[wall,crown]=shoe;group.add(pivot);pivot.position.set(side*TRACK,RADIUS,z);
  wheel.add(wall.clone(),rubber[0],null,turn);wheel.add(crown.clone(),rubber[1],null,turn);
  if(!low)wheel.add(medal(.034,24),emblem,[side*CAP,0,0],[0,side*pi/2,0]);
  const rolling=wheel.finish();
  const put=(name,g,mat,to)=>{const o=new T.Mesh(g,mat);o.name='E46T '+name;o.receiveShadow=true;o.rotation.y=side<0?pi:0;to.add(o);return o};
  put('rim',part('wheel','rim'),mats.rim,rolling);if(!low)put('bolts',part('wheel','bolts'),mats.bolts,rolling);
  const {rotor,caliper}=bmwBrakes(rear,lod),disc=put('disc',rotor,mats.rotor,rolling),grip=put('caliper',caliper,mats.caliper,pivot);
  for(const o of [disc,grip]){o.scale.set(1,.92,.92);o.position.x=side*-.012}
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
 for(const [at,turn] of BADGES)parts.add(medal(.041,low?16:36),emblem,at,turn);
 parts.add(new T.PlaneGeometry(.150,.047),lettering(),[.500,.888,2.236],[-.18,.10,0,'YXZ']);
 for(const s of [-1,1])for(const [x,z] of [[.593,-1.838],[.429,-1.885]])parts.add(new T.SphereGeometry(.011,low?6:12,low?4:8),mats.bulb,[s*x,.648,z]);
 // Nothing shines through the grille, the lower intake and the wheel houses.
 parts.box(mats.floor,[0,.62,-1.95],[.60,.17,.02]);parts.box(mats.floor,[0,.30,-1.93],[1.10,.16,.02]);
 parts.box(mats.floor,[0,.20,0],[1.42,.04,1.95]);
 yield*parts.steps();
 const dash=remote?null:yield*e46Interior(chassis,spec,{kind:'e46t',paint:mats.paint});
 yield;
 yield*contactShadow(group,[-2.10,2.32],.87,model);
 yield;return {group,chassis,cabin,dash,wheels,lights,spec,rearView:2.45,paint:mats.paint.color,street};
}
const CAP=.066,PLATES=[[.440,-2.137,pi,0],[.763,2.262,0,-.30]],BADGES=[[[0,.766,-1.985],[-1.13,pi,0,'YXZ']],[[0,.907,2.281],[-.18,0,0]]];
