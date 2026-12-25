import * as T from 'three';
import {H} from './height.js';
import {winter} from './season.js';
import {light} from './device.js';
import {still,breeze,windShader} from './wind.js';
import {clock} from './clock.js';

/**
 * Blades of grass on the lawns around the camera. The field is a square grid
 * that wraps around, so driving on only fills the row that comes into reach.
 */
export function grass(scene,lawn,uniforms){
 if(winter||light)return {update(){},show(){}};
 const N=104,STEP=.25,HALF=N*STEP/2,at=new Float32Array(N*N*4),cells=new Int32Array(N*N*2).fill(1<<30);
 const geo=new T.InstancedBufferGeometry(),pos=[],index=[];
 // Four leaning blades to a tuft, narrow at the top.
 for(let k=0;k<4;k++){
  const a=k*1.7+.4,c=Math.cos(a),s=Math.sin(a),x=c*.055,z=s*.055;
  pos.push(x-s*.017,0,z+c*.017, x+s*.017,0,z-c*.017, x*2.3,1-.17*k,z*2.3);
  index.push(k*3,k*3+1,k*3+2);
 }
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 geo.setAttribute('normal',new T.Float32BufferAttribute(pos.map((_,i)=>i%3===1?1:0),3));
 geo.setIndex(index);
 const spots=new T.InstancedBufferAttribute(at,4).setUsage(T.DynamicDrawUsage);
 geo.setAttribute('spot',spots);geo.instanceCount=N*N;
 const middle={value:new T.Vector2()};
 const material=new T.MeshLambertMaterial({side:T.DoubleSide});material.defines={NO_SNOW:1};
 material.onBeforeCompile=shader=>{
  shader.uniforms.photo=uniforms.photo;shader.uniforms.middle=middle;shader.uniforms.windTime=clock;
  shader.vertexShader=windShader+'attribute vec4 spot;uniform sampler2D photo;uniform vec2 middle;varying vec3 blade;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
   // The same aerial tint as the lawn below, so the blades grow out of it.
   vec3 aerial=texture2D(photo,vec2((spot.x+1500.)/4000.,(1350.-spot.z)/3850.)).rgb;
   float bare=(1.-smoothstep(.01,.075,aerial.g-aerial.b))*smoothstep(.365,.63,dot(aerial,vec3(.3,.5,.2)));
   float reach=1.-smoothstep(${(HALF*.62).toFixed(1)},${(HALF*.97).toFixed(1)},distance(spot.xz,middle));
   float tall=(.07+.10*fract(spot.w*7.31))*reach*(1.-bare)*step(0.,spot.w),turn=spot.w*6.283;
   vec3 transformed=vec3(position.x*cos(turn)-position.z*sin(turn),position.y*tall,position.x*sin(turn)+position.z*cos(turn));
   transformed.xz*=.8+.9*fract(spot.w*3.7);transformed*=step(.02,tall);
   ${still?'':`// Only the tips move: they lean before a gust, with short ripples running through it.
   float g=gust(spot.xz),ripple=sin(dot(spot.xz,downwind)*1.15+sin(dot(spot.xz,crosswind)*.8)-windTime*4.2);
   float lean=position.y*(.10+.70*g+(.10+.34*g)*ripple+.07*sin(windTime*7.+spot.w*40.))*${breeze.toFixed(2)};
   transformed.xz+=downwind*lean*tall;transformed.y*=1.-.32*lean*lean;`}
   transformed+=spot.xyz;
   vec3 local=clamp((aerial-vec3(.18,.20,.25))*1.28+vec3(.24,.34,.12),.10,.83);
   blade=pow(mix(vec3(.30,.37,.17),local,.45)*(.86+.28*position.y+.20*fract(spot.w*13.7)),vec3(2.2));
   ${still?'':`blade*=1.+position.y*(.75*(g-.45)+.38*g*ripple)*${breeze.toFixed(2)};`} // bent blades flash their bright side`);
  shader.fragmentShader='varying vec3 blade;\n'+shader.fragmentShader.replace('#include <map_fragment>','diffuseColor.rgb=blade;')
   .replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nnormal=normalize(vNormal);');
 };
 const mesh=new T.Mesh(geo,material);mesh.frustumCulled=false;mesh.receiveShadow=true;scene.add(mesh);
 let ci=1e9,cj=1e9,retry=0;
 return {
  show(value){mesh.visible=value},
  update(x,z){
   if(!mesh.visible)return;
   middle.value.set(x,z);
   const i0=Math.floor(x/STEP),j0=Math.floor(z/STEP);
   if(i0===ci&&j0===cj&&!retry)return;
   ci=i0;cj=j0;
   let changed=false,waiting=false;
   for(let j=j0-N/2;j<j0+N/2;j++)for(let i=i0-N/2;i<i0+N/2;i++){
    const slot=((j%N+N)%N)*N+(i%N+N)%N;
    if(cells[slot*2]===i&&cells[slot*2+1]===j)continue;
    let r=Math.imul(i,374761393)+Math.imul(j,668265263);r=Math.imul(r^r>>>13,1274126177);r=((r^r>>>16)>>>0)/4294967296;
    const u=(i+.15+.7*r)*STEP,v=(j+.15+.7*(r*17.3%1))*STEP,green=lawn(u,v);
    changed=true;
    if(green===null){waiting=true;at[slot*4+3]=-1;cells[slot*2]=1<<30;continue} // tile not painted yet
    cells[slot*2]=i;cells[slot*2+1]=j;
    at[slot*4]=u;at[slot*4+2]=v;at[slot*4+3]=green?r:-1;
    if(green)at[slot*4+1]=H(u,v)-.012;
   }
   retry=waiting;
   if(changed)spots.needsUpdate=true;
  }
 };
}
