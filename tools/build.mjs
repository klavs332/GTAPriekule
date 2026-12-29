import {build} from 'esbuild';
import {createHash} from 'node:crypto';
import fs from 'node:fs';
import {dirname} from 'node:path';
import {deflateSync} from 'three/examples/jsm/libs/fflate.module.js';
import {packGrid} from '../src/map-data.js';
import {later,levelled} from '../src/stream.js';
import {packSky} from './sky-pack.mjs';
import {wallImages} from './wall-images.mjs';
import {startFacts} from './start-facts.mjs';
import {buj,bujPictures,isPicture} from './buj.mjs';
import {gameThree} from './three-caches.mjs';
const read=file=>fs.readFileSync(file,'utf8');
// Models, pictures, sounds and map data stay out of the code: each part is a script of its own in the page, in base64.
// The server sends them as files that browsers keep, so a new version downloads only the code. window.dati in src/loader.js reads them.
// Rows of the sky down to a little below the horizon. Under that the shader in src/light.js shows only haze.
const HORIZON=536;
const files=new Map();
const data={name:'dati',setup(b){
 // The shapes of the traffic are one long text inside their file.
 b.onLoad({filter:/[\\/]src[\\/]vehicles\.mjs$/},({path})=>{
  let n=0;const contents=read(path).replace(/(['"`])([A-Za-z0-9+/=]{100000,})\1/g,(_,q,text)=>{const name='src/vehicles-'+ ++n+'.txt';files.set(name,Buffer.from(text));return 'window.dati('+JSON.stringify(name)+')'});
  if(!n)throw Error('No long text in vehicles.mjs any more: update tools/build.mjs');
  return {contents};
 });
 b.onLoad({filter:/[\\/]three\.module\.js$/},({path})=>{
  return {resolveDir:dirname(path),contents:gameThree(read(path))};
 });
 b.onLoad({filter:/\.(jpg|hdr|bin|mp3|json)$/},({path})=>{
  const name=path.replaceAll('\\','/').replace(process.cwd().replaceAll('\\','/')+'/','');
  if(name==='data/center.bin'||/^data\/\w+_land\.bin$/.test(name)){
   const bytes=fs.readFileSync(path),width=name==='data/center.bin'?1001:Math.sqrt(bytes.length/2);
   if(bytes.length/2%width)throw Error(name+' is no grid of heights with whole rows');
   files.set(name,Buffer.from(packGrid(bytes,width)));
   return {resolveDir:process.cwd(),contents:`import {unpackGrid} from "./src/map-data.js"; export default unpackGrid(window.dati(${JSON.stringify(name)}),${width})`};
  }
  // The code does not wait for the sky, see skyReady() in src/light.js.
  if(name.endsWith('.hdr')){
   files.set(name,packSky(fs.readFileSync(path),HORIZON));
   return {resolveDir:process.cwd(),contents:`import {unpackSky} from "./src/map-data.js"; import {asset} from "./src/stream.js"; const file=window.dati(${JSON.stringify(name)}); export default {load:async()=>unpackSky(await asset(file))}`};
  }
  // Smaller copies for the internet, see tools/web_images.py. Only ultra shows the land at a full pixel a metre.
  const web=name.replace(/^data\/materials\/(\w+)\.jpg$/,'data/web/$1.webp');
  if(web!==name&&fs.existsSync(web)){
   files.set(web,fs.readFileSync(web));
   if(!name.includes('/priekule_'))return {contents:'export default window.dati('+JSON.stringify(web)+')'};
   files.set(name,fs.readFileSync(path));
   return {resolveDir:process.cwd(),contents:`import {part} from "./src/device.js"; export default window.dati(part("teksturas").ultra?${JSON.stringify(name)}:${JSON.stringify(web)})`};
  }
  // The same bytes on Windows and Linux: Git changes the line endings of JSON.
  files.set(name,name.endsWith('.json')?Buffer.from(JSON.stringify(JSON.parse(read(path)))):fs.readFileSync(path));
  // A song is asked for when its turn comes, so that nobody waits for the music before driving.
  if(name.startsWith('src/music/'))return {contents:'export default ()=>window.song('+JSON.stringify(name)+')'};
  return {contents:'export default window.dati('+JSON.stringify(name)+')'};
})}};
const out=await build({entryPoints:['src/game.js'],define:wallImages(),bundle:true,plugins:[data],format:'iife',platform:'browser',minify:true,target:'es2020',write:false,legalComments:'inline'});
const questions=buj();
for(const name of bujPictures(questions))files.set(name,fs.readFileSync(name));
const loader=await build({entryPoints:['src/loader.js'],define:{START_FACTS:JSON.stringify({...startFacts(),buj:questions})},bundle:true,format:'iife',minify:true,target:'es2020',write:false});
// Pair each car with its own ambient occlusion, so switching to one
// model never downloads the shadows of all the others.
const parts=new Map();
for(const name of [...files.keys()].sort()){
  const key=name.startsWith('data/cars/')?name.replace('.ao.bin','.bin'):
    files.get(name).length>150000||isPicture(name)||later(name)&&name.startsWith('data/web/')?name:name.replace(/[^/]+$/,'')+(levelled(name)?'limenis':'');
  parts.set(key,[...parts.get(key)||[],name]);
}
// GitHub takes no file over 100 MiB, so what gets smaller lies packed in the page. The server and src/stream.js unpack it.
// Not with zlib of Node: its bytes differ between versions, and the server must build the very same page.
const LIMIT=104e6;
function packed(bytes){const small=deflateSync(bytes,{level:9});return small.length<bytes.length*.9?Buffer.from(small):null}
const texts=[...parts.values()].map(names=>{
  if(names.some(n=>later(n)!==later(names[0])))throw Error('Mixed loading stages: '+names);
  // The model's typed arrays require an aligned start.
  if(names[0].endsWith('.ao.bin'))names.reverse();
  const bytes=Buffer.concat(names.map(n=>files.get(n))),id=createHash('sha256').update(bytes).digest('base64url').slice(0,20);
  const small=packed(bytes);
  return {text:(small||bytes).toString('base64'),open:`<script type="text/plain" class="dati" data-id="${id}"${small?' data-packed="1"':''} data-files="${names.map(n=>n+' '+files.get(n).length).join()}">`};
});
const game='/*spele*/'+out.outputFiles[0].text.replace(/<\/script/gi,'<\\/script');
// The pause menu works offline too. Keep each typeface's licence in the standalone file.
const licences=['anton','barlow-condensed','permanent-marker'].map(name=>name+'\n'+read('data/pause/'+name+'-LICENSE.txt'));
const pause=read('src/pause.css').replace(/url\(\.\.\/(data\/pause\/[\w-]+\.(woff2|webp))\)/g,(_,file,ext)=>
 'url(data:'+(ext==='woff2'?'font/woff2':'image/webp')+';base64,'+fs.readFileSync(file).toString('base64')+')');
const html=read('src/index.html')
.replace('/*STREAM*/',()=>loader.outputFiles[0].text.replace(/<\/script/gi,'<\\/script'))
.replace('/*CSS*/',()=>read('src/style.css')+'\n'+pause+'\n/* '+licences.join('\n')+' */')
.replace('/*START*/',()=>read('src/start.css'))
.replace('/*SUNSET*/',()=>fs.readFileSync('data/start-sunset.jpg').toString('base64'))
.replace('/*ICON*/',()=>fs.readFileSync('data/icon.png').toString('base64'))
.replace('/*TALL*/',()=>fs.readFileSync('data/loading-tall.webp').toString('base64'))
.replace('/*WIDE*/',()=>fs.readFileSync('data/loading-wide.webp').toString('base64'))
.replace('/*SIZE*/',()=>texts.reduce((n,t)=>n+t.text.length,game.length))
.replace('<!--DATI-->',()=>texts.map(t=>t.open+t.text+'</script>\n').join(''))
.replace('/*GAME*/',()=>game)
.replace('<!--THREE-->',()=>'<!-- '+read('node_modules/three/LICENSE')+' -->');
if(Buffer.byteLength(html)>LIMIT)throw Error('Priekule.html is '+Buffer.byteLength(html)+' bytes, over '+LIMIT+': GitHub would refuse it and no version could be released. Make some data smaller.');
fs.writeFileSync('Priekule.html.tmp',html);
fs.renameSync('Priekule.html.tmp','Priekule.html');
console.log('Priekule.html',Buffer.byteLength(html),'bytes, code',game.length,'and',texts.length,'parts of data');
