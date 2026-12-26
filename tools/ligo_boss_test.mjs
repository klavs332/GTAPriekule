// The race against the boss of the Līgo track: three laps on gravel, he starts first. He is number 4 on the blacklist, so he has to be beatable.
//   node tools/ligo_boss_test.mjs
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {players,lap,tools as T} from './race_check.mjs';
const {ligoRoute:road,specs,bosses,rivals,race,surface,blocked}=T,me=()=>({...T.car,speed:0,slip:0,turn:0,steer:0,kind:'s4',spec:specs.s4,phys:null});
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
test('A good driver in a car he can have by then beats him, an average one is hardly quicker even alone on the road, summer and winter',t=>{
 // The Audi as Anda leaves it, and a Golf with 4Motion. His own car would be far quicker than both if he dared.
 const cars=[['audi80',{hibrids:true,lielsprauslas:true,stage2:35}],['golf',{hibrids:true,lielsprauslas:true,stage2:37,pilnpiedzina:true}]],mean=f=>(f(1)+f(2))/2;
 for(const snow of [false,true]){
  const his=mean(i=>lap(road,'audi80r',T.rivalSpec('ligonis','bmw',snow),T.driverOf(bosses.ligonis,'bmw',snow),snow,i)),tyres=snow?{radzes:true}:{riepas:'sporta'};
  const [good,average]=[players.good,players.average].map(d=>cars.map(([k,p])=>mean(i=>lap(road,k,T.tuned(specs[k],{...p,...tyres}),d,snow,i))));
  t.diagnostic((snow?'snow ':'dry ')+[his,...good,...average].map(x=>x.toFixed(1)).join(' '));
  assert.ok(good.every(x=>x<his&&x>his*.93)&&average.every(x=>x>his*.985),[his,...good,...average].join(' '));
 }
});
test('To the drag he brings an ordinary Audi 80, stronger than the one of Anda and weaker than the S4 of Gatis',()=>{
 const [b]=rivals('ligo2'),ps=id=>T.brings(id,true).ps;assert.equal(b.kind,'audi80');assert.ok(!b.fit&&T.brings('ligonis',true).shod.riepas==='trases');
 assert.ok(ps('anda')<ps('ligonis')&&ps('ligonis')<ps('gatis'),['anda','ligonis','gatis'].map(ps).join());
 const time=(id,name,kind)=>lap(T.routes[id],kind,T.dragSpec(name,'bmw',false),T.SPRINT,false,1,false,true);assert.ok(time('anda2','anda','audi80')>time('ligo2','ligonis','audi80')&&time('ligo2','ligonis','audi80')>time('gatis2','gatis','s4'));
});
