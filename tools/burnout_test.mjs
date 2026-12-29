// A burnout with the real driving code: driven front wheels on the handbrake, driven rear wheels on the brake.
import assert from 'node:assert/strict';
import test from 'node:test';
import {build} from 'esbuild';
import {roadSpecs as specs} from '../src/specs.js';
const out=await build({stdin:{resolveDir:'src',contents:"export {move} from './dynamics.js';export {pedals} from './gamepad.js';export {engineWord,readWord,BURNS} from './engine-word.js'"},bundle:true,write:false,format:'esm',loader:{'.bin':'binary'}});
const {move,pedals,engineWord,readWord,BURNS}=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].contents).toString('base64'));
const idle={forward:false,back:false,left:false,right:false,hand:false};
function rig(kind){
 const c={speed:0,slip:0,steer:0,turn:0,spin:0},r={c,way:0,dir:0,run(keys,seconds){for(let t=0;t<seconds;t+=.01){r.dir+=move(c,.01,{...idle,...keys},0,0,specs[kind]);r.way+=Math.abs(c.speed)*.01}return r}};
 return r;
}
const how=kind=>specs[kind].drive==='rear'?{forward:true,back:true}:{forward:true,hand:true};
test('Every car burns rubber where it stands, and drives off when the brake is let go',()=>{
 for(const kind of Object.keys(specs)){
  if(kind.startsWith('vespa'))continue; // too light to stay where they are
  const r=rig(kind).run(how(kind),4),{c}=r,R=specs[kind].wheel.radius,rear=specs[kind].drive==='rear';
  assert.ok(c.burns&&c.spin>6&&c.gas&&c.braking,kind+' spins '+c.spin);assert.ok(r.way<2.5&&Math.abs(c.speed)<1.2,kind+' stays: '+r.way);
  assert.ok((rear?c.phys.wf:c.phys.wr)*R<1.2,kind+' the other axle stands');
  r.run({forward:true},2);assert.ok(!c.burns&&c.speed>3.5,kind+' drives off: '+c.speed);
 }
});
test('With the steering turned the car comes round',()=>{
 for(const kind of ['golf','civic','bmw','m4','e36','gc8']){const r=rig(kind).run({...how(kind),right:true},5);assert.ok(r.dir>1.5,kind+' '+r.dir);assert.ok(Math.abs(r.c.speed)<4,kind)}
});
test('Held on the grid, and for the others, the throttle only turns the engine',()=>{
 for(const more of [{grid:true},{racing:true},{patrol:true}]){const r=rig('golf').run({forward:true,hand:true,...more},3);assert.ok(!r.c.burns&&r.way<.05&&r.c.engine.rpm>2000,JSON.stringify(more)+r.way)}
});
test('The brake alone is still the way back, and at speed both pedals brake',()=>{
 const r=rig('bmw').run({back:true},2);assert.ok(r.c.speed<-2);
 const fast=rig('bmw').run({forward:true},5),v=fast.c.speed;fast.run({forward:true,back:true},.8);assert.ok(!fast.c.burns&&fast.c.speed<v-3);
 assert.deepEqual(pedals(1,1,0,false),{forward:0,back:1});assert.deepEqual(pedals(1,1,0,false,true),{forward:1,back:1});assert.equal(pedals(1,1,20,false,true).forward,0);
});
test('The others see it',()=>{
 const {c}=rig('m4').run(how('m4'),3),word=engineWord(c.engine,specs.m4,{}),o=readWord(word|BURNS,'m4');
 assert.ok(o.burns&&Math.abs(o.spin-c.spin)<2,o.spin+' '+c.spin);assert.ok(!readWord(word,'m4').burns);
});
