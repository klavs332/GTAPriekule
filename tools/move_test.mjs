// Moving from the old address to the new one: the page of the server and src/move-in.js together.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import vm from 'node:vm';
import {createServer,MOVE,movePage} from '../server/server.mjs';
import {ask,plain,receive,OLD,NEW} from '../src/move-in.js';

/** Like localStorage: the values are its own keys, the methods are not. */
function box(values={},most=Infinity){
  const s=Object.create({
    getItem(k){return Object.hasOwn(this,k)?this[k]:null},
    setItem(k,v){const n=Object.entries(this).reduce((n,[a,b])=>n+(a===k?0:a.length+b.length),k.length+String(v).length);if(n>most)throw Error('full');this[k]=String(v)},
    key(i){return Object.keys(this)[i]??null},get length(){return Object.keys(this).length}});
  return Object.assign(s,values);
}
/** Run the actual handover script. Only the visible visits should wait for the intro. */
function leave(at,storage,{skip=false,still=false,icon=false}={}){
  const url=new URL(at,OLD),intro=url.pathname!=='/parcelt',link={},button={};
  const page=movePage(MOVE.to,intro),code=/<script>([\s\S]*)<\/script>/.exec(page)[1];
  assert.equal(page.includes('id="skip"'),intro);
  if(intro){
    assert.ok(page.includes('<span>'+MOVE.from+'</span>'));
    assert.ok(page.includes('<span>'+new URL(MOVE.to).host+'</span>'));
  }
  let to='',timer,delay;
  vm.runInNewContext(code,{
    location:{pathname:url.pathname,search:url.search,hash:url.hash,replace(u){to=u}},
    localStorage:storage,URLSearchParams,TextEncoder,btoa,
    document:{getElementById:id=>id==='a'?link:button},
    navigator:{},matchMedia:q=>({matches:q.includes('standalone')?icon:still}),setTimeout(fn,ms){timer=fn;delay=ms},clearTimeout(){timer=null}
  });
  if(icon){assert.equal(timer,undefined);return new URL(to,OLD)}
  if(intro){
    assert.equal(to,'');
    assert.equal(delay,still?2200:5600);
    if(skip)button.onclick();else timer();
    assert.equal(timer,null);
  }else assert.equal(timer,undefined);
  assert.equal(to,link.href);
  return new URL(to);
}
const referrer=OLD+'/',old={'priekule.karjera':'{"money":7600,"vārds":"Jānis 🚗"}','priekule.s2.karjera':'{}','priekule.name':'Žanis','priekule-grafika':'ultra','priekule.spoks.a':'x'.repeat(100)};

