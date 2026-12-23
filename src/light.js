import * as T from 'three';
import {HDRLoader} from 'three/addons/loaders/HDRLoader.js';
import hdr from '../data/materials/kloofendal_38d_partly_cloudy_puresky.hdr';
import {H} from './height.js';
import {winter} from './season.js';
import {light} from './device.js';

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
   ${winter?`   // An even, bright overcast with only a trace of cloud structure.
   float cloud=dot(mapped,vec3(.33));
   return mix(vec3(.79,.83,.87),mix(vec3(.70,.75,.80),vec3(.83,.865,.90),cloud),smoothstep(.0,.35,v.y));
   `:'return mix(vec3(.64,.74,.815),mapped,smoothstep(.002,.19,v.y));'}
 }`;
export function lights(scene,renderer){
 const air=winter?0xe4eaf0:0xd2dfe9;
 scene.background=new T.Color(air);scene.fog=new T.Fog(air,light?35:winter?40:68,light?235:winter?345:424);
 scene.add(winter?new T.HemisphereLight(0xe3ecfa,0xb9c3cf,2.25):new T.HemisphereLight(0xdceaff,0xd8cdb8,2.03));
 const sun=new T.DirectionalLight(winter?0xffefdc:0xfff1d8,winter?1.05:2.13);
 scene.add(sun,sun.target);
 sun.castShadow=true;sun.shadow.mapSize.setScalar(light?1024:2048);
 const reach=light?32:50;
 Object.assign(sun.shadow.camera,{left:-reach,right:reach,top:reach,bottom:-reach,near:.5,far:300});
 sun.shadow.camera.updateProjectionMatrix();
 sun.shadow.bias=-.00015;sun.shadow.normalBias=.026;
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=light?T.PCFShadowMap:T.PCFSoftShadowMap;
 const sky=new T.Mesh(new T.SphereGeometry(575,24,16),new T.ShaderMaterial({
 side:T.BackSide,depthWrite:false,uniforms:{clouds:{value:radiance}},
 vertexShader:'varying vec3 dir; void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:skyShader+`varying vec3 dir;
 void main(){
   gl_FragColor=vec4(outdoors(normalize(dir)),1.);
   #include <colorspace_fragment>
 }`
 }));sky.renderOrder=-5;scene.add(sky);
 let X=Infinity,Z=Infinity;
 return (x,z)=>{
   sky.position.set(x,H(x,z),z);
   if(Math.hypot(X-x,Z-z)>6){
     X=x;Z=z;sun.position.set(x+71,H(x,z)+86,z-90);sun.target.position.set(x,H(x,z),z);
   }
 }
}
