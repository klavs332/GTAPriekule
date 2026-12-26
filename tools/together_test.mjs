// Kopīgās sacīkstes: starta vietas, kopīgais pulkstenis un vietas trasē. Bez pārlūka.
import test from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
const out=await build({stdin:{resolveDir:'src',contents:"export {courses,straights,straightNear,nudge,gridOf,groupRace,meeting,meetSpot} from './together.js';export {sharedTree,SLOW} from './drag.js';export {career} from './career.js'"},bundle:true,write:false,format:'esm',loader:{'.bin':'binary','.hdr':'binary','.jpg':'dataurl'}});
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
test('The purse gives a stake and takes one, and the buttons beside it go in round sums',()=>{
 const c=G.career(),before=c.state.money;
 assert.equal(c.bet(100),100);assert.equal(c.bet(-60),-60);assert.equal(c.state.money,before+40);assert.equal(c.bet(-1e6),-before-40,'never below nothing');assert.equal(c.state.money,0);assert.equal(c.state.races,0);
 assert.deepEqual([G.nudge(100,1),G.nudge(100,-1),G.nudge(0,-1),G.nudge(130,1),G.nudge(130,-1),G.nudge(500,1),G.nudge(500,-1),G.nudge(2000,1),G.nudge(2000,-1)],[150,50,0,150,100,600,450,2500,1900]);
});
/** One player's half of the game as far as meeting() needs it, with 1000 euros. */
function table(others){
 const node=()=>({textContent:'',text:'',get value(){return this.text},set value(v){this.text=String(v)},hidden:true,disabled:false,kids:[],onclick:null,innerHTML:'',classList:{toggle(){}},setAttribute(){},blur(){},append(...k){this.kids.push(...k)},replaceChildren(...k){this.kids=k},get children(){return this.kids},
  get all(){return this.textContent+this.kids.map(k=>k.all??k).join(' ')}});
 const nodes={},$=id=>nodes[id]??=node(),t={$,sent:[],said:[],euros:1000,panel:'',race:null,car:{x:0,z:0,speed:0}};
 globalThis.document={createElement:node};
 t.m=G.meeting({$,notify:s=>t.said.push(s),panel:p=>{t.panel=p},paused:()=>t.panel,map:{sketch(){}},metres:n=>n+' m',clock:String,sound:{win(){},detector(){}},free:()=>true,busy:()=>false,car:t.car,carName:k=>k.toUpperCase(),
  net:{id:1,race:o=>t.sent.push(o),when:n=>n,player:id=>others.find(o=>o.id===id),mates:others,others:()=>others},
  start:o=>{t.race=o;t.panel='';return ()=>{}},money:()=>t.euros,bet:n=>{const d=Math.max(-t.euros,n);t.euros+=d;return d}});
 t.type=v=>{$('betEuro').value=v;$('betEuro').oninput()};
 return t;
}
test('From the challenge beside another car over the stake to the money and another go',()=>{
 const real=performance.now,at={t:1000};performance.now=()=>at.t;
 try{
  const he={id:2,name:'Jānis',kind:'m4',ps:432,x:40,z:0,speed:0,doing:0},t=table([he]),{$,m}=t,r=G.straights[0].id,last=()=>t.sent.at(-1);
  const rc=(no,by,e,turn)=>m.hear({t:'rc',no,by,to:3-by,r,e,turn,left:30000});
  m.paint();assert.ok($('meetCall').hidden,'too far away');
  he.x=9;he.doing=2;m.paint();assert.ok($('meetCall').hidden,'he races');he.doing=0;t.car.speed=9;m.paint();assert.ok($('meetCall').hidden,'driving past');
  t.car.speed=0;m.paint();assert.equal($('meetTitle').textContent,'Jānis · M4','not how strong it is');assert.ok(m.enter());assert.equal(t.panel,'bet');assert.equal(t.sent.length,0,'the stake comes first');
  // His own stake: only figures, and no more than he has.
  t.type('25a0');assert.equal($('betGo').textContent,'Izaicināt · 250 €');t.type('99999');assert.equal($('betEuro').value,'1000');t.type('');assert.match($('betGo').textContent,/bez naudas/);
  t.type('300');$('betMore').onclick();$('betGo').onclick();assert.deepEqual(last(),{t:'rc',to:2,r:G.straightNear(0,0).id,e:350});assert.equal(t.panel,'');
  rc(5,1,350,2);assert.ok($('meetGo').disabled&&$('meetNo').textContent==='Atsaukt');assert.equal(m.enter(),false);
  // The other one wants more than he has: he can only name less, then they agree.
  rc(5,1,4000,1);assert.match($('meetTitle').textContent,/^Jānis piedāvā 4\s?000 €/);m.enter();assert.equal($('betGo').textContent.replace(/\s/g,' ').replace('1 000','1000'),'Piedāvāt 1000 €');assert.match($('betSum').textContent,/nepietiek/);
  t.type('500');$('betGo').onclick();assert.deepEqual(last(),{t:'ro',no:5,e:500});rc(5,1,500,2);
  /** The race itself: `mine` seconds or null, and how the server ends it. */
  const go=(no,e)=>{m.hear({t:'rs',no,r,e,left:5000,n:at.t+5000,in:[[2,'Jānis','m4'],[1,'Es','golf']]});assert.ok(t.race.race.drag)};
  const home=s=>{at.t+=5000+s*1000;t.race.race.state='done';t.race.race.result={time:s};t.race.over()},end=(no,w,his,mine)=>m.hear({t:'rr',no,end:true,w,in:[[2,'Jānis',his],[1,'Es',mine]]});
  go(5,500);assert.equal(t.euros,500,'the stake is on the table');home(13);assert.equal($('resultsTitle').textContent,'Tu esi finišā');assert.equal(t.euros,500);
  end(5,1,null,13);assert.equal(t.euros,1500);assert.equal($('resultsTitle').textContent,'Uzvara!');assert.match($('resultsFacts').all,/\+500 €/);assert.match($('resultsOrder').all,/Tu 13,00 s.*Jānis līdz finišam \d+ m/);end(5,1,null,13);assert.equal(t.euros,1500,'once');
  // Another go: he asks, and a yes takes a look at the card first. This time he is home first, which ends it at once.
  rc(6,2,200,1);assert.match($('resultsAgain').textContent,/^Revanšs par 200 €/);m.open();assert.equal(t.panel,'bet');assert.equal($('betGo').textContent,'Braukt par 200 €');$('betGo').onclick();assert.deepEqual(last(),{t:'ra',no:6,e:200});
  go(6,200);at.t+=9000;end(6,2,12.5,null);assert.equal(t.panel,'results');assert.equal($('resultsTitle').textContent,'Zaudēji');assert.equal(t.euros,1300);assert.match($('resultsFacts').all,/−200 €/);assert.match($('resultsOrder').all,/Jānis 12,50 s.*Tu līdz finišam 4\d\d m/);
  // He gives up himself, before the green light and after it.
  t.panel='';rc(7,1,100,2);go(7,100);t.race.left();assert.deepEqual(last(),{t:'rq',no:7});end(7,0,null,null);assert.equal(t.euros,1300);assert.match(t.said.at(-1),/atmaksāta/);
  rc(8,1,100,2);go(8,100);t.race.left();end(8,2,null,null);assert.equal(t.euros,1200);assert.match(t.said.at(-1),/zaudēta/);
  // A lost connection gives the stake back, leaving on purpose does not.
  rc(9,1,100,2);go(9,100);at.t+=9000;m.lost();assert.equal(t.euros,1200);
  rc(10,1,100,2);go(10,100);at.t+=9000;m.lost(true);assert.equal(t.euros,1100);
  // A no, and what is on the open card never changes under the finger.
  rc(11,2,50,1);assert.match($('meetTitle').textContent,/izaicina uz dragu par 50 €/);$('meetNo').onclick();assert.deepEqual(last(),{t:'rq',no:11});
  m.enter();assert.equal(t.panel,'bet');const sent=t.sent.length;rc(12,2,1000,1);assert.equal(t.panel,'');assert.equal(t.sent.length,sent);
  m.enter();m.hear({t:'rx',no:12,why:'laiks'});assert.equal(t.panel,'');assert.match(t.said.at(-1),/Laiks atbildēt/);
  m.hear({t:'rx',no:0,why:'aiznemts'});assert.match(t.said.at(-1),/aizņemts/);
  // The list in the card, without horsepower.
  m.open();assert.equal(t.panel,'meet');assert.equal($('duelRows').all,'Jānis M4');$('duelRows').kids[0].onclick();assert.equal(t.panel,'bet');
 }finally{performance.now=real}
});
