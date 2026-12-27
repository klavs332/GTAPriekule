// Ultra+ only. Render the scene at a different subpixel position each frame, then gather
// it onto a fixed grid at display resolution, before the screen lens, bloom and sharpening.
import * as T from 'three';

// Eight stratified offsets, centred on the pixel. The first frame after a cut is not shifted.
const offsets=[[-7,1],[-5,-5],[-3,7],[-1,-1],[1,-7],[3,3],[5,-3],[7,5]];

export function temporal({shader,paint,image,depth}){
 const history={value:null},previous={value:new T.Matrix4()},offset={value:new T.Vector2()},outputSize={value:new T.Vector2()};
 const range={value:new T.Vector2()},reuse={value:false};
 const resolve=shader({history,previous,offset,outputSize,range,reuse,image,depth},`
  uniform highp sampler2D history,depth;
  uniform sampler2D image;
  uniform mat4 previous;
  uniform vec2 offset,outputSize,range;
  uniform bool reuse;
  void main(){
   vec2 uv=gl_FragCoord.xy/outputSize,at=uv+offset;
   vec2 pixel=1./vec2(textureSize(image,0));
   float d=texture2D(depth,at).x,z=range.x*range.y/(range.y-d*(range.y-range.x));
   vec3 c=texture2D(image,at).rgb;
   gl_FragColor=vec4(c,z);
   if(!reuse)return;
   // Reproject this surface into the last unshifted view. The previous clip w is its
   // expected distance. Reject newly uncovered surfaces and anything outside that view.
   vec4 p=previous*vec4(uv*2.-1.,d*2.-1.,1.);
   if(p.w<=0.)return;
   vec2 old=.5+.5*p.xy/p.w;
   if(any(greaterThan(abs(old-.5),vec2(.5))))return;
   vec4 h=texture2D(history,old);
   float dz=abs(h.a-p.w*z)/max(.1,p.w*z);
   if(dz>.045)return;
   // Moving cars, wet reflections and particles do not follow the static world.
   // Keep history inside today's local colour range and favour fresh samples in motion.
   vec3 lo=c,hi=c;
   for(int i=0;i<4;i++){
    vec2 v=i<2?vec2(i==0?1.:-1.,0.):vec2(0.,i==2?1.:-1.);
    vec3 n=texture2D(image,at+pixel*v).rgb;
    lo=min(lo,n);hi=max(hi,n);
   }
   vec3 diff=abs(c-h.rgb);
   float motion=length((uv-old)*outputSize);
   float weight=mix(.82,.36,smoothstep(.35,12.,motion));
   weight*=(1.-smoothstep(.008,.045,dz))*(1.-smoothstep(.07,.31,max(diff.r,max(diff.g,diff.b))));
   gl_FragColor.rgb=mix(c,clamp(h.rgb,lo,hi),weight);
  }`);
 const last=new T.Matrix4(),current=new T.Matrix4(),projection=new T.Matrix4();
 const eye=new T.Vector3(),forward=new T.Vector3(),direction=new T.Vector3();
 let frames=[],step=0;
 return {
  resolve,
  prepare(w,h){
   // A change of internal scale invalidates the samples, not their storage.
   step=0;
   if(frames.length&&outputSize.value.x===w&&outputSize.value.y===h)return;
   for(const f of frames)f.dispose();
   outputSize.value.set(w,h);
   frames=[0,1].map(()=>new T.WebGLRenderTarget(w,h,{depthBuffer:false,type:T.HalfFloatType}));
  },
  free(){for(const f of frames)f.dispose();frames=[];history.value=null;step=0},
  begin(camera,w,h){
   camera.getWorldDirection(direction);
   projection.copy(camera.projectionMatrix);
   current.multiplyMatrices(projection,camera.matrixWorldInverse);
   if(eye.distanceToSquared(camera.position)>64||direction.dot(forward)<.94)step=0;
   reuse.value=step>0;
   if(step){
    const [x,y]=offsets[(step-1)%offsets.length];
    offset.value.set(x/(16*w),y/(16*h));
    camera.projectionMatrix.elements[8]-=2*offset.value.x;
    camera.projectionMatrix.elements[9]-=2*offset.value.y;
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
   }else offset.value.set(0,0);
  },
  restore(camera){
   camera.projectionMatrix.copy(projection);
   camera.projectionMatrixInverse.copy(projection).invert();
  },
  combine(camera,source){
   previous.value.copy(current).invert().premultiply(last);
   range.value.set(camera.near,camera.far);
   image.value=source;
   const target=frames[step%2];
   history.value=frames[1-step%2].texture;
   paint(resolve,target);
   last.copy(current);eye.copy(camera.position);forward.copy(direction);step++;
   return target.texture;
  }
 };
}
