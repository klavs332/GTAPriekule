// The few cars and people in the town (src/life.js), watched for hours without a screen.
//   node tools/life_test.mjs        tests
//   node tools/life_test.mjs show   also how often somebody is about
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
const out=await build({stdin:{resolveDir:fileURLToPath(new URL('../src/',import.meta.url)),contents:`
 export * from './life.js';export {startled} from './birds.js';export {foot,cornerAt} from './corners.js';export {town,blocked,onAirfield} from './town.js'`},
 bundle:true,write:false,format:'esm',platform:'node',loader:{'.bin':'binary','.hdr':'binary','.jpg':'dataurl'}});
const {life,line,lane,walkOn,streets,footways,stretches,MOST,WALKERS,CAR_SEEN,WALK_SEEN,foot,cornerAt,town,blocked,onAirfield,startled}=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].contents).toString('base64'));
const show=process.argv[2]==='show',dice=seed=>()=>(seed=(seed*16807)%2147483647)/2147483647;

// The asphalt, measured here again and not with the functions the game uses.
const cells=new Map();
for(const r of town.roads)if(r.w>=2)for(let i=1;i<r.p.length;i++){
 const [a,b]=r.p[i-1],[c,d]=r.p[i],n=v=>Math.floor(v/40);
 for(let x=n(Math.min(a,c)-14);x<=n(Math.max(a,c)+14);x++)for(let z=n(Math.min(b,d)-14);z<=n(Math.max(b,d)+14);z++){const k=x*1000+z;if(!cells.has(k))cells.set(k,[]);cells.get(k).push([r.p[i-1],r.p[i],r])}
}
/** Metres to the edge of the nearest asphalt, negative on it. */
function edge(x,z,want=()=>true){
 let best=Infinity;for(const [a,b,r] of cells.get(Math.floor(x/40)*1000+Math.floor(z/40))||[])if(want(r)){const [u,v]=foot(x,z,a,b);best=Math.min(best,Math.hypot(u-x,v-z)-r.w/2)}
 return best<=0||!cornerAt(x,z)?best:0;
}
const paved=r=>!r.dirt&&r.k!=='raceway';
/** The worst wheel of a car, in metres beyond the asphalt. */
const off=c=>{const f=Math.sin(c.dir),g=-Math.cos(c.dir);return Math.max(...[[1.3,.8],[1.3,-.8],[-1.3,.8],[-1.3,-.8]].map(([a,s])=>edge(c.x+f*a-g*s,c.z+g*a+f*s,paved)))};
const open=(a,b)=>{const d=Math.hypot(b.x-a.x,b.z-a.z),n=Math.ceil(d);for(let i=1;i<n;i++)if(blocked(a.x+(b.x-a.x)*i/n,a.z+(b.z-a.z)*i/n,.1,true,false))return false;return true};
const nodes=streets(),junctions=[];
{const arms=new Map();for(const r of town.roads)if(r.w>=4.7)r.p.forEach((p,i)=>{const k=p.map(v=>v.toFixed(1)).join();arms.set(k,(arms.get(k)||0)+(i>0)+(i<r.p.length-1));if(arms.get(k)>2)junctions.push(p)})}
/** How far left of the middle of the street, only where it is clear which street that is. */
function wrongLane(c){
 if(junctions.some(([x,z])=>Math.hypot(x-c.x,z-c.z)<20))return -9;
 let best=null,d=Infinity;for(const [a,b,r] of cells.get(Math.floor(c.x/40)*1000+Math.floor(c.z/40))||[]){if(r.one||!paved(r)||r.w<4.7||Math.abs(Math.cos(Math.atan2(b[0]-a[0],a[1]-b[1])-c.dir))<.8)continue;const [u,v]=foot(c.x,c.z,a,b),e=Math.hypot(u-c.x,v-c.z);if(e<d&&e<r.w/2){d=e;best=[a,b]}}
 if(!best)return -9;
 const [a,b]=best,l=Math.hypot(b[0]-a[0],b[1]-a[1])||1;let x=(b[0]-a[0])/l,z=(b[1]-a[1])/l;if(x*Math.sin(c.dir)-z*Math.cos(c.dir)<0){x=-x;z=-z}
 return -((c.x-a[0])*-z+(c.z-a[1])*x);
}

