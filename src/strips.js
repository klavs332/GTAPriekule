// What goes to the graphics card in the middle of a drive goes in parts: a megabyte and more in one frame is a hitch on a phone.
import {pick} from './device.js';
/** About so many bytes a frame may send besides the ground, which has a share of its own, see ground-painter.js. */
export const PART=pick(1<<18,1<<18,1<<19);

/**
 * Sends the picture of `texture` strip by strip, at each step one of at most `part` bytes, and tells how many. Until the last step it must
 * not be seen. Only a canvas of its own is cut up: a photograph copied over a canvas could lose a shade where it is see-through.
 */
export function picturesIn(renderer,make=()=>document.createElement('canvas')){
 let strip=null,pen;
 return function*(texture,part=PART){
  const {image,source,onUpdate}=texture,{width=0,height=0}=image||{},size=width*height*4;
  const there=renderer.properties.get(texture).__version===texture.version;
  if(there||!texture.version||size<=part||!image.getContext||texture.isCompressedTexture||texture.mipmaps.length){renderer.initTexture(texture);yield there?0:size;return}
  // First only the room for it. A phone gives the canvas back as soon as it is told that the picture has gone, see memory.js.
  source.dataReady=false;texture.onUpdate=null;
  try{renderer.initTexture(texture)}finally{source.dataReady=true;texture.onUpdate=onUpdate}
  const gl=renderer.getContext(),{state}=renderer,own=renderer.properties.get(texture).__webglTexture,rows=Math.max(1,Math.floor(part/4/width));
  const bind=()=>{state.activeTexture(gl.TEXTURE0);state.bindTexture(gl.TEXTURE_2D,own)};
  if(!strip){strip=make();pen=strip.getContext('2d')}
  for(let y=0;y<height;y+=rows){
   const n=Math.min(rows,height-y);
   if(strip.width!==width||strip.height!==n){strip.width=width;strip.height=n}
   pen.globalCompositeOperation='copy';pen.drawImage(image,0,-y);
   bind();gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,texture.flipY);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,texture.premultiplyAlpha);
   gl.pixelStorei(gl.UNPACK_ALIGNMENT,4);gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE);
   gl.texSubImage2D(gl.TEXTURE_2D,0,0,texture.flipY?height-y-n:y,gl.RGBA,gl.UNSIGNED_BYTE,strip);
   if(y+n<height)yield width*n*4;
  }
  if(texture.generateMipmaps)gl.generateMipmap(gl.TEXTURE_2D);
  strip.width=strip.height=0;onUpdate?.(texture);yield width*(height%rows||rows)*4;
 };
}
