import * as T from 'three';
import {Reflector} from 'three/addons/objects/Reflector.js';
import {texturesReady} from './imported.js';
import {makeCar} from './cars.js';
import {sizeOf} from './contact.js';
import {light} from './device.js';

// The camera and the car stand still. Draw the mirror once per framing,
// with a wider blur across the floor than along the sill.
function floor(renderer){
 const shader={...Reflector.ReflectorShader,fragmentShader:`
  uniform sampler2D tDiffuse;
  varying vec4 vUv;
  void main(){
   vec2 st=vUv.xy/vUv.w;
   float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
   vec3 base=vec3(0.);
   for(int i=0;i<10;i++){
    float a=float(i)*2.4+grain*6.28;
    base+=texture2D(tDiffuse,st+vec2(.003,.017)*vec2(cos(a),sin(a))*sqrt(float(i)/10.)).rgb;
   }
   gl_FragColor=vec4(base*.024+vec3(.013,.017,.024)*(.65+.7*grain),1.);
   #include <colorspace_fragment>
  }`};
 const size=light?256:512;
 const plane=new Reflector(new T.PlaneGeometry(80,80),{shader,textureWidth:size,textureHeight:size,multisample:0});
 if(!renderer.extensions.has('EXT_color_buffer_float'))plane.getRenderTarget().texture.type=T.UnsignedByteType;
 plane.rotation.x=-Math.PI/2;plane.position.y=-.005;
 return plane;
}
export function garageStudio(renderer,kind,look){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(32,1,.05,110);
 const car=makeCar(kind,{...look,phone:light}),plane=floor(renderer);
 car.update(0,0,0,false,false,0,.1);
 scene.add(car.group,plane,new T.HemisphereLight(0xe4eeff,0xb5b3ab,.72));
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
    #include <colorspace_fragment>
   }`
 }));
 wall.rotation.y=3*Math.PI/4;wall.position.set(-5,29,5);scene.add(wall);
 const {front,rear,height=1.48}=sizeOf({kind}),span=Math.max(2.6,(front+rear)*.61),mid=(rear-front)/2;
 const mirror=plane.onBeforeRender,still=()=>{};
 let last=0;
 // An imported paint map can finish decoding after the first frame.
 texturesReady(kind).then(()=>{last=0});
 return {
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
  },
  dispose(){
   car.dispose();plane.geometry.dispose();plane.dispose();wall.geometry.dispose();wall.material.dispose();
  }
 };
}
