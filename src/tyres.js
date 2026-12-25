// An old tyre lying on its side, for the walls of the Līgo track and of the drift contests.
import * as T from 'three';
import {pick} from './device.js';

const dice=seed=>()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
let made;
/** Tread around and side walls above and below, for the outline of `tyre`. */
export function tread(){
 if(made)return made;
 const W=512,H=256,canvas=document.createElement('canvas');canvas.width=W;canvas.height=H;const c=canvas.getContext('2d'),random=dice(91);
 c.fillStyle='#aeaeae';c.fillRect(0,0,W,H);
 // Rings and raised letters of the side walls.
 for(const [a,b] of [[.19,.36],[.64,.81]]){for(let i=0;i<5;i++){c.fillStyle=i%2?'#969696':'#c2c2c2';c.fillRect(0,H*(a+(b-a)*i/5),W,H*.012)}
  c.fillStyle='#d2d2d2';for(let i=0;i<40;i++)c.fillRect((i+.2)*W/40,H*(a+b)/2-H*.012,W/40*(.3+random()*.4),H*.028)}
 // Blocks of the tread with dark grooves between them.
 c.fillStyle='#3e3e3e';c.fillRect(0,H*.36,W,H*.28);
 for(let j=0;j<4;j++)for(let i=0;i<32;i++){const s=172+random()*56;c.fillStyle=`rgb(${s},${s},${s})`;const x=(i+(j%2)*.5)*W/32;c.save();c.translate(x,H*(.37+j*.068));c.transform(1,0,(j<2?1:-1)*.35,1,0,0);c.fillRect(1,1,W/32*.72,H*.055);c.restore()}
 // Dried mud.
 for(let i=0;i<900;i++){const g=random()<.6;c.fillStyle=g?'#c9b79530':'#1a1a1a28';const r=1+random()*7;c.beginPath();c.ellipse(random()*W,random()*H,r*1.8,r,0,0,7);c.fill()}
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.wrapS=T.RepeatWrapping;map.anisotropy=pick(1,2,4,8);return made=map;
}
/** Outline of a tyre turned around the vertical, .24 m high. The picture of `tread` fits around it. */
export const tyre=(around,plain)=>new T.LatheGeometry((plain?[[.24,-.12],[.40,-.115],[.425,0],[.40,.115],[.24,.12]]
 :[[.215,0],[.205,-.095],[.27,-.122],[.36,-.120],[.405,-.092],[.425,-.03],[.425,.03],[.405,.092],[.36,.120],[.27,.122],[.205,.095],[.215,0]]).map(p=>new T.Vector2(...p)),around);
