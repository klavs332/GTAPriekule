// The water of the ponds and streams: sky, trees and houses mirrored in it, gusts of wind that ruffle
// some of it, mud showing through along the banks and duckweed in the quiet corners. The shape of the
// banks is in water-bed.js. Strong computers draw the town once more, upside down, for the pond in
// front of the camera; everywhere else the sky and a dark line of trees stand in for it.
import * as T from 'three';
import {weatherTones} from './colour-grade.js';
import {hollow,hollowTile,wetTile,ponds} from './water-bed.js';
import {H} from './height.js';
import {skyShader,radiance} from './light.js';
import {RAIN,SUN,gloom} from './night.js';
import {ultra,calm,pick} from './device.js';
import {pondAt} from './town.js';
import {winter,december,showers} from './season.js';
import {rings} from './rain.js';
import {sample} from './shader-work.js';

const uniforms={waves:{value:null},clouds:{value:radiance},time:{value:0},mirror:{value:null},mirrorAt:{value:new T.Matrix4()},
 // level of the mirrored pond and how much of the mirror shows; where the fountain falls
 mirrored:{value:new T.Vector2(-1e4,0)},jet:{value:new T.Vector3(december?-1e6:-150,-529,3.6)}};
/** Tiling ripples: slope in red and green, height in blue and slow clouds of wind in alpha. */
function ripples(){
 const S=256,data=new Uint8Array(S*S*4),slope=new Float32Array(S*S*2),height=new Float32Array(S*S),wind=new Float32Array(S*S);
 let seed=4711;const random=()=>(seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296;
 // Many short waves, most of them running with the wind, each a whole number of times across the tile.
 const add=(count,low,high,spread,out,both)=>{
  for(let n=0;n<count;n++){
   const k=low+(high-low)*random()**1.6,a=.6+(random()+random()+random()-1.5)*spread,u=Math.round(k*Math.cos(a)),v=Math.round(k*Math.sin(a)),l=Math.hypot(u,v);
   if(!l)continue;
   const phase=random()*6.283,size=1/l**(both?1.05:1.2),step=6.28318/S;
   // One line of the sine and cosine of each axis is enough: sin(a+b)=...
   const su=new Float32Array(S),cu=new Float32Array(S);for(let x=0;x<S;x++){su[x]=Math.sin(u*x*step+phase);cu[x]=Math.cos(u*x*step+phase)}
   for(let y=0;y<S;y++){
    const sv=Math.sin(v*y*step),cv=Math.cos(v*y*step);
    for(let x=0;x<S;x++){
     const q=y*S+x;out[q]+=size*(su[x]*cv+cu[x]*sv);
     if(both){const c=size*(cu[x]*cv-su[x]*sv);slope[q*2]+=c*u;slope[q*2+1]+=c*v}
    }
   }
  }
 };
 add(46,3,34,1.5,height,true);add(16,1,6,6,wind,false);
 const even=(list,k)=>{let s=0;for(const v of list)s+=v*v;return k/Math.sqrt(s/list.length)};
 const a=even(slope,42),b=even(height,42),c=even(wind,46),byte=v=>Math.max(0,Math.min(255,Math.round(127.5+v)));
 for(let i=0;i<S*S;i++){data[i*4]=byte(slope[i*2]*a);data[i*4+1]=byte(slope[i*2+1]*a);data[i*4+2]=byte(height[i]*b);data[i*4+3]=byte(wind[i]*c)}
 const map=new T.DataTexture(data,S,S);
 map.wrapS=map.wrapT=T.RepeatWrapping;map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;map.generateMipmaps=true;map.anisotropy=pick(1,2,4,8);map.needsUpdate=true;
 return map;
}
let material;
function surface(){
 if(material)return material;
 uniforms.waves.value??=ripples();
 material=new T.MeshLambertMaterial();material.name='ūdens';
 material.onBeforeCompile=s=>{
  Object.assign(s.uniforms,uniforms);
  s.vertexShader='attribute vec4 flow;varying vec4 vFlow;varying vec3 spot;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vFlow=flow;spot=(modelMatrix*vec4(position,1.)).xyz;');
  s.fragmentShader=skyShader+`
   uniform sampler2D waves;uniform float time;uniform vec3 jet;varying vec4 vFlow;varying vec3 spot;
   ${showers?rings('time'):''}
   ${ultra?'uniform sampler2D mirror;uniform mat4 mirrorAt;uniform vec2 mirrored;':''}
  `+s.fragmentShader.replace('#include <map_fragment>',`
   float depth=vFlow.x,pond=vFlow.w,away=length(vViewPosition),speed=length(vFlow.yz);
   vec2 at=spot.xz;
   // Gusts: some of a pond lies like glass while the wind ruffles the rest.
   float gust=texture2D(waves,at*.0085+time*vec2(.0021,.0013)).a+(texture2D(waves,at.yx*.021-time*vec2(.0017,.003)).a-.5)*.6;
   float quiet=smoothstep(0.,.55,depth); // the bank keeps the wind off
   float rough=mix(.2,1.,smoothstep(.40,.66,gust))*mix(.35,1.,quiet);
   vec2 slope=vec2(0.);
   if(pond>.5){
    slope=(texture2D(waves,at*.31+time*vec2(-.062,-.043)).rg-.5)*.9+(texture2D(waves,at.yx*.117+time*vec2(.021,-.034)).gr-.5)*.8;
    slope=slope*rough*.105;
    // Rings where the drops of the fountain fall.
    vec2 r=at-jet.xy;float ring=length(r);
    if(ring<17.){float e=smoothstep(17.,3.,ring);slope+=r/max(ring,.1)*sin(ring*5.2-time*7.)*.05*e+(texture2D(waves,at*.9+time*vec2(.31,-.27)).rg-.5)*.34*smoothstep(jet.z+1.8,jet.z,ring);rough=max(rough,e);}
   }else{
    // Streams slide along slowly and wrinkle over what lies in them.
    vec2 way=vFlow.yz/max(.01,speed),run=vec2(dot(at,way),dot(at,vec2(-way.y,way.x)));
    vec2 w=(texture2D(waves,run*vec2(.23,.42)-vec2(time*.09,0.)).rg-.5)*.075+(texture2D(waves,run*vec2(.61,.9)-vec2(time*.21,.3)).rg-.5)*.05;
    slope=(way*w.x+vec2(-way.y,way.x)*w.y)*1.7;rough=.6;
   }
   ${showers?`if(nightState[${RAIN}].z>0.&&away<26.)slope+=wetRings(at)*.10*smoothstep(26.,9.,away)*nightState[${RAIN}].z;`:''}
   // Peat brown over dark mud, clear only in the shallows.
   vec4 silt=texture2D(waves,at*.043+.37);
   vec3 mud=mix(vec3(.150,.118,.070),vec3(.082,.070,.043),clamp(depth*1.6+silt.a-.5,0.,1.));
   mud*=.72+.56*texture2D(waves,at*.53).b;
   vec3 clear=exp(-max(0.,depth)*mix(6.5,1.,pond)*vec3(2.6,2.3,3.4));
   vec3 water=mix(vec3(.020,.0245,.0135),mud,clear);
   ${december?'float weed=0.; // it has sunk to the bottom for the winter':`// Duckweed gathers in still corners, in mats that thin out into single leaves.
   float mat_=pond*(smoothstep(.55,.80,texture2D(waves,at*.0137+.21).a+.42*(1.-smoothstep(.25,1.15,depth))+(silt.a-.5)*.5-.13));
   // Turned by odd angles, so that the tiles of the picture do not line up.
   float leaves=texture2D(waves,mat2(.83,.56,-.56,.83)*at*.27).b*.36+texture2D(waves,mat2(.39,-.92,.92,.39)*at*.71).b*.34+texture2D(waves,mat2(.97,-.26,.26,.97)*at*2.3).b*.30;
   leaves=.5+(leaves-.5)*1.5;
   float weed=smoothstep(.0,.16,mat_-1.06+leaves*1.02)*smoothstep(60.,18.,away)+mat_*.42*smoothstep(18.,60.,away);
   weed*=smoothstep(-.02,.05,depth)*(1.-smoothstep(6.,0.,length(at-jet.xy)-jet.z));
   // Single leaves of a few millimetres, seen from close by: pale ones on top, dark gaps between them.
   float dots=mix(.5,texture2D(waves,at*8.3).b*.6+texture2D(waves,at.yx*19.).b*.4,smoothstep(16.,3.,away));
   water=mix(water,mix(vec3(.040,.062,.018),vec3(.150,.192,.056),smoothstep(.22,.62,dots*.7+leaves*.42))*(.70+.55*silt.a),weed*mix(1.,smoothstep(.26,.42,dots+weed*.2),smoothstep(12.,3.,away)));`}
   slope*=1.-.85*weed;
   diffuseColor.rgb*=water;
  `).replace('#include <opaque_fragment>',`
   vec3 seen=normalize(spot-cameraPosition),face=normalize(vec3(-slope.x,1.,-slope.y));
   vec3 bounce=reflect(seen,face);bounce.y=max(bounce.y,.012);
   // What is left of the ripples when they are smaller than a pixel only lifts and blurs the picture.
   float blur=rough*(.02+.05*smoothstep(8.,70.,away));
   float sunlit=0.;
   #if NUM_DIR_LIGHTS > 0
   vec3 whole=directionalLights[0].color*max(0.,dot(geometryNormal,directionalLights[0].direction))*BRDF_Lambert(material.diffuseColor);
   sunlit=clamp(dot(reflectedLight.directDiffuse,vec3(1.))/max(1e-5,dot(whole,vec3(1.))),0.,1.)*(1.-nightState[0].x);
   #endif
   #include <opaque_fragment>
  `).replace('#include <fog_fragment>',`
   #include <fog_fragment>
   {
    bool screen=linearToOutputTexel(vec4(.25)).r>.3;
    float bend=max(.02,dot(-seen,face));
    float share=.02+.98*pow(1.-bend,5.);
    share=min(.93,mix(share,.5,rough*.32))*(1.-.86*weed)*smoothstep(-.02,.045,depth);
    vec3 up=normalize(bounce+vec3(0.,blur,0.)),image=outdoors(up);
    // The far bank without a mirror: trees with an uneven top, higher above narrow water.
    float turned=atan(bounce.z,bounce.x),top=mix(.36,.15,pond)*(.72+.75*texture2D(waves,vec2(turned*1.9,.31)).a*texture2D(waves,vec2(turned*.53,.77)).a*2.2);
    float shore=1.-smoothstep(top*(.72-blur),top*(1.12+blur*2.),bounce.y+(texture2D(waves,vec2(turned*7.,bounce.y*2.)).b-.5)*.07);
    vec3 trees=mix(vec3(.030,.042,.017),vec3(.055,.068,.026),texture2D(waves,vec2(turned*4.,bounce.y*4.)).b)*(.06+.94*nightState[0].w);
    image=mix(image,mix(trees,image,.10),shore);
    if(screen)image=townGrade(linearToOutputTexel(vec4(image,1.)).rgb,${weatherTones});
    ${ultra?`if(screen&&mirrored.y>0.&&pond>.5&&abs(spot.y-mirrored.x)<.03){
     // Follow the bent ray some way and look that spot up in the mirror. Ripples smear it upwards.
     vec4 sum=vec4(0.);float in_=1.;
     for(int i=0;i<4;i++){
      vec3 ray=normalize(bounce+vec3(0.,(float(i)-1.1)*blur*.62,0.));ray.y=max(ray.y,.004);
      vec4 q=mirrorAt*vec4(spot+ray*(14.+away*.35),1.);vec2 uv=q.xy/q.w,rim=abs(uv-.5);
      in_=min(in_,1.-smoothstep(.47,.5,max(rim.x,rim.y)));sum+=texture2D(mirror,clamp(uv,.002,.998));
     }
     sum*=.25;
     // The leaves of the trees leave no alpha behind (trees.js), so their colour has to tell that they hide the sky.
     sum.a=max(sum.a,min(1.,max(sum.r,max(sum.g,sum.b))*5.));
     vec3 above=townGrade(linearToOutputTexel(vec4(outdoors(up),1.)).rgb,${weatherTones});
     image=mix(image,above*(1.-sum.a)+sum.rgb,in_*mirrored.y);
    }`:''}
    #ifdef USE_FOG
     image=mix(image,fogColor,fogFactor*fogFactor);
    #endif
    vec3 under=gl_FragColor.rgb;
    if(screen){under=pow(under,vec3(2.2));image=pow(max(image,0.),vec3(2.2));}
    vec3 both=mix(under,image,share);
    #if NUM_DIR_LIGHTS > 0
     // Glitter: the sun on the few ripples that lean the right way.
     float glint=pow(max(0.,dot(normalize(bounce),nightState[${SUN}].xyz)),420.);
     both+=vec3(1.,.93,.78)*glint*sunlit*share*${december?'0.':`2.6*(1.-${gloom})`}*(1.-weed);
    #endif
    if(screen)both=pow(min(both,1.),vec3(1./2.2));
    gl_FragColor.rgb=both;
   }
  `);
 };
 return material;
}

