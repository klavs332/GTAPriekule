// node tools/build.mjs && node tools/ielade.mjs [5|11] [viegla|pilna|ultra]
// Cold-cache estimate for the normal Golf 3 start. The downloaded
// page includes one of the two covers. Count the larger one.
import fs from 'node:fs';
import zlib from 'node:zlib';
import {split} from '../server/server.mjs';
import {guess,later,levelled} from '../src/stream.js';

const grafika=process.argv[3]||'pilna',shown=guess({grafika});
const quality=Number(process.argv[2]||5);
if(![5,11].includes(quality))throw Error('Izvēlies Brotli 5 vai 11');
const {shell,files}=split(fs.readFileSync('Priekule.html'));
const directory=new Map([...shell.toString().matchAll(/data-id="([^"]+)" data-files="([^"]+)"/g)].map(([,id,list])=>['/d/'+id,list.split(' ')[0]]));
const params={[zlib.constants.BROTLI_PARAM_QUALITY]:quality};
let base=zlib.brotliCompressSync(shell).length,cover=0,cars=0,intro=0,laterBytes=0;
for(const [url,bytes] of files){
 const name=directory.get(url);
 if(name?.startsWith('src/music/'))continue;
 params[zlib.constants.BROTLI_PARAM_SIZE_HINT]=bytes.length;
 const n=zlib.brotliCompressSync(bytes,{params}).length;
 if(url.endsWith('.webp'))cover=Math.max(cover,n);
 else if(!name||!later(name)||shown(name))base+=n;
 else if(levelled(name))continue;
 else if(/^data\/cars\/(golf|golf3|bmw)\.bin$/.test(name))cars+=n;
 else if(/^src\/film\/actors\/(tomass\.bin|gatis\.bin|gatis-face\.jpg)$/.test(name))intro+=n;
 else laterBytes+=n;
}
const drive=base+cover+cars;
const mb=n=>(n/1e6).toFixed(2).replace('.',',')+' MB';
console.log('Brotli',quality,'·',grafika,'· brīvs brauciens',mb(drive),'· sākums ar ievadfilmu',mb(drive+intro),'· kopā bez mūzikas',mb(drive+intro+laterBytes));
