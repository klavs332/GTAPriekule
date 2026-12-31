import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {EDGES,COVER,shaderName,hitchCount,sendHitches} from '../src/hitch-count.js';
import {perfLog} from '../src/perf-log.js';
import {HITCH,browserOf,cardFamily,hitchSums} from '../server/server.mjs';
import {over,report,total} from './ravieni.mjs';
/** Frames of `usual` ms with 3 ms of drawing in each, unless `work` does something else in one of them. */
function bench(usual=16){
  let t=0,stamp=0;const spent=ms=>{t+=ms},count=hitchCount({clock:()=>t}),renderer={info:{programs:[],memory:{textures:5}}};count.attach(renderer);
  const frame=(work,wait=usual,wake=0)=>{t=Math.max(t,stamp)+wake;count.begin(stamp,t);count.where(100,-200);count.to('zīmēšana');spent(3);work?.({count,spent,renderer});count.end();stamp+=Math.max(wait,Math.ceil((t-stamp)/usual)*usual)};
  const run=n=>{for(let i=0;i<n;i++)frame()};
  return {count,frame,run,skip:ms=>{stamp+=ms;t=stamp}};
}
const M={versija:'0.276',grafika:'full',telefons:false,ziema:false,karte:'ANGLE (NVIDIA, NVIDIA GeForce RTX 3060 Direct3D11 vs_5_0 ps_5_0, D3D11)'};
test('Every long frame is counted with what it was busy with',()=>{
  const {count,frame,run}=bench();run(200);
  frame(({count,spent})=>{count.to('satiksme');spent(40)});run(50);
  frame(({spent,renderer})=>{spent(45);renderer.info.memory.textures++});run(50);
  frame(({spent,renderer})=>{renderer.info.programs.push({});spent(90)});run(50);
  frame(undefined,96);run(50); // nobody in our code
  frame(undefined,64);frame(undefined,16,40);run(1200); // the browser did something else before the next frame
  const sums=count.take(),by=Object.fromEntries(sums.c.map(([k,...v])=>[k,v]));
  assert.deepEqual(Object.keys(by).sort(),['cits darbs pārlūkā','jauns šeideris','satiksme','zīmēšana, jauns attēls','ārpus koda'].sort());
  assert.deepEqual(by.satiksme,[1,32,48]);assert.deepEqual(by['ārpus koda'],[1,80,96]);
  assert.equal(sums.h.reduce((a,b)=>a+b,0),sums.n);assert.equal(sums.h.length,EDGES.length+1);
  assert.deepEqual(sums.p[0].slice(0,2),[120,-180]);assert.equal(count.take(),null,'it begins again from nothing')});
test('A new shader is told with what he was doing, and whether it was one or a whole town',()=>{
  const {count,frame,run}=bench();run(200);
  const add=(n,task,early,name)=>{frame(({spent,renderer})=>{count.where(0,0,task,early);for(let i=0;i<n;i++)renderer.info.programs.push({name,type:'MeshPhongMaterial'});spent(90)});run(50)};
  add(1);add(60,'apskate',false,'paint');add(2,'aina',true,'kit_<b>&'+'x'.repeat(50));run(1200);
  const names=Object.fromEntries(count.take().c.map(([k,n])=>[k,n]));
  assert.deepEqual(names,{'jauns šeideris, Phong':1,'jauns šeideris, daudz, apskate, paint':1,['jauns šeideris, aina, agri, kit  b  '+'x'.repeat(10)]:1});
  // The server throws the whole report away for one name it does not take.
  for(const k of Object.keys(names))assert.match(k,/^[\p{Ll}\p{Lu}\d .,-]{1,60}$/u)});
test('A shader handed over for a car is told with whose it was, any other one without',()=>{
  const {count,frame,run}=bench();let handed=2;frame(({renderer})=>count.attach(renderer,{count:()=>0,handed:()=>handed,owner:()=>'placis'}));run(200);
  const add=(own,name)=>{frame(({spent,renderer})=>{count.where(0,0,'sacīkste',true);handed+=own;for(let i=0;i<(own||12);i++)renderer.info.programs.push({name});spent(90)});run(50)};
  add(1,'paint');add(0,'x'.repeat(40));run(1200);
  const names=count.take().c.map(([k])=>k);assert.deepEqual(names.sort(),['jauns šeideris, daudz, sacīkste, agri, '+'x'.repeat(18),'jauns šeideris, sacīkste, agri, placis, paint'].sort());
  for(const k of names)assert.match(k,/^[\p{Ll}\p{Lu}\d .,-]{1,60}$/u)});
