// Starts the game server on a free local port and plays with real connections.
import assert from 'node:assert/strict';
import {createHash,randomBytes} from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import zlib from 'node:zlib';
import {MEET,raceCar,HITCH,KEPT,cleanName,cleanPose,cleanRoom,cleanText,cleanTitle,createServer,playerNumbers,presence,split} from '../server/server.mjs';

const dir=fs.mkdtempSync(path.join(os.tmpdir(),'priekule-')),game=path.join(dir,'game.html');
fs.writeFileSync(game,'<!DOCTYPE html><title>Priekule</title>'+'x'.repeat(5000));
const server=createServer({game});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const host='127.0.0.1:'+server.address().port;
test.after(async()=>{await server.stop();fs.rmSync(dir,{recursive:true})});

function player(join,origin='http://'+host,at=host){
  const ws=new WebSocket('ws://'+at+'/ws',{headers:{origin}}),log=[],waiting=[];
  const p={ws,log,closed:new Promise(r=>ws.addEventListener('close',r)),
    send:m=>ws.send(typeof m==='string'?m:JSON.stringify(m)),
    /** Next message accepted by `match`, including ones already received. */
    get(match,ms=3000){
      const i=log.findIndex(match);if(i>=0)return Promise.resolve(log.splice(i,1)[0]);
      return new Promise((ok,no)=>{const t=setTimeout(()=>no(Error('no message')),ms);waiting.push({match,ok:m=>{clearTimeout(t);ok(m)}})});
    }};
  ws.addEventListener('error',()=>{});
  ws.addEventListener('message',e=>{
    const m=typeof e.data==='string'?JSON.parse(e.data):e.data,i=waiting.findIndex(w=>w.match(m));
    if(i>=0)waiting.splice(i,1)[0].ok(m);else log.push(m);
  });
  if(join)ws.addEventListener('open',()=>p.send({t:'join',...join}));
  return p;
}
const is=t=>m=>m.t===t,pose=(x,z=0)=>({t:'p',p:[x,z,1,10,0,0,1]});

test('Serves the game compressed, cached and nothing else',async()=>{
  const r=await fetch('http://'+host+'/?ziema&istaba=ABC');
  assert.equal(r.status,200);assert.equal(r.headers.get('content-encoding'),'gzip');
  assert.equal(await r.text(),fs.readFileSync(game,'utf8'));
  assert.equal((await fetch('http://'+host+'/',{headers:{'if-none-match':r.headers.get('etag')}})).status,304);
  for(const p of ['/server.mjs','/../package.json','/%2e%2e/package.json'])assert.equal((await fetch('http://'+host+p)).status,404);
  assert.equal((await fetch('http://'+host+'/',{method:'POST',body:'x'})).status,405);
  assert.equal((await (await fetch('http://'+host+'/health')).json()).ok,true);
});
test('Short Xbox links open the game with the lightest graphics',async()=>{
  const at='http://'+host;
  for(const path of ['/x','/xbox','/X/','/Xbox/']){
    const r=await fetch(at+path,{method:'HEAD',redirect:'manual'});
    assert.equal(r.status,302);
    assert.equal(r.headers.get('location'),'/?xbox=1&atrs=1');
  }
  const gamePage=await fetch(at+'/x');
  assert.equal(gamePage.url,at+'/?xbox=1&atrs=1');
  assert.equal(await gamePage.text(),fs.readFileSync(game,'utf8'));
  assert.equal((await fetch(at+'/xbox/test')).status,404);
});
test('Adds up the long frames that pages report',async()=>{
  const at='http://'+host,url=at+'/api/ravieni',h=Array(HITCH.columns).fill(0);h[5]=6000;
  const sums={versija:'0.276',grafika:'full',telefons:false,ziema:false,karte:'Apple M2',s:100,n:6000,h,c:[['satiksme',2,60,48]],p:[[60,-120,2,60]]};
  const post=(m,origin=at)=>fetch(url,{method:'POST',headers:{origin},body:typeof m==='string'?m:JSON.stringify(m)}).then(r=>r.status);
  assert.deepEqual([await post(sums),await post(sums,'http://cits.lv'),await post('{'),await post('x'.repeat(HITCH.body+1))],[200,403,400,413]);
  const {rows}=await (await fetch(url)).json();assert.equal(rows.length,1);assert.deepEqual([rows[0].s,rows[0].c,rows[0].k],[100,[['satiksme',[2,60,48]]],[['Apple M2',[100,2,60,0,0,0,0,0,0,0]]]]);
  await post(sums);await post(sums);assert.equal(await post(sums),429,'more than one page can ever send')});
