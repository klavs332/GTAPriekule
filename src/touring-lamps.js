import * as T from 'three';
import {finish} from './car-finish.js';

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

// Each row describes a closed cross section.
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

// The two LCI guides run across both halves of each lamp and rise around
// the wing. The reversing lamp lives only on the tailgate. Sample the
// reflector behind the glass so its position changes with the viewer.
const tail=`
 float x=abs(carPoint.x),y=carPoint.y,z=carPoint.z;
 float day=clamp(irradiance.g*.64,.025,1.);
 float brake=smoothstep(.25,1.,touringLights.x),beam=smoothstep(.13,.96,touringLights.y);
 vec2 p=vec2(x+.48*max(0.,2.22-z),y),deep=p+behind(p,.026);
 vec2 uv=p*vec2(152.,139.),fine=cos(uv*6.283)*(1.-smoothstep(vec2(.12),vec2(.51),fwidth(uv)));
 float seam=x-.603-.16*(y-.74);
 float wing=smoothstep(-.004,.004,seam);
 float aa=max(.001,fwidth(y)),rise=smoothstep(.706,.837,p.x);
 float h=mix(p.y,deep.y,.23)-.012*rise-.033*rise*rise;
 float ends=smoothstep(.422,.465,p.x)*(1.-smoothstep(.793,.839,p.x));
 float bars=(1.-smoothstep(.005,.009+aa,abs(abs(h-.791)-.0165)))*ends;
 float prism=smoothstep(.457,.463,x)*(1.-smoothstep(.576,.582,x))*(1.-wing);
 float reverse=prism*(1.-smoothstep(.008,.011+aa,abs(y-.852)));
 vec2 cell=(deep-vec2(.709,.776))*vec2(13.,24.);
 float spot=exp(-dot(cell,cell)),shelf=smoothstep(.823,.841,h);
 vec3 ray=inverseTransformDirection(reflect(-geometryViewDir,normal),viewMatrix);
 vec3 scene=incident(ray,1.56);
 float sky=smoothstep(-.19,.25,ray.y);
 vec3 ruby=vec3(.69,.005,.009)*day*(.10+.26*bars+.091*sky+.118*shelf+.17*spot);
 vec2 led=(deep-vec2(.669,.87))*vec2(12.,23.);
 float diode=smoothstep(.48,.84,cos(led.x*31.)*cos(led.y*11.));
 ruby+=vec3(.63,.078,.02)*day*exp(-dot(led,led))*(.21+.73*diode)*wing;
 ruby*=1.+.129*fine.x+.148*fine.y;
 ruby+=vec3(1.,.049,.016)*beam*(.011+1.24*bars);
 ruby+=vec3(1.,.016,.005)*brake*(.058+2.31*spot)*wing*(1.-shelf);
 vec3 mirror=vec3(.87,.914,.97)*day*(.27+.38*(1.-smoothstep(.84,.856,y))+.14*fine.x);
 mirror+=vec3(2.4,2.3,1.98)*touringLights.z;
 vec3 c=mix(ruby,mirror,reverse);
 c*=.14+.86*smoothstep(.0012,.003+aa,abs(seam));
 if(y>1.2)c=vec3(.15*day+1.89*brake,.003,.004);
 float skim=pow(1.-clamp(dot(geometryViewDir,normal),0.,1.),4.);
 outgoingLight=rollOff(c+scene*(.058+.31*skim));
`;

