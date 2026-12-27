// Cik telefons drīkst nest: atmiņa, videokartes atmiņa, zīmējumi un trijstūri dažādās vietās, īstajā spēlē ar telefona grafiku.
//   node tools/telefona_budzets.mjs            pārbauda robežas (LIMITS), krīt, ja kāda pārsniegta
//   node tools/telefona_budzets.mjs --viss     parāda arī, kurš fails aizņem visvairāk
//   node tools/telefona_budzets.mjs --zimejumi  sadala zīmējumus pēc kameras un ainas daļas
//   node tools/telefona_budzets.mjs --atlase   cik izlaiž ārpus skata (frustum culling), cik zīmē lieki un ko prasa skats atpakaļ (V)
//   LIMENIS=atrs node tools/telefona_budzets.mjs   cits grafikas līmenis (tad robežas tikai parāda, nepārbauda)
//   node tools/telefona_budzets.mjs --dators   tas pats datorā ar pilno grafiku, bez robežām
// Zīmēšana ir izlaista, tāpēc videokarti nevajag un rezultāts visur ir viens un tas pats.
import {build} from 'esbuild';
import {spawn} from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import {wallImages} from './wall-images.mjs';
import {plainCaches} from './three-caches.mjs';
import {watchCulling} from './atlase.js';
const all=process.argv.includes('--viss'),computer=process.argv.includes('--dators'),level=process.env.LIMENIS||(computer?'pilns':'viegls'),sleep=ms=>new Promise(r=>setTimeout(r,ms)),MB=1048576;
const SPOTS={'Vaiņode':[5508,673],'Priekules centrs':[-240,-180],'Liepājas iela':[-180,-840],'Dzirnavu iela':[120,600],'Līgo trase':[2100,-1300],Bunka:[-4777,-5975],'Purmsāti':[-3094,2944]};
/** Smagākā vieta drīkst sasniegt ne vairāk: MB, zīmējumi kadrā, tūkstoši trijstūru kadrā. */
const LIMITS={kopā:820,js:230,formas:60,attēli:265,zīmējumi:270,trijstūri:480};
const out=await build({entryPoints:['src/game.js'],define:wallImages(),bundle:true,loader:{'.jpg':'dataurl','.hdr':'binary','.bin':'binary','.mp3':'binary'},format:'iife',platform:'browser',target:'es2022',write:false,
  plugins:[{name:'three',setup:b=>b.onLoad({filter:/[\\/]three\.module\.js$/},a=>({resolveDir:path.dirname(a.path),contents:plainCaches(fs.readFileSync(a.path,'utf8'))}))},...process.env.VISS_ATMINA?[{name:'all',setup:b=>b.onLoad({filter:/[\\/]src[\\/]world\.js$/},a=>({contents:fs.readFileSync(a.path,'utf8').replace('pages?.begin(car.x,car.z);',''),loader:'js'}))}]:[],{name:'look',setup:b=>b.onLoad({filter:/[\\/]src[\\/]game\.js$/},a=>{
    const s=fs.readFileSync(a.path,'utf8'),mark='let s=surface(),hit=0;';if(!s.includes(mark))throw Error('telefona_budzets.mjs: '+mark+' vairs nav failā game.js');
    return {contents:s.replace(mark,'window.__world=world.debug;window.__pages=world.pages;if(window.__at){car.x=__at[0];car.z=__at[1];car.dir=.6;car.speed=0}'+mark),loader:'js'}})}]});
