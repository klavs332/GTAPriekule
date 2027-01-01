// The hidden rating and the strangers it brings: node tools/field_test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
const out=await build({stdin:{resolveDir:'src',contents:`export {rating} from './rating.js';export {field,fit,rubber,FAIR,TWIN,driveOf} from './field.js';export {specs} from './specs.js';export {tuned,fits,parts,peak} from './tuning.js';
 export {lineup,drawn,rivals,race,rivalSpec,powerOf} from './rivals.js';export {events,typeName} from './career.js'`},bundle:true,write:false,format:'esm',loader:{'.bin':'binary','.hdr':'binary','.jpg':'dataurl'}});
const {rating,field,fit,rubber,FAIR,TWIN,driveOf,specs,tuned,fits,parts,peak,lineup,drawn,rivals,race,rivalSpec,powerOf,events,typeName}=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].contents).toString('base64'));
const mild={turbo:true,sprauslas:true,ecu:10},wild={hibrids:true,lielsprauslas:true,stage2:40,amortizatori:true};
const full=t=>!!t.stage2;
const ordinary=events.filter(e=>!e.boss&&e.id!=='ligo'&&e.type!=='ielas'&&e.id!=='gramzda'),cars=['zigulis','twingo','gc8','gsx','c5','civic','golf3','golf3t','bora','b6','xc60','audi80','passat','golf','e91','e91d','e46t','bmw','s4','a4','tt','cls500','e36','e36ti','e39','e90','m4','m5e60','g63'];

