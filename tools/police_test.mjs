// The patrol of the night races, driven against a virtual player on real streets.
//   node tools/police_test.mjs        tests
//   node tools/police_test.mjs show   how each chase went
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
const out=await build({stdin:{resolveDir:fileURLToPath(new URL('../src/',import.meta.url)),contents:`
 export {bump} from './rivals.js';export {receiver} from './police-radio.js';export * from './police.js';export * from './career.js';export {town,blocked,drive,car,specs} from './town.js';export {restoreObjects,damageCount,treesDown,obstacles,addObstacle,strike} from './impacts.js'`},
 bundle:true,write:false,format:'esm',platform:'node',loader:{'.mp3':'binary','.bin':'binary','.hdr':'binary','.jpg':'dataurl'}});
const {bump,receiver,police,follower,career,town,blocked,drive,car,specs,restoreObjects,damageCount,treesDown,obstacles,addObstacle,strike,FAR,HELD}=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].contents).toString('base64'));
const show=process.argv[2]==='show',cars=['gc8','gsx','c5','civic','bmw','golf','golf3','t5','xc60','e91','e91d','e46t','e36ti','cls500','a4','superb','e90','m4','m5e60','g63'];
// The shortest way between hand-picked corners of the town, a point every two metres.
const nodes=new Map(),node=p=>{const k=p.map(v=>Math.round(v*10)).join();if(!nodes.has(k))nodes.set(k,{p,to:[]});return nodes.get(k)};
for(const r of town.roads)if(r.w>=4.7&&!r.dirt&&r.k!=='raceway')for(let i=1;i<r.p.length;i++){
 const a=node(r.p[i-1]),b=node(r.p[i]),d=Math.hypot(a.p[0]-b.p[0],a.p[1]-b.p[1]);a.to.push([b,d]);if(!r.one)b.to.push([a,d]);
}
const all=[...nodes.values()],at=([x,z])=>all.reduce((q,n)=>Math.hypot(n.p[0]-x,n.p[1]-z)<Math.hypot(q.p[0]-x,q.p[1]-z)?n:q);
function leg(a,b){
 const cost=new Map([[a,0]]),back=new Map(),open=new Set([a]),done=new Set();
 while(open.size){
  let n=null;for(const q of open)if(!n||cost.get(q)<cost.get(n))n=q;open.delete(n);done.add(n);
  if(n===b){const list=[];for(let q=b;q!==a;q=back.get(q))list.push(q.p);return list.reverse()}
  for(const [m,d] of n.to)if(!done.has(m)&&cost.get(n)+d<(cost.get(m)??Infinity)){cost.set(m,cost.get(n)+d);back.set(m,n);open.add(m)}
 }
 throw Error('no way');
}
function course(via){
 const stops=via.map(at),list=[stops[0].p];for(let i=1;i<stops.length;i++)list.push(...leg(stops[i-1],stops[i]));
 const path=[];let left=0;
 for(let i=1;i<list.length;i++){const [a,b]=list[i-1],[c,d]=list[i],n=Math.hypot(c-a,d-b);let t=left;for(;t<n;t+=2)path.push([a+(c-a)*t/n,b+(d-b)*t/n]);left=t-n}
 return path;
}
const paths={town:course([[1080,-317],[863,-249],[-187,-714],[-184,-857],[168,-779],[635,-606],[323,-527]]),north:course([[1549,-1099],[1111,-830],[782,-869],[402,-1169],[-167,-1681]])};
/** A night on one of the paths. `act(t,me)` may add trouble; pace is the player's courage. */
function night(kind,path,{snow=false,pace=.80,heat=0,seconds=240,act=()=>({})}={}){
 restoreObjects();
 const dir=Math.atan2(path[6][0]-path[4][0],path[4][1]-path[6][1]),me=Object.assign(car,{x:path[5][0],z:path[5][1],dir,speed:0,steer:0,slip:0,turn:0,spin:0,gas:0,locked:false,phys:null,kind,spec:null});
 const own={...me,spec:specs[kind]},p=police({snow}),log=[];
 const him=follower(own,path,{snow,at:5});p.start(path.length*2);p.heat=heat;
 let t=0,nearest=Infinity,cost=0,steps=0,spots=[];
 for(;t<seconds;t+=.01){
  const extra=act(t,own,p)||{};
  if(him.at>path.length-12&&!extra.stop)break;
  const input=extra.stop?{forward:false,back:own.speed>1,left:0,right:0,hand:own.speed<=1}:him.step(.01,pace,null);
  const hit=drive(.01,input,undefined,snow,own),before=p.cars.length,t0=performance.now();
  const event=p.step(.01,own,{struck:Math.max(hit,extra.struck||0),felled:!!extra.felled});cost+=performance.now()-t0;if(before)steps++;
  if(p.cars.length>before){const c=p.cars.at(-1).car;spots.push(Math.hypot(c.x-own.x,c.z-own.z));assert.ok(!blocked(c.x,c.z,.8))}
  if(p.seen)nearest=Math.min(nearest,p.distance);
  if(event)log.push([event,t]);
  if(event==='caught')break;
 }
 const r={t,log,nearest,spots,p,own,ms:cost/Math.max(1,steps),what:log.map(l=>l[0])};
 if(show)console.log(kind,snow?'ziema':'vasara',path.length*2+' m',t.toFixed(0)+' s','limit '+(20+path.length*2/(snow?12:16)).toFixed(0),log.map(([e,s])=>e+' '+s.toFixed(0)).join(', '),'nearest',nearest.toFixed(0),r.ms.toFixed(3)+' ms');
 return r;
}