// --- the mirror ----------------------------------------------------------
const WIDE=winter?896:1408,HIGH=winter?288:448,REACH=150,FAR=180;
let target=null,eye=null,shown=null,share=0,skipped=null,asked=[],spare=[],visible=false,warm=0;
const plane=new T.Plane(),clip=new T.Vector4(),q=new T.Vector4(),point=new T.Vector3(),size=new T.Vector2(),crop=new T.Matrix4(),turn=new T.Matrix4(),oldClear=new T.Color();
const corner=[0,0,0,0,0,0],before=[0,0,0],now=[0,0,0];
/** Where the pond is in the picture of the camera `eye`, as left, right, bottom and top from -1 to 1. False when it is nowhere. */
function bounds(pond,e,out){
 let l=1,r=-1,b=1,t=-1;const NEAR=.4,put=(x,y,w)=>{x/=w;y/=w;l=Math.min(l,x);r=Math.max(r,x);b=Math.min(b,y);t=Math.max(t,y)};
 const see=([x,z],o)=>{o[0]=e[0]*x+e[4]*pond.level+e[8]*z+e[12];o[1]=e[1]*x+e[5]*pond.level+e[9]*z+e[13];o[2]=e[3]*x+e[7]*pond.level+e[11]*z+e[15]};
 see(pond.p.at(-1),before);
 for(const p of pond.p){
  see(p,now);
  if(before[2]<NEAR!==now[2]<NEAR){const k=(NEAR-before[2])/(now[2]-before[2]);put(before[0]+(now[0]-before[0])*k,before[1]+(now[1]-before[1])*k,NEAR)}
  if(now[2]>=NEAR)put(now[0],now[1],now[2]);
  before[0]=now[0];before[1]=now[1];before[2]=now[2];
 }
 out[0]=Math.max(-1,l);out[1]=Math.min(1,r);out[2]=Math.max(-1,b);out[3]=Math.min(1,t);
 return out[1]-out[0]>.004&&out[3]-out[2]>.004;
}
/** Things a pond does not need: grass, glass, smoke, arrows and whatever else is not solid, and small things like flowers and stones. */
const loose=new WeakMap(),matrix=new T.Matrix4();
function idle(o){
 // The ground tiles themselves sample the winter mirror.
 if(winter&&o.userData.high!==undefined)return true;
 if(!loose.has(o)){
  if(o.isInstancedMesh){
   if(!o.count)return true;
   if(!o.geometry.boundingSphere)o.geometry.computeBoundingSphere();
   o.getMatrixAt(0,matrix);
   const wide=o.geometry.boundingSphere.radius*matrix.getMaxScaleOnAxis();
   if(!wide)return true; // not filled in yet
   if(wide<.7){loose.set(o,true);return true}
  }
  const m=[].concat(o.material||[])[0];
  loose.set(o,!!(o.isPoints||m&&(m.transparent||m===material||m.isShaderMaterial||o.geometry?.isInstancedBufferGeometry)));
 }
 return loose.get(o);
}
// Ice follows the surveyed ground. Approximate it by the plane just under or in front
// of the camera, and fade to the ordinary ice shader where the ground leaves that plane.
const sheet={p:null,level:0},forward=new T.Vector3();
function iceAhead(camera){
 const at=camera.position;
 camera.getWorldDirection(forward);
 for(const d of [0,10,26]){
  const x=at.x+d*forward.x,z=at.z+d*forward.z,p=pondAt(x,z);
  if(!p)continue;
  const level=H(x,z);
  if(at.y>level+.2){sheet.p=p;sheet.level=level;return sheet}
 }
 return null;
}
// Include a margin around the camera so the whole map only has to be searched again
// after travelling that far. Keep the original order for ponds at the same distance.
const nearbyPonds=[],margin=64;
let pondX=Infinity,pondZ=Infinity,pondCount=0;
function nearWater(at){
 if(pondCount!==ponds.length||Math.abs(at.x-pondX)>margin||Math.abs(at.z-pondZ)>margin){
  pondX=at.x;pondZ=at.z;pondCount=ponds.length;nearbyPonds.length=0;
  const r=REACH+margin;
  for(const pond of ponds){
   const [x,z,X,Z]=pond.box;
   if(X>=at.x-r&&x<=at.x+r&&Z>=at.z-r&&z<=at.z+r&&(X-x)*(Z-z)>250)nearbyPonds.push(pond);
  }
 }
 return nearbyPonds;
}
/**
 * Draws the town upside down for the pond before `camera`, if there is one and it was to be seen in the
 * frame before. Shadows are never drawn again for it. Call it just before the picture itself.
 */
