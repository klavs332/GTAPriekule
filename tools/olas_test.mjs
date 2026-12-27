// Eggs for Velta: what breaks them, and whether a calm driver really brings them home and a reckless one does not.
//   node tools/olas_test.mjs           the test
//   node tools/olas_test.mjs numbers   every car, five ways of driving, summer and winter
import test from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
const out=await build({stdin:{resolveDir:'src',contents:`export {town,car,drive,surface,wrap,specs,closest,carBlocked,spawn} from './town.js';export {missions,errands,from,baked,delivery,better,NEAR,CAKE,PANCAKES} from './missions.js';
 export {tray,EGGS} from './eggs.js';export {eggs} from './dialogue.js';export {career,FAVOUR,events} from './career.js';export {restoreObjects,takeHits,advanceImpacts} from './impacts.js'`},
 bundle:true,write:false,format:'esm',platform:'node',loader:{'.bin':'binary','.hdr':'binary','.jpg':'dataurl'}});
const G=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].contents).toString('base64'));
const {town,drive,surface,wrap,specs,closest,carBlocked,missions,errands,from,baked,delivery,better,NEAR,CAKE,PANCAKES,tray,EGGS,eggs,career,FAVOUR,events}=G;
const index=missions.findIndex(m=>m.pickup),mission=missions[index],shop=mission.pickup,kinds=Object.keys(specs);

/** The shortest way on paved streets, a point every metre, with the corners rounded as anybody drives them. */
function way(from,to){
 const nodes=new Map(),key=p=>p.map(v=>v.toFixed(1)).join(),at=p=>nodes.get(key(p))||nodes.set(key(p),{p,to:[],g:Infinity}).get(key(p)),street=r=>r.w>=4.7&&!r.dirt&&r.k!=='raceway';
 for(const r of town.roads)if(street(r))for(let i=1;i<r.p.length;i++){const a=at(r.p[i-1]),b=at(r.p[i]),d=Math.hypot(a.p[0]-b.p[0],a.p[1]-b.p[1]);a.to.push([b,d]);if(!r.one)b.to.push([a,d])}
 const ends=p=>{const {s}=closest(p.x,p.z,false,street);return [s.a,s.b].map(q=>nodes.get(key(q)))},far=(n,p)=>Math.hypot(n.p[0]-p.x,n.p[1]-p.z);
 const open=new Set(ends(from));for(const n of open)n.g=far(n,from);
 while(open.size){let n=null;for(const o of open)if(!n||o.g<n.g)n=o;open.delete(n);for(const [m,d] of n.to)if(n.g+d<m.g){m.g=n.g+d;m.from=n;open.add(m)}}
 const list=[[to.x,to.z]];for(let n=ends(to).sort((a,b)=>a.g+far(a,to)-b.g-far(b,to))[0];n;n=n.from)list.push(n.p);
 list.push([from.x,from.z]);list.reverse();
 let line=[];
 for(let i=1;i<list.length;i++){const [p,q]=[list[i-1],list[i]],d=Math.hypot(q[0]-p[0],q[1]-p[1]);for(let t=0;t<d;t++)line.push([p[0]+(q[0]-p[0])*t/d,p[1]+(q[1]-p[1])*t/d])}
 line.push([to.x,to.z]);
 for(let r=0;r<60;r++)line=line.map((p,i)=>i&&i<line.length-1?[0,1].map(k=>(line[i-1][k]+2*p[k]+line[i+1][k])/4):p);
 return line;
}
const there=way(mission,shop),back=way(shop,mission);
/**
 * Ways to drive: km/h at most, m/s2 in corners and under the brakes. `keys` has every pedal and the wheel only on or
 * off, as on a keyboard or a phone; with 3 m/s2 the van then misses a house corner by a few centimetres, or does not. `heed` watches the bar on the screen and lifts before it is full.
 */
