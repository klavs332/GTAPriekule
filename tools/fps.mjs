// Starts the real game, drives a fixed route by itself and measures loading and smoothness.
//   node tools/fps.mjs                     computer, 1600x900
//   node tools/fps.mjs telefons            phone mode: small screen, light graphics, processor slowed 4x
//   node tools/fps.mjs telefons videjs     the same with the graphics of an ordinary Android phone
//   node tools/fps.mjs telefons hd         HD on a phone with the light town (iOS)
//   node tools/fps.mjs dators ziema        a query for the page may follow
// PROFILE=1 also lists the functions that take the most time while driving. SECONDS sets the length of the drive.
// RACE=1 drives the same way as a time trial, with the arrows on the road.
// PLAYERS=15 adds that many cars of other players, spread along the same way.
// MEET=1 together with PLAYERS lets them come the other way along the whole route: they appear, pass by and go out of sight, as in the real town.
// NODRAW=1 leaves out the drawing itself: only the processor's part, fast also without a graphics card. It counts what would have been drawn.
// Without a graphics card the pictures and shaders are then not made either (ANGLE null), so loading takes seconds and not a minute.
// SPEED=34 drives faster than the usual 14 m/s. NODRAW=1 PROFILE=1 also takes the ten longest frames apart: what they did.
// GL=1 lists what goes to the graphics card in the middle of the drive: new shaders, and pictures of 256 x 256 or more.
// Not together with PLAYERS.
// CALLS=1 counts every call to the graphics card in a frame and who draws. On an iPhone each one is sent to another process, so there they
// are the main cost of drawing. Best with NODRAW=1, and PLAYERS=7 for a race.
// STATE='{"hour":23}' is put into the kept game of the player before it starts, WAIT=2 leaves out the first seconds of the drive.
// ALONE=0 does not wait for other tests, for several runs without drawing at the same time.
// It measures the sources of the current folder, so another checkout can be compared with the same script.
// Headless Chrome itself shows about 56 frames a second here, even of an empty page, so 56 is full speed.
// The graphics card is that of this computer, also for the phone.
// Without one (Linux) the processor draws a small picture, so there the frames a second mean nothing. Use
// PROFILE=1 there: milliseconds of the game's own code in a frame, bytes it allocates, memory and loading.
// Every frame then counts as 1/60 s, so SECONDS=10 is 600 frames and takes a minute or two (LIMIT=300).
import {build} from 'esbuild';
import {spawn} from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {turn} from './rinda.mjs';
import {gameThree} from './three-caches.mjs';
const phone=process.argv[2]==='telefons',hd=phone&&process.argv[3]==='hd';
const query=hd?'':[phone&&!/videjs|pilns|atrs/.test(process.argv[3])&&'viegls',process.argv[3]].filter(Boolean).join('&'),seconds=Number(process.env.SECONDS||14);
const SPEED=Number(process.env.SPEED||14);
const software=process.platform!=='win32';
const {wallImages}=await import(pathToFileURL(path.resolve('tools/wall-images.mjs')));
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
// The car follows the race route by the clock, so every version sees the same streets.
const pilot=`;{const route=pilotRoute;let from=0,clock=0;const legs=[];let all=0;for(let i=1;i<route.length;i++){const [a,b]=route[i-1],[c,d]=route[i],n=Math.hypot(c-a,d-b);legs.push([all,n,a,b,c,d]);all+=n}
 window.__pilot=now=>{clock=now;if(!window.__go)return;if(!from||window.__hold)from=now;const at=(now-from)/1000*${SPEED}%all,[s,n,a,b,c,d]=legs.findLast(l=>l[0]<=at),k=(at-s)/n;
  car.x=a+(c-a)*k;car.z=b+(d-b)*k;car.dir=Math.atan2(c-a,b-d);car.speed=${SPEED}};
 const kinds=['bmw','golf','s4','golf3','audi80','passat','bora','e46t','b6','superb'],spot=m=>{const at=(m%all+all)%all,[s,n,a,b,c,d]=legs.findLast(l=>l[0]<=at),k=(at-s)/n;return [a+(c-a)*k,b+(d-b)*k,Math.atan2(c-a,b-d)]};
 window.__others=()=>{const m=from?(clock-from)/1000*${SPEED}:0;return Array.from({length:${Number(process.env.PLAYERS||0)}},(_,i)=>{const [x,z,dir]=${process.env.MEET?`spot(i*all/${Number(process.env.PLAYERS||1)}+60-m)`:'spot(m+(i%2?-1:1)*(9+(i>>1)*11))'};return {id:1000+i,name:'Bots '+i,kind:kinds[i%kinds.length],color:undefined,rust:0,neon:undefined,height:0,doing:0,x,z,dir:dir${process.env.MEET?'+Math.PI':''},speed:${SPEED},steer:.02,slip:0,braking:false,hand:false,popping:false}})};
 window.__object=()=>'';window.__watch=world=>{window.__watch=null;{const map=world.debug.renderer.shadowMap,f=map.render;map.render=function(...a){window.__shade=true;try{return f.apply(this,a)}finally{window.__shade=false}}}const r=world.debug.renderer,f=r.renderBufferDirect;let now=null;r.renderBufferDirect=function(c,s,g,m,o,group){now=window.__one=[o,m];try{return f.call(this,c,s,g,m,o,group)}finally{now=null}};
 window.__object=()=>{if(!now)return '';let [o,m]=now;const n=[],mat=m.name+' '+m.type;for(;o&&!o.isScene;o=o.parent)n.push(o.name||o.type+(o.userData.source?' '+o.userData.source:''));return ' @ '+n.slice(0,5).join(' < ')+' ['+mat+']'}};
 window.__drawn=()=>{if(!window.__one)return '?';let [o]=window.__one,top=o;while(top.parent&&!top.parent.isScene)top=top.parent;return (window.__shade?'ēna: ':'')+(top.userData.source?.slice(4)||top.name||o.name||o.type)};
 window.__seen=()=>window.__others().filter(o=>window.__peer(o.id)?.group.visible).length}`;
