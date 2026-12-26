// Hands a painted canvas to the graphics card a strip at a time, so that no single frame waits for megabytes.
import * as T from 'three';

/**
 * How many strips. `cost(part)` is told the milliseconds of a strip that was `part` of the whole. Some browsers copy on the
 * graphics card: there one strip is as good as many. Others fetch the whole canvas for every strip, and there strips only cost more.
 */
export function strips(goal=2,least=1/16){
 const best=new Map();let part=1/4,whole=false;
 return {
  get part(){return part},
  cost(done,ms){
   best.set(done,Math.min(best.get(done)??Infinity,ms));
   if(done!==part||whole)return;                 // the last strip of a picture may be smaller
   const now=best.get(done),twice=best.get(done*2);
   if(now>goal){
    if(twice<now/.75){whole=true;part=1}         // half as much takes as long
    else if(done>least)part=done/2;
   }else if(done<1&&(twice??now*2)<goal*1.2)part=done*2;
  }
 };
}
/** `send(texture)` of a canvas painted upside down gives {tex,work}: `tex` may be shown once the generator `work` has come to its end. */
export function sender(renderer){
 const gl=renderer.getContext(),sizes=new Map();
 return from=>{
  const canvas=from.image,size=canvas.width,made=gl.createTexture(),tex=new T.ExternalTexture(made);
  tex.anisotropy=from.anisotropy;
  tex.addEventListener('dispose',()=>gl.deleteTexture(made));
  if(!sizes.has(size))sizes.set(size,strips());
  const bind=()=>{renderer.state.activeTexture(gl.TEXTURE0);renderer.state.bindTexture(gl.TEXTURE_2D,made)};
  function*work(){
   const known=sizes.get(size);
   bind();gl.texStorage2D(gl.TEXTURE_2D,Math.floor(Math.log2(size))+1,gl.RGBA8,size,size);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
   const sharp=renderer.extensions.get('EXT_texture_filter_anisotropic');
   if(sharp)gl.texParameterf(gl.TEXTURE_2D,sharp.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(tex.anisotropy,renderer.capabilities.getMaxAnisotropy()));
   for(let y=0;y<size;){
    const {part}=known,rows=Math.min(size-y,Math.ceil(size*part)),start=performance.now();
    bind();
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE);gl.pixelStorei(gl.UNPACK_ALIGNMENT,4);
    gl.pixelStorei(gl.UNPACK_SKIP_ROWS,y);
    gl.texSubImage2D(gl.TEXTURE_2D,0,0,y,size,rows,gl.RGBA,gl.UNSIGNED_BYTE,canvas);
    gl.pixelStorei(gl.UNPACK_SKIP_ROWS,0);
    known.cost(rows===Math.ceil(size*part)?part:rows/size,performance.now()-start);
    y+=rows;yield;
   }
   bind();gl.generateMipmap(gl.TEXTURE_2D);yield;
  }
  return {tex,work:work()};
 };
}
