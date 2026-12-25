// Turning wheels as the eye sees them, only with ultra graphics. A rim drawn sharply sixty times a
// second seems to stand still or to run backwards. The rim of each kind of car is therefore drawn
// once from the side into a small picture, and at speed a disc with the shape of its face shows that
// picture smeared along the way it turns within a frame. The tyre, the brakes and the caliper stay.
import * as T from 'three';
import {finish} from './car-finish.js';

const SIZE=256,TAPS=14,BINS=14,smooth=T.MathUtils.smoothstep;
const known=new Map(); // one picture for every kind of car and side
const stage=new T.Scene(),lens=new T.OrthographicCamera(-1,1,1,-1,.1,4),copy=new T.Mesh();
stage.matrixWorldAutoUpdate=false;copy.matrixAutoUpdate=false;copy.frustumCulled=false;stage.add(copy);
// Brightness of the rim in even light: its face bright, the way in dark. The colour comes with the disc.
const shade=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{face:{value:new T.Vector2()}},
 vertexShader:'varying vec3 at,n;void main(){at=(modelMatrix*vec4(position,1.)).xyz;n=mat3(modelMatrix)*normal;gl_Position=projectionMatrix*viewMatrix*vec4(at,1.);}',
 fragmentShader:`varying vec3 at,n;uniform vec2 face;
  void main(){
   float deep=face.y-at.x*face.x,out_=abs(normalize(n).x);
   gl_FragColor=vec4(vec3((.30+.70*out_)*mix(1.,.16,smoothstep(.012,.10,deep))),1.);
  }`});
function photograph(renderer,shot,rim,matrix){
 const before=renderer.getRenderTarget(),{shadowMap,info}=renderer,{autoUpdate}=shadowMap,{autoReset}=info,tone=new T.Color(),alpha=renderer.getClearAlpha();
 renderer.getClearColor(tone);
 lens.position.set(shot.side*2,0,0);lens.up.set(0,1,0);lens.lookAt(0,0,0);lens.updateMatrixWorld();
 lens.left=lens.bottom=-shot.radius;lens.right=lens.top=shot.radius;lens.updateProjectionMatrix();
 copy.geometry=rim.geometry;copy.material=shade;copy.matrixWorld.copy(matrix);shade.uniforms.face.value.set(shot.side,shot.face);
 shadowMap.autoUpdate=info.autoReset=false;
 try{renderer.setClearColor(0,0);renderer.setRenderTarget(shot.target);renderer.clear();renderer.render(stage,lens)}
 finally{renderer.setRenderTarget(before);renderer.setClearColor(tone,alpha);shadowMap.autoUpdate=autoUpdate;info.autoReset=autoReset}
 shot.done=true;
}

