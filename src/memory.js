// What the town keeps in memory, made smaller without a visible difference. Safari closes heavy pages.
import * as T from 'three';
import {light,touch} from './device.js';

/**
 * A phone keeps a picture only on the graphics card: as soon as it is there, the canvas, the photograph or the bytes behind it
 * are given back. For pictures that are painted once and read by nobody afterwards. If the card loses them, the page is loaded anew.
 */
export function handOver(texture){
 if(!light&&!touch)return texture;
 texture.onUpdate=()=>{
  const from=texture.image,{width=1,height=1}=from||{};
  texture.onUpdate=null;texture.image={data:null,width,height};
  if(from?.getContext)from.width=from.height=0; // Safari would keep the pixels until it tidies up
 };
 return texture;
}

/**
 * The sky has no transparency and needs no four half floats a pixel: three channels with one common
 * exponent take half the room. The brightest channel keeps nine bits, more than a screen can show.
 */
export function packSky(texture){
 if(texture.type!==T.HalfFloatType||texture.format!==T.RGBAFormat)return texture;
 const from=texture.image.data,{width,height}=texture.image,data=new Uint32Array(width*height);
 // Both kinds of number are a few bits and a power of two, so whole numbers are enough.
 const bits=(h,e)=>{const p=h>>10,s=e+2-(p||1);return s>12?0:Math.min(511,(p?h&1023|1024:h)+(1<<s-1)>>s)};
 for(let i=0,k=0;i<data.length;i++,k+=4){
  const r=from[k]>>15?0:from[k],g=from[k+1]>>15?0:from[k+1],b=from[k+2]>>15?0:from[k+2],e=Math.min(30,Math.max(r,g,b)>>10||1);
  data[i]=(e+1<<27|bits(b,e)<<18|bits(g,e)<<9|bits(r,e))>>>0;
 }
 texture.image={data,width,height};handOver(texture);texture.format=T.RGBFormat;texture.type=T.UnsignedInt5999Type;texture.needsUpdate=true;
 return texture;
}
/** These never move as a whole: what falls over there bends its geometry. Spares hundreds of matrices in every frame. */
export function standStill(scene){
 for(const o of scene.children)if(/^src\/(props|landmarks|trees|shops|verges)\.js$/.test(o.userData.source)){
  o.updateMatrixWorld(true);o.traverse(p=>{p.matrixAutoUpdate=false});
 }
}
/** Directions in one byte each instead of four, as buildings.js does it. Those that still change stay as they are. */
export function packNormals(root){
 const done=new Set();
 root.traverse(({geometry:g})=>{
  const n=g?.attributes.normal;
  if(!n||done.has(g)||g.isInstancedBufferGeometry||!(n.array instanceof Float32Array)||n.isInterleavedBufferAttribute||n.usage!==T.StaticDrawUsage||n.count<300)return;
  done.add(g);const small=new Int8Array(n.array.length);
  for(let i=0;i<small.length;i++){const v=n.array[i];if(!(Math.abs(v)<1.004))return;small[i]=Math.round(v*127)}
  g.setAttribute('normal',new T.BufferAttribute(small,3,true));
 });
}
