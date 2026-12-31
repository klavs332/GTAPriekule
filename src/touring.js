// BMW 320d Touring LCI, and with `pfl` the 330d from before the facelift: the nose, the mirrors and the driver's place are
// those of the E90, joined in tools/e91pfl.mjs, and it has two tailpipes. Body and cabin adapted from Nieve5677 (CC BY 4.0).
// The source and conversion to the two detail levels are in tools/e91.mjs. `sport`: the 330d with the M package of kits.js,
// it also has black kidneys, rails and window trim and dark rear windows.
import * as T from 'three';
import {assembly,contactShadow,enamel,plain,plate} from './car.js';
import {finish} from './car-finish.js';
import {ultra} from './device.js';
import {finishRubber} from './bmw-tyres.js';
import {carPanels} from './imported.js';
import {specs} from './specs.js';
import {RINGS,materials as saloonMaterials} from './e90.js';
import {e90Cabin} from './e90-cabin.js';
import {e91Dash} from './dash-more.js';
import {loft,touringLamps} from './touring-lamps.js';

const pi=Math.PI;
function materials(color,street,lights,emblem,pfl,sport){
 const std=(color,shine,spec)=>{const m=enamel(color,shine,spec);m.defines={NO_SNOW:1};return m};
 const m={
  paint:std(color,460,0x303030),black:std(0x111315,32,0x252525),chrome:sport?std(0x0b0c0e,240,0x4a4a4a):std(0xbcc3ca,170,0x898989),
  rail:sport?std(0x0d0e10,120,0x333333):std(0x90949a,92,0x828282),mirror:std(0x46525a,70,0x808080),
  trim:std(0x1d1e20,12,0x171717),seat:std(pfl?0x1b1b1d:0x655247,9,0x141210),
  reflector:std(0xbac0c8,180,0x777777),tail:std(0x8c0103,165,0x652020),
  alloy:std(0x969da4,74,0x888888),disc:std(0x222528,28,0x383838),barrel:std(0x25282a,14,0x222222),
  dark:std(0x0b0c0d,6,0x080808),floor:plain(0x070809),emblem
 };
 m.paint.userData.body='paint';m.fittings=m.handle=m.paint;
 for(const [role,as,local] of [['paint','paint',1],['black','plastic'],['chrome',sport?'hardware':ultra?'bright':'alloy',1],['rail',sport?'hardware':'alloy'],['mirror','mirror',1],
  ['seat','matte'],['trim','matte'],['alloy','alloy'],['disc','rotor']])finish(m[role],as,local?street:null);
 for(const [role,color,opacity] of [['glass',0x0a0f14,.78],['clear',0x9ca5b0,.174]]){
  const p=std(color,300,0x353535);
  p.transparent=true;p.depthWrite=false;p.opacity=opacity;p.side=T.FrontSide;
  m[role]=finish(p,role,role==='glass'?street:null);
 }
 // Black frit at the edge of both screens. Keep the heater traces
 // on the tailgate only, out of the side windows above the rear wheels.
 const before=m.glass.onBeforeCompile;
 m.glass.customProgramCacheKey=()=>'e91-glass'+(sport?'-m':'');
 m.glass.onBeforeCompile=(sh,r)=>{
  before.call(m.glass,sh,r);
  sh.fragmentShader=sh.fragmentShader.replace('if(carPoint.z>1.31)','if(carPoint.z>1.86)')
   .replace('#include <opaque_fragment>',`
   {
    float x=abs(carPoint.x),y=carPoint.y,z=carPoint.z;
    float front=1.-smoothstep(.698,.725,x+.286*(y-.93));
    float rear=1.-smoothstep(.594,.614,x+.32*(y-1.0));
    float edge=0.;
    if(z<-.15&&x<.752-.30*(y-.91)){
     edge=1.-front*smoothstep(.949,.955,y+.022*x*x)*(1.-smoothstep(1.307,1.311,y+.098*x*x));
    }else if(z>1.86){
     edge=1.-rear*smoothstep(1.024,1.029,y-.027*x*x)*(1.-smoothstep(1.265,1.269,y+.082*x*x));
    }
    outgoingLight*=mix(.78,.32,edge);
    diffuseColor.a=mix(min(.98,diffuseColor.a+.075${sport?'+.15*smoothstep(.10,.16,z)':''}),1.,edge);
   }
   #include <opaque_fragment>`);
 };
 touringLamps(m,lights,pfl);
 if(pfl){const s=saloonMaterials(color,street,lights);Object.assign(m,{headlight:s.headlight,corner:s.corner,bowl:s.reflector,clear:s.clear,ring:s.ring})}
 return m;
}

