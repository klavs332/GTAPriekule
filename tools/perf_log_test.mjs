import test from 'node:test';
import assert from 'node:assert/strict';
import {perfLog,hitches,windows} from '../src/perf-log.js';
import {study,report} from './zurnals.mjs';
import {digest,overview,platform,card} from './merijumi.mjs';
import {perfShare,due} from '../src/perf-share.js';
/** A graphics card and a clock that do only what they are told. */
function bench({timer=true}={}){
 let t=0;const spent=ms=>{t+=ms},results=[];let cost=4;
 const gl={QUERY_RESULT:1,QUERY_RESULT_AVAILABLE:2,getExtension:n=>timer&&n.startsWith('EXT_disjoint')?{TIME_ELAPSED_EXT:3,GPU_DISJOINT_EXT:4}:null,getParameter:()=>false,
  createQuery:()=>({}),beginQuery(_,q){results.push(q);q.v=0},endQuery(){results.at(-1).v=cost*1e6},getQueryParameter:(q,w)=>w===1?q.v:true,deleteQuery(){},
  texSubImage2D(){spent(30)},linkProgram(){spent(25)},drawElements(){},bufferData(){}};
 const renderer={getContext:()=>gl,info:{programs:[]},shadowMap:{render(){spent(1)}}},log=perfLog({clock:()=>t,heap:()=>1048576*50,Observer:null});
 log.attach(renderer);
 let stamp=0;
 const frame=(work=()=>{},wait=16)=>{t=Math.max(t,stamp);log.begin(stamp);log.where(100,200,10,3,1);log.to('zīmēšana');spent(3);gl.drawElements();renderer.shadowMap.render();work({gl,spent,log,renderer});log.end();const used=t-stamp;stamp+=Math.max(wait,Math.ceil(used/16)*16)};
 return {log,frame,gl,renderer,gpu:v=>{cost=v},skip:ms=>{stamp+=ms;t=stamp}};
}
test('every hitch gets its cause',()=>{
 const {log,frame,gpu}=bench();frame();assert.equal(log.frames,0);
 log.start();for(let i=0;i<300;i++){
  if(i===100)frame(({gl})=>gl.texSubImage2D(0,0,0,0,2048,512,0,0,new Uint8Array(4)));
  else if(i===150)frame(({log,spent})=>{log.to('satiksme');spent(40)});
  else if(i===200){gpu(60);frame(undefined,64);gpu(4)}
  else if(i===250)frame(undefined,80);
  else frame();
 }
 log.stop();
 const data=JSON.parse(JSON.stringify(log.data({versija:'1'}))),found=study(data);
 assert.deepEqual(found.list.map(h=>[h.i,h.cause]),[[100,'spēles kods: GL attēli'],[150,'spēles kods: satiksme'],[200,'videokarte'],[250,'ārpus spēles koda']]);
 assert.equal(data.dt.length,300);
 const row=data.detail.flatMap(d=>d.rows.map((r,k)=>[d.from+k,r])).find(([i])=>i===101)[1],col=n=>row[data.columns.indexOf(n)];
 assert.deepEqual([col('draws'),col('x'),col('z'),col('speed'),col('cars'),col('cpu')],[1,100,200,36,3,4]);
 const parts=row.at(-1),named=Object.fromEntries(parts.filter((_,i)=>!(i%2)).map((s,i)=>[data.sections[s],parts[2*i+1]]));
 assert.deepEqual(named,{'zīmēšana':3,'ēnas':1});
 assert.match(report(data),/Rāvieni: 4,/)});
test('a pause is no hitch, and without a timer the card is not blamed',()=>{
 const {log,frame,skip}=bench({timer:false});log.start();for(let i=0;i<200;i++){if(i===120){log.rest();skip(5000)}frame(undefined,i===160?90:16)}log.stop();
 const {list}=study(log.data());assert.deepEqual(list.map(h=>[h.i,h.cause]),[[160,'ārpus spēles koda vai videokarte (nav mērīta)']])});
