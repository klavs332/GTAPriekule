import fs from 'node:fs';
import {build} from 'esbuild';
const out=await build({entryPoints:['src/compare.js'],bundle:true,loader:{'.bin':'binary'},format:'esm',platform:'node',write:false});
const {views,mapsLink}=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].contents).toString('base64'));
const files=['Aizputes','Top','Depo','Darza','Liepajas','Stacija','Kulturas'];
const data=views.map(([name,x,z,head,embed],i)=>({
 name,embed,link:mapsLink(x,z,head),pic:'data:image/png;base64,'+fs.readFileSync(files[i]+'.png').toString('base64')
}));
const html=fs.readFileSync('src/compare.html','utf8').replace('/*DATA*/',()=>JSON.stringify(data));
fs.writeFileSync('Salidzini.html',html);
console.log('Salidzini.html',Buffer.byteLength(html),'bytes');
