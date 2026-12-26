import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {build} from 'esbuild';
const out=await build({entryPoints:['src/compare.js'],bundle:true,loader:{'.bin':'binary'},format:'esm',platform:'node',write:false});
const {views,comparisonLink}=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].contents).toString('base64'));
// The repository contains the original eight landmark stills. Pass the
// directory of fresh v0.png … v68.png renders for the full street tour.
const render=process.argv[2]==='--render';
const dir=render?'.work/skati':process.argv[2];
if(render){
 const shots=views.map((_,i)=>'name=v'+i+'&view='+i+'&w=1160&h=736');
 execFileSync(process.execPath,['tools/shot.mjs','tools/scenes.js',dir,...shots],{
   stdio:'inherit',env:{SHOT_LIMIT:'1800',...process.env}
 });
}
const files=dir?views.map((_,i)=>path.join(dir,'v'+i)):
 ['Aizputes','Top','Depo','Darza','Liepajas','Stacija','Kulturas','Zviedru-varti'].map(f=>'bildes/'+f);
const data=files.map((file,i)=>{
 const [name,,,,embed]=views[i];
 return {name,embed,link:comparisonLink(i),pic:'data:image/png;base64,'+fs.readFileSync(file+'.png').toString('base64')};
});
const html=fs.readFileSync('src/compare.html','utf8').replace('/*DATA*/',()=>JSON.stringify(data));
fs.writeFileSync('Salidzini.html',html);
console.log('Salidzini.html',Buffer.byteLength(html),'bytes');