function reflect(renderer,scene,camera,dt){
 if(!ultra||!hollow&&!winter)return;
 const at=camera.position,still=!(dt>0);
 let pond=winter?iceAhead(camera):null,best=winter?0:REACH;
 if(!winter)for(const o of nearWater(at)){
  const [x,z,X,Z]=o.box,d=Math.hypot(Math.max(x-at.x,0,at.x-X),Math.max(z-at.z,0,at.z-Z));
  if(d<best&&at.y>o.level+.2){best=d;pond=o}
 }
 // Another pond takes over when the mirror of the last one has faded out.
 if(!winter&&shown&&shown!==pond&&share>0&&!still)pond=shown;
 if(pond!==shown){shown=pond;share=0;visible=false}
 uniforms.mirrored.value.y=0;
 if(!pond||warm++<1)return;
 if(!winter){listen(renderer);main=camera}
 camera.updateMatrixWorld();camera.updateProjectionMatrix();
 if(!target){
  target=new T.WebGLRenderTarget(WIDE,HIGH,{colorSpace:T.SRGBColorSpace,samples:4});
  // As in post.js: every material keeps the very program it has on the screen.
  target.isXRRenderTarget=true;target.texture.internalFormat='RGBA8';
  uniforms.mirror.value=target.texture;eye=new T.PerspectiveCamera();eye.matrixAutoUpdate=false;
 }
 // The eye as far below the water as the camera is above it.
 const e=turn.identity().elements;e[5]=-1;e[13]=2*pond.level;
 eye.matrixWorld.multiplyMatrices(turn,camera.matrixWorld).multiply(crop.makeScale(1,-1,1)); // turned over again, so that faces keep their front
 eye.matrixWorldInverse.copy(eye.matrixWorld).invert();
 const near=.3,top=near*Math.tan(camera.fov*Math.PI/360)/camera.zoom,side=top*camera.aspect;
 eye.projectionMatrix.makePerspective(-side,side,top,-top,near,FAR);
 crop.multiplyMatrices(eye.projectionMatrix,eye.matrixWorldInverse);
 const hit=bounds(pond,crop.elements,corner),wanted=hit&&(winter||visible||still)&&(corner[1]-corner[0])*(corner[3]-corner[2])>.0025&&best<REACH-15;
 share=still?+wanted:Math.max(0,Math.min(1,share+(wanted?dt*4:-dt*4)));
 if(!hit||!share)return;
 // Only the part of the picture with the pond in it, a little wider for the ripples.
 const mx=.03+(corner[1]-corner[0])*.05,my=.05+(corner[3]-corner[2])*.12,l=corner[0]-mx,r=corner[1]+mx,b=corner[2]-my,t=corner[3]+my;
 crop.set(2/(r-l),0,0,-(r+l)/(r-l),0,2/(t-b),0,-(t+b)/(t-b),0,0,1,0,0,0,0,1);
 eye.projectionMatrix.premultiply(crop);
 uniforms.mirrorAt.value.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(eye.projectionMatrix).multiply(eye.matrixWorldInverse);
 // Nothing below the water comes into the mirror: the near side of the view lies on it (E. Lengyel).
 plane.set(point.set(0,1,0),-pond.level-.02).applyMatrix4(eye.matrixWorldInverse);
 const p=eye.projectionMatrix.elements;clip.set(plane.normal.x,plane.normal.y,plane.normal.z,plane.constant);
 q.set((Math.sign(clip.x)+p[8])/p[0],(Math.sign(clip.y)+p[9])/p[5],-1,(1+p[10])/p[14]);
 clip.multiplyScalar(2/clip.dot(q));p[2]=clip.x;p[6]=clip.y;p[10]=clip.z+1;p[14]=clip.w;
 eye.projectionMatrixInverse.copy(eye.projectionMatrix).invert();
 skipped??=[];skipped.length=0;
 for(const o of scene.children)if(o.visible&&idle(o)){o.visible=false;skipped.push(o)}
 const {background}=scene,{autoUpdate}=renderer.shadowMap,alpha=renderer.getClearAlpha(),old=renderer.getRenderTarget(),{autoReset}=renderer.info;
 renderer.getClearColor(oldClear);
 try{
  scene.background=null;renderer.shadowMap.autoUpdate=false;renderer.setClearColor(0,0);
  eye.matrixWorldAutoUpdate=false;if(!winter)material.visible=false; // it may not read the picture it is drawn into
  renderer.setRenderTarget(target);renderer.render(scene,eye);
  uniforms.mirrored.value.set(pond.level,share);
 }finally{
  if(!winter)material.visible=true;
  renderer.setRenderTarget(old);scene.background=background;renderer.shadowMap.autoUpdate=autoUpdate;renderer.setClearColor(oldClear,alpha);renderer.info.autoReset=autoReset;
  for(const o of skipped)o.visible=true;
 }
}
let gl=null;
/** Asks the card whether any drop of the pond is to be seen, and reads the answer some frames later. */
function listen(renderer){
 gl=renderer.getContext();
 if(asked.length&&asked.every(a=>gl.getQueryParameter(a,gl.QUERY_RESULT_AVAILABLE))){
  visible=asked.some(a=>gl.getQueryParameter(a,gl.QUERY_RESULT));
  spare.push(...asked);asked=[];
 }else if(!asked.length)visible=visible&&share>0;
 open=!asked.length;
}
let open=false,running=null,main=null;
function ask(renderer,scene,camera){
 if(camera!==main||!open||!gl||!shown||this.userData.level!==shown.level||asked.length>=6)return;
 running=spare.pop()||gl.createQuery();gl.beginQuery(gl.ANY_SAMPLES_PASSED,running);
}
function asked_(){if(running){gl.endQuery(gl.ANY_SAMPLES_PASSED);asked.push(running);running=null}}

