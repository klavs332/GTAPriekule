import * as T from 'three';
import {HDRLoader} from 'three/addons/loaders/HDRLoader.js';
import hdr from '../data/materials/kloofendal_38d_partly_cloudy_puresky.hdr';
import {H} from './height.js';
import {inMotion,damageCount} from './impacts.js';
import {winter,december,evening,night} from './season.js';
import {light} from './device.js';
import {clock} from './clock.js';

const moonWay=[-60,64,-82],moon=moonWay.map(n=>n/Math.hypot(...moonWay));
// Colours of each look: haze, sky and ground fill, sun, and where the sun stands.
const day={air:0xd2dfe9,fill:[0xd3e4ff,0xc9bda6,1.75],sun:[0xffeccb,2.85],way:[71,86,-90],fog:[68,424]};
const LOOK=december?{...day,air:0xa3b0bd,fill:[0xcedbf4,0xb6adb2,1.83],sun:[0xdfe7ee,.49],fog:[20,280]}:
 winter?{...day,air:0xe4eaf0,fill:[0xe3ecfa,0xb9c3cf,2.25],sun:[0xffefdc,1.2],fog:[40,345]}:
 evening?{...day,air:0xd9c3ab,fill:[0xb9cde4,0xc0a988,2.3],sun:[0xffb964,5],way:[-98,25,-19]}:
 night?{air:0x2b3a57,fill:[0x7d9be0,0x363f58,.85],sun:[0x9fbcf2,.62],way:moonWay,fog:[26,360]}:day;
/** Unit vector towards the sun (the moon at night). */
export const sunWay=new T.Vector3(...LOOK.way).normalize();
const vec=v=>`vec3(${v.toArray().map(n=>n.toFixed(5))})`;
// Clouds drift between the sun and the town in the looks that have a sun: how much they dim it.
const shade=evening?.3:winter||december||night?0:.7;

// The evening haze glows under the sun and cools away from it, in the sky and in the fog alike.
const HAZE=evening?`
 vec3 haze(vec2 way){
  float side=.5+.5*dot(way,${vec(sunWay.clone().setY(0).normalize())}.xz);
  return mix(vec3(.50,.50,.56),vec3(.96,.69,.43),side*side);
 }`:'';
if(evening){
 const {ShaderChunk:c}=T;
 c.fog_pars_vertex+='\n#ifdef USE_FOG\n varying vec2 vFogWay;\n#endif\n';
 c.fog_vertex+='\n#ifdef USE_FOG\n vFogWay=(mvPosition.xyz*mat3(viewMatrix)).xz;\n#endif\n';
 c.fog_pars_fragment+=`\n#ifdef USE_FOG\n varying vec2 vFogWay;${HAZE.replace('haze(','fogHaze(')}\n#endif\n`;
 c.fog_fragment=c.fog_fragment.replace('fogColor,','linearToOutputTexel(vec4(fogHaze(normalize(vFogWay)),1.)).rgb,');
}

