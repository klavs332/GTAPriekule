import * as T from 'three';
import {finish} from './car-finish.js';
import {detail} from './bodywork.js';

// Surface distance from the centreline and height, in metres. The masks in
// touringWall and the perimeter of each recessed part use the same curves.
const kidney=[[.018,.596],[.016,.656],[.034,.69],[.121,.697],[.222,.696],[.292,.682],[.299,.652],[.278,.596],[.239,.561],[.165,.551],[.063,.552],[.033,.565]];
const head=[[.35,.565],[.37,.608],[.405,.679],[.454,.686],[.59,.693],[.727,.706],[.856,.735],[.952,.75],[.946,.727],[.907,.678],[.853,.635],[.782,.612],[.629,.586],[.465,.567]];
const side=[[.416,.23],[.477,.292],[.532,.324],[.666,.341],[.751,.341],[.775,.317],[.76,.267],[.709,.235],[.626,.225],[.456,.222]];
const inner=[[.324,.846],[.404,.853],[.524,.862],[.514,.688],[.413,.694],[.381,.713],[.346,.786]];
const outer=[[.531,.686],[.539,.771],[.551,.864],[.591,.895],[.701,.9],[.848,.883],[.968,.852],[1.058,.806],[1.108,.737],[1.105,.697],[.923,.689],[.728,.683]];

export function apertures(A,L){
 for(const [loop,rear] of [[kidney,false],[head,false],[side,false],[inner,true],[outer,true]]){
  const path=rear?loop.map(([s,y])=>[L-s,y]):loop;
  // The coachwork's glass mask lets the actual recess show through.
  A.fill(path,'#07090d',1,{soft:true});
  A.line(path,'#090c0e',.006,.12,{soft:true,close:true});
 }
}

