// Renders pictures of the real game code in one headless browser session.
//   node tools/shot.mjs tools/studio.js out-folder "car=bmw&angle=35" "car=golf&angle=200"
//   node tools/shot.mjs tools/scenes.js out-folder "x=1&z=2&head=90" ...  (add season=winter as the first argument's query)
//   node tools/shot.mjs tools/car_look.js out-folder "model=.work/m4/m4.glb" "zebra=m4"
// The page module exports `render(query) -> canvas`; every query is one PNG.
import {build} from 'esbuild';
import {spawn} from 'node:child_process';
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {wallImages} from './wall-images.mjs';
import {gameThree} from './three-caches.mjs';

const [entry,folder,...queries]=process.argv.slice(2);
// Stay out of the way of whatever else is running on this computer. Child
// processes, including the browser, inherit the lowered priority on Windows.
if(!process.env.SHOT_NORMAL)os.setPriority(os.constants.priority.PRIORITY_BELOW_NORMAL);
const limit=Number(process.env.SHOT_LIMIT||60)*1000;
// SHOT_TURNS=3 lets only so many of these run at once, also from other folders. The rest wait.
for(let turns=Number(process.env.SHOT_TURNS||0),k=0;turns;k=(k+1)%turns){
  const slot=http.createServer(),free=await new Promise(ok=>{slot.once('error',()=>ok(false));slot.listen(47620+k,'127.0.0.1',()=>ok(true))});
  if(free){slot.unref();break}
  await new Promise(r=>setTimeout(r,300+Math.random()*400));
}
const flags=[queries.some(q=>/season=winter/.test(q))&&'ziema',queries.some(q=>/season=december/.test(q))&&'decembris',queries.some(q=>/season=rain/.test(q))&&'lietus',queries.some(q=>/season=[a-z]*poor/.test(q))&&'atrs',queries.some(q=>/season=[a-z]*light/.test(q))&&'viegls',queries.some(q=>/iebuveta=1/.test(q))&&'iebuveta',queries.some(q=>/season=[a-z]*medium/.test(q))&&'videjs',queries.some(q=>/season=[a-z]*full/.test(q))&&'pilns',queries.some(q=>/season=[a-z]*ultraplus/.test(q))?'ultraplus':queries.some(q=>/season=[a-z]*ultra/.test(q))&&'ultra',queries.map(q=>/dalas=[\w.,]+/.exec(q)?.[0]).find(Boolean)].filter(Boolean).join('&');
const chrome=[process.env.CHROME,'C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','/opt/pw-browsers/chromium','/usr/bin/google-chrome'].find(p=>p&&fs.existsSync(p));
fs.mkdirSync(folder,{recursive:true});
const out=await build({stdin:{resolveDir:process.cwd(),contents:`
  import {render} from './${entry.replaceAll('\\','/')}';
  const queries=${JSON.stringify(queries)};
  const send=(path,body)=>fetch(path,{method:'POST',body});
  fetch('/alive').catch(()=>{});
  (async()=>{
    for(const [i,q] of queries.entries()){
      const canvas=await render(new URLSearchParams(q));
      await send('/shot/'+i,canvas.toDataURL('image/png'));
    }
    await send('/done','');
  })().catch(e=>send('/fail',String(e.stack||e)));
`},define:wallImages(),plugins:[{name:'three',setup:b=>b.onLoad({filter:/[\\/]three\.module\.js$/},a=>({resolveDir:path.dirname(a.path),contents:gameThree(fs.readFileSync(a.path,'utf8'))}))}],bundle:true,write:false,format:'iife',target:'es2022',
  loader:{'.jpg':'dataurl','.png':'dataurl','.webp':'dataurl','.mp3':'binary','.glb':'binary','.hdr':'binary','.bin':'binary'}});
const script=out.outputFiles[0].text;
const started=Date.now();
let child,profile=fs.mkdtempSync(path.join(os.tmpdir(),'priekule-shot-'));
let over=false;
function finish(code,message){
  if(over)return;over=true;
  console.log(message,((Date.now()-started)/1000).toFixed(1)+' s');
  child?.kill();
  setTimeout(()=>{try{fs.rmSync(profile,{recursive:true,force:true})}catch{}process.exit(code)},500);
}
const server=http.createServer((req,res)=>{
  if(req.method==='GET'){
    // Atbilde nekad nenāk. Ja pārlūks lapu nogalina (parasti atmiņas dēļ), savienojums pārtrūkst, un nav jāgaida līdz SHOT_LIMIT.
    if(req.url==='/alive'){res.on('close',()=>finish(1,'LAPA NOMIRA, visbiežāk pietrūka atmiņas'));return}
    if(req.url==='/page.js'){res.setHeader('content-type','text/javascript');return res.end(script)}
    if(req.url.startsWith('/page')){
      res.setHeader('content-type','text/html; charset=utf-8');
      return res.end('<!doctype html><body style="margin:0"><script>onerror=(m,f,l,c,e)=>fetch("/fail",{method:"POST",body:String(e&&e.stack||m)})</script><script src="/page.js"></script>');
    }
    // Downloaded and converted models for tools/car_look.js.
    const wanted=/^\/file\/((?:\.work|data\/cars)\/[\w./-]+)$/.exec(req.url)?.[1];
    if(wanted&&!wanted.includes('..')&&fs.existsSync(wanted))return res.end(fs.readFileSync(wanted));
    res.statusCode=404;return res.end();
  }
  const parts=[];
  req.on('data',d=>parts.push(d));
  req.on('end',()=>{
    const body=Buffer.concat(parts).toString();res.end('ok');
    if(req.url.startsWith('/shot/')){
      const file=path.join(folder,(new URLSearchParams(queries[+req.url.slice(6)]).get('name')||'shot'+req.url.slice(6))+'.png');
      fs.writeFileSync(file,Buffer.from(body.split(',')[1],'base64'));
      console.log(file,((Date.now()-started)/1000).toFixed(1)+' s');
    }else if(req.url==='/log')console.log(body);
    else if(req.url==='/done')finish(0,'done');
    else finish(1,'FAILED '+body);
  });
});
server.listen(0,'127.0.0.1',()=>{
  // Without a graphics card, as on Linux servers, the processor draws. See smoke_run.mjs.
  const gpu=process.platform==='win32'?[]:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox','--disable-dev-shm-usage','--disable-accelerated-2d-canvas'];
  child=spawn(chrome,['--headless=new',...gpu,'--no-first-run','--hide-scrollbars','--window-size=1300,820','--user-data-dir='+profile,
    `http://127.0.0.1:${server.address().port}/page${flags&&'?'+flags}`],{stdio:'ignore'});
  child.on('error',e=>finish(1,String(e)));
});
setTimeout(()=>finish(1,'TIMEOUT'),limit).unref();
