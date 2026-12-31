import * as T from 'three';
import {HDRLoader} from 'three/addons/loaders/HDRLoader.js';
import hdr from '../data/materials/kloofendal_38d_partly_cloudy_puresky.hdr';
import {H} from './height.js';
import {bakeSky,moveOut} from './map-data.js';
import {handOver} from './memory.js';
import {sight} from './haze.js';
import {Casters,boundless} from './shadow-parts.js';
import {colourGrade,weatherTones} from './colour-grade.js';
import {inMotion,damageCount} from './impacts.js';
import {winter,december,showers,changeable} from './season.js';
import {dampAhead} from './mist.js';
import {basic,light,frugal,calm,part} from './device.js';
import {SUN,air,gloom,veer,nightDeclare,nightUniforms,sky as time} from './night.js';
import {makeStars} from './stars.js';
import {airDeclare,airUniforms,clouds,drift,heaven,rich,tintAir} from './heaven.js';
// The shadows and the end of the haze may have a step of their own. The air and the light of the sky go with the level.
const shade=part('enas'),{pick,poor,thrifty,ultra,plus,hd}=shade,view=part('talums');

// Looking west from Vaiņodes iela the light is over the park, behind the
// gate. Keep both shadow cameras and the bright part of the sky in sync.
const sunlight=(winter?new T.Vector3(71,40,-90):new T.Vector3(-98,89,58)).normalize();
// By day it stays there. Towards the evening it sinks in the same quarter of
// the sky, and later the moon takes over from where it is drawn.
const sunVector=`nightState[${SUN}].xyz`,sunState=nightUniforms.nightState.value.subarray(SUN*4,SUN*4+4);
sunState.set([...sunlight.toArray(),0]);
const moonlight=new T.Vector3(-.62,.36,-.70).normalize(),height=Math.asin(sunlight.y),level=Math.hypot(sunlight.x,sunlight.z);
/** The direction to the sun `h` radians above the horizon. */
const sunAt=(out,h)=>out.set(sunlight.x/level*Math.cos(h),Math.sin(h),sunlight.z/level*Math.cos(h));
// In the Kloofendal sky the brightest sample is at column 1228 of
// 2048, elevation 38 degrees. Rotate the panorama with the shadow caster.
const rotation=(1228/2048-Math.atan2(sunlight.z,sunlight.x)/(2*Math.PI)).toFixed(7);

// Half the width of the town map in metres and its texels. A gap of one metre between a thing and its shadow
// blurs the edge by about a centimetre. SOFT is that in texels, for the whole depth of the shadow camera.
const REACH=pick(poor?30:36,thrifty?36:46,56,72),SIZE=pick(poor?768:1024,thrifty?1024:2048,2048,4096),DEEP=299.5,SOFT=(DEEP*.0052/(2*REACH/SIZE)).toFixed(2);

// Metres between a surface and its own shadow. Four looks at larger texels show stripes sooner than nine.
const AWAY=shade.frugal?.07:.026;
// How many frames share the work of one map.
const PARTS=4;

