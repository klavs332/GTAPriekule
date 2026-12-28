// Sacīkstes brīvajā braukšanā: kur stāv starta apļi, un vai katram veidam ir sava zīme. Bez pārlūka.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {build} from 'esbuild';
const out=await build({stdin:{resolveDir:'src',contents:`export {raceSpots,nearRace,RING} from './race-spots.js';export {kinds,kindOf,signSVG} from './race-kinds.js';export {events,typeName,career,seasonal} from './career.js';
 export {routes} from './routes.js';export {courses,gridOf} from './together.js';
 export {surface,wheelGround,onPond,specs} from './town.js';export {gripOn} from './dynamics.js';
 export {tuned} from './tuning.js';export {PACKED_ICE} from './gramzda-ice.js';
 export {closest,onAirfield,spawn,car,blocked} from './town.js';export {shops} from './places.js';export {missions} from './missions.js';export {racerOf} from './street-racers.js';export {streetFolk} from './street-stand.js';export {footing} from './life.js'`},
 bundle:true,write:false,format:'esm',loader:{'.bin':'binary','.hdr':'binary','.jpg':'dataurl'}});
const G=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].contents).toString('base64'));
const spots=G.raceSpots(),far=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
if(process.argv.includes('--vietas'))console.log(JSON.stringify(spots.map(({id,kind,x,z,dir,wide})=>({id,kind,x,z,dir,wide}))));
test('The public races, E.Z on his track and the races with other players wait somewhere, on a road or on the airfield',()=>{
 assert.deepEqual(spots.map(s=>s.id),G.events.filter(e=>e.id!=='vecpils'&&(!e.boss||e.id==='ligo')).map(e=>e.id).concat('kopa','gonka'));assert.ok(spots.length>=18);
 for(const s of spots){
  const q=G.closest(s.x,s.z,true);
  assert.ok(G.onAirfield(s.x,s.z)||q.d<q.s.r.w/2,s.id+' is '+q.d.toFixed(1)+' m from the road');
  assert.ok(Number.isFinite(s.dir)&&s.wide>=4,s.id);
  // Whoever is teleported there must not stand in a house.
  for(const d of [-2,0,2])assert.ok(!G.blocked(s.x+Math.sin(s.dir)*d,s.z-Math.cos(s.dir)*d,1),s.id+' is blocked');
 }
});
test('No ring lies over another one, a workshop or a stop of the errands',()=>{
 spots.forEach((a,i)=>{
  for(const b of spots.slice(0,i))assert.ok(far(a,b)>2*G.RING+2,a.id+' and '+b.id+': '+far(a,b).toFixed(1)+' m');
  for(const p of G.shops)assert.ok(far(a,p)>p.r+G.RING+10,a.id+' and '+p.id);
  for(const m of G.missions)assert.ok(far(a,m)>30,a.id+' and an errand');
 });
});
test('The race at Līgo is called on the gravel on the way to the grid, and only the races with other players are together',()=>{
 const s=spots.find(s=>s.id==='gonka'),grid=spots.find(s=>s.id==='ligo'),d=far(s,grid),q=G.closest(s.x,s.z,true);
 assert.ok(d>15&&d<80,'to the grid: '+d.toFixed(1)+' m');assert.ok(s.loose&&s.event.course==='ligo5'&&q.s.r.dirt&&s.wide===q.s.r.w);
 assert.ok((Math.sin(s.dir)*(grid.x-s.x)-Math.cos(s.dir)*(grid.z-s.z))/d>.95,'it looks at the grid');
 assert.deepEqual(spots.filter(s=>s.event.together).map(s=>s.id),['kopa','gonka']);
});
test('The car at the start finds its race, a few metres on it does not',()=>{
 for(const s of spots){
  assert.equal(G.nearRace(s.x,s.z)?.id,s.id);assert.equal(G.nearRace(s.x+Math.sin(s.dir)*(G.RING+.5),s.z-Math.cos(s.dir)*(G.RING+.5)),undefined);
 }
});
test('Every kind has a shape, a colour and a picture of its own',()=>{
 const all=Object.values(G.kinds);
 for(const part of [k=>k.shape,k=>k.line,k=>JSON.stringify(k.glyph),k=>k.name])assert.equal(new Set(all.map(part)).size,all.length);
 // Vecpils is away from the streets, its sign is only in the list of the career.
 assert.equal(new Set(spots.map(s=>s.kind).concat(G.events.map(G.kindOf))).size,all.length,'each of them is used');
 assert.equal(G.kindOf({id:'nakts1',night:true}),'sprints');assert.equal(G.kindOf({id:'vecpils',type:'aplis'}),'aplis');assert.equal(G.kindOf({id:'ligo2',type:'aplis'}),'ligo');assert.equal(spots.find(s=>s.id==='ligo').kind,'ligo');
 for(const s of spots)if(s.id!=='ligo')assert.equal(G.kindOf(s.event),s.kind,s.id);
});
test('A new kind of race gets a sign, a name and a ring of its own, too',()=>{
 const rings=fs.readFileSync('src/race-rings.js','utf8');
 for(const {id,type} of G.events)if(type){
  assert.ok(type in G.kinds,id+': add the sign of "'+type+'" to src/race-kinds.js');
  assert.equal(G.typeName({type}),G.kinds[type].name,id+': typeName() in src/career.js');
 }
 for(const kind of Object.keys(G.kinds))assert.ok(rings.includes("kind==='"+kind+"'"),'add the pattern of "'+kind+'" to drawing() in src/race-rings.js');
});
test('The sign shows what is shut, won and driven by night',()=>{
 const circles=o=>G.signSVG('drags',o).split('<circle').length-1;
 assert.equal(circles({}),0);assert.equal(circles({night:true,won:true}),2);assert.equal(circles({night:true,won:true,shut:true}),2,'a shut one is not won');
 assert.ok(!G.signSVG('drags',{shut:true}).includes(G.kinds.drags.line)&&G.signSVG('drags',{chosen:true}).includes('#fff1e8'));
});
test('Beside every start of a street drag a person waits with his car, off the asphalt, and nobody runs him over',()=>{
 const street=spots.filter(s=>s.kind==='ielas'),folk=G.streetFolk(spots);assert.ok(street.length>=6);
 for(const s of street){
  const p={...G.car,kind:'golf3',spec:undefined,x:s.x,z:s.z,dir:s.dir,speed:0,slip:0,turn:0};assert.equal(folk.step(.01,p,true),0,s.id);
  const {id,car:c,man:m}=folk.near;assert.equal(id,s.id);assert.equal(c.kind,G.racerOf(id).kind);
  for(const d of [-2,0,2]){const x=c.x+Math.sin(c.dir)*d,z=c.z-Math.cos(c.dir)*d,q=G.closest(x,z);assert.ok(q.d>q.s.r.w/2+.9&&!G.blocked(x,z,.9),id+' car')}
  assert.ok(G.footing(m.x,m.z)&&!m.hidden&&far(m,s)<10&&far(c,s)<16,id+' man');
  Object.assign(p,{x:m.x,z:m.z});folk.step(.01,p,true);assert.ok(folk.near.man.hidden,id+' steps aside');
  assert.equal(folk.step(.01,p,false),0);assert.equal(folk.near,null,'gone while something else goes on');
 }
});

