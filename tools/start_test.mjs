import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {straight,summary} from '../src/start-page.js';
import {seasonOf} from '../src/season-link.js';
import {once} from '../src/once.js';
import {startFacts} from './start-facts.mjs';
import {hiddenTime,loadSays} from '../src/load-time.js';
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
test('The time of the loading by its parts, and the time out of sight',()=>{
 assert.equal(loadSays(79000,{town:9000,shaders:60100,first:6000,ready:150,all:158,hidden:0}),'. Ielāde 79 s: pilsēta 9 s, šeideri 60 s (150 no 158), pirmā zīmēšana 6 s, pārējais 4 s');
 assert(loadSays(5000,{town:0,shaders:0,first:0,ready:1,all:1,hidden:0,before:45000}).endsWith('. Sākuma lapā 45 s'));
 assert(loadSays(5000,{town:0,shaders:0,first:0,ready:1,all:1,hidden:0,before:1428000,unseen:1400000}).endsWith('1428 s, no tām cilne nebija redzama 1400 s'));
 let now=0,seen;const page={hidden:false,addEventListener:(_,f)=>{seen=f}},away=hiddenTime(page,()=>now);
 now=5;page.hidden=true;seen();now=3005;assert.equal(away.time(),3000);page.hidden=false;seen();now=9000;assert.equal(away.time(),3000);
});
