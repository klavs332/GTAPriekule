// Runs .work/smoke.html in headless Chrome at low priority, one page at a time unless --reize asks for more.
// node tools/smoke_run.mjs            summer, winter, December morning and errands
// node tools/smoke_run.mjs "#test"    only one of them; SMOKE_LIMIT sets the seconds allowed
// node tools/smoke_run.mjs --reize=3 "#test" "#boss"   several pages at once, for GitHub's machines without a graphics card
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import {spawn} from 'node:child_process';
import {split} from '../server/server.mjs';
import {turn} from './rinda.mjs';
const chrome=[process.env.CHROME,'C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','/opt/pw-browsers/chromium'].find(p=>p&&fs.existsSync(p));
const load=file=>fs.readFileSync(file,'utf8').replace("function finish(report){","function finish(report){fetch('/report',{method:'POST',body:report});")
  // Without a graphics card a frame takes seconds. SMOKE_FAST=1 draws only the first few, everything else is still calculated.
  .replace('<script>',()=>process.env.SMOKE_FAST?`<script>{const P=WebGL2RenderingContext.prototype;let n=0;window.undrawn=true;
   for(const k of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced','clear','generateMipmap','blitFramebuffer']){const f=P[k];P[k]=function(...a){if(k==='clear')n++;if(n<12)return f.apply(this,a)}}}</script><script>`:'<script>');
// GitHub's Linux machines have no graphics card: Chrome draws there with the processor.
// The textures painted on 2D canvases would also go through the emulated card, and loading waited 20 s for them.
const gpu=process.platform==='win32'?['--use-angle=d3d11','--ignore-gpu-blocklist']:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox','--disable-dev-shm-usage','--disable-accelerated-2d-canvas'];
async function run(query){
  const page=load(query.endsWith('#riepas')?'.work/smoke-riepas.html':query.endsWith('#garazas')?'.work/smoke-garazas.html':query.endsWith('#sakums')?'.work/smoke-sakums.html':query.endsWith('#krasotava')?'.work/smoke-krasotava.html':query.endsWith('#misija')?'.work/smoke-misija.html':query.endsWith('#karjera')?'.work/smoke-karjera.html':query.endsWith('#izputejs')?'.work/smoke-izputejs.html':query.endsWith('#kompresors')?'.work/smoke-kompresors.html':query.endsWith('#stage2')?'.work/smoke-stage2.html':query.endsWith('#boss')?'.work/smoke-boss.html':query.endsWith('#placis')?'.work/smoke-placis.html':query.endsWith('#darbs')?'.work/smoke-darbs.html':query.endsWith('#pults')?'.work/smoke-pults.html':'.work/smoke.html');
  // One page runs whole, as from a disk. The others come in parts, as from the game server.
  const apart=query==='#test'?null:split(Buffer.from(page));
  if(!apart&&query!=='#test')throw Error('The page does not come apart: see split in server/server.mjs');
  const profile=fs.mkdtempSync(path.join(os.tmpdir(),'priekule-smoke-')),started=Date.now();
  let child,server;
  const report=await new Promise(resolve=>{
    server=http.createServer((req,res)=>{
      if(req.url==='/report'){let s='';req.on('data',d=>s+=d);req.on('end',()=>{res.end();resolve(s)})}
      else if(req.url.startsWith('/page')){res.setHeader('content-type','text/html; charset=utf-8');res.end(apart?apart.shell:page)}
      else if(apart?.files.has(req.url)){res.setHeader('content-type',req.url.endsWith('.js')?'text/javascript; charset=utf-8':'application/octet-stream');res.end(apart.files.get(req.url))}
      else{res.statusCode=404;res.end()}
    }).listen(0,'127.0.0.1',()=>{
      child=spawn(chrome,['--headless=new','--no-first-run',...gpu,'--window-size=1280,760','--user-data-dir='+profile,`http://127.0.0.1:${server.address().port}/page${query}`],{stdio:'ignore'});
      try{os.setPriority(child.pid,os.constants.priority.PRIORITY_BELOW_NORMAL)}catch{}
      child.on('error',e=>resolve(String(e)));
    });
    setTimeout(()=>resolve('TIMEOUT'),Number(process.env.SMOKE_LIMIT||180)*1000).unref();
  });
  child?.kill();server.closeAllConnections?.();server.close();
  await new Promise(r=>setTimeout(r,400));
  try{fs.rmSync(profile,{recursive:true,force:true,maxRetries:5,retryDelay:200})}catch{}
  console.log(query,report,((Date.now()-started)/1000).toFixed(1)+' s');
  return report==='PASSED';
}
let ok=true;
await turn();
// The paint shop goes along with Stage 2 and the story of the beginning with the errands. The garages go along with the
// straight pipe and the tyres with the compressor. The start page is the longest one, so only the first boss goes with it,
// and his car lot goes with the winter: with the errands and the gamepad the start page ran out of time.
const along={'#sture':'?ios17','?ziema#snow':['#placis','?decembris#december','?xbox&atrs'],'#boss':['?sakumlapa','?xbox=1&atrs=1'],'#stage2':['#krasotava','#darbs'],'#misija':'#sakums','#izputejs':'#garazas','#kompresors':'#riepas','#pults':['?xbox','?xbox&istaba=DRAUGI']},args=process.argv.slice(2),atOnce=args.find(a=>a.startsWith('--')),asked=args.filter(a=>a!==atOnce);
if(atOnce&&!/^--reize=[1-9]$/.test(atOnce)){console.error('Lietošana: node tools/smoke_run.mjs --reize=3 "#test" "#boss"');process.exit(1)}
const list=asked.length?asked.flatMap(q=>[q].concat(along[q]||[])):['#test','?ziema#snow','?decembris#december','#misija','#sakums','#karjera','#boss','#placis','#darbs','#izputejs','#garazas','#kompresors','#riepas','#stage2','#krasotava','#pults','?sakumlapa','?xbox','?xbox&istaba=DRAUGI','?xbox&atrs','?xbox=1&atrs=1','?ios17','#sture'];
await Promise.all(Array.from({length:+atOnce?.slice(8)||1},async()=>{while(list.length)ok=await run(list.shift())&&ok}));
process.exit(ok?0:1);
