// Tests of the career: money, workshops, the remap, fuel, smoke and the dyno.
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
const out=await build({stdin:{resolveDir:fileURLToPath(new URL('../src/',import.meta.url)),contents:`
 export * from './career.js';export * from './tuning.js';export * from './dyno.js';export {move} from './dynamics.js';
 export {bmw} from './spec-bmw.js';export {golf} from './spec-golf.js';export {gatis,bosses} from './dialogue.js'`},
 bundle:true,write:false,format:'esm',platform:'node',loader:{'.bin':'binary'}});
const {career,events,parts,remap,stock,gain,tuned,peak,soot,tanks,burn,dyno,move,bmw,golf,gatis,bosses}=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].contents).toString('base64'));
const specs={bmw,golf},keys={forward:true,back:false,left:false,right:false,hand:false};
const sprint=spec=>{const c={speed:0,slip:0,steer:0,turn:0,dir:0};let t=0;while(c.speed*3.6<100&&t<60){move(c,.01,keys,0,0,spec);t+=.01}return t};
const rich=(o={})=>{const c=career(o);c.state.money=1e6;return c};

test('Bosses open one after another and only a win counts',()=>{
 const c=career(),ladder=events.filter(e=>e.boss).map(e=>e.id);
 assert.deepEqual(ladder,['eduards','dubults','klavs','gatis']);
 ladder.forEach((id,i)=>{
  ladder.forEach((other,j)=>assert.equal(c.open(other),j<=i,id+' '+other));
  const money=c.state.money,lost=c.finish(id,false,100);
  assert.ok(!lost.first&&lost.money>0&&c.state.money>money&&c.state.beaten===i,'a defeat opens nothing');
  const won=c.finish(id,true,90),again=c.finish(id,true,80);
  assert.ok(won.first&&won.money>again.money&&again.money>lost.money&&again.record&&c.state.best[id]===80);
  assert.equal(c.state.beaten,i+1,'a repeated win does not skip a boss');
 });
 assert.ok(c.done&&c.next()===null&&events.every(e=>c.open(e.id)));
 for(const e of events)assert.ok(bosses[e.talk].intro.length&&bosses[e.talk].win.length&&bosses[e.talk].lose.length);
});
test('Both parts can be paid for by racing, each car keeps its own tune',()=>{
 const c=career();c.finish('eduards',true,60);
 assert.equal(c.buy('golf','sprauslas'),'ok');assert.equal(c.buy('golf','sprauslas'),'have');assert.equal(c.buy('golf','turbo'),'money');
 assert.ok(!c.car('bmw').sprauslas&&c.car('classic')===null&&c.spec('classic')===null);
 assert.ok(peak(c.spec('golf')).ps>peak(golf).ps*1.049&&Math.abs(peak(c.spec('bmw')).ps-peak(bmw).ps)<1e-9);
});
test('Every upgrade is felt in power, torque and acceleration',()=>{
 for(const id in specs){
  const spec=specs[id],base=peak(spec),slow=sprint(spec);
  for(const [t,want] of [[{...stock(),turbo:true},.07],[{...stock(),sprauslas:true},.05],[{...stock(),ecu:8},.08],[{turbo:true,sprauslas:true,ecu:15},.27]]){
   const p=peak(tuned(spec,t));
   assert.ok(Math.abs(gain(t)-want)<1e-9&&Math.abs(p.kw/base.kw-1-want)<.001&&Math.abs(p.nm/base.nm-1-want)<.002,id+JSON.stringify(t));
   assert.ok(sprint(tuned(spec,t))<slow-.05,id+' is quicker');
  }
 }
 assert.equal(tuned(bmw,stock()),tuned(bmw,stock()),'the same tune is one object');
});
test('Gatis rolls 4 to 15 per cent, replaces the old map and is sometimes busy',()=>{
 const c=rich(),seen=new Set();let busy=0,total=0,last='';
 for(let i=0;i<20000;i++){
  const money=c.state.money=1000,before=c.car('bmw').ecu,r=c.remap('bmw');total++;
  if(r.result==='busy'){
   busy++;assert.ok(last!=='busy'&&gatis.busy.includes(r.say)&&c.state.money===money&&c.car('bmw').ecu===before&&c.state.busy>0&&c.state.busy<=90);
   assert.equal(c.remap('bmw').result,'busy');c.step(91,'bmw',null);
  }else{
   seen.add(r.n);assert.ok(r.before===before&&c.car('bmw').ecu===r.n&&c.state.money===money-remap.price&&r.say===gatis.remap(r.n));
   assert.ok(Math.abs(gain(c.car('bmw'))-r.n/100)<1e-9,'never stacks');
  }
  last=r.result;
 }
 assert.deepEqual([...seen].sort((a,b)=>a-b),Array.from({length:12},(_,i)=>i+4));
 assert.ok(busy/total>.1&&busy/total<.3,'busy '+busy/total);
 const mean=shape=>{const c=rich();let sum=0,n=0;for(let i=0;i<4000;i++){c.state.money=1000;c.state.busy=0;c.car('golf').shape=shape;const r=c.remap('golf');if(r.n){sum+=r.n;n++}}return sum/n};
 assert.ok(mean(100)>mean(0)+.7,'a car in good shape does better');
 assert.deepEqual([4,7,8,11,12,14,15].map(n=>gatis.remap(n).slice(0,12)),['Šodien kaut ','Šodien kaut ','Nu tagad jau','Nu tagad jau','Šodien man l','Šodien man l','Bļāviens, ši']);
});
test('Fuel is burnt by driving, faster with a keen remap, and can always be had',()=>{
 for(const id in specs){
  const minute=t=>{const c={speed:0,slip:0,steer:0,turn:0,dir:0},spec=tuned(specs[id],t);let l=0;for(let i=0;i<6000;i++){move(c,.01,keys,0,0,spec);l+=burn(.01,c.engine,spec,t)}return l};
  const plain=minute(stock()),keen=minute({turbo:true,sprauslas:true,ecu:15});
  assert.ok(keen>plain*1.2&&tanks[id]/plain>8&&tanks[id]/keen>6,id+' '+plain.toFixed(1)+' '+keen.toFixed(1)+' l/min flat out');
 }
 const c=career(),t=c.car('golf');t.fuel=0;c.state.money=0;
 const weak={speed:0,slip:0,steer:0,turn:0,dir:0};for(let i=0;i<3000;i++)move(weak,.01,keys,0,0,c.spec('golf'));
 assert.ok(weak.speed>5&&sprint(c.spec('golf'))>25,'crawls on an empty tank');
 assert.equal(c.refuel('golf').result,'credit');assert.equal(t.fuel,10);assert.equal(c.refuel('golf').result,'money');
 c.state.money=20;const r=c.refuel('golf');assert.ok(r.cost<=20&&c.state.money===0&&t.fuel>21);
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
  assert.ok(run.points.length>100&&run.points.every((q,i)=>q.every(Number.isFinite)&&(!i||q[0]>run.points[i-1][0]))&&events.length>8,'graph and fuel cut');
 }
 for(const g of [0,.08,.15,.27])assert.ok(gatis.dyno(g).length>1);
});
test('Progress survives a restart, damaged storage does not break the game',()=>{
 let text=null;const c=career({save:s=>text=s});c.state.money=5000;c.finish('eduards',true,70);c.buy('bmw','turbo');c.car('bmw').ecu=0;while(!c.car('bmw').ecu){c.state.busy=0;c.remap('bmw')}
 c.step(9,'bmw',{rpm:3000,load:1});
 const d=career({saved:text});assert.deepEqual(d.state,c.state);
 for(const saved of ['','{','null','[]','5','{"money":-5,"beaten":99,"cars":{"bmw":{"ecu":900,"fuel":"x"}},"hour":1e9}']){
  const s=career({saved}).state;assert.ok(s.money>=0&&s.beaten<=4&&s.cars.bmw.ecu<=15&&s.cars.bmw.fuel===63&&s.hour<24,saved);
 }
});
