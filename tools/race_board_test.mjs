// Tests of the board of a race: the seconds between two cars and what it says in each kind of race.
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {fileURLToPath} from 'node:url';
import {readFileSync} from 'node:fs';
import {build} from 'esbuild';
const out=await build({stdin:{resolveDir:fileURLToPath(new URL('../src/',import.meta.url)),contents:`
 export * from './race-board.js';export {hide} from './text.js';export {bendNote} from './bend-note.js';export {race,circuits} from './rivals.js';export {routes} from './routes.js';export {leader,arenas} from './leader.js';export {contest} from './drift.js';export {events} from './career.js';export {groupRace,courses,straights} from './together.js'`},
 bundle:true,write:false,format:'esm',platform:'node',loader:{'.bin':'binary','.hdr':'binary','.jpg':'dataurl'}});
const B=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].contents).toString('base64'));
const {passages,follow,soloDelta,soloView,around,lapClock}=B;
test('The seconds behind are how long ago the one ahead was at this very spot',()=>{
 const p=passages();
 for(let t=0;t<=20;t+=.25){p.mark('a',t,Math.max(0,20*(t-1)));p.mark('b',t,Math.max(0,20*(t-3)))}
 assert.ok(Math.abs(20-p.when('a',20*17,20)-2)<.02);
 assert.equal(p.when('a',9999,20),20,'nobody was there yet');
 // Whoever is home keeps the time of his finish.
 p.mark('a',20.1,400,true);p.mark('a',30,400);assert.ok(Math.abs(p.when('a',400,40)-20.1)<1e-9);
});
test('Somebody who is only heard of now and then does not jump, and whoever stands has not left',()=>{
 const p=passages();for(let t=0;t<=10;t+=.1)p.mark('a',t,Math.floor(t/.4+1e-6)*.4*25);
 assert.ok(Math.abs(p.when('a',100,10)-4)<.11);
 const q=passages();for(let t=0;t<=10;t+=.1)q.mark('a',t,t<5?0:(t-5)*10);
 assert.ok(q.when('a',1,10)>4.1,'he stood till the fifth second');
});
test('Three rows around the player, nobody who is out',()=>{
 const rows=[...'abcdefgh'].map((key,i)=>({key,me:i===4}));const on=k=>[...around(rows.map((o,i)=>({...o,me:i===k})))].map(o=>o.key).join('');
 assert.equal(on(4),'def');assert.equal(on(0),'abc');assert.equal(on(7),'fgh');
 assert.equal([...around([{key:'a'},{key:'b',me:true},{key:'c',out:true}])].length,2);
});
test('The clock: tenths, never sixty seconds',()=>{assert.equal(lapClock(0),'0:00,0');assert.equal(lapClock(59.99),'0:59,9');assert.equal(lapClock(83.46),'1:23,4')});
const run=(s,seconds,look=()=>{})=>{const f=follow(s),me={...s.grid,speed:0,vx:0,vz:0};let v;for(let i=0;i<seconds*100;i++){s.step(.01,me,0,i<400);if(i%5===0){v=f.view(.05);look(v)}}return v};
const steady=v=>{assert.equal(String(1+v.rows.findIndex(o=>o.me)),v.place);assert.equal(v.rows.filter(o=>o.me).length,1);assert.equal(v.of,'/'+v.rows.filter(o=>!o.out).length);assert.ok(v.rows.every(o=>typeof o.value==='string'&&!/NaN|undefined|Infinity/.test(o.value+o.extra+o.name)));assert.ok(!/NaN|undefined|Infinity/.test(v.main+v.note+v.head.join()+v.time+v.place));if(!v.pips)assert.ok(v.bar>=0&&v.bar<=1)};
// The ice of Gramzda is water in the summer town of this test.
for(const e of B.events.filter(e=>!e.winter))test('The board of '+e.id,()=>{
 if(e.type==='drifts'){const v=run(B.contest({id:e.id,snow:false}),6,steady);assert.equal(v.head[0],'Vēl');assert.match(v.main,/ p\.$/);assert.equal(v.time,'');return}
 const course=B.arenas[e.id];let s;if(!course)s=B.race({id:e.id,snow:false,seed:7,route:B.routes[e.route||e.id]||B.circuits.find(r=>r.id===e.id)});else s=B.leader({id:e.id,snow:false,seed:7});
 const v=run(s,12,steady);
 if(s.free){assert.deepEqual(v.pips,[1,2]);assert.match(v.main,/^\d:\d\d$/)}
 else if(s.table){assert.match(v.main,/^Radars \d+\/\d+$/);assert.equal(v.head[0],'Nobraukts');assert.ok(v.rows.every(o=>/ p\.$/.test(o.value)))}
 else if(s.knock){assert.equal(v.rows.filter(o=>o.risk).length,1);assert.equal(v.head[0],'Aplis')}
 else if(s.drag){assert.equal(v.head[0],'Līdz finišam');assert.equal(v.main+v.note,'');assert.match(v.rows.find(o=>o.me).value,/^\+\d+ m$/)}
 else if(s.route.laps){assert.equal(v.head[0],'Aplis');assert.equal(v.note,s.joker?'Jābrauc Džokers':'Šis aplis')}
 else{assert.equal(v.head[0],'Nobraukts');assert.equal(v.main,'')}
});
test('Against players: the own name stays whole, the Joker shows, whoever gives up is out',()=>{
 const route=B.courses.find(r=>r.id==='ligo5');let t=0;
 const drivers=[{id:2,name:'Anna no Priekules',metres:0,time:undefined},{id:3,name:'Bo',metres:0,time:undefined}];
 const s=B.groupRace({route,slot:0,drivers,startAt:0,tell(){},now:()=>t}),f=follow(s),me={...s.grid,speed:0,vx:0,vz:0};let v;
 for(let i=0;i<1000;i++){t+=10;s.step(.01,me,0,false);if(i%40===0)drivers[0].metres=i/100*20;v=f.view(.01)}
 drivers[0].joker=true;drivers[1].time=null;v=f.view(1);
 assert.deepEqual(v.rows.map(o=>[o.name,o.extra,o.out??false]),[['Anna no Priekules','J',false],['Tu','',false],['Bo','',true]]);
 assert.equal(v.rows[0].value,'līderis');assert.match(v.rows[1].value,/^\+(9|10),\d$/);assert.equal(v.rows[2].value,'izstājās');assert.equal(v.note,'Jābrauc Džokers');
});
test('Alone: the difference to the record is measured at the checkpoints and only grows past the time of the next',()=>{
 const splits=[10,20,30];
 assert.equal(soloDelta(5,[],splits),null);assert.equal(soloDelta(15,[9],splits),-1);assert.equal(soloDelta(22,[9],splits),2);assert.equal(soloDelta(15,[9],null),null);
 const v=soloView({time:22,gates:[9],splits,best:30,of:3});assert.equal(v.place,'+2,00');assert.equal(v.tone,'bad');assert.deepEqual(v.rows.map(o=>o.key),['rekords','me']);assert.deepEqual(v.pips,[2,3]);
 assert.equal(soloView({time:0,gates:[],splits:null,best:0,of:12}).place,'–');
});
test('The clock of a drag has a new text twenty times a second, not in every frame',()=>{
 const s=B.race({id:'iela3',snow:false,seed:7,route:B.routes.iela3}),f=follow(s),me={...s.grid,speed:0,vx:0,vz:0,dir:s.grid.dir};let texts=0,last='',frames=0;
 for(let i=0;i<60*12;i++){s.step(1/60,me,0,i<240);const v=f.view(1/60);if(s.state!=='run')continue;
  frames++;if(v.time!==last){texts++;last=v.time}assert.ok(Math.abs(parseFloat(v.time.replace(',','.'))-s.time)<.07,v.time+' at '+s.time)}
 assert.ok(frames>240);assert.ok(texts/frames<.36&&texts/frames>.2,texts+' texts in '+frames+' frames');
});
test('What is asked in every frame touches the page only when it changes',()=>{
 let writes=0;const node=()=>{let hidden=true,data='';const text={nodeType:3,get data(){return data},set data(v){writes++;data=v}};
  return {style:{},dataset:{},setAttribute(){writes++},get hidden(){return hidden},set hidden(v){writes++;hidden=v},firstChild:text,lastChild:text,get textContent(){return data},set textContent(v){writes++;data=v}}};
 const box=node();for(let i=0;i<60;i++)B.hide(box,!0);assert.equal(writes,0);B.hide(box,undefined);B.hide(box,0);assert.equal(writes,1);assert.equal(box.hidden,false);
 const all={},$=id=>all[id]??=node(),note=B.bendNote($);writes=0;for(let i=0;i<60;i++)note.paint(null,{x:0,z:0,dir:0,speed:0});assert.equal(writes,0,'no bend ahead');
 // The parts of the screen that are painted in every frame.
 const body=(file,from,to)=>{const s=readFileSync(new URL('../src/'+file,import.meta.url),'utf8'),a=s.indexOf(from),b=s.indexOf(to,a);assert.ok(a>0&&b>a,from);return s.slice(a,b)};
 for(const part of [body('career-mode.js','function paintPolice()','\n }'),body('career-mode.js','function paintDrag(dt)','\n }'),body('career-mode.js','function paintTrial()','\n }'),body('career-mode.js','  paint(dt){','\n  },'),body('game.js','function meters(','\n}'),body('game.js','function errandPaint(','\n }')])
  assert.doesNotMatch(part,/\.hidden=/,part.slice(0,40));
});
