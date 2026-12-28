// What a player sets for single things of the graphics must never stop the game from starting: whatever is kept is checked.
import test from 'node:test';
import assert from 'node:assert/strict';
import {graphicsParts,partSteps,cleanParts,partsIn,flagsFor} from '../src/graphics-parts.js';
test('unknown names and steps are dropped, and a phone only keeps what it may have',()=>{
 assert.deepEqual(cleanParts({koki:'ultra',enas:'milzu',cits:'zema'},false,false),{koki:'ultra'});
 assert.deepEqual(cleanParts({koki:'ultra',zale:'augsta',enas:'zema'},true,true),{zale:'augsta',enas:'zema'});
 assert.deepEqual(cleanParts({teksturas:'augsta',zale:'augsta',koki:'videja'},true,false),{koki:'videja'},'Safari has no memory for these');
 for(const odd of [null,undefined,5,'x',[]])assert.deepEqual(cleanParts(odd,false,false),{});
 assert.deepEqual(partsIn('?ziema&dalas=koki.ultra,enas.zema'),{koki:'ultra',enas:'zema'});assert.equal(partsIn('?ziema'),null);
});
test('without a step a thing has the flags of the level, with one only its own',()=>{
 const poor={light:true,medium:false,poor:true,ultra:false,plus:false,hd:false,thrifty:false,frugal:true,basic:false};
 const same=flagsFor('',poor),best=flagsFor('ultra',poor),high=flagsFor('augsta',poor);
 assert(same.poor&&same.frugal&&!same.own);assert.equal(same.pick(1,2,3,4),1);
 assert(best.ultra&&!best.light&&!best.poor&&!best.frugal&&!best.plus);assert.equal(best.pick(1,2,3,4),4);assert.equal(best.pick(1,2,3),3);
 assert.equal(high.pick(1,2,3,4),3);assert.equal(flagsFor('videja',poor).pick(1,2,3,4),2);for(const least of ['nav','maza'])assert.equal(flagsFor(least,poor).pick(1,2,3,4),1);
 assert(flagsFor('ultra',{plus:true,ultra:true}).plus);
});
test('every step has a name, and no phone is offered ultra',()=>{
 for(const [name,p] of Object.entries(graphicsParts)){assert(p.name&&p.say);for(const android of [true,false]){const s=partSteps(name,true,android);assert(!s.includes('ultra'));for(const k of s.slice(1))assert(p.steps[k],name)}}
});
