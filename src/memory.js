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
 return sharedExponent(texture,{data,width,height});
}
export function sharedExponent(texture,image){
 texture.image=image;handOver(texture);texture.format=T.RGBFormat;texture.type=T.UnsignedInt5999Type;texture.needsUpdate=true;
 return texture;
}
/**
 * The same from the bytes of the file, without the half floats in between: every pixel holds three bytes and one exponent for them.
 * Null unless they lie there plainly, as unpackSky() leaves them. The file itself is run-length coded and needs HDRLoader.
 */
export function skyFrom(file){
 const head=/^#\?RADIANCE\n[^]*?\n-Y (\d+) \+X (\d+)\n/.exec(String.fromCharCode(...file.subarray(0,512)));if(!head)return null;
 const height=+head[1],width=+head[2],start=head[0].length;if(file.length!==start+4*width*height)return null;
 const half=new Uint16Array(65536),known=new Uint8Array(256),data=new Uint32Array(width*height);
 // As in HDRLoader and in packSky().
 const learn=e=>{known[e]=1;const scale=2**(e-128)/255;for(let v=0;v<256;v++)half[e<<8|v]=T.DataUtils.toHalfFloat(Math.min(v*scale,65504))};
 const bits=(h,e)=>{const p=h>>10,s=e+2-(p||1);return s>12?0:Math.min(511,(p?h&1023|1024:h)+(1<<s-1)>>s)};
 for(let i=0,k=start;i<data.length;i++,k+=4){
  const x=file[k+3];if(!known[x])learn(x);
  const r=half[x<<8|file[k]],g=half[x<<8|file[k+1]],b=half[x<<8|file[k+2]],e=Math.min(30,Math.max(r,g,b)>>10||1);
  data[i]=(e+1<<27|bits(b,e)<<18|bits(g,e)<<9|bits(r,e))>>>0;
 }
 return {data,width,height};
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
const STILL=/^src\/(?:buildings|landmarks|props|verges|flats|centre-blocks|shops|yards|liepajas-yards)\.js$/;
/** Room for `count` corners in steps of four numbers. Apple's chips read nothing in between: there the browser makes a wider copy of its own and keeps both. */
function wide(from,Type,write){
 const {itemSize,count,normalized,array:own}=from,array=new Type(count*4);
 // Neighbouring corners mostly have the same colour: millions of numbers, and only few of them differ from the last corner.
 for(let k=0;k<itemSize;k++){
  let last=NaN,is=0;
  for(let i=k,to=k,end=count*itemSize;i<end;i+=itemSize,to+=4){const v=own[i];if(v!==last){last=v;is=write(v)}array[to]=is}
 }
 const data=new T.InterleavedBuffer(array,4);
 return {data,attribute:new T.InterleavedBufferAttribute(data,itemSize,0,normalized)};
}
/** How the corners of one shape are kept on a phone: colours in half the bits, everything in steps the chip can read. Exported for the test. */
export function slimShape(g){
 for(const [name,a] of Object.entries(g.attributes)){
  // What falls over is bent again and again, and the places of the corners are asked for by look.js.
  if(name==='position'||a.isInterleavedBufferAttribute||a.isInstancedBufferAttribute||a.usage!==T.StaticDrawUsage||a.count<3)continue;
  let source=a;
  if(name==='color'&&a.array instanceof Float32Array&&(a.itemSize===3||a.itemSize===4)){
   const {data,attribute}=wide(a,Uint16Array,T.DataUtils.toHalfFloat);data.isFloat16BufferAttribute=true;g.setAttribute(name,attribute);source=data;
  }else if(a.itemSize===3&&(a.array instanceof Int8Array||a.array instanceof Uint8Array)){
   const {data,attribute}=wide(a,a.array.constructor,v=>v);g.setAttribute(name,attribute);source=data;
  }
  // Once it is on the graphics card nobody reads it again.
  source.onUpload(()=>{source.array=new source.array.constructor(0)});
 }
}
/** A shape that nobody bends after this: a phone keeps its colours and directions only on the graphics card. Look.js asks for the places of the corners. */
export function handOverShape(g){
 if(light||touch)for(const [name,a] of Object.entries(g.attributes))if(name!=='position')a.onUpload(()=>{a.array=new a.array.constructor(0)});
}
/** The town stands still, so a phone keeps its colours, directions and pictures' places only on the graphics card. Call it when all of it is built. */
export function slimTown(scene){
 if(!light&&!touch)return;
 const done=new Set();
 // The tower is sawn up when he drives into it.
 for(const top of scene.children)if(STILL.test(top.userData.source)&&top.name!=='Pils tornītis')top.traverse(o=>{
  const g=o.geometry;if(!g||o.isInstancedMesh||g.isInstancedBufferGeometry||done.has(g))return;
  done.add(g);if(!g.boundingSphere)g.computeBoundingSphere();slimShape(g);
 });
}
