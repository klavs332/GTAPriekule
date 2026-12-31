// Mercedes-Benz G 63 as a Brabus 800 Widestar. Body and lamps are adapted from Mercedes G-class 2018 by Burak Ozkan
// (arquitectoos), CC BY 4.0. The conversion is in tools/g63.mjs, which also forms the wide arches and the carbon panel
// on the bonnet. Wheels, light bar, spoiler, side pipes, lettering and the cabin are made here.
import * as T from 'three';
import {toCreasedNormals} from 'three/addons/utils/BufferGeometryUtils.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {assembly,contactShadow,enamel,paintedLabel,plain,plate} from './car.js';
import {rubberMap} from './bmw-tyres.js';
import {bmwBrakes,finishBrake} from './bmw-brakes.js';
import {finish} from './car-finish.js';
import {lit,tyre} from './bora.js';
import {carPanels} from './imported.js';
import {g63Dash} from './g63-cabin.js';

export const g63Color='#33373b'; // dark grey, so that the carbon still stands out from it
const RADIUS=.399,TRACK=.855,AXLES=[-1.445,1.445],ARCH=.47,pi=Math.PI;
const noSnow=m=>{m.defines={...m.defines,NO_SNOW:1};return m};

function materials(color,street,lights){
 const std=(c,shine,spec)=>noSnow(enamel(c,shine,spec));
 const m={
  paint:std(color,460,0x303030),carbon:std(0x111214,460,0x303030),gloss:std(0x060708,460,0x303030),black:std(0x0d0e10,24,0x242424),mesh:std(0x090a0b,16,0x1a1a1a),chrome:std(0xbfc4c8,190,0x838383),mirror:std(0x46525a,70,0x808080),
  trim:std(0x141517,8,0x101010),seat:std(0x4a0d12,14,0x1c1414),rim:std(0x1b1d20,130,0x9a9a9a),lip:std(0xb4b9be,150,0x9a9a9a),pipe:std(0xa9acb0,150,0x8a8a8a),floor:plain(0x070809),dark:std(0x0b0c0d,6,0x080808),
  rotor:std(0x4a4d50,60,0x474849),caliper:std(0xa3121a,90,0x4a3f3f)
 };
 m.paint.defines.GOLF_METALLIC=1;m.paint.userData.body='paint';
 finish(m.paint,'paint',street);finish(m.gloss,'paint',street);finish(m.mirror,'mirror',street);finish(m.chrome,'alloy',street);finish(m.black,'hardware');finish(m.mesh,'matte');
 m.carbon.userData.sticky=true; // stickers go on it as on paint
 finish(m.trim,'matte');finish(m.seat,'matte');finish(m.rim,'alloy');finish(m.lip,'alloy');finish(m.pipe,'alloy');finish(m.caliper,'gloss');
 // cast-wheels.js draws every rim as silver under lacquer. This one is black, with only its lip polished.
 m.rim.name='G63 rim';m.rim.userData.cast={key:'g63-rim',code:'outgoingLight*=.12;',spun:'outgoingLight*=.13;'};
 finishBrake(finish(m.rotor,'rotor'),'rotor');
 // Carbon under clear lacquer, as on the M4: a twill of four millimetres that melts into an even black farther away.
 lit(finish(m.carbon,'paint',street),'g63-carbon',lights,`
  vec2 at=(abs(carPoint.z)<1.9&&carPoint.y>1.?carPoint.xz:vec2(carPoint.x+carPoint.z,carPoint.y))*250.;
  float near=1.-smoothstep(.25,.9,max(fwidth(at.x),fwidth(at.y))),over=step(.5,fract((floor(at.x)+floor(at.y))*.25));
  outgoingLight*=mix(1.,.72+.56*over,near);`);
 const beam='float beam=smoothstep(.12,.98,boraLights.y);',brake='float brake=smoothstep(.35,1.,boraLights.x);';
 // lit() names the lamps boraLights: brake, beam and reverse.
 const lamp=(name,c,shine,spec,role,code)=>m[name]=lit(finish(std(c,shine,spec),role),'g63-'+name,lights,beam+brake+code);
 lamp('reflector',0x34383c,130,0x8a8a8a,'alloy','outgoingLight+=vec3(.80,.88,1.)*beam*.10;');
 lamp('headlight',0xc6d2dc,200,0xb0b0b0,'alloy',`
  float day=clamp(irradiance.g*.5,.03,1.);outgoingLight+=vec3(.08,.10,.13)*day+vec3(.90,.96,1.)*beam*2.4;`);
 // The ring round each headlamp, on by day as well, and the four lamps on the roof, on with the beam.
 lamp('ring',0xe4e9ee,90,0x666666,'alloy','outgoingLight=outgoingLight*.6+vec3(.90,.96,1.)*(.66+1.0*smoothstep(.05,.5,boraLights.y));');
 lamp('roof',0xaab2ba,120,0x888888,'alloy','outgoingLight+=vec3(.92,.96,1.)*beam*1.5;');
 lamp('signal',0xa9adb0,90,0x666666,'tail','');
 lamp('bed',0x4a0609,90,0x555555,'tail','outgoingLight+=vec3(1.5,.03,.008)*(.06*beam+.25*brake);');
 lamp('strip',0x9a0c10,90,0x666666,'tail','outgoingLight+=vec3(1.7,.03,.008)*(.10+.75*beam+1.2*brake);');
 lamp('stop',0x4a0a0c,60,0x444444,'tail','outgoingLight+=vec3(1.4,.03,.006)*brake;');
 lamp('reverse',0xc8cacc,90,0x666666,'tail','outgoingLight+=vec3(1.,.97,.90)*2.*boraLights.z;');
 lamp('tail',0x3c0508,150,0x6a6a6a,'tail','outgoingLight+=vec3(1.,.016,.004)*(.03*beam+.12*brake);');
 const pane=(role,c,shine,opacity)=>{
  const p=noSnow(new T.MeshPhongMaterial({color:c,shininess:shine,side:T.DoubleSide,opacity,transparent:true,depthWrite:false}));
  p.forceSinglePass=true;p.name=role;return m[role]=finish(p,role,role==='glass'?street:null);
 };
 pane('glass',0x06080a,305,.86);pane('clear',0x9aa1a8,260,.13);
 // The letter in its ring fills the left quarter of one picture, the name the rest.
 m.emblem=paintedLabel(1024,256,c=>{
  c.clearRect(0,0,1024,256);c.textAlign='center';c.textBaseline='middle';
  const disc=(r,f)=>{c.fillStyle=f;c.beginPath();c.arc(128,128,r,0,2*pi);c.fill()};
  disc(126,'#dfe4e8');disc(112,'#08090a');
  c.fillStyle='#e9edf0';c.font='900 190px Georgia, "Times New Roman", serif';c.fillText('B',128,136);
  const g=c.createLinearGradient(0,60,0,200);g.addColorStop(0,'#f4f6f8');g.addColorStop(.5,'#b4babf');g.addColorStop(1,'#e3e7ea');
  c.fillStyle=g;c.font='900 168px "Arial Black", Arial, sans-serif';c.fillText('BRABUS',640,136,730);
 });
 m.emblem.transparent=true;m.emblem.side=T.DoubleSide;noSnow(m.emblem);
 return m;
}
/** Part [u0,u1] of the picture on a surface. */
const cut=(g,u0,u1)=>{const uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setX(i,u0+(u1-u0)*uv.getX(i));return g};
const letter=(r,n)=>cut(new T.CircleGeometry(r,n),0,.25),word=(w,h)=>cut(new T.PlaneGeometry(w,h),.26,.99);

