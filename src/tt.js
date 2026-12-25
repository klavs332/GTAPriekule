// Audi TT 8N quattro. The body and the rims are adapted from 3D AUDI TT 2001 by ngmodels, CC BY 4.0,
// converted by tools/tt.mjs. That model is an empty shell: lamps, seats, brakes and tyres are drawn here.
import * as T from 'three';
import {assembly,contactShadow,enamel,plain,plate} from './car.js';
import {wheelMesh} from './bmw-rims.js';
import {rubberMap} from './bmw-tyres.js';
import {golfCaliper} from './golf-brakes.js';
import {finish} from './car-finish.js';
import {boraPanels} from './imported.js';
import {materials} from './bora.js';
import {audiInterior} from './audi-interior.js';
import {tt} from './spec-tt.js';

const pi=Math.PI,RADIUS=.317,TRACK=.758,AXLES=[-1.211,1.211],ARCH=.352;
const noSnow=m=>{m.defines={...m.defines,NO_SNOW:1};return m};
// Low beam and high beam behind the clear lens: x, y, z, radius.
const LOW=[.655,.655,-1.735,.056],HIGH=[.542,.648,-1.80,.046];

// Red lens over the whole lamp: two round chambers above, the amber and clear strip at its foot.
const cover=`
 float x=abs(carPoint.x),y=carPoint.y,day=clamp(irradiance.g*.53,.034,1.);
 float brake=smoothstep(.35,1.,boraLights.x),aa=clamp(fwidth(y),.0004,.004);
 float foot=1.-smoothstep(.693-aa,.693+aa,y),inner=1.-smoothstep(.600-aa,.600+aa,x);
 float cut=cos(x*820.)*cos(y*820.)*(1.-smoothstep(.001,.0035,fwidth(x)+fwidth(y)));
 float a=length(vec2(x-.655,y-.752)),b=length(vec2(x-.562,y-.757));
 float ring=exp(-abs(a-.044)*420.)+exp(-abs(b-.036)*420.);
 float stop=1.-smoothstep(.030,.046,a),tail=1.-smoothstep(.022,.038,b);
 vec3 red=vec3(.38,.004,.008)*day*(.55+.16*cut+.35*(stop+tail)+.5*ring);
 red+=vec3(1.,.014,.002)*(.26*boraLights.y*(.3+1.1*tail+.5*stop+.5*ring)+brake*(.26+2.1*stop+.5*tail));
 vec3 amber=vec3(.32,.11,.018)*day*(.75+.22*cut);
 vec3 clearLens=vec3(.36,.355,.34)*day*(.8+.2*cut)+vec3(1.,.95,.84)*boraLights.z*1.5;
 vec3 lens=mix(red,mix(amber,clearLens,inner),foot)*(1.-.5*exp(-abs(y-.693)*900.));
 outgoingLight=outgoingLight*.5+lens;
`;
const at=([x,y])=>`vec2(abs(carPoint.x)-${x},carPoint.y-${y})`;
const bulbs=`
  float day=clamp(irradiance.g*.5,.03,1.),beam=smoothstep(.12,.98,boraLights.y);
  vec2 p=${at(LOW)},q=${at(HIGH)};
  outgoingLight+=vec3(.15,.16,.175)*day+vec3(1.,.93,.80)*beam*(.25+2.6*exp(-1100.*dot(p,p))+1.1*exp(-1500.*dot(q,q)));`;

/** 225/40 R18. Millimetres: across, radius, shade, place on the picture. */
function tyre(low){
 const n=low?26:56,wall=wheelMesh(),tread=wheelMesh();
 const side=[[98,231,150,0],[106,239,34,.12],[112,249,9,.25],[114,270,1,.52],[111,288,3,.78],[101,302,0,1]];
 wall.sweep(n,low?[side[0],side[1],side[3],side[5]]:side,-1);
 wall.sweep(n,[side[5],side[3],side[1],side[0]].map(([x,...t])=>[-x,...t]),1);
 const half=low?[[101,302],[95,311],[84,315],[0,317]]:[[101,302],[95,311],[84,315],[59,316],[55,310,180],[51,316],[4,317],[0,311,200]];
 const crown=[...half,...half.slice(0,-1).reverse().map(([x,...t])=>[-x,...t])];
 tread.sweep(n,crown.map(([x,r,ao])=>[x,r,ao,(x+101)/202]),9);
 return [wall.geometry(),tread.geometry()];
}

