import * as T from 'three';
import {finish} from './car-finish.js';
import {detail} from './bodywork.js';

// Surface distance from the centreline and height, in metres. The masks in
// touringWall and the perimeter of each recessed part use the same curves.
const kidney=[[.012,.618],[.013,.661],[.03,.684],[.083,.698],[.219,.709],[.304,.703],[.336,.688],[.34,.653],[.32,.594],[.279,.555],[.20,.541],[.085,.54],[.035,.55],[.017,.568]];
const head=[[.391,.561],[.406,.604],[.453,.685],[.479,.691],[.571,.694],[.707,.709],[.813,.722],[.949,.728],[.991,.724],[.962,.688],[.9,.63],[.826,.595],[.721,.577],[.558,.566],[.431,.556]];
const side=[[.343,.225],[.376,.267],[.445,.313],[.535,.335],[.686,.344],[.802,.351],[.834,.344],[.832,.303],[.793,.252],[.718,.232],[.548,.222],[.383,.219]];
// The split follows the edge of the opening rear hatch, tapering toward the bumper.
const inner=[[.397,.825],[.439,.831],[.605,.859],[.616,.859],[.613,.838],[.592,.756],[.576,.692],[.57,.687],[.523,.687],[.478,.7],[.438,.74]];
const outer=[[.59,.687],[.586,.694],[.602,.756],[.624,.84],[.638,.895],[.67,.905],[.742,.899],[.812,.881],[.915,.842],[.996,.777],[1.048,.705],[1.047,.688],[.936,.681],[.719,.684]];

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
  A.line(path,'#090c0e',.004,.12,{soft:true,close:true});
 }
}