/** 305/35 R23 on a forged wheel with ten slim spokes that fall in to the hub. */
function*monoblock(wheel,side,mats,[wall,crown],low){
 const R=.298,n=low?30:72,turn=[0,side<0?pi:0,0],face=new T.Shape(Array.from({length:n},(_,i)=>new T.Vector2((R-.012)*Math.cos(2*pi*i/n),(R-.012)*Math.sin(2*pi*i/n))));
 wheel.add(wall.clone(),mats.rubber,null,turn);wheel.add(crown.clone(),mats.tread,null,turn);
 for(let i=0;i<10;i++){
  const a=(i+.5)*pi/5,P=(r,t)=>[r*Math.cos(a+t),r*Math.sin(a+t)],hole=new T.Path();
  hole.moveTo(...P(.090,-.13));hole.quadraticCurveTo(...P(.080,0),...P(.090,.13));hole.lineTo(...P(.17,.235));hole.lineTo(...P(.262,.262));
  hole.quadraticCurveTo(...P(.275,.255),...P(.276,.21));hole.lineTo(...P(.277,0));hole.lineTo(...P(.276,-.21));hole.quadraticCurveTo(...P(.275,-.255),...P(.262,-.262));hole.lineTo(...P(.17,-.235));hole.closePath();
  face.holes.push(hole);
 }
 yield;
 const g=new T.ExtrudeGeometry(face,{depth:.020,bevelEnabled:true,bevelThickness:.006,bevelSize:.004,bevelSegments:1,curveSegments:low?2:4}),p=g.getAttribute('position');
 for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),r=Math.hypot(x,y);p.setXYZ(i,side*(p.getZ(i)-.020+.118-.052*(1-Math.min(1,r/.27))),y,side*-x)}
 yield;wheel.add(toCreasedNormals(g,.6),mats.rim);yield;
 const ring=(l,m)=>wheel.add(new T.LatheGeometry(l.map(([r,d])=>new T.Vector2(r,side*d)),n),m,null,[0,0,-pi/2]);
 ring([[R-.016,.116],[R-.022,.07],[R-.034,-.11]],mats.dark);ring([[R-.018,.112],[R-.010,.124],[R-.004,.130]],mats.rim);ring([[R-.004,.130],[R+.001,.134],[R+.002,.126]],mats.lip);
 wheel.add(new T.CylinderGeometry(R-.03,R-.03,.005,n),mats.dark,[side*-.075,0,0],[0,0,pi/2]);
 if(!low)for(let i=0;i<5;i++){const a=2*pi*i/5;wheel.add(new T.CylinderGeometry(.0095,.0095,.012,6),mats.lip,[side*.070,.062*Math.cos(a),.062*Math.sin(a)],[0,0,pi/2])}
 wheel.add(new T.CylinderGeometry(.036,.042,.016,low?14:36),mats.rim,[side*.074,0,0],[0,0,-side*pi/2]);
 wheel.add(letter(.033,low?14:36),mats.emblem,[side*.0825,0,0],[0,side*pi/2,0]);
}

