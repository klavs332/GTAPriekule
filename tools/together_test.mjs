// Kopīgās sacīkstes: starta vietas, kopīgais pulkstenis un vietas trasē. Bez pārlūka.
import test from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
const out=await build({stdin:{resolveDir:'src',contents:"export {courses,gridOf,groupRace,meetSpot} from './together.js'"},bundle:true,write:false,format:'esm',loader:{'.bin':'binary','.hdr':'binary','.jpg':'dataurl'}});
const G=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].contents).toString('base64'));
test('Every course has a free place for all eight',()=>{
 for(const r of G.courses){
  const grid=G.gridOf(r);assert.equal(grid.length,8,r.id);
  grid.forEach((a,i)=>{for(const b of grid.slice(0,i))assert.ok(Math.hypot(a.x-b.x,a.z-b.z)>2.2,r.id)});
 }
});
/** Drives along the middle of the course at `v` m/s. */
function drive(route,v,drivers,pause=0){
 let t=0;const told=[],s=G.groupRace({route,slot:3,drivers,startAt:5000,tell:o=>told.push(o),now:()=>t}),car={x:s.grid.x,z:s.grid.z,dir:s.grid.dir,speed:v,slip:0};
 let way=0,held=0;
 while(s.state!=='done'&&t<9e5){
  t+=10;if(pause&&t>20000&&held<pause){held+=10;continue}
  if(s.state==='run'){way+=v*.01;const i=Math.min(route.track.length-2,route.first+Math.floor(way/2)),f=(way/2)%1,[a,b]=[route.track[i],route.track[i+1]];Object.assign(car,{x:a[0]+(b[0]-a[0])*f,z:a[1]+(b[1]-a[1])*f,dir:route.heading(i)})}
  s.step(.01,car,0,false);
 }
 return {s,told,t};
}
test('Nobody starts before the common moment, and a pause does not stop the clock',()=>{
 const r=G.courses[0],plain=drive(r,25,[]),held=drive(r,25,[],7000);
 assert.ok(plain.s.result.time>r.length/25-2&&plain.s.result.time<r.length/25+3,plain.s.result.time+' s');
 assert.ok(Math.abs(plain.s.result.time-(plain.t-5000)/1000)<.03);
 assert.ok(Math.abs(held.s.result.time-plain.s.result.time-7)<.05);
 assert.equal(plain.told.filter(o=>'time' in o).length,1);assert.ok(plain.told.length>50);
});
test('The places: home by the clock, then the metres, given up last',()=>{
 const r=G.courses[0],{s}=drive(r,25,[{id:1,name:'A',metres:1300,time:40},{id:2,name:'B',metres:900,time:undefined},{id:3,name:'C',metres:1200,time:null}]);
 assert.deepEqual(s.field.map(d=>d.name),['A','Tu','B','C']);assert.equal(s.place,2);assert.deepEqual([...s.group],[1,2,3]);
});
