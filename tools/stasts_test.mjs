// Tests of the story the game begins with: its order, its race and the way to the shop.
//   node tools/stasts_test.mjs show    how the race goes for an average and a good driver
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
const out=await build({stdin:{resolveDir:fileURLToPath(new URL('../src/',import.meta.url)),contents:`
 export * from './story.js';export {storyRoute,routes} from './routes.js';export * from './rivals.js';export {getz} from './ditch.js';export {specs} from './specs.js';
 export {car,drive,surface,blocked,carBlocked,closest,places,spawn} from './town.js';export {restoreObjects,takeHits,advanceImpacts} from './impacts.js';
 export {career,fresh,storyIn,TOLD} from './career.js'`},bundle:true,write:false,format:'esm',platform:'node',loader:{'.bin':'binary','.hdr':'binary','.jpg':'dataurl'}});
const T=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].contents).toString('base64'));
const {tale,talk,drop,SLIP,storyRoute,getz}=T;
const ditch=()=>{let best=Infinity,at=0;storyRoute.track.forEach(([x,z],i)=>{const d=Math.hypot(x-getz.x,z-getz.z);if(d<best){best=d;at=i}});return {left:storyRoute.length-(at-storyRoute.first)*2,away:best}};
/** The whole race with a computer driver in the Getz, up to where it lets go. */
function drive(who,snow,seed){
 T.restoreObjects();
 const r=T.race({id:'sakums',route:storyRoute,snow,against:'getz',seed}),car={...T.car,...r.grid,speed:0,slip:0,turn:0,steer:0,kind:'getz',spec:T.specs.getz,phys:null};
 let n=seed*7919+1,t=0,type=0,lead=0,behind=0,hits=0;const random=()=>(n=(n*16807)%2147483647)/2147483647;random();
 const me=T.pilot(car,storyRoute,who,{snow,random,at:storyRoute.first}),end=ditch(),gaps=[];
 while(t<240&&r.state!=='done'){
  t+=.01;const input=me.step(.01,1,r.cars.map(c=>c.car),r.state!=='countdown'&&r.time>.25);
  if(Math.round(t*100)%5===0)type=T.surface(car).type;
  if(r.state!=='countdown')T.drive(.01,input,type,snow,car);
  if(r.step(.01,car)>1)hits++;T.advanceImpacts(.01);T.takeHits();
  const gap=r.cars[0].track.metres-(storyRoute.length-r.left);if(r.state==='run'){r.place===1?lead++:behind++;if(Math.round(r.time*100)%1000===0)gaps.push(Math.round(gap))}
  if(r.left-end.left<SLIP&&Math.hypot(car.x-getz.x,car.z-getz.z)<70)return {time:r.time,speed:car.speed*3.6,gap,ahead:lead/(lead+behind),hits,gaps};
 }
 return null;
}
const drivers={average:{pace:.70,slip:.09},good:{pace:.86,slip:.03}};
if(process.argv[2]==='show'){
 for(const snow of [false,true])for(const who in drivers)for(const seed of [1,2]){const r=drive(drivers[who],snow,seed);console.log(snow?'ziema':'vasara',who,r&&JSON.stringify({...r,time:+r.time.toFixed(1),speed:Math.round(r.speed),gap:Math.round(r.gap),ahead:+r.ahead.toFixed(2)}))}
 process.exit();
}
const at={left:500,away:500,crash:null,goal:500,speed:0};
test('The race, the ditch, the van and the Golf 3 come in this order and wait for the player',()=>{
 const s=tale(0),seen=[];let now={...at};const step=(n=1)=>{for(let i=0;i<n;i++){const e=s.step(.05,now);if(e)seen.push(e)}},hear=()=>{let n=0;while(s.line&&n++<20)s.next();return n};
 step(200);assert.deepEqual(seen,[]);assert.equal(s.line[0],'Gatis');assert.equal(hear(),talk.start.length);
 step(100);assert.deepEqual(seen,['race']);
 now={...at,left:SLIP-1,away:SLIP,speed:1};step();assert.equal(s.scene,'drive','does not tumble at walking pace');
 now.speed=25;step();assert.equal(s.scene,'crash');now={...now,crash:.5};step(100);assert.equal(s.scene,'crash');now.crash=1;step(40);assert.equal(s.line,talk.ditch[0]);
 hear();step(5);assert.ok(s.black>0);step(60);assert.ok(s.act===1&&s.black===0&&s.line===talk.van[0]);hear();
 now={...at,goal:5,speed:8};step(100);assert.equal(s.scene,'drive','drives through');now.speed=0;step(20);assert.ok(s.hold>0);now.speed=9;step();assert.equal(s.hold,0);
 now.speed=0;step(80);assert.equal(s.line,talk.pay[0]);assert.equal(s.black,0);hear();step(60);assert.ok(s.act===2&&s.line===talk.mine[0]);hear();step(3);
 assert.deepEqual(seen,['race','slip','crashed','swap','unloaded','swap','over']);assert.equal(tale(1).line,talk.van[0]);
});
test('A new career begins with the story, an old one has it behind it, and it is kept',()=>{
 let text=null;const c=T.career({save:s=>text=s});assert.equal(c.state.story,0);assert.equal(T.storyIn(null),0);assert.equal(T.storyIn(T.fresh()),0);assert.equal(T.storyIn(T.fresh(3)),T.TOLD);
 c.tell(1);assert.equal(T.storyIn(text),1);assert.deepEqual(T.career({saved:text}).cars,['golf3']);c.tell(0);assert.equal(T.storyIn(text),1);c.tell(T.TOLD);assert.equal(T.storyIn(text),T.TOLD);
 const old='{"version":2,"money":300}',d=T.career({saved:old,save:s=>text=s});assert.equal(d.state.story,T.TOLD);assert.ok(d.has('t5')&&d.has('bora'));d.store();
 assert.ok(T.career({saved:text}).has('t5'),'an old player keeps them after a restart too');
 const e=T.career({save:s=>text=s});e.finish('diena1',true,99);assert.equal(T.storyIn(text),T.TOLD,'no story after the first win');
});
test('The race runs on open road past the ditch, with room for both cars',()=>{
 const r=storyRoute,end=ditch();assert.equal(r.grid(2).length,2);assert.ok(end.away<8&&end.left>40&&r.length-end.left>1000,JSON.stringify(end));
 for(const [x,z] of r.track)assert.ok(!T.blocked(x,z,.9),x+','+z);
 assert.ok(!Object.values(T.routes).includes(r)&&!T.races.some(e=>e.id==='sakums'),'no race of the career');
});
test('Whoever drives, the Getz reaches the ditch at speed with the Golf close by',()=>{
 for(const snow of [false,true])for(const who in drivers){
  const r=drive(drivers[who],snow,1);assert.ok(r,'reaches the ditch '+who+snow);assert.ok(r.speed>(snow?20:40)&&r.speed<140&&r.time<150&&Math.abs(r.gap)<170,JSON.stringify(r));
 }
});
test('The van can stop at the shop, and there the Golf 3 has room',()=>{
 for(const kind of ['t5','golf3'])for(const dir of [-3.12,.02])assert.ok(!T.carBlocked(drop.x,drop.z,dir,kind),kind);
 const q=T.closest(drop.x,drop.z);assert.equal(q.s.r.name,'Aizputes iela');assert.ok(q.d<drop.r-3,'the ring reaches the road');
});
test('Every line of the story has a recording, and there is none too many',()=>{
 const want=Object.entries(talk).flatMap(([scene,list])=>list.map((_,i)=>scene+(i+1)+'.mp3')).sort(),code=fs.readFileSync('src/voices.js','utf8');
 assert.deepEqual(fs.readdirSync('src/voices').sort(),want);
 for(const f of want)assert.ok(code.includes("'./voices/"+f+"'")&&fs.statSync('src/voices/'+f).size>5000,f);
});