// The town throws its shadow into one large map that is redrawn only after some
// metres of driving. Cars have a small, sharp map of their own in every frame.
// The second light carries that map and never shines.
T.ShaderChunk.shadowmap_pars_fragment+=`
#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS == 2
 float sunShadow(sampler2D map,vec2 size,float bias,vec4 at){
  vec3 p=at.xyz/at.w;p.z+=bias;
  vec2 rim=abs(p.xy-.5);float edge=max(rim.x,rim.y);
  if(edge>.497||p.z>1.)return 1.;
  vec2 t=p.xy*size,i=floor(t),f=t-i,one=1./size;i=(i+.5)*one;
  vec3 wx=vec3(1.-f.x,1.,f.x),wy=vec3(1.-f.y,1.,f.y);
  #define TAP(X,Y) texture2DCompare(map,i+vec2(X,Y)*one,p.z)
  float s=dot(wx,vec3(TAP(-1.,-1.),TAP(0.,-1.),TAP(1.,-1.)))*wy.x+dot(wx,vec3(TAP(-1.,0.),TAP(0.,0.),TAP(1.,0.)))+dot(wx,vec3(TAP(-1.,1.),TAP(0.,1.),TAP(1.,1.)))*wy.z;
  return mix(s*.25,1.,smoothstep(.44,.497,edge));
 }
#endif
${shade?`
#if NUM_DIR_LIGHTS == 2
 // Soft cloud shadows along the sun rays. The position comes from the camera, so
 // every lit material has it, and the idle colour of the second light is the wind.
 float cloudShade(){
  vec3 p=cameraPosition-vViewPosition*mat3(viewMatrix);
  vec2 q=(p.xz-p.y*vec2(${(sunWay.x/sunWay.y).toFixed(4)},${(sunWay.z/sunWay.y).toFixed(4)}))*.026-directionalLights[1].color.xy;
  q+=.9*sin(q.yx*vec2(.83,.71)+vec2(1.3,4.1));
  float n=sin(q.x)*sin(q.y*1.13)+.55*sin(q.x*.62-q.y*.47+2.);
  ${light?'':'n+=.28*sin(q.x*2.3+q.y*1.1)*sin(q.y*2.7-q.x*.9);'}
  return 1.-${shade.toFixed(2)}*smoothstep(.1,.85,n);
 }
