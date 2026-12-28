// The lists of the town that are looked through every two metres and not in every frame, src/seldom.js.
import test from 'node:test';
import assert from 'node:assert/strict';
import {seldom,STEP} from '../src/seldom.js';

test('Standing still asks for nothing, a jump is seen at once',()=>{
 const seen=[],near=seldom((x,z)=>seen.push([x,z]));
 near(5,5);assert.deepEqual(seen,[[5,5]]);
 for(let i=0;i<600;i++)near(5,5);assert.equal(seen.length,1);
 near(900,-300);assert.deepEqual(seen.at(-1),[900,-300]);
 near(5,5);assert.deepEqual(seen.at(-1),[5,5]); // a picture of another place was taken, see picture() in world.js
});
test('Never further behind than two metres, at any speed and in circles',()=>{
 for(const speed of [.3,3,14,28,60])for(const rate of [30,60,144]){
  let at=null,count=0,way=0,worst=0;const near=seldom((x,z)=>{at=[x,z];count++});
  for(let i=0;i<rate*20;i++){
   const a=i/rate*speed/40,x=40*Math.cos(a),z=40*Math.sin(a);if(i)way+=speed/rate;
   near(x,z);worst=Math.max(worst,Math.hypot(x-at[0],z-at[1]));
  }
  assert(worst<STEP,`${speed} m/s, ${rate} kadri: ${worst}`);
  assert(count<=way/STEP+2,`${speed} m/s, ${rate} kadri: ${count} reizes ${way} metros`);
 }
});
test('The lists take turns',()=>{
 const frame=[];let now=0;const all=Array.from({length:8},()=>seldom(()=>{frame[now]=(frame[now]||0)+1}));
 for(;now<400;now++)for(const near of all)near(now*.25,0); // 54 km/h with 60 frames
 assert.equal(frame[0],8);assert(Math.max(...frame.slice(1).filter(Boolean))<=3,'too many in one frame: '+Math.max(...frame.slice(1).filter(Boolean)));
});