/** Somebody who drives about the town for as long as it takes. He keeps his distance, but not very well. */
function wanderer(random){
 const p={x:0,z:0,dir:0,speed:0,slip:0,turn:0,kind:'golf'};let path=[],s=0,way=[],pause=0,stuck=0;
 const begin=()=>{const list=nodes.filter(n=>n.out.length&&Math.hypot(n.p[0],n.p[1]+600)<1300),n=list[Math.floor(random()*list.length)];way=[n.out[0]];way.push(...walkOn(way[0],2500,random));path=line(way,13+6*random());s=2};
 begin();
 p.step=(dt,cars)=>{
  // Behind a car that has pulled up at the edge of the map he turns round.
  stuck=p.speed<.1&&pause<=0?stuck+dt:0;
  if(s>path.length-20||stuck>40)begin();
  if(pause>0){pause-=dt;p.speed=0}else{
   if(random()<dt/240)pause=20+60*random();
   const o=path[Math.floor(s)];let v=o.limit*1.35;
   for(const c of cars){const dx=c.x-p.x,dz=c.z-p.z,on=dx*Math.sin(p.dir)-dz*Math.cos(p.dir),to=Math.abs(dx*Math.cos(p.dir)+dz*Math.sin(p.dir));if(on>0&&on<30&&to<1.9)v=Math.min(v,Math.max(0,(on-9)*.7))}
   p.speed+=Math.max(-6,Math.min(2.5,(v-p.speed)*2))*dt;s+=p.speed*dt;
  }
  const a=path[Math.floor(s)],b=path[Math.floor(s)+1],t=s%1;p.x=a.x+(b.x-a.x)*t;p.z=a.z+(b.z-a.z)*t;p.dir=a.dir;p.slip=p.turn=0;
 };
 return p;
}

test('every line through the town stays on the asphalt, in its own lane',()=>{
 const random=dice(11);let points=0;
 for(let n=0;n<350;n++){
  const from=nodes[Math.floor(random()*nodes.length)];if(!from.out.length)continue;
  const e=from.out[Math.floor(random()*from.out.length)],path=line([e,...walkOn(e,700,random)]);
  assert.ok(![...path].some(p=>['raceway','service','track','living_street'].includes(p.e.r.k)),'only public streets');
  for(let i=12;i<path.length-15;i+=2){
   const p=path[i];points++;
   assert.ok(off(p)<=.12,`off the road ${p.x.toFixed()},${p.z.toFixed()}: ${off(p).toFixed(2)}`);
   assert.ok(wrongLane(p)<.1,`wrong lane ${p.x.toFixed()},${p.z.toFixed()} ${wrongLane(p).toFixed(2)} ${p.w.toFixed(1)}`);
   assert.ok(!blocked(p.x,p.z,.86,false,true),`something stands in the lane ${p.x.toFixed()},${p.z.toFixed()}`);
   assert.ok(!onAirfield(p.x,p.z));
  }
 }
 assert.ok(points>50000,points+' points');
});

test('nobody walks on asphalt',()=>{
 let n=0,metres=0;
 for(const way of footways())for(const run of stretches(way)){n++;for(const p of run){metres++;assert.ok(edge(p.x,p.z)>.35,`${p.x.toFixed()},${p.z.toFixed()} ${edge(p.x,p.z)}`)}}
 if(show)console.log(n+' gājēju posmi, '+metres+' m');assert.ok(n>100);
});

