// The three races against E.Z: the clay of Vecpils, his own track with the Joker and the ploughed ice. He is number 4 on the blacklist, so he has to be hard: on the hardest level no simulated driver is as quick over the laps, on the normal one the very best are.
//   node tools/ligo_boss_test.mjs
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {players,lap,tools as T} from './race_check.mjs';
const {masterRoutes:roads,specs,bosses,rivals,race,blocked}=T,me=()=>({...T.car,speed:0,slip:0,turn:0,steer:0,kind:'s4',spec:specs.s4,phys:null}),mean=f=>(f(1)+f(2))/2;
// The Audi as Anda leaves it, and a Bora with 4Motion. His own car would be far quicker than both if he dared.
const cars=[['audi80',{hibrids:true,lielsprauslas:true,stage2:35}],['bora',{hibrids:true,lielsprauslas:true,stage2:37,pilnpiedzina:true}]];
test('Four laps of each of the three tracks',()=>{
 for(const [id,metres] of [['ligo',3871],['ligo2',3610],['ligo3',3739]]){const r=roads[id];assert.equal(r.laps,4,id);assert.ok(Math.abs(r.length-metres)<30,id+' '+r.length+' m')}
 for(const id of ['ligo','ligo2']){const r=roads[id];for(const [x,z] of r.track)assert.ok(!blocked(x,z,1.6),id+' '+x+' '+z);const [a,b]=r.grid(2);assert.ok(Math.hypot(a.x-b.x,a.z-b.z)>3)}
 assert.ok(!T.circuits.some(r=>Object.values(roads).includes(r)),'the players have the same tracks with their own laps');
});
test('Nobody else drives his car, and he brings it to all three, with studs to the ice',()=>{
 for(const id of ['ligo','ligo2','ligo3'])assert.deepEqual(rivals(id).map(b=>b.kind),['audi80r']);assert.ok(!specs.audi80r&&specs.audi80);
 assert.ok(!Object.entries(bosses).some(([id,b])=>b.kind==='audi80r'&&id!=='ligonis'));
 const on=id=>T.rivalSpec(rivals(id)[0],'bmw',true).tyre.on.snow[5];assert.ok(on('ligo3')===T.tyres.radzes.snow[5]&&!on('ligo'));
});
test('The card before the race shows his 2.2 turbo and the engine he really has',()=>{
 const [b]=rivals('ligo'),{ps}=T.brings('ligonis');assert.ok(b.car.includes('2.2 turbo')&&b.fit);
 assert.ok(T.rivalSpec('ligonis').engine.displacement>2.2&&T.rivalSpec('ligonis').engine.boost&&ps>400&&ps<460,ps+' ZS');
});
test('At Līgo he starts first, the player follows the laps round to the finish and is never told to turn round',()=>{
 const road=roads.ligo2,r=race({id:'ligo2',snow:false,seed:3,player:me()}),p={...me(),...r.grid},f=road.heading(road.first),[c]=r.cars;
 assert.ok((c.car.x-p.x)*Math.sin(f)-(c.car.z-p.z)*Math.cos(f)>2,'he stands in front');
 for(let i=0;i<=300;i++)r.step(.01,p);
 let left=Infinity,at=0,gates=new Set(),laps=[];
 for(let i=road.first;i<=road.last+4&&r.state!=='done';i++){
  const [x,z]=road.track[i];Object.assign(p,{x,z,dir:road.heading(i),speed:60});for(;at<2/60;at+=.01)r.step(.01,p);at-=2/60;
  assert.ok(!r.wrong,'the wrong way at '+i);assert.ok(r.left<=left+4,'left '+r.left+' after '+left);left=r.left;gates.add(r.gateIndex);
  const n=road.lapAt(left);if(n!==laps.at(-1))laps.push(n);
 }
 assert.deepEqual(laps,[1,2,3,4]);assert.ok(r.state==='done'&&r.result.won&&r.joker.done);assert.ok(gates.size>=road.gates.length);
});
// As good as people get: he finds a little more grip than any computer.
const ace=(k,p)=>{const spec=T.tuned(specs[k],p);return {...spec,tyre:{...spec.tyre,grip:spec.tyre.grip*1.05}}},best={pace:.95,slip:.02};
test('On clay and on gravel the very best are about level with him, and on the hardest level he is quicker than they are, but not out of sight',t=>{
 for(const id of ['ligo','ligo2']){
  const road=roads[id],[his,hard]=['normali','gruti'].map(l=>mean(i=>lap(road,'audi80r',T.rivalSpec('ligonis','bmw',false,l),T.driverOf(bosses.ligonis,'bmw',false,l),false,i)));
  const [good,average]=[players.good,players.average].map(d=>cars.map(([k,p])=>mean(i=>lap(road,k,T.tuned(specs[k],{...p,riepas:'sporta'}),d,false,i))));
  const top=cars.map(([k,p])=>mean(i=>lap(road,k,ace(k,{...p,riepas:'sporta'}),best,false,i)));
  t.diagnostic(id+' '+[his,hard,...top,...good,...average].map(x=>x.toFixed(1)).join(' '));
  assert.ok(top.every(x=>Math.abs(x/his-1)<.07&&x/hard>1&&x/hard<1.2)&&good.every((x,i)=>x>top[i])&&average.every((x,i)=>x>good[i]),id+' '+[his,hard,...top,...good,...average].join(' '));
 }
});
test('On the ice he is as hard to beat for whoever has studs too, and there the order is the same',async t=>{
 // The quarry is frozen only on a page that has loaded in winter.
 globalThis.location={search:'?ziema',pathname:'/'};let W;
 try{W=await import('./race_check.mjs?ziema')}finally{delete globalThis.location}
 const {tools:I,lap}=W,road=I.masterRoutes.ligo3,[b]=I.rivals('ligo3');assert.equal(road.grid(2).filter(Boolean).length,2);
 const his=lap(road,b.kind,I.rivalSpec(b,'bmw',true),I.driverOf(b,'bmw',true),true,1);
 const [good,average]=[players.good,players.average].map(d=>cars.map(([k,p])=>lap(road,k,I.tuned(I.specs[k],{...p,radzes:true}),d,true,1)));
 const top=cars.map(([k,p])=>{const spec=I.tuned(I.specs[k],{...p,radzes:true});return lap(road,k,{...spec,tyre:{...spec.tyre,grip:spec.tyre.grip*1.05}},best,true,1)});
 t.diagnostic([his,...top,...good,...average].map(x=>x.toFixed(1)).join(' '));
 assert.ok(top.every(x=>x/his>1&&x/his<1.2)&&good.every((x,i)=>x>top[i])&&average.every((x,i)=>x>good[i]),[his,...good,...average].join(' '));
});
test('In the bends he goes sideways as in a rally, holds the slide and does not spin',t=>{
 for(const id of ['ligo','ligo2']){
  T.restoreObjects();const road=roads[id],[b]=rivals(id),line=T.racingLine(road),car={...T.car,...road.grid(1)[0],speed:0,slip:0,turn:0,steer:0,kind:b.kind,spec:T.rivalSpec(b,'bmw',false),phys:null};
  let gas=0,start=0,n=5,bends=0,across=0,slides=0,most=0,time=0;const him=T.pilot(car,road,T.driverOf(b,'bmw',false),{snow:false,random:()=>(n=n*16807%2147483647)/2147483647,at:road.first});
  for(;him.index<road.last&&time<300;time+=.01){
   const input=him.step(.01,1,[],true);if(time<3){gas+=+input.forward;start++}T.drive(.01,input,undefined,false,car);const a=Math.abs(car.slip);
   if(car.speed>5)most=Math.max(most,a);if(line.bend[him.index]>.016&&car.speed>7){bends++;across+=a;slides+=a>.2}
  }
  T.takeHits();t.diagnostic(id+' '+[across/bends*57.3,slides/bends*100,most*57.3].map(x=>x.toFixed(0)).join(' '));
  assert.ok(gas/start>.9,id+': off the line he holds back, throttle '+gas/start);
  assert.ok(across/bends>.2&&slides/bends>.45&&most<1.3,id+' '+[across/bends,slides/bends,most]);
 }
});
test('On the easy level a good driver in a well tuned car is about level with him',t=>{
 const his=mean(i=>lap(roads.ligo,'audi80r',T.rivalSpec('ligonis','bmw',false,'viegli'),T.driverOf(bosses.ligonis,'bmw',false,'viegli'),false,i)),good=cars.map(([k,p])=>mean(i=>lap(roads.ligo,k,T.tuned(specs[k],{...p,riepas:'sporta'}),players.good,false,i)));
 t.diagnostic([his,...good].map(x=>x.toFixed(1)).join(' '));assert.ok(good.every(x=>Math.abs(x/his-1)<.07),[his,...good].join(' '));
});
test('On clay the strangers fight and help is there for whoever is behind, against E.Z there is neither',()=>{
 const of=id=>{const r=race({id,snow:false,seed:3,player:me()}),p={...me(),...r.grid};for(let i=0;i<900;i++)r.step(.01,p);return r.cars};
 // The player stands on the grid: they drive away and wait for him.
 const strangers=of('vecpils');assert.ok(strangers.length>1&&strangers.every(c=>c.pilot.craft)&&strangers.some(c=>c.pilot.push<0),strangers.map(c=>c.pilot.push).join(' '));
 assert.ok(of('ligo').every(c=>!c.pilot.craft&&c.pilot.push===0));
});
