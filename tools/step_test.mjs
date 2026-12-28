// The physics step runs hundreds of times a second. Anything it makes anew is rubbish the browser stops the game to clear away.
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
const out=await build({stdin:{resolveDir:fileURLToPath(new URL('../src/',import.meta.url)),contents:"export {move} from './dynamics.js';export {specs} from './specs.js'"},bundle:true,format:'esm',platform:'node',loader:{'.bin':'binary'},write:false,logLevel:'silent'});
const {move,specs}=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].contents).toString('base64'));

test('move() makes no functions, lists or objects while the car drives',()=>{
 // The limiter noting that it cut in is the one exception: seldom, and the sound needs it.
 const code=move.toString().replace(/\/\/.*$/gm,'').replace(/\/\*[^]*?\*\//g,'').replace(/e\.events\.push\(\[.*?\]\)/g,'').replace(/\{[^{}]*\} = /g,''),first=code.indexOf('for (let step = 0');
 assert.ok(first>0,'the five small steps are found');
 const made=part=>part.split('\n').filter(line=>/=>|\bfunction\b(?! move)|Math\.hypot|[=(,?:]\s*[[{](?!\s*$)|\breturn\s*[[{]/.test(line)).map(line=>line.trim());
 assert.deepEqual(made(code.slice(first)),[]);
 assert.deepEqual(made(code.slice(0,first)),[]);
});
test('What move() writes over in every step does not pass from one car to the next',()=>{
 const fresh=()=>({dir:0,speed:12,slip:0,steer:0,turn:0,spin:0}),keys={forward:true,back:false,left:0,right:.6,hand:false,racing:false};
 const drive=(car,spec)=>{car.dir+=move(car,.01,keys,0,0,spec,false)},alone=fresh(),beside=fresh(),other=fresh();
 for(let i=0;i<300;i++)drive(alone,specs.golf3);
 for(let i=0;i<300;i++){drive(other,specs.s4);drive(beside,specs.golf3)}
 assert.deepEqual([beside.speed,beside.dir,beside.slip,beside.turn],[alone.speed,alone.dir,alone.slip,alone.turn]);
});