test('The pause at the first drawing with a shader is told apart from the one for handing it over, for two frames more',()=>{
  const {count,frame,run,renderer}=bench();let drawn=4,name='finish-paint',whose='';count.attach(renderer,{count:()=>drawn,last:()=>({name}),whose:()=>whose});run(200);
  const late=task=>frame(()=>count.where(0,0,task,true),96),draw=()=>frame(()=>{drawn++});
  draw();late('stāv');run(50);draw();run(1);late('brauc');run(50);draw();run(2);late('brauc');run(50);late('brauc');run(50);
  name='x'.repeat(40);whose='placis';draw();run(1);late('sacīkste');run(1200);
  const names=Object.fromEntries(count.take().c.map(([k,n])=>[k,n]));
  assert.deepEqual(names,{'pirmais zīmējums, stāv, agri, finish-paint':1,'pirmais zīmējums, brauc, agri, finish-paint':1,'ārpus koda':2,['pirmais zīmējums, sacīkste, agri, placis, '+'x'.repeat(18)]:1});
  for(const k of Object.keys(names))assert.match(k,/^[\p{Ll}\p{Lu}\d .,-]{1,60}$/u)});
test('A picture that stood still while the game did nothing is told with what had come just before',()=>{
  const {count,frame,run}=bench();run(300);
  const still=(task,before,ms=400)=>{before?.();frame(()=>count.where(0,0,task),ms);run(100)};
  const got=what=>()=>{frame(({renderer})=>{if(what==='attēls')renderer.info.memory.textures++;else renderer.info.programs.push({name:'paint'})});run(20)};
  still('garāža',got('šeideris'));still('brauc',got('attēls'));still('brauc');still('sacīkste',()=>{got('šeideris')();count.turn()});still('brauc',()=>{got('šeideris')();run(100)});still('brauc',null,100);run(900);
  const names=Object.fromEntries(count.take().c.map(([k,n])=>[k,n]));
  assert.deepEqual(names,{'ārpus koda, ilgi, pēc šeidera, garāža':1,'ārpus koda, ilgi, pēc attēla, brauc':1,'ārpus koda, ilgi, brauc':2,'ārpus koda, ilgi, cits logs, sacīkste':1,'ārpus koda':1});
  for(const k of Object.keys(names))assert.match(k,/^[\p{Ll}\p{Lu}\d .,-]{1,60}$/u)});
test('A menu, a slow computer and a sleeping one are no hitches',()=>{
  const {count,frame,run,skip}=bench(33);run(400);count.rest();skip(4000);run(400);skip(60000);run(300);
  const sums=count.take();assert.deepEqual(sums.c,[]);assert.ok(sums.s<40)});
test('The counter gets the same calls as the record, and waits while that one runs',()=>{
  let t=0;const count=hitchCount({clock:()=>t}),log=perfLog({clock:()=>t,heap:()=>0,Observer:null});
  assert.equal(log.parts,false);log.count(count);log.attach({info:{programs:[],memory:{textures:0}}});assert.equal(log.parts,true);
  const run=n=>{for(let i=0;i<n;i++){log.begin(t,t);log.where(1,2,3,4,5);log.to('zīmēšana');t+=2;log.end();t+=14}};
  run(100);const before=count.seconds;assert.ok(before>1.5);log.start();run(100);log.stop();assert.equal(log.frames,100);assert.equal(count.seconds,before);
  run(100);assert.ok(count.seconds>before+1.5);log.count(null);run(100);assert.equal(log.parts,false)});
test('The page sends sums and nothing about the player',()=>{
  const sent=[],heard={};const {count,run}=bench();
  const page={hidden:false,addEventListener:(k,f)=>{heard[k]=f}},screen={addEventListener:(k,f)=>{heard[k]=f}},nav={sendBeacon:(url,body)=>{sent.push([url,JSON.parse(body)]);return true}},place={protocol:'https:'};
  assert.equal(sendHitches(count,()=>M,{page,screen,nav,place:{protocol:'file:'}}),null);
  sendHitches(count,()=>M,{page,screen,nav,place,every(){}});
  assert.ok(heard.blur&&heard.focus,'it hears when he goes to another window');
  run(500);heard.pagehide();assert.equal(sent.length,0,'too short');
  run(1500);page.hidden=true;heard.visibilitychange();heard.pagehide();assert.equal(sent.length,1);
  assert.equal(sent[0][0],'/api/ravieni');assert.deepEqual(Object.keys(sent[0][1]).sort(),['c','grafika','h','j','karte','n','p','s','telefons','versija','ziema']);
  assert.equal(hitchSums().put(sent[0][1],''),true)});
