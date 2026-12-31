// The arrows on the road during a race: where they lie, which way they lead and when they go.
//   node tools/guide_test.mjs
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
const out=await build({stdin:{resolveDir:fileURLToPath(new URL('../src/',import.meta.url)),contents:`
 export * from './guide.js';export {surface,route,points,blocked,spawn,car} from './town.js';export {trials,ligoStart,edges} from './ligo.js';export {routes} from './routes.js';export {race} from './rivals.js';
 export {roadHeight} from './height.js';export {Scene} from 'three';export {specs} from './specs.js';export {onDam} from './dambja-dam.js'`},
 bundle:true,write:false,format:'esm',platform:'node',loader:{'.bin':'binary','.hdr':'binary','.jpg':'dataurl'}});
const {stops,beats,spacing,bends,boards,nextBend,paces,specs,guide,ribbon,racePath,raceCourse,trialCourse,progress,reach,surface,route,points,blocked,spawn,car,trials,ligoStart,edges,routes,race,roadHeight,Scene,onDam}=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].contents).toString('base64'));
const all=[...Object.values(routes).map(r=>[r.id,racePath(r)]),['ligo',trialCourse(route,points,1).path],
 ...trials.map(t=>[t.key,trialCourse(t.path,t.marks,1).path])];

test('Līgo starts off Dārza iela, with clear lanes, separate forks and one finish',()=>{
 spawn(ligoStart);
 assert.ok(Math.hypot(car.x-2005,car.z+1291)<1);
 assert.equal(surface({x:1900.67,z:-1941.24}).r.k,'track');
 assert.equal(trials[0].marks.length,13);
 assert.ok(Math.hypot(...trials[0].marks[4].map((x,i)=>x-trials[1].marks[4][i]))>35);
 for(const [i,t] of trials.entries()){
  const {path}=trialCourse(t.path,t.marks,1);
  assert.ok(Math.abs(path.at(-1)[2]-[930,1020][i])<1.5);
  assert.deepEqual(t.marks.at(-1),route[0]);
  for(const [x,z] of path){
   assert.ok(!blocked(x,z,2),'obstacle at '+x+', '+z);
   assert.equal(surface({x,z}).r.k,'raceway');
  }
  for(let n=1;n<t.marks.length;n++){
   const {from,to}=trialCourse(t.path,t.marks,n);
   assert.ok(to>from&&to-from<200);
   assert.deepEqual(t.gates[n].at,t.marks[n]);
  }
 }
 for(const bank of [false,true]){
  const edge=edges.find(e=>e.bank===bank&&e.line.length>25);
  assert.ok(blocked(...edge.line[15],.3));
 }
 // The outside of the joker rejoins the main lap without a gap or an end stop.
 const tyres=edges.filter(e=>!e.bank).flatMap(e=>[e.line[0],e.line.at(-1)]);
 for(const {bank,line} of edges)if(bank){
  for(const end of [line[0],line.at(-1)])assert.ok(tyres.includes(end),'open bank at '+end);
 }
 assert.ok(blocked(2217.46,-1272.25,.3),'gap at the joker exit');
});