// One material batch covers six reflector bowls, corner prisms and the
// four separate red lenses. Coordinates are local to the individual optics.
function optics(lights){
 const m=finish(new T.MeshPhongMaterial({side:T.DoubleSide,shininess:112}),'alloy');
 m.defines={NO_SNOW:1};
 const before=m.onBeforeCompile;
 m.customProgramCacheKey=()=>'touring-optics';
 m.onBeforeCompile=(sh,r)=>{
  before.call(m,sh,r);
  sh.uniforms.touringLights=lights;
  sh.vertexShader='attribute vec3 optic;varying vec3 lens;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nlens=optic;');
  sh.fragmentShader='varying vec3 lens;uniform vec2 touringLights;\n'+sh.fragmentShader.replace('#include <opaque_fragment>',`
   float k=lens.z;
   vec2 p=lens.xy;
   float beam=smoothstep(.13,.96,touringLights.y);
   float brake=smoothstep(.25,1.,touringLights.x);
   float day=clamp(irradiance.g*.64,.025,1.);
   vec3 ray=inverseTransformDirection(reflect(-geometryViewDir,normal),viewMatrix);
   vec3 scene=incident(ray,2.4);
   float sky=smoothstep(-.19,.25,ray.y);
   vec3 silver=vec3(.94,.97,1.)*day*(.041+.35*sky)+.35*scene;
   if(k<2.5){
    float d=length(p),a=atan(p.y,p.x+.00001);
    float cuts=cos(a*32.)*(1.-smoothstep(.012,.091,fwidth(a)));
    vec3 surface=silver*(.71+.27*cuts)+day*.21*smoothstep(-.13,.53,-p.y);
    if(k>.5&&k<1.5){
     vec3 ball=vec3(.026,.043,.071)*day+.19*scene;
     ball+=day*.85*exp(-155.*dot(p-vec2(.17,.24),p-vec2(.17,.24)));
     surface=mix(ball,silver,smoothstep(.44,.49,d));
     surface+=day*.35*exp(-abs(d-.54)*63.);
     surface+=vec3(1.,.96,.89)*beam*3.1*exp(-d*d*6.);
    }
    if(k<1.5){
     float aa=min(.19,fwidth(d));
     float halo=1.-smoothstep(.031,.084+aa*.35,abs(d-.824));
     halo*=1.-smoothstep(.68,.81,p.y);
     surface*=.37+.63*(1.-smoothstep(.62,.79,d));
     surface+=vec3(1.,.927,.78)*halo*(.21*day+1.6*beam);
    }
    outgoingLight=surface*(1.-smoothstep(.935,1.,d));
   }else if(k<3.5){
    float cut=.5+.5*cos((p.x-.28*p.y)*903.)*(1.-smoothstep(.002,.007,fwidth(p.x)));
    float prism=smoothstep(.71,.775,p.x);
    vec2 bulb=(p-vec2(.808,.667))*32.;
    vec3 corner=mix(silver+day*.22,vec3(.89,.36,.069)*day,exp(-dot(bulb,bulb))*.73);
    outgoingLight=mix(.047*silver+.009*day,corner*(.57+.57*cut),prism);
    float brow=smoothstep(.665,.685,p.y-.16*(p.x-.48));
    outgoingLight+=brow*silver*.53;
   }else{
    // LCI Touring: fine ruby light guides, separate inboard clear insert,
    // a darker turn signal lens at the top and the brake bulb beneath it.
    vec2 uv=p*vec2(276.,219.);
    vec2 cut=cos(uv*6.283)*(1.-smoothstep(vec2(.12),vec2(.51),fwidth(uv)));
    float lensCuts=.95+.15*cut.x+.19*cut.y;
    float y=p.y-.023*smoothstep(.48,.83,p.x);
    float band=abs(abs(y-.743)-.023);
    float bars=1.-smoothstep(.005,.011+.38*fwidth(y),band);
    vec2 cell=(p-vec2(.693,.755))*vec2(10.,19.);
    float spot=exp(-dot(cell,cell));
    vec3 ruby=vec3(1.,.013,.018)*day*(.35+.19*bars+.16*spot);
    ruby*=1.-.53*smoothstep(.79,.829,y);
    ruby+=vec3(1.,.02,.007)*(beam*.48*bars+brake*(.28+1.65*spot)*step(4.5,k));
    float white=1.-smoothstep(.86,1.,max(abs((p.x-.432)/.071),abs((p.y-.815)/.014)));
    outgoingLight=mix(ruby,day*vec3(.65,.66,.68),white)*lensCuts+.068*scene;
   }
   #include <opaque_fragment>
  `);
 };
 return m;
}

