// A look at a picture of which the place jumps, as from one tile of an atlas to the next: the level of its mipmaps has to be told.
// textureGrad does that from the slopes `x` and `y`. A processor that draws without a graphics card takes far longer for it than for
// textureLod with the level worked out here, which is the very same one as long as the picture has no anisotropy.
import {poor} from './device.js';
/** GLSL: the level for the slopes `x` and `y` of a place on `map`, 0..1. */
export const levelOf=(map,x,y)=>{
 const points=v=>`(${v})*vec2(textureSize(${map},0))`,long=v=>`dot(${points(v)},${points(v)})`;
 return `.5*log2(max(1e-12,max(${long(x)},${long(y)})))`;
};
/** GLSL: the colour of `map` at `at`. */
export const lookAt=(map,at,x,y,plain=poor)=>plain?`textureLod(${map},${at},${levelOf(map,x,y)})`:`textureGrad(${map},${at},${x},${y})`;
