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
// The installed release helper copies four fixed filenames. A split game never uses
// the whole-page .br (the server compresses the shell and each asset separately).
// Use that slot for seekable MP3s and the domain handover video. The server carries only their byte offsets.
let server=fs.readFileSync('server/server.mjs','utf8').replace(/\r\n/g,'\n');
if(page.includes('<script>/*spele*/')&&page.includes('class="dati"')){
  const index={};
  fs.writeFileSync(html+'.br','RADIO1\n');
  let offset=7;
  for(const file of fs.readdirSync('muzika').sort()){
    if(!file.endsWith('.instrumental.mp3'))continue;
    const bytes=fs.readFileSync('muzika/'+file);
    index[file]={offset,size:bytes.length};
    fs.appendFileSync(html+'.br',bytes);
    offset+=bytes.length;
  }
  const intro=fs.readFileSync('server/numurzimes.mp4');
  index['numurzimes.mp4']={offset,size:intro.length};
  fs.appendFileSync(html+'.br',intro);
  if(!server.includes('/*RADIO*/{}'))throw Error('Missing radio marker in server/server.mjs');
  server=server.replace('/*RADIO*/{}',()=>JSON.stringify(index));
}else pack('.br',()=>zlib.brotliCompressSync(page,{params:{[K.BROTLI_PARAM_QUALITY]:fast?5:11,[K.BROTLI_PARAM_LGWIN]:fast?22:24,[K.BROTLI_PARAM_SIZE_HINT]:page.length}}),zlib.brotliDecompressSync);
fs.writeFileSync(to+'server.mjs',server);
// Shell scripts must not carry Windows line endings.
for(const f of ['uzstadit.sh','palaist.sh','UZSTADISANA.md'])fs.writeFileSync(to+f,fs.readFileSync('server/'+f,'utf8').replace(/\r\n/g,'\n'));
for(const f of fs.readdirSync(to))console.log(to+f,(fs.statSync(to+f).size/1e6).toFixed(2),'MB');
