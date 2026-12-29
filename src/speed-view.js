import * as T from 'three';
import {pick,ultra} from './device.js';
import {outlineShader} from './cabin-mask.js';
import {sample} from './shader-work.js';
import {airflow} from './airflow.js';

const {clamp,smoothstep,smootherstep}=T.MathUtils;

// Use the same speed as the dial, independent of wheelspin. The short gate on
// actual speed lets the smoothed response fade all the way out under braking.
// `push` is how hard the car really pulls forward with the throttle down, 0 to 1: it widens the view a little and
// strengthens the air behind the car. A weak car gets less of it, and so does any car close to its top speed.
const PUSH={field:1.5,cabin:2.5}; // degrees from behind and from the driver's seat
// The car runs away from the camera when it pulls, and the camera catches up once it no longer does. `far` is how much further
// behind it falls at most, `soft` the acceleration in m/s² that gives two thirds of that, `rate` how fast it follows. Measured
// from the drag launches in Need for Speed: Most Wanted: 0.8 s after the start the car looks a sixth smaller, after 2 s a fifth.
const TRAIL={far:.2,soft:3,rate:3.5};
const WIND={from:80,full:170,calm:.6}; // km/h where the air behind the car starts to show and is all there, and the part of it without throttle
export function speedEnvelope(){
 let filtered=0,drift=0;
 return {
  /** `trail` is how much further behind the car the camera is, as a share of its usual distance. */
  blur:0,fov:0,push:0,trail:0,lines:0,flow:0,soft:0,
  reset(speed){filtered=Math.abs(speed)*3.6;this.push=this.trail=this.lines=drift=0},
  /** `pull` is the acceleration in m/s², `gas` the throttle from 0 to 1. */
  update(dt,speed,cockpit,pull=0,gas=0){
   const kmh=Math.abs(speed)*3.6;
   filtered+=(kmh-filtered)*(1-Math.exp(-7*dt));
   this.blur=smoothstep(kmh,50,90)*smootherstep(filtered,50,190);
   const goal=speed>0?clamp(gas,0,1)*(.3+.7*smoothstep(pull,.5,5.5))*smoothstep(kmh,3,30):0;
   this.push+=(goal-this.push)*(1-Math.exp(-(goal>this.push?4:2.5)*dt));
   this.fov=(cockpit?4.5*smoothstep(filtered,70,220):9*smoothstep(filtered,0,220))+(cockpit?PUSH.cabin:PUSH.field)*this.push*smoothstep(kmh,0,20);
   // A critically damped spring, solved exactly, so it is the same at any frame rate. It starts softly and never swings past.
   const behind=speed>0?TRAIL.far*clamp(gas,0,1)*(1-Math.exp(-Math.max(0,pull)/TRAIL.soft))*smoothstep(kmh,0,12):0;
   const off=this.trail-behind,run=drift+TRAIL.rate*off,fade=Math.exp(-TRAIL.rate*dt);
   this.trail=behind+(off+run*dt)*fade;drift=(drift-TRAIL.rate*run*dt)*fade;
   this.lines=smoothstep(filtered,WIND.from,WIND.full)*smoothstep(kmh,WIND.from-10,WIND.from+20)*(WIND.calm+(1-WIND.calm)*this.push);
   // The air rushes faster and faster: twice the speed of the car makes it almost three times as fast.
   this.flow=(this.flow+dt*(.35+1.35*(filtered/100)**1.5))%512;
   this.soft=smoothstep(filtered,150,290)*smoothstep(kmh,130,170);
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

// The ultra graphics know how far everything is. What stands close streams past, the end of the street and the sky stay
// as sharp as they are for the eye, and a post at the roadside leaves its trail over the house behind it, not the other way
// round. `travel` is the way of the car while the picture is taken, in metres.
const depthBlur=`${outlineShader}
 varying vec2 uvScreen;
 uniform sampler2D frame;uniform highp sampler2D distances;
 uniform vec2 focus;uniform float stretch,travel;
 float gone(float z){return min(stretch,travel/max(z,.5));}
 float metres(vec2 at){return texelFetch(distances,ivec2(clamp(at,0.,.99999)*vec2(textureSize(distances,0))),0).r;}
 void main(){
  vec2 ray=uvScreen-focus;
  float rim=smoothstep(.11,.46,length(uvScreen-.5))*smoothstep(.05,.26,length(ray));
  vec2 span=ray*rim;float wide=length(span*vec2(textureSize(frame,0)));
  if(wide*stretch<.6)discard;
  vec4 still=texture2D(frame,uvScreen);if(outline(still.rgb))discard; // the cabin will cover this
  // The distances are coarser than the picture. The nearest one round about keeps the rims of posts from staying sharp.
  vec2 one=1./vec2(textureSize(distances,0));
  float z=min(metres(uvScreen),min(min(metres(uvScreen+vec2(one.x,0.)),metres(uvScreen-vec2(one.x,0.))),min(metres(uvScreen+vec2(0.,one.y)),metres(uvScreen-vec2(0.,one.y)))));
  float own=gone(z),range=own,jitter=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  // How far does the longest trail reach that passes over this point?
  for(int i=0;i<8;i++){
   float s=((float(i)+jitter)*.125-.5)*stretch,far=gone(metres(uvScreen-span*s));
   if(far>range&&far*.5>abs(s))range=far;
  }
  if(wide*range<.6)discard;
  vec4 sum=vec4(0.);
  float soft=.75/wide+range*.04;
  for(int i=0;i<TAPS;i++){
   float s=((float(i)+jitter)/float(TAPS)-.5)*range,far=abs(s);
   vec2 at=uvScreen-span*s;float d=metres(at);
   // A nearer thing shows here if its trail comes this far, what lies behind if this point itself moves away that far.
   float before=clamp((z-d)/(.05*z+.05)-.4,0.,1.);
   float seen=clamp((mix(own,gone(d),before)*.5-far)/soft+.5,0.,1.);
   vec4 there=texture2D(frame,at);
   sum+=mix(still,there,d>650.||outline(there.rgb)?0.:seen);
  }
  gl_FragColor=sum/float(TAPS);
 }`;
/** `post` draws the picture. When it has a buffer of its own, that is blurred instead of the canvas. */
export function speedView(scene,post){
 let own=null;
 const frame={value:null},focus={value:new T.Vector2()},stretch={value:0};
 const direction=new T.Vector4();
 const triangle=new T.BufferGeometry();
 triangle.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));
 const pass=new T.Mesh(triangle,new T.ShaderMaterial({
  depthTest:false,depthWrite:false,blending:T.NoBlending,
  uniforms:{frame,focus,stretch},defines:{TAPS:pick(8,14,20)},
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
     float rim=smoothstep(.12,.50,length(uvScreen-.5))*smoothstep(.07,.30,length(ray));
     vec2 span=ray*(rim*stretch);
     float pixels=length(span*vec2(textureSize(frame,0)));
     if(pixels<.25) discard;

     // Gather inwards to trail scenery outwards. A fixed subpixel pattern
     // breaks up repeated silhouettes without flicker or extra frame history.
     float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
     float count=clamp(pixels*.55,2.,float(TAPS));
     // The outline of the cabin is empty, so on its smoothed rim the fourth channel tells how much of a point is town.
     vec4 sum=texture2D(frame,uvScreen);
     if(sum.a<.01)discard; // the cabin will cover this
     for(int i=0;i<TAPS;i++){
       float t=(float(i)+jitter)/count;
       if(t>=1.) break;
       sum+=texture2D(frame,uvScreen-span*t)*(1.-t);
     }
     // The framebuffer already contains the game's display colour transform.
     gl_FragColor=vec4(sum.rgb/sum.a,1.);
   }`
 }));
 const plain=pass.material,distances={value:null},travel={value:0};
 const deep=ultra?new T.ShaderMaterial({depthTest:false,depthWrite:false,blending:T.NoBlending,defines:{TAPS:30},
  uniforms:{frame,focus,stretch,distances,travel},vertexShader:plain.vertexShader,fragmentShader:depthBlur}):null;
 if(deep){
  pass.material=deep;
  // The plain one is needed as soon as the picture gets less sharp for a slow card: just then nobody should wait for its shader too.
  scene.add(sample(plain,'ātruma svītras'));
 }
 // Opaque draw order: town (0), sky (1), this pass (2), player (3).
 // Keep the depth buffer and shadows intact. Glass and UI draw afterwards.
 pass.renderOrder=2;
 pass.frustumCulled=pass.visible=false;
 scene.add(pass);
 pass.onBeforeRender=(renderer,scene,camera)=>{
  vanishingPoint(focus.value,direction,camera);
  frame.value=post.grab();
  if(pass.material===deep)distances.value=post.distances(camera);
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
 const wind=airflow(scene);
 // At great speed the car itself gets a little soft too, most of all low down, as far from the point everything streams from.
 // It needs the picture with the car in it, so it comes last of all and only over the piece of the screen around the car.
 const box={value:new T.Vector4()},smear={value:0};
 const haze=new T.Mesh(triangle,new T.ShaderMaterial({transparent:true,depthTest:false,depthWrite:false,blending:T.NoBlending,
  uniforms:{frame,focus,box,smear},vertexShader:plain.vertexShader,fragmentShader:`
   varying vec2 uvScreen;
   uniform sampler2D frame;uniform vec2 focus;uniform vec4 box;uniform float smear;
   void main(){
     float share=1.-smoothstep(.6,1.,length((uvScreen-box.xy)/box.zw));
     if(share<=0.)discard;
     vec2 span=(uvScreen-focus)*smear*share;
     vec4 still=texture2D(frame,uvScreen);vec3 sum=vec3(0.);
     for(int i=0;i<8;i++)sum+=texture2D(frame,uvScreen+span*((float(i)+.5)/8.-.5)).rgb;
     gl_FragColor=vec4(sum/8.,still.a); // the fourth channel has other meanings in the finished picture
   }`}));
 haze.name='Auto izplūdums lielā ātrumā';haze.renderOrder=5;haze.frustumCulled=haze.visible=false;scene.add(haze);
 const middle=new T.Vector3();
 haze.onBeforeRender=()=>{frame.value=post.grab()||frame.value};
 function soften(camera,body,air){
  const amount=(air?.soft||0)*intensity;
  if(!body||!post.active||amount<.05)return;
  body.getWorldPosition(middle);middle.y+=.6;middle.applyMatrix4(camera.matrixWorldInverse);
  const deep=-middle.z;if(deep<2)return;
  const e=camera.projectionMatrix.elements,wide=((air.size?.half||.87)+.5)*1.5/deep*.5;
  middle.applyMatrix4(camera.projectionMatrix);
  box.value.set(.5+middle.x*.5,.5+middle.y*.5,wide*e[0],wide*e[5]);smear.value=.045*amount;haze.visible=true;
 }
 let intensity=1;
 /**
  * With nothing to put between the town and the car, the car goes first: from the driver's seat it covers more than half
  * of the picture, and the card then skips the town behind it. The cabin goes before the body, which it hides as well.
  */
 function early(body,cabin,first){
  if(body.userData.first===first)return;
  body.userData.first=first;
  body.traverse(o=>{if(o.isMesh&&!o.material.transparent)o.renderOrder=first?-.8:3});
  if(first)cabin?.traverse(o=>{if(o.isMesh&&!o.material.transparent)o.renderOrder=-.9});
 }
 return {
  setIntensity(value){
   intensity=clamp(value,0,1);
   if(!intensity){own?.dispose();own=frame.value=null}
  },
  protect(body){
   body.traverse(o=>{if(o.isMesh&&!o.material.transparent)o.renderOrder=3});body.userData.first=false;
  },
  /** `body` is the player's car and `cabin` what is inside it, `air` what airflow.js shows behind it. */
  render(renderer,camera,amount,heading,pitch,body=null,cabin=null,air=null){
   stretch.value=.2*amount*intensity;
   pass.material=deep&&post.deep?deep:plain;
   if(pass.material===deep){travel.value=1.8*amount*intensity;stretch.value=.23*Math.min(1,amount*2.2)*intensity}
   // Skip the copy and the draw for subpixel streaks and leave the mesh
   // hidden for both the rear-view mirrors and the comparison camera.
   pass.visible=stretch.value*Math.max(renderer.domElement.width,renderer.domElement.height)>.25;
   if(body)early(body,cabin,!pass.visible&&!post.active);
   if(pass.visible)direction.set(Math.sin(heading),Math.tan(pitch),-Math.cos(heading),0);
   wind.show(body,air,intensity);if(pass.visible)soften(camera,body,air);
   post.render(camera);
   pass.visible=haze.visible=false;wind.hide();
  }
 };
}
