import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {HDRLoader} from 'three/addons/loaders/HDRLoader.js';
import {deflateSync} from 'three/examples/jsm/libs/fflate.module.js';
import {library,asset,guess} from '../src/stream.js';
import {bakeSky,packGrid,unpackGrid,unpackSky} from '../src/map-data.js';
import {packSky} from './sky-pack.mjs';
import {packSky as slimSky} from '../src/memory.js';
import {DataTexture,DataUtils,HalfFloatType,RGBAFormat} from 'three';

const part=(id,files,textContent='')=>({dataset:{id,files},textContent});
const reply=(...bytes)=>new Response(Uint8Array.from(bytes));
const car=()=>part('car','data/cars/a.bin 2,data/cars/a.ao.bin 1');
const actor=()=>part('actor','src/film/actors/test.bin 1');
const song=()=>part('music','src/music/song.mp3 1');

test('Only city data at startup, one request per car including its shadows',async()=>{
 const requests=[],progress=[];
 const files=library([part('town','data/map.json 2'),car(),actor(),song()],async(url,{priority})=>{
  requests.push([url,priority]);
  return url==='/d/town'?new Response('[]'):reply(1,2,3);
 });
 await files.start(f=>progress.push(f));
 assert.equal(progress.at(-1),1);
 assert.deepEqual(files.data('data/map.json'),[]);
 const a=files.data('data/cars/a.bin'),b=files.data('data/cars/a.ao.bin');
 assert.equal(a.ready,false);
 assert.deepEqual(requests,[['/d/town','high']]);
 const [body,shadows]=await Promise.all([asset(a),asset(b)]);
 assert.deepEqual([...body],[1,2]);
 assert.deepEqual([...shadows],[3]);
 assert.equal(body,await asset(a));
 assert.equal(a.ready,true);
 assert.deepEqual(requests,[['/d/town','high'],['/d/car','high']]);
});

test('A selection joins a pending download or passes the idle queue. Music waits for playback',async()=>{
 const requests=[];
 let release,started;
 const first=new Promise(ok=>{started=ok});
 const files=library([car(),actor(),song()],async(url,{priority})=>{
  requests.push([url,priority]);
  if(url==='/d/car'){started();await new Promise(ok=>{release=ok});return reply(4,5,6)}
  return reply(7);
 });
 await files.start();
 const queue=files.background();
 await first;
 const pending=asset(files.data('data/cars/a.bin'));
 assert.deepEqual(requests,[['/d/car','low']]);
 assert.deepEqual([...await asset(files.data('src/film/actors/test.bin'))],[7]);
 release();
 await queue;
 assert.deepEqual([...await pending],[4,5]);
 assert.deepEqual(requests,[['/d/car','low'],['/d/actor','high']]);
});

test('A failed prefetch does not stop the queue or poison a later selection',async()=>{
 let failed=false;
 const files=library([car(),actor()],async(url,{priority})=>{
  if(url==='/d/actor')return reply(1);
  if(priority==='low'){failed=true;return new Response(null,{status:404})}
  return reply(2,3,4);
 });
 await files.start();
 await files.background();
 assert.equal(failed,true);
 assert.equal(files.data('src/film/actors/test.bin').ready,true);
 assert.deepEqual([...await asset(files.data('data/cars/a.bin'))],[2,3]);
});

test('A phone keeps what was fetched in advance only in the cache of the browser',async()=>{
 const requests=[],files=library([part('town','data/map.json 2'),car()],async url=>{requests.push(url);return url==='/d/town'?new Response('[]'):reply(2,3,4)});
 await files.start();await files.background(false);
 assert.deepEqual(requests,['/d/town','/d/car']);assert.equal(files.data('data/cars/a.bin').ready,false);
 assert.deepEqual([...await asset(files.data('data/cars/a.bin'))],[2,3]);assert.equal(requests.length,3);
});

