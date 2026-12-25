import * as T from 'three';
import {sky} from './night.js';
// Neon under a car: four tubes along the sills and bumpers, and their light on the road. The light is one
// see-through picture that adds to the ground, so it needs no lamp in the shaders of the town.
const REACH=1.05,M=64,N=128; // metres of light around the body, texels
const smooth=T.MathUtils.smoothstep,pictures=new Map();
/** How bright the road is around the outline of the body: most below the tubes, less in the middle and nothing at REACH. */
function picture({front,rear,half}){
 const key=[front,rear,half].join();if(pictures.has(key))return pictures.get(key);
 const w=2*(half+REACH),l=rear-front+2*REACH,data=new Uint8Array(M*N*4);
 for(let j=0;j<N;j++)for(let i=0;i<M;i++){
  const u=Math.abs((i+.5)/M-.5)*w,v=(front+rear)/2+(.5-(j+.5)/N)*l,x=u-half+.42,z=Math.max(front-v,v-rear)+.42;
  // Metres outside the outline, which is rounded at the corners. Negative under the car.
  const out=Math.hypot(Math.max(0,x),Math.max(0,z))+Math.min(0,Math.max(x,z))-.42;
  const level=out<-.1?.55+.45*smooth(out,-.8,-.1):(1-smooth(out,-.1,REACH-.04))**1.6;
  data.set([255,255,255,Math.round(255*level)],(j*M+i)*4);
 }
 const map=new T.DataTexture(data,M,N);
 map.magFilter=map.minFilter=T.LinearFilter;map.needsUpdate=true;map.userData.shared=true;
 pictures.set(key,map);return map;
}
/** `group` is a finished car. Call the result with a colour, or with nothing to switch the light off. */
export function underglow(group){
 let light=null,tubes=null;
 function build(){
  const shape=group.children.find(o=>o.userData.contactShadow)?.userData.outline;if(!shape)return false;
  const {front,rear,half,axles}=shape,w=2*(half+REACH),l=rear-front+2*REACH;
  const glow=new T.MeshBasicMaterial({map:picture(shape),transparent:true,depthWrite:false,blending:T.AdditiveBlending,fog:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
  glow.defines={GLOW:1,NO_SNOW:1};
  light=new T.Mesh(new T.PlaneGeometry(w,l),glow);
  light.rotation.x=-Math.PI/2;light.position.set(0,.016,(front+rear)/2);light.renderOrder=1;light.userData.underglow=true;light.userData.rise=1;
  // By day the sun drowns most of it.
  light.onBeforeRender=()=>{glow.opacity=(.17+.45*sky.night)*light.userData.rise};
  const bar=new T.MeshBasicMaterial({fog:false});bar.defines={GLOW:1,NO_SNOW:1};
  tubes=new T.InstancedMesh(new T.BoxGeometry(1,1,1),bar,4);tubes.frustumCulled=false;tubes.userData.tubes=true;tubes.position.y=group.userData.ride||0;
  const m=new T.Matrix4(),side=axles[1]-axles[0]-.95,mid=(axles[0]+axles[1])/2,y=rear-front>5.5?.36:.2; // a van stands higher
  [[-half+.13,mid,.03,side],[half-.13,mid,.03,side],[0,front+.45,half*1.1,.03],[0,rear-.45,half*1.1,.03]].forEach(([x,z,sx,sz],i)=>tubes.setMatrixAt(i,m.makeScale(sx,.03,sz).setPosition(x,y,z)));
  group.add(light,tubes);return true;
 }
 return color=>{
  if(color&&!light&&!build())return;
  if(!light)return;
  light.visible=tubes.visible=!!color;
  if(color){light.material.color.set(color);tubes.material.color.set(color).lerp(new T.Color(1,1,1),.35)}
 };
}
