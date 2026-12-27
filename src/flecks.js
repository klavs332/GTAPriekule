import * as T from 'three';
import {H} from './height.js';
import {light,medium,pick} from './device.js';
import {december,winter} from './season.js';
import {puffCloud} from './puffs.js';
import {nightDeclare,nightUniforms} from './night.js';
// Small things that fly: gravel, crumbs of snow, sparks, leaves and petals. One draw call for all of them.
// Each is a point that stretches along its way across the picture, as a camera would see it.
export const STONE=0,SPARK=1,LEAF=2,CRUMB=3;
const scenes=new WeakMap(),STRIDE=12;
/** Phones draw only the stones and crumbs of snow, as tiny puffs of the shader that they need for smoke anyway. */
function few(scene){
 const {cloud,add,clear,update}=puffCloud(scene,{name:'Priekule · sīkumi gaisā',limit:pick(40,80),tint:winter?[.92,.95,.99]:[.50,.47,.42],dark:winter?[.24,.26,.30]:[.10,.095,.085],
  solid:0,clear:[.4,1.4],largest:24,drag:.8,lift:-9.81,wind:[0,0],grow:1,fade:.4,soon:90,rise:0,floor:H});
 return {cloud,clear,update,sparks(){},add(kind,x,y,z,vx,vy,vz,life,size){if(kind===STONE||kind===CRUMB)add(x,y,z,vx,vy,vz,life,size*2,0,1)}};
}
/** The same cloud for everybody who asks in one scene. */
export function flecks(scene){
 if(scenes.has(scene))return scenes.get(scene);
 if(light||medium){const it=few(scene);scenes.set(scene,it);return it}
 const limit=pick(70,130,300,520),live=new Float32Array(limit*STRIDE),pos=new Float32Array(limit*3),way=new Float32Array(limit*3),look=new Float32Array(limit*4),geo=new T.BufferGeometry();
 const put=(name,array,size)=>geo.setAttribute(name,new T.BufferAttribute(array,size).setUsage(T.DynamicDrawUsage));
 put('position',pos,3);put('way',way,3);put('look',look,4);geo.setDrawRange(0,0);
 const material=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,
  uniforms:{scale:{value:600},...nightUniforms},
  vertexShader:nightDeclare+`attribute vec3 way;attribute vec4 look;uniform float scale;varying vec4 v;varying vec2 along;varying vec3 lit;
  void main(){
   vec4 p=modelViewMatrix*vec4(position,1.),q=projectionMatrix*p;float far=max(.1,-p.z),size=look.y*scale/far;
   // How far it goes while the shutter is open.
   vec4 r=projectionMatrix*(p-vec4(mat3(viewMatrix)*way,0.)*(look.x==1.?.030:.012));
   vec2 run=(q.xy/q.w-r.xy/max(.1,r.w))*vec2(projectionMatrix[1][1]/projectionMatrix[0][0],1.)*scale*.5/projectionMatrix[1][1]*2.;
   float length_=min(length(run),90.);along=length_>.5?normalize(run):vec2(1.,0.);
   float whole=max(1.6,size)+length_;
   v=vec4(look.x,max(1.6,size)/whole,look.z,look.w);
   gl_Position=q;gl_PointSize=min(160.,whole);
   v.w*=smoothstep(.4,1.4,far)*min(1.,size/1.1);
   lit=vec3(mix(1.,.20,nightState[0].x));
   if(nightState[0].x>.05){int cars=int(nightState[0].y);for(int i=0;i<3;i++){if(i>=cars)break;lit+=headlight(position,i)*beamColour(i)*1.1;}lit+=lampsAt(position)*vec3(.8,.55,.32);}
   ${winter?`// A rotating face of a snow crystal briefly catches sunlight or a headlamp.
   if(look.x==3.)lit*=.92+.65*smoothstep(.92,1.,sin(look.z*6.2832));`:''}
  }`,
  fragmentShader:`varying vec4 v;varying vec2 along;varying vec3 lit;
  void main(){
   vec2 c=(gl_PointCoord-.5)*2.;c.y=-c.y;
   float s=dot(c,along),t=dot(c,vec2(-along.y,along.x));
   if(v.x>1.5&&v.x<2.5){ // a leaf, turning over
    float a=v.z*41.,b=abs(sin(v.z*23.));s=dot(c,vec2(cos(a),sin(a)))/v.y;t=dot(c,vec2(-sin(a),cos(a)))/(v.y*(.22+.42*b));
    if(s*s+t*t>1.)discard;
   }else{s=max(0.,abs(s)-(1.-v.y));if(s*s+t*t>v.y*v.y)discard;}
   // The fractional part of a leaf's kind keeps its colour as it turns.
   float pick_=v.x>2.5?.7:v.x>1.5?fract(v.x)*2.5:fract(v.z*7.);
   if(v.x==1.){vec3 hot=mix(vec3(1.,.42,.10),vec3(1.,.86,.55),v.w);gl_FragColor=vec4(hot*v.w,0.);return;}
   vec3 col=v.x>2.5?vec3(.90,.94,.98)*(.86+.12*pick_):v.x>1.5?(${december?'mix(vec3(.24,.17,.10),vec3(.42,.32,.19),pick_)':'pick_<.35?vec3(.62,.66,.30):pick_<.7?vec3(.78,.74,.48):vec3(.45,.50,.23)'}):mix(vec3(.40,.37,.33),vec3(.66,.62,.56),pick_);
   gl_FragColor=vec4(col*min(vec3(1.15),lit)*v.w,v.w);
  }`});
 const cloud=new T.Points(geo,material);cloud.name='Priekule · sīkumi gaisā';cloud.frustumCulled=false;cloud.renderOrder=4;cloud.visible=false;scene.add(cloud);
 let count=0;
 const it={
  add(kind,x,y,z,vx,vy,vz,life,size){
   if(count===limit){live.copyWithin(0,STRIDE);count--}
   const o=count++*STRIDE;live[o]=x;live[o+1]=y;live[o+2]=z;live[o+3]=vx;live[o+4]=vy;live[o+5]=vz;live[o+6]=0;live[o+7]=life;live[o+8]=size;live[o+9]=kind;live[o+10]=Math.random();
  },
  /** Hot flecks of metal from x,y,z, thrown mostly along vx,vz. */
  sparks(n,x,y,z,vx,vz){
   for(let i=0;i<n;i++){const a=Math.random()*6.28,r=Math.random()*3.4;it.add(SPARK,x,y,z,vx*(.25+Math.random()*.8)+Math.cos(a)*r,.4+Math.random()*3.6,vz*(.25+Math.random()*.8)+Math.sin(a)*r,.18+Math.random()*.55,.012)}
  },
  clear(){count=0;cloud.visible=false},
  update(dt,height){
   if(!count){cloud.visible=false;return}
   let n=0;
   for(let i=0;i<count;i++){
    const o=i*STRIDE,age=live[o+6]+dt;if(age>live[o+7])continue;
    const a=n*STRIDE;if(a!==o)live.copyWithin(a,o,o+STRIDE);
    live[a+6]=age;const kind=live[a+9],leaf=kind===LEAF,k=Math.exp(-dt*(leaf?1.6:.5));
    live[a+3]*=k;live[a+5]*=k;live[a+4]=leaf?live[a+4]*k-dt*1.5:live[a+4]-dt*9.81;
    if(leaf){const w=live[a+10]*40+age*8.6;live[a+3]+=(1.04+Math.sin(w)*5)*dt;live[a+5]+=(.78+Math.cos(w*1.3)*5)*dt}
    live[a]+=live[a+3]*dt;live[a+1]+=live[a+4]*dt;live[a+2]+=live[a+5]*dt;
    const low=H(live[a],live[a+2])+.02;
    if(live[a+1]<low){live[a+1]=low;live[a+4]=Math.abs(live[a+4])*(kind===CRUMB?.05:.34);if(!leaf){live[a+3]*=.6;live[a+5]*=.6}}
    const left=1-age/live[a+7];
    pos[n*3]=live[a];pos[n*3+1]=live[a+1];pos[n*3+2]=live[a+2];way[n*3]=live[a+3];way[n*3+1]=live[a+4];way[n*3+2]=live[a+5];
    look[n*4]=leaf?kind+.4*live[a+10]:kind;look[n*4+1]=live[a+8];look[n*4+2]=live[a+10]+(leaf?age*.09:kind===CRUMB?age*2.7:0);look[n*4+3]=Math.min(1,left*(kind===SPARK?1.6:4));n++;
   }
   count=n;geo.setDrawRange(0,n);cloud.visible=n>0;material.uniforms.scale.value=height*1.05;
   if(n)geo.attributes.position.needsUpdate=geo.attributes.way.needsUpdate=geo.attributes.look.needsUpdate=true;
  }
 };
 scenes.set(scene,it);return it;
}
