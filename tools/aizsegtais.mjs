// Cik no uzzīmētā aizsedz mājas, koki un zeme: vai ir vērts neredzamo nemaz nezīmēt (occlusion culling).
//   node tools/aizsegtais.mjs             telefons, viegla grafika
//   node tools/aizsegtais.mjs --dators    dators, pilnā grafika (LIMENIS=ultra, LIMENIS=atrs: cits līmenis)
//   VIETA=Bunka: tikai viena vieta. JSON=fails: visi skaitļi. SKATI=1: katrs virziens atsevišķi
// Katrā vietā auto pagriež četros virzienos (VIRZIENI=8: astoņos) un videokartei par katru zīmējumu pajautā, vai no tā palika kaut viens punkts.
import {build} from 'esbuild';
import {spawn} from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import {wallImages} from './wall-images.mjs';
import {plainCaches} from './three-caches.mjs';
const computer=process.argv.includes('--dators'),level=process.env.LIMENIS||(computer?'pilns':'viegls'),sleep=ms=>new Promise(r=>setTimeout(r,ms));
const SPOTS={'Vaiņode':[5508,673],'Priekules centrs':[-240,-180],'Liepājas iela':[-180,-840],'Dzirnavu iela':[120,600],'Līgo trase':[2100,-1300],Bunka:[-4777,-5975],'Purmsāti':[-3094,2944]};
const out=await build({entryPoints:['src/game.js'],define:wallImages(),bundle:true,loader:{'.jpg':'dataurl','.hdr':'binary','.bin':'binary','.mp3':'binary'},format:'iife',platform:'browser',target:'es2022',write:false,
  plugins:[{name:'three',setup:b=>b.onLoad({filter:/[\\/]three\.module\.js$/},a=>({resolveDir:path.dirname(a.path),contents:plainCaches(fs.readFileSync(a.path,'utf8'))}))},{name:'look',setup:b=>b.onLoad({filter:/[\\/]src[\\/]game\.js$/},a=>{
    const s=fs.readFileSync(a.path,'utf8'),mark='let s=surface(),hit=0;';if(!s.includes(mark))throw Error('aizsegtais.mjs: '+mark+' vairs nav failā game.js');
    return {contents:s.replace(mark,'window.__world=world.debug;window.__pages=world.pages;if(window.__at){car.x=__at[0];car.z=__at[1];car.dir=window.__dir||0;car.speed=1}'+mark),loader:'js'}})}]});
