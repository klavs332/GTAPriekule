// The physics panel of one account (src/fizika.js): what it changes, that nobody else notices, and whom the server lets in.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {build} from 'esbuild';
import {accounts} from '../server/server.mjs';
const out=await build({stdin:{resolveDir:'src',contents:"export * from './fizika-dati.js';export {physics,report,restored,groundUnder} from './fizika.js'"},bundle:true,write:false,format:'esm',loader:{'.bin':'binary'}});
const F=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].contents).toString('base64'));
const S=F.roadSpecs,kinds=['golf','bmw','gc8','tt','c5','t5','golf3']; // every drivetrain, light and heavy
const tables=()=>JSON.stringify([F.grounds,F.aids]);

test('Every slider starts where the game is, and has a name',()=>{
 for(const kind of Object.keys(S)){
  const all=Object.fromEntries(Object.keys(F.params).map(id=>[id,F.factory(S[kind],id)]));
  for(const id in all)assert.ok(Number.isFinite(all[id]),kind+' '+id);
  assert.deepEqual(F.differences(S[kind],F.changed(S[kind],all)),[],kind);
  for(const [,list] of F.others(S[kind]))for(const [id,p] of list){assert.notEqual(p.name,p.path,kind+' '+id);assert.ok(p.lo<=p.value&&p.value<=p.hi)}
 }
 for(const [,p] of F.aidParams)assert.ok(!p.name.includes(p.path),p.path);
});
test('The main slider throws the tail out more in every car, and the wishes do what they say',()=>{
 for(const kind of kinds){
  const spec=S[kind],at=v=>F.measure(F.changed(spec,v),'asfalts'),slides=r=>r.gas+r.tail+r.hand,own=at({});
  assert.ok(slides(at({tail:.4}))<slides(own),kind+' calmer');assert.ok(slides(at({tail:1.6}))>slides(own)*1.3,kind+' wilder');
  assert.ok(at({press:3,load:1}).corner>own.corner*1.5,kind+' pressed down');
  assert.ok(at({power:1.3}).sprint<own.sprint&&at({grip:.8}).stop>own.stop*1.1&&at({boost:.3}).stop<own.stop,kind);
 }
});
test('Wild figures never break the car',()=>{
 for(const kind of ['golf','bmw','gc8'])for(const end of ['lo','hi']){
  const values=Object.fromEntries(Object.entries(F.params).map(([id,p])=>[id,p[end]]));
  for(const drive of Object.keys(F.drives)){const r=F.measure(F.changed(S[kind],{...values,drive}),'asfalts');for(const id of ['top','stop','corner','gas'])assert.ok(Number.isFinite(r[id]),[kind,end,drive,id,r[id]].join())}
  for(const [,list] of F.others(S[kind]))for(const [id,p] of list){const c=F.fresh(),s=F.changed(S[kind],{[id]:p[end]});for(let i=0;i<150;i++)F.drive(c,{forward:true,back:false,left:false,right:i>70,hand:false},s,'asfalts');assert.ok(Number.isFinite(c.x+c.z+c.speed+c.dir),kind+' '+id+' '+end)}
 }
});
test('Only his own car, only in free driving, and all is as before after every step',()=>{
 const el=()=>({append(){},classList:{toggle(){}},style:{}});globalThis.document={createElement:el,head:el()};
 const before=tables(),car={kind:'golf',spec:S.golf};let free=true,seen=null;
 const stored=JSON.stringify({on:true,cars:{golf:{tail:1.5}},grounds:{asfalts:{mu:.5}},aids:{'SLIDE.far':2,'NAV.x':1}});
 const lab=F.physics({car,free:()=>free,ground:()=>0,snow:false,name:k=>k,wheel:()=>false,read:()=>stored,save(){},notify(){},hud:el()});
 const look=()=>lab.drive(()=>{seen=[car.spec===S.golf,F.grounds.dry[0].mu,F.aids.SLIDE.far];return 7});
 assert.equal(look(),7);assert.deepEqual(seen,[true,1,1.15],'nothing before the server has said so');assert.equal(lab.key('F6'),false);
 lab.allow();assert.ok(lab.on);look();assert.deepEqual(seen,[false,.5,2]);assert.equal(car.spec,S.golf);assert.equal(tables(),before);
 assert.throws(()=>lab.drive(()=>{throw Error('x')}));assert.equal(tables(),before);assert.equal(car.spec,S.golf);
 free=false;assert.ok(!lab.on);look();assert.deepEqual(seen,[true,1,1.15],'in a race');
 for(const bad of [null,'{','[]','{"cars":3}'])assert.deepEqual(F.restored(bad),{on:true,cars:{},grounds:{},aids:{}});
 const text=F.report(F.restored(stored),'golf','VW Golf 4');assert.match(text,/tyre\.balance/);assert.match(text,/dry\[0\]\.mu\): 1 -> 0\.5/);assert.match(text,/SLIDE\.far: 1\.15 -> 2/);
});
test('The server lets in one account and no other',async()=>{
 const key=createHash('sha256').update('drive@example.org').digest('hex'),k=accounts(fs.mkdtempSync(path.join(os.tmpdir(),'fizika-')),undefined,undefined,new Set([key]));
 const sign=async email=>(await k.ask({do:'jauns',email,password:'example-pass',mark:'aaaaaaaa',data:{}},'local'))[1].token;
 const token=await sign('Drive@example.org'),other=await sign('other@example.org');
 assert.deepEqual(await k.ask({do:'fizika',token},'local'),[200,{allowed:true}]);
 assert.deepEqual(await k.ask({do:'fizika',token:other},'local'),[200,{allowed:false}]);
 assert.equal((await k.ask({do:'fizika',token:key+'.'+'0'.repeat(64)},'local'))[0],401);
});