// The grille follows the lean and curvature of the nose. A narrow
// satin edge on a black blade catches the light as the car turns.
function kidneys(parts,m){
 for(const sign of [-1,1])for(let i=0;i<12;i++){
  const x=.044+.0247*i,t=(x-.173)/.15;
  const bottom=.556+.007*t*t+.052*Math.max(0,t)**4,top=.706+.013*t-.022*t*t;
  const row=(w,d)=>[bottom,.618,.668,top].map(y=>{
   const bend=(y-.56)*(.22+.55*(y-.56));
   return [sign*(x+w+.027*(y-.61)),y,-2.098+bend+.113*(x-.044)+d];
  });
  const a=row(-.0022,0),b=row(.0022,0);
  parts.strip(m.alloy,a,b);parts.strip(m.dark,row(-.006,.038),a);parts.strip(m.dark,b,row(.006,.038));
 }
}

// One opening on the 320d, wider on the 330d for its two pipes. The lower insert sits just inside the painted
// bumper crease, with a returned lip around the pipe.
function valance(parts,m,low,twin){
 const n=low?40:76,profile=[];
 for(let i=0;i<=n;i++){
  const x=1.30*(i/n-.5),u=Math.abs(x),q=(x+.474)/(twin?.121:.077);
  const slot=(twin?Math.max(0,1-q**4)**.5:Math.sqrt(Math.max(0,1-q*q))),corner=.145*u*u+.20*u**4+1.9*Math.max(0,u-.49)**2;
  const top=.402-.06*(u/.65)**8,base=.278+.103*slot+.036*(u/.65)**6;
  const p=(v,z)=>[x,base+(top-base)*v,z-corner];
  profile.push([p(1,2.369),p(.948,2.389),p(.84,2.387),p(.43,2.383),p(.26,2.389),p(.22,2.388),p(.08,2.36),p(0,2.31),p(0,2.24)]);
 }
 parts.add(loft(profile),m.black);
}

/** The model has its brake calipers in the body. They go to the hubs, so they steer with the wheels. */
function hangCalipers(chassis,m,wheels,spec){
 const body=chassis.children.find(o=>o.material===m.black&&o.name==='body black');if(!body)return;
 const g=body.geometry,p=g.attributes.position,ix=g.index.array,stay=[],go=wheels.map(()=>[]);
 const hubs=wheels.map(({pivot})=>pivot.position);
 for(let i=0;i<ix.length;i+=3){
  const k=hubs.findIndex(h=>[0,1,2].every(j=>{const v=ix[i+j],x=p.getX(v);return x*h.x>0&&Math.abs(x)>.74&&Math.abs(x)<.84&&Math.hypot(p.getY(v)-spec.radius,p.getZ(v)-h.z)<.215}));
  (k<0?stay:go[k]).push(ix[i],ix[i+1],ix[i+2]);
 }
 g.setIndex(stay);
 for(const [k,list] of go.entries()){
  if(!list.length)continue;
  const from=[...new Set(list)],to=new Map(from.map((v,i)=>[v,i])),part=new T.BufferGeometry(),h=hubs[k];
  for(const [name,a] of Object.entries(g.attributes)){
   const n=a.itemSize,array=new a.array.constructor(from.length*n);
   from.forEach((v,i)=>{for(let j=0;j<n;j++)array[i*n+j]=a.array[v*n+j]});
   part.setAttribute(name,new T.BufferAttribute(array,n,a.normalized));
  }
  part.setIndex(list.map(v=>to.get(v)));part.translate(-h.x,-h.y,-h.z);
  const mesh=new T.Mesh(part,m.black);mesh.name='E91 caliper';mesh.receiveShadow=true;wheels[k].pivot.add(mesh);
 }
}

