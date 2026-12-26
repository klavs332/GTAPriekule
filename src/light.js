import * as T from 'three';
import {HDRLoader} from 'three/addons/loaders/HDRLoader.js';
import hdr from '../data/materials/kloofendal_38d_partly_cloudy_puresky.hdr';
import {H} from './height.js';
import {inMotion,damageCount} from './impacts.js';
import {winter,december,showers} from './season.js';
import {light,pick,poor,ultra,calm} from './device.js';
import {SUN,air,gloom,veer,nightDeclare,nightUniforms,sky as time} from './night.js';
import {airDeclare,airUniforms,clouds,drift,heaven,rich,tintAir} from './heaven.js';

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

// Half the width of the town map in metres and its texels. A gap of one metre between a thing and its shadow
// blurs the edge by about a centimetre. SOFT is that in texels, for the whole depth of the shadow camera.
const REACH=pick(poor?30:36,46,56,72),SIZE=pick(poor?768:1024,2048,2048,4096),DEEP=299.5,SOFT=(DEEP*.0052/(2*REACH/SIZE)).toFixed(2);

// Metres between a surface and its own shadow. Four looks at larger texels show stripes sooner than nine.
const AWAY=poor?.07:.026;

// The town throws its shadow into one large map that is redrawn only after some
// metres of driving. Cars have a small, sharp map of their own in every frame.
// The second light carries that map and never shines.
// Beyond the town map a coarse one covers the rest of the view. Only the scenery
// (Lambert) samples it, so the cars keep their texture units. Weak phones go without.
const FAR=pick(0,170,235,340),FAR_SIZE=pick(1,1024,2048,4096);
// Only the depth counts. Strong cards draw it in the background first, see lights().
const farTarget=()=>new T.WebGLRenderTarget(FAR_SIZE,FAR_SIZE,ultra?{format:T.RedFormat,depthTexture:new T.DepthTexture(FAR_SIZE,FAR_SIZE,T.UnsignedShortType)}:{depthTexture:new T.DepthTexture(FAR_SIZE,FAR_SIZE,T.UnsignedIntType)});
const farMap=farTarget();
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
  #define TAP(X,Y) texture2DCompare(map,i+vec2(X,Y)*one,p.z)
  ${poor?`// Four looks instead of nine.
  float s=mix(mix(TAP(0.,0.),TAP(1.,0.),f.x),mix(TAP(0.,1.),TAP(1.,1.),f.x),f.y);
  return mix(s,beyond,smoothstep(.44,.497,edge));`:`vec3 wx=vec3(1.-f.x,1.,f.x),wy=vec3(1.-f.y,1.,f.y);
  float s=dot(wx,vec3(TAP(-1.,-1.),TAP(0.,-1.),TAP(1.,-1.)))*wy.x+dot(wx,vec3(TAP(-1.,0.),TAP(0.,0.),TAP(1.,0.)))+dot(wx,vec3(TAP(-1.,1.),TAP(0.,1.),TAP(1.,1.)))*wy.z;
  return mix(s*.25,beyond,smoothstep(.44,.497,edge));`}
 }
 ${ultra?`// The sun is a disc, so a shadow grows softer the farther away the thing is that throws it. One look at the
 // 6 x 6 texels round the spot tells how far that is and the light behind a narrow, a middling and a wide window.
 // Every second of them, like on a chessboard, is enough where all is in the sun or all in the shade: most of the town.
 float softShadow(sampler2D map,vec2 size,float bias,vec4 at,vec2 lie,float beyond){
  vec3 p=at.xyz/at.w;p.z+=bias;
  vec2 rim=abs(p.xy-.5);float edge=max(rim.x,rim.y);
  if(edge>.497||p.z>1.)return beyond;
  vec2 t=p.xy*size-.5,i=floor(t),f=t-i;ivec2 o=ivec2(i);
  vec3 dark=vec3(0.);float gap=0.,count=0.;
  for(int k=0;k<36;k++){
   if(k==18){
    if(count==0.)return mix(1.,beyond,smoothstep(.40,.497,edge));
    if(count==18.)return mix(0.,beyond,smoothstep(.40,.497,edge));
   }
   int n=k%18,y=n/3,x=(n%3)*2+((y+k/18)&1);
   float u=float(x-2)-f.x,v=float(y-2)-f.y,behind=p.z+u*lie.x+v*lie.y-unpackRGBAToDepth(texelFetch(map,o+ivec2(x-2,y-2),0));
   if(behind>0.){dark+=clamp(vec3(1.35,2.,3.)-abs(v),0.,1.)*clamp(vec3(1.35,2.,3.)-abs(u),0.,1.);gap+=behind;count+=1.;}
  }
  dark/=vec3(2.89,9.,25.);
  float wide=.8+gap/count*${SOFT};
  float s=1.-(wide<1.5?mix(dark.x,dark.y,max(0.,wide-.85)/.65):mix(dark.y,dark.z,min(1.,wide-1.5)));
  return mix(s,beyond,smoothstep(.40,.497,edge));
 }`:''}