// Before the facelift: a plain red cover, and across the top of it a clear band. On the wing it is the indicator,
// on the tailgate the reversing lamp. No light guides: a bulb glows behind each field.
const older=tail.slice(0,tail.indexOf(' float ends='))+`
 float inner=smoothstep(.470,.476,x);
 float band=smoothstep(.818,.821+aa,y)*(1.-smoothstep(.853,.856+aa,y))*mix(inner,1.,wing);
 vec3 ray=inverseTransformDirection(reflect(-geometryViewDir,normal),viewMatrix);
 vec3 scene=incident(ray,1.56);
 float sky=smoothstep(-.19,.25,ray.y),ribs=.5+.5*cos(deep.x*420.)*(1.-smoothstep(.001,.006,fwidth(deep.x)));
 vec2 a=(deep-vec2(.70,.775))*vec2(12.,20.),b=(deep-vec2(.545,.775))*vec2(11.,22.);
 float outer=exp(-dot(a,a)),near=exp(-dot(b,b));
 vec3 ruby=vec3(.66,.006,.010)*day*(.17+.10*sky+.10*ribs+.13*outer+.07*near);
 ruby*=1.+.10*fine.x+.12*fine.y;
 ruby+=vec3(1.,.020,.008)*beam*(.10+.62*outer*wing+.50*near*(1.-wing));
 ruby+=vec3(1.,.016,.005)*brake*(.10+2.4*outer*wing);
 vec3 pale=mix(vec3(.80,.85,.90),vec3(.86,.70,.66),wing)*day*(.20+.17*ribs+.13*sky)*mix(1.,.72,wing);
 pale+=vec3(2.4,2.3,1.98)*touringLights.z*(1.-wing);
 vec3 c=mix(ruby,pale,band);
 c*=.14+.86*smoothstep(.0012,.003+aa,abs(seam));
 if(y>1.2)c=vec3(.15*day+1.89*brake,.003,.004);
 float skim=pow(1.-clamp(dot(geometryViewDir,normal),0.,1.),4.);
 outgoingLight=rollOff(c+scene*(.058+.31*skim));
`;

// Both projector bowls and the round fog light use their own local axes.
const bowls=`
 float x=abs(carPoint.x),y=carPoint.y;
 float day=clamp(irradiance.g*.64,.025,1.),beam=smoothstep(.13,.96,touringLights.y);
 bool fog=y<.49,outer=x>.58;
 vec2 p=fog?(vec2(x,y)-vec2(.719,.34))/.035:outer?
  (vec2(x,y)-vec2(.649,.654))/vec2(.066,.06):(vec2(x,y)-vec2(.516,.639))/.057;
 float d=length(p),a=atan(p.y,p.x+.00001);
 float cuts=cos(a*32.)*(1.-smoothstep(.012,.091,fwidth(a)));
 vec3 surface=outgoingLight*(.86+.25*cuts)+day*.11*smoothstep(-.13,.53,-p.y);
 if(!fog&&d<1.12){
  if(outer){
   vec3 ball=vec3(.019,.033,.059)*day+.19*outgoingLight;
   ball+=day*.82*exp(-155.*dot(p-vec2(.17,.24),p-vec2(.17,.24)));
   surface=mix(ball,surface,smoothstep(.48,.54,d));
   surface+=vec3(1.,.96,.89)*beam*3.1*exp(-d*d*6.);
  }
  float halo=1.-smoothstep(.036,.073+min(.19,fwidth(d))*.5,abs(d-.81));
  halo*=1.-smoothstep(.70,.86,p.y);
  surface=mix(surface,.035*outgoingLight+.013*day,smoothstep(.60,.72,d));
  surface+=vec3(1.,.95,.86)*halo*(.86*day+3.1*beam);
 }
 outgoingLight=surface;
`;

export function touringLamps(mats,lights,pfl){
 for(const [role,code] of [['tail',pfl?older:tail],['reflector',bowls]]){
  const m=finish(mats[role],'alloy'),before=m.onBeforeCompile;
  m.name=role==='tail'?'E91 optics':'E91 projectors';
  m.customProgramCacheKey=()=>'e91-'+role+(pfl?'-pfl':'');
  m.onBeforeCompile=(sh,r)=>{
   before.call(m,sh,r);
   sh.uniforms.touringLights=lights;
   sh.fragmentShader='uniform vec3 touringLights;\n'+sh.fragmentShader.replace('void main() {',behind+'void main() {')
    .replace('#include <opaque_fragment>',`{ ${code} }\n#include <opaque_fragment>`);
  };
 }
}
