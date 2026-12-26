// The Radiance panorama has long horizontal gradients. The file's RLE
// hides those from HTTP compression. Retain every RGBE byte, including
// the exponent, and encode the small differences in four bits.
// `rows`: below these the last one is repeated, which takes no room.
export function packSky(input,rows=Infinity){
 const header=input.toString('latin1',0,1024).match(/^#\?RADIANCE\n[\s\S]*?\n-Y (\d+) \+X (\d+)\n/);
 if(!header)throw Error('Unsupported HDR header');
 const h=Number(header[1]),w=Number(header[2]),n=h*w;
 let at=header[0].length;
 const planes=Buffer.alloc(4*n);
 for(let y=0;y<h;y++){
  if(input[at]!==2||input[at+1]!==2||input.readUInt16BE(at+2)!==w)throw Error('Bad HDR scanline');
  at+=4;
  for(let k=0;k<4;k++){
   let i=k*n+y*w;
   const end=i+w;
   while(i<end){
    const tag=input[at++],len=tag>128?tag-128:tag;
    if(!len||i+len>end)throw Error('Bad HDR run');
    if(tag>128)planes.fill(input[at++],i,i+len);
    else{input.copy(planes,i,at,at+len);at+=len}
    i+=len;
   }
  }
 }
 if(at!==input.length)throw Error('Wrong HDR length');
 for(let k=0;k<4;k++)for(let y=rows;y<h;y++)planes.copyWithin(k*n+y*w,k*n+(rows-1)*w,k*n+rows*w);
 // HDRLoader detects an uncompressed stream by its first pixel.
 if(planes[0]===2&&planes[n]===2&&planes[2*n]<128)throw Error('Ambiguous first HDR pixel');
 const packed=Buffer.alloc(8+6*n);
 packed.writeUInt32LE(w);packed.writeUInt32LE(h,4);
 let pos=16,previous=0;
 const nibble=x=>{packed[pos>>1]|=x<<(pos%2?0:4);pos++};
 for(let i=0;i<planes.length;i++){
  const value=planes[i]-(i<n?planes[i+n]:i>=2*n&&i<3*n?planes[i-n]:0);
  const delta=(value-previous+7)&255;previous=value;
  if(delta<15)nibble(delta);
  else{nibble(15);nibble(delta>>4);nibble(delta&15)}
 }
 return packed.subarray(0,pos/2);
}
