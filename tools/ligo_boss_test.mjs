// The race against the boss of the Līgo track: three laps on gravel, he starts first, and only the best get past him.
//   node tools/ligo_boss_test.mjs
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {run,lap,tools as T} from './race_check.mjs';
const {ligoRoute:road,specs,bosses,rivals,race,surface,blocked}=T,me=()=>({...T.car,speed:0,slip:0,turn:0,steer:0,kind:'s4',spec:specs.s4,phys:null});
const parts={hibrids:true,lielsprauslas:true,stage2:45};
test('Three laps of the track, all of it on gravel and clear of the banks',()=>{
 assert.equal(road.laps,3);assert.ok(Math.abs(road.length-(930+2*871))<40,road.length+' m');
 for(const [x,z] of road.track){const s=surface({x,z});assert.equal(s.r?.k,'raceway');assert.equal(s.type,1);assert.ok(!blocked(x,z,1.6),x+' '+z)}
 const [a,b]=road.grid(2);assert.ok(Math.hypot(a.x-b.x,a.z-b.z)>3);
});
test('Nobody else drives his car, and every other Audi 80 is cherry red',()=>{
 assert.deepEqual(rivals('ligo').map(b=>b.kind),['audi80r']);assert.ok(!specs.audi80r&&specs.audi80);
 assert.ok(!Object.entries(bosses).some(([id,b])=>b.kind==='audi80r'&&id!=='ligonis'));
});
test('The card before the race shows his 2.2 turbo and the engine he really has',()=>{
 const [b]=rivals('ligo'),{ps}=T.brings('ligonis');assert.ok(b.car.includes('2.2 turbo')&&b.fit);
 assert.ok(T.rivalSpec('ligonis').engine.displacement>2.2&&T.rivalSpec('ligonis').engine.boost&&ps>400&&ps<460,ps+' ZS');
});
test('He starts first, the player follows the laps round to the finish and is never told to turn round',()=>{
 const r=race({id:'ligo',snow:false,seed:3,player:me()}),p={...me(),...r.grid},f=road.heading(road.first),[c]=r.cars;
 assert.ok((c.car.x-p.x)*Math.sin(f)-(c.car.z-p.z)*Math.cos(f)>2,'he stands in front');
 for(let i=0;i<=300;i++)r.step(.01,p);
 let left=Infinity,at=0,gates=new Set(),laps=[];
 for(let i=road.first;i<=road.last+4&&r.state!=='done';i++){
  const [x,z]=road.track[i];Object.assign(p,{x,z,dir:road.heading(i),speed:60});for(;at<2/60;at+=.01)r.step(.01,p);at-=2/60;
  assert.ok(!r.wrong,'the wrong way at '+i);assert.ok(r.left<=left+4,'left '+r.left+' after '+left);left=r.left;gates.add(r.gateIndex);
  const n=road.lapAt(left);if(n!==laps.at(-1)?.[0])laps.push([n,i-road.first]);
 }
 assert.deepEqual(laps.map(l=>l[0]),[1,2,3]);
 // Every lap begins at the same line.
 const [a,b]=laps.slice(1).map(l=>road.track[l[1]+road.first]);assert.ok(Math.hypot(a[0]-b[0],a[1]-b[1])<8,'lines '+a+' '+b);
 assert.ok(r.state==='done'&&r.result.won);assert.ok(gates.size>=road.gates.length);
});
test('He is quicker than a good driver in a stage 2 S4, summer and winter, and than the best car as well',t=>{
 for(const snow of [false,true]){
  const his=lap(road,'audi80r',T.rivalSpec('ligonis','s4',snow),T.driverOf(bosses.ligonis,'s4',snow),snow,1),tyres=snow?{radzes:true}:{riepas:'sporta'};
  const [s4,best]=['s4','superb'].map(k=>lap(road,k,T.tuned(specs[k],{...parts,...tyres}),{pace:.86,slip:.03},snow,1));
  t.diagnostic((snow?'snow ':'dry ')+[his,s4,best].map(x=>x.toFixed(1)).join(' '));
  assert.ok(his<s4*.95&&his<best*.97&&his>best*.92,[his,s4,best].join(' '));
 }
 // On snow a knock at the first bend can turn him round as well, so with traffic only the dry road is certain.
 for(const seed of [5,82]){const r=run('ligo','s4',1,'good',false,seed,{...parts,riepas:'sporta'});assert.ok(!r.won&&r.margin<-6,'margin '+r.margin)}
});
