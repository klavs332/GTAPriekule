// Collisions with the real driving code: walls, trees, posts and other cars.
//   node tools/crash_test.mjs           the test
//   node tools/crash_test.mjs numbers   what a blow does, as a table
import test from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
import * as T from 'three';
import {bodyDents} from '../src/dents.js';
import {carDamage} from '../src/car-damage.js';
const SRC=process.env.CRASH_SRC||'src',numbers=process.argv[2]==='numbers';
const out=await build({stdin:{resolveDir:SRC,contents:`export {town,car,drive,carBlocked,blocked,specs,airfieldBox,onAirfield} from './town.js';export {bump} from './rivals.js';
 export {scrape} from './drift-tracks.js';export {addObstacle,takeHits,breakSpeed,onlyFresh,strike,advanceImpacts,showImpacts,restoreObjects,inMotion} from './impacts.js'`},
 bundle:true,write:false,format:'esm',platform:'node',loader:{'.bin':'binary','.hdr':'binary','.jpg':'dataurl'}});
const {town,car,drive,carBlocked,blocked,specs,airfieldBox,onAirfield,bump,scrape,addObstacle,takeHits,breakSpeed,onlyFresh,strike,advanceImpacts,showImpacts,restoreObjects,inMotion}=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].contents).toString('base64'));
const idle={forward:false,back:false,left:0,right:0,hand:false},deg=a=>a*180/Math.PI,wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const make=(kind,x,z,dir,speed)=>({x,z,dir,speed,slip:0,steer:0,turn:0,spin:0,km:0,kind,spec:specs[kind],blows:[]});
const energy=c=>{const M=specs[c.kind]?.mass||{kg:1500,yaw:2400};return M.kg*c.speed**2/2+M.yaw*c.turn**2/2};
/** Straight house walls with room in front of them: the middle, the way along and the way out. */
function walls(room=26){
 const list=[];
 for(const b of town.buildings)for(let i=0;i<b.p.length&&list.length<6;i++){
  const [x,z]=b.p[i],[u,v]=b.p[(i+1)%b.p.length],l=Math.hypot(u-x,v-z);if(l<24)continue;
  const ax=(u-x)/l,az=(v-z)/l,mx=(x+u)/2,mz=(z+v)/2;
  for(const s of [1,-1]){
   const nx=-az*s,nz=ax*s;let free=true;
   for(let d=1.5;free&&d<room;d+=1)for(let k=-10;free&&k<=10;k+=1)free=!blocked(mx+nx*d+ax*k,mz+nz*d+az*k,.9);
   if(free){list.push({x:mx,z:mz,ax,az,nx,nz});break}
  }
 }
 return list;
}
/** Drives into the wall `angle` degrees off its face and returns the car .3 s after the blow, with the blow. */
function intoWall(w,kind,speed,angle,after=.3){
 const a=angle*Math.PI/180,vx=w.ax*Math.cos(a)-w.nx*Math.sin(a),vz=w.az*Math.cos(a)-w.nz*Math.sin(a),back=Math.min(8,3.2/Math.sin(a));
 const c=make(kind,w.x-vx*back,w.z-vz*back,Math.atan2(vx,-vz),speed),from=c.dir;let hit=0,at=null;
 for(let t=0;t<3&&(at===null||t<at+after);t+=.01){
  const h=drive(.01,idle,0,false,c);hit=Math.max(hit,h);if(h>.3&&at===null)at=t;
  assert.ok(Number.isFinite(c.x+c.z+c.dir+c.speed+c.slip+c.turn));
  assert.ok(!carBlocked(c.x,c.z,c.dir,kind,false,false),'inside the wall');
 }
 const d=c.dir+c.slip;
 return {c,hit,turned:deg(wrap(c.dir-from)),along:c.speed*(Math.sin(d)*w.ax-Math.cos(d)*w.az),out:c.speed*(Math.sin(d)*w.nx-Math.cos(d)*w.nz)};
}
/** Open asphalt on the airfield, 20 m free all round. A trunk put there falls out of the way again. */
const open=(()=>{
 const [a,b,c,d]=airfieldBox;
 for(let x=a;x<c;x+=5)for(let z=b;z<d;z+=5){
  let free=true;for(let u=-21;free&&u<=21;u+=1.5)for(let v=-21;free&&v<=21;v+=1.5)free=!blocked(x+u,z+v,.9)&&(Math.hypot(u,v)>14||onAirfield(x+u,z+v));
  if(free)return [x,z];
 }
})();
/** Into a trunk `off` metres beside the middle of the car. */
function intoTree(kind,speed,height,off,after=.3){
 const [x,z]=open,o=addObstacle({kind:'tree',x:x+off,z:z-6,height,radius:Math.min(.48,height*.0135)}),c=make(kind,x,z,0,speed);let hit=0,at=null;
 for(let t=0;t<3&&(at===null||t<at+after);t+=.01){const h=drive(.01,idle,0,false,c);hit=Math.max(hit,h);if(h&&at===null)at=t}
 const down=o.down;o.down=true;
 return {c,o:{down},hit,turned:deg(wrap(c.dir))};
}
/** The tail of a car driving 15 m/s is pushed sideways, as the police do it. */
function nudge(side=1){
 const [x,z]=open,a=make('bmw',x+side*2.1,z+3,-side*.25,17),b=make('golf',x,z,0,15);let hit=0;
 for(let t=0;t<.8;t+=.01){drive(.01,idle,0,false,a);drive(.01,idle,0,false,b);hit=Math.max(hit,bump(a,b))}
 return {a,b,hit,turned:deg(b.dir)};
}
if(numbers){
 const w=walls()[0],row=(name,c,r)=>({name,'km/h after':(c.speed*3.6).toFixed(0),'turned °':r.turned.toFixed(0),blow:r.hit.toFixed(1)});
 const rows=[];
 for(const kind of ['bmw','golf','t5'])for(const [v,a] of [[50,15],[50,40],[50,90],[90,20]]){const r=intoWall(w,kind,v/3.6,a);rows.push(row(`${kind} wall ${v} km/h ${a}°`,r.c,r))}
 for(const kind of ['bmw','golf','t5'])for(const [v,h,off] of [[30,14,0],[30,14,.7],[60,14,0],[60,14,.7],[90,24,0],[90,24,.7]]){const r=intoTree(kind,v/3.6,h,off);rows.push(row(`${kind} tree ${h} m ${v} km/h, ${off} m off${r.o.down?', felled':''}`,r.c,r))}
 const p=nudge();rows.push(row('golf pushed at the tail',p.b,p));
 console.table(rows);process.exit();
}

