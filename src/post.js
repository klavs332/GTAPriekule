// What the whole picture gets after the town is drawn: soft contact shadows where things meet
// (walls and the ground, eaves, posts, hedges) and a glow around lamps. Only for computers.
//
// The town is drawn into a smooth-edged buffer with the same colours as on the canvas. After the
// town and the sky, but before the player's car, glass, smoke and halos, the depth so far is copied
// and turned into shade. It only multiplies what is there, so every other colour and edge stays as it was.
//
// A LENS bends the finished picture as the very last step, for example for a curved screen. It is null or
//   post.lens={uniforms:{lensBend:{value:.4}},glsl:'uniform float lensBend; vec2 lensAt(vec2 uv){return uv;}'}
// `lensAt` gets the place on the screen, 0..1 from the lower left corner, and returns the place in the finished
// picture to show there, in the same units. Beyond the picture its edge is repeated. The picture is read with linear
// filtering and sharpened along the bent grid. The glsl declares its own uniforms, whose names start with `lens`;
// their values may change in every frame, nothing is compiled again as long as the glsl text stays the same. Setting
// null goes back at once. With a lens the picture always takes the way through the buffer, also when a slow computer
// has switched the shade and the glow off. Where there is no buffer (phones, or `post.bends` is false) nothing bends.
// The size of the canvas and the camera do not change here: whoever sets the lens gives the camera the wider view.
//
// The ultra graphics have finer shaders for all of it, in post-fine.js.
import * as T from 'three';
import {sky} from './night.js';
import {temporal} from './temporal.js';
import {ultra,plus} from './device.js';
import {fineEffects,softEdges} from './post-fine.js';
import {masked} from './cabin-mask.js';

const REACH=92;               // metres: beyond this the haze hides the shade anyway
const vertex='void main(){gl_Position=vec4(position.xy,0.,1.);}';
const triangle=new T.BufferGeometry();
triangle.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));
const lens=`
 uniform vec4 lens; // near, far, and the slopes of the view to the right and up
 float metres(float d){return lens.x*lens.y/(lens.y-d*(lens.y-lens.x));}
 vec2 pack(float z){float v=clamp(z/${REACH.toFixed(1)},0.,1.)*255.;return vec2(floor(v)/255.,fract(v));}
 float unpack(vec2 v){return (v.x*255.+v.y)*${(REACH/255).toFixed(8)};}
`;
const shader=(uniforms,fragmentShader,more={})=>new T.ShaderMaterial({uniforms,vertexShader:vertex,fragmentShader,depthTest:false,depthWrite:false,blending:T.NoBlending,toneMapped:false,...more});

