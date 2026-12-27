import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {installed,platform} from '../src/install.js';
import {straight,summary} from '../src/start-page.js';
import {seasonOf} from '../src/season-link.js';
import {once} from '../src/once.js';
import {startFacts} from './start-facts.mjs';
import {hiddenTime,loadSays} from '../src/load-time.js';
import {updates} from '../src/updates.js';
import {ownError,retries,within} from '../src/own-error.js';
import {catchUp} from '../src/old-browser.js';

test('Only an app window counts, even if a browser tab is fullscreen',()=>{
 const mode=name=>q=>({matches:q==='(display-mode: '+name+')'});
 assert(installed({standalone:true},mode('browser')));
 assert(installed({},mode('standalone')));
 for(const name of ['browser','fullscreen','minimal-ui'])assert(!installed({standalone:false},mode(name)));
 assert.equal(platform('Mozilla/5.0 (Windows NT 10.0) Chrome/133.0',0),'desktop');
 assert.equal(platform('Mozilla/5.0 (Windows NT 10.0) Edg/133.0',0),'edge');
 assert.equal(platform('Mozilla/5.0 (Macintosh) Version/18.0 Safari/605.1',0),'mac');
});
test('Links and the loadings of the game itself go past the start page',()=>{
 assert(!straight('','',null));assert(!straight('#','?ziema',null));
 for(const [hash,search,skip] of [['#aina=gravis','',null],['','?istaba=DRAUGI',null],['','','1']])assert(straight(hash,search,skip));
});
test('A saved game in one line, also an empty or damaged one',()=>{
 const {cars}=startFacts();
 assert.deepEqual(summary('{"version":5,"story":2,"money":4250.4,"beaten":2}','tt',cars),{title:'Audi TT 1.8T',text:'4250 € · uzvarēti 2 bosi',begun:true});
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
 // The standalone inflater decodes the offline page. It shares a package with the renderer.
 const inflater='node_modules/three/examples/jsm/libs/fflate.module.js';
 const files=Object.keys(out.metafile.inputs).filter(f=>f!==inflater);
 assert(!files.some(f=>/node_modules|town\.js|cars\.js|career\.js|device\.js/.test(f)),files.join());
 assert((Object.values(out.metafile.outputs)[0].inputs[inflater]?.bytesInOutput??0)<10*1024);
 assert(fs.readFileSync('src/index.html','utf8').includes('id="front" hidden'));
});
test('The time of the loading by its parts, and the time out of sight',()=>{
 assert.equal(loadSays(79000,{town:9000,shaders:60100,first:6000,ready:150,all:158,hidden:0}),'. Ielāde 79 s: pilsēta 9 s, šeideri 60 s (150 no 158), pirmā zīmēšana 6 s, pārējais 4 s');
 assert(loadSays(5000,{town:0,shaders:0,first:0,ready:1,all:1,hidden:0,before:45000}).endsWith('. Sākuma lapā 45 s'));
 assert(loadSays(5000,{town:0,shaders:0,first:0,ready:1,all:1,hidden:0,before:1428000,unseen:1400000}).endsWith('1428 s, no tām cilne nebija redzama 1400 s'));
 let now=0,seen;const page={hidden:false,addEventListener:(_,f)=>{seen=f}},away=hiddenTime(page,()=>now);
 now=5;page.hidden=true;seen();now=3005;assert.equal(away.time(),3000);page.hidden=false;seen();now=9000;assert.equal(away.time(),3000);
});
test('Only errors of the game itself count, not those of an app around the page or of a late ResizeObserver',()=>{
 const file='https://spele.lv/d/abc.js',own=Error('x');own.stack='frame@'+file+':1:200';const other=Error("Can't find variable: _AutofillCallbackHandler");other.stack='global code@https://spele.lv/:1:26';
 assert(ownError({error:own,filename:file},file));assert(ownError({error:own,filename:'https://spele.lv/'},file));assert(ownError({error:other,filename:'file:///Priekule.html'}));
 assert(!ownError({error:other,filename:'https://spele.lv/'},file));
 for(const error of [null,undefined])assert(!ownError({error,message:'ResizeObserver loop completed with undelivered notifications.',filename:file},file));
});
test('A broken frame is tried again, but not for ever',()=>{
 let now=0;const again=retries(3,1000,()=>now);assert(again()&&again()&&again());assert(!again());now=1500;assert(again());
});
test('What does not answer is left out after a while',async()=>{
 assert.equal(await within(new Promise(()=>{}),20,'no'),'no');assert.equal(await within(Promise.resolve(3),20),3);await assert.rejects(within(Promise.reject(Error('x')),20));
});
test('An older Safari gets what the game counts on',()=>{
 class List extends Array{}for(const name of ['at','toReversed'])List.prototype[name]=undefined;
 class Pen{constructor(){this.said=[]}moveTo(...a){this.said.push(a)}arcTo(...a){this.said.push(a)}closePath(){this.said.push('end')}}
 const O={};catchUp({Object:O,Array:List,contexts:[Pen,undefined]});
 const list=List.from([1,2,3]);assert.equal(list.at(-1),3);assert.deepEqual([...list.toReversed()],[3,2,1]);assert.equal(list[0],1);
 assert(O.hasOwn({a:1},'a')&&!O.hasOwn({},'toString'));
 const pen=new Pen();pen.roundRect(0,0,100,10,[20,4]);assert.deepEqual(pen.said[1].slice(0,4),[100,0,100,10]);assert.equal(pen.said[4][4],pen.said[0][0]);assert(Math.abs(pen.said[0][0]-20*10/24)<1e-9);assert.equal(pen.said.at(-1),'end');
});
