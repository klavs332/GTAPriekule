// Runs .work/smoke.html in headless Chrome, one page at a time and at low priority.
// node tools/smoke_run.mjs            summer (#test), winter (?ziema#snow) errands (#misija) and the story (#stasts)
// node tools/smoke_run.mjs "#test"    only one of them; SMOKE_LIMIT sets the seconds allowed
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import {spawn} from 'node:child_process';
const linux=process.platform==='linux'; // software rendering in a container, so allow more time
const chrome=[process.env.CHROME,'C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','/opt/pw-browsers/chromium','/usr/bin/google-chrome','/usr/bin/chromium'].find(p=>p&&fs.existsSync(p));
const load=file=>fs.readFileSync(file,'utf8').replace("function finish(report){","function finish(report){fetch('/report',{method:'POST',body:report});");
async function run(query){
  const page=load(/#(misija|stasts)$/.test(query)?'.work/smoke-misija.html':'.work/smoke.html');
  const profile=fs.mkdtempSync(path.join(os.tmpdir(),'priekule-smoke-')),started=Date.now();
  let child,server;
  const report=await new Promise(resolve=>{
    server=http.createServer((req,res)=>{
      if(req.url==='/report'){let s='';req.on('data',d=>s+=d);req.on('end',()=>{res.end();resolve(s)})}
      else if(req.url.startsWith('/page')){res.setHeader('content-type','text/html; charset=utf-8');res.end(page)}
      else{res.statusCode=404;res.end()}
    }).listen(0,'127.0.0.1',()=>{
      child=spawn(chrome,['--headless=new','--no-first-run',...(linux?['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']:['--use-angle=d3d11']),'--ignore-gpu-blocklist','--window-size=1280,760','--user-data-dir='+profile,`http://127.0.0.1:${server.address().port}/page${query}`],{stdio:'ignore'});
      try{os.setPriority(child.pid,os.constants.priority.PRIORITY_BELOW_NORMAL)}catch{}
      child.on('error',e=>resolve(String(e)));
    });
    setTimeout(()=>resolve('TIMEOUT'),Number(process.env.SMOKE_LIMIT||(linux?540:90))*1000).unref();
  });
  child?.kill();server.closeAllConnections?.();server.close();
  await new Promise(r=>setTimeout(r,400));
  try{fs.rmSync(profile,{recursive:true,force:true,maxRetries:5,retryDelay:200})}catch{}
  console.log(query,report,((Date.now()-started)/1000).toFixed(1)+' s');
  return report==='PASSED';
}
let ok=true;
for(const q of process.argv[2]?[process.argv[2]]:['#test','?ziema#snow','#misija','#stasts'])ok=await run(q)&&ok;
process.exit(ok?0:1);
