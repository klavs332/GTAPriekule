// Koku sarakstos ir vieta tikai tiem, ko var redzēt no vienas vietas: jauns ciems citur tos nepalielina (crowds failā src/crowds.js).
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {crowds} from '../src/crowds.js';
test('There is room for every tree that can be in reach, and a wood elsewhere takes none',()=>{
 let seed=7;const dice=()=>(seed=seed*16807%2147483647)/2147483647,wood=(x,z,n)=>Array.from({length:n},()=>[x+dice()*600,z+dice()*600,9]);
 const near=[...wood(0,0,900),...wood(-3000,2000,300)],kinds=n=>Uint8Array.from({length:n},(_,i)=>i%2),room=crowds(near,kinds(near.length),2);
 for(let i=0;i<300;i++){
  const x=dice()*700-50,z=dice()*700-50;
  for(const reach of [40,260])for(const type of [0,1]){
   const n=near.filter(([a,b],k)=>k%2===type&&Math.hypot(a-x,b-z)<=reach).length;assert(n<=room(type,reach),`${n} trees, room for ${room(type,reach)}`);
  }
 }
 const more=[...near,...wood(9000,9000,800)],again=crowds(more,kinds(more.length),2);
 for(const reach of [40,260])assert.equal(again(0,reach),room(0,reach));
 assert.equal(crowds([],new Uint8Array(),2)(0,40),1);
});
