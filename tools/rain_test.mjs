import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {fileURLToPath} from 'node:url';
import esbuild from 'esbuild';
const {outputFiles:[{text}]}=await esbuild.build({stdin:{contents:`
 export {rainy,showers,winter,december,rememberRain,seasonLink} from './season.js';
 export {soak,rainfall,nearestLamps,groundWater} from './rain.js';
 export {weather,CHANCE} from './weather.js';
 export {setRain,setHour,sky,nightUniforms,RAIN} from './night.js';
 export * as T from 'three';`,resolveDir:fileURLToPath(new URL('../src',import.meta.url))},
 bundle:true,format:'esm',write:false,loader:{'.bin':'binary','.png':'dataurl','.webp':'dataurl','.jpg':'dataurl'},logLevel:'silent'});
const kept=new Map();let n=0;
globalThis.localStorage={getItem:k=>kept.get(k)??null,setItem:(k,v)=>kept.set(k,String(v)),removeItem:k=>kept.delete(k)};
/** The season is read once, when the page starts. */
async function load(search){
 globalThis.location={search,pathname:'/',hash:''};
 return import('data:text/javascript;base64,'+Buffer.from(text+'\n//'+n++).toString('base64'));
}
const dry=await load(''),wet=await load('?lietus');
test('rain belongs to the summer and stays chosen on this device',async()=>{
 assert.equal(dry.rainy,false);assert.equal(wet.rainy,true);
 for(const q of ['?ziema&lietus','?decembris&lietus'])assert.equal((await load(q)).rainy,false,q);
 dry.rememberRain(true);
 assert.equal((await load('')).rainy,true);assert.equal((await load('?ziema')).rainy,false);
 // Keys that start with "priekule." tell the game that somebody has played before.
 assert.ok([...kept.keys()].every(k=>!k.startsWith('priekule.')));
 dry.rememberRain(false);assert.equal((await load('')).rainy,false)});
test('the page address names one season at a time',()=>{
 globalThis.location={search:'?lietus=1&viegls',pathname:'/',hash:''};
 assert.equal(dry.seasonLink(false),'/?viegls=');
 assert.equal(dry.seasonLink(true),'/?ziema&viegls=');
 assert.match(dry.seasonLink(false,'',false,true),/lietus=1/);
 assert.ok(!/lietus/.test(dry.seasonLink(false,'',true,true)))});
test('winter and the weakest phones get nothing of the rain',async()=>{
 for(const q of ['?ziema','?atrs']){
  const cold=await load(q),m=new cold.T.MeshLambertMaterial(),compile=m.onBeforeCompile;
  cold.soak(m);assert.equal(m.onBeforeCompile,compile,q);assert.equal(m.customProgramCacheKey,cold.T.Material.prototype.customProgramCacheKey);
  if(q==='?ziema'){const scene=new cold.T.Scene();cold.rainfall(scene,{})(.1);assert.equal(scene.children.length,0)}
  assert.equal(cold.showers,false);
 }
 assert.equal((await load('?atrs&lietus')).showers,true)});
test('a dry summer day draws no rain and keeps no picture for its mirrors',()=>{
 const scene=new dry.T.Scene(),post={also:[]},car={kind:'bmw',x:0,z:0,dir:0,speed:20},camera=new dry.T.PerspectiveCamera(),step=dry.rainfall(scene,post);
 dry.setHour(22);step(.1,camera,700,car,[]);
 assert.ok(scene.children.every(o=>!o.visible));assert.ok(!post.keep);
 dry.setRain(1,1);step(.1,camera,700,car,[]);
 assert.ok(scene.children.every(o=>o.visible));assert.equal(typeof post.keep,'function');
 dry.setRain(0,.6);step(.1,camera,700,car,[]);
 assert.equal(scene.children[0].visible,false);assert.equal(typeof post.keep,'function');
 dry.setRain(0,0);step(.1,camera,700,car,[]);
 assert.ok(scene.children.every(o=>!o.visible));assert.ok(!post.keep)});
