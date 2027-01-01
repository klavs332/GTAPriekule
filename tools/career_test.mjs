// Tests of the career: money, workshops, the remap, fuel, smoke and the dyno.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {styles,rimIcon} from '../src/rim-styles.js';
import {fileURLToPath} from 'node:url';
import {cleanLook} from '../server/server.mjs';
import {build} from 'esbuild';
const out=await build({stdin:{resolveDir:fileURLToPath(new URL('../src/',import.meta.url)),contents:`
 export * from './career.js';export * from './tuning.js';export * from './dyno.js';export {move,aids} from './dynamics.js';
 export {specs} from './specs.js';export {standing} from './lots.js';export {bosses as drivers,rivals,brings,rivalSpec,dragSpec,driverOf} from './rivals.js';export {levels,levelOf,NORMAL} from './difficulty.js';export {score} from './drift.js';export {nextStep,waysTo} from './car-guide.js';export {balance} from './balance.js';export {liveries} from './livery.js';export {race} from './rivals.js';export {routes} from './routes.js';export {bays} from './places.js';export {paintOf,mixedId} from './paints.js';export {designs,fresh,surfaces,pack,unpack} from './stickers.js';export {seen as seenLook} from './net.js';export {gatis,bosses,shops,suits} from './dialogue.js'`},
 bundle:true,write:false,format:'esm',platform:'node',loader:{'.bin':'binary','.hdr':'binary','.jpg':'dataurl'}});
const {coilovers,STARTERS,TOLD,TRIAL,racesOf,standing,typeName,byPoints,rounds,career,events,DRIFT,DAY,parts,remap,stock,gain,piped,tuned,peak,soot,tanks,burn,dyno,move,aids,specs,drivers,rivals,brings,rivalSpec,gatis,bosses,shops,suits,fits,ladder,lots,lotOf,lotWith,valueOf,collection,rank,kingOf,shownTo,routes,keeper,carsIn,stage2,missing,covered,program,CARDS,PRIZES,tyres,dragSpec,driverOf,levels,levelOf,NORMAL,score,nextStep,waysTo,balance,liveries,race,ROOM,bays,paintOf,mixedId,designs,fresh,surfaces,pack,unpack,seenLook}=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].contents).toString('base64'));
const eights=['cls500','e39'];
const {bmw,golf}=specs,keys={forward:true,back:false,left:false,right:false,hand:false};
const sprint=(spec,to=100,dt=.01)=>{const c={speed:0,slip:0,steer:0,turn:0,dir:0};let t=0;while(c.speed*3.6<to&&t<60){move(c,dt,keys,0,0,spec);t+=dt}return t};
const rich=(o={})=>{const c=career(o);c.state.money=1e6;return c};
/** The races that count for this boss, one after another: his own, or any ordinary one. */
const askedBy=boss=>{const n=boss.need.races,own=racesOf(boss);return own.length?own.slice(0,n).map(e=>e.id):Array(n).fill('diena1')};
/** Does what the next boss asks for. */
const prove=c=>{for(const id of askedBy(c.next()))c.finish(id,true,200)};
const ladder_=id=>ladder.find(e=>e.id===id);
/** Wins all races against him in their order; what the last one brought. */
const beat=(c,id)=>rounds(ladder_(id)).map(e=>c.finish(e.id,true,100)).at(-1);

