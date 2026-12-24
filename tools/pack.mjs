// Collects the files for a Linux server into .work/vps. Build the game first.
import fs from 'node:fs';
import zlib from 'node:zlib';
// --atri: a new page is packed in 2 s instead of 75 and is some 8 % bigger to download.
const fast=process.argv.includes('--atri');
const to='.work/vps/',html=to+'Priekule.html',page=fs.readFileSync('Priekule.html'),K=zlib.constants;
fs.mkdirSync(to,{recursive:true});
fs.writeFileSync(html,page);
// Quality 11 takes 45-80 s and saves 12 % over gzip (quality 5: 0.6 s, 5 %), so an unchanged game is not packed again.
function pack(ext,compress,unpack){
  try{if(unpack(fs.readFileSync(html+ext)).equals(page))return}catch{}
  fs.rmSync(html+ext,{force:true});
  console.log('Saspiež',ext);
  fs.writeFileSync(html+ext,compress());
}
pack('.gz',()=>zlib.gzipSync(page,{level:9}),zlib.gunzipSync);
pack('.br',()=>zlib.brotliCompressSync(page,{params:{[K.BROTLI_PARAM_QUALITY]:fast?5:11,[K.BROTLI_PARAM_LGWIN]:fast?22:24,[K.BROTLI_PARAM_SIZE_HINT]:page.length}}),zlib.brotliDecompressSync);
// Shell scripts must not carry Windows line endings.
for(const f of ['server.mjs','uzstadit.sh','palaist.sh','UZSTADISANA.md'])fs.writeFileSync(to+f,fs.readFileSync('server/'+f,'utf8').replace(/\r\n/g,'\n'));
for(const f of fs.readdirSync(to))console.log(to+f,(fs.statSync(to+f).size/1e6).toFixed(2),'MB');
