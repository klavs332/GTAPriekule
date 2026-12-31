// Tests of what the page of a driver shows to his passengers: that the whole way over the server fits, and that only what may be shown is.
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
import {cleanView,cleanCrew,RIDE} from '../server/server.mjs';
const out=await build({stdin:{resolveDir:fileURLToPath(new URL('../src/',import.meta.url)),contents:`
 export * from './ride-show.js';export {soloView} from './race-board.js';export {units} from './police.js';export {bosses,race} from './rivals.js';export {routes,vecpilsRoute,masterRoutes} from './routes.js';export {raceCourse} from './guide.js';`},
 bundle:true,write:false,format:'esm',platform:'node',loader:{'.bin':'binary','.hdr':'binary','.jpg':'dataurl'}});
const R=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].contents).toString('base64'));
const wire=o=>JSON.parse(JSON.stringify(o)),size=m=>Buffer.byteLength(JSON.stringify(m));
const car=(i,more={})=>({id:'rival-'+i,name:'Ģertrūde Šķēlīte no Kazdangas',kind:'golf3t',color:'#c8a02a',plate:'ŠĶĒLĪTE'+i,livery:'klavs',x:-3456.789,z:-2345.678,dir:-9.1234,speed:-33.123,steer:-.123,slip:-.123,...more});
const view={place:'2',of:'/8',tone:'',time:'1:23,4',gap:-1.25,head:['Aplis','2/3'],pips:[2,3],main:'',note:'Tu esi pēdējais!',mood:'bad',hot:true,near:false,speeds:false,
 rows:Array.from({length:8},(_,i)=>({key:i,name:i===1?'Tu':'Ķēniņš Šķēršļš '+i,me:i===1,out:i===7,extra:'J',value:'+1:12,3'}))};
test('The board arrives as it was, with the name of the driver in place of "Tu"',()=>{
 const b=R.readBoard(cleanView(wire({b:R.packBoard(view)})).b,'Jānis');
 assert.equal(b.place+b.of,'2/8');assert.deepEqual(b.pips,[2,3]);assert.equal(b.gap,-1.25);assert.equal(b.note,'Jānis ir pēdējais!');assert.deepEqual([b.hot,b.near,b.speeds],[true,false,false]);
 assert.deepEqual([b.rows[1].name,b.rows[1].me,b.rows[7].out,b.rows[0].value],['Jānis',true,true,'+1:12,3']);
 const s=R.readBoard(cleanView(wire({b:R.packBoard(R.soloView({time:3,gates:[2],splits:[1.5,4],best:9,of:3}))})).b,'Jānis');assert.equal(s.rows.find(o=>o.me).name,'Jānis');
});
test('Nothing is sent without a passenger, and with one no message is longer than the server takes',()=>{
 let on=[],cars=[];const sent=[],h=R.hostShow({send:m=>sent.push(wire(m)),riders:()=>on,cars:()=>cars,showing:()=>({b:R.packBoard(view),r:'vecpils',g:[1,2,3,4,5,6,7,8],l:['green','green','Reakcija 0,21 s · zaļš starts!'],q:['chase','●●●○○','Pakaļdzīšanās','120 m',1,120]})});
 cars=Array.from({length:15},(_,i)=>car(i)).concat({...car(99),ghost:true});h.step(1);assert.equal(sent.length,0);assert.equal(h.poses(),null);
 on=[4];h.step(1);const crew=sent.filter(m=>m.t==='bk'),got=crew.flatMap(m=>cleanCrew(m.c));
 assert.equal(got.length,RIDE.cars);assert.deepEqual(crew.map(m=>m.new),[1,...crew.slice(1).map(()=>0)]);assert.ok(sent.some(m=>m.t==='bv'));
 const pose={t:'p',p:Array(7).fill(-1234.567),at:123456789,o:h.poses()};assert.equal(pose.o.length,RIDE.cars);
 for(const m of [...sent,pose])assert.ok(size(m)<=1024,m.t+' '+size(m));
 // The same again is not repeated at once, a new opponent and a new passenger are told.
 sent.length=0;h.step(1);assert.equal(sent.length,0);cars=[car(0),car(1)];h.step(1);assert.equal(sent[0].t,'bk');assert.equal(sent[0].c.length,2);
 sent.length=0;on=[4,5];h.step(1);assert.deepEqual(sent.map(m=>m.t),['bk','bv']);
});
test('The passenger draws the opponents and the patrols as the driver does, and no drawing that he does not know',()=>{
 const rows=[[1,'Klāvs','bmw','#7d1420','KLĀVS','klavs',null,0],[2,'X','bmw',null,null,'nav',null,0],[3,'Policija',R.units[1].kind,R.units[1].color,R.units[1].plate,null,null,2]],[a,b,c]=R.crewOf(cleanCrew(rows));
 assert.equal(a.livery,R.bosses.klavs.livery);assert.equal(b.livery,undefined);const {id,no,name,...look}=c;assert.deepEqual(look,R.units[1]);
});
test('The passenger has the arrows, the walls at the bends and the gates of the driver all along the way',()=>{
 let seen=0,back=0;
 for(const route of [...Object.values(R.routes),R.vecpilsRoute,...Object.values(R.masterRoutes)]){
  const r=R.race({id:route.id,route,entries:[]});r.state='run';if(!r.route.gates.length)continue;
  const look=()=>{
   const c=R.raceCourse(r),got=R.wayOf({route},cleanView(wire({w:R.whereabouts(r,c)})).w);
   if(got.course===null){for(let i=0;i<4e3&&R.wayOf({route},R.whereabouts(r,c)).course===null;i++);return look()}
   assert.equal(got.course.path,c.path,route.id);assert.ok(Math.abs(got.course.from-c.from)<.2&&Math.abs(got.course.to-c.to)<.2,route.id);assert.equal(!!got.course.plain,!!c.plain);
   assert.deepEqual(wire(got.gate),wire(r.gate),route.id);seen++;if(c.plain)back++;
  };
  look();for(let i=r.route.first;i<=r.route.last&&r.state==='run';i+=2){const [x,z]=r.route.track[i];r.step(1/60,{x,z,dir:r.route.heading(i),speed:30});if(i%40<2&&r.state==='run')look()}
 }
 assert.ok(seen>200,String(seen));
 const route=R.vecpilsRoute;for(const w of [[],[null],[1],['a',1,1,1,1],[1e9,1e9,1e9,1e9,1e9],[-1e9,-5,.5,3.5,-2],[5,1,99,2,1e9],[null,null,null,null,null]])for(const stage of [{route},{track:{path:[[0,0,0],[1,0,1]]}},{}])R.wayOf(stage,w,30);
});
