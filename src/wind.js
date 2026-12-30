import {calm,light} from './device.js';
import {changeable} from './season.js';

// One light breeze from the west-southwest for everything that grows. Each plant bends in its own way in its
// own shader, but all of them ask the same field how hard it blows, so a gust can be seen to arrive over the
// grass and then in the crowns. Shadows keep the shape at rest.

/** Seconds, the same for every plant. It stands still for visitors who asked their system for less motion. */
export const windTime={value:0};
/** How much stronger than the breeze it blows, set by climate.js. Where the weather never changes the shaders do not ask. */
export const windForce={value:0};
export const windUniforms={time:windTime,...changeable&&{windForce}};
let before=0;
export const blow=()=>{
 if(calm)return;
 const now=performance.now()/1000;
 if(!changeable){windTime.value=now%6283;return}
 // A stronger wind also moves faster. The clock only ever runs on, or everything would jump.
 windTime.value=(windTime.value+(now-before)*(1+.8*windForce.value))%6283;before=now;
};
/** gusts(place in metres, time) is 0 in a lull and 1 in a gust. The crests are some 50 m apart and run downwind at 6 m/s. */
export function breeze(x,z,time=windTime.value){
 const a=.8*x+.6*z,b=-.6*x+.8*z;
 const wave=Math.sin(a*.13-time*.8+1.6*Math.sin(b*.045+time*.11));
 const s=light?wave:.62*wave+.38*Math.sin(a*.047+b*.031-time*.31);
 const t=Math.max(0,Math.min(1,(s+.7)/1.65));
 return t*t*(3-2*t)*(1+windForce.value);
}
export const gusts=`${changeable?'\n uniform float windForce;':''}
 float gusts(vec2 p,float time){
  float a=dot(p,vec2(.80,.60)),b=dot(p,vec2(-.60,.80));
  float s=sin(a*.13-time*.8+1.6*sin(b*.045+time*.11));
  ${light?'':'s=.62*s+.38*sin(a*.047+b*.031-time*.31);'}
  return smoothstep(-.7,.95,s)${changeable?'*(1.+windForce)':''};
 }
`;
/** The merged front gardens: the tips of the tufts on the shoulder move. Their hedges bend in hedge.js. */
export function swayingYards(material){
 material.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,windUniforms);
  shader.vertexShader='uniform float time;\n'+gusts+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   if(abs(uv.y-.285)<.003&&abs(uv.x-.75)<.003){ // the place of these tips in the picture of verges.js
    float g=gusts(position.xz,time),t=time*2.4+dot(position.xz,vec2(1.7,2.3));
    transformed.xz+=.045*(vec2(.80,.60)*(.35*g+(.2+.5*g)*sin(t))+vec2(-.60,.80)*(.12+.3*g)*sin(t*1.7));
   }`);
 };
}