const into=new T.Matrix4(),v=new T.Vector3();
/** The mesh with the spokes: smaller than the tyre and the farthest out. */
function findRim(rolling,side){
 rolling.updateWorldMatrix(true,true);into.copy(rolling.matrixWorld).invert();
 const all=[];let tyre=0;
 rolling.traverse(o=>{
  if(!o.isMesh)return;
  const matrix=new T.Matrix4().multiplyMatrices(into,o.matrixWorld),p=o.geometry.attributes.position;let radius=0,face=0;
  for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(matrix);radius=Math.max(radius,Math.hypot(v.y,v.z))}
  for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(matrix);if(Math.hypot(v.y,v.z)>.62*radius)face=Math.max(face,v.x*side)}
  tyre=Math.max(tyre,radius);all.push({o,matrix,radius,face});
 });
 return all.filter(a=>a.radius>.55*tyre&&a.radius<.9*tyre&&a.o.geometry.attributes.position.count>300).sort((a,b)=>b.face-a.face)[0];
}
/** A dish that follows the face of the spokes from the hub to the lip. */
function dish({o,matrix,radius},side){
 const p=o.geometry.attributes.position,high=new Float32Array(BINS+1).fill(-1);
 for(let i=0;i<p.count;i++){
  v.fromBufferAttribute(p,i).applyMatrix4(matrix);
  const k=Math.round(Math.hypot(v.y,v.z)/radius*BINS);high[k]=Math.max(high[k],v.x*side);
 }
 for(let k=1;k<=BINS;k++)if(high[k]<-.5||high[k]<high[k-1]-.04)high[k]=high[k-1];
 if(high[0]<-.5)high[0]=high[1];
 const points=Array.from(high,(x,k)=>new T.Vector2(Math.max(.0001,k/BINS*radius*.995),(x+.0015)*side));
 return new T.LatheGeometry(points,48).rotateZ(-Math.PI/2);
}
function disc(rim,shot,spin){
 const {color}=[].concat(rim.o.material)[0],m=new T.MeshPhongMaterial({color,side:T.DoubleSide,transparent:true,depthWrite:false,shininess:60,specular:0x444444});
 m.name='spun rim';m.defines={NO_SNOW:1};m.forceSinglePass=true;finish(m,'alloy');
 const before=m.onBeforeCompile;
 m.customProgramCacheKey=()=>'spun-rim';
 m.onBeforeCompile=(sh,r)=>{
  before.call(m,sh,r);
  sh.uniforms.spun={value:shot.target.texture};sh.uniforms.spin={value:spin};
  sh.fragmentShader='uniform sampler2D spun;uniform vec4 spin; // angle in a frame, share, side, 1/diameter\n'+sh.fragmentShader.replace('#include <opaque_fragment>',`{
   vec4 sum=vec4(0.);
   vec2 q=carPoint.zy*spin.w,foot=fwidth(q)*${SIZE}.;
   float level=log2(max(1.,max(max(foot.x,foot.y),length(q)*spin.x*${(SIZE/TAPS).toFixed(2)})));
   for(int i=0;i<${TAPS};i++){
    float a=((float(i)+.5)/${TAPS}.-.5)*spin.x,c=cos(a),s=sin(a);
    vec2 w=vec2(c*q.x-s*q.y,s*q.x+c*q.y);
    sum+=textureLod(spun,.5+w*vec2(-spin.z,1.),level);
   }
   sum/=${TAPS}.;
   outgoingLight*=sum.rgb/max(sum.a,.02)*1.15;
   diffuseColor.a=sum.a*spin.y;
  }
  #include <opaque_fragment>`);
 };
 return m;
}

/** Wraps the finished car's update(). Its wheels tell their speed on the road in `v`. */
export function blurWheels(car,kind){
 const spun=[];
 for(const wheel of car.wheels||[]){
  const side=Math.sign(wheel.pivot.position.x)||1,rim=findRim(wheel.rolling,side);
  if(!rim)continue;
  const key=kind+side+(wheel.front?'f':'r');
  if(!known.has(key))known.set(key,{side,radius:rim.radius*1.01,face:rim.face,done:false,
   target:new T.WebGLRenderTarget(SIZE,SIZE,{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,depthBuffer:true})});
  const shot=known.get(key),spin=new T.Vector4(0,0,side,.5/shot.radius);
  const mesh=new T.Mesh(dish(rim,side),disc(rim,shot,spin));
  mesh.name='spun rim';mesh.userData.moves=true;mesh.renderOrder=3;
  mesh.onBeforeRender=renderer=>{if(!shot.done)photograph(renderer,shot,rim.o,rim.matrix)};
  wheel.rolling.add(mesh);spun.push({wheel,rim:rim.o,mesh,shot,spin});
 }
 if(!spun.length)return car;
 const {update}=car,radius=car.radius||.31;
 car.update=(...given)=>{
  update(...given);
  for(const s of spun){
   const speed=Math.abs(s.wheel.v||0),share=smooth(speed,3.5,9);
   s.spin.x=Math.min(1.35,speed/radius/46);s.spin.y=share;
   s.mesh.visible=share>0||!s.shot.done;s.rim.visible=share<1;
  }
 };
 return car;
}