/** What stands behind the clear lens: two bowls with a glass eye, and the amber lamp in the corner. */
function headlamps(parts,m,low){
 const n=low?14:36;
 for(const s of [-1,1])for(const [k,[x,y,z,r]] of [LOW,HIGH].entries()){
  const turn=[pi/2,0,-s*.22,'YXZ'],bowl=[[r,.0],[r*.93,-.006],[r*.80,-.020],[r*.52,-.036],[r*.2,-.043]];
  parts.add(new T.LatheGeometry(bowl.map(([a,d])=>new T.Vector2(a,d)),n),m.headlight,[s*x,y,z],[-pi/2,0,s*.2,'XZY']);
  parts.add(new T.TorusGeometry(r,r*.075,low?5:9,n),m.chrome,[s*x,y,z],[0,-s*.2,0]);
  parts.add(new T.SphereGeometry(r*(k?.30:.40),n,low?7:14),k?m.reflector:m.headlight,[s*x,y,z+.020],turn);
 }
 for(const s of [-1,1])parts.box(m.amber,[s*.722,.605,-1.655],[.085,.026,.03],.010,[0,-s*.62,0]);
}

/** Seats, dash and wheel as they show through the glass. */
function furnish(cabin,m,low){
 const inside=assembly(cabin),{box,add,rod}=inside,n=low?12:32;
 for(const x of [-.355,.355]){
  box(m.seat,[x,.52,.14],[.44,.16,.50],.06);
  for(const s of [-1,1]){
   box(m.trim,[x+s*.205,.555,.12],[.085,.17,.48],.038);
   box(m.trim,[x+s*.20,.80,.425],[.085,.48,.17],.038,[.24,0,0]);
  }
  box(m.seat,[x,.80,.44],[.36,.56,.12],.055,[.24,0,0]);
  // The open head restraint of the 8N.
  box(m.seat,[x,1.115,.525],[.25,.13,.075],.034,[.16,0,0]);
  for(const s of [-1,1])rod(m.chrome,[x+s*.055,1.02,.50],[x+s*.055,1.08,.515],.006,8);
 }
 box(m.seat,[0,.62,.93],[1.06,.12,.40],.05);box(m.seat,[0,.80,1.13],[1.06,.36,.12],.05,[.48,0,0]);
 box(m.trim,[0,.80,-.60],[1.30,.18,.44],.075);box(m.trim,[-.355,.895,-.44],[.44,.09,.22],.04);
 box(m.trim,[0,.62,-.30],[.27,.34,.20],.03);box(m.trim,[0,.50,.14],[.20,.20,.95],.04);
 for(const s of [-1,1]){
  box(m.trim,[s*.695,.69,.14],[.05,.40,1.36],.02);
  // The bright brace from the console to the dash is the car's own sign.
  rod(m.chrome,[s*.125,.56,-.10],[s*.150,.80,-.37],.011,low?6:12);
 }
 for(const [x,z] of [[-.60,-.385],[.60,-.385],[-.075,-.372],[.0,-.372],[.075,-.372]])add(new T.TorusGeometry(.032,.0065,low?5:8,n),m.chrome,[x,.835,z],[-.2,0,0]);
 add(new T.TorusGeometry(.178,.016,low?6:10,low?20:40),m.trim,[-.355,.89,-.175],[-.36,0,0]);
 box(m.trim,[-.355,.885,-.18],[.33,.05,.028],.012,[-.36,0,0]);rod(m.trim,[-.355,.875,-.205],[-.355,.905,-.155],.062,n);
 add(new T.TorusGeometry(.050,.004,6,n),m.chrome,[-.355,.904,-.156],[-.36,0,0]);
 rod(m.chrome,[0,.60,.02],[0,.685,.0],.008,8);add(new T.SphereGeometry(.026,low?8:18,low?6:12),m.chrome,[0,.70,-.003]);
 box(m.trim,[0,1.195,-.36],[.22,.06,.022],.01);
 inside.finish();
}