test('Counts everyone who has the game open',async()=>{
  const at='http://'+host,here=(q,headers={origin:at},method='POST')=>fetch(at+'/api/klat?'+q,{method,headers}),n=async q=>(await (await here(q)).json()).n;
  assert.equal(await n('id=aaaaaaaaaaaa'),1);
  assert.equal(await n('id=bbbbbbbbbbbb'),2);
  assert.equal(await n('id=aaaaaaaaaaaa'),2,'the same page again');
  assert.equal((await (await fetch(at+'/health')).json()).live,2);
  assert.equal(await n('id=bbbbbbbbbbbb&prom'),1);
  assert.equal(await n('id=aaaaaaaaaaaa&prom'),0);
  assert.equal((await here('id=x')).status,400);
  assert.equal((await here('id=aaaaaaaaaaaa',{origin:'http://cits.lv'})).status,403);
  assert.equal((await here('id=aaaaaaaaaaaa',{},'GET')).status,405);
  const tell=async(id,m)=>(await (await fetch(at+'/api/klat?id='+id,{method:'POST',headers:{origin:at},body:typeof m==='string'?m:JSON.stringify(m)})).json()).who;
  assert.deepEqual(await tell('aaaaaaaaaaaa',{name:' Jānis<b> ',kind:'golf',dev:true}),[['Jānisb','golf',1]]);
  assert.deepEqual(await tell('bbbbbbbbbbbb',{name:'',kind:'tanks'}),[['Viesis',null,1],['Jānisb','golf']],'whoever asks comes first, nobody sees an id');
  assert.deepEqual(await tell('bbbbbbbbbbbb','{'),[['Viesis',null,1],['Jānisb','golf']]);
  assert.equal((await fetch(at+'/api/klat?id=cccccccccccc',{method:'POST',headers:{origin:at},body:'x'.repeat(5000)})).status,413);
  assert.equal(await n('id=aaaaaaaaaaaa&prom'),1);assert.equal(await n('id=bbbbbbbbbbbb&prom'),0);
  let now=0;const p=presence({clock:()=>now,perAddress:2});
  p.here('a','1');p.here('b','1');p.here('c','1');assert.equal(p.count(),2,'one address cannot fill the count');
  const list=presence(),id='aaaaaaaaaaaa';
  list.here(id,'1','Gatis','a4');list.badge(id,1,true);
  assert.deepEqual(list.who(id),[['Gatis','a4',1,true]]);
  list.badge(id,2,'cm');list.unbadge(id,1);
  assert.deepEqual(list.who('other'),[['Gatis','a4',0,'cm']]);
  list.unbadge(id,2);assert.deepEqual(list.who(id),[['Gatis','a4',1]]);
  now=40000;p.here('a','1');now=60000;assert.equal(p.count(),1,'a silent page is forgotten');
});
test('Icon and manifest for the home screen come out of the page',async()=>{
  const file=path.join(dir,'icon.html'),png=Buffer.from('89504e470d0a1a0a00','hex');
  fs.writeFileSync(file,'<!doctype html><link rel="icon" href="data:image/png;base64,'+png.toString('base64')+'">');
  const s=createServer({game:file});await new Promise(r=>s.listen(0,'127.0.0.1',r));const at='http://127.0.0.1:'+s.address().port;
  try{
    const r=await fetch(at+'/icon.png');assert.equal(r.headers.get('content-type'),'image/png');assert.deepEqual(Buffer.from(await r.arrayBuffer()),png);
    const m=await (await fetch(at+'/manifest.webmanifest')).json();assert.equal(m.display,'standalone');assert.match(m.icons[0].src,/^\/icon\.png\?[\w-]{8}$/);assert.equal((await fetch(at+m.icons[0].src)).status,200);assert.equal(m.start_url,'/');
    const xbox=await (await fetch(at+'/manifest.webmanifest?xbox')).json();
    assert.deepEqual(xbox,{...m,start_url:'/?xbox',display:'fullscreen'});
  }finally{await s.stop()}
  assert.equal((await fetch('http://'+host+'/icon.png')).status,404,'a page without an icon');
});
test('Packed files are served, stale ones are not',async()=>{
  const file=path.join(dir,'packed.html'),text='<!DOCTYPE html>'+'ā'.repeat(4000),br=zlib.brotliCompressSync(text);
  const run=async check=>{
    const s=createServer({game:file});await new Promise(r=>s.listen(0,'127.0.0.1',r));
    const get=(encoding,headers={},method='GET')=>fetch('http://127.0.0.1:'+s.address().port,{method,headers:{'accept-encoding':encoding,...headers}});
    try{await check(get)}finally{await s.stop()}
  };
  fs.writeFileSync(file,text);fs.writeFileSync(file+'.br',br);
  const loose=zlib.gzipSync(text,{level:0});fs.writeFileSync(file+'.gz',loose); // its size shows that the file itself is sent
  await run(async get=>{
    const tags=new Set();
    for(const [accept,type,size] of [['gzip, deflate, br','br',br.length],['gzip, br;q=0','gzip',loose.length],['identity',null,Buffer.byteLength(text)]]){
      const r=await get(accept),tag=r.headers.get('etag');tags.add(tag);
      assert.deepEqual([r.headers.get('content-encoding'),+r.headers.get('content-length'),r.headers.get('vary')],[type,size,'Accept-Encoding']);
      assert.equal(await r.text(),text);
      const same=await get(accept,{'if-none-match':'"other", W/'+tag});
      assert.deepEqual([same.status,same.headers.get('etag'),same.headers.get('vary')],[304,tag,'Accept-Encoding']);
      assert.equal((await get(accept,{},'HEAD')).headers.get('content-length'),String(size));
    }
    assert.equal(tags.size,3);
    assert.equal((await get('gzip',{'if-none-match':[...tags][0]})).status,200,'a tag belongs to one encoding');
  });
  fs.writeFileSync(file+'.gz',zlib.gzipSync('old build'));fs.writeFileSync(file+'.br','damaged');
  await run(async get=>{
    const r=await get('br, gzip');assert.equal(r.headers.get('content-encoding'),'gzip');assert.equal(await r.text(),text);
  });
});
test('Whoever leaves in the middle of the page does not close it for the others',async()=>{
  const file=path.join(dir,'halfway.html'),text='<!DOCTYPE html>'+randomBytes(12e6).toString('base64');
  fs.writeFileSync(file,text);fs.writeFileSync(file+'.gz',zlib.gzipSync(text,{level:1}));
  const s=createServer({game:file});await new Promise(r=>s.listen(0,'127.0.0.1',r));const {port}=s.address();
  try{
    for(let i=0;i<3;i++)await new Promise((ok,no)=>{
      const req=http.get({port,host:'127.0.0.1',agent:false,headers:{'accept-encoding':'gzip'}},res=>res.once('data',()=>{res.destroy();setTimeout(ok,60)}));
      req.on('error',no);
    });
    const r=await fetch('http://127.0.0.1:'+port,{headers:{'accept-encoding':'gzip'}});
    assert.equal(r.headers.get('content-encoding'),'gzip');assert.ok(await r.text()===text,'the whole page');
  }finally{await s.stop()}
});
test('Songs from the folder are streamed, and no address or range stops the server',async()=>{
  const folder=fs.mkdtempSync(path.join(dir,'songs-')),file=path.join(folder,'game.html');
  fs.writeFileSync(file,'<title>Priekule</title>');fs.mkdirSync(path.join(folder,'muzika','mape.mp3'),{recursive:true});
  fs.writeFileSync(path.join(folder,'muzika','Zaļā dziesma (1).mp3'),'0123456789');fs.writeFileSync(path.join(folder,'secret.mp3'),'no');
  const s=createServer({game:file});await new Promise(r=>s.listen(0,'127.0.0.1',r));
  // Sent as it is: fetch would tidy up the address first.
  const get=(url,range)=>new Promise((ok,no)=>http.get({host:'127.0.0.1',port:s.address().port,path:url,headers:range?{range}:{}},r=>{let text='';r.on('data',d=>text+=d);r.on('end',()=>ok([r.statusCode,text]))}).on('error',no));
  try{
    const song='/muzika/'+encodeURIComponent('Zaļā dziesma (1).mp3');
    assert.ok(JSON.parse((await get('/api/muzika'))[1]).some(x=>x.file==='Zaļā dziesma (1).mp3'));
    assert.deepEqual(await get(song),[200,'0123456789']);
    assert.deepEqual(await get(song,'bytes=2-4'),[206,'234']);
    assert.deepEqual(await get(song,'bytes=7-'),[206,'789']);
    assert.deepEqual(await get(song,'bytes=7-999'),[206,'789']);
    for(const range of ['bytes=5-2','bytes=10-','bytes=99999999999999999999-','bytes=-','x'])assert.equal((await get(song,range))[0],416,range);
    for(const url of ['/muzika/%','/muzika/%E0%A4%A','/muzika/%00.mp3','/muzika/','/muzika/nav.mp3','/muzika/mape.mp3','/muzika/..%2Fsecret.mp3','/muzika/../secret.mp3'])assert.equal((await get(url))[0],404,url);
    assert.equal((await get('/'))[0],200);
  }finally{await s.stop()}
});
test('Packed instrumentals work without a music folder and stream only the requested track',async()=>{
  const folder=fs.mkdtempSync(path.join(dir,'radio-')),game=path.join(folder,'game.html');
  fs.writeFileSync(game,'<title>Priekule</title>');
  const file='Ātra dziesma.instrumental.mp3',bytes=Buffer.alloc(100001);
  for(let i=0;i<bytes.length;i++)bytes[i]=i%251;
  fs.writeFileSync(game+'.br',Buffer.concat([Buffer.from('RADIO1\n'),bytes,Buffer.from('next')]));
  const s=createServer({game,packedRadio:{[file]:{size:bytes.length,offset:7}}});
  await new Promise(r=>s.listen(0,'127.0.0.1',r));
  const base='http://127.0.0.1:'+s.address().port,url=base+'/muzika/'+encodeURIComponent(file);
  try{
    assert.deepEqual(await (await fetch(base+'/api/muzika')).json(),[{file,name:'Ātra dziesma',style:'bezvokala'}]);
    assert.equal((await fetch(url,{method:'HEAD'})).headers.get('content-length'),String(bytes.length));
    assert.deepEqual(Buffer.from(await (await fetch(url)).arrayBuffer()),bytes);
    for(const [a,b] of [[1,1],[2,99999],[49151,49154],[99997,100000]]){
      const r=await fetch(url,{headers:{range:'bytes='+a+'-'+b}});
      assert.equal(r.status,206);
      assert.equal(r.headers.get('content-range'),'bytes '+a+'-'+b+'/'+bytes.length);
      assert.deepEqual(Buffer.from(await r.arrayBuffer()),bytes.subarray(a,b+1));
    }
    assert.equal((await fetch(url,{headers:{range:'bytes=100001-'}})).status,416);
  }finally{await s.stop()}
});
test('The loading screen covers are separate, cacheable images only on the split page',async()=>{
  const picture='<picture><source srcset="data:image/webp;base64,QUJD"><img src="data:image/webp;base64,REU="></picture><img src="data:image/jpeg;base64,Rg==">';
  const html=picture+'<script type="text/plain" class="dati" data-id="abcdefghij_-ABCDEF12" data-files="data/a.bin 1">YQ==</script><script>/*spele*/start()</script>';
  const file=path.join(dir,'covers.html');fs.writeFileSync(file,html);
  const s=createServer({game:file});await new Promise(r=>s.listen(0,'127.0.0.1',r));
  const get=(url,encoding='br')=>fetch('http://127.0.0.1:'+s.address().port+url,{headers:{'accept-encoding':encoding}});
  try{
    const shell=await (await get('/')).text();
    assert.ok(!shell.includes('data:image/'));
    const urls=shell.match(/\/d\/[\w-]{20}\.(?:webp|jpeg)/g);
    assert.equal(urls.length,3);
    for(const [i,url] of urls.entries()){
      const image=await get(url);
      assert.equal(image.headers.get('content-type'),i===2?'image/jpeg':'image/webp');
      assert.match(image.headers.get('cache-control'),/immutable/);
      assert.equal(await image.text(),['ABC','DE','F'][i]);
    }
    assert.equal(await (await get('/','gzip')).text(),html);
  }finally{await s.stop()}
});
test('A page with data comes apart: a new version changes only the code',async()=>{
  const id='abcdefghij_-ABCDEF12',bytes=Buffer.from('ā'.repeat(3000)),make=code=>'<!DOCTYPE html><title>Ķ</title><script>let a</script>\n<script type="text/plain" class="dati" data-id="'+id+'" data-files="data/a.bin '+bytes.length+'">'+bytes.toString('base64')+'</script>\n<script>/*spele*/'+code+'</script>\n</body></html>';
  const file=path.join(dir,'apart.html'),whole=make('start("ē")');fs.writeFileSync(file,whole);
  const s=createServer({game:file});await new Promise(r=>s.listen(0,'127.0.0.1',r));
  const get=(url,encoding='br')=>fetch('http://127.0.0.1:'+s.address().port+url,{headers:{'accept-encoding':encoding}});
  try{
    const small=await (await get('/')).text(),code=/loadGame\("([^"]+)"\)/.exec(small)[1];
    assert.ok(!small.includes('start(')&&!small.includes(bytes.toString('base64').slice(0,50))&&small.includes('<title>Ķ</title>')&&small.endsWith('</body></html>'));
    const js=await get(code),data=await get('/d/'+id);
    assert.equal(await js.text(),'/*spele*/start("ē")');assert.match(js.headers.get('content-type'),/javascript/);
    assert.deepEqual(Buffer.from(await data.arrayBuffer()),bytes);assert.match(data.headers.get('cache-control'),/immutable/);
    assert.equal(await (await get('/','gzip')).text(),whole,'the release script compares the whole page');
    assert.equal((await get('/d/'+'b'.repeat(20))).status,404);
    const next=split(Buffer.from(make('start(2)')));
    assert.ok(next.files.has('/d/'+id)&&!next.files.has(code));
  }finally{await s.stop()}
  assert.equal(split(Buffer.from('<!DOCTYPE html><script>1</script>')),null);
});
test('After a release a page of the version before still gets its files, also those packed in the page, and nothing is compressed twice',async()=>{
  const folder=fs.mkdtempSync(path.join(dir,'laidiens-')),file=path.join(folder,'game.html'),shelf=path.join(folder,'dati','faili');
  const bytes=Buffer.from('ā'.repeat(3000)),id=createHash('sha256').update(bytes).digest('base64url').slice(0,20),make=code=>'<script type="text/plain" class="dati" data-id="'+id+'" data-packed="1" data-files="data/a.bin '+bytes.length+'">'+zlib.deflateRawSync(bytes).toString('base64')+'</script><script>/*spele*/'+code.repeat(200)+'</script>';
  const run=async(code,check)=>{
    fs.rmSync(file,{force:true});fs.writeFileSync(file,make(code));
    const s=createServer({game:file,data:path.join(folder,'dati')});await new Promise(r=>s.listen(0,'127.0.0.1',r));
    const get=url=>fetch('http://127.0.0.1:'+s.address().port+url,{headers:{'accept-encoding':'br'}});
    try{return await check(get,/loadGame\("([^"]+)"\)/.exec(await (await get('/')).text())[1])}finally{await s.stop()}
  };
  const best=async name=>{for(let i=0;i<100&&!fs.existsSync(path.join(shelf,name+'.br'));i++)await new Promise(r=>setTimeout(r,50));return fs.statSync(path.join(shelf,name+'.br')).ino};
  let kept;
  const old=await run('start(1);',async(get,code)=>{
    assert.equal(await (await get(code)).text(),'/*spele*/'+'start(1);'.repeat(200));
    assert.deepEqual(Buffer.from(await (await get('/d/'+id)).arrayBuffer()),bytes);
    await best(code.slice(3));kept=await best(id);return code;
  });
  await run('start(2);',async(get,code)=>{
    assert.notEqual(code,old);
    assert.equal(await (await get(code)).text(),'/*spele*/'+'start(2);'.repeat(200));
    const js=await get(old);assert.equal(js.status,200);assert.match(js.headers.get('content-type'),/javascript/);
    assert.equal(await js.text(),'/*spele*/'+'start(1);'.repeat(200));
    assert.equal(await best(id),kept,'the same file as before');
    assert.deepEqual(Buffer.from(await (await get('/d/'+id)).arrayBuffer()),bytes);
    for(const url of ['/d/../tabula.json','/d/'+id+'.5','/d/'+'b'.repeat(20)])assert.equal((await get(url)).status,404);
  });
  const long=new Date(Date.now()-KEPT.time-60000);fs.utimesSync(path.join(shelf,old.slice(3)+'.br'),long,long);
  await run('start(2);',async get=>assert.equal((await get(old)).status,404,'after some days it goes'));
});
test('The leaderboard keeps the best of everyone, also after a restart',async()=>{
  const data=fs.mkdtempSync(path.join(dir,'dati-')),file=path.join(data,'tabula.json');
  const open=async()=>{const s=createServer({game,data});await new Promise(r=>s.listen(0,'127.0.0.1',r));return s};
  let s=await open(),at='http://127.0.0.1:'+s.address().port;
  const post=(body,origin=at)=>fetch(at+'/api/tabula',{method:'POST',headers:{origin},body:typeof body==='string'?body:JSON.stringify(body)});
  const send=async(id,name,results)=>(await post({id:id.repeat(20),name,results})).json(),main=t=>t.boards['ligo.main'];
  try{
    assert.deepEqual(main(await (await fetch(at+'/api/tabula')).json()),{count:0,place:0,top:[]});
    await send('a','Anna',{'ligo.main':[61.239,'golf3t'],'ligo.joker.ziema':[90,'tanks']});
    let t=await send('b','Jānis',{'ligo.main':[58.5,'s4']});
    assert.deepEqual(main(t),{count:2,place:1,top:[['Jānis',58.5,'s4'],['Anna',61.24,'golf3t']]});
    assert.deepEqual(t.boards['ligo.joker.ziema'].top,[['Anna',90,null]]);
    // A slower time changes nothing, a new name does; impossible results and unknown boards are left out.
    t=await send('a','Anna B',{'ligo.main':[70,'t5'],'ligo.joker':[3,'t5'],cits:[60,'t5'],__proto__:[60]});
    assert.deepEqual(main(t).top[1],['Anna B',61.24,'golf3t']);assert.equal(t.boards['ligo.joker'].count,0);assert.equal(t.same,false);
    // The race of five laps has limits of its own.
    t=await send('b','Jānis',{'ligo.gonka':[60,'s4'],'ligo.gonka.ziema':[901,'s4']});
    assert.equal(t.boards['ligo.gonka'].count,0);assert.equal(t.boards['ligo.gonka.ziema'].count,0);
    t=await send('b','Jānis',{'ligo.gonka':[251.5,'s4'],'ligo.gonka.ziema':[330,'s4']});
    assert.deepEqual([t.boards['ligo.gonka'].top,t.boards['ligo.gonka.ziema'].top],[[['Jānis',251.5,'s4']],[['Jānis',330,'s4']]]);
    assert.equal((await send('c','jānis',{})).same,true,'the name is taken');
    assert.ok(!JSON.stringify(t).includes('a'.repeat(20)),'the id stays a secret');
    for(const bad of ['{','null',{},{id:'x',name:'A'},{id:'d'.repeat(20),name:' '}])assert.equal((await post(bad)).status,400);
    assert.equal((await post({},'https://example.com')).status,403);
    assert.equal((await post('x'.repeat(9000))).status,413);
    await s.stop();s=await open();at='http://127.0.0.1:'+s.address().port;
    assert.deepEqual(main(await (await fetch(at+'/api/tabula')).json()).top.map(r=>r[0]),['Jānis','Anna B']);
    assert.ok(!fs.readFileSync(file,'utf8').includes('a'.repeat(20)));
    const codes=[];for(let i=0;i<40;i++)codes.push((await post({id:'e'.repeat(20),name:'E'})).status);
    assert.equal(codes[0],200);assert.equal(codes.at(-1),429);
    await s.stop();fs.writeFileSync(file,'{"pla');s=await open();at='http://127.0.0.1:'+s.address().port;
    assert.equal(main(await (await fetch(at+'/api/tabula')).json()).count,0);assert.ok(fs.existsSync(file+'.bojats'),'a damaged file is put aside');
  }finally{await s.stop()}
});
test('Two players see each other, a third room does not',async()=>{
  const a=player({room:'DRIFT',name:'Anna',kind:'bmw',snow:true}),hi=await a.get(is('hi'));
  assert.equal(hi.host,hi.id);assert.equal(hi.snow,true);
  const b=player({room:'DRIFT',name:'<b>Jānis</b>',kind:'golf',snow:true}),hb=await b.get(is('hi'));
  assert.deepEqual(hb.players.map(p=>p[1]),['Anna','bJānisb']);
  assert.deepEqual((await a.get(is('+'))).p,[hb.id,'bJānisb','golf',[null,0]]);
  const c=player({room:'CITA',name:'Cits',kind:'t5',snow:true});
  assert.equal((await c.get(is('hi'))).players[0][2],'t5');
  b.send(pose(12.345,-7));
  // The last number is how many milliseconds old the position is.
  const [[...seen]]=(await a.get(is('s'))).p,age=seen.pop();
  assert.deepEqual(seen,[hb.id,12.35,-7,1,10,0,0,1]);assert.ok(Number.isInteger(age)&&age>=0&&age<1000,'age '+age);
  for(const kind of ['golf3','golf3t','xc60','cls500','gc8','gsx','c5','civic','t5']){
    b.send({t:'car',kind});assert.equal((await a.get(is('k'))).kind,kind);
  }
  // A new colour of the same car is news too, anything that is not a colour id is not passed on.
  b.send({t:'car',kind:'t5',look:['roza',4]});assert.deepEqual((await a.get(is('k'))).look,['roza',4]);
  b.send({t:'car',kind:'t5',look:['roza',4,'zils']});assert.deepEqual((await a.get(is('k'))).look,['roza',4,'zils']);
  b.send({t:'car',kind:'t5',look:['roza',4,null,-7]});assert.deepEqual((await a.get(is('k'))).look,['roza',4,null,-7]);
  b.send({t:'car',kind:'t5',look:['roza',4,'zils',0,2]});assert.deepEqual((await a.get(is('k'))).look,['roza',4,'zils',0,2]);b.send({t:'car',kind:'t5',look:['roza',4,'zils',3,7]});assert.deepEqual((await a.get(is('k'))).look,['roza',4,'zils',3]);
  b.send({t:'car',kind:'t5',look:[null,0,null,0,0,'gti']});assert.deepEqual((await a.get(is('k'))).look,[null,0,null,0,0,'gti']);b.send({t:'car',kind:'t5',look:['roza',4,null,0,0,'<b>']});assert.deepEqual((await a.get(is('k'))).look,['roza',4]);
  b.send({t:'car',kind:'t5',look:['roza',4,'zils',99]});assert.deepEqual((await a.get(is('k'))).look,['roza',4,'zils']);
  b.send({t:'car',kind:'t5',look:['roza',4,'<b>']});assert.deepEqual((await a.get(is('k'))).look,['roza',4]);
  b.send({t:'car',kind:'t5',look:['<b>',99]});assert.deepEqual((await a.get(is('k'))).look,[null,0]);
  b.send({t:'season',snow:false});a.send({t:'season',snow:false});
  assert.equal((await b.get(is('season'))).snow,false);
  a.ws.close();
  assert.deepEqual(await b.get(is('-')),{t:'-',id:hi.id,host:hb.id});
  assert.equal(c.log.length,0,'rooms are separate');
  b.ws.close();c.ws.close();
});
test('Open rooms are listed for everyone, the others stay a secret',async()=>{
  const list=async()=>(await (await fetch('http://'+host+'/api/istabas')).json()).rooms.filter(r=>['VISIEM','SLEPENA','VECA'].includes(r.code));
  const a=player({room:'VISIEM',name:'Anna',kind:'bmw',snow:true,title:' Drifts <b>pie Kiwi ',open:true}),hi=await a.get(is('hi'));
  assert.deepEqual([hi.title,hi.open],['Drifts bpie Kiwi',true]);
  const s=player({room:'SLEPENA',name:'S',kind:'bmw',snow:false,title:'Mana',open:false});await s.get(is('hi'));
  const old=player({room:'VECA',name:'V',kind:'bmw',snow:false});assert.equal((await old.get(is('hi'))).title,'');
  assert.deepEqual(await list(),[{code:'VISIEM',title:'Drifts bpie Kiwi',snow:true,players:1,most:16,host:'Anna'}]);
  // A guest cannot rename a room or open one that is closed.
  const b=player({room:'VISIEM',name:'Jānis',kind:'golf',snow:true,title:'Cits',open:false}),c=player({room:'SLEPENA',name:'C',kind:'golf',snow:false,open:true});
  assert.equal((await b.get(is('hi'))).title,'Drifts bpie Kiwi');assert.equal((await c.get(is('hi'))).open,false);
  assert.deepEqual((await list()).map(r=>[r.code,r.players]),[['VISIEM',2]]);
  a.ws.close();await b.get(is('-'));assert.equal((await list())[0].host,'Jānis');
  b.ws.close();await b.closed;await new Promise(r=>setTimeout(r,50));assert.deepEqual(await list(),[],'an empty room is not shown');
  assert.equal((await fetch('http://'+host+'/api/istabas',{method:'POST'})).status,405);
  assert.equal(cleanTitle('x'.repeat(50)).length,24);assert.equal(cleanTitle(null),'');
  s.ws.close();c.ws.close();old.ws.close();
});
test('Everyone without a room meets in the common town',async()=>{
  const come=async(name,snow=false)=>{const p=player({town:true,name,kind:'bmw',snow});p.hi=await p.get(is('hi'));return p};
  const a=await come('Anna'),b=await come('Jānis'),w=await come('Ziema',true);
  assert.equal(a.hi.town,true);assert.equal(b.hi.players.length,2);assert.equal(w.hi.players.length,1,'winter is another town');
  // What someone is busy with reaches the others, and those who come later.
  b.send({t:'d',d:1});assert.deepEqual(await a.get(is('d')),{t:'d',id:b.hi.id,d:1});
  for(const d of [-1,1.5,10,'2',null])b.send({t:'d',d});b.send({t:'d',d:0});assert.equal((await a.get(is('d'))).d,0);
  b.send({t:'d',d:3});await a.get(is('d'));
  a.send({t:'season',snow:true}); // nobody owns the town
  const more=[];for(let i=0;i<14;i++)more.push(await come('S'+i));
  assert.deepEqual(more[0].hi.players.find(p=>p[0]===b.hi.id),[b.hi.id,'Jānis','bmw',[null,0],3]);
  assert.equal(more[13].hi.players.length,16);
  const next=await come('Septiņpadsmitais');assert.equal(next.hi.players.length,1,'a full town is followed by another');assert.notEqual(next.hi.room,a.hi.room);
  assert.equal(b.log.filter(is('season')).length,0);
  assert.ok(!(await (await fetch('http://'+host+'/api/istabas')).text()).includes('pilseta'));
  const typed=player({room:a.hi.room,name:'X',kind:'bmw',snow:false});assert.ok((await typed.get(is('no'))).why);
  for(const p of [a,b,w,next,...more])p.ws.close();await Promise.all(more.map(p=>p.closed));
});
test('A race with each other: one calls, others join, all start at once and the server keeps the times',async()=>{
  const s=createServer({game,meet:{gather:60000,count:100,late:1500,most:60000}});await new Promise(r=>s.listen(0,'127.0.0.1',r));
  const come=async name=>{const at='127.0.0.1:'+s.address().port,p=player({town:true,name,kind:'bmw',snow:false},'http://'+at,at);p.id=(await p.get(is('hi'))).id;return p};
  try{
    const a=await come('Anna'),b=await come('Jānis'),c=await come('Zane');
    for(const r of ['../x',5,''])b.send({t:'rn',r});
    a.send({t:'rn',r:'velta'});const call=await b.get(is('rn'));assert.deepEqual([call.by,call.name,call.r,call.in],[a.id,'Anna','velta',[a.id]]);assert.ok(call.left>55000);
    const late=await come('Vēlais');assert.equal((await late.get(is('rn'))).no,call.no,'whoever comes later is asked, too');
    a.send({t:'rg',no:call.no});b.send({t:'rg',no:call.no}); // alone, and by somebody else
    b.send({t:'rj',no:call.no});await a.get(m=>m.t==='rn'&&m.in.length===2);
    const going=async()=>(await (await fetch('http://127.0.0.1:'+s.address().port+'/health')).json()).races;assert.equal(await going(),1);
    c.send({t:'rn',r:'barons'});await a.get(m=>m.t==='rn'&&m.in.length===3); // two calls at once are one race
    assert.equal(a.log.filter(is('rs')).length,0);
    a.send({t:'rg',no:call.no});const go=await Promise.all([a,b,c,late].map(p=>p.get(is('rs'))));
    assert.deepEqual(go[0],go[1]);assert.equal(go[0].left,100);assert.ok(go[0].n>100,'the moment on the clock of the server, the same for all');assert.deepEqual(go[0].in.map(p=>p[0]).sort(),[a.id,b.id,c.id].sort());
    b.send({t:'rm',no:call.no,m:120});b.send({t:'rm',no:call.no,m:-5});assert.deepEqual(await a.get(is('rm')),{t:'rm',no:call.no,id:b.id,m:120});
    // At Līgo: he has been round the Joker. Anything but 1 is left out.
    b.send({t:'rm',no:call.no,m:140,j:'x'});assert.deepEqual(await a.get(m=>m.t==='rm'&&m.m===140),{t:'rm',no:call.no,id:b.id,m:140});
    b.send({t:'rm',no:call.no,m:160,j:1});assert.deepEqual(await a.get(m=>m.t==='rm'&&m.m===160),{t:'rm',no:call.no,id:b.id,m:160,j:1});
    a.send({t:'rf',no:call.no,s:.5}); // nobody is home so soon
    await new Promise(r=>setTimeout(r,1250));
    a.send({t:'rf',no:call.no,s:1.1});let r=await c.get(is('rr'));
    assert.equal(r.end,false);const time=(r,p)=>r.in.find(q=>q[0]===p.id)[2];assert.equal(time(r,a),1.1);assert.equal(time(r,b),'on');
    b.send({t:'rf',no:call.no,s:9999});r=await c.get(is('rr'));assert.ok(time(r,b)<2,'no time that has not passed yet');
    r=await c.get(is('rr'));assert.equal(r.end,true,'the last one is not waited for for ever');assert.equal(await going(),0);assert.equal(time(r,c),null);
    assert.equal(late.log.filter(m=>m.t==='rm'||m.t==='rr').length,0);
    // Alone there is no race, and a call goes on without the one who made it.
    c.send({t:'rn',r:'velta'});const next=await b.get(m=>m.t==='rn'&&m.no!==call.no);b.send({t:'rj',no:next.no});await a.get(m=>m.no===next.no&&m.in.length===2);
    c.ws.close();assert.equal((await a.get(m=>m.no===next.no&&m.by===b.id)).name,'Jānis');b.send({t:'rq',no:next.no});await a.get(m=>m.t==='rx'&&m.no===next.no);
  }finally{await s.stop()}
});
test('A race in the winter: everyone in the game is asked, whoever comes along meets in a winter room and all start at once',async()=>{
  assert.deepEqual([MEET.tour,MEET.travel],[30000,90000]);
  const s=createServer({game,meet:{gather:60000,count:100,late:60000,most:60000,tour:60000,travel:700,ready:80,again:60000}});await new Promise(r=>s.listen(0,'127.0.0.1',r));
  const at='127.0.0.1:'+s.address().port,come=async(name,o={town:true},snow=false)=>{const p=player({name,kind:'bmw',snow,...o},'http://'+at,at);p.hi=await p.get(is('hi'));p.id=p.hi.id;return p};
  const going=async()=>(await (await fetch('http://'+at+'/health')).json()).races,open=m=>m.t==='rt'&&m.in,gone=m=>m.t==='rt'&&m.end!==undefined;
  try{
    const a=await come('Anna'),w=await come('Ziema',{town:true},true),r=await come('Istaba',{room:'SAVEJIE'}),q=await come('Cits',{room:'SAVEJIE'});
    for(const r of ['velta','../x',5,null,'constructor'])a.send({t:'rt',r});
    a.send({t:'rt',r:'gramzda'});
    const call=await w.get(open);assert.deepEqual([call.by,call.name,call.r,call.in],[a.id,'Anna','gramzda',[a.id]]);assert.ok(call.left>55000&&!('drive' in call));
    assert.equal((await r.get(open)).no,call.no);const late=await come('Vēlais');assert.equal((await late.get(open)).no,call.no);assert.equal(await going(),1,'no release meanwhile');
    a.send({t:'rt',no:call.no,go:1});w.send({t:'rt',no:call.no,go:1}); // alone, and by somebody else
    w.send({t:'rt',r:'gramzda'}); // two calls at once are one
    r.send({t:'rt',no:call.no,in:1});q.send({t:'rt',no:call.no,in:1});await a.get(m=>open(m)&&m.in.length===4);
    q.send({t:'rt',no:call.no,in:0});await a.get(m=>open(m)&&m.in.length===3);
    a.send({t:'rn',r:'velta'});a.send({t:'rt',no:call.no,go:1});
    const codes=(await Promise.all([a,w,r].map(p=>p.get(m=>m.t==='rt'&&m.go)))).map(m=>m.go);assert.match(codes[0],/^[A-Z0-9]{8}$/);assert.equal(new Set(codes).size,1);
    assert.equal((await late.get(gone)).end,'');assert.equal((await q.get(gone)).end,'');assert.equal(late.log.some(m=>m.go||m.t==='rn'),false,'the code is only for those who come along');
    for(const p of [a,w,r])p.ws.close();
    // In the winter: they are counted, nobody can change the season, and the last one starts it.
    const room=codes[0],a2=await come('Anna',{room},true);assert.deepEqual((await a2.get(m=>m.wait)).wait,[1,3]);
    a2.send({t:'season',snow:false});const w2=await come('Ziema',{room},true);assert.deepEqual((await a2.get(m=>m.wait)).wait,[2,3]);assert.equal(a2.log.filter(is('rs')).length,0);
    const r2=await come('Istaba',{room},true),ready=await a2.get(is('rn'));assert.equal(ready.r,'gramzda');assert.deepEqual([...ready.in].sort(),[a2.id,w2.id,r2.id].sort());
    const go=await Promise.all([a2,w2,r2].map(p=>p.get(is('rs'))));assert.equal(go[0].n,go[2].n);assert.equal(go[0].in.length,3);assert.equal(a2.log.filter(is('season')).length,0);
    // One of them never gets there: after a while the others go without him.
    a2.send({t:'rq',no:ready.no});w2.send({t:'rq',no:ready.no});r2.send({t:'rq',no:ready.no});await a2.get(m=>m.t==='rr'&&m.end);
    late.send({t:'rt',r:'gramzda'});const two=await a2.get(open);a2.send({t:'rt',no:two.no,in:1});w2.send({t:'rt',no:two.no,in:1});await late.get(m=>open(m)&&m.in.length===3);
    late.send({t:'rt',no:two.no,go:1});const {go:next}=await late.get(m=>m.t==='rt'&&m.go),x=await come('Viens',{room:next},true);await x.get(m=>m.wait);
    const y=await come('Divi',{room:next},true);assert.equal((await x.get(is('rs'))).in.length,2);y.ws.close();
    // And alone there is no race.
    q.send({t:'rt',r:'gramzda'});const three=await r2.get(m=>open(m)&&m.by===q.id).catch(()=>null);assert.equal(three,null,'a call in a room stays there');
    q.send({t:'rt',r:'gramzda'});q.ws.close();
    late.send({t:'rt',r:'gramzda'});assert.equal((await late.get(gone)).end,'velak','not one call after the other');
    r2.send({t:'rt',r:'gramzda',drive:'AWD'});const four=await a2.get(m=>open(m)&&m.by===r2.id);assert.equal(four.drive,'AWD');a2.send({t:'rt',no:four.no,in:1});await r2.get(m=>open(m)&&m.in.length===2);r2.ws.close();
    assert.equal((await a2.get(m=>open(m)&&m.by===a2.id)).in.length,1,'it goes on without the one who called');a2.send({t:'rt',no:four.no,in:0});assert.equal((await a2.get(gone)).end,'atsauc');
  }finally{await s.stop()}
});
test('Track races lock the class and give everyone the same garage deadline before the countdown',async()=>{
  assert.equal(MEET.pick,15000);
  assert.ok(raceCar('golf','AWD')&&raceCar('golf','FWD')&&raceCar('bmw','RWD')&&!raceCar('m4','AWD'));
  const s=createServer({game,meet:{...MEET,gather:60000,pick:650}});await new Promise(r=>s.listen(0,'127.0.0.1',r));
  const come=async name=>{const at='127.0.0.1:'+s.address().port,p=player({town:true,name,kind:'bmw',snow:false},'http://'+at,at);p.id=(await p.get(is('hi'))).id;return p};
  try{
    const a=await come('Aija'),b=await come('Gatis'),c=await come('Jānis');
    a.send({t:'rn',r:'vecpils',drive:'FWD',kind:'s4'});
    a.send({t:'rn',r:'vecpils',drive:'AWD',kind:'s4'});
    const {no,drive}=await b.get(is('rn'));assert.equal(drive,'AWD');
    b.send({t:'rj',no,kind:'bmw'});b.send({t:'rj',no,kind:'tt'});
    await a.get(m=>m.t==='rn'&&m.in.length===2);
    a.send({t:'rg',no});const pick=await b.get(m=>m.t==='rn'&&m.pick);
    assert.deepEqual(pick.cars,['s4','tt']);assert.ok(pick.left>0&&pick.left<=650);
    c.send({t:'rj',no,kind:'s4'});a.send({t:'rg',no});
    b.send({t:'rv',no,kind:'audi80'});b.send({t:'rv',no,kind:'bmw'});
    assert.equal((await b.get(is('rv'))).kind,'audi80');
    const start=await a.get(is('rs'));assert.equal(start.drive,'AWD');
    assert.deepEqual(start.in.map(p=>p[2]).sort(),['audi80','s4']);assert.equal(start.n,(await b.get(is('rs'))).n);
    a.send({t:'rq',no});b.send({t:'rq',no});await a.get(m=>m.t==='rr'&&m.end);
    a.send({t:'rn',r:'jauna1',drive:'RWD',kind:'bmw'});
    const other=await b.get(m=>m.t==='rn'&&m.r==='jauna1'); // a track that the server has never heard of
    b.send({t:'rj',no:other.no,kind:'m4'});await a.get(m=>m.no===other.no&&m.in.length===2);
    a.send({t:'rg',no:other.no});await b.get(m=>m.no===other.no&&m.pick);b.ws.close();
    assert.equal((await a.get(is('rx'))).no,other.no);
  }finally{await s.stop()}
});
test('A drag of two: they agree on a stake, the first one home ends it, and nobody else hears of it',async()=>{
  const s=createServer({game,meet:{gather:60000,ask:400,again:60000,count:100,late:60000,close:150,most:60000}});await new Promise(r=>s.listen(0,'127.0.0.1',r));
  const come=async name=>{const at='127.0.0.1:'+s.address().port,p=player({town:true,name,kind:'bmw',look:[null,0],snow:false},'http://'+at,at);p.hi=await p.get(is('hi'));p.id=p.hi.id;return p};
  const wait=ms=>new Promise(r=>setTimeout(r,ms)),r='drags1';
  try{
    const [a,b,c]=[await come('Anna'),await come('Jānis'),await come('Zane')],offer=(p,no,e)=>p.get(m=>m.t==='rc'&&m.no===no&&m.e===e);
    for(const m of [{to:a.id},{to:999},{to:'x'},{r:'../x'},{r:5},{e:-1},{e:1.5},{e:'9'},{e:1e9},{e:undefined}])a.send({t:'rc',to:b.id,r,e:5,...m});
    a.send({t:'rc',to:b.id,r,e:500});const ask=await b.get(is('rc')),no=ask.no;assert.deepEqual(ask,{t:'rc',no,by:a.id,to:b.id,r,e:500,turn:b.id,left:400});await offer(a,no,500);
    c.send({t:'rc',to:b.id,r,e:5});assert.deepEqual(await c.get(is('rx')),{t:'rx',no:0,why:'aiznemts'});
    // Only whoever has the turn may answer, and a yes belongs to the stake that is on the table.
    c.send({t:'ra',no,e:500});a.send({t:'ra',no,e:500});a.send({t:'ro',no,e:1});b.send({t:'ra',no,e:400});b.send({t:'ro',no,e:-5});
    b.send({t:'ro',no,e:800});assert.equal((await offer(a,no,800)).turn,a.id);a.send({t:'ro',no,e:600});assert.equal((await offer(b,no,600)).turn,b.id);await offer(b,no,800);
    b.send({t:'ro',no,e:650});await offer(a,no,650);a.send({t:'ra',no,e:650});
    const go=await Promise.all([a,b].map(p=>p.get(is('rs'))));assert.deepEqual(go[0],go[1]);assert.deepEqual([go[0].no,go[0].e,go[0].in.length],[no,650,2]);
    // The first one is home: the other one does not drive on.
    await wait(1250);a.send({t:'rf',no,s:1.05});const end=await b.get(m=>m.t==='rr'&&m.no===no&&m.end);assert.equal(end.w,a.id);assert.deepEqual(end.in.map(p=>p[2]).sort(),[1.05,null]);
    /** A whole drag up to the green light, by a against b. */
    const drag=async()=>{const seen=new Set(a.log.map(m=>m.no));a.send({t:'rc',to:b.id,r,e:7});const m=await b.get(m=>m.t==='rc'&&!seen.has(m.no));b.send({t:'ra',no:m.no,e:7});await a.get(x=>x.t==='rs'&&x.no===m.no);return m.no};
    const over=(p,no)=>p.get(m=>m.t==='rr'&&m.no===no&&m.end);
    // Both home at nearly the same time: the clock decides, not who is heard first.
    let n=await drag();await wait(1300);a.send({t:'rf',no:n,s:1.2});b.send({t:'rf',no:n,s:1.1});assert.equal((await over(a,n)).w,b.id);
    n=await drag();await wait(1300);a.send({t:'rf',no:n,s:1.1});b.send({t:'rf',no:n,s:1.1});assert.equal((await over(a,n)).w,0,'nobody');
    // Giving up loses, but not before the green light. Whoever goes away has given up.
    n=await drag();b.send({t:'rq',no:n});assert.equal((await over(b,n)).w,0);
    n=await drag();await wait(200);a.send({t:'rq',no:n});assert.equal((await over(a,n)).w,b.id,'he hears it as well');assert.equal((await over(b,n)).w,b.id);
    // No, and then there is peace for a while. Silence is a no as well, but he may be asked again.
    const next=(p,q)=>{const seen=new Set(p.log.map(m=>m.no));q.send({t:'rc',to:p.id,r,e:5});return p.get(m=>m.t==='rc'&&!seen.has(m.no))},why=(p,no)=>p.get(m=>m.t==='rx'&&m.no===no).then(m=>m.why);
    let m=await next(b,a);b.send({t:'rq',no:m.no});assert.equal(await why(a,m.no),'ne');a.send({t:'rc',to:b.id,r,e:5});assert.equal(await why(a,0),'velak');
    m=await next(c,b);assert.equal(await why(b,m.no),'laiks');assert.equal(await why(c,m.no),'laiks');
    m=await next(c,b);b.send({t:'rq',no:m.no});assert.equal(await why(c,m.no),'atsauc','he may take it back');
    // Whoever is busy is not asked, and when one of them goes the other is free again.
    c.send({t:'d',d:2});await b.get(is('d'));b.send({t:'rc',to:c.id,r,e:5});assert.equal(await why(b,0),'aiznemts');c.send({t:'d',d:0});await b.get(m=>m.t==='d'&&m.d===0);
    m=await next(c,b);b.ws.close();assert.equal(await why(c,m.no),'');
    // Somebody who joins a race of all of them leaves the question open no longer.
    m=await next(c,a);c.send({t:'rn',r:'velta'});assert.equal(await why(a,m.no),'aiznemts');
    assert.equal(c.log.filter(m=>m.t==='rs'||m.t==='rr'||m.t==='rm').length,0);
  }finally{await s.stop()}
});
test('A guest with the other season is told, a full room refuses',async()=>{
  const all=Array.from({length:16},(_,i)=>player({room:'PILNA',name:'S'+i,kind:'bmw',snow:false}));
  await Promise.all(all.map(p=>p.get(is('hi'))));
  const other=player({room:'PILNA',name:'V',kind:'bmw',snow:false});
  assert.match((await other.get(is('no'))).why,/pilna/);await other.closed;
  all[3].ws.close();await all[0].get(is('-'));
  const wrong=player({room:'PILNA',name:'V',kind:'bmw',snow:true}),m=await wrong.get(is('hi'));
  assert.deepEqual([m.id,m.snow,m.players.length],[0,false,0]);
  for(const p of [...all,wrong])p.ws.close();
  await Promise.all(all.map(p=>p.closed));
});
test('Bad input is dropped and never reaches others',async()=>{
  const a=player({room:'SLIKTA',name:'A',kind:'bmw',snow:false});await a.get(is('hi'));
  const b=player({room:'SLIKTA',name:'B',kind:'tanks',snow:false}),h=await b.get(is('hi'));
  assert.equal(h.players[1][2],'bmw');
  for(const p of [null,[1],[1e9,0,0,0,0,0,0],['1',0,0,0,0,0,0],[null,0,0,0,0,0,0]])b.send({t:'p',p});
  b.send(pose(5));assert.equal((await a.get(is('s'))).p[0][1],5);
  // A phone catching up after a short network stall stays connected.
  for(let i=0;i<250;i++)b.send(pose(i));
  await new Promise(r=>setTimeout(r,250));assert.equal(b.ws.readyState,1);
  b.send('{');await b.closed;
  const big=player();await new Promise(r=>big.ws.addEventListener('open',r));big.send('x'.repeat(2000));await big.closed;
  const flood=player();await new Promise(r=>flood.ws.addEventListener('open',r));
  for(let i=0;i<1500;i++)flood.send('{}');await flood.closed;
  // Node's own client may never report a refused handshake as closed, so this one is read from the socket.
  const refused=await new Promise((ok,no)=>{
    let s='';const c=net.connect(server.address().port,'127.0.0.1');c.setTimeout(3000,()=>{c.destroy();no(Error('left open'))});
    c.on('error',no);c.on('data',d=>s+=d);c.on('close',()=>ok(s));
    c.write(`GET /ws HTTP/1.1\r\nHost: ${host}\r\nOrigin: https://example.com\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Version: 13\r\nSec-WebSocket-Key: ${Buffer.alloc(16).toString('base64')}\r\n\r\n`);
  });
  assert.match(refused,/^HTTP\/1.1 403 /);
  assert.equal(a.ws.readyState,1);a.ws.close();
  assert.equal(cleanName('  \u202eĀ  b!! '),'Ā b');assert.equal(cleanName(5),'Viesis');
  assert.equal(cleanPose([-4810,-6340,0,12,0,0,0])?.[1],-6340);
  for(const [x,z] of [[-4810,-7501],[0,-6001],[-6001,-6400]])assert.equal(cleanPose([x,z,0,0,0,0,0]),null);
  assert.deepEqual(cleanPose([1380,4336,1.824,22,0,0,0]),[1380,4336,1.824,22,0,0,0]);
  assert.equal(cleanPose([1380,6001,1.824,22,0,0,0]),null);
  assert.equal(cleanRoom('ab'),null);assert.equal(cleanPose([0,0,0,0,0,0,NaN]),null);assert.equal(cleanPose([0,0,0,0,0,0,2**24+15])?.[6],15,'24 bits: brakes, handbrake, flames and the engine');
});
test('Mission results reach the others, bad ones nobody',async()=>{
  const alone=player();await new Promise(r=>alone.ws.addEventListener('open',r));alone.send({t:'m',i:0,s:50});
  const a=player({room:'MISIJA',name:'A',kind:'bmw',snow:false}),h=await a.get(is('hi'));
  const b=player({room:'MISIJA',name:'B',kind:'golf',snow:false});await b.get(is('hi'));
  for(const m of [{i:3,s:9},{i:-1,s:9},{i:1.5,s:9},{i:'1',s:9},{s:9},{i:1},{i:1,s:'9'},{i:1,s:null},{i:1,s:.9},{i:1,s:36001}])a.send({t:'m',...m});
  a.send({t:'m',i:1,s:83.456});a.send({t:'m',i:0,s:20});
  assert.deepEqual(await b.get(is('m')),{t:'m',id:h.id,i:1,s:83.5});
  await new Promise(r=>setTimeout(r,3100));
  assert.equal(b.log.filter(is('m')).length,0,'bad and too frequent ones are dropped');
  a.send({t:'m',i:0,s:36000});assert.deepEqual(await b.get(is('m')),{t:'m',id:h.id,i:0,s:36000});
  assert.equal(a.log.filter(is('m')).length,0,'the sender gets no echo');
  for(const p of [alone,a,b]){assert.equal(p.ws.readyState,1);p.ws.close()}
});
test('Twelve cars moving at the full rate',async()=>{
  const all=Array.from({length:12},(_,i)=>player({room:'DUCIS',name:'S'+i,kind:'golf',snow:false}));
  const ids=(await Promise.all(all.map(p=>p.get(is('hi'))))).map(m=>m.id);
  let step=0;const drive=setInterval(()=>{step++;all.forEach((p,i)=>p.send(pose(step,i)))},66);
  await new Promise(r=>setTimeout(r,2000));clearInterval(drive);
  all.forEach((p,i)=>{
    assert.equal(p.ws.readyState,1);
    const seen=new Map();for(const m of p.log)if(m.t==='s')for(const [id] of m.p)seen.set(id,(seen.get(id)||0)+1);
    for(const id of ids)if(id!==ids[i])assert.ok(seen.get(id)>10,`car ${id} seen ${seen.get(id)} times`);
  });
  for(const p of all)p.ws.close();await Promise.all(all.map(p=>p.closed));
});
test('Unmasked and split frames',async()=>{
  const open=()=>new Promise(r=>{
    const s=net.connect(server.address().port,'127.0.0.1');s.on('error',()=>{});
    s.write(`GET /ws HTTP/1.1\r\nHost: ${host}\r\nOrigin: http://${host}\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Version: 13\r\nSec-WebSocket-Key: ${Buffer.alloc(16).toString('base64')}\r\n\r\n`);
    s.once('data',d=>{assert.match(d.toString(),/^HTTP\/1.1 101/);r(s)});
  });
  const plain=await open(),gone=new Promise(r=>plain.on('close',r));plain.write(Buffer.from([0x81,2,123,125]));await gone;
  const slow=await open(),body=Buffer.from(JSON.stringify({t:'join',room:'LENA',name:'L',kind:'bmw',snow:false}));
  const answer=new Promise(r=>slow.once('data',r)); // zero mask leaves the text as it is
  for(const byte of Buffer.concat([Buffer.from([0x81,0x80|body.length,0,0,0,0]),body]))slow.write(Buffer.from([byte]));
  assert.match((await answer).toString(),/"room":"LENA"/);slow.destroy();
});
test('Voice reaches only listeners, without echo, history or room membership',async()=>{
  const connect=async on=>{
    const p=player();p.ws.binaryType='arraybuffer';
    await new Promise(r=>p.ws.addEventListener('open',r));
    p.send({t:'cats'});p.send({t:'voice',on});
    await p.get(is('cats'));
    return p;
  };
  const a=await connect(true),b=await connect(true),c=await connect(false);
  const audio=m=>m instanceof ArrayBuffer;
  a.ws.send(new Uint8Array(1024).fill(7));
  const packet=await b.get(audio);
  assert.equal(packet.byteLength,1028);
  assert.ok(new Uint8Array(packet,4).every(n=>n===7));
  b.send({t:'voice',on:false});
  b.ws.send(new Uint8Array(1024));
  await Promise.all([a,b,c].map(async p=>{
    await assert.rejects(p.get(audio,100),/no message/);
    p.ws.close();
  }));
});

test('The chat reaches everyone, in any room and in none',async()=>{
  const listen=async()=>{const p=player();await new Promise(r=>p.ws.addEventListener('open',r));p.send({t:'cats'});p.old=(await p.get(is('cats'))).s;return p};
  const room=player({room:'CATS',name:'Istabā',kind:'bmw',snow:false});await room.get(is('hi'));
  const a=await listen(),b=await listen();assert.deepEqual(a.old,[]);
  room.send({t:'c',name:'X',s:'nav čatā'});
  a.send({t:'c',name:' Anna<b> ',s:'  Kurš uz\n Līgo apli? \u202e'});
  const own=await a.get(is('c')),got=await b.get(is('c'));
  assert.deepEqual(got.s.slice(1),['Annab','Kurš uz Līgo apli?']);assert.equal(got.me,undefined);assert.equal(own.me,1);assert.deepEqual(own.s,got.s);
  for(const s of ['',' \u200b ',5,null])a.send({t:'c',name:'Anna',s});
  for(let i=0;i<6;i++)b.send({t:'c',name:'Jānis',s:'ziņa '+i});
  await b.get(is('lenak'));
  assert.equal((await a.get(is('c'))).s[2],'ziņa 0','empty ones are dropped');
  const late=await listen();assert.equal(late.old[0][2],'Kurš uz Līgo apli?','whoever comes later sees what was said');
  assert.ok(late.old.every((s,i)=>!i||s[0]>late.old[i-1][0]),'every message has a number of its own');
  assert.equal(room.log.filter(m=>m.t==='c').length,0,'the car connection does not carry the chat');
  assert.equal(cleanText('x'.repeat(500)).length,160);assert.equal(cleanText('👨‍👩‍👧 ā'),'👨‍👩‍👧 ā');assert.equal(cleanText('a'+'\u0336'.repeat(50)).length,3);
  assert.equal(cleanText('x'.repeat(159)+'😀'),'x'.repeat(159),'no half of an emoji');
  for(const p of [room,a,b,late]){assert.equal(p.ws.readyState,1);p.ws.close()}
});
test('Every page sees the golden and the green mark that the server gave, and nobody can claim one',async()=>{
  const key=mail=>createHash('sha256').update(mail).digest('hex'),file=path.join(dir,'marks.html');fs.writeFileSync(file,'<!doctype html>');
  const s=createServer({game:file,data:fs.mkdtempSync(path.join(dir,'marks-')),badges:new Map([[key('dev@example.org'),true],[key('cm@example.org'),'cm']])});
  await new Promise(r=>s.listen(0,'127.0.0.1',r));const at='127.0.0.1:'+s.address().port,socks=[];
  const post=async(url,body)=>(await fetch('http://'+at+url,{method:'POST',headers:{origin:'http://'+at,'content-type':'application/json'},body:JSON.stringify(body)})).json();
  const open=async()=>{const ws=new WebSocket('ws://'+at+'/ws',{headers:{origin:'http://'+at}}),log=[];ws.onmessage=e=>{if(typeof e.data==='string')log.push(JSON.parse(e.data))};socks.push(ws);
    await new Promise((ok,no)=>{ws.onopen=ok;ws.onerror=no});
    return {send:m=>ws.send(JSON.stringify(m)),async get(t){for(let i=0;i<200;i++){const k=log.findIndex(m=>m.t===t);if(k>=0)return log.splice(k,1)[0];await new Promise(r=>setTimeout(r,10))}throw Error('no '+t)}}};
  try{
    const seen=await open();seen.send({t:'join',room:'MARKS',name:'Skatītājs',kind:'bmw',snow:false});await seen.get('hi');
    for(const [mail,want] of [['dev@example.org',true],['cm@example.org','cm'],['viesis@example.org',undefined]]){
      const {token}=await post('/api/konts',{do:'jauns',email:mail,password:'parole123',mark:'aaaaaaaa',data:{}});assert.ok(token,mail);
      const ticket=async()=>(await post('/api/konts',{do:'zime',token})).ticket;
      const car=await open();car.send({t:'join',room:'MARKS',name:'A',kind:'bmw',snow:false,ticket:await ticket(),badge:'cm',dev:true});
      assert.equal((await seen.get('+')).p[5],want,mail+' in the room');
      const hi=await car.get('hi');assert.equal(hi.players.find(p=>p[0]===hi.id)[5],want);
      const page=mail.replace(/\W/g,'').slice(0,12).padEnd(12,'0'),chat=await open();
      chat.send({t:'cats',ticket:await ticket(),page});await chat.get('cats');chat.send({t:'c',name:'A',s:'sveiki',badge:'cm'});
      assert.equal((await chat.get('c')).s[3],want,mail+' in the chat');
      assert.equal((await post('/api/klat?id='+page,{name:'A',kind:'bmw'})).who[0][3],want,mail+' in the list');
    }
  }finally{for(const w of socks)w.close();await s.stop()}
});

test('Only DEV and CM see the numbers of the players, everywhere the same and after a restart too',async()=>{
  const key=mail=>createHash('sha256').update(mail).digest('hex'),data=fs.mkdtempSync(path.join(dir,'numbers-')),badges=new Map([[key('dev@example.org'),true],[key('cm@example.org'),'cm']]);
  // What somebody without a mark gets is exactly as long as before: no row, line or list has room for a number.
  const clean=text=>{const m=JSON.parse(text),rows=m.players||(m.t==='+'?[m.p]:[]);return rows.every(p=>p.length<=6)&&(m.who||[]).every(p=>p.length<=4)&&(m.t==='c'?[m.s]:m.t==='cats'?m.s:[]).every(l=>l.length<=4)&&!/number|staff/.test(text)};
  const s=createServer({game,data,badges});await new Promise(r=>s.listen(0,'127.0.0.1',r));const at='127.0.0.1:'+s.address().port,origin='http://'+at,all=[];
  const post=async(url,body)=>(await fetch(origin+url,{method:'POST',headers:{origin},body:JSON.stringify(body)})).json();
  /** Somebody with the game open: in the room, in the chat and in the list. */
  async function come(name,{mail,es}){
    const token=mail&&(await post('/api/konts',{do:'jauns',email:mail,password:'parole123',mark:'aaaaaaaa',data:{}})).token;
    const ticket=async()=>token&&(await post('/api/konts',{do:'zime',token})).ticket,page=name.toLowerCase().padEnd(12,'0');
    const raw=[],open=()=>{const p=player(null,origin,at);p.ws.addEventListener('message',e=>raw.push(e.data));all.push(p);return new Promise(r=>p.ws.addEventListener('open',()=>r(p)))};
    const car=await open(),chat=await open();
    car.send({t:'join',room:'NUMURI',name,kind:'bmw',snow:false,es,ticket:await ticket(),staff:true,number:77});
    const hi=await car.get(is('hi'));
    chat.send({t:'cats',page,es,ticket:await ticket(),staff:true});await chat.get(is('cats'));
    const list=async()=>{const a=await post('/api/klat?id='+page,{name,kind:'bmw'});raw.push(JSON.stringify(a));return a.who};
    await list();return {token,car,chat,hi,raw,list};
  }
  try{
    const secret='ABCDEFGHabcdefgh23456789'.replace(/[0-9]/g,'j');
    const guest=await come('Viesis',{es:secret}),plain=await come('Parasts',{mail:'viens@example.org',es:secret});
    const dev=await come('Dev',{mail:'dev@example.org'}),cm=await come('Cm',{mail:'cm@example.org'});
    const by=(rows,name,i)=>rows.find(r=>r.includes(name))[i],want={};
    for(const name of ['Viesis','Parasts','Dev'])want[name]=by(dev.hi.players,name,6);
    assert.deepEqual(want,{Viesis:1,Parasts:1,Dev:2},'one after the other, and a guest keeps his number in his new account');
    assert.equal((await dev.car.get(is('+'))).p[6],by(await dev.list(),'Cm',4),'whoever comes later');
    for(const me of [dev,cm])for(const name of ['Viesis','Parasts','Dev'])assert.equal(by(await me.list(),name,4),want[name],name+' in the list');
    guest.chat.send({t:'c',name:'Cits',s:'sveiki'});
    for(const me of [dev,cm]){const {s:line}=await me.chat.get(is('c'));assert.deepEqual(line.slice(1),['Cits','sveiki',0,want.Viesis],'another name, the same number')}
    assert.equal((await plain.chat.get(is('c'))).s.length,3);
    const later=await come('Velak',{es:secret});await guest.list();await plain.list();
    for(const [name,p] of Object.entries({guest,plain,later})){assert.ok(p.raw.length>=3);assert.ok(p.raw.every(m=>typeof m!=='string'||clean(m)),name+' never gets a number, not even his own')}
    await post('/api/konts',{do:'iziet',token:dev.token});
    assert.ok((await dev.list()).every(p=>p.length<=4),'nothing more after signing out');
  }finally{for(const p of all)p.ws.close();await s.stop()}
});

test('Numbers of the players are never mixed up: restarts, second accounts, broken lines and full disks',()=>{
  const data=fs.mkdtempSync(path.join(dir,'list-')),file=path.join(data,'speletaju-id.txt'),id=c=>c.repeat(24);
  let n=playerNumbers(data,{fresh:3});
  assert.deepEqual([n.guest(id('a'),'1'),n.guest(id('b'),'1'),n.account('x')],[1,2,3]);
  assert.equal(n.account('y',id('a')),1,'the guest becomes the account');assert.equal(n.account('z',id('a')),4,'only the first one');
  assert.equal(n.account('x',id('b')),3,'an account keeps its own');
  assert.equal(n.guest(id('c'),'1'),5);assert.equal(n.guest(id('d'),'1'),0,'one address cannot use them up');
  assert.equal(n.guest(id('a'),'1'),1,'whoever is known is not new');n.hour();assert.equal(n.guest(id('d'),'1'),6);
  for(const bad of [undefined,'',5,'x','ā'.repeat(24),'a'.repeat(500)])assert.equal(n.guest(bad,'2'),0);
  assert.ok(!fs.readFileSync(file,'utf8').includes(id('a')),'the secret itself is not written down');
  fs.appendFileSync(file,'\n7 vabc'); // the power went off in the middle
  n=playerNumbers(data);
  assert.deepEqual([n.guest(id('a'),'1'),n.account('y'),n.account('x'),n.account('z'),n.guest(id('d'),'1')],[1,1,3,4,6]);
  assert.equal(n.guest(id('e'),'1'),7);assert.equal(playerNumbers(data).guest(id('e'),'1'),7);
  const error=console.error;console.error=()=>{};
  try{
    const broken=fs.mkdtempSync(path.join(dir,'list-'));fs.mkdirSync(path.join(broken,'speletaju-id.txt'));
    assert.equal(playerNumbers(broken).account('x'),0,'what cannot be kept is not given out');
  }finally{console.error=error}
});

test('Guests can join and switch to Fabia without being able to race the loan',async()=>{
 const join=kind=>player({name:'Tests',room:'FABIA',kind});
 const driver=join('fabia'),observer=join('golf');
 try{
  const hi=await driver.get(is('hi'));
  assert.equal(hi.players.find(q=>q[0]===hi.id)[2],'fabia');
  await observer.get(is('hi'));
  for(const kind of ['bmw','fabia']){
   driver.send({t:'car',kind});
   assert.equal((await observer.get(m=>m.t==='k'&&m.id===hi.id)).kind,kind);
  }
  assert.equal(raceCar('fabia','FWD'),false);
 }finally{driver.ws.close();observer.ws.close()}
});

test('Private Vespa follows the authenticated account on join and vehicle change',async t=>{
 const email='ride@example.org',second='also@example.org',third='other@example.org';
 const key=mail=>createHash('sha256').update(mail).digest('hex');
 const riders=new Set([key(email),key(second)]),badges=new Map([[key(second),true],[key(third),true]]);
 const instance=createServer({game,data:path.join(dir,'scooter'),riders,badges});
 await new Promise(ok=>instance.listen(0,'127.0.0.1',ok));
 t.after(()=>instance.stop());
 const at='127.0.0.1:'+instance.address().port,origin='http://'+at;
 const ask=async body=>{
  const r=await fetch(origin+'/api/konts',{method:'POST',headers:{origin},body:JSON.stringify(body)});
  assert.equal(r.status,200);return r.json();
 };
 const sign=email=>ask({do:'jauns',email,password:'example-pass',mark:'aaaaaaaa',data:{}});
 const {token}=await sign(email.toUpperCase()),extra=await sign(second),other=await sign(third);
 for(const a of [token,extra.token])assert.equal((await ask({do:'vespa',token:a})).allowed,true);
 assert.equal((await ask({do:'vespa',token:other.token})).allowed,false);
 const {ticket}=await ask({do:'zime',token});
 const join=async (ticket,badge=false)=>{
  const p=player({name:'Tests',room:'RIDE',kind:'vespa',ticket},origin,at);
  const hi=await p.get(is('hi')),self=hi.players.find(q=>q[0]===hi.id);
  assert.equal(!!self[5],badge);return {p,id:hi.id,kind:self[2]};
 };
 const rider=await join(ticket);assert.equal(rider.kind,'vespa');
 const guest=await join(ticket);assert.equal(guest.kind,'bmw','ticket is single use');
 const also=await join((await ask({do:'zime',token:extra.token})).ticket,true);
 assert.equal(also.kind,'vespa');
 const otherPlayer=await join((await ask({do:'zime',token:other.token})).ticket,true);
 assert.equal(otherPlayer.kind,'bmw');
 guest.p.send({t:'car',kind:'vespa'});guest.p.send({t:'car',kind:'golf'});
 assert.equal((await rider.p.get(is('k'))).kind,'golf');
 for(const kind of ['bmw','vespa']){
  rider.p.send({t:'car',kind});assert.equal((await guest.p.get(m=>m.t==='k'&&m.id===rider.id)).kind,kind);
 }
 await ask({do:'iziet',token});
 await guest.p.get(m=>m.t==='-'&&m.id===rider.id,5000);
 assert.equal((await ask({do:'vespa',token:extra.token})).allowed,true);
});
