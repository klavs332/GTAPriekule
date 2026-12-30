// The street as the player's car mirrors it while driving, only with ultra graphics. A cube of
// pictures is taken from the car, one side in a frame. A finished cube fades in over the one before
// it while the next is being taken, and every point of the paint corrects the direction for the way
// driven since then, so that houses, trees and the sky glide over the panels without a jump.
import * as T from 'three';
import {plus} from './device.js';
import {sky} from './night.js';

// What it may cost. SIZE: pixels across one side. THINGS and REACH: how many things may be in the
// mirror and how far away, in metres. EVERY and SLOW: the least and the longest time between two sides
// while driving, in seconds. In between there is one for every STRIDE metres, so in town two frames share one.
const SLOW=1/32,STRIDE=.45;
const SIZE=512,THINGS=plus?54:34,REACH=plus?125:100,EVERY=1/75;
// The driver sees only the bonnet and a few edges shine.
const SEATED=1/32;
const LAYER=7,FLOOR=8,EYE=1.05;

/** Shared by everything that shines. `streetOn` is 0 until the first pictures are there. */
export const streetUniforms={
 streetNow:{value:null},streetWas:{value:null},
 streetFrom:{value:[new T.Vector4(),new T.Vector4()]},streetOn:{value:0},streetOlder:{value:0}
};
/** `streetLight(r,blur)`: light from the world direction r at the point `streetSpot`, which has to be set first.
 * blur is a level of the mipmaps: 0 a mirror, 6 the light of a quarter of the sky. */
export const streetShader=`
#ifndef STREET_LIGHT
#define STREET_LIGHT
 uniform samplerCube streetNow,streetWas;
 uniform vec4 streetFrom[2]; // where each was taken, w is the height of the road there
 uniform float streetOn,streetOlder;
 vec3 streetSpot;
 vec3 streetFace(samplerCube street,vec4 from,vec3 r,float level){
  vec3 off=streetSpot-from.xyz;
  off*=1.-smoothstep(14.,40.,length(off)); // cars farther away take the street as it is here
  // How far this direction reaches: the road, the houses and trees beside it, or the sky.
  float away=r.y<0.?min(13.,max(.3,streetSpot.y-from.w)/max(1e-4,-r.y)):mix(13.,120.,smoothstep(.2,.7,r.y));
  vec3 c=textureLod(street,off+r*away,level).rgb;
  // Back from the colours of the screen to light, the bright sky first of all (see light.js).
  c=c*c*(c*.305+.683)+c*.012;
  c=mix(vec3(dot(c,vec3(.3,.59,.11))),c,.92);
  return min(c,.48)-.5*log(max(vec3(.045),1.-max(c-.48,0.)*1.9));
 }
 vec3 streetLight(vec3 r,float blur){
  float level=max(blur,log2(max(1.,length(fwidth(r))*${(SIZE/2).toFixed(1)})));
  vec3 c=streetFace(streetNow,streetFrom[0],r,level);
  if(streetOlder>.004)c=mix(c,streetFace(streetWas,streetFrom[1],r,level),streetOlder);
  return c;
 }
#endif
`;

/**
 * Call the result once a frame, after the picture is drawn: the shadows are then ready and are not drawn again.
 * `body` is the player's car, `inside` whether he looks out of it.
 */
