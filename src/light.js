import * as T from 'three';
import {HDRLoader} from 'three/addons/loaders/HDRLoader.js';
import hdr from '../data/materials/kloofendal_38d_partly_cloudy_puresky.hdr';
import {H} from './height.js';
import {inMotion,damageCount} from './impacts.js';
import {winter,december,rainy} from './season.js';
import {light,pick,calm} from './device.js';
import {SUN,air,nightDeclare,nightUniforms,sky as time} from './night.js';

// Looking west from Vaiņodes iela the light is over the park, behind the
// gate. Keep both shadow cameras and the bright part of the sky in sync.
const sunlight=(winter?new T.Vector3(71,86,-90):new T.Vector3(-98,89,58)).normalize();
// By day it stays there. Towards the evening it sinks in the same quarter of
// the sky, and later the moon takes over from where it is drawn.
const sunVector=`nightState[${SUN}].xyz`,sunState=nightUniforms.nightState.value.subarray(SUN*4,SUN*4+4);
sunState.set([...sunlight.toArray(),0]);
const moonlight=new T.Vector3(-.62,.36,-.70).normalize(),height=Math.asin(sunlight.y),level=Math.hypot(sunlight.x,sunlight.z);
/** The direction to the sun `h` radians above the horizon. */
const sunAt=(out,h)=>out.set(sunlight.x/level*Math.cos(h),Math.sin(h),sunlight.z/level*Math.cos(h));
// In the Kloofendal sky the brightest sample is at column 1228 of
// 2048, elevation 38 degrees. Rotate the panorama with the shadow caster.
const rotation=winter?'.742':(1228/2048-Math.atan2(sunlight.z,sunlight.x)/(2*Math.PI)).toFixed(7);

// The town throws its shadow into one large map that is redrawn only after some
// metres of driving. Cars have a small, sharp map of their own in every frame.
// The second light carries that map and never shines.
// Beyond the town map a coarse one covers the rest of the view. Only the scenery
// (Lambert) samples it, so the cars keep their texture units. Weak phones go without.
const FAR=pick(0,170,235);
const farMap=new T.WebGLRenderTarget(FAR?pick(1,1024,2048):1,FAR?pick(1,1024,2048):1);
farMap.depthTexture=new T.DepthTexture(farMap.width,farMap.height,T.UnsignedIntType);
farMap.depthTexture.compareFunction=T.LessEqualCompare; // the card blends four samples itself
farMap.depthTexture.magFilter=farMap.depthTexture.minFilter=T.LinearFilter;
farMap.depthTexture.clone=function(){return this}; // every material shares this very texture
const farMatrix=new Float32Array(16);
if(FAR){
 const {lambert}=T.ShaderLib;
 Object.assign(lambert.uniforms,{farMap:{value:farMap.depthTexture},farMatrix:{value:farMatrix}});
 lambert.fragmentShader=`#define FAR_SUN
 uniform highp sampler2DShadow farMap;uniform mat4 farMatrix;
 float farShadow(vec3 p){
  vec3 q=(farMatrix*vec4(p,1.)).xyz;
  vec2 rim=abs(q.xy-.5);float edge=max(rim.x,rim.y);
  if(edge>.497||q.z>1.)return 1.;
  const float o=.75/${farMap.width}.;
  float s=texture(farMap,q+vec3(-o,-o*.4,0.))+texture(farMap,q+vec3(o*.4,-o,0.))+texture(farMap,q+vec3(o,o*.4,0.))+texture(farMap,q+vec3(-o*.4,o,0.));
  return mix(s*.25,1.,smoothstep(.42,.497,edge));
 }
`+lambert.fragmentShader;
}
T.ShaderChunk.shadowmap_pars_fragment+=`
#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS == 2
 // Beyond is the answer outside the map.
 float sunShadow(sampler2D map,vec2 size,float bias,vec4 at,float beyond){
  vec3 p=at.xyz/at.w;p.z+=bias;
  vec2 rim=abs(p.xy-.5);float edge=max(rim.x,rim.y);
  if(edge>.497||p.z>1.)return beyond;
  vec2 t=p.xy*size-.5,i=floor(t),f=t-i,one=1./size;i=(i+.5)*one;
  vec3 wx=vec3(1.-f.x,1.,f.x),wy=vec3(1.-f.y,1.,f.y);
  #define TAP(X,Y) texture2DCompare(map,i+vec2(X,Y)*one,p.z)
  float s=dot(wx,vec3(TAP(-1.,-1.),TAP(0.,-1.),TAP(1.,-1.)))*wy.x+dot(wx,vec3(TAP(-1.,0.),TAP(0.,0.),TAP(1.,0.)))+dot(wx,vec3(TAP(-1.,1.),TAP(0.,1.),TAP(1.,1.)))*wy.z;
  return mix(s*.25,beyond,smoothstep(.44,.497,edge));
 }
#endif
`;
// On a summer day the shadows of single clouds drift over the town, about a hundred metres wide and soft
// at the edges. A few sines instead of a texture, because the cars have no texture unit to spare.
// They follow the slope of the light, so that a wall and the street before it darken together.
const CLOUDS=winter||december||rainy?'':`
 {
  vec3 at=cameraPosition-vViewPosition*mat3(viewMatrix),high=nightState[${SUN}].xyz;
  vec2 c=at.xz-at.y*high.xz/max(high.y,.3)-vec2(.86,.5)*nightState[2].w;
  c+=vec2(sin(c.y*.021+1.3),sin(c.x*.017))*24.;
  float cover=sin(c.x*.0193+.7)*sin(c.y*.0227+2.1)+.35*sin(c.x*.047+c.y*.031)+.16*sin(c.y*.093-c.x*.071);
  directLight.color*=1.-.58*smoothstep(.22,.62,cover)*(1.-nightState[0].x);
 }`;
