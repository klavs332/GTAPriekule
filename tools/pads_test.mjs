// Asking the browser for a gamepad: seldom while there is none, in every frame once there is one.
//   node --test tools/pads_test.mjs
import assert from 'node:assert/strict';
import {test} from 'node:test';
let asked=0,list=[null,null];
Object.defineProperty(globalThis,'navigator',{configurable:true,value:{getGamepads(){asked++;return list}}});
const {pads}=await import('../src/pads.js'),{gamepad}=await import('../src/gamepad.js'),{wheel}=await import('../src/wheel.js');
const pad={id:'Xbox',index:0,connected:true,mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))};

test('Without a gamepad the browser is asked in every third frame, and one that is plugged in is there within three',()=>{
 const a=gamepad(),b=wheel();asked=0;
 for(let i=0;i<60;i++){b.poll(i*16);a.poll()}
 assert.equal(asked,20);
 list=[pad];let frames=0,found=false;while(!found&&frames<9){frames++;b.poll(0);found=a.poll().found}
 assert.ok(found&&frames<=3,frames+' frames');
 asked=0;pad.buttons[0]={pressed:true,value:1};assert.ok(a.poll().pressed.has('a'));b.poll(0);assert.equal(asked,2,'then always');
 list=[null];assert.ok(a.poll().lost,'unplugged: seen at once');
});
test('Another list, as a test puts there, counts at once',()=>{
 list=[];pads();pads();navigator.getGamepads=()=>[pad];for(let i=0;i<4;i++)assert.deepEqual(pads(),[pad]);
});