test('everything is put back, and a stopped record costs nothing',()=>{
 const {log,frame,gl,renderer}=bench(),before={...gl},shade=renderer.shadowMap.render;
 log.start();assert.notEqual(gl.linkProgram,before.linkProgram);frame(({gl,renderer})=>{gl.linkProgram();renderer.info.programs.push({name:'zāle'})});log.stop();
 assert.deepEqual({...gl},before);assert.equal(renderer.shadowMap.render,shade);
 assert.ok(log.data().events.some(e=>e[2]==='šeideris'&&e[3]==='zāle'));
 frame();assert.equal(log.frames,1);assert.equal(log.to('x'),null)});
test('hitches are judged by the usual frame, and only so many frames are kept whole',()=>{
 const at=(usual,bad)=>{const l=Array(300).fill(usual);l[150]=bad;return hitches(l)};
 assert.deepEqual([at(16.7,33.4),at(16.7,18),at(6.9,13.9),at(6.9,20.8)],[[150],[],[],[150]]);
 const dt=Array(1000).fill(10);dt[500]=90;
 dt[800]=50;
 const kept=windows(dt,60);assert.ok(kept.some(([a,b])=>a<=500&&b>500));assert.ok(!kept.some(([a,b])=>a<=800&&b>800));
 assert.deepEqual(hitches([]),[]);assert.deepEqual(perfLog({Observer:null}).data().dt,[])});
test('a long record is whole beyond one block of memory',()=>{
 const {log,frame}=bench();log.start();for(let i=0;i<5000;i++)frame();log.stop();const d=log.data();
 assert.equal(d.dt.length,5000);assert.equal(d.seconds.reduce((a,r)=>a+r[2],0),5000);assert.deepEqual([d.dt[2047],d.dt[2048],d.gpu[2048]],[16,16,4])});
test('long work that the browser reports later goes to the frame it held up',()=>{
 let tell;class Watcher{static supportedEntryTypes=['long-animation-frame'];constructor(f){tell=f}observe(){}disconnect(){}}
 let t=0;const log=perfLog({clock:()=>t,heap:()=>0,Observer:Watcher});log.start();let stamp=0;
 for(let i=0;i<200;i++){t=stamp;log.begin(stamp);t+=2;log.end();stamp+=i===100?100:16}
 tell({getEntries:()=>[{startTime:1605,duration:90},{startTime:-50,duration:60}]});log.stop();
 const data=log.data();assert.deepEqual(data.events.map(e=>[e[1],e[2]]),[[100,'garš darbs']]);
 assert.deepEqual(study(data).list.map(h=>[h.i,h.cause]),[[100,'cits darbs galvenajā pavedienā']])});
test('a frame held up beside a new shader is put down to it, whatever waited',()=>{
 const {log,frame}=bench();log.start();
 for(let i=0;i<200;i++)frame(i===99?({renderer})=>renderer.info.programs.push({name:'lukturis'}):i===100?({log,spent})=>{log.to('mazā karte');spent(300)}:undefined);log.stop();
 assert.deepEqual(study(log.data()).list.map(h=>[h.i,h.cause]),[[100,'jauns šeideris']])});