/** Same contract as buildBora. */
export function buildTT({remote,phone,low,color,number,tucked}){
 const group=new T.Group(),chassis=new T.Group(),outside=new T.Group(),cabin=new T.Group();
 group.name='Audi TT';group.add(chassis);chassis.add(outside,cabin);
 const lights={value:new T.Vector3(.25,0,0)};
 const street=remote||phone?null:{townView:{value:null},useTownView:{value:false}};
 const m=materials(color,street,lights,{id:'tt',cover,bulbs,rim:0xc3c7cb,seat:0x3a2a22}),lod=low?1:0;
 const {model,rim}=boraPanels({chassis,cabin,lod,mats:m},'tt');
 const spec={axles:AXLES,radius:RADIUS,arch:ARCH,track:TRACK,drive:'front',revs:8000,dial:260};
 const rubber=['rubber','tread'].map(k=>{
  const r=tucked(noSnow(enamel(0x434446,k==='tread'?6:8,k==='tread'?0x080808:0x111111)),spec,chassis);
  r.map=rubberMap(k==='tread'?'tread':'tyre');return finish(r,'rubber');
 });
 const [wall,crown]=tyre(low),caliper=noSnow(enamel(0xffffff,44,0x272324));caliper.vertexColors=true;
 const wheels=[-1,1].flatMap(side=>AXLES.map(z=>{
  const pivot=new T.Group(),wheel=assembly(pivot),turn=[0,side<0?pi:0,0];group.add(pivot);pivot.position.set(side*TRACK,RADIUS,z);
  wheel.add(wall.clone(),rubber[0],null,turn);wheel.add(crown.clone(),rubber[1],null,turn);
  const disc=z<0?.156:.128;
  wheel.add(new T.CylinderGeometry(disc,disc,.018,low?20:40),m.disc,[side*.012,0,0],[0,0,pi/2]);
  wheel.add(new T.CylinderGeometry(.215,.215,.005,low?20:40),m.dark,[side*-.03,0,0],[0,0,pi/2]);
  const rolling=wheel.finish(),cast=new T.Mesh(rim.clone(),m.rim);cast.name='TT rim';cast.receiveShadow=true;cast.rotation.y=side<0?pi:0;rolling.add(cast);
  const brake=new T.Mesh(golfCaliper(side,z<0,low),caliper);brake.position.x=-side*.015;brake.name='TT caliper';brake.receiveShadow=true;pivot.add(brake);
  for(const o of rolling.children)if(o.material.userData.follow)o.onBeforeRender=o.material.userData.follow;
  return {pivot,rolling,front:z<0};
 }));
 const parts=assembly(outside),plates=plate(number);
 for(const [y,z,turn,tilt] of [[.475,-2.070,pi,0],[.697,1.876,0,-.40]]){
  parts.box(m.black,[0,y,z],[.536,.122,.012],.005,[tilt,turn,0,'YXZ']);
  const e=new T.Euler(tilt,turn,0,'YXZ'),o=new T.Vector3(0,0,.0072).applyEuler(e);
  parts.add(new T.PlaneGeometry(.52,.112),plates,[0,y+o.y,z+o.z],[tilt,turn,0,'YXZ']);
 }
 headlamps(parts,m,low);
 // Dark liners over the wheels and a floor, so no daylight shows through the arches.
 for(const s of [-1,1])for(const z of AXLES){
  const arc=x=>Array.from({length:15},(_,i)=>{const a=-.15+(pi+.3)*i/14;return [s*x,RADIUS+.012+ARCH*Math.sin(a),z+ARCH*Math.cos(a)]});
  parts.strip(m.floor,arc(.80),arc(.45));parts.box(m.floor,[s*.45,.42,z],[.03,.46,.74]);
 }
 parts.box(m.floor,[0,.21,0],[1.46,.05,1.70]);parts.box(m.floor,[0,.31,-1.40],[.86,.2,.8]);parts.box(m.floor,[0,.31,1.40],[.86,.2,.86]);
 parts.finish();furnish(cabin,m,low);
 let dash=null;
 if(!remote){
  const scuttle=new T.Mesh(new T.PlaneGeometry(1.26,.5),plain(0x25262a));scuttle.position.set(0,.66,-.88);chassis.add(scuttle);
  dash=audiInterior(chassis,spec,{letters:'TT',cut:tt.engine.limiter.cut,round:true});
 }
 contactShadow(group,[-2.08,1.94],.87,model);
 return {group,chassis,cabin,dash,wheels,lights,spec,rearView:2.05,paint:m.paint.color,street};
}