test('The addresses are the same in the game and on the server',()=>{assert.equal(OLD,'https://'+MOVE.from);assert.equal(NEW,MOVE.to)});
test('Everything comes along, and so does the link',()=>{
  const u=leave('/?ziema&istaba=ABC#skats=1,2,3',box(old)),here=box();
  assert.equal(u.origin+u.pathname+u.search,NEW+'/?ziema&istaba=ABC');
  assert.equal(receive({hash:u.hash,referrer,storage:here}),'#skats=1,2,3');
  assert.deepEqual({...here},{...old,'priekule-parcelts':'1'});
});
test('Skipping and reduced motion keep exactly the same destination and progress',()=>{
  const visit=options=>leave('/Priekule.html?istaba=ABC#boss',box(old),options).href;
  assert.equal(visit({skip:true}),visit());
  assert.equal(visit({still:true}),visit());
});
test('A first visit to the new address goes there and back',()=>{
  const here=box();assert.equal(ask({origin:NEW,agent:'Firefox',storage:here}),true);
  const u=leave('/parcelt?uz='+encodeURIComponent('/?ziema#boss'),box(old));
  assert.equal(u.origin+u.pathname+u.search,NEW+'/?ziema');
  assert.equal(receive({hash:u.hash,referrer,storage:here}),'#boss');
  assert.equal(here['priekule.karjera'],old['priekule.karjera']);
  assert.equal(ask({origin:NEW,agent:'Firefox',storage:box({'priekule-parcelts':'1'})}),false,'only once');
  assert.equal(ask({origin:NEW,agent:'Firefox',storage:box(old)}),false);
  assert.equal(ask({origin:NEW,agent:'Googlebot',storage:box()}),false);
  assert.equal(ask({origin:'http://localhost:8080',agent:'Firefox',storage:box()}),false);
  assert.equal(ask({origin:NEW,agent:'Firefox',storage:null}),false);
});
test('The game on the home screen stays where its progress is',()=>{
  assert.equal(leave('/',box(old),{icon:true}).href,OLD+'/?ikona=1');
  assert.equal(leave('/?ziema#boss',box(old),{icon:true}).href,OLD+'/?ziema&ikona=1#boss');
  const at=(search,installed=false,origin=OLD)=>plain({origin,search,installed});
  assert.equal(at('?ziema&ikona=1',true),null);assert.equal(at('?ziema'),null);assert.equal(at('?ikona=1',false,NEW),null);
  assert.equal(at('?ikona=1'),'');assert.equal(at('?istaba=ABC&ikona=1'),'?istaba=ABC');
});
test('Never leads to a strange address',()=>{
  for(const uz of ['https://cits.lv/','//cits.lv/','@cits.lv','.cits.lv'])assert.equal(leave('/parcelt?uz='+encodeURIComponent(uz),box()).origin,NEW);
});
test('What has been played at the new address stays',()=>{
  for(const key of ['priekule.karjera','priekule.s3.karjera','priekule.konts']){
    const here=box({[key]:'mans'});receive({hash:leave('/',box(old)).hash,referrer,storage:here});
    assert.deepEqual({...here},{[key]:'mans','priekule-parcelts':'1'});
  }
});
test('Only the old address may bring anything',()=>{
  const {hash}=leave('/#boss',box(old));
  for(const from of ['','https://cits.lv/',OLD+'.cits.lv/']){const here=box();assert.equal(receive({hash,referrer:from,storage:here}),'#boss');assert.deepEqual({...here},{})}
  assert.equal(receive({hash:'#parcelt=%%%',referrer,storage:box()}),'');
  assert.equal(receive({hash:'#skats=1,2',referrer,storage:box()}),null);
  assert.equal(receive({hash,referrer,storage:null}),'#boss');
});
test('Too many ghosts: the career still arrives',()=>{
  const many={...old};for(let i=0;i<90;i++)many['priekule.spoks.'+i]='y'.repeat(15000+i);
  const u=leave('/',box(many));assert.ok(u.href.length<1e6);
  const here=box({},200000);receive({hash:u.hash,referrer,storage:here});
  assert.equal(here['priekule.karjera'],old['priekule.karjera']);assert.equal(here['priekule.name'],'Žanis');
});
test('The server sends on only from the old address, and only when told to',async()=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'priekule-')),game=path.join(dir,'game.html');fs.writeFileSync(game,'<!DOCTYPE html>spele');
  const get=(s,host,path)=>new Promise((ok,no)=>http.get({port:s.address().port,host:'127.0.0.1',path,headers:{host}},r=>{let text='';r.on('data',d=>text+=d);r.on('end',()=>ok({code:r.statusCode,cors:r.headers['access-control-allow-origin'],moved:text.includes('#parcelt=')}))}).on('error',no));
  for(const move of [null,MOVE]){
    const s=createServer({game,move});await new Promise(r=>s.listen(0,'127.0.0.1',r));
    try{
      for(const p of ['/','/Priekule.html?ziema']){
        assert.equal((await get(s,MOVE.from,p)).moved,!!move);
        assert.equal((await get(s,'nfspriekule.lv',p)).moved,false);
        assert.equal((await get(s,MOVE.from,p+(p.includes('?')?'&':'?')+'ikona=1')).moved,false);
      }
      const there=await get(s,MOVE.from,'/parcelt');
      assert.deepEqual([there.code,there.cors],move?[200,MOVE.to]:[404,undefined]);
      assert.equal((await get(s,'nfspriekule.lv','/parcelt')).code,404);
      assert.equal((await get(s,MOVE.from,'/health')).code,200);
    }finally{await s.stop()}
  }
  fs.rmSync(dir,{recursive:true});
});