function*details(chassis,cabin,m,number,medal,low,pfl){
 const parts=assembly(chassis),plates=plate(number);
 if(!pfl)kidneys(parts,m);valance(parts,m,low,pfl);
 for(const [y,z,turn,tilt] of [[pfl?.462:.453,-2.14,pi,0],[.789,2.265,0,-.176]]){
  if(pfl&&z<0){
   // Bent along the bumper on a thin holder.
   const bent=g=>{const p=g.attributes.position;for(let i=0;i<p.count;i++)p.setZ(i,p.getZ(i)-.32*p.getX(i)**2);g.computeVertexNormals();return g};
   parts.add(bent(new T.BoxGeometry(.532,.122,.006,12)),m.black,[0,y,z],[0,pi,0]);parts.add(bent(new T.PlaneGeometry(.52,.112,12)),plates,[0,y,z-.0042],[0,pi,0]);
   continue;
  }
  parts.box(m.black,[0,y,z],[.535,.125,.014],.004,[tilt,turn,0,'YXZ']);
  parts.add(new T.PlaneGeometry(.52,.112),plates,[0,y,z+Math.sign(z)*.008],[tilt,turn,0,'YXZ']);
 }
 parts.add(medal(.041,low?20:40),m.emblem,...(pfl?[[0,.757,-1.991],[-1.10,pi,0,'YXZ']]:[[0,.733,-2.025],[-1.135,pi,0,'YXZ']]));
 if(pfl){
  for(const s of [-1,1])for(const [x,y,r,z] of RINGS)parts.add(new T.TorusGeometry(r,.0042,low?5:8,low?18:40),m.ring,[s*x*1.025,y,z],[0,s*-.10,0]);
  // The intakes have a wall behind them that follows the bumper.
  parts.box(m.floor,[0,.32,-1.90],[.60,.16,.03]);for(const s of [-1,1])parts.box(m.floor,[s*.48,.325,-1.945],[.43,.13,.012],0,[0,s*-.27,0]);
 }
 parts.add(medal(.041,low?20:40),m.emblem,[0,.924,2.3035],[-.12,0,0]);
 if(!pfl){ // the 330d goes without its lettering
  const label=new T.PlaneGeometry(.144,.044),uv=label.attributes.uv;
  for(let i=0;i<uv.count;i++)uv.setXY(i,.52+.46*uv.getX(i),.52+.46*uv.getY(i));
  parts.add(label,m.emblem,[.477,.933,2.251],[-.095,.152,0,'YXZ']);
 }
 // The 320d has one oval tailpipe on the left, the 330d two round ones, with a rolled metal edge.
 for(const [at,wide] of pfl?[[-.520,.037],[-.428,.037]]:[[-.474,.05]]){
  const n=low?16:36,ring=(r,z)=>Array.from({length:n},(_,i)=>{
   const t=2*pi*i/n;
   return [at+wide*r*Math.cos(t),.309+.036*r*Math.sin(t),z];
  });
  parts.add(loft([ring(.93,2.06),ring(1,2.354),ring(.975,2.359),ring(.88,2.359),ring(.84,2.352),ring(.84,2.15)]),m.chrome);
  parts.add(loft([ring(.845,2.352),ring(.81,2.314),ring(0,2.311)]),m.floor);
 }
 parts.box(m.floor,[0,.254,.05],[1.44,.05,3.54]);
 // The right rear quarter carries the fuel door. The rim crosses
 // the shoulder crease, so each corner sits at a different depth.
 const flap=[[.865,.767,1.412],[.871,.754,1.429],[.864,.753,1.50],[.851,.754,1.582],
  [.843,.767,1.595],[.826,.805,1.596],[.826,.833,1.595],[.826,.843,1.58],
  [.836,.843,1.51],[.845,.843,1.429],[.849,.834,1.412],[.849,.808,1.412]];
 const seam=new T.CatmullRomCurve3(flap.map(p=>new T.Vector3(...p)),true);
 parts.add(new T.TubeGeometry(seam,low?20:52,.0019,low?4:6,true),m.dark);
 if(!low&&!pfl)for(const side of [-1,1])for(const [x,z,turn] of [[.21,2.377,.075],[.66,2.302,.44]]){
  parts.add(new T.TorusGeometry(.0105,.0014,5,16),m.dark,[side*x,.51,z],[0,side*turn,0]);
 }
 yield*parts.steps();
 const inside=assembly(cabin);
 // Blades and arms parked against the bottom of the curved windscreen.
 for(const start of [-.635,.008]){
  const glass=(x,y,h)=>[x,y+h,-.871+1.67*(y-.945)+.329*x*x-h*.6];
  const blade=Array.from({length:8},(_,i)=>glass(start+i*.086,.965+.002*i,.009));
  inside.line(m.dark,blade,.007,low?4:6);
  inside.line(m.black,[glass(start,.94,0),glass(start+.085,.956,.015),glass(start+.30,.97,.016)],.009,6);
 }
 inside.add(new T.TorusGeometry(.164,.017,low?5:8,low?22:36),m.trim,[-.363,.915,-.185],[-.34,0,0]);
 inside.box(m.trim,[-.363,.915,-.185],[.31,.048,.045],0,[-.34,0,0]);
 inside.rod(m.trim,[-.363,.915,-.195],[-.363,.845,-.39],.062,low?10:20);
 yield*inside.steps();
}

