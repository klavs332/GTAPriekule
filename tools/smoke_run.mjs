// Runs .work/smoke.html in headless Chrome, one page at a time and at low priority.
// node tools/smoke_run.mjs            all of them: summer and winter in full, then the others three at a time
// node tools/smoke_run.mjs "#test"    only one of them; SMOKE_LIMIT sets the seconds allowed
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import {spawn} from 'node:child_process';
import {turn} from './rinda.mjs';
const chrome=[process.env.CHROME,'C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(p=>p&&fs.existsSync(p));
const load=(file,fast)=>fs.readFileSync(file,'utf8').replace("function finish(report){","function finish(report){fetch('/report',{method:'POST',body:report});")
  // Without a graphics card a frame takes seconds. SMOKE_FAST=1 draws only the first few, everything else is still calculated.
  .replace('<script>',()=>fast?`<script>{const P=WebGL2RenderingContext.prototype;let n=0;
   for(const k of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced','clear','generateMipmap','blitFramebuffer']){const f=P[k];P[k]=function(...a){if(k==='clear')n++;if(n<12)return f.apply(this,a)}}}</script><script>`:'<script>');
async function run(query,fast=!!process.env.SMOKE_FAST){
  const page=load(query.endsWith('#misija')?'.work/smoke-misija.html':query.endsWith('#karjera')?'.work/smoke-karjera.html':query.endsWith('#izputejs')?'.work/smoke-izputejs.html':query.endsWith('#boss')?'.work/smoke-boss.html':query.endsWith('#pults')?'.work/smoke-pults.html':'.work/smoke.html',fast);
  const profile=fs.mkdtempSync(path.join(os.tmpdir(),'priekule-smoke-')),started=Date.now();
  let child,server;
  const report=await new Promise(resolve=>{
    server=http.createServer((req,res)=>{
      if(req.url==='/report'){let s='';req.on('data',d=>s+=d);req.on('end',()=>{res.end();resolve(s)})}
      else if(req.url.startsWith('/page')){res.setHeader('content-type','text/html; charset=utf-8');res.end(page)}
      else{res.statusCode=404;res.end()}
    }).listen(0,'127.0.0.1',()=>{
      child=spawn(chrome,['--headless=new','--no-first-run','--use-angle=d3d11','--ignore-gpu-blocklist','--window-size=1280,760','--user-data-dir='+profile,`http://127.0.0.1:${server.address().port}/page${query}`],{stdio:'ignore'});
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
if(process.argv[2])ok=await run(process.argv[2]);
else{
  // Summer and winter are drawn in full, one at a time. The rest check the rules of the game: they draw
  // only their first pictures, which leaves the graphics card free, so three can run at once.
  for(const q of ['#test','?ziema#snow'])ok=await run(q)&&ok;
  const rest=['#boss','#pults','#karjera','#misija','#sture','#izputejs'];
  await Promise.all([1,2,3].map(async()=>{while(rest.length){const good=await run(rest.shift(),true);ok&&=good}}));
}
process.exit(ok?0:1);