T.ShaderChunk.lights_fragment_begin=T.ShaderChunk.lights_fragment_begin.replace('#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )',`
#if defined( RE_Direct ) && NUM_DIR_LIGHTS == 2 && ( ! defined( USE_SHADOWMAP ) || NUM_DIR_LIGHT_SHADOWS == 2 )
 getDirectionalLightInfo(directionalLights[0],directLight);${CLOUDS}
 #ifdef USE_SHADOWMAP
 if(receiveShadow&&dot(geometryNormal,directLight.direction)>0.){
  float beyond=1.;
  #ifdef FAR_SUN
  vec2 rim=abs(vDirectionalShadowCoord[0].xy-.5);
  if(max(rim.x,rim.y)>.44)beyond=farShadow(cameraPosition+(geometryNormal*.3-vViewPosition)*mat3(viewMatrix));
  #endif
  directLight.color*=sunShadow(directionalShadowMap[0],directionalLightShadows[0].shadowMapSize,directionalLightShadows[0].shadowBias,vDirectionalShadowCoord[0],beyond)
   *sunShadow(directionalShadowMap[1],directionalLightShadows[1].shadowMapSize,directionalLightShadows[1].shadowBias,vDirectionalShadowCoord[1],1.);
 }
 #endif
 RE_Direct(directLight,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);
#elif ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )`);
// As in a photograph the shade is lit by a darker, bluer sky than the sunlit side.
// `irradiance` itself stays, because lamps and paint measure the daylight with it.
T.ShaderChunk.lights_fragment_end=T.ShaderChunk.lights_fragment_end.replace('RE_IndirectDiffuse( irradiance,',`RE_IndirectDiffuse( irradiance*mix(vec3(${winter||december||rainy?'.74,.80,.89':'.62,.69,.76'}),vec3(1.),nightState[0].x),`);
// Film rolls the brightest tones off instead of cutting them. Then retain the
// intermediate greys in the sunlit paving and shaded foliage.
// The last step of the colours is the same for the town, the cars and the sky. Greys stay grey, muted
// colours become livelier and those that are strong already hardly change. Mirrors and
// reflections are drawn in linear light first and get it only once, on the screen.
T.ShaderChunk.colorspace_pars_fragment+=`
vec3 townGrade(vec3 c){
 c=clamp(c,0.,1.);
 c=mix(c,c*c*(3.-2.*c),${winter?'.15':'.16'});
 float most=max(c.r,max(c.g,c.b)),hue=most-min(c.r,min(c.g,c.b));
 float vivid=1.+${winter?'.22':'.34'}*smoothstep(.015,.16,hue)*(1.-.75*smoothstep(.35,.85,hue));
 return clamp(mix(vec3(dot(c,vec3(.3,.59,.11))),c,vivid),0.,1.);
}
`;
T.ShaderChunk.colorspace_fragment=`
#ifdef RE_Direct
 {vec3 over=max(gl_FragColor.rgb-.48,0.);gl_FragColor.rgb=min(gl_FragColor.rgb,.48)+.50*(1.-exp(-over/.50));}
#endif
`+T.ShaderChunk.colorspace_fragment+`
 if(linearToOutputTexel(vec4(.25)).r>.3)gl_FragColor.rgb=townGrade(gl_FragColor.rgb);
`;
// Haze by the distance itself. three.js takes the depth into the picture, and then things at the
// sides of it stand out of the haze while they are still being added or left out.
T.ShaderChunk.fog_pars_vertex=T.ShaderChunk.fog_pars_vertex.replace('varying float vFogDepth;','varying vec3 vFogSpot;');
T.ShaderChunk.fog_vertex=T.ShaderChunk.fog_vertex.replace('vFogDepth = - mvPosition.z;','vFogSpot=mvPosition.xyz;');
T.ShaderChunk.fog_pars_fragment=T.ShaderChunk.fog_pars_fragment.replace('varying float vFogDepth;','varying vec3 vFogSpot;');
T.ShaderChunk.fog_fragment=T.ShaderChunk.fog_fragment.replace('#ifdef USE_FOG','#ifdef USE_FOG\n float vFogDepth=length(vFogSpot);');

