// Uztaisa ainu par attēliem vai video no īstās spēles, kadru pa kadram, ar skaņu pēc norādēm.
//   node tools/film.mjs                             visa aina: .work/film/getza-logs.mp4
//   node tools/film.mjs --aina=pie-gaismas          cita aina (tomasa-leciens, pie-gaismas, getza-logs, gravis)
//   node tools/film.mjs --aina=asas-riepas --riepas=meistars   arī nakts vai rats
//   node tools/film.mjs --t=2,5.8,13                tikai šie brīži, PNG (viena lapa: bez videokartes vairākas viena otru nosmacē)
//   node tools/film.mjs --no=12 --lidz=16 --izmers=1280x720 --lapas=4
// Iesāktu video turpina: gatavos kadrus no jauna netaisa. Pēc izmaiņām kodā --no-jauna.
// --stunda=18.5,19.4 (kopā ar --t) tos pašus brīžus parāda citā dienas laikā.
// --grafika=ultra|pilns|videjs, --aktieri=cits/actors.js ieliek citus aktierus.
import {build} from 'esbuild';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import {spawnSync} from 'node:child_process';
import {wallImages} from './wall-images.mjs';
import {engineCore} from '../src/engine-core.js';
import {specs} from '../src/specs.js';
// How long each scene is stands in its own file.
const lengths=Object.fromEntries(fs.readdirSync('src/film').filter(f=>/^scene\d+\.js$/.test(f)).map(f=>{const s=fs.readFileSync('src/film/'+f,'utf8');return [/\bid='([^']+)'/.exec(s)[1],Number(/\blength=([\d.]+)/.exec(s)[1])]}));
const opt=Object.fromEntries(process.argv.slice(2).map(a=>{const [k,...v]=a.replace(/^--/,'').split('=');return [k,v.join('=')||true]}));
const name=opt.aina||'getza-logs',FPS=24,[W,H]=(opt.izmers||'960x540').split('x').map(Number),level=opt.grafika||'pilns';
const stills=opt.t?String(opt.t).split(',').map(Number):null,from=Number(opt.no||0),to=Number(opt.lidz||lengths[name]);
if(!lengths[name]){console.error('Nav ainas '+name+'. Ir: '+Object.keys(lengths).join(', '));process.exit(1)}
const cut=opt.riepas;
if(cut&&(name!=='asas-riepas'||!['meistars','nakts','rats'].includes(cut)))throw Error('Riepu ainas varianti: meistars, nakts, rats');
const folder=path.resolve(opt.mape||path.join('.work/film',cut||'')),frames=stills?folder:path.join(folder,`${name}-${W}x${H}-${level}`);
if(opt['no-jauna'])fs.rmSync(frames,{recursive:true,force:true});fs.mkdirSync(frames,{recursive:true});
// The page is built apart from Priekule.html, so nothing else is touched.
const read=f=>fs.readFileSync(f,'utf8'),swap=opt.aktieri&&{name:'aktieri',setup(b){b.onResolve({filter:/\/actors\.js$/},()=>({path:path.resolve(opt.aktieri)}))}};
const common={define:wallImages(),bundle:true,write:false,format:'iife',target:'es2020',nodePaths:[path.resolve('node_modules')],plugins:swap?[swap]:[],loader:{'.jpg':'dataurl','.png':'dataurl','.webp':'dataurl','.hdr':'binary','.bin':'binary','.mp3':'binary','.glb':'binary'}};
const [game,mix]=(await Promise.all([build({...common,entryPoints:['src/game.js'],minify:true}),build({...common,entryPoints:['src/film/mix.js'],globalName:'filmMix'})])).map(o=>o.outputFiles[0].text.replace(/<\/script/gi,'<\\/script'));
const html=read('src/index.html').replace('/*CSS*/',()=>read('src/style.css')+'#filmSkip{display:none!important}').replace('/*ICON*/','').replace('/*SIZE*/',()=>game.length).replace('/*GAME*/',()=>game).replace('<!--THREE-->','');
const server=http.createServer((q,r)=>{r.setHeader('content-type','text/html; charset=utf-8');r.end(html)});await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
const {chromium}=createRequire(import.meta.url)('playwright');
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--disable-accelerated-2d-canvas','--autoplay-policy=no-user-gesture-required']});
const began=Date.now(),secs=()=>((Date.now()-began)/1000).toFixed(0)+' s';
async function open(){
 const page=await browser.newPage({viewport:{width:W,height:H},deviceScaleFactor:1});
 page.on('pageerror',e=>console.log('KĻŪDA '+e.message));page.on('console',m=>{if(['error','warning'].includes(m.type())&&!/GPU stall|swiftshader|favicon|toNonIndexed|not a property/i.test(m.text()))console.log(m.text().slice(0,600))});
 // The loop of the game ends as soon as the tool has the scene.
 await page.addInitScript(()=>{const raf=window.requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>window.filmReady?0:raf(f);localStorage.setItem('priekule.karjera','{"version":0,"story":2}');localStorage.setItem('priekule.pamaciba','beigta');localStorage.setItem('priekule.mute','yes');localStorage.setItem('priekule.name','Kino');
  window.filmTool=(film,draw,parked)=>{window.filmReady=film;window.filmParked=parked;window.filmDraw=t=>{film.seek(t);draw()}}});
 await page.goto(`http://127.0.0.1:${server.address().port}/?${level}${cut?'&riepas='+cut:''}#aina=${name}`);
 await page.waitForFunction(()=>window.filmReady||document.body.classList.contains('failed'),null,{timeout:Number(opt.gaida||300)*1000,polling:300});
 if(await page.evaluate(()=>!window.filmReady))throw Error(await page.textContent('#status'));
 await page.evaluate(()=>{document.getElementById('load').hidden=true;window.filmDraw(0)});
 // The other cars are built a little in every picture and stay hidden until their shaders are ready (peers.js).
 const since=Date.now();while(!await page.evaluate(()=>{window.filmDraw(0);return window.filmParked()})){
  if(Date.now()-since>90000){console.log('UZMANĪBU: cits auto vēl nav gatavs, bildēs tā nebūs');break}
  await page.waitForTimeout(100)}
 return page;
}
async function shoot(page,t,file,hour){await page.evaluate(([t,h])=>{window.filmReady.clock=h;window.filmDraw(t);if(h)window.filmDraw(t)},[t,hour]);await page.screenshot({path:file+'.tmp',type:'png',timeout:240000});fs.renameSync(file+'.tmp',file)}
const hours=opt.stunda?String(opt.stunda).split(',').map(Number):[undefined];
const jobs=stills?hours.flatMap(h=>stills.map(t=>[t,path.join(frames,name+(h?'-st'+h:'')+'-'+t.toFixed(2)+'.png'),h])):Array.from({length:Math.round((to-from)*FPS)},(_,i)=>{const n=Math.round(from*FPS)+i;return [n/FPS+1e-4,path.join(frames,String(n).padStart(5,'0')+'.png')]}).filter(([,f])=>!fs.existsSync(f));
const all=jobs.length,count=Math.max(1,Math.min(Number(opt.lapas||(stills?1:3)),all||1));let sound=null,blips=[],ready=0;
await Promise.all(Array.from({length:count},async(_,k)=>{
 const page=await open();if(!k)console.log('ielādēts '+secs());
 if(!k&&!stills){
  blips=await page.evaluate(()=>{const s=window.filmReady.scene;return s.id==='getza-logs'?Array.from({length:Math.ceil(s.length*100)},(_,i)=>s.pedal(i/100)):[]});
  await page.addScriptTag({content:mix});
  sound=Buffer.from(await page.evaluate(async()=>{
   const scene=window.filmReady.scene,rate=48000,ctx=new OfflineAudioContext(2,rate*scene.length,rate),limit=ctx.createDynamicsCompressor(),bus=ctx.createGain();
   limit.threshold.value=-13;limit.knee.value=8;limit.ratio.value=5;limit.release.value=.18;bus.gain.value=.68;bus.connect(limit).connect(ctx.destination); // as in audio.js
   filmMix.schedule(ctx,bus,await filmMix.decode(ctx,scene.clips),scene,0,0);
   const out=await ctx.startRendering(),L=out.getChannelData(0),R=out.getChannelData(1),pcm=new Int16Array(L.length*2);
   for(let i=0;i<L.length;i++){pcm[2*i]=Math.max(-1,Math.min(1,L[i]))*32767;pcm[2*i+1]=Math.max(-1,Math.min(1,R[i]))*32767}
   const b=new Uint8Array(pcm.buffer);let s='';for(let i=0;i<b.length;i+=32768)s+=String.fromCharCode(...b.subarray(i,i+32768));return btoa(s);
  }),'base64');
 }
 for(let job;job=jobs.shift();){await shoot(page,...job);if(++ready%48===0)console.log(ready+' / '+all+'  '+secs())}
 await page.close();
}));
await browser.close();server.close();
/** The Getz on the video, only where it stands with its engine running: the engine of the game, steady but for the player's one blip. In the game it is the live one. */
function motor(blips,seconds){
 const SR=48000,spec=specs.getz,core=engineCore(SR,spec),out=new Float32Array(SR*seconds),idle=spec.engine.idle;let rpm=idle,low=0;
 Object.assign(core.want,{rpm,load:0,boost:0,fuel:1});core.reset();core.render(new Float32Array(SR/2),0,SR/2);
 for(let i=0;i<out.length;i+=48){const gas=blips[Math.min(blips.length-1,Math.floor(i/SR*100))]||0;rpm+=((idle+gas*4600)-rpm)*(gas>.02?.0075:.0032);Object.assign(core.want,{rpm,load:gas});core.render(out,i,Math.min(48,out.length-i))}
 let sum=0;for(let i=0;i<SR*5;i++)sum+=out[i]**2;const level=.022/Math.sqrt(sum/(SR*5));
 for(let i=0;i<out.length;i++){low+=(out[i]*level-low)*.11;out[i]=low*1.5} // heard through the bulkhead
 return out;
}
if(stills)console.log(all+' attēli mapē '+frames+', '+secs());
else{
 const pcm=path.join(frames,'skana.pcm'),out=path.join(folder,name+(opt.no||opt.lidz?`-${from}-${to}`:'')+'.mp4');if(blips.length){const run=motor(blips,Math.ceil(lengths[name]));for(let i=0;i<run.length&&i*4+3<sound.length;i++)for(const k of [0,2])sound.writeInt16LE(Math.max(-32768,Math.min(32767,Math.round(sound.readInt16LE(i*4+k)+run[i]*32767))),i*4+k)}
 fs.writeFileSync(pcm,sound);
 const r=spawnSync('ffmpeg',['-y','-loglevel','error','-framerate',FPS,'-start_number',Math.round(from*FPS),'-i',path.join(frames,'%05d.png'),'-f','s16le','-ar','48000','-ac','2','-ss',from,'-i',pcm,'-t',to-from,'-c:v','libx264','-preset','medium','-crf','17','-pix_fmt','yuv420p','-c:a','aac','-b:a','192k','-movflags','+faststart',out].map(String),{encoding:'utf8'});
 if(r.status)throw Error(r.stderr||String(r.error));console.log(out+', '+all+' jauni kadri, '+secs());
}