// Each row describes a closed cross section. Alongside position, store local
// radial coordinates for a reflector or arc length for a ribbed lens.
export function loft(rows,tag){
 const pos=[],coords=[],index=[],n=rows[0].length;
 for(const row of rows)for(const p of row){
  pos.push(p[0],p[1],p[2]);
  if(tag!=null)coords.push(p[3],p[4],tag);
 }
 const distinct=(a,b)=>pos[a*3]!==pos[b*3]||pos[a*3+1]!==pos[b*3+1]||pos[a*3+2]!==pos[b*3+2];
 for(let k=1;k<rows.length;k++)for(let i=0;i<n;i++){
  const a=k*n+i,b=k*n+(i+1)%n;
  if(distinct(a-n,b-n))index.push(a-n,b-n,a);
  if(distinct(a,b))index.push(b-n,b,a);
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 if(tag!=null)g.setAttribute('optic',new T.Float32BufferAttribute(coords,3));
 g.setIndex(index);g.computeVertexNormals();return g;
}

export function touringLamps(parts,mats,body,lights){
 const low=detail.grid<1,{paint,dark,frame}=mats;
 const clear=finish(new T.MeshPhongMaterial({color:0x82919c,side:T.DoubleSide,transparent:true,opacity:.185,depthWrite:false,shininess:220}),'clear');
 clear.defines={NO_SNOW:1};clear.forceSinglePass=true;
 const lens=optics(lights);
 const initial=mats.tailstrip.onBeforeCompile;
 mats.tailstrip.customProgramCacheKey=()=>'touring-stop';
 mats.tailstrip.onBeforeCompile=(sh,r)=>{
  initial.call(mats.tailstrip,sh,r);
  sh.uniforms.touringLights=lights;
  sh.fragmentShader='uniform vec2 touringLights;\n'+sh.fragmentShader.replace('#include <opaque_fragment>','outgoingLight+=vec3(1.7,.036,.011)*smoothstep(.25,1.,touringLights.x);\n#include <opaque_fragment>');
 };
 for(const sign of [-1,1]){
  const at=(s,y,d,rear=false)=>{
   const p=body.surf(rear?body.length-s:s,y,d);
   return [sign*p[0],y,p[2]];
  };
  const form=(loop,cx,cy,rear=false)=>{
   const curve=new T.CatmullRomCurve3(loop.map(([s,y])=>new T.Vector3(s,y,0)),true);
   const path=curve.getPoints(loop.length*(low?2:3)).slice(0,-1);
   return (profile,m,tag)=>parts.add(loft(profile.map(([scale,d])=>path.map(p=>{
    const s=cx+(p.x-cx)*scale,y=cy+(p.y-cy)*scale;
    return [...at(s,y,d*.001,rear),s,y];
   })),tag),m);
  };
  const grille=form(kidney,.15,.624);
  grille([[1.052,-6],[1.027,8],[.99,13],[.93,11],[.898,3],[.89,-9]],frame);
  grille([[.893,-7],[.872,-41],[0,-51]],dark);
  // Upright fins have a bright narrow leading edge and a deep black return.
  for(let i=0;i<11;i++){
   const s=.032+.024*i,u=(s-.153)/.134;
   const lo=.55+.023*u*u+.035*Math.max(0,u)**3,hi=.695-.018*u*u;
   const row=(x,d)=>[lo,(lo+hi)*.5,hi].map((y,j)=>at(s+x+(j===2?.007:0),y,d+(j===1?.003:0)));
   const a=row(-.002,0),b=row(.002,0);
   parts.strip(frame,a,b);parts.strip(dark,row(-.006,-.035),a);parts.strip(dark,b,row(.006,-.035));
  }
  const lamp=form(head,.643,.648);
  lamp([[1.026,-14],[1.006,5],[.975,4],[.954,-13]],dark);
  lamp([[.97,-7],[.92,-18],[.88,-55],[.66,-69],[.31,-72],[0,-71]],lens,3);
  lamp([[.995,4],[.93,8],[.68,11],[.38,11],[0,11]],clear);
  const duct=form(side,.61,.279);
  duct([[1.034,-7],[1.018,5],[.971,5],[.921,-10]],paint);
  duct([[.943,-7],[.915,-34],[.61,-57],[0,-66]],dark);
  for(const y of [.249,.278]){
   const row=(d,h)=>Array.from({length:7},(_,i)=>at(.436+i*.038,y+h+i*.001,d));
   parts.strip(mats.black,row(-.025,.007),row(.004,0));parts.strip(mats.black,row(.004,0),row(.004,-.006));
  }
  for(const [id,s,y,rx,ry] of [[0,.482,.624,.064,.053],[1,.65,.645,.075,.058],[2,.706,.293,.051,.041]]){
   const section=low?[[0,14],[.47,20],[.59,7],[.79,4],[.91,5],[1,17],[1,56]]:
    [[0,12],[.3,14],[.45,22],[.5,9],[.58,5],[.68,9],[.79,5],[.84,4],[.91,5],[1,17],[1,56]];
   const n=low?18:32;
   const rows=section.map(([r,d])=>Array.from({length:n},(_,i)=>{
    const a=2*Math.PI*i/n,u=r*Math.cos(a),v=r*Math.sin(a),p=at(s+rx*u,y+ry*v,0);
    p[2]+=d*.001;return [...p,u,v];
   }));
   parts.add(loft(rows,id),lens);
  }
  for(const [path,id,x] of [[inner,4,.434],[outer,5,.795]]){
   const lamp=form(path,x,.775,true);
   lamp([[1.025,-8],[1.005,3],[.977,4],[.959,-8]],dark);
   lamp([[.981,3],[.91,6],[.74,9],[.55,11],[.35,12],[.15,13],[0,13]],lens,id);
  }
 }
}
