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
 return new T.Mesh(new T.PlaneGeometry(410,36).rotateX(-Math.PI/2),material);
}

async function setup(w,h){
 if(!plus)throw Error('Vajag season=ultraplus');
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(51,w/h,.05,480);
 const renderer=new T.WebGLRenderer({preserveDrawingBuffer:true});
 renderer.debug.onShaderError=(gl,p,v,f)=>{throw Error(gl.getShaderInfoLog(v)+' '+gl.getShaderInfoLog(f)+' '+gl.getProgramInfoLog(p))};
 renderer.setSize(w,h,false);
 const post=postEffects(renderer,scene);post.enable(true);
 setHour(20.32);
 const sun=new T.Vector3(.97,.042,-.27).normalize();
 nightUniforms.nightState.value.set(sun.toArray(),4*SUN);
 scene.fog=new T.FogExp2(tintAir(new T.Color()),.009);
 const sky=new T.Mesh(new T.SphereGeometry(290,28,16),new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,uniforms:{...nightUniforms,...airUniforms,cover:{value:clouds()}},
  vertexShader:`varying vec3 dir;void main(){dir=position-cameraPosition;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:heaven(sun)+`varying vec3 dir;void main(){gl_FragColor=linearToOutputTexel(vec4(heaven(normalize(dir)).rgb,1.));}`
 }));sky.renderOrder=1;scene.add(sky);
 const key=new T.DirectionalLight(0xffc48b,2.1);
 key.position.set(6,5,4);
 scene.add(new T.HemisphereLight(0xc9dfff,0xb09e98,1.9),key);
 const car=makeCar('m4',{plate:'LIEPĀJA'});
 car.group.rotation.y=-Math.PI/2;scene.add(car.group);
 const reflected=camera.clone(),buffer=new T.WebGLRenderTarget(w/2,h/2);
 const road=wetRoad(buffer);scene.add(road);street(scene);
 await Promise.all([texturesReady('m4'),probeReady,fineReady()]);
 const track=drive(),smooth=T.MathUtils.smoothstep;
 let last=0;
 return frame=>{
  if(!Number.isInteger(frame)||frame<0||frame>=duration*fps)throw Error('Nederīgs kadra numurs');
  const t=frame/fps,index=t*100,i=Math.floor(index),a=track[i],b=track[i+1];
  const x=T.MathUtils.lerp(a.x,b.x,index-i);
  car.group.position.set(x,0,3.98);
  car.update(t-last,a.speed,0,false,false,0,1.5,a.rpm);
  car.chassis.rotation.x=a.pitch;last=t;drift(t+52);
  // Arc to the left of the car, linger on the entrance, then trail the car again.
  const pan=smooth(t,.6,5.65)*(1-smooth(t,5.65,9.82));
  const angle=.13+pan*1.53,range=6.9+pan*3.2;
  camera.position.set(x-range*Math.cos(angle),1.78+1.32*pan,3.98+range*Math.sin(angle));
  const aim=new T.Vector3(x,1.75+pan*1.43,3.98);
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
 return shot(Number(q.get('frame')||0));
}
