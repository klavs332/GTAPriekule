// Sniega kupenas ziemā: cik tās sabremzē auto. Bez pārlūka.
import test from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
import {iceLoop} from '../src/gramzda-ice.js';
const out=await build({stdin:{resolveDir:fileURLToPath(new URL('../src/',import.meta.url)),contents:"export * from './town.js';export {drifts} from './drifts.js';export {wade,sizeOf} from './contact.js';export {Scene} from 'three'"},bundle:true,write:false,format:'esm',loader:{'.bin':'binary'}});
const load=async search=>{globalThis.location={search,pathname:'/'};return import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].contents).toString('base64')+'#'+search).then(m=>({...m}))};
const full=await load('?ziema&pilns'),poor=await load('?ziema&atrs');delete globalThis.location;
const idle={forward:false,back:false,left:false,right:false,hand:false};
/** Straight pieces of street with a bank and free ground behind it: [x,z of the middle, way to the right]. */
function banks(T){
 const list=[];
 for(const r of T.town.roads)if(r.name&&!r.dirt&&!r.bridge&&!r.circle)for(let i=1;i<r.p.length;i++){
  const [a,b]=r.p[i-1],[c,d]=r.p[i],l=Math.hypot(c-a,d-b);if(l<50)continue;
  const x=(a+c)/2,z=(b+d)/2,dx=(c-a)/l,dz=(d-b)/l,free=s=>{const u=x-dz*s,v=z+dx*s;return !T.blocked(u,v,1.6)&&(s<r.w/2+.4||T.surface({x:u,z:v}).type===2)};
  if([0,2,4,5,6,7,8,9,10,11,12,13,14].every(free))list.push([x,z,Math.atan2(-dz,-dx),r.w]);
 }
 return list;
}
/** Off the street through the bank at `kmh`. A bank stays pressed down, so every try needs another one. */
function cross(T,[x,z,dir],kmh,kind,keys={},seconds=1.6){
 const snow=T.snow||=T.drifts(new T.Scene());snow(x,z);
 const c=Object.assign(T.car,{x,z,dir,speed:kmh/3.6,slip:0,steer:0,turn:0,spin:0,phys:null,engine:null,body:null,kind,spec:null});let volume=0,most=0;
 for(let i=0;i<seconds*100;i++){
  T.drive(.01,{...idle,...keys});
  if(i%2){const m=snow.press(c,T.sizeOf(c));volume+=m.volume;T.wade(c,m);most=Math.max(most,Math.abs(c.turn))}
  if(Math.hypot(c.x-x,c.z-z)>14.5&&keys.forward)break; // farther on somebody's fence may stand
 }
 return {kmh:c.speed*3.6,volume,most,far:Math.hypot(c.x-x,c.z-z)};
}
const mean=(list,f)=>list.reduce((s,o)=>s+f(o),0)/list.length;
const places=banks(full);
test('Gramzda: powered rear wheels kick the tail back onto the ice on either bank',()=>{
 const snow=full.snow||=full.drifts(new full.Scene());
 const [x,z]=iceLoop[24],[a,b]=iceLoop[25],dir=Math.atan2(a-x,z-b);
 snow(x,z);
 for(const side of [-1,1]){
  const pose={kind:'bmw',dir:dir-side*.45,x:x+side*8.8*Math.cos(dir),z:z+side*8.8*Math.sin(dir)};
  const hit={...snow.press(pose,full.sizeOf(pose))};
  assert.ok(hit.rearIce>hit.volume*.9);
  function strike(kind,changes={},bank=hit){
   const c={...pose,kind,gas:1,phys:{wr:65,nmR:1500,pitchRate:0,rollRate:0},speed:15,slip:side*.6,turn:0,...changes};
   full.wade(c,bank);return c;
  }
  for(const kind of ['bmw','s4']){
   const c=strike(kind);
   assert.ok(c.speed>15&&c.speed<16);
   assert.ok(side*(c.speed*Math.sin(c.dir+c.slip-dir)-1.36*c.turn*Math.cos(c.dir-dir))<0);
   for(const change of [{gas:0},{locked:true},{braking:true},{dir:dir+side*.45,slip:0}]){
    const plain={volume:hit.volume,side:hit.side,rear:hit.rear};
    assert.deepEqual(strike(kind,change),strike(kind,change,plain));
   }
  }
  assert.ok(strike('golf').speed<15);
 }
});
test('A bank slows a car down, the same with coarse and fine snow',t=>{
 const some=places.slice(0,13),fine=some.map(b=>cross(full,b,50,'golf')),again=some.map(b=>cross(full,b,50,'golf')),coarse=some.map(b=>cross(poor,b,50,'golf'));
 const [a,b,c]=[fine,again,coarse].map(l=>mean(l,o=>o.kmh)),[V,,W]=[fine,again,coarse].map(l=>mean(l,o=>o.volume));
 t.diagnostic(`50 km/h: after the bank ${a.toFixed(0)} km/h, where it is already pressed down ${b.toFixed(0)}, phone ${c.toFixed(0)}, snow ${V.toFixed(1)} and ${W.toFixed(1)} m3`);
 assert.ok(b-a>8&&b-a<28,a+' '+b);assert.ok(Math.abs(a-c)<5,a+' '+c);assert.ok(Math.abs(V/W-1)<.25,V+' '+W);
});
test('With the throttle open every car gets through at every speed',()=>{
 let i=13;for(const kind of ['golf','bmw','t5'])for(const kmh of [10,30,60]){
  const o=cross(full,places[i++],kmh,kind,{forward:true},3);assert.ok(o.volume>.5&&o.kmh>8&&o.far>8,kind+' '+kmh+' '+JSON.stringify(o));
 }
});
test('Tail first under power the wheels climb over a bank, locked or without throttle they plough',()=>{
 for(const kind of ['golf','bmw','s4'])for(const way of [{speed:-6,slip:0},{speed:12,slip:.9}]){
  const left=change=>{const c={kind,dir:0,turn:0,gas:1,...way,...change};full.wade(c,{volume:.5,side:0,rear:.5});return Math.abs(c.speed/way.speed)};
  assert.ok(left({})>.97,kind+' '+left({}));
  for(const change of [{gas:0},{locked:true},{braking:true}])assert.ok(1-left(change)>3*(1-left({})),kind+' '+JSON.stringify(change));
 }
 // The real snow tells which end is in it.
 const snow=full.snow,[x,z,dir,w]=places.at(-1),X=Math.sin(dir),Z=-Math.cos(dir),d=w/2-.5;snow(x,z);
 const m=snow.press({kind:'golf',dir:dir+Math.PI,x:x+X*d,z:z+Z*d},full.sizeOf({kind:'golf'}));
 assert.ok(m.volume>.1&&m.rear>m.volume*.5&&m.along<-.5,JSON.stringify(m));
});
test('The snow only takes speed, never turns it round, and draws the car to its side',()=>{
 for(const speed of [30,-30,3,1,0])for(const side of [-.8,0,.8]){
  const c={kind:'golf',dir:.7,speed,slip:0,turn:0};full.wade(c,{volume:3,side});
  assert.ok(Math.abs(c.speed)<=Math.abs(speed)&&c.speed*speed>=0&&Math.abs(c.slip)<1e-6,speed+' '+c.speed);
  if(speed===30)assert.equal(Math.sign(c.turn)||0,Math.sign(side));
 }
 const c={kind:'golf',dir:0,speed:20,slip:0,turn:0};assert.equal(full.wade(c,{volume:0,side:0}),0);assert.equal(c.speed,20);
});
