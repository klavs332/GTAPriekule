// The boards of all players on every course: src/track-leaders.js and courseBoards() in server/server.mjs.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {test} from 'node:test';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
import {COURSES,TRACKS,createServer} from '../server/server.mjs';
import {trackLeaders,parse,dayOf,dayText,SEND,KEPT,lapOf} from '../src/track-leaders.js';
import {progress} from '../src/saves.js';
import {travels} from '../src/account.js';
const kiwi={id:'kiwi',length:COURSES.kiwi.length},loop={id:'cilpa',length:COURSES.cilpa.length,points:true},today=dayOf(),L=kiwi.length;

test('The server knows every course of the game with its length',async()=>{
 const out=await build({stdin:{resolveDir:fileURLToPath(new URL('../src/',import.meta.url)),contents:`
  import {events,rounds,ladder,byPoints} from './career.js';import {routes,masterRoutes,iceRoute,vecpilsRoute} from './routes.js';import {trackOf} from './drift-tracks.js';
  import {gonka,trials} from './ligo.js';import {gonkaRoute} from './routes.js';
  export const list={};for(const e of [...events,...ladder.flatMap(rounds)])if(e.type!=='lideris'){const r=e.type==='drifts'?trackOf(e.id):masterRoutes[e.id]||(e.id===vecpilsRoute.id?vecpilsRoute:e.winter?iceRoute:routes[e.route||e.id]);list[r.id]={length:Math.round(r.length),laps:byPoints(e)?0:r.laps||0,more:byPoints(e)}}
  for(const t of trials)list['ligo.'+t.key]={length:Math.round(t.length),laps:0,more:false};list['ligo.gonka']={length:Math.round(gonkaRoute.length),laps:gonka.laps,more:false}`},
  bundle:true,write:false,format:'esm',platform:'node',loader:{'.bin':'binary','.hdr':'binary','.jpg':'dataurl'}});
 const {list}=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].contents).toString('base64'));
 assert.deepEqual(COURSES,list,'write new and changed courses into COURSES in server/server.mjs');
});
test('The mark by a name comes only from the account',async()=>{
 const data=fs.mkdtempSync(path.join(os.tmpdir(),'zimes-')),game=path.join(data,'spele.html');fs.writeFileSync(game,'<!doctype html><title>x</title>');
 const key=createHash('sha256').update('dev@example.org').digest('hex'),open=async badges=>{const s=createServer({game,data,badges});await new Promise(r=>s.listen(0,'127.0.0.1',r));return s};
 let s=await open(new Map([[key,true]]));const at=()=>'http://127.0.0.1:'+s.address().port,post=async(to,body)=>(await fetch(at()+to,{method:'POST',headers:{origin:at()},body:JSON.stringify(body)})).json();
 const send=(id,more={},name='D')=>post('/api/trases',{id:id.repeat(20),name,course:'uguns',results:{uguns:[90+id.charCodeAt(0)/10,'bmw',231,today,COURSES.uguns.length]},...more}),marks=t=>t.top.map(r=>[r[0],r[6]]);
 try{
  const {token}=await post('/api/konts',{do:'jauns',email:'dev@example.org',password:'parole-123',mark:'abcdefgh1',data:{}}),{ticket}=await post('/api/konts',{do:'zime',token});
  assert.deepEqual(marks(await send('a',{ticket})),[['D',true]]);
  // The same name, a used ticket or a mark that the page itself claims give nothing. Nobody is told the key of the account.
  const t=await send('b',{ticket,badge:true,account:key});assert.deepEqual(marks(t),[['D',true],['D',undefined]]);assert.ok(!JSON.stringify(t).includes(key));
  assert.deepEqual(marks(await send('a',{},'Dace')),[['Dace',true],['D',undefined]],'it stays with a letter without a ticket');
  await s.stop();s=await open(new Map([[key,'cm']]));assert.deepEqual(marks(await post('/api/trases',{course:'uguns'})),[['Dace','cm'],['D',undefined]],'after a restart, as the list says now');
  await s.stop();s=await open(new Map());assert.deepEqual(marks(await post('/api/trases',{course:'uguns'})),[['Dace',undefined],['D',undefined]],'and gone with the list');
 }finally{await s.stop();fs.rmSync(data,{recursive:true,force:true})}
});
test('What was driven at Līgo before is on the same boards, with nothing in place of what was not kept',async()=>{
 const data=fs.mkdtempSync(path.join(os.tmpdir(),'ligo-')),game=path.join(data,'spele.html');fs.writeFileSync(game,'<!doctype html><title>x</title>');
 const keyFor=c=>createHash('sha256').update(c.repeat(20)).digest('base64url').slice(0,22);
 fs.writeFileSync(path.join(data,'tabula.json'),JSON.stringify({players:{[keyFor('a')]:{name:'Anna',results:{'ligo.main':[61.24,'golf3t'],'ligo.gonka.ziema':[330,null]}},[keyFor('b')]:{name:'Jānis',results:{'ligo.main':[58.5,'s4']}}}}));
 const open=async()=>{const s=createServer({game,data});await new Promise(r=>s.listen(0,'127.0.0.1',r));return s};let s=await open();
 const post=async(to,body)=>{const at='http://127.0.0.1:'+s.address().port;return (await fetch(at+to,{method:'POST',headers:{origin:at},body:JSON.stringify(body)})).json()},board=(course='ligo.main',more={})=>post('/api/trases',{course,...more});
 const M=COURSES['ligo.main'].length;
 try{
  assert.deepEqual(await board(),{count:2,place:0,top:[['Jānis',58.5,'s4',null,null,null],['Anna',61.24,'golf3t',null,null,null]]});
  assert.deepEqual((await board('ligo.gonka.ziema')).top,[['Anna',330,null,null,null,null]]);
  // A page brings its record twice, with and without the details, in any order: they stay. A slower run leaves the old one.
  const id='a'.repeat(20),mine={id,name:'Anna'};
  await post('/api/tabula',{...mine,results:{'ligo.main':[57.1,'bmw']}});assert.deepEqual((await board()).top[0],['Anna',57.1,'bmw',null,null,null]);
  assert.deepEqual((await board('ligo.main',{...mine,results:{'ligo.main':[57.1,'bmw',231,today,M,null]}})).top[0],['Anna',57.1,'bmw',231,today,null]);
  await post('/api/tabula',{...mine,results:{'ligo.main':[57.1,'bmw']}});await board('ligo.main',{...mine,results:{'ligo.main':[60,'golf',150,today,M,null]}});
  // Nobody can send one without a day, or a time that Līgo does not allow.
  await board('ligo.main',{id:'c'.repeat(20),name:'C',results:{'ligo.main':[50,'bmw',null,null,M,null],'ligo.joker':[20,'bmw',231,today,COURSES['ligo.joker'].length,null]}});
  await s.stop();s=await open();assert.deepEqual((await board()).top,[['Anna',57.1,'bmw',231,today,null],['Jānis',58.5,'s4',null,null,null]]);assert.equal((await board('ligo.joker')).count,0);
 }finally{await s.stop();fs.rmSync(data,{recursive:true,force:true})}
 // The page: his record of before counts, and only a better run is kept.
 const m={},t=trackLeaders({read:k=>m[k]??null,save:(k,v)=>{m[k]=v},today:()=>20261231}),c={id:'ligo.main',length:M,old:()=>58.5},fresh={...c,old:()=>0};
 assert.equal(t.own(c,false),58.5);assert.ok(!t.add(c,false,59,'bmw',231)&&t.add(c,false,58,'bmw',231));assert.equal(t.own(c,false),58);
 delete m.laiki;assert.equal(t.own(fresh,false),0);assert.ok(t.add(fresh,false,70,'bmw',231));
});
test('The page proves its account once',async()=>{
 const letters=[],m={'speletajs':'x'.repeat(20),name:'D'};let calls=0,answer=null,signed=false;
 const t=trackLeaders({read:k=>m[k]??null,save(){},badge:()=>signed?(calls++,Promise.resolve('T'+calls)):undefined,ask:async b=>{letters.push(b.ticket);return answer}});
 await t.board(kiwi,false);signed=true;await t.board(kiwi,false);answer={top:[]};await t.board(kiwi,false);await t.board(kiwi,false);
 assert.deepEqual(letters,[undefined,'T1','T2',undefined]);
});
test('Everyone has one line, the best first, also after a restart',async()=>{
 const data=fs.mkdtempSync(path.join(os.tmpdir(),'trases-')),file=path.join(data,'trases.json'),game=path.join(data,'spele.html');fs.writeFileSync(game,'<!doctype html><title>x</title>');
 const open=async()=>{const s=createServer({game,data});await new Promise(r=>s.listen(0,'127.0.0.1',r));return s};
 let s=await open();const at=()=>'http://127.0.0.1:'+s.address().port;
 const post=(body,origin=at())=>fetch(at()+'/api/trases',{method:'POST',headers:{origin},body:typeof body==='string'?body:JSON.stringify(body)});
 const send=async(id,name,results,course='kiwi')=>(await post({id:id.repeat(20),name,course,results})).json();
 try{
  assert.deepEqual(await (await post({course:'kiwi'})).json(),{count:0,place:0,top:[]});
  await send('a','Anna',{kiwi:[111.239,'golf3',118,today,L,36],cilpa:[5000,'bmw',231,today,loop.length]});
  let t=await send('b','Jānis',{kiwi:[110.5,'bmw',231,today,L,37],cilpa:[9000,'bmw',231,today,loop.length]});
  assert.deepEqual(t,{count:2,place:1,top:[['Jānis',110.5,'bmw',231,today,37],['Anna',111.24,'golf3',118,today,36]]});
  assert.deepEqual((await send('a','Anna',{},'cilpa')).top.map(r=>r[1]),[9000,5000],'more points are better');
  // A slower run changes nothing. A new name does, on every board.
  t=await send('a','Anna B',{kiwi:[120,'bmw',231,today,L,35]});assert.deepEqual([t.place,t.top[1]],[2,['Anna B',111.24,'golf3',118,today,36]]);
  assert.equal((await send('b','Jānis',{},'cilpa')).top[1][0],'Anna B');
  assert.equal(KEPT,TRACKS.kept,'the page says how many the server keeps');
  // The eleventh sees his own line under the ten, the others do not get it.
  for(let i=0;i<9;i++)t=await send(String(i),'S'+i,{parka:[60+i,'bmw',231,today,COURSES.parka.length,20]},'parka');
  t=await send('x','Desmitais',{parka:[80,'bmw',231,today,COURSES.parka.length,20]},'parka');assert.deepEqual([t.place,t.mine],[10,undefined]);
  t=await send('y','Pēdējais',{parka:[90,'golf3',95,today,COURSES.parka.length,20]},'parka');assert.deepEqual([t.count,t.place,t.top.length,t.mine],[11,11,10,['Pēdējais',90,'golf3',95,today,20]]);
  assert.equal((await send('x','Desmitais',{},'parka')).mine,undefined);
  // The best laps have a board of their own, also for whoever was knocked out. A sprint has none.
  await send('a','Anna B',{'kiwi.aplis':[36,'golf3',118,today,L,111.24]},'kiwi.aplis');t=await send('z','Izkritis',{'kiwi.aplis':[35.5,'bmw',231,today,L,null]},'kiwi.aplis');
  assert.deepEqual(t.top,[['Izkritis',35.5,'bmw',231,today,null],['Anna B',36,'golf3',118,today,111.24]]);
  assert.equal((await send('z','Izkritis',{'kiwi.aplis':[5,'bmw',231,today,L,100]},'kiwi.aplis')).top[0][1],35.5);assert.equal((await post({course:'uguns.aplis'})).status,400);
  // What did not come from the game, or from another course, is left out.
  for(const r of [[5,'bmw',231,today,L],[4000,'bmw',231,today,L],[100,'tanks',231,today,L],[100,'bmw',9999,today,L],[100,'bmw',231,29991231,L],[100,'bmw',231,'x',L],[100,'bmw',231,today,L+9,33],[100,'bmw',231,today,L],[100,'bmw',231,today,L,101],[100,'bmw',231,today,L,1],['1','bmw',231,today,L],7,null])
   assert.equal((await send('c','Zane',{kiwi:r,cits:r,__proto__:r})).count,2,JSON.stringify(r));
  assert.equal((await send('c','Zane',{'kiwi.ziema':[130,'bmw',null,today,L,40]},'kiwi.ziema')).place,1);assert.equal((await send('c','Zane',{})).count,2,'winter is another board');
  for(const bad of ['{','null',{},{course:'cits'},{course:'__proto__'},{course:'kiwi',id:'x',name:'A'},{course:'kiwi',id:'d'.repeat(20),name:' '}])assert.equal((await post(bad)).status,400);
  assert.equal((await post({course:'kiwi'},'https://example.com')).status,403);assert.equal((await post('x'.repeat(9000))).status,413);
  await s.stop();s=await open();assert.deepEqual((await (await post({course:'kiwi'})).json()).top.map(r=>r[0]),['Jānis','Anna B']);assert.ok(!fs.readFileSync(file,'utf8').includes('a'.repeat(20)),'the id stays a secret');
  const codes=[];for(let i=0;i<TRACKS.posts+1;i++)codes.push((await post({course:'kiwi'})).status);assert.equal(codes.at(-1),429);
  await s.stop();fs.writeFileSync(file,'{"tra');s=await open();assert.equal((await (await post({course:'kiwi'})).json()).count,0);assert.ok(fs.existsSync(file+'.bojats'),'a damaged file is put aside');
 }finally{await s.stop();fs.rmSync(data,{recursive:true,force:true})}
});
test('A page sends what the server does not have, and once',async()=>{
 const stored={name:'Anna',speletajs:'a'.repeat(24)},sent=[];let up=false;
 const t=trackLeaders({read:k=>stored[k]??null,save:(k,v)=>{stored[k]=v},today:()=>20261231,ask:async b=>{sent.push(b);return up?{count:1,place:1,top:[]}:null}});
 assert.ok(t.add(kiwi,false,110.494,'bmw',230.6,36.123));assert.ok(!t.add(kiwi,false,111,'bmw',231));assert.ok(!t.add(kiwi,false,NaN,'bmw',231));assert.equal(t.own(kiwi,false),110.49);assert.equal(t.own({...kiwi,length:9},false),0);
 assert.equal(await t.board(loop,true),null);assert.ok(t.waiting,'without an answer it waits');
 up=true;await t.board(loop,true);assert.deepEqual([sent[1].course,sent[1].results],['cilpa.ziema',{kiwi:[110.49,'bmw',231,20261231,L,36.12]}]);assert.ok(!t.waiting);
 await t.board(loop,true);assert.deepEqual(sent[2].results,{});assert.ok(t.add(kiwi,false,109,'bmw',231)&&t.waiting);
 assert.ok(t.add(loop,false,10,'bmw',231)&&t.add(loop,false,20,'bmw',231)&&!t.add(loop,false,5,'bmw',231));
 const lap=lapOf(kiwi);assert.ok(t.add(lap,false,36,'bmw',231,null)&&!t.add(lap,false,37,'bmw',231,109));assert.deepEqual([t.own(lap,false),t.own(kiwi,false)],[36,109]);
 // The longest letter gets through.
 const long={course:'komandieris2.ziema',id:'a'.repeat(24),name:'W'.repeat(16),results:Object.fromEntries(Object.keys(COURSES).slice(0,SEND).map(k=>[k+'.aplis.ziema',[1234.56,'cls500',1000,20261231,5000,1234.56]]))};assert.ok(JSON.stringify(long).length<TRACKS.body);
});
test('What is stored belongs to one saved game, travels with the account and may be damaged',()=>{
 assert.ok(progress('laiki')&&travels('laiki')&&travels('s2.laiki'));assert.equal(dayText(dayOf(new Date(2026,11,5))),'05.12.2026');
 for(const bad of [null,'','{','[]','5','{"kiwi":3}','{"kiwi":[5]}'])assert.deepEqual(parse(bad),{});
});