const html=fs.readFileSync('src/index.html','utf8').replace('/*CSS*/',()=>fs.readFileSync('src/style.css','utf8')).replace('/*GAME*/',()=>out.outputFiles[0].text.replace(/<\/script/gi,'<\\/script'));
const server=http.createServer((q,r)=>{r.setHeader('content-type','text/html; charset=utf-8');r.end(q.url.startsWith('/page')?html:'')});await new Promise(r=>server.listen(0,'127.0.0.1',r));
const profile=fs.mkdtempSync(path.join(os.tmpdir(),'priekule-aizsegtais-'));
const chrome=[process.env.CHROME,'/opt/pw-browsers/chromium','/usr/bin/google-chrome','C:/Program Files/Google/Chrome/Application/chrome.exe'].find(p=>p&&fs.existsSync(p));
const child=spawn(chrome,['--headless=new','--no-first-run','--remote-debugging-port=0','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox','--disable-dev-shm-usage','--disable-accelerated-2d-canvas','--user-data-dir='+profile,'about:blank'],{stdio:['ignore','ignore','pipe']});
async function end(code){child.kill();server.closeAllConnections();server.close();await sleep(500);try{fs.rmSync(profile,{recursive:true,force:true,maxRetries:5,retryDelay:200})}catch{}process.exit(code)}
setTimeout(()=>{console.log('Par ilgu');end(1)},Number(process.env.LIMIT||3000)*1000).unref();
const address=await new Promise(ok=>{let s='';child.stderr.on('data',d=>{s+=d;const m=/ws:\/\/\S+/.exec(s);if(m)ok(m[0])})});
const ws=new WebSocket(address);await new Promise(r=>ws.onopen=r);
let id=0;const calls=new Map();ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id)calls.get(m.id)(m.result??m.error)};
const call=(method,params={},sessionId)=>new Promise(ok=>{calls.set(++id,ok);ws.send(JSON.stringify({id,method,params,sessionId}))});
const {targetId}=await call('Target.createTarget',{url:'about:blank'}),{sessionId}=await call('Target.attachToTarget',{targetId,flatten:true});
const c=(m,p)=>call(m,p,sessionId),js=async e=>{const r=await c('Runtime.evaluate',{expression:e,returnByValue:true,awaitPromise:true});if(r?.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r?.result?.value};
await c('Page.enable');await c('Emulation.setDeviceMetricsOverride',computer?{width:1280,height:720,deviceScaleFactor:1,mobile:false}:{width:844,height:390,deviceScaleFactor:2,mobile:true});if(!computer)await c('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5});
// Drawing is left out until it is asked for: without a graphics card it is slow.
const spy=()=>{
  try{localStorage.setItem('priekule.sturesana','pogas');localStorage.setItem('priekule.name','Tests');localStorage.setItem('priekule.ekrans','redzets')}catch{}
  window.__calls=window.__tri=0;const P=WebGL2RenderingContext.prototype;
  for(const [k,at] of [['drawElements',1],['drawArrays',2],['drawElementsInstanced',1],['drawArraysInstanced',2]]){const f=P[k];P[k]=function(...a){__calls++;__tri+=a[at]/3*(k.endsWith('Instanced')?a.at(-1):1);if(window.__paint)f.apply(this,a)}}
};
await c('Page.addScriptToEvaluateOnNewDocument',{source:`(${spy})()`});
await c('Page.navigate',{url:'http://127.0.0.1:'+server.address().port+'/page?'+level+'#brauc'});
const began=Date.now();while(!await js("document.getElementById('load')?.hidden===true"))await sleep(200);
await js("(()=>{for(let i=0;i<3&&!document.getElementById('overlay').hidden;i++)[...document.getElementById('overlay').children].find(e=>!e.hidden)?.querySelector('[data-close],#newsDone,.gold')?.click();if(document.getElementById('install')?.hidden===false)document.querySelector('[data-close]').click()})()");
console.log(`${computer?'dators':'telefons'}, ${level}, ielāde ${((Date.now()-began)/1000).toFixed(0)} s`);

// Runs inside the page, once. __look() answers for the next frame the game draws.
function install(){
  const {renderer,camera,scene}=__world,gl=renderer.getContext(),render=renderer.render,direct=renderer.renderBufferDirect;
  let asked=null,mode='',rows=null,at=0,skip=null;
  const ask=f=>{const q=gl.createQuery();gl.beginQuery(gl.ANY_SAMPLES_PASSED,q);f();gl.endQuery(gl.ANY_SAMPLES_PASSED);return q};
  const key=(o,m,g)=>o.id+' '+m.id+' '+(g?g.start:'');
  // The browser answers only after the frame has ended.
  const answer=async q=>{
    if(typeof q==='boolean')return q;
    const end=Date.now()+60000;while(!gl.getQueryParameter(q,gl.QUERY_RESULT_AVAILABLE)){if(Date.now()>end)throw Error('Videokarte neatbild');await new Promise(r=>setTimeout(r,5))}
    return !!gl.getQueryParameter(q,gl.QUERY_RESULT);
  };
  renderer.renderBufferDirect=function(view,where,geometry,material,object,group){
    const go=()=>direct.call(this,view,where,geometry,material,object,group);
    if(!mode||where===null||view!==camera)return go();
    const n=at++;
    if(mode==='skip'){if(!skip.has(key(object,material,group)))go();return}
    if(mode==='plain')return go();
    const calls=__calls,tri=__tri,q=ask(go);
    if(mode==='alone'){
      let node=object;while(node.parent&&!node.parent.isScene&&!node.userData.source)node=node.parent;
      rows[n]={object,key:key(object,material,group),q0:q,calls:__calls-calls,tri:object.isLine||object.isPoints?0:__tri-tri,who:node.userData.source||node.name||material.name||'?',many:!!object.isInstancedMesh};
    }else rows[n].q1=q;
  };
  const enable=gl.enable.bind(gl);
  const picture=()=>{
    const target=renderer.getRenderTarget(),w=target?target.width:gl.drawingBufferWidth,h=target?target.height:gl.drawingBufferHeight;
    if(!target){const a=new Uint8Array(w*h*4);gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,a);return a}
    const a=target.texture.type===1016?new Uint16Array(w*h*4):target.texture.type===1015?new Float32Array(w*h*4):new Uint8Array(w*h*4);
    renderer.readRenderTargetPixels(target,0,0,w,h,a);return a;
  };
  /** The box around each object against the finished depth: what a real method can know beforehand. */
  function boxes(){
    const V=camera.position.constructor,M=camera.matrixWorld.constructor,seen=new Map(),view=new M().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    const s=(t,x)=>{const o=gl.createShader(t);gl.shaderSource(o,x);gl.compileShader(o);return o},p=gl.createProgram();
    gl.attachShader(p,s(gl.VERTEX_SHADER,'#version 300 es\nuniform mat4 m;uniform vec3 a,b;void main(){int i=gl_VertexID;const int k[36]=int[36](0,1,2,2,1,3,4,6,5,5,6,7,0,4,1,1,4,5,2,3,6,6,3,7,0,2,4,4,2,6,1,5,3,3,5,7);int c=k[i];gl_Position=m*vec4(mix(a,b,vec3(c&1,(c>>1)&1,(c>>2)&1)),1.);}'));
    gl.attachShader(p,s(gl.FRAGMENT_SHADER,'#version 300 es\nprecision highp float;out vec4 c;void main(){c=vec4(1.);}'));gl.linkProgram(p);
    if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
    gl.useProgram(p);gl.bindVertexArray(gl.createVertexArray());gl.disable(gl.CULL_FACE);gl.disable(gl.BLEND);gl.disable(gl.POLYGON_OFFSET_FILL);gl.disable(gl.STENCIL_TEST);enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.depthMask(false);gl.colorMask(false,false,false,false);
    const m=new M(),eye=new V();
    for(const r of rows){
      const o=r.object;if(seen.has(o)){r.q2=seen.get(o);continue}
      let q=true;
      if(o.frustumCulled&&!o.isSkinnedMesh){
        const g=o.geometry;let box=null;
        if(o.isInstancedMesh){o.computeBoundingBox();box=o.boundingBox}else{if(!g.boundingBox)g.computeBoundingBox();box=g.boundingBox}
        eye.setFromMatrixPosition(camera.matrixWorld);m.copy(o.matrixWorld).invert();eye.applyMatrix4(m);
        const pad=.5;
        if(box&&isFinite(box.min.x)&&!box.isEmpty()&&box.distanceToPoint(eye)>pad){
          m.multiplyMatrices(view,o.matrixWorld);
          gl.uniformMatrix4fv(gl.getUniformLocation(p,'m'),false,m.elements);gl.uniform3f(gl.getUniformLocation(p,'a'),box.min.x,box.min.y,box.min.z);gl.uniform3f(gl.getUniformLocation(p,'b'),box.max.x,box.max.y,box.max.z);
          q=ask(()=>gl.drawArrays(gl.TRIANGLES,0,36));
        }
      }
      seen.set(o,q);r.q2=q;
    }
    renderer.resetState();
  }
  renderer.render=function(where,view){
    if(!asked||where!==scene||view!==camera)return render.call(this,where,view);
    const done=asked;asked=null;
    const auto=renderer.autoClear,shadows=renderer.shadowMap.autoUpdate,target=renderer.getRenderTarget(),face=renderer.getActiveCubeFace();
    // A background colour clears the depth even without autoClear.
    const pass=(name,clear)=>{const sky=scene.background;if(!clear)scene.background=null;mode=name;at=0;renderer.setRenderTarget(target,face);renderer.autoClear=clear;try{render.call(renderer,where,view)}finally{mode='';scene.background=sky}};
    try{
      rows=[];__paint=true;render.call(this,where,view);renderer.shadowMap.autoUpdate=false;
      // Alone: with nothing in front.
      const on=gl.enable;gl.enable=k=>k===gl.DEPTH_TEST?gl.disable(k):on.call(gl,k);gl.disable(gl.DEPTH_TEST);
      pass('alone',true);delete gl.enable;if(gl.enable!==on)gl.enable=on;renderer.resetState();
      pass('plain',true);pass('asked',false);pass('plain',true);boxes();
      const at0=[camera.position.clone(),camera.quaternion.clone(),camera.projectionMatrix.clone()],list=rows;
      compare(list,at0,target).then(done,e=>done({error:e.stack}));
    }catch(e){done({error:e.stack})}finally{mode='';renderer.autoClear=auto;renderer.shadowMap.autoUpdate=shadows;__paint=false;rows=null}
  };
  /** The same picture twice, with everything and without what nobody sees. */
  async function compare(list,[p,q,m],target){
    for(const r of list){r.q0=await answer(r.q0);r.q1=await answer(r.q1??true);r.q2=await answer(r.q2)}
    skip=new Set(list.filter(r=>r.q0&&!r.q1||!r.q2).map(r=>r.key));for(const r of list)if(r.q0&&r.q1&&r.q2)skip.delete(r.key);
    const old=[camera.position.clone(),camera.quaternion.clone(),camera.projectionMatrix.clone()],was=renderer.getRenderTarget(),shadows=renderer.shadowMap.autoUpdate,auto=renderer.autoClear;
    const stand=([p,q,m])=>{camera.position.copy(p);camera.quaternion.copy(q);camera.projectionMatrix.copy(m);camera.projectionMatrixInverse.copy(m).invert()};
    const take=name=>{mode=name;at=0;renderer.setRenderTarget(target);render.call(renderer,scene,camera);mode='';return picture()};
    let before,after;
    try{__paint=true;stand([p,q,m]);renderer.shadowMap.autoUpdate=false;renderer.autoClear=true;before=take('plain');after=take('skip')}
    finally{__paint=false;stand(old);renderer.shadowMap.autoUpdate=shadows;renderer.autoClear=auto;renderer.setRenderTarget(was)}
    const e=q,camYaw=[-2*(e.x*e.z+e.w*e.y),-(1-2*(e.x*e.x+e.y*e.y))];
    let other=0,most=0;for(let i=0;i<before.length;i+=4){let d=0;for(let k=0;k<3;k++)d=Math.max(d,Math.abs(before[i+k]-after[i+k]));if(d){other++;most=Math.max(most,d)}}
    return {rows:list.map(({who,calls,tri,q0,q1,q2,many})=>({who,calls,tri,on:q0,seen:q1,box:q2,many})),yaw:Math.atan2(m.elements[0]&&-camYaw[0],-camYaw[1]),points:before.length/4,other,most,lit:before.some((v,i)=>i%4<3&&v)};
  }
  window.__look=()=>new Promise(ok=>asked=ok);
}
await js('('+install+')()');
const WAYS=Number(process.env.VIRZIENI||4);
const total=[],sum=(rows,f,k)=>rows.reduce((s,r)=>s+(f(r)?r[k]:0),0),part=(a,b)=>(100*a/b).toFixed(0).padStart(3)+' %';
const line=(name,rows,views)=>{const out=[];for(const k of ['calls','tri']){const all=sum(rows,()=>1,k),u=k==='calls'?1:1000;out.push((all/views/u).toFixed(0).padStart(5),part(sum(rows,r=>!r.on,k),all),part(sum(rows,r=>r.on&&!r.seen,k),all),part(sum(rows,r=>!r.box,k),all))}console.log('  '+name.padEnd(30)+out.join('  '))};
console.log('  '+'Vieta'.padEnd(30)+'Zīmējumi: visi, ārpus ekrāna, aizsegti, atpazīst pēc kastes | tūkst. trijstūru: tas pats');
let other=0,points=0,most=0;
for(const [name,[x,z]] of Object.entries(SPOTS).filter(([n])=>!process.env.VIETA||n.includes(process.env.VIETA))){
  await js(`window.__at=[${x},${z}]`);await sleep(3000);const here=[];
  for(let i=0;i<8;i+=8/WAYS){
    await js(`window.__dir=${i*Math.PI/4}`);await sleep(1200);
    const r=await js('__look()');if(r.error)throw Error(r.error);if(!r.lit)throw Error('Attēls ir tukšs');
    other+=r.other;points+=r.points;most=Math.max(most,r.most);
    for(const row of r.rows)here.push({name,i,...row});
    if(process.env.SKATI)line(`  ${i*45}° (kamera ${Math.round(r.yaw*180/Math.PI)}°)`,r.rows,1);
  }
  line(name,here,WAYS);total.push(...here);
}
const views=new Set(total.map(r=>r.name+r.i)).size;line('Kopā',total,views);
const town=total.filter(r=>!r.who.startsWith('VW Golf'));line('Kopā bez paša auto',town,views);
console.log(`  Bez aizsegtā cits ir ${other} no ${points} punktiem (lielākā starpība ${most})\n  Pa ainas daļām:`);
for(const who of [...new Set(total.map(r=>r.who))].sort((a,b)=>sum(total,r=>r.who===b,'tri')-sum(total,r=>r.who===a,'tri')).slice(0,18))line(who,total.filter(r=>r.who===who),views);
console.log(`  Redzami, bet kastes neredz: ${(sum(total,r=>r.seen&&!r.box,'calls')/views).toFixed(1)} zīmējumi skatā (jābūt ap 0)`);
if(process.env.JSON)fs.writeFileSync(process.env.JSON,JSON.stringify(total));
await end(0);
