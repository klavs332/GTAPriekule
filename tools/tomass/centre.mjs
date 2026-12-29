// Local export of the original scene. Adapted from tools/film.mjs.
import {build} from 'esbuild';
import {chromium} from 'playwright';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import {wallImages} from '../wall-images.mjs';
const read=p=>fs.readFileSync(p,'utf8');
const root=path.resolve(process.env.TOMASS_DIR||'.work/t1');
const output=path.join(root,'Centre.glb');
if(fs.existsSync(output))throw Error('Centre.glb jau pastāv. Izvēlies jaunu TOMASS_DIR.');
const tmp=output+'.'+process.pid+'.tmp';
fs.mkdirSync(root,{recursive:true});
const main=read('src/game.js').replace('globalThis.filmTool?.(film,','globalThis.filmTool?.(world,mode,film,');
if(!main.includes('filmTool?.(world,'))throw Error('Missing film callback');
const contents="import * as THREEset from 'three';import {GLTFExporter as SceneWriter} from 'three/addons/exporters/GLTFExporter.js';window.io3d={T:THREEset,SceneWriter};\n"+main;
// WebGL normally discards the CPU copy of high-resolution ground tiles on upload.
// Keep it for GLB textures only in this private bundle.
const keepTiles={name:'keep-ground',setup(ctx){
 ctx.onLoad({filter:/[\\/]ground\.js$/},({path:file})=>{
  const src=read(file),hook='canvas.width=canvas.height=0';
  if(!src.includes(hook))throw Error('Ground upload callback changed');
  return {contents:src.replace(hook,'/* retained for export */')};
 });
}};
const out=await build({plugins:[keepTiles],stdin:{resolveDir:path.resolve('src'),contents},define:wallImages(),bundle:true,write:false,format:'iife',target:'es2022',minify:true,loader:{'.jpg':'dataurl','.png':'dataurl','.webp':'dataurl','.hdr':'binary','.bin':'binary','.mp3':'binary','.glb':'binary'}});
const game=out.outputFiles[0].text.replace(/<\/script/gi,'<\\/script');
const html=read('src/index.html').replace('/*CSS*/',()=>read('src/style.css')).replace('/*ICON*/','').replace('/*SIZE*/',()=>game.length).replace('/*GAME*/',()=>game).replace('<!--THREE-->','');
const server=http.createServer((q,r)=>{r.setHeader('content-type','text/html; charset=utf-8');r.end(html)});
await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
let browser;
try{
 browser=await chromium.launch({executablePath:process.env.CHROME,args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required']});
 const page=await browser.newPage({viewport:{width:960,height:540}});
 page.on('pageerror',e=>console.error(e));page.on('console',m=>{if(m.type()==='log')console.log(m.text().slice(0,320))});
 await page.addInitScript(()=>{
  const raf=window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame=f=>window.filmReady?0:raf(f);
  localStorage.setItem('priekule.karjera','{"version":0,"story":2}');localStorage.setItem('priekule.pamaciba','beigta');localStorage.setItem('priekule.mute','yes');localStorage.setItem('priekule.name','Kino');
  window.filmTool=(world,mode,film,draw,parked)=>{window.filmReady={world,film,draw,parked}};
 });
 await page.exposeFunction('storeSet',(data,append)=>{
  fs.writeFileSync(tmp,Buffer.from(data,'base64'),{flag:append?'a':'wx'});
 });
 await page.goto('http://127.0.0.1:'+server.address().port+'/?pilns#aina=getza-logs');
 await page.waitForFunction(()=>window.filmReady||document.body.classList.contains('failed'),null,{timeout:300000,polling:300});
 await page.evaluate(async()=>{
  if(!window.filmReady)throw Error(document.querySelector('#status').textContent);
  const {draw,film,parked}=window.filmReady;
  for(let i=0;i<80;i++){
   film.seek(0);draw();
   if(parked())break;
   await new Promise(resolve=>setTimeout(resolve,90));
  }
  console.log('READY',parked());
 });
 await page.addScriptTag({content:read('tools/tomass/centre.js')});
 await page.evaluate(()=>window.exportSet());
 fs.renameSync(tmp,output);
 console.log(output,fs.statSync(output).size);
}finally{await browser?.close();server.close()}