test('one hour in ten is rainy, and the road is wet for a while after it',()=>{
 let s=7;const random=()=>(s=s*16807%2147483647)/2147483647;
 const step=dry.weather({random,set(){}}),HOURS=20000;let rolls=0;
 const counted=dry.weather({random(){rolls++;return 1},set(){assert.fail('dry')}});
 for(let h=0;h<30;h+=.1)counted(6,h%24);assert.equal(rolls,29,'the hour in which somebody starts is dry');
 let wetHours=0,rainSeconds=0,rain=0;
 const run=dry.weather({random,set(r){rain=r}});
 for(let h=0;h<HOURS;h++)for(let k=0;k<60;k++){run(1,(h+k/60)%24);if(rain>.5)rainSeconds++}
 wetHours=rainSeconds/60/HOURS;assert.ok(Math.abs(wetHours-dry.CHANCE)<.012,'share of rain '+wetHours);
 // One shower from its first cloud to the dry road.
 const rolled=[1,0,1,1,1,1,1,1],log=[],one=dry.weather({random:()=>rolled.shift()??1,set:(r,w)=>log.push([r,w])});
 for(let t=0;t<420;t++)one(1,t/60);
 assert.ok(log.some(([r,w])=>r===1&&w===1));assert.ok(log.some(([r,w])=>r===0&&w>.7),'wet after the rain');
 assert.deepEqual(log.at(-1),[0,0]);
 for(let i=1;i<log.length;i++)assert.ok(Math.abs(log[i][0]-log[i-1][0])<.09&&Math.abs(log[i][1]-log[i-1][1])<.12,'no jumps');
 const chosen=wet.weather({random:()=>0,set(){assert.fail('the chosen rain stays')}});for(let h=0;h<9;h++)chosen(60,h)});
test('rain adds two draws and every wet surface keeps its own program',()=>{
 const scene=new wet.T.Scene();wet.rainfall(scene,{also:[]});assert.equal(scene.children.length,2);
 const a=wet.soak(new wet.T.MeshLambertMaterial()),b=wet.soak(new wet.T.MeshLambertMaterial(),wet.groundWater);
 assert.notEqual(a.customProgramCacheKey(),b.customProgramCacheKey());
 const s={uniforms:{},fragmentShader:wet.T.ShaderLib.lambert.fragmentShader};a.onBeforeCompile(s);
 assert.match(s.fragmentShader,/outgoingLight=wetLook/);assert.match(s.fragmentShader,/vec3 wetSpot=/);assert.match(s.fragmentShader,/wetFilm=1\.;/)});
test('mirrored lamps are the nearest ones and none of them jumps',()=>{
 const heads=[];for(let i=0;i<40;i++)heads.push({x:i*9%130-60,y:7,z:i*23%150-75});
 heads.push({x:0,y:7,z:0,o:{down:true}});
 const at=x=>{const o=new Float32Array(20);wet.nearestLamps(heads,5,x,0,o);const m=new Map();for(let i=0;i<5;i++)if(o[i*4+3]>0)m.set(o[i*4]+' '+o[i*4+2],o[i*4+3]);return m};
 let last=at(-40);
 for(let x=-40;x<40;x+=.1){
  const now=at(x);assert.ok(!now.has('0 0')||heads.some(h=>!h.o&&!h.x&&!h.z),'a fallen lamp');
  for(const k of new Set([...now.keys(),...last.keys()]))assert.ok(Math.abs((now.get(k)??0)-(last.get(k)??0))<.06,k+' at '+x);
  last=now;
 }});
test('grip does not know about the rain',()=>{
 for(const f of ['dynamics','surfaces','ice','specs','career-mode'])
  if(fs.existsSync(new URL('../src/'+f+'.js',import.meta.url)))assert.ok(!/rainy|lietus/.test(fs.readFileSync(new URL('../src/'+f+'.js',import.meta.url),'utf8')),f)});
