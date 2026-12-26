import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {straight,summary} from '../src/start-page.js';
import {seasonOf} from '../src/season-link.js';
import {once} from '../src/once.js';
import {startFacts} from './start-facts.mjs';
import {updates} from '../src/updates.js';

test('Links and the loadings of the game itself go past the start page',()=>{
 assert(!straight('','',null));assert(!straight('#','?ziema',null));
 for(const [hash,search,skip] of [['#aina=gravis','',null],['','?istaba=DRAUGI',null],['','','1']])assert(straight(hash,search,skip));
});
test('A saved game in one line, also an empty or damaged one',()=>{
 const {cars}=startFacts();
 assert.deepEqual(summary('{"version":5,"story":2,"money":4250.4,"beaten":2}','tt',cars),{title:'Audi TT 1.9T',text:'4250 € · uzvarēti 2 bosi',begun:true});
 assert.equal(summary('{"story":2,"money":1,"beaten":1}',null,cars).text,'1 € · uzvarēts 1 boss');
 for(const nothing of [null,'{}','{"story":0}','x'])assert.equal(summary(nothing,null,cars).title,'Jauna spēle');
});
test('The facts for the start page: the newest versions and the names of the cars',()=>{
 const {news,cars}=startFacts();
 assert.equal(news[0].version,updates[0].version);assert.equal(cars.bmw,'BMW E46');assert(news.every(u=>u.title&&u.changes.length));
});
test('The season of an address',()=>{
 assert.deepEqual(seasonOf('?ziema'),{winter:true,december:false,rainy:false});
 assert.deepEqual(seasonOf('?decembris=1&lietus=1'),{winter:false,december:true,rainy:false});
 assert(seasonOf('?lietus=1').rainy);assert(!seasonOf('').rainy);
});
test('Work done ahead is not done again',()=>{
 let n=0;const make=once(key=>{if(key==='bad')throw Error('x');return [++n]});
 assert.equal(make(1),make(1));assert.notEqual(make(1),make(2));assert.equal(n,2);assert.throws(()=>make('bad'));
});
test('The start page brings neither three.js nor the town along',async()=>{
 const {build}=await import('esbuild'),out=await build({entryPoints:['src/loader.js'],bundle:true,write:false,metafile:true,define:{START_FACTS:'{}'}});
 const files=Object.keys(out.metafile.inputs);assert(!files.some(f=>/node_modules|town\.js|cars\.js|career\.js|device\.js/.test(f)),files.join());
 assert(fs.readFileSync('src/index.html','utf8').includes('id="front" hidden'));
});