if(process.env.ALONE!=='0')await turn(); // before the build: that alone takes more than a gigabyte
const out=await build({entryPoints:['src/game.js'],define:wallImages(),bundle:true,loader:{'.jpg':'dataurl','.hdr':'binary','.bin':'binary','.mp3':'binary'},format:'iife',platform:'browser',target:'es2022',write:false,
  plugins:[{name:'three',setup:b=>b.onLoad({filter:/[\\/]three\.module\.js$/},a=>({resolveDir:path.dirname(a.path),contents:gameThree(fs.readFileSync(a.path,'utf8')).replace('program = getProgram( material, scene, object );\n\n\t\t\t}\n\n\t\t\tlet refreshProgram',m=>'const was={...materialProperties,v:materialProperties.__version};'+m.replace('}','if(globalThis.__more){const now=properties.get(material),k="PROG "+material.name+" "+material.type+" "+(object.name||object.parent?.name)+" "+Object.keys(now).filter(x=>typeof now[x]!=="object"&&now[x]!==was[x]).join()+(was.currentProgram===program?" same":" other")+" "+material.side+material.transparent;__more[k]=(__more[k]||0)+1}}'))}))},{name:'pilot',setup:b=>b.onLoad({filter:/[\\/]src[\\/]game\.js$/},a=>{
    const s=fs.readFileSync(a.path,'utf8'),mark='let s=surface(),hit=0;';if(!s.includes(mark))throw Error('fps.mjs: '+mark+' is gone from game.js');
    const those='const around=()=>';if(!s.includes(those))throw Error('fps.mjs: '+those+' is gone from game.js');
    return {contents:"import {route as pilotRoute} from './town.js';"+s.replace(mark,(process.env.GL||process.env.CALLS?'window.__watch?.(world);':'')+'if(window.__go){window.__late=(window.__late||0)+(world.near===false);window.__away=Math.max(window.__away||0,world.pages?.state.away||0)}'+'window.__pilot(now);'+mark).replace(those,process.env.PLAYERS?'window.__peer=id=>world.peer(id);'+those+'window.__others?window.__others():':those)+pilot,loader:'js'}})}]});
