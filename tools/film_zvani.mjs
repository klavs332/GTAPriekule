// Uztaisa no jauna sacīkšu videozvanu bildes src/film/frames/zvans-*.jpg no ainām failā film_calls.js: 12 kadri sekundē, 8 rindā.
//   node tools/film_zvani.mjs [gatis|tomass] [--klips=g_iet] [--mape=.work/zvani]
// Vajag turētu pilsētu (node tools/film.mjs --turi). Palaid, kad mainās Gata vai Tomasa seja, āda vai mati.
import fs from 'node:fs';
import path from 'node:path';
import {keptTown,options,sceneBundle,turn} from './film-lib.mjs';
const [FPS,ROW,WIDE,HIGH]=/FPS=(\d+),ROW=(\d+),WIDE=(\d+),HIGH=(\d+)/.exec(fs.readFileSync('src/calls.js','utf8')).slice(1).map(Number);
const opt=options(),who=process.argv.slice(2).filter(a=>!a.startsWith('--')),out=opt.mape||'src/film/frames',had=await keptTown('starts');fs.mkdirSync(out,{recursive:true});
if(!had){console.error('Pilsēta nav turēta: node tools/film.mjs --turi');process.exit(1)}
const free=await turn('starts'),{page,browser}=had;page.on('pageerror',e=>console.log('KĻŪDA '+e.message));
await page.setViewportSize({width:WIDE*4,height:HIGH*4});
for(const name of who.length?who:['gatis','tomass']){
 await page.evaluate(await sceneBundle('zvans-'+name,{file:'tools/film_calls.js',list:'calls'}));
 const parts=await page.evaluate(async name=>{window.filmStand(window.filmScene.id);await window.filmReady.swap(window.filmScene);window.filmDraw(0);return window.filmModule.begins(name)},name);
 for(const {clip,from,length} of parts.filter(p=>!opt.klips||p.clip===opt.klips)){
  const n=Math.ceil((length+.25)*FPS),shots=[]; // as calls.js counts them
  for(let i=0;i<n;i++){await page.evaluate(t=>window.filmDraw(t),from+i/FPS);shots.push((await page.screenshot({type:'png'})).toString('base64'))}
  const jpg=await page.evaluate(async({shots,WIDE,HIGH,ROW})=>{
   const c=document.createElement('canvas');c.width=WIDE*ROW;c.height=HIGH*Math.ceil(shots.length/ROW);const g=c.getContext('2d');g.imageSmoothingQuality='high';g.fillRect(0,0,c.width,c.height);
   for(const [i,s] of shots.entries()){const b=await createImageBitmap(await (await fetch('data:image/png;base64,'+s)).blob(),{resizeWidth:WIDE,resizeHeight:HIGH,resizeQuality:'high'});g.drawImage(b,i%ROW*WIDE,Math.floor(i/ROW)*HIGH)}
   return c.toDataURL('image/jpeg',.82).split(',')[1];
  },{shots,WIDE,HIGH,ROW});
  const file=path.join(out,`zvans-${clip}.jpg`);fs.writeFileSync(file,Buffer.from(jpg,'base64'));console.log(file,n+' kadri',(fs.statSync(file).size/1024).toFixed(0)+' kB');
 }
}
free();await browser.close();process.exit(0);
