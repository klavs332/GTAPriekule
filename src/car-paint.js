// Paint, glass, chrome and plastic of the cars with ultra graphics. Each is made of what a real one
// has: a clear coat that mirrors the street sharply and more at a low angle, below it metal flakes
// that spread the light of the sun and the sky, and the colour itself. GLSL only, used by
// car-finish.js and bodywork.js. The street comes from street-mirror.js through incident(r,blur).
import * as T from 'three';
import {winter,december,showers} from './season.js';
import {plus} from './device.js';
import {RAIN} from './gloom.js';

// At driving angles a pane reflects off both faces. Use the two polarisations of the
// Fresnel equations, then sum internal reflections for glass (paint has one interface).
const polish=`
 float dielectric(float nv,float ior){
  float g=sqrt(ior*ior+nv*nv-1.);
  float s=(nv-g)/(nv+g),p=(ior*ior*nv-g)/(ior*ior*nv+g);
  return .5*(s*s+p*p);
 }
 // The lamp loops in night.js already know the light that reaches this spot, shadows included.
 vec3 lampGlint=vec3(0.);
 void catchLamp(IncidentLight lamp,vec3 n,vec3 v,float width){
  vec3 h=lamp.direction+v;
  float nh=clamp(dot(n,h)*inversesqrt(max(1.e-6,dot(h,h))),0.,1.);
  lampGlint+=lamp.color*smoothstep(0.,.16,dot(n,lamp.direction))*(.008*lobe(nh,width)+.005*lobe(nh,.19));
 }
`;

// Beads fixed to the car. A tilted lattice cuts round drops of different sizes on each
// panel, including vertical glass. Fade before the smallest ones flicker in motion.
const beads=plus&&showers?`
 vec3 rainBeads(vec3 base,vec3 p,vec3 n,vec3 v,float foot){
  float film=nightState[${RAIN}].y;
  if(film<=0.)return base;
  vec3 q=reflect(p,normalize(vec3(.41,.72,.56)))*72.;
  vec3 dx=dFdx(q),dy=dFdy(q);
  vec3 x=dFdx(-vViewPosition)*mat3(viewMatrix),y=dFdy(-vViewPosition)*mat3(viewMatrix);
  float wet=film*smoothstep(-.38,.22,n.y)*(1.-smoothstep(.0016,.008,foot));
  if(wet<=0.)return base;
  vec3 cell=floor(q);
  vec3 d=fract(q)-.5-(vec3(speck3(cell),speck3(cell+19.),speck3(cell+41.))-.5)*.4;
  float radius=mix(.13,.29,speck3(cell+67.)),edge=clamp(foot*24.,.01,.22);
  float cover=wet*(1.-smoothstep(radius-edge,radius+edge,length(d)));
  if(cover<=0.)return base;
  // Carry the slope from the car to the world using the two pixel tangents.
  vec3 a=cross(y,n),b=cross(n,x);
  vec3 slope=(a*dot(d,dx)+b*dot(d,dy))*sign(dot(x,a))/max(1.e-9,abs(dot(x,a))*72.*radius);
  vec3 ray=reflect(-v,normalize(n+slope*.78));
  vec3 crown=skyBeam*.085*smoothstep(-.05,.48,ray.y);
  return mix(base,base*.57+crown,cover);
 }`:'';

