import * as T from 'three';
import {pick,ultra} from './device.js';
import {outlineShader} from './cabin-mask.js';
import {sample} from './shader-work.js';

const {clamp,smoothstep,smootherstep}=T.MathUtils;

// Use the same speed as the dial, independent of wheelspin. The short gate on
// actual speed lets the smoothed response fade all the way out under braking.
// `push` is how hard the car really pulls forward with the throttle down, 0 to 1: it widens the view a little more and
// brings the speed lines. A weak car gets less of it, and so does any car close to its top speed.
const PUSH={field:4,cabin:2,lines:1}; // degrees from behind and from the driver's seat, strength of the lines
export function speedEnvelope(){
 let filtered=0;
 return {
  blur:0,fov:0,push:0,lines:0,flow:0,
  reset(speed){filtered=Math.abs(speed)*3.6;this.push=this.lines=0},
  /** `pull` is the acceleration in m/s², `gas` the throttle from 0 to 1. */
  update(dt,speed,cockpit,pull=0,gas=0){
   const kmh=Math.abs(speed)*3.6;
   filtered+=(kmh-filtered)*(1-Math.exp(-7*dt));
   this.blur=smoothstep(kmh,70,110)*smootherstep(filtered,70,220);
   const goal=speed>0?clamp(gas,0,1)*(.3+.7*smoothstep(pull,.5,5.5))*smoothstep(kmh,3,30):0;
   this.push+=(goal-this.push)*(1-Math.exp(-(goal>this.push?4:2.5)*dt));
   this.fov=(cockpit?4.5*smoothstep(filtered,70,220):9*smoothstep(filtered,0,220))+(cockpit?PUSH.cabin:PUSH.field)*this.push*smoothstep(kmh,0,20);
   this.lines=PUSH.lines*this.push*smoothstep(kmh,45,110);
   this.flow=(this.flow+dt*(.7+filtered*.008))%512;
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
  float rim=smoothstep(.13,.50,length(uvScreen-.5))*smoothstep(.05,.26,length(ray));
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
// Thin pale lines that run outwards along the edges of the picture while the car pulls. Every sector of the picture has one
// at most, and each time it has run out another place and length are drawn for it.
const lineShader=`
 varying vec2 uvScreen;
 uniform vec2 focus,frameSize;uniform float amount,flow,light;
 float random(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
 void main(){
  float rim=smoothstep(.22,.48,length(uvScreen-.5));
  if(rim<=0.)discard;
  vec2 ray=(uvScreen-focus)*vec2(frameSize.x/frameSize.y,1.);
  float r=length(ray),turn=(atan(ray.y,ray.x)/6.2831853+.5)*SECTORS,sector=min(floor(turn),SECTORS-1.);
  float life=flow+random(vec2(sector,3.))*7.,run=fract(life),round=floor(life);
  float one=random(vec2(sector,round)),two=random(vec2(sector+101.,round)),three=random(vec2(sector+211.,round));
  if(one>.35+.35*amount)discard;
  float head=mix(.35,1.5,run),tail=.16+.26*two;
  float along=smoothstep(head-tail,head,r)*(1.-smoothstep(head,head+.03,r));
  float across=abs(turn-sector-.25-.5*three)*6.2831853/SECTORS*r*frameSize.y;
  float wide=max(.8,frameSize.y*(.0009+.0019*r));
  float seen=along*(1.-smoothstep(wide*.4,wide+.6,across))*rim*amount*light*.62;
  if(seen<.004)discard;
  gl_FragColor=vec4(.93,.96,1.,seen);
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
 const deep=ultra?new T.ShaderMaterial({depthTest:false,depthWrite:false,blending:T.NoBlending,defines:{TAPS:24},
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
 // After the streaks and before the car, which covers them. Alpha has other meanings in the picture and stays as it is.
 const towards=new T.Vector4(),wind=new T.Mesh(triangle,new T.ShaderMaterial({depthTest:false,depthWrite:false,
  blending:T.CustomBlending,blendSrc:T.SrcAlphaFactor,blendDst:T.OneMinusSrcAlphaFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,
  uniforms:{focus:{value:new T.Vector2()},frameSize:{value:new T.Vector2(1,1)},amount:{value:0},flow:{value:0},light:{value:1}},defines:{SECTORS:'72.'},
  vertexShader:plain.vertexShader,fragmentShader:lineShader}));
 wind.name='Ātruma līnijas';wind.renderOrder=2.1;wind.frustumCulled=wind.visible=false;scene.add(wind);
 wind.onBeforeRender=(renderer,scene,camera)=>{vanishingPoint(wind.material.uniforms.focus.value,towards,camera)};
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
  /** `body` is the player's car and `cabin` what is inside it, `lines` how strong the speed lines are, `flow` their clock and `light` the daylight. */
  render(renderer,camera,amount,heading,pitch,body=null,cabin=null,{lines=0,flow=0,light=1}={}){
   stretch.value=.13*amount*intensity;
   pass.material=deep&&post.deep?deep:plain;
   if(pass.material===deep){travel.value=1.15*amount*intensity;stretch.value=.15*Math.min(1,amount*2.2)*intensity}
   // Skip the copy and the draw for subpixel streaks and leave the mesh
   // hidden for both the rear-view mirrors and the comparison camera.
   pass.visible=stretch.value*Math.max(renderer.domElement.width,renderer.domElement.height)>.25;
   wind.visible=lines*intensity>.02;
   if(body)early(body,cabin,!pass.visible&&!wind.visible&&!post.active);
   if(pass.visible||wind.visible)towards.copy(direction.set(Math.sin(heading),Math.tan(pitch),-Math.cos(heading),0));
   if(wind.visible){
    const u=wind.material.uniforms;u.amount.value=lines*intensity;u.flow.value=flow;u.light.value=light;
    renderer.getDrawingBufferSize(u.frameSize.value);
   }
   post.render(camera);
   pass.visible=wind.visible=false;
  }
 };
}
