import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {fileURLToPath} from 'node:url';
import esbuild from 'esbuild';
const {outputFiles:[{text}]}=await esbuild.build({stdin:{contents:`
 export {rainy,winter,december,rememberRain,seasonLink} from './season.js';
 export {soak,rainfall,nearestLamps,groundWater} from './rain.js';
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
test('dry weather leaves materials and the scene alone',()=>{
 const m=new dry.T.MeshLambertMaterial(),compile=m.onBeforeCompile,scene=new dry.T.Scene();
 dry.soak(m);assert.equal(m.onBeforeCompile,compile);assert.equal(m.customProgramCacheKey,dry.T.Material.prototype.customProgramCacheKey);
 dry.rainfall(scene,{})(.1);assert.equal(scene.children.length,0)});
test('rain adds two draws and every wet surface keeps its own program',()=>{
 const scene=new wet.T.Scene();wet.rainfall(scene,{});assert.equal(scene.children.length,2);
 const a=wet.soak(new wet.T.MeshLambertMaterial()),b=wet.soak(new wet.T.MeshLambertMaterial(),wet.groundWater);
 assert.notEqual(a.customProgramCacheKey(),b.customProgramCacheKey());
 const s={uniforms:{},fragmentShader:wet.T.ShaderLib.lambert.fragmentShader};a.onBeforeCompile(s);
 assert.match(s.fragmentShader,/outgoingLight=wetLook/);assert.match(s.fragmentShader,/vec3 wetSpot=/);assert.match(s.fragmentShader,/float wetFilm=1\./)});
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