/** `supported` is false on phones: everything then goes straight to the canvas. */
export function postEffects(renderer,scene,supported=true){
 const gl=renderer.getContext(),size=new T.Vector2(),stage=new T.Scene(),still=new T.Camera();
 stage.matrixAutoUpdate=false;
 const quad=new T.Mesh(triangle);quad.frustumCulled=false;stage.add(quad);
 const depth={value:null},shade={value:null},view={value:new T.Vector4()},direction={value:new T.Vector2()},shift={value:new T.Vector2()};
 const cabin={value:0}; // what is nearer is only the outline of the cabin, see cabin-mask.js: like the open sky it shades nothing
 // Half size. Each point looks around within about two metres and counts what rises above its own surface.
 const look=shader({depth,lens:view,shift,cabin},`
  uniform highp sampler2D depth;uniform vec2 shift;uniform float cabin;${lens} // shift: a part of the view is off its middle
  ivec2 edge;
  float z(ivec2 p){float d=metres(texelFetch(depth,clamp(p,ivec2(0),edge),0).r);return d<cabin?lens.y:d;}
  vec3 at(ivec2 p){float d=z(p);return vec3((vec2(p)+.5)/vec2(edge+1)*2.-1.+shift,-1.)*vec3(lens.zw,1.)*d;}
  void main(){
   edge=textureSize(depth,0)-1;
   ivec2 p=min(ivec2(gl_FragCoord.xy)*2,edge);
   vec3 c=at(p);float far=-c.z;
   if(far>${(REACH-2).toFixed(1)}){gl_FragColor=vec4(1.,1.,1.,1.);return;}
   // The nearer neighbour on each axis belongs to the same surface.
   vec3 r=at(p+ivec2(2,0))-c,l=c-at(p-ivec2(2,0)),u=at(p+ivec2(0,2))-c,d=c-at(p-ivec2(0,2));
   vec3 n=normalize(cross(abs(r.z)<abs(l.z)?r:l,abs(u.z)<abs(d.z)?u:d));
   float reach=2.1,pixels=min(reach/(lens.w*far)*.5*float(edge.y+1),.16*float(edge.y+1));
   float seen=pixels*lens.w*far*2./float(edge.y+1); // metres after the limit close to the eye
   float turn=6.2832*fract(52.9829*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715)))),sum=0.;
   float r2=seen*seen,least=.035+.0016*far;
   // Close to the eye also the narrow dark line where a post, a kerb or a wheel meets the ground.
   float near=1.-smoothstep(14.,30.,far),touch=0.,t2=.3*.3;
   if(near>0.)for(int i=0;i<5;i++){
    float a=turn+1.3+float(i)*2.39996,t=(float(i)+.6)/5.;
    vec3 v=at(p+ivec2(vec2(cos(a),sin(a))*max(2.,t*pixels*.3/reach)))-c;
    float vv=dot(v,v);touch+=max(0.,1.-vv/t2)*max(0.,dot(v,n)-.012-.0016*far)/sqrt(vv+.0004);
   }
   for(int i=0;i<TAPS;i++){
    float t=pow((float(i)+.5)/float(TAPS),1.4),a=turn+float(i)*2.39996;
    vec3 v=at(p+ivec2(vec2(cos(a),sin(a))*max(2.,t*pixels)))-c;
    float vv=dot(v,v),fall=max(0.,1.-vv/r2);
    sum+=fall*max(0.,dot(v,n)-least)/sqrt(vv+.0004);
   }
   // The first bit is only the roughness of lawns and leaves.
   float open=1.-min(1.,max(0.,sum*5.2/float(TAPS)-.12));
   open*=1.-near*min(.42,touch*.34);
   gl_FragColor=vec4(open,pack(far),1.);
  }`,{defines:{TAPS:14}});
 const smooth=shader({shade,direction},`
  uniform sampler2D shade;uniform vec2 direction;${lens}
  void main(){
   ivec2 p=ivec2(gl_FragCoord.xy),edge=textureSize(shade,0)-1;
   vec4 c=texelFetch(shade,p,0);float z=unpack(c.gb),sum=c.r,weight=1.;
   for(int i=-3;i<=3;i++){
    if(i==0)continue;
    vec4 s=texelFetch(shade,clamp(p+ivec2(direction)*i,ivec2(0),edge),0);
    float w=(1.-abs(float(i))*.2)*max(0.,1.-abs(unpack(s.gb)-z)/(.08+.022*z));
    sum+=s.r*w;weight+=w;
   }
   gl_FragColor=vec4(sum/weight,c.gb,1.);
  }`);
 // Back to full size along the edges of things, multiplied onto the town.
 const pass=new T.Mesh(triangle,shader({depth,shade,lens:view,cabin},`
  uniform highp sampler2D depth;uniform sampler2D shade;uniform float cabin;${lens}
  void main(){
   float z=metres(texelFetch(depth,ivec2(gl_FragCoord.xy),0).r);
   if(z<cabin||z>${(REACH-2).toFixed(1)})discard;
   vec2 q=gl_FragCoord.xy*.5-.5,f=fract(q);ivec2 o=ivec2(floor(q)),edge=textureSize(shade,0)-1;
   float sum=0.,weight=0.;
   for(int i=0;i<4;i++){
    ivec2 k=ivec2(i&1,i>>1);vec4 s=texelFetch(shade,clamp(o+k,ivec2(0),edge),0);
    float w=(k.x==1?f.x:1.-f.x)*(k.y==1?f.y:1.-f.y)/(.01+abs(unpack(s.gb)-z)/z)+1e-4;
    sum+=s.r*w;weight+=w;
   }
   float open=mix(1.-STRENGTH*(1.-sum/weight),1.,smoothstep(40.,${(REACH-4).toFixed(1)},z));
   if(open>.996)discard;
   gl_FragColor=vec4(vec3(open),1.);
  }`,{defines:{STRENGTH:'.7'},blending:T.CustomBlending,blendSrc:T.ZeroFactor,blendDst:T.SrcColorFactor}));
 // Opaque draw order: town (0), sky (1), this (1.5), motion blur (2), player (3).
 pass.renderOrder=1.5;pass.frustumCulled=pass.visible=false;pass.name='Priekule · saskares ēnas';scene.add(pass);

 // The glow: only what is almost white, shrunk three times and spread out again.
 const image={value:null},level={value:0},bottom={value:.8},glow={value:null},texel={value:new T.Vector2()};
 const bright=shader({image,texel,bottom},`
  uniform sampler2D image;uniform vec2 texel;uniform float bottom;
  void main(){
   vec3 sum=vec3(0.);
   for(int i=0;i<4;i++){
    vec3 c=texture2D(image,(gl_FragCoord.xy+vec2(i&1,i>>1)*.5-.25)*texel).rgb;
    sum+=c*smoothstep(bottom,1.,max(c.r,max(c.g,c.b)));
   }
   gl_FragColor=vec4(sum*.25,1.);
  }`);
 const spread=shader({image,texel},`
  uniform sampler2D image;uniform vec2 texel;
  void main(){
   vec2 at=gl_FragCoord.xy*texel,h=1./vec2(textureSize(image,0));vec3 sum=texture2D(image,at).rgb*4.;
   for(int i=0;i<4;i++){
    vec2 k=vec2(i&1,i>>1)*2.-1.;
    sum+=texture2D(image,at+k*h).rgb*2.+texture2D(image,at+(i<2?vec2(k.x,0.):vec2(0.,k.x))*h*2.).rgb;
   }
   gl_FragColor=vec4(sum/16.,1.);
  }`);
 const widen=spread.clone();widen.uniforms={image,texel};widen.blending=T.CustomBlending;widen.blendSrc=widen.blendDst=T.OneFactor;
 // One for the plain picture and one for each lens that has been used.
 const finishes=new Map();
 const finish=()=>{
  const key=bend?.glsl||'';
  if(!finishes.has(key))finishes.set(key,best?best.finish(bend?.uniforms,key):shader({image,glow,level,...bend?.uniforms},`
  uniform sampler2D image,glow;uniform float level;
  ${key}
  void main(){
   vec2 at=gl_FragCoord.xy/vec2(textureSize(image,0));
   ${key?'at=lensAt(at);vec4 c=texture2D(image,at);':'vec4 c=texelFetch(image,ivec2(gl_FragCoord.xy),0);'}
   if(level>0.){
    vec3 g=texture2D(glow,at).rgb*level;
    float grain=fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;
    c.rgb+=(1.-c.rgb)*g+grain*min(1.,dot(g,vec3(60.)))/255.;
   }
   #ifdef FILM
   c.rgb=film(at,c.rgb);
   #endif
   gl_FragColor=vec4(c.rgb,1.);
  }`));
  return Object.assign(finishes.get(key).uniforms,bend?.uniforms),finishes.get(key);
 };

 const best=ultra&&supported&&renderer.extensions.has('EXT_color_buffer_float')?fineEffects({renderer,shader,paint,depth,view,shift,image,texel}):null;
 const taa=plus&&best?temporal({shader,paint,image,depth}):null;
 if(best){pass.material.dispose();pass.material=best.multiply;softEdges(scene,renderer)}
 let main=null,half=[],rings=[],failed=!supported,on=supported,busy=false,bend=null;
 const plain=(w,h)=>new T.WebGLRenderTarget(Math.max(1,w),Math.max(1,h),{depthBuffer:false});
 function free(keepHistory=false){for(const t of [main,...half,...rings]){t?.depthTexture?.dispose();t?.dispose()}main=null;half=[];rings=[];best?.free();if(!keepHistory)taa?.free()}
 function prepare(){
  const {width,height}=renderer.domElement;
  const w=Math.max(1,Math.floor(width*api.scale)),h=Math.max(1,Math.floor(height*api.scale));
  if(main?.width===w&&main.height===h&&size.x===width&&size.y===height)return;
  size.set(width,height);
  free(true);
  // Together with the eight places of TAA two samples give each edge sixteen steps.
  main=new T.WebGLRenderTarget(w,h,{samples:Math.min(taa?2:4,renderer.capabilities.maxSamples),colorSpace:T.SRGBColorSpace,resolveDepthBuffer:!!taa,
   depthTexture:new T.DepthTexture(w,h,T.UnsignedIntType)});
  // three then gives every material the very programs and colours of the canvas.
  main.isXRRenderTarget=true;
  main.texture.internalFormat='RGBA8'; // the colours are already as the screen wants them
  if(best)best.prepare(w,h);
  taa?.prepare(width,height);
  if(!best)half=[0,1].map(()=>{const t=plain(Math.ceil(w/2),Math.ceil(h/2));t.texture.minFilter=t.texture.magFilter=T.NearestFilter;return t});
  if(!best)rings=[4,8,16,32].map(k=>plain(Math.ceil(w/k),Math.ceil(h/k)));
  renderer.setRenderTarget(main);
  const whole=gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE;
  renderer.setRenderTarget(null);
  if(!whole)throw Error('framebuffer');
  depth.value=main.depthTexture;
 }
 function paint(material,target,clear=false){
  const {autoClear}=renderer,{autoReset}=renderer.info;
  renderer.autoClear=clear;renderer.info.autoReset=false;
  if(target)texel.value.set(1/target.width,1/target.height);
  quad.material=material;renderer.setRenderTarget(target);renderer.render(stage,still);
  renderer.autoClear=autoClear;renderer.info.autoReset=autoReset;
 }
 /** Copies what is drawn so far from the smooth-edged buffer into the textures. */
 function settle(bits){
  const {state}=renderer,p=renderer.properties.get(main);
  if(!p.__webglMultisampledFramebuffer)return;
  state.bindFramebuffer(gl.READ_FRAMEBUFFER,p.__webglMultisampledFramebuffer);
  state.bindFramebuffer(gl.DRAW_FRAMEBUFFER,p.__webglFramebuffer);
  gl.blitFramebuffer(0,0,main.width,main.height,0,0,main.width,main.height,bits,gl.NEAREST);
  state.bindFramebuffer(gl.READ_FRAMEBUFFER,null);
  renderer.setRenderTarget(main);
 }
 const sight=camera=>{const e=camera.projectionMatrix.elements;view.value.set(camera.near,camera.far,1/e[0],1/e[5]);shift.value.set(e[8],e[9])};
 pass.onBeforeRender=(_,__,camera)=>{
  sight(camera);
  if(best){settle(gl.DEPTH_BUFFER_BIT|gl.COLOR_BUFFER_BIT);image.value=main.texture;best.shade();api.keep?.(main,paint,camera);renderer.setRenderTarget(main);return}
  settle(gl.DEPTH_BUFFER_BIT|(api.keep?gl.COLOR_BUFFER_BIT:0));
  paint(look,half[0]);
  shade.value=half[0].texture;direction.value.set(1,0);paint(smooth,half[1]);
  shade.value=half[1].texture;direction.value.set(0,1);paint(smooth,half[0]);
  shade.value=half[0].texture;
  api.keep?.(main,paint,camera);
  renderer.setRenderTarget(main);
 };
 function shine(){
  // By day only the sun itself and its glints, at night every lamp.
  const dark=Math.max(sky.night,sky.warm*.6);
  level.value=.10+.7*dark;bottom.value=.985-.12*dark;
  image.value=main.texture;paint(bright,rings[0]);
  for(let i=1;i<rings.length;i++){image.value=rings[i-1].texture;paint(spread,rings[i])}
  for(let i=rings.length-1;i>0;i--){image.value=rings[i].texture;paint(widen,rings[i-1])}
  glow.value=rings[0].texture;
 }
 const api={
  /** The rain keeps the town as drawn so far for its mirrors, see rain.js. */
  keep:null,
  /** More materials for compile(), of those who paint with keep(). */
  also:[],
  // With TAA the canvas stays at display resolution while the 3D scene gets cheaper.
  scale:1,
  set shadowSlices(n){if(best)best.slices.value=n},
  get reconstruct(){return !!taa&&on},
  /** Slower computers go without. */
  enable(value){on=supported&&!failed&&value;if(!on&&!bend)free()},
  /** Bends the finished picture, see the top of this file. */
  get lens(){return bend},
  set lens(value){bend=value||null;if(!on&&!bend)free()},
  /** Whether a lens can work here. */
  get bends(){return supported&&!failed},
  get active(){return on},
  /** Whether the outline of a cabin may stand in for the town behind it, see cabin-mask.js. The mirrors of wet roads need the town. */
  get masks(){return !failed&&on&&!api.keep&&(!!best||!ultra)},
  /** Whether distances() will have an answer in the next frame. */
  get deep(){return !!best&&!failed&&(on||!!bend)},
  /** Distances to the town in metres at half size and the view they belong to, or null without the ultra graphics. */
  distances(camera){
   if(!best||!busy)return null;
   if(!pass.visible){sight(camera);settle(gl.DEPTH_BUFFER_BIT|gl.COLOR_BUFFER_BIT);image.value=main.texture;best.measure();renderer.setRenderTarget(main)}
   return best.near.value;
  },
  /** The town as drawn so far, for the motion blur. Null when the canvas itself is being drawn. */
  grab(){if(!busy)return null;settle(gl.COLOR_BUFFER_BIT);return main.texture},
  render(camera){
   let through=on||bend&&!failed&&supported;
   if(through)try{prepare()}catch(e){console.warn('Bez saskares ēnām: '+e.message);failed=true;on=through=false;free();renderer.setRenderTarget(null)}
   if(!through)return renderer.render(scene,camera);
   busy=true;pass.visible=on;cabin.value=masked.near;
   const temporalPass=on?taa:null;
   temporalPass?.begin(camera,main.width,main.height);
   try{renderer.setRenderTarget(main);renderer.render(scene,camera)}finally{temporalPass?.restore(camera);busy=pass.visible=false;renderer.setRenderTarget(null)}
   if(!on){level.value=0;best?.rest()}
   else if(best){
    const towards=best.aim(camera);
    if(towards&&!taa){settle(gl.DEPTH_BUFFER_BIT);renderer.setRenderTarget(null)} // now with the player's car
    best.shine(main.texture,towards);
   }else shine();
   // A lens that asks for the distances gets them with everything in the picture.
   if(bend?.uniforms.lensDepth){sight(camera);if(!taa)settle(gl.DEPTH_BUFFER_BIT);renderer.setRenderTarget(null);bend.uniforms.lensDepth.value=main.depthTexture;bend.uniforms.lensSight.value.copy(view.value)}
   image.value=temporalPass?taa.combine(camera,main.texture):main.texture;
   paint(finish(),null);
  },
  /** Builds the shaders ahead of the first frame. */
  compile(){
   if(!on)return;
   try{prepare();renderer.setRenderTarget(best?best.sample:half[0]);for(const m of (best?.materials??[look,smooth,bright,spread,widen]).concat(api.also)){quad.material=m;renderer.compile(stage,still)}
    if(taa){quad.material=taa.resolve;renderer.compile(stage,still)}
    renderer.setRenderTarget(null);quad.material=finish();renderer.compile(stage,still)}catch{renderer.setRenderTarget(null)}
  }
 };
 return api;
}