// --- for ground.js and world.js ------------------------------------------
const dug=new Map(),PARTS=ultra?8:5,TILES=110;
const triangles=[];
/** Starts on the tile with its corner at [x,z]. The ground is sampled just as in ground.js. */
function* dig(x,z,size){
 if(!wetTile(x,z))return null;
 const n=41,step=size/40,pos=new Float32Array(n*n*3),normal=new Float32Array(n*n*3),h=new Float32Array(43*43);
 for(let j=0;j<43;j++){for(let i=0;i<43;i++)h[j*43+i]=H(x+(i-1)*step,z+(j-1)*step);if(j%6===5)yield}
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const k=(j+1)*43+i+1,o=(j*n+i)*3,a=h[k-1]-h[k+1],b=2*step,c=h[k-43]-h[k+43],l=Math.sqrt(a*a+b*b+c*c);
  pos[o]=i*step-size/2;pos[o+1]=h[k];pos[o+2]=j*step-size/2;normal[o]=a/l;normal[o+1]=b/l;normal[o+2]=c/l;
 }
 if(!triangles.length)for(let j=0;j<n-1;j++)for(let i=0;i<n-1;i++){const q=j*n+i;triangles.push(q,q+n,q+1,q+n,q+n+1,q+1)}
 yield;
 return yield* hollowTile(pos,normal,triangles,x,z,PARTS);
}
function work(x,z,size){
 const id=Math.round(x/size)*4096+Math.round(z/size);
 if(!dug.has(id)){
  if(dug.size>=TILES)dug.delete(dug.keys().next().value);
  dug.set(id,{run:dig(x,z,size),done:false,tile:null});
 }
 // The last one asked for goes to the end, so that the oldest is thrown away first.
 const w=dug.get(id);dug.delete(id);dug.set(id,w);return w;
}
function digOn(w){const {done,value}=w.run.next();if(done){w.done=true;w.tile=value;w.run=null}}
let resting=null;
/** Works a little on the tiles around [x,z], the nearest first, before ground.js asks for them. */
export function digAhead(x,z,size,ms=1.4){
 if(!hollow)return;
 const a=Math.floor(x/size),b=Math.floor(z/size),here=a*4096+b;if(resting===here)return;
 const end=performance.now()+ms;
 for(let r=0;r<=4;r++)for(let i=-r;i<=r;i++)for(let j=-r;j<=r;j+=Math.abs(i)===r?1:2*r||1){
  const w=work((a+i)*size,(b+j)*size,size);
  while(!w.done){digOn(w);if(performance.now()>end)return}
 }
 resting=here;
}
/** The ground of the tile with its corner at [x,z], hollowed out, and the water in it: {geo,water}. Null where all of it is dry.
 *  A part at a time: he may drive faster than digAhead() digs. */
