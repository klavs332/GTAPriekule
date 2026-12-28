// Spēlētāja statistika: skaitīšana, saglabāšana karjerā, bojāti dati un tas, ko rāda panelis. Bez pārlūka.
import test from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
const out=await build({stdin:{resolveDir:'src',contents:"export * from './statistics.js';export {sheet,span,rows} from './statistics-panel.js';export {career} from './career.js'"},
 bundle:true,write:false,format:'esm',platform:'node',loader:{'.bin':'binary','.hdr':'binary','.jpg':'dataurl'}});
const {statistics,share,people,sheet,span,rows,career}=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].contents).toString('base64'));
const facts={bosses:[2,13],caps:[3,24],carName:k=>({golf3:'VW Golf 3',bora:'VW Bora'})[k]||''};

test('Races: wins, their share, rows of wins, and leaving against the computer and against people',()=>{
 const t=statistics(null,'2026-12-27'),s=t.state;assert.equal(share(s.solo),null);
 for(const won of [true,true,false,true])t.raced('Drags',won);t.raced('Sprints',false);t.left();
 assert.deepEqual(s.solo,{races:5,wins:3,quit:1,row:0,best:2});assert.equal(share(s.solo),60);
 assert.deepEqual(s.kinds,{Drags:[4,3],Sprints:[1,0]});
 t.met({won:true});t.met({quit:true});t.met({duel:true,won:true,money:300});t.met({duel:true,even:true});t.met({duel:true,money:-100});
 assert.deepEqual(people(s),{races:5,wins:2,quit:1,best:1});assert.equal(share(people(s)),40);assert.equal(s.stakes,200);
});
test('Driving: time, metres, top speed, and one crash a second at most',()=>{
 const t=statistics(),s=t.state;
 for(let i=0;i<1000;i++){t.drive(.01,'golf3',i<500?20:-10,.001,i<100);t.hit(i<150?9:3)}
 assert.ok(Math.abs(s.time-10)<1e-6&&Math.abs(s.friends-1)<1e-6&&Math.abs(s.metres-150)<1e-6&&Math.abs(s.fuel-1)<1e-6);
 t.free=true;t.drive(0,'golf3',90);t.free=false;assert.equal(s.top,72);assert.equal(s.topCar,'golf3');assert.equal(s.crashes,2);assert.ok(Math.abs(s.cars.golf3[1]-150)<1e-6);
});
test('A career keeps it, an old one begins to count without losing anything, and broken data does no harm',()=>{
 let kept;const c=career({save:text=>kept=text});
 c.step(1,'golf3',null,30);c.stats.raced('Sprints',true);const pay=c.finish('diena1',true,100).money;c.fine(2);
 const again=career({saved:kept});assert.deepEqual(again.state.stats,c.state.stats);
 assert.ok(pay>0&&again.state.stats.earned===pay&&again.state.stats.caught===1&&again.state.stats.fines>0);
 const old=JSON.parse(kept);delete old.stats;const grown=career({saved:JSON.stringify(old)}).state;
 assert.equal(grown.money,c.state.money);assert.deepEqual(grown.wins,c.state.wins);assert.equal(grown.stats.solo.races,0);
 for(const bad of [5,'x',[],{solo:null,cars:[1],kinds:{'<b>':[1,1],Drags:'x'},time:-4,metres:'9',top:1e9,stakes:null,since:'<i>'},{solo:{races:2,wins:9}}]){
  const {state:s}=statistics(bad,'2026-01-02');assert.ok(s.solo.wins<=s.solo.races&&s.time===0&&s.metres===0&&s.top<=1000&&s.since==='2026-01-02'&&!Object.keys(s.kinds).length&&!Object.keys(s.cars).length);
 }
});
test('The panel: no division by nothing in the beginning, then plain words and numbers',()=>{
 const t=statistics(null,'2026-12-27'),empty=JSON.stringify(sheet(t.state,facts));assert.doesNotMatch(empty,/NaN|undefined|null|Infinity/);
 assert.equal(span(59),'0 min');assert.equal(span(3900),'1 h 05 min');
 t.drive(3600,'golf3',20);t.raced('Drags',true);t.met({duel:true,money:-50});const v=sheet(t.state,facts);
 assert.equal(v.since,'Skaitīts kopš 27.12.2026.');assert.deepEqual(v.tiles.map(x=>x[1]),['1 h 00 min','72,0 km','2','50 %']);
 assert.deepEqual(v.versus[1],['Sacīkstes','1','1']);assert.match(JSON.stringify(v.parts),/72 km\/h · VW Golf 3.*2 no 13/);assert.match(JSON.stringify(v.parts),/−50 €/);
});
test('The list for DEV and CM takes whatever other players have sent',()=>{
 const at=Date.UTC(2026,11,28,12),list=rows([{name:'Anna',at,games:[{slot:1,beaten:2,caps:0,stats:{time:3600,metres:5e4,solo:{races:4,wins:1}}},{slot:2,beaten:0,caps:0,stats:{time:'<b>',cars:5}}]},{name:'Jānis',at,games:[{slot:1,beaten:0,caps:0,stats:{}}]}]);
 assert.deepEqual(list.map(p=>p.title),['Anna · 1. spēle','Anna · 2. spēle','Jānis']);assert.equal(list[0].line.replace('\u00a0',' '),'1 h 00 min · 50,0 km · sacīkstes 4 · uzvaras 25 %');assert.match(list[1].line,/^0 min · 0,0 km/);
});
