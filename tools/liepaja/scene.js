// tools/shot.mjs entry. A dusk tracking shot, with the game's Ultra+ sky,
// asphalt aggregate, car, wheel blur and post-processing.
import * as T from 'three';
import {plus} from '../../src/device.js';
import {makeCar} from '../../src/cars.js';
import {texturesReady} from '../../src/imported.js';
import {probeReady} from '../../src/car-finish.js';
import {postEffects} from '../../src/post.js';
import {nightUniforms,setHour,SUN} from '../../src/night.js';
import {airUniforms,clouds,drift,heaven,tintAir} from '../../src/heaven.js';
import {fine,fineReady} from '../../src/fine.js';
import {chippings} from '../../src/road-relief.js';
import asphalt from '../../data/materials/asphalt_01.jpg';
import {roadAngle,roadAt} from './map.js';
import {street} from './street.js';
import {drive,duration,fps} from './drive.js';

function wetRoad(reflection){
 const material=new T.ShaderMaterial({
  uniforms:{reflection:{value:reflection.texture},grit:{value:chippings()},tar:{value:fine(asphalt)}},
  vertexShader:`varying vec3 world;varying vec4 clip;
   void main(){
    world=(modelMatrix*vec4(position,1.)).xyz;
    gl_Position=clip=projectionMatrix*viewMatrix*vec4(world,1.);
   }`,
  fragmentShader:`varying vec3 world;varying vec4 clip;
   uniform sampler2D reflection,grit,tar;
   void main(){
    vec2 p=world.xz,screen=.5+.5*clip.xy/clip.w;
    vec3 stone=texture2D(grit,p/1.9).rgb-.5;
    float grains=stone.r+.46*(texture2D(grit,p*.21).r-.5)+.22*(texture2D(grit,p*1.41).r-.5);
    float wear=texture2D(tar,p*vec2(.079,.24)).g-.312;
    float variation=texture2D(tar,p*.039).g-.312;
    float water=smoothstep(-.037,.049,variation+.56*wear-.13*grains);
    vec2 ripple=vec2(stone.g*.08,stone.b*.15+wear*.56)*(.96-.72*water);
    vec3 mirror=texture2D(reflection,vec2(screen.x,1.-screen.y)+ripple).rgb;
    float grazing=1.-abs(normalize(cameraPosition-world).y);
    float shine=(.024+.55*pow(grazing,5.))*(.32+.67*water);
    vec3 base=vec3(.043,.052,.071)*clamp(1.+grains*3.2+wear*3.+variation*2.,.36,1.9);
    gl_FragColor=linearToOutputTexel(vec4(mix(base,mirror,shine),1.));
   }`
 });
 const ribbon=new T.PlaneGeometry(320,9.42,320,1).rotateX(-Math.PI/2);
 const pos=ribbon.attributes.position;
 for(let i=0;i<pos.count;i++){
  const x=pos.getX(i)+20;
  pos.setXYZ(i,x,.01,roadAt(x)+pos.getZ(i));
 }
 return new T.Mesh(ribbon,material);
}

