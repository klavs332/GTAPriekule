// Adjacent rows of the four-metre grid differ by very little. Store
// the exact 16-bit difference so HTTP can compress the grid better.
// Walk backwards while packing to keep the previous row intact.
const row=1001*2;
export function packGrid(bytes){
 const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
 for(let i=bytes.length-2;i>=row;i-=2)view.setUint16(i,view.getUint16(i,true)-view.getUint16(i-row,true),true);
 return bytes;
}
export function unpackGrid(bytes){
 const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
 for(let i=row;i<bytes.length;i+=2)view.setUint16(i,view.getUint16(i,true)+view.getUint16(i-row,true),true);
 return bytes;
}

/**
 * The bytes of a file under a new name. The old one, which the game holds as long as it lasts, is empty after that. A buffer
 * that several files share stays as it is.
 */
export function moveOut(bytes){
 const {buffer}=bytes;
 return bytes.byteLength===buffer.byteLength&&globalThis.structuredClone?structuredClone(buffer,{transfer:[buffer]}):buffer;
}

// Reverse tools/sky-pack.mjs into the flat RGBE format read by HDRLoader.
export function unpackSky(bytes){
 const size=new DataView(bytes.buffer,bytes.byteOffset);
 const width=size.getUint32(0,true),height=size.getUint32(4,true),n=width*height;
 // The remark fills up the header, so that the pixels start at a whole number of four bytes, see bakeSky().
 const rest='\nFORMAT=32-bit_rle_rgbe\n\n-Y '+height+' +X '+width+'\n',header=new TextEncoder().encode('#?RADIANCE\n#'+' '.repeat(-12-rest.length&3)+rest);
 const out=new Uint8Array(header.length+4*n);
 out.set(header);
 let pos=16,value=0;
 const nibble=()=>{const byte=bytes[pos>>1];return pos++%2?byte&15:byte>>4};
 for(let k=0;k<4;k++)for(let i=header.length+k;i<out.length;i+=4){
  const first=nibble(),delta=first<15?first:(nibble()<<4)|nibble();
  value=(value+delta-7)&255;out[i]=value;
  if(k===1){out[i-1]+=value}
  if(k===2)out[i]+=out[i-1];
 }
 if(pos!==bytes.length*2)throw Error('Wrong sky length');
 return out;
}
/**
 * The unpacked sky as the graphics card takes it: three channels with one common exponent, written over its own bytes. Number by number what
 * HDRLoader and then packSky() in memory.js make of it, without all the room they need on the way. A file that is still compressed gives null.
 * `half` turns a number into a half float.
 */
export function bakeSky(bytes,half){
 const [head,height,width]=/^[^]*?\n-Y (\d+) \+X (\d+)\n/.exec(new TextDecoder('latin1').decode(bytes.subarray(0,128)))||[''],from=head.length,n=width*height;
 if(bytes.length!==from+4*n||(bytes.byteOffset+from)%4)return null;
 const data=new Uint32Array(bytes.buffer,bytes.byteOffset+from,n);
 const bits=(h,e)=>{const p=h>>10,s=e+2-(p||1);return s>12?0:Math.min(511,(p?h&1023|1024:h)+(1<<s-1)>>s)};
 for(let i=0,k=from;i<n;i++,k+=4){
  const scale=Math.pow(2,bytes[k+3]-128)/255,r=half(Math.min(bytes[k]*scale,65504)),g=half(Math.min(bytes[k+1]*scale,65504)),b=half(Math.min(bytes[k+2]*scale,65504)),e=Math.min(30,Math.max(r,g,b)>>10||1);
  data[i]=(e+1<<27|bits(b,e)<<18|bits(g,e)<<9|bits(r,e))>>>0;
 }
 return {data,width:+width,height:+height};
}
