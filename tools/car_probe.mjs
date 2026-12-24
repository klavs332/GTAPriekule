// CC0 Tief Etz, Adrian Kubasa (https://polyhaven.com/a/tief_etz).
// node tools/car_probe.mjs tief_etz_4k.hdr [output.jpg] [width]
// Store radiance as log2(1 + 16 * light) / 8. This retains bright reflections
// above white, and allows hardware filtering on an ordinary 8-bit texture.
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import {HDRLoader} from 'three/addons/loaders/HDRLoader.js';
import {FloatType} from 'three';

const [path,out='data/cars/tief_etz.jpg',size='1536']=process.argv.slice(2);
const {width,height,data}=new HDRLoader().setDataType(FloatType).parse(fs.readFileSync(path).buffer);
if(width!==height*2)throw Error('Expected an equirectangular panorama');
const bytes=Buffer.alloc(width*height*3);
for(let i=0,j=0;i<data.length;i+=4){
  for(let k=0;k<3;k++)bytes[j++]=Math.min(255,Math.round(Math.log2(1+16*data[i+k])*255/8));
}
execFileSync('ffmpeg',['-loglevel','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s',width+'x'+height,
 '-i','pipe:0','-vf','scale='+size+':-2:flags=area','-pix_fmt','yuvj444p','-q:v','3','-frames:v','1',out],{input:bytes});
console.log(out,fs.statSync(out).size,'bytes');
