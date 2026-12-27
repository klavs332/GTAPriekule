// Kurā ieraksta vietā galva kustas tieši uz uzsvērtajiem vārdiem: izdrukā skaitļus TELLS tabulai failā src/film/scene02.js.
import {build} from 'esbuild';
const {outputFiles:[f]}=await build({stdin:{resolveDir:process.cwd(),contents:"export {speech,mouth} from './src/film/scene02-sound.js';export {live,stress} from './src/film/alive.js'"},bundle:true,write:false,format:'esm',loader:{'.mp3':'empty'}});
const {speech,mouth,live,stress}=await import('data:text/javascript;base64,'+Buffer.from(f.contents).toString('base64'));
const used=[];
for(const l of speech){
 let best=[-9];const times=Array.from({length:Math.round((l.end-l.t)*24)},(_,i)=>i/24);
 for(let at=0;at<15;at+=.05){
  if(used.some(u=>Math.abs(u-at)<1.6))continue;
  let a=0,b=0,c=0;for(const t of times){const move=live('explain',at+t).headPitch-live('explain',at+t-.25).headPitch,word=stress(mouth,'gatis',l.t+t);a+=move*word;b+=move*move;c+=word*word}
  const fit=a/Math.sqrt(b*c)*Math.min(1,Math.sqrt(b/times.length)/.05);if(fit>best[0])best=[fit,at];
 }
 used.push(best[1]);console.log(`[${l.t},${best[1].toFixed(2)}]`,'sakritība',best[0].toFixed(2),l.text);
}