async function setup(w,h){
 if(!plus)throw Error('Vajag season=ultraplus');
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(51,w/h,.05,480);
 const renderer=new T.WebGLRenderer({preserveDrawingBuffer:true});
 renderer.debug.onShaderError=(gl,p,v,f)=>{throw Error(gl.getShaderInfoLog(v)+' '+gl.getShaderInfoLog(f)+' '+gl.getProgramInfoLog(p))};
 renderer.setSize(w,h,false);
 const post=postEffects(renderer,scene);post.enable(true);
 setHour(19.88);
 const sun=new T.Vector3(.97,.042,-.27).normalize();
 nightUniforms.nightState.value.set(sun.toArray(),4*SUN);
 scene.fog=new T.FogExp2(tintAir(new T.Color()),.009);
 const sky=new T.Mesh(new T.SphereGeometry(290,28,16),new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,uniforms:{...nightUniforms,...airUniforms,cover:{value:clouds()}},
  vertexShader:`varying vec3 dir;void main(){dir=position-cameraPosition;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:heaven(sun)+`varying vec3 dir;void main(){gl_FragColor=linearToOutputTexel(vec4(heaven(normalize(dir)).rgb,1.));}`
 }));sky.renderOrder=1;scene.add(sky);
 const key=new T.DirectionalLight(0xffc48b,2.1);
 key.position.set(60,63,46);key.castShadow=true;
 Object.assign(key.shadow.camera,{left:-105,right:105,bottom:-75,top:75,near:.2,far:240});
 key.shadow.camera.updateProjectionMatrix();key.shadow.mapSize.setScalar(2048);
 key.shadow.normalBias=.026;key.shadow.bias=-.00015;
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;
 renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;
 scene.add(new T.HemisphereLight(0xc9dfff,0xb09e98,1.9),key);
 const car=makeCar('m4',{plate:'LIEPĀJA'});
 scene.add(car.group);
 const reflected=camera.clone(),buffer=new T.WebGLRenderTarget(w/2,h/2);
 const road=wetRoad(buffer);scene.add(road);const capture=street(scene);
 await Promise.all([texturesReady('m4'),probeReady,fineReady()]);
 car.group.visible=false;road.visible=false;capture(renderer);car.group.visible=true;
 const track=drive(),smooth=T.MathUtils.smoothstep;
 let last=0;
 return (frame,square)=>{
  if(!Number.isInteger(frame)||frame<0||frame>=duration*fps)throw Error('Nederīgs kadra numurs');
  const t=frame/fps,index=t*100,i=Math.floor(index),a=track[i],b=track[i+1];
  const x=T.MathUtils.lerp(a.x,b.x,index-i),heading=roadAngle(x),z=roadAt(x)+2;
  car.group.position.set(x,.01,z);car.group.rotation.y=-Math.PI/2-heading;
  car.update(t-last,a.speed,0,false,false,0,1.5,a.rpm);
  car.chassis.rotation.x=a.pitch;last=t;drift(t+52);
  // Descend from the square, then move out over the tracks for the facade.
  const pan=smooth(t,3.25,6.18)*(1-smooth(t,6.65,9.84)),intro=1-smooth(t,0,2.45);
  const approach=1-smooth(t,3.6,5.3);
  const angle=.18+pan*1.41+intro*.36+approach*.23-heading;
  const range=7.1+pan*4.68+intro*17+approach*6.6;
  // Move inside the contact wires before descending to their height.
  const across=range*Math.sin(angle)-intro*(1-intro)*17.5;
  camera.position.set(x-range*Math.cos(angle),1.85-.24*pan+intro*17+approach*1.55,z+across);
  const aim=new T.Vector3(x+1.4*intro+approach*6,1.65+pan*2.27+approach*(2.88+1.6*smooth(t,3.15,4.35)),z-intro*10-approach*5.7);
  // A fixed comparison view from the square, outside the film track.
  if(square){
   camera.position.set(-63,1.75,-10);
   aim.set(-24,6.6,-16.3);
  }
  for(const view of [camera,reflected]){
   view.fov=square?32:51;view.updateProjectionMatrix();
  }
  camera.lookAt(aim);
  reflected.position.copy(camera.position);reflected.position.y*=-1;
  aim.y*=-1;reflected.lookAt(aim);
  road.visible=false;renderer.setRenderTarget(buffer);renderer.render(scene,reflected);
  renderer.setRenderTarget(null);road.visible=true;
  post.render(camera);
  return renderer.domElement;
 };
}
let shot;
export async function render(q){
 shot??=await setup(Number(q.get('w')||1280),Number(q.get('h')||720));
 return shot(Number(q.get('frame')||0),q.get('view')==='laukums');
}