test('A glancing blow scrapes along the wall, a head-on one stops the car',()=>{
 const list=walls();assert.ok(list.length>=3);
 for(const w of list)for(const kind of ['bmw','golf','t5'])for(const mirror of [1,-1]){
  const side={...w,ax:w.ax*mirror,az:w.az*mirror};
  const glance=intoWall(side,kind,14,15),square=intoWall(side,kind,14,90);
  assert.ok(glance.along>8,`${kind} keeps ${glance.along}`);assert.ok(glance.out>-2);
  assert.ok(square.hit>12&&Math.abs(square.c.speed)<3,`${kind} ${square.c.speed}`);
  assert.ok(square.hit>glance.hit*2);
 }
});
test('A corner that strikes turns the nose along the wall, on either side alike',()=>{
 const w=walls()[0],r=intoWall(w,'bmw',14,40),l=intoWall({...w,ax:-w.ax,az:-w.az},'bmw',14,40);
 assert.ok(Math.abs(r.turned)>8,'turned '+r.turned);assert.ok(r.turned*l.turned<0);assert.ok(Math.abs(r.turned+l.turned)<6,r.turned+' '+l.turned);
});
test('A tree beside the middle spins the car towards it, a thick one stops it',()=>{
 for(const kind of ['bmw','golf','t5']){
  const mid=intoTree(kind,8,24,0),right=intoTree(kind,8,24,.7),left=intoTree(kind,8,24,-.7);
  assert.ok(!mid.o.down&&mid.c.speed<=0&&Math.abs(mid.turned)<2,kind);
  assert.ok(right.turned>4&&left.turned<-4,kind+' '+right.turned+' '+left.turned);
  const fast=intoTree(kind,25,14,0);assert.ok(fast.o.down&&fast.c.speed>4&&fast.c.speed<25);
 }
 assert.ok(breakSpeed({kind:'tree',height:24})>breakSpeed({kind:'tree',height:10}));
 // The van fells what stops the hatchback.
 const v=breakSpeed({kind:'tree',height:20})*.9;assert.ok(intoTree('t5',v,20,0).o.down&&!intoTree('golf',v,20,0).o.down);
 
});
test('A glancing touch slides on along a rail, a fence or a trunk, never frozen with its speed kept',()=>{
 const [x,z]=open;
 for(const what of ['rail','fence','tree'])for(const kind of ['bmw','golf','t5'])for(const kmh of [20,50,90])for(const angle of [5,15,30]){
  const a=angle*Math.PI/180,long=what!=='tree';
  const o=addObstacle(long?{kind:what,x:x-40,z,x2:x+40,z2:z,height:1}:{kind:what,x,z,height:26,radius:.35});
  const c=long?make(kind,x-14-Math.cos(a)*2,z+1.6+Math.sin(a)*2,Math.PI/2-a,kmh/3.6):make(kind,x-Math.sin(a)*4+Math.cos(a)*.85,z+Math.cos(a)*4+Math.sin(a)*.85,a,kmh/3.6);
  let still=0,most=0;
  for(let t=0;t<300&&!o.down;t++){const u=c.x,v=c.z;drive(.01,{...idle,forward:true},0,false,c);still=Math.hypot(c.x-u,c.z-v)<.0005&&Math.abs(c.speed)>1?still+1:0;most=Math.max(most,still)}
  o.down=true;takeHits();
  assert.ok(most<20,[what,kind,kmh,angle,most].join(' '));
 }
});
test('One crash throws splinters once, unless a clearly harder blow follows',()=>{
 const fresh=onlyFresh(),car=speed=>[{kind:'car',speed}];
 assert.equal(fresh(car(10),0).length,1);assert.equal(fresh(car(11),20).length,0);assert.equal(fresh(car(20),40).length,1);
 assert.equal(fresh(car(5),400).length,1);assert.equal(fresh([{kind:'tree',speed:1},{kind:'tree',speed:1}],401).length,2);
});
test('A push at the tail spins the other car',()=>{
 const l=nudge(-1),r=nudge(1);
 assert.ok(l.hit>0&&r.hit>0);assert.ok(Math.abs(r.turned)>12,'turned '+r.turned);assert.ok(Math.abs(l.turned+r.turned)<4);
});
test('Cars keep momentum, gain no energy and part, from any side',()=>{
 let seed=7;const rnd=()=>(seed=seed*16807%2147483647)/2147483647;
 for(let i=0;i<400;i++){
  const kinds=['bmw','golf','t5','s4'],[x,z]=open,a=make(kinds[i%4],x,z,rnd()*6.3,rnd()*30),way=rnd()*6.3,b=make(kinds[(i>>2)%4],x+Math.sin(way)*2.4,z+Math.cos(way)*2.4,rnd()*6.3,rnd()*20-5);
  a.turn=rnd()-.5;
  const speed=c=>[Math.sin(c.dir+c.slip)*c.speed,-Math.cos(c.dir+c.slip)*c.speed],m=specs[a.kind].mass.kg,n=specs[b.kind].mass.kg;
  const total=()=>{const p=speed(a),q=speed(b);return [p[0]*m+q[0]*n,p[1]*m+q[1]*n]},p=total(),e=energy(a)+energy(b);
  const hit=bump(a,b),q=total();
  assert.ok(Math.hypot(p[0]-q[0],p[1]-q[1])<80,'momentum '+JSON.stringify([i,p,q,hit,a,b].map(v=>v.kind?{...v,spec:0,blows:0}:v)));assert.ok(energy(a)+energy(b)<=e*1.0001,'energy '+i);assert.ok(hit>=0);
  for(let k=0;k<80;k++)bump(a,b);
  assert.ok([a.x,a.z,a.speed,a.slip,a.turn,b.x,b.z,b.speed].every(Number.isFinite));
 }
});
test('Blows are kept for the bodywork, in the space of the car',()=>{
 const {c}=intoTree('bmw',12,24,.6);const b=c.blows[0];
 assert.ok(b&&b.x>.3&&b.z<-1.2&&b.nz>.5&&b.speed>8,JSON.stringify(b));takeHits();
});