export const surfaceShader=`
 vec3 sunBeam=vec3(0.),skyBeam=vec3(0.); // light of the sun (black in the shade) and of the sky on this very spot
 float speck3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
 float grime3(vec3 p){
  vec3 i=floor(p),f=fract(p);f*=f*(3.-2.*f);
  return mix(mix(mix(speck3(i),speck3(i+vec3(1,0,0)),f.x),mix(speck3(i+vec3(0,1,0)),speck3(i+vec3(1,1,0)),f.x),f.y),
   mix(mix(speck3(i+vec3(0,0,1)),speck3(i+vec3(1,0,1)),f.x),mix(speck3(i+vec3(0,1,1)),speck3(i+vec3(1,1,1)),f.x),f.y),f.z);
 }
 float lobe(float nh,float a){float a2=a*a,d=nh*nh*(a2-1.)+1.;return a2/(3.1416*d*d);}
 ${plus?polish+beads:''}
 /** All the light that falls on a surface facing n. */
 vec3 daylightHere(vec3 n){
  #if NUM_DIR_LIGHTS > 0
   return (skyBeam+sunBeam*max(0.,dot(n,inverseTransformDirection(directionalLights[0].direction,viewMatrix))))*.3183;
  #else
   return skyBeam*.3183;
  #endif
 }
 /** Glint of the sun on a surface of roughness a, widened where the normal turns within a pixel. */
 vec3 sunGlint(vec3 n,vec3 v,float a){
  #if NUM_DIR_LIGHTS > 0
   vec3 l=inverseTransformDirection(directionalLights[0].direction,viewMatrix),h=normalize(l+v);
   float turn=length(fwidth(n));a=min(.5,sqrt(a*a+turn*turn*.3));
   return sunBeam*lobe(max(0.,dot(n,h)),a)*smoothstep(0.,.12,dot(n,l));
  #else
   return vec3(0.);
  #endif
 }
 /** Dust of the road, thrown up from below: 0 clean, 1 covered. p in the car, metres above the road. */
 float roadDust(vec3 p){
  float low=1.-smoothstep(.16,.62,p.y);
  if(low<=0.)return 0.;
  float cloud=grime3(p*vec3(5.,9.,3.1))*.6+grime3(p*vec3(17.,31.,11.))*.4;
  return low*low*smoothstep(.12,.85,cloud+low*.35)*${winter?'.62':december?'.45':'.22'};
 }
 const vec3 DUST=${winter?'vec3(.36,.37,.38)':december?'vec3(.20,.185,.165)':'vec3(.235,.205,.165)'};
 /** tint: the colour, lit: the same in the light, p: place on the car in metres, n and v: world directions,
  * shut: how closed in the spot is, 0..1. */
 vec3 paintwork(vec3 tint,vec3 lit,vec3 p,vec3 n,vec3 v,float shut){
  float foot=length(fwidth(p));
  // White, yellow, orange and other bright colours are plain, the rest is metallic.
  float most=max(tint.r,max(tint.g,tint.b)),hue=most-min(tint.r,min(tint.g,tint.b));
  float metal=1.-.85*max(smoothstep(.54,.66,most),smoothstep(.24,.42,hue));
  float nv=clamp(dot(n,v),0.,1.);
  // Orange peel: the clear coat is never quite flat. Gone before it could shimmer.
  float peel=1.-smoothstep(.0005,.0024,foot);
  vec3 coat=n;
  if(peel>0.){vec3 q=p*165.;coat=normalize(n+peel*.011*(vec3(grime3(q),grime3(q+19.),grime3(q+41.))-.5));}
  vec3 r=reflect(-v,coat);
  float fresnel=${plus?'dielectric(nv,1.54)':'.045+.955*pow(1.-nv,5.)'};
  // Under the sills and in the gaps the car sees only itself and its own shadow on the road.
  float under=(1.-smoothstep(-.75,.02,r.y))*(1.-smoothstep(.10,.75,p.y));
  float open=(1.-.8*shut)*(1.-.72*under);
  // The flakes gather light from around the mirror direction and look darker from the side.
  vec3 wide=incident(normalize(r+n*.35),5.3);
  float flop=.42+.58*nv;
  vec3 flakes=tint*(wide*.62*open+sunGlint(n,v,.30)*.34);
  ${plus?`// A second, narrower reflection in the metal grains under the clear coat.
  vec3 satin=incident(r,3.8)*open+sunGlint(n,v,.15)*.15;
  flakes+=.17*(sqrt(max(tint,vec3(0.)))*satin-tint*wide*open);`:''}
  float near=1.-smoothstep(.0003,.0014,foot);
  if(near*metal>0.){
   vec3 cell=floor(p*1500.);float k=speck3(cell);
   flakes*=1.+near*(k-.5)*.5;
   #if NUM_DIR_LIGHTS > 0
    flakes+=tint*near*sunBeam*pow(k,24.)*3.*smoothstep(.55,.95,dot(n,normalize(v+inverseTransformDirection(directionalLights[0].direction,viewMatrix))));
   #endif
  }
  vec3 colour=lit*mix(1.02,.60,metal)+metal*flakes*flop;
  // The lower edge of the body gets less of the sky than the shoulders.
  colour*=mix(.62,1.,smoothstep(-.55,.15,n.y))*(1.-.62*shut);
  float dust=roadDust(p);
  colour=mix(colour,DUST*daylightHere(n)*(1.-.62*shut),dust);
  vec3 street=incident(r,.15+2.6*dust);
  vec3 c=colour*(1.-fresnel)+street*fresnel*open*(1.-.75*dust);
  c+=(sunGlint(coat,v,.022)*.012+sunGlint(coat,v,.10)*.0022)*(1.-.9*dust);
  ${plus?'c+=lampGlint*open*(1.-.9*dust);':''}
  return ${beads?'rainBeads(c,p,n,v,foot)':'c'};
 }
 /** Tinted glass. The rooms behind it shine through by what alpha leaves. */
 vec4 windowpane(vec3 dye,vec3 n,vec3 v,float through,vec3 p){
  float nv=clamp(abs(dot(n,v)),0.,1.);
  ${plus?'float front=dielectric(nv,1.52),fresnel=2.*front/(1.+front);':'float fresnel=.075+.925*pow(1.-nv,5.);'}
  vec3 r=reflect(-v,n);
  vec3 c=dye+incident(r,.2)*fresnel*vec3(.94,1.,.99)+sunGlint(n,v,.02)*.02;
  ${plus?'c+=1.3*lampGlint;':''}
  ${beads?'c=rainBeads(c,p,n,v,length(fwidth(p)));':''}
  float a=1.-through*(1.-fresnel);
  return vec4(c/a,a);
 }
`;
/** Tells the shader how much sun reaches the spot, shadows included. A coarse shell passes `own` false:
 * it then stands in the shade of the town, but does not speckle itself with its own shadow. */
export const withSun=(source,own=true)=>{
 let lights=T.ShaderChunk.lights_fragment_begin.replace(/RE_Direct\(directLight,[^;]*;/,line=>line+'sunBeam=directLight.color;');
 if(plus)lights=lights.replace('IncidentLight directLight;',`IncidentLight directLight;
  vec3 turn=fwidth(geometryNormal);
  float lampWidth=min(.5,sqrt(.0025+.3*dot(turn,turn)));`)
  .replaceAll('directLight.visible=true;', 'directLight.visible=true;catchLamp(directLight,geometryNormal,geometryViewDir,lampWidth);');
 if(!own)lights=lights.replace(/\*sunShadow\(directionalShadowMap\[1\][^;]*;/,';');
 return source.replace('#include <lights_fragment_begin>',lights);
};