export function*buildE91({remote,phone,low,color,number,tucked,emblem,medal,wheelAt,pfl,kit}){
 const sport=pfl&&kit==='m',group=new T.Group(),chassis=new T.Group(),cabin=new T.Group();
 group.name='BMW E91';group.add(chassis);chassis.add(cabin);
 const lights={value:new T.Vector3(.25,0,0)},street=remote||phone?null:{townView:{value:null},useTownView:{value:false}};
 const mats=materials(color,street,lights,emblem,pfl,sport);
 yield;
 const {model,part}=yield*carPanels(pfl?'e91d':'e91',{chassis,cabin,lod:low?1:0,mats});
 const spec={axles:model.axles,track:model.track,radius:model.radius,arch:.357,drive:'rear',revs:6000,dial:260};
 for(const [name,role] of [['rubber','tyre'],['tread','tread']]){
  const m=mats[name]=tucked(enamel(0x484b4e,12,0x171717),spec,chassis);
  m.defines={NO_SNOW:1};finish(m,'rubber');finishRubber(m,role,1);
 }
 yield;
 const wheels=[];for(const side of [-1,1])for(const z of spec.axles)wheels.push(yield*wheelAt(group,side,z,spec,mats));
 hangCalipers(chassis,mats,wheels,spec);yield;
 yield*details(chassis,cabin,mats,number,medal,low,pfl);
 const dash=remote?null:pfl?e90Cabin(chassis,{inside:role=>part('dash',role),paint:mats.paint,spec,emblem,medal,full:{torque:specs.e91d.engine.torque,model:'330d'}}):yield*e91Dash(chassis,spec,{paint:mats.paint});
 yield;
 yield*contactShadow(group,[-2.137,2.39],.87,model);
 yield;return {group,chassis,cabin,dash,wheels,lights,spec,rearView:2.45,paint:mats.paint.color,street};
}