#endif
`;
/** The clock of the clouds, seconds. An acted scene holds it, so that its light stays the same, and it goes on from there. */
export const skyTime={held:null,ahead:0,now:()=>skyTime.held??performance.now()/1000+skyTime.ahead,
 hold(at){skyTime.held=at},free(){if(skyTime.held!==null)skyTime.ahead=skyTime.held-performance.now()/1000;skyTime.held=null}};
// On a summer day the shadows of single clouds drift over the town, about a hundred metres wide and soft
// at the edges. A few sines instead of a texture, because the cars have no texture unit to spare.
// They follow the slope of the light, so that a wall and the street before it darken together.
const CLOUDS=ultra&&!december?`
 if(${showers?`${gloom}<1.&&`:''}nightState[0].x<1.)
  directLight.color*=1.-cloudShade(cameraPosition-vViewPosition*mat3(viewMatrix),nightState[${SUN}].xyz,nightState[2].w)*(1.-nightState[0].x)*(1.-${gloom});`:winter||december||poor?'':`
 ${showers?`if(${gloom}<1.)`:''}{
  vec3 at=cameraPosition-vViewPosition*mat3(viewMatrix),high=nightState[${SUN}].xyz;
  vec2 c=at.xz-at.y*high.xz/max(high.y,.3)-vec2(.86,.5)*nightState[2].w;
  c+=vec2(sin(c.y*.021+1.3),sin(c.x*.017))*24.;
  float cover=sin(c.x*.0193+.7)*sin(c.y*.0227+2.1)+.35*sin(c.x*.047+c.y*.031)+.16*sin(c.y*.093-c.x*.071);
  directLight.color*=1.-.58*smoothstep(.22,.62,cover)*(1.-nightState[0].x)*(1.-${gloom});
 }`;
T.ShaderChunk.lights_fragment_begin=T.ShaderChunk.lights_fragment_begin.replace('#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )',`
#if defined( RE_Direct ) && NUM_DIR_LIGHTS == 2 && ( ! defined( USE_SHADOWMAP ) || NUM_DIR_LIGHT_SHADOWS == 2 )
 getDirectionalLightInfo(directionalLights[0],directLight);${CLOUDS}
 #ifdef USE_SHADOWMAP
 ${ultra?`// How the depth of this very surface changes from texel to texel, or a wide window would see it as its own shadow.
 vec3 shadowX=dFdx(vDirectionalShadowCoord[0].xyz),shadowY=dFdy(vDirectionalShadowCoord[0].xyz);
 vec2 shadowLean=vec2(shadowY.y*shadowX.z-shadowX.y*shadowY.z,shadowX.x*shadowY.z-shadowY.x*shadowX.z);
 float shadowTurn=shadowX.x*shadowY.y-shadowX.y*shadowY.x;
 shadowLean=clamp(shadowLean/(abs(shadowTurn)<1e-16?1e-16:shadowTurn)/directionalLightShadows[0].shadowMapSize,-${(2*REACH/SIZE*5/DEEP).toFixed(7)},${(2*REACH/SIZE*5/DEEP).toFixed(7)});`:''}
 if(receiveShadow&&dot(geometryNormal,directLight.direction)>0.){
  float beyond=1.;
  #ifdef FAR_SUN
  vec2 rim=abs(vDirectionalShadowCoord[0].xy-.5);
  if(max(rim.x,rim.y)>${ultra?'.40':'.44'})beyond=farShadow(cameraPosition+(geometryNormal*.3-vViewPosition)*mat3(viewMatrix));
  #endif
  directLight.color*=${ultra?'softShadow':'sunShadow'}(directionalShadowMap[0],directionalLightShadows[0].shadowMapSize,directionalLightShadows[0].shadowBias,vDirectionalShadowCoord[0],${ultra?'shadowLean,':''}beyond)
   *sunShadow(directionalShadowMap[1],directionalLightShadows[1].shadowMapSize,directionalLightShadows[1].shadowBias,vDirectionalShadowCoord[1],1.);
 }
 #endif${ultra?`
 sunShare=directLight.color.g/max(directionalLights[0].color.g,1e-4)*smoothstep(0.,.3,dot(geometryNormal,directLight.direction));
 #if defined( FAR_SUN ) && defined( USE_SHADOWMAP ) && ! defined( NO_SKY_SHEEN )
 {
  // Eight looks around a spot two metres in front of a wall or below the eaves: is the air there full of sun? Then
  // the ground near by throws it back. Leaves have their own light and the ground gets it from nowhere.
  vec3 facing=geometryNormal*mat3(viewMatrix);float far=length(vViewPosition);
  if(facing.y<.7&&far<150.&&nightState[0].x<1.${showers?`&&${gloom}<1.`:''}){
   vec3 from=cameraPosition-vViewPosition*mat3(viewMatrix)+facing*2.2+vec3(0.,.4,0.);
   float turn=6.2832*fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),sum=0.;
   for(int i=0;i<8;i++){
    float a=turn+float(i)*2.39996,r=.4+.27*float(i);
    vec3 q=(farMatrix*vec4(from+vec3(cos(a)*r,(float(i&1)-.5)*.9,sin(a)*r),1.)).xyz;
    sum+=texture(farMap,q);
   }
   sunNear=mix(sum*.125,sunNear,smoothstep(110.,150.,far));
  }
 }
 #endif`:''}
 RE_Direct(directLight,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);
