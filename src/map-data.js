// Neighbouring heights of a grid differ by very little. Store how far each 16-bit sample is from what its neighbours to
// the west and to the north promise, small numbers of either sign first, and all low bytes before all high ones: that
// compresses best. `width` is the number of samples in a row.
export function packGrid(bytes,width){
 const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),n=bytes.length>>1,out=new Uint8Array(2*n);
 const at=i=>view.getUint16(2*i,true);
 for(let i=0;i<n;i++){
  const west=i%width>0,north=i>=width;
  const d=(at(i)-(west?at(i-1):0)-(north?at(i-width):0)+(west&&north?at(i-width-1):0))<<16>>16,z=d<<1^d>>15;
  out[i]=z;out[n+i]=z>>8;
 }
 return out;
}
export function unpackGrid(bytes,width){
 const n=bytes.length>>1,out=new Uint8Array(2*n),grid=new Uint16Array(n),view=new DataView(out.buffer);
 for(let i=0;i<n;i++){
  const west=i%width>0,north=i>=width,z=bytes[i]|bytes[n+i]<<8;
  grid[i]=(z>>>1^-(z&1))+(west?grid[i-1]:0)+(north?grid[i-width]:0)-(west&&north?grid[i-width-1]:0);
  view.setUint16(2*i,grid[i],true);
 }
 return out;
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
