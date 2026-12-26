import * as T from 'three';
import {masked} from './cabin-mask.js';
import {light,medium,ultra} from './device.js';
import {winter} from './season.js';
import {SUN,nightDeclare,nightUniforms} from './night.js';
// Smoke, dust, snow and spray: clouds of soft round puffs. All of them share one shader. A puff is lit like a
// ball of cotton wool, by the sun from its side, by the lamps, headlights and brake lights after dark, and it
// melts into whatever stands behind it instead of being cut off by the ground.
// Computers know the depth of the town: post.js has copied it for its contact shadows, so that costs nothing more. The
// player's car, where smoke is seen best, is drawn later. Ultra copies the depth once more for it, all others, also phones,
// go by a box around that car. Over the bare ground a round puff is thin anyway.
/** The depth of the town as far as it is drawn: near, far, the depth of the cabin, and 1 with the player's car in it. near 0 is without it. */
export const softDepth={softMap:{value:null},softLens:{value:new T.Vector4(0,0,0,0)}};
const carSpace={value:new T.Matrix4()},carBox={value:new T.Vector4(0,0,0,0)};
/** Where the player's car is: its group in the scene, and its size from contact.js. */
export function softCar(body,{half,height=1.42,front,rear}){
 body.updateMatrix();carSpace.value.copy(body.matrix).invert();carBox.value.set(half,height,front,rear);
}
/** Before anything that uses it is drawn. post.js has copied the depth for its contact shadows a moment earlier. `whole` asks for the player's car, too. */
export function takeDepth(renderer,scene,camera,whole=false){
 const map=renderer.getRenderTarget()?.depthTexture,pass=scene.userData.contact??=scene.getObjectByName('Priekule · saskares ēnas');
 softDepth.softMap.value=map&&pass?.visible?map:null;
 // From the driver's seat only the outline of the cabin is there, and no smoke touches it.
 const car=whole===true&&softDepth.softMap.value&&!masked.near&&pass.userData.withCar?.();
 softDepth.softLens.value.set(softDepth.softMap.value?camera.near:0,camera.far,masked.near,car?1:0);
}
let wisps=null;
/** Wisps of smoke, the same every time: two layers of cloud in a repeating picture. */
function wispMap(){
 if(wisps)return wisps;
 const n=light?64:128,data=new Uint8Array(n*n*4),octave=(cells,seed)=>{
  const at=(i,j)=>{const v=Math.sin(((i%cells+cells)%cells)*127.1+((j%cells+cells)%cells)*311.7+seed*74.7)*43758.5453;return v-Math.floor(v)};
  return (x,y)=>{const a=x*cells,b=y*cells,i=Math.floor(a),j=Math.floor(b),f=a-i,g=b-j,u=f*f*(3-2*f),v=g*g*(3-2*g);
   return (at(i,j)*(1-u)+at(i+1,j)*u)*(1-v)+(at(i,j+1)*(1-u)+at(i+1,j+1)*u)*v};
 };
 const big=[octave(4,1),octave(8,2),octave(16,3),octave(32,4)],other=[octave(5,5),octave(11,6),octave(23,7)];
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const x=i/n,y=j/n;let a=0,b=0;
  big.forEach((f,k)=>a+=f(x,y)*.5333/2**k);other.forEach((f,k)=>b+=f(x,y)*.5714/2**k);
  data.set([a*255,b*255,0,255],(j*n+i)*4);
 }
 wisps=new T.DataTexture(data,n,n);wisps.wrapS=wisps.wrapT=T.RepeatWrapping;wisps.magFilter=T.LinearFilter;
 wisps.minFilter=T.LinearMipmapLinearFilter;wisps.generateMipmaps=true;wisps.needsUpdate=true;return wisps;
}
const vertexShader=nightDeclare+`
attribute vec4 puff;uniform float scale,largest;uniform vec2 clear;uniform mat4 carSpace;uniform vec4 carBox;
varying vec4 v,carAt;varying vec3 glow,carRight,carUp;varying float reach;
void main(){
 vec4 p=modelViewMatrix*vec4(position,1.);float far=max(.1,-p.z);
 // A puff right at the camera would cover the whole picture, so it fades out there.
 v=vec4(puff.y*smoothstep(clear.x,clear.y,far),puff.zw,far);
 gl_Position=projectionMatrix*p;
 float size=puff.x*scale/far;gl_PointSize=v.x<.004?1.:min(largest,size);reach=puff.x*.5*min(1.,largest/max(1.,size));
 // Where the puff is, seen from the middle of the player's car, and in w its radius in metres if it reaches the car.
 float radius=gl_PointSize*1.1*far/(scale*projectionMatrix[1][1]);
 carAt=vec4((carSpace*vec4(position,1.)).xyz-vec3(0.,carBox.y*.5,(carBox.w-carBox.z)*.5),0.);
 vec3 away=max(abs(carAt.xyz)-vec3(carBox.x,carBox.y*.5,(carBox.z+carBox.w)*.5),0.);
 if(carBox.x>0.&&length(away)<radius*1.45)carAt.w=radius;
 mat3 turn=mat3(carSpace)*transpose(mat3(viewMatrix))*radius;carRight=turn[0];carUp=turn[1];
 glow=vec3(0.);
 if(nightState[0].x>.05){
  ${ultra?`vec2 q;vec4 ids;vec3 way;
  if(lampSquare(position,q,ids))for(int k=0;k<4;k++){if(ids[k]<0.)break;glow+=lampRay(ids[k],position,way)*.30;}`:
  'glow+=lampsAt(position)*vec3(1.,.64,.32)*.28;'}
  int cars=int(nightState[0].y);
  for(int i=0;i<${light||medium?2:3};i++){if(i>=cars)break;glow+=headlight(position,i)*beamColour(i)*.55;}
  ${light||medium?'':'glow+=carGlow(position,vec3(0.,1.,0.))*.5;'}
 }
}`;
const fragmentShader=nightDeclare+`
uniform sampler2D wisps;uniform highp sampler2D softMap;uniform vec4 softLens;uniform vec3 tint,dark;uniform float solid;uniform vec4 carBox;
varying vec4 v,carAt;varying vec3 glow,carRight,carUp;varying float reach;
void main(){
 vec2 c=(gl_PointCoord-.5)*2.;c.y=-c.y;
 float r2=dot(c,c);if(r2>1.)discard;
 float a=v.y*6.2832,s=sin(a),k=cos(a);
 // Every puff shows another, slowly unrolling part of the wisps, which eat it up from the rim as it ages.
 vec2 at=mat2(k,s,-s,k)*c*(.17+.05*v.y)+vec2(v.y*7.31,v.y*3.17+v.z*.10);
 vec2 curl=texture2D(wisps,at).rg;
 float r=sqrt(r2)+(curl.r-.5)*mix(.75,1.15,v.z);
 float body=smoothstep(1.,mix(.08,-.1,v.z),r)*mix(1.,smoothstep(.22,.72,curl.g),solid*.65+.25*v.z)*(1.-r2*r2);
 ${light||medium?'':`if(softLens.x>0.){
  float d=texelFetch(softMap,ivec2(gl_FragCoord.xy),0).r,behind=softLens.x*softLens.y/(softLens.y-d*(softLens.y-softLens.x));
  if(behind<softLens.z)behind=softLens.y; // the outline of the cabin, not the town
  body*=smoothstep(-.05,.35+reach*.55,behind-v.w+reach*.25*sqrt(1.-r2));
 }`}
 // The car narrows towards the roof.
 if(carAt.w>0.&&softLens.w<.5){
  vec3 at_=carAt.xyz+c.x*carRight+c.y*carUp,p=abs(at_)-vec3(carBox.x,carBox.y*.5,(carBox.z+carBox.w)*.5);
  p.xz+=max(0.,at_.y-carBox.y*.14)*vec2(.4,2.);
  body*=smoothstep(0.,min(.35,.45*carAt.w),length(max(p,0.))+min(max(p.x,max(p.y,p.z)),0.));
 }
 float alpha=v.x*body;if(alpha<.004)discard;
 vec3 n=normalize(vec3(c*.9+(curl-.5)*1.5,sqrt(1.-r2)+.25));
 vec3 sun=mat3(viewMatrix)*nightState[${SUN}].xyz,up=viewMatrix[1].xyz;
 float day=1.-nightState[0].x;
 float shine=.74+.12*dot(n,up)+day*(${winter?'.06':'.24'}*dot(n,sun)+.10)-.10*curl.g;
 vec3 col=mix(tint*shine,dark*(1.+.3*dot(n,up)),nightState[0].x);
 col*=mix(vec3(1.),vec3(1.05,.82,.66),nightState[2].x*.7);
 col=sqrt(col*col+glow*tint*tint*(.75+.35*n.z));
 gl_FragColor=vec4(col,alpha);
}`;
const STRIDE=13;
/**
 * A cloud of at most `limit` puffs. `tint` is its colour by day and `dark` at night, `solid` 0..1 how torn it
 * looks, `clear` where it fades out in front of the camera, in metres. How a puff moves: `drag` 1/s, `wind`, `lift` in m/s²,
 * `calm` the drag upwards, `grow` and `fade` the shape of its growth and its end, `soon` how fast it appears, `floor(x,z)` the ground.
 */