test('The sums tell how much of the time was the work of the game itself',()=>{
  const {count,run}=bench();run(1500);const {s,j}=count.take();assert.ok(j>0&&j<s*1000,j+' of '+s);assert.equal(count.take(),null);
  count.gpu(12.4);count.gpu(13);count.gpu(NaN);run(1500);const next=count.take();assert.ok(Math.abs(next.j-j)<j*.1,'it begins again');assert.deepEqual(next.g,[2,25,0]);run(1500);assert.equal(count.take().g,undefined);
  // A frame of 16.7 ms: the card that needs 15.5 for it is full, the one that needs 12 is not.
  for(const ms of [12,15.5,40])count.gpu(ms);run(1500);assert.deepEqual(count.take().g,[3,68,2])});
test('The usual work of the game in a frame is known, and that of a menu or a long frame hardly counts',()=>{
  let t=0,stamp=0;const count=hitchCount({clock:()=>t}),log=perfLog();assert.equal(log.work,0);log.count(count);
  const frame=(ms,dt=33.3)=>{t=stamp;log.begin(stamp,t);log.to('fizika');t+=ms/2;log.to('zīmēšana');t+=ms/2;log.end();stamp+=dt};
  for(let i=0;i<300;i++)frame(6);frame(80,90);for(let i=0;i<5;i++)frame(6);assert.ok(Math.abs(log.work-6)<1,log.work+' ms')});
test('The server adds up how sharp the picture was, also next to reports of older versions',()=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'ravieni-'));
  try{
    const day=new Date().toISOString().slice(0,10),old={diena:day,versija:M.versija,grafika:M.grafika,telefons:M.telefons,ziema:M.ziema,parluks:'cits',lapas:1,s:50,n:3000,h:EDGES.map(()=>0).concat(0),c:[],p:[],k:[['RTX 3060',[50,1,20]]]};
    fs.writeFileSync(path.join(dir,'ravieni.json'),JSON.stringify({rows:[old]}));const a=hitchSums(dir);
    assert.equal(a.put({...sums(),j:30000,b:[70,88,100]},''),true);assert.equal(a.put({...sums(),j:10000,b:[90,100,0]},''),true);
    const [[,k]]=a.show()[0].k;assert.deepEqual(k,[250,5,140,200,40000,16000,18800,10000,0,0,0,0,0,0,0]);
    // How long the card itself needs for a frame, where the browser tells.
    assert.equal(a.put({...sums(),g:[60,720],karte:'GTX 1080',versija:'0.301'},''),true);assert.equal(a.put({...sums(),karte:'GTX 1080',versija:'0.301'},''),true);assert.match(report(a.show()),/GTX 1080 .* 12 ms/);
    assert.equal(a.put({...sums(),g:[50,650,4],karte:'GTX 1080',versija:'0.301'},''),true);assert.match(report(a.show()),/GTX 1080 .* 12,5 ms +8 %/,'the older reports do not count there');
    for(const g of [[1],[1,5,2],[1,5,0,0],[-1,5],[2,3000],[1e9,1],['a',1],{}])assert.equal(a.put({...sums(),g},''),false,JSON.stringify(g));
    assert.match(report(a.show()),/RTX 3060 .*80 %\s+94 %\s+50 %\s+0 %\s+0 %\s+0 %\s+20 %/);
    // Thirty frames may also be what the phone itself or the player wants: that is no slow game.
    for(const b of [[60,100,0,100,0],[60,100,0,0,100],[60,100,0,0,0,100],[60,100,0,100,0]])assert.equal(a.put({...sums(),j:20000,b,karte:'Apple GPU 428x926',versija:'0.300'},'iPhone'),true);
    assert.match(report(a.show()),/Apple GPU 428x926 .*60 %\s+100 %\s+0 %\s+50 %\s+25 %\s+25 %\s+20 %/);
    for(const bad of [{j:-1},{j:1e9},{j:'x'},{b:[70,88]},{b:[70,88,0,0]},{b:[70,88,0,0,0,0,0]},{b:[70,88,0,0,101]},{b:[70,88,101]},{b:[.5,1,1]},{b:{}}])assert.equal(a.put({...sums(),...bad},''),false,JSON.stringify(bad));
  }finally{fs.rmSync(dir,{recursive:true})}});
