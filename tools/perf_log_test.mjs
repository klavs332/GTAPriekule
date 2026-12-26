import test from 'node:test';
import assert from 'node:assert/strict';
import {perfLog,hitches,windows} from '../src/perf-log.js';
import {study,report} from './zurnals.mjs';
import {askedLog,logs} from '../src/perf-link.js';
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
 log.mark();log.stop();
 const data=JSON.parse(JSON.stringify(log.data({versija:'1'}))),found=study(data);
 assert.deepEqual(found.list.map(h=>[h.i,h.cause]),[[100,'spēles kods: GL attēli'],[150,'spēles kods: satiksme'],[200,'videokarte'],[250,'ārpus spēles koda']]);
 assert.equal(data.dt.length,300);assert.deepEqual(data.marks,[299]);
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
test('hitches are judged by the usual frame, and the marks come first when room is short',()=>{
 const at=(usual,bad)=>{const l=Array(300).fill(usual);l[150]=bad;return hitches(l)};
 assert.deepEqual([at(16.7,33.4),at(16.7,18),at(6.9,13.9),at(6.9,20.8)],[[150],[],[],[150]]);
 const dt=Array(1000).fill(10);dt[500]=90;
 const kept=windows(dt,[900],60);assert.ok(kept.some(([a,b])=>a<=900&&b>900));assert.ok(!kept.some(([a,b])=>a<=500&&b>500));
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
test('the address shows the switch, wherever the word stands in it',()=>{
 for(const [href,want] of [['https://a/?zurnals','ja'],['https://a/?ziema&zurnals#x','ja'],['https://a/?zurnals=','ja'],['https://a/#zurnals','ja'],['https://a/?zurnals=nav','nav'],['https://a/',''],['https://a/?zurnalsx','']])assert.equal(askedLog(href),want,href);
 assert.deepEqual(['ja','sāk','nav',null].map(logs),[true,true,false,false])});
test('a frame held up beside a new shader is put down to it, whatever waited',()=>{
 const {log,frame}=bench();log.start();
 for(let i=0;i<200;i++)frame(i===99?({renderer})=>renderer.info.programs.push({name:'lukturis'}):i===100?({log,spent})=>{log.to('mazā karte');spent(300)}:undefined);log.stop();
 assert.deepEqual(study(log.data()).list.map(h=>[h.i,h.cause]),[[100,'jauns šeideris']])});
