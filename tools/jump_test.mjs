// Over the roundabout with the real driving code.
//   node tools/jump_test.mjs           the test
//   node tools/jump_test.mjs numbers   how far and how high each car flies
import test from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
const out=await build({stdin:{resolveDir:'src',contents:`export {car,drive,blocked,carBlocked,specs,surface,spawn} from './town.js';export {island} from './roundabout.js';
 export {mound,aloft,hop} from './jump.js';export {overlap} from './contact.js';export {restoreObjects} from './impacts.js'`},
 bundle:true,write:false,format:'esm',platform:'node',loader:{'.bin':'binary','.hdr':'binary','.jpg':'dataurl'}});
const {drive,blocked,carBlocked,specs,surface,island,mound,aloft,hop,overlap,restoreObjects}=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].contents).toString('base64'));
const idle={forward:false,back:false,left:0,right:0,hand:false},FROM=15;
/** From the side where the road is open, straight over the middle. */
const ways=Array.from({length:72},(_,i)=>i*Math.PI/36).filter(dir=>{
 for(let d=-FROM-4;d<=32;d+=.5)if(Math.abs(d)>8&&blocked(island.x+Math.sin(dir)*d,island.z-Math.cos(dir)*d,1.1))return false;
 return true;
});
function over(kind,kmh,{dir=ways[0],input=idle,snow=false,dt=.01}={}){
 restoreObjects();
 const c={x:island.x-Math.sin(dir)*FROM,z:island.z+Math.cos(dir)*FROM,dir,speed:kmh/3.6,slip:0,steer:0,turn:0,spin:0,km:0,kind,blows:[]};
 let high=0,rpm=0,hit=0,far=0,time=0,t=0;const v=c.speed;
 for(;t<6&&(Math.hypot(c.x-island.x,c.z-island.z)<30||c.air?.flying);t+=dt){
  hit=Math.max(hit,drive(dt,input,surface(c).type,snow,c));
  assert.ok(Number.isFinite(c.x+c.z+c.dir+c.speed+c.slip+(c.air?.y||0)));
  high=Math.max(high,c.air?.y||0);if(c.air?.flying)rpm=Math.max(rpm,c.engine?.rpm||0);
  if(c.leap){if(c.leap.metres>far){far=c.leap.metres;time=c.leap.time}c.leap=null}
 }
 return {c,high,far,time,rpm,hit,t,kept:c.speed/v,past:(c.x-island.x)*Math.sin(dir)-(c.z-island.z)*Math.cos(dir)};
}
if(process.argv[2]==='numbers'){
 for(const dir of ways)console.log(Math.round(dir*57.3),...[50,80,110].map(v=>{const o=over('bmw',v,{dir});return `${v}: ${o.far.toFixed(1)} m, trieciens ${o.hit.toFixed(1)}, tiek ${o.past.toFixed(0)};`}));
 console.log('virzieni',ways.map(a=>Math.round(a*57.3)).join());
 for(const kind of ['bmw','golf','t5','classic'])console.table([20,30,40,50,60,70,90,120].map(kmh=>{
  const o=over(kind,kmh);return {kind,kmh,m:+o.far.toFixed(1),s:+o.time.toFixed(2),high:+o.high.toFixed(2),kept:+o.kept.toFixed(2),past:+o.past.toFixed(1),hit:+o.hit.toFixed(1)}}));
}else{
test('Every car crosses the roundabout and lands on its wheels',()=>{
 assert.ok(ways.length>0);
 for(const kind of [...Object.keys(specs),'classic'])for(const kmh of [60,90]){
  const o=over(kind,kmh);
  assert.ok(o.past>20,`${kind} ${kmh}: ${o.past}`);assert.ok(o.far>5,`${kind} ${kmh}: ${o.far} m`);
  assert.ok(!aloft(o.c)?.flying&&o.kept>.5&&o.kept<1,`${kind} ${kmh}: ${o.kept}`);
 }
});
test('A faster car flies farther, a slow one rolls over',()=>{
 const far=[45,55,70,90].map(v=>over('bmw',v).far);
 for(let i=1;i<far.length;i++)assert.ok(far[i]>far[i-1],far.join());
 assert.ok(over('bmw',90).far>2*island.kerb,'over the whole island');
 const slow=over('bmw',12,{input:{...idle,forward:true}});assert.ok(slow.past>20&&slow.high<1.35);
});
test('In the air neither brakes nor steering change the way',()=>{
 const free=over('bmw',90),busy=over('bmw',90);
 const c=busy.c;assert.ok(Math.abs(free.far-busy.far)<1e-9);
 Object.assign(c,{x:island.x,z:island.z,dir:0,speed:20,slip:0,turn:0,air:{x:island.x,z:island.z,y:3,v:0,pitch:0,ground:1,flying:true,from:[0,0],time:0}});
 for(let i=0;i<30;i++)drive(.01,{...idle,back:true,right:1},0,false,c);
 assert.ok(aloft(c).flying&&Math.abs(c.speed-20)<1e-6&&Math.abs(c.x-island.x)<1e-6);
});
test('The level road stays level, a car put elsewhere stands on it, and everybody else drives round',()=>{
 assert.ok(mound(island.x+island.kerb,island.z)<1e-9);assert.equal(mound(0,0),0);
 const c={x:0,z:0,dir:0,speed:20,air:{x:island.x,z:island.z,y:2,flying:true}};
 assert.equal(aloft(c),null);hop(c,.01);assert.equal(c.air,null);
 assert.equal(blocked(island.x,island.z),true);assert.equal(carBlocked(island.x,island.z,0,'bmw',false),true);
});
test('A car high above another does not touch it',()=>{
 const a={kind:'bmw',x:0,z:0,dir:0},b={kind:'golf',x:0,z:3,dir:0};
 assert.ok(overlap(a,b));assert.equal(overlap({...a,air:{y:2}},b),null);
});
}