test('An ordinary night race stays quiet, a slow and careless one does not',()=>{
 for(const kind of cars)for(const name in paths)assert.deepEqual(night(kind,paths[name]).what,[],kind+' '+name);
 const slow=night('bmw',paths.town,{pace:.09,seconds:330});assert.ok(slow.what.includes('call'),'dawdling');
 const crashes=night('bmw',paths.north,{act:t=>Math.abs(t%4-3)<.006&&t<20?{struck:9,felled:true}:{}});assert.ok(crashes.what.includes('call'),'crashes');
});
test('The patrol comes from out of sight, sees the player and can be shaken off in every standard car',()=>{
 const found=[0,0];
 for(const snow of [false,true])for(const kind of cars)for(const name in paths){
  const chase=from=>night(kind,paths[name],{snow,act:(t,me,p)=>{if(Math.abs(t-from)<.006)p.heat=120}}),away=r=>!r.what.includes('caught')&&(r.what.includes('escaped')||r.p.escape>0||r.p.distance>40);
  // Once in a while the patrol comes out right in front of him, whatever the car. Then he has to get away a second earlier and a second later.
  let r=chase(18);if(!away(r)){const again=[17,19].map(chase);assert.ok(again.every(away),kind+' '+name+' gets away');r=again[0]}
  assert.ok(r.what[0]==='call'&&r.spots.every(d=>d>=70),name+' '+r.what);
  if(r.what.includes('seen'))found[+snow]++;
 }
 assert.ok(found.every(n=>n>=2),'they do arrive, also on snow: '+found);
});
test('It does catch up with someone who hesitates, and stopping beside it is the end',()=>{
 let seen=0;
 for(const kind of cars){
  const r=night(kind,paths.town,{act:(t,me,p)=>{if(Math.abs(t-18)<.006)p.heat=120;return {stop:t>30}}});
  assert.equal(r.what.at(-1),'caught',kind+' '+r.what);assert.ok(r.what.includes('seen'));seen++;
  assert.ok(!r.p.chasing&&!r.p.race&&r.t<75,'over at once');
 }
 assert.equal(seen,cars.length);
});
test('In the free drive only felled trees call it, never speed or crashes',()=>{
 const free=(pace,{seconds=200,act=()=>({}),kind='t5'}={})=>{
  restoreObjects();const path=paths.town,own=Object.assign(car,{x:path[5][0],z:path[5][1],dir:Math.atan2(path[6][0]-path[4][0],path[4][1]-path[6][1]),speed:0,steer:0,slip:0,turn:0,spin:0,gas:0,locked:false,phys:null,kind,spec:specs[kind]}),p=police(),him=follower(own,path,{at:5}),log=[];
  let most=0,top=0;for(let t=0;t<seconds&&him.at<path.length-12;t+=.01){const hit=drive(.01,him.step(.01,pace,null),undefined,false,own),e=p.step(.01,own,{struck:hit,free:true,...act(t,own,p)});if(e)log.push(e);most=Math.max(most,p.cars.length);top=Math.max(top,p.level)}
  return {log,most,top,p};
 };
 assert.deepEqual(free(.3).log,[],'calm');
 const rough=free(.8,{act:t=>t%2<.006?{struck:9,felled:true}:{}});assert.ok(!rough.log.length&&rough.p.heat===0,'signs and fences');
 const wild=free(.8,{act:t=>t%2<.006?{struck:9,felled:true,trees:1}:{}});assert.ok(wild.log.includes('call')&&wild.top>=3&&wild.most>=2&&wild.most<=3,JSON.stringify([wild.log,wild.top,wild.most]));
 assert.deepEqual(free(.8,{act:t=>({free:false,trees:t%2<.006?1:0})}).log,[],'not on an errand');
 // Speed alone, 200 km/h on a straight that never ends.
 const p=police(),me={x:0,z:0,dir:0,speed:55,kind:'t5'};for(let i=0;i<9000;i++)assert.equal(p.step(.01,me,{free:true}),'');assert.equal(p.heat,0,'speed');
 // Two trees are forgotten; the third soon after them is one too many, and that call is not taken back.
 const fell=()=>p.step(.01,me,{free:true,trees:1}),wait=s=>{for(let i=0;i<s*100;i++)p.step(.01,me,{free:true})};
 fell();wait(5);fell();assert.ok(p.heat>80&&p.heat<100);wait(100);assert.equal(p.heat,0,'forgotten');
 fell();wait(10);fell();wait(10);fell();assert.ok(p.heat>=100);wait(60);assert.ok(p.heat>=100,'still coming');
});
test('A felled tree is told apart from other things',()=>{
 restoreObjects();addObstacle({kind:'lamp',x:5000,z:5000,height:8});const hit=kind=>{const o=obstacles.find(o=>o.kind===kind&&!o.down);strike({kind:'t5',x:o.x,z:o.z+2,dir:0,slip:0,speed:40},o.x,o.z+2);assert.ok(o.down,kind)};
 hit('lamp');assert.ok(damageCount()>0);const before=treesDown();hit('tree');assert.ok(treesDown()>before);restoreObjects();assert.equal(treesDown(),0);
});
test('Nothing happens without a night race; at most two cars; the chase outlives the race',()=>{
 const p=police(),me={x:0,z:0,dir:0,speed:0,kind:'bmw'};
 for(let i=0;i<5000;i++)assert.equal(p.step(.01,me,{struck:12,felled:true}),'');
 assert.ok(!p.chasing&&p.heat===0&&p.siren.distance===Infinity&&!p.siren.on);
 let after=false;
 const r=night('bmw',paths.town,{act:(t,me,p)=>{assert.ok(p.cars.length<=2);if(Math.abs(t-18)<.006)p.heat=230;if(p.chasing&&t>24&&p.race)p.finish();if(!p.race&&p.chasing)after=true}});
 assert.ok(after&&r.p.heat===0,'still chased after the finish');
 assert.ok(r.ms<.5,'cheap: '+r.ms);
});
test('A fine is modest and an empty purse is never an obstacle',()=>{
 const c=career();
 for(const money of [0,20,250,3000,1e6]){c.state.money=money;const cost=c.fine();assert.ok(cost>=0&&cost<=300&&cost<=money&&c.state.money===money-cost)}
 assert.ok(damageCount()>=0&&FAR>50&&HELD>=3);
});

