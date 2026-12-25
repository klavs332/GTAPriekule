import {build} from 'esbuild';
import fs from 'node:fs';
import {wallImages} from './wall-images.mjs';
const read=file=>fs.readFileSync(file,'utf8');
const out=await build({entryPoints:['src/game.js'],define:wallImages(),bundle:true,loader:{'.jpg':'dataurl','.hdr':'binary','.bin':'binary','.mp3':'binary'},format:'iife',platform:'browser',minify:true,target:'es2020',write:false,legalComments:'inline'});
const game=out.outputFiles[0].text.replace(/<\/script/gi,'<\\/script');
const html=read('src/index.html')
.replace('/*CSS*/',()=>read('src/style.css'))
.replace('/*ICON*/',()=>fs.readFileSync('data/icon.png').toString('base64'))
.replace('/*SIZE*/',()=>game.length)
.replace('/*GAME*/',()=>game)
.replace('<!--THREE-->',()=>'<!-- '+read('node_modules/three/LICENSE')+' -->');
fs.writeFileSync('Priekule.html.tmp',html);
fs.renameSync('Priekule.html.tmp','Priekule.html');
console.log('Priekule.html',Buffer.byteLength(html),'bytes');