// The town throws its shadow into one large map that is redrawn only after some
// metres of driving. Cars have a small, sharp map of their own in every frame.
// The second light carries that map and never shines.
// Beyond the town map a coarse one covers the rest of the view. Only the scenery
// (Lambert) samples it, so the cars keep their texture units. Weak phones go without.
const FAR=pick(0,thrifty?0:170,235,340),FAR_SIZE=pick(1,thrifty?1:1024,2048,4096);
// Only the depth counts. It is drawn in the background first, see lights().
const farTarget=()=>new T.WebGLRenderTarget(FAR_SIZE,FAR_SIZE,{format:T.RedFormat,depthTexture:new T.DepthTexture(FAR_SIZE,FAR_SIZE,ultra?T.UnsignedShortType:T.UnsignedIntType)});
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
// Ultra weighs the depths itself, see softShadow(). All others let the card compare: one look blends four texels, so four looks
// give exactly the 3 x 3 window that took nine, and the weakest phones need a single one.
const asked=!ultra,SHADOW=asked?'highp sampler2DShadow':'sampler2D';
if(asked)T.ShaderChunk.shadowmap_pars_fragment=T.ShaderChunk.shadowmap_pars_fragment.replace('uniform sampler2D directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];',`
#if NUM_DIR_LIGHT_SHADOWS == 2
 uniform highp sampler2DShadow directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];
#else
 uniform sampler2D directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];
#endif`);
T.ShaderChunk.shadowmap_pars_fragment+=`
#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS == 2
 // Beyond is the answer outside the map.
 float sunShadow(${SHADOW} map,vec2 size,float bias,vec4 at,float beyond){
  vec3 p=at.xyz/at.w;p.z+=bias;
  vec2 rim=abs(p.xy-.5);float edge=max(rim.x,rim.y);
  if(edge>.497||p.z>1.)return beyond;
  ${shade.frugal?`return mix(texture(map,p),beyond,smoothstep(.44,.497,edge));`
  :asked?`vec2 one=1./size;
  float s=texture(map,p)+texture(map,p-vec3(one.x,0.,0.))+texture(map,p-vec3(0.,one.y,0.))+texture(map,p-vec3(one,0.));
  return mix(s*.25,beyond,smoothstep(.44,.497,edge));`
  :`vec2 t=p.xy*size-.5,i=floor(t),f=t-i,one=1./size;i=(i+.5)*one;
  #define TAP(X,Y) step(p.z,texture2D(map,i+vec2(X,Y)*one).r)
  vec3 wx=vec3(1.-f.x,1.,f.x),wy=vec3(1.-f.y,1.,f.y);
  // Where the corners and the middle agree, so does nearly always the rest.
  vec4 rims=vec4(TAP(-1.,-1.),TAP(1.,-1.),TAP(-1.,1.),TAP(1.,1.));float middle=TAP(0.,0.),same=dot(rims,vec4(1.))+middle;
  if(same==0.||same==5.)return mix(same*.2,beyond,smoothstep(.44,.497,edge));
  float s=dot(wx,vec3(rims.x,TAP(0.,-1.),rims.y))*wy.x+dot(wx,vec3(TAP(-1.,0.),middle,TAP(1.,0.)))+dot(wx,vec3(rims.z,TAP(0.,1.),rims.w))*wy.z;
  return mix(s*.25,beyond,smoothstep(.44,.497,edge));`}
 }
 ${ultra?`// The sun is a disc, so a shadow grows softer the farther away the thing is that throws it. One look at the
 // 6 x 6 texels round the spot tells how far that is and the light behind a narrow, a middling and a wide window.
 // Every second of them, like on a chessboard, is enough where all is in the sun or all in the shade: most of the town.
 // Farther away, where a point of the picture (lie.z, in texels) is larger than a texel, it always is.
 float softShadow(sampler2D map,vec2 size,float bias,vec4 at,vec3 lie,float beyond){
  vec3 p=at.xyz/at.w;p.z+=bias;
  vec2 rim=abs(p.xy-.5);float edge=max(rim.x,rim.y);
  if(edge>.497||p.z>1.)return beyond;
  vec2 t=p.xy*size-.5,i=floor(t),f=t-i;ivec2 o=ivec2(i);
  vec3 dark=vec3(0.);float gap=0.,count=0.;
  for(int k=0;k<36;k++){
   if(k==18){
    if(count==0.)return mix(1.,beyond,smoothstep(.40,.497,edge));
    if(count==18.)return mix(0.,beyond,smoothstep(.40,.497,edge));
    if(lie.z>1.5){dark=min(dark*2.,vec3(2.89,9.,25.));break;}
   }
   int n=k%18,y=n/3,x=(n%3)*2+((y+k/18)&1);
   float u=float(x-2)-f.x,v=float(y-2)-f.y,behind=p.z+u*lie.x+v*lie.y-texelFetch(map,o+ivec2(x-2,y-2),0).r;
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
const CLOUDS=winter||december||frugal?'':`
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
 vec3 shadowLean=vec3(shadowY.y*shadowX.z-shadowX.y*shadowY.z,shadowX.x*shadowY.z-shadowY.x*shadowX.z,0.);
 float shadowTurn=shadowX.x*shadowY.y-shadowX.y*shadowY.x;
 shadowLean.xy=clamp(shadowLean.xy/(abs(shadowTurn)<1e-16?1e-16:shadowTurn)/directionalLightShadows[0].shadowMapSize,-${(2*REACH/SIZE*5/DEEP).toFixed(7)},${(2*REACH/SIZE*5/DEEP).toFixed(7)});
 shadowLean.z=abs(shadowTurn)*directionalLightShadows[0].shadowMapSize.x*directionalLightShadows[0].shadowMapSize.y;`:''}
 if(receiveShadow&&dot(geometryNormal,directLight.direction)>0.){
  float beyond=1.;
  #ifdef FAR_SUN
  vec2 rim=abs(vDirectionalShadowCoord[0].xy-.5);
  if(max(rim.x,rim.y)>${ultra?'.40':'.44'})beyond=farShadow(cameraPosition+(geometryNormal*.3-vViewPosition)*mat3(viewMatrix));
  #endif
  directLight.color*=${ultra?'softShadow':'sunShadow'}(directionalShadowMap[0],directionalLightShadows[0].shadowMapSize,directionalLightShadows[0].shadowBias,vDirectionalShadowCoord[0],${ultra?'shadowLean,':''}beyond)
   *sunShadow(directionalShadowMap[1],directionalLightShadows[1].shadowMapSize,directionalLightShadows[1].shadowBias,vDirectionalShadowCoord[1],1.);
 }
 #endif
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
vec3 skyLight(vec3 n){
 ${light?`
 // On phones the same directional fill needs only the normal and the shared sun direction. Here n is as the camera sees it, and the
 // direction is turned instead: that is the same for the whole picture, so the card does it once and not for every spot.
 return ${summery('vec3(.62,.69,.76)','vec3(.74,.80,.89)','vec3(.74,.80,.89)')}*(.87+dot(n,mat3(viewMatrix)*(vec3(${summery('.22','.08','.18')},0.,${summery('.22','.08','.18')})*nightState[${SUN}].xyz+vec3(0.,.13,0.))));`:`
 float up=n.y*.5+.5,side=dot(n.xz,normalize(nightState[${SUN}].xz));
 vec3 day=mix(mix(${summery('vec3(.92,.84,.70)','vec3(.67,.70,.74)','vec3(.84,.85,.88)')},${summery('vec3(.74,.765,.80)','vec3(.74,.79,.86)','vec3(.79,.83,.89)')},min(1.,up*2.)),${summery('vec3(.71,.742,.78)','vec3(.78,.83,.90)','vec3(.73,.795,.89)')},max(0.,up*2.-1.));
 // The shaded face sees less sky, especially below overhangs. Keep reflected light from the ground.
 day*=mix(.72,1.,up)*(1.+${summery('.32','.10','.24')}*side)*(1.+.3*nightState[2].x); // in the evening a camera opens up, too
 return day*mix(vec3(1.),mix(vec3(.84,.92,1.16),vec3(1.34,1.,.74),side*.5+.5),nightState[2].x*${summery('.8','.25','.8')});`}
}
#endif
`;
T.ShaderChunk.lights_fragment_end=T.ShaderChunk.lights_fragment_end.replace('RE_IndirectDiffuse( irradiance,',`RE_IndirectDiffuse( irradiance*mix(skyLight(geometryNormal${light?'':'*mat3(viewMatrix)'}),vec3(1.),nightState[0].x),`);
// Film rolls the brightest tones off instead of cutting them. Then retain the
// intermediate greys in the sunlit paving and shaded foliage.
T.ShaderChunk.colorspace_pars_fragment+=colourGrade;
T.ShaderChunk.colorspace_fragment=`
#ifdef RE_Direct
 {vec3 over=max(gl_FragColor.rgb-.48,0.);gl_FragColor.rgb=min(gl_FragColor.rgb,.48)+.50*(1.-exp(-over/.50));}
#endif
`+T.ShaderChunk.colorspace_fragment+`
 if(linearToOutputTexel(vec4(.25)).r>.3){
 #ifdef NIGHT_STATE
  gl_FragColor.rgb=townGrade(gl_FragColor.rgb,${weatherTones});
 #else
  gl_FragColor.rgb=townGrade(gl_FragColor.rgb,vec3(0.));
 #endif
 }
`;
// Haze by the distance itself. three.js takes the depth into the picture, and then things at the
// sides of it stand out of the haze while they are still being added or left out.
T.ShaderChunk.fog_pars_vertex=T.ShaderChunk.fog_pars_vertex.replace('varying float vFogDepth;','varying vec3 vFogSpot;');
T.ShaderChunk.fog_vertex=T.ShaderChunk.fog_vertex.replace('vFogDepth = - mvPosition.z;','vFogSpot=mvPosition.xyz;');
T.ShaderChunk.fog_pars_fragment=T.ShaderChunk.fog_pars_fragment.replace('varying float vFogDepth;','varying vec3 vFogSpot;');
T.ShaderChunk.fog_fragment=T.ShaderChunk.fog_fragment.replace('#ifdef USE_FOG','#ifdef USE_FOG\n float vFogDepth=length(vFogSpot);');

// Aerial perspective is separate from the far fog that hides the end of the map.
// The first ten metres remain clear. A rising line of sight crosses less dense air.
if(rich){
 T.ShaderChunk.lights_pars_begin=T.ShaderChunk.lights_pars_begin.replace('#ifndef SKY_LIGHT',airDeclare+'#ifndef SKY_LIGHT');
 T.ShaderLib.basic.fragmentShader=nightDeclare+airDeclare+T.ShaderLib.basic.fragmentShader;
 for(const id of ['lambert','phong','standard','physical','toon','basic'])Object.assign(T.ShaderLib[id].uniforms,airUniforms);
}
// The weakest phones work out the air at the corners and leave the spots in between with its one curve over the distance.
const thin=`${summery('.0035','.0065','.0039')}*(1.-.24*nightState[0].x)`;
if(frugal){
 T.ShaderChunk.fog_pars_vertex=T.ShaderChunk.fog_pars_vertex.replace('varying vec3 vFogSpot;',`varying vec3 vFogSpot;varying vec4 vAir;
 #ifndef NIGHT_STATE
  uniform vec4 nightState[${nightUniforms.nightState.value.length/4}];
 #endif`);
 T.ShaderChunk.fog_vertex=T.ShaderChunk.fog_vertex.replace('vFogSpot=mvPosition.xyz;',`vFogSpot=mvPosition.xyz;
 {vec3 airRay=vFogSpot*mat3(viewMatrix);float glow=max(0.,dot(airRay,nightState[${SUN}].xyz)/max(.01,length(airRay)));
  vAir=vec4(mix(vec3(.82,.91,1.),vec3(1.05,1.,.92),glow*glow),${thin}*(1.-.44*smoothstep(0.,22.,airRay.y)));}`);
 T.ShaderChunk.fog_pars_fragment=T.ShaderChunk.fog_pars_fragment.replace('varying vec3 vFogSpot;','varying vec3 vFogSpot;varying vec4 vAir;');
}
T.ShaderChunk.fog_fragment=T.ShaderChunk.fog_fragment.replace('gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );',frugal?`
#ifdef NIGHT_STATE
 gl_FragColor.rgb=mix(fogColor*mix(vAir.rgb,vec3(1.),fogFactor),gl_FragColor.rgb,(1.-fogFactor)*exp(-max(0.,vFogDepth-10.)*vAir.w));
#else
 gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,fogFactor);
#endif`:`
#ifdef NIGHT_STATE
 if(vFogDepth>10.){
  vec3 airRay=vFogSpot*mat3(viewMatrix);
  float thickness=1.-.44*smoothstep(0.,22.,airRay.y);
  float density=${thin};
  float veil=1.-(1.-fogFactor)*exp(-(vFogDepth-10.)*density*thickness);
  #ifdef SKY_AIR
   vec3 mist=airColour(airRay/vFogDepth,fogFactor);
  #else
   // The smaller levels use the fog colour already set for this hour and weather.
   float glow=max(0.,dot(airRay,nightState[${SUN}].xyz)/vFogDepth);
   vec3 airTint=mix(vec3(.82,.91,1.),vec3(1.05,1.,.92),glow*glow);
   vec3 mist=fogColor*mix(airTint,vec3(1.),fogFactor);
  #endif
  gl_FragColor.rgb=mix(gl_FragColor.rgb,mist,veil);
 }
#else
 gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,fogFactor);
#endif`);
export const radiance=new T.DataTexture(null,1,1,T.RGBAFormat,T.HalfFloatType);
// Water and paint share the texture object. Decode its HDR pixels only for the full renderer.
export function skyTexture(){
 if(radiance.image.data||radiance.type!==T.HalfFloatType)return radiance;
 const baked=bakeSky(hdr,T.DataUtils.toHalfFloat);
 if(baked){
  // Under their old name the bytes would stay even with the picture on the graphics card.
  const {byteOffset,length}=baked.data;baked.data=new Uint32Array(moveOut(hdr),byteOffset,length);
  radiance.format=T.RGBFormat;radiance.type=T.UnsignedInt5999Type;radiance.image=baked;handOver(radiance);
 }else{const {data,width,height}=new HDRLoader().parse(hdr.buffer);radiance.image={data,width,height};moveOut(hdr)}
 radiance.needsUpdate=true;return radiance;
}
radiance.flipY=true;
radiance.wrapS=T.RepeatWrapping;
radiance.magFilter=radiance.minFilter=T.LinearFilter;
export const skyShader=nightDeclare+`
 uniform sampler2D clouds;
 vec3 daylight(vec3 v) {
   vec2 skyUV = vec2(atan(v.z,v.x)*0.15915494+${rotation}, .5+asin(clamp(v.y,-1.,1.))*.31830989);
   vec3 col = texture2D(clouds,skyUV).rgb;
   ${december?'':`float cosine=max(0.,dot(v,${sunVector}));
   col/=1.+1.41*pow(cosine,5.);`}
   vec3 mapped = 1.-exp(-max(vec3(.015),col*vec3(3.28,3.54,3.7)-vec3(.195,.14,.08)));
   ${december?`
   float cloud=dot(mapped,vec3(.33));
   return mix(vec3(.64,.69,.74),mix(vec3(.45,.52,.62),vec3(.61,.67,.75),cloud),smoothstep(.0,.32,v.y));
   `:winter?`   // Breaks of blue between the clouds and a low, warm disc through suspended snow.
   float cloud=smoothstep(.30,.88,mapped.r);
   vec3 blue=mix(vec3(.50,.64,.78),vec3(.17,.34,.60),smoothstep(.0,.56,v.y));
   vec3 lit=mix(blue,mix(vec3(.53,.60,.69),vec3(.97,.92,.87),cloud),cloud);
   lit=mix(vec3(.75,.80,.85),lit,smoothstep(.0,.18,v.y));
   return lit+vec3(1.,.78,.53)*(.22*pow(cosine,9.)+.52*pow(cosine,120.)+1.4*pow(cosine,2400.));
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
   col=mix(col,vec3(.62,.36,.22),nightState[2].x*${winter?'.48':veer('.55','.12')}*(1.-smoothstep(.0,.13,v.y)));
   col=mix(col,vec3(.95,.38,.13),nightState[2].x*${winter?'.56':veer('.6','.08')}*side*(1.-smoothstep(.02,.42,v.y))*smoothstep(-.02,.05,v.y));
   // The low sun itself, a little flattened, and the light it leaves in the haze.
   float off=distance(v*vec3(1.,1.12,1.),sun*vec3(1.,1.12,1.)),up=smoothstep(-.012,.004,v.y)*nightState[${SUN}].w;
   col+=up*(vec3(1.,.50,.17)*(.55*exp(-off*7.)+.5*exp(-off*30.))${winter?'*.85':`*(1.-${gloom})`});
   return mix(col,vec3(1.,.86,.60),up*(1.-smoothstep(.0135,.0165,off))*(1.-${gloom}));
 }`;
export function lights(scene,renderer){
 const haze=december?0xa3b0bd:winter?0xe4eaf0:0xd2dfe9;
 scene.background=new T.Color(haze);scene.fog=new T.Fog(haze,december?20:view.basic?26:view.poor?34:view.light?42:rich?winter?130:180:winter?46:88,view.basic?125:view.poor?180:december?view.pick(235,view.thrifty?235:260,280):winter?view.pick(235,view.thrifty?250:300,345,400):view.pick(235,view.thrifty?270:340,424));
 const {near:NEAR,far:END}=scene.fog,rainEnd=view.basic?125:view.pick(215,view.thrifty?235:280,330,360);
 const dome=december?new T.HemisphereLight(0xcedbf4,0xb6adb2,1.83):
   winter?new T.HemisphereLight(0xd7e6ff,0xb9c3cf,1.98):new T.HemisphereLight(0xe4eeff,0xb5b3ab,2.05);scene.add(dome);
 const sun=new T.DirectionalLight(december?0xdfe7ee:winter?0xffe4c2:0xffebd0,december?.49:3.55),near=new T.DirectionalLight(0,1);
 scene.add(sun,sun.target,near,near.target);
 sun.castShadow=true;sun.shadow.mapSize.setScalar(SIZE);
 near.castShadow=true;near.shadow.mapSize.setScalar(plus?3072:pick(hd?1024:512,hd?1536:thrifty?512:1024,1024,2048));
 for(const [lamp,r] of [[sun,REACH],[near,pick(11,16,19)]]){
   Object.assign(lamp.shadow.camera,{left:-r,right:r,top:r,bottom:-r,near:.5,far:300});
   lamp.shadow.camera.updateProjectionMatrix();
   lamp.shadow.bias=ultra&&lamp===sun?-.00007:-.00015;lamp.shadow.normalBias=AWAY;
   // The smaller texels let the shadow meet the tyres and mirrors with less separation.
   if(plus&&lamp===near){lamp.shadow.bias=-.00009;lamp.shadow.normalBias=.017}
   lamp.shadow._frustum=new Casters(lamp===near);
 }
 sun.shadow.autoUpdate=false;
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;
 const sky=new T.Mesh(new T.SphereGeometry(575,24,16),new T.ShaderMaterial({
 side:T.BackSide,depthWrite:false,uniforms:rich?{cover:{value:grey?null:clouds()},...nightUniforms,...airUniforms}:{clouds:{value:radiance},...nightUniforms,...changeable&&{skyHaze:{value:new T.Vector4()}}},
 vertexShader:`varying vec3 dir; void main(){dir=${rich?'(modelMatrix*vec4(position,1.)).xyz-cameraPosition':'position'};gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:(rich?heaven(sunlight):skyShader)+`varying vec3 dir;${changeable&&!rich?'uniform vec4 skyHaze;':''}
 void main(){
   ${rich?'vec3 v=normalize(dir);vec4 all=heaven(v);vec3 col=all.rgb;float open=1.-all.a;':'vec3 v=normalize(dir),col=outdoors(v);const float open=1.;'+(changeable?'col=mix(col,skyHaze.rgb,min(1.,skyHaze.w*1.6)*exp(-max(v.y-.05,0.)*mix(9.,1.7,min(1.,skyHaze.w))));':'')}
   if(nightState[2].z>0.&&v.y>${rich?'.045':'.02'}){
    float moon=distance(v,normalize(vec3(-.62,.36,-.70)));
    vec2 face=(v-normalize(vec3(-.62,.36,-.70))).xy*46.;
    float seas=.82+.18*sin(face.x*2.3+1.)*sin(face.y*2.9+sin(face.x*3.));
    col=mix(col,vec3(.92,.93,.88)*seas,(1.-smoothstep(.0215,.0235,moon))*nightState[2].z*(.12+.88*open));
    col+=vec3(.10,.13,.19)*exp(-moon*9.)*nightState[2].z;
   }
   gl_FragColor=linearToOutputTexel(vec4(col,1.));
   if(linearToOutputTexel(vec4(.25)).r>.3)gl_FragColor.rgb=townGrade(gl_FragColor.rgb,${weatherTones});
   ${rich?'gl_FragColor.rgb+=(fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.; // no bands in the wide, smooth blue':''}
 }`
 }));sky.renderOrder=1; // after the solid things, only where they leave it visible
 scene.add(sky);
 const haze_=sky.material.uniforms.skyHaze?.value;
 const stars=winter||december?null:makeStars(scene,sky,sunlight);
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
 const FLASH=new T.Color(0xdfe6ff),MIST=view.basic?80:view.pick(90,95,105,110),smoothMist=m=>1-(1-Math.min(1,m))**2;let misty=0;
 function daylight(){
   seen=time.version;const {night,warm}=time;
   stars?.(time.hour,nightUniforms.nightState.value[10]);
   if(rich)tintAir(scene.fog.color,T.MathUtils.radToDeg(height));else air(scene.fog.color);
   scene.background.copy(scene.fog.color);
   const {rain,veil,flash,storm}=time,mist=time.mist*(.62+.38*misty);
   if(flash&&!rich)scene.fog.color.lerp(FLASH,flash*.4);
   scene.fog.near=lerp(lerp(NEAR,24,veil),0,Math.min(1,mist*1.3))*sight.share;scene.fog.far=lerp(lerp(END,rainEnd,veil),MIST,smoothMist(mist))*sight.share;
   haze_?.set(scene.fog.color.r,scene.fog.color.g,scene.fog.color.b,Math.max(mist,flash*.5));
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
   let noon=1;
   for(const [lamp,color,dry] of day){
     const [grey,dim]=rainLight.get(lamp),level=lerp(dry,dim,rain);if(lamp===sun)noon=level;
     lamp.color.copy(color).lerp(grey,rain);
     if(lamp===sun)lamp.color.lerp(gold,set*.8);
     lamp.color.lerp(moon,lamp===sun?moonrise:night).lerp(low,warm*(lamp===sun?.8:.28));
     lamp.intensity=level+((lamp===sun?winter?.20:lerp(.26,.08,rain):winter?.34:lerp(.20,.25,rain))-level)*night;
   }
   // The low sun stays strong until it touches the horizon. Then there is only
   // the sky, until the moonlight comes up.
   if(moonrise)sun.intensity*=moonrise;
   else sun.intensity=noon*T.MathUtils.clamp((1.08-sunset)/.3,0,1);
   // Fog takes the shadows away, a storm the last of the day, and lightning is white from all over the sky.
   if(changeable){sun.intensity*=(1-.72*mist)*(1-.4*storm);dome.intensity*=1-.34*storm;if(flash){dome.intensity+=flash*lerp(1.5,1.1,night);dome.color.lerp(FLASH,flash*.8)}}
   dome.groundColor.copy(earth).lerp(rainEarth,rain).lerp(soil,night);
 }

 // All maps are drawn inside renderer.render. The next town map and the next coarse map are drawn in the background,
 // a part in each frame, so that no single frame takes longer than the rest. In one piece they doubled the
 // triangles of a frame, several times a second at speed.
 const {shadowMap}=renderer,drawShadows=shadowMap.render,clear=renderer.clear,extra=[],casters=[],casting=new WeakSet();
 // three.js always gives a target colours as well. Here nobody reads them, and at 4096 x 4096 they would only cost memory and filling.
 const colourless=map=>{
  const {state,properties}=renderer,gl=renderer.getContext(),target=renderer.getRenderTarget(),colours=properties.get(map.texture).__webglTexture;
  if(!colours)return; // a renderer that draws nothing
  state.bindFramebuffer(gl.FRAMEBUFFER,properties.get(map).__webglFramebuffer);
  gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,null,0);
  if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE)gl.deleteTexture(colours);
  else gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,colours,0);
  state.bindFramebuffer(gl.FRAMEBUFFER,null);renderer.setRenderTarget(target);
 };
 // Made at once: their first use comes a few metres after the start.
 const plate=(size=SIZE)=>{
  // 16 bits are steps of 5 mm, a quarter of the least gap between a surface and its shadow.
  const map=new T.WebGLRenderTarget(size,size,{minFilter:T.NearestFilter,magFilter:T.NearestFilter,format:T.RedFormat,depthTexture:new T.DepthTexture(size,size,ultra?T.UnsignedShortType:T.UnsignedIntType)});
  if(asked){const d=map.depthTexture;d.compareFunction=T.LessEqualCompare;d.magFilter=d.minFilter=T.LinearFilter}
  renderer.initRenderTarget(map);if(ultra)colourless(map);
  // three.js hands the texture of a map to the shaders. Once the target is made, that may be the depth.
  Object.defineProperty(map,'texture',{value:map.depthTexture});
  return map;
 };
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
 let distant=null;
 sun.shadow.map=plate();near.shadow.map=plate(near.shadow.mapSize.x);
 const next=background(PARTS,{...box(REACH),near:.5,far:300},plate(),()=>{
  const {shadow}=next.light,shown=sun.shadow.map;
  sun.shadow.map=shadow.map;shadow.map=shown;sun.shadow.matrix.copy(shadow.matrix);
  sun.target.position.copy(next.light.target.position);sun.position.copy(next.light.position);
 });
 if(FAR){
  renderer.initRenderTarget(farMap);if(ultra)colourless(farMap); // the mirrors may ask for it before the first shadows are drawn
  const hidden=farTarget();renderer.initRenderTarget(hidden);if(ultra)colourless(hidden);
  distant=background(ultra?8:PARTS,{...box(FAR),near:1,far:1100},hidden,()=>{
   distant.light.shadow.matrix.toArray(farMatrix);
   const {state,properties}=renderer,gl=renderer.getContext(),target=renderer.getRenderTarget();
   state.bindFramebuffer(gl.READ_FRAMEBUFFER,properties.get(hidden).__webglFramebuffer);
   state.bindFramebuffer(gl.DRAW_FRAMEBUFFER,properties.get(farMap).__webglFramebuffer);
   gl.blitFramebuffer(0,0,FAR_SIZE,FAR_SIZE,0,0,FAR_SIZE,FAR_SIZE,gl.DEPTH_BUFFER_BIT,gl.NEAREST);
   state.bindFramebuffer(gl.READ_FRAMEBUFFER,null);renderer.setRenderTarget(target);
  });
 }
 // The near map needs the visible casters and all unbounded meshes, even in a hidden group.
 // Only a far map needs to remember which materials cast a shadow elsewhere in the town.
 function visit(o,visible){
  visible=visible&&o.visible;
  if(o.isMesh){
   if(!o.frustumCulled)boundless.add(o);
   if(!o.userData.moves){
    if(o.castShadow){
     if(FAR)casting.add(o.material);
     if(visible)casters.push(o);
    }else if(FAR&&visible)extra.push(o);
   }
  }
  const children=o.awake&&o!==scene?o.awake():o.children; // a car far away, see far-car.js
  for(let i=0;i<children.length;i++)visit(children[i],visible);
 }
 function gather(world){
  boundless.clear();extra.length=casters.length=0;
  visit(world,true);
  // A caster using the same material may have come later in the tree.
  if(FAR){
   let n=0;
   for(const o of extra)if(casting.has(o.material))extra[n++]=o;
   extra.length=n;
  }
 }
 function draw(lamps,world,camera,all){
  for(const o of boundless)o.frustumCulled=true;
  if(all)for(const o of extra)o.castShadow=true;
  drawShadows(lamps,world,camera);
  if(all)for(const o of extra)o.castShadow=false;
  for(const o of boundless)o.frustumCulled=false;
 }
 let first=null; // see prime()
 shadowMap.render=(lamps,world,camera)=>{
  if(!shadowMap.autoUpdate||!lamps.length)return;
  if(first){const prime=first;first=null;prime(camera)}
  const {needsUpdate}=sun.shadow,job=next.part>=0?next:distant?.part>=0?distant:null;
  if(needsUpdate||job?.part===0)gather(world);
  draw(lamps,world,camera,ultra&&needsUpdate);
  if(!job||needsUpdate&&!job.whole)return;
  const {shadow}=job.light,all=ultra||job===distant;
  if(!job.part&&!job.whole){shadow.updateMatrices(job.light);shadow._frustum.divide(casters,job.parts,all?extra:null)}
  shadow._frustum.parts=job.whole?1:job.parts;shadow._frustum.part=job.part;
  if(job.part>0)renderer.clear=()=>{};
  draw([job.light],world,camera,all);
  renderer.clear=clear;
  if(job.whole||++job.part===job.parts){job.part=-1;job.finish()}
 };
 /** The spot in whole texels of a map, so that the edges of its shadows do not crawl. */
 const snap=(x,y,z,texel)=>{
  spot.set(x,y,z);const a=spot.dot(side),b=spot.dot(up);
  return spot.addScaledVector(side,Math.round(a/texel)*texel-a).addScaledVector(up,Math.round(b/texel)*texel-b);
 };
 const update=(x,z)=>{
   if(sight.share!==sight.goal){ // slowly, so that nobody sees the haze move
    const d=sight.goal-sight.share;sight.share=Math.abs(d)<.001?sight.goal:sight.share+Math.sign(d)*.0006;seen=-1;
   }
   if(time.mist)misty=dampAhead(x,z);
   if(seen!==time.version||time.flash)daylight();
   const now=skyTime.now();drift(now);
   if(!calm)nightUniforms.nightState.value[11]=now*5; // metres the clouds have drifted
   sky.position.set(x,H(x,z),z);
   const y=H(x,z),fallen=inMotion()?-1:damageCount(),strays=Math.hypot(X-x,Z-z),stirs=fallen<0||fallen!==stirred;
   stirred=fallen; // something falls, settles or is put back
   near.target.position.set(x,y,z);near.position.copy(near.target.position).addScaledVector(way,143);
   // A map that is still being drawn is finished first, or a slow computer would never get to see one.
   if(strays>(ultra?9:7)&&!(next.part>=0&&strays<40&&!stirs)){
     X=x;Z=z;snap(x,y,z,texel);
     if(strays<40&&!stirs)next.place(spot,143);
     else{
      sun.target.position.copy(spot);sun.position.copy(spot).addScaledVector(way,143);
      sun.shadow.needsUpdate=true;next.part=-1;
     }
   }else if(stirs){
     sun.shadow.needsUpdate=true;
     // The map in the background would show how things stood a moment ago.
     if(next.part>=0){next.part=-1;sun.target.position.copy(next.light.target.position);sun.position.copy(next.light.position)}
   }
   // Rarely, and not in the same frame as the town map unless the view has jumped.
   const strayed=Math.hypot(farX-x,farZ-z);
   if(FAR&&strayed>30&&(strayed>60||distant.part<0&&!sun.shadow.needsUpdate)){
     farX=x;farZ=z;distant.place(snap(x,y,z,farTexel),550);
     distant.whole=strayed>60;
   }
 };
 /** One thing of every kind that has a shadow shader of its own, with its material. */
 const kindsOf=world=>{
  const kinds=new Map();
  world.traverse(o=>{
   if(!o.isMesh||!o.castShadow&&!o.userData.casts||o.count===0&&!o.instanceMatrix)return;
   for(const m of [].concat(o.material)){
    const d=o.customDepthMaterial,cut=m.alphaTest>0||m.alphaToCoverage,key=[d?.uuid,m.shadowSide??m.side,m.visible,!!m.map,!!m.alphaMap,cut,o.isInstancedMesh,!!o.instanceColor,o.geometry.morphAttributes.position?.length,o.geometry.isInstancedBufferGeometry,!!o.isSkinnedMesh].join();
    if(!kinds.has(key))kinds.set(key,[o,m]);
   }
  });
  return [...kinds.values()];
 };
 /**
  * Builds the shadow shaders of everything that will throw a shadow somewhere (`userData.casts`: only from near by), before anybody drives: renderer.compile() leaves them out,
  * and the first look at each kind of thing would then stop the picture. One thing of every kind is drawn into a tiny map, in the next
  * picture: only there three.js knows how many lights there are, and with another number it would build other shaders.
  */
 /**
  * Hands the shadow shaders of `world` over and waits for none of them: prime() alone would stop the picture for each. three.js keeps its own
  * material for shadows to itself, but one that is made alike finds the same shaders. Returns those materials.
  */
 update.shades=(world,camera)=>{
  if(!shadowMap.enabled)return [];
  const twins=kindsOf(world).filter(([o])=>!o.customDepthMaterial).map(([o,m])=>{
   const depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,map:m.map||null,alphaMap:m.alphaMap||null,alphaTest:m.alphaToCoverage?.5:m.alphaTest,side:m.shadowSide??[T.BackSide,T.FrontSide,T.DoubleSide][m.side]});
   return Object.create(o,{material:{value:depth}});
  }),lamps=[],target=renderer.getRenderTarget();
  scene.traverseVisible(o=>{if(o.isLight)lamps.push(o)});
  try{
   renderer.setRenderTarget(sun.shadow.map);
   // Shadows are drawn under the lamps of the scene, but without its haze and its sky.
   return [...renderer.compile({traverse:f=>twins.forEach(f),traverseVisible(){}},camera,{isScene:true,background:null,fog:null,environment:null,overrideMaterial:null,traverseVisible:f=>lamps.forEach(f)})];
  }finally{renderer.setRenderTarget(target)}
 };
 /** Both maps are drawn anew in the next frame: houses have come back to where he has jumped, see paging.js. */
 update.anew=()=>{X=farX=Infinity};
 update.prime=world=>{
  const {light}=background(1,box(1),new T.WebGLRenderTarget(4,4),()=>{}),{shadow}=light,old=[];
  const list=[...new Set(kindsOf(world).map(([o])=>o))];
  // They share one material, and three.js looks for its shader again only when the next thing is instanced and the last was not, or the
  // other way round. So each comes after one of the other sort.
  const shared=o=>!o.customDepthMaterial&&![].concat(o.material).some(m=>m.alphaTest>0||m.alphaToCoverage),other=[true,false].map(many=>list.find(o=>!!o.isInstancedMesh===many&&shared(o)));
  const row=list.flatMap(o=>[other[o.isInstancedMesh?1:0],o]).filter(Boolean);
  first=camera=>{
   // A list that is still empty draws nothing, and its shader would wait for the first one in it.
   for(const o of list){old.push([o.visible,o.frustumCulled,o.children,o.castShadow,o.count]);o.visible=o.castShadow=true;o.frustumCulled=false;o.children=[];if(o.isInstancedMesh)o.count||=1}
   shadow._frustum={setFromProjectionMatrix(){},intersectsObject:()=>true};
   try{drawShadows([light],{visible:true,layers:world.layers,children:row},camera)}
   finally{list.forEach((o,i)=>{[o.visible,o.frustumCulled,o.children,o.castShadow]=old[i];if(o.isInstancedMesh)o.count=old[i][4]});shadow.map.dispose()}
  };
  return list.length;
 };
 return update;
}
