import fs from 'node:fs';
import {build} from 'esbuild';
const out=await build({entryPoints:['src/compare.js'],bundle:true,loader:{'.bin':'binary'},format:'esm',platform:'node',write:false});
const {views,comparisonLink}=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].contents).toString('base64'));
const files=['Aizputes','Top','Depo','Darza','Liepajas','Stacija','Kulturas','Zviedru-varti'];
if(files.length!==views.length)throw Error('Katrai vietai vajadzīgs spēles attēls');
const data=views.map(([name,,,,embed],i)=>({
 name,embed,link:comparisonLink(i),pic:'data:image/png;base64,'+fs.readFileSync(files[i]+'.png').toString('base64')
}));
const html=fs.readFileSync('src/compare.html','utf8').replace('/*DATA*/',()=>JSON.stringify(data));
fs.writeFileSync('Salidzini.html',html);
console.log('Salidzini.html',Buffer.byteLength(html),'bytes');