#elif ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )`);
const grey=december; // a closed, even layer of cloud. The rain brings one, too
const summery=(dry,rain,cold)=>grey?rain:winter?cold:veer(dry,rain);
// As in a photograph the shade is lit by a darker, bluer sky than the sunlit side: blue from above, neutral on
// the walls, and from below warm with the light that sunny ground throws back under the eaves. The quarter of the sky
// with the sun in it is brighter, and in the evening it is orange while the other side turns blue.
// `irradiance` itself stays, because lamps and paint measure the daylight with it.
T.ShaderChunk.lights_pars_begin+=`
#ifndef SKY_LIGHT
#define SKY_LIGHT
${ultra?`// How much of the light of the sun arrives here, for post-fine.js, and how sunny it is around.
float sunShare=0.,sunNear=.6;
`:''}vec3 skyLight(vec3 n){
 float up=n.y*.5+.5,side=dot(n.xz,normalize(nightState[${SUN}].xz));
 vec3 day=mix(mix(${summery('vec3(.92,.84,.70)','vec3(.67,.70,.74)','vec3(.84,.85,.88)')},${summery('vec3(.74,.765,.80)','vec3(.74,.79,.86)','vec3(.79,.83,.89)')},min(1.,up*2.)),${summery('vec3(.71,.742,.78)','vec3(.78,.83,.90)','vec3(.73,.795,.89)')},max(0.,up*2.-1.));
 day*=(1.+${summery('.15','.04','.15')}*side)*(1.+.3*nightState[2].x); // in the evening a camera opens up, too
 return day*mix(vec3(1.),mix(vec3(.84,.92,1.16),vec3(1.34,1.,.74),side*.5+.5),nightState[2].x*${summery('.8','.25','.8')});
}
#endif
`;
// With ultra graphics the shade takes its light from the sky as it is at this hour, and sunny ground throws warm light
// under the eaves and onto the walls across the street. Rough things mirror some of the sky at a low angle, too: it is
// what makes a road in the distance and the top of a hedge pale on a photograph.
const mirrors=ultra&&rich;
if(mirrors)T.ShaderChunk.lights_pars_begin=T.ShaderChunk.lights_pars_begin.replace('day*=(1.+',`{
  vec3 above=mix(skyAir[1].rgb,skyAir[0].rgb,.45),around=mix(skyAir[2].rgb,skyAir[3].rgb,.5+.5*side),sky=mix(around,above,max(0.,n.y)*.7);
  float grey=max(.02,dot(sky,vec3(.3,.59,.11)));
  day*=mix(vec3(1.),sky/grey,.10*(1.-nightState[2].x));
  float down=1.-max(0.,n.y),sunny=(1.-nightState[0].x)*(1.-nightState[2].x)*(1.-${gloom})*(.35+1.15*sunNear);
  day+=vec3(.23,.19,.115)*down*sunny*${winter||december?'.35':'1.'};
 }
 day*=(1.+`);
