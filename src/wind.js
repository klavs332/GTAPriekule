import {calm,light} from './device.js';

// One light breeze from the west-southwest for everything that grows. Each plant bends in its own way in its
// own shader, but all of them ask the same field how hard it blows, so a gust can be seen to arrive over the
// grass and then in the crowns. Shadows keep the shape at rest.

/** Seconds, the same for every plant. It stands still for visitors who asked their system for less motion. */
export const windTime={value:0};
export const blow=()=>{if(!calm)windTime.value=performance.now()/1000%6283};
/** gusts(place in metres, time) is 0 in a lull and 1 in a gust. The crests are some 50 m apart and run downwind at 6 m/s. */
export const gusts=`
 float gusts(vec2 p,float time){
  float a=dot(p,vec2(.80,.60)),b=dot(p,vec2(-.60,.80));
  float s=sin(a*.13-time*.8+1.6*sin(b*.045+time*.11));
  ${light?'':'s=.62*s+.38*sin(a*.047+b*.031-time*.31);'}
  return smoothstep(-.7,.95,s);
 }
`;
/** The merged front gardens: only the upper edge of a shrub or of flowering stems moves, and the tips of tufts on the shoulder. */
export function swayingYards(material){
 material.onBeforeCompile=shader=>{
  shader.uniforms.time=windTime;
  shader.vertexShader='uniform float time;\n'+gusts+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   bool tuft=abs(uv.y-.285)<.003&&abs(uv.x-.75)<.003;
   if(tuft||abs(uv.y-.478)<.003){ // the places of these edges in the picture of verges.js
    float g=gusts(position.xz,time),t=time*2.4+dot(position.xz,vec2(1.7,2.3));
    transformed.xz+=(tuft?.045:.06)*(vec2(.80,.60)*(.35*g+(.2+.5*g)*sin(t))+vec2(-.60,.80)*(.12+.3*g)*sin(t*1.7));
   }`);
 };
}
