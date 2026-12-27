// Tests of the ghost of the best run, and of what the opponents say on the road.
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
const out=await build({stdin:{resolveDir:fileURLToPath(new URL('../src/',import.meta.url)),contents:`
 export * from './ghost.js';export * from './chatter.js';export {haunt} from './peers.js';export {everyOutfit} from './outfits.js';export * as T from 'three'`},
 bundle:true,write:false,format:'esm',platform:'node',loader:{'.bin':'binary','.hdr':'binary','.jpg':'dataurl'}});
const {ghosts,ghostKey,pack,unpack,gapText,STEP,LIMIT,chatter,lines,locals,voice,haunt,everyOutfit,T}=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].contents).toString('base64'));
const store=()=>{const m=new Map();return {m,read:k=>m.get(k)??null,save:(k,v)=>m.set(k,v)}};
// A straight run south to north; dir passes through the seam at pi.
function drive(g,{seconds=60,speed=20,length=2000,won=true,id='gatis',kind='bmw',snow=false}={}){
 g.begin(id,kind,snow,length);let t=0;
 for(let i=0;i<seconds*100;i++){t+=.01;g.step(t,length-speed*t,{x:100,z:-speed*t,dir:Math.PI+.2*Math.sin(t),speed})}
 const kept=g.finish(won,t);g.stop();return kept;
}
const far={x:0,z:9999};
test('Only the best winning run is kept, for each race, car and season',()=>{
 const s=store(),g=ghosts(s);
 assert.ok(!drive(g,{won:false})&&!s.m.size);
 assert.ok(drive(g)&&!drive(g,{seconds:70,speed:18})&&drive(g,{seconds:50,speed:24}));
 assert.equal(unpack(s.m.get(ghostKey('gatis','bmw',false)),2000).time,50);
 assert.ok(drive(g,{kind:'golf'})&&drive(g,{snow:true})&&drive(g,{id:'klavs'})&&s.m.size===4);
 assert.ok(g.has('gatis','golf',false,2000)&&!g.has('gatis','golf',false,2300)&&!g.has('eduards','golf',false,2000),'another course');
 for(const text of s.m.values())assert.ok(text.length<20000,text.length+' bytes');
 assert.ok(!drive(g,{id:'nakts1',seconds:LIMIT*STEP+20,speed:1}),'an endless run is not stored');
});
test('Recorded runs fit the Gramzda quarry and still reject out-of-range poses',()=>{
 const replay=z=>unpack(pack({time:STEP,length:100,poses:[[1380,4336,1.8,20,100],[1383,z,1.8,20,97]]}),100);
 assert.equal(replay(4337).poses[1][1],4337);
 assert.equal(replay(6001),null);
});
test('The ghost drives where the player drove',()=>{
 const g=ghosts(store());drive(g);g.begin('gatis','bmw',false,2000);
 for(let t=.5;t<59.9;t+=.37){
  const p=g.pose(t,far);
  assert.ok(Math.abs(p.x-100)<.1&&Math.abs(p.z+20*t)<.35&&Math.abs(Math.sin(p.dir-Math.PI-.2*Math.sin(t)))<.02,'at '+t+' '+p.z);
  assert.ok(p.ghost&&p.kind==='bmw'&&!('engine' in p)&&p.speed===20);
 }
 assert.equal(g.pose(0,far),null);assert.equal(g.pose(62,far),null);assert.equal(g.pose(10,{x:100,z:-200}),null,'not inside the player');
 for(const [t,left,want] of [[31,1400,1],[29,1400,-1],[30.5,1400,.5],[61,0,1]])assert.ok(Math.abs(g.gap(t,left)-want)<.08,left+' '+g.gap(t,left));
 assert.equal(g.gap(0,2000),null);assert.equal(gapText(.84),'+0,8');assert.equal(gapText(-1.2),'−1,2');
 g.on=false;assert.ok(g.pose(10,far)===null&&g.gap(31,1400)===null);
});
test('The choice is remembered; damaged or refused storage does no harm',()=>{
 const s=store();ghosts(s).on=false;assert.equal(ghosts(s).on,false);ghosts(s).on=true;assert.equal(ghosts(s).on,true);
 const good=JSON.parse(pack({time:STEP*2,length:900,poses:[[1,2,3,4,5],[1,2,3,4,4],[1,2,3,4,3]]}));
 assert.ok(unpack(JSON.stringify(good),900));
 for(const bad of ['','{','null','5','[]',{v:2},{n:'x'},{n:good.n.slice(1)},{n:good.n.map(()=>1e9)},{n:good.n.map(()=>null)},{time:1e9},{time:null},{length:901}])
  assert.equal(unpack(typeof bad==='string'?bad:JSON.stringify({...good,...bad}),900),null,JSON.stringify(bad));
 const g=ghosts({read(){throw Error('off')},save(){throw Error('full')}});drive(g);g.begin('gatis','bmw',false,2000);assert.equal(g.pose(5,far),null);
});
test('A ghost car is see-through, casts no shadow and has no shaders of its own',()=>{
 const paint=new T.MeshPhongMaterial({color:0x336699}),glass=new T.MeshPhongMaterial({transparent:true}),lamp=new T.MeshStandardMaterial({emissive:0x110000});glass.userData.finish={};
 for(const [i,m] of [paint,lamp].entries()){m.onBeforeCompile=()=>{};m.customProgramCacheKey=()=>'own-'+i}
 const group=new T.Group(),parts=[paint,[paint],glass,lamp].map(m=>{const o=new T.Mesh(new T.BufferGeometry(),m);o.castShadow=true;group.add(o);return o});
 haunt(group);const [body,list,pane,tail]=parts.map(o=>o.material);
 assert.ok(body.transparent&&Math.abs(body.opacity-.35)<1e-9&&body.color.getHex()===0x336699);assert.equal(list[0],body,'a shared material fades once');
 assert.ok(parts.every(o=>!o.castShadow)&&parts[0].visible&&!parts[2].visible);assert.ok(!paint.transparent,'the car of the others stays as it was');
 assert.equal(new Set([body,tail].map(m=>m.type+m.customProgramCacheKey())).size,1,'one shader for paint and lamps');
 lamp.emissive.setHex(0xff0000);assert.equal(tail.emissive.getHex(),0xff0000,'the brake lamps still light up')});
