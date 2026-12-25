import test from 'node:test';
import assert from 'node:assert/strict';
import {frameMeter,levelName} from '../src/fps.js';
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