test('Pictures of one graphics level come with the city, those of the others only on demand',async()=>{
 const wide='data/materials/priekule_ziemeli.jpg',small='data/web/priekule_ziemeli.webp',sky='data/materials/makoni.jpg';
 const parts=()=>[part('town','data/map.json 2'),part('wide',wide+' 1'),part('small',small+' 1'),part('sky',sky+' 1'),car()];
 for(const [grafika,cars,wanted] of [['ultra',['a'],['wide','sky','car']],['ultraplus',['a'],['wide','sky','car']],['pilna',[],['small','sky']],['hd',[],['small','sky']],['viegla',[],['small']]]){
  const requests=[],progress=[],files=library(parts(),async url=>{requests.push(url.slice(3));return url==='/d/town'?new Response('[]'):url==='/d/car'?reply(1,2,3):reply(1)});
  await files.start(f=>progress.push(f),guess({grafika,cars}));
  assert.deepEqual(requests,['town',...wanted]);assert.equal(progress.at(-1),1);
  await files.background();
  assert.deepEqual(requests.filter(r=>!['town','car'].includes(r)),wanted.filter(r=>r!=='car')); // never in advance
  assert.match(await asset(files.data(grafika.startsWith('ultra')?small:wide)),/^blob:/); // a wrong guess
 }
});

test('Six files at once at most, and a server that is away for a moment does not stop the start',async()=>{
 let now=0,most=0;const tries={};
 const files=library(Array.from({length:20},(_,i)=>part('p'+i,'data/p'+i+'.bin 1')),async url=>{
  most=Math.max(most,++now);await new Promise(ok=>setTimeout(ok,2));now--;
  tries[url]=(tries[url]||0)+1;
  return url==='/d/p3'&&tries[url]<3?new Response('502',{status:502}):reply(1);
 });
 const progress=[];await files.start(f=>progress.push(f));
 assert.equal(most,6);assert.equal(tries['/d/p3'],3);assert.equal(progress.at(-1),1);
 assert.deepEqual([...files.data('data/p19.bin')],[1]);
});

test('A picture that may come later does not stop the start',async()=>{
 const files=library([part('town','data/map.json 2'),car()],async url=>url==='/d/town'?new Response('[]'):new Response(null,{status:404}));
 await files.start(()=>{},guess({cars:['a']}));
 assert.deepEqual(files.data('data/map.json'),[]);
});

test('Offline files and tools keep synchronous imports without network access',async()=>{
 const local=car();local.textContent='AAEC';
 const music=song();music.textContent='Aw==';
 const files=library([local,music],()=>assert.fail('offline request'));
 const bytes=files.data('data/cars/a.bin');
 assert.equal(asset(bytes),bytes);
 assert.deepEqual([...bytes],[0,1]);
 assert.deepEqual([...files.data('data/cars/a.ao.bin')],[2]);
 assert.deepEqual([...await files.song('src/music/song.mp3')],[3]);
});

test('The city height grid and every channel of the sky survive packing',()=>{
 const grid=fs.readFileSync('data/center.bin');
 assert.ok(grid.equals(unpackGrid(packGrid(Buffer.from(grid)))));
 const hdr=fs.readFileSync('data/materials/kloofendal_38d_partly_cloudy_puresky.hdr');
 const parse=bytes=>new HDRLoader().parse(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength));
 const before=parse(hdr),after=parse(unpackSky(packSky(hdr)));
 assert.equal(after.width,before.width);
 assert.equal(after.height,before.height);
 assert.ok(Buffer.from(before.data.buffer).equals(Buffer.from(after.data.buffer)));
 // The page gets it without the half below the horizon, everything above is the same.
 const rows=536,part=parse(unpackSky(packSky(hdr,rows))).data,n=rows*before.width*4;
 assert.deepEqual(part.subarray(0,n),before.data.subarray(0,n));assert.deepEqual(part.subarray(-4*before.width),part.subarray(n-4*before.width,n));
 // The game writes it straight in the format of the graphics card, bit by bit as on the way over half floats.
 const slow=slimSky(new DataTexture(part.slice(),before.width,before.height,RGBAFormat,HalfFloatType)).image,fast=bakeSky(unpackSky(packSky(hdr,rows)),DataUtils.toHalfFloat);
 assert.equal(fast.width,slow.width);assert.equal(fast.height,slow.height);assert.ok(Buffer.from(fast.data.buffer,fast.data.byteOffset,fast.data.byteLength).equals(Buffer.from(slow.data.buffer)));
 assert.equal(bakeSky(new Uint8Array(hdr),DataUtils.toHalfFloat),null);
});

