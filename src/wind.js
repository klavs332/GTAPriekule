import {clock} from './clock.js';
import {festive} from './season.js';
import {light} from './device.js';

// A light summer breeze from the west, all of it in the vertex shaders. Trees,
// shrubs and grass read one gust field in world metres, so a gust can be seen to
// arrive. Bare winter twigs barely move. Shadows keep the shape at rest.
export const still=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
export const breeze=festive?.3:1;
export const windShader=`
uniform float windTime;
const vec2 downwind=vec2(.86,.51),crosswind=vec2(-.51,.86);
// 0 in a lull, 1 in a gust. The crests are some 50 m apart and travel at 6 m/s.
float gust(vec2 p){
 float a=dot(p,downwind),b=dot(p,crosswind);
 float s=sin(a*.13-windTime*.8+1.6*sin(b*.045${light?'':'+windTime*.11'}));
 ${light?'':'s=.62*s+.38*sin(a*.047+b*.031-windTime*.31);'}
 return smoothstep(-.7,.95,s);
}
`;
/** Adds the field above and `code`, which sets vec3 windShift in world metres. */
export function sway(shader,code){
 if(still)return;
 shader.uniforms.windTime=clock;
 // Moved after the projection: the world position, which looks up the shadows,
 // stays at rest and matches the shadow map that is drawn only now and then.
 shader.vertexShader=windShader+shader.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
 {
  vec3 windShift=vec3(0.);
  ${code}
  mvPosition.xyz+=mat3(viewMatrix)*windShift;
  gl_Position=projectionMatrix*mvPosition;
 }`);
}