const styles={calm:{top:50,side:3,brake:2.6,heed:true},keys:{top:50,side:2.6,brake:2.6,keys:true,heed:true},brisk:{top:65,side:4.5,brake:4},wild:{top:110,side:7,brake:7},wildKeys:{top:110,side:7,brake:7,keys:true}};
/** Nobody corners on snow as on asphalt. */
const onSnow=s=>({...s,side:Math.min(s.side*.8,2.5),brake:Math.min(s.brake*.7,2.1)});
/** Drives the whole errand with the real cars, streets and rules. */
function errand(kind,style,snow=false){
 G.restoreObjects();const how=snow?onSnow(style):style,e=errands(snow),c={...G.car,kind,x:mission.x,z:mission.z,dir:Math.atan2(there[9][0]-there[0][0],there[0][1]-there[9][1]),speed:0,slip:0,turn:0,steer:0,spec:null,phys:null,blows:null};
 e.start(index);let t=0,type=0,loaded=null,hits=0,top=0,still=0,resets=0;
 for(const path of [there,back]){
  const n=path.length,v=new Float64Array(n).fill(how.top/3.6);
  for(let i=6;i<n-6;i++){const a=Math.atan2(path[i][0]-path[i-6][0],path[i-6][1]-path[i][1]),b=Math.atan2(path[i+6][0]-path[i][0],path[i][1]-path[i+6][1]);v[i]=Math.min(v[i],Math.sqrt(how.side/Math.max(.001,Math.abs(wrap(b-a))/6)))}
  v[n-1]=0;for(let i=n-2;i>=0;i--)v[i]=Math.min(v[i],Math.sqrt(v[i+1]**2+2*how.brake));
  // The car is turned round by hand at the shop; how that is done is not what is measured.
  if(path===back)Object.assign(c,{dir:Math.atan2(path[9][0]-path[0][0],path[0][1]-path[9][1])});
  for(let i=0,event='';;t+=.01){
   if(t>400)return {t,left:0,late:true,hits,resets};
   while(i<n-1&&Math.hypot(path[i+1][0]-c.x,path[i+1][1]-c.z)<=Math.hypot(path[i][0]-c.x,path[i][1]-c.z))i++;
   const abs=Math.abs(c.speed),j=Math.min(n-1,i+Math.round(4+abs*.45)),far=Math.max(3,Math.hypot(path[j][0]-c.x,path[j][1]-c.z)),bend=2*Math.sin(wrap(Math.atan2(path[j][0]-c.x,c.z-path[j][1])-c.dir))/far;
   let s=Math.max(-1,Math.min(1,Math.atan(bend*2.6)*(1+abs*abs*.0022)/Math.min(.6,23/Math.max(1,abs*abs)+.08)));
   s=Math.max(-1,Math.min(1,s-(c.turn-bend*abs)*(snow?.35:0))); // on snow it is caught before it swings round
   const goal=v[Math.min(n-1,i+2)],full=how.heed&&e.cargo&&e.cargo.load>.8;
   let gas=Math.max(0,Math.min(1,(goal-abs)*.6)),brake=Math.max(0,Math.min(1,(abs-goal-.4)*how.brake*.12));
   if(how.keys){const tap=t*4%1;s=Math.abs(s)<.08||tap>=Math.abs(s)*1.15?0:Math.sign(s);gas=+(abs<goal-.5);brake=+(abs>goal+1&&(how.brake>5||t*3%1<how.brake/9))}
   if(full)gas=brake=0;
   if(i>=n-5&&abs<1.2){gas=0;brake=.4}
   if(Math.round(t*100)%3===0)type=surface(c).type;
   const hit=drive(.01,{forward:gas>.02?gas:0,back:brake>.02&&c.speed>.1?brake:0,left:s<0?-s:0,right:s>0?s:0,hand:false},undefined,snow,c);
   G.advanceImpacts(.01);G.takeHits();if(hit>1)hits++;top=Math.max(top,abs*3.6);
   event=e.step(.01,c,type);c.thud=0;
   // Whoever is stuck presses R, as in the game.
   still=abs<.5&&e.away>NEAR?still+.01:0;
   if(still>2.5){still=0;resets++;i=Math.min(i,n-9);Object.assign(c,{x:path[i][0],z:path[i][1],dir:Math.atan2(path[i+4][0]-path[i][0],path[i][1]-path[i+4][1]),speed:0,slip:0,turn:0,steer:0,phys:null})}
   if(event==='spilt')return {t:e.time,there:loaded,left:0,late:e.left<0,hits,resets,top}; // nothing left to bring
   if(event==='loaded'){loaded=e.time;break}
   if(event==='done')return {t:e.time,there:loaded,left:e.cargo.left,late:e.left<0,hits,resets,top};
  }
 }
}
if(process.argv[2]==='numbers'){
 console.log('turp',there.length,'m, atpakaļ',back.length,'m, laiks',mission.limit.join(' / '),'s');
 for(const snow of [false,true])console.table(Object.fromEntries(kinds.map(k=>[k,Object.fromEntries(Object.entries(styles).map(([n,s])=>{const r=errand(k,s,snow);return [(snow?'ziema ':'')+n,`${r.left} olas ${r.t.toFixed(0)} s`+(r.late?' vēlu':'')]}))])));
}else{
const stand=(o={})=>({x:0,z:0,dir:0,speed:0,slip:0,...o});
/** The tray in a car whose speed and turning are given for every hundredth of a second. */
const ride=(seconds,f,type=0,t=tray())=>{const c=stand();for(let i=0;i<=seconds*100;i++){Object.assign(c,f(i/100,c));t.step(.01,c,typeof type==='function'?type(i/100):type)}return t};
test('Eggs stand gentle driving and break when it is rough',()=>{
 assert.equal(ride(20,()=>({speed:25})).left,EGGS,'a steady speed');
 assert.equal(ride(8,t=>({speed:Math.max(0,20-3.5*t)})).left,EGGS,'soft braking');
 const hard=ride(4,t=>({speed:Math.max(0,20-9*t)})).left;assert.ok(hard<EGGS-4&&hard>10,'an emergency stop leaves '+hard);
 const bend=g=>ride(5,(t,c)=>({speed:14,dir:t*g/14})).left;assert.equal(bend(4),EGGS);assert.ok(bend(7)<EGGS-4&&bend(9)<bend(7));
 assert.equal(ride(4,t=>({speed:14-(t%1<.12?9*(t%1):1.08)})).left,EGGS,'a short dab does no harm');
 assert.deepEqual([ride(10,()=>({speed:14}),1).left,ride(10,()=>({speed:8}),2).left],[EGGS,EGGS],'gravel at 50, a lawn at 30');
 assert.ok(ride(10,()=>({speed:25}),2).left<15,'a lawn at 90');
});
test('A crash, a landing and leaving the asphalt count by how hard they are',()=>{
 const wall=v=>ride(1,t=>({speed:t<.5?v:0})).left;
 assert.equal(wall(.6),EGGS);assert.ok(wall(3)<EGGS&&wall(3)>20&&wall(6)<wall(3));assert.equal(wall(12),0);
 const land=v=>ride(1,t=>({speed:10,thud:t>.5&&t<.52?v:0})).left;assert.equal(land(.6),EGGS);assert.ok(land(4)<EGGS&&land(6)<land(4));
 const edge=v=>ride(3,()=>({speed:v}),t=>t<1?0:2).left;assert.equal(edge(5),EGGS);assert.ok(edge(20)<EGGS);
 const weave=ride(3,()=>({speed:14}),t=>Math.floor(t*50)%2*2).left;assert.ok(weave>EGGS-8,'along the edge it is not a blow every time: '+weave);
 // R at speed puts the car on the road and stops it at once, which is no way to save the brakes.
 const t=ride(2,()=>({speed:14}));t.step(.01,stand());t.step(.01,stand());assert.ok(t.left<5,'reset at 50 km/h leaves '+t.left);
 const still=ride(2,()=>({speed:0}));for(let i=0;i<9;i++)still.step(.01,stand({x:30,dir:2}));assert.equal(still.left,EGGS,'reset of a car that stands is free');
});
test('The errand: to the shop, load, bring it, and back again when all are broken',()=>{
 const e=errands(),at=(p,speed=0)=>({x:p.x,z:p.z,dir:0,slip:0,speed}),first={x:1,z:2};
 assert.deepEqual(from(index,first),{x:mission.x,z:mission.z},'it starts in the yard');assert.equal(from(0,first),first);
 e.start(index);assert.equal(e.goal,shop);for(let i=0;i<999;i++)assert.equal(e.step(.01,at(mission)),'','waiting in the yard is no delivery');
 assert.equal(e.time,0);e.step(1,at({x:0,z:0},9));
 assert.equal(e.step(.1,at(shop)),'stop');let n=0;while(e.step(.1,at(shop))!=='loaded')assert.ok(n++<99);
 assert.equal(e.goal,mission);assert.equal(e.cargo.left,EGGS);assert.equal(e.time,1,'loading does not cost time');assert.equal(e.left,mission.limit[0]-1);
 e.step(.01,at({x:0,z:0},20));e.step(.01,at({x:0,z:0}));assert.equal(e.step(.01,at({x:0,z:0})),'spilt');assert.equal(e.goal,shop);assert.equal(e.cargo,null);
 while(e.step(.1,at(shop))!=='loaded');while(e.step(.1,at(mission))!=='done');
 assert.equal(e.next(),false,'it belongs to no round');e.start(1,true);assert.equal(e.next(),false,'and no round goes on to it');
 assert.equal(errands(true).left,Infinity);const w=errands(true);w.start(index);assert.equal(w.left,mission.limit[1]);
});
test('Both stops are open asphalt for every car, clear of each other',()=>{
 for(const p of [mission,shop]){
  assert.equal(surface(p).type,0);const {s}=closest(p.x,p.z);
  for(const kind of kinds)for(const turn of [0,Math.PI])assert.ok(!carBlocked(p.x,p.z,s.dir+turn,kind,false),p.name+' '+kind);
 }
 assert.ok(Math.hypot(mission.x-shop.x,mission.z-shop.z)>4*NEAR);
});
test('What is baked, what is remembered and what is paid',()=>{
 assert.deepEqual([EGGS,CAKE,CAKE-1,PANCAKES,PANCAKES-1,1].map(n=>baked(n,false)),[3,3,2,2,1,1]);assert.deepEqual([EGGS,PANCAKES,1].map(n=>baked(n,true)),[2,1,1]);
 for(const g of [1,2,3])assert.ok(eggs[g].length&&eggs.name[g]);
 assert.deepEqual(delivery('28 104.32'),{eggs:28,time:104.32});for(const bad of [null,'','x','99 3','28','-1 5'])assert.equal(delivery(bad),null);
 const r=(eggs,time)=>({eggs,time});assert.ok(better(r(1,9),null)&&better(r(29,120),r(28,80))&&better(r(28,79),r(28,80))&&!better(r(28,80),r(28,80))&&!better(r(27,50),r(28,80)));
 let text;const c=career({save:s=>text=s}),money=c.state.money;
 assert.equal(c.favour('olas',2),FAVOUR.first[2]);assert.equal(c.favour('olas',1),FAVOUR.again[1]);assert.equal(c.favour('olas',3),FAVOUR.first[3]-FAVOUR.first[2]);
 const d=career({saved:text});assert.equal(d.state.favours.olas,3);assert.equal(d.favour('olas',3),FAVOUR.again[3]);assert.equal(c.state.money,money+FAVOUR.first[3]+FAVOUR.again[1]);
 assert.ok(FAVOUR.again[3]<Math.min(...events.filter(e=>!e.boss).map(e=>e.lost)),'even a lost race pays better than doing it again');
 for(const bad of ['x',5,[9],{olas:9},{olas:'3'}])assert.deepEqual(career({saved:JSON.stringify({favours:bad})}).state.favours,{},JSON.stringify(bad));
});
test('Calm driving brings a cake in time with every car, reckless driving an omelette',()=>{
 for(const kind of kinds)for(const how of ['calm','keys']){const r=errand(kind,styles[how]);assert.ok(r.left>=CAKE&&!r.late&&!r.hits,`${kind} ${how}: ${r.left} olas, ${r.t.toFixed(0)} s`)}
 for(const kind of kinds)for(const how of ['wild','wildKeys']){const r=errand(kind,styles[how]);assert.ok(r.left<=EGGS/2,`${kind} ${how}: ${r.left}`)}
});
test('On snow a careful driver is in time as well',()=>{
 for(const kind of kinds){const r=errand(kind,styles.calm,true);assert.ok(r.left>=CAKE&&!r.late,`${kind}: ${r.left} olas, ${r.t.toFixed(0)} s`)}
});
}