// A thin veil of summer air long before the haze closes the view: denser near the ground than among
// the crowns and a little warmer towards the sun. It fades with the daylight, evenings stay as they are.
if(!light)T.ShaderChunk.fog_fragment=T.ShaderChunk.fog_fragment.replace('gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );',`
#ifdef RE_Direct
 {
  vec3 ahead=vFogSpot*mat3(viewMatrix);float away=length(ahead);
  float veil=(1.-exp(-max(0.,away-22.)*${winter?'.0024':rainy?'.0062':'.0021'}))*exp(-max(0.,ahead.y)/26.)*nightState[0].w;
  float glow=max(0.,dot(ahead/max(away,.001),nightState[${SUN}].xyz));
  vec3 air=fogColor*mix(vec3(1.),vec3(1.05,1.005,.94),glow*glow*(1.-fogFactor));
  gl_FragColor.rgb=mix(gl_FragColor.rgb,air,1.-(1.-fogFactor)*(1.-veil));
 }
#else
 gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,fogFactor);
#endif`);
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
   ${winter||december?'':`float cosine=max(0.,dot(v,${sunVector}));
   col/=1.+1.41*pow(cosine,5.);`}
   vec3 mapped = 1.-exp(-max(vec3(.015),col*vec3(3.28,3.54,3.7)-vec3(.195,.14,.08)));
   ${december?`
   float cloud=dot(mapped,vec3(.33));
   return mix(vec3(.64,.69,.74),mix(vec3(.45,.52,.62),vec3(.61,.67,.75),cloud),smoothstep(.0,.32,v.y));
   `:winter?`   // An even, bright overcast with only a trace of cloud structure.
   float cloud=dot(mapped,vec3(.33));
   return mix(vec3(.79,.83,.87),mix(vec3(.70,.75,.80),vec3(.83,.865,.90),cloud),smoothstep(.0,.35,v.y));
   `:rainy?`   // Low rain clouds, a little darker overhead, without a trace of the sun.
   float cloud=smoothstep(.25,.95,dot(mapped,vec3(.33)));
   return mix(vec3(.423,.474,.515),mix(vec3(.27,.30,.33),vec3(.47,.51,.54),cloud),smoothstep(.0,.34,v.y));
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
   vec3 dark=${winter?'mix(vec3(.060,.068,.088),vec3(.034,.040,.058),rise)*(.8+.3*cover)':rainy?'mix(vec3(.019,.021,.028),vec3(.010,.011,.015),rise)*(.6+cover)':'mix(vec3(.014,.021,.042),vec3(.0045,.007,.019),rise)*(.75+.5*cover)'};
   vec3 col=mix(day,dark,night);
   // Sunrise and sunset stay low, strongest on one side.
   vec3 sun=nightState[${SUN}].xyz;
   float side=.55+.45*dot(normalize(v.xz+vec2(1e-4)),normalize(sun.xz));
   col=mix(col,vec3(.62,.36,.22),nightState[2].x*${winter?'.35':rainy?'.12':'.55'}*(1.-smoothstep(.0,.13,v.y)));
   col=mix(col,vec3(.95,.38,.13),nightState[2].x*${winter?'.3':rainy?'.08':'.6'}*side*(1.-smoothstep(.02,.42,v.y))*smoothstep(-.02,.05,v.y));
   // The low sun itself, a little flattened, and the light it leaves in the haze.
   float off=distance(v*vec3(1.,1.12,1.),sun*vec3(1.,1.12,1.)),up=smoothstep(-.012,.004,v.y)*nightState[${SUN}].w;
   col+=up*(vec3(1.,.50,.17)*(.55*exp(-off*7.)+.5*exp(-off*30.))${winter?'*.45':rainy?'*0.':''});
   return ${winter||rainy?'col':'mix(col,vec3(1.,.86,.60),up*(1.-smoothstep(.0135,.0165,off)))'};
 }`;
export function lights(scene,renderer){
 const haze=december?0xa3b0bd:winter?0xe4eaf0:rainy?0xaeb7be:0xd2dfe9;
 scene.background=new T.Color(haze);scene.fog=new T.Fog(haze,december?20:rainy?24:light?42:winter?46:88,december?pick(235,260,280):winter?pick(235,300,345):rainy?pick(215,280,330):pick(235,340,424));
 const dome=december?new T.HemisphereLight(0xcedbf4,0xb6adb2,1.83):
   winter?new T.HemisphereLight(0xe3ecfa,0xb9c3cf,2.25):rainy?new T.HemisphereLight(0xdde5ec,0xa3a5a4,1.92):new T.HemisphereLight(0xe4eeff,0xb5b3ab,2.05);scene.add(dome);
 const sun=new T.DirectionalLight(december?0xdfe7ee:winter?0xffe9d0:rainy?0xe3e9ee:0xffebd0,december?.49:winter?1.95:rainy?.42:3.55),near=new T.DirectionalLight(0,1);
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
   if(linearToOutputTexel(vec4(.25)).r>.3)gl_FragColor.rgb=townGrade(gl_FragColor.rgb);
 }`
 }));sky.renderOrder=1; // after the solid things, only where they leave it visible
 scene.add(sky);
 // Move the large map in whole texels so that its edges do not crawl.
 const way=sunlight.clone(),side=new T.Vector3(),up=new T.Vector3(),aim=new T.Vector3();
 const turn=()=>{side.set(0,1,0).cross(way).normalize();up.copy(way).cross(side)};turn();
 const spot=new T.Vector3(),texel=2*reach/size;
let X=Infinity,Z=Infinity,farX=Infinity,farZ=Infinity,stirred=0,seen=0;
 // The same two lights turn into sunset and moonlight. Their direction stays, so
 // the big shadow map never has to be redrawn for the clock.
 const day=[[sun,sun.color.clone(),sun.intensity],[dome,dome.color.clone(),dome.intensity]],earth=dome.groundColor.clone();
 const moon=new T.Color(0x9db9ff),low=new T.Color(0xff9a52),gold=new T.Color(0xffc583),soil=new T.Color(0x56607a);
 function daylight(){
   seen=time.version;const {night,warm}=time;
   air(scene.fog.color);scene.background.copy(scene.fog.color);
   const {sunset,moonrise}=time,set=Math.min(1,sunset),h=height*(1-sunset);
   // The disc in the sky moves smoothly, the shadows by a degree at a time.
   sunAt(aim,h).toArray(sunState);sunState[3]=warm;
   if(moonrise>0)aim.copy(moonlight);
   else if(sunset>0)sunAt(aim,Math.max(4.5,Math.round(h*180/Math.PI))*Math.PI/180);
   if(aim.distanceToSquared(way)>1e-9){
    way.copy(aim);turn();X=farX=Infinity;
    // Grazing light needs more room between a surface and its own shadow.
    sun.shadow.normalBias=.026+.09*(1-Math.min(1,way.y/sunlight.y));
   }
   for(const [lamp,color,level] of day){
     lamp.color.copy(color);
     if(lamp===sun)lamp.color.lerp(gold,set*.8);
     lamp.color.lerp(moon,lamp===sun?moonrise:night).lerp(low,warm*(lamp===sun?.8:.28));
     lamp.intensity=level+((lamp===sun?winter?.20:rainy?.08:.26:winter?.34:rainy?.25:.20)-level)*night;
   }
   // The low sun stays strong until it touches the horizon. Then there is only
   // the sky, until the moonlight comes up.
   if(moonrise)sun.intensity*=moonrise;
   else sun.intensity=day[0][2]*T.MathUtils.clamp((1.08-sunset)/.3,0,1);
   dome.groundColor.copy(earth).lerp(soil,night);
 }

 // The coarse map is drawn along with the others inside renderer.render. What the
 // town map leaves out because it is too far away belongs in here: everything
 // made of a material that throws a shadow somewhere.
 const distant=new T.DirectionalLight(),casting=new WeakSet(),{shadowMap}=renderer,drawShadows=shadowMap.render;
 let due=false;
 if(FAR){
  renderer.initRenderTarget(farMap); // the mirrors may ask for it before the first shadows are drawn
  Object.assign(distant.shadow.camera,{left:-FAR,right:FAR,top:FAR,bottom:-FAR,near:1,far:1100});
  distant.shadow.camera.updateProjectionMatrix();
  distant.shadow.mapSize.setScalar(farMap.width);distant.shadow.map=farMap;
  distant.shadow._frustum=new Casters(false);
  shadowMap.render=(lamps,world,camera)=>{
   drawShadows(lamps,world,camera);
   if(!due||!shadowMap.autoUpdate||!lamps.length)return;
   due=false;
   const extra=[];
   world.traverse(o=>{if(o.isMesh&&o.castShadow&&!o.userData.moves)casting.add(o.material)});
   world.traverseVisible(o=>{if(o.isMesh&&!o.castShadow&&!o.userData.moves&&casting.has(o.material)){o.castShadow=true;extra.push(o)}});
   drawShadows([distant],world,camera);
   for(const o of extra)o.castShadow=false;
   distant.shadow.matrix.toArray(farMatrix);
  };
 }
 return (x,z)=>{
   if(seen!==time.version)daylight();
   if(!calm)nightUniforms.nightState.value[11]=performance.now()*.005; // metres the clouds have drifted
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
   // Rarely, and not in the same frame as the town map unless the view has jumped.
   const strayed=Math.hypot(farX-x,farZ-z);
   if(FAR&&strayed>30&&(strayed>60||!sun.shadow.needsUpdate)){
     farX=x;farZ=z;due=true;
     distant.target.position.set(x,y,z);distant.position.copy(distant.target.position).addScaledVector(way,550);
     distant.updateMatrixWorld();distant.target.updateMatrixWorld();
   }
 }
}
