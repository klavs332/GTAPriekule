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
 if(xbox)throw Error('Xbox Edge neizdevās ieslēgt WebGL 2. Aizver citas cilnes un pārstartē Edge. Bez WebGL 2 šī 3D spēle nedarbojas.');
 throw Error('WebGL context unavailable');
}
