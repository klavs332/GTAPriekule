// The background music against a fake media element: node tools/music_test.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {test} from 'node:test';
import {build} from 'esbuild';
const out=await build({entryPoints:['src/music.js'],bundle:true,format:'esm',write:false,loader:{'.mp3':'binary'}});
const {Music,shuffled,songs,styles}=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].contents).toString('base64'));
let made=0;URL.createObjectURL=()=>'blob:'+ ++made;
const node=()=>({gain:{value:1,setTargetAtTime(v){this.goal=v}},connect(n){this.to=n;return n}});
const ctx=()=>({currentTime:1,createGain:node,createMediaElementSource:node});
const media=(allowed=true)=>({paused:true,plays:0,seen:[],set src(v){this.url=v;this.paused=true;this.seen.push(v)},pause(){this.paused=true},play(){this.plays++;if(!allowed)return Promise.reject(new Error('NotAllowed'));this.paused=false;return Promise.resolve()}});
const four=file=>['vokals','vokals','bezvokala','bezvokala'].map((style,i)=>({name:'d'+i,style,file:file?file(i):new Uint8Array(i+1)}));
const fresh=(list=four(),el=media())=>{const m=new Music(list,()=>el),out=node();m.unlock(ctx(),out);return {m,el,out}};
const settle=()=>new Promise(r=>setTimeout(r));