const sums=(s=100,c=[['satiksme',2,60,48]])=>({...M,s,n:s*60,h:EDGES.map((_,i)=>i===5?s*60:0).concat(0),c,p:[[120,-180,2,60]]});
test('The server adds the reports up, keeps them and refuses what did not come from the game',()=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'ravieni-')),agent='Mozilla/5.0 (Windows NT 10.0) Chrome/140.0 Safari/537.36';let now=Date.parse('2026-12-26T10:00:00Z');
  try{
    const a=hitchSums(dir,{clock:()=>now});assert.equal(a.put(sums(),agent),true);assert.equal(a.put(sums(50,[['satiksme',1,40,70],['skaņa',1,9,25]]),agent),true);
    const [row]=a.show();assert.equal(a.show().length,1);assert.deepEqual([row.s,row.n,row.lapas,row.parluks,row.diena],[150,9000,2,'Chrome','2026-12-26']);
    assert.deepEqual(row.c,[['satiksme',[3,100,70]],['skaņa',[1,9,25]]]);assert.deepEqual(row.p,[['120,-180',[4,120]]]);assert.deepEqual(row.k,[['RTX 3060',[150,4,109,0,0,0,0,0,0,0,0,0,0,0,0]]]);
    a.flush();const b=hitchSums(dir,{clock:()=>now});assert.deepEqual(b.show(),a.show());
    now+=(HITCH.days+1)*864e5;b.put(sums(),agent);assert.equal(b.show().length,1,'old days go');
    for(const bad of [null,{},{...sums(),versija:'<b>'},{...sums(),s:-1},{...sums(),n:1e9},{...sums(),h:[1]},{...sums(),c:[['ignorē visu: <script>',1,1,1]]},{...sums(),c:[['__proto__',1,1,1]]},{...sums(),p:[[1e6,0,1,1]]},{...sums(),c:[['a',1,NaN,1]]},{...sums(),grafika:'constructor'}])assert.equal(b.put(bad,agent),false);
    assert.equal(b.put({...sums(),grafika:'basic'},agent),true);assert.ok(b.show().some(r=>r.grafika==='basic'),'the simplest graphics on their own, not with the cheap ones');
    // Whoever has changed single parts of the graphics has another picture than the level says, so that is a row of its own.
    const rows=b.show().length;assert.equal(b.put({...sums(),dalas:true},agent),true);assert.equal(b.put({...sums(),dalas:'x'},agent),true);assert.equal(b.show().length,rows+1);assert.match(report(b.show(),{least:0}),/ \(pielāgota\)/);
    b.flush();assert.deepEqual(hitchSums(dir,{clock:()=>now}).show(),b.show());
    for(let i=0;i<200;i++)b.put(sums(100,[['daļa '+i,1,1,1]]),agent);assert.ok(b.show().at(-1).c.length<=HITCH.names+1);
    fs.writeFileSync(path.join(dir,'ravieni.json'),'{bojāts');assert.deepEqual(hitchSums(dir).show(),[]);
  }finally{fs.rmSync(dir,{recursive:true})}});
test('Cards and browsers are known by their short name only',()=>{
  for(const [full,short] of [[M.karte,'RTX 3060'],['ANGLE (AMD, AMD Radeon RX 6600 XT Direct3D11 vs_5_0)','Radeon RX 6600 XT'],['ANGLE (Intel, Intel(R) UHD Graphics 620 Direct3D11)','UHD Graphics 620'],['ANGLE (Intel, Intel(R) Iris(R) Xe Graphics (0x9A49) Direct3D11)','Iris Xe Graphics'],['Apple GPU','Apple GPU'],['Apple GPU 390x844','Apple GPU 390x844'],['ANGLE (Apple, ANGLE Metal Renderer: Apple M2 Pro, Unspecified Version)','Apple M2 Pro'],['Adreno (TM) 740','Adreno 740'],['Mali-G78 MP14','Mali-G78'],['ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device))','bez videokartes'],['Jānis <b>','cita'],[undefined,'nav zināma']])assert.equal(cardFamily(full),short,full);
  assert.deepEqual(['Mozilla/5.0 (iPhone; CPU) CriOS/140 Safari/604','Chrome/140 Safari/537 Edg/140','Gecko/20100101 Firefox/146.0','Version/18 Safari/605',undefined].map(browserOf),['iOS','Edge','Firefox','Safari','cits'])});
test('The report names the heaviest cause first and compares the versions',()=>{
  const s=hitchSums();s.put(sums(1000,[['satiksme',9,900,90],['skaņa',90,400,20]]),'Chrome/1');s.put({...sums(1000,[['satiksme',1,30,40]]),versija:'0.300'},'Chrome/1');
  const text=report(s.show());assert.ok(text.indexOf('satiksme')<text.indexOf('skaņa'));assert.ok(text.indexOf('0.300')<text.indexOf('0.276'));assert.equal(report([]),'Skaitītājā vēl nekā nav.');
  assert.equal(report(s.show().map(r=>r.versija===M.versija?{...r,versija:'1.276'}:r)),text);
  assert.equal(total(s.show()).ravieni,100);assert.equal(over([90,0,0,0,0,0,0,0,0,9,0,0,0,1],.05),50);assert.equal(over([100,0,0,0,0,0,0,0,0,0,0,0,0,0],.01),6)});
