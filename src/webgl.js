/** Keep the first working WebGL 2 context. Three would discard the result of its second try and throw. */
export function gameContext(canvas,{antialias,xbox,depth=true}){
 const own=depth?{antialias}:{antialias,depth},options={alpha:false,...own,powerPreference:'high-performance'};
 // Keep antialiasing off on a phone even if Safari refuses the power preference.
 for(const settings of xbox?[options,undefined]:[options,own,undefined]){
  try{
   const gl=canvas.getContext('webgl2',settings);
   if(gl)return gl;
  }catch{} // Some browsers throw instead of returning null.
 }
 if(xbox)return null; // try WebGL 1 or draw into ImageData
 throw Error('WebGL context unavailable');
}
/**
 * The canvas of an iPhone without a depth buffer: the game draws into a picture of its own that has one, and `show` copies that to the canvas.
 * Safari tells when to sweep its memory by how much has been taken, and it counts the whole canvas as taken anew in every frame it shows
 * (updateMemoryCost() in WebGLRenderingContextBase of WebKit): 8 bytes a point with depth and 4 without. So the canvas alone made it sweep twice a second,
 * and each time the game stood still for 20 to 30 ms. Nobody else has to know: whoever asks for the canvas gets that picture.
 */
export function ownDepth(gl){
 const {canvas}=gl,bind=gl.bindFramebuffer.bind(gl),outputs=gl.drawBuffers.bind(gl);let own=null,colour,depth,width=0,height=0;
 function fit(){
  if(own&&width===canvas.width&&height===canvas.height)return;
  width=canvas.width;height=canvas.height;
  if(!own){own=gl.createFramebuffer();colour=gl.createRenderbuffer();depth=gl.createRenderbuffer()}
  for(const [buffer,format] of [[colour,gl.RGBA8],[depth,gl.DEPTH_COMPONENT24]]){gl.bindRenderbuffer(gl.RENDERBUFFER,buffer);gl.renderbufferStorage(gl.RENDERBUFFER,format,width,height)}
  gl.bindRenderbuffer(gl.RENDERBUFFER,null);bind(gl.FRAMEBUFFER,own);
  gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.RENDERBUFFER,colour);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,depth);
 }
 gl.bindFramebuffer=(target,buffer)=>bind(target,buffer||own);
 gl.drawBuffers=list=>outputs(list[0]===gl.BACK?[gl.COLOR_ATTACHMENT0]:list);
 canvas.addEventListener('webglcontextrestored',()=>{own=null;fit()});
 fit();
 return {
  /** Before a picture for the canvas: its size may have changed. */
  fit,
  /** The picture is ready. Its depth is of no more use, so the card need not keep it. */
  show(){
   bind(gl.FRAMEBUFFER,own);gl.invalidateFramebuffer(gl.FRAMEBUFFER,[gl.DEPTH_ATTACHMENT]);
   bind(gl.DRAW_FRAMEBUFFER,null);gl.blitFramebuffer(0,0,width,height,0,0,width,height,gl.COLOR_BUFFER_BIT,gl.NEAREST);bind(gl.DRAW_FRAMEBUFFER,own);
  }
 };
}
/** Whether the browser gives a 3D view just now. After the graphics driver has failed, Chrome refuses it to the page for about two minutes. */
export function drawsAgain(make=()=>document.createElement('canvas')){
 try{
  const gl=make().getContext('webgl2');if(!gl||gl.isContextLost())return false;
  gl.getExtension('WEBGL_lose_context')?.loseContext();return true;
 }catch{return false}
}
/** Asks every `every` milliseconds until the 3D view is back. False when it did not come within `limit`: then only a new start of the browser helps. */
export async function pictureBack({draws=drawsAgain,every=5000,limit=180000,sleep=ms=>new Promise(ok=>setTimeout(ok,ms))}={}){
 for(let spent=0;spent<limit;spent+=every){await sleep(every);if(draws())return true}
 return false;
}
