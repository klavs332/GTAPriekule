// Uztaisa ainu par attēliem vai video no īstās spēles, kadru pa kadram, ar skaņu pēc norādēm.
//   node tools/film.mjs --turi                      ielādē pilsētu un patur to vaļā (vienreiz, ap 3 min, palaid fonā)
//   node tools/film.mjs --aina=pie-gaismas --t=2,5.8,13        tikai šie brīži, PNG un viena kopējā lapa
//   node tools/film.mjs --aina=pie-gaismas --lapa=12           visa aina 12 vienādos soļos vienā lapā
//   node tools/film.mjs --aina=pie-gaismas                     video .work/film/pie-gaismas.mp4
//   node tools/film.mjs --no=12 --lidz=16 --izmers=1280x720 --lapas=4
//   node tools/film.mjs --aizver                    aizver turēto pilsētu
// Kad pilsēta ir turēta, ainas, aktieru, puppet.js, kit.js un lietu izmaiņas redz pēc dažām sekundēm: aina iemainās uz vietas, arī no
// citas darba mapes. Pilsēta jāielādē no jauna (--turi) tikai tad, ja mainās kods ārpus src/film vai player.js, grade.js, mix.js.
// Iesāktu video turpina: gatavos kadrus no jauna netaisa. Pēc izmaiņām kodā --no-jauna.
// Bez turētas pilsētas tas apstājas: --bez-turetas ielādē visu pats (90 s, 4 GB). --grafika=ultra|pilns|videjs. Tikai aktierus vēl ātrāk rāda tools/studija.mjs.
import {build,stop} from 'esbuild';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {ARGS,chromium,common,keep,keptTown,options,outside,safe,sceneBundle,sceneFiles,sheet,turn} from './film-lib.mjs';
import {engineCore} from '../src/engine-core.js';
import {specs} from '../src/specs.js';
const scenes=sceneFiles(),opt=options(),name=opt.aina||'getza-logs',FPS=24,[W,H]=(opt.izmers||'960x540').split('x').map(Number),level=opt.grafika||'pilns';
if(!scenes[name]){console.error('Nav ainas '+name+'. Ir: '+Object.keys(scenes).join(', '));process.exit(1)}
const {length}=scenes[name],place='starts',from=Number(opt.no||0),to=Number(opt.lidz||length);
const steps=n=>Array.from({length:n},(_,i)=>+(from+(to-from)*(i+.5)/n).toFixed(2));
const stills=opt.t?String(opt.t).split(',').map(Number):opt.lapa?steps(opt.lapa===true?12:Number(opt.lapa)):null;
const began=Date.now(),secs=()=>((Date.now()-began)/1000).toFixed(0)+' s',read=f=>fs.readFileSync(f,'utf8');