// One material batch covers six reflector bowls, corner prisms and the
// four separate red lenses. Coordinates are local to the individual optics.
function optics(lights){
 const m=finish(new T.MeshPhongMaterial({side:T.DoubleSide,shininess:112}),'alloy');
 m.name='E91 optics';m.defines={NO_SNOW:1};
 const before=m.onBeforeCompile;
 m.customProgramCacheKey=()=>'touring-optics';
 m.onBeforeCompile=(sh,r)=>{
  before.call(m,sh,r);
  sh.uniforms.touringLights=lights;
  sh.vertexShader='attribute vec3 optic;varying vec3 lens;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nlens=optic;');
  sh.fragmentShader='varying vec3 lens;uniform vec3 touringLights;\n'+sh.fragmentShader.replace('void main() {',behind+'void main() {').replace('#include <opaque_fragment>',`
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
     float halo=1.-smoothstep(.036,.073+aa*.5,abs(d-.805));
     halo*=1.-smoothstep(.70,.86,p.y);
     surface=mix(surface,vec3(.012,.014,.017)*day+.03*scene,smoothstep(.60,.70,d));
     surface+=vec3(1.,.95,.86)*halo*(.66*day+2.65*beam);
    }
    outgoingLight=surface*(1.-smoothstep(.935,1.,d));
   }else if(k<3.5){
    float cut=.5+.5*cos((p.x-.28*p.y)*903.)*(1.-smoothstep(.002,.007,fwidth(p.x)));
    float edge=p.x-.34*(p.y-.66),prism=smoothstep(.755,.762,edge);
    vec2 bulb=(p-vec2(.842,.666))*vec2(30.,38.);
    float facet=.5+.5*cos(p.y*756.)*(1.-smoothstep(.002,.006,fwidth(p.y)));
    vec3 corner=mix(silver*(.31+.52*facet)+day*.071,vec3(.89,.33,.05)*day,exp(-dot(bulb,bulb))*.42);
    outgoingLight=mix(.05*silver+.010*day,corner*(.55+.55*cut),prism);
    // Bright edge of the bezel where the indicator chamber begins, and the brow over both lamps.
    outgoingLight+=silver*.5*(1.-smoothstep(.002,.006,abs(edge-.755)));
    outgoingLight+=smoothstep(.672,.679,p.y-.075*(p.x-.48))*(silver*.8+.25*day);
   }else{
    // Two red LCI guides turn up at the wing. Only the hatch contains
    // a clear reversing prism. The brake cells sit behind the outer lens.
    vec2 deep=p+behind(p,.027);
    float aa=max(.001,fwidth(p.y)),wing=step(4.5,k);
    vec2 uv=p*vec2(152.,139.),fine=cos(uv*6.283)*(1.-smoothstep(vec2(.12),vec2(.51),fwidth(uv)));
    float rise=smoothstep(.71,.875,p.x);
    float y=mix(p.y,deep.y,.24)-.012*rise-.033*rise*rise;
    float ends=smoothstep(.424,.455,p.x)*(1.-smoothstep(.825,.889,p.x));
    float bars=(1.-smoothstep(.005,.009+aa,abs(abs(y-.761)-.0165)))*ends;
    float stripe=p.y-.092*(p.x-.46);
    float prism=smoothstep(.447,.454,p.x)*(1.-smoothstep(.557,.564,p.x))*(1.-wing);
    float clearBand=prism*(1.-smoothstep(.009,.012+aa,abs(stripe-.801)));
    float edge=prism*(1.-smoothstep(.001,.003+aa,abs(abs(stripe-.801)-.014)));
    vec2 cell=(deep-vec2(.714,.741))*vec2(11.,23.);
    float spot=exp(-dot(cell,cell)),shelf=smoothstep(.804,.82,y);
    vec3 ruby=vec3(.66,.006,.012)*day*(.123+.205*bars+.082*sky+.11*shelf+.105*spot);
    vec2 led=(deep-vec2(.683,.828))*vec2(13.,29.);
    float diode=smoothstep(.48,.84,cos(led.x*26.)*cos(led.y*9.));
    ruby+=vec3(.5,.054,.021)*day*exp(-dot(led,led))*(.2+.65*diode)*wing;
    ruby*=1.+.129*fine.x+.148*fine.y;
    ruby+=vec3(1.,.058,.026)*beam*(.019+1.24*bars);
    ruby+=vec3(1.,.016,.005)*brake*(.058+2.31*spot)*wing*(1.-shelf);
    vec3 mirror=vec3(.87,.914,.97)*day*(.27+.38*(1.-smoothstep(.79,.815,stripe))+.14*fine.x);
    mirror+=vec3(2.4,2.3,1.98)*touringLights.z;
    vec3 c=mix(ruby,mirror,clearBand);
    float skim=pow(1.-clamp(dot(geometryViewDir,normal),0.,1.),4.);
    outgoingLight=rollOff(c*(1.-.7*edge)+scene*(.064+.31*skim));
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
 const low=detail.grid<1,{dark,frame,black}=mats;
 const clear=finish(new T.MeshPhongMaterial({color:0x82919c,side:T.DoubleSide,transparent:true,opacity:.185,depthWrite:false,shininess:220}),'clear');
 clear.defines={NO_SNOW:1};clear.forceSinglePass=true;
 const lens=optics(lights);
 const initial=mats.tailstrip.onBeforeCompile;
 mats.tailstrip.customProgramCacheKey=()=>'touring-stop';
 mats.tailstrip.onBeforeCompile=(sh,r)=>{
  initial.call(mats.tailstrip,sh,r);
  sh.uniforms.touringLights=lights;
  sh.fragmentShader='uniform vec3 touringLights;\n'+sh.fragmentShader.replace('#include <opaque_fragment>','outgoingLight+=vec3(1.7,.036,.011)*smoothstep(.25,1.,touringLights.x);\n#include <opaque_fragment>');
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
  const grille=form(kidney,.166,.624);
  grille([[1.042,-6],[1.021,8],[.99,13],[.93,11],[.898,3],[.89,-9]],frame);
  grille([[.893,-7],[.872,-41],[0,-51]],dark);
  // Upright fins have a bright narrow leading edge and a deep black return.
  for(let i=0;i<12;i++){
   const s=.032+.026*i,u=(s-.17)/.15;
   const lo=.544+.015*u*u+.051*Math.max(0,u)**3,hi=.705-.023*u*u+.008*u;
   const row=(x,d)=>[lo,(lo+hi)*.5,hi].map((y,j)=>at(s+x+(j===2?.007:0),y,d+(j===1?.003:0)));
   const a=row(-.002,0),b=row(.002,0);
   parts.strip(frame,a,b);parts.strip(dark,row(-.006,-.035),a);parts.strip(dark,b,row(.006,-.035));
  }
  const lamp=form(head,.657,.637);
  lamp([[1.026,-14],[1.006,5],[.975,4],[.954,-13]],dark);
  lamp([[.97,-7],[.92,-18],[.88,-55],[.66,-69],[.31,-72],[0,-71]],lens,3);
  lamp([[.995,4],[.93,8],[.68,11],[.38,11],[0,11]],clear);
  const duct=form(side,.575,.276);
  duct([[1.034,-7],[1.018,4],[.971,4],[.921,-10]],dark);
  duct([[.943,-7],[.915,-34],[.61,-57],[0,-66]],dark);
  for(const y of [.249,.278]){
   const row=(d,h)=>Array.from({length:7},(_,i)=>at(.391+i*.051,y+h+i*.002,d));
   parts.strip(black,row(-.027,.007),row(.002,0));parts.strip(y>.26?frame:black,row(.002,0),row(.002,-.006));
  }
  for(const [id,s,y,rx,ry] of [[0,.506,.632,.07,.061],[1,.659,.645,.079,.065],[2,.749,.295,.052,.044]]){
   const section=low?[[0,14],[.47,20],[.59,7],[.79,4],[.91,5],[1,17],[1,56]]:
    [[0,12],[.3,14],[.45,22],[.5,9],[.58,5],[.68,9],[.79,5],[.84,4],[.91,5],[1,17],[1,56]];
   const n=low?18:32;
   const rows=section.map(([r,d])=>Array.from({length:n},(_,i)=>{
    const a=2*Math.PI*i/n,u=r*Math.cos(a),v=r*Math.sin(a),p=at(s+rx*u,y+ry*v,0);
    p[2]+=d*.001;return [...p,u,v];
   }));
   parts.add(loft(rows,id),lens);
  }
  for(const [path,id,x] of [[inner,4,.516],[outer,5,.752]]){
   const lamp=form(path,x,.766,true);
   lamp([[1.014,-8],[1.003,3],[.985,4],[.963,-8]],dark);
   lamp([[.981,3],[.91,6],[.74,9],[.55,11],[.35,12],[.15,13],[0,13]],lens,id);
  }
 }
}
