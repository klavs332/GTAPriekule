// Lightning and thunder. The flash lights the whole sky and the town (sky.flash, read by light.js), some of the
// strokes are seen themselves, and the thunder comes as much later as sound needs from there.
import * as T from 'three';
import {changeable} from './season.js';
import {calm} from './device.js';
import {sky} from './night.js';
import {H} from './height.js';

const SOUND=343; // m/s
/** Who hears it: called with the metres to the stroke and the seconds until it is heard. `soon` asks for a near stroke at once, for tools/scenes.js. */
export const thunder={heard:null,soon:false};
// One stroke in 7 to 20 seconds, and never more than two flashes in a second: quick flicker is bad for some eyes.
const PAUSE=[7,20],AGAIN=.55,FADE=.22;
const TRUNK=30,TWIG=9,TWIGS=4,PIECES=TRUNK+TWIG*TWIGS;

/** A ragged way down from a to b: `out` gets [x,y] pairs. */
export function ragged(out,n,x,y,X,Y,random=Math.random){
 let side=0;out.length=0;
 for(let i=0;i<=n;i++){const t=i/n;side=(side+(random()-.5)*.17*Math.abs(Y-y)*Math.sqrt(1/n)*2)*.93;out.push([x+(X-x)*t+(i?side:0),y+(Y-y)*t])}
 return out;
}
/** Call the result once a frame. */
export function storm(scene,{random=Math.random}={}){
 if(!changeable)return ()=>{};
 const pos=new Float32Array(PIECES*4*3),fine=new Float32Array(PIECES*4*2),index=[];
 for(let i=0;i<PIECES;i++){const k=i*4;index.push(k,k+1,k+2,k+2,k+1,k+3);for(let j=0;j<4;j++)fine[(k+j)*2]=j%2*2-1}
 const geo=new T.BufferGeometry(),P=new T.BufferAttribute(pos,3).setUsage(T.DynamicDrawUsage),F=new T.BufferAttribute(fine,2).setUsage(T.DynamicDrawUsage);
 geo.setAttribute('position',P);geo.setAttribute('fine',F);geo.setIndex(index);
 const shine={value:0},bolt=new T.Mesh(geo,new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,blending:T.AdditiveBlending,uniforms:{shine},
  vertexShader:'attribute vec2 fine;varying vec2 q;void main(){q=fine;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  // A white thread in a wide violet glow.
  fragmentShader:`uniform float shine;varying vec2 q;void main(){float d=abs(q.x);
   vec3 c=vec3(1.,.98,1.)*smoothstep(.20,.07,d)*1.3+vec3(.42,.44,.85)*pow(1.-d,3.)*.55;
   gl_FragColor=linearToOutputTexel(vec4(c*shine*q.y,1.));}`}));
 bolt.frustumCulled=false;bolt.visible=false;bolt.renderOrder=2;bolt.name='Priekule · zibens';scene.add(bolt); // after the sky, behind the houses
 let wait=4,age=9,second=false,power=0,way=[];const ahead=new T.Vector3();
 function draw(camera){
  camera.getWorldDirection(ahead);
  const a=Math.atan2(ahead.x,-ahead.z)+(random()-.5)*1.5,far=400+90*random(),x=camera.position.x+Math.sin(a)*far,z=camera.position.z-Math.cos(a)*far;
  bolt.position.set(x,Math.min(H(x,z),camera.position.y)-6,z);bolt.rotation.y=-a;
  let n=0;
  const line=(list,wide,level)=>{for(let i=1;i<list.length;i++,n++){
   const [u,v]=list[i-1],[U,V]=list[i],k=n*4,thin=j=>wide*(1-.55*(i-1+j)/list.length);
   [[u-thin(0),v],[u+thin(0),v],[U-thin(1),V],[U+thin(1),V]].forEach(([p,q],j)=>{pos.set([p,q,0],(k+j)*3);fine[(k+j)*2+1]=level*(list===way?1:1-(i-1+(j>>1))/(list.length-1))});
  }};
  const top=250;way=ragged([],TRUNK,(random()-.5)*60,top,0,0,random);line(way,3.2,1);
  for(let i=0;i<TWIGS;i++){const [u,v]=way[3+Math.floor(random()*(TRUNK-10))],s=random()<.5?-1:1;line(ragged([],TWIG,u,v,u+s*(18+45*random()),Math.max(5,v-30-60*random()),random),1.9,.5)}
  P.needsUpdate=F.needsUpdate=true;
 }
 return (dt,camera)=>{
  if(!sky.storm&&!sky.flash)return;
  if(sky.storm>.6&&(thunder.soon||(wait-=dt)<=0)){
   wait=PAUSE[0]+(PAUSE[1]-PAUSE[0])*random();
   const metres=thunder.soon?600:350+3400*random()**1.6,close=metres<1900;thunder.soon=false;
   thunder.heard?.(metres,metres/SOUND);
   if(!calm){age=0;power=close?1:.5;second=random()<.45;bolt.visible=close;if(close)draw(camera)}
  }
  age+=dt;
  if(second&&age>AGAIN){second=false;age=0;power*=.7}
  const f=power*Math.min(1,age/.03+.4)*Math.exp(-age/FADE);
  sky.flash=f<.01?0:f;shine.value=Math.min(1,f*1.8);
  if(!sky.flash&&!second)bolt.visible=false;
 };
}
