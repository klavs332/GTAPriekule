import * as T from 'three';
import {finish} from './car-finish.js';
import {detail} from './bodywork.js';

// Surface distance from the centreline and height, in metres. The masks in
// touringWall and the perimeter of each recessed part use the same curves.
const kidney=[[.018,.596],[.016,.656],[.034,.69],[.121,.697],[.222,.696],[.292,.682],[.299,.652],[.278,.596],[.239,.561],[.165,.551],[.063,.552],[.033,.565]];
const head=[[.352,.574],[.362,.622],[.392,.679],[.45,.692],[.58,.699],[.70,.711],[.80,.727],[.875,.740],[.903,.735],[.899,.708],[.866,.664],[.805,.628],[.71,.602],[.60,.585],[.48,.567],[.395,.561]];
const side=[[.440,.240],[.452,.300],[.492,.330],[.60,.340],[.715,.343],[.766,.332],[.778,.29],[.757,.248],[.70,.232],[.56,.228]];
const inner=[[.324,.846],[.404,.853],[.524,.862],[.514,.688],[.413,.692],[.366,.706],[.336,.76]];
const outer=[[.531,.686],[.539,.771],[.551,.864],[.588,.888],[.701,.892],[.84,.884],[.935,.866],[1.0,.836],[1.034,.785],[1.034,.728],[1.004,.698],[.90,.688],[.728,.683]];

/** GLSL: how far a point `depth` behind the lens has moved from the surface point `p` (both in the units of p, metres). */
export const behind=`
 vec2 behind(vec2 p,float depth){
  vec3 X=-dFdx(vViewPosition),Y=-dFdy(vViewPosition),n=cross(X,Y),v=normalize(vViewPosition);
  n*=(dot(n,v)<0.?-1.:1.)/max(length(n),1e-12);
  vec3 o=(n-v/max(.34,dot(n,v)))*depth,a=cross(Y,n),b=cross(n,X);
  float d=dot(X,a);
  return abs(d)<1e-12?vec2(0.):dFdx(p)*(dot(a,o)/d)+dFdy(p)*(dot(b,o)/d);
 }
`;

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
  sh.fragmentShader='varying vec3 lens;uniform vec2 touringLights;\n'+sh.fragmentShader.replace('void main() {',behind+'void main() {').replace('#include <opaque_fragment>',`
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
     surface=mix(ball,silver*.5,smoothstep(.44,.49,d));
     surface+=day*.30*exp(-abs(d-.50)*70.);
     surface+=vec3(1.,.96,.89)*beam*3.1*exp(-d*d*6.);
    }
    if(k<1.5){
     // Black shroud, with the light guide as one thin frosted ring on it.
     float aa=min(.19,fwidth(d));
     float halo=1.-smoothstep(.022,.050+aa*.5,abs(d-.835));
     halo*=1.-smoothstep(.70,.86,p.y);
     surface=mix(surface,vec3(.012,.014,.017)*day+.03*scene,smoothstep(.60,.70,d));
     surface+=vec3(1.,.95,.86)*halo*(.40*day+1.6*beam);
    }
    outgoingLight=surface*(1.-smoothstep(.935,1.,d));
   }else if(k<3.5){
    float cut=.5+.5*cos((p.x-.28*p.y)*903.)*(1.-smoothstep(.002,.007,fwidth(p.x)));
    float edge=p.x-.35*(p.y-.66),prism=smoothstep(.762,.768,edge);
    vec2 bulb=(p-vec2(.822,.690))*vec2(30.,38.);
    vec3 corner=mix(silver*.6+day*.17,vec3(.89,.33,.05)*day,exp(-dot(bulb,bulb))*.8);
    outgoingLight=mix(.05*silver+.010*day,corner*(.55+.55*cut),prism);
    // Bright edge of the bezel where the indicator chamber begins, and the brow over both lamps.
    outgoingLight+=silver*.5*(1.-smoothstep(.002,.006,abs(edge-.762)));
    outgoingLight+=smoothstep(.678,.684,p.y-.16*(p.x-.48))*(1.-prism)*silver*.42;
   }else{
    // Ruby above, the clear band of the indicator and reversing lamp across both lenses, below it the light guides and the brake bulb.
    vec2 deep=p+behind(p,.035);
    float aa=max(.0012,fwidth(p.y)),out_=step(4.5,k);
    vec2 uv=p*vec2(140.,125.),fine=cos(uv*6.283)*(1.-smoothstep(vec2(.12),vec2(.51),fwidth(uv)));
    float lift=.006*smoothstep(.62,1.,p.x),y=p.y-lift,far=mix(.500,.985,out_),near=mix(.352,.556,out_);
    float ends=smoothstep(near-.002,near+.002,p.x)*(1.-smoothstep(far-.002,far+.002,p.x));
    float clearBand=smoothstep(.793-aa,.793+aa,y)*(1.-smoothstep(.828-aa,.828+aa,y))*ends;
    float seam=ends*max(1.-smoothstep(.001,.003+aa,abs(y-.793)),1.-smoothstep(.001,.003+aa,abs(y-.828)));
    float guide=abs(abs(mix(y,deep.y-lift,.3)-.738)-.020),bars=1.-smoothstep(.003,.009+aa,guide);
    vec2 cell=(deep-vec2(mix(.44,.70,out_),.738))*vec2(8.,20.);
    float spot=exp(-dot(cell,cell)),shade=mix(1.,.42,smoothstep(.700,.785,deep.y));
    vec3 ruby=vec3(.54,.004,.009)*day*(.26*shade+.26*bars+.12*sky);
    ruby=mix(ruby,vec3(.50,.004,.009)*day*(.24+.34*sky),smoothstep(.826,.832,y));
    ruby+=vec3(1.,.02,.007)*(beam*(.10+.62*bars)+brake*(.34+1.7*spot)*out_*(1.-smoothstep(.786,.795,y)));
    float mirror=.34+.42*smoothstep(.822,.796,deep.y-lift)+.10*fine.x;
    vec3 c=mix(ruby*(1.+.10*fine.x+.12*fine.y),mix(vec3(.80,.83,.86),vec3(.55,.33,.29),out_)*day*mirror+vec3(.5,.02,.01)*brake*.12,clearBand);
    float skim=pow(1.-clamp(dot(geometryViewDir,normal),0.,1.),4.);
    outgoingLight=rollOff(c*(1.-.65*seam)+scene*(.05+.35*skim));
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
 const low=detail.grid<1,{dark,frame}=mats;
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
  duct([[1.034,-7],[1.018,4],[.971,4],[.921,-10]],dark);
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