// A painted shell and a fixed part sharing the original buffers. Sample the panels in car space.
function shell(damage=bodyDents){
 const chassis=new T.Group(),whole=new T.BoxGeometry(1.6,.6,4,16,6,40).translate(0,.5,0);
 const panel=new T.Mesh(whole,new T.MeshPhongMaterial()),fixed=panel.clone();
 panel.material.userData.body='paint';chassis.add(panel,fixed);
 const dents=damage({chassis,fixed:[fixed],axles:[-1.3,1.3]});
 const sample=(x,y,z)=>{
  const p=whole.attributes.position;
  for(let i=0;i<p.count;i++)if(Math.hypot(p.getX(i)-x,p.getY(i)-y,p.getZ(i)-z)<.001){
   const {position,scuff}=panel.geometry.attributes;
   return {x:position.getX(i),y:position.getY(i),z:position.getZ(i),wear:scuff?.getX(i)||0};
  }
  assert.fail('No such point on the shell');
 };
 // The panels are bent a few milliseconds a frame. Frames without time let them finish.
 const settled=damage===bodyDents?{hit(...now){dents.hit(...now);for(let i=0;i<50;i++)dents.hit(0,[])},repair:()=>dents.repair(),dispose:()=>dents.dispose()}:dents;
 return {panel,whole,fixed,dents:settled,sample};
}
test('A blow folds the bonnet locally, repeated hits deepen it and repair restores the original paint and shape',()=>{
 const {panel,whole,fixed,dents,sample}=shell(),hit=speed=>[{x:0,z:-2,nx:0,nz:1,speed}];
 dents.hit(.1,hit(1));assert.equal(panel.geometry,whole);
 dents.hit(.1,hit(12));const first=sample(0,.6,-2);
 assert.ok(first.z>-2&&first.wear>0);
 dents.hit(.15,hit(12));assert.deepEqual(sample(0,.6,-2),first);
 dents.hit(.5,hit(12));assert.ok(sample(0,.6,-2).z>first.z);
 assert.ok(sample(0,.8,-1.7).y>.83);
 assert.equal(sample(0,.6,2).wear,0);assert.equal(sample(0,.6,2).z,2);
 assert.equal(fixed.geometry,whole);assert.equal(whole.attributes.scuff,undefined);
 dents.repair();assert.equal(panel.geometry,whole);assert.equal(sample(0,.6,-2).z,-2);
 dents.dispose();
});
test('Sliding forward against a drift barrier scuffs the paint behind the contact on just that side',()=>{
 const {dents,sample}=shell(),c=make('bmw',0,0,0,Math.hypot(4,18));c.slip=-Math.atan2(4,18);
 scrape([{x:-1.18,z:-5,dx:0,dz:10,inv:.01}],c);
 const blow=c.blows[0];assert.ok(blow.slide< -17);
 dents.hit(.1,c.blows);
 assert.ok(sample(-.8,.6,-.3).wear>.4);
 assert.equal(sample(-.8,.6,-2).wear,0);assert.equal(sample(.8,.6,-.3).wear,0);
 dents.hit(.5,[{...blow,slide:18}]);
 assert.ok(sample(-.8,.6,-2).wear>.4&&sample(-.8,.6,-.3).wear>.4);
 dents.repair();dents.hit(.5,[{x:.8,z:0,nx:-1,nz:0,speed:9}]);
 assert.equal(sample(-.8,.6,-.3).wear,0);assert.ok(sample(.8,.6,0).wear>.4);
 dents.dispose();
});
function wreck(){
 const scene=new T.Scene(),broken=[],shards=[],sounds=[],size={front:2.2,rear:2.2,half:.86};
 const glass={post:0,breakPane(index){broken.push(index)},repair(){broken.length=0},dispose(){this.disposed=true}};
 const {panel,whole,fixed,dents}=shell(car=>carDamage({car,kind:'bmw',size,scene,ground:()=>0,glass,
  onGlass:(speed,windshield)=>sounds.push([speed,windshield]),shatter:(_,__,pane)=>shards.push(pane)}));
 const bumpers=()=>scene.children.filter(o=>o.isGroup);
 function hit(point,speed){
  dents.hit(.02,[{...point,speed}]);
  // Give the bodywork queue a second to finish even on a busy runner.
  for(let i=1;i<50;i++)dents.hit(.02,[]);
 }
 return {panel,whole,fixed,dents,broken,glass,shards,sounds,bumpers,hit};
}
test('A side impact breaks the nearest window and leaves both bumpers on the car',()=>{
 const {dents,broken,shards,bumpers,hit}=wreck(),left={x:-.8,z:-.4,nx:1,nz:0};
 hit(left,9);assert.equal(broken.length,0);
 hit(left,13);assert.deepEqual(broken,[2]);
 hit({x:.8,z:.5,nx:-1,nz:0},20);assert.deepEqual(broken,[2,5]);assert.deepEqual(shards,[2,5]);
 assert.equal(bumpers().length,0);
 dents.repair();assert.equal(broken.length,0);
 dents.dispose();
});
test('Each bumper can come off once, repair restores both, and changing cars clears the debris',()=>{
 const {panel,whole,fixed,dents,broken,glass,shards,sounds,bumpers,hit}=wreck();
 const front={x:0,z:-2,nx:0,nz:1},rear={x:0,z:2,nx:0,nz:-1};
 hit(front,13);assert.deepEqual(broken,[0]);assert.equal(shards.length,0);assert.equal(bumpers().length,0);
 hit(front,20);assert.equal(bumpers().length,1);
 const first=bumpers()[0],left=panel.geometry.index.count;
 assert.ok(left>0&&left<whole.index.count);assert.equal(fixed.geometry,whole);
 const fallen=first.children[0].geometry.attributes.position.array.slice();
 assert.ok(first.position.z< -2);
 hit(front,22);assert.equal(bumpers().length,1);assert.equal(bumpers()[0],first);
 assert.equal(panel.geometry.index.count,left);
 hit(rear,20);assert.deepEqual(broken,[0,1]);assert.deepEqual(shards,[1]);assert.equal(bumpers().length,2);
 assert.deepEqual(sounds,[[13,true],[20,false]]);
 assert.deepEqual(first.children[0].geometry.attributes.position.array,fallen);
 assert.ok(panel.geometry.index.count<left);
 dents.repair();assert.equal(panel.geometry,whole);assert.equal(bumpers().length,0);
 hit(rear,20);assert.equal(bumpers().length,1);assert.deepEqual(broken,[1]);
 const cut=panel.geometry.index.count;
 dents.hit(11,[]);assert.equal(bumpers().length,0);
 hit(rear,20);assert.equal(bumpers().length,0);assert.equal(panel.geometry.index.count,cut);
 hit(front,20);assert.equal(bumpers().length,1);
 dents.dispose();assert.equal(bumpers().length,0);assert.equal(glass.disposed,true);
});
test('Full throttle against a wall for a while never sticks inside, and it can back out',()=>{
 for(const w of walls().slice(0,3))for(const kind of ['bmw','t5']){
  const {c}=intoWall(w,kind,12,70,.1);
  for(let t=0;t<4;t+=.01){drive(.01,{...idle,forward:true,right:Math.sin(t*3)>0?1:0,left:Math.sin(t*3)<0?1:0},0,false,c);assert.ok(!carBlocked(c.x,c.z,c.dir,kind,false,false))}
  const {x,z}=c;let far=0;for(let t=0;t<3.5;t+=.01){drive(.01,{...idle,back:true},0,false,c);far=Math.max(far,Math.hypot(c.x-x,c.z-z))}
  assert.ok(far>1.5,kind+' stuck');
 }
});
test('What was knocked over moves once a frame, however many steps the frame took, and comes to rest where it fell',()=>{
 const x=5000,z=5000;restoreObjects();
 const fall=steps=>{
  const poses=[],o=addObstacle({kind:'sign',x,z,height:2.3,pose:(...p)=>poses.push(p)}),c=make('bmw',x,z+2,0,16);
  assert.ok(strike(c,c.x,c.z)>0&&o.down);assert.equal(poses.length,0);
  let frames=0;while(inMotion()){for(let i=0;i<steps;i++)advanceImpacts(.01);showImpacts();frames++;assert.equal(poses.length,frames,steps+' steps a frame')}
  showImpacts();assert.equal(poses.length,frames,'at rest');
  const last=poses.at(-1);assert.ok(last[0]>1&&last[3]>1&&last[4]===0,last.join(' '));
  advanceImpacts(.01);restoreObjects();assert.deepEqual(poses.at(-1),[0,0,0,0,0]);showImpacts();assert.deepEqual(poses.at(-1),[0,0,0,0,0],'put back and left there');
  o.down=true;takeHits();return last;
 };
 const smooth=fall(1);for(const steps of [3,10,100])assert.deepEqual(fall(steps),smooth);
});
