import * as T from 'three';
import {Reflector} from 'three/addons/objects/Reflector.js';
import {texturesReady} from './imported.js';
import {carSteps} from './cars.js';
import {later} from './cabin-finish.js';
import {sizeOf} from './contact.js';
import {light} from './device.js';
import {gradual} from './steps.js';

// The camera and the car stand still. Draw the mirror once per framing,
// with a wider blur across the floor than along the sill.
function floor(renderer){
 const shader={...Reflector.ReflectorShader,fragmentShader:`
  uniform sampler2D tDiffuse;
  varying vec4 vUv;
  void main(){
   vec2 st=vUv.xy/vUv.w;
   float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
   vec3 base=vec3(0.),c;
   for(int i=0;i<10;i++){
    float a=float(i)*2.4+grain*6.28;
    c=texture2D(tDiffuse,st+vec2(.003,.017)*vec2(cos(a),sin(a))*sqrt(float(i)/10.)).rgb;
    base+=c*(c*(c*.3053+.6822)+.0125); // from the colours of the screen back to light
   }
   gl_FragColor=vec4(base*.024+vec3(.013,.017,.024)*(.65+.7*grain),1.);
   #include <colorspace_fragment>
  }`};
 const size=light?256:512;
 const plane=new Reflector(new T.PlaneGeometry(80,80),{shader,textureWidth:size,textureHeight:size,multisample:0});
 // As in post.js: every part of the car keeps the very program it has on the screen. With another kind of picture each shader would be built twice.
 const target=plane.getRenderTarget();
 target.isXRRenderTarget=true;target.texture.colorSpace=T.SRGBColorSpace;
 // The strip of light is brighter than the screen can show. Cut off there, it would change its colour in the floor.
 if(!renderer.extensions.has('EXT_color_buffer_float'))Object.assign(target.texture,{type:T.UnsignedByteType,internalFormat:'RGBA8'});
 plane.rotation.x=-Math.PI/2;plane.position.y=-.005;
 return plane;
}
/**
 * One room for every car, so that its lamps and what was built for them stay. `within(scene,camera)` hands shaders over one in a frame, see shader-work.js:
 * asked for all at once, the thirty of a car stopped the picture for up to ten seconds.
 */
export function garageStudio(renderer,within){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(32,1,.05,110),plane=floor(renderer);
 scene.add(plane,new T.HemisphereLight(0xe4eeff,0xb5b3ab,.72));
 function lamp(x,y,z,color,power){
  const light=new T.PointLight(color,power,18);
  light.position.set(x,y,z);scene.add(light);
 }
 lamp(-3,3,2,0xff8844,98);lamp(1,4,0,0xf2f7ff,65);lamp(4,2,4,0x55bcff,75);
 const key=new T.DirectionalLight(0xffebd0,1.14);
 key.position.set(71,86,-90);scene.add(key);
 const wall=new T.Mesh(new T.PlaneGeometry(90,60),new T.ShaderMaterial({
  vertexShader:`varying vec3 pos;
   void main(){
    pos=(modelMatrix*vec4(position,1.)).xyz;
    gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
   }`,
  fragmentShader:`varying vec3 pos;
   void main(){
    float x=dot(pos.xz,vec2(.707,.707)),y=pos.y;
    vec3 c=mix(vec3(1.,.24,.052),vec3(.078,.55,1.),smoothstep(-2.,2.,x));
    float stripe=abs(y-1.6);
    gl_FragColor=vec4(vec3(.006,.009,.017)+c*(.24*exp(-.55*y-.06*x*x)+.22*exp(-stripe*7.)+2.*(1.-smoothstep(.013,.032,stripe))),1.);
    // Seen from below it is the picture for the floor, and that gets the colours of the screen (colour-grade.js) when it is shown.
    if(cameraPosition.y<0.)gl_FragColor=linearToOutputTexel(gl_FragColor);
    else{
     #include <colorspace_fragment>
    }
   }`
 }));
 wall.rotation.y=3*Math.PI/4;wall.position.set(-5,29,5);scene.add(wall);
 const mirror=plane.onBeforeRender,still=()=>{},prepare=within?.(scene,camera),pending=[];
 // The wheels stand still, so nothing is built for the spokes in a blur and whatever else is hidden.
 const shown={visible:true,children:scene.children,traverse:f=>scene.traverseVisible(f)};
 let car=null,kind,work,wait=null,last=0,span,mid,height;
 function clear(){
  for(const drop of pending)drop();pending.length=0;
  if(car){car.group.removeFromParent();car.dispose()}
  car=work=wait=null;plane.getRenderTarget().dispose();
 }
 return {
  clear,
  /** Begins with another car. It is there to be drawn when ready() says so. */
  show(id,look){
   clear();kind=id;last=0;
   const size=sizeOf({kind});({height=1.48}=size);span=Math.max(2.6,(size.front+size.rear)*.61);mid=(size.rear-size.front)/2;
   work=gradual(carSteps(kind,{...look,phone:light}));
  },
  /** Works on it for about `ms` milliseconds and tells whether it can be drawn without stopping the picture. */
  ready(ms){
   if(!car){
    if(!later(()=>work.work(ms),pending))return false;
    const made=car=work.made;pending.length=0;
    car.update(0,0,0,false,false,0,.1);scene.add(car.group);wait=prepare?.(shown);
    // An imported paint map can finish decoding after the first frame.
    texturesReady(kind).then(()=>{if(car===made)last=0});
   }
   if(wait?.())wait=null;
   return !wait;
  },
  draw(aspect){
   if(last!==aspect){
    last=aspect;
    const distance=Math.max(8,span*(aspect<1?3.7:4.9)/aspect,height*6);
    camera.position.set(distance*.743,1.35,mid-distance*.669);
    camera.lookAt(0,height*.46,mid);camera.aspect=aspect;
    // Leave the bottom third to the car details and actions.
    camera.setViewOffset(aspect*1000,1000,0,aspect<1?135:176,aspect*1000,1000);
    plane.onBeforeRender=mirror;
   }
   renderer.render(scene,camera);
   plane.onBeforeRender=still;
  }
 };
}