test('Vaiņodes iela: unmarked backup, room to pass the roadblock, a physical rear-corner strike',()=>{
 restoreObjects();
 const x=355,z=201.41,dir=1.5260647905840174,f=Math.sin(dir),g=-Math.cos(dir);
 const me={x,z,dir,kind:'golf3',speed:14,slip:0,turn:0},calls=[];
 const p=police({snow:false,bump,dispatch:(key,spot)=>calls.push({key,spot})});
 for(let i=-100;i<=0;i++)p.trail.push([x+2*i*f,z+2*i*g]);
 p.heat=375;
 for(let i=0;i<3;i++)assert.equal(p.step(.01,me,{free:true}),'call');
 assert.deepEqual(p.others().filter(c=>c.unmarked).map(c=>c.kind),['e91','bora']);
 assert.ok(!p.block);
 Object.assign(p.cars[0].car,{x:x-10*f,z:z-10*g,speed:15,dir});
 p.cars[0].pilot.at=95;p.visible=p.seen=true;
 let hit=0;
 for(let i=0;i<600;i++){
  me.x+=f*me.speed*.01;me.z+=g*me.speed*.01;
  p.step(.01,me,{free:true});hit=Math.max(hit,p.hit);
 }
 assert.deepEqual(calls.map(c=>c.key),['block','ram']);
 const b=p.block,van=p.others().find(o=>o.id==='police-block');
 assert.equal(van.kind,'t5vp');assert.equal(van.real,b);assert.ok(van.police&&!van.unmarked);
 assert.equal(b.spec.mass.length,3.4);assert.equal(b.spec.engine,specs.t5.engine);
 assert.equal(p.others().length,3);
 assert.equal(p.others().filter(c=>c.real===b&&c.name==='Blokāde').length,1);
 assert.equal(calls[0].spot.street,'Vaiņodes iela');
 assert.ok(Math.hypot(b.x-x,b.z-z)>100&&Math.abs(Math.cos(b.dir-dir))<.1);
 assert.ok(!blocked(b.x+g*6,b.z-f*6,1.2));
 assert.ok(hit>0&&Math.abs(me.turn)>.05);
 Object.assign(me,{x:b.x-f*2.9,z:b.z-g*2.9,dir,speed:15,slip:0,turn:0});
 p.step(.01,me,{free:true});assert.ok(p.hit>0&&Math.abs(b.speed)>0);
 p.end();assert.equal(p.block,null);assert.deepEqual(p.others(),[]);
});

