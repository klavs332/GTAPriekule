import * as T from 'three';
import {pick} from './device.js';

const {clamp,smoothstep,smootherstep}=T.MathUtils;

// Use the same speed as the dial, independent of wheelspin. The short gate on
// actual speed lets the smoothed response fade all the way out under braking.
export function speedEnvelope(){
 let filtered=0;
 return {
  blur:0,fov:0,
  reset(speed){filtered=Math.abs(speed)*3.6},
  update(dt,speed,cockpit){
   const kmh=Math.abs(speed)*3.6;
   filtered+=(kmh-filtered)*(1-Math.exp(-7*dt));
   this.blur=smoothstep(kmh,70,110)*smootherstep(filtered,70,220);
   this.fov=cockpit?4.5*smoothstep(filtered,70,220):9*smoothstep(filtered,0,220);
  }
 };
}

// Project a direction (w=0) so neither camera distance nor a bump moves the
// vanishing point. Limit the offset when looking sideways or steeply down.
export function vanishingPoint(out,direction,camera){
 direction.applyMatrix4(camera.matrixWorldInverse).applyMatrix4(camera.projectionMatrix);
 const scale=.5/Math.max(.35,direction.w);
 return out.set(.5+clamp(direction.x*scale,-.32,.32),.5+clamp(direction.y*scale,-.36,.36));
}

/** `post` draws the picture. When it has a buffer of its own, that is blurred instead of the canvas. */
export function speedView(scene,post){
 let own=null;
 const frame={value:null},focus={value:new T.Vector2()},stretch={value:0};
 const direction=new T.Vector4();
 const triangle=new T.BufferGeometry();
 triangle.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));
 const pass=new T.Mesh(triangle,new T.ShaderMaterial({
  depthTest:false,depthWrite:false,blending:T.NoBlending,
  uniforms:{frame,focus,stretch},defines:{TAPS:pick(8,12,16)},
  vertexShader:`
   varying vec2 uvScreen;
   void main(){
     uvScreen=position.xy*.5+.5;
     gl_Position=vec4(position.xy,0.,1.);
   }`,
  fragmentShader:`
   varying vec2 uvScreen;
   uniform sampler2D frame;
   uniform vec2 focus;
   uniform float stretch;
   void main(){
     vec2 ray=uvScreen-focus;
     float rim=smoothstep(.15,.55,length(uvScreen-.5))*smoothstep(.07,.30,length(ray));
     vec2 span=ray*(rim*stretch);
     float pixels=length(span*vec2(textureSize(frame,0)));
     if(pixels<.25) discard;

     // Gather inwards to trail scenery outwards. A fixed subpixel pattern
     // breaks up repeated silhouettes without flicker or extra frame history.
     float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
     float count=clamp(pixels*.55,2.,float(TAPS));
     vec3 sum=texture2D(frame,uvScreen).rgb;
     float weight=1.;
     for(int i=0;i<TAPS;i++){
       float t=(float(i)+jitter)/count;
       if(t>=1.) break;
       sum+=texture2D(frame,uvScreen-span*t).rgb*(1.-t);
       weight+=1.-t;
     }
     // The framebuffer already contains the game's display colour transform.
     gl_FragColor=vec4(sum/weight,1.);
   }`
 }));
 // Opaque draw order: town (0), sky (1), this pass (2), player (3).
 // Keep the depth buffer and shadows intact. Glass and UI draw afterwards.
 pass.renderOrder=2;
 pass.frustumCulled=pass.visible=false;
 scene.add(pass);
 pass.onBeforeRender=(renderer,scene,camera)=>{
  vanishingPoint(focus.value,direction,camera);
  frame.value=post.grab();
  if(frame.value)return;
  const {width,height}=renderer.domElement;
  if(own?.image.width!==width||own.image.height!==height){
   own?.dispose();
   own=new T.FramebufferTexture(width,height);
   own.minFilter=own.magFilter=T.LinearFilter;
  }
  frame.value=own;
  renderer.copyFramebufferToTexture(own);
 };
 let intensity=1;
 return {
  setIntensity(value){
   intensity=clamp(value,0,1);
   if(!intensity){own?.dispose();own=frame.value=null}
  },
  protect(body){
   body.traverse(o=>{if(o.isMesh&&!o.material.transparent)o.renderOrder=3});
  },
  render(renderer,camera,amount,heading,pitch){
   stretch.value=.13*amount*intensity;
   // Skip the copy and the draw for subpixel streaks and leave the mesh
   // hidden for both the rear-view mirrors and the comparison camera.
   pass.visible=stretch.value*Math.max(renderer.domElement.width,renderer.domElement.height)>.25;
   if(pass.visible)direction.set(Math.sin(heading),Math.tan(pitch),-Math.cos(heading),0);
   post.render(camera);
   pass.visible=false;
  }
 };
}