/** Everything cars.js needs to finish the car. `tucked` hides what a steered tyre would push through the wing. */
export function*buildG63({remote,phone,low,color,number,tucked}){
 const group=new T.Group(),chassis=new T.Group(),outside=new T.Group(),cabin=new T.Group();
 group.name='Mercedes G63 Brabus';group.add(chassis);chassis.add(outside,cabin);
 const lights={value:new T.Vector3(.25,0,0)};
 const street=remote||phone?null:{townView:{value:null},useTownView:{value:false}};
 const mats=materials(color,street,lights),lod=low?1:0;
 yield;
 const {model}=yield*carPanels('g63',{chassis,cabin,lod,mats});
 chassis.traverse(o=>{if(o.isMesh&&o.material===mats.carbon)o.userData.hull=true});
 const spec={axles:AXLES,radius:RADIUS,arch:ARCH,track:TRACK,drive:'front',revs:8000,dial:320,redline:7000};
 for(const k of ['rubber','tread']){
  const m=mats[k]=tucked(noSnow(enamel(0x434446,k==='tread'?6:8,k==='tread'?0x080808:0x111111)),spec,chassis);
  m.map=rubberMap(k==='tread'?'tread':'tyre');finish(m,'rubber');
 }
 const shoes=tyre(low,r=>298+(r-217)*(RADIUS*1000-298)/(305-217),1.42);
 const wheels=[];
 for(const side of [-1,1])for(const z of AXLES){
  const rear=z>0,pivot=new T.Group(),wheel=assembly(pivot);group.add(pivot);pivot.position.set(side*TRACK,RADIUS,z);
  yield*monoblock(wheel,side,mats,shoes,low);
  const rolling=yield*wheel.steps();rolling.children.forEach(o=>{if(o.material===mats.rim)o.name='G63 rim'});
  // The brakes are those of the E46, a quarter larger.
  const {rotor,caliper}=bmwBrakes(rear,lod),put=(name,g,mat,to)=>{const o=new T.Mesh(g,mat);o.name='G63 '+name;o.receiveShadow=true;o.rotation.y=side<0?pi:0;o.scale.set(1,1.27,1.27);o.position.x=side*-.030;to.add(o);return o};
  put('disc',rotor,mats.rotor,rolling);const c=put('caliper',caliper,mats.caliper,pivot);if(side<0)c.rotation.x=pi;
  pivot.traverse(o=>{if(o.material?.userData.follow)o.onBeforeRender=o.material.userData.follow});
  wheels.push({pivot,rolling,front:!rear});yield;
 }
 yield;
 const parts=assembly(outside),over=assembly(cabin),plates=plate(number); // `over`: on the roof and in the cabin, away in the driver's view
 const slab=(a,mat,at,size,r,turn)=>a.add(low?new T.BoxGeometry(...size):new RoundedBoxGeometry(...size,1,r),mat,at,turn);
 for(const [y,z,turn] of [[.612,-2.338,pi],[.603,2.236,0]]){
  parts.box(mats.black,[0,y,z],[.536,.122,.014],.005,[0,turn,0]);parts.add(new T.PlaneGeometry(.52,.112),plates,[0,y,z+Math.sign(z)*.008],[0,turn,0]);
 }
 // The letter in the grille, the name on the cover of the spare wheel and on the tail.
 parts.add(new T.CylinderGeometry(.112,.112,.022,low?20:48),mats.black,[0,.906,-2.225],[pi/2,0,0]);parts.add(letter(.110,low?20:48),mats.emblem,[0,.906,-2.2375],[0,pi,0]);
 parts.add(new T.CylinderGeometry(.286,.292,.012,low?28:72),mats.carbon,[.161,1.170,2.500],[pi/2,0,0]);parts.add(word(.46,.105),mats.emblem,[.161,1.170,2.5075]);
 // Lip of carbon under the front bumper and blades beside the outer intakes.
 slab(parts,mats.carbon,[0,.405,-2.255],[1.16,.020,.17],.008,[.05,0,0]);
 for(const s of [-1,1]){
  slab(parts,mats.carbon,[s*.665,.420,-2.172],[.25,.020,.13],.008,[.05,s*-.36,0,'YXZ']);
  // Two tailpipes end on each side in front of the rear wheel, in a surround of carbon.
  slab(parts,mats.carbon,[s*.915,.405,.735],[.19,.105,.29],.028,[0,s*.30,0]);
  for(const k of [-1,1]){
   const at=[s*.984,.400,.735+k*.066],turn=[0,0,s*-pi/2];
   parts.add(new T.CylinderGeometry(.047,.045,.10,low?14:32,1,true),mats.pipe,at,turn);parts.add(new T.TorusGeometry(.0455,.0035,6,low?14:32),mats.pipe,[at[0]+s*.050,at[1],at[2]],[0,pi/2,0]);
   parts.add(new T.CircleGeometry(.045,low?14:28),mats.floor,[at[0]+s*.015,at[1],at[2]],[0,s*pi/2,0]);
  }
  // The glass of the mirrors.
  over.add(new T.PlaneGeometry(.122,.098),mats.mirror,[s*1.016,1.338,-.4835],[0,s*.10,0]);
 }
 yield;
 // The carbon bar over the windscreen with four lamps, and the spoiler at the back with its raised middle and fins.
 slab(over,mats.carbon,[0,1.868,-.535],[1.40,.066,.17],.022,[.20,0,0]);
 for(const x of [-.515,-.335,.335,.515]){slab(over,mats.black,[x,1.862,-.618],[.165,.044,.020],.006,[.20,0,0]);slab(over,mats.roof,[x,1.862,-.6275],[.150,.031,.010],.004,[.20,0,0])}
 slab(over,mats.carbon,[0,1.972,2.075],[.72,.026,.27],.010,[.10,0,0]);
 for(const s of [-1,1]){
  slab(over,mats.carbon,[s*.545,1.944,2.075],[.42,.024,.25],.010,[.10,0,s*-.13]);
  slab(over,mats.carbon,[s*.745,1.895,2.085],[.022,.105,.27],.009,[.10,0,s*-.12]);slab(over,mats.carbon,[s*.30,1.935,2.03],[.022,.055,.17],.006);
 }
 over.box(mats.stop,[0,1.955,2.213],[.42,.013,.010],.003,[.10,0,0]);
 for(const s of [-1,1])parts.box(mats.reverse,[s*.690,.774,2.0],[.05,.018,.012],.003);
 yield;
 // Seats, bench and dashboard behind the dark glass.
 for(const x of [-.37,.37]){
  over.box(mats.seat,[x,1.02,.10],[.52,.18,.52],.06);over.box(mats.seat,[x,1.30,.38],[.48,.60,.14],.055,[.16,0,0]);over.box(mats.seat,[x,1.66,.45],[.27,.17,.09],.036,[.10,0,0]);
  over.box(mats.seat,[x,1.60,1.36],[.24,.14,.09],.036);
 }
 over.box(mats.seat,[0,1.26,1.28],[1.36,.55,.16],.06,[.16,0,0]);over.box(mats.trim,[0,1.21,-.50],[1.50,.22,.36],.06);
 over.add(new T.TorusGeometry(.186,.017,low?6:10,low?18:40),mats.trim,[-.355,1.24,-.19],[-.25,0,0]);
 yield;
 // Dark liners over the wheels, a floor and the frame, so no daylight shows through the arches.
 for(const s of [-1,1])for(const z of AXLES){
  const arc=x=>Array.from({length:17},(_,i)=>{const a=-.12+(pi+.24)*i/16;return [s*x,RADIUS+.012+ARCH*Math.sin(a),z+ARCH*Math.cos(a)]});
  parts.strip(mats.floor,arc(.90),arc(.50));parts.box(mats.floor,[s*.50,.62,z],[.03,.56,.98]);
 }
 parts.box(mats.floor,[0,.42,0],[1.70,.05,1.96]);parts.box(mats.floor,[0,.50,-1.62],[.96,.24,1.05]);parts.box(mats.floor,[0,.52,1.60],[.96,.26,1.1]);
 for(const z of AXLES){parts.rod(mats.floor,[-.72,RADIUS,z],[.72,RADIUS,z],.055,10);parts.add(new T.SphereGeometry(.13,12,8),mats.floor,[.12,RADIUS,z])}
 // Behind the grille and the intakes.
 parts.box(mats.floor,[0,.905,-2.14],[.98,.30,.02]);parts.box(mats.floor,[0,.56,-2.20],[1.16,.24,.02]);for(const s of [-1,1])parts.box(mats.floor,[s*.72,.56,-2.10],[.36,.24,.02],0,[0,s*-.50,0]);
 yield*parts.steps();yield*over.steps();
 const dash=remote?null:yield*g63Dash(chassis,spec,{paint:mats.paint});
 yield;
 yield*contactShadow(group,[-2.30,2.45],1.0,model);
 yield;return {group,chassis,cabin,dash,wheels,lights,spec,rearView:2.56,paint:mats.paint.color,street};
}
