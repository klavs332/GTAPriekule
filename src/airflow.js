// The air that leaves the car at speed: a few straight, hardly visible lines that rush out from under it and stay low over the road.
// They hang in the world, so the car and the houses cover them. All of them are one drawing.
import * as T from 'three';
import {pick} from './device.js';

const THREADS=pick(8,10,12),STEPS=8,LOW=.24; // LOW: metres over the road, about the height of the edge of the bumper
const vertex=`
 attribute vec4 thread; // where across the car from left to right, two random numbers, side of the thread
 attribute float along;
 uniform vec4 size;     // half the width, how high over the road, the tail and how far the air bends aside in a slide
 uniform float flow;uniform vec2 screen;
 varying float seen,edge;
 // Straight back from under the bumper, each at its own height, so they do not lie in one sheet. In a slide the whole line lies aslant.
 vec3 path(float z){
  float side=thread.x*2.-1.;
  return vec3(side*size.x*.86-size.w*(z-size.z+.5),size.y*(.6+.8*thread.y),z);
 }
 void main(){
  float run=fract(flow*(.75+.5*thread.z)+thread.y),length_=1.5+1.5*thread.z;
  float from=size.z-.5,to=size.z+5.6,z=from+run*(to-from+length_)-along*length_;
  vec4 at=modelViewMatrix*vec4(path(z),1.),next=modelViewMatrix*vec4(path(z+.12),1.);
  vec4 here=projectionMatrix*at,there=projectionMatrix*next;
  vec2 way=(there.xy/there.w-here.xy/here.w)*screen;way=way/max(length(way),1e-4);
  // As wide as a finger, but never thinner than the picture can show.
  float metres=.015*projectionMatrix[1][1]*screen.y*.5/max(here.w,.1),wide=max(metres,1.1);
  here.xy+=vec2(-way.y,way.x)*thread.w*wide*2./screen*here.w;
  gl_Position=here;edge=thread.w;
  seen=sin(along*3.14159265)*smoothstep(from,from+.8,z)*(1.-smoothstep(to-3.4,to,z))*smoothstep(1.2,3.,-at.z)*min(1.,metres/wide+.35);
 }`;
const fragment=`
 uniform float amount;varying float seen,edge;
 void main(){
  float a=seen*(1.-edge*edge)*amount;if(a<.004)discard;
  gl_FragColor=vec4(.94,.97,1.,a);
 }`;
export function airflow(scene){
 const g=new T.BufferGeometry(),thread=[],along=[],index=[];
 for(let i=0;i<THREADS;i++){
  const place=.03+.94*(i+.5)/THREADS,a=i*.61803%1,b=(i*.75488+.3)%1,first=along.length;
  for(let k=0;k<=STEPS;k++){for(const side of [-1,1]){thread.push(place,a,b,side);along.push(k/STEPS)}}
  for(let k=0;k<STEPS;k++){const n=first+k*2;index.push(n,n+1,n+2,n+2,n+1,n+3)}
 }
 g.setAttribute('position',new T.Float32BufferAttribute(new Float32Array(along.length*3),3));
 g.setAttribute('thread',new T.Float32BufferAttribute(thread,4));g.setAttribute('along',new T.Float32BufferAttribute(along,1));g.setIndex(index);
 const uniforms={size:{value:new T.Vector4()},flow:{value:0},amount:{value:0},screen:{value:new T.Vector2(1,1)}};
 // Alpha has other meanings in the finished picture and stays as it is.
 const mesh=new T.Mesh(g,new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,uniforms,vertexShader:vertex,fragmentShader:fragment,
  blending:T.CustomBlending,blendSrc:T.SrcAlphaFactor,blendDst:T.OneMinusSrcAlphaFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor}));
 mesh.name='Gaisa plūsma aiz auto';mesh.matrixAutoUpdate=false;mesh.frustumCulled=mesh.visible=false;mesh.renderOrder=4;scene.add(mesh);
 mesh.onBeforeRender=renderer=>{const target=renderer.getRenderTarget();if(target)uniforms.screen.value.set(target.width,target.height);else renderer.getDrawingBufferSize(uniforms.screen.value)};
 return {
  /** `air` is null or {lines: how strong, 0 to 1, flow: its clock, light: the daylight, slip, size: of the car}. `share` is the slider of the settings. */
  show(body,air,share){
   const amount=(air?.lines||0)*share;
   if(!body||amount<.02)return;
   const {size={},slip=0,light=1}=air;
   mesh.visible=true;uniforms.amount.value=.12*amount*light;uniforms.flow.value=air.flow;
   uniforms.size.value.set((size?.half||.87)+.04,LOW,size?.rear||2.2,T.MathUtils.clamp(Math.tan(T.MathUtils.clamp(slip,-1,1)),-.8,.8));
   body.updateWorldMatrix(true,false);mesh.matrix.copy(body.matrixWorld);mesh.matrixWorldNeedsUpdate=true;
  },
  hide(){mesh.visible=false}
 };
}