test('a pavement is already in use at arrival by day, without a crowd after a race',()=>{
 const p={x:-191.7,z:-531,dir:3.23,speed:0,turn:0,slip:0,kind:'golf'};
 const l=life({random:dice(17),snow:false});
 l.step(.01,p);
 assert.ok(l.people.some(o=>Math.hypot(o.x-p.x,o.z-p.z)<60&&open(p,o)));
 for(const o of l.people)assert.ok(edge(o.x,o.z)>.35);
 l.step(.01,p,{quiet:false});
 for(let i=0;i<200;i++)l.step(.05,p);
 assert.equal(l.people.length+l.cars.length,0);
 const late=life({random:dice(17),snow:false});
 late.step(.01,p,{night:1});assert.equal(late.people.length,0);
 const moved=life({random:dice(17),snow:false});
 moved.step(.01,{...p,z:p.z-40,speed:5});
 moved.step(.01,p);
 assert.equal(moved.people.length,0,'no walkers pop into sight after a sudden stop elsewhere');
});
test('birds notice a car backing up, but ignore one passing on the next street',()=>{
 const p={x:0,z:0,dir:0,speed:12},ahead={x:2,z:-16},behind={x:2,z:16};
 assert.ok(startled(ahead,p)&&!startled(behind,p));
 p.speed=-12;assert.ok(startled(behind,p)&&!startled(ahead,p));
 assert.ok(!startled({x:12,z:16},p));
 p.speed=0;assert.ok(!startled(behind,p));
});
test('a walker glances at a passing car and looks away even if the driver stops',()=>{
 const l=life({random:dice(29)}),run=footways().flatMap(stretches).find(r=>r.length>40);
 const w=l.debug.setWalker(run,10,1);
 const p={x:w.x+9*Math.cos(w.dir),z:w.z+9*Math.sin(w.dir),dir:w.dir,speed:5,turn:0,slip:0,kind:'golf'};
 l.step(.2,p);assert.ok(w.lookAt<-.8);
 p.speed=0;
 for(let i=0;i<50;i++)l.step(.05,p);
 assert.equal(w.lookAt,0);
});