test('The council registers a plate of his own for 5000 euros, from nine to five',()=>{
 let text=null;const c=career({saved:'{"version":15,"story":2,"money":12000,"beaten":3,"hour":8.99}',save:t=>text=t}),[kind,second]=c.cars,plate=k=>c.look(k).plate,was=plate(kind);
 assert.equal(c.register(kind,'bembis'),'shut');c.state.hour=17;assert.equal(c.register(kind,'bembis'),'shut');assert.equal(plate(kind),was);assert.equal(c.state.money,12000);
 c.state.hour=9;for(const bad of ['','A','VIENPADSMIT','ĒRIKS','šis','A--1','-A1','A_1','<b>','Я1','😀😀'])assert.equal(c.register(kind,bad),'none',bad);
 assert.equal(c.plateBar(kind,'PRIEKULE 1'),null);assert.equal(c.register(kind,' eriks  7 '),'ok');assert.equal(plate(kind),'ERIKS 7');assert.equal(c.state.money,7000);
 assert.equal(career({saved:text}).look(kind).plate,'ERIKS 7','stored');assert.deepEqual(career({saved:text}).state,c.state);
 assert.equal(c.register(kind,'ERIKS 7'),'have');assert.equal(c.register(second,'eriks 7'),'taken');assert.equal(c.register(second,c.look('fabia').plate),'taken');
 assert.equal(c.register('t5','ABC'),'none');assert.equal(c.register('m4','ABC'),'none','not his');
 // One that only a car he does not own has drawn is free, and that car gets another.
 const free=plate('m4');c.state.hour=16.99;assert.equal(c.register(second,free),'ok');assert.equal(plate(second),free);assert.notEqual(plate('m4'),free);
 assert.equal(c.state.money,2000);assert.equal(c.register(kind,'DARGI'),'money');assert.equal(plate(kind),'ERIKS 7');
 const look=['roza',4,null,0,0,null,null,null,0,null];assert.equal(cleanLook([...look,'ERIKS 7'])[10],'ERIKS 7');assert.equal(cleanLook([...look,'PRIEKULE 1'])[10],'PRIEKULE 1');for(const bad of ['ERIKS  7','eriks','ĒRIKS','VIENPADSMIT','A|B',' A1'])assert.equal(cleanLook([...look,bad])[10],undefined,bad);
 // It goes with the car.
 assert.ok(c.sell(kind)>0);assert.match(plate(kind),/^[A-Z]{2}-\d{4}$/);
});
test('Every car of the player has a number plate drawn at random, and it stays with the car',()=>{
 const form=/^[A-Z]{2}-\d{4}$/;let text=null;
 // A save from before the plates is read several times before it is stored: always the same number.
 const old='{"version":14,"money":50000,"beaten":3,"cars":{"golf3":{"numurs":"ab-12"}}}',c=career({saved:old,save:t=>text=t}),plate=k=>c.look(k).plate;
 for(const k of [...collection,'fabia']){assert.match(plate(k),form,k);assert.equal(career({saved:old}).look(k).plate,plate(k),k)}
 const all=[...collection,'fabia'];assert.equal(new Set(all.map(plate)).size,all.length);assert.equal(plate('t5'),undefined);
 c.flush();assert.ok(text,'stored without driving');
 const whole=text,again=career({saved:whole});for(const k of [...collection,'fabia'])assert.equal(again.look(k).plate,plate(k),k);
 const kind=c.cars[0],was=plate(kind);assert.ok(c.sell(kind)>0);assert.match(plate(kind),form);assert.notEqual(plate(kind),was);
 // Never two alike: neither beside a stored one, nor for a car that is bought again.
 const twin=plate('golf'),beside=JSON.stringify({version:14,cars:{bmw:{numurs:twin}}}),d=career({saved:beside});
 assert.equal(d.look('bmw').plate,twin);assert.notEqual(d.look('golf').plate,twin);assert.equal(career({saved:beside}).look('golf').plate,d.look('golf').plate);
 const e=career({saved:whole}),mine=e.cars[0],other=e.look('bmw').plate,real=Math.random;
 const row=[other.charCodeAt(0)-65,other.charCodeAt(1)-65].map(n=>(n+.5)/26).concat((+other.slice(3)+.5)/10000);let drew=0;
 try{Math.random=()=>drew<3?row[drew++]:real();assert.ok(e.sell(mine)>0)}finally{Math.random=real}
 assert.equal(drew,3);assert.notEqual(e.look(mine).plate,other);assert.match(e.look(mine).plate,form);
 // The others in the town see it, whatever else is on the car, and nothing but a plate gets through.
 const look=['roza',4,null,0,0,null,null,null,0,null,'KV-4078'];
 assert.equal(cleanLook(look)[10],'KV-4078');assert.deepEqual(cleanLook(cleanLook(look)),cleanLook(look));
 for(const bad of ['kv-4078','KV--4078','KV-40789012','<b>',7,null])assert.deepEqual(cleanLook(['roza',4,null,0,0,null,null,null,0,null,bad]),['roza',4]);
});
test('Bosses open one after another, each wants only ordinary races won first, and only a win counts',()=>{
 const c=career(),ladder=events.filter(e=>e.boss).map(e=>e.id);
 assert.deepEqual(ladder,['arvids','velta','eduards','anda','dubults','eriks','ligo','gatis','klavs','barons','ralfs','skaidrite','komandieris']);
 ladder.forEach((id,i)=>{
  ladder.forEach((other,j)=>assert.equal(c.open(other),j<i,'not proven yet '+other));
  const n=c.next().need;assert.deepEqual(Object.keys(n),['races']);let told;for(const race of askedBy(c.next())){assert.ok(!c.open(id));c.finish(race,false,200);assert.ok(!c.open(id),'a lost race does not count');told=c.finish(race,true,200)}
  assert.ok(c.ready&&told.unlocked.some(e=>e.id===id),'the results say who waits');
  ladder.forEach((other,j)=>assert.equal(c.open(other),j<=i,id+' '+other));
  const list=rounds(ladder_(id)).map(e=>e.id),[a]=list,b=list.at(-1),money=c.state.money,lost=c.finish(a,false,100);
  assert.ok(!lost.first&&lost.money===0&&c.state.money===money&&c.state.beaten===i,'a defeat opens nothing and pays nothing');
  const better=byPoints(ladder_(id))?95:80,won=c.finish(a,true,90),again=c.finish(a,true,better),purse=c.purse;assert.ok(won.money===0&&again.money===0&&c.state.money===money&&!c.state.wins[a],'the money waits until he is beaten');
  assert.ok(c.state.beaten===i&&!won.car&&won.left.id===list[1]&&!won.beat&&c.prize?.id!==id,'one race is not enough');
  for(const m of list.slice(1,-1)){const mid=c.finish(m,true,75);assert.ok(mid.money===0&&!mid.beat&&mid.left)}
  const second=c.finish(b,true,70),more=c.finish(b,true,70);assert.equal(second.left,null);assert.ok(second.first&&!more.first&&second.money>more.money);assert.equal(second.money,rounds(ladder_(id)).reduce((sum,e)=>sum+e.prize,0));assert.ok(purse===rounds(ladder_(id))[0].prize&&c.purse===0&&c.state.wins[a]===1);
  assert.ok(won.first&&c.finish(a,false,100).money===0&&again.record&&c.state.best[a]===better);
  assert.equal(c.state.beaten,i+1,'a repeated win does not skip a boss');
  const boss=ladder_(id);assert.ok(second.beat&&second.lot===(lotOf(boss)||null)&&(boss.wins?second.car===boss.wins&&c.owns(boss.wins):!second.car)&&again.car===null&&more.car===null&&!more.lot&&second.champion===['barons','komandieris'].includes(id)&&!more.champion&&c.state.races===0);
 });
 assert.ok(c.done&&c.next()===null&&events.every(e=>c.open(e.id)));
 for(const e of events)assert.ok(bosses[e.talk].intro.length&&bosses[e.talk].win.length&&bosses[e.talk].lose.length);
});
test('Vaiņode opens after Barons, in the strongest cars there are, and an old career that had beaten everyone goes on there',()=>{
 const own=ladder.filter(e=>e.town==='Vaiņode');assert.deepEqual(own.map(e=>e.id),['ralfs','skaidrite','komandieris']);assert.deepEqual(own.map(kingOf),Array(3).fill('Vaiņodes karalis'));assert.equal(kingOf(ladder_('barons')),'Priekules karalis');
 for(let n=0;n<=ladder.length;n++)assert.equal(shownTo(n).length,n<10?10:13,n+' beaten');
 let text=JSON.stringify({version:8,money:4321,beaten:9,races:1,owned:['m4'],wins:{barons:2,barons2:1},best:{barons:120}});
 const c=career({saved:text,save:t=>text=t});assert.ok(!c.done&&c.state.beaten===10&&c.next().id==='ralfs'&&!c.ready&&c.owns('m4')&&c.owns('cls500')&&c.state.money===4321&&c.state.best.barons===120);
 assert.deepEqual(c.asks(c.next()),{have:1,need:3,of:null,left:2});prove(c);const got=beat(c,'ralfs');assert.ok(got.beat&&!got.champion&&!got.car&&!got.lot&&got.money===7500);
 const again=career({saved:text});assert.ok(again.state.beaten===11&&again.next().id==='skaidrite'&&again.won('ralfs')&&again.won('ralfs2')&&again.state.prize==='ralfs'&&again.state.money===c.state.money);
 assert.ok(again.draw(0,'m4').card&&again.state.prize==='ralfs'&&again.draw(4,'m4').left===0&&again.state.prize===null);
 // Every course of theirs is in Vaiņode.
 for(const e of own)for(const r of rounds(e))assert.ok(routes[r.id].p.every(([x])=>x>3900),r.id);
});
test('Mārtiņš wants any two different ones of his four races, and nothing else counts for him or theirs for the next one',()=>{
 const own=racesOf(ladder[0]).map(e=>e.id);assert.deepEqual(own,['arvids-drags1','arvids-drags3','dzirnavas','iela1']);assert.ok(ladder.slice(9).every(b=>!racesOf(b).length));
 for(const a of own)for(const b of own)if(a!==b){
  const c=career();c.finish('diena1',true,99);c.finish('iela3',true,20);assert.deepEqual(c.asks(ladder[0]),{have:0,need:2,of:4,left:2});
  c.finish(a,true,99);c.finish(a,true,98);assert.ok(!c.ready&&c.asks(ladder[0]).left===1,'the same one twice is one');
  assert.ok(c.finish(b,true,99).unlocked.some(e=>e.id==='arvids')&&c.ready);beat(c,'arvids');
  assert.deepEqual(c.asks(ladder[0]),{have:2,need:2,of:4,left:0});c.finish(own[0],true,90);c.finish(own[3],true,90);assert.deepEqual(c.asks(ladder[1]),{have:0,need:3,of:4,left:3});
 }
});
test('Velta wants any three of her four, and one who could race her before still can',()=>{
 const own=racesOf(ladder[1]).map(e=>e.id);assert.deepEqual(own,['parka','piecas','kiwi','iela2']);assert.deepEqual(rounds(ladder[1]).map(typeName),['Sprints','Apļi']);
 for(const out of own){
  const c=career();for(const id of own)if(id!==out){assert.ok(!c.ready);c.finish(id,true,90)}
  assert.ok(!c.ready&&c.asks(ladder[1]).left===0,'Mārtiņš comes first');for(const e of racesOf(ladder[0]).slice(1,3))c.finish(e.id,true,90);
  beat(c,'arvids');assert.ok(c.ready&&c.open('velta')&&c.open('velta2'));beat(c,'velta');assert.deepEqual(c.asks(ladder[2]),{have:0,need:3,of:4,left:3});
 }
 const old=career({saved:'{"version":6,"beaten":1,"races":1,"wins":{"velta2":1,"diena1":1},"best":{"velta2":18,"velta":70,"diena1":80}}'});
 assert.ok(old.ready&&old.open('velta'));assert.deepEqual([old.state.best.velta,old.state.best.velta2,old.state.best.diena1,old.state.wins.velta2],[undefined,undefined,80,1]);
 assert.ok(!career({saved:'{"version":6,"beaten":1,"races":0}'}).ready&&!career({saved:'{"version":7,"beaten":1,"races":4}'}).ready);
});
test('Eduards wants any three of his four, races for points first, and one who could race him before still can',()=>{
 const own=racesOf(ladder[2]).map(e=>e.id);assert.deepEqual(own,['radars1','uguns','drifts1','iela3']);assert.deepEqual(rounds(ladder[2]).map(typeName),['Radari','Drifts']);assert.ok(rounds(ladder[2]).every(byPoints));
 for(const out of own){
  const c=career({saved:'{"version":8,"beaten":2,"wins":{"arvids":1,"arvids2":1,"velta":1,"velta2":1}}'});c.finish('diena1',true,99);c.finish('radars2',true,900);assert.ok(!c.ready&&c.asks(ladder[2]).left===3,'others do not count');
  for(const id of own)if(id!==out){assert.ok(!c.ready);c.finish(id,true,90)}
  assert.ok(c.ready&&c.open('eduards'));beat(c,'eduards');assert.deepEqual(c.asks(ladder[3]),{have:0,need:3,of:4,left:3});
 }
 const old=career({saved:'{"version":7,"beaten":2,"races":2,"wins":{"eduards2":1,"radars1":1},"best":{"eduards":70,"eduards2":3000,"radars1":950}}'});
 assert.ok(old.ready&&old.open('eduards'));assert.deepEqual([old.state.best.eduards,old.state.best.eduards2,old.state.best.radars1,old.state.wins.radars1],[undefined,3000,950,1],'only his seconds go, they would be points now');
 assert.ok(!career({saved:'{"version":7,"beaten":2,"races":1}'}).ready&&!career({saved:'{"version":8,"beaten":2,"races":5}'}).ready);
 assert.equal(career({saved:'{"version":8,"beaten":2,"best":{"eduards":700}}'}).state.best.eduards,700);
});
test('Anda wants any three of her four, is followed without a course in the end, and one who could race her before still can',()=>{
 const own=racesOf(ladder[3]).map(e=>e.id);assert.deepEqual(own,['lideris1','lauku','radars3','drifts2']);assert.deepEqual(rounds(ladder[3]).map(typeName),['Sprints','Duelis']);assert.deepEqual(rounds(ladder[3]).flatMap(r=>rivals(r.id)).map(r=>r.kind),['audi80','audi80']);
 for(const out of own){
  const c=career({saved:'{"version":9,"beaten":3}'});c.finish('diena1',true,99);assert.ok(!c.ready&&c.asks(ladder[3]).left===3,'others do not count');
  for(const id of own)if(id!==out){assert.ok(!c.ready);c.finish(id,true,90)}
  assert.ok(c.ready&&c.open('anda'));beat(c,'anda');assert.deepEqual(c.asks(ladder[4]),{have:0,need:3,of:4,left:3});
 }
 const old=career({saved:'{"version":8,"beaten":3,"races":2,"wins":{"anda2":1,"drifts2":1},"best":{"anda":70,"anda2":18,"drifts2":2500}}'});
 assert.ok(old.ready&&old.open('anda'));assert.deepEqual([old.state.best.anda,old.state.best.anda2,old.state.best.drifts2,old.state.wins.drifts2],[undefined,undefined,2500,1],'only the times on her old roads go');
 assert.ok(!career({saved:'{"version":8,"beaten":3,"races":1}'}).ready&&!career({saved:'{"version":9,"beaten":3,"races":5}'}).ready);
});
test('Tomass wants any three of his four, races for points and then against the clock, and Ēriks comes after him',()=>{
 const [tomass,eriks]=ladder.slice(4),own=racesOf(tomass).map(e=>e.id);assert.deepEqual([tomass.id,tomass.name,eriks.id],['dubults','Tomass','eriks']);assert.deepEqual(own,['radars4','zalu','tomasa-drags','drifts4']);
 assert.deepEqual([rounds(tomass),rounds(eriks)].map(l=>l.map(typeName)),[['Radari','Sprints'],['Apļi','Apļi']]);assert.deepEqual(rivals('dubults2').map(r=>r.id),['tomass']);
 for(const out of own){
  const c=career({saved:'{"version":10,"beaten":4}'});c.finish('diena1',true,99);assert.ok(!c.ready&&c.asks(tomass).left===3,'others do not count');
  for(const id of own)if(id!==out){assert.ok(!c.ready);c.finish(id,true,90)}
  assert.ok(c.ready&&c.open('dubults'));beat(c,'dubults');assert.ok(c.next()===eriks);assert.deepEqual(c.asks(eriks),{have:0,need:3,of:4,left:3});
 }
});
test('Ēriks wants any three of his four and drives laps twice, and one who could race him before still can',()=>{
 const eriks=ladder[5],own=racesOf(eriks).map(e=>e.id);assert.deepEqual(own,['dzirnavu','komandants','uzvaras','lideris2']);assert.deepEqual(racesOf(eriks).map(typeName),['Apļi','Sprints','Izkrišana','Duelis']);assert.deepEqual(rounds(eriks).flatMap(r=>rivals(r.id)).map(r=>r.id),['eriks','eriks']);
 for(const out of own){
  const c=career({saved:'{"version":11,"beaten":5}'});c.finish('diena1',true,99);assert.ok(!c.ready&&c.asks(eriks).left===3,'others do not count');
  for(const id of own)if(id!==out){assert.ok(!c.ready);c.finish(id,true,90)}
  assert.ok(c.ready&&c.open('eriks'));const money=c.state.money;beat(c,'eriks');assert.ok(c.state.money-money===1800&&c.next().id==='ligo');
 }
 const old=career({saved:'{"version":10,"beaten":5,"races":2,"money":900,"wins":{"eriks":0,"diena1":2},"best":{"eriks":95,"eriks2":3100,"dubults":1150,"diena1":80}}'});
 assert.ok(old.ready&&old.open('eriks'));assert.deepEqual([old.state.best.eriks,old.state.best.eriks2,old.state.best.dubults,old.state.best.diena1,old.state.money],[undefined,undefined,1150,80,900]);
 const done=career({saved:'{"version":10,"beaten":7,"races":1,"wins":{"eriks":2,"eriks2":1},"best":{"eriks2":3100}}'});assert.deepEqual([done.state.beaten,done.next().id,done.state.wins.eriks,done.state.wins.eriks2,done.state.best.eriks2],[7,'gatis',2,1,undefined]);
 assert.ok(!career({saved:'{"version":10,"beaten":5,"races":1}'}).ready&&!career({saved:'{"version":11,"beaten":5,"races":5}'}).ready);
 assert.equal(career({saved:'{"version":11,"beaten":5,"best":{"eriks2":300}}'}).state.best.eriks2,300);
});
test('E.Z wants any three of his four, mostly on gravel, and is beaten in three races in a row, the last one on the ice',()=>{
 const ez=ladder_('ligo'),own=racesOf(ez).map(e=>e.id),list=rounds(ez).map(e=>e.id);assert.deepEqual(own,['grants1','garnizons','grants2','mineralu']);assert.deepEqual(racesOf(ez).map(typeName),['Sprints','Apļi','Sprints','Izkrišana']);
 assert.deepEqual(list,['ligo','ligo2','ligo3']);assert.deepEqual(rounds(ez).map(e=>!!e.winter),[false,false,true]);assert.deepEqual(list.flatMap(id=>rivals(id)).map(r=>r.id),['ligonis','ligonis','ligonis']);
 for(const out of own){
  const c=career({saved:'{"version":12,"beaten":6}'});c.finish('diena1',true,99);assert.ok(!c.ready&&c.asks(ez).left===3,'others do not count');
  for(const id of own)if(id!==out){assert.ok(!c.ready);c.finish(id,true,90)}
  assert.ok(c.ready&&c.open('ligo'));const money=c.state.money;beat(c,'ligo');assert.ok(c.state.money-money===3600&&c.next().id==='gatis');
 }
 // To the ice the page loads again in the middle of the fight.
 let text=null;const c=career({saved:'{"version":12,"beaten":6,"money":100,"wins":{"grants1":1,"garnizons":1,"grants2":1}}',save:t=>text=t});
 assert.equal(c.pause,null);c.finish('ligo',true,200);c.finish('ligo2',true,200);const o=JSON.parse(JSON.stringify(c.pause));assert.deepEqual(o,{boss:'ligo',won:2});
 const there=career({saved:text});assert.equal(there.fight,null);
 for(const bad of [null,undefined,{},{boss:'gatis',won:1},{boss:'ligo',won:3},{boss:'ligo',won:-1},{boss:'ligo',won:'2'}]){there.resume(bad);assert.equal(there.fight,null)}
 there.resume(o);assert.ok(there.fight===ez&&there.purse===3000&&there.round(ez).id==='ligo3'&&there.before('ligo3')===null&&there.state.money===100);
 const lost=there.finish('ligo3',false,300);assert.ok(!lost.beat&&lost.money===0&&there.fight===ez,'he may try again at once');
 const won=there.finish('ligo3',true,290);assert.ok(won.beat&&won.money===3600&&there.state.money===3700&&there.state.prize==='ligo');there.resume(o);assert.equal(there.fight,null);
 const young=career({saved:'{"version":12,"beaten":6}'});young.resume(o);assert.equal(young.fight,null,'not without the three before it');
 // Whoever could race him before still can, and whoever has beaten him has beaten him on the ice too.
 const old=career({saved:'{"version":11,"beaten":6,"races":2,"money":900,"wins":{"diena1":2},"best":{"ligo":150,"ligo2":16,"eriks":95}}'});
 assert.ok(old.ready&&old.open('ligo'));assert.deepEqual([old.state.best.ligo,old.state.best.ligo2,old.state.best.eriks,old.state.money],[undefined,undefined,95,900]);
 const done=career({saved:'{"version":11,"beaten":8,"races":1,"wins":{"ligo":2,"ligo2":1}}'});assert.deepEqual([done.state.beaten,done.next().id,done.state.wins.ligo,done.state.wins.ligo3],[8,'klavs',2,1]);
 assert.ok(!career({saved:'{"version":11,"beaten":6,"races":1}'}).ready&&!career({saved:'{"version":12,"beaten":6,"races":5}'}).ready);
});
test('Klāvs wants any four of his five and is beaten in a drift and two sprints in a row, and his BMW has every part there is',()=>{
 const boss=ladder_('klavs'),own=racesOf(boss).map(e=>e.id),list=rounds(boss).map(e=>e.id);assert.deepEqual(own,['drifts6','baznicas','valnu','paplaka','kingu']);assert.deepEqual(racesOf(boss).map(typeName),['Drifts','Apļi','Sprints','Sprints','Apļi']);
 assert.deepEqual(list,['klavs','klavs2','klavs3']);assert.deepEqual(rounds(boss).map(typeName),['Drifts','Sprints','Sprints']);assert.deepEqual(list.flatMap(id=>rivals(id)).map(r=>r.kind),['bmw','bmw','bmw']);
 for(const out of own){
  const c=career({saved:'{"version":14,"beaten":8}'});c.finish('diena1',true,99);assert.ok(!c.ready&&c.asks(boss).left===4,'others do not count');
  for(const id of own)if(id!==out){assert.ok(!c.ready);c.finish(id,true,id==='drifts6'?3000:90)}
  assert.ok(c.ready&&c.open('klavs'));const money=c.state.money;beat(c,'klavs');assert.ok(c.state.money-money===5500&&c.next().id==='barons');
 }
 // Whoever could race him before still can. What he drove on the old roads is gone, and whoever has beaten him has won all three.
 const old=career({saved:'{"version":13,"beaten":8,"races":3,"money":900,"best":{"klavs":140,"klavs2":3100,"gatis":150}}'});
 assert.ok(old.ready&&old.open('klavs'));assert.deepEqual([old.state.best.klavs,old.state.best.klavs2,old.state.best.gatis,old.state.money],[undefined,undefined,150,900]);
 const done=career({saved:'{"version":13,"beaten":9,"races":1,"wins":{"klavs":2,"klavs2":1}}'});assert.deepEqual([done.state.beaten,done.next().id,done.state.wins.klavs,done.state.wins.klavs3],[9,'barons',2,1]);
 assert.ok(!career({saved:'{"version":13,"beaten":8,"races":2}'}).ready&&!career({saved:'{"version":14,"beaten":8,"races":5}'}).ready);
 const {tune}=rivals('klavs')[0];for(const p of ['hibrids','lielsprauslas','salons','karbons','amortizatori','bremzuDiski'])assert.ok(tune[p],p);assert.deepEqual([tune.stage2,tune.riepas],[stage2.high,'sporta']);
});
test('Ēriks and Tomass were one boss once: whoever had beaten them has beaten both, and one who could race them still can',()=>{
 const names=['arvids','velta','eduards','anda','dubults','ligo','gatis','klavs','barons','ralfs','skaidrite','komandieris',undefined];
 for(const version of [5,6,7,8,9])for(const [n,next] of names.entries()){
  let text=null;const c=career({saved:JSON.stringify({version,story:2,beaten:n,races:1,money:500,owned:['golf']}),save:t=>text=t});
  assert.equal(c.next()?.id,next,version+' '+n);assert.deepEqual([c.state.wins.eriks>0,c.state.wins.eriks2>0,c.owns('e46t'),c.state.money,c.state.races],[n>4,n>4,n>4,500,1]);
  c.store();const again=career({saved:text});assert.deepEqual([again.state.beaten,again.next()?.id],[c.state.beaten,next],'only moved once');
 }
 const old=career({saved:'{"version":9,"beaten":4,"races":2,"wins":{"drifts4":1},"best":{"dubults":95,"dubults2":3100,"drifts4":2900,"diena1":80}}'});
 assert.ok(old.ready&&old.open('dubults')&&old.next().id==='dubults');assert.deepEqual([old.state.best.dubults,old.state.best.dubults2,old.state.best.drifts4,old.state.best.diena1,old.state.wins.drifts4],[undefined,undefined,undefined,80,1],'what was won against both goes, and the points of the drift that has moved to the streets');
 assert.ok(!career({saved:'{"version":9,"beaten":4,"races":1}'}).ready&&!career({saved:'{"version":10,"beaten":4,"races":5}'}).ready);
 assert.equal(career({saved:'{"version":10,"beaten":5,"best":{"dubults":1150}}'}).state.best.dubults,1150);assert.equal(career({saved:'{"version":10,"beaten":5}'}).next().id,'eriks');
});
test('A career from before Mārtiņš had races of his own loses nothing but the times on his old roads',()=>{
 let text=JSON.stringify({version:5,money:700,beaten:0,races:1,wins:{diena1:1,arvids2:1},best:{diena1:80,arvids2:18}});
 const c=career({saved:text,save:t=>text=t});assert.ok(c.ready&&c.open('arvids')&&c.asks(ladder[0]).left===0&&c.asks(ladder[0]).have===0);assert.deepEqual([c.state.best.diena1,c.state.best.arvids2,c.state.wins.arvids2,c.state.money],[80,undefined,1,700]);
 c.store();const again=career({saved:text});assert.ok(again.ready,'also after a restart');assert.ok(beat(again,'arvids').beat&&again.next().id==='velta'&&!again.ready);
 assert.ok(!career({saved:'{"version":5,"beaten":0,"races":0}'}).ready);assert.ok(!career({saved:'{"version":6,"beaten":0,"races":5}'}).ready);
 for(let n=1;n<9;n++){const d=career({saved:JSON.stringify({version:5,beaten:n,races:3})});assert.ok(d.state.beaten===n+(n>4)&&d.ready,n+' beaten')}
});
test('It starts with the Golf 3, only Barons hands over his car, the others of Priekule have the keys of theirs on a card, and three open a car lot',()=>{
 const c=career();assert.deepEqual(c.cars,['golf3']);assert.equal(keeper('golf3').id,'arvids');
 assert.deepEqual(ladder.map(e=>[e.id,e.keys||null,e.wins||null]).filter(([,...x])=>x.some(Boolean)).map(x=>x.filter(Boolean).join()),['arvids,twingo','velta,civic','eduards,e91d','anda,audi80','dubults,e46t','eriks,e91d','ligo,audi80','gatis,s4','klavs,bmw','barons,cls500']);
 for(const e of ladder){
  const his=e.wins||e.keys,lot=lotOf(e),all=()=>c.cars.length+c.waiting.length,had=all();prove(c);
  if(his)assert.ok(rivals(e.id).some(r=>r.kind.startsWith(his))||e.id==='gatis',e.id+' drives what he may lose, only Gatis keeps his Golf and has the Audi on the card');
  assert.equal(!!lot,['arvids','eduards','gatis'].includes(e.id));if(lot)assert.ok(!c.lotOpen(lot));
  const got=beat(c,e.id);assert.equal(got.car,e.wins||null);assert.equal(all(),had+(e.wins?1:0),e.id);if(lot)assert.ok(c.lotOpen(lot));
  if(e.wins){assert.equal(c.draw(0,'golf3'),null,'he has no cards');assert.equal(c.prize,e);c.accept();assert.equal(c.prize,null)}
 }
 assert.deepEqual(ladder.map(rank),[10,9,8,7,6,5,4,3,2,1,3,2,1]);assert.deepEqual([rank(ladder_('gatis')),rank(ladder_('klavs'))],[3,2]);
 assert.ok(c.car('cls500').kompresors&&c.car('cls500').ecu===15,'his comes as it was driven');
 assert.deepEqual([...collection].sort(),Object.keys(tanks).filter(k=>k!=='t5').sort(),'every car can be had but the van');assert.ok(!c.owns('t5'),'the van was only borrowed');
});
test('A car whose keys were not drawn is for sale at its full price once the boss is beaten and his cards are drawn',()=>{
 for(const [id,kind,price] of [['velta','civic',4900],['anda','audi80',3000],['dubults','e46t',3800],['gatis','s4',7000]]){
  // The keys lie fifth, and he draws the first two.
  const c=career({random:()=>.999}),lot=lotWith(kind),offer=lot.cars.find(x=>x.kind===kind);assert.equal(offer.price,price);assert.equal(keeper(kind).id,id);
  for(const e of ladder){prove(c);if(e.id===id){assert.ok(!c.sells(offer));c.state.money=1e5;assert.equal(c.buyCar(lot,offer),'closed');assert.equal(c.lend(lot,offer),'closed')}beat(c,e.id);if(e.id===id)break;drawAll(c)}
  assert.ok(!c.sells(offer),'not while the cards wait');c.draw(1,'golf3');assert.ok(!c.sells(offer));
  const {rest}=c.draw(2,'golf3');if(!c.owns(kind)){assert.ok(rest.some(x=>x?.car===kind));assert.ok(c.sells(offer)&&c.lotOpen(lot));c.state.money=price;assert.equal(c.buyCar(lot,offer,c.full?c.cars[0]:null),'ok');assert.ok(c.owns(kind)&&!c.car(kind).turbo&&!c.car(kind).ecu)}
  else assert.fail('the test should not draw the keys');
  assert.ok(!standing(lot.cars,bays.length).some(x=>x.after),'there is no bay for it');
 }
});
test('Three car lots, one after another, each with stronger and dearer cars, and every car is sold once',()=>{
 assert.deepEqual(lots.map(l=>l.boss),['arvids','eduards','gatis']);
 const power=x=>peak(tuned(specs[x.kind],{...stock(),...x.tuned})).ps,all=lots.map(l=>l.cars);
 for(const [i,l] of lots.entries()){
  assert.ok(l.cars.length>=2&&l.cars.every((x,k)=>!k||x.price>l.cars[k-1].price),l.id);
  if(i)assert.ok(Math.min(...l.cars.map(x=>x.price))>=Math.min(...lots[i-1].cars.map(x=>x.price))*1.5&&Math.min(...all[i].map(power))>Math.min(...all[i-1].map(power))&&Math.max(...all[i].map(power))>Math.max(...all[i-1].map(power)),l.id+' is better');
  const there=standing(l.cars,bays.length);assert.ok(there.length===Math.min(l.cars.filter(x=>!x.after).length,bays.length)&&l.cars.every(x=>(x.after||there.some(y=>y.kind===x.kind))&&(!x.paint||paintOf(x.paint))),'every kind stands on the lot');
  // Done up on the lot costs no more than doing it yourself.
  for(const x of l.cars)if(x.tuned){
   for(const p in x.tuned)assert.ok(['ecu','stage2'].includes(p)||fits(x.kind,p));if(x.tuned.stage2)assert.ok(!missing(x.kind,x.tuned).length&&x.tuned.stage2>=stage2.low&&x.tuned.stage2<=stage2.high);
   const plain=l.cars.find(y=>y.kind===x.kind&&!y.tuned).price,work=Object.keys(x.tuned).reduce((s,p)=>s+career().cost(x.kind,p==='ecu'?remap:p==='stage2'?stage2:parts[p]),0);assert.ok(x.price<=plain+work&&x.price>plain,x.kind+' '+x.price);
  }
 }
 let text=null;const c=career({save:s=>text=s}),[one]=lots,[turquoise,bora]=['golf3t','bora'].map(k=>one.cars.find(x=>x.kind===k)),ready=one.cars.find(x=>x.kind==='bora'&&x.tuned);c.state.money=1e5;
 assert.equal(c.buyCar(one,bora),'closed');prove(c);beat(c,'arvids');c.state.money=ready.price-1;assert.equal(c.buyCar(one,ready),'money');assert.ok(!c.has('bora'));
 c.state.money=ready.price+5;assert.equal(c.buyCar(one,ready),'ok');assert.ok(c.state.money===5&&c.has('bora')&&c.car('bora').turbo&&c.car('bora').ecu===ready.tuned.ecu&&c.car('bora').krasa===ready.paint);
 c.state.money=1e5;assert.equal(c.buyCar(one,bora),'have');assert.equal(c.state.money,1e5);assert.equal(c.buyCar(one,turquoise),'ok');assert.equal(c.buyCar(lots[1],lots[1].cars[0]),'closed');
 const again=career({saved:text});assert.deepEqual(again.cars,['golf3','golf3t','bora']);assert.deepEqual(carsIn(text),again.cars);assert.ok(again.car('bora').turbo);
});
test('318ti stands at Kvanta and can be bought before Eduards',()=>{
 const lot=lots[0],offer=lot.cars.find(o=>o.kind==='e36ti');
 assert.ok(standing(lot.cars,bays.length).includes(offer));
 let saved;const c=career({save:s=>saved=s});c.state.money=2600;
 assert.equal(c.buyCar(lot,offer),'closed');prove(c);beat(c,'arvids');c.state.money=2600;
 assert.equal(c.buyCar(lot,offer),'ok');assert.equal(c.state.money,0);
 assert.ok(career({saved}).owns('e36ti'));
});
test('A car off an open lot is lent for 50 euros, and nothing of it stays',()=>{
 let text=null;const c=career({save:s=>text=s}),[one]=lots,ready=one.cars.find(x=>x.kind==='bora'&&x.tuned),fee=TRIAL.price;c.state.money=1000;
 assert.ok(fee===50&&TRIAL.seconds===60);assert.equal(c.lend(one,ready),'closed');assert.ok(c.state.money===1000&&c.lent===null);
 prove(c);beat(c,'arvids');c.state.money=fee-1;assert.equal(c.lend(one,ready),'money');assert.equal(c.state.money,fee-1);
 c.state.money=fee;const before=structuredClone(c.state);assert.equal(c.lend(one,ready),'ok');
 assert.ok(c.state.money===0&&c.lent==='bora'&&!c.has('bora')&&!c.owns('bora')&&c.cars.join()==='golf3');
 assert.ok(c.car('bora').turbo&&c.look('bora').color===paintOf(ready.paint).color&&peak(c.spec('bora')).ps>peak(specs.bora).ps*1.1,'it goes as it stands on the lot');
 // Driven hard and against a wall: only the lent one suffers.
 c.hit('bora',20);c.hurt('bora',[{speed:15,x:0,z:-1,side:0,front:1}]);for(let i=0;i<600;i++)c.step(.1,'bora',{rpm:4000,load:1,gas:1,gear:2},25);
 assert.ok(c.car('bora').shape<100&&c.car('bora').fuel<tanks.bora);
 assert.deepEqual({...c.state,hour:0,busy:0,mood:0},{...before,money:0,hour:0,busy:0,mood:0});c.flush();
 const again=career({saved:text});assert.ok(again.state.money===0&&again.lent===null&&!again.owns('bora')&&!again.car('bora').turbo,'a reload ends it');
 c.giveBack();assert.ok(c.lent===null&&!c.car('bora').turbo&&c.car('bora').shape===100);
 c.state.money=1e5;assert.equal(c.buyCar(one,one.cars.find(x=>x.kind==='bora')),'ok');assert.equal(c.lend(one,ready),'have');assert.equal(c.state.money,1e5-one.cars.find(x=>x.kind==='bora').price);
});
test('The money of the races is enough for a car from every lot as soon as it opens',()=>{
 // Every ordinary race once for each boss and nothing else: no drifting, no races twice for the money.
 const c=career({random:()=>.9});
 for(const e of ladder){
  for(const x of events)if(!x.boss&&c.open(x.id)&&!c.state.wins[x.id])c.finish(x.id,true,100);
  prove(c);beat(c,e.id);const lot=lotOf(e);if(!lot)continue;const [offer]=lot.cars.filter(c.sells);
  // Even without counting what the car given in part payment brings.
  assert.ok(c.state.money>=offer.price,lot.id+' with '+c.state.money);assert.equal(c.buyCar(lot,offer,c.cars[0]),'ok');
 }
});
/** Draws what is still to be drawn, or takes the car of Barons. */
const drawAll=c=>{const got=[];for(let i=0;c.prize&&i<5;i++){if(c.prize.wins)c.accept();else{const r=c.draw(i,c.cars[0]);if(r)got.push(r.card)}}return got};
/** Draws only cards of these kinds: the order is put there first. */
const drawn=(c,...ids)=>{c.state.kartis={order:[...ids,...CARDS.filter(id=>!ids.includes(id))],got:[]};return ids.map((_,i)=>c.draw(i,c.cars[0]))};
test('Five cards after every boss but Barons, two are drawn, and closing the page neither deals again nor gives more',()=>{
 let text=null;const save=t=>text=t,seen=new Set();
 for(const luck of [0,.3,.6,.9])for(const e of ladder){
  let c=career({save,random:()=>luck});for(const b of ladder){prove(c);beat(c,b.id);if(b===e)break;drawAll(c)}
  c=career({saved:text,save});assert.equal(c.prize?.id,e.id,'still waits after a restart');
  if(e.wins){assert.equal(c.draw(0,'golf3'),null);c.accept();assert.equal(career({saved:text}).prize,null);continue}
  assert.equal(c.draw(5,'golf3'),null);assert.equal(c.draw(-1,'golf3'),null);assert.deepEqual(c.hand,[]);
  const a=c.draw(3,'golf3');assert.ok(a.left===1&&a.rest===null);seen.add(a.card.id);const order=[...c.state.kartis.order];
  c=career({saved:text,save,random:()=>.5});assert.deepEqual(c.state.kartis.order,order,'the same cards lie there');assert.deepEqual(c.hand,[{i:3,id:a.card.id}]);assert.equal(c.draw(3,'golf3'),null,'never the same one twice');
  const b=c.draw(0,'golf3');assert.ok(b.left===0&&b.card.id===order[0]&&b.rest.filter(Boolean).length===3&&!b.rest[3]&&!b.rest[0]);seen.add(b.card.id);
  assert.deepEqual([a.card.id,b.card.id,...b.rest.filter(Boolean).map(x=>x.id)].sort(),[...CARDS].sort());
  assert.equal(c.draw(1,'golf3'),null,'only two');assert.ok(c.prize===null&&career({saved:text}).prize===null&&career({saved:text}).state.kartis===null);
 }
 assert.ok(seen.size>2);
 for(const kartis of [{order:['auto'],got:[0]},{order:CARDS,got:[7]},{order:CARDS,got:[0,1]},{order:['auto','auto','nauda','gatis','detala'],got:[0]},5])assert.equal(career({saved:JSON.stringify({version:16,beaten:1,prize:'arvids',kartis})}).state.kartis,null);
 // Each card lies in each place about as often.
 const count=CARDS.map(()=>0);for(let n=0;n<4000;n++){const c=career({saved:'{"version":16,"beaten":2,"prize":"velta"}'});c.draw(0,'golf3');count[CARDS.indexOf(c.state.kartis.order[0])]++}
 assert.ok(count.every(n=>n>640&&n<960),count.join());
});
test('What is on the cards: the car as it left the factory, money, a part or a coupon for it, a remap Gatis cannot refuse and three wins that pay twice',()=>{
 let text=null;const at=(id,o={})=>{const i=ladder.findIndex(e=>e.id===id);return career({saved:JSON.stringify({version:16,story:2,beaten:i+1,prize:id,...o}),save:t=>text=t})};
 for(const e of ladder.filter(e=>e.keys)){
  const c=at(e.id,{first:'golf3',cars:{[e.keys]:{turbo:true,ecu:12,sporta:true}}}),[{card}]=drawn(c,'auto'),plain=stock();assert.equal(card.car,e.keys);
  assert.ok(c.owns(e.keys)&&c.has(e.keys));for(const k in plain)if(!['fuel','stavoklis','numurs','rusa'].includes(k)&&k!=='krasa')assert.deepEqual(c.car(e.keys)[k],plain[k],e.id+' '+k);
  const again=career({saved:text});assert.ok(again.owns(e.keys)&&!again.car(e.keys).ecu,'also after a restart');
  // Whoever has it already gets half of what it costs.
  const own=at(e.id,{owned:[e.keys]}),had=own.state.money,[{card:cash}]=drawn(own,'auto');assert.ok(cash.have===e.keys&&Math.abs(cash.money-valueOf(e.keys)/2)<=25&&own.state.money===had+cash.money);
 }
 for(const e of ladder.filter(e=>!e.wins)){
  const purse=rounds(e).reduce((sum,x)=>sum+x.prize,0),c=at(e.id),had=c.state.money,[{card}]=drawn(c,'nauda');assert.ok(card.money>=200&&Math.abs(card.money-purse*.3)<=25&&c.state.money===had+card.money,e.id+' '+card.money);
  if(e.town){const d=at(e.id),[{card:big},{card:small}]=drawn(d,'auto','nauda');assert.ok(!big.car&&big.money>small.money,'more money in Vaiņode')}
 }
 // A part goes on at once, and what the car has already becomes a coupon for another one.
 for(const p of PRIZES){assert.ok(parts[p]||tyres[p],p);assert.ok(!parts[p]?.needs,p)}
 for(let n=0;n<60;n++){
  const c=at('velta'),[{card}]=drawn(c,'detala');assert.ok(c.car('golf3')[card.part]&&(tyres[card.part]||fits('golf3',card.part))&&!card.coupon);assert.deepEqual(c.state.kuponi,{});if(tyres[card.part])assert.equal(c.car('golf3').riepas,card.part);
 }
 const full=at('velta',{owned:['bora'],cars:{golf3:Object.fromEntries(PRIZES.map(p=>[p,true]))}}),[{card}]=drawn(full,'detala'),id=card.part,item=parts[id]||tyres[id];
 assert.equal(card.coupon,id);assert.deepEqual(full.state.kuponi,{[id]:1});let c=career({saved:text,save:t=>text=t});c.state.money=0;assert.ok(c.coupon(item)&&c.cost('bora',item)===0);
 assert.equal(tyres[id]?c.buyTyres('bora',id):c.buy('bora',id),'ok');assert.ok(c.car('bora')[id]&&c.state.money===0&&!c.coupon(item)&&c.cost('bora',item)>0,'once');assert.deepEqual(career({saved:text}).state.kuponi,{});
 // Gatis always refuses with this luck, and is out of patience after it, but not with a coupon.
 const g=career({saved:'{"version":16,"money":5000,"beaten":2,"prize":"velta"}',random:()=>0,save:t=>text=t});assert.notEqual(g.remap('golf3').result,'ok');const money=g.state.money;drawn(g,'gatis');
 assert.equal(g.cost('golf3',remap),0);const r=g.remap('golf3');assert.ok(r.result==='ok'&&g.car('golf3').ecu===r.n&&r.n>0&&g.state.money===money&&!g.coupon(remap));
 // A sick engine is not remapped, and the coupon stays.
 const sick=career({saved:'{"version":16,"beaten":2,"kuponi":{"gatis":1},"cars":{"golf3":{"stavoklis":{"motors":5}}}}'});assert.notEqual(sick.remap('golf3').result,'ok');assert.ok(sick.coupon(remap));
 // Three ordinary wins pay twice. A defeat and a boss leave them alone.
 c=at('velta');drawn(c,'dubulta');assert.equal(c.state.dubulta,3);c.finish('diena1',false,200);assert.equal(c.state.dubulta,3);
 const bread=events.find(x=>x.id==='diena1');let had=c.state.money;assert.equal(c.finish('diena1',true,90).double,2);assert.equal(c.state.money,had+bread.prize*2);
 had=c.state.money;assert.equal(c.finish('diena1',true,90).double,1);assert.equal(c.state.money,had+bread.again*2);prove(c);
 assert.equal(c.state.dubulta,0);const d=at('velta',{dubulta:2});assert.ok(d.finish('velta',true,90).double===null&&d.state.dubulta===2);
 had=c.state.money;assert.equal(c.finish('diena1',true,90).double,null);assert.equal(c.state.money,had+bread.again);
 for(const bad of [{kuponi:{turbo:-1,xyz:3,gatis:'a'},dubulta:-4},{kuponi:5,dubulta:1.5},{kuponi:null}]){const x=career({saved:JSON.stringify({version:16,...bad})});assert.deepEqual([x.state.kuponi,x.state.dubulta],[{},0])}
});
test('Whoever beat Velta, Anda, Tomass or Gatis when they still gave their cars away keeps them as they are, once',()=>{
 const four={velta:'civic',anda:'audi80',dubults:'e46t',gatis:'s4'};
 for(const [id,kind] of Object.entries(four)){
  const n=ladder.findIndex(e=>e.id===id)+1;let text=null;const old=career({saved:JSON.stringify({version:15,beaten:n,prize:id,cars:{[kind]:{ecu:7,krasa:'zils'}}}),save:t=>text=t});
  assert.ok(old.owns(kind)&&old.car(kind).ecu===7&&old.car(kind).krasa==='zils'&&old.prize.id===id);old.store();
  const again=career({saved:text});assert.ok(again.owns(kind)&&again.car(kind).ecu===7);assert.equal(again.sell(kind)>0,true);
  assert.ok(!career({saved:JSON.stringify({version:15,beaten:n,sold:[kind]})}).owns(kind),'sold stays sold');
  assert.ok(!career({saved:JSON.stringify({version:15,beaten:n-1})}).owns(kind));
  assert.ok(!career({saved:JSON.stringify({version:16,beaten:n})}).owns(kind),'now the card decides');
 }
});
test('Every boss has two races, E.Z, Gatis and Klāvs three: Eduards drifts in his BMW, Velta, Ēriks and E.Z drive laps, Anda is followed, Tomass, Gatis and Klāvs have sprints, the others run a drag, and they are won one after another without leaving',()=>{
 for(const e of ladder){
  const [a,b]=rounds(e);assert.equal(a,e);assert.equal(b.type,{velta:'aplis',anda:'lideris',dubults:'sprints',eriks:'aplis',ligo:'aplis',gatis:'sprints',klavs:'sprints'}[e.id]||(rivals(e.id).every(r=>['e91d','bmw'].includes(r.kind))?'drifts':'drags'),e.id);
  assert.deepEqual(rivals(b.id).filter(r=>r.tune).map(r=>r.id),rivals(e.id).map(r=>r.id));
 }
 let text=null;const c=career({save:s=>text=s});prove(c);assert.ok(c.open('arvids2')&&!c.open('velta2'));assert.equal(c.round(ladder[0]).id,'arvids');
 // Nobody begins with the last one.
 assert.equal(c.before('arvids2').id,'arvids');assert.equal(c.before('arvids'),null);const early=c.finish('arvids2',true,20);assert.ok(early.left.id==='arvids'&&!early.beat&&!c.fight&&c.state.beaten===0);
 // After the first win the other one is next, also when it is lost, and the first one is not driven again.
 assert.equal(c.finish('arvids',true,90).left.id,'arvids2');assert.ok(c.fight===ladder[0]&&c.won('arvids')&&!c.won('arvids2')&&c.before('arvids2')===null&&c.before('arvids').id==='arvids2');
 c.finish('arvids2',false,20);assert.equal(c.round(ladder[0]).id,'arvids2');
 // Driving off, another race or closing the game: it begins with the first one again, and the money that waited is gone, only the time stays.
 const money=c.state.money;assert.equal(c.walkOff(),ladder[0]);assert.equal(c.walkOff(),null);assert.ok(!c.won('arvids')&&c.before('arvids2').id==='arvids'&&c.state.money===money&&c.purse===0&&c.state.best.arvids===90&&c.state.wins.arvids===0);
 c.finish('arvids',true,90);c.finish('diena1',true,90);assert.equal(c.fight,null);
 c.finish('arvids',true,90);const d=career({saved:text,save:s=>text=s});assert.equal(d.round(ladder[0]).id,'arvids');assert.equal(beat(d,'arvids').lot,lots[0]);
 assert.ok(d.won('arvids')&&d.won('arvids2')&&rounds(ladder[0]).every(r=>d.before(r.id)===null),'a beaten boss races in any order');
 // In a drift more is better, in a drag less.
 d.finish('eduards2',true,3000);assert.equal(d.finish('eduards2',true,2500).record,false);assert.equal(d.finish('eduards2',true,90000).record,true);assert.equal(career({saved:text}).state.best.eduards2,90000);
 assert.equal(d.finish('arvids2',true,19).record,true);assert.equal(d.finish('arvids2',true,21).record,false);
 // Someone who had beaten him before the second race existed keeps his place.
 const old=career({saved:'{"version":2,"beaten":3,"wins":{"arvids":1,"velta":1,"eduards":1}}'});assert.equal(old.state.beaten,3);assert.equal(old.finish('arvids2',true,20).car,null);assert.equal(old.state.beaten,3);
});
test('Gatis wants any four of his five, likes sprints and is beaten in three of them in a row, always in the Golf',()=>{
 const boss=ladder_('gatis'),own=racesOf(boss).map(e=>e.id),list=rounds(boss).map(e=>e.id);assert.deepEqual(own,['vainode','serviss','varti','lideris3','iela6']);assert.deepEqual(racesOf(boss).map(typeName),['Sprints','Sprints','Sprints','Duelis','Drags']);
 assert.deepEqual(list,['gatis','gatis2','gatis3']);assert.deepEqual(rounds(boss).map(typeName),['Sprints','Sprints','Sprints']);assert.deepEqual(list.flatMap(id=>rivals(id)).map(r=>r.kind),['golf','golf','golf']);
 for(const out of own){
  const c=career({saved:'{"version":13,"beaten":7}'});c.finish('diena1',true,99);assert.ok(!c.ready&&c.asks(boss).left===4,'others do not count');
  for(const id of own)if(id!==out){assert.ok(!c.ready);c.finish(id,true,90)}
  assert.ok(c.ready&&c.open('gatis'));const money=c.state.money;beat(c,'gatis');assert.ok(c.state.money-money===2250&&c.next().id==='klavs');
 }
 // Whoever could race him before still can. The time of his old course goes along with it, and whoever has beaten him has won all three.
 const old=career({saved:'{"version":12,"beaten":7,"races":3,"money":900,"best":{"gatis":140,"gatis2":16,"ligo":95}}'});
 assert.ok(old.ready&&old.open('gatis'));assert.deepEqual([old.state.best.gatis,old.state.best.gatis2,old.state.best.gatis3,old.state.best.ligo,old.state.money],[undefined,undefined,140,95,900]);
 const done=career({saved:'{"version":12,"beaten":9,"races":1,"wins":{"gatis":2,"gatis2":1}}'});assert.deepEqual([done.state.beaten,done.next().id,done.state.wins.gatis,done.state.wins.gatis3],[9,'barons',2,1]);
 assert.ok(!career({saved:'{"version":12,"beaten":7,"races":2}'}).ready&&!career({saved:'{"version":13,"beaten":7,"races":5}'}).ready);
 assert.equal(career({saved:'{"version":13,"beaten":7,"best":{"gatis":150}}'}).state.best.gatis,150);
});
test('A boss with three races keeps the order, too',()=>{
 const boss=ladder[0];boss.more=[{...boss.second,id:'arvids3',type:'drifts'}];
 try{
  const c=career();prove(c);assert.deepEqual(rounds(boss).map(e=>e.id),['arvids','arvids2','arvids3']);
  assert.equal(c.before('arvids3').id,'arvids');assert.equal(c.finish('arvids',true,90).left.id,'arvids2');assert.equal(c.before('arvids3').id,'arvids2');
  assert.equal(c.finish('arvids2',true,20).left.id,'arvids3');c.walkOff();assert.equal(c.round(boss).id,'arvids');
  assert.match(nextStep(c,k=>k).text,/^Uzvari sprintā, dragā un driftā pēc kārtas/);assert.ok(beat(c,'arvids').beat&&c.next()===ladder[1]);
 }finally{delete boss.more}
});
test('The bosses have the parts of the workshops whatever the player drives, Klāvs has all of them and nobody is beyond them',()=>{
 const best=kind=>{const V8=eights.includes(kind);return peak(tuned(specs[kind],{...stock(),lielsprauslas:true,stage2:stage2.high,izputejs:true,konuss:true,...(V8?{kompresors:true}:{hibrids:true})})).ps};
 const ps=id=>brings(id).ps,who=ladder.filter(e=>e.id!=='ligo').flatMap(e=>rivals(e.id)).map(r=>r.id); // the rallycross car is in no workshop, see ligo_boss_test.mjs
 for(const id of who){
  const {kind,tune}=rivals(ladder.find(e=>rivals(e.id).some(r=>r.id===id)).id).find(r=>r.id===id);
  for(const p in tune)if(p in parts)assert.ok(fits(kind,p),id+' '+p);
  for(const against of ['golf3','s4','e39'])assert.equal(Math.round(peak(rivalSpec(id,against)).ps),ps(id),id+' is the same against '+against);
  assert.ok(id==='klavs'?ps(id)===Math.round(best(kind)):ps(id)<best(kind),id+' '+ps(id)+' of '+best(kind).toFixed(0));
 }
 assert.ok(ps('arvids')<ps('velta')&&ps('velta')<ps('eduards')&&ps('eduards')<ps('tomass')&&ps('anda')<ps('tomass')&&ps('tomass')<ps('eriks')&&ps('eriks')<ps('gatis')&&ps('gatis')<ps('klavs')&&ps('klavs')<ps('barons')&&ps('barons')*1.4<ps('ralfs')&&ps('ralfs')<ps('skaidrite')&&ps('skaidrite')<ps('komandieris'),who.map(ps).join());
 // Eduards has more horsepower than Anda, but his estate is full of potatoes: she has more of them for every tonne. Velta's Civic is light, so she is not in this row: how well she drives makes up for it, see balance.js.
 const lively=id=>ps(id)/rivalSpec(id).mass.kg;assert.ok(lively('eduards')<lively('anda')&&lively('eriks')>lively('anda'),['eduards','anda','eriks'].map(lively).join());
 assert.equal(brings('vilnis'),null);
});
test('Stickers: one word in the save and over the network, only new ones cost, and a broken word harms nothing',()=>{
 const word=pack([fresh('la'),fresh('ga',surfaces[3])]),c=career({saved:'{"version":16,"money":250}'}),kind=c.cars[0];
 assert.equal(word.length,50);assert.equal(pack(unpack(word)),word);
 for(const d of designs)for(const f of surfaces){const one=pack([{...fresh(d.id,f),flip:true}]);assert.equal(one.length,25,d.id);assert.equal(cleanLook([null,0,...Array(9).fill(null),one])[11],one)}
 assert.equal(c.stick(kind,word),'ok');assert.equal(c.state.money,50);assert.equal(c.look(kind).stickers,word);assert.equal(c.stick(kind,word),'have');
 const moved=pack(unpack(word).map(s=>({...s,a:s.a+20,one:'#123456'})));assert.equal(c.stick(kind,moved),'ok');assert.equal(c.state.money,50);
 assert.equal(c.stick(kind,word+word),'money');assert.equal(c.look(kind).stickers,moved);
 assert.equal(c.stick(kind,''),'ok');assert.equal(c.look(kind).stickers,undefined);assert.equal(c.state.money,50);
 assert.equal(career({saved:JSON.stringify({cars:{golf3:{uzlimes:word.slice(0,40)}}})}).car('golf3').uzlimes,word.slice(0,25));
 for(const bad of [7,null,{},'<b>','zz'+word.slice(2,25)])assert.equal(career({saved:JSON.stringify({cars:{golf3:{uzlimes:bad}}})}).car('golf3').uzlimes,'');
 const full=pack(Array(20).fill(fresh('ga')));assert.equal(full.length,300);
 const look=['roza',4,null,0,0,null,null,null,0,null,'AA-1234',full];assert.deepEqual(cleanLook(cleanLook(look)),cleanLook(look));assert.equal(seenLook(cleanLook(look)).stickers,full);
 for(const bad of [full+word,'<b>',7,word.toUpperCase()])assert.equal(cleanLook(['roza',4,null,0,0,null,null,null,0,null,null,bad]).length,2);
});
test('Colours of his own: the newest first, no doubles, no more than fit, and rubbish in a save harms nothing',()=>{
 const c=career({saved:JSON.stringify({version:16,krasas:['#ABCDEF','#abcdef',7,null,'red','#12345','<b>','#010203']})});
 assert.deepEqual(c.state.krasas,['#abcdef','#010203']);c.colours.keep('#ffffff');c.colours.keep('#ffffff');assert.deepEqual(c.colours.list,['#ffffff','#abcdef','#010203']);
 for(let i=0;i<30;i++)c.colours.keep('#0000'+String(i+10));assert.equal(c.colours.list.length,12);assert.ok(c.colours.list.includes('#010203'),'a full list keeps what it has');
 c.colours.drop('#abcdef');assert.equal(career({saved:JSON.stringify(c.state)}).colours.list.length,11);
 for(const bad of [7,null,{},'#ffffff'])assert.deepEqual(career({saved:JSON.stringify({version:16,krasas:bad})}).state.krasas,[]);
});
test('Every boss has a livery of his own on the road, only Eduards and Ēriks come in plain paint and E.Z in the colours his car has already',()=>{
 const who=ladder.flatMap(e=>rivals(e.id)),worn=who.filter(b=>b.livery).map(b=>b.livery);
 assert.deepEqual(who.filter(b=>!b.livery).map(b=>b.id),['eduards','eriks','ligonis']);
 assert.equal(new Set(worn).size,worn.length);assert.deepEqual([...worn].sort(),Object.keys(liveries).sort());
 assert.deepEqual(['dubults','eriks'].map(id=>race({id,seed:1}).others()[0].livery),['tomass',undefined]);
});
test('The bosses change their tyres: studs on snow, slicks for a drag, the factory ones for a course',()=>{
 for(const id of ladder.filter(e=>e.id!=='ligo').flatMap(e=>rivals(e.id)).map(r=>r.id)){
  const road=rivalSpec(id,'bmw',false).tyre.grip,drag=dragSpec(id,'bmw',false).tyre.grip,near=(a,b,what)=>assert.ok(Math.abs(a/b-1)<1e-9,id+' '+what+' '+a+' '+b);
  near(rivalSpec(id,'bmw',true).tyre.grip,road*tyres.radzes.snow[0],'on snow');
  near(dragSpec(id,'bmw',true,[1,1,1]).tyre.grip,road*tyres.radzes.snow[0],'a drag on snow');
  near(drag,road*tyres.trases.dry[0],'a drag');
  if(id!=='arvids')near(road,specs[rivals(ladder.find(e=>rivals(e.id).some(r=>r.id===id)).id).find(r=>r.id===id).kind].tyre.grip,'a course');
  assert.deepEqual([brings(id).shod,brings(id,true).shod],[{},{riepas:'trases'}]);
 }
 // A stranger comes on the same tyres as the player: no studs against a car without them. The rest is in field_test.mjs.
 for(const snow of [false,true])assert.ok(!rivalSpec('maiznieks','bmw',snow).tyre.on?.snow,'no studs of his own');
});
test('Every ordinary race is open from the first day while the career is rebuilt, but no boss is',()=>{
 const c=career();assert.ok(events.filter(e=>!e.boss).every(e=>c.open(e.id)));assert.ok(ladder.every(e=>!c.open(e.id)&&!c.open(e.id+'2')));
 for(const e of events)if(e.after)assert.ok(e.prize<=350&&e.again<=250&&e.lost<=40,'not the money of the end: '+e.id);
 assert.ok(!c.finish('diena1',true,200).unlocked.some(e=>!e.boss));
});
test('Drags against strangers count as ordinary races and want no boss',()=>{
 const list=events.filter(e=>e.type==='drags'&&!e.boss&&!e.by),c=career();assert.ok(list.length>=5&&list.some(e=>e.night)&&list.some(e=>!e.night));
 assert.ok(list.every(e=>c.open(e.id)));assert.equal(new Set(list.map(e=>rivals(e.id)[0].name)).size,list.length);
 for(const e of list)assert.equal(rivals(e.id).length,1,'two lanes');
 const won=c.finish(list[0].id,true,20);assert.ok(won.first&&won.record&&!won.left&&!won.beat&&c.state.races===1&&won.money===list[0].prize);
 assert.equal(c.finish(list[0].id,true,19).record,true,'less is better');assert.equal(c.finish(list[0].id,true,21).record,false);
});
test('Whoever waits beside the road pays by the power of his car, from the first day on, and counts for no boss',()=>{
 const list=events.filter(e=>e.type==='ielas'),c=career();assert.ok(list.length>=6&&list.every(e=>c.open(e.id)&&e.whom&&rivals(e.id).length===1));
 for(let i=1;i<list.length;i++)assert.ok(list[i].ps>list[i-1].ps&&list[i].prize>list[i-1].prize&&list[i].again>list[i-1].again,list[i].name);
 const [e]=list,had=c.state.money;assert.equal(c.finish(e.id,true,20).money,e.prize);assert.equal(c.finish(e.id,true,20).money,e.again);assert.equal(c.finish(e.id,false,20).money,e.lost);
 assert.equal(c.state.money,had+e.prize+e.again+e.lost);assert.equal(c.state.races,0);
});
test('Drifts against strangers count as ordinary races, and more points are better',()=>{
 const list=events.filter(e=>e.type==='drifts'&&!e.boss&&!e.by),c=career();assert.equal(list.length,2);
 assert.ok(list.every(e=>c.open(e.id)));const names=list.flatMap(e=>rivals(e.id)).map(r=>r.name);assert.equal(new Set(names).size,names.length);
 assert.equal(rivals(list.at(-1).id).length,3);for(const [i,e] of list.entries())assert.ok(!i||e.prize>=list[i-1].prize&&e.after>list[i-1].after);
 const won=c.finish(list[0].id,true,900);assert.ok(won.first&&won.record&&!won.left&&!won.beat&&c.state.races===1&&won.money===list[0].prize);
 assert.equal(c.finish(list[0].id,true,800).record,false);assert.equal(c.finish(list[0].id,true,1000).record,true);
 assert.equal(c.finish(list[0].id,false,0).money,0,'standing still pays nothing');assert.equal(c.finish(list[0].id,false,300).money,list[0].lost);
});
test('The radars count as an ordinary race, and there more points are better',()=>{
 let text='';const [e]=events.filter(e=>e.type==='radars'&&!e.boss&&!e.by),c=career({save:t=>text=t});assert.ok(c.open(e.id)&&rivals(e.id).length===3);
 const won=c.finish(e.id,true,900);assert.ok(won.first&&won.record&&won.money===e.prize&&c.state.races===1);
 assert.equal(c.finish(e.id,true,800).record,false);assert.equal(c.finish(e.id,true,1000).record,true);assert.equal(c.finish(e.id,false,700).money,e.lost);assert.equal(c.finish(e.id,false,0).money,0);
 assert.equal(career({saved:text}).state.best[e.id],1000);
});
test('The knock-out counts as an ordinary race with three opponents, and the shortest time is the record',()=>{
 const [e]=events.filter(e=>e.type==='izkrisana'&&!e.by),c=career();assert.ok(c.open(e.id)&&rivals(e.id).length===3&&!byPoints(e)&&typeName(e)==='Izkrišana');
 const won=c.finish(e.id,true,160);assert.ok(won.first&&won.record&&won.money===e.prize&&c.state.races===1);
 assert.equal(c.finish(e.id,true,150).record,true);assert.equal(c.finish(e.id,false,60).money,e.lost);assert.equal(c.finish(e.id,false,0).money,0);
});
test('A save from before keeps every boss, car, part and euro',()=>{
 for(const [beaten,cars] of [[0,[]],[1,['xc60','e91']],[3,['xc60','e91','e46t','bmw']],[4,['xc60','e91','e46t','bmw','golf']]]){
  const saved=JSON.stringify({money:777,beaten,cars:{bmw:{turbo:true,ecu:9},golf:{ecu:4}}});let text=null;const c=career({saved,save:s=>text=s});
  // The Bora was free then, and what Gatis gives now comes on top. The order is the one of today.
  cars.push('bora','golf3');if(beaten)cars.push('civic'); // Velta gives it now, and her Volvo stays
  if(beaten>2)cars.push('audi80'); // Anda came later: who had got past her place has won hers too
  if(beaten===4)cars.push(ladder_('gatis').keys);cars.sort((a,b)=>collection.indexOf(a)-collection.indexOf(b));
  const every=x=>collection.filter(x.owns);assert.deepEqual(every(c),cars);assert.deepEqual(carsIn(saved),c.cars);assert.equal(c.cars.length,Math.min(4,cars.length));assert.ok(c.state.money===777+(beaten?700:0)&&c.car('bmw').turbo&&c.car('bmw').ecu===9);
  assert.equal(c.car('golf').ecu,beaten===4?15:4);c.store();assert.deepEqual(every(career({saved:text})),cars,'only moved once');assert.equal(career({saved:text}).state.money,c.state.money,'paid back only once');assert.deepEqual(carsIn(text),c.cars);
 }
 for(const bad of [null,'','x','[]'])assert.deepEqual(carsIn(bad),['golf3']);assert.deepEqual(carsIn('{"beaten":-1}'),['golf3','bora']);
 for(const bad of [5,'bmw',[1,null,'nav'],{}])assert.deepEqual(carsIn(JSON.stringify({version:3,owned:bad})),['golf3']),assert.deepEqual(carsIn(JSON.stringify({version:3,story:2,owned:bad})),['golf3']);
});
test('The old red coupe is gone, and whoever had one gets his money back once',()=>{
 let text=null;const c=career({saved:'{"version":3,"story":2,"beaten":1,"money":100,"owned":["classic","bora"],"classic":{"izputejs":true,"rusa":0},"boxes":[{"kind":"classic"},{"kind":"bora"}]}',driving:'classic',save:t=>text=t});
 assert.deepEqual([...c.cars].sort(),['bora','golf3']);assert.equal(c.state.money,100+700+parts.izputejs.price);
 c.store();assert.ok(!text.includes('classic'));assert.equal(career({saved:text}).state.money,c.state.money);
 assert.equal(career({saved:'{"version":3,"story":2,"beaten":1,"money":100,"owned":["bora"],"sold":["classic"]}'}).state.money,100,'a sold one was paid for');
});
test('The van was only borrowed: it is gone from every save, and what was put into it is paid back once',()=>{
 let text=null;const van={turbo:true,ecu:9,sporta:true,riepas:'sporta',krasa:'laims',neons:true},paid=parts.turbo.price+remap.price+tyres.sporta.price+300+400;
 const saved=JSON.stringify({version:4,story:2,beaten:1,money:100,owned:['t5','bora'],cars:{t5:van},boxes:[{kind:'t5'},{kind:'golf3'}]}),c=career({saved,driving:'t5',save:t=>text=t});
 assert.deepEqual([...c.cars].sort(),['bora','golf3']);assert.ok(!c.owns('t5')&&c.backFor('t5')===null&&!waysTo(c).some(w=>w.kind==='t5'));assert.equal(c.state.money,100+paid);
 c.store();assert.equal(career({saved:text}).state.money,100+paid,'only once');assert.deepEqual(career({saved:text}).state,c.state);
 assert.equal(career({saved:'{"version":4,"story":2,"beaten":1,"money":100,"cars":{"t5":{"rusa":30}}}'}).state.money,100,'nothing for the van itself');
 assert.deepEqual(carsIn('{"version":4,"story":2,"beaten":1,"owned":["t5"],"sold":["golf3"]}','t5'),['golf3'],'whoever had only the van gets the first car back');
});
test('There are four garages, every car that can be driven stands in one, and it keeps everything about itself',()=>{
 let text=null;const c=career({saved:'{"version":3,"owned":["bmw","golf","bora"],"cars":{"golf":{"krasa":"laims","turbo":true,"fuel":12}}}',save:t=>text=t});
 const where=x=>x.state.boxes.map(b=>b&&b.kind);
 assert.deepEqual(where(c),['golf3','bora','bmw','golf']);assert.ok(c.full&&!c.waiting.length&&c.cars.length===4);
 assert.ok(c.sell('bora')>0&&c.state.boxes[1]===null&&!c.full&&!c.has('bora')&&!c.has(undefined),'an empty garage is no car');
 assert.ok(c.park('golf',1,true)&&!c.park('bmw',1)&&!c.park('cls500',2)&&!c.park('bmw',4));
 assert.deepEqual(where(c),['golf3','golf','bmw',null],'one car, one garage');assert.equal(c.state.boxes[1].nose,true);
 const again=career({saved:text});assert.deepEqual(again.state.boxes,c.state.boxes);assert.ok(!again.owns('bora'),'sold is sold');
 assert.ok(again.car('golf').turbo&&again.car('golf').krasa==='laims'&&again.car('golf').fuel===12);
 // Six garages before: the car he sits in stays, then those that had a garage, then the best. The others wait and lose nothing.
 const old=JSON.stringify({version:3,owned:collection,cars:{bora:{ecu:9}},boxes:[null,null,null,null,{kind:'golf',nose:true},{kind:'e91'}]}),full=career({saved:old,driving:'bora'});
 assert.deepEqual([...full.cars].sort(),['bora','cls500','e91','golf']);assert.equal(full.state.boxes[full.boxOf('golf')].nose,true);
 assert.deepEqual([...full.cars,...full.waiting].sort(),[...collection].sort());assert.deepEqual(carsIn(old,'bora'),full.cars);assert.equal(full.car('bora').ecu,9);
 assert.ok(!full.has('golf3')&&full.owns('golf3'));assert.deepEqual(where(career({saved:JSON.stringify(full.state)})),where(full),'only moved once');
 for(const boxes of [5,'x',{},[5,{kind:'nav'},{kind:'cls500'},{kind:'golf3'},{kind:'golf3'}]])assert.deepEqual(where(career({saved:JSON.stringify({version:3,boxes})})).filter(Boolean).sort(),['golf3']);
 for(const sold of [5,['golf3'],[null,'nav']])assert.ok(career({saved:JSON.stringify({version:3,story:2,sold})}).cars.length,'never without a car');
});
test('The hangar grows from four to twenty spaces and keeps overflow cars',()=>{
 let text=null;const {first,step,most}=ROOM,c=career({saved:JSON.stringify({version:4,story:2,money:first+step,owned:collection,boxes:[{kind:'golf3'}]}),driving:'golf3',save:t=>text=t});
 assert.ok(most===20&&c.full&&c.cars.length===4);
 const [a,b]=c.waiting,next=c.waiting.at(-1);assert.ok(a&&b);
 assert.equal(c.roomPrice,first);assert.equal(c.addRoom(next),'ok');assert.ok(c.boxOf(next)===4&&c.state.money===step&&c.has(next)&&!c.has(a));
 assert.equal(c.roomPrice,first+step);assert.equal(c.addRoom(),'money');assert.ok(c.state.boxes.length===5&&c.state.money===step);
 const again=career({saved:text,driving:next});assert.deepEqual(again.state.boxes,c.state.boxes);assert.equal(again.roomPrice,c.roomPrice);assert.deepEqual(carsIn(text,next),c.cars);
 c.state.money=1e6;while(c.roomPrice!==null)assert.equal(c.addRoom(),'ok');
 assert.ok(c.addRoom()==='full'&&c.state.boxes.length===most&&c.full);assert.equal(c.cars.length,most);assert.equal(c.waiting.length,collection.length-most);
 const restored=career({saved:text,driving:'golf3'});assert.deepEqual(restored.state.boxes,c.state.boxes);assert.deepEqual(restored.waiting,c.waiting);
 const few=career({saved:JSON.stringify({version:4,built:16,owned:['golf3']})});assert.ok(few.park('golf3',most-1,true)&&few.state.boxes[0]===null);
 for(const built of [-1,'x',null,{}])assert.equal(career({saved:JSON.stringify({version:4,built})}).state.boxes.length,4);
 assert.equal(career({saved:'{"version":4,"built":999}'}).state.boxes.length,most);
});
test('A fifth car has to wait or to be paid for with another one, and the last car stays',()=>{
 let text=null;const c=career({saved:'{"version":3,"story":2,"beaten":1,"owned":["bora","golf3t","golf"]}',save:t=>text=t});
 assert.ok(c.full);prove(c);beat(c,'velta');drawn(c,'auto','nauda');assert.ok(c.owns('civic')&&!c.has('civic')&&c.waiting.join()==='civic'&&c.state.cars.civic);
 // It goes into the very garage of the one that is sold.
 const i=c.boxOf('golf3t'),money=c.state.money,worth=c.resale('golf3t');assert.equal(c.sell('golf3t','civic'),worth);assert.ok(c.state.money===money+worth&&c.boxOf('civic')===i&&!c.owns('golf3t'));
 assert.deepEqual(career({saved:text}).cars,c.cars);
 // On a lot one of his cars is taken in part payment. What it brings counts.
 const [lot]=lots,other=lot.cars.find(x=>x.kind==='golf3t'),paid=c.resale('golf3');c.state.money=other.price-paid-1;assert.equal(c.buyCar(lot,other),'money');assert.equal(c.buyCar(lot,other,'golf3'),'money');
 c.state.money=other.price;assert.equal(c.buyCar(lot,other),'full');assert.equal(c.buyCar(lot,other,'golf3'),'ok');assert.ok(c.state.money===paid&&c.has('golf3t')&&!c.owns('golf3')&&c.cars.length===4);
 // A car that no lot sells can be had back, but plain.
 assert.equal(c.backFor('golf3t'),null);assert.equal(c.buyBack('golf3'),'full');c.sell('golf3t');c.state.money=0;assert.equal(c.buyBack('golf3'),'money');
 c.state.money=c.backFor('golf3');assert.equal(c.buyBack('golf3'),'ok');assert.ok(c.state.money===0&&c.has('golf3')&&c.backFor('golf3')===null);
 for(const kind of c.cars.slice(1))assert.ok(c.sell(kind)>0);assert.ok(c.cars.length===1&&!c.sellable);assert.equal(c.sell(c.cars[0]),0);assert.equal(c.cars.length,1);
});
test('Nobody earns by buying and selling, and a sold car comes back as new',()=>{
 for(const lot of lots)for(const x of lot.cars){
  const c=career({saved:JSON.stringify({version:3,story:2,beaten:7,sold:collection.filter(k=>k!==(x.kind==='golf3'?'xc60':'golf3'))})});c.state.money=x.price;
  assert.equal(c.buyCar(lot,x),'ok');const paid=c.sell(x.kind);assert.ok(paid>=100&&paid<x.price*.8,x.kind+' '+x.price+' '+paid);assert.ok(!c.car(x.kind)?.turbo&&!c.car(x.kind)?.stage2);
 }
 for(const kind of collection)assert.ok(career().resale(kind)>=100&&valueOf(kind)>career().resale(kind),kind);
 // Good parts raise the price by less than they cost, rust and dents lower it.
 const c=rich({saved:'{"version":3,"owned":["golf"]}'}),plain=c.resale('golf');c.buy('golf','turbo');const more=c.resale('golf');assert.ok(more>plain&&more-plain<c.cost('golf',parts.turbo));
 c.car('golf').rusa=100;c.car('golf').shape=40;assert.ok(c.resale('golf')<more);
});
test('Klāvs beaten before Gatis stays beaten: only Gatis is left before the Baron',()=>{
 let text=null;const c=career({saved:'{"version":2,"money":50,"beaten":5,"races":1,"points":90,"wins":{"klavs":2}}',save:s=>text=s});
 assert.ok(c.owns('bmw')&&c.owns('e46t')&&!c.owns('golf')&&c.next().id==='ligo'&&c.state.races===1);
 prove(c);beat(c,'ligo');prove(c);const got=beat(c,'gatis');assert.ok(got.beat&&!got.car&&!got.champion);
 assert.equal(c.next().id,'barons');assert.ok(c.lotOpen(lotOf(ladder_('gatis')))&&c.open('klavs')&&career({saved:text}).owns('bmw'));
 // Everyone beaten is still everyone beaten.
 for(const n of [6,7]){const d=career({saved:JSON.stringify({version:2,beaten:n})});assert.equal(d.state.beaten,n+3);assert.ok(d.owns('golf')&&d.owns('bmw')&&d.owns('e91'))}
});
test('Anda came into the blacklist later: nobody loses his place, and nobody meets her twice',()=>{
 const at=n=>career({saved:JSON.stringify({version:3,story:2,beaten:n,races:1,owned:['golf']})});
 assert.equal(ladder_('anda').keys,'audi80');assert.ok(keeper('audi80').id==='anda'&&rank(ladder_('anda'))===7);
 for(const [n,next] of ['arvids','velta','eduards','anda','ligo','klavs','barons','ralfs'].entries()){
  const c=at(n);assert.equal(c.next()?.id,next,n+' beaten');assert.equal(c.owns('audi80'),n>3);assert.ok(!c.done);assert.ok(c.owns('golf')&&c.state.races===1);
 }
 // Stored once more, the place stays the same, and her Audi came as she drove it.
 let text=null;const c=career({saved:JSON.stringify({version:3,story:2,beaten:4}),save:t=>text=t});c.store();const again=career({saved:text});
 assert.ok(again.state.beaten===6&&again.next().id==='ligo'&&again.car('audi80').hibrids&&again.car('audi80').stage2===35);
});
test('E.Z came into the blacklist later: whoever was past his place keeps it, and a win on his track still counts',()=>{
 const at=(n,o={})=>{let text=null;const c=career({saved:JSON.stringify({version:4,story:2,beaten:n,races:3,...o}),save:t=>text=t});c.store();const again=career({saved:text});assert.equal(again.state.beaten,c.state.beaten,'only moved once');return again};
 for(const [n,next] of ['arvids','velta','eduards','anda','dubults','ligo','klavs','barons','ralfs'].entries()){
  const c=at(n);assert.equal(c.next()?.id,next,n+' beaten');assert.ok(!c.done);assert.equal(c.state.wins.ligo>0&&c.state.wins.ligo2>0,n>5);
 }
 const c=at(5,{wins:{ligo:2},best:{ligo:150}});assert.ok(c.ready&&c.round(ladder_('ligo')).id==='ligo'&&c.state.best.ligo===undefined&&rank(ladder_('ligo'))===4);
 const got=beat(c,'ligo');assert.ok(got.beat&&!got.car&&!got.lot&&c.next().id==='gatis'&&drawAll(c).length===2);
});
test('Parts go only where they fit, and petrol is not diesel',()=>{
 const c=rich();for(const id of Object.keys(tanks))for(const part of ['turbo','sprauslas'])assert.equal(c.buy(id,part),eights.includes(id)||id==='m5e60'?'none':'ok',id+part);
 assert.ok(c.price('cls500')>c.price('golf3'));
 assert.equal(soot({rpm:3000,boost:0,load:1,throttle:1},specs.cls500,{ecu:15}),0);
});
test('A higher level of the police costs more when caught',()=>{
 const c=career();let last=0;for(let level=1;level<=5;level++){c.state.money=1000;const f=c.fine(level);assert.ok(f>last&&f<=300);last=f}
 for(const [had,cost] of [[1000,100],[40,40],[0,0]]){c.state.money=had;assert.equal(c.tow(100),cost);assert.equal(c.state.money,had-cost)}
});
test('Both parts can be paid for by racing, each car keeps its own tune',()=>{
 const c=career();c.state.money=1300;
 assert.equal(c.buy('golf','sprauslas'),'ok');assert.equal(c.buy('golf','sprauslas'),'have');assert.equal(c.buy('golf','turbo'),'money');
 assert.ok(!c.car('bmw').sprauslas&&c.car('nav')===null&&c.spec('nav')===null);
 assert.ok(peak(c.spec('golf')).ps>peak(golf).ps*1.049&&Math.abs(peak(c.spec('bmw')).ps-peak(bmw).ps)<1e-9);
});
test('The straight pipe goes on every car, costs once, adds eight horsepower while it is on and can be swapped for free',()=>{
 let text=null;const c=career({save:s=>text=s}),price=c.cost('golf',parts.izputejs);c.state.money=price-1;
 assert.equal(c.buy('golf','izputejs'),'money');c.state.money=price*2;
 assert.equal(c.swapPipe('golf'),false);assert.ok(!piped(c.car('golf'))&&!piped(null)&&c.state.money===price*2);
 assert.equal(c.buy('golf','izputejs'),'ok');assert.equal(c.buy('golf','izputejs'),'have');
 assert.ok(piped(c.car('golf'))&&c.state.money===price&&Math.abs(peak(c.spec('golf')).ps-peak(golf).ps-parts.izputejs.ps)<.05,'eight horsepower more');
 assert.ok(piped(career({saved:text}).car('golf')),'survives a restart');
 assert.equal(c.swapPipe('golf'),false);assert.ok(!piped(career({saved:text}).car('golf'))&&career({saved:text}).car('golf').izputejs,'off, but still owned');
 assert.equal(c.spec('golf'),tuned(golf,stock()),'the quiet one takes them back');
 assert.equal(c.swapPipe('golf'),true);assert.equal(c.state.money,price);
 assert.ok(!career({saved:'{"cars":{"golf":{"turbo":true}}}'}).car('golf').izputejs,'an older save has none');
 assert.ok(!career({saved:'{"cars":{"golf":{"izputejs":1}}}'}).car('golf').izputejs,'only a real yes counts');
 // Each car has its own.
 for(const id of collection){
  const one=rich({save:s=>text=s});assert.ok(!piped(one.car(id)),id+' starts quiet');assert.equal(one.buy(id,'izputejs'),'ok');
  const own=peak(specs[id]).ps;assert.ok(Math.abs(peak(one.spec(id)).ps-own-parts.izputejs.ps)<.05,id+' '+peak(one.spec(id)).ps);
  assert.ok(Math.abs(own*(1+gain(one.car(id),specs[id]))-own-parts.izputejs.ps)<1e-6,'the menus say the same');
  const back=career({saved:text});assert.deepEqual(Object.keys(tanks).filter(k=>piped(back.car(k))),[id]);
  assert.equal(one.swapPipe(id),false);assert.ok(!piped(career({saved:text}).car(id))&&career({saved:text}).car(id).izputejs);
 }
});
test('Each car is offered only what goes on it',()=>{
 const every=['balanss','kluci','bremzuDiski','amortizatori','atsperes','karbons','kausi','salons','stabilizatori','stikli'];for(const id of Object.keys(tanks))assert.ok(every.every(p=>fits(id,p)),id);
 const offers=kind=>Object.keys(parts).filter(p=>fits(kind,p)&&!every.includes(p)).sort().join();
 for(const id of eights)assert.equal(offers(id),'izputejs,kompresors,konuss,lielsprauslas');assert.equal(offers('golf'),'blokets,hibrids,izputejs,konuss,lielsprauslas,sprauslas,turbo');assert.equal(offers('bora'),'blokets,hibrids,izputejs,konuss,lielsprauslas,pilnpiedzina,sprauslas,turbo');
 for(const id of ['bmw','t5','xc60','e91','e91d','e46t','s4','audi80','passat','b6','a4','tt','superb','e36','e36ti','e90','m4','g63','civic'])assert.equal(offers(id),'hibrids,izputejs,konuss,lielsprauslas,sprauslas,turbo');
 assert.equal(offers('nav'),'');
});
test('The open air filter gives every car five horsepower and is kept',()=>{
 for(const id of collection){
  let text=null;const c=rich({save:s=>text=s}),own=peak(specs[id]).ps;
  assert.equal(c.buy(id,'konuss'),'ok');assert.equal(c.buy(id,'konuss'),'have');
  assert.ok(Math.abs(peak(c.spec(id)).ps-own-parts.konuss.ps)<.05,id+' '+own+' '+peak(c.spec(id)).ps);
  assert.ok(Math.abs(own*(1+gain(c.car(id),specs[id]))-own-parts.konuss.ps)<1e-6,'the menus say the same');
  assert.deepEqual(Object.keys(tanks).filter(k=>career({saved:text}).car(k)?.konuss),[id]);
 }
 assert.ok(!career({saved:'{"cars":{"golf":{"konuss":1}}}'}).car('golf').konuss,'only a real yes counts');
});
test('The supercharger is for the two V8s only: power at once from low revs, a little weight, and it is kept',t=>{
 let text=null;const c=career({save:s=>text=s}),{price,gain:more}=parts.kompresors,plain=specs.cls500;c.state.money=price-1;
 assert.equal(c.buy('cls500','kompresors'),'money');c.state.money=price;
 for(const id of Object.keys(tanks))if(!eights.includes(id))assert.equal(c.buy(id,'kompresors'),'none');
 assert.equal(c.buy('cls500','kompresors'),'ok');assert.equal(c.buy('cls500','kompresors'),'have');assert.equal(c.state.money,0);
 const again=career({saved:text});assert.ok(again.car('cls500').kompresors&&!again.car('bmw').kompresors);
 assert.ok(!career({saved:'{"cars":{"bmw":{"kompresors":true},"cls500":{"kompresors":1}}}'}).car('bmw').kompresors&&!career({saved:'{"cars":{"cls500":{"ecu":9}}}'}).car('cls500').kompresors);
 const spec=c.spec('cls500'),p=peak(spec),q=peak(plain);
 assert.ok(Math.abs(p.kw/q.kw-1-more)<.001&&Math.abs(p.nm/q.nm-1-more)<.002&&spec.mass.kg>plain.mass.kg&&Math.abs(spec.mass.a+spec.mass.b-plain.mass.length)<1e-9);
 const go=spec=>{const c={speed:0,slip:0,steer:0,turn:0,dir:0},at={};let boost=0,t=0;for(;t<60&&!at[200];t+=.01){move(c,.01,keys,0,0,spec);assert.ok(Number.isFinite(c.speed)&&Number.isFinite(c.engine.boost));boost=Math.max(boost,c.engine.boost);for(const v of [100,200])if(!at[v]&&c.speed*3.6>=v)at[v]=t}return {...at,boost}};
 const a=go(plain),b=go(spec);t.diagnostic('0-100 '+a[100].toFixed(2)+' and '+b[100].toFixed(2)+' s, 0-200 '+a[200].toFixed(2)+' and '+b[200].toFixed(2)+' s, '+b.boost.toFixed(2)+' bar');
 assert.ok(a.boost===0&&b.boost>.45&&b[100]<a[100]&&b[200]<a[200]*.85);
 const run=dyno(spec);while(run.phase!=='done')run.step(.01);assert.ok(Math.abs(run.ps/p.ps-1)<.02,'the rolling road shows it');
 assert.ok(peak(tuned(plain,{...stock(),kompresors:true,ecu:15})).ps>p.ps*1.1,'and Gatis adds his share');
});
test('The Passat comes from the second lot as the factory made it: 150 PS, petrol, front-wheel drive',t=>{
 const lot=lots[1],x=lot.cars.find(x=>x.kind==='passat'),plain=specs.passat,p=peak(plain);assert.ok(!x.tuned&&lotWith('passat')===lot&&keeper('passat').id==='eduards');
 const c=career({random:()=>.5});for(const e of ladder.slice(0,3)){prove(c);beat(c,e.id)}c.state.money=x.price;
 assert.equal(c.buyCar(lot,x),'ok');assert.ok(c.state.money===0&&c.has('passat')&&peak(c.spec('passat')).kw===peak(plain).kw&&!piped(c.car('passat')));
 assert.ok(Math.abs(p.ps-150)<1&&p.nm===210&&plain.drive==='front'&&!plain.coupling);
 assert.equal(c.price('passat'),c.price('cls500'),'petrol');assert.equal(soot({rpm:3000,boost:0,load:1,throttle:1},plain,{ecu:15,lielsprauslas:true}),0);
 const car={speed:0,slip:0,steer:0,turn:0,dir:0};let n=0,top=0,hundred;for(;n<9000;n++){move(car,.01,keys,0,0,plain);top=Math.max(top,car.speed*3.6);if(!hundred&&car.speed*3.6>=100)hundred=n/100}
 t.diagnostic('0-100 '+hundred+' s, top '+top.toFixed(0)+' km/h');assert.ok(hundred>8.9&&hundred<9.8&&top>216&&top<227);
 c.state.money=1e5;for(const id of ['turbo','sprauslas','hibrids','lielsprauslas','izputejs'])assert.equal(c.buy('passat',id),'ok',id);
 assert.equal(c.stage2('passat').result,'ok');assert.ok(peak(c.spec('passat')).ps>p.ps*1.45);
});
test('The Passat B6 comes from the first lot: a cheap 140 PS diesel estate with front-wheel drive',t=>{
 const lot=lots[0],x=lot.cars.find(x=>x.kind==='b6'),plain=specs.b6,p=peak(plain);assert.ok(!x.tuned&&x.price===1700&&lotWith('b6')===lot&&keeper('b6').id==='arvids');
 const c=career({random:()=>.5});assert.equal(c.buyCar(lot,x),'closed');prove(c);beat(c,'arvids');c.state.money=x.price;
 assert.equal(c.buyCar(lot,x),'ok');assert.ok(c.state.money===0&&c.has('b6')&&peak(c.spec('b6')).kw===p.kw&&!piped(c.car('b6')));
 assert.ok(Math.abs(p.ps-140)<1&&p.nm===320&&plain.drive==='front'&&!plain.coupling&&plain.gearbox.ratios.length===6);assert.equal(c.price('b6'),c.price('bora'),'diesel');
 const car={speed:0,slip:0,steer:0,turn:0,dir:0};let n=0,top=0,hundred;for(;n<9000;n++){move(car,.01,keys,0,0,plain);top=Math.max(top,car.speed*3.6);if(!hundred&&car.speed*3.6>=100)hundred=n/100}
 t.diagnostic('0-100 '+hundred+' s, top '+top.toFixed(0)+' km/h');assert.ok(hundred>9.6&&hundred<10.6&&top>201&&top<211);
 c.state.money=1e5;for(const id of ['turbo','sprauslas','hibrids','lielsprauslas','izputejs'])assert.equal(c.buy('b6',id),'ok',id);
 assert.equal(c.stage2('b6').result,'ok');assert.ok(peak(c.spec('b6')).ps>p.ps*1.45);
});
test('The Audi S4 is free and stock at first, takes every part, and pulls with all four wheels from the factory',t=>{
 let text=null;const c=career({save:s=>text=s,random:()=>.5}),plain=specs.s4;c.state.money=100000;
 assert.ok(peak(c.spec('s4')).kw===peak(plain).kw&&!piped(c.car('s4'))&&c.car('s4').shape===100,'as it left the factory');
 const p=peak(plain);assert.ok(Math.abs(p.ps-265)<2&&p.nm===400);
 assert.equal(c.price('s4'),c.price('cls500'),'petrol');assert.equal(soot({rpm:3000,boost:0,load:1,throttle:1},plain,{ecu:15,lielsprauslas:true}),0);
 for(const id of ['kompresors','pilnpiedzina'])assert.equal(c.buy('s4',id),'none');
 for(const id of ['turbo','sprauslas','hibrids','lielsprauslas','izputejs'])assert.equal(c.buy('s4',id),'ok',id);
 assert.equal(c.stage2('s4').result,'ok');assert.ok(peak(c.spec('s4')).ps>p.ps*1.45&&c.spec('s4').coupling===plain.coupling);
 assert.deepEqual(career({saved:text}).car('s4'),c.car('s4'));
 // Seconds from standstill to this speed. The same car without its rear drive is the measure.
 const go=(spec,kmh,type,snow)=>{const c={speed:0,slip:0,steer:0,turn:0,dir:0};let n=0;while(c.speed*3.6<kmh&&n<6000){move(c,.01,keys,type,0,spec,snow);n++}return n/100};
 const front={...plain,coupling:undefined},[dry,wet,dryF,wetF]=[go(plain,100,0,false),go(plain,50,0,true),go(front,100,0,false),go(front,50,0,true)];
 t.diagnostic('0-100 '+dry+' s, front wheels only '+dryF+' s; 0-50 on snow '+wet+' and '+wetF+' s');
 assert.ok(dry>5.4&&dry<6.4&&dry<dryF-.4&&wet<wetF*.75);assert.ok(go(c.spec('s4'),100,0,false)<dry-.4);
 // Nobody talks about diesel or smoke at a petrol car, and a six is not greeted as an eight.
 for(const shop of Object.values(shops))for(const list of Object.values(shop))for(const engine of [plain.engine,specs.cls500.engine,specs.golf.engine])assert.ok(suits(list,engine).length);
 assert.ok(!suits(shops.sprauslas.sold,plain.engine).some(l=>/dūm/.test(l))&&!suits(shops.lielsprauslas.hello,plain.engine).some(l=>/Astotniek/.test(l))&&suits(shops.lielsprauslas.hello,specs.cls500.engine).length===2);
});
test('The BMW 540i is sold as it left the factory, is as quick as BMW says, and takes what a V8 takes',t=>{
 let text=null;const c=career({save:s=>text=s,random:()=>.5}),plain=specs.e39,p=peak(plain);c.state.money=100000;const north=lotWith('e39');assert.ok(north.boss==='gatis'&&!c.has('e39')&&!north.cars.find(x=>x.kind==='e39').tuned);
 assert.ok(peak(c.spec('e39')).kw===p.kw&&!piped(c.car('e39'))&&c.car('e39').shape===100,'as it left the factory');
 assert.ok(Math.abs(p.ps-286)<2&&p.nm===440&&p.at===3600&&Math.abs(p.rpm-5400)<60);
 const dry=sprint(plain);t.diagnostic('0-100 '+dry.toFixed(2)+' s');assert.ok(dry>5.9&&dry<6.6);
 for(const id of ['turbo','hibrids','sprauslas','pilnpiedzina'])assert.equal(c.buy('e39',id),'none',id);
 for(const id of ['kompresors','lielsprauslas','izputejs'])assert.equal(c.buy('e39',id),'ok',id);
 assert.equal(c.stage2('e39').result,'ok');assert.ok(sprint(c.spec('e39'))<dry-.4);assert.deepEqual(career({saved:text}).car('e39'),c.car('e39'));
 assert.equal(soot({rpm:3000,boost:0,load:1,throttle:1},plain,{ecu:15}),0);
 // What the shop says of the Mercedes is not said to the BMW, but there is something for it everywhere.
 for(const shop of Object.values(shops))for(const list of Object.values(shop)){const own=suits(list,plain.engine);assert.ok(own.length);if(own.length<list.length)assert.ok(!own.some(l=>/mersedes|štutgart/i.test(l)))}
 assert.ok(suits(shops.kompresors.hello,plain.engine).length&&!suits(shops.kompresors.hello,plain.engine).some(l=>/Mersedes/.test(l))&&suits(shops.kompresors.hello,specs.cls500.engine).some(l=>/Mersedes/.test(l)));
});
test('A4 Avant comes with quattro on the second lot and keeps it through Stage 2',()=>{
 const lot=lotWith('a4'),offer=lot.cars.find(x=>x.kind==='a4'),c=career({random:()=>.5});
 assert.equal(lot.boss,'eduards');assert.equal(offer.price,5900);
 for(const e of ladder.slice(0,3)){prove(c);beat(c,e.id)}
 c.state.money=1e5;assert.equal(c.buyCar(lot,offer),'ok');
 const plain=c.spec('a4'),p=peak(plain);
 assert.ok(Math.abs(p.ps-195)<1&&p.nm===400);
 assert.equal(plain.coupling,specs.s4.coupling);assert.equal(plain.coupling.split,.4);
 for(const field of ['steering','suspension'])assert.deepEqual(plain[field],specs.s4[field]);
 // The same tyres, but the tail of the A4 holds better, so that with its diesel pull it does not come out farther than that of the S4.
 assert.deepEqual({...plain.tyre,balance:0},{...specs.s4.tyre,balance:0});
 const big={...stock(),hibrids:true,lielsprauslas:true,stage2:40},out=(spec,kmh)=>{const car={speed:0,slip:0,steer:0,turn:0,dir:0};let most=0;while(car.speed*3.6<kmh)move(car,.01,keys,4,0,spec);for(let i=0;i<300;i++){move(car,.01,{...keys,right:true},4,0,spec);most=Math.max(most,Math.abs(car.slip)*57.3)}return most};
 for(const parts of [stock(),big])for(const kmh of [40,50,60,70,80]){const mine=out(tuned(specs.a4,parts),kmh),its=out(tuned(specs.s4,parts),kmh);assert.ok(mine<its+6,kmh+' km/h on clay: '+mine.toFixed(0)+' degrees out, the S4 '+its.toFixed(0))}
 assert.equal(plain.gearbox.ratios.length,6);assert.equal(tanks.a4,66);
 assert.deepEqual([plain.engine.layout,plain.engine.cylinders,plain.engine.displacement,plain.engine.fuel],['V6',6,2.496,'diesel']);
 assert.equal(c.price('a4'),c.price('bora'));assert.equal(c.buy('a4','pilnpiedzina'),'none');
 for(const id of ['turbo','sprauslas','hibrids','lielsprauslas','izputejs'])assert.equal(c.buy('a4',id),'ok',id);
 assert.equal(c.stage2('a4').result,'ok');assert.ok(peak(c.spec('a4')).ps>p.ps*1.45&&c.spec('a4').coupling===plain.coupling);
});
test('The Audi TT 1.8T is sold on the last lot: 230 PS of petrol and four driven wheels from the factory',t=>{
 assert.equal(specs.tt.engine.displacement,1.781);
 const plain=specs.tt,p=peak(plain),c=rich();assert.ok(Math.abs(p.ps-230)<1.5&&p.nm===320&&lotWith('tt').boss==='eduards'&&lotWith('bmw').boss==='eduards');
 assert.equal(c.price('tt'),c.price('cls500'),'petrol');assert.equal(c.buy('tt','pilnpiedzina'),'none');
 for(const id of ['turbo','sprauslas','hibrids','lielsprauslas','izputejs'])assert.equal(c.buy('tt',id),'ok',id);
 assert.equal(c.stage2('tt').result,'ok');assert.ok(peak(c.spec('tt')).ps>p.ps*1.45&&c.spec('tt').coupling===plain.coupling);
 const dry=sprint(plain),front=sprint({...plain,coupling:undefined});t.diagnostic('0-100 '+dry.toFixed(2)+' s, front wheels only '+front.toFixed(2)+' s');
 assert.ok(dry>6&&dry<7&&dry<front-.2);
});
test('Sports cars at the north lot and a cam for the Corvette alone',()=>{
 for(const id of ['gc8','gsx','c5']){
  const spec=specs[id];assert.equal(lotWith(id).boss,'gatis');assert.equal(!!spec.coupling,id!=='c5');
  assert.equal(fits(id,'sadale'),id==='c5');
  assert.equal(tuned(spec,{...stock(),sadale:true}).engine.limiter.cut,id==='c5'?8000:spec.engine.limiter.cut);
 }
 assert.equal(specs.c5.engine.limiter.cut,7100);
});
test('The M5 takes bigger camshafts and no turbo: less power than a turbo would give, and higher revs',()=>{
 const spec=specs.m5e60,base=peak(spec),cam=tuned(spec,{...stock(),sadale:true}),up=peak(cam).ps/base.ps-1,c=rich();
 for(const id of ['turbo','hibrids','sprauslas','kompresors'])assert.equal(c.buy('m5e60',id),'none',id);
 assert.ok(up>.04&&up<parts.turbo.gain,'power '+up);assert.ok(Math.abs(up-spec.sadale.gain)<.005,'the shop says what the dyno shows');
 assert.ok(cam.engine.limiter.cut===8750&&spec.engine.limiter.cut===8250&&cam.engine.cam&&!spec.engine.cam&&spec.engine.idle===750);
 assert.deepEqual(missing('m5e60',stock()),['sadale','lielsprauslas']);assert.equal(c.buy('m5e60','sadale'),'ok');assert.equal(c.buy('m5e60','lielsprauslas'),'ok');assert.equal(c.stage2('m5e60').result,'ok');
 const old=career({saved:'{"cars":{"m5e60":{"turbo":true,"hibrids":true,"sprauslas":true,"sadale":true}}}'}).car('m5e60');assert.ok(!old.turbo&&!old.hibrids&&!old.sprauslas&&old.sadale);
});
test('Superb: 400 PS of petrol on four wheels',t=>{
 const plain=specs.superb,p=peak(plain),c=rich(),dry=sprint(plain);t.diagnostic('0-100 '+dry.toFixed(2)+' s');
 assert.ok(Math.abs(p.ps-400)<2&&p.nm===540&&lotWith('superb').boss==='gatis');
 assert.equal(c.price('superb'),c.price('cls500'),'petrol');assert.equal(c.buy('superb','pilnpiedzina'),'none');
 for(const id in specs)if(!['superb','m4','m5e60','g63','c5','gc8'].includes(id))assert.ok(sprint(specs[id])>dry+.8,id);
 assert.ok(dry>4.3&&dry<4.9&&dry<sprint({...plain,coupling:undefined})-.5);
});
test('Four-wheel drive sideways on clay and gravel on full throttle is drawn to where its nose points, also under snow, but not on ice',t=>{
 const {DIG}=aids,own={...DIG};
 for(const [type,snow] of [[1,false],[4,false],[4,true],[5,true],[0,false],[0,true]])for(const id of ['s4','gc8','tt','gsx']){
  // The key is held until the tail is 25 degrees out, then only the throttle. `inside`: metres off the straight, into the bend.
  const go=()=>{const c={speed:0,slip:0,steer:0,turn:0,dir:0};while(c.speed*3.6<(snow?60:70))move(c,.01,keys,type,0,specs[id],snow);
   const from=c.dir;let out=false,most=0,inside=0;for(let i=0;i<250;i++){out||=c.slip*57.3<-25;c.dir+=move(c,.01,{...keys,right:!out},type,0,specs[id],snow);most=Math.max(most,-c.slip*57.3);inside+=Math.sin(c.dir+c.slip-from)*c.speed*.01}
   return {inside,most,kmh:c.speed*3.6}};
  const is=go();let was;try{Object.assign(DIG,{front:0,rear:0,push:0});was=go()}finally{Object.assign(DIG,own)}
  const what=id+' ground '+type+(snow?' in snow':'')+': '+[was,is].map(x=>x.inside.toFixed(1)+' m, '+x.most.toFixed(0)+' degrees, '+x.kmh.toFixed(0)+' km/h').join(' -> ');t.diagnostic(what);
  if(type===1||type===4)assert.ok(is.inside>was.inside*1.1&&is.kmh>was.kmh+2&&is.most<was.most-2&&is.most>25,what);else assert.deepEqual(is,was,what);
 }
});
test('Rear-wheel drive off the asphalt gets away sooner, and with the key held it slides as wide as before and no slower; asphalt is left alone',t=>{
 const {PULL}=aids,own={...PULL};
 for(const [name,type,snow] of [['asphalt',0],['gravel',1],['grass',2],['clay',4],['snow',0,true],['ice',3,true],['packed ice',5,true]])for(const id of ['bmw','e90','cls500','m4']){
  const go=()=>{let c={speed:0,slip:0,steer:0,turn:0,dir:0},time=0,wide=0,fast=0;while(c.speed*3.6<60&&time<30){move(c,.01,keys,type,0,specs[id],snow);time+=.01}
   for(let i=0;i<250;i++){move(c,.01,{...keys,right:true},type,0,specs[id],snow);wide+=Math.abs(c.slip)*57.3/250;fast+=c.speed*3.6/250}return {time,wide,fast}};
  const is=go();let was;try{Object.assign(PULL,{push:0,grass:0,snow:0,ice:0});was=go()}finally{Object.assign(PULL,own)}
  t.diagnostic(id+' '+name+': '+[was,is].map(x=>x.time.toFixed(1)+' s, '+x.wide.toFixed(0)+' degrees at '+x.fast.toFixed(0)+' km/h').join(' -> '));
  if(name==='asphalt')assert.deepEqual(is,was,id+' '+name);
  else assert.ok(is.time<was.time-.3&&Math.abs(is.wide-was.wide)<5&&is.fast>was.fast-1,id+' '+name);
 }
});
test('Front-wheel drive on gravel and clay gets away nearly as soon as rear-wheel drive in the same car, never sooner; other grounds and opponents are left alone',t=>{
 const {PULL}=aids,own=PULL.nose,B=specs.bora,D=specs.bmw.driver,{haldex,...body}=B,L=B.mass.length;
 const time=(spec,type,snow,more={})=>{const c={speed:0,slip:0,steer:0,turn:0,dir:0};let time=0;while(c.speed*3.6<50&&time<30){move(c,.01,{...keys,...more},type,0,spec,snow);time+=.01}return time};
 for(const k of [1.15,1.9]){
  const front={...body,engine:{...B.engine,torque:B.engine.torque.map(([n,v])=>[n,v*k]),clutch:B.engine.clutch*k}},rear={...front,drive:'rear',driver:{...B.driver,burn:D.burn,slide:D.slide,ease:D.ease},mass:{...B.mass,kg:B.mass.kg+30,a:L*.49,b:L*.51},tyre:{...B.tyre,balance:specs.bmw.tyre.balance}};
  for(const type of [1,4]){const f=time(front,type),r=time(rear,type);t.diagnostic('power x'+k+' ground '+type+': front '+f.toFixed(2)+' s, rear '+r.toFixed(2)+' s');assert.ok(f>r*.98&&f<r*1.15,k+' '+type+' '+f+' '+r)}
 }
 const all=()=>[[0],[2],[0,true],[1,true],[4,true],[3,true],[1,false,{racing:true}]].map(a=>time(B,...a)),is=all();let was;
 try{PULL.nose=0;was=all()}finally{PULL.nose=own}assert.deepEqual(is,was);
});
test('The bosses with driven rear wheels, and no other opponent, have the tyres of the player off the asphalt',()=>{
 const same=Object.keys(drivers).filter(id=>rivalSpec(id,'bmw',false).digs);
 assert.deepEqual(same.sort(),['barons','eduards','eriks','klavs','ralfs','skaidrite','tomass']);
 const time=(id,type,snow,digs)=>{const c={speed:0,slip:0,steer:0,turn:0,dir:0},spec={...rivalSpec(id,'bmw',!!snow),digs};let t=0;while(c.speed*3.6<60&&t<30){move(c,.01,{...keys,racing:true},type,0,spec,snow);t+=.01}return t};
 for(const id of same){assert.ok(time(id,1,false,true)<time(id,1,false,false)-.3,id);assert.ok(time(id,0,true,true)<time(id,0,true,false)-.2,id+' in snow');assert.equal(time(id,0,false,true),time(id,0,false,false),id+' on asphalt')}
});
test('With all four wheels sliding on clay and gravel the car runs less wide with every drive, no slower and with the tail as far out; asphalt, grass and ice are left alone',t=>{
 const {PLOUGH}=aids,own={...PLOUGH};
 for(const [name,type,snow] of [['clay',4],['gravel',1],['asphalt',0],['grass',2],['ice',3,true]])for(const id of ['golf','civic','bmw','e90','s4','gc8']){
  // Too fast into the bend with the key held: with driven front wheels he lifts, else the foot stays down. `bent`: how far the way of the car has turned, in degrees.
  const go=()=>{const c={speed:0,slip:0,steer:0,turn:0,dir:0};while(c.speed*3.6<70)move(c,.01,keys,type===2?0:type,0,specs[id],snow);
   const from=c.dir+c.slip;let wide=0;for(let i=0;i<150;i++){c.dir+=move(c,.01,{...keys,right:true,forward:specs[id].drive!=='front'||!!specs[id].coupling},type,0,specs[id],snow);wide=Math.max(wide,Math.abs(c.slip)*57.3)}
   return {bent:(c.dir+c.slip-from)*57.3,wide,kmh:c.speed*3.6}};
  const is=go();let was;try{Object.assign(PLOUGH,{front:0,rear:0,awd:0});was=go()}finally{Object.assign(PLOUGH,own)}
  const what=id+' '+name+': '+[was,is].map(x=>x.bent.toFixed(0)+' degrees round, '+x.wide.toFixed(0)+' sideways, '+x.kmh.toFixed(0)+' km/h').join(' -> ');t.diagnostic(what);
  if(name==='clay'||name==='gravel')assert.ok(is.bent>was.bent*1.05&&is.kmh>was.kmh-1&&Math.abs(is.wide-was.wide)<6,what);else assert.deepEqual(is,was,what);
 }
});
test('Sideways with the wheel hard over and the foot down the revs climb to the top on every ground, with keys and a real wheel, and the slide stays as it was',t=>{
 for(const [type,snow] of [[0,false],[1,false],[0,true]])for(const id of ['bmw','e36','m4','c5','zigulis','s4','tt'])for(const own of [false,true]){
  const go=()=>{const c={speed:0,slip:0,steer:0,turn:0,dir:0},cut=specs[id].engine.limiter.cut;while(c.speed*3.6<25)move(c,.01,keys,type,0,specs[id],snow);
   let revs=0,ease=0,n=0,round=0;for(let i=0;i<400;i++){const d=move(c,.01,{...keys,...own?{wheel:1}:{right:true}},type,0,specs[id],snow);round+=d;if(i>60&&c.slip<-.25&&c.slip>-1.4){n++;revs+=c.engine.rpm/cut;ease+=c.phys.ease}}
   return {revs:revs/n,ease:ease/n,round:round*57.3}};
  const {SING}=aids,kept={...SING},is=go();let was;try{SING.turn=[2,3];was=go()}finally{Object.assign(SING,kept)}
  const what=id+' ground '+type+(snow?' in snow':'')+(own?', wheel':', keys')+': '+[was,is].map(x=>(x.revs*100).toFixed(0)+' %, '+x.round.toFixed(0)+' degrees round').join(' -> ');t.diagnostic(what);
  assert.ok(is.revs>was.revs-.02&&is.ease>.93&&(specs[id].drive!=='rear'||is.revs>.8),what);assert.ok(Math.abs(is.round-was.round)<Math.max(45,Math.abs(was.round)*.2),what);
 }
});
for(const own of ['s4','tt'])test('Quattro on the '+own+': steering in on the throttle throws the tail out soon and far, a tap does not, and it straightens again',t=>{
 const plain=specs[own];
 // The key is held for five seconds: the wheels stay where the player put them, so on loose ground the car comes right round, as with a real wheel.
 for(const [type,snow,low,high,soon] of [[0,false,12,60,.95],[1,false,28,91,.8],[0,true,20,91,1.25]])for(const kmh of [40,60,80]){
  const start=()=>{const c={speed:0,slip:0,steer:0,turn:0,dir:0};while(c.speed*3.6<kmh)move(c,.01,keys,type,0,plain,snow);return c},c=start(),tap=start(),what='ground '+type+(snow?' in snow, ':', ')+kmh+' km/h: ';let most=0,at=9;
  for(let i=0;i<500;i++){move(c,.01,{...keys,right:true},type,0,plain,snow);most=Math.max(most,Math.abs(c.slip)*57.3);if(at===9&&most>10)at=i/100}
  t.diagnostic(what+'10 degrees after '+at+' s, at most '+most.toFixed(0));assert.ok(most>low&&most<high&&at<soon,what+most.toFixed(0)+' degrees, '+at+' s');
  for(let i=0;i<400;i++)move(c,.01,keys,type,0,plain,snow);assert.ok(Math.abs(c.slip)<.09,what+'still sideways');
  most=0;for(let i=0;i<400;i++){move(tap,.01,{...keys,right:i<25},type,0,plain,snow);most=Math.max(most,Math.abs(tap.slip)*57.3)}
  assert.ok(most<8,what+'a tap slides '+most.toFixed(0));
 }
});
test('Four driven wheels thrown sideways by the handbrake: the revs come back at once, they do not stay down',t=>{
 for(const [name,spec] of [['s4',specs.s4],['tt',specs.tt],['superb',specs.superb],['golf',tuned(specs.golf,{...stock(),pilnpiedzina:true})]])for(const kmh of [60,90,110]){
  const car={speed:0,slip:0,steer:0,turn:0,dir:0};while(car.speed*3.6<kmh)move(car,.01,keys,0,0,spec);let run=0,worst=0;
  for(let i=0;i<500;i++){const s=-car.slip*57.3;move(car,.01,{...keys,...(i<70?{right:true,hand:true}:{right:s<20,left:s>32})},0,0,spec);
   run=i>70&&Math.abs(s)>8&&car.speed>4&&car.engine.rpm<spec.engine.limiter.cut*.45?run+1:0;worst=Math.max(worst,run)}
  t.diagnostic(name+' '+kmh+' km/h: low for '+worst/100+' s');assert.ok(worst<70,name+' '+kmh+' '+worst);
 }
});
test('A quattro caught by steering against the slide does not swing far over to the other side',t=>{
 for(const id of ['s4','tt'])for(const kmh of [50,70,90,110]){
  const car={speed:0,slip:0,steer:0,turn:0,dir:0};while(car.speed*3.6<kmh)move(car,.01,keys,0,0,specs[id]);
  for(let i=0;i<150;i++)move(car,.01,{...keys,right:true},0,0,specs[id]);let caught=null,over=0;
  for(let i=0;i<400;i++){const s=-car.slip*57.3;if(caught===null&&s<2)caught=i;move(car,.01,{...keys,left:caught===null||i<caught+15},0,0,specs[id]);over=Math.max(over,car.slip*57.3)}
  t.diagnostic(id+' '+kmh+' km/h: '+over.toFixed(0)+' degrees to the other side');assert.ok(over<34&&Math.abs(car.slip)<.09,id+' '+kmh+' '+over.toFixed(0));
 }
});
test('Quattro always drives both axles, 40 to 60; the Haldex only when needed, until it is locked at 50 to 50',t=>{
 let text=null;const c=rich({save:s=>text=s}),{price}=parts.blokets;
 assert.equal(c.buy('bora','blokets'),'none','nothing to lock yet');assert.equal(c.buy('s4','blokets'),'none');
 assert.equal(c.buy('golf','pilnpiedzina'),'none','the R32 has it from the factory');const on=c.spec('golf'),money=c.state.money;
 assert.equal(c.buy('golf','blokets'),'ok');assert.equal(c.buy('golf','blokets'),'have');assert.equal(c.state.money,money-price);
 const locked=c.spec('golf');assert.ok(locked!==on&&peak(locked).ps===peak(on).ps&&career({saved:text}).car('golf').blokets);
 assert.ok(!career({saved:'{"cars":{"bora":{"blokets":true}}}'}).car('bora').blokets,'not without the four-wheel drive');
 // Who had bought the 4Motion for the diesel gets his money back, once, and keeps the lock.
 {let kept='';const was=career({saved:'{"version":16,"money":100,"cars":{"golf":{"pilnpiedzina":true,"blokets":true}}}',save:s=>kept=s});was.store();
  assert.ok(was.state.money===100+parts.pilnpiedzina.price&&was.car('golf').blokets&&!was.car('golf').pilnpiedzina&&was.spec('golf').mass.kg===specs.golf.mass.kg);
  const again=career({saved:kept});assert.ok(again.state.money===was.state.money&&again.car('golf').blokets)}
 for(const [name,spec,low,high] of [['s4',specs.s4,.37,.43],['tt',specs.tt,.37,.43],['locked',locked,.47,.53],['Haldex',on,.6,1]]){
  const car={speed:0,slip:0,steer:0,turn:0,dir:0};while(car.speed*3.6<60)move(car,.01,keys,0,0,spec);
  for(let i=0;i<150;i++)move(car,.01,{...keys,forward:.4},0,0,spec);const {nmF,nmR}=car.phys,share=nmF/(nmF+nmR);
  t.diagnostic(name+': '+(share*100).toFixed(0)+' % to the front');assert.ok(share>low&&share<high,name+' '+share);
 }
 // On asphalt the nose pushes wide first, then the tail comes, but not far.
 for(const id of ['s4','tt'])for(const kmh of [50,80,110]){
  const spec=specs[id],car={speed:0,slip:0,steer:0,turn:0,dir:0};while(car.speed*3.6<kmh)move(car,.01,keys,0,0,spec);let front=0,rear=0;
  for(let i=1;i<=300;i++){move(car,.01,{...keys,right:true},0,0,spec);if(!front&&Math.abs(car.phys.af)>spec.tyre.front)front=i;if(!rear&&Math.abs(car.phys.ar)>spec.tyre.rear)rear=i}
  t.diagnostic(id+' '+kmh+' km/h: front after '+front/100+' s, rear after '+rear/100+' s');assert.ok(front&&rear>front+10,id+' '+kmh);
 }
});
for(const own of ['golf','bora'])test('4Motion on the '+own+': grip but no power, and what is bought costs once and survives a restart',t=>{
 const factory=specs[own];
 if(own==='bora'){let text=null;const c=career({save:s=>text=s}),{price}=parts.pilnpiedzina;c.state.money=price-1;
 assert.equal(c.buy(own,'pilnpiedzina'),'money');c.state.money=price;
 for(const id of ['bmw','t5','xc60','cls500'])assert.equal(c.buy(id,'pilnpiedzina'),'none');
 assert.equal(c.buy(own,'pilnpiedzina'),'ok');assert.equal(c.buy(own,'pilnpiedzina'),'have');assert.equal(c.state.money,0);
 const four=c.spec(own);assert.ok(four.coupling&&four.mass.kg===factory.mass.kg+110&&Math.abs(peak(four).ps-peak(factory).ps)<1e-9);
 assert.ok(career({saved:text}).car(own).pilnpiedzina&&!career({saved:'{"cars":{"'+own+'":{"turbo":true},"bmw":{"pilnpiedzina":true}}}'}).car(own).pilnpiedzina);
 assert.ok(!career({saved:'{"cars":{"bmw":{"pilnpiedzina":true}}}'}).car('bmw').pilnpiedzina&&!tuned(factory,stock()).coupling)}else assert.ok(factory.coupling&&factory.drive==='front');
 // Seconds from standstill to this speed, and how much the front wheels spin on the way.
 const go=(spec,kmh,type,snow)=>{const c={speed:0,slip:0,steer:0,turn:0,dir:0};let n=0,spin=0;while(c.speed*3.6<kmh&&n<6000){move(c,.01,keys,type,0,spec,snow);spin=Math.max(spin,c.spin);n++}return [n/100,spin,c]};
 const all={turbo:true,sprauslas:true,ecu:15},front={...tuned(factory,all),coupling:undefined},both=tuned(factory,{...all,pilnpiedzina:true});
 for(const [name,type,snow,share] of [['dry',0,false,.97],['gravel',1,false,.9],['snow',0,true,.8]]){
  const [a,sa]=go(front,50,type,snow),[b,sb]=go(both,50,type,snow);t.diagnostic(name+' 0-50: '+a+' s, 4Motion '+b+' s, spin '+sa.toFixed(1)+' and '+sb.toFixed(1)+' m/s');
  assert.ok(b<a*share,name+' '+a+' '+b);
 }
 // On the throttle through a bend it pulls round and does not throw the tail out.
 // The more power, the more the tail comes out: hardly on dry asphalt with the factory engine, a little with a strong
 // one, clearly on gravel. The R32 is a strong one from the factory. It holds there, straightens when the steering is let go, and a tap does not start it.
 const factoryFour=tuned(factory,{...stock(),pilnpiedzina:true}),strong=tuned(factory,{...stock(),hibrids:true,lielsprauslas:true,stage2:40,pilnpiedzina:true});
 for(const [spec,type,low,high] of (own==='golf'?[[factoryFour,0,2,16],[both,0,2,16],[strong,0,7,16],[factoryFour,1,14,80],[strong,1,18,91]]:[[factoryFour,0,0,9],[both,0,2,12],[strong,0,7,16],[factoryFour,1,14,50],[strong,1,18,91]]))for(const kmh of [40,58,80]){
  const c=go(spec,kmh,type,false)[2],what=peak(spec).ps.toFixed(0)+' PS, ground '+type+', '+kmh+' km/h: ';let most=0;
  for(let i=0;i<500;i++){move(c,.01,{...keys,right:true},type,0,spec);most=Math.max(most,Math.abs(c.slip)*57.3)}
  t.diagnostic(what+'slides '+most.toFixed(0));assert.ok(most>low&&most<high,what+'slides '+most.toFixed(0));for(let i=0;i<300;i++)move(c,.01,keys,type,0,spec);assert.ok(Math.abs(c.slip)<.03,what+'still sideways');
  const tap=go(spec,kmh,type,false)[2];most=0;for(let i=0;i<400;i++){move(tap,.01,{...keys,right:i<25},type,0,spec);most=Math.max(most,Math.abs(tap.slip)*57.3)}
  assert.ok(most<8&&Math.abs(tap.slip)<.02,what+'a tap slides '+most.toFixed(0));
 }
 // Full throttle and full lock from a standstill on snow: the wheels spin and the engine revs out, with the factory engine in 1.3 s.
 for(const [spec,steps] of [[factoryFour,140],[strong,100]]){const c={speed:0,slip:0,steer:0,turn:0,dir:0};for(let i=0;i<steps;i++)move(c,.01,{...keys,right:true},0,0,spec,true);
  assert.ok(c.engine.rpm>spec.engine.limiter.cut*.8,'only '+c.engine.rpm.toFixed(0)+' rpm')}
 // And at speed he takes a lower gear for it: no labouring along sideways.
 {const c=go(strong,68,0,true)[2];for(let i=0;i<300;i++)move(c,.01,{...keys,right:true},0,0,strong,true);assert.ok(c.engine.rpm>strong.engine.limiter.cut*.75,'only '+c.engine.rpm.toFixed(0)+' rpm in the slide')}
 // On snow the throttle does bring the tail out, far with the key held, but it neither spins round nor stays out once the steering is let go.
 for(const spec of [tuned(factory,{...stock(),pilnpiedzina:true}),both])for(const kmh of [30,40,50,60,70,90]){
  const c=go(spec,kmh,0,true)[2],deg=()=>Math.abs(c.slip)*57.3;let most=0;
  for(let i=0;i<500;i++){move(c,.01,{...keys,right:true},0,0,spec,true);most=Math.max(most,deg())}
  assert.ok(most>20&&most<91,kmh+' km/h on snow slides '+most.toFixed(0)+' degrees');
  for(let i=0;i<500;i++){move(c,.01,{...keys,right:true},0,0,spec,true);assert.ok(deg()>5,kmh+' km/h: the slide does not hold, '+deg().toFixed(0))}
  for(let i=0;i<400;i++)move(c,.01,keys,0,0,spec,true);assert.ok(deg()<3,kmh+' km/h: still sideways '+deg().toFixed(0));
 }
 // A tap of the steering on a straight does not start a slide.
 for(const spec of [front,both])for(const kmh of [50,90,110]){
  const c=go(spec,kmh,0,true)[2];let most=0;for(let i=0;i<500;i++){move(c,.01,{...keys,right:i<25},0,0,spec,true);most=Math.max(most,Math.abs(c.slip))}
  assert.ok(most<.15&&Math.abs(c.slip)<.02,kmh+' km/h: a tap slides '+(most*57.3).toFixed(0));
 }
 // On gravel the handbrake starts a slide and the throttle holds it.
 {const c=go(both,45,1,false)[2];let sum=0;for(let i=0;i<500;i++){const s=-c.slip*57.3;move(c,.01,{...keys,forward:i>=60,hand:i<60,right:i<60||s<20,left:i>=60&&s>32},1,0,both);if(i>=200)sum+=s/300}
  t.diagnostic('gravel, held after the handbrake: '+sum.toFixed(0)+' degrees');assert.ok(sum>14&&sum<30,'gravel '+sum.toFixed(0))}
 // The coupling opens for the handbrake and the brakes: the rear still comes round, and it stops straight.
 const swing=go(both,50,0,true)[2];for(let i=0;i<80;i++)move(swing,.01,{...keys,forward:false,right:true,hand:true},0,0,both,true);assert.ok(Math.abs(swing.slip)>.2&&swing.phys.joined===0);
 const stop=go(both,90,0,false)[2];for(let i=0;i<600;i++)move(stop,.01,{...keys,forward:false,back:i<250},0,0,both);assert.ok(Math.abs(stop.slip)<.05&&Math.abs(stop.speed)<3);
});
test('Every upgrade is felt in power, torque and acceleration',()=>{
 for(const id in specs){
  // Up to 100 km/h the tyres of the Golf R32, the 335d, the M4 and the G63 are the limit, not their engines, so they are timed further.
  const to=id==='golf'||id==='e90'||id==='m4'||id==='m5e60'||id==='g63'||id==='c5'||id==='gc8'?160:100,spec=specs[id],base=peak(spec),slow=sprint(spec,to);
  for(const [t,want] of [[{...stock(),turbo:true},.07],[{...stock(),sprauslas:true},.05],[{...stock(),ecu:8},.08],[{turbo:true,sprauslas:true,ecu:15},.27]]){
   const p=peak(tuned(spec,t)),expected=id==='civic'&&t.turbo?want+.78:want;
   assert.ok(Math.abs(gain(t,spec)-expected)<1e-9&&Math.abs(p.kw/base.kw-1-expected)<.001&&Math.abs(p.nm/base.nm-1-expected)<.002,id+JSON.stringify(t));
   assert.ok(sprint(tuned(spec,t),to)<slow-.05,id+' is quicker');
  }
 }
 assert.equal(tuned(bmw,stock()),tuned(bmw,stock()),'the same tune is one object');
});
const big=kind=>eights.includes(kind)?'kompresors':kind==='m5e60'?'sadale':'hibrids';
test('The bigger parts take the place of the smaller ones, wake later and stay with their car',t=>{
 let text=null;const c=rich({save:s=>text=s});
 assert.equal(c.buy('golf','turbo'),'ok');assert.equal(c.buy('golf','hibrids'),'ok');assert.equal(gain(c.car('golf')),parts.hibrids.gain,'they do not add up');
 assert.equal(c.buy('golf','lielsprauslas'),'ok');const money=c.state.money;assert.equal(c.buy('golf','sprauslas'),'have','no use for the small ones now');assert.equal(c.state.money,money);
 assert.equal(c.buy('cls500','hibrids'),'none');
 const back=career({saved:text});for(const id of Object.keys(tanks))assert.ok(back.car(id).hibrids===(id==='golf')&&back.car(id).lielsprauslas===(id==='golf'),id);
 assert.ok(!career({saved:'{"cars":{"cls500":{"hibrids":true},"bmw":{"hibrids":1,"lielsprauslas":"x"}}}'}).car('cls500').hibrids&&missing('bmw',career({saved:'{"cars":{"bmw":{"hibrids":1,"lielsprauslas":"x"}}}'}).car('bmw')).length===2);
 for(const id in specs)if(id in tanks&&!eights.includes(id)&&id!=='m5e60'){
  const small=tuned(specs[id],{...stock(),turbo:true}),large=tuned(specs[id],{...stock(),hibrids:true}),at=(s,n)=>s.engine.torque.find(q=>q[0]===n)[1];
  assert.ok(peak(large).ps>peak(small).ps&&at(large,1300)<at(small,1300)&&large.engine.spool[1][1]>small.engine.spool[1][1],id);
  assert.ok(sprint(tuned(specs[id],{...stock(),hibrids:true,lielsprauslas:true}))<sprint(specs[id])-.1,id+' is quicker');
 }
});
test('Brake parts stay on the car and work together',()=>{
 let text=null;const c=rich({save:s=>text=s}),base=c.spec('golf').brakes;
 for(const part of ['bremzuDiski','kluci']){
  assert.equal(c.buy('golf',part),'ok');assert.equal(c.buy('golf',part),'have');
 }
 assert.equal(c.state.money,1e6-c.cost('golf',parts.kluci)-c.cost('golf',parts.bremzuDiski));
 const back=career({saved:text});
 assert.equal(back.spec('golf').brakes.force,base.force*1.16);
 assert.equal(back.spec('golf').brakes.hand,base.hand);
 for(const p of ['kluci','bremzuDiski'])assert.deepEqual(Object.keys(tanks).filter(k=>back.car(k)[p]),['golf']);
});
test('Brake balance: bought once, set for nothing, kept with its car, and felt in every car',()=>{
 let text=null;const c=rich({save:s=>text=s}),front=specs.golf.brakes.front;
 assert.equal(c.balance('golf',5),null,'not without the part');assert.equal(c.buy('golf','balanss'),'ok');assert.equal(c.state.money,1e6-c.cost('golf',parts.balanss));
 assert.deepEqual(c.spec('golf').brakes,specs.golf.brakes,'as from the factory until it is moved');
 assert.equal(c.balance('golf',-99),-10);assert.equal(c.balance('golf',-6),-6);assert.equal(c.state.money,1e6-c.cost('golf',parts.balanss));
 const back=career({saved:text});assert.ok(Math.abs(back.spec('golf').brakes.front-front+.06)<1e-9);assert.equal(back.spec('golf').brakes.force,specs.golf.brakes.force);
 assert.deepEqual(Object.keys(tanks).filter(k=>back.car(k).balanss||back.car(k).balansa),['golf']);
 for(const [balanss,balansa] of [[false,5],[true,11],[true,'5'],[true,1.5]])assert.equal(career({saved:JSON.stringify({cars:{golf:{balanss,balansa}}})}).car('golf').balansa,0);
 const brake=(spec,right)=>{const c={speed:100/3.6,slip:0,steer:0,turn:0,dir:0};let m=0,turned=0,slip=0;for(let i=0;c.speed>.2&&i<4000;i++){turned+=move(c,.01,{...keys,forward:false,back:true,right},0,0,spec);m+=c.speed*.01;if(c.speed>3)slip=Math.max(slip,Math.abs(c.slip))}return {m,turned:Math.abs(turned),slip}};
 for(const id in tanks)for(const more of [false,true]){
  const [rear,plain,nose]=[-10,0,10].map(balansa=>tuned(specs[id],{...stock(),kluci:more,bremzuDiski:more,balanss:true,balansa})),[r,p,n]=[rear,plain,nose].map(s=>brake(s,true));
  assert.ok(r.turned>p.turned*1.05&&n.turned<p.turned*.98,id+' turns '+[r.turned,p.turned,n.turned]);assert.ok(r.slip<.8,id+' does not spin '+r.slip);
  const [a,b,d]=[rear,plain,nose].map(s=>brake(s,false).m);assert.ok(a>b&&d>b&&a<b*1.25&&d<b*1.25,id+' stops '+[a,b,d]);
 }
});
test('Without ABS the pedal locks the wheels: the car stops later and does not answer the steering',t=>{
 for(const id in tanks){
  const go=(abs,right=false,snow=false)=>{const c={speed:90/3.6,slip:0,steer:0,turn:0,dir:0};let m=0,x=0,dir=0,locked=0,lamp=false;for(let i=0;c.speed>.3&&i<4000;i++){dir+=move(c,.01,{...keys,forward:false,back:true,right,abs},0,0,specs[id],snow);m+=c.speed*.01;x+=Math.sin(dir+c.slip)*c.speed*.01;lamp||=!!c.abs;if(c.speed>5&&c.phys.wf<1)locked++}return {m,x:Math.abs(x),locked,lamp}};
  const [on,off,bend,straight,ice,slide]=[go(true),go(false),go(true,true),go(false,true),go(true,false,true),go(false,false,true)];
  t.diagnostic(`${id} 90-0: ${on.m.toFixed(1)} -> ${off.m.toFixed(1)} m, sideways ${bend.x.toFixed(1)} -> ${straight.x.toFixed(1)} m, snow ${ice.m.toFixed(1)} -> ${slide.m.toFixed(1)} m`);
  assert.deepEqual(go(undefined,true),bend,id+': the others keep it');
  assert.ok(off.locked>20&&!off.lamp&&on.locked===0&&on.lamp,id+' '+JSON.stringify([on,off]));assert.ok(off.m>on.m&&Math.abs(slide.m/ice.m-1)<.15&&straight.x<bend.x*.6,id+' '+JSON.stringify([on,off,bend,straight,ice,slide]));
 }
});
test('Weight and suspension: lighter is quicker, stiffer corners harder, and both stay with their car',t=>{
 let text=null;const c=rich({save:s=>text=s}),kg=['salons','kausi','stikli','karbons'],stiff=['atsperes','amortizatori','stabilizatori'];
 for(const p of [...kg,...stiff])assert.equal(c.buy('golf',p),'ok',p);
 assert.equal(c.buy('golf','salons'),'have');const other=rich();other.buy('golf','amortizatori');assert.equal(other.buy('golf','atsperes'),'have','no use for the springs now');
 const back=career({saved:text});for(const p of [...kg,...stiff])assert.deepEqual(Object.keys(tanks).filter(k=>back.car(k)[p]),['golf'],p);
 assert.ok(!career({saved:'{"cars":{"golf":{"salons":1,"atsperes":"x"}}}'}).car('golf').salons,'only a real yes counts');
 const set=list=>({...stock(),...Object.fromEntries(list.map(p=>[p,true]))});
 const corner=spec=>{const c={speed:22,slip:0,steer:0,turn:0,dir:0};let g=0,n=0;for(let i=0;i<300;i++){move(c,.01,{...keys,right:true},0,0,spec);if(i>=60&&i<160){g+=Math.abs(c.phys.ay)/9.81;n++}}return g/n};
 for(const id in specs)if(id in tanks){
  // The M4, the 335d and the G63 are held back by their tyres up to 100 km/h, not by their weight: there they gain only a little.
  const to=id==='m4'||id==='e90'||id==='g63'||id==='c5'||id==='gc8'?160:100,plain=tuned(specs[id],stock()),light=tuned(specs[id],set(kg)),low=tuned(specs[id],set(stiff));
  assert.equal(plain.mass.kg-light.mass.kg,120,id);assert.ok(peak(light).ps===peak(plain).ps&&sprint(light,to)<sprint(plain,to)-.1&&sprint(light)<sprint(plain)-.02,id+' is quicker');
  const a=corner(plain),b=corner(low);assert.ok(b>a*1.01&&b<a*1.12,id+' corners at '+a.toFixed(3)+' and '+b.toFixed(3)+' g');
  assert.deepEqual(tuned(specs[id],set(['atsperes','amortizatori'])).suspension,tuned(specs[id],set(['amortizatori'])).suspension,'the bigger part counts alone');
  assert.ok(tuned(specs[id],{...set(stiff),trases:true,riepas:'trases'}).tyre.on.dry[0]>1.16,'on top of the tyres');
 }
});
test('Less weight grips better on asphalt, gravel and clay in every car, the lighter the more, and bosses do not get it',()=>{
 const off={salons:true,kausi:true,stikli:true,karbons:true},more=k=>tuned(specs[k],{...stock(),...off}).tyre.on.dry;
 for(const k of Object.keys(tanks)){const d=more(k);assert.ok(d[0]>1.005&&d[0]<1.06&&d[1]===d[0]&&d[2]===1,k+' '+d)}
 assert.ok(more('twingo')[0]>more('golf')[0]&&more('golf')[0]>more('m4')[0]);
 const both=tuned(specs.golf,{...stock(),...off,sporta:true,riepas:'sporta'}).tyre.on.dry;assert.ok(Math.abs(both[0]-tyres.sporta.dry[0]*more('golf')[0])<1e-9,'with the tyres');
 assert.equal(tuned(specs.golf,stock()).tyre.on,undefined);
});
test('Suspension on loose ground and the anti-roll bars: set for nothing, kept with the car, felt in every car',()=>{
 let text=null;const c=rich({save:s=>text=s});
 assert.equal(c.bars('golf',5),null,'not without the part');assert.equal(c.buy('golf','stabilizatori'),'ok');const {money}=c.state;
 assert.deepEqual(c.spec('golf').tyre.balance,specs.golf.tyre.balance,'as from the factory until they are set');
 assert.equal(c.bars('golf',-99),-10);assert.equal(c.bars('golf',-6),-6);assert.equal(c.state.money,money);
 const back=career({saved:text});assert.equal(back.car('golf').sanslide,-6);assert.deepEqual(Object.keys(tanks).filter(k=>back.car(k).sanslide),['golf']);
 const [front,rear]=back.spec('golf').tyre.balance;assert.ok(front>specs.golf.tyre.balance[0]&&rear<specs.golf.tyre.balance[1]);
 for(const [stabilizatori,sanslide] of [[false,5],[true,11],[true,'5'],[true,1.5]])assert.equal(career({saved:JSON.stringify({cars:{golf:{stabilizatori,sanslide}}})}).car('golf').sanslide,0);
 const bend=(spec,type)=>{const c={speed:18,slip:0,steer:0,turn:0,dir:0};let pull=0,slip=0;for(let i=0;i<200;i++){const was=c.slip,turned=move(c,.01,{...keys,forward:.3,right:true},type,0,spec);pull+=(turned+c.slip-was)*c.speed;slip=Math.max(slip,Math.abs(c.slip))}return {pull:Math.abs(pull),slip}};
 for(const id in tanks){
  const with_=t=>tuned(specs[id],{...stock(),...t}),low={amortizatori:true,stabilizatori:true};
  for(const type of [1,4])assert.ok(bend(with_(low),type).pull>bend(with_({}),type).pull*1.03,id+' holds better on '+type);
  for(const type of [0,1,4]){const [tail,even,nose]=[-10,0,10].map(sanslide=>bend(with_({...low,sanslide}),type).slip);assert.ok(tail>even&&even>nose,id+' on '+type+' slides '+[tail,even,nose])}
  assert.deepEqual(with_({sanslide:8}).tyre.balance,specs[id].tyre.balance,'nothing without the bars');
 }
});
test('Stage 2 needs both big parts, gives a whole engine 38 to 44 per cent by luck alone and never stacks',()=>{
 // The luck is given here, so each run is the same: the worst Stage 2 first, then the best in its place.
 let text=null,luck=0;
 for(const id of collection){
  luck=0;const c=rich({save:s=>text=s,random:()=>luck}),t=c.car(id);
  assert.equal(c.stage2(id).result,'none');c.buy(id,big(id));assert.equal(c.stage2(id).result,'none');
  const other=rich();other.buy(id,'lielsprauslas');assert.equal(other.stage2(id).result,'none');
  c.buy(id,'lielsprauslas');assert.deepEqual(missing(id,t),[]);
  t.ecu=12;const money=c.state.money,mood=c.state.mood,r=c.stage2(id),own=(id==='civic'?2.14:id==='m5e60'?specs.m5e60.sadale.gain:parts[big(id)].gain)+parts.lielsprauslas.gain;
  assert.ok(r.result==='ok'&&r.n===stage2.whole[0]&&r.before===12&&t.ecu===0&&t.stage2===r.n&&c.state.money===money-c.cost(id,stage2)&&c.state.mood===mood,id);
  assert.ok(Math.abs(gain(t,specs[id])-own-r.n/100)<1e-9,'the Stage 1 is gone');
  const back=career({saved:text});assert.equal(back.car(id).stage2,r.n);assert.ok(Object.keys(tanks).every(k=>k===id||!back.car(k).stage2),'only this car');
  assert.ok(Math.abs(peak(c.spec(id)).ps/peak(specs[id]).ps-1-own-r.n/100)<.002,'the engine has it');
  assert.ok(sprint(c.spec(id))<sprint(specs[id]),id+' is quicker');
  luck=1-1e-9;const again=c.stage2(id);assert.ok(again.n===stage2.whole[1]&&again.before===r.n&&Math.abs(gain(t,specs[id])-own-again.n/100)<1e-9,'a new one replaces it');
  // A Stage 1 afterwards replaces it too, and is what it always was.
  let one;do{c.state.busy=0;one=c.remap(id)}while(one.result!=='ok');
  assert.ok(one.n>=8&&one.n<=14&&one.before===again.n&&t.stage2===0&&t.ecu===one.n);
 }
 const c=rich(),count={};c.buy('bmw','hibrids');c.buy('bmw','lielsprauslas');
 for(let i=0;i<16000;i++){c.state.money=1e5;c.state.mood=i%2;c.car('bmw').shape=i%100;const r=c.stage2('bmw');count[r.n]=(count[r.n]||0)+1;assert.ok(gatis.stage2(r.n).includes(r.say)&&r.say.length>9)}
 assert.deepEqual(Object.keys(count).map(Number),Array.from({length:7},(_,i)=>38+i));assert.ok(Object.values(count).every(n=>n>2000&&n<2600),'all as likely '+JSON.stringify(count));
 c.state.money=c.cost('bmw',stage2)-1;const n=c.car('bmw').stage2;assert.equal(c.stage2('bmw').result,'money');c.state.money=1e5;c.state.busy=20;assert.ok(c.stage2('bmw').result==='busy'&&c.state.money===1e5&&c.car('bmw').stage2===n);
 // A tampered or half-equipped save.
 const load=o=>career({saved:JSON.stringify({cars:{bmw:o}})}).car('bmw');
 for(const v of [29,46,900,31.5,'40',null])assert.ok(load({hibrids:true,lielsprauslas:true,stage2:v,ecu:9}).stage2===0&&load({hibrids:true,lielsprauslas:true,stage2:v,ecu:9}).ecu===9);
 assert.equal(load({hibrids:true,stage2:40}).stage2,0);assert.deepEqual([load({hibrids:true,lielsprauslas:true,stage2:40,ecu:9})].map(t=>[t.stage2,t.ecu])[0],[40,0]);
});
test('Every Stage 2 there is makes every car quicker, whatever the time step',()=>{
 // The slipping clutch used to throw the wheels past the engine and tear them back, so an M4 with 42 per cent was slower than from the factory.
 for(const dt of [.01,1/60])for(const id of collection){
  const plain=sprint(specs[id],100,dt),times=[];
  for(let n=stage2.low;n<=stage2.high;n++){const t=sprint(tuned(specs[id],{...stock(),[big(id)]:true,lielsprauslas:true,stage2:n}),100,dt);times.push(t);assert.ok(t<plain-.05,id+' with '+n+' per cent: '+t.toFixed(2)+' s, from the factory '+plain.toFixed(2)+' s')}
  // Where the tyres are the limit more power changes nothing, but it is no lottery either.
  if(id==='m4'||id==='e90'||id==='g63')assert.ok(Math.max(...times)-Math.min(...times)<.05,id+' pulls away by luck: '+times.map(t=>t.toFixed(2)).join(' '));
 }
});
test('The prizes of the bosses never undo a Stage 2',()=>{
 const c=rich({random:()=>.1}),cars=['bmw','golf','e91','bora'];for(const k of cars){c.buy(k,'hibrids');c.buy(k,'lielsprauslas');assert.equal(c.stage2(k).result,'ok')}
 const before=cars.map(k=>c.car(k).stage2);for(const e of ladder){prove(c);beat(c,e.id);drawAll(c)}
 assert.deepEqual(cars.map(k=>c.car(k).stage2),before);assert.ok(cars.every(k=>c.car(k).ecu===0));
});
test('Gatis gives a whole engine 8 to 14 per cent, replaces the old map and is sometimes busy',()=>{
 const c=rich(),seen=new Set();let busy=0,total=0,last='';
 for(let i=0;i<20000;i++){
  const money=c.state.money=2000,before=c.car('bmw').ecu,r=c.remap('bmw');total++;
  if(r.result==='busy'){
   busy++;assert.ok(last!=='busy'&&gatis.busy.includes(r.say)&&c.state.money===money&&c.car('bmw').ecu===before&&c.state.busy>0&&c.state.busy<=90);
   assert.equal(c.remap('bmw').result,'busy');c.step(91,'bmw',null);
  }else{
   seen.add(r.n);assert.ok(r.before===before&&c.car('bmw').ecu===r.n&&c.state.money===money-c.cost('bmw',remap)&&r.say===gatis.remap(r.n));
   assert.ok(Math.abs(gain(c.car('bmw'))-r.n/100)<1e-9,'never stacks');
  }
  last=r.result;
 }
 assert.deepEqual([...seen].sort((a,b)=>a-b),Array.from({length:7},(_,i)=>i+8));
 assert.ok(busy/total>.1&&busy/total<.3,'busy '+busy/total);
 const mean=shape=>{const c=rich();let sum=0,n=0;for(let i=0;i<4000;i++){c.state.money=2000;c.state.busy=0;c.car('golf').shape=shape;const r=c.remap('golf');if(r.n){sum+=r.n;n++}}return sum/n};
 assert.ok(mean(100)>mean(0)+.4,'a car in good shape does better');
 assert.deepEqual([1,7,8,10,11,12,13,14].map(n=>gatis.remap(n).slice(0,12)),['Šodien kaut ','Šodien kaut ','Nu tagad jau','Nu tagad jau','Šodien man l','Šodien man l','Bļāviens, ši','Bļāviens, ši']);
});
test('Fuel is burnt by driving, faster with a keen remap, and can always be had',()=>{
 for(const id in tanks){
  const minute=t=>{const c={speed:0,slip:0,steer:0,turn:0,dir:0},spec=tuned(specs[id],t);let l=0;for(let i=0;i<6000;i++){move(c,.01,keys,0,0,spec);l+=burn(.01,c.engine,spec,t)}return l};
  const plain=minute(stock()),keen=minute({turbo:true,sprauslas:true,ecu:15});
  // The petrol S4 and the 540i with their factory tanks are the thirstiest: about twelve minutes with the throttle wide open.
  // The police Superb pays for its 400 PS: about eight. The 335d gets 377 PS out of 61 litres: about ten. The M4 has 431 PS and 60 litres: about seven. So does the V10 of the M5 on its 70.
  // The Civic's turbo kit almost doubles output on a 45 litre tank, enough for nine minutes.
  // The G63 empties its 100 litres with 800 PS in six.
  assert.ok(keen>plain*(id==='gc8'||id==='golf'?1.14:1.2)&&tanks[id]/plain>(id==='gc8'?7.8:id==='c5'?6:id==='superb'?6.4:id==='m4'?5.3:id==='m5e60'?6.8:id==='g63'?5:id==='e90'?7.7:id==='s4'||id==='e39'?9.6:10.2)&&tanks[id]/keen>(id==='gc8'?6.1:id==='c5'?4.7:id==='civic'?7:id==='superb'?5.1:id==='m4'?4.2:id==='m5e60'?5.3:id==='g63'?4:id==='e90'?5.6:7.7),id+' '+plain.toFixed(1)+' '+keen.toFixed(1)+' l/min flat out');
 }
 const c=career(),t=c.car('golf');t.fuel=0;c.state.money=0;
 const weak={speed:0,slip:0,steer:0,turn:0,dir:0};for(let i=0;i<3000;i++)move(weak,.01,keys,0,0,c.spec('golf'));
 assert.ok(weak.speed>5&&sprint(c.spec('golf'))>sprint(specs.golf)*3,'crawls on an empty tank');
 assert.equal(c.refuel('golf').result,'credit');assert.equal(t.fuel,10);assert.equal(c.refuel('golf').result,'money');
 c.state.money=20;const offer=c.fuelOffer('golf');assert.equal(t.fuel,10);assert.equal(c.state.money,20);
 const r=c.refuel('golf');assert.deepEqual(r,offer);assert.ok(r.cost<=20&&c.state.money===0&&t.fuel>21);
 c.state.money=500;c.refuel('golf');assert.equal(t.fuel,tanks.golf);assert.equal(c.refuel('golf').result,'have');
});
test('Smoke: more with upgrades, most during spool and at the limiter',()=>{
 const full={turbo:true,sprauslas:true,ecu:15},spool={rpm:1900,boost:.2,load:.6,throttle:1},pull={rpm:3000,boost:1.4,load:1,throttle:1};
 for(const e of [spool,pull,{...pull,rpm:4700,limiting:true}])assert.ok(soot(e,bmw,full)>soot(e,bmw,stock())*2);
 assert.ok(soot(spool,bmw,full)>soot(pull,bmw,full)*2&&soot({...pull,rpm:4700,limiting:true},bmw,full)>soot(pull,bmw,full)*2);
 assert.equal(soot({rpm:800,boost:0,load:0,throttle:0},bmw,full),0);assert.equal(soot(null,null,null),0);
});
test('The dyno measures what the engine has',()=>{
 for(const id in specs)for(const t of [stock(),{turbo:true,sprauslas:true,ecu:11}]){
  const spec=tuned(specs[id],t),p=peak(spec),run=dyno(spec),events=[];let n=0;
  while(run.step(.01)&&n++<3000)events.push(...run.engine.events.splice(0));
  assert.ok(n<2000&&Math.abs(run.ps/p.ps-1)<.01&&Math.abs(run.nm/p.nm-1)<.01,id+' '+run.ps+' '+p.ps);
  assert.ok(run.points.length>100&&run.points.every((q,i)=>q.every(Number.isFinite)&&(!i||q[0]>run.points[i-1][0]))&&(spec.engine.limiter.soft?!events.length:events.length>8),'graph and fuel cut');
 }
 for(const g of [0,.08,.15,.27])assert.ok(gatis.dyno(g).length>1);
});
test('Progress survives a restart, damaged storage does not break the game',()=>{
 let text=null;const c=career({save:s=>text=s});c.state.money=5000;prove(c);c.finish('arvids',true,70);c.buy('bmw','turbo');c.car('bmw').ecu=0;while(!c.car('bmw').ecu){c.state.busy=0;c.remap('bmw')}
 c.step(9,'bmw',{rpm:3000,load:1});
 const d=career({saved:text});assert.deepEqual(d.state,c.state);
 for(const saved of ['','{','null','[]','5','{"money":-5,"beaten":99,"cars":{"bmw":{"ecu":900,"fuel":"x"}},"hour":1e9}']){
  const s=career({saved}).state;assert.ok(s.money>=0&&s.beaten<=ladder.length&&s.cars.bmw.ecu<=15&&s.cars.bmw.fuel===63&&s.hour<24,saved);
 }
});
test('The last dyno run is kept for each car, a damaged one is dropped',()=>{
 let text=null;const c=career({save:s=>text=s}),run=dyno(c.spec('bmw'));
 while(run.step(.01));
 assert.equal(c.car('bmw').run,null);c.measured('bmw',run);c.measured('nav',run);
 const kept=c.car('bmw').run,p=peak(bmw);
 assert.ok(kept.points.length===40&&Math.abs(kept.ps-p.ps)<2&&Math.abs(kept.nm-p.nm)<3&&c.car('golf').run===null);
 assert.ok(kept.points[0][0]<1400&&kept.points.at(-1)[0]>4700&&JSON.stringify(kept).length<900,'the whole sweep in little room');
 assert.deepEqual(career({saved:text}).state,c.state);
 const again=dyno(c.spec('bmw'));while(again.step(.01));
 assert.ok(Math.round(again.ps)===kept.ps&&Math.round(again.nm)===kept.nm,'no change without a new tune');
 const good=[[1300,20,150],[2000,60,300]];
 for(const bad of [5,[],{},{ps:200,nm:400},{ps:200,nm:400,points:[]},{ps:'200',nm:400,points:good},{ps:200,nm:1e9,points:good},{ps:200,nm:400,points:[good[1],good[0]]},
  {ps:200,nm:400,points:[good[0],[2000,null,3]]},{ps:200,nm:400,points:[good[0],5]},{ps:200,nm:400,points:Array.from({length:500},(_,i)=>[1000+i,1,1])}])
  assert.equal(career({saved:JSON.stringify({cars:{bmw:{run:bad}}})}).car('bmw').run,null,JSON.stringify(bad)?.slice(0,60));
 assert.ok(career({saved:JSON.stringify({cars:{bmw:{run:{ps:200,nm:400,points:good}}}})}).car('bmw').run);
});
test('Drifts pay a little, less each time, and never as well as racing',()=>{
 const c=career(),money=c.state.money;
 assert.equal(c.drift('bmw',840),12);assert.equal(c.state.money,money+12);
 assert.equal(c.drift('nav',5000),0);assert.equal(c.drift('golf',60),0);assert.equal(c.drift('bmw',NaN),0);
 const d=career();let last=Infinity,sum=0;
 for(let i=0;i<500;i++){const pay=d.drift('golf',1e6);assert.ok(Number.isInteger(pay)&&pay<=last&&pay<=DRIFT.most);last=pay;sum+=pay}
 assert.ok(sum>100&&sum<=DRIFT.day&&last===0,'a day of drifting '+sum);
 // The cheapest repeated win takes minutes, a day of the game is 24 of them.
 assert.ok(sum<Math.min(...events.map(e=>e.again))&&DRIFT.most<Math.min(...events.filter(e=>!e.boss).map(e=>e.lost)),'racing pays better');
 d.step(DAY*.7,'golf',null);assert.ok(d.state.hour<10&&d.drift('golf',1e6)===DRIFT.most,'a new day starts afresh');
 assert.equal(career({saved:'{"drift":1e9}'}).drift('bmw',1e6),0);assert.equal(career({saved:'{"drift":"x"}'}).drift('bmw',1e6),DRIFT.most);
});

