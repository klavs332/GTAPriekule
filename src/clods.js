import * as T from 'three';
import {winter} from './season.js';
import {part} from './device.js';
const {pick}=part('dumi');
import {nightDeclare,nightUniforms} from './night.js';

/**
 * Earth and torn grass that the tyres throw out of a lawn: lumps that fly, fall and stay lying for a while.
 * One small point cloud. Gravel and dust have their own.
 */
export function clods(scene,ground){
 const limit=pick(70,150,340),pos=new Float32Array(limit*3),look=new Float32Array(limit*3),geo=new T.BufferGeometry();
 // Structure of arrays, written in a ring: x,y,z,vx,vy,vz,age,life,size,turn,kind,rest
 const N=12,live=new Float32Array(limit*N);let next=0;
 geo.setAttribute('position',new T.BufferAttribute(pos,3).setUsage(T.DynamicDrawUsage));
 geo.setAttribute('look',new T.BufferAttribute(look,3).setUsage(T.DynamicDrawUsage));
 const scale={value:600},material=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{scale,...nightUniforms},
  vertexShader:nightDeclare+`attribute vec3 look;uniform float scale;varying vec3 v;varying float lit;
  void main(){
   vec4 p=modelViewMatrix*vec4(position,1.);v=look;
   lit=nightState[0].w*.92;
   if(nightState[0].x>0.)lit+=min(1.,headlights(position)*1.1+lampsAt(position));
   gl_Position=projectionMatrix*p;gl_PointSize=clamp(look.x*scale/max(.2,-p.z),1.,90.);
  }`,
  fragmentShader:`varying vec3 v;varying float lit;
  void main(){
   float kind=floor(v.z),turn=fract(v.z)*6.283,cs=cos(turn),sn=sin(turn);
   vec2 p=(gl_PointCoord-.5)*2.,r=vec2(p.x*cs-p.y*sn,p.x*sn+p.y*cs);vec3 col;float body;
   if(kind>.5){
    // A torn tuft: a few bent blades.
    float bend=r.x*r.x*.5,d=min(min(abs(r.y-bend+.12),abs(r.y+bend*1.3-.16)),abs(r.y-bend*.3-.42+r.x*.25));
    body=smoothstep(.17,.07,d)*smoothstep(1.,.78,length(p));
    col=mix(vec3(.24,.31,.12),vec3(.50,.50,.25),smoothstep(-.8,.8,r.x));
   }else{
    float a=atan(r.y,r.x),d=length(r*vec2(1.,1.18))+.07*sin(a*2.+turn*3.)+.06*sin(a*5.+turn*2.);
    body=smoothstep(.86,.72,d);
    // Lit from above, crumbly.
    col=vec3(.345,.275,.21)*(1.-.45*p.y)*(.88+.24*sin(r.x*9.+turn)*sin(r.y*8.));
   }
   float alpha=body*v.y;if(alpha<.02)discard;
   gl_FragColor=vec4(col*lit,alpha);
  }`});
 const cloud=new T.Points(geo,material);cloud.name='Priekule · velēnas';cloud.frustumCulled=false;cloud.renderOrder=3;cloud.visible=false;scene.add(cloud);
 const rate=pick(16,30,52);let any=0;
 return {
  /** A wheel at [x,z] of a car heading [f,g] tears `dig` deep; its tread rubs `along` and `across`, m/s. `owes` keeps the fractions. */
  thrown(dt,x,z,f,g,along,across,dig,owes){
   if(winter||!(dt>0))return;
   const speed=Math.hypot(along,across);
   owes.owed=Math.min(5,(owes.owed||0)+dt*rate*dig*Math.min(1,speed/5));
   while(owes.owed>=1){
    owes.owed--;
    // The tread moves backwards under a spinning wheel and forwards under a locked one, and takes the soil along.
    const o=next*N,k=.22+.5*Math.random()**1.6,wild=.35+speed*.10,tuft=Math.random()<.24?1:0;next=(next+1)%limit;
    live[o]=x-f*Math.sign(along)*.18+(Math.random()-.5)*.2;live[o+2]=z-g*Math.sign(along)*.18+(Math.random()-.5)*.2;live[o+1]=ground(x,z)+.06;
    live[o+3]=(-f*along-g*across)*k+(Math.random()-.5)*wild*2;live[o+5]=(-g*along+f*across)*k+(Math.random()-.5)*wild*2;
    live[o+4]=.7+Math.random()*(.8+Math.min(3.6,speed*.34));
    live[o+6]=0;live[o+7]=2.5+Math.random()*4.5;live[o+8]=tuft?.045+Math.random()*.065:.022+.075*Math.random()**2.2;
    live[o+9]=Math.random();live[o+10]=tuft;live[o+11]=0;any=1;
   }
  },
  update(dt,height){
   if(!any)return;
   scale.value=height*1.1;let n=0;
   for(let i=0;i<limit;i++){
    const o=i*N;if(!live[o+7])continue;
    if((live[o+6]+=dt)>live[o+7]){live[o+7]=0;continue}
    if(!live[o+11]){
     const drag=Math.exp(-dt*(live[o+10]?1.6:.25));live[o+3]*=drag;live[o+5]*=drag;live[o+4]-=9.81*dt;
     live[o]+=live[o+3]*dt;live[o+1]+=live[o+4]*dt;live[o+2]+=live[o+5]*dt;live[o+9]=(live[o+9]+dt*(1.4+live[o+8]*4))%1;
     const floor=live[o+4]<0?ground(live[o],live[o+2])+live[o+8]*.35:-1e9;
     if(live[o+1]<floor){
      live[o+1]=floor;
      // One heavy hop, then it lies.
      if(live[o+4]<-2.2&&!live[o+10]){live[o+4]*=-.22;live[o+3]*=.45;live[o+5]*=.45}else live[o+11]=1;
     }
    }
    pos[n*3]=live[o];pos[n*3+1]=live[o+1];pos[n*3+2]=live[o+2];
    look[n*3]=live[o+8];look[n*3+1]=Math.min(1,(live[o+7]-live[o+6])*1.5);look[n*3+2]=live[o+10]+Math.min(.999,live[o+9]);n++;
   }
   any=n;cloud.visible=n>0;geo.setDrawRange(0,n);
   if(n)geo.attributes.position.needsUpdate=geo.attributes.look.needsUpdate=true;
  },
  clear(){live.fill(0);any=0;cloud.visible=false},
  get count(){return any}
 };
}
