import * as T from 'three';
import {HDRLoader} from 'three/addons/loaders/HDRLoader.js';
import hdr from '../data/materials/kloofendal_38d_partly_cloudy_puresky.hdr';
import {H} from './height.js';
import {inMotion,damageCount} from './impacts.js';
import {winter} from './season.js';
import {light,pick} from './device.js';
import {air,nightDeclare,nightUniforms,sky as time} from './night.js';

// Looking west from Vaiņodes iela the light is over the park, behind the
// gate. Keep both shadow cameras and the bright part of the sky in sync.
const sunlight=(winter?new T.Vector3(71,86,-90):new T.Vector3(-98,89,58)).normalize();
const sunVector='vec3('+sunlight.toArray().map(n=>n.toFixed(7)).join(',')+')';
// In the Kloofendal sky the brightest sample is at column 1228 of
// 2048, elevation 38 degrees. Rotate the panorama with the shadow caster.
const rotation=winter?'.742':(1228/2048-Math.atan2(sunlight.z,sunlight.x)/(2*Math.PI)).toFixed(7);

// The town throws its shadow into one large map that is redrawn only after some
// metres of driving. Cars have a small, sharp map of their own in every frame.
// The second light carries that map and never shines.
T.ShaderChunk.shadowmap_pars_fragment+=`
#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS == 2
 float sunShadow(sampler2D map,vec2 size,float bias,vec4 at){
  vec3 p=at.xyz/at.w;p.z+=bias;
  vec2 rim=abs(p.xy-.5);float edge=max(rim.x,rim.y);
  if(edge>.497||p.z>1.)return 1.;
  vec2 t=p.xy*size-.5,i=floor(t),f=t-i,one=1./size;i=(i+.5)*one;
  vec3 wx=vec3(1.-f.x,1.,f.x),wy=vec3(1.-f.y,1.,f.y);
  #define TAP(X,Y) texture2DCompare(map,i+vec2(X,Y)*one,p.z)
  float s=dot(wx,vec3(TAP(-1.,-1.),TAP(0.,-1.),TAP(1.,-1.)))*wy.x+dot(wx,vec3(TAP(-1.,0.),TAP(0.,0.),TAP(1.,0.)))+dot(wx,vec3(TAP(-1.,1.),TAP(0.,1.),TAP(1.,1.)))*wy.z;
  return mix(s*.25,1.,smoothstep(.44,.497,edge));
 }
#endif
`;
T.ShaderChunk.lights_fragment_begin=T.ShaderChunk.lights_fragment_begin.replace('#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )',`
#if defined( RE_Direct ) && NUM_DIR_LIGHTS == 2 && ( ! defined( USE_SHADOWMAP ) || NUM_DIR_LIGHT_SHADOWS == 2 )
 getDirectionalLightInfo(directionalLights[0],directLight);
 #ifdef USE_SHADOWMAP
 if(receiveShadow&&dot(geometryNormal,directLight.direction)>0.)
  directLight.color*=sunShadow(directionalShadowMap[0],directionalLightShadows[0].shadowMapSize,directionalLightShadows[0].shadowBias,vDirectionalShadowCoord[0])
   *sunShadow(directionalShadowMap[1],directionalLightShadows[1].shadowMapSize,directionalLightShadows[1].shadowBias,vDirectionalShadowCoord[1]);
 #endif
 RE_Direct(directLight,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);
#elif ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )`);
// A little more contrast and colour. The sky and the haze stay as they are.
T.ShaderChunk.colorspace_fragment+=`
 {
  vec3 tone=clamp(gl_FragColor.rgb,0.,1.);
  tone=mix(tone,tone*tone*(3.-2.*tone),${winter?'.14':'.22'});
  gl_FragColor.rgb=mix(vec3(dot(tone,vec3(.3,.59,.11))),tone,${winter?'1.04':'1.03'});
 }
`;
/** Shadow casters are either the moving ones or everything else. */
class Casters extends T.Frustum{
 constructor(moving){super();this.moving=moving}
 intersectsObject(o){return !!o.userData.moves===this.moving&&super.intersectsObject(o)}
}