test('“Ašās riepas”: every set costs once, is swapped for free, belongs to one car and only adds grip',()=>{
 let text='';const c=career({save:s=>text=s}),again=()=>career({saved:text}),{sporta,trases,radzes}=tyres;
 c.state.money=sporta.price-1;assert.equal(c.buyTyres('golf3','sporta'),'money');assert.ok(!c.car('golf3').sporta&&c.spec('golf3')===tuned(specs.golf3,stock()),'nothing for free');
 c.state.money=sporta.price+trases.price+radzes.price;
 assert.equal(c.wearTyres('golf3','trases'),false,'not his yet');
 assert.equal(c.buyTyres('golf3','sporta'),'ok');assert.equal(c.buyTyres('golf3','sporta'),'have');assert.equal(c.car('golf3').riepas,'sporta','fitted at once');
 assert.equal(c.buyTyres('golf3','trases'),'ok');assert.equal(c.buyTyres('golf3','radzes'),'ok');assert.ok(c.state.money===0&&c.car('golf3').riepas==='trases','the studs leave the summer set alone');
 assert.ok(c.wearTyres('golf3','sporta')&&!c.wearTyres('golf3','sporta')&&!c.wearTyres('golf3','radzes')&&c.state.money===0);assert.equal(again().car('golf3').riepas,'sporta','survives a restart');
 // For one race he may leave the studs off: nothing of that is saved, and everything else on the car stays as it is.
 const studded=c.spec('golf3');c.unshod('golf3');const plain=c.spec('golf3');assert.ok(studded.tyre.on.snow&&!plain.tyre.on.snow&&plain.tyre.on.dry);assert.equal(c.spec('golf3'),plain,'the same object in every frame');
 c.car('golf3').ecu=10;assert.ok(c.spec('golf3').engine.torque[2][1]>plain.engine.torque[2][1],'a new part still tells');c.car('golf3').ecu=0;assert.ok(c.car('golf3').radzes&&again().car('golf3').radzes);c.unshod(null);assert.ok(c.spec('golf3').tyre.on.snow);
 // To the ice of E.Z he gets studs: nothing of that is saved, and after it the car has what it came on.
 const d=career(),own=d.spec('golf3'),before=JSON.stringify(d.state);assert.ok(!own.tyre.on?.snow);d.lendStuds('golf3');const lent=d.spec('golf3');
 assert.ok(lent.tyre.on.snow&&d.spec('golf3')===lent,'the same object in every frame');assert.ok(!d.car('golf3').radzes&&JSON.stringify(d.state)===before,'not his');
 d.unshod('golf3');assert.ok(d.spec('golf3').tyre.on.snow,'whatever he has said before');d.unshod(null);d.lendStuds(null);assert.equal(d.spec('golf3'),own);
 assert.ok(c.wearTyres('golf3')&&again().car('golf3').riepas===null&&again().car('golf3').trases&&again().car('golf3').radzes,'the factory set, the others wait on the shelf');
 // Whoever finds a set in a broken save does not get it.
 const odd=career({saved:JSON.stringify({version:3,cars:{golf3:{riepas:'trases',sporta:1},bora:{riepas:'radzes',radzes:true}}})});
 assert.ok(odd.car('golf3').riepas===null&&!odd.car('golf3').sporta&&odd.car('bora').riepas===null&&odd.car('bora').radzes);
 assert.equal(rich().buyTyres('nav','sporta'),'none');
 for(const id in tanks){
  const one=rich();for(const set in tyres)assert.equal(one.buyTyres(id,set),'ok');
  for(const other in tanks)if(other!==id&&one.car(other))assert.ok(!one.car(other).riepas&&!one.car(other).radzes,other);
 }
});
test('Better tyres stop sooner and corner faster on asphalt, studs do it only in winter, and the engine gains nothing',t=>{
 const stop=(spec,type,snow,from)=>{const c={speed:from/3.6,slip:0,steer:0,turn:0,dir:0};let m=0;for(let i=0;c.speed>.2&&i<4000;i++){move(c,.01,{...keys,forward:false,back:true},type,0,spec,snow);m+=c.speed*.01}return m};
 const corner=(spec,type,snow)=>{const c={speed:70/3.6,slip:0,steer:0,turn:0,dir:0};let turned=0;for(let i=0;i<150;i++){move(c,.01,{...keys,forward:false,right:true},type,0,spec,snow);turned+=Math.abs(c.turn)*.01}return turned};
 for(const id in tanks){
  const of=o=>tuned(specs[id],{...stock(),...o}),plain=of({}),sport=of({sporta:true,riepas:'sporta'}),slick=of({trases:true,riepas:'trases'}),studs=of({radzes:true});
  const [factory,pads,discs,both]=[plain,of({kluci:true}),of({bremzuDiski:true}),of({kluci:true,bremzuDiski:true})].map(s=>stop(s,0,false,100));
  assert.ok(factory>pads&&pads>discs&&discs>both&&both<factory*.9,id+' brakes '+[factory,pads,discs,both]);
  assert.equal(peak(slick).kw,peak(plain).kw,id);
  const [a,b,c,d]=[plain,sport,slick,studs].map(s=>stop(s,0,false,100));t.diagnostic(`${id} 100-0: ${a.toFixed(1)} -> ${b.toFixed(1)} -> ${c.toFixed(1)} m`);
  assert.ok(b<a-1.5&&c<b-.3&&d===a,id+' asphalt '+[a,b,c,d]);
  assert.ok(corner(sport,0,false)>corner(plain,0,false)&&corner(slick,0,false)>corner(plain,0,false)&&corner(studs,0,false)===corner(plain,0,false),id+' corner');
  assert.equal(stop(slick,1,false,60),stop(plain,1,false,60),id+' semi-slicks are nothing special on gravel');
  const [e,f,g]=[plain,slick,studs].map(s=>stop(s,0,true,50));assert.ok(f===e&&g<e*.9,id+' snow '+[e,f,g]);
  const [h,i]=[plain,studs].map(s=>stop(s,3,true,30));assert.ok(i<h*.85,id+' ice '+[h,i]);
 }
});
test('The paint shop: rust grows with the road, is cut out for money, and a colour belongs to one car',()=>{
 let text='';const c=career({saved:'{"money":2000}',save:t=>text=t}),t=c.car('golf3t');
 assert.equal(t.rusa,25);assert.equal(c.car('golf').rusa,45);assert.equal(c.look('golf3t').color,undefined);
 c.corrode('golf3t',10000,false);const dry=t.rusa-25;c.corrode('golf3t',10000,true);assert.ok(Math.abs(dry-4)<1e-9&&Math.abs(t.rusa-41)<1e-9);
 assert.equal(c.rustCost('golf3t'),41*6);assert.equal(c.derust('golf3t'),'ok');assert.equal(c.state.money,2000-246);assert.equal(c.derust('golf3t'),'have');assert.equal(c.look('golf3t').rust,0);
 assert.equal(c.respray('golf3t','roza'),'ok');assert.equal(c.respray('golf3t','roza'),'have');assert.equal(c.respray('golf3t','nav'),'none');assert.equal(c.state.money,2000-546);
 // A mixed colour is an id like the others: it is saved, and the server lets it through to the other players.
 const own=mixedId('#1fA0c9');assert.equal(paintOf(own).color,'#1fa0c9');assert.equal(cleanLook([own,0])[0],own);assert.equal(paintOf('rgbabcdeq'),undefined);
 {const m=career({saved:'{"money":300}',save:t=>text=t});assert.equal(m.respray('golf3t',own),'ok');assert.equal(career({saved:text}).look('golf3t').color,'#1fa0c9')}
 assert.match(c.look('golf3t').color,/^#/);assert.equal(c.look('golf').color,undefined);assert.equal(c.respray('bmw','zelts'),'ok');
 assert.deepEqual(career({saved:text}).state,c.state);assert.equal(c.respray('golf3t',null),'ok');assert.equal(c.look('golf3t').color,undefined);
 // Once repaired it stays so, also after loading and in winter. Another car goes on rusting.
 c.corrode('golf3t',1e9,true);assert.equal(t.rusa,0);assert.equal(c.rustCost('golf3t'),0);
 const later=career({saved:text});later.corrode('golf3t',1e9,true);assert.equal(later.look('golf3t').rust,0);
 const repaired=career({saved:'{"cars":{"golf3t":{"rusa":12},"golf":{"rusa":60}}}'});assert.equal(repaired.look('golf3t').rust,0,'repaired before that was remembered');assert.equal(repaired.look('golf').rust,.6);
 c.corrode('golf',1e9,true);assert.equal(c.car('golf').rusa,100);c.state.money=10;assert.equal(c.derust('golf'),'money');assert.equal(c.respray('golf','melns'),'money');
 const bad=career({saved:'{"cars":{"golf3t":{"krasa":"<b>","rusa":900}}}'}).car('golf3t');assert.ok(bad.krasa===null&&bad.rusa===100);
});

test('The rotten Passat: repaired today, rusted through again after one day, whichever car is driven',()=>{
 let text='';const c=career({saved:'{"version":4,"money":9000,"story":2,"beaten":1,"owned":["b6"]}',save:t=>text=t}),t=c.car('b6'),near=(a,b)=>assert.ok(Math.abs(a-b)<.01,a+' '+b);
 const drive=(c,kind,seconds)=>{const through=[];for(let i=0;i<seconds*20;i++)through.push(...c.step(.05,kind,null));return through};
 assert.ok(c.owns('b6')&&c.rustsBack('b6')&&!c.rustsBack('golf3t'));assert.equal(t.rusa,100);assert.equal(c.look('b6').rust,1);assert.equal(c.rustCost('b6'),600);
 assert.deepEqual(drive(c,'b6',30),[],'it was through already');
 assert.equal(c.derust('golf3t'),'ok');assert.equal(c.derust('b6'),'ok');assert.ok(t.rusa===0&&t.bezrusas===false);assert.equal(c.look('b6').rust,0);assert.equal(c.derust('b6'),'have');
 // Stored right after the repair it is clean, but goes on rusting.
 assert.deepEqual(career({saved:text}).state,c.state);const fresh=career({saved:text});assert.equal(fresh.look('b6').rust,0);assert.deepEqual(drive(fresh,'b6',DAY),['b6']);assert.equal(fresh.car('b6').rusa,100);
 c.corrode('b6',1e9,true);assert.equal(t.rusa,0,'the kilometres add nothing, only the time');
 assert.deepEqual(drive(c,'golf3',DAY/2),[]);near(t.rusa,50);c.flush();
 const later=career({saved:text});near(later.car('b6').rusa,50);assert.equal(later.car('b6').bezrusas,false);
 assert.deepEqual(drive(later,'b6',DAY/2-5),[]);assert.ok(later.car('b6').rusa<100);assert.deepEqual(drive(later,'b6',10),['b6'],'told once');assert.equal(later.car('b6').rusa,100);assert.deepEqual(drive(later,'b6',DAY),[]);
 later.corrode('golf3t',1e9,true);assert.equal(later.car('golf3t').rusa,0,'the others stay repaired');
 // Waiting for the night is time as well. The old marks of a save cannot stop it either.
 later.derust('b6');later.state.hour=10;assert.deepEqual(later.wait(22),[]);near(later.car('b6').rusa,50);assert.equal(later.state.hour,22);
 assert.equal(career({saved:'{"cars":{"b6":{"rusa":12,"bezrusas":true}}}'}).car('b6').rusa,12);assert.equal(career({saved:'{"cars":{"b6":{"rusa":"x"}}}'}).car('b6').rusa,100);
 // Nobody hears about one that is not his.
 assert.deepEqual(drive(career({saved:'{"cars":{"b6":{"rusa":99.9}}}'}),'golf3t',10),[]);
 for(const list of ['rotten','again','back'])assert.ok(shops.krasotava[list].length>1&&shops.krasotava[list].every(l=>l.length<80));
});

test('Neon is bought once for a car, then its colour changes free of charge',()=>{
 let text='';const c=career({saved:'{"money":1000}',save:t=>text=t});
 assert.equal(c.look('golf3').neon,undefined);assert.equal(c.light('golf3',null),'none');assert.equal(c.light('golf3','nav'),'none');
 const before=c.resale('golf3');assert.equal(c.light('golf3','zils'),'ok');assert.equal(c.state.money,600);assert.match(c.look('golf3').neon,/^#/);assert.ok(c.resale('golf3')>=before);
 assert.equal(c.light('golf3','zils'),'have');assert.equal(c.light('golf3','roza'),'ok');assert.equal(c.state.money,600);assert.equal(c.look('golf').neon,undefined);
 assert.deepEqual(career({saved:text}).state,c.state);
 assert.equal(c.light('golf3',null),'ok');assert.equal(c.look('golf3').neon,undefined);assert.equal(c.light('golf3','zals'),'ok');assert.equal(c.state.money,600);
 assert.equal(c.light('bmw','balts'),'ok');c.state.money=10;assert.equal(c.light('golf','zils'),'money');
 const bad=career({saved:'{"cars":{"golf3":{"neons":true,"neonkrasa":"<b>"},"golf":{"neonkrasa":"zils"}}}'});assert.ok(bad.car('golf3').neons&&bad.car('golf3').neonkrasa===null&&bad.car('golf').neonkrasa===null);
});

test('All rim styles have a network-safe unique ID, a preview and a saved purchase',()=>{
 const ids=new Set();
 for(const style of styles){
  assert.match(style.id,/^[a-z]{1,12}$/);assert.ok(!ids.has(style.id));ids.add(style.id);
  assert.doesNotMatch(rimIcon(style),/NaN|undefined/);
  let text='';const c=rich({save:v=>text=v});
  assert.equal(c.rims('golf3',1,style.id),'ok');
  assert.equal(career({saved:text}).look('golf3').rimStyle,style.id);
 }
});
test('A rim design and size cost one set together, persist per car and reset for free',()=>{
 let text='';const c=career({saved:'{"money":350}',save:v=>text=v});
 assert.equal(c.rims('golf3',1,'unknown'),'none');
 assert.equal(c.rims('golf3',1,'siets'),'ok');assert.equal(c.state.money,0);
 assert.equal(c.rims('golf3',1,'stars'),'money');
 assert.equal(c.rims('golf3',1,'siets','bad',0),'none');
 assert.equal(c.rims('golf3',1,'siets','zelts',5),'none');
 assert.equal(c.rims('golf3',1,'siets','zelts',-3),'ok');
 assert.equal(c.state.money,0);
 const again=career({saved:text});
 assert.equal(again.look('golf3').rimColor,'zelts');assert.equal(again.look('golf3').offset,-3);
 assert.equal(again.look('golf3').rimStyle,'siets');assert.equal(again.look('golf3').rims,1);
 assert.equal(again.rims('golf3',0,null),'ok');assert.equal(again.look('golf3').rimStyle,undefined);
});
test('Bigger or smaller rims leave the wheel as tall as it was, and the factory ones go back on for nothing',()=>{
 let text='';const c=career({saved:'{"money":1000}',save:t=>text=t}),stock=c.spec('golf3');
 assert.equal(c.look('golf3').rims,undefined);assert.equal(c.rims('golf3',3),'none');assert.equal(c.rims('golf3',.5),'none');assert.equal(c.rims('golf3',0),'have');
 assert.equal(c.rims('golf3',2),'ok');assert.equal(c.state.money,650);assert.equal(c.look('golf3').rims,2);assert.equal(c.rims('golf3',2),'have');
 const big=c.spec('golf3');assert.equal(big.wheel.radius,stock.wheel.radius);assert.deepEqual(big.brakes,stock.brakes);assert.equal(big.mass.height,stock.mass.height);assert.ok(big.wheel.inertia>stock.wheel.inertia&&big.tyre.relax<stock.tyre.relax);
 assert.deepEqual(career({saved:text}).state,c.state);assert.equal(c.rims('golf3',-1),'ok');assert.equal(c.state.money,300);assert.ok(c.spec('golf3').tyre.relax>stock.tyre.relax);
 assert.equal(c.rims('golf3',1),'money');assert.equal(c.rims('golf3',0),'ok');assert.equal(c.state.money,300);assert.equal(c.spec('golf3'),stock);
 assert.equal(career({saved:'{"cars":{"golf3":{"diski":9}}}'}).car('golf3').diski,0);
 for(const list of ['bigger','smaller','usual'])assert.ok(shops.krasotava[list].every(l=>l.length<80));
});

test('Every car that takes a turbo is heard with it, and its power stays what the workshop says',()=>{
 const most=(spec,t)=>Math.max(...tuned(spec,{...stock(),...t}).engine.boost.map(p=>p[1])),born=[];
 for(const [id,spec] of Object.entries(specs)){
  if(!fits(id,'turbo'))continue;
  for(const t of [{turbo:true},{hibrids:true}]){
   assert.ok(most(spec,t)>.3,id+': no boost');const S=spec.sound.turbina||spec.sound;assert.ok(S.turbo.level>0,id+': no whistle');
   if(spec.engine.fuel==='petrol')assert.ok(S.valve?.level>0,id+': no blow-off valve');
   if(spec.turbina)assert.deepEqual(tuned(spec,{...stock(),...t}).engine.torque,tuned({...spec,id:id+Object.keys(t),turbina:undefined},{...stock(),...t}).engine.torque);
  }
  if(spec.turbina){born.push(id);assert.equal(most(spec,{ecu:15}),0)}
 }
 assert.deepEqual(born.sort(),['audi80','c5','e36','e36ti','golf','twingo','zigulis']);
});
test('A body kit is bought once for a car, and only one that is made for it',()=>{
 let text='';const c=career({saved:'{"money":4000}',save:t=>text=t}),before=c.resale('bmw');
 assert.equal(c.look('bmw').kit,undefined);assert.equal(c.dress('bmw','gti'),'none');assert.equal(c.dress('bmw','constructor'),'none');assert.equal(c.dress('g63','m'),'none');assert.equal(c.dress('bmw',null),'have');
 assert.equal(c.kitPrice('bmw','m'),1600);assert.equal(c.dress('bmw','m'),'ok');assert.equal(c.state.money,2400);assert.equal(c.look('bmw').kit,'m');assert.equal(c.resale('bmw'),before+640);
 assert.equal(c.dress('bmw','csl'),'ok');assert.equal(c.state.money,0);assert.equal(c.kitPrice('bmw','m'),0);assert.equal(c.dress('bmw','m'),'ok');assert.equal(c.dress('golf','r'),'money');
 assert.deepEqual(career({saved:text}).state,c.state);assert.equal(c.dress('bmw',null),'ok');assert.equal(c.look('bmw').kit,undefined);assert.deepEqual(c.car('bmw').buferiir,['m','csl']);
 const bad=career({saved:'{"cars":{"golf":{"buferi":"r"},"golf3":{"buferi":"<b>","buferiir":["<b>","m","gti","gti",5]}}}'});assert.equal(bad.car('golf').buferi,null);assert.equal(bad.car('golf3').buferi,null);assert.deepEqual(bad.car('golf3').buferiir,['gti']);
 for(const list of ['kit','plain'])assert.ok(shops.krasotava[list].every(l=>l.length<80));
});

test('Parts cost in proportion to the power from the factory, and the plain price on the weak cars',()=>{
 const c=rich(),of=kind=>[parts.hibrids,parts.lielsprauslas,parts.atsperes,parts.amortizatori,parts.stabilizatori,coilovers,remap,stage2,...Object.values(tyres)].map(i=>c.cost(kind,i));
 for(const kind of STARTERS)assert.deepEqual(of(kind),[1100,900,400,1000,400,200,450,1200,1200,1500,900],kind);
 const kinds=[...collection].sort((a,b)=>peak(specs[a]).ps-peak(specs[b]).ps);
 kinds.slice(1).forEach((k,i)=>of(k).forEach((p,n)=>assert.ok(p>=of(kinds[i])[n],k+' is no cheaper than '+kinds[i])));
 assert.ok(Math.abs(c.cost('m4',parts.turbo)/c.cost('bmw',parts.turbo)-peak(specs.m4).ps/peak(bmw).ps)<.05,'in proportion');
 // What a car has already does not change it, and a part made for a few cars has its own price.
 const was=of('bmw');c.buy('bmw','hibrids');c.buy('bmw','lielsprauslas');c.stage2('bmw');assert.deepEqual(of('bmw'),was);
 for(const id of ['kompresors','sadale','pilnpiedzina','blokets'])assert.equal(c.cost('g63',parts[id]),parts[id].price);
 // Whoever bought before the parts got dearer must not earn by selling: the old prices were at least the plain ones.
 const g=rich(),plain=g.resale('g63'),t=g.car('g63');let old=0;for(const id of ['hibrids','lielsprauslas','salons','kausi','karbons','bremzuDiski','amortizatori']){t[id]=true;old+=parts[id].price}
 assert.ok(g.resale('g63')>plain&&g.resale('g63')-plain<old);
});
test('The coilovers are bought once and stay within its limits',()=>{
 let text='';const c=career({saved:'{"money":1000}',save:t=>text=t});
 assert.equal(c.raise('golf3',5),null);assert.equal(c.look('golf3').height,undefined);
 assert.equal(c.fitAir('golf3'),'ok');assert.equal(c.state.money,800);assert.equal(c.fitAir('golf3'),'have');c.state.money=200;assert.equal(c.fitAir('golf'),'money','dearer on a stronger car');
 assert.equal(c.raise('golf3',-4),-4);assert.equal(c.look('golf3').height,-4);assert.equal(c.raise('golf3',-99),-10);assert.equal(c.raise('golf3',99),10);assert.equal(c.raise('golf3',NaN),null);
 assert.deepEqual(career({saved:text}).state,c.state);assert.equal(c.raise('golf3',0),0);assert.equal(c.state.money,200);
 const bad=career({saved:'{"cars":{"golf3":{"gaiss":true,"augstums":99},"golf":{"augstums":5}}}'});assert.equal(bad.car('golf3').augstums,0);assert.equal(bad.car('golf').augstums,0);
});

test('The difficulty makes every opponent weaker or stronger, and the normal one is the game as it was',()=>{
 assert.deepEqual(Object.keys(levels),['viegli','normali','gruti']);assert.equal(levelOf('toString'),levels[NORMAL]);assert.equal(levelOf(),levels[NORMAL]);
 const nm=spec=>Math.max(...spec.engine.torque.map(([,t])=>t)),all=['viegli',NORMAL,'gruti'],rising=(f,what)=>{const [a,b,c]=all.map(f);assert.ok(a<b&&b<c,what+' '+[a,b,c])};
 for(const e of events.filter(e=>e.type!=='drifts'))for(const r of rivals(e.id))for(const snow of [false,true]){
  const b={...r,id:r.id};
  rising(l=>nm(rivalSpec(b.id,'bmw',snow,l)),b.id+' engine');rising(l=>rivalSpec(b.id,'bmw',snow,l).tyre.grip,b.id+' tyres');
  rising(l=>nm(dragSpec(b.id,'bmw',snow,undefined,l)),b.id+' drag');
  if(e.type!=='drags')for(const again of [false,true])rising(l=>driverOf(b,'bmw',snow,l,again).pace,b.id+' driver');
  // Beaten once, a boss drives as well as he can.
  if(b.real&&!snow&&e.type!=='drags')assert.ok(driverOf(b,'bmw',snow,NORMAL,true).pace>=.95,b.id+' holds back');
  assert.deepEqual(rivalSpec(b.id,'bmw',snow,NORMAL),rivalSpec(b.id,'bmw',snow));
  assert.deepEqual(dragSpec(b.id,'bmw',snow,undefined,NORMAL),dragSpec(b.id,'bmw',snow));
 }
 for(const e of events.filter(e=>e.type==='drifts'))for(const r of rivals(e.id))for(const kind of Object.keys(balance.arvids))for(const snow of [false,true])rising(l=>score(r.id,kind,snow,undefined,l),r.id+' '+kind);
 // The card before the race shows the engine he really brings.
 rising(l=>brings('gatis',false,l).ps,'shown');rising(l=>brings('gatis',true,l).ps,'shown in a drag');
});

test('The guide knows the way to every car at every moment of the career',()=>{
 const name=k=>'<'+k+'>',at=(c,k)=>waysTo(c).find(w=>w.kind===k);
 const c=career();
 assert.deepEqual(waysTo(c).map(w=>w.kind),collection);assert.equal(at(c,'golf3').state,'own');
 assert.equal(nextStep(c,name).go,'race');assert.match(nextStep(c,name).title,/^Uzvari vēl 2 no 4 sacīkstēm$/);assert.match(nextStep(c,name).text,/izaicināt Mārtiņu.*Pie Kvantas/);
 assert.equal(at(c,'bora').state,'boss');assert.match(at(c,'bora').text,/^Uzvari Mārtiņu sprintā un dragā pēc kārtas, tad pērc placī “Pie Kvantas”$/);
 assert.equal(at(c,'civic').state,'locked');assert.match(at(c,'civic').text,/^Uzvari Veltu sprintā un apļos pēc kārtas, tad izvelc atslēgas kārtīs vai pērc placī “Pie Kvantas”$/);assert.match(at(c,'s4').text,/^Uzvari Gati /);
 prove(c);assert.equal(nextStep(c,name).go,'boss');assert.equal(nextStep(c,name).title,'Izaicini Mārtiņu');
 c.finish('arvids',true,100);assert.match(nextStep(c,name).text,/^Uzvari dragā, un atveras/,'only what is left');
 c.finish('arvids2',true,100);assert.equal(at(c,'bora').state,'buy');
 c.state.money=1000;assert.match(at(c,'bora').text,/Vēl vajag 400/);c.state.money=1400;assert.match(at(c,'bora').text,/Naudas pietiek/);
 assert.equal(c.buyCar(lots[0],lots[0].cars.find(x=>x.kind==='bora')),'ok');c.sell('golf3');assert.equal(at(c,'golf3').state,'back');
 for(const e of ladder.slice(1)){assert.match(nextStep(c,name).text,new RegExp(e.whom));prove(c);beat(c,e.id)}
 assert.equal(nextStep(c,name).go,null);assert.ok(waysTo(c).every(w=>['own','back','buy'].includes(w.state)));
});
test('The cheat word brings 15 000 every time and never more than a saved game holds',()=>{
 let kept;const c=career({save:t=>{kept=t}}),had=c.state.money;
 assert.equal(c.cheat(),15000);c.cheat();assert.equal(c.state.money,had+30000);assert.equal(JSON.parse(kept).money,had+30000);
 c.state.money=1e7-5;assert.equal(c.cheat(),5);assert.equal(c.cheat(),0);assert.equal(c.state.money,1e7);
});

test('What is stored while he drives waits for a free moment, but not the first of a new game',()=>{
 const run=saved=>{
  const waiting=[],texts=[],c=career({saved,save:t=>texts.push(t),later:work=>waiting.push(work)});
  for(let i=0;i<9;i++)c.step(1,'golf3',null);
  return {waiting,texts,c};
 };
 const fresh=run(null);assert.equal(fresh.texts.length,1);assert.equal(fresh.waiting.length,0);
 const old=run(fresh.texts[0]);assert.equal(old.texts.length,0);assert.equal(old.waiting.length,1);
 old.waiting[0]();assert.equal(old.texts.length,1);
 old.c.step(1,'golf3',null);old.c.flush();assert.equal(old.texts.length,2,'closing the page does not wait');
});

test('The 600 PS Civic drives the front wheels and still spins them in third',()=>{
 const s=tuned(specs.civic,{...stock(),hibrids:true,lielsprauslas:true,stage2:44,izputejs:true,konuss:true}),c={speed:0,slip:0,steer:0,turn:0,dir:0};
 assert.equal(Math.round(peak(s).ps),600);assert.equal(s.drive,'front');assert.ok(!s.coupling);
 let n=0;
 for(let i=0;i<1100;i++){
  move(c,.01,keys,0,0,s);
  if(c.engine.gear===2&&!c.engine.shift&&c.phys.wf*s.wheel.radius>c.speed+4)n++;
 }
 assert.ok(n>30&&c.speed>100/3.6);
});

test('Civic and CLS can repair even the first rust and keep it off after loading',()=>{
 for(const id of ['civic','cls500']){
  let saved;const c=career({saved:'{"money":2000}',save:t=>saved=t});
  c.corrode(id,500,false);assert.equal(c.rustCost(id),6);
  assert.equal(c.derust(id),'ok');assert.equal(c.state.money,1994);
  const loaded=career({saved});loaded.corrode(id,10000,true);
  assert.equal(loaded.look(id).rust,0);assert.equal(loaded.derust(id),'have');
 }
});

test('Gatis fits and saves a Civic Stage 2, charging only for missing parts',()=>{
 for(const installed of [[],['hibrids'],['lielsprauslas'],['lielsprauslas','hibrids']]){
  let saved;const c=rich({random:()=>.9999,save:s=>saved=s});
  for(const id of installed)assert.equal(c.buy('civic',id),'ok');
  const bill=['hibrids','lielsprauslas'].filter(id=>!installed.includes(id)).reduce((sum,id)=>sum+c.cost('civic',parts[id]),c.cost('civic',stage2));
  assert.equal(c.stage2Price('civic'),bill);
  c.state.money=bill-1;assert.equal(c.stage2('civic',true).result,'money');
  assert.equal(c.stage2Price('civic'),bill);
  c.state.money=bill;assert.equal(c.stage2('civic',true).result,'ok');
  const reloaded=career({saved});
  assert.equal(reloaded.state.money,0);assert.equal(reloaded.car('civic').stage2,44);
  assert.deepEqual(missing('civic',reloaded.car('civic')),[]);
 }
});
test('A new player chooses his first car once, and nobody who had the Golf 3 loses it',()=>{
 let text=null;const make=(saved,driving)=>career({saved,driving,save:t=>text=t});
 for(const kind of STARTERS){
  const c=make(null);c.tell(1);assert.ok(c.choosing&&!c.begin('bmw')&&!c.begin('m4')&&c.cars.join()==='golf3');
  assert.ok(c.begin(kind));c.tell(TOLD);assert.ok(!c.choosing&&!c.begin('zigulis')&&!c.begin('twingo'),'only once');
  const again=make(text,kind);assert.deepEqual(again.cars,[kind]);assert.deepEqual(again.state.boxes.filter(Boolean),[{kind,nose:false}]);assert.deepEqual(again.state,c.state);
  assert.ok(!again.sellable&&again.sell(kind)===0,'the last car stays');if(kind!=='golf3')assert.equal(waysTo(again).find(w=>w.kind==='golf3').state,'boss');
  again.state.owned.push('bora');const back=again.sell(kind);assert.ok(back>0&&again.backFor(kind)>0,'the first car can be had back like the Golf 3 before');
 }
 // A mind changed before the story is over leaves no second car behind.
 const c=make(null);assert.ok(c.begin('zigulis')&&c.begin('twingo'));assert.deepEqual(c.cars,['twingo']);assert.deepEqual(c.state.boxes.filter(Boolean).map(b=>b.kind),['twingo']);
 for(const old of ['{"version":10,"story":2,"money":77}','{"version":10,"story":2,"first":"m4"}','{"version":10,"story":2,"first":5}','{"version":2,"money":300}']){const o=make(old);assert.ok(o.owns('golf3')&&o.state.first==='golf3'&&!o.owns('zigulis')&&!o.owns('twingo'),old)}
 const lot=lots[0],o=make('{"version":10,"story":2,"beaten":1,"money":5000}');for(const kind of ['zigulis','twingo'])assert.equal(o.buyCar(lot,lot.cars.find(x=>x.kind===kind)),'ok',kind+' is for sale to the others');
});

test('The car he has won is built a little at a time, and he gets the keys only when it is finished',()=>{
 const code=fs.readFileSync(new URL('../src/career-mode.js',import.meta.url),'utf8'),cut=(from,to)=>{const i=code.indexOf(from);assert.ok(i>0,from);return code.slice(i,code.indexOf(to,i)+to.length)};
 const log=[],car={kind:'golf3'};let loaded=false,pieces=0,spare=null;
 const world={ahead(kind){if(spare!==kind){spare=kind;pieces=0;log.push('begin '+kind)}return pieces>=5},finished(kind){assert.equal(spare??kind,kind);if(spare)pieces++;return !spare||pieces>=8}};
 const unwrapped=new Function('car','available','world',cut('function unwrapped(kind){','\n }')+';return unwrapped')(car,(kind,request)=>{assert.equal(request,true);return loaded},world);
 assert.equal(unwrapped('golf3'),true,'his own already');
 for(let i=0;i<3;i++)assert.equal(unwrapped('xc60'),false);assert.deepEqual(log,[],'nothing is built before its file has come');
 loaded=true;let calls=0;while(!unwrapped('xc60'))assert.ok(++calls<20);
 assert.equal(calls,7,'a piece with every frame');assert.deepEqual(log,['begin xc60'],'and only once');
 // The prize waits for it, and so does nothing else that takes the car at once.
 const give=cut('function handOver(){','scene={e,');assert.ok(give.indexOf('unwrapped(e.wins)')>0&&give.indexOf('unwrapped(e.wins)')<give.indexOf('host.choose(e.wins)'));
});
test('Velta gives her pink Civic, and whoever won her Volvo before keeps it and has the Civic as well',()=>{
 const pink='#ee6fa8',c=career();prove(c);beat(c,'arvids');prove(c);beat(c,'velta');assert.equal(drawn(c,'auto')[0].card.car,'civic');
 assert.equal(drivers.velta.color,pink);assert.equal(c.look('civic').color,pink);assert.ok(!c.owns('xc60')&&lotWith('xc60').boss==='eduards');
 let text=null;const open=o=>career({saved:JSON.stringify({version:14,beaten:3,...o}),save:t=>text=t});
 const old=open({cars:{xc60:{ecu:5},civic:{}}});assert.ok(old.owns('xc60')&&old.owns('civic')&&old.car('xc60').ecu===5);assert.equal(old.look('civic').color,pink);
 old.store();const again=career({saved:text});assert.ok(again.owns('xc60')&&again.owns('civic'));
 const bought=open({owned:['civic'],cars:{civic:{krasa:'zils',turbo:true}}});assert.ok(bought.owns('xc60')&&bought.car('civic').turbo&&bought.car('civic').krasa==='zils','his own stays as it is');
 assert.ok(!open({sold:['xc60']}).owns('xc60'),'what is sold stays sold');
 const before=open({beaten:1});assert.ok(!before.owns('xc60')&&!before.owns('civic'));
});
test('Every car keeps its own kilometres, whatever happens to it',()=>{
 let text=null;const open=saved=>career({saved,save:t=>text=t,later:work=>work()}),none={total:0,trip:0};
 const c=open('{"version":16,"story":2,"beaten":4,"money":90000,"owned":["bmw","golf"]}');assert.deepEqual(c.mileage('bmw'),none,'a save from before');
 c.travel('bmw',12.5,12.5);c.travel('golf',3,3);c.travel('fabia',1,1);c.travel('vespa70',2,2);c.travel('bmw',.5,.5);
 c.flush();const again=open(text);
 assert.deepEqual(again.mileage('bmw'),{total:13,trip:.5},'the trip began anew, the whole did not');
 for(const [k,n] of [['golf',3],['fabia',1],['vespa70',2]])assert.equal(again.mileage(k).total,n,k);
 assert.ok(again.sell('bmw')>0);assert.equal(open(text).mileage('bmw').total,13,'sold');
 // What a lot lends is not his, and neither are its kilometres.
 const lot=lots[0],offer=lot.cars.find(x=>!again.owns(x.kind)),was=text;assert.equal(again.lend(lot,offer),'ok');
 again.travel(offer.kind,5,5);assert.deepEqual(again.mileage(offer.kind),none);again.giveBack();assert.deepEqual(again.mileage(offer.kind),none);assert.ok(was);
 for(const bad of ['5','[]','[null,"x"]','[-4,1e9]','{}']){const m=open('{"version":16,"nobraukums":{"bmw":'+bad+',"nav":[1,1]}}').mileage('bmw');assert.ok(m.total===0&&m.trip>=0&&m.trip<=1000,bad)};
});
test('The counter follows the car he sits in',()=>{
 const code=fs.readFileSync(new URL('../src/career-mode.js',import.meta.url),'utf8'),i=code.indexOf('let counting=null'),part=code.slice(i,code.indexOf('\n }',i)+3);
 const life=career(),car={kind:'bmw',km:0},count=new Function('car','life','TRIP',part+';return count')(car,life,1000),go=km=>{car.km+=km;count()};
 count();go(2);go(3);car.kind='golf';count();assert.equal(car.km,0);go(1);car.kind='bmw';count();assert.equal(car.km,5);
 car.km=0;count();go(1);assert.deepEqual(life.mileage('bmw'),{total:6,trip:1},'J');assert.equal(life.mileage('golf').total,1);
 go(999.5);assert.ok(Math.abs(car.km-.5)<1e-9);assert.ok(Math.abs(life.mileage('bmw').total-1005.5)<1e-9,'the trip begins again after 1000 km');
});

test('Straujupīte: one full tank, exact price and one saved power bonus',()=>{
 let saved;
 const c=career({save:s=>saved=s}),id=c.cars[0],t=c.car(id);
 assert.equal(c.fillFromTanker(id).result,'have');
 t.fuel=tanks[id]-20;
 const before=c.spec(id).engine.torque,price=Math.round(20*c.price(id)*.8);
 c.state.money=price-1;
 assert.equal(c.fillFromTanker(id).result,'money');
 assert.equal(t.fuel,tanks[id]-20);assert.equal(c.state.money,price-1);
 c.state.money=price;
 assert.deepEqual(c.fillFromTanker(id),{result:'ok',litres:20,cost:price});
 assert.equal(c.state.money,0);assert.equal(t.fuel,tanks[id]);
 const bonus=before.map(([rpm,nm])=>[rpm,nm*1.05]);
 assert.deepEqual(c.spec(id).engine.torque,bonus);
 const back=career({saved});
 assert.deepEqual(back.spec(id).engine.torque,bonus);
 back.state.money=200;back.car(id).fuel-=10;
 back.fillFromTanker(id);assert.deepEqual(back.spec(id).engine.torque,bonus);
 back.car(id).fuel-=5;back.refuel(id,1);
 assert.deepEqual(back.spec(id).engine.torque,before);
 t.fuel=.00001;c.step(1,id,{rpm:900,load:0});
 assert.equal(t.fuel,0);assert.equal(t.straujupite,false);
});