/** Opens the game itself on a server of its own. The page is built apart from Priekule.html, so nothing else is touched. */
async function town(args=ARGS){
 const game=safe((await build({...common(),stdin:{contents:outside()+"import './game.js';",resolveDir:path.resolve('src')},minify:true})).outputFiles[0].text);
 await stop(); // it would keep a gigabyte
 const html=read('src/index.html').replace('/*CSS*/',()=>read('src/style.css')+'#filmSkip{display:none!important}').replace('/*ICON*/','').replace('/*SIZE*/',()=>game.length).replace('/*GAME*/',()=>game).replace('<!--THREE-->','');
 const server=http.createServer((q,r)=>{if(q.url!=='/'&&!q.url.startsWith('/?'))return r.writeHead(404).end();r.setHeader('content-type','text/html; charset=utf-8');r.end(html)});await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
 return {server,browser:await chromium.launch({args}),url:`http://127.0.0.1:${server.address().port}/?${level}#aina=${name}`};
}
async function open({browser,url}){
 const page=await (browser.contexts()[0]||await browser.newContext({viewport:{width:W,height:H},deviceScaleFactor:1})).newPage();
 listen(page);
 // The loop of the game ends as soon as the tool has the scene.
 await page.addInitScript(()=>{const raf=window.requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>window.filmReady?0:raf(f);localStorage.setItem('priekule.karjera','{"version":0,"story":2}');localStorage.setItem('priekule.pamaciba','beigta');localStorage.setItem('priekule.mute','yes');localStorage.setItem('priekule.name','Kino');
  window.filmTool=(film,draw,stand)=>{window.filmReady=film;window.filmStand=stand;window.filmDraw=t=>{film.seek(t);draw()}}});
 await page.goto(url);
 await page.waitForFunction(()=>window.filmReady||document.body.classList.contains('failed'),null,{timeout:300000,polling:300});
 if(await page.evaluate(()=>!window.filmReady))throw Error(await page.textContent('#status'));
 await page.evaluate(()=>{document.getElementById('load').hidden=true;window.filmDraw(0)});
 return page;
}
function listen(page){page.on('pageerror',e=>console.log('KĻŪDA '+(e.stack||e.message).split('\n').slice(0,4).join(' ').slice(0,600)));page.on('console',m=>{if(['error','warning'].includes(m.type())&&!/GPU stall|swiftshader|favicon|toNonIndexed|not a property|WebSocket|Failed to load resource|Multiple instances/i.test(m.text()))console.log(m.text().slice(0,600))})}

if(opt.aizver){const had=await keptTown(place);if(had)process.kill(had.pid);keep(place,null);process.exit(0)}
if(opt.turi){
 const old=await keptTown(place);if(old){process.kill(old.pid);keep(place,null)}
 const port=9400+Math.floor(Math.random()*500),t=await town([...ARGS,`--remote-debugging-port=${port}`,'--remote-debugging-address=127.0.0.1']);
 await open(t);keep(place,{pid:process.pid,port,folder:process.cwd(),level});console.log(`Pilsēta (${place}) ir vaļā, ${secs()}`);
 const end=()=>{keep(place,null);t.browser.close().finally(()=>process.exit(0))};process.on('SIGTERM',end);process.on('SIGINT',end);t.browser.on('disconnected',end);
 await new Promise(()=>{});
}

