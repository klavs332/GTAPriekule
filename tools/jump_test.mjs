// Over the roundabout with the real driving code.
//   node tools/jump_test.mjs           the test
//   node tools/jump_test.mjs numbers   how far and how high each car flies
import test from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
const out=await build({stdin:{resolveDir:'src',contents:`export {car,drive,blocked,carBlocked,specs,spawn} from './town.js';export {island} from './roundabout.js';
 export {mound,aloft,hop} from './jump.js';export {leapView,besides} from './leap-view.js';export {overlap} from './contact.js';export {restoreObjects} from './impacts.js'`},
 bundle:true,write:false,format:'esm',platform:'node',loader:{'.bin':'binary','.hdr':'binary','.jpg':'dataurl'}});
const {drive,blocked,carBlocked,specs,island,mound,aloft,hop,overlap,restoreObjects,leapView,besides}=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].contents).toString('base64'));
const idle={forward:false,back:false,left:0,right:0,hand:false},FROM=15;
/** From the side where the road is open, straight over the middle. */
const ways=Array.from({length:72},(_,i)=>i*Math.PI/36).filter(dir=>{
 for(let d=-FROM-4;d<=32;d+=.5)if(Math.abs(d)>8&&blocked(island.x+Math.sin(dir)*d,island.z-Math.cos(dir)*d,1.1))return false;
 return true;
});
function over(kind,kmh,{dir=ways[0],input=idle,snow=false,dt=.01}={}){
 restoreObjects();
 const c={x:island.x-Math.sin(dir)*FROM,z:island.z+Math.cos(dir)*FROM,dir,speed:kmh/3.6,slip:0,steer:0,turn:0,spin:0,km:0,kind,blows:[]};
 let high=0,rpm=0,hit=0,far=0,time=0,impact=0,t=0;const v=c.speed;
 for(;t<6&&(Math.hypot(c.x-island.x,c.z-island.z)<30||c.air?.flying);t+=dt){
  hit=Math.max(hit,drive(dt,input,undefined,snow,c));
  assert.ok(Number.isFinite(c.x+c.z+c.dir+c.speed+c.slip+(c.air?.y||0)));
  high=Math.max(high,c.air?.y||0);if(c.air?.flying)rpm=Math.max(rpm,c.engine?.rpm||0);
  if(c.leap){if(c.leap.metres>far){far=c.leap.metres;time=c.leap.time;impact=c.leap.impact}c.leap=null}
 }
 return {c,high,far,time,impact,rpm,hit,t,kept:c.speed/v,past:(c.x-island.x)*Math.sin(dir)-(c.z-island.z)*Math.cos(dir)};
}
if(process.argv[2]==='numbers'){
 for(const dir of ways)console.log(Math.round(dir*57.3),...[50,80,110].map(v=>{const o=over('bmw',v,{dir});return `${v}: ${o.far.toFixed(1)} m, trieciens ${o.hit.toFixed(1)}, tiek ${o.past.toFixed(0)};`}));
 console.log('virzieni',ways.map(a=>Math.round(a*57.3)).join());
 for(const kind of ['bmw','golf','t5'])console.table([20,30,40,50,60,70,90,120].map(kmh=>{
  const o=over(kind,kmh);return {kind,kmh,m:+o.far.toFixed(1),s:+o.time.toFixed(2),high:+o.high.toFixed(2),kept:+o.kept.toFixed(2),past:+o.past.toFixed(1),hit:+o.hit.toFixed(1)}}));
}else{
test('Every car crosses the roundabout and lands on its wheels',()=>{
 assert.ok(ways.length>0);
 for(const kind of Object.keys(specs))for(const kmh of [60,90]){
  const o=over(kind,kmh);
  assert.ok(o.past>20,`${kind} ${kmh}: ${o.past}`);assert.ok(o.far>5,`${kind} ${kmh}: ${o.far} m`);
  assert.ok(!aloft(o.c)?.flying&&o.kept>.5&&o.kept<1,`${kind} ${kmh}: ${o.kept}`);
 }
});
test('A faster car flies farther, a slow one rolls over',()=>{
 const far=[45,55,70,90].map(v=>over('bmw',v).far);
 for(let i=1;i<far.length;i++)assert.ok(far[i]>far[i-1],far.join());
 const jump=over('bmw',90);
 assert.ok(jump.far>2*island.kerb,'over the whole island');
 assert.ok(jump.impact>4&&jump.impact>over('bmw',60).impact,'harder touchdown after a higher jump');
 const slow=over('bmw',12,{input:{...idle,forward:true}});assert.ok(slow.past>20&&slow.high<1.35);
});
test('In the air neither brakes nor steering change the way',()=>{
 const free=over('bmw',90),busy=over('bmw',90);
 const c=busy.c;assert.ok(Math.abs(free.far-busy.far)<1e-9);
 Object.assign(c,{x:island.x,z:island.z,dir:0,speed:20,slip:0,turn:0,air:{x:island.x,z:island.z,y:3,v:0,pitch:0,ground:1,flying:true,from:[0,0],time:0}});
 for(let i=0;i<30;i++)drive(.01,{...idle,back:true,right:1},0,false,c);
 assert.ok(aloft(c).flying&&Math.abs(c.speed-20)<1e-6&&Math.abs(c.x-island.x)<1e-6);
});
test('In the air gas lifts the nose and the brake drops it, and no car turns over or goes into the ground',()=>{
 for(const kind of ['bmw','golf','t5'])for(const kmh of [60,90,120]){
  const tilt=pedals=>{
   restoreObjects();const dir=ways[0],c={x:island.x-Math.sin(dir)*FROM,z:island.z+Math.cos(dir)*FROM,dir,speed:kmh/3.6,slip:0,steer:0,turn:0,spin:0,km:0,kind,blows:[]};
   let last=0,flown=false;
   for(let t=0;t<5;t+=.01){
    const flying=aloft(c)?.flying;drive(.01,flying?{...idle,...pedals}:idle,undefined,false,c);
    const a=aloft(c);if(!a)continue;
    assert.ok(Math.abs(a.pitch)<.6,`${kind} ${kmh}: ${a.pitch}`);
    if(a.flying){
     for(const s of [1,-1])assert.ok(a.y+s*1.3*Math.sin(a.pitch)>=mound(c.x+s*1.3*Math.sin(c.dir),c.z-s*1.3*Math.cos(c.dir))-1e-6,'an axle in the ground');
     if(a.time>.6&&!flown){flown=true;last=a.pitch}
    }
   }
   assert.ok(flown);return last;
  };
  const gas=tilt({forward:true}),none=tilt({}),brake=tilt({back:true});
  assert.ok(gas>none+.1&&none>brake+.05,`${kind} ${kmh}: ${[gas,none,brake]}`);
 }
});
test('A leap is seen in slow motion from a free spot beside the road, a hop is not',()=>{
 for(const [kmh,on] of [[40,false],[60,true],[110,true]]){
  const dir=ways[0],c={x:island.x-Math.sin(dir)*FROM,z:island.z+Math.cos(dir)*FROM,dir,speed:kmh/3.6,slip:0,steer:0,turn:0,spin:0,km:0,kind:'bmw',blows:[]};
  const view=leapView();let slow=1,shown=0,t=0;
  for(;shown<9;shown+=1/60){t+=view.rate/60;for(;t>=.01;t-=.01)drive(.01,idle,undefined,false,c);view.step(1/60,c);slow=Math.min(slow,view.rate)}
  assert.equal(slow<.65,on,kmh+' km/h: '+slow);assert.equal(view.rate,1,'back to the usual time');
 }
 let room=0;for(const dir of ways){const at=besides(island.x,island.z,dir,20);if(at){room++;assert.ok(!blocked(...at,.4,true))}}
 assert.ok(room>ways.length*.6,room+' of '+ways.length);
});
test('Vecpils crest launches a fast car, lands on the downslope and keeps race time running',()=>{
 function cross(kmh){
  const dir=.509,f=Math.sin(dir),g=-Math.cos(dir),view=leapView();
  const c={kind:'golf3',x:-2688-23*f,z:709-23*g,dir,speed:kmh/3.6,turn:0,steer:0,spin:0,slip:0,km:0,blows:[]};
  let high=0,far=0,extended=0,compressed=0,first=false,landed=false,last;
  for(let i=0;i<800&&c.z>681;i++){
   drive(.01,idle,undefined,false,c);
   assert.equal(view.step(.01,c),false);
   const a=aloft(c);
   if(a){
    const angle=a.hill+a.pitch+a.lean;
    if(last!=null)assert.ok(Math.abs(angle-last)<.04,'smooth pitch');last=angle;
    if(a.flying)extended=Math.max(extended,a.sag);
    if(c.leap){
     first||=!!a.front.free!==!!a.rear.free;
     landed||=!a.front.free&&!a.rear.free;
     compressed=Math.min(compressed,a.sag);
    }
   }
   high=Math.max(high,a?.y||0);far=Math.max(far,c.leap?.metres||0);
  }
  assert.ok(c.z<=681&&!aloft(c)?.flying);
  return {high,far,extended,compressed,first,landed};
 }
 const slow=cross(45),fast=cross(85);
 assert.ok(fast.extended>.04&&fast.compressed<-.04&&fast.first&&fast.landed);
 assert.ok(slow.far<.5&&slow.high<.01);assert.ok(fast.high>.5&&fast.far>15&&fast.far<30);
});
test('The level road stays level, a car put elsewhere stands on it, and everybody else drives round',()=>{
 assert.ok(mound(island.x+island.kerb,island.z)<1e-9);assert.equal(mound(0,0),0);
 const c={x:0,z:0,dir:0,speed:20,air:{x:island.x,z:island.z,y:2,flying:true}};
 assert.equal(aloft(c),null);hop(c,.01);assert.equal(c.air,null);
 assert.equal(blocked(island.x,island.z),true);assert.equal(carBlocked(island.x,island.z,0,'bmw',false),true);
});
test('A high jump from the roundabout lands on the school, then falls from the eaves',()=>{
 restoreObjects();
 const dir=-65*Math.PI/180;
 const c={kind:'m4',dir,x:island.x-8*Math.sin(dir),z:island.z+8*Math.cos(dir),speed:200/3.6,slip:0,turn:0,steer:0,spin:0,km:0,blows:[]};
 let roof=false,left=false;
 for(let i=0;i<550;i++){
  drive(.01,idle,undefined,false,c);
  if(c.air?.roof){
   assert.ok(!c.air.flying&&c.air.y>8&&c.leap.metres>80);
   assert.ok(carBlocked(c.x,c.z,dir,c.kind,false),'the facade still blocks ground traffic');
   roof=true;
  }else if(roof&&c.air?.flying)left=true;
  if(left&&!c.air)break;
 }
 assert.ok(roof&&left&&!c.air);
});
test('A car high above another does not touch it',()=>{
 const a={kind:'bmw',x:0,z:0,dir:0},b={kind:'golf',x:0,z:3,dir:0};
 assert.ok(overlap(a,b));assert.equal(overlap({...a,air:{y:2}},b),null);
});
}
