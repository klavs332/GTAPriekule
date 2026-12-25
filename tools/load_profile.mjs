// Where does the first start go? node tools/load_profile.mjs ["?ziema&viegls"]
// Uses a readable build, a clean browser profile and the CPU profiler.
import {build} from 'esbuild';
import {spawn} from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import {wallImages} from './wall-images.mjs';
const query=process.argv[2]||'?viegls',sleep=ms=>new Promise(r=>setTimeout(r,ms));
const out=await build({entryPoints:['src/game.js'],define:wallImages(),bundle:true,loader:{'.jpg':'dataurl','.hdr':'binary','.bin':'binary','.mp3':'binary'},format:'iife',platform:'browser',target:'es2020',write:false});
const html=fs.readFileSync('src/index.html','utf8').replace('/*CSS*/',()=>fs.readFileSync('src/style.css','utf8')).replace('/*GAME*/',()=>out.outputFiles[0].text.replace(/<\/script/gi,'<\\/script'));
const server=http.createServer((q,r)=>{r.setHeader('content-type','text/html; charset=utf-8');r.end(html)});await new Promise(r=>server.listen(0,'127.0.0.1',r));
const profile=fs.mkdtempSync(path.join(os.tmpdir(),'priekule-load-'));
// Without a graphics card, as on Linux, the processor also draws: the times of shaders and pictures say little there.
const gpu=process.platform==='win32'?['--use-angle=d3d11','--ignore-gpu-blocklist']:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox','--disable-dev-shm-usage','--disable-accelerated-2d-canvas'];
const child=spawn(process.env.CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless=new','--no-first-run','--remote-debugging-port=0',...gpu,'--window-size=900,500','--user-data-dir='+profile,'about:blank'],{stdio:['ignore','ignore','pipe']});
const end=async()=>{child.kill();server.closeAllConnections();server.close();await sleep(500);try{fs.rmSync(profile,{recursive:true,force:true,maxRetries:5,retryDelay:200})}catch{}process.exit()};
setTimeout(()=>{console.log('TIMEOUT');end()},Number(process.env.LIMIT||60)*1000).unref();
const address=await new Promise(ok=>{let s='';child.stderr.on('data',d=>{s+=d;const m=/ws:\/\/\S+/.exec(s);if(m)ok(m[0])})});
const ws=new WebSocket(address);await new Promise(r=>ws.onopen=r);
let id=0;const calls=new Map();ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id)calls.get(m.id)(m.result)};
const call=(method,params={},sessionId)=>new Promise(ok=>{calls.set(++id,ok);ws.send(JSON.stringify({id,method,params,sessionId}))});
const {targetId}=await call('Target.createTarget',{url:'about:blank'}),{sessionId}=await call('Target.attachToTarget',{targetId,flatten:true});
const c=(m,p)=>call(m,p,sessionId);
await c('Profiler.enable');await c('Profiler.setSamplingInterval',{interval:2000});await c('Profiler.start');
const t0=Date.now();await c('Page.navigate',{url:'http://127.0.0.1:'+server.address().port+'/'+query});
for(;;){const r=await c('Runtime.evaluate',{expression:"document.getElementById('load')?.hidden===true",returnByValue:true});if(r?.result?.value)break;await sleep(100)}
console.log(query,'ready in',((Date.now()-t0)/1000).toFixed(1),'s');
const {profile:p}=await c('Profiler.stop'),nodes=new Map(p.nodes.map(n=>[n.id,{...n,self:0}]));
p.samples.forEach((s,i)=>nodes.get(s).self+=p.timeDeltas[i]/1000);
for(const n of nodes.values())for(const k of n.children||[])nodes.get(k).parent=n;
const self=new Map(),total=new Map(),name=n=>n.callFrame.functionName||'('+n.callFrame.lineNumber+')';
for(const n of nodes.values()){
  self.set(name(n),(self.get(name(n))||0)+n.self);
  const seen=new Set();for(let q=n;q;q=q.parent){const k=name(q);if(!seen.has(k)){seen.add(k);total.set(k,(total.get(k)||0)+n.self)}}
}
const top=(m,k)=>[...m].sort((a,b)=>b[1]-a[1]).slice(0,k).map(([a,b])=>a+' '+Math.round(b)).join(' | ');
console.log('SELF ms',top(self,22));console.log('TOTAL ms',top(total,45));
await end();
