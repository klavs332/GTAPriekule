import {asset} from '../stream.js';
// The sound of a scene: every word and noise on its second, from where the player's ears are. The game plays it through
// Sound.film() of audio.js, tools/film.mjs renders the very same into the file of the video.
const bytesOf=b=>b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);
/** name -> AudioBuffer, from a recording or a synthesizer. A clip that cannot be read is left out. */
export async function decode(ctx,clips){
 const out={};
 await Promise.all(Object.entries(clips).map(async([name,bytes])=>{try{out[name]=typeof bytes==='function'?bytes(ctx):await ctx.decodeAudioData(bytesOf(await asset(bytes)))}catch{}}));
 return out;
}
/** How far to the left a place of the scene is, in degrees from straight ahead. */
const WHERE={golf:28,tomass:52,door:62,gatis:58,dash:24,lap:0,getz:0,crowd:0};
/**
 * `dest` is one node, or {speech,cues} with one for the words and one for the noises.
 * Starts everything of `scene` {cues,speech,crowd,view,length} that is still to be heard after `from` at the time `at` of
 * the context. Returns a function that ends it.
 */
export function schedule(ctx,dest,buffers,scene,from,at){
 const on=[],put=(to,clip,t,gain,where)=>{
  const buffer=buffers[clip];if(!buffer||t+buffer.duration<=from+.01)return;
  const src=ctx.createBufferSource(),amp=ctx.createGain(),late=Math.max(0,t-from),skip=Math.max(0,from-t);src.buffer=buffer;
  let last=amp;
  if(where==='crowd'){
   // The bed follows its own curve.
   const span=buffer.duration-skip,n=Math.max(2,Math.ceil(span*12));for(let i=0;i<n;i++){const s=i/(n-1)*span,v=gain*scene.crowd(t+skip+s);i?amp.gain.linearRampToValueAtTime(v,at+late+s):amp.gain.setValueAtTime(v,at+late)}
  }else amp.gain.value=gain;
  const side=scene.where?scene.where[where]:WHERE[where]; // a scene with cameras of its own tells how far to the left each thing is heard
  if(ctx.createStereoPanner&&side){const pan=ctx.createStereoPanner(),left=(scene.view?.(t+.1).left||0)*180/Math.PI;pan.pan.value=-Math.sin((side-left)*Math.PI/180)*.8;amp.connect(pan);last=pan}
  src.connect(amp);last.connect(to);src.start(at+late,skip);on.push(src);
 };
 for(const c of scene.cues)put(dest.cues||dest,c.clip,c.t,c.gain??1,c.at);
 for(const s of scene.speech)put(dest.speech||dest,s.clip,s.t,s.gain??1.5,s.who);
 return ()=>{for(const s of on)try{s.stop()}catch{}};
}
