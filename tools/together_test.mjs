// Kopīgās sacīkstes: starta vietas, kopīgais pulkstenis un vietas trasē. Bez pārlūka.
import test from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
const out=await build({stdin:{resolveDir:'src',contents:"export {specs} from './specs.js';export {gripOn} from './dynamics.js';export {CLAY,lanes,vecpilsTrees} from './vecpils.js';export {berm} from './cushion.js';export {beside,closeTo} from './ligo.js';export {surface,wheelGround,blocked,closest} from './town.js';export {race,circuits} from './rivals.js';export {courses,courseGroups,straights,straightNear,nudge,gridOf,groupRace,meeting,meetSpot} from './together.js';export {crew,pickBots} from './group-bots.js';export {sharedTree,SLOW} from './drag.js';export {career} from './career.js'"},bundle:true,write:false,format:'esm',loader:{'.bin':'binary','.hdr':'binary','.jpg':'dataurl'}});
const G=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].contents).toString('base64'));
test('Every course has a free place for all eight',()=>{
 for(const r of G.courses){
  const grid=G.gridOf(r);assert.equal(grid.length,8,r.id);
  grid.forEach((a,i)=>{for(const b of grid.slice(0,i))assert.ok(Math.hypot(a.x-b.x,a.z-b.z)>2.2,r.id)});
 }
});
test('Every course of the career can be driven together, a new one as well, and the same road is there once',()=>{
 const line=r=>JSON.stringify([r.laps||0,r.p]),lines=G.courses.map(line);
 for(const r of G.circuits)assert.ok(lines.includes(line(r)),r.id);
 assert.equal(new Set(lines).size,lines.length);assert.equal(new Set(G.courses.map(r=>r.name)).size,lines.length,'names');
 for(const r of G.courses)assert.match(r.id,/^[a-z0-9]{1,16}$/,'the server takes no other id');
 const t=table([]);t.m.open();assert.equal(t.$('meetCourses').kids.length,G.courses.length+G.courseGroups.length);
});
test('The radars and the knock-out of the career do not end or decide a race of the players',()=>{
 for(const id of ['radars1','izkrit1','parka']){
  const r=G.courses.find(r=>r.id===id),{s}=drive(r,25,[{id:2,name:'A',metres:0,time:undefined}]);
  assert.ok(!s.table&&!s.knock&&s.result.time>r.length/25-3&&s.result.time<r.length/25+3,id+' '+s.result.time);
 }
});
test('The laps add up to the time of the finish, and the best one goes to the others',()=>{
 for(const r of G.courses.filter(r=>r.laps)){
  const {s,told}=drive(r,20,[{id:2,name:'A',metres:0,time:undefined}]),{time,penalty}=s.result;
  assert.equal(s.laps.length,r.laps,r.id);assert.ok(Math.abs(s.laps.reduce((a,b)=>a+b,0)+penalty-time)<.02,r.id);
  assert.equal(told.at(-1).lap,Math.round(Math.min(...s.laps)*100)/100);assert.equal(told[0].lap,undefined);
 }
 const t=table([]),{m,$}=t,rr=(end,...list)=>m.hear({t:'rr',no:5,end,in:list});
 m.hear({t:'rs',r:'ligo5',no:5,left:5000,n:performance.now()+5000,in:[[1,'Es','golf'],[2,'Jānis','golf'],[3,'Bo','golf']]});
 t.race.race.state='done';t.race.race.result={time:300};rr(false,[1,'Es',300,58.2],[2,'Jānis','on',57.5],[3,'Bo',null]);t.race.over();
 assert.match($('resultsOrder').all,/Labākais aplis Kopā.*Jānis 57.5 vēl trasē.*Bo – nefinišēja/);
 m.lost();
});
test('An invitation to a course that this page does not have yet says so once',()=>{
 const t=table([]),m={t:'rn',r:'jauna9',no:4,by:2,name:'Anna',in:[2],left:20000};
 t.m.hear(m);t.m.hear(m);assert.equal(t.said.length,1);assert.match(t.said[0],/Pārlādē/);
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
test('Earth banks on both sides leave the full track and the starting lane clear',()=>{
 assert.deepEqual(G.lanes.map(t=>t.w),[13,15,13]);
 const trees=G.vecpilsTrees();
 assert.ok(trees.length>0);
 for(const {p,w} of G.lanes){
  for(const tree of trees)assert.ok(!G.closeTo(tree,p,w/2+17));
  for(let i=0;i<p.length;i++){
   for(const side of [-.5,0,.5])assert.equal(G.berm(...G.beside(p,i,side*w)),0);
  }
 }
 const {p,w}=G.lanes[0];
 for(const side of [-1,1]){
  const bank=p.filter((_,i)=>G.berm(...G.beside(p,i,side*(w/2+1.3)))>.4);
  assert.ok(bank.length>p.length*.8);
 }
});
test('Vecpils banks continue along both verges through the start merge',()=>{
 const [circuit,launch,joker]=G.lanes,leaves=circuit.p.indexOf(joker.p[0]),returns=circuit.p.indexOf(joker.p.at(-1));
 // The other lane can widen the verge. Look for its slope up to 3 m
 // beyond the nominal edge, not on the road itself.
 // Along the island between the two loops there is none where they part and meet.
 for(const [{p,w},side,from=1,to=p.length] of [[launch,-1],[circuit,1,1,leaves],[circuit,1,returns+1],[joker,1],[joker,-1,22,joker.p.length-22],[circuit,1,leaves+22,returns-22]]){
  for(let i=from;i<to;i++){
   const bank=[1,1.5,2,2.5,3].some(d=>G.berm(...G.beside(p,i,side*(w/2+d)))>.35);
   assert.ok(bank,'missing bank on side '+side+' at '+i);
  }
 }
});
test('Vecpils is a clockwise clay circuit with a separate start for both the career and a group, with no free-drive destination',()=>{
 const r=G.courses.find(r=>r.id==='vecpils'),solo=G.race({id:r.id,seed:1,against:'golf3'});
 assert.ok(r.away&&r.solid&&r.loose&&r.joker&&G.career().open(r.id));
 assert.equal(solo.route,r);assert.equal(solo.cars.length,3);
 assert.deepEqual([r.laps,r.gates.length],[3,30]);
 const finish=r.gates.filter((g,i)=>i%10===9);
 assert.notDeepEqual(r.p[0],r.p.at(-1));
 assert.equal(r.track[r.first][2]*2,15);
 assert.deepEqual(finish.map(g=>2*(g.i-r.first)),[1022,2002,2862]);
 for(const g of finish)assert.deepEqual([g.x,g.z],r.p.at(-1));
 assert.deepEqual([1841,1840,861,860,0].map(r.lapAt),[1,2,2,3,3]);
 const lap=r.track.slice(finish[0].i,finish[1].i+1);
 assert.ok(lap.slice(1).reduce((area,[x,z],i)=>area+lap[i][0]*z-lap[i][1]*x,0)>0,'clockwise with z south');
 for(const [x,z] of [...r.track,...r.joker.none.track]){
  assert.equal(G.surface({x,z}).type,G.CLAY);assert.ok(!G.blocked(x,z,1.6));
 }
 for(const spot of G.gridOf(r))assert.deepEqual(G.wheelGround(spot),Array(4).fill(G.CLAY));
 const grip=(type,snow=false)=>G.gripOn({grip:1},type,snow);
 assert.ok(grip(1)<grip(G.CLAY)&&grip(G.CLAY)<grip(0));
 assert.equal(grip(G.CLAY,true),grip(1,true));
 assert.ok(G.closest(r.start.x,r.start.z,true).d>500,'teleport searches only the roads of the town');
 const {s,told}=drive(r,25,[{id:2,name:'Jānis',metres:0,time:undefined}]);
 assert.ok(s.result.time>r.length/25-1&&s.result.time<r.length/25+1);
 assert.equal(told.filter(o=>'time' in o).length,1);
 const t=table([]);t.m.open(r.id);assert.match(t.$('meetSay').textContent,/Džokers, citādi laikam pieskaita 10 s/);
 t.$('meetInvite').onclick();assert.deepEqual(t.sent.at(-1),{t:'rn',r:r.id,drive:'FWD',kind:'golf3'});
});
test('At Līgo everybody takes the Joker once, in whichever of the five laps he likes, and cannot finish without it',()=>{
 const base=G.courses.find(r=>r.id==='ligo5'),all=base.joker.routes;
 assert.ok(base.solid&&base.laps===5&&all.length===5&&all.every(r=>r.length===base.length&&r.gates.length===base.gates.length));
 for(const r of all){assert.equal(r.gates.at(-1).x,base.gates.at(-1).x);for(const g of r.gates)assert.ok(g.i>r.first&&g.i<=r.last)}
 /** Along these points of the ground; `loops`: the laps by the outer loop. */
 const go=(loops,most=9e5)=>{
  let t=0;const s=G.groupRace({route:base,slot:0,drivers:[],startAt:0,tell(){},now:()=>t}),ends=[base.first],car={x:s.grid.x,z:s.grid.z,dir:0,speed:25,slip:0},line=[];
  for(let k=1;k<=5;k++){const r=all[loops.includes(k)?k-1:k===5?0:4],per=r.gates.length/5,from=k>1?r.gates[per*(k-1)-1].i:r.first;line.push(...r.track.slice(from,r.gates[per*k-1].i))}
  line.push(...all[0].track.slice(all[0].last,all[0].last+15));
  let wrong=0,missed=0,seen=new Set(),low=Infinity;
  for(let way=0;s.state!=='done'&&way/2<line.length-1&&t<most;way+=.25){
   t+=10;const i=Math.floor(way/2),f=way/2%1,[p,q]=[line[i],line[i+1]];Object.assign(car,{x:p[0]+(q[0]-p[0])*f,z:p[1]+(q[1]-p[1])*f,dir:Math.atan2(q[0]-p[0],p[1]-q[1])});
   s.step(.01,car,0,false);if(s.wrong)wrong++;if(s.missed)missed++;seen.add(s.route.lapAt(s.left));assert.ok(s.route.length-s.left>=0&&s.left<low+60);low=Math.min(low,s.left);
  }
  return {s,wrong,missed,laps:seen.size,car};
 };
 for(let k=1;k<=5;k++){const {s,wrong,missed,laps}=go([k]);assert.equal(s.state,'done','Joker in lap '+k);assert.equal(s.route.joker.lap,k);assert.ok(s.joker.done&&s.result.time>177&&s.result.time<181,s.result.time+' s');assert.deepEqual([wrong,missed,laps],[0,0,5],'lap '+k)}
 const two=go([2,4]);assert.ok(two.s.state==='done'&&!two.wrong&&!two.missed,'a second time it only takes longer');assert.ok(two.s.result.time>181);
 const none=go([]);assert.ok(none.s.state==='run'&&!none.s.result&&none.missed>0&&none.s.joker.now,'nobody is home without the Joker');
 const [x,z]=none.s.back(none.car);assert.ok(all[4].joker.on(x,z)||Math.hypot(x-2174,z+1224)<60,'back to the fork: '+x+' '+z);
});
test('At Vecpils the Joker is the shorter loop: once in any lap, and ten seconds for whoever leaves it out or takes it again',()=>{
 const base=G.courses.find(r=>r.id==='vecpils'),{routes,none}=base.joker;
 assert.ok(routes.every(r=>r.length===base.length&&r.gates.length===none.gates.length)&&none.length>base.length+100);
 const go=loops=>{
  let t=0;const out=[],s=G.groupRace({route:base,slot:0,drivers:[],startAt:0,tell:o=>out.push(o),now:()=>t}),car={x:s.grid.x,z:s.grid.z,dir:0,speed:25,slip:0},line=[];
  for(let k=1;k<=3;k++){const r=loops.includes(k)?routes[k-1]:none;line.push(...r.track.slice(k>1?r.gates[10*k-11].i:r.first,r.gates[10*k-1].i))}
  line.push(...none.track.slice(none.last,none.last+12));let bad=0;
  for(let way=0;s.state!=='done'&&way/2<line.length-1;way+=.25){
   t+=10;const i=Math.floor(way/2),f=way/2%1,[p,q]=[line[i],line[i+1]];Object.assign(car,{x:p[0]+(q[0]-p[0])*f,z:p[1]+(q[1]-p[1])*f,dir:Math.atan2(q[0]-p[0],p[1]-q[1])});
   s.step(.01,car,0,false);if(s.wrong||s.missed)bad++;
  }
  assert.equal(s.state,'done',loops.join());assert.equal(bad,0,loops.join());assert.equal(s.joker.done,loops.length>0);
  const end=out.at(-1);assert.equal(end.penalty,s.result.penalty);assert.ok(Math.abs(end.time+end.penalty-s.result.time)<1e-9);return s.result;
 };
 for(const k of [1,2,3])assert.equal(go([k]).penalty,0);
 assert.equal(go([]).penalty,10);assert.equal(go([1,2]).penalty,10);assert.equal(go([1,2,3]).penalty,20);
 assert.ok(go([]).time>go([2]).time+14);
 const laps=new Set();for(let seed=1;seed<9;seed++)for(const c of G.race({id:'vecpils',seed,against:'golf'}).cars)laps.add(c.road.joker.lap);
 assert.deepEqual([...laps].sort(),[1,2,3],'the opponents take it in different laps');
});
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
 const nodes={},$=id=>nodes[id]??=node(),t={$,sent:[],said:[],euros:1000,panel:'',race:null,car:{kind:'golf3',x:0,z:0,speed:0},owned:[{kind:'golf3',spec:G.specs.golf3},{kind:'bmw',spec:G.specs.bmw},{kind:'s4',spec:G.specs.s4},{kind:'bora',spec:{...G.specs.bora,coupling:{}}}]};
 globalThis.document={createElement:node};
 t.m=G.meeting({$,notify:s=>t.said.push(s),panel:p=>{t.panel=p},paused:()=>t.panel,map:{sketch(){}},metres:n=>n+' m',clock:String,sound:{win(){},detector(){}},free:()=>true,busy:()=>false,car:t.car,carName:k=>k.toUpperCase(),
  net:{id:1,race:o=>t.sent.push(o),when:n=>n,player:id=>others.find(o=>o.id===id),mates:others,others:()=>others,predict:ids=>t.ahead=ids&&[...ids]},
  studs:()=>t.asked=(t.asked||0)+1,unasked:()=>t.asked=0,depart:c=>t.code=c,homeward:()=>t.back||'',goHome:()=>t.home=true,alone:()=>t.alone=true,
  garage:()=>t.owned,fuel:()=>({level:5,capacity:55,litres:50,cost:83}),fill:k=>{t.filled=k;return {litres:50,cost:83}},preload:k=>t.loaded=k,choose:k=>{t.car.kind=k;return true},
  finished:(r,s)=>t.done=[r.id,s],start:o=>{t.race=o;t.panel='';return ()=>{}},money:()=>t.euros,bet:n=>{const d=Math.max(-t.euros,n);t.euros+=d;return d}});
 t.type=v=>{$('betEuro').value=v;$('betEuro').oninput()};
 return t;
}
test('Only track races use the garage, including the fitted 4Motion. The server confirms the final car',async()=>{
 for(const r of ['vecpils','ligo5']){
  const t=table([]),{m,$}=t;
  m.open(r);$('meetDrives').kids[0].onclick();$('meetInvite').onclick();
  assert.deepEqual(t.sent.at(-1),{t:'rn',r,drive:'AWD',kind:'s4'});
  const call={t:'rn',r,no:8,by:1,name:'Anna',drive:'AWD',in:[1,2],left:15000,pick:true,cars:['s4','tt']};
  m.hear(call);
  assert.equal(t.panel,'racePick');assert.equal($('pickCars').kids.length,2);
  assert.match($('pickCars').all,/S4.*BORA/);assert.doesNotMatch($('pickCars').all,/BMW|GOLF/);
  await $('pickCars').kids[1].onclick();assert.deepEqual(t.sent.at(-1),{t:'rv',no:8,kind:'bora'});
  m.hear(t.sent.at(-1));assert.equal(t.loaded,'bora');assert.equal(t.car.kind,'golf3');
  $('pickFill').onclick();assert.equal(t.filled,'bora');assert.match($('pickHint').all,/83 €/);
  $('pickDone').onclick();assert.equal(t.panel,'');
  m.hear({t:'rs',r,no:8,drive:'AWD',left:5000,n:performance.now()+5000,in:[[1,'Anna','bora'],[2,'Jānis','tt']]});
  assert.equal(t.car.kind,'bora');assert.equal(t.race.route.id,r);
 }
 const t=table([]),{m,$}=t;t.owned=t.owned.slice(0,1);
 m.open('vecpils');$('meetDrives').kids[1].onclick();assert.ok($('meetInvite').disabled);
 $('meetCourses').kids[1].onclick();assert.ok($('meetClass').hidden);
 $('meetInvite').onclick();assert.deepEqual(t.sent.at(-1),{t:'rn',r:G.courses[0].id});
 m.hear({t:'rn',r:'ligo5',no:10,by:2,name:'A',drive:'AWD',in:[2],left:15000});
 assert.ok($('meetGo').disabled);m.enter();assert.equal(t.sent.length,1);
 m.hear({t:'rn',r:'ligo5',no:10,by:2,name:'A',drive:'AWD',in:[1,2],pick:true,cars:['s4','tt'],left:15000});
 m.lost();assert.equal(t.panel,'');
});
test('Drivers of the computer all come home, also from the middle of the way, and at Līgo each takes the Joker',()=>{
 for(const [id,metres] of [['velta',0],['velta',900],['vecpils',1200],['ligo5',0]]){
  const r=G.courses.find(r=>r.id===id),grid=G.gridOf(r),home=[],best=new Map();let t=0,poses=null;
  const list=G.pickBots(4,G.specs.golf,{alike:!!r.solid}).map(([name,kind,color],k)=>{const i=metres?r.first+(metres-k*12)/2:0,[x,z]=r.track[i];return {id:k+10,name,kind,color,metres:metres&&metres-k*12,speed:metres?8:0,place:metres?{x,z,dir:r.heading(i)}:grid[k+1]}});
  const c=G.crew({route:r,list,spec:G.specs.golf,startAt:0,now:()=>t,send:o=>{if(o.f)home.push(o.f);else if(o.l)best.set(...o.l);else poses=o.p}});
  while(home.length<4&&t<6e5){t+=10;c.step(null)}
  c.stop();assert.equal(home.length,4,id);for(const [,s] of home)assert.ok((r.length-metres)/s<45&&(r.length-metres)/s>8,id+' '+s);
  // The best lap is never slower than the average one. Of those taken over on the way only whole laps count.
  for(const [n,s] of home){const lap=best.get(n);if(!r.laps)assert.equal(lap,undefined);else if(!metres)assert.ok(lap>5&&lap<=s/r.laps+.01,id+' '+lap+' of '+s);else assert.ok(lap>5&&lap<s,id+' '+lap)}
  assert.equal(poses.length,4);if(r.joker)assert.ok(poses.every(p=>p[9]===1));
 }
});
test('Whoever invites may let the computer fill the grid, and the page named by the server drives',()=>{
 const t=table([]),{m,$}=t;m.open('velta');assert.equal($('meetFills').kids.length,4);
 $('meetFills').kids[1].onclick();$('meetInvite').onclick();assert.deepEqual(t.sent.at(-1),{t:'rn',r:'velta',fill:4});
 m.hear({t:'rn',r:'velta',no:5,by:1,name:'Es',in:[1],fill:4,left:20000});assert.match($('meetTitle').textContent,/ar datoru 4/);
 assert.ok(m.enter());assert.deepEqual(t.sent.at(-1),{t:'rg',no:5});
 m.hear({t:'rs',r:'velta',no:5,left:5000,n:performance.now()+5000,in:[[1,'Es','golf']],bots:[7,8,9],wheel:1});
 const {cars}=t.sent.at(-1);assert.equal(cars.length,3);assert.equal(t.race.race.others().length,3);
 assert.deepEqual(t.race.race.field.filter(d=>!d.me).map(d=>d.name).sort(),cars.map(c=>c[0]).sort());
 // Another page goes on with them: they are no longer driven here.
 m.hear({t:'rb',no:5,wheel:2});assert.equal(t.race.race.others().length,0);
 m.hear({t:'rb',no:5,n:1,p:[[8,0,0,0,9,0,0,0,120,0]]});assert.equal(t.race.race.field.find(d=>d.id===8).metres,120);
 m.lost();
});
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
test('The race at Līgo: its card, the cars that are in the way, and the time for the leaderboard',()=>{
 const real=performance.now,at={t:1000};performance.now=()=>at.t;
 try{
  const he={id:2,name:'Jānis',kind:'m4',x:0,z:0,dir:0,speed:0,slip:0,doing:0},t=table([he]),{m,$}=t;
  m.open('ligo5');assert.match($('meetSay').textContent,/saduras.*Džokers/);$('meetInvite').onclick();assert.deepEqual(t.sent.at(-1),{t:'rn',r:'ligo5',drive:'FWD',kind:'golf3'});
  m.hear({t:'rs',no:3,r:'ligo5',left:5000,n:6000,in:[[1,'Es','golf'],[2,'Jānis','m4']]});m.paint();assert.deepEqual(t.ahead,[2]);
  const s=t.race.race,g=s.grid,me={kind:'golf',x:g.x,z:g.z,dir:g.dir,speed:0,slip:0,turn:0};
  // He stands three metres and a half beside me, sets off with me and then comes over.
  const side=[Math.cos(g.dir),Math.sin(g.dir)],go=[Math.sin(g.dir),-Math.cos(g.dir)];let hit=0,way=0,off=3.5,back=null;
  const step=v=>{at.t+=10;way+=v*.01;Object.assign(he,{x:g.x+go[0]*way-side[0]*off,z:g.z+go[1]*way-side[1]*off,dir:g.dir,speed:v});hit=Math.max(hit,s.step(.01,me,0,false))};
  while(at.t<6500)step(0);assert.equal(s.state,'run');
  const drive=(n,over)=>{for(let k=0;k<n;k++){off-=over*.01;me.x+=Math.sin(me.dir+me.slip)*me.speed*.01;me.z-=Math.cos(me.dir+me.slip)*me.speed*.01;step(5);if(hit&&back===null)back=me.slip}};
  me.speed=5;me.dir=g.dir;drive(40,0);assert.equal(hit,0);he.slip=.35;drive(120,1.8);assert.ok(hit>.5,'touched at '+hit+' m/s');
  // Whoever is home is not in the way any more, and I do not collide after the finish.
  s.state='done';s.result={time:201.5};t.race.over();m.paint();assert.deepEqual(t.done,['ligo5',201.5]);assert.equal(t.ahead,null);
 }finally{performance.now=real}
});

test('The phone flag opens and closes a race invitation without joining',()=>{
 const {m,$,sent}=table([]);
 const invite=no=>m.hear({t:'rn',r:'diena1',no,by:2,name:'Anna',in:[2],left:20000});
 const state={};
 $('meetPeek').setAttribute=(key,value)=>state[key]=value;
 invite(41);
 assert.equal(state['aria-expanded'],'false');
 assert.match($('meetSeconds').textContent,/^\d+ s$/);
 $('meetPeek').onclick();assert.equal(state['aria-expanded'],'true');
 invite(41);assert.equal(state['aria-expanded'],'true');
 $('meetPeek').onclick();assert.equal(state['aria-expanded'],'false');
 $('meetPeek').onclick();invite(42);assert.equal(state['aria-expanded'],'false');
 assert.deepEqual(sent,[]);
 $('meetPeek').onclick();$('meetGo').onclick();assert.deepEqual(sent,[{t:'rj',no:42}]);
});

test('The ice of Gramzda is offered to everybody in any season, and whoever comes along goes to the winter room',async()=>{
 const ice=G.courses.find(r=>r.id==='gramzda');assert.ok(ice&&G.gridOf(ice).length>=8,'eight places on the ice, in summer too');
 const t=table([]),{m,$}=t,last=()=>t.sent.at(-1),rt=o=>m.hear({t:'rt',no:3,by:2,name:'Anna',r:'gramzda',left:30000,in:[2],...o});
 m.open('gramzda');assert.match($('meetSay').textContent,/ziemā/);assert.equal($('meetDrives').kids.length,4,'any car, or one class');
 $('meetInvite').onclick();assert.deepEqual(last(),{t:'rt',r:'gramzda'});assert.equal(t.panel,'carPick');assert.equal($('carRows').kids.length,4);await $('carRows').kids[0].onclick();assert.equal(t.asked,1,'asked about the tyres');
 // His own call: alone he waits, with somebody he can go at once.
 rt({by:1,name:'Es',in:[1]});assert.ok($('meetGo').disabled);assert.match($('meetText').textContent,/Gaidi citus/);assert.equal(m.enter(),false);
 rt({by:1,name:'Es',in:[1,2]});assert.match($('meetText').textContent,/Sākt tagad/);assert.ok(m.enter());assert.deepEqual(last(),{t:'rt',no:3,go:1});
 $('meetNo').onclick();assert.deepEqual(last(),{t:'rt',no:3,in:0});assert.equal(t.asked,0);assert.ok($('meetCall').hidden);
 // Another one calls: nothing happens before he says yes.
 const n=t.sent.length;rt({no:4});assert.match($('meetTitle').textContent,/^Anna aicina: .*ziemā/);assert.equal(t.sent.length,n);
 rt({no:4,go:'ABCDEFGH',in:undefined});assert.equal(t.code,undefined,'he is not along');
 assert.ok(m.enter());assert.deepEqual(last(),{t:'rt',no:4,in:1});assert.equal($('carRows').kids.length,4);await $('carRows').kids[1].onclick();assert.equal(t.car.kind,'bmw');assert.equal(t.asked,1);rt({no:4,in:[2,1]});assert.match($('meetText').textContent,/Tu brauc/);
 m.hear({t:'rt',no:4,go:'ABCDEFGH'});assert.equal(t.code,'ABCDEFGH');
 // With a class: only its cars, and nobody without one gets on. Whoever has not chosen goes in the first that fits.
 const c=table([]),$2=c.$;c.m.open('gramzda');$2('meetDrives').kids[1].onclick();$2('meetInvite').onclick();assert.deepEqual(c.sent.at(-1),{t:'rt',r:'gramzda',drive:'AWD'});assert.match($2('carRows').all,/S4.*BORA/);assert.doesNotMatch($2('carRows').all,/BMW|GOLF/);c.panel='';
 c.m.hear({t:'rt',no:6,by:1,name:'Es',r:'gramzda',drive:'AWD',left:30000,in:[1,2]});assert.match($2('meetTitle').textContent,/AWD/);c.m.hear({t:'rt',no:6,go:'ABCDEFGH'});await new Promise(r=>setTimeout(r));assert.equal(c.car.kind,'s4');assert.equal(c.code,'ABCDEFGH');
 const p=table([]);p.owned=p.owned.slice(0,1);p.m.hear({t:'rt',no:7,by:2,name:'Anna',r:'gramzda',drive:'RWD',left:30000,in:[2]});assert.ok(p.$('meetGo').disabled);assert.match(p.$('meetText').textContent,/Nav RWD auto/);assert.equal(p.m.enter(),false);assert.equal(p.sent.length,0);
 // Nobody has come along, or it is called off.
 const u=table([]);u.m.callAll();u.m.hear({t:'rt',no:5,by:1,name:'Es',r:'gramzda',left:30000,in:[1]});u.m.hear({t:'rt',no:5,end:'viens'});assert.match(u.said.at(-1),/neviens nepieteicās/);assert.ok(u.$('meetCall').hidden);
 // In the winter room: they wait for each other, start like in any race, and the way home is on the results.
 const w=table([]);w.back='Atpakaļ uz vasaru';w.m.hear({t:'rt',wait:[1,2],left:60000});assert.match(w.$('meetTitle').textContent,/1 no 2/);assert.equal(w.$('meetNo').textContent,w.back);assert.equal(w.m.enter(),false);
 w.m.hear({t:'rn',no:9,r:'gramzda',by:1,name:'Es',left:4000,in:[1,2]});assert.match(w.$('meetTitle').textContent,/^Gramzdas/);
 w.m.hear({t:'rs',no:9,r:'gramzda',left:5000,n:performance.now()+5000,in:[[1,'Es','golf'],[2,'Anna','bmw']]});assert.equal(w.race.route.id,'gramzda');
 w.race.race.state='done';w.race.race.result={time:120};w.race.over();assert.equal(w.$('resultsGo').textContent,w.back);
 const x=table([]);x.m.hear({t:'rt',wait:[1,2],left:60000});x.$('meetNo').onclick();assert.ok(x.home);x.m.hear({t:'rt',end:'viens'});assert.ok(x.alone,'against the computer then');
});