export function puffCloud(scene,{name,limit,tint,dark,solid=.5,clear=[.8,3.5],largest=420,drag=1.9,wind=[.35,.12],lift=0,calm=0,grow=.7,fade=1.3,soon=12,rise=.2,floor=null}){
 const live=new Float32Array(limit*STRIDE),pos=new Float32Array(limit*3),data=new Float32Array(limit*4),geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.BufferAttribute(pos,3).setUsage(T.DynamicDrawUsage));
 geo.setAttribute('puff',new T.BufferAttribute(data,4).setUsage(T.DynamicDrawUsage));
 const material=new T.ShaderMaterial({transparent:true,depthWrite:false,vertexShader,fragmentShader,uniforms:{scale:{value:600},largest:{value:ultra?Math.max(largest,900):largest},clear:{value:new T.Vector2(...clear)},
  solid:{value:solid},wisps:{value:wispMap()},tint:{value:new T.Vector3(...tint)},dark:{value:new T.Vector3(...dark)},...softDepth,carSpace,carBox,...nightUniforms}});
 const cloud=new T.Points(geo,material);cloud.name=name;cloud.frustumCulled=false;cloud.renderOrder=4;if(!light&&!medium)cloud.onBeforeRender=(renderer,scene,camera)=>takeDepth(renderer,scene,camera,true);cloud.visible=false;scene.add(cloud);
 geo.setDrawRange(0,0);let count=0;
 return {
  cloud,
  get count(){return count},
  add(x,y,z,vx,vy,vz,life,size,growth,thick){
   if(count===limit){live.copyWithin(0,STRIDE);count--} // the oldest makes room
   const i=count++*STRIDE;
   live[i]=x;live[i+1]=y;live[i+2]=z;live[i+3]=vx;live[i+4]=vy;live[i+5]=vz;live[i+6]=0;live[i+7]=life;live[i+8]=size;live[i+9]=growth;live[i+10]=thick;live[i+11]=Math.random();
  },
  clear(){count=0;cloud.visible=false},
  /** `height` of the picture in pixels at the usual angle of view. */
  update(dt,height){
   if(!count){if(cloud.visible){cloud.visible=false;geo.setDrawRange(0,0)}return}
   const k=Math.exp(-dt*drag),q=Math.exp(-dt*calm);let n=0;
   for(let i=0;i<count;i++){
    const o=i*STRIDE,age=live[o+6]+dt;if(age>live[o+7])continue;
    const at=n*STRIDE;if(at!==o)live.copyWithin(at,o,o+STRIDE);
    live[at+6]=age;live[at+3]=live[at+3]*k+dt*wind[0];live[at+5]=live[at+5]*k+dt*wind[1];live[at+4]=live[at+4]*q+dt*lift;
    const x=live[at]+=live[at+3]*dt,z=live[at+2]+=live[at+5]*dt;let y=live[at+1]+live[at+4]*dt;
    if(floor){const low=floor(x,z)+.05;if(y<low){y=low;live[at+4]=Math.max(0,live[at+4])}}
    live[at+1]=y;
    const t=age/live[at+7],size=live[at+8]+live[at+9]*t**grow;
    pos[n*3]=x;pos[n*3+1]=y+size*rise;pos[n*3+2]=z;
    data[n*4]=size;data[n*4+1]=live[at+10]*(1-t)**fade*Math.min(1,age*soon);data[n*4+2]=live[at+11];data[n*4+3]=t;n++;
   }
   count=n;geo.setDrawRange(0,n);cloud.visible=n>0;material.uniforms.scale.value=height*1.1;
   if(n)geo.attributes.position.needsUpdate=geo.attributes.puff.needsUpdate=true;
  }
 };
}