test('Gramzdas ledus aplis is driven on the frozen quarry in winter and waits on the road beside it in summer',async()=>{
 globalThis.location={search:'?ziema',pathname:'/'};
 let W;
 try{W=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].contents).toString('base64')+'#winter')}
 finally{delete globalThis.location}
 const r=W.routes.gramzda,id=r.id,spot=W.nearRace(r.start.x,r.start.z);
 assert.equal(spot.id,id);assert.equal(spot.kind,'aplis');
 assert.ok(W.career().open(id)&&W.courses.includes(r));
 assert.equal(r.laps,3);assert.equal(r.grid(4).length,4);assert.equal(W.gridOf(r).length,8);
 assert.deepEqual(r.p[0],r.p.at(-1));
 for(let i=r.first;i<r.first+(r.last-r.first)/r.laps;i++){
  const [x,z,half]=r.track[i],dir=r.heading(i);
  assert.equal(half,10);
  for(const d of [-11,-9,0,9,11]){
   const u=x+Math.cos(dir)*d,v=z+Math.sin(dir)*d;
   assert.ok(W.onPond(u,v));
   assert.equal(W.surface({x:u,z:v}).type,Math.abs(d)<half?W.PACKED_ICE:2);
  }
 }
 const car=W.specs.golf3,hold=spec=>W.gripOn(spec.tyre,W.PACKED_ICE,true);
 assert.ok(Math.abs(hold(W.tuned(car,{radzes:true}))/hold(car)-1.8)<1e-6);
 for(const place of W.gridOf(r))assert.ok(W.wheelGround({...place,kind:'golf3'}).every(g=>g===W.PACKED_ICE));
 const called=G.courses.find(o=>o.id===id);assert.ok(!G.routes[id]&&called,'in summer the others can be asked along');assert.deepEqual(G.gridOf(called),W.gridOf(r));
 const ashore=spots.find(o=>o.id===id),q=G.closest(ashore.x,ashore.z,true);
 assert.ok(q.d<.1&&q.s.r.dirt&&ashore.loose&&!G.onPond(ashore.x,ashore.z)&&far(ashore,r.start)<100);
 assert.ok(G.seasonal(ashore.event)&&!W.seasonal(spot.event));
 const summer=G.career({saved:JSON.stringify({wins:{[id]:2},best:{[id]:212}})});
 assert.ok(summer.open(id));
 const winter=W.career({saved:JSON.stringify(summer.state)});
 assert.equal(winter.state.wins[id],2);assert.equal(winter.state.best[id],212);
});
