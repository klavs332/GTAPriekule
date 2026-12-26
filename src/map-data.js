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

// Reverse tools/sky-pack.mjs into the flat RGBE format read by HDRLoader.
export function unpackSky(bytes){
 const size=new DataView(bytes.buffer,bytes.byteOffset);
 const width=size.getUint32(0,true),height=size.getUint32(4,true),n=width*height;
 const header=new TextEncoder().encode('#?RADIANCE\nFORMAT=32-bit_rle_rgbe\n\n-Y '+height+' +X '+width+'\n');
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
