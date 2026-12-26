// Some versions of Edge identify the console, others send a desktop user agent.
// A controller may be a coarse pointer. Unlike a touchscreen it has no touch points.
export const isXbox=(agent='',search='',coarse=false,points,platform='')=>
 /\bXbox\b/i.test(agent+' '+platform)||/[?&]xbox(?:[=&]|$)/i.test(search)||
 coarse&&points===0&&/Windows NT/i.test(agent)&&/Edg(?:e)?\//i.test(agent)&&!/Android|Mobile/i.test(agent);
const nav=globalThis.navigator,query=globalThis.location?.search;
export const xbox=isXbox(nav?.userAgent,query,globalThis.matchMedia?.('(pointer:coarse)').matches,nav?.maxTouchPoints,nav?.userAgentData?.platform||nav?.platform);
export const guestName=()=>'Viesis '+Math.floor(1000+Math.random()*9000);

/** Keep the first working WebGL 2 context. Three would discard the result of its second try and throw. */
export function xboxContext(canvas,antialias){
 for(const options of [{alpha:false,antialias,powerPreference:'high-performance'},undefined]){
  try{
   const gl=canvas.getContext('webgl2',options);
   if(gl)return gl;
  }catch{} // Edge can refuse the requested attributes
 }
 throw Error('Xbox Edge neizdevās ieslēgt WebGL 2. Aizver citas cilnes un pārstartē Edge. Bez WebGL 2 šī 3D spēle nedarbojas.');
}