const html=fs.readFileSync('src/index.html','utf8').replace('/*CSS*/',()=>fs.readFileSync('src/style.css','utf8')).replace('/*GAME*/',()=>out.outputFiles[0].text.replace(/<\/script/gi,'<\\/script'));
const server=http.createServer((q,r)=>{r.setHeader('content-type','text/html; charset=utf-8');r.end(q.url.startsWith('/page')?html:'')});await new Promise(r=>server.listen(0,'127.0.0.1',r));
const profile=fs.mkdtempSync(path.join(os.tmpdir(),'priekule-budzets-'));
const chrome=[process.env.CHROME,'/opt/pw-browsers/chromium','/usr/bin/google-chrome','C:/Program Files/Google/Chrome/Application/chrome.exe'].find(p=>p&&fs.existsSync(p));
const child=spawn(chrome,['--headless=new','--no-first-run','--remote-debugging-port=0','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox','--disable-dev-shm-usage','--disable-accelerated-2d-canvas','--user-data-dir='+profile,'about:blank'],{stdio:['ignore','ignore','pipe']});
async function end(code){child.kill();server.closeAllConnections();server.close();await sleep(500);try{fs.rmSync(profile,{recursive:true,force:true,maxRetries:5,retryDelay:200})}catch{}process.exit(code)}
setTimeout(()=>{console.log('Par ilgu');end(1)},Number(process.env.LIMIT||400)*1000).unref();
const address=await new Promise(ok=>{let s='';child.stderr.on('data',d=>{s+=d;const m=/ws:\/\/\S+/.exec(s);if(m)ok(m[0])})});
const ws=new WebSocket(address);await new Promise(r=>ws.onopen=r);
let id=0;const calls=new Map();ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id)calls.get(m.id)(m.result??m.error)};
const call=(method,params={},sessionId)=>new Promise(ok=>{calls.set(++id,ok);ws.send(JSON.stringify({id,method,params,sessionId}))});
const {targetId}=await call('Target.createTarget',{url:'about:blank'}),{sessionId}=await call('Target.attachToTarget',{targetId,flatten:true});
const c=(m,p)=>call(m,p,sessionId),js=async e=>{const r=await c('Runtime.evaluate',{expression:e,returnByValue:true,awaitPromise:true});if(r?.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r?.result?.value};
await c('Page.enable');await c('Emulation.setDeviceMetricsOverride',computer?{width:1920,height:1080,deviceScaleFactor:1,mobile:false}:{width:844,height:390,deviceScaleFactor:process.env.BILDES?1:3,mobile:true});if(!computer)await c('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5});
// What is on the card is counted by hand: no browser tells it.
const spy=()=>{
  try{localStorage.setItem('priekule.sturesana','pogas');localStorage.setItem('priekule.name','Tests');localStorage.setItem('priekule.ekrans','redzets')}catch{}
  window.__calls=window.__tri=0;const P=WebGL2RenderingContext.prototype;
  for(const [k,at] of [['drawElements',1],['drawArrays',2],['drawElementsInstanced',1],['drawArraysInstanced',2]]){const f=P[k];P[k]=function(...a){__calls++;__tri+=a[at]/3*(k.endsWith('Instanced')?a.at(-1):1);if(DRAW)f.apply(this,a)}}
  const who=()=>new Error().stack.split('\n').slice(3).map(l=>/at (?:async )?(\S+) /.exec(l)?.[1]).filter(n=>n&&!/^(?:Object|window|WebGL|upload|set[TV]|Array|frame|turn|draw$|render|allocate|array|state|tex)/.test(n)).slice(0,5).join(' < ');
  const card=window.__card={buffers:new Map(),pictures:new Map(),sheets:new Map(),names:new Map()},now=new Map(),bound={};
  const bind=(name,kind)=>{const f=P[name];P[name]=function(t,o){now.set(kind+t,o);return f.call(this,t,o)}};bind('bindBuffer','b');bind('bindTexture','t'+'');bind('bindRenderbuffer','r');
  if(TRACE){window.__arrays=[];for(const k of ['Uint8Array','Int8Array','Uint8ClampedArray','Uint16Array','Int16Array','Uint32Array','Int32Array','Float32Array','Float64Array']){
    const Own=window[k],P=new Proxy(Own,{construct(t,a,n){const o=Reflect.construct(t,a,n===P?t:n);if(o.byteLength>500)__arrays.push([new WeakRef(o),k+' '+new Error().stack.split('\n').slice(2).map(l=>/at (?:async |new )*(\S+) /.exec(l)?.[1]).filter(Boolean).slice(0,5).join(' < ')]);return o}});Own.prototype.constructor=P;window[k]=P}}
  // Every unit has its own texture, but three.js binds before it sends anything.
  const drop=(name,map)=>{const f=P[name];P[name]=function(o){map.delete(o);return f.call(this,o)}};drop('deleteBuffer',card.buffers);drop('deleteTexture',card.pictures);drop('deleteRenderbuffer',card.sheets);
  const bd=P.bufferData;P.bufferData=function(t,d,...r){card.buffers.set(now.get('b'+t),typeof d==='number'?d:d.byteLength);return bd.call(this,t,d,...r)};
  const size=f=>({0x881A:8,0x8814:16,0x822D:2,0x822F:4,0x8229:1,0x822B:2,0x8CAC:4,0x81A5:2,0x88F0:4,0x8C3D:4,0x8C3A:4,0x8D62:2,0x8236:4,0x822E:4})[f]||4;
  const face=t=>t>=0x8515&&t<=0x851A?0x8513:t;
  P.texStorage2D=(f=>function(t,n,k,w,h){card.names.set(now.get('t'+t),w+'x'+h+' '+who());card.pictures.set(now.get('t'+t),w*h*size(k)*(n>1?4/3:1)*(t===0x8513?6:1));return f.call(this,t,n,k,w,h)})(P.texStorage2D);
  P.texStorage3D=(f=>function(t,n,k,w,h,d){card.names.set(now.get('t'+t),w+'x'+h+'x'+d+' '+who());card.pictures.set(now.get('t'+t),w*h*d*size(k)*(n>1?4/3:1));return f.call(this,t,n,k,w,h,d)})(P.texStorage3D);
  P.texImage2D=(f=>function(...a){const [t,l,k,w,h]=a,o=now.get('t'+face(t));if(!l){const s=a.length>6?w*h:(a.at(-1)?.width||1)*(a.at(-1)?.height||1);card.pictures.set(o,s*size(k)*(face(t)===0x8513?6:1))}return f.apply(this,a)})(P.texImage2D);
  P.renderbufferStorage=(f=>function(t,k,w,h){card.sheets.set(now.get('r'+t),w*h*size(k));return f.call(this,t,k,w,h)})(P.renderbufferStorage);
};
await c('Page.addScriptToEvaluateOnNewDocument',{source:`const TRACE=${all},DRAW=${!!process.env.BILDES};(${spy})()`});
if(all){await c('HeapProfiler.enable');await c('HeapProfiler.startSampling',{samplingInterval:32768})}
await c('Page.navigate',{url:'http://127.0.0.1:'+server.address().port+'/page?'+level+'#brauc'});
const began=Date.now();while(!await js("document.getElementById('load')?.hidden===true"))await sleep(200);
await js("(()=>{for(let i=0;i<3&&!document.getElementById('overlay').hidden;i++)[...document.getElementById('overlay').children].find(e=>!e.hidden)?.querySelector('[data-close],#newsDone,.gold')?.click();if(document.getElementById('install')?.hidden===false)document.querySelector('[data-close]').click()})()");
console.log(`${computer?'dators':'telefons'}, ${level}, ielāde ${((Date.now()-began)/1000).toFixed(0)} s`);
const found={};let card;const CARD=`(()=>{const s=m=>[...m.values()].reduce((a,b)=>a+b,0);return {b:s(__card.buffers),t:s(__card.pictures),r:s(__card.sheets),ones:[...__card.pictures].sort((a,b)=>b[1]-a[1]).slice(0,45).map(([t,n])=>[n,__card.names.get(t)||''])}})()`;
const shoot=async name=>{const {data}=await c('Page.captureScreenshot',{format:'png'});fs.writeFileSync(path.join(process.env.BILDES,name.replace(/ /g,'-')+'.png'),Buffer.from(data,'base64'))};
// Runs inside the page. Count actual calls, since a mesh may have an empty draw range or several materials.
function watchDraws(){
  const {renderer,camera}=__world,draw=renderer.renderBufferDirect,rows=new Map();
  renderer.renderBufferDirect=function(view,scene,geometry,material,object,group){
    const calls=__calls,tri=__tri;
    draw.call(this,view,scene,geometry,material,object,group);
    if(__calls===calls)return;
    const pass=scene===null?'ēnas':view===camera?'skats':'citi skati';
    let node=object;
    while(node.parent&&!node.parent.isScene&&!node.userData.source)node=node.parent;
    const key=pass+' / '+(node.userData.source||node.name||material.name||'bez atzīmes');
    let row=rows.get(key);
    if(!row)rows.set(key,row={key,calls:0,tri:0,custom:0});
    row.calls+=__calls-calls;
    if(!object.isLine&&!object.isPoints)row.tri+=__tri-tri;
    if(material.isShaderMaterial||Object.hasOwn(material,'onBeforeCompile'))row.custom+=__calls-calls;
  };
  return ()=>{renderer.renderBufferDirect=draw;return [...rows.values()]};
}
function showDraws(rows,frames,calls){
  const sum=key=>rows.reduce((s,row)=>s+row[key],0);
  if(sum('calls')!==calls)throw Error('Zīmējumu sadalījums nesakrīt ar WebGL skaitītāju');
  console.log('    Ar savu šeideri vai onBeforeCompile: '+Math.round(sum('custom')*100/Math.max(1,calls))+' % komandu');
  if(!frames)throw Error('Nav zīmēts neviens kadrs');
  console.log('    '+(calls/frames).toFixed(1)+' komandas kadrā, zīmēti '+frames+' no 30. Komandas un tūkst. trijstūru zīmētā kadrā:');
  for(const row of rows.sort((a,b)=>b.calls-a.calls))
    console.log('    '+(row.calls/frames).toFixed(1).padStart(6)+' '+(row.tri/frames/1000).toFixed(1).padStart(8)+'  '+row.key);
}
const detail=process.argv.includes('--zimejumi'),culling=process.argv.includes('--atlase'),views=[];
for(const [name,[x,z]] of Object.entries(SPOTS).filter(([n])=>!process.env.VIETA||process.env.VIETA.split(',').some(v=>n.includes(v)))){
  await js(`window.__at=[${x},${z}]`);await sleep(process.env.BILDES?14000:3000);
  if(culling){
    const v=await js(`(window.__culling??=(${watchCulling})())()`);views.push({name,...v});
    const row=(what,[c,t],ms)=>console.log('    '+what.padEnd(34)+c.toFixed(0).padStart(6)+' komandas'+(t/1000).toFixed(0).padStart(6)+' tūkst.'+(ms?ms.toFixed(1).padStart(7)+' ms':''));
    console.log('  '+name);row('bez atlases',v.off.sum.view,v.off.ms);
    for(const [k,what] of [['ahead','uz priekšu'],['back','atpakaļ']]){
      const {sum,exact:e,ms}=v[k];row(what+', tagad',sum.view,ms);row(what+', arī cieša kaste',e.box);row(what+', bez pilnīgi neredzamiem',e.none);row(what+', gabali 64 m',e.cut[1]);row(what+', gabali 32 m',e.cut[0]);row(what+', tikai redzamie trijstūri',[0,e.seen]);row(what+', ēnas',sum.shadow);
      console.log('      kaste izlaiž: '+Object.entries(e.boxed).sort((a,b)=>b[1][0]-a[1][0]).slice(0,8).map(([n,[c,t]])=>n+' '+c+'/'+(t/1000).toFixed(1)).join(', '));
      console.log('      ārpus skata: '+e.by.filter(b=>b[1][2]>500).map(([n,[c,t,w]])=>n+' '+(w/1000).toFixed(1)+'/'+(t/1000).toFixed(1)).join(', '));
    }
    for(const [k,what] of [['turn','V pirmoreiz'],['again','atlaiž'],['second','V otrreiz']])console.log('    '+what.padEnd(14)+v[k].map(([b,c,,d])=>(b/1024).toFixed(0)+' kB/'+c+(d<0?'←':'')).join('  '));
    if(process.env.JSON)fs.writeFileSync(process.env.JSON,JSON.stringify(views));
    continue;
  }
  const m=await js(`new Promise(done=>{
    const c0=__calls,t0=__tri,finish=${detail?'('+watchDraws+')()':'null'};
    let n=0,drawn=0,last=c0;
    const f=()=>{
      if(__calls!==last)drawn++;
      last=__calls;
      if(++n===30)done([(__calls-c0)/n,(__tri-t0)/n,finish?.(),drawn,__calls-c0]);
      else requestAnimationFrame(f);
    };
    requestAnimationFrame(f);
  })`);
  await c('HeapProfiler.collectGarbage');const heap=await c('Runtime.getHeapUsage');card=await js(CARD);
  const here={js:heap.usedSize/MB,masīvi:heap.backingStorageSize/MB,formas:card.b/MB,attēli:(card.t+card.r)/MB};here.kopā=here.js+here.masīvi+here.formas+here.attēli;
  console.log(`  ${name.padEnd(16)} ${Math.round(m[0])} zīmējumi, ${Math.round(m[1]/1000)} tūkst. trijstūru, MB: `+Object.entries(here).map(([k,v])=>k+' '+Math.round(v)).join(', '));
  Object.assign(here,{zīmējumi:m[0],trijstūri:m[1]/1000});for(const [k,v] of Object.entries(here))found[k]=Math.max(found[k]||0,v);
  if(detail)showDraws(m[2],m[3],m[4]);
  if(process.env.BILDES)await shoot(name);
}
if(all){
  console.log('  lielākie attēli MB: '+card.ones.map(([n,who])=>`\n    ${(n/MB).toFixed(1)} ${who}`).join(''));
  { // What still lives, by the function that has made it.
    const {profile:made}=await c('HeapProfiler.getSamplingProfile'),by=new Map(),walk=(n,up)=>{const k=n.callFrame.functionName||'?';const key=[k,...up].slice(0,4).join(' < ');by.set(key,(by.get(key)||0)+n.selfSize);n.children.forEach(o=>walk(o,[k,...up]))};walk(made.head,[]);
    console.log('  js MB pēc funkcijas:');for(const [k,n] of [...by].sort((a,b)=>b[1]-a[1]).slice(0,40))console.log(`    ${(n/MB).toFixed(1)} ${k}`);
    const big=await js(`(()=>{const by=new Map(),met=new Set();for(const [ref,who] of __arrays){const a=ref.deref();if(!a||met.has(a.buffer))continue;met.add(a.buffer);const e=by.get(who)||[0,0];e[0]+=a.buffer.byteLength;e[1]++;by.set(who,e)}return [...by].sort((a,b)=>b[1][0]-a[1][0]).slice(0,45)})()`);
    console.log('  lielie masīvi MB pēc funkcijas:');for(const [k,[n,times]] of big)console.log(`    ${(n/MB).toFixed(1)} ${times}x ${k}`);
  }
  const list=await js(`(()=>{const scene=__world.scene,seen=new Set(),by=new Map();for(const top of scene.children)top.traverse(o=>{const g=o.geometry;const key=(top.userData.source||'?')+' '+(o.isInstancedMesh?'(daudzi) ':'');const add=(a,name)=>{const arr=a?.isInterleavedBufferAttribute?a.data.array:a?.array;if(!arr||seen.has(arr.buffer))return;seen.add(arr.buffer);const e=by.get(key)||{n:0,m:0,a:{}};e.n+=arr.byteLength;e.a[name+':'+arr.constructor.name.replace('Array','')]=(e.a[name+':'+arr.constructor.name.replace('Array','')]||0)+arr.byteLength;by.set(key,e)};if(g){for(const [k,a] of Object.entries(g.attributes))add(a,k);add(g.index,'index')}if(o.instanceMatrix)add(o.instanceMatrix,'matrix');if(o.instanceColor)add(o.instanceColor,'icolor')});return [...by].sort((a,b)=>b[1].n-a[1].n).slice(0,30)})()`);
  for(const [k,e] of list)console.log(`   ${(e.n/MB).toFixed(1).padStart(6)} MB ${k}: `+Object.entries(e.a).sort((a,b)=>b[1]-a[1]).slice(0,6).map(([n,v])=>n+' '+(v/MB).toFixed(1)).join(', '));
}
// Ja pārsniegts: vispirms ar --viss atrodi, kas pieaudzis. Robežu ceļ tikai tad, ja telefons to tiešām panes, un to pasaka PR aprakstā.
let over=0;
if(!culling&&!computer&&level==='viegls'&&!process.env.VIETA&&!process.env.BILDES&&!process.env.VISS_ATMINA)for(const [k,most] of Object.entries(LIMITS)){
  if(!(found[k]<=most)){over++;console.log(`  PAR DAUDZ: ${k} ${Math.round(found[k])}, robeža ${most}`)}
}
if(!over&&!culling)console.log('  robežās');
await end(over?1:0);