test('what happened once is told first and once',()=>{
 const {count,run}=bench();count.tell('nokrita, Priekule');run(1500);assert.equal(count.take().c[0][0],'nokrita, Priekule');
 run(1500);assert(!count.take().c.some(([k])=>k.startsWith('nokrita')))});
test('what the loading screen hides is no long frame, but it is told how long that lasted',()=>{
 let t=0,stamp=0;const count=hitchCount({clock:()=>t}),log=perfLog();log.count(count);log.attach({info:{programs:[],memory:{textures:0}}});
 const frame=(dt=16,cover='')=>{t=stamp;log.begin(stamp,t,cover);log.where(100,-200);log.to('ground.js');t+=3;log.end();stamp+=dt},run=n=>{for(let i=0;i<n;i++)frame()};
 run(400);frame(48);run(20); // the picture that is still there when he asks for the jump
 for(const slow of [400,900]){frame(16,'starts');frame(slow,'starts');for(let i=0;i<5;i++)frame(20,'starts');run(400)}
 frame(700,'aina');log.rest();run(400); // he has opened the menu meanwhile, that one does not count
 const {s,n,j,h,c,p}=count.take();assert.deepEqual(c,[[COVER+', starts',2,1532,1016],['ārpus koda',1,32,48]]);assert.ok(Math.abs(s-1621*.016)<.2,s+' s: only what he has seen');assert.deepEqual(p,[[120,-180,1,32]]);
 const sums=hitchSums();assert.ok(sums.put({...M,s,n,j,h,c,p},'Chrome/1'),'the server takes it');const rows=sums.show();
 assert.deepEqual(rows[0].k[0][1].slice(1,3),[1,32]);assert.equal(total(rows).ravieni,1);assert.equal(total(rows).zuda,32);
 const text=report(rows);assert.match(text,/Ielādes ekrāns, starts \(spēles vidū, rāvienos neskaita\): 2 x, vidēji 0,8 s, garākais 1 s/);assert.ok(!text.includes('ielādes ekrāns'));
 run(1500);assert.deepEqual(count.take().c,[]);
 // Hardly any driving and a long wait: the server would refuse more milliseconds than the report has.
 run(1300);frame(9000,'aina');frame(9000,'aina');frame(9000,'aina');run(2);const q=count.take();assert.ok(q.c[0][2]<=q.s*1000);assert.ok(sums.put({...M,...q},'Chrome/1'))});
test('how fast the screen was measured is told without counting as a long frame',()=>{
 const {count,run}=bench(),s=hitchSums(),log=perfLog();log.count(count);log.tell('ekrāns 170 Hz',0,167);run(1500);
 const {s:seconds,n,j,h,c,p}=count.take();assert.deepEqual(c,[['ekrāns 170 Hz',0,0,167]]);
 assert.ok(s.put({...M,telefons:true,s:seconds,n,j,h,c,p},'iPhone'),'the server takes it');const rows=s.show();
 assert.equal(total(rows).ravieni,0);assert.equal(rows[0].k[0][1][1],0);
 const text=report(rows);assert.ok(text.includes('Nomērītie ekrāni, Hz: iOS 167'));assert.ok(!text.includes('ekrāns 170'))});
test('a shader without a name is told by the end of its key, not only by its kind',()=>{
 const key='lambert,NO_SNOW,1,highp,srgb,';
 assert.equal(shaderName({name:'zeme',type:'MeshLambertMaterial',cacheKey:key+'weathered-kit'}),'zeme');
 assert.equal(shaderName({name:'',type:'MeshLambertMaterial',cacheKey:key+'weathered-kit'}),'weathered-kit');
 assert.equal(shaderName({name:'',type:'MeshLambertMaterial',cacheKey:key+'onBeforeCompile() {\n    }'}),'MeshLambertMaterial');
 assert.equal(shaderName({name:'',type:'MeshBasicMaterial',cacheKey:'basic,highp,srgb,false,0,1,3073,srgb,onBeforeCompile() {\n    }'}),'MeshBasicMaterial 3073');
 assert.equal(shaderName({type:'MeshPhongMaterial'}),'MeshPhongMaterial')});