test('A computer gets every look a car can have, a phone only the plain ones',()=>{
 const kinds=['bmw','golf3','golf3t'],few=everyOutfit(kinds,true),all=everyOutfit(kinds);
 assert.deepEqual(few,kinds.map(kind=>({kind})));assert.deepEqual(all.slice(0,3),few);
 for(const what of ['ghost','rust','neon','rimStyle','kit','livery'])assert.ok(all.some(o=>o[what]),what);
 assert.ok(all.every(o=>kinds.includes(o.kind)))});

const me={me:true},K={name:'Klāvs'},base={player:{x:0,z:0,speed:20},cars:[{name:'Klāvs',x:0,z:-30}],left:2000};
function race(c,seconds,state,dt=.05){const said=[];for(let t=0;t<seconds;t+=dt){const s=c.step(dt,typeof state==='function'?state(t):state);if(s)said.push({...s,t})}return said}
test('Overtaking, crashes, company, the finish and a long lead are remarked on',()=>{
 const ahead={...base,field:[K,me]},behind={...base,field:[me,K]};
 const one=(before,after)=>{const c=chatter({random:()=>0});assert.deepEqual(race(c,8,before),[]);return race(c,5,after)[0]?.text};
 assert.equal(one(ahead,behind),lines['Klāvs'].passed[0]);assert.equal(one(behind,ahead),lines['Klāvs'].passing[0]);
 assert.equal(one(ahead,t=>({...ahead,bump:t<.04?9:0})),lines['Klāvs'].crash[0]);
 assert.equal(one(ahead,{...ahead,cars:[{name:'Klāvs',x:2,z:1}]}),lines['Klāvs'].side[0]);
 assert.equal(one(ahead,{...ahead,left:300}),lines['Klāvs'].last[0]);
 const away=[{name:'Klāvs',x:0,z:200}],c=chatter({random:()=>0});
 assert.equal(race(c,8,{...ahead,cars:away})[0].text,lines['Klāvs'].ahead[0]);
 assert.equal(race(chatter({random:()=>0}),8,{...behind,cars:away})[0].text,lines['Klāvs'].behind[0]);
 assert.equal(race(chatter(),9,t=>t%.4<.2?ahead:behind).length,0,'swapping places for a moment is not overtaking');
});
test('Nobody talks more often than every seven seconds or repeats themselves at once',()=>{
 for(let round=0;round<20;round++){
  const said=race(chatter(),240,t=>({...base,field:t%9<4.5?[K,me]:[me,K],bump:t%5<.05?9:0,cars:[{name:'Klāvs',x:2,z:t%40<20?1:300}]}));
  assert.ok(said.length>10);
  said.forEach((s,i)=>{if(i)assert.ok(s.t-said[i-1].t>6.9&&s.text!==said[i-1].text,s.text)});
 }
});
test('Everyone has their own short lines; strangers share theirs',()=>{
 const moments=Object.keys(locals),all=[];
 for(const name of ['Eduards','Ēriks','Tomass','Klāvs','Gatis','Lauma','Svešais'])for(const m of moments){
  const list=voice(name)[m];assert.ok(list.length>1,name+' '+m);all.push(...list);
  for(const l of list)assert.ok(l.length<=60,l);
 }
 assert.equal(new Set(all).size,all.length,'no line is shared');assert.equal(voice('Svešais no Liepājas'),locals);
});

test('Bunka positions survive a recording, beyond the northern edge is invalid',()=>{
 const run=z=>unpack(pack({time:STEP,length:5,poses:[[-4810,-6340,0,20,5],[-4810,z,0,20,2]]}),5);
 assert.equal(run(-6343).poses[1][1],-6343);
 assert.equal(run(-7501),null);
});
