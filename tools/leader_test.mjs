// "Seko līderim": punkti par starpību, 200 m izšķir, un pretinieks brauc pats bez trases. Bez pārlūka.
import test from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
const out=await build({stdin:{resolveDir:'src',contents:`export * from './leader.js';export * from './roam.js';export {car,closest,blocked,wrap,specs} from './town.js';export {rivals} from './rivals.js';
 export {events,byPoints} from './career.js';export {restoreObjects,takeHits,advanceImpacts} from './impacts.js'`},bundle:true,write:false,format:'esm',loader:{'.bin':'binary','.hdr':'binary','.jpg':'dataurl'}});
const G=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].contents).toString('base64'));
const dice=n=>()=>(n=n*16807%2147483647)/2147483647,{DUEL}=G;
const begin=(seed=5,snow=false)=>{G.restoreObjects();const r=G.leader({id:'lideris1',snow,seed}),me={...G.car,...r.grid,speed:0,slip:0,kind:'bmw',spec:G.specs.bmw};for(let i=0;i<301;i++)r.step(.01,me);return [r,me,r.cars[0].car]};
const on=(r,me)=>{r.step(.01,me);G.advanceImpacts(.01);G.takeHits()};
test('A way nobody has planned stays on the paved streets and never ends',()=>{
 for(let s=1;s<=12;s++){
  const {start}=G.arenas.lideris1,w=G.roam(start.x,start.z,start.dir+s,dice(s*77));w.grow(600);const first=w.points.slice(0,200).map(String);w.grow(2500);
  assert.deepEqual(w.points.slice(0,200).map(String),first,'what he has driven stays');assert.ok(w.points.length>1500);
  w.points.forEach(([x,z],i)=>{const q=G.closest(x,z,true);assert.ok(q.d<q.s.r.w/2+1&&!q.s.r.dirt&&!G.blocked(x,z,1.1),s+' '+i);if(i)assert.ok(Math.hypot(x-w.points[i-1][0],z-w.points[i-1][1])<2.3)});
 }
});
test('The gap is measured along the way of the leader, and circles do not make it longer',()=>{
 const t=G.trail({x:0,z:0,dir:0});for(let i=1;i<=50;i++)t.mark({x:0,z:-i});for(let i=1;i<=50;i++)t.mark({x:i,z:-50});
 assert.ok(Math.abs((t.points.length-1)*2-100)<=2);assert.ok(Math.abs(t.dir-Math.PI/2)<.01);
 assert.equal(t.find({x:1,z:-20}),10);assert.equal(t.find({x:-60,z:-20}),10,'off the trail he stays where he was');assert.equal(t.find({x:40,z:-49}),45,'a short cut that comes back counts');
});
test('The one who leads gets the points, more for a bigger gap, and 200 m win at once',()=>{
 const [r,me,his]=begin();assert.equal(r.state,'run');assert.ok(!r.duel.leads&&r.place===2);
 // He stays on the grid: the other one drives away.
 while(r.state==='run'&&r.time<100)on(r,me);
 assert.ok(r.result.far&&!r.result.won&&r.result.place===2&&r.result.time===0,'nobody is paid for standing');assert.ok(Math.hypot(his.x-me.x,his.z-me.z)<=DUEL.far*1.05);
 assert.equal(r.result.points,0);assert.ok(r.result.order[0].points>50&&!r.result.order[0].me);
});
test('Whoever overtakes leads from there on, and then the gap pays him',()=>{
 const [r,me,his]=begin();for(let i=0;i<500;i++){Object.assign(me,{x:his.x-Math.sin(his.dir)*20,z:his.z+Math.cos(his.dir)*20,dir:his.dir,speed:his.speed});on(r,me)}
 const theirs=r.duel.theirs;assert.ok(theirs>=5&&r.duel.points===0&&!r.duel.leads);
 for(let i=0;i<100;i++){Object.assign(me,{x:his.x+Math.sin(his.dir)*12,z:his.z-Math.cos(his.dir)*12,dir:his.dir,speed:his.speed+1});on(r,me)}
 assert.ok(r.duel.leads&&r.place===1&&r.field[0].me);
 for(let i=0;i<100;i++){Object.assign(me,{x:his.x+Math.sin(his.dir)*60,z:his.z-Math.cos(his.dir)*60,dir:his.dir,speed:20});on(r,me)}
 assert.ok(r.duel.points>=5&&r.duel.theirs<=theirs+2,'only the leader collects: '+r.duel.points);
 Object.assign(me,{x:his.x+Math.sin(his.dir)*230,z:his.z-Math.cos(his.dir)*230});on(r,me);
 assert.ok(r.state==='done'&&r.result.won&&r.result.far&&r.result.time>0);
});
test('Enough points win as well, and the clock ends what nobody has won',()=>{
 for(const [gap,name] of [[100,'points'],[20,'time']]){
  const [r,me,his]=begin();while(r.state==='run'&&r.time<DUEL.time+5){Object.assign(me,{x:his.x-Math.sin(his.dir)*gap,z:his.z+Math.cos(his.dir)*gap,dir:his.dir,speed:his.speed,slip:0});on(r,me)}
  assert.equal(r.state,'done',name);assert.ok(!r.result.won&&!r.result.far);
  if(name==='points')assert.equal(r.result.order[0].points,DUEL.goal);else assert.ok(r.time>=DUEL.time&&r.result.order[0].points<DUEL.goal);
 }
});
test('In summer and on snow he leads through the town on his own and does not stop',()=>{
 for(const snow of [false,true])for(const seed of [3,8,21]){
  const [r,me,his]=begin(seed,snow);let still=0,way=0;while(r.state==='run'&&r.time<90){Object.assign(me,{x:his.x-Math.sin(his.dir)*30,z:his.z+Math.cos(his.dir)*30,dir:his.dir,speed:his.speed});on(r,me);way+=his.speed*.01;if(r.time>3&&Math.abs(his.speed)<1)still+=.01}
  assert.ok(still<8&&way>700,`${snow?'winter':'summer'} ${seed}: ${way.toFixed(0)} m, ${still.toFixed(0)} s still`);
 }
});
test('Behind a slow player he follows him wherever he goes and at last overtakes him',()=>{
 for(const seed of [2,9]){
  const [r,me,his]=begin(seed),w=G.roam(r.grid.x,r.grid.z,r.grid.dir,dice(seed*991)).grow(3000).points;let at=20,most=0,led=0,passed=false;
  while(r.state==='run'&&r.time<100&&!passed){at+=9*.01/2;const i=Math.floor(at),[x,z]=w[i],[u,v]=w[i+1];Object.assign(me,{x:x+(u-x)*(at-i),z:z+(v-z)*(at-i),dir:Math.atan2(u-x,z-v),speed:9});on(r,me);if(r.duel.leads){led+=.01;if(led>12)most=Math.max(most,r.duel.gap)}else if(led>1)passed=true}
  assert.ok(passed&&led>3&&most<120&&!r.result,seed+': '+most.toFixed(0)+' m, '+r.time.toFixed(0)+' s '+JSON.stringify(r.result));
 }
});
test('Put back on the road he stands on a street, clear of the other car',()=>{
 const [r,me,his]=begin();for(let i=0;i<600;i++)on(r,me);
 const [x,z,dir]=r.back({...me,x:me.x+40});assert.ok(!G.blocked(x,z,.9)&&G.closest(x,z,true).d<1&&Number.isFinite(dir)&&Math.hypot(x-his.x,z-his.z)>6);
});
test('In the career it is an ordinary race against one stranger',()=>{
 const [e]=G.events.filter(e=>e.type==='lideris');assert.ok(e.after===0&&!G.byPoints(e)&&G.rivals(e.id).length===1&&G.arenas[e.id]);
});
