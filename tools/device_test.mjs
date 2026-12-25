import test from 'node:test';
import assert from 'node:assert/strict';
import {levelFor,slowWatch,strongCard,ultraFor} from '../src/device.js';
const android={touch:true,agent:'Mozilla/5.0 (Linux; Android 10; K) Chrome/140',memory:8,cores:8,now:1e12};
test('an ordinary Android phone gets the middle level',()=>{
 assert.equal(levelFor(android),'medium');assert.equal(levelFor({...android,memory:4}),'medium');
 assert.equal(levelFor({...android,memory:undefined}),'medium')});
test('weak phones, iPhones and phones that were too slow stay light',()=>{
 for(const odd of [{memory:2},{cores:4},{agent:'iPhone',memory:undefined},{slow:1e12-864e5}])assert.equal(levelFor({...android,...odd}),'light');
 assert.equal(levelFor({...android,slow:1e12-8*864e5}),'medium')});
test('a computer gets everything and the address can force a level',()=>{
 assert.equal(levelFor({}),'full');
 for(const [q,l] of [['?viegls','light'],['?ziema&videjs','medium'],['?pilns','full']])assert.equal(levelFor({...android,query:q}),l)});
test('only a long spell under 27 frames counts as too slow',()=>{
 const run=(dt,seconds)=>{let n=0;const w=slowWatch(()=>n++);for(let t=0;t<seconds;t+=dt)w(dt);return n};
 assert.equal(run(1/20,60),1);assert.equal(run(1/20,15),0);assert.equal(run(1/30,600),0);assert.equal(run(1/60,600),0)});
test('only a strong graphics card, the settings or the address give ultra',()=>{
 for(const name of ['ANGLE (NVIDIA, NVIDIA GeForce RTX 3070 (0x00002484) Direct3D11 vs_5_0 ps_5_0, D3D11)','ANGLE (AMD, AMD Radeon RX 6800 XT Direct3D11 vs_5_0 ps_5_0, D3D11)','ANGLE (NVIDIA, NVIDIA GeForce GTX 1080 Ti Direct3D11)','NVIDIA GeForce GTX 980, or similar','ANGLE (Apple, ANGLE Metal Renderer: Apple M3 Max, Unspecified Version)'])assert(strongCard(name),name);
 for(const name of ['ANGLE (Intel, Intel(R) UHD Graphics 620 Direct3D11)','ANGLE (NVIDIA, NVIDIA GeForce GTX 750 Ti Direct3D11)','ANGLE (AMD, AMD Radeon RX 550 Direct3D11)','ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device), SwiftShader driver)',''])assert(!strongCard(name),name);
 const card=()=>'RTX 4080',now=1e12;
 assert(ultraFor({card,now}));assert(!ultraFor({card,now,level:'light'}));assert(!ultraFor({card,now,query:'?pilns'}));
 assert(!ultraFor({card,now,slow:now-864e5}));assert(ultraFor({card,now,slow:now-864e5,choice:'ultra'}));assert(!ultraFor({card,now,choice:'pilna'}));
 assert(ultraFor({now,query:'?ultra'}));assert(!ultraFor({now,card(){return ''}}))});
