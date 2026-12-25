// What the town keeps in memory, made smaller without a visible difference. Safari closes heavy pages.
import * as T from 'three';

/**
 * The sky has no transparency and needs no four half floats a pixel: three channels with one common
 * exponent take half the room. The brightest channel keeps nine bits, more than a screen can show.
 */
export function packSky(texture){
 if(texture.type!==T.HalfFloatType||texture.format!==T.RGBAFormat)return texture;
 const from=texture.image.data,{width,height}=texture.image,data=new Uint32Array(width*height);
 const float=h=>{const e=h>>10&31,m=h&1023;return h&32768?0:e?(1+m/1024)*2**(e-15):m/1024*2**-14};
 const values=Float32Array.from({length:32768},(_,h)=>h>=31744?65408:float(h));
 for(let i=0,k=0;i<data.length;i++,k+=4){
  const r=values[from[k]&32767],g=values[from[k+1]&32767],b=values[from[k+2]&32767],most=Math.max(r,g,b);
  if(!most)continue;
  let e=Math.max(-16,Math.floor(Math.log2(most)))+16,unit=2**(e-24);
  if(Math.round(most/unit)>511){e++;unit*=2}
  data[i]=(e<<27|Math.round(b/unit)<<18|Math.round(g/unit)<<9|Math.round(r/unit))>>>0;
 }
 texture.image={data,width,height};texture.format=T.RGBFormat;texture.type=T.UnsignedInt5999Type;texture.needsUpdate=true;
 return texture;
}
/** A picture for the graphics card that is at most `width` pixels wide. */
export function shrink(image,width){
 if(!(image.width>width))return image;
 const canvas=document.createElement('canvas');canvas.width=width;canvas.height=Math.round(image.height*width/image.width);
 const c=canvas.getContext('2d',{alpha:false});c.imageSmoothingQuality='high';c.drawImage(image,0,0,canvas.width,canvas.height);
 return canvas;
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
