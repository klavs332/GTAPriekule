// Builds a page that measures on a real phone what joining draw calls would save, see docs/parskati/Zimejumu-apvienosana.md.
//   node tools/mobilais-tests.mjs [mape]     writes index.html and d/ there (.work/mobilais-tests)
// It is the real game with the drive of tools/mobilais-tests.js put into it. The game itself and Priekule.html stay as they are.
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {split} from '../server/server.mjs';
const dir=path.resolve(process.argv[2]||'.work/mobilais-tests'),page=path.join(dir,'viss.html');
fs.rmSync(path.join(dir,'d'),{recursive:true,force:true});fs.mkdirSync(path.join(dir,'d'),{recursive:true});
const put=(s,pairs,file)=>{for(const [a,b] of pairs){if(s.split(a).length!==2)throw Error('mobilais-tests.mjs: '+file+' mainījies: '+a);s=s.replace(a,()=>b)}return s};
const T='window.__tests';
const CHANGES={
 'game.js':[['let s=surface(),hit=0;',`${T}.frame(now,car,world);let s=surface(),hit=0;`],['const around=()=>',`const around=()=>${T}.cars?${T}.others():`],
  // Every frame, not every second one, or a small gain would not be seen.
  ['if(!steady.due(now,hertz,world.spent))',`if(!${T}.on&&!steady.due(now,hertz,world.spent))`]],
 // The picture must stay as sharp and as far in every part of the test.
 'world.js':[['farther.frame(real,quality.spent)',`!${T}.on&&farther.frame(real,quality.spent)`],['quality.frame(real)',`!${T}.on&&quality.frame(real)`],
  ['if(Math.abs(speed)>1&&!spared)watch(',`if(!${T}.on&&Math.abs(speed)>1&&!spared)watch(`],['if(Math.abs(speed)>1)climb(',`if(!${T}.on&&Math.abs(speed)>1)climb(`]]};
globalThis.mobileTest={name:'tests',setup:b=>b.onLoad({filter:/[\\/]src[\\/](?:game|world)\.js$/},a=>{
 const name=path.basename(a.path),s=put(fs.readFileSync(a.path,'utf8'),CHANGES[name],name);
 return {loader:'js',contents:name==='game.js'?`import {level as testLevel,poor as testPoor} from './device.js';${s};${T}.level(testLevel+(testPoor?', ātra':''));`:s}})};
// The same steps as for the real page, only with one more plugin and another place for the result.
const own='tools/.mobilais-build.mjs';
fs.writeFileSync(own,put(fs.readFileSync('tools/build.mjs','utf8'),[['plugins:[data]','plugins:[globalThis.mobileTest,data]'],["fs.writeFileSync('Priekule.html.tmp',html);",`fs.writeFileSync(${JSON.stringify(page)},html);`],["fs.renameSync('Priekule.html.tmp','Priekule.html');",'']],'build.mjs'));
try{await import(pathToFileURL(path.resolve(own)))}finally{fs.rmSync(own)}
const {shell,files}=split(fs.readFileSync(page));fs.rmSync(page);
let html=shell.toString(),sum=0,other=0;const names=new Map([...html.matchAll(/data-id="([\w-]+)"[^>]*data-files="([^" ]+)/g)].map(m=>[m[1],m[2]])),kept=[];
// Songs, voices, scenes and the pictures of Ultra are never asked for in the drive.
const unused=n=>/^src\/(?:music|film|voices|tour-voices)\//.test(n)||/^data\/materials\/priekule_/.test(n)||n.endsWith('limenis');
// A picture must carry its own name, or it cannot be published.
const kindOf=b=>b.toString('latin1',0,3)==='\xff\xd8\xff'?'.jpg':b.toString('latin1',8,12)==='WEBP'?'.webp':b.toString('latin1',1,4)==='PNG'?'.png':b.toString('latin1',0,3)==='ID3'||b[0]===255&&(b[1]&0xe6)===0xe2?'.mp3':'.bin';
for(const [url,bytes] of files){
 const id=/^\/d\/([\w-]+)(\.\w+)?$/.exec(url);
 if(!id[2]){if(unused(names.get(id[1])))continue;kept.push([id[1],kept.length+kindOf(bytes)])}
 const at='d/'+(id[2]?'x'+other++ +id[2]:kept.at(-1)[1]);fs.writeFileSync(path.join(dir,at),bytes);sum+=bytes.length;html=html.replaceAll(url+'"','./'+at+'"');
}
const script=fs.readFileSync('tools/mobilais-tests.js','utf8').replace(/<\/script/gi,'<\\/script'),version=JSON.stringify(new Date().toISOString().slice(0,10));
html=put(html,[['<meta charset="utf-8">','<meta charset="utf-8">\n<script>const FILES=new Map('+JSON.stringify(kept)+'),BUILD='+version+';'+script+'</script>']],'index.html')
 .replace(/<title>.*?<\/title>/,()=>'<title>Zīmējumu tests telefonam</title><meta name="claude:search" content="Performance test page for phones and tablets. A 3D car drives by itself through a town street for three and a half minutes while the page measures frame time with separate and joined draw calls, then shows a result to copy. In Latvian.">')
 .replace(/<link rel="?manifest[^>]*>/,'').replace(/<body[^>]*>/,m=>m+fs.readFileSync('tools/mobilais-tests.html','utf8').replace('MEGABAITI',()=>Math.round(sum/1e6)))
 .replace(/loadGame\("[^"]+"\)/,m=>'__tests.ready(()=>'+m+')');
fs.writeFileSync(path.join(dir,'index.html'),html);
console.log(dir,kept.length+' datu faili,',(sum/1e6).toFixed(1)+' MB, lapa',(html.length/1e6).toFixed(2)+' MB, lielākais fails',(Math.max(...fs.readdirSync(path.join(dir,'d')).map(f=>fs.statSync(path.join(dir,'d',f)).size))/1e6).toFixed(1)+' MB');
