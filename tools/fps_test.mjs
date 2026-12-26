import test from 'node:test';
import assert from 'node:assert/strict';
import {frameMeter,frameStats,levelName} from '../src/fps.js';
test('it tells the rate about twice a second, and only a new one',()=>{
 const said=[],m=frameMeter('full',t=>said.push(t));let t=0;
 for(;t<3000;t+=1000/60)m.frame(t);
 assert.deepEqual(said,['60 FPS · pilna grafika']);
 for(let i=0;i<90;i++)m.frame(t+=1000/30);
 assert.equal(said.at(-1),'30 FPS · pilna grafika');assert.ok(said.length<=3)});
test('pauses are not counted as slow frames',()=>{
 const said=[],m=frameMeter('light',t=>said.push(t));let t=0;
 for(;t<2000;t+=20)m.frame(t);
 for(let i=0;i<40;i++){m.rest();m.frame(t+=120)} // a car at rest is drawn eight times a second
 for(let i=0;i<100;i++)m.frame(t+=20);
 assert.deepEqual(said,['50 FPS · viegla grafika'])});
test('every graphics level has a Latvian name',()=>{for(const l of ['poor','light','medium','full','ultra'])assert.ok(levelName[l])});
test('the lows are the mean of the slowest frames, and the graph gets them in order',()=>{
 const s=frameStats();assert.equal(s.read(),null);let t=0;s.frame(t);
 for(let i=1;i<=1000;i++)s.frame(t+=i%100===0?50:i%10===0?20:10);
 assert.deepEqual(s.read(),{low10:Math.round(1000/23),low1:20,longest:50});
 assert.deepEqual([s.count,s.at(999),s.at(998),s.at(989)],[1000,50,10,20])});
test('a pause is no long frame, and old frames are forgotten',()=>{
 const s=frameStats();let t=0;s.frame(t);s.frame(t+=200);s.rest();s.frame(t+=90000);
 for(let i=0;i<100;i++)s.frame(t+=10);assert.equal(s.read().longest,200);
 for(let i=0;i<3100;i++)s.frame(t+=10);assert.equal(s.read().longest,10);
 for(let i=0;i<20000;i++)s.frame(t+=2);assert.ok(s.count<=8192);assert.equal(s.read().low1,500)});