#endif
`:''}`;
T.ShaderChunk.lights_fragment_begin=T.ShaderChunk.lights_fragment_begin.replace('#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )',`
#if defined( RE_Direct ) && NUM_DIR_LIGHTS == 2 && ( ! defined( USE_SHADOWMAP ) || NUM_DIR_LIGHT_SHADOWS == 2 )
 getDirectionalLightInfo(directionalLights[0],directLight);
 ${shade?'float cloud=cloudShade();directLight.color*=cloud;totalEmissiveRadiance*=.3+.7*cloud;':''}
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
export const skyShader=HAZE+`
 uniform sampler2D clouds;
 vec3 outdoors(vec3 v) {
   vec2 skyUV = vec2(atan(v.z,v.x)*0.15915494+.742, .5+asin(clamp(v.y,-1.,1.))*.31830989);
   vec3 col = texture2D(clouds,skyUV).rgb;
   vec3 mapped = 1.-exp(-max(vec3(.015),col*vec3(3.28,3.54,3.7)-vec3(.195,.14,.08)));
   ${december?`
   float cloud=dot(mapped,vec3(.33));
   return mix(vec3(.64,.69,.74),mix(vec3(.45,.52,.62),vec3(.61,.67,.75),cloud),smoothstep(.0,.32,v.y));
   `:winter?`   // An even, bright overcast with only a trace of cloud structure.
   float cloud=dot(mapped,vec3(.33));
   return mix(vec3(.79,.83,.87),mix(vec3(.70,.75,.80),vec3(.83,.865,.90),cloud),smoothstep(.0,.35,v.y));
   `:evening?`
   // Gold around the sun, blue overhead. The clouds of the photo catch the last warm light.
   float up=max(v.y,0.),side=.5+.5*dot(normalize(v.xz+1e-4),${vec(sunWay.clone().setY(0).normalize())}.xz),near=max(0.,dot(v,${vec(sunWay)}));
   vec3 sky=mix(haze(normalize(v.xz+1e-4)),vec3(.17,.31,.55),1.-exp(-up*3.6));
   sky=mix(sky,mix(vec3(.66,.57,.60),vec3(1.,.72,.48),side),.7*smoothstep(.5,.95,mapped.r)*smoothstep(.03,.28,up));
   sky+=vec3(1.,.60,.25)*(.28*pow(near,14.)+.45*pow(near,160.));
   return mix(sky,vec3(1.,.96,.84),smoothstep(.9994,.9998,near));
   `:night?`   // Broken rain clouds with the moon behind them. The town warms the haze a little.
   float cloud=smoothstep(.25,.95,dot(mapped,vec3(.33))),up=smoothstep(.0,.30,v.y);
   float moon=max(0.,dot(v,vec3(${moon.map(n=>n.toFixed(4))})));
   vec3 deep=mix(vec3(.007,.019,.064),vec3(.036,.056,.112),cloud);
   deep+=vec3(.20,.25,.33)*(pow(moon,26.)*.42+pow(moon,900.)*1.5)*(1.1-.7*cloud);
   return mix(vec3(.022,.040,.092)+vec3(.012,.004,.0)*exp(-abs(v.y)*16.),deep,up);
   `:'return mix(vec3(.64,.74,.815),mapped,smoothstep(.002,.19,v.y));'}
 }`;
export function lights(scene,renderer){
 const {air}=LOOK;
 scene.background=new T.Color(air);scene.fog=new T.Fog(air,december?20:light?35:LOOK.fog[0],light?235:LOOK.fog[1]);
 scene.add(new T.HemisphereLight(...LOOK.fill));
 const sun=new T.DirectionalLight(...LOOK.sun),near=new T.DirectionalLight(0,1); // see cloudShade for its colour
 scene.add(sun,sun.target,near,near.target);
 sun.castShadow=true;sun.shadow.mapSize.setScalar(light?1024:2048);
 const size=light?1024:2048,reach=light?36:56,own=light?11:19,back=evening?170:143;
 // A low sun stretches the height of both maps over the ground, so less of it is enough.
 const low=evening?.55:1,rise=reach*low;
 near.castShadow=true;near.shadow.mapSize.setScalar(light?512:1024);
 for(const [lamp,r,h] of [[sun,reach,rise],[near,own,own*low]]){
   Object.assign(lamp.shadow.camera,{left:-r,right:r,top:h,bottom:-h,near:.5,far:300});
   lamp.shadow.camera.updateProjectionMatrix();
   lamp.shadow.bias=-.00015;lamp.shadow.normalBias=.026;
   lamp.shadow._frustum=new Casters(lamp===near);
 }
 sun.shadow.autoUpdate=false;
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;
 const sky=new T.Mesh(new T.SphereGeometry(575,24,16),new T.ShaderMaterial({
 side:T.BackSide,depthWrite:false,uniforms:{clouds:{value:radiance}},
 vertexShader:'varying vec3 dir; void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:skyShader+`varying vec3 dir;
 void main(){
   gl_FragColor=linearToOutputTexel(vec4(outdoors(normalize(dir)),1.));
 }`
 }));sky.renderOrder=1; // after the solid things, only where they leave it visible
 scene.add(sky);
 // Move the large map in whole texels so that its edges do not crawl.
 const way=sunWay,side=new T.Vector3(0,1,0).cross(way).normalize(),up=way.clone().cross(side);
 const spot=new T.Vector3(),texel=2*reach/size,step=texel*low;
 let X=Infinity,Z=Infinity,stirred=0;
 return (x,z)=>{
   if(shade)near.color.setRGB(clock.value*.07-.4,clock.value*.04,0);
   sky.position.set(x,H(x,z),z);
   const y=H(x,z),fallen=inMotion()?-1:damageCount();
   near.target.position.set(x,y,z);near.position.copy(near.target.position).addScaledVector(way,back);
   if(Math.hypot(X-x,Z-z)>7){
     X=x;Z=z;spot.set(x,y,z);
     const a=spot.dot(side),b=spot.dot(up);
     spot.addScaledVector(side,Math.round(a/texel)*texel-a).addScaledVector(up,Math.round(b/step)*step-b);
     sun.target.position.copy(spot);sun.position.copy(spot).addScaledVector(way,back);
     sun.shadow.needsUpdate=true;
   }else if(fallen<0||fallen!==stirred)sun.shadow.needsUpdate=true; // something falls, settles or is put back
   stirred=fallen;
 }
}
