// The background music against a fake media element: node tools/music_test.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {test} from 'node:test';
import {build} from 'esbuild';
const out=await build({entryPoints:['src/music.js'],bundle:true,format:'esm',write:false,loader:{'.mp3':'binary'}});
const {Music,shuffled,songs}=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].contents).toString('base64'));
URL.createObjectURL=blob=>'blob:'+blob.size;
const node=()=>({gain:{value:1,setTargetAtTime(v){this.goal=v}},connect(n){this.to=n;return n}});
const ctx=()=>({currentTime:1,createGain:node,createMediaElementSource:node});
const media=(allowed=true)=>({paused:true,plays:0,set src(v){this.url=v;this.paused=true;(this.seen||=[]).push(v)},pause(){this.paused=true},play(){this.plays++;if(!allowed)return Promise.reject(new Error('NotAllowed'));this.paused=false;return Promise.resolve()}});
const fresh=(list=[1,2,3,4].map(n=>new Uint8Array(n)),el=media())=>{const m=new Music(list,()=>el),out=node();m.unlock(ctx(),out);return {m,el,out}};

test('Every song is an MP3 and together they stay under 4 MB of the page',()=>{
 assert.ok(songs.length>=3);
 for(const s of songs)assert.ok(s[0]===0xff&&(s[1]&0xe0)===0xe0||String.fromCharCode(...s.slice(0,3))==='ID3');
 assert.ok(songs.reduce((n,s)=>n+s.length,0)<4e6);
 for(const f of fs.readdirSync('src/music'))assert.ok(fs.readFileSync('src/music.js','utf8').includes(f),f+' is used');
});
test('Each song comes once in a round and none twice in a row',()=>{
 for(let i=0;i<200;i++){const last=i%4,l=shuffled(4,last);assert.deepEqual([...l].sort(),[0,1,2,3]);assert.notEqual(l[0],last)}
 assert.deepEqual(shuffled(1,0),[0]);
 const {m,el}=fresh();for(let i=0;i<40;i++){el.onended();assert.ok(!el.paused)}
 assert.equal(new Set(el.seen).size,4);el.seen.forEach((u,i)=>assert.notEqual(u,el.seen[i-1]));assert.ok(m.wanted);
});
test('It begins with the first click, goes through the volume of the game and rests when it cannot be heard',()=>{
 const {m,el,out}=fresh();assert.ok(!el.paused);assert.equal(m.gain.to,out);
 const plays=el.plays;m.unlock(ctx(),out);assert.equal(el.plays,plays,'further clicks do not disturb it');
 m.setMuted(true);assert.ok(el.paused);m.setMuted(false);assert.ok(!el.paused);
 m.setActed(true);assert.ok(el.paused,'silent during an acted scene');m.unlock(ctx(),out);assert.ok(el.paused);m.setActed(false);assert.ok(!el.paused);
 m.setLevel(0);assert.ok(el.paused);m.unlock(ctx(),out);assert.ok(el.paused);m.setLevel(.4);assert.ok(!el.paused);assert.ok(Math.abs(m.gain.gain.goal-.16)<1e-9);
 m.setHidden(true);assert.ok(el.paused);m.setHidden(false);assert.ok(!el.paused);assert.equal(el.seen.length,1,'the same song goes on');
});
test('Without sound, permission or a playable song the game goes on',async()=>{
 const m=new Music([],()=>{throw new Error('no audio')});m.setLevel(1);m.setMuted(true);m.setHidden(true);m.unlock(null);m.unlock(ctx(),node());assert.ok(m.failed);m.unlock(ctx(),node());
 const refused=fresh(undefined,media(false));await 0;const n=refused.el.plays;refused.m.unlock(ctx(),node());assert.equal(refused.el.plays,n+1,'the next click tries again');
 const bad=fresh();for(let i=0;i<4;i++)bad.el.onerror();assert.ok(bad.m.failed);assert.equal(bad.el.seen.length,4);
});