const html=fs.readFileSync('src/index.html','utf8').replace('/*CSS*/',()=>fs.readFileSync('src/style.css','utf8')).replace('/*GAME*/',()=>out.outputFiles[0].text.replace(/<\/script/gi,'<\\/script'));
const server=http.createServer((q,r)=>{r.setHeader('content-type','text/html; charset=utf-8');r.end(q.url.startsWith('/page')?html:'')});await new Promise(r=>server.listen(0,'127.0.0.1',r));
const profile=fs.mkdtempSync(path.join(os.tmpdir(),'priekule-fps-'));
const chrome=[process.env.CHROME,'C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(p=>p&&fs.existsSync(p));
const empty=software&&process.env.NODRAW&&!process.env.GL;
const gpu=software?['--use-angle='+(empty?'null':'swiftshader'),'--enable-unsafe-swiftshader','--no-sandbox','--disable-dev-shm-usage','--disable-accelerated-2d-canvas']:['--use-angle=d3d11','--ignore-gpu-blocklist'];
const child=spawn(chrome,['--headless=new','--no-first-run','--remote-debugging-port=0',...gpu,'--window-size=1600,900','--user-data-dir='+profile,'about:blank'],{stdio:['ignore','ignore','pipe']});
let ending=false;
async function end(code){ending=true;child.kill();server.closeAllConnections();server.close();await sleep(500);try{fs.rmSync(profile,{recursive:true,force:true,maxRetries:5,retryDelay:200})}catch{}process.exit(code)}
setTimeout(()=>{console.log('TIMEOUT');end(1)},Number(process.env.LIMIT||150)*1000).unref();
const address=await new Promise(ok=>{let s='';child.on('error',e=>{console.error('Pārlūku nevar palaist: '+e.message);process.exit(1)});child.on('exit',code=>{if(!ending){console.error('Pārlūks aizvērās ('+code+'): '+s.trim().slice(-400));process.exit(1)}});child.stderr.on('data',d=>{s+=d;const m=/ws:\/\/\S+/.exec(s);if(m)ok(m[0])})});
const ws=new WebSocket(address);await new Promise(r=>ws.onopen=r);
let id=0;const calls=new Map();ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id)calls.get(m.id)(m.result??m.error)};
const call=(method,params={},sessionId)=>new Promise(ok=>{calls.set(++id,ok);ws.send(JSON.stringify({id,method,params,sessionId}))});
const {targetId}=await call('Target.createTarget',{url:'about:blank'}),{sessionId}=await call('Target.attachToTarget',{targetId,flatten:true});
const c=(m,p)=>call(m,p,sessionId),js=async e=>(await c('Runtime.evaluate',{expression:e,returnByValue:true,awaitPromise:true}))?.result?.value;
await c('Page.enable');
await c('Emulation.setDeviceMetricsOverride',phone?{width:844,height:390,deviceScaleFactor:software?.5:3,mobile:true}:{width:software?480:1600,height:software?270:900,deviceScaleFactor:1,mobile:false});
if(phone)await c('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5});
if(phone&&!software)await c('Emulation.setCPUThrottlingRate',{rate:4});
await c('Page.addScriptToEvaluateOnNewDocument',{source:`try{${hd?`localStorage.setItem('priekule-grafika-telefonam','hd');`:''}${process.env.STATE?`localStorage.setItem('priekule.karjera',JSON.stringify(${process.env.STATE}));`:''}localStorage.setItem('priekule.sturesana','pogas');localStorage.setItem('priekule.name','Tests');localStorage.setItem('priekule.ekrans','redzets')}catch{}window.__long=[];${process.env.GL?`window.__gl=[];{const P=WebGL2RenderingContext.prototype,who=()=>new Error().stack.split('\\n').slice(3).map(l=>/at (\\S+).*?:(\\d+):\\d+\\)?$/.exec(l)).filter(Boolean).map(m=>m[1].replace('WebGLRenderer.','')+':'+m[2]).filter(n=>!/^(?:render|setProgram|getProgram|acquireProgram|upload|setValue|setTexture|uploadTexture|Object|window|frame|draw)/.test(n)).slice(0,6).join(' < ');
 const log=(what,ms)=>{if(window.__go)__gl.push({at:__work.length-(__w0||0),what:what+(window.__object?.()||''),ms})};
 const src=P.shaderSource,link=P.linkProgram;const names=new WeakMap();P.shaderSource=function(s,t){names.set(s,(/SHADER_NAME (\\S+)/.exec(t)||[])[1]+' '+t.length+' '+(t.match(/^#define (?!SHADER|TONE|PI|EPS|LOG|RECIP|saturate|white|varying|attribute|texture|gl_|low|high|medium|NUM_|MAX|ENV|OPA|USE_FOG|FOG|SHADOW)\\S+/gm)||[]).slice(0,30).map(d=>d.slice(8)).join(','));return src.call(this,s,t)};
 const att=P.attachShader,of=new WeakMap();P.attachShader=function(p,s){of.set(p,names.get(s));return att.call(this,p,s)};
 P.linkProgram=function(p){const f=performance.now();link.call(this,p);log('ŠEIDERIS '+of.get(p)+' | '+who(),performance.now()-f)};
 for(const k of ['texImage2D','texSubImage2D','texStorage2D','generateMipmap','bufferData','getProgramInfoLog']){const f=P[k];P[k]=function(...a){const from=performance.now(),r=f.apply(this,a),ms=performance.now()-from,o=a.at(-1),size=k==='bufferData'?(a[1]?.byteLength||a[1]||0):(o?.width?o.width*o.height:typeof a[3]==='number'&&k!=='texSubImage2D'?a[3]*a[4]:a[4]*a[5]);if(ms>1.5||size>=(k==='bufferData'?262144:65536))log(k+' '+(o?.width?o.constructor.name+' '+o.width+'x'+o.height:size)+' | '+who(),ms);return r}}}`:''}${process.env.NODRAW?`window.__calls=0;window.__tri=0;for(const [k,at] of [['drawElements',1],['drawArrays',2],['drawElementsInstanced',1],['drawArraysInstanced',2]])WebGL2RenderingContext.prototype[k]=function(...a){__calls++;__tri+=a[at]/3*(k.endsWith('Instanced')?a.at(-1):1)};`:''}${process.env.CALLS?`window.__sent={};window.__by={};window.__more={};for(const k of Object.getOwnPropertyNames(WebGL2RenderingContext.prototype)){const d=Object.getOwnPropertyDescriptor(WebGL2RenderingContext.prototype,k);if(typeof d.value!=='function'||k==='constructor')continue;const f=d.value,draws=/^draw(?:Arrays|Elements)/.test(k);WebGL2RenderingContext.prototype[k]=function(...a){if(k==='getUniformLocation'){const l=f.apply(this,a);if(l)(window.__loc??=new WeakMap()).set(l,a[1]);return l}if(k==='uniform1i'&&window.__pr)((window.__unit??=new Map()).get(__pr)||__unit.set(__pr,{}).get(__pr))[a[1]]=window.__loc.get(a[0]);if(k==='uniform1iv'&&window.__pr)a[1].forEach((x,i)=>((window.__unit??=new Map()).get(__pr)||__unit.set(__pr,{}).get(__pr))[x]=window.__loc.get(a[0])+i);if(k==='useProgram')window.__pr=a[0];if(k==='activeTexture')window.__act=a[0]-33984;if(window.__go){if(k==='bindTexture'){const n='bindTexture '+(window.__unit?.get(window.__pr)?.[window.__act]||'?')+' @'+window.__act;__more[n]=(__more[n]||0)+1}window.__fb=(window.__fb||0)+1;let n;if(/^uniform/.test(k)){n='u '+(window.__loc?.get(a[0])||'?').replace(/\\[\\d+\\]/g,'[]');const v=Array.from(a.at(-1)?.length?a.at(-1):a.slice(1)).join(),L=window.__lastv??={};if(L[n]!==v){L[n]=v;__more['new '+n]=(__more['new '+n]||0)+1}}else if(/^(bufferSubData|bufferData|vertexAttribPointer|enableVertexAttribArray|bindBuffer|texSub|texParam|enable|disable|depthMask)/.test(k))n=k+(k==='bindBuffer'||/able$/.test(k)?' '+a[0]:'')+' '+(window.__drawn?.()||'')+(k==='bufferSubData'?' '+new Error().stack.split('\\n').slice(2,7).map(l=>/at (\\S+)/.exec(l)?.[1]).join('<'):'');if(n)__more[n]=(__more[n]||0)+1;__sent[k]=(__sent[k]||0)+1;if(draws){const w=window.__drawn?.()||'?';__by[w]=(__by[w]||0)+1}}return f.apply(this,a)}}`:''}${software?`let last,time=0;const raf=requestAnimationFrame.bind(window);window.__work=[];window.requestAnimationFrame=f=>raf(now=>{if(now!==last){last=now;time+=1000/60;__work.push(0)}const from=performance.now();f(time);__work[__work.length-1]+=performance.now()-from});`:''}new PerformanceObserver(l=>{for(const e of l.getEntries())__long.push(e.duration)}).observe({type:'longtask',buffered:true})`});
const t0=Date.now();await c('Page.navigate',{url:'http://127.0.0.1:'+server.address().port+'/page?'+query+'#brauc'});
while(!await js("document.getElementById('load')?.hidden===true"))await sleep(100);
// An address with something behind # skips the opening scenes of a new player: they would be measured instead of the drive.
const load=(Date.now()-t0)/1000;await sleep(300);
const freeze=await js('Math.max(0,...__long)');
if(hd&&await js("localStorage.getItem('priekule-grafika-pedeja')")!=='hd'){console.error('HD neieslēdzās');await end(1)}
console.log(`${phone?'telefons':'dators'} ${hd?'hd':query}  ielāde ${load.toFixed(1)} s, garākais sastingums ${(freeze/1000).toFixed(1)} s`);
await sleep(300);const shut=()=>js("(()=>{for(let i=0;i<3&&!document.getElementById('overlay').hidden;i++)[...document.getElementById('overlay').children].find(e=>!e.hidden)?.querySelector('[data-close],#newsDone,.gold')?.click();return document.getElementById('overlay').hidden||[...document.getElementById('overlay').children].find(e=>!e.hidden)?.id})()");console.log('  panelis aizvērts: '+await shut());
if(process.env.PLAYERS){await js("window.__hold=window.__go=true;document.getElementById('install')?.hidden===false&&document.querySelector('[data-close]').click()");const from=Date.now();let seen=0;while(Date.now()-from<(process.env.MEET?1:40000)&&(seen=await js('__seen()'))<Number(process.env.PLAYERS))await sleep(200);console.log(`  citu auto redzami ${seen}, pēc ${((Date.now()-from)/1000).toFixed(1)} s`)}
const heap=async()=>{await c('HeapProfiler.collectGarbage');const {usedSize,backingStorageSize}=await c('Runtime.getHeapUsage');return {usedSize,backingStorageSize}};
let ready;
if(process.env.PROFILE){ready=await heap();await c('Profiler.enable');await c('Profiler.setSamplingInterval',{interval:500});await c('Profiler.start');
 await c('HeapProfiler.startSampling',{samplingInterval:4096,includeObjectsCollectedByMajorGC:true,includeObjectsCollectedByMinorGC:true})}
const r=await js(`new Promise(done=>{window.__go=true;window.__hold=false;window.__more={};window.__c0=window.__calls;window.__sent={};window.__by={};window.__w0=(window.__work?.length||0)+${Math.round(60*(process.env.WAIT??2))};window.__t0=window.__tri;document.getElementById('install')?.hidden===false&&document.querySelector('[data-close]').click();${process.env.RACE?"document.getElementById('start').click();":''}
 const t=[],size=[],scene=document.getElementById('scene');const f=now=>{t.push(now);size[Math.floor((now-t[0])/1000)]=scene.width;if(now-t[0]<${seconds*1000})requestAnimationFrame(f);else{const c=document.getElementById('scene');done({t,size,w:c.width,h:c.height,paused:!document.getElementById('overlay').hidden})}};requestAnimationFrame(f)})`);
if(process.env.GL){const list=await js('__gl'),sum=new Map();for(const e of list){const k=e.what,o=sum.get(k)||{n:0,ms:0,max:0,at:[]};o.n++;o.ms+=e.ms;o.max=Math.max(o.max,e.ms);o.at.push(e.at);sum.set(k,o)}
 for(const [k,o] of [...sum].sort((a,b)=>b[1].max-a[1].max).slice(0,60))console.log(`  GL ${o.n}x ilgākais ${o.max.toFixed(1)} ms, kadros ${o.at.slice(0,6)}: ${k}`)}
if(process.env.NODRAW)console.log('  kadrā '+await js(`Math.round((__calls-__c0)/${r.t.length})+' zīmējumi, '+Math.round((__tri-__t0)/${r.t.length}/1000)+' tūkst. trijstūru'`));
if(process.env.CALLS){const {sent,by}=await js('({sent:__sent,by:__by})'),list=(m,k)=>Object.entries(m).sort((a,b)=>b[1]-a[1]).slice(0,k).map(([a,v])=>a+' '+(v/r.t.length).toFixed(1)).join(' | ');
 console.log('  GL izsaukumi kadrā '+Math.round(Object.values(sent).reduce((a,b)=>a+b,0)/r.t.length)+': '+list(sent,24));console.log('  zīmē kadrā: '+list(by,40));const more=await js('__more');console.log('  UNI '+list(Object.fromEntries(Object.entries(more).filter(([k])=>k[0]==='u')),70).split(' | ').map(l=>{const k=l.slice(0,l.lastIndexOf(' '));return l+' ('+((more['new '+k]||0)/r.t.length).toFixed(1)+')'}).join('\n      '));console.log('  CITI '+list(Object.fromEntries(Object.entries(more).filter(([k])=>k[0]!=='u'&&!k.startsWith('new '))),50).replaceAll(' | ','\n      '))}
const show=(name,t)=>{const d=t.slice(1).map((x,i)=>x-t[i]).sort((a,b)=>a-b),all=d.reduce((a,b)=>a+b,0);
 console.log(`  ${name}: ${(d.length/all*1000).toFixed(0)} FPS, lēnākais 1 % ${(1000/d[Math.floor(d.length*.99)]).toFixed(0)} FPS, kadri virs 20 ms ${(100*d.filter(x=>x>20).length/d.length).toFixed(0)} %, ilgākais ${d.at(-1).toFixed(0)} ms`)};
if(software){const w=(await js('__work.slice(__w0)')).sort((a,b)=>a-b),at=q=>w[Math.min(w.length-1,Math.floor(w.length*q))].toFixed(1);
 console.log(`  procesora darbs kadrā: vidēji ${(w.reduce((a,b)=>a+b,0)/w.length).toFixed(1)} ms, vidējais ${at(.5)}, 95 % ${at(.95)}, 99 % ${at(.99)}, ilgākais ${at(1)}, virs 8 ms ${w.filter(x=>x>8).length}, virs 16 ms ${w.filter(x=>x>16).length} no ${w.length}`)}
{const [late,away]=await js('[window.__late,window.__away]')||[];if(away)console.log(`  apkaimes: līdz ${away} formām nav atmiņā, kadri, kuros trūka kāda redzama: ${late}`)}
const half=r.t[0]+seconds*500;
show('viss brauciens ',r.t);show('otrā puse       ',r.t.filter(t=>t>half));
console.log('  pa sekundēm FPS/platums: '+r.size.map((w,i)=>r.t.filter(t=>Math.floor((t-r.t[0])/1000)===i).length+'/'+w).join(' '));
console.log(`  attēls beigās ${r.w}x${r.h}${r.paused?'  PAUZE, mērījums nav derīgs':''}`);
if(process.env.PROFILE){
  const {profile:made}=await c('HeapProfiler.stopSampling'),bytes=new Map(),way=new Map(),walk=(n,up=[])=>{const k=(n.callFrame.functionName||'?')+':'+n.callFrame.lineNumber;bytes.set(k,(bytes.get(k)||0)+n.selfSize);{const w=way.get(k)||new Map(),p=up.slice(0,4).join(' < ');w.set(p,(w.get(p)||0)+n.selfSize);way.set(k,w)}n.children.forEach(c=>walk(c,[k,...up]))};walk(made.head);
  const {profile:p}=await c('Profiler.stop'),nodes=new Map(p.nodes.map(n=>[n.id,{...n,self:0}])),frames=r.t.length;
  console.log(`  ${frames} kadri`);
  p.samples.forEach((s,i)=>nodes.get(s).self+=p.timeDeltas[i]/1000);
  for(const n of nodes.values())for(const k of n.children||[])nodes.get(k).parent=n;
  // A frame is a run of samples below the function that frame() is. What the longest did, from the outermost functions inwards.
  {const name=n=>(n.callFrame.functionName||'?')+':'+n.callFrame.lineNumber,below=new Map(),inside=n=>{let v=below.get(n);if(v===undefined)below.set(n,v=/^frame\d*$/.test(n.callFrame.functionName)&&n.parent?.callFrame.functionName!=='frame'?n:n.parent?inside(n.parent):null);return v};
   for(const n of nodes.values())for(const k of n.children||[])nodes.get(k).parent=n;
   const runs=[];let run=null,at=0;
   p.samples.forEach((s,i)=>{const n=nodes.get(s),t=(p.timeDeltas[i+1]||0)/1000;at+=t;const gc=/garbage/.test(n.callFrame.functionName);
    if(inside(n)||gc&&run){if(!run)runs.push(run={at,ms:0,own:new Map(),all:new Map()});run.ms+=t;run.own.set(name(n),(run.own.get(name(n))||0)+t);const seen=new Set();for(let q=n;q;q=q.parent){const k=name(q);if(!seen.has(k)){seen.add(k);run.all.set(k,(run.all.get(k)||0)+t)}}}else run=null});
   const line=(m,k)=>[...m].sort((a,b)=>b[1]-a[1]).filter(([,v])=>v>.4).slice(0,k).map(([a,v])=>a+' '+v.toFixed(1)).join(' | ');
   for(const q of runs.sort((a,b)=>b.ms-a.ms).slice(0,Number(process.env.WORST||10)))console.log(`  GARŠ ${q.ms.toFixed(1)} ms pie ${(q.at/1000).toFixed(1)} s: ${line(q.all,22)}\n      pašas: ${line(q.own,8)}`)}
  const self=new Map(),total=new Map(),name=n=>(n.callFrame.functionName||'?')+':'+n.callFrame.lineNumber;
  for(const n of nodes.values()){self.set(name(n),(self.get(name(n))||0)+n.self);const seen=new Set();for(let q=n;q;q=q.parent){const k=name(q);if(!seen.has(k)){seen.add(k);total.set(k,(total.get(k)||0)+n.self)}}}
  const top=(m,k)=>[...m].sort((a,b)=>b[1]-a[1]).slice(0,k).map(([a,b])=>a+' '+(b/frames).toFixed(2)).join(' | ');
  console.log('  ms kadrā, pašas funkcijas: '+top(self,26));console.log('  ms kadrā, kopā: '+top(total,45));
  const kb=[...bytes].sort((a,b)=>b[1]-a[1]),mb=n=>(n/1048576).toFixed(0)+' MB';
  console.log(`  atkritumi ${(kb.reduce((s,k)=>s+k[1],0)/1024/frames).toFixed(1)} kB kadrā: `+kb.slice(0,30).map(([k,n])=>k+' '+(n/1024/frames).toFixed(2)).join(' | '));
  if(process.env.WHO)for(const [k] of kb.slice(0,+process.env.WHO))console.log('   '+k+' ← '+[...way.get(k)].sort((a,b)=>b[1]-a[1]).slice(0,3).map(([p,n])=>(n/1024/frames).toFixed(1)+' '+p).join('  |  '));
  const after=await heap();console.log(`  atmiņa pēc ielādes ${mb(ready.usedSize)} + masīvi ${mb(ready.backingStorageSize)}, pēc brauciena ${mb(after.usedSize)} + ${mb(after.backingStorageSize)}`);
}
await end(0);