test('Dispatch prioritises warnings and keeps the street in the caption',()=>{
 const clips=[],r=receiver({radio:bytes=>clips.push(bytes)});
 r.send('call');r.send('e91');assert.equal(clips.length,1);
 r.send('block','Vaiņodes iela');assert.match(r.text,/Vaiņodes iela/);
 r.step(4);assert.equal(r.text,'');assert.equal(clips.length,2);
 assert.ok(clips.every(b=>b.byteLength>1000));
});

// A controlled approach on the straight part of Vaiņodes iela.
function straight(heat){
 restoreObjects();
 const x=355,z=201.41,dir=1.5260647905840174,f=Math.sin(dir),g=-Math.cos(dir);
 const player={x,z,dir,kind:'golf3',speed:14,slip:0,turn:0},calls=[];
 const p=police({snow:false,bump,dispatch:key=>calls.push(key)});
 for(let i=-100;i<=0;i++)p.trail.push([x+2*i*f,z+2*i*g]);
 p.heat=heat;
 for(let i=0;i<(heat<340?2:3);i++)p.step(.01,player,{free:true});
 for(const [i,d] of [10,23].entries()){
  Object.assign(p.cars[i].car,{x:x-d*f,z:z-d*g,speed:15,dir});
  p.cars[i].pilot.at=100-Math.round(d/2);
 }
 p.visible=p.seen=true;
 function tick(){
  player.x+=f*player.speed*.01;player.z+=g*player.speed*.01;
  p.step(.01,player,{free:true});
 }
 return {p,player,tick,calls,lead:c=>(c.x-player.x)*f+(c.z-player.z)*g};
}

test('One car passes, pulls in and slows while another follows. A turn aborts the pass',()=>{
 const {p,player,tick,calls,lead}=straight(230);
 for(let i=0;i<500;i++)tick();
 assert.deepEqual(calls,['left','cut']);
 assert.ok(lead(p.cars[0].car)>4&&p.cars[0].car.speed<player.speed);
 assert.ok(lead(p.cars[1].car)<0);
 const turn=straight(230);turn.tick();turn.player.dir+=.7;turn.tick();turn.player.dir-=.7;
 for(let i=0;i<480;i++)turn.tick();
 assert.deepEqual(turn.calls,['left']);
});

test('Without room for a roadblock the third patrol pursues in the T5',()=>{
 const {p,player}=straight(230);
 p.heat=350;
 // Traffic occupies both possible roadblock lanes ahead.
 const near=Array.from({length:10},(_,i)=>({x:player.x+100+i*8,z:player.z-6}));
 assert.equal(p.step(.01,player,{free:true,near}),'call');
 const van=p.cars[2].car;
 assert.equal(van.kind,'t5vp');
 assert.equal(van.spec.id,'t5vp');
 const x=van.x;
 for(let i=0;i<100;i++)p.step(.01,player,{free:true,near});
 assert.equal(p.block,null);
 assert.ok(van.x>x+5);
 assert.equal(p.others().filter(c=>c.kind==='t5vp').length,1);
});

test('At maximum heat the same three officers block, give chase again and never gain a fourth car',()=>{
 const {p,tick,calls}=straight(650);
 const original=p.others().map(o=>o.real);
 tick();
 const block=p.block;
 assert.ok(original.includes(block));
 for(let i=0;i<1100;i++){
  tick();
  const cars=p.others();
  assert.equal(cars.length,3);
  assert.ok(cars.every((o,j)=>o.real===original[j]));
 }
 assert.ok(calls.includes('passed')&&block.speed>0);
 assert.equal(p.block,null);
 p.end();assert.deepEqual(p.others(),[]);
});

test('Radio reacts to braking and acceleration, varies repeat warnings and keeps quiet during a cut',()=>{
 const clips=[],r=receiver({radio:bytes=>clips.push(bytes)});
 const p={seen:true,visible:true,time:1,distance:32,cars:[{}]},player={speed:10,dir:0};
 r.step(.01,p,player);p.time+=3;player.speed=20;r.step(3,p,player);
 assert.match(r.text,/Uzņem ātrumu/);
 p.time+=5;player.speed=9;r.step(5,p,player);assert.match(r.text,/bremzē/);
 r.send('cut');r.send('close');assert.match(r.text,/Griežu/);
 r.send('block');r.step(4);r.send('block');assert.notEqual(clips.at(-1),clips.at(-2));
 assert.match(r.text,/Slēdzam joslu/);
});