const skyData=new HDRLoader().parse(hdr.buffer);
export const radiance=new T.DataTexture(skyData.data,skyData.width,skyData.height,T.RGBAFormat,T.HalfFloatType);
radiance.flipY=true;
radiance.wrapS=T.RepeatWrapping;
radiance.magFilter=radiance.minFilter=T.LinearFilter;
radiance.needsUpdate=true;
export const skyShader=nightDeclare+`
 uniform sampler2D clouds;
 vec3 daylight(vec3 v) {
   vec2 skyUV = vec2(atan(v.z,v.x)*0.15915494+${rotation}, .5+asin(clamp(v.y,-1.,1.))*.31830989);
   vec3 col = texture2D(clouds,skyUV).rgb;
   ${winter?'':`float cosine=max(0.,dot(v,${sunVector}));
   col/=1.+1.41*pow(cosine,5.);`}
   vec3 mapped = 1.-exp(-max(vec3(.015),col*vec3(3.28,3.54,3.7)-vec3(.195,.14,.08)));
   ${winter?`   // An even, bright overcast with only a trace of cloud structure.
   float cloud=dot(mapped,vec3(.33));
   return mix(vec3(.79,.83,.87),mix(vec3(.70,.75,.80),vec3(.83,.865,.90),cloud),smoothstep(.0,.35,v.y));
   `:`
   // Increase separation between blue sky and the sunlit edges of cloud.
   float cloud=smoothstep(.36,.86,mapped.r);
   vec3 blue=mix(vec3(.24,.48,.84),vec3(.075,.279,.63),smoothstep(.0,.68,v.y));
   vec3 lit=mix(blue,mapped,.33+.67*cloud);
   float glow=pow(cosine,6.)*.057+pow(cosine,46.)*.11+pow(cosine,850.);
   lit+=vec3(1.,.945,.84)*glow*(.60+.56*cloud);
   return mix(vec3(.72,.80,.89),lit,smoothstep(-.03,.22,v.y));
   `}
 }
 vec3 outdoors(vec3 v) {
   vec3 day=daylight(v);
   float night=nightState[0].x;
   if(night<=0.)return day;
   float rise=smoothstep(.0,.5,v.y),cover=dot(day,vec3(.33));
   vec3 dark=${winter?'mix(vec3(.060,.068,.088),vec3(.034,.040,.058),rise)*(.8+.3*cover)':'mix(vec3(.014,.021,.042),vec3(.0045,.007,.019),rise)*(.75+.5*cover)'};
   vec3 col=mix(day,dark,night);
   // Sunrise and sunset stay low, strongest on one side.
   float side=.55+.45*dot(normalize(v.xz+vec2(1e-4)),vec2(-.9,.43));
   col=mix(col,vec3(.62,.36,.22),nightState[2].x*${winter?'.35':'.55'}*(1.-smoothstep(.0,.13,v.y)));
   return mix(col,vec3(.95,.38,.13),nightState[2].x*${winter?'.3':'.6'}*side*(1.-smoothstep(.02,.42,v.y))*smoothstep(-.02,.05,v.y));
 }`;
