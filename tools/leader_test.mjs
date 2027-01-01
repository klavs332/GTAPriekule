// Duelis: punkti par starpību, 200 m izšķir, un pretinieks brauc pats bez trases. Bez pārlūka.
import test from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
const out=await build({stdin:{resolveDir:'src',contents:`export * from './leader.js';export * from './roam.js';export {car,drive,closest,blocked,wrap,specs} from './town.js';export {rivals} from './rivals.js';export {levels} from './difficulty.js';
 export {events,byPoints} from './career.js';export {restoreObjects,takeHits,advanceImpacts} from './impacts.js'`},bundle:true,write:false,format:'esm',loader:{'.bin':'binary','.hdr':'binary','.jpg':'dataurl'}});
const G=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].contents).toString('base64'));
const dice=n=>()=>(n=n*16807%2147483647)/2147483647,{DUEL}=G;
// Keep the dry overtaking scenarios on the same tuned Passat even as new cars enter the draw.
const passat=[{...G.rivals('lideris1')[0],kind:'b6',equal:true,tune:{hibrids:true,lielsprauslas:true,stage2:41,amortizatori:true,salons:true,kausi:true}}];
const begin=(seed=5,snow=false,first='he',entries)=>{G.restoreObjects();const r=G.leader({id:'lideris1',snow,seed,first,entries}),me={...G.car,...r.grid,speed:0,slip:0,kind:'bmw',spec:G.specs.bmw};for(let i=0;i<301;i++)r.step(.01,me);return [r,me,r.cars[0].car]};
const on=(r,me)=>{r.step(.01,me);G.advanceImpacts(.01);G.takeHits()};
test('A way nobody has planned stays on the paved streets and never ends',()=>{
 for(let s=1;s<=12;s++){
  const {start}=G.arenas[s%2?'lideris1':'anda2'],w=G.roam(start.x,start.z,start.dir+s,dice(s*77));w.grow(600);const first=w.points.slice(0,200).map(String);w.grow(2500);
  assert.deepEqual(w.points.slice(0,200).map(String),first,'what he has driven stays');assert.ok(w.points.length>1500);
  w.points.forEach(([x,z],i)=>{const q=G.closest(x,z,true);assert.ok(q.d<q.s.r.w/2+1&&!q.s.r.dirt&&!G.blocked(x,z,1.1),s+' '+i);if(i)assert.ok(Math.hypot(x-w.points[i-1][0],z-w.points[i-1][1])<2.3)});
 }
});
test('The gap is measured along the way of the leader, and circles do not make it longer',()=>{
 const t=G.trail({x:0,z:0,dir:0});for(let i=1;i<=50;i++)t.mark({x:0,z:-i});for(let i=1;i<=50;i++)t.mark({x:i,z:-50});
 assert.ok(Math.abs((t.points.length-1)*2-100)<=2);assert.ok(Math.abs(t.dir-Math.PI/2)<.01);
 assert.equal(t.find({x:1,z:-20}),10);assert.equal(t.find({x:-60,z:-20}),10,'off the trail he stays where he was');assert.equal(t.find({x:40,z:-49}),45,'a short cut that comes back counts');
});
test('Every duel has a clear, straight street ahead of its rolling start',()=>{
 for(const {id,grid,start:{dir}} of Object.values(G.arenas))for(const {x,z} of grid())for(let d=0;d<=70;d+=2){
  const u=x+Math.sin(dir)*d,v=z-Math.cos(dir)*d,q=G.closest(u,v,true);assert.ok(q.d<1&&!q.s.r.dirt&&!G.blocked(u,v,1.2),id+' '+d+' m');
 }
});
const put=(me,his,d,extra=0)=>Object.assign(me,{x:his.x-Math.sin(his.dir)*d,z:his.z+Math.cos(his.dir)*d,dir:his.dir,speed:his.speed+extra,slip:0});
test('Both runs begin rolling: 50 km/h, one behind the other on the street, and nothing counts before the start',()=>{
 for(const lead of ['he','me'])for(const snow of [false,true]){
  G.restoreObjects();const r=G.leader({id:'lideris1',snow,seed:5,first:lead}),me={...G.car,...r.grid,speed:0,slip:0,kind:'golf3',spec:G.specs.golf3,phys:null},his=r.cars[0].car,start={x:me.x,z:me.z};let n=0;
  const check=()=>{while(r.state==='countdown'){assert.ok(r.rolling);G.drive(.01,r.rolling,undefined,snow,me);on(r,me);n++;
    for(const c of [me,his])assert.ok(Math.abs(c.speed*3.6-50)<.1&&!G.blocked(c.x,c.z,1)&&G.closest(c.x,c.z,true).d<1,lead+' '+n);
    assert.ok(Math.abs(Math.hypot(me.x-his.x,me.z-his.z)-14)<.3&&r.duel.points===0||r.duel.run===2)}
   assert.ok(r.rolling===null&&Math.abs(Math.hypot(me.x-start.x,me.z-start.z)-50/3.6*3)<1.5);
   assert.ok(me.engine.gear>0&&me.engine.rpm>1000&&me.engine.rpm<5000,'in a gear that fits: '+me.engine.gear+' '+me.engine.rpm);
   for(let i=0;i<50;i++){G.drive(.01,{forward:1,back:0,left:0,right:0,hand:false},undefined,snow,me);on(r,me)}assert.ok(me.speed*3.6>50&&his.speed*3.6>45,'nobody brakes: '+me.speed*3.6+' '+his.speed*3.6)};
  check();while(r.state==='run'){put(me,his,lead==='he'?30:-30);on(r,me)}while(r.state==='break')on(r,me);Object.assign(start,{x:r.grid.x,z:r.grid.z});Object.assign(me,r.grid,{speed:0});check();assert.equal(r.duel.run,2);
 }
});
test('Who gets away by 200 m in the first run has won, and there is no second one',()=>{
 const [r,me,his]=begin();assert.equal(r.state,'run');assert.ok(!r.duel.leads&&r.place===2&&r.duel.run===1);
 // The player stays on the grid: the other one drives away.
 while(r.state==='run'&&r.time<100)on(r,me);
 assert.ok(r.state==='done'&&r.duel.run===1&&r.result.why==='far'&&!r.result.won&&r.result.place===2&&r.result.time===0,'nobody is paid for standing');
 assert.ok(Math.hypot(his.x-me.x,his.z-me.z)<=DUEL.far*1.05&&r.result.points>50);
});
test('Whoever overtakes in the first run burns the points half as fast again, and may get away himself',()=>{
 const [r,me,his]=begin();for(let i=0;i<500;i++){put(me,his,20);on(r,me)}
 const n=r.duel.points;assert.ok(n>=5&&!r.duel.leads);
 for(let i=0;i<100;i++){put(me,his,-12,1);on(r,me)}
 assert.ok(r.duel.leads&&r.place===1&&r.field[0].me);for(let i=13;i<60;i++){put(me,his,-i);on(r,me)}const kept=r.duel.points;
 for(let i=0;i<100;i++){put(me,his,-60);on(r,me)}
 assert.ok(kept<=n+3&&kept-r.duel.points>=60*DUEL.rate*DUEL.passed-2&&kept-r.duel.points<=60*DUEL.rate*DUEL.passed*1.3+2,kept+' '+r.duel.points);
 put(me,his,-230);on(r,me);assert.ok(r.state==='done'&&r.result.won&&r.result.why==='far'&&r.result.time>0);
});
test('Whoever overtakes the leader and stays in front for ten seconds has won, in either run',()=>{
 const pass=(r,me,his,seconds)=>{for(let i=0;i<60;i++){put(me,his,-12,1);on(r,me)}for(let i=60;i<seconds*100&&r.state==='run';i++){put(me,his,-30);on(r,me)}};
 {const [r,me,his]=begin(5,false,'he',passat);for(let i=0;i<300;i++){put(me,his,20);on(r,me)}assert.equal(r.duel.hold,null);
  pass(r,me,his,6);assert.ok(r.state==='run'&&r.duel.hold>3&&r.duel.hold<6,'still time: '+r.duel.hold);
  // He gets back in front: the seconds begin anew.
  for(let i=0;i<400&&r.duel.hold!==null;i++){put(me,his,12,-1);on(r,me)}assert.equal(r.duel.hold,null);
  pass(r,me,his,8);assert.equal(r.state,'run');pass(r,me,his,12);assert.ok(r.result.won&&r.result.why==='passed'&&r.duel.run===1)}
 {const [r,me,his]=mine(60);for(let i=0;i<300;i++){put(me,his,20);on(r,me)}const n=r.duel.points;pass(r,me,his,12);assert.ok(n-r.result.points<=3,'his points stand still');assert.ok(r.result.won&&r.result.why==='passed'&&r.duel.run===2,'the leader of the first run in the second')}
 {const [r,me,his]=begin(5,false,'me');while(r.duel.hold===null&&r.state==='run'&&r.time<60)on(r,me); // he drives past, and the player follows too late
  while(r.state==='run'&&r.time<90){if(r.duel.gap>25)put(me,his,25);on(r,me)}assert.ok(!r.result.won&&r.result.why==='passed','and so does the opponent')}
});
/** The first run to its end, so many metres behind him, and the second one ready to go. */
const first=(gap,seed)=>{
 const [r,me,his]=begin(seed);assert.equal(r.duel.mine,false);while(r.state==='run'){put(me,his,gap);on(r,me)}
 assert.equal(r.state,'break');assert.ok(Math.abs(r.time-DUEL.time)<.02);const n=r.duel.points;assert.ok(n>gap*DUEL.rate*DUEL.time*.9,n+' points');
 while(r.state==='break')on(r,me);assert.equal(r.state,'countdown');assert.ok(r.duel.run===2&&r.duel.points===n&&r.duel.most===n&&r.duel.leads&&r.place===1);
 const g=r.grid;assert.ok((g.x-his.x)*Math.sin(g.dir)-(g.z-his.z)*Math.cos(g.dir)>10&&his.speed===0,'now the player stands in front');Object.assign(me,g,{speed:0});
 while(r.state==='countdown')on(r,me);return [r,me,his,n];
};
test('When the time of the first run is up the second one burns the points, and with the last one the player has won',()=>{
 const [r,me,his,n]=first(40);let before=n;
 while(r.state==='run'){put(me,his,-60);on(r,me);assert.ok(r.duel.points<=before);before=r.duel.points}
 assert.ok(r.result.won&&r.result.why==='burnt'&&r.result.points===0&&r.result.most===n&&r.time<DUEL.time&&r.result.time>DUEL.time);
});
test('With nothing left after the first run there is no second one',()=>{
 const [r,me,his]=begin();for(let i=0;i<100;i++){put(me,his,20);on(r,me)}
 // In front until all are burnt, and then the time is up.
 for(let i=0;i<500;i++){put(me,his,i<60?-12:-40,i<60?1:0);on(r,me)}assert.equal(r.duel.points,0);
 r.time=DUEL.time-.005;put(me,his,-40);on(r,me);
 assert.ok(r.state==='done'&&r.duel.run===1&&r.result.won&&r.result.why==='burnt',JSON.stringify(r.result));
});
test('Points that are left when the second run ends win for the opponent',()=>{
 const [r,me,his,n]=first(60);while(r.state==='run'){put(me,his,-30);on(r,me)}
 assert.ok(!r.result.won&&r.result.why==='left'&&r.result.points>0&&r.result.points<n&&!r.result.order[0].me);
});
test('In the second run, too, a leader who gets away wins at once',()=>{
 {const [r,me,his]=first(60);put(me,his,-230);on(r,me);assert.ok(r.state==='done'&&r.result.won&&r.result.why==='far'&&r.result.points>0)}
 {const [r,me]=first(60);while(r.state==='run')on(r,me);assert.ok(!r.result.won&&['far','passed'].includes(r.result.why),'he drives past a player who stands: '+r.result.why+' '+r.time.toFixed(0)+' s')}
});
test('The lot gives the first run to either of them about as often',()=>{
 let n=0;for(let i=1;i<=400;i++)n+=G.leader({id:'lideris1',snow:false,seed:i*7919}).duel.mine;assert.ok(n>160&&n<240,n+' of 400');
});
/** The player leads the first run, so many metres ahead of him, and stands behind when the second one begins. */
const mine=gap=>{
 const [r,me,his]=begin(5,false,'me');assert.ok(r.duel.mine&&r.duel.leads&&r.place===1);assert.ok((me.x-his.x)*Math.sin(me.dir)-(me.z-his.z)*Math.cos(me.dir)>10,'he starts behind');
 while(r.state==='run'){put(me,his,-gap);on(r,me)}
 const n=r.duel.points;assert.ok(r.state==='break'&&n>100);while(r.state==='break')on(r,me);
 const g=r.grid;assert.ok(r.duel.run===2&&!r.duel.leads&&r.place===2&&(g.x-his.x)*Math.sin(g.dir)-(g.z-his.z)*Math.cos(g.dir)<-10);Object.assign(me,g,{speed:0});
 while(r.state==='countdown')on(r,me);return [r,me,his,n];
};
test('With the player in front first it is his points the opponent burns',()=>{
 {const [r,me,his,n]=mine(60);while(r.state==='run'){put(me,his,15);on(r,me)}
  assert.ok(r.result.won&&r.result.mine&&r.result.why==='left'&&r.result.points>0&&r.result.points<n)}
 {const [r,me,his]=mine(30);while(r.state==='run'){put(me,his,100);on(r,me)}
  assert.ok(!r.result.won&&r.result.why==='burnt'&&r.result.points===0)}
 {const [r,me]=mine(60);while(r.state==='run')on(r,me);assert.ok(!r.result.won&&r.result.why==='far','he gets away from a player who stands')}
});
test('In summer and on snow he leads through the town on his own and does not stop',()=>{
 for(const snow of [false,true])for(const seed of [3,8,21]){
  const [r,me,his]=begin(seed,snow);let still=0,way=0;while(r.state==='run'&&r.time<90){Object.assign(me,{x:his.x-Math.sin(his.dir)*30,z:his.z+Math.cos(his.dir)*30,dir:his.dir,speed:his.speed});on(r,me);way+=his.speed*.01;if(r.time>3&&Math.abs(his.speed)<1)still+=.01}
  assert.ok(still<8&&way>700,`${snow?'winter':'summer'} ${seed}: ${way.toFixed(0)} m, ${still.toFixed(0)} s still`);
 }
});
test('Behind a slow player he follows him wherever he goes and at last overtakes him',()=>{
 for(const seed of [2,9]){
  const [r,me,his]=begin(seed,false,'me'),w=G.roam(r.grid.x,r.grid.z,r.grid.dir,dice(seed*991)).grow(3000).points;let at=20,most=0,led=0,passed=false;
  while(r.state==='run'&&r.time<100&&!passed){at+=9*.01/2;const i=Math.floor(at),[x,z]=w[i],[u,v]=w[i+1];Object.assign(me,{x:x+(u-x)*(at-i),z:z+(v-z)*(at-i),dir:Math.atan2(u-x,z-v),speed:9});on(r,me);if(r.duel.leads){led+=.01;if(led>12)most=Math.max(most,r.duel.gap)}else if(led>1)passed=true}
  assert.ok(passed&&led>3&&most<120&&!r.result,seed+': '+most.toFixed(0)+' m, '+r.time.toFixed(0)+' s '+JSON.stringify(r.result));
 }
});
test('A player who stops is passed at once, not waited for',()=>{
 const took=[];
 for(const seed of [5,6,7,8]){
  const [r,me]=begin(seed,false,'me'),d=me.dir;let t=0;
  while(!(t>4&&!r.duel.leads)&&t<25){t+=.01;me.speed=Math.max(0,t<3?17:me.speed-.08);Object.assign(me,{x:me.x+Math.sin(d)*me.speed*.01,z:me.z-Math.cos(d)*me.speed*.01,dir:d,slip:0});on(r,me)}
  took.push(+(t-5.1).toFixed(1));
 }
 assert.ok(took.every(t=>t<5),'seconds after the stop: '+took);
});
test('Overtaken at 200 km/h out of his slipstream he keeps his car in hand',()=>{
 const start=G.arenas.lideris1.start,old={...start};
 try{for(const [x,z] of [[-191.6,-540],[-150,-2550]])for(const side of [-2.6,2.6,-1.6]){
  // The player runs on rails: along the street, out from behind him and past.
  const q=G.closest(x,z,true),P=G.roam(q.x,q.z,0,null).grow(900).points;Object.assign(start,{x:P[4][0],z:P[4][1],dir:Math.atan2(P[8][0]-P[4][0],P[4][1]-P[8][1])});
  const [r,me,his]=begin(38,false,'he',passat);let s=0,best=1e9,off=0,v=his.speed=62,slip=0;his.phys=null;
  P.forEach(([u,w],i)=>{const d=Math.hypot(u-me.x,w-me.z);if(d<best){best=d;s=i*2}});
  for(let t=0;t<8;t+=.01){
   v=Math.max(v-.03,Math.min(68,Math.max(62,his.speed+4)));s+=v*.01;if(t>1)off+=Math.sign(side-off)*Math.min(Math.abs(side-off),.02);
   const i=Math.floor(s/2),f=s/2-i,h=Math.atan2(P[i+3][0]-P[i-2][0],P[i-2][1]-P[i+3][1]);
   Object.assign(me,{x:P[i][0]+(P[i+1][0]-P[i][0])*f+off*Math.cos(h),z:P[i][1]+(P[i+1][1]-P[i][1])*f+off*Math.sin(h),dir:h,speed:v,slip:0});on(r,me);slip=Math.max(slip,Math.abs(his.slip));
  }
  assert.ok(r.duel.leads,'he is behind');assert.ok(slip<.4,x+' '+side+' slides '+slip.toFixed(2));
 }}finally{Object.assign(start,old)}
});
test('He sees a bend while the player is still taking it, and takes the same streets instead of running straight on',()=>{
 const straight=G.foresee({x:0,z:0,dir:0,speed:20,turn:0}).at(-1),right=G.foresee({x:0,z:0,dir:0,speed:10,turn:1}).at(-1);
 assert.ok(Math.abs(straight[0])<.01&&straight[1]<-20&&right[0]>4&&G.foresee({x:0,z:0,dir:0,speed:0}).length>=5,straight+' / '+right);
 let astray=0,time=0,far=0;for(const seed of [2,9,14,23]){
  const [r,me,his]=begin(seed,false,'me'),w=G.roam(r.grid.x,r.grid.z,r.grid.dir,dice(seed*991)).grow(3000).points;let at=20,speed=14;
  while(r.state==='run'&&r.duel.leads&&r.time<60){
   // Quick on the straights, and a hard brake just before every corner.
   const i=Math.floor(at),dir=k=>Math.atan2(w[k+1][0]-w[k][0],w[k][1]-w[k+1][1]),bend=Math.max(...[2,4,6,8,10].map(k=>Math.abs(G.wrap(dir(i+k)-dir(i)))));
   speed+=Math.max(-.09,Math.min(.05,(bend>.4?8:20)-speed));at+=speed*.01/2;const j=Math.floor(at),[x,z]=w[j],[u,v]=w[j+1],to=Math.atan2(u-x,z-v);
   Object.assign(me,{x:x+(u-x)*(at-j),z:z+(v-z)*(at-j),turn:G.wrap(dir(j+2)-dir(Math.max(0,j-2)))/8*speed,dir:to,speed});on(r,me);
   time+=.01;far+=r.duel.gap*.01;if(Math.min(...w.slice(Math.max(0,j-60),j+15).map(([a,b])=>Math.hypot(a-his.x,b-his.z)))>8)astray+=.01;
  }
 }
 assert.ok(time>20&&astray/time<.01&&far/time<30,`${time.toFixed(0)} s, off his way ${astray.toFixed(1)} s, on average ${(far/time).toFixed(0)} m behind`);
});
test('Put back on the road he stands on a street, clear of the other car',()=>{
 const [r,me,his]=begin();for(let i=0;i<600;i++)on(r,me);
 const [x,z,dir]=r.back({...me,x:me.x+40});assert.ok(!G.blocked(x,z,.9)&&G.closest(x,z,true).d<1&&Number.isFinite(dir)&&Math.hypot(x-his.x,z-his.z)>6);
});
test('In the career it is an ordinary race against one stranger',()=>{
 const [e]=G.events.filter(e=>e.type==='lideris');assert.ok(e.after===0&&!G.byPoints(e)&&G.rivals(e.id).length===1&&G.arenas[e.id]);
});
test('The comeback works here too: far behind he gets engine and grip, at the bumper and in front nothing, and far ahead he waits',()=>{
 assert.ok([-8,-5,0,20,35].every(m=>Math.abs(G.helpOf(m))<1e-9));assert.ok(G.helpOf(-70)===1&&G.helpOf(-40)>0&&G.helpOf(120)===-1);
 const power=c=>Math.max(...c.spec.engine.torque.map(q=>q[1]));
 for(const level of ['viegli','normali','gruti'])for(const snow of [false,true]){
  // The player goes his own way in front of him, or sits so many metres behind.
  const at=(first,gap)=>{G.restoreObjects();const r=G.leader({id:'lideris1',snow,seed:5,first,level}),me={...G.car,...r.grid,speed:0,slip:0,kind:'bmw',spec:G.specs.bmw},his=r.cars[0].car,from=[power(his),his.spec.tyre.grip];
   while(r.state==='countdown')r.step(.01,me);for(let i=0;i<500&&r.state==='run';i++){put(me,his,gap);on(r,me)}return [power(his)/from[0],his.spec.tyre.grip/from[1],r.push]};
  const {full:chase,wait}=G.levels[level],share=snow?G.HELP.snow:G.HELP.share,near=(a,b)=>a.forEach((v,i)=>assert.ok(Math.abs(v-b[i])<.01,level+' '+a+' / '+b));
  near(at('me',-90),[1+chase.power*share,1+chase.grip*share,1]);near(at('me',-7),[1,1,0]);near(at('he',20),[1,1,0]);near(at('he',130),[1-wait*G.HELP.wait,1,-1]);
 }
});
test('He fights for his place: in front he closes the inside of a bend, behind he attacks there, and far apart neither',()=>{
 const moves=(first,gap,lane=0)=>{const seen=new Set();for(const seed of [3,8,21]){const [r,me,his]=begin(seed,false,first);
  while(r.state==='run'&&r.time<60){put(me,his,gap);me.x+=lane*Math.cos(me.dir);me.z+=lane*Math.sin(me.dir);on(r,me);if(r.move)seen.add(r.move)}}return seen};
 const guard=moves('he',12);assert.ok(guard.has('guard')&&!guard.has('dive')&&!guard.has('cross'),[...guard]+'');assert.equal(moves('he',60).size,0);
 // Behind the player, who drives through the streets at the pace of the town.
 const seen=new Set();for(const seed of [2,9,14,23]){const [r,me]=begin(seed,false,'me'),w=G.roam(r.grid.x,r.grid.z,r.grid.dir,dice(seed*991)).grow(3000).points;let at=20;
  while(r.state==='run'&&r.duel.leads&&r.time<60){at+=12*.01/2;const i=Math.floor(at),[x,z]=w[i],[u,v]=w[i+1];Object.assign(me,{x:x+(u-x)*(at-i),z:z+(v-z)*(at-i),dir:Math.atan2(u-x,z-v),speed:12});on(r,me);if(r.duel.leads&&r.move)seen.add(r.move)}}
 assert.ok(seen.has('dive')||seen.has('cross'),[...seen]+'');
});
test('With the player at his bumper he comes to a bend on the inside, and nobody fits past him there',()=>{
 // Ten metres before every sharp bend he has driven: metres of street between the middle of his car and the inner edge.
 const open=[];
 for(let seed=1;seed<=10;seed++){const [r,me,his]=begin(seed),way=[];
  while(r.state==='run'&&r.time<70){put(me,his,11);on(r,me);const l=way.at(-1);if(!l||Math.hypot(his.x-l[0],his.z-l[1])>=2)way.push([his.x,his.z,his.dir])}
  const turn=k=>G.wrap(way[k+4][2]-way[k-4][2]);
  for(let i=25;i<way.length-12;i++)if(Math.abs(turn(i))>.6&&[-5,-4,-3,-2,-1,1,2,3,4,5].every(k=>Math.abs(turn(i+k))<=Math.abs(turn(i)))){const [x,z,d]=way[i-9],q=G.closest(x,z,true);open.push(q.s.r.w/2-((x-q.x)*Math.cos(d)+(z-q.z)*Math.sin(d))*Math.sign(turn(i)));i+=8}}
 const shut=open.filter(m=>m<3.05).length; // half of his car and a whole one beside it, he may come in the wide Passat B6
 assert.ok(open.length>=5&&shut/open.length>=.7,open.map(m=>m.toFixed(1))+'');
});
test('In front he does not brake where the street hardly bends',()=>{
 const {start}=G.arenas.lideris1,was={...start};
 // Raiņa iela to the east: three slight bends, a player takes them at 160 km/h.
 try{
  const w=G.roam(-150,-707,1.9,null).grow(900).points;Object.assign(start,{x:w[4][0],z:w[4][1],dir:Math.atan2(w[8][0]-w[4][0],w[4][1]-w[8][1])});
  const [r,me,his]=begin(1);his.speed=33;his.phys=null;let least=Infinity;
  while(r.state==='run'&&his.x<430&&r.time<25){put(me,his,30);on(r,me);if(his.x>300)least=Math.min(least,his.speed)}
  assert.ok(his.x>=430&&least>40,'slowest '+(least*3.6).toFixed(0)+' km/h at '+his.x.toFixed(0));
 }finally{Object.assign(start,was)}
});