test('The page on disk unpacks what lies packed in it. Online the server has done that',async()=>{
 const map=[1,2,'ā'.repeat(500)],raw=Buffer.concat([Buffer.from(JSON.stringify(map)),Buffer.from([7,8])]),size=raw.length-2;
 const make=()=>{const p=part('town','data/map.json '+size+',data/b.bin 2',Buffer.from(deflateSync(raw,{level:9})).toString('base64'));p.dataset.packed='1';return p};
 await import('../src/unpack.js');
 const disk=library([make()]);
 assert.deepEqual(disk.data('data/map.json'),map);assert.deepEqual([...disk.data('data/b.bin')],[7,8]);
 const online=library([make()],async()=>new Response(raw));await online.start();
 assert.deepEqual(online.data('data/map.json'),map);assert.deepEqual([...online.data('data/b.bin')],[7,8]);
});

test('An expanding garage cannot exhaust the background budget. Skipped cars still load',async()=>{
 for(const keep of [false,true]){
  const requests=[],mb=1024*1024;
  const parts=Array.from({length:40},(_,i)=>part(String(i),'data/cars/'+i+'.bin '+(i===0?9*mb:mb)));
  const files=library(parts,async url=>{
   requests.push(url);
   return new Response(new Uint8Array(url==='/d/0'?9*mb:mb));
  });
  await files.start();await files.background(keep);
  assert.equal(requests.length,keep?8:2);
  assert(!requests.includes('/d/0'));
  assert.equal((await asset(files.data('data/cars/0.bin'))).length,9*mb);
 }
});

test('Phone selection joins a background request and retries a failed guess',async()=>{
 for(const fail of [false,true]){
  let release,begin;
  const started=new Promise(ok=>{begin=ok}),requests=[];
  const files=library([car()],async(url,{priority})=>{
   requests.push(priority);
   if(priority==='low'){
    begin();await new Promise(ok=>{release=ok});
    if(fail)return new Response(null,{status:503});
   }
   return reply(1,2,3);
  });
  await files.start();
  const queue=files.background(false);
  await started;
  const wanted=asset(files.data('data/cars/a.bin'));
  release();await queue;
  assert.deepEqual([...await wanted],[1,2]);
  assert.deepEqual(requests,fail?['low','high']:['low']);
 }
});

test('The release catalog verifies every byte before replacing the local page',async t=>{
 const {writePage}=await import('./page-package.mjs');
 const {tmpdir}=await import('node:os'),{join}=await import('node:path');
 const folder=fs.mkdtempSync(join(tmpdir(),'priekule-page-'));
 t.after(()=>fs.rmSync(folder,{recursive:true,force:true}));
 const file=join(folder,'test.html'),template='Ēka<!--DATI-->beigas';
 const part={open:'<script class="dati" data-id="a">',text:'AQID'};
 writePage(file,template,[part],{release:true});
 const catalog=fs.readFileSync(file,'utf8');
 assert(!catalog.includes(part.text));assert(catalog.includes(part.open));
 assert.throws(()=>writePage(file,template,[{...part,text:'AQIE'}],{verify:true}),/kontrolsummai/);
 assert.equal(fs.readFileSync(file,'utf8'),catalog);
 writePage(file,template,[part],{verify:true});
 assert.equal(fs.readFileSync(file,'utf8'),'Ēka'+part.open+'AQID</script>\nbeigas');
});
