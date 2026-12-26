// Kopīgās sacīkstes: starta vietas, kopīgais pulkstenis un vietas trasē. Bez pārlūka.
import test from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
const out=await build({stdin:{resolveDir:'src',contents:"export {courses,straights,straightNear,verdict,SURE,gridOf,groupRace,meeting,meetSpot} from './together.js';export {sharedTree,SLOW} from './drag.js';export {career} from './career.js';export {stake} from './street-racers.js'"},bundle:true,write:false,format:'esm',loader:{'.bin':'binary','.hdr':'binary','.jpg':'dataurl'}});
const G=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].contents).toString('base64'));
test('Every course has a free place for all eight',()=>{
 for(const r of G.courses){
  const grid=G.gridOf(r);assert.equal(grid.length,8,r.id);
  grid.forEach((a,i)=>{for(const b of grid.slice(0,i))assert.ok(Math.hypot(a.x-b.x,a.z-b.z)>2.2,r.id)});
 }
});
/** Drives along the middle of the course at `v` m/s. */
function drive(route,v,drivers,pause=0){
 let t=0;const told=[],s=G.groupRace({route,slot:3,drivers,startAt:5000,tell:o=>told.push(o),now:()=>t}),car={x:s.grid.x,z:s.grid.z,dir:s.grid.dir,speed:v,slip:0};
 let way=0,held=0;
 while(s.state!=='done'&&t<9e5){
  t+=10;if(pause&&t>20000&&held<pause){held+=10;continue}
  if(s.state==='run'){way+=v*.01;const i=Math.min(route.track.length-2,route.first+Math.floor(way/2)),f=(way/2)%1,[a,b]=[route.track[i],route.track[i+1]];Object.assign(car,{x:a[0]+(b[0]-a[0])*f,z:a[1]+(b[1]-a[1])*f,dir:route.heading(i)})}
  s.step(.01,car,0,false);
 }
 return {s,told,t};
}
test('Nobody starts before the common moment, and a pause does not stop the clock',()=>{
 const r=G.courses[0],plain=drive(r,25,[]),held=drive(r,25,[],7000);
 assert.ok(plain.s.result.time>r.length/25-2&&plain.s.result.time<r.length/25+3,plain.s.result.time+' s');
 assert.ok(Math.abs(plain.s.result.time-(plain.t-5000)/1000)<.03);
 assert.ok(Math.abs(held.s.result.time-plain.s.result.time-7)<.05);
 assert.equal(plain.told.filter(o=>'time' in o).length,1);assert.ok(plain.told.length>50);
});
test('The places: home by the clock, then the metres, given up last',()=>{
 const r=G.courses[0],{s}=drive(r,25,[{id:1,name:'A',metres:1300,time:40},{id:2,name:'B',metres:900,time:undefined},{id:3,name:'C',metres:1200,time:null}]);
 assert.deepEqual(s.field.map(d=>d.name),['A','Tu','B','C']);assert.equal(s.place,2);assert.deepEqual([...s.group],[1,2,3]);
});
test('A drag of two: every straight has two lanes side by side, and the nearest one is taken',()=>{
 assert.ok(G.straights.length>=18);
 for(const r of G.straights){
  const [a,b]=G.gridOf(r);assert.ok(Math.abs(Math.hypot(a.x-b.x,a.z-b.z)-3.5)<.4,r.id+' beside each other');assert.equal(r.length,402,r.id);
  assert.equal(G.straightNear(r.start.x+5,r.start.z),r);
 }
});
test('The lights of a drag are the same for both, whatever each of them does with the handbrake',()=>{
 const go=hand=>{let t=-5,ends=null;const s=G.sharedTree(()=>-t),seen=new Set();for(;t<3&&!s.launched;t+=.01){const green=s.step(.01,hand(t));seen.add(s.light);if(green)ends=t}return {s,ends,seen}};
 const good=go(t=>t<.2),jump=go(t=>t<-.3),none=go(()=>false),again=go(t=>t<-3||t>-2&&t<.25);
 for(const r of [good,jump,none,again])assert.ok(Math.abs(r.ends)<.02,'green at the common moment');
 assert.deepEqual([...good.seen],['red','amber','green']);assert.ok(Math.abs(good.s.reaction-.2)<.02);assert.equal(good.s.early,0);
 assert.ok(jump.s.early===1&&Math.abs(jump.s.reaction-G.SLOW)<.02,'too early loses time');assert.ok(Math.abs(none.s.reaction-G.SLOW)<.02,'without the handbrake as well');
 assert.ok(again.s.early===1&&Math.abs(again.s.reaction-.25)<.02,'whoever holds again in time loses nothing');
});
test('A drag of two runs by the common clock and is driven with the lights',()=>{
 const r=G.straights[0];let t=0;const told=[],s=G.groupRace({route:r,slot:1,drivers:[{id:7,name:'A',metres:0,time:undefined}],startAt:5000,tell:o=>told.push(o),now:()=>t}),car={x:s.grid.x,z:s.grid.z,dir:s.grid.dir,speed:0,slip:0};
 assert.ok(s.drag&&s.lights);let way=0;
 while(s.state!=='done'&&t<6e4){
  t+=10;if(t>5300){way+=25*.01;const i=Math.min(r.track.length-2,r.first+Math.floor(way/2)),f=(way/2)%1,[a,b]=[r.track[i],r.track[i+1]];Object.assign(car,{speed:25,x:a[0]+(b[0]-a[0])*f,z:a[1]+(b[1]-a[1])*f,dir:r.heading(i)})}
  s.step(.01,car,0,t<5300);if(t<4990)assert.equal(s.state,'countdown');
 }
 assert.ok(Math.abs(s.lights.reaction-.3)<.03&&Math.abs(s.result.time-(t-5000)/1000)<.03&&s.result.time>16&&s.result.time<17,s.result.time+' s');
 assert.ok(told.at(-1).time===s.result.time&&!s.foul);
});
test('Who has won a drag is only said when it is certain, and the stronger his car, the more it pays',()=>{
 const v=G.verdict;
 assert.equal(v(12,undefined,13),'');assert.equal(v(12,undefined,12+G.SURE+.1),'won');assert.equal(v(12,12.5,13),'won');assert.equal(v(12,11.9,13),'lost');assert.equal(v(12,12,13),'even');assert.equal(v(12,null,13),'won');assert.equal(v(null,undefined,5),'lost');
 const c=G.career(),before=c.state.money;
 assert.equal(c.duel(432,true,false),960);assert.equal(c.duel(432,true,true),530);assert.equal(c.duel(432,false,false),35);assert.equal(c.state.money,before+960+530+35);assert.equal(c.state.races,0);
 assert.ok(G.stake(800)>G.stake(200));assert.equal(G.stake(99999),G.stake(1200),'nobody can claim more');
});
/** One player's half of the game as far as meeting() needs it. The time is `at.t`, in milliseconds. */
function table(others){
 const node=()=>({textContent:'',hidden:true,disabled:false,kids:[],onclick:null,innerHTML:'',classList:{toggle(){}},setAttribute(){},blur(){},append(...k){this.kids.push(...k)},replaceChildren(...k){this.kids=k},get children(){return this.kids},
  get all(){return this.textContent+this.kids.map(k=>k.all??k).join(' ')}});
 const nodes={},$=id=>nodes[id]??=node(),t={$,sent:[],said:[],paid:[],panel:'',free:true,race:null,car:{x:0,z:0,speed:0}};
 globalThis.document={createElement:node};
 t.m=G.meeting({$,notify:s=>t.said.push(s),panel:p=>{t.panel=p},paused:()=>t.panel,map:{sketch(){}},metres:n=>n+' m',clock:String,sound:{win(){},detector(){}},free:()=>t.free,busy:()=>false,car:t.car,carName:k=>k.toUpperCase(),
  net:{id:1,race:o=>t.sent.push(o),when:n=>n,player:id=>others.find(o=>o.id===id),mates:others,others:()=>others},
  start:o=>{t.race=o;t.panel='';return ()=>{}},pay:(ps,won,before)=>{const n=won?G.stake(ps,before):35;t.paid.push(n);return n}});
 return t;
}
test('From the offer beside another car to the money and another go',()=>{
 const real=performance.now,at={t:1000};performance.now=()=>at.t;
 try{
  const he={id:2,name:'Jānis',kind:'m4',ps:432,x:9,z:0,speed:0,doing:0},t=table([he]),{$,m}=t,route=G.straights[0].id;
  he.x=40;m.paint();assert.ok($('meetCall').hidden,'too far away');
  he.x=9;he.doing=2;m.paint();assert.ok($('meetCall').hidden,'he races');he.doing=0;he.ps=0;m.paint();assert.ok($('meetCall').hidden,'an older page');he.ps=432;t.car.speed=9;m.paint();assert.ok($('meetCall').hidden,'driving past');
  t.car.speed=0;m.paint();assert.ok(!$('meetCall').hidden&&/Jānis · M4, 432 ZS/.test($('meetTitle').textContent)&&/960 €/.test($('meetText').textContent));
  assert.ok(m.enter());assert.deepEqual([t.sent[0].t,t.sent[0].to],['rc',2]);
  /** A whole drag, `his` seconds of the other one or null, `late`: when that is heard after the finish. */
  const drag=(no,mine,his,late)=>{
   m.hear({t:'rc',no,by:1,to:2,r:route,left:15000});assert.ok($('meetGo').disabled);
   m.hear({t:'rs',no,r:route,left:5000,n:at.t+5000,in:[[2,'Jānis','m4'],[1,'Es','golf']]});assert.ok(t.race.quiet&&t.race.race.drag);
   const start=at.t+5000,r=t.race;r.race.state='done';r.race.result={time:mine};at.t=start+mine*1000;r.over();
   const early=[$('resultsTitle').textContent,t.paid.length];at.t+=late*1000;
   if(his!==undefined)m.hear({t:'rr',no,end:true,in:[[2,'Jānis',his],[1,'Es',mine]]});else m.paint();
   return early;
  };
  assert.deepEqual(drag(5,13,undefined,3),['Tu esi finišā',0],'not certain yet');assert.equal($('resultsTitle').textContent,'Uzvara!');assert.deepEqual(t.paid,[960]);assert.match($('resultsFacts').all,/960 €/);
  m.paint();m.hear({t:'rr',no:5,end:true,in:[[2,'Jānis',15],[1,'Es',13]]});assert.deepEqual(t.paid,[960],'paid once');assert.match($('resultsOrder').all,/Tu 13,00 s.*Jānis 15,00 s/);
  // Another go from the results, and the second win brings less.
  assert.equal($('resultsAgain').textContent,'Revanšs');m.open();assert.equal(t.sent.at(-1).t,'rc');assert.equal(t.panel,'results');
  drag(6,13,13.5,.2);assert.deepEqual(t.paid,[960,530]);
  drag(7,13,12.5,.2);assert.equal($('resultsTitle').textContent,'Zaudēji');assert.equal(t.paid.at(-1),35);
  // He asks for it himself: the button of the results says yes. Then a no, and silence.
  m.hear({t:'rc',no:8,by:2,to:1,r:route,left:15000});assert.match($('resultsAgain').textContent,/Pieņemt revanšu/);m.open();assert.deepEqual(t.sent.at(-1),{t:'ra',no:8});
  m.hear({t:'rx',no:8,why:'laiks'});t.panel='';
  m.hear({t:'rc',no:9,by:2,to:1,r:route,left:15000});assert.ok(!$('meetNo').hidden&&/izaicina tevi/.test($('meetTitle').textContent));$('meetNo').onclick();assert.deepEqual(t.sent.at(-1),{t:'rq',no:9});assert.ok($('meetNo').hidden,'only the offer is left');
  m.hear({t:'rx',no:9,why:'ne'});m.hear({t:'rc',no:10,by:1,to:2,r:route,left:15000});m.hear({t:'rx',no:10,why:'ne'});assert.match(t.said.at(-1),/Jānis šoreiz atteicās/);
  m.hear({t:'rx',no:0,why:'aiznemts'});assert.match(t.said.at(-1),/aizņemts/);
  // The list in the card.
  m.open();assert.equal(t.panel,'meet');assert.match($('duelRows').all,/Jānis · 530 €/);$('duelRows').kids[0].onclick();assert.deepEqual([t.sent.at(-1).t,t.sent.at(-1).to,t.panel],['rc',2,'']);
 }finally{performance.now=real}
});
