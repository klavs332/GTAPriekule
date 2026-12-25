import {build} from 'esbuild';
import {createHash} from 'node:crypto';
import fs from 'node:fs';
import {wallImages} from './wall-images.mjs';
const read=file=>fs.readFileSync(file,'utf8');
// Models, pictures, sounds and map data stay out of the code: each part is a script of its own in the page, in base64.
// The server sends them as files that browsers keep, so a new version downloads only the code. window.dati in index.html reads them.
const files=new Map();
const data={name:'dati',setup(b){
 // The shapes of the traffic are one long text inside their file.
 b.onLoad({filter:/[\\/]src[\\/]vehicles\.mjs$/},({path})=>{
  let n=0;const contents=read(path).replace(/(['"`])([A-Za-z0-9+/=]{100000,})\1/g,(_,q,text)=>{const name='src/vehicles-'+ ++n+'.txt';files.set(name,Buffer.from(text));return 'window.dati('+JSON.stringify(name)+')'});
  if(!n)throw Error('No long text in vehicles.mjs any more: update tools/build.mjs');
  return {contents};
 });
 b.onLoad({filter:/\.(jpg|hdr|bin|mp3|json)$/},({path})=>{
  const name=path.replaceAll('\\','/').replace(process.cwd().replaceAll('\\','/')+'/','');
  // The same bytes on Windows and Linux: Git changes the line endings of JSON.
  files.set(name,name.endsWith('.json')?Buffer.from(JSON.stringify(JSON.parse(read(path)))):fs.readFileSync(path));
  // A song is asked for when its turn comes, so that nobody waits for the music before driving.
  if(name.startsWith('src/music/'))return {contents:'export default ()=>window.song('+JSON.stringify(name)+')'};
  return {contents:'export default window.dati('+JSON.stringify(name)+')'};
})}};
const out=await build({entryPoints:['src/game.js'],define:wallImages(),bundle:true,plugins:[data],format:'iife',platform:'browser',minify:true,target:'es2020',write:false,legalComments:'inline'});
// Large files on their own, the small ones of a folder together.
const parts=new Map();
for(const name of [...files.keys()].sort()){
  const key=files.get(name).length>150000?name:name.replace(/[^/]+$/,'');
  parts.set(key,[...parts.get(key)||[],name]);
}
const texts=[...parts.values()].map(names=>{
  const bytes=Buffer.concat(names.map(n=>files.get(n))),id=createHash('sha256').update(bytes).digest('base64url').slice(0,20);
  return {text:bytes.toString('base64'),open:`<script type="text/plain" class="dati" data-id="${id}" data-files="${names.map(n=>n+' '+files.get(n).length).join()}">`};
});
const game='/*spele*/'+out.outputFiles[0].text.replace(/<\/script/gi,'<\\/script');
const html=read('src/index.html')
.replace('/*CSS*/',()=>read('src/style.css'))
.replace('/*ICON*/',()=>fs.readFileSync('data/icon.png').toString('base64'))
.replace('/*TALL*/',()=>fs.readFileSync('data/loading-tall.webp').toString('base64'))
.replace('/*WIDE*/',()=>fs.readFileSync('data/loading-wide.webp').toString('base64'))
.replace('/*SIZE*/',()=>texts.reduce((n,t)=>n+t.text.length,game.length))
.replace('<!--DATI-->',()=>texts.map(t=>t.open+t.text+'</script>\n').join(''))
.replace('/*GAME*/',()=>game)
.replace('<!--THREE-->',()=>'<!-- '+read('node_modules/three/LICENSE')+' -->');
fs.writeFileSync('Priekule.html.tmp',html);
fs.renameSync('Priekule.html.tmp','Priekule.html');
console.log('Priekule.html',Buffer.byteLength(html),'bytes, code',game.length,'and',texts.length,'parts of data');
