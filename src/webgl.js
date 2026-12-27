/** Keep the first working WebGL 2 context. Three would discard the result of its second try and throw. */
export function gameContext(canvas,{antialias,xbox}){
 const options={alpha:false,antialias,powerPreference:'high-performance'};
 // Keep antialiasing off on a phone even if Safari refuses the power preference.
 for(const settings of xbox?[options,undefined]:[options,{antialias},undefined]){
  try{
   const gl=canvas.getContext('webgl2',settings);
   if(gl)return gl;
  }catch{} // Some browsers throw instead of returning null.
 }
 if(xbox)return null; // try WebGL 1 or draw into ImageData
 throw Error('WebGL context unavailable');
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