T.ShaderChunk.lights_fragment_end=T.ShaderChunk.lights_fragment_end.replace('RE_IndirectDiffuse( irradiance,',`RE_IndirectDiffuse( irradiance*mix(${light?summery('vec3(.62,.69,.76)','vec3(.74,.80,.89)','vec3(.74,.80,.89)'):'skyLight(geometryNormal*mat3(viewMatrix))'},vec3(1.),nightState[0].x),`);
// Film rolls the brightest tones off instead of cutting them. Then retain the
// intermediate greys in the sunlit paving and shaded foliage.
// The last step of the colours is the same for the town, the cars and the sky. Greys stay grey, muted
// colours become livelier and those that are strong already hardly change. Pictures
// in linear light get it only once, on the screen. Those with the colours of the screen, like the mirrors, have it already.
T.ShaderChunk.colorspace_pars_fragment+=`
vec3 townGrade(vec3 c){
 c=clamp(c,0.,1.);
 c=mix(c,c*c*(3.-2.*c),${ultra?'.10':'.15'});
 float most=max(c.r,max(c.g,c.b)),hue=most-min(c.r,min(c.g,c.b));
 // Grass and leaves are livelier in the textures than on a photograph: paler, with some blue of the sky in them.
 float leaf=clamp(min(c.g-c.b,(c.g-c.r*.86)*2.4),0.,1.);
 // No plant is as green as a lamp: the green neon under a car stays green.
 leaf*=1.-smoothstep(.2,.4,c.g-max(c.r,c.b));
 float vivid=1.+${ultra?'.10':winter?'.20':'.26'}*smoothstep(.015,.16,hue)*(1.-.75*smoothstep(.35,.85,hue))-leaf*${winter?'.3':ultra?'.62':'1.1'};
 c=mix(vec3(dot(c,vec3(.3,.59,.11))),c,vivid);${ultra&&!winter&&!december?`
 // What is bright leans a trace towards the sun, the shade stays neutral.
 c*=mix(vec3(1.),vec3(1.007,1.001,.986),smoothstep(.35,.85,dot(c,vec3(.3,.59,.11))));`:''}
 return clamp(c,0.,1.);
}
`;
T.ShaderChunk.colorspace_fragment=`
#ifdef RE_Direct
 ${ultra?`{
  // Like film: the shade opens up, and what is very bright turns pale before it turns white.
  vec3 lit=max(gl_FragColor.rgb,0.)*mix(1.12,1.22,nightState[0].x);
  float most=max(lit.r,max(lit.g,lit.b));
  vec3 each=min(lit,.36)+.62*(1.-exp(-max(lit-.36,0.)/.62));
  vec3 kept=lit*((min(most,.36)+.62*(1.-exp(-max(most-.36,0.)/.62)))/max(most,1e-4));
  gl_FragColor.rgb=mix(each,kept,.6);
 }`:`{vec3 over=max(gl_FragColor.rgb-.48,0.);gl_FragColor.rgb=min(gl_FragColor.rgb,.48)+.50*(1.-exp(-over/.50));}`}
#endif
`+T.ShaderChunk.colorspace_fragment+`
 if(linearToOutputTexel(vec4(.25)).r>.3)gl_FragColor.rgb=townGrade(gl_FragColor.rgb);
`;
if(mirrors)T.ShaderLib.lambert.fragmentShader=T.ShaderLib.lambert.fragmentShader.replace('#include <aomap_fragment>',`#include <aomap_fragment>
 #ifndef NO_SKY_SHEEN
 {
  vec3 upright=geometryNormal*mat3(viewMatrix),away=-geometryViewDir*mat3(viewMatrix),back=reflect(away,upright);
  float flat_=1.-clamp(dot(geometryNormal,geometryViewDir),0.,1.);flat_*=flat_;
  // What looks down mirrors the ground, and that is dark.
  // Most of the low sky is white with haze and cloud, and a camera balances its blue away.
  vec3 low=clearSky(normalize(vec3(back.x,abs(back.y)+.1,back.z)));
  reflectedLight.indirectDiffuse+=mix(low,vec3(dot(low,vec3(.36,.55,.09))),.75)*.13*flat_*flat_*smoothstep(-.25,.35,back.y);
 }
 #endif`);
// Haze by the distance itself. three.js takes the depth into the picture, and then things at the
// sides of it stand out of the haze while they are still being added or left out.
T.ShaderChunk.fog_pars_vertex=T.ShaderChunk.fog_pars_vertex.replace('varying float vFogDepth;','varying vec3 vFogSpot;');
T.ShaderChunk.fog_vertex=T.ShaderChunk.fog_vertex.replace('vFogDepth = - mvPosition.z;','vFogSpot=mvPosition.xyz;');
T.ShaderChunk.fog_pars_fragment=T.ShaderChunk.fog_pars_fragment.replace('varying float vFogDepth;','varying vec3 vFogSpot;');
T.ShaderChunk.fog_fragment=T.ShaderChunk.fog_fragment.replace('#ifdef USE_FOG','#ifdef USE_FOG\n float vFogDepth=length(vFogSpot);');