test('The rating follows what is done to a car: power, tyres and less weight make it quicker',()=>{
 for(const kind of cars)for(const drag of [false,true]){
  const r=t=>rating(tuned(specs[kind],t),{drag});
  assert.ok(r({ecu:15})<r({}),kind+' program');assert.ok(drag?r({riepas:'trases'})<=r({}):r({riepas:'trases'})<r({}),kind+' tyres');assert.ok(r({salons:true,kausi:true})<r({}),kind+' weight');
  assert.ok(rating(specs[kind],{drag,snow:true})>rating(specs[kind],{drag}),kind+' on snow');
 }
 assert.ok(rating(specs.s4,{snow:true})<rating(specs.bmw,{snow:true})*.95,'four driven wheels on snow');
 assert.equal(rating(tuned(specs.golf3,{})),rating(tuned(specs.golf3t,{})),'the same car');
});
test('In every ordinary race every stranger comes in a car at most 5 % slower than the player\'s and never quicker, with parts that fit it',()=>{
 for(const {id,type} of ordinary)for(const kind of cars)for(const t of [{},mild,wild])for(const snow of [false,true]){
  const tune=Object.fromEntries(Object.entries(t).filter(([p])=>!(p in parts)||fits(kind,p)));for(const p of ['kompresors','sadale'])if(tune.stage2&&!tune.hibrids&&fits(kind,p))tune[p]=true;
  const drag=type==='drags',spec=tuned(specs[kind],tune),mine=rating(spec,{drag,snow}),list=lineup(id,spec,{snow});
  assert.deepEqual(list.map(b=>b.name),drawn(id).map(b=>b.name));
  // A drift needs rear-wheel drive, whatever the player comes in, and there the points decide, see drift.js.
  if(type==='drifts'){for(const b of list)assert.equal(specs[b.kind].drive,'rear',id+' '+b.kind);continue}
  for(const b of list){
   const off=rating(fit(b.kind,b.tune),{drag,snow})/mine-1,what=[id,kind,JSON.stringify(tune),snow,b.name,b.kind,JSON.stringify(b.tune),(off*100).toFixed(1)+'%'].join(' ');
   // Only at the two ends, the strongest and the weakest car with all there is, may nothing fit quite.
   const spare=full(tune)?.01:1e-9;assert.ok(off<=FAIR.behind+spare&&off>=-spare,what);assert.ok(!['superb','golf3','getz','xc60'].includes(b.kind),what);
   assert.ok(!(b.tune.torque<1),'nobody has a worn engine: '+what);
   for(const p in b.tune)if(p in parts)assert.ok(fits(b.kind,p),what);
   if(b.tune.stage2)assert.ok(b.tune.lielsprauslas&&(b.tune.hibrids||b.tune.kompresors||b.kind==='m5e60'&&b.tune.sadale),what);
  }
 }
});
// Only the Žigulis is alone among the rear-wheel drives: nothing else is as weak, so there it meets others of its kind.
test('On the ice everyone has the driven wheels of the player and his horsepower, and not all the same car',()=>{
 for(const kind of cars)for(const t of [{},mild,wild,{pilnpiedzina:true}])for(const radzes of [false,true])for(const turn of [0,1,2]){
  const tune=Object.fromEntries(Object.entries({...t,radzes}).filter(([p])=>!(p in parts)||fits(kind,p)));for(const p of ['kompresors','sadale'])if(tune.stage2&&!tune.hibrids&&fits(kind,p))tune[p]=true;
  const spec=tuned(specs[kind],tune),mine=rating(spec,{snow:true}),list=lineup('gramzda',spec,{snow:true,turn}),what=[kind,JSON.stringify(tune),turn,list.map(b=>b.kind+' '+powerOf(b))].join(' ');
  assert.equal(list.length,3);assert.ok(!list.some(b=>b.kind==='xc60'),what);assert.ok(kind==='zigulis'||new Set(list.map(b=>b.kind)).size>1,'all the same: '+what);
  for(const b of list){
   const car=fit(b.kind,b.tune);assert.equal(driveOf(car),driveOf(spec),what);assert.equal(!!b.tune.radzes,!!tune.radzes,what);assert.ok(!(b.tune.torque<1),what);
   assert.ok(Math.abs(peak(car).ps/peak(spec).ps-1)<=TWIN.ps||Math.abs(rating(car,{snow:true})/mine-1)<=TWIN.off,what);
  }
 }
 for(let turn=0;turn<8;turn++)assert.ok(lineup('gramzda',specs.c5,{snow:true,turn}).filter(b=>b.kind==='c5').length<2,'not only Corvettes');
});
test('Better parts bring better opponents, and nobody is told apart by his tyres',()=>{
 const mean=t=>{const list=lineup('radars1',tuned(specs.bmw,t),{snow:false});return list.reduce((s,b)=>s+rating(fit(b.kind,b.tune)),0)/list.length};
 assert.ok(mean(wild)<mean(mild)&&mean(mild)<mean({}));
 for(const b of lineup('radars1',tuned(specs.bmw,{riepas:'trases'}),{snow:false}))assert.equal(b.tune.riepas,'trases');
 for(const b of lineup('radars1',tuned(specs.bmw,{radzes:true}),{snow:true}))assert.equal(b.tune.radzes,true);
 for(const b of lineup('radars1',specs.bmw,{snow:true}))assert.ok(!b.tune.radzes);
});
test('Good suspension is not taken for better tyres',()=>{
 const low={amortizatori:true,stabilizatori:true};
 assert.deepEqual([{},{riepas:'sporta'},{riepas:'trases'}].map(t=>rubber(tuned(specs.golf,{...t,...low}),false)),[{},{riepas:'sporta'},{riepas:'trases'}]);
});
test('The card and the race agree, and every win brings other cars',()=>{
 const spec=tuned(specs.bmw,mild),say=turn=>lineup('radars1',spec,{snow:false,turn}).map(b=>b.kind+JSON.stringify(b.tune)).join();
 assert.equal(say(2),say(2));assert.ok(new Set([0,1,2,3,4,5].map(say)).size>=4);
 for(let turn=0;turn<20;turn++)assert.equal(new Set(lineup('radars1',spec,{snow:false,turn}).map(b=>b.kind)).size,3,'three different cars');
 const entries=lineup('nakts1',spec,{snow:false,turn:3}),r=race({id:'nakts1',snow:false,seed:1,entries});
 assert.deepEqual(r.cars.map(c=>c.kind),entries.map(b=>b.kind));
 r.cars.forEach((c,i)=>assert.deepEqual(c.car.spec.engine.torque,fit(entries[i].kind,entries[i].tune).engine.torque));
 assert.ok(entries.every(b=>powerOf(b)>80));
});
test('A sprint and laps against strangers are always four cars, each with a place of its own at the start',()=>{
 const four=events.filter(e=>!e.boss&&['Sprints','Apļi'].includes(typeName(e)));assert.ok(four.length>=12);
 for(const e of four){
  assert.equal(new Set(rivals(e.id).map(b=>b.id)).size,3,e.id);
  if(e.winter)continue; // in summer there is water at its start
  const r=race({id:e.id,snow:false,seed:1}),all=[r.grid,...r.cars.map(c=>c.car)];assert.equal(all.length,4,e.id);
  all.forEach((a,i)=>all.slice(0,i).forEach(b=>assert.ok(Math.hypot(a.x-b.x,a.z-b.z)>2.5,e.id+' stands clear')));
 }
});
test('The newcomers race in every mode, as well as those whose seats they take, and nobody is there all the time',()=>{
 const modes={},seen={},regular=new Set(events.flatMap(e=>rivals(e.id)).map(b=>b.id));
 for(const e of events)for(let turn=0;turn<20;turn++){
  const own=rivals(e.id),list=drawn(e.id,turn);assert.equal(new Set(list.map(b=>b.name)).size,own.length,e.id);
  if(e.boss||e.type==='ielas'){assert.deepEqual(list,own,e.id);continue}
  list.forEach((b,i)=>{
   if(!turn&&own.length===3)seen[b.id]=(seen[b.id]||0)+1;
   if(!b.seat)return assert.deepEqual(b,own[i]);
   assert.ok(!regular.has(b.id)&&b.seat===own[i].id);for(const k of ['pace','slip','miss','bold'])assert.equal(b[k],own[i][k],e.id+' '+k);
   (modes[b.id]??=new Set()).add(typeName(e));
  });
 }
 assert.equal(Object.keys(modes).length,10);for(const [who,l] of Object.entries(modes))assert.deepEqual([...l].sort(),['Apļi','Drags','Drifts','Duelis','Izkrišana','Radari','Sprints'],who);
 assert.ok(Math.max(...Object.values(seen))<=8,JSON.stringify(seen));
});
test('Whoever waits beside the road has his own car, whoever comes, and only the tyres follow the player',()=>{
 const list=events.filter(e=>e.type==='ielas');assert.ok(list.length>=6);
 for(const e of list){
  const seen=new Set();
  for(const kind of ['golf3','bmw','g63'])for(const snow of [false,true]){const [b]=lineup(e.id,specs[kind],{snow});assert.equal(powerOf(b),e.ps);seen.add(b.kind+rivalSpec(b,kind,snow).mass.kg)}
  assert.equal(seen.size,1,e.id);assert.equal(lineup(e.id,tuned(specs.bmw,{radzes:true}),{snow:true})[0].tune.radzes,true);
 }
});
test('A boss keeps his car and gets parts until it is as quick as the player\'s, E.Z and the story do not care',()=>{
 for(const id of ['ligo','ligo2','ligo3','sakums'])for(const snow of [false,true])assert.deepEqual(lineup(id,tuned(specs.m4,wild),{snow}),rivals(id),id);
 const all=events.filter(e=>e.boss).flatMap(e=>[e,...[e.second].filter(Boolean)]).filter(e=>rivals(e.id)[0].real);assert.ok(all.length>=15);
 for(const e of all)for(const snow of [false,true]){
  const [own]=rivals(e.id),at=spec=>lineup(e.id,spec,{snow})[0];
  // Against somebody slower he comes as he always does.
  assert.deepEqual(at(specs.twingo).tune,own.tune,e.id);
  for(const spec of [tuned(specs.golf3,wild),tuned(specs.bmw,wild),specs.m4]){
   const b=at(spec);assert.equal(b.kind,own.kind);assert.equal(b.id,own.id);
   if(!b.even&&b.even!==0){assert.deepEqual(b,own);continue}
   for(const k in own.tune)assert.ok(typeof own.tune[k]==='number'?b.tune[k]>=own.tune[k]:b.tune[k],e.id+' keeps '+k);
   assert.ok(powerOf(b)>=powerOf(own)&&b.even>=0&&b.even<=1,e.id);
  }
 }
 // The case it was made for: the first boss against a car with everything in it, on a course.
 const mine=tuned(specs.golf3,wild),off=b=>rating(rivalSpec(b,'golf3',false))/rating(mine)-1,[was]=rivals('arvids'),[is]=lineup('arvids',mine,{snow:false});
 assert.ok(off(was)>.05&&Math.abs(off(is))<.03,off(was)+' '+off(is));assert.ok(!was.tune.turbo,'his own list of parts is not touched');
});
