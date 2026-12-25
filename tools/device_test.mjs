import test from 'node:test';
import assert from 'node:assert/strict';
import {levelFor,poorFor,slowWatch,strongCard,ultraFor,weakCard} from '../src/device.js';
const android={touch:true,agent:'Mozilla/5.0 (Linux; Android 10; K) Chrome/140',memory:8,cores:8,now:1e12};
test('an ordinary Android phone gets the middle level',()=>{
 assert.equal(levelFor(android),'medium');assert.equal(levelFor({...android,memory:4}),'medium');
 assert.equal(levelFor({...android,memory:undefined}),'medium')});
test('weak phones, iPhones and phones that were too slow stay light',()=>{
 for(const odd of [{memory:2},{cores:4},{agent:'iPhone',memory:undefined},{slow:1e12-864e5}])assert.equal(levelFor({...android,...odd}),'light');
 assert.equal(levelFor({...android,slow:1e12-8*864e5}),'medium')});
test('the chip tells a cheap phone from an ordinary one',()=>{
 for(const name of ['PowerVR Rogue GE8320','ANGLE (Imagination Technologies, PowerVR Rogue GE8300, OpenGL ES 3.2)','Mali-G31','Mali-T830','Mali-400 MP','ANGLE (ARM, Mali-T720, OpenGL ES 3.1)','Adreno (TM) 306','Adreno (TM) 505','ANGLE (Qualcomm, Adreno (TM) 506, OpenGL ES 3.2)'])assert(weakCard(name),name);
 for(const name of ['Mali-G52 MC2','Mali-G57','Mali-G310','Mali-G715','ANGLE (ARM, Mali-G78, OpenGL ES 3.2)','Adreno (TM) 610','Adreno (TM) 650','Adreno (TM) 740','Adreno (TM) 830','PowerVR Rogue GM9446','Apple GPU','Xclipse 920',''])assert(!weakCard(name),name);
 // Eight cores and four gigabytes, but a chip that cannot draw the middle level.
 const cheap={...android,memory:4,card:()=>'PowerVR Rogue GE8320'};
 assert.equal(levelFor(cheap),'light');assert(poorFor({...cheap,level:'light'}))});
test('only weak phones and those that were too slow with the light level get the cheapest graphics',()=>{
 const phone={...android,level:'light',card:()=>'Mali-G57'};
 assert(!poorFor(phone));assert(poorFor({...phone,memory:2}));assert(poorFor({...phone,cores:4}));assert(!poorFor({...phone,memory:undefined}));
 const iphone={...phone,agent:'iPhone',memory:undefined,cores:4};
 assert(!poorFor(iphone));assert(poorFor({...iphone,slow:1e12-864e5}));assert(!poorFor({...iphone,slow:1e12-8*864e5}));
 for(const level of ['medium','full'])assert(!poorFor({...phone,memory:2,level}))});
test('the player of a phone can choose, and the address decides before that',()=>{
 for(const [choice,level,poor] of [['atra','light',true],['viegla','light',false],['videja','medium',false]]){
  assert.equal(levelFor({...android,memory:2,slow:1e12,choice}),level);assert.equal(poorFor({...android,memory:2,slow:1e12,level,choice}),poor)}
 assert.equal(levelFor({...android,query:'?atrs',choice:'videja'}),'light');assert(poorFor({...android,level:'light',query:'?ziema&atrs'}));
 assert(!poorFor({...android,memory:2,level:'light',query:'?viegls',choice:'atra'}));assert.equal(levelFor({touch:false,choice:'atra'}),'full')});
test('a computer gets everything and the address can force a level',()=>{
 assert.equal(levelFor({}),'full');
 for(const [q,l] of [['?viegls','light'],['?atrs','light'],['?ziema&videjs','medium'],['?pilns','full']])assert.equal(levelFor({...android,query:q}),l)});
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