// A thin veil of summer air long before the haze closes the view: denser near the ground than among
// the crowns and a little warmer towards the sun. It fades with the daylight, evenings stay as they are.
// On computers the air is bluish instead, thinner close by, and closes the view with the very sky and woods behind it.
if(rich){
 T.ShaderChunk.lights_pars_begin=T.ShaderChunk.lights_pars_begin.replace('#ifndef SKY_LIGHT',airDeclare+'#ifndef SKY_LIGHT');
 T.ShaderLib.basic.fragmentShader=nightDeclare+airDeclare+T.ShaderLib.basic.fragmentShader;
 for(const id of ['lambert','phong','standard','physical','toon','basic'])Object.assign(T.ShaderLib[id].uniforms,airUniforms);
 T.ShaderChunk.fog_fragment=T.ShaderChunk.fog_fragment.replace('gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );',`
#ifdef SKY_AIR
 gl_FragColor.rgb=throughAir(gl_FragColor.rgb,vFogSpot*mat3(viewMatrix),fogFactor);
#else
 gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,fogFactor);
#endif`);
}else if(!light)T.ShaderChunk.fog_fragment=T.ShaderChunk.fog_fragment.replace('gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );',`
#ifdef RE_Direct
 {
  vec3 ahead=vFogSpot*mat3(viewMatrix);float away=length(ahead);
  float veil=(1.-exp(-max(0.,away-22.)*${winter?'.0024':veer('.0021','.0062')}))*exp(-max(0.,ahead.y)/26.)*nightState[0].w;
  float glow=max(0.,dot(ahead/max(away,.001),nightState[${SUN}].xyz));
  vec3 air=fogColor*mix(vec3(1.),vec3(1.05,1.005,.94),glow*glow*(1.-fogFactor));
  gl_FragColor.rgb=mix(gl_FragColor.rgb,air,1.-(1.-fogFactor)*(1.-veil));
 }
#else
 gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,fogFactor);
#endif`);
/** Shadow casters are either the moving ones or everything else, and that may be drawn a part at a time. */
class Casters extends T.Frustum{
 constructor(moving){super();this.moving=moving;this.parts=1;this.part=0}
 intersectsObject(o){
  return !!o.userData.moves===this.moving&&(this.parts===1||o.id%this.parts===this.part)&&(boundless.has(o)||super.intersectsObject(o));
 }
}
/** Meshes that are never left out, because their instances may be anywhere. three.js would draw them into every map. */
const boundless=new Set();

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
   `:`
   ${showers?`// Low rain clouds, a little darker overhead, without a trace of the sun.
   float shut=${gloom};
   vec3 rain=mix(vec3(.423,.474,.515),mix(vec3(.27,.30,.33),vec3(.47,.51,.54),smoothstep(.25,.95,dot(mapped,vec3(.33)))),smoothstep(.0,.34,v.y));
   if(shut>=1.)return rain;`:''}
   // Increase separation between blue sky and the sunlit edges of cloud.
   float cloud=smoothstep(.36,.86,mapped.r);
   vec3 blue=mix(vec3(.24,.48,.84),vec3(.075,.279,.63),smoothstep(.0,.68,v.y));
   vec3 lit=mix(blue,mapped,.33+.67*cloud);
   float glow=pow(cosine,6.)*.057+pow(cosine,46.)*.11+pow(cosine,850.);
   lit+=vec3(1.,.945,.84)*glow*(.60+.56*cloud);
   lit=mix(vec3(.72,.80,.89),lit,smoothstep(-.03,.22,v.y));
   return ${showers?'mix(lit,rain,shut)':'lit'};
   `}
 }
 vec3 outdoors(vec3 v) {
   vec3 day=daylight(v);
   float night=nightState[0].x;
   if(night<=0.)return day;
   float rise=smoothstep(.0,.5,v.y),cover=dot(day,vec3(.33));
   vec3 dark=${winter?'mix(vec3(.060,.068,.088),vec3(.034,.040,.058),rise)*(.8+.3*cover)':veer('mix(vec3(.014,.021,.042),vec3(.0045,.007,.019),rise)*(.75+.5*cover)','mix(vec3(.019,.021,.028),vec3(.010,.011,.015),rise)*(.6+cover)')};
   vec3 col=mix(day,dark,night);
   // Sunrise and sunset stay low, strongest on one side.
   vec3 sun=nightState[${SUN}].xyz;
   float side=.55+.45*dot(normalize(v.xz+vec2(1e-4)),normalize(sun.xz));
   col=mix(col,vec3(.62,.36,.22),nightState[2].x*${winter?'.35':veer('.55','.12')}*(1.-smoothstep(.0,.13,v.y)));
   col=mix(col,vec3(.95,.38,.13),nightState[2].x*${winter?'.3':veer('.6','.08')}*side*(1.-smoothstep(.02,.42,v.y))*smoothstep(-.02,.05,v.y));
   // The low sun itself, a little flattened, and the light it leaves in the haze.
   float off=distance(v*vec3(1.,1.12,1.),sun*vec3(1.,1.12,1.)),up=smoothstep(-.012,.004,v.y)*nightState[${SUN}].w;
   col+=up*(vec3(1.,.50,.17)*(.55*exp(-off*7.)+.5*exp(-off*30.))${winter?'*.45':`*(1.-${gloom})`});
   return ${winter?'col':`mix(col,vec3(1.,.86,.60),up*(1.-smoothstep(.0135,.0165,off))*(1.-${gloom}))`};
 }`;
