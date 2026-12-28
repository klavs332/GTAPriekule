// The three races against E.Z: the clay of Vecpils, his own track with the Joker and the ploughed ice. He is number 4 on the blacklist, so he has to be beatable.
//   node tools/ligo_boss_test.mjs
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {players,lap,tools as T} from './race_check.mjs';
const {masterRoutes:roads,specs,bosses,rivals,race,blocked}=T,me=()=>({...T.car,speed:0,slip:0,turn:0,steer:0,kind:'s4',spec:specs.s4,phys:null}),mean=f=>(f(1)+f(2))/2;
// The Audi as Anda leaves it, and a Golf with 4Motion. His own car would be far quicker than both if he dared.
const cars=[['audi80',{hibrids:true,lielsprauslas:true,stage2:35}],['golf',{hibrids:true,lielsprauslas:true,stage2:37,pilnpiedzina:true}]];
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
test('A good driver in a car he can have by then beats him on clay and on gravel, an average one is hardly quicker even alone on the road',t=>{
 for(const id of ['ligo','ligo2']){
  const road=roads[id],his=mean(i=>lap(road,'audi80r',T.rivalSpec('ligonis','bmw',false),T.driverOf(bosses.ligonis,'bmw',false),false,i));
  const [good,average]=[players.good,players.average].map(d=>cars.map(([k,p])=>mean(i=>lap(road,k,T.tuned(specs[k],{...p,riepas:'sporta'}),d,false,i))));
  t.diagnostic(id+' '+[his,...good,...average].map(x=>x.toFixed(1)).join(' '));
  assert.ok(good.every(x=>x<his&&x>his*.9)&&average.every(x=>x>his*.965),id+' '+[his,...good,...average].join(' '));
 }
});
test('On the ice he is as hard to beat for whoever has studs too',async t=>{
 // The quarry is frozen only on a page that has loaded in winter.
 globalThis.location={search:'?ziema',pathname:'/'};let W;
 try{W=await import('./race_check.mjs?ziema')}finally{delete globalThis.location}
 const {tools:I,lap}=W,road=I.masterRoutes.ligo3,[b]=I.rivals('ligo3');assert.equal(road.grid(2).filter(Boolean).length,2);
 const his=lap(road,b.kind,I.rivalSpec(b,'bmw',true),I.driverOf(b,'bmw',true),true,1);
 const [good,average]=[players.good,players.average].map(d=>cars.map(([k,p])=>lap(road,k,I.tuned(I.specs[k],{...p,radzes:true}),d,true,1)));
 t.diagnostic([his,...good,...average].map(x=>x.toFixed(1)).join(' '));
 assert.ok(good.every(x=>x<his&&x>his*.9)&&average.every(x=>x>his*.965),[his,...good,...average].join(' '));
});
