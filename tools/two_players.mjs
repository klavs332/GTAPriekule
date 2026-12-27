// A phone joins a friend's winter room in the real, built game. Pictures go to the folder.
//   node tools/two_players.mjs .work/v2/two          driving and pictures
//   node tools/two_players.mjs .work/v2/two season   the host changes the season
//   node tools/two_players.mjs .work/v2/two many     twelve in one room, and the errands on a phone
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {createServer} from '../server/server.mjs';
const seasons=process.argv[3]==='season',many=process.argv[3]==='many';
const folder=process.argv[2]||'.work/two';fs.mkdirSync(folder,{recursive:true});
const chrome=[process.env.CHROME,'C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(p=>p&&fs.existsSync(p));
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),started=Date.now(),say=(...a)=>console.log(((Date.now()-started)/1000).toFixed(1)+' s',...a);
const server=createServer({game:'Priekule.html'});await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base='http://127.0.0.1:'+server.address().port;
const profile=fs.mkdtempSync(path.join(os.tmpdir(),'priekule-two-'));
const child=spawn(chrome,['--headless=new','--no-first-run','--remote-debugging-port=0','--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist','--window-size=1100,640','--user-data-dir='+profile,'about:blank'],{stdio:['ignore','ignore','pipe']});
let code=0;
async function finish(){
  child.kill();await server.stop();await sleep(500);
  try{fs.rmSync(profile,{recursive:true,force:true,maxRetries:5,retryDelay:200})}catch{}
  process.exit(code);
}
setTimeout(()=>{say('TIMEOUT');code=1;finish()},90000).unref();
try{
  const address=await new Promise((ok,no)=>{let s='';child.stderr.on('data',d=>{s+=d;const m=/ws:\/\/\S+/.exec(s);if(m)ok(m[0])});child.on('error',no)});
  const ws=new WebSocket(address);await new Promise(r=>ws.onopen=r);
  let id=0;const calls=new Map(),errors=[];
  ws.onmessage=e=>{
    const m=JSON.parse(e.data);
    if(m.id){const c=calls.get(m.id);calls.delete(m.id);m.error?c.no(Error(m.error.message)):c.ok(m.result)}
    else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text);
  };
  const call=(method,params={},sessionId)=>new Promise((ok,no)=>{calls.set(++id,{ok,no});ws.send(JSON.stringify({id,method,params,sessionId}))});
  async function open(url,phone){
    const {browserContextId}=await call('Target.createBrowserContext');
    const {targetId}=await call('Target.createTarget',{url:'about:blank',browserContextId,...(phone?{}:{width:1100,height:640})});
    const {sessionId}=await call('Target.attachToTarget',{targetId,flatten:true});
    const c=(m,p)=>call(m,p,sessionId);
    await c('Runtime.enable');await c('Page.enable');
    await c('Page.addScriptToEvaluateOnNewDocument',{source:"Object.defineProperty(navigator,'standalone',{value:true})"});
    // How to steer is asked before anything else on a phone, see touch-steer.js.
    if(phone)await c('Page.addScriptToEvaluateOnNewDocument',{source:"try{localStorage.setItem('priekule.sturesana','pogas')}catch{}"});
    const page={c,
      async size(w,h){await c('Emulation.setDeviceMetricsOverride',{width:w,height:h,deviceScaleFactor:phone?2.5:1,mobile:!!phone});if(phone)await c('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5});},
      async js(expression){const r=await c('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description);return r.result.value},
      async until(expression,ms=30000){const end=Date.now()+ms;while(Date.now()<end){try{if(await page.js(expression))return}catch{}await sleep(150)}throw Error('Not reached: '+expression)},
      async shot(name){const {data}=await c('Page.captureScreenshot',{format:'jpeg',quality:82});fs.writeFileSync(path.join(folder,name+'.jpg'),Buffer.from(data,'base64'));say(name)},
      key:(type,k)=>c('Input.dispatchKeyEvent',{type,code:k,key:k}),
      fps:()=>page.js(`new Promise(r=>{let n=0,t=performance.now();const f=()=>{n++;performance.now()-t<3000?requestAnimationFrame(f):r((n/3).toFixed(1))};f()})`)};
    await page.size(...phone||[1100,640]);await c('Page.navigate',{url:base+url});return page;
  }
  const ready="document.getElementById('load')?.hidden===true",count=n=>`document.getElementById('people').textContent==='${n}'`;
  // The host is a plain connection that circles in front of the starting place.
  const host=new WebSocket(base.replace('http','ws')+'/ws',{headers:{origin:base}}),seen=[];let room=[],angle=0;
  host.onmessage=e=>{const m=JSON.parse(e.data);if(m.t==='hi')room=m.players;else if(m.t==='+')room.push(m.p);else if(m.t==='-')room=room.filter(p=>p[0]!==m.id);else if(m.t==='s')for(const p of m.p)if(p[0]!==room[0][0])seen.push(p)};
  await new Promise(r=>host.onopen=r);
  host.send(JSON.stringify({t:'join',room:'DRAUGI',name:'Jānis',kind:'golf',snow:true}));
  setInterval(()=>{angle+=.066*5/6;host.send(JSON.stringify({t:'p',p:[-292+6*Math.sin(angle),83-6*Math.cos(angle),Math.atan2(Math.cos(angle),-Math.sin(angle)),5,.3,-.3,0]}))},66);
  if(many)for(let i=0;i<10;i++){
    const ws=new WebSocket(base.replace('http','ws')+'/ws',{headers:{origin:base}}),r=9+i*2.2;await new Promise(k=>ws.onopen=k);
    ws.send(JSON.stringify({t:'join',room:'DRAUGI',name:'Draugs '+(i+1),kind:['bmw','golf','s4'][i%3],snow:true}));
    setInterval(()=>{const a=angle*6/r+i*1.7;ws.send(JSON.stringify({t:'p',p:[-287+r*Math.sin(a),81-r*Math.cos(a),Math.atan2(Math.cos(a),-Math.sin(a)),5,.2,-.1,0]}))},66);
  }
  const phone=await open('/?ziema&istaba=DRAUGI',[780,360]);
  await phone.until(ready+"&&!document.getElementById('named').hidden",45000);say('phone ready');
  if(!seasons)await phone.shot('1-ielugums');
  await phone.js("document.getElementById('nameInput').value='Līga';document.querySelector('#nameForm button').click()");
  await phone.until(count(many?12:2));if(!many)assert.deepEqual(room.map(p=>p[1]),['Jānis','Līga']);
  if(many){
    await sleep(4000);await phone.shot('6-divpadsmit');say('fps',await phone.fps());
    await phone.js("document.getElementById('goErrands').click()");await sleep(300);await phone.shot('7-misijas');
    await phone.js("document.getElementById('allMissions').click()");await sleep(1500);await phone.shot('8-misija-gulus');
    await phone.size(390,760);await sleep(900);await phone.shot('9-misija-stavus');
    // An iPhone web app may keep telling the old window size after a turn.
    await phone.js("Object.defineProperty(window,'innerWidth',{get:()=>390});Object.defineProperty(window,'innerHeight',{get:()=>760});0");
    const fits="(()=>{const c=document.getElementById('scene');return Math.abs(c.width/c.height/(c.clientWidth/c.clientHeight)-1)<.02&&(c.clientWidth>c.clientHeight)})()";
    await phone.size(780,360);await phone.until(fits,3000);
    await phone.size(390,760);await phone.until(fits.replace('c.clientWidth>c','c.clientWidth<c'),3000);
    assert.equal(await phone.js("getComputedStyle(document.querySelector('#touch button')).webkitUserSelect"),'none');
    assert.ok(await phone.js("document.querySelector('style').textContent.includes('-webkit-user-select:none')"));
    await phone.js("document.getElementById('goErrands').click()");await sleep(300);await phone.shot('10-misijas-stavus');
    await phone.js("document.getElementById('stopMission').click();document.getElementById('goLobby').click()");
    host.send(JSON.stringify({t:'m',i:0,s:83.4}));
    await phone.until("document.getElementById('players').textContent.includes('misijas 1/2')",5000);
    assert.equal(await phone.js("document.getElementById('players').children.length"),12);await phone.shot('11-istaba');
    await phone.js("document.getElementById('goLobby').click();document.getElementById('goUpdates').click()");await sleep(300);await phone.shot('12-kas-jauns');
  }else if(!seasons){
    assert.equal(await phone.js("matchMedia('(pointer:coarse)').matches"),true);
    await sleep(1200);await phone.shot('2-gulus');say('fps',await phone.fps());
    const spot=await phone.js("(()=>{const r=document.querySelector('[data-key=gas]').getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()");
    await phone.c('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:spot[0],y:spot[1]}]});
    await sleep(2500);const speed=Number(await phone.js("document.getElementById('speed').textContent"));
    await phone.c('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    const first=seen[0],last=seen.at(-1);say('speed',speed,'km/h, received',seen.length,'positions, moved',Math.hypot(last[1]-first[1],last[2]-first[2]).toFixed(1),'m');
    assert.ok(speed>8,'touch gas works');assert.ok(Math.hypot(last[1]-first[1],last[2]-first[2])>3,'others see it move');
    await phone.size(390,760);await sleep(900);await phone.shot('3-stavus');
    await phone.js("document.getElementById('goLobby').click()");await sleep(300);await phone.shot('4-istaba');
    await phone.js("document.getElementById('goLobby').click();document.getElementById('goGarage').click()");await sleep(300);await phone.shot('5-garaza');
  }else{
    host.send(JSON.stringify({t:'season',snow:false}));
    await phone.until("!/ziema/.test(location.search)&&"+count(2),40000);assert.equal(room.length,2);say('phone followed to summer');
  }
  assert.deepEqual(errors,[]);say('PASSED');
}catch(e){code=1;say('FAILED',e.stack)}
await finish();