test('Every song is an MP3 under 2 MB, has a style of the list and every file is used',()=>{
 for(const {file,style} of songs){assert.ok(file[0]===0xff&&(file[1]&0xe0)===0xe0||String.fromCharCode(...file.slice(0,3))==='ID3');assert.ok(file.length<2e6);assert.ok(styles.some(([id])=>id===style))}
 assert.equal(new Set(songs.map(s=>s.name)).size,songs.length);assert.equal(songs.length,fs.readdirSync('src/music').length);
 for(const [id] of styles.slice(1))assert.ok(songs.filter(s=>s.style===id).length>=2,id);
});
test('Each song comes once in a round and none twice in a row',()=>{
 const l=[0,1,2,3];for(let i=0;i<200;i++){const r=shuffled(l,i%4);assert.deepEqual([...r].sort(),l);assert.notEqual(r[0],i%4)}
 assert.deepEqual(shuffled([7],7),[7]);
 const {m,el}=fresh();for(let i=0;i<40;i++){el.onended();assert.ok(!el.paused)}
 assert.equal(new Set(el.seen).size,4);el.seen.forEach((u,i)=>assert.notEqual(u,el.seen[i-1]));assert.ok(m.wanted);
});
test('A style keeps to its songs, ends one of another style at once, and the button skips',()=>{
 const {m,el}=fresh();let name;m.onsong=n=>name=n;
 for(const style of ['bezvokala','vokals']){m.setStyle(style);for(let i=0;i<9;i++){assert.equal(m.now.style,style);const was=m.now;m.skip();assert.notEqual(m.now,was);assert.equal(name,m.now.name);assert.ok(!el.paused)}}
 const now=m.now;m.setStyle('visi');assert.equal(m.now,now,'it may play to the end');m.setStyle('nav tada');assert.equal(m.style,'visi');
});
test('Server tracks join the shuffle and respect both filters, including older servers',()=>{
 const m=new Music([],media);
 m.addServerSongs([{file:'Ātra dziesma.instrumental.mp3',name:'Ātra dziesma',style:'bezvokala'},{file:'balss.mp3',name:'Balss'}]);
 m.setStyle('bezvokala');m.unlock(ctx(),node());
 assert.equal(m.el.url,'/muzika/'+encodeURIComponent('Ātra dziesma.instrumental.mp3'));
 m.setStyle('vokals');assert.equal(m.el.url,'/muzika/balss.mp3');
 m.setStyle('visi');m.skip();assert.equal(m.now.name,'Ātra dziesma');
});
test('It begins with the first click, goes through the volume of the game and rests when it cannot be heard',()=>{
 const {m,el,out}=fresh();assert.ok(!el.paused);assert.equal(m.gain.to,out);
 const plays=el.plays;m.unlock(ctx(),out);assert.equal(el.plays,plays,'further clicks do not disturb it');
 m.setMuted(true);assert.ok(el.paused);m.setMuted(false);assert.ok(!el.paused);
 m.setActed(true);assert.ok(el.paused,'silent during an acted scene');m.unlock(ctx(),out);assert.ok(el.paused);m.setActed(false);assert.ok(!el.paused);
 m.setLevel(0);assert.ok(el.paused);m.unlock(ctx(),out);assert.ok(el.paused);m.setLevel(.4);assert.ok(!el.paused);assert.ok(Math.abs(m.gain.gain.goal-.16)<1e-9);
 m.setHidden(true);assert.ok(el.paused);m.setHidden(false);assert.ok(!el.paused);assert.equal(el.seen.length,1,'the same song goes on');
});
test('Songs are fetched one ahead, each once, none while the music is off, and a late one does not cut in',async()=>{
 const asked=[],open=[],list=four(i=>()=>{asked.push(i);return new Promise(r=>open.push(()=>r(new Uint8Array(9))))}),el=media(),m=new Music(list,()=>el);
 m.setStyle('visi');assert.equal(asked.length,0,'reading settings does not download the first song');
 m.setLevel(0);m.prepare();m.unlock(ctx(),node());assert.equal(asked.length,0);
 m.setLevel(.5);assert.equal(asked.length,1);assert.equal(el.seen.length,0);m.unlock(ctx(),node());assert.equal(asked.length,1);
 m.skip();open[0]();await settle();assert.equal(el.seen.length,0,'the skipped one stays silent');open[1]();await settle();assert.ok(!el.paused);assert.equal(el.seen.length,1);
 el.onplaying();assert.equal(asked.length,3,'the next one is on its way');for(let i=0;i<12;i++){open.forEach(f=>f());await settle();el.onplaying();m.skip()}
 assert.equal(asked.length,4);
});
test('Without sound, permission, connection or a playable song the game goes on',async()=>{
 const m=new Music([],()=>{throw new Error('no audio')});m.setLevel(1);m.setMuted(true);m.setHidden(true);m.prepare();m.skip();m.setStyle('vokals');m.unlock(null);m.unlock(ctx(),node());assert.ok(m.failed);m.unlock(ctx(),node());
 const refused=fresh(undefined,media(false));await settle();const n=refused.el.plays;refused.m.unlock(ctx(),node());assert.equal(refused.el.plays,n+1,'the next click tries again');
 const bad=fresh();for(let i=0;i<4;i++)bad.el.onerror();assert.ok(bad.m.failed);assert.equal(bad.el.seen.length,4);
 const real=globalThis.setTimeout;let later;globalThis.setTimeout=(f,ms)=>ms===10000?(later=f,0):real(f,ms);
 let down=true;const off=fresh(four(()=>()=>down?Promise.reject(new Error('offline')):Promise.resolve(new Uint8Array(1))));await settle();globalThis.setTimeout=real;
 assert.ok(later&&off.el.paused);down=false;later();await settle();assert.ok(!off.el.paused,'back when the connection is');
});
test('The levels of the mixer survive anything that was saved',async()=>{
 const b=await build({entryPoints:['src/mixer.js'],bundle:true,format:'esm',write:false,loader:{'.mp3':'empty'}});
 const {levels,channels}=await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].contents).toString('base64'));
 for(const bad of [null,'','x','7','null','{"motors":"a"}'])for(const [id] of channels)assert.equal(levels(bad)[id],100);
 assert.deepEqual(levels('{"motors":140,"cels":999,"efekti":-5,"cits":3}'),{motors:140,cels:150,efekti:0,policija:100,balsis:100});
});