export function* withWater(x,z,size){
 if(!hollow)return null;
 const w=work(x,z,size);
 while(!w.done){digOn(w);yield}
 const o=w.tile;if(!o)return null;
 const land=new T.BufferGeometry(),n=o.position.length/3;
 if(!o.uv){
  o.uv=new Float32Array(n*2);for(let i=0;i<n;i++){o.uv[i*2]=(o.position[i*3]+size/2)/size;o.uv[i*2+1]=1-(o.position[i*3+2]+size/2)/size}
  o.up=new Float32Array(o.water.length);for(let i=1;i<o.up.length;i+=3)o.up[i]=1;
  // Points above the ground without water in reach must not stretch the bounds.
  for(let i=1;i<o.water.length;i+=3)if(o.water[i]<-1e3)o.water[i]=o.position[1];
 }
 for(const [name,list,k] of [['position',o.position,3],['normal',o.normal,3],['uv',o.uv,2],['bank',o.bank,1]])land.setAttribute(name,new T.BufferAttribute(list,k));
 land.setIndex(new T.BufferAttribute(o.index,1));
 if(!o.wet.length)return {geo:land};
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.BufferAttribute(o.water,3));g.setAttribute('normal',new T.BufferAttribute(o.up,3));g.setAttribute('flow',new T.BufferAttribute(o.flow,4));g.setIndex(new T.BufferAttribute(o.wet,1));
 const water=new T.Mesh(g,surface());water.receiveShadow=true;water.name='ūdens';
 let level=-1e4;for(let i=0;i<o.flow.length;i+=4)if(o.flow[i+3]){level=o.water[i/4*3+1];break}
 water.userData.level=level;
 if(ultra){water.onBeforeRender=ask;water.onAfterRender=asked_}
 return {geo:land,water};
}
export const water={
 /** He who begins far from any pond would otherwise wait for the shader where he first comes near one. */
 sample:()=>sample(surface(),'ūdens'),
 /** Once a frame, before the camera is set. */
 tick(){if(!calm)uniforms.time.value=performance.now()/1000%5000},
 reflect
};