/** A browser that drives: `run(seconds)` draws frames and says after each one whether the car moves. */
function drive({kept={},yes=()=>true,possible=true,speed=20}={}){
 let t=1e6,hide;const sent=[],waiting=[],store={getItem:k=>kept[k]??null,setItem(k,v){kept[k]=v}},page={hidden:false,addEventListener:(_,f)=>{hide=f}};
 const log=perfLog({clock:()=>t,heap:()=>0,Observer:null});
 const share=perfShare({info:()=>({versija:'1.2'}),allowed:yes,log,store,page,clock:()=>1e12+t,possible,send:async(blob,leaving)=>{sent.push({blob,leaving})},idle:f=>waiting.push(f)});
 const settle=async()=>{for(const f of waiting.splice(0))f();await new Promise(r=>setTimeout(r,30))};
 return {log,share,sent,kept,settle,run(seconds,{v=speed,acted=false}={}){for(let i=0;i<seconds*50;i++){t+=20;log.begin(t,t);log.where(0,0,v,0,0);log.end();share.tick(t,{still:v===0,acted})}},hide(){page.hidden=true;hide();page.hidden=false}};
}
const unpacked=async({blob})=>JSON.parse(await new Response(blob.stream().pipeThrough(new DecompressionStream('gzip'))).text());
test('a record goes out when the car stands, twice in a session and not again the same day',async()=>{
 const d=drive();d.run(5,{acted:true});assert.equal(d.log.on,false,'a scene is not driving');
 d.run(95);assert.equal(d.log.on,false);await d.settle();assert.equal(d.sent.length,0,'not while he drives');
 d.run(1,{v:0});await d.settle();assert.equal(d.sent.length,1);const m=await unpacked(d.sent[0]);
 assert.deepEqual([m.format,m.info.versija,m.info.dala],[1,'1.2','sākums']);assert.ok(m.dt.length>4400&&m.dt.length<4600);assert.equal(d.log.frames,0,'its memory is free again');
 d.run(400);assert.equal(d.log.on,false);d.run(110);assert.equal(d.log.on,true,'after ten minutes');d.run(90);d.share.rest();await d.settle();
 assert.equal((await unpacked(d.sent[1])).info.dala,'vēlāk');d.run(900);assert.equal(d.sent.length,2);
 const again=drive({kept:d.kept});again.run(700);assert.equal(again.log.on,false);assert.equal(again.sent.length,0);
 assert.deepEqual(due(JSON.stringify({'sākums':1}),1+21*3600e3).map(p=>p[0]),['sākums','vēlāk']);assert.equal(due('bojāts',5).length,2)});
test('without a stop it goes out all the same, and with the page that is closed too',async()=>{
 const d=drive();d.run(100);d.run(31);await d.settle();assert.equal(d.sent.length,1);
 const e=drive();e.run(10);e.hide();await e.settle();assert.equal(e.sent.length,0,'too little');e.run(10);e.hide();await e.settle();assert.equal(e.sent.length,1);assert.equal(e.sent[0].leaving,true)});
test('nothing is measured when he does not want it, or stands still',async()=>{
 const off=drive({yes:()=>false});off.run(200);off.share.rest();await off.settle();assert.equal(off.sent.length+off.log.frames,0);
 let yes=true;const late=drive({yes:()=>yes});late.run(20);yes=false;late.share.changed();assert.equal(late.log.on,false);late.run(200);late.share.rest();await late.settle();assert.equal(late.sent.length,0);
 const bot=drive({possible:false});bot.run(200);assert.equal(bot.log.on,false);
 const parked=drive({speed:0});parked.run(300);await parked.settle();assert.equal(parked.sent.length,0)});
test('the overview of everybody',()=>{
 const make=(info,bad)=>{const {log,frame}=bench();log.start();for(let i=0;i<600;i++)frame(i%100===50?({log,spent})=>{log.to(bad);spent(40)}:undefined);log.stop();return digest(JSON.parse(JSON.stringify(log.data(info))))};
 const phone='Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Version/17.0 Mobile/15E148 Safari/604.1',pc='Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/140.0.0.0 Safari/537.36 Edg/140.0.0.0';
 assert.equal(platform({parluks:phone,telefons:true}),'iPhone/iPad · Safari');assert.equal(platform({parluks:pc}),'Windows · Edge');
 assert.equal(card('ANGLE (NVIDIA, NVIDIA GeForce RTX 3060 (0x00002504) Direct3D11 vs_5_0 ps_5_0, D3D11)'),'NVIDIA GeForce RTX 3060');assert.equal(card('ANGLE (Apple, ANGLE Metal Renderer: Apple M1, Unspecified Version)'),'Apple M1');assert.equal(card('Apple GPU'),'Apple GPU');
 const text=overview([make({versija:'1.9',parluks:phone,telefons:true,grafika:'light',videokarte:'Apple GPU'},'satiksme'),make({versija:'1.10',parluks:pc,grafika:'ultra',videokarte:'x'},'satiksme'),make({versija:'1.10',parluks:pc,grafika:'full',videokarte:'x'},'skaņa')]);
 assert.match(text,/Mērījumi: 3, versijas 1\.9, 1\.10/);assert.match(text,/2 no 3  spēles kods: satiksme/);assert.match(text,/ 2 .*Windows · Edge/);assert.equal(overview([]),'Nav neviena mērījuma')});