export function lights(scene,renderer){
 const haze=december?0xa3b0bd:winter?0xe4eaf0:0xd2dfe9;
 scene.background=new T.Color(haze);scene.fog=new T.Fog(haze,december?20:poor?34:light?42:rich?winter?130:180:winter?46:88,poor?180:december?pick(235,260,280):winter?pick(235,300,345,400):pick(235,340,424));
 const {near:NEAR,far:END}=scene.fog,rainEnd=pick(215,280,330,360);
 const dome=december?new T.HemisphereLight(0xcedbf4,0xb6adb2,1.83):
   winter?new T.HemisphereLight(0xe3ecfa,0xb9c3cf,2.25):new T.HemisphereLight(0xe4eeff,0xb5b3ab,2.05);scene.add(dome);
 const sun=new T.DirectionalLight(december?0xdfe7ee:winter?0xffe9d0:ultra?0xffe4c0:0xffebd0,december?.49:winter?1.95:ultra?4.95:3.55),near=new T.DirectionalLight(0,1);
 scene.add(sun,sun.target,near,near.target);
 sun.castShadow=true;sun.shadow.mapSize.setScalar(SIZE);
 near.castShadow=true;near.shadow.mapSize.setScalar(pick(512,1024,1024,2048));
 for(const [lamp,r] of [[sun,REACH],[near,pick(11,16,19)]]){
   Object.assign(lamp.shadow.camera,{left:-r,right:r,top:r,bottom:-r,near:.5,far:300});
   lamp.shadow.camera.updateProjectionMatrix();
   lamp.shadow.bias=ultra&&lamp===sun?-.00007:-.00015;lamp.shadow.normalBias=AWAY;
   lamp.shadow._frustum=new Casters(lamp===near);
 }
 sun.shadow.autoUpdate=false;
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;
 const sky=new T.Mesh(new T.SphereGeometry(575,24,16),new T.ShaderMaterial({
 side:T.BackSide,depthWrite:false,uniforms:rich?{cover:{value:grey?null:clouds()},...nightUniforms,...airUniforms}:{clouds:{value:radiance},...nightUniforms},
 vertexShader:`varying vec3 dir; void main(){dir=${rich?'(modelMatrix*vec4(position,1.)).xyz-cameraPosition':'position'};gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:(rich?heaven(sunlight):skyShader)+`varying vec3 dir;
 void main(){
   ${rich?'vec3 v=normalize(dir);vec4 all=heaven(v);vec3 col=all.rgb;float open=1.-all.a;':'vec3 v=normalize(dir),col=outdoors(v);const float open=1.;'}
   if(nightState[2].z>0.&&v.y>${rich?'.045':'.02'}){
    // Stars on a cube grid, and the moon where the sun stood.
    vec3 a=abs(v),c=v/max(a.x,max(a.y,a.z))*${light?'46.':'64.'},cell=floor(c),q=fract(c)-.5;
    vec3 h=fract(sin(vec3(dot(cell,vec3(127.1,311.7,74.7)),dot(cell,vec3(269.5,183.3,246.1)),dot(cell,vec3(113.5,271.9,124.6))))*43758.5453);
    float star=step(.80,h.x)*(1.-smoothstep(.04,.17+.08*h.z,length(q-(h-.5)*.6)));
    col+=star*(.16+.95*h.y*h.y)*mix(vec3(.75,.85,1.),vec3(1.,.88,.7),h.z)*smoothstep(.03,.3,v.y)*nightState[2].z*open*open;
    float moon=distance(v,normalize(vec3(-.62,.36,-.70)));
    vec2 face=(v-normalize(vec3(-.62,.36,-.70))).xy*46.;
    float seas=.82+.18*sin(face.x*2.3+1.)*sin(face.y*2.9+sin(face.x*3.));
    col=mix(col,vec3(.92,.93,.88)*seas,(1.-smoothstep(.0215,.0235,moon))*nightState[2].z*(.12+.88*open));
    col+=vec3(.10,.13,.19)*exp(-moon*9.)*nightState[2].z;
   }
   gl_FragColor=linearToOutputTexel(vec4(col,1.));
   if(linearToOutputTexel(vec4(.25)).r>.3)gl_FragColor.rgb=townGrade(gl_FragColor.rgb);
   ${rich?'gl_FragColor.rgb+=(fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.; // no bands in the wide, smooth blue':''}
 }`
 }));sky.renderOrder=1; // after the solid things, only where they leave it visible
 scene.add(sky);
 // Move the large map in whole texels so that its edges do not crawl.
 const way=sunlight.clone(),side=new T.Vector3(),up=new T.Vector3(),aim=new T.Vector3();
 const turn=()=>{side.set(0,1,0).cross(way).normalize();up.copy(way).cross(side)};turn();
 const spot=new T.Vector3(),texel=2*REACH/SIZE,farTexel=2*FAR/FAR_SIZE;
 let X=Infinity,Z=Infinity,farX=Infinity,farZ=Infinity,stirred=0,seen=0;
 // The same two lights turn into sunset and moonlight. Their direction stays, so
 // the big shadow map never has to be redrawn for the clock.
 const day=[[sun,sun.color.clone(),sun.intensity],[dome,dome.color.clone(),dome.intensity]],earth=dome.groundColor.clone();
 const rainLight=new Map([[sun,[new T.Color(0xe3e9ee),.42]],[dome,[new T.Color(0xdde5ec),1.92]]]),rainEarth=new T.Color(0xa3a5a4),{lerp}=T.MathUtils;
 const moon=new T.Color(0x9db9ff),low=new T.Color(0xff9a52),gold=new T.Color(0xffc583),soil=new T.Color(0x56607a);
 function daylight(){
   seen=time.version;const {night,warm}=time;
   if(rich)tintAir(scene.fog.color);else air(scene.fog.color);
   scene.background.copy(scene.fog.color);
   const {rain}=time;
   scene.fog.near=lerp(NEAR,24,rain);scene.fog.far=lerp(END,rainEnd,rain);
   const {sunset,moonrise}=time,set=Math.min(1,sunset),h=height*(1-sunset);
   // The disc in the sky moves smoothly, the shadows by a degree at a time.
   sunAt(aim,h).toArray(sunState);sunState[3]=warm;
   if(moonrise>0)aim.copy(moonlight);
   else if(sunset>0)sunAt(aim,Math.max(4.5,Math.round(h*180/Math.PI))*Math.PI/180);
   if(aim.distanceToSquared(way)>1e-9){
    way.copy(aim);turn();X=farX=Infinity;
    // Grazing light needs more room between a surface and its own shadow.
    sun.shadow.normalBias=AWAY+.09*(1-Math.min(1,way.y/sunlight.y));
   }
   // A camera at night sees the moonlight a little stronger than the eye: with ultra nothing drowns in black.
   let noon=1;
   for(const [lamp,color,dry] of day){
     const [grey,dim]=rainLight.get(lamp),level=lerp(dry,dim,rain);if(lamp===sun)noon=level;
     lamp.color.copy(color).lerp(grey,rain);
     if(lamp===sun)lamp.color.lerp(gold,set*.8);
     lamp.color.lerp(moon,lamp===sun?moonrise:night).lerp(low,warm*(lamp===sun?.8:.28));
     lamp.intensity=level+((lamp===sun?winter?.20:lerp(ultra?.44:.26,.08,rain):winter?.34:lerp(ultra?.36:.20,ultra?.36:.25,rain))-level)*night;
   }
   // The low sun stays strong until it touches the horizon. Then there is only
   // the sky, until the moonlight comes up.
   if(moonrise)sun.intensity*=moonrise;
   else sun.intensity=noon*T.MathUtils.clamp((1.08-sunset)/.3,0,1);
   dome.groundColor.copy(earth).lerp(rainEarth,rain).lerp(soil,night);
 }

 // All maps are drawn inside renderer.render. Strong cards have large ones: they draw the next town map and the
 // next coarse map in the background, a part in each frame, so that no single frame takes longer than the rest.
 const {shadowMap}=renderer,drawShadows=shadowMap.render,clear=renderer.clear,extra=[],casting=new WeakSet();
 const plate=()=>new T.WebGLRenderTarget(SIZE,SIZE,{minFilter:T.NearestFilter,magFilter:T.NearestFilter,depthTexture:new T.DepthTexture(SIZE,SIZE,T.UnsignedShortType)});
 const background=(parts,like,map,finish)=>{
  const light=new T.DirectionalLight(),{shadow}=light;
  Object.assign(shadow.camera,like);shadow.camera.updateProjectionMatrix();shadow.mapSize.setScalar(map.width);shadow.map=map;
  shadow._frustum=new Casters(false);
  /** part: the next one to draw, -1 when nothing is to be done. */
  return {light,parts,part:-1,whole:false,finish,
   place(at,distance){
    light.target.position.copy(at);light.position.copy(at).addScaledVector(way,distance);
    light.updateMatrixWorld();light.target.updateMatrixWorld();this.part=0;
   }};
 };
 const box=r=>({left:-r,right:r,top:r,bottom:-r});
 let next=null,distant=null;
 if(ultra){
  sun.shadow.map=plate();
  next=background(4,{...box(REACH),near:.5,far:300},plate(),()=>{
   const {shadow}=next.light,shown=sun.shadow.map;
   sun.shadow.map=shadow.map;shadow.map=shown;sun.shadow.matrix.copy(shadow.matrix);
   sun.target.position.copy(next.light.target.position);sun.position.copy(next.light.position);
  });
 }
 if(FAR){
  renderer.initRenderTarget(farMap); // the mirrors may ask for it before the first shadows are drawn
  const hidden=ultra?farTarget():farMap;
  distant=background(ultra?8:1,{...box(FAR),near:1,far:1100},hidden,()=>{
   distant.light.shadow.matrix.toArray(farMatrix);
   if(hidden===farMap)return;
   const {state,properties}=renderer,gl=renderer.getContext(),target=renderer.getRenderTarget();
   state.bindFramebuffer(gl.READ_FRAMEBUFFER,properties.get(hidden).__webglFramebuffer);
   state.bindFramebuffer(gl.DRAW_FRAMEBUFFER,properties.get(farMap).__webglFramebuffer);
   gl.blitFramebuffer(0,0,FAR_SIZE,FAR_SIZE,0,0,FAR_SIZE,FAR_SIZE,gl.DEPTH_BUFFER_BIT,gl.NEAREST);
   state.bindFramebuffer(gl.READ_FRAMEBUFFER,null);renderer.setRenderTarget(target);
  });
 }
 /** What stands too far away to throw a shadow into the town map belongs into the coarse one: everything
  * made of a material that throws a shadow somewhere. The larger town map of strong cards takes it, too. */
 function gather(world){
  boundless.clear();extra.length=0;
  world.traverse(o=>{
   if(!o.isMesh)return;
   if(!o.frustumCulled)boundless.add(o);
   if(o.castShadow&&!o.userData.moves)casting.add(o.material);
  });
  if(FAR)world.traverseVisible(o=>{if(o.isMesh&&!o.castShadow&&!o.userData.moves&&casting.has(o.material))extra.push(o)});
 }
 function draw(lamps,world,camera,all){
  for(const o of boundless)o.frustumCulled=true;
  if(all)for(const o of extra)o.castShadow=true;
  drawShadows(lamps,world,camera);
  if(all)for(const o of extra)o.castShadow=false;
  for(const o of boundless)o.frustumCulled=false;
 }
 shadowMap.render=(lamps,world,camera)=>{
  if(!shadowMap.autoUpdate||!lamps.length)return;
  const {needsUpdate}=sun.shadow,job=next?.part>=0?next:distant?.part>=0?distant:null;
  if(needsUpdate||job?.part===0)gather(world);
  draw(lamps,world,camera,ultra&&needsUpdate);
  if(!job||needsUpdate&&!job.whole)return;
  const casters=job.light.shadow._frustum;
  casters.parts=job.whole?1:job.parts;casters.part=job.part;
  if(job.part>0)renderer.clear=()=>{};
  draw([job.light],world,camera,true);
  renderer.clear=clear;
  if(job.whole||++job.part===job.parts){job.part=-1;job.finish()}
 };
 /** The spot in whole texels of a map, so that the edges of its shadows do not crawl. */
 const snap=(x,y,z,texel)=>{
  spot.set(x,y,z);const a=spot.dot(side),b=spot.dot(up);
  return spot.addScaledVector(side,Math.round(a/texel)*texel-a).addScaledVector(up,Math.round(b/texel)*texel-b);
 };
 return (x,z)=>{
   if(seen!==time.version)daylight();
   const now=skyTime.now();drift(now);
   if(!calm)nightUniforms.nightState.value[11]=ultra&&skyTime.held!==null?-1:now*5; // metres the clouds have drifted
   sky.position.set(x,H(x,z),z);
   const y=H(x,z),fallen=inMotion()?-1:damageCount(),strays=Math.hypot(X-x,Z-z),stirs=fallen<0||fallen!==stirred;
   stirred=fallen; // something falls, settles or is put back
   near.target.position.set(x,y,z);near.position.copy(near.target.position).addScaledVector(way,143);
   // A map that is still being drawn is finished first, or a slow computer would never get to see one.
   if(strays>(ultra?9:7)&&!(next?.part>=0&&strays<40&&!stirs)){
     X=x;Z=z;snap(x,y,z,texel);
     if(next&&strays<40&&!stirs)next.place(spot,143);
     else{
      sun.target.position.copy(spot);sun.position.copy(spot).addScaledVector(way,143);
      sun.shadow.needsUpdate=true;if(next)next.part=-1;
     }
   }else if(stirs){
     sun.shadow.needsUpdate=true;
     // The map in the background would show how things stood a moment ago.
     if(next?.part>=0){next.part=-1;sun.target.position.copy(next.light.target.position);sun.position.copy(next.light.position)}
   }
   // Rarely, and not in the same frame as the town map unless the view has jumped.
   const strayed=Math.hypot(farX-x,farZ-z);
   if(FAR&&strayed>30&&(strayed>60||distant.part<0&&!sun.shadow.needsUpdate)){
     farX=x;farZ=z;distant.place(snap(x,y,z,farTexel),550);
     distant.whole=!ultra||strayed>60;
   }
 }
}