export function lights(scene,renderer){
 const haze=winter?0xe4eaf0:0xd2dfe9;
 scene.background=new T.Color(haze);scene.fog=new T.Fog(haze,light?35:winter?40:68,winter?pick(235,300,345):pick(235,340,424));
 const dome=winter?new T.HemisphereLight(0xe3ecfa,0xb9c3cf,2.25):new T.HemisphereLight(0xdeebff,0xb6b6b0,1.76);scene.add(dome);
 const sun=new T.DirectionalLight(winter?0xffefdc:0xffefd8,winter?1.2:2.53),near=new T.DirectionalLight(0,1);
 scene.add(sun,sun.target,near,near.target);
 sun.castShadow=true;sun.shadow.mapSize.setScalar(light?1024:2048);
 const size=light?1024:2048,reach=pick(36,46,56);
 near.castShadow=true;near.shadow.mapSize.setScalar(light?512:1024);
 for(const [lamp,r] of [[sun,reach],[near,pick(11,16,19)]]){
   Object.assign(lamp.shadow.camera,{left:-r,right:r,top:r,bottom:-r,near:.5,far:300});
   lamp.shadow.camera.updateProjectionMatrix();
   lamp.shadow.bias=-.00015;lamp.shadow.normalBias=.026;
   lamp.shadow._frustum=new Casters(lamp===near);
 }
 sun.shadow.autoUpdate=false;
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;
 const sky=new T.Mesh(new T.SphereGeometry(575,24,16),new T.ShaderMaterial({
 side:T.BackSide,depthWrite:false,uniforms:{clouds:{value:radiance},...nightUniforms},
 vertexShader:'varying vec3 dir; void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:skyShader+`varying vec3 dir;
 void main(){
   vec3 v=normalize(dir),col=outdoors(v);
   if(nightState[2].z>0.&&v.y>.02){
    // Stars on a cube grid, and the moon where the sun stood.
    vec3 a=abs(v),c=v/max(a.x,max(a.y,a.z))*${light?'46.':'64.'},cell=floor(c),q=fract(c)-.5;
    vec3 h=fract(sin(vec3(dot(cell,vec3(127.1,311.7,74.7)),dot(cell,vec3(269.5,183.3,246.1)),dot(cell,vec3(113.5,271.9,124.6))))*43758.5453);
    float star=step(.80,h.x)*(1.-smoothstep(.04,.17+.08*h.z,length(q-(h-.5)*.6)));
    col+=star*(.16+.95*h.y*h.y)*mix(vec3(.75,.85,1.),vec3(1.,.88,.7),h.z)*smoothstep(.03,.3,v.y)*nightState[2].z;
    float moon=distance(v,normalize(vec3(-.62,.36,-.70)));
    vec2 face=(v-normalize(vec3(-.62,.36,-.70))).xy*46.;
    float seas=.82+.18*sin(face.x*2.3+1.)*sin(face.y*2.9+sin(face.x*3.));
    col=mix(col,vec3(.92,.93,.88)*seas,(1.-smoothstep(.0215,.0235,moon))*nightState[2].z);
    col+=vec3(.10,.13,.19)*exp(-moon*9.)*nightState[2].z;
   }
   gl_FragColor=linearToOutputTexel(vec4(col,1.));
 }`
 }));sky.renderOrder=1; // after the solid things, only where they leave it visible
 scene.add(sky);
 // Move the large map in whole texels so that its edges do not crawl.
 const way=sunlight,side=new T.Vector3(0,1,0).cross(way).normalize(),up=way.clone().cross(side);
 const spot=new T.Vector3(),texel=2*reach/size;
let X=Infinity,Z=Infinity,stirred=0,seen=0;
 // The same two lights turn into sunset and moonlight. Their direction stays, so
 // the big shadow map never has to be redrawn for the clock.
 const day=[[sun,sun.color.clone(),sun.intensity],[dome,dome.color.clone(),dome.intensity]],earth=dome.groundColor.clone();
 const moon=new T.Color(0x9db9ff),low=new T.Color(0xff9a52),soil=new T.Color(0x56607a);
 function daylight(){
   seen=time.version;const {night,warm}=time;
   air(scene.fog.color);scene.background.copy(scene.fog.color);
   for(const [lamp,color,level] of day){
     lamp.color.copy(color).lerp(moon,night).lerp(low,warm*(lamp===sun?.8:.28));
     lamp.intensity=level+((lamp===sun?winter?.20:.26:winter?.34:.20)-level)*night;
   }
   dome.groundColor.copy(earth).lerp(soil,night);
 }
 return (x,z)=>{
   if(seen!==time.version)daylight();
   sky.position.set(x,H(x,z),z);
   const y=H(x,z),fallen=inMotion()?-1:damageCount();
   near.target.position.set(x,y,z);near.position.copy(near.target.position).addScaledVector(way,143);
   if(Math.hypot(X-x,Z-z)>7){
     X=x;Z=z;spot.set(x,y,z);
     const a=spot.dot(side),b=spot.dot(up);
     spot.addScaledVector(side,Math.round(a/texel)*texel-a).addScaledVector(up,Math.round(b/texel)*texel-b);
     sun.target.position.copy(spot);sun.position.copy(spot).addScaledVector(way,143);
     sun.shadow.needsUpdate=true;
   }else if(fallen<0||fallen!==stirred)sun.shadow.needsUpdate=true; // something falls, settles or is put back
   stirred=fallen;
 }
}