// --- winter ----------------------------------------------------------------
// The ponds are frozen and cars drive on them, so ground.js paints the ice on the ground itself.
export function iceMaps(){
 uniforms.waves.value??=ripples();
 const {waves,mirror,mirrorAt,mirrored}=uniforms;
 return ultra?{waves,iceView:mirror,mirrorAt,mirrored}:{waves};
}
/** `pondIce` returns the colour of the ice, and how bare it is of snow. */
export const iceDeclare=`uniform sampler2D waves;
 ${ultra?'uniform sampler2D iceView;uniform mat4 mirrorAt;uniform vec2 mirrored;':''}
 vec2 iceDice(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
 /** Distance to the nearest edge between irregular plates, and to the middle of the nearest one. */
 vec2 icePlates(vec2 p){
  vec2 n=floor(p),f=p-n,near_=vec2(0.),cell=vec2(0.);float d=8.;
  for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 g=vec2(float(i),float(j)),r=g+iceDice(n+g)-f;float e=dot(r,r);if(e<d){d=e;near_=r;cell=g;}}
  float edge=8.;
  for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 g=cell+vec2(float(i),float(j)),r=g+iceDice(n+g)-f,to=r-near_;if(dot(to,to)>1e-5)edge=min(edge,dot(.5*(near_+r),normalize(to)));}
  return vec2(edge,sqrt(d));
 }
 vec4 pondIce(vec2 at,vec3 fresh,float crust,float shore,float cleared){
  float foot=max(length(dFdx(at)),length(dFdy(at)));
  vec2 wind=vec2(at.x*.91+at.y*.41,at.y*.91-at.x*.41),bend=vec2(texture2D(waves,at*.047).a,texture2D(waves,at.yx*.053+.4).a)-.5;
  // Snow lies in long tongues behind the wind, with bare ice between them.
  float tongue=(texture2D(waves,wind*vec2(.0063,.0187)).a-.5)+(texture2D(waves,wind*vec2(.0151,.047)+.3).b-.5)*.55+(texture2D(waves,wind*vec2(.061,.23)).b-.5)*.22+crust*2.2;
  float snow=max(smoothstep(-.07,.17,tongue),1.-smoothstep(.50,.92,shore-tongue*.5+(texture2D(waves,at*.19).b-.5)*.35));
  snow*=1.-cleared*.94;
  float milk=clamp(.42+(texture2D(waves,at*.019+.6).a-.5)*1.5+(texture2D(waves,at*.13).b-.5)*.55+crust*2.5,0.,1.);
  vec3 ice=mix(vec3(.135,.205,.235),vec3(.395,.505,.570),milk*milk);
  // Cracks: a few long ones through the whole sheet, finer ones between them, each with a pale face inside.
  vec2 wide_=icePlates(at*.115+bend*.75),fine_=icePlates(at*.52+bend*1.3+7.);
  float thin=1.-smoothstep(.006,.014+foot,wide_.x/.115),face=1.-smoothstep(.0,.11+foot,wide_.x/.115);
  float hair=(1.-smoothstep(.003,.010+foot,fine_.x/.52))*smoothstep(.55,.35,milk)*.6/(1.+foot*40.);
  ice=mix(ice,vec3(.74,.80,.83),clamp(thin*.85/(1.+foot*9.)+face*.20+hair,0.,1.));
  // Bubbles of marsh gas, frozen in on their way up.
  vec2 gas=icePlates(at*2.3);float ball=iceDice(floor(at*.9)).x;
  ice=mix(ice,vec3(.80,.85,.87),(1.-smoothstep(.10*ball,.16*ball+foot*2.3,gas.y))*step(.62,ball)*(1.-milk)*.75*smoothstep(.12,.03,foot));
  // Skates have been here.
  for(int i=0;i<3;i++){
   float a=.5+float(i)*1.13;vec2 r=mat2(cos(a),sin(a),-sin(a),cos(a))*at;r.y+=1.7*sin(r.x*.055+float(i)*2.);
   float row=floor(r.y/.85),chance=iceDice(vec2(row,float(i)*19.)).x,line=abs(r.y/.85-row-.15-.7*iceDice(vec2(row,3.)).y)*.85;
   ice+=vec3(.20,.21,.21)*(1.-smoothstep(.004,.010+foot,line))*step(.45,chance)*smoothstep(.1,.5,sin(r.x*(.05+.06*chance)+chance*40.))/(1.+foot*50.);
  }
  // A dusting of rime dulls it, and the wind packs the edges of the tongues.
  ice=mix(ice,fresh,.10+.16*smoothstep(-.02,.03,crust));
  vec3 colour=mix(ice,fresh*(.965+.05*smoothstep(.3,1.,snow)),snow);
  return vec4(colour,1.-snow);
 }
`;
/** The low sun and the pale sky on bare ice. `icy` is 0 to 1. */
export const iceShine=`
 if(icy>.004){
  float lean=1.-clamp(dot(geometryNormal,geometryViewDir),0.,1.),mirror=.03+.97*pow(lean,5.);
  #ifdef USE_FOG
   reflectedLight.indirectDiffuse=mix(reflectedLight.indirectDiffuse,fogColor*vec3(.74,.88,1.04)*mix(.35,1.,cover)*.86,icy*min(.82,mirror*.9));
   reflectedLight.directDiffuse*=1.-icy*min(.8,mirror);
  #endif
  ${ultra?`if(mirrored.y>0.){
   vec3 place=cameraPosition-vViewPosition*mat3(viewMatrix);
   vec4 q=mirrorAt*vec4(place.x,mirrored.x,place.z,1.);
   vec2 uv=q.xy/max(.001,q.w),edge=abs(uv-.5);
   float weight=mirrored.y*(1.-smoothstep(.42,.50,max(edge.x,edge.y)))*(1.-smoothstep(.08,.55,abs(place.y-mirrored.x)));
   if(weight>0.){
    vec4 reflected=texture2D(iceView,uv);
    // The target holds display colours. Where the sky was cleared, keep the sky already in the ice.
    float opacity=max(reflected.a,min(1.,5.*max(reflected.r,max(reflected.g,reflected.b))));
    float amount=weight*icy*opacity*(.12+.78*mirror);
    reflectedLight.indirectDiffuse=mix(reflectedLight.indirectDiffuse,pow(reflected.rgb,vec3(2.2)),amount);
    reflectedLight.directDiffuse*=1.-amount;
   }
  }`:''}
  #if NUM_DIR_LIGHTS > 0
   vec3 low=directionalLights[0].direction,half_=normalize(low+geometryViewDir),all=directionalLights[0].color*max(0.,dot(geometryNormal,low))*BRDF_Lambert(material.diffuseColor);
   float open_=clamp(dot(reflectedLight.directDiffuse,vec3(1.))/max(1e-4,dot(all,vec3(1.))),0.,1.);
   reflectedLight.directDiffuse+=directionalLights[0].color*open_*icy*(.02+.98*pow(1.-max(0.,dot(geometryViewDir,half_)),5.))
    *(5.*pow(max(0.,dot(geometryNormal,half_)),220.)+.35*pow(max(0.,dot(geometryNormal,half_)),26.));
  #endif
 }
`;
