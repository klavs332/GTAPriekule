import * as T from 'three';
import {HDRLoader} from 'three/addons/loaders/HDRLoader.js';
import hdr from '../data/materials/kloofendal_38d_partly_cloudy_puresky.hdr';
import {H} from './height.js';
import {inMotion,damageCount} from './impacts.js';
import {winter,december} from './season.js';
import {light} from './device.js';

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
export const skyShader=`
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
   `:'return mix(vec3(.64,.74,.815),mapped,smoothstep(.002,.19,v.y));'}
 }`;
export function lights(scene,renderer){
 const air=december?0xa3b0bd:winter?0xe4eaf0:0xd2dfe9;
 scene.background=new T.Color(air);scene.fog=new T.Fog(air,december?20:light?35:winter?40:68,light?235:december?280:winter?345:424);
 scene.add(december?new T.HemisphereLight(0xcedbf4,0xb6adb2,1.83):
   winter?new T.HemisphereLight(0xe3ecfa,0xb9c3cf,2.25):new T.HemisphereLight(0xd3e4ff,0xc9bda6,1.75));
 const sun=new T.DirectionalLight(december?0xdfe7ee:winter?0xffefdc:0xffeccb,december?.49:winter?1.2:2.85),near=new T.DirectionalLight(0,1);
 scene.add(sun,sun.target,near,near.target);
 sun.castShadow=true;sun.shadow.mapSize.setScalar(light?1024:2048);
 const size=light?1024:2048,reach=light?36:56;
 near.castShadow=true;near.shadow.mapSize.setScalar(light?512:1024);
 for(const [lamp,r] of [[sun,reach],[near,light?11:19]]){
   Object.assign(lamp.shadow.camera,{left:-r,right:r,top:r,bottom:-r,near:.5,far:300});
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
 const way=new T.Vector3(71,86,-90).normalize(),side=new T.Vector3(0,1,0).cross(way).normalize(),up=way.clone().cross(side);
 const spot=new T.Vector3(),texel=2*reach/size;
 let X=Infinity,Z=Infinity,stirred=0;
 renderer.domElement.addEventListener('webglcontextrestored',()=>X=Infinity); // the map is empty after a GPU reset
 return (x,z,speed=0,dir=0)=>{
   sky.position.set(x,H(x,z),z);
   const y=H(x,z),fallen=inMotion()?-1:damageCount();
   near.position.set(x+71,y+86,z-90);near.target.position.set(x,y,z);
   // At speed the map reaches further ahead of the car and is redrawn less often.
   const v=Math.abs(speed),lead=light?0:Math.sign(speed)*Math.min(12,v*.5);
   const u=x+Math.sin(dir)*lead,w=z-Math.cos(dir)*lead;
   if(Math.hypot(X-u,Z-w)>7+(light?0:Math.min(8,v*.25))){
     X=u;Z=w;spot.set(u,H(u,w),w);
     const a=spot.dot(side),b=spot.dot(up);
     spot.addScaledVector(side,Math.round(a/texel)*texel-a).addScaledVector(up,Math.round(b/texel)*texel-b);
     sun.target.position.copy(spot);sun.position.copy(spot).addScaledVector(way,143);
     sun.shadow.needsUpdate=true;
   }else if(fallen<0||fallen!==stirred)sun.shadow.needsUpdate=true; // something falls, settles or is put back
   stirred=fallen;
 }
}
