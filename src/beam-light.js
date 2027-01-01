import * as T from 'three';
import {winter} from './season.js';
// Headlights, tail lights and the blue lights of the police as they fall on the town. night.js keeps where
// they are and calls this for the shader code.
/** Halogen lamps are warm, xenon ones white with a touch of blue. 0 = halogen, 1 = xenon. */
export const beamTint={fabia:0,vespa:0,vespa70:0,golf:0,golf3:0,zigulis:0,twingo:0,gsx:.08,gc8:.12,c5:.22,civic:0,golf3t:0,bora:.12,getz:0,t5:.08,t5vp:.08,passat:.75,b6:.06,a4:1,s4:1,audi80:.2,audi80r:.2,tt:1,superb:1,bmw:.9,e46t:.35,e36:.05,e36ti:.05,e91:.85,e91d:.85,e39:.8,e90:.9,m4:1,m5e60:.95,g63:1,xc60:.95,cls500:1};
const HALOGEN=winter?'vec3(1.,.92,.76)':'vec3(1.,.90,.70)',XENON='vec3(.90,.96,1.)';
/**
 * `fine` is the light pattern of a strong computer: the stepped upper edge of a European dipped beam with a faint
 * coloured rim, a hot spot, a wide carpet and the streaks of the glass in it.
 */
export const beamCode=({look,first,fine})=>`
/** Colour of the headlights of car i. */
vec3 beamColour(int i){return mix(${HALOGEN},${XENON},nightState[${look}][i]);}
${fine?`
float beamRim;
float headlight(vec3 p,int i){
 vec4 a=nightState[${first}+i*2];vec4 d=nightState[${first+1}+i*2];vec3 r=p-a.xyz;beamRim=0.;
 float f=dot(r,d.xyz);if(f<.12||f>140.)return 0.;
 vec3 side=normalize(vec3(-d.z,0.,d.x)),up=cross(side,d.xyz);
 float s=dot(r,side),v=dot(r,up)/f,sum=0.;
 for(int k=0;k<2;k++){
  float u=(s+(k==0?d.w:-d.w))/f;
  // Level on the left, where oncoming drivers are, and rising by fifteen degrees on the right.
  float edge=v+.0105-clamp(u-.004,0.,.42)*.27;
  float soft=.0035+.05/(f+1.),cut=1.-smoothstep(-soft,soft+.05/f,edge);
  float wide=exp(-u*u*(u<0.?4.6:3.6)),near=smoothstep(-.62,-.10,v);
  float streaks=1.+.10*sin(u*41.+2.*sin(u*17.+float(k)*2.4))*near;
  float carpet=wide*mix(.34,1.,near)*streaks;
  // The dim light far to both sides, more of it on the verge.
  float spill=.17/(1.+u*u*(u<0.?3.2:1.7));
  float spot=.8*exp(-(u-.035)*(u-.035)*62.-(v+.017)*(v+.017)*1050.)+.40*exp(-(u-.02)*(u-.02)*15.-(v+.045)*(v+.045)*260.);
  sum+=(carpet*.48+spill+spot*1.75)*cut+spill*.14*exp(-max(0.,v)*3.);
  beamRim+=spot*exp(-edge*edge/(soft*soft*6.));
 }
 return a.w*sum/(1.+f*f*.0017)*(1.-smoothstep(80.,135.,f));
}
`:''}
`;
/** Red light behind the cars and the blue flashes, both as light that simply arrives at a point. */
export const glowCode=({tails,police,count})=>`
vec3 carGlow(vec3 p,vec3 face){
 vec3 sum=vec3(0.);
 int cars=int(nightState[0].y);
 for(int i=0;i<${count};i++){
  if(i>=cars)break;
  vec4 t=nightState[${tails}+i];vec3 r=p-t.xyz;float d2=dot(r,r);
  if(d2<150.){
   // One pool behind each lamp. They look back, and what faces them gets the most.
   vec4 d=nightState[${3+1}+i*2];
   vec2 q=d2+d.w*(d.w+vec2(2.,-2.)*dot(r.xz,vec2(-d.z,d.x))),near=inversesqrt(q+.05);
   vec2 pool=smoothstep(-.75,1.05,-dot(r.xz,d.xz)*near)*(.12+.88*max(0.,-dot(r,face))*near)/(.8+q*1.1);
   sum+=vec3(1.,.035,.012)*t.w*(pool.x+pool.y)*(1.-smoothstep(60.,150.,d2));
  }
 }
 for(int i=0;i<2;i++){
  vec4 b=nightState[${police}+i*2],turn=nightState[${police+1}+i*2];
  if(b.w<=0.)continue;
  vec3 r=p-b.xyz;float d2=dot(r,r);
  if(d2<4900.){
   float lobe=max(0.,dot(normalize(r.xz+1e-3),turn.xy));
   sum+=vec3(.05,.17,1.)*b.w*(.35+.65*max(0.,-dot(r,face)/sqrt(d2+.01)))*(.22+.78*lobe*lobe*lobe)/(1.+d2*.012)*(1.-smoothstep(2500.,4900.,d2));
  }
 }
 return sum;
}
`;
/**
 * The headlights of the player throw shadows. After dark they borrow the small shadow map that follows
 * the cars by day (light.js), so no material needs another texture and the shaders stay the same.
 */
export function headlightShadow(scene){
 const lamp=scene.children.filter(o=>o.isDirectionalLight&&o.castShadow)[1];
 if(!lamp?.shadow._frustum)return null;
 const {shadow}=lamp,sunny={camera:shadow.camera,frustum:shadow._frustum,bias:shadow.bias,normalBias:shadow.normalBias};
 const camera=new T.PerspectiveCamera(36,3.1,.3,58);
 const eye=new T.Vector3(),sphere=new T.Sphere();
 /** Whatever stands in the beam, but no crowded scenery far away. */
 class Lit extends T.Frustum{
  intersectsObject(o){
   if(!super.intersectsObject(o))return false;
   const g=o.geometry;if(!g?.boundingSphere)return true;
   sphere.copy(g.boundingSphere).applyMatrix4(o.matrixWorld);
   return sphere.center.distanceTo(eye)-sphere.radius<46;
  }
 }
 const lit=new Lit();let on=false;
 return {
  get on(){return on},
  /** `at` between the headlamps, `ahead` the direction. Null gives the map back to the sun. */
  aim(at,ahead){
   if(!at){
    if(on){on=false;shadow.camera=sunny.camera;shadow._frustum=sunny.frustum;shadow.bias=sunny.bias;shadow.normalBias=sunny.normalBias}
    return false;
   }
   if(!on){on=true;shadow.camera=camera;shadow._frustum=lit;shadow.bias=-.0004;shadow.normalBias=.02}
   eye.copy(at);lamp.position.copy(at);lamp.target.position.copy(at).add(ahead);
   return true;
  }
 };
}