/** Watches a town for so many hours. */
function watch(hours,{seed=3,night=0,quiet=()=>true,turns=Infinity}={}){
 const random=dice(seed),l=life({random,snow:false,turns}),p=wanderer(random),dt=.05,known=new Map(),r={met:0,walked:0,car:0,walk:0,most:0,hits:0,top:0,time:0,stops:0,meets:[]};
 let before={x:p.x,z:p.z},stood=0,stands=0;r.signals=new Set();
 for(let t=0;t<hours*3600;t+=dt){
  p.step(dt,l.cars);const jumped=Math.hypot(p.x-before.x,p.z-before.z)>25;before={x:p.x,z:p.z};
  const was=[...l.cars,...l.people],on=quiet(t),hit=l.step(dt,p,{quiet:on,night});r.time+=dt;if(hit)r.hits++;stood=p.speed<.05?stood+dt:0;if(!l.cars.some(c=>c.rest>0))stands=stood;
  assert.ok(!(hit&&stands>3),'a standing car is never struck');
  if(!on){assert.equal(l.cars.length+l.people.length,0,'empty while racing');known.clear();continue}
  r.most=Math.max(r.most,l.cars.length);assert.ok(l.cars.length<=MOST);
  assert.ok(l.people.length<=WALKERS&&l.people.filter(o=>o.look.dog).length<=1);
  for(const c of l.cars)if(c.signal)r.signals.add(c.signal);
  for(const [list,limit,key] of [[l.cars,CAR_SEEN,'met'],[l.people,WALK_SEEN,'walked']])for(const o of list){
   const d=Math.hypot(o.x-p.x,o.z-p.z);
   if(!known.has(o.id)){known.set(o.id,{near:false});if(d<Math.min(300,limit))assert.ok(!open(p,o),`${o.id} appears in view at ${d.toFixed()} m`);assert.ok(d>50)}
   const k=known.get(o.id);if(!k.near&&d<(key==='met'?200:100)&&open(p,o)){k.near=true;r[key]++;if(key==='met')r.meets.push(t)}
  }
  const now=new Set([...l.cars,...l.people]);
  if(!jumped)for(const o of was)if(!now.has(o)){const d=Math.hypot(o.x-p.x,o.z-p.z);if(d<(o.run?WALK_SEEN-10:300))assert.ok(!open(p,o),`${o.id} vanishes in view at ${d.toFixed()} m`)}
  if(l.cars.some(c=>Math.hypot(c.x-p.x,c.z-p.z)<200))r.car+=dt;
  if(l.people.some(o=>Math.hypot(o.x-p.x,o.z-p.z)<200))r.walk+=dt;
  if(Math.round(t/dt)%4===0){
   for(const c of l.cars){r.top=Math.max(r.top,c.speed);if(c.loose||c.off)continue;
    assert.ok(off(c)<=.12,`${c.id} off the road ${c.x.toFixed()},${c.z.toFixed()} ${off(c).toFixed(2)}`);
    if(!c.round)assert.ok(wrongLane(c)<.1,`${c.id} in the wrong lane ${c.x.toFixed()},${c.z.toFixed()} ${wrongLane(c).toFixed(2)}`)}
   for(const o of l.people)assert.ok(edge(o.x,o.z)>.2,`${o.id} on the road ${o.x.toFixed()},${o.z.toFixed()} ${edge(o.x,o.z).toFixed(2)}`);
  }
 }
 return r;
}
test('small-town traffic by day, fewer people and cars by night',()=>{
 const day=watch(5),night=watch(4,{seed:8,night:1});
 if(show)for(const [name,r] of [['Diena',day],['Nakts',night]])console.log(`${name}: ${(r.time/3600).toFixed()} h, auto redzams reizi ${(r.time/60/r.met).toFixed(1)} min, 200 m tuvumā ${(r.car/r.time*100).toFixed()} % laika, gājējs reizi ${(r.time/60/r.walked).toFixed(1)} min, 200 m tuvumā ${(r.walk/r.time*100).toFixed()} %, reizē ne vairāk par ${r.most}, ātrākais ${(r.top*3.6).toFixed()} km/h, sadursmes ${r.hits}`);
 const every=r=>r.time/60/r.met;
 assert.ok(every(day)>.8&&every(day)<1.9,'a car every '+every(day).toFixed(1)+' min');
 assert.ok(day.time/60/day.walked>.45&&day.time/60/day.walked<1.6,'a walker every '+(day.time/60/day.walked).toFixed(1)+' min');
 assert.deepEqual(day.signals,new Set([-1,1]));
 assert.ok(every(night)>every(day)&&night.walked/night.time<day.walked/day.time,'quieter at night');
 assert.ok(day.top*3.6<51);
});
test('the same town when every search is spread over many steps, as in the game',()=>{
 const r=watch(3,{seed:4,turns:3,quiet:t=>t%900<800});
 assert.ok(r.time/60/r.met<2.4,'a car every '+(r.time/60/r.met).toFixed(1)+' min');assert.ok(r.time/60/r.walked<2.2,'a walker every '+(r.time/60/r.walked).toFixed(1)+' min');
});
test('gone at once when a race begins, and quiet for a while after it',()=>{
 let since=0;const random=dice(21),l=life({random,snow:false}),p=wanderer(random);let races=0,first=Infinity;
 for(let t=0,racing=false,left=120,was=0;t<3*3600;t+=.05){
  p.step(.05,l.cars);
  if((left-=.05)<0){was=l.cars.length+l.people.length;racing=!racing;left=racing?60:150;if(racing)races+=was>0;since=0}
  l.step(.05,p,{quiet:!racing});since+=.05;
  if(racing)assert.equal(l.cars.length+l.people.length,0);
  else if(l.cars.length+l.people.length)first=Math.min(first,since);
 }
 assert.ok(races>3,'some were about when it began');assert.ok(first>11,'back after '+first.toFixed()+' s');
});
/** A straight street, a car on it and the player `ahead` metres in front, `right` of the middle of its lane. */
function meet(ahead,right=0,p={}){
 const l=life({random:dice(4),snow:false}),from=nodes.find(n=>n.out.some(e=>e.r.w>8&&e.len>90)),e=from.out.find(e=>e.r.w>8&&e.len>90),way=[e,...walkOn(e,900,dice(2))],path=line(way,11);
 const player={x:-900,z:-900,dir:0,speed:0,slip:0,turn:0,kind:'golf',...p};
 l.step(.01,player);const c=l.debug.setCar(way,path,8,11),o=path[8+ahead];
 Object.assign(player,{x:o.x+Math.cos(o.dir)*right,z:o.z+Math.sin(o.dir)*right,dir:o.dir+(p.dir||0)});
 return {l,c,player,o};
}
test('stops behind a car in its lane, waits, and goes round it when the street is wide',()=>{
 const {l,c,player}=meet(45);player.x+=0;let hit=0,least=Infinity,stood=0,passed=false;
 l.step(.01,player); // the jump there clears the street
 l.cars.push(c);
 for(let t=0;t<60;t+=.01){hit=Math.max(hit,l.step(.01,player));if(!l.cars.length)break;least=Math.min(least,Math.hypot(c.x-player.x,c.z-player.z));if(c.speed<.01)stood+=.01;
  const on=(c.x-player.x)*Math.sin(player.dir)-(c.z-player.z)*Math.cos(player.dir);if(on>8)passed=true;assert.ok(off(c)<.05)}
 assert.equal(hit,0,'never touches a standing car');assert.ok(stood>4,'waits first, '+stood.toFixed(1)+' s');assert.ok(passed,'then goes round');
});
test('when struck it is pushed, stands a while and drives on',()=>{
 const {l,c,player,o}=meet(60);l.step(.01,player);l.cars.push(c);
 // Head-on in its lane at 30 km/h.
 player.dir=o.dir+Math.PI;player.speed=8.4;let hit=0;
 for(let t=0;t<8&&!hit;t+=.01){player.x+=Math.sin(player.dir)*player.speed*.01;player.z-=Math.cos(player.dir)*player.speed*.01;hit=l.step(.01,player)}
 assert.ok(hit>2,'a real knock');assert.ok(player.speed<7,'which the player feels');assert.ok(c.loose);
 const x=c.x,z=c.z;Object.assign(player,{speed:0,x:player.x+Math.cos(player.dir)*7,z:player.z+Math.sin(player.dir)*7});let still=0,went=false;
 for(let t=0;t<40&&l.cars.length;t+=.01){l.step(.01,player);if(c.speed<.01&&!went)still+=.01;if(Math.hypot(c.x-x,c.z-z)>20)went=true}
 assert.ok(still>3,'stands '+still.toFixed(1)+' s');assert.ok(went,'then goes on');
});
test('nobody can be run over',()=>{
 const runs=footways().flatMap(stretches).filter(r=>r.length>40),random=dice(77);let stepped=0,landed=0,recovered=0;
 for(let n=0;n<120;n++){
  const run=runs[Math.floor(random()*runs.length)],i=10+Math.floor(random()*(run.length-20)),l=life({random,snow:false}),a=random()*7,v=4+random()*24,o=run[i];
  const p={x:o.x-Math.sin(a)*v*2.5,z:o.z+Math.cos(a)*v*2.5,dir:a,speed:v,slip:0,turn:0,kind:'t5'};
  l.step(.01,p);const w=l.debug.setWalker(run,i,random()<.5?1:-1);
  for(let t=0;t<4;t+=.01){
   const wasDown=w.landed>1.2;
   p.x+=Math.sin(a)*v*.01;p.z-=Math.cos(a)*v*.01;const s=p.speed;assert.equal(l.step(.01,p),0);assert.equal(p.speed,s,'no obstacle');
   if(w.landed===0)landed++;
   if(wasDown&&w.landed==null&&!w.dash)recovered++;
   assert.ok(l.people.includes(w),'walker stays in view');if(w.dash)stepped++;
   assert.ok(edge(w.x,w.z)>.35,'never flees onto the road');
   const dx=w.x-p.x,dz=w.z-p.z,on=dx*Math.sin(a)-dz*Math.cos(a),to=Math.abs(dx*Math.cos(a)+dz*Math.sin(a));
   assert.ok(!(on<2.64&&on>-3.14&&to<1.04)||w.jump>=2.68,`inside the car, lift ${w.jump||0}, ${v.toFixed()} m/s`);
  }

 }
 assert.ok(stepped>0&&landed>0&&recovered>0,'walkers leap sideways, land and get up');
});
