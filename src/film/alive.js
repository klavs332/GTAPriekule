// How real people move, laid over the poses of a scene: moves.js holds recorded motion, see tools/mocap.py. The scene still says where
// the hands and the feet are; this only says how the rest of him gives way while he walks, stands or talks.
import {FPS,PHASES,WIDTH,gaits,lives} from './moves.js';
const NAMES=['hipsYaw','hipsPitch','hipsRoll','chestYaw','chestPitch','chestRoll','headYaw','headPitch','headRoll','side','up','ahead','leftSide','leftUp','leftAhead','rightSide','rightUp','rightAhead','headSide','headUp','headAhead'];
if(NAMES.length!==WIDTH)throw Error('moves.js un alive.js nesakrīt');
const read=text=>Float32Array.from(text.split(','),n=>n/1000),tables=Object.fromEntries(Object.entries({...gaits,...lives}).map(([k,v])=>[k,read(v)]));
/** A row of a table that begins again at its end, smooth between the rows. */
function sample(rows,at){
 const n=rows.length/WIDTH,i=Math.floor(at),u=at-i,row=k=>((i+k)%n+n)%n*WIDTH,a=row(-1),b=row(0),c=row(1),d=row(2),out={};
 const w=[((2-u)*u-1)*u/2,((3*u-5)*u*u+2)/2,((4-3*u)*u+1)*u/2,(u-1)*u*u/2];
 NAMES.forEach((name,k)=>{out[name]=rows[a+k]*w[0]+rows[b+k]*w[1]+rows[c+k]*w[2]+rows[d+k]*w[3]});
 return out;
}
/** `beat` of stride() in puppet.js: whole when a left sole lands. */
export const gait=(kind,beat)=>sample(tables[kind],beat*PHASES);
/** `t` seconds into a recording that goes round. */
export const live=(kind,t)=>sample(tables[kind],t*FPS);
/** Several of them at once: [[movement, how much], ...]. */
export function together(list){const out={};for(const name of NAMES)out[name]=list.reduce((v,[m,k])=>v+m[name]*k,0);return out}
/**
 * The stress of what is said, about -.4..1: up on an open, loud vowel, back between them. Head and brows go with it, a little ahead of the voice.
 * `mouth` of mouths() in voice.js.
 */
export function stress(mouth,who,t){
 const jaw=at=>mouth(who,at).jaw||0,mean=w=>{let s=0,n=0;for(let i=-4;i<=4;i++){const k=1-Math.abs(i)/5;s+=k*jaw(t+.06+w*i/4);n+=k}return s/n};
 return Math.max(-.4,Math.min(1,(mean(.10)-mean(.42))*4.5));
}