const folder=path.resolve(opt.mape||'.work/film'),frames=stills?folder:path.join(folder,`${name}-${W}x${H}-${level}`);
if(opt['no-jauna']&&!stills)fs.rmSync(frames,{recursive:true,force:true});fs.mkdirSync(frames,{recursive:true});
async function shoot(page,t,file){await page.evaluate(t=>window.filmDraw(t),t);await page.screenshot({path:file+'.tmp',type:'png',timeout:240000});fs.renameSync(file+'.tmp',file)}
const jobs=stills?stills.map(t=>[t,path.join(frames,name+'-'+t.toFixed(2)+'.png')]):Array.from({length:Math.round((to-from)*FPS)},(_,i)=>{const n=Math.round(from*FPS)+i;return [n/FPS+1e-4,path.join(frames,String(n).padStart(5,'0')+'.png')]}).filter(([,f])=>!fs.existsSync(f));
const all=jobs.length,shots=jobs.slice();let sound=null,blips=[],ready=0;
async function record(page){
 blips=await page.evaluate(()=>{const s=window.filmReady.scene;return s.id==='getza-logs'?Array.from({length:Math.ceil(s.length*100)},(_,i)=>s.pedal(i/100)):[]});
 await page.addScriptTag({content:safe((await build({...common(),entryPoints:['src/film/mix.js'],globalName:'filmMix'})).outputFiles[0].text)});
 sound=Buffer.from(await page.evaluate(async()=>{
  const scene=window.filmReady.scene,rate=48000,ctx=new OfflineAudioContext(2,rate*scene.length,rate),limit=ctx.createDynamicsCompressor(),bus=ctx.createGain();
  limit.threshold.value=-13;limit.knee.value=8;limit.ratio.value=5;limit.release.value=.18;bus.gain.value=.68;bus.connect(limit).connect(ctx.destination); // as in audio.js
  filmMix.schedule(ctx,bus,await filmMix.decode(ctx,scene.clips),scene,0,0);
  const out=await ctx.startRendering(),L=out.getChannelData(0),R=out.getChannelData(1),pcm=new Int16Array(L.length*2);
  for(let i=0;i<L.length;i++){pcm[2*i]=Math.max(-1,Math.min(1,L[i]))*32767;pcm[2*i+1]=Math.max(-1,Math.min(1,R[i]))*32767}
  const b=new Uint8Array(pcm.buffer);let s='';for(let i=0;i<b.length;i+=32768)s+=String.fromCharCode(...b.subarray(i,i+32768));return btoa(s);
 }),'base64');
}
async function work(page,first){
 if(first&&!stills)await record(page);
 for(let job;job=jobs.shift();){await shoot(page,...job);if(++ready%48===0)console.log(ready+' / '+all+'  '+secs())}
}
const had=opt['bez-turetas']?null:await keptTown(place);let browser,close;
if(had){
 const {page}=had,free=await turn(place);browser=had.browser;listen(page);
 await page.setViewportSize({width:W,height:H});
 await page.evaluate(await sceneBundle(name,scenes[name]));
 await page.evaluate(async()=>{window.filmStand(window.filmScene.id);await window.filmReady.swap(window.filmScene);for(let i=0;i<12;i++){window.filmDraw(0);await new Promise(ok=>setTimeout(ok))}}); // the grass and the houses of the place come in little by little
 console.log('iemainīta '+secs());close=async()=>{free();await browser.close()}; // only lets go of it
 await work(page,true);
}else{
 if(!opt['bez-turetas']){console.error(`Pilsēta (${place}) nav turēta vai neatbild. Palaid fonā: node tools/film.mjs --turi, vai šo pašu ar --bez-turetas (ap 90 s un 4 GB atmiņas)`);process.exit(1)}
 const t=await town(),count=Math.max(1,Math.min(Number(opt.lapas||(stills?1:3)),all||1));browser=t.browser;close=async()=>{await browser.close();t.server.close()};
 await Promise.all(Array.from({length:count},async(_,k)=>{const page=await open(t);if(!k)console.log('ielādēts '+secs());await work(page,!k);await page.close()}));
}
if(stills){
 const wide=Math.min(4,shots.length),rows=[];for(let i=0;i<shots.length;i+=wide)rows.push(shots.slice(i,i+wide).map(([t,file])=>({file,text:name+' '+t.toFixed(2)+' s'})));
 console.log('kopā: '+await sheet(browser,rows,path.join(folder,name+'-lapa.jpg'),{wide:Math.min(640,W)}));
}
await close();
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
 const pcm=path.join(frames,'skana.pcm'),out=path.join(folder,name+(opt.no||opt.lidz?`-${from}-${to}`:'')+'.mp4');if(blips.length){const run=motor(blips,Math.ceil(length));for(let i=0;i<run.length&&i*4+3<sound.length;i++)for(const k of [0,2])sound.writeInt16LE(Math.max(-32768,Math.min(32767,Math.round(sound.readInt16LE(i*4+k)+run[i]*32767))),i*4+k)}
 fs.writeFileSync(pcm,sound);
 const r=spawnSync('ffmpeg',['-y','-loglevel','error','-framerate',FPS,'-start_number',Math.round(from*FPS),'-i',path.join(frames,'%05d.png'),'-f','s16le','-ar','48000','-ac','2','-ss',from,'-i',pcm,'-t',to-from,'-c:v','libx264','-preset','medium','-crf','17','-pix_fmt','yuv420p','-c:a','aac','-b:a','192k','-movflags','+faststart',out].map(String),{encoding:'utf8'});
 if(r.status)throw Error(r.stderr||String(r.error));console.log(out+', '+all+' jauni kadri, '+secs());
}
process.exit(0);