test('The arrows lie on the road, just above the ground, on every course',()=>{
 const ground=roadHeight();
 for(const [id,path] of all){
  const {pos,index}=ribbon(path);
  for(let i=0;i<pos.length;i+=3)assert.notEqual(surface({x:pos[i],z:pos[i+2]}).type,2,id+' leaves the road at '+pos[i].toFixed()+', '+pos[i+2].toFixed());
  // Also between the corners of each triangle, where the hills could cut through.
  for(let i=0;i<index.length;i+=3){
   const p=[0,1,2].map(k=>index[i+k]*3);
   for(const w of [[.5,.5,0],[0,.5,.5],[.5,0,.5],[1/3,1/3,1/3]]){
    const [x,y,z]=[0,1,2].map(a=>w.reduce((s,v,k)=>s+v*pos[p[k]+a],0)),gap=y-ground(x,z);
    assert.ok(gap>.005&&gap<(onDam(x,z)?.12:.10),id+' '+gap.toFixed(3)+' m above the ground');
   }
  }
 }
});
test('They lead the way of the race through every corner, from the grid to the finish',()=>{
 for(const r of Object.values(routes)){
  const path=racePath(r);
  assert.ok(path[0][2]<=-20&&Math.abs(path.at(-1)[2]-r.length)<.01,r.id+' '+path.at(-1)[2]);
  for(let i=1;i<path.length;i++){
   const [a,b,m]=path[i-1],[x,z,n]=path[i];
   assert.ok(n>m&&Math.hypot(x-a,z-b)<2.2,r.id+' has a gap at '+m);
   const [u,v,half]=r.track[Math.min(r.track.length-1,Math.round(n/2)+r.first)];
   // On its own road, or on the asphalt of a rounded corner beside it.
   const away=Math.hypot(x-u,z-v);assert.ok(away<half+1.5||away<half+11&&surface({x,z}).type<=(r.gravel?1:0),r.id+' strays from the course at '+n.toFixed());
  }
  // Ten metres on, the arrows have moved the same way as the course.
  for(let m=0;m<r.length-20;m+=10){
   // Where three streets meet a few metres apart the course has a short spur that the arrows round off, so there twenty metres count.
   const same=d=>{const i=path.findIndex(p=>p[2]>=m),j=path.findIndex(p=>p[2]>=m+d),k=r.first+m/2,[u,v]=r.track[k],[s,t]=r.track[k+d/2];return (path[j][0]-path[i][0])*(s-u)+(path[j][1]-path[i][1])*(t-v)>0};
   assert.ok(same(10)||same(20),r.id+' points back at '+m);
  }
 }
});
test('They follow the car, only the road ahead is drawn, and they go after the finish',()=>{
 const scene=new Scene(),arrows=guide(scene),mesh=scene.getObjectByName('guide');
 assert.equal(mesh.visible,false);
 for(const id of ['klavs2','nakts2'])for(const snow of [false,true]){
  const car={x:0,z:0,dir:0,speed:0,slip:0,kind:'bmw'},r=race({id,snow,player:car,seed:3});Object.assign(car,r.grid);
  arrows.update(raceCourse(r),car);assert.ok(mesh.visible,'already on the grid');
  while(r.state==='countdown')r.step(.01,car);
  // Opponents out of the way: only the player's progress matters here.
  r.cars.length=0;
  const {track,first,last,heading}=r.route;let shown=0;
  for(let i=first;i<=last+3&&r.state!=='done';i++){
   Object.assign(car,{x:track[i][0],z:track[i][1],dir:heading(i),speed:20});r.step(.01,car);
   const course=raceCourse(r);arrows.update(course,car);
   if(!course)break;
   const at=progress(course.path,car.x,car.z,course.from,course.to),{start,count}=mesh.geometry.drawRange;
   // Crossing its own way later on must not make it jump to the other leg.
   assert.ok(Math.abs(at-(i-first)*2)<13,id+' at '+at+' instead of '+(i-first)*2);
   assert.ok(count/12<=reach(20)*1.5+3&&start>=0,'only the part ahead');shown++;
  }
  assert.ok(shown>r.route.length/2-5);assert.equal(r.state,'done');
  arrows.update(raceCourse(r),car);assert.equal(mesh.visible,false,'gone after the finish');
 }
 assert.equal(raceCourse(null),null);
});
test('Whoever cuts a bend past its gate is led back to it, and then on again',()=>{
 let cuts=0;
 for(const id of ['radars1','radars2','barons','gatis3','anda','dubults','nakts2','izkrit1']){
  const start=()=>{const car={x:0,z:0,dir:0,speed:20,slip:0,kind:'bmw'},r=race({id,snow:false,player:car,seed:1});Object.assign(car,r.grid);while(r.state==='countdown')r.step(.01,car);r.cars.length=0;return [r,car]};
  const {track:T,gates,first,last}=start()[0].route,put=(r,car,x,z)=>{Object.assign(car,{x,z,speed:20});r.step(.01,car)};
  // How far the nearest arrow is from the car.
  const near=(r,car)=>{const c=raceCourse(r),at=progress(c.path,car.x,car.z,c.from,c.to),p=c.path.find(p=>p[2]>=at);return Math.hypot(p[0]-car.x,p[1]-car.z)};
  for(const [k,g] of gates.slice(0,-1).entries())for(const [back,on] of [[15,15],[20,20],[30,20],[20,30],[30,30]]){
   const a=g.i-back,b=g.i+on;if(a<first||b+30>last)continue;
   const [u,v]=T[a],[s,t]=T[b],n=Math.ceil(Math.hypot(s-u,t-v)/.5),way=Array.from({length:n+1},(_,j)=>[u+(s-u)*j/n,v+(t-v)*j/n]);
   if(way.some(([x,z])=>blocked(x,z,1)))continue;
   const [r,car]=start();for(let i=first;i<=a;i++){put(r,car,...T[i]);assert.equal(r.missed,null,id+' nothing is missed yet')}
   for(const p of way)put(r,car,...p);
   for(let i=b;i<=b+30;i++)put(r,car,...T[i]);
   assert.ok(near(r,car)<14,id+' no arrows at gate '+(k+1)+': '+near(r,car).toFixed());
   if(r.gateIndex>k)continue; // near enough to the flags
   assert.equal(r.missed.gate,g.i);assert.ok(raceCourse(r).plain);cuts++;
   for(let i=b+30;i>=g.i&&r.gateIndex===k;i--){put(r,car,...T[i]);assert.ok(near(r,car)<14,id+' lost on the way back')}
   assert.equal(r.gateIndex,k+1,id+' the gate counts after all');assert.equal(r.missed,null);assert.ok(near(r,car)<14&&!raceCourse(r).plain,id+' and on again');
  }
 }
 assert.ok(cuts>5,'only '+cuts);
});
test('The colours: free on a straight, yellow before red, red where only the brakes still help',()=>{
 for(const [id,path] of all)for(const k of ['golf','bmw','t5'])for(const snow of [false,true]){
  const p=paces(path,specs[k],snow);let least=99,most=0;
  for(let i=0;i<path.length;i++){assert.ok(p[i*2]>2&&p[i*2]<=p[i*2+1]+1e-4,id+' yellow before red');least=Math.min(least,p[i*2+1]);most=Math.max(most,p[i*2+1])}
  if(process.env.SHOW&&k==='bmw')console.log(id,snow?'snow':'dry','slowest',(least*3.6).toFixed(),'fastest',(most*3.6).toFixed(),'km/h');
  if(!/2$|drags|^iela/.test(id))assert.ok(most>least*1.5,id+' has bends and straights'); // the drags are straight
 }
 // A straight and one bend of 20 m radius: braking starts where the distance needs it.
 const path=[];for(let i=0;i<=300;i++)path.push([0,-i,i]);for(let i=1;i<40;i++)path.push([20-20*Math.cos(i/20),-300-20*Math.sin(i/20),300+i]);
 const flat=path.map((_,i)=>({type:0,climb:0,bend:i>300?1/20:0}));
 const at=(p,v,k)=>path.findIndex((_,i)=>v>p[i*2+k]),p=paces(path,specs.golf,false,flat);
 const red=300-at(p,27.78,1),yellow=300-at(p,27.78,0),slow=300-at(p,16.67,1),ice=300-at(paces(path,specs.golf,true,flat),27.78,1);
 if(process.env.SHOW)console.log({red,yellow,slow,ice});
 assert.ok(red>25&&red<60,'red '+red);assert.ok(yellow>red+15,'yellow '+yellow);assert.ok(slow<red/2,'slower, later '+slow);assert.ok(ice>red*1.7,'snow '+ice);
});
test('The time trial has them between its checkpoints',()=>{
 const n=points.length;let before=-10;
 for(let next=1;next<n;next++){
  const {path,from,to}=trialCourse(route,points,next),[x,z]=points[next],at=progress(path,x,z,from,to);
  assert.ok(from>before&&to>from&&to-from<200);before=from;
  const p=path.find(p=>p[2]===at);assert.ok(Math.hypot(p[0]-x,p[1]-z)<1,'checkpoint '+next);
 }
});
test('Every real bend is told in time: which way, how sharp and how far, and boards stand on its outside',()=>{
 const none=[];
 for(const [id,path] of all){
  const list=bends(path),signs=boards(path);if(!list.length)none.push(id);
  for(const b of list){
   assert.ok(b.from<=b.apex&&b.apex<=b.to&&b.angle>=12,id+' '+b.from);
   const mine=signs.filter(s=>s.bend===b);
   if(b.level===1){assert.equal(mine.length,0);continue}
   assert.ok(mine.length>=2,id+' has too few boards at '+b.from.toFixed());
   const i=b.a+b.b>>1,[x,z]=path[i],[u,v]=path[b.a],[s,t]=path[b.b];
   assert.equal(Math.sign((x-u)*(t-z)-(z-v)*(s-x)),b.way,id+' the wrong way at '+b.from.toFixed());
  }
  for(const s of signs){
   assert.ok(!blocked(s.x,s.z,.9),id+' a board in a wall');
   assert.ok(path.every(([x,z])=>Math.hypot(x-s.x,z-s.z)>3.1),id+' a board on the line');
   // It lies on the other side than the bend goes, seen along the way.
   let i=0;path.forEach((p,k)=>{if(k>=s.bend.a&&k<=s.bend.b&&(i<s.bend.a||Math.hypot(p[0]-s.x,p[1]-s.z)<Math.hypot(path[i][0]-s.x,path[i][1]-s.z)))i=k});
   const [x,z]=path[Math.max(0,i-2)],[u,v]=path[Math.min(path.length-1,i+2)];
   assert.ok(((u-x)*(s.z-z)-(v-z)*(s.x-x))*s.bend.way<0,id+' inside the bend');
  }
 }
 assert.ok(none.every(id=>/2$|drags|^iela|^paplaka$/.test(id)),'no bends at '+none);
 const path=racePath(routes.klavs2),b=bends(path)[0],put=m=>{const p=path.find(p=>p[2]>=m);return {x:p[0],z:p[1],speed:20}},ask=(m,plain)=>nextBend({path,from:m-5,to:m+5,plain},put(m));
 assert.equal(ask(b.from-300),null);assert.equal(ask(b.from-100).way,b.way);
 assert.equal(ask(b.from-100,true),null,'quiet in a drift');assert.equal(ask((b.from+b.apex)/2).left,0);
 const stop=stops(path,specs.bmw)[0];assert.ok(Math.abs(ask(stop.from-60).left-60)<2,'metres to the brakes');
 assert.equal(nextBend({path,from:b.from-5,to:b.from+5},{...put(b.from),speed:30}).late,true);assert.equal(nextBend({path,from:b.from-5,to:b.from+5},{...put(b.from),speed:5}).late,false);
 assert.notEqual(ask(b.apex+3)?.apex,b.apex,'gone once it is taken');
});
test('The arrows come closer together towards the brakes',()=>{
 for(const [id,path] of all)for(const k of ['golf','bmw','tt']){
  const list=stops(path,specs[k]),beat=beats(path,list);
  for(const [i,s] of list.entries()){
   assert.ok(s.to>s.from&&s.from>=(i?list[i-1].to:0),id+' in order');
   const at=m=>beat[path.findIndex(p=>p[2]>=m)*2+1];assert.ok(at((s.from+s.to)/2)<2.3,id+' tight at the brakes');
  }
  for(let i=1;i<path.length;i++)assert.ok(beat[i*2]>beat[i*2-2]&&beat[i*2+1]>=2.19&&beat[i*2+1]<=14.01,id);
 }
 for(let d=5;d<150;d+=5)assert.ok(spacing(d)>spacing(d-5));
});