export function streetMirror(renderer,scene){
 const cube=()=>{
  const t=new T.WebGLCubeRenderTarget(SIZE,{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,colorSpace:T.SRGBColorSpace});
  // The materials then keep the very programs of the screen, and nothing new has to be compiled.
  t.isXRRenderTarget=true;t.texture.internalFormat='RGBA8';
  return t;
 };
 let [now,was,next]=[cube(),cube(),cube()],side=0,wait=0,older=0,hour=-1;
 const eye=new T.CubeCamera(.35,640,next),from=new T.Vector4(),{streetFrom}=streetUniforms;
 eye.layers.set(LAYER);eye.coordinateSystem=renderer.coordinateSystem;eye.updateCoordinateSystem();
 eye.children[3].layers=new T.Layers();eye.children[3].layers.set(FLOOR); // looking down there is only the road
 // Chosen once a round: the ground, the sky and the largest and nearest houses and trees, never cars or small things.
 const found=[],centre=new T.Vector3(),scale=v=>v*v;
 let n=0;
 function weigh(o){
  if(!o.visible)return;
  if(o.isLight){o.layers.enable(LAYER);o.layers.enable(FLOOR)}
  // paging.js clears every layer until the shape is back. Even after a jump, never upload its empty buffers.
  else if(o.isMesh&&o.layers.mask!==0){
   const m=o.material,g=o.geometry;
   if(m.isShaderMaterial){if(m.side===T.BackSide)o.layers.enable(LAYER)}
   else if(m.isMeshLambertMaterial&&!m.transparent&&!g.isInstancedBufferGeometry&&!o.userData.moves){
    const {center,radius}=g.boundingSphere??(g.computeBoundingSphere(),g.boundingSphere);
    let score=0;
    if(o.isInstancedMesh){
     const a=o.instanceMatrix.array,step=Math.ceil(o.count/48);
     for(let i=0;i<o.count;i+=step){const d=scale(a[i*16+12]-from.x)+scale(a[i*16+14]-from.z);if(d<REACH*REACH)score+=step*radius*radius/Math.max(9,d)}
    }else{
     const near=Math.hypot(centre.copy(center).applyMatrix4(o.matrixWorld).x-from.x,centre.z-from.z)-radius;
     if(near<REACH)score=scale(Math.min(25,radius)/Math.max(3,near));
     if(o.userData.high!==undefined&&score){score=1e6;o.layers.enable(FLOOR)}
    }
    o.layers.disable(LAYER);
    if(score>.02){const it=found[n]??={};n++;it.o=o;it.score=score}
   }
  }
  // Use the same branches as the renderer, including the reduced shapes of distant cars.
  const children=o.awake?o.awake():o.children;
  for(let i=0;i<children.length;i++)weigh(children[i]);
 }
 const order=(a,b)=>b.score-a.score;
 function choose(){
  for(const it of found){it.score=-1;it.o=null}
  n=0;weigh(scene);
  found.sort(order);
  for(let i=0;i<found.length&&i<THINGS&&found[i].o;i++)found[i].o.layers.enable(LAYER);
 }
 function start({position:{x,y,z}}){
  side=0;from.set(x,y+EYE,z,y);
  eye.position.set(x,y+EYE,z);eye.updateMatrixWorld(true);
  choose();
 }
 function shoot(k){
  const {shadowMap,info}=renderer,{autoUpdate}=shadowMap,{autoReset}=info,{matrixWorldAutoUpdate}=scene;
  shadowMap.autoUpdate=info.autoReset=scene.matrixWorldAutoUpdate=false;
  next.texture.generateMipmaps=k===5; // all sides at once, when the last one is there
  try{renderer.setRenderTarget(next,k);renderer.render(scene,eye.children[k])}
  finally{renderer.setRenderTarget(null);shadowMap.autoUpdate=autoUpdate;info.autoReset=autoReset;scene.matrixWorldAutoUpdate=matrixWorldAutoUpdate}
 }
 function swap(){
  [now,was,next]=[next,now,was];
  streetFrom.value[1].copy(streetFrom.value[0]);streetFrom.value[0].copy(from);
  streetUniforms.streetNow.value=now.texture;streetUniforms.streetWas.value=was.texture;
 }
 let lastX=0,lastZ=0,pace=0;
 return (body,dt=0,inside=false,interval=EVERY)=>{
  const {position:p}=body,known=streetFrom.value[0],distance=Math.hypot(p.x-known.x,p.z-known.z);
  // A fast car can travel over 25 m while the two cubes are being drawn.
  // Only a jump between frames should force six views at once in Ultra+.
  const jumped=plus?Math.hypot(p.x-lastX,p.z-lastZ)>25:distance>25;
  if(dt>0)pace+=(Math.hypot(p.x-lastX,p.z-lastZ)/dt-pace)*Math.min(1,dt*4);
  lastX=p.x;lastZ=p.z;
  if(!streetUniforms.streetOn.value||jumped||Math.abs(sky.hour-hour)>.4){
   // Just set down here, or at another time of day: all six at once.
   hour=sky.hour;
   start(body);for(let k=0;k<6;k++)shoot(k);
   pace=0;swap();streetUniforms.streetOn.value=1;streetUniforms.streetOlder.value=older=0;return;
  }
  // A parked car sees hardly anything change.
  interval=Math.max(interval,Math.min(SLOW,STRIDE/pace));
  if(inside)interval=Math.max(SEATED,interval);
  if(plus&&distance>12)interval=Math.min(interval,EVERY); // catch up at speed
  if(distance<.02)interval=.12;
  // The older cube fades in every frame, also in those without a side.
  wait+=dt;older=Math.min(older,Math.max(0,1-(side+Math.min(1,wait/interval))/6));
  streetUniforms.streetOlder.value=older;
  if(wait<interval)return;
  wait=0;
  shoot(side++);
  if(side===6){swap();older=1;hour=sky.hour;start(body)}
  streetUniforms.streetOlder.value=older;
 };
}
