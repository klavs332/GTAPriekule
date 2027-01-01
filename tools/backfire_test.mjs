// What a chip changes besides power, as the player chose: flames or the hard cut in a petrol car, the hard cut or none in a diesel.
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {build} from 'esbuild';
const out=await build({stdin:{resolveDir:'src',contents:`export * from './backfire.js';export * from './tuning.js';export * from './dyno.js';export {move} from './dynamics.js';export * from './bang.js';export {career} from './career.js';export {specs} from './specs.js';
 export {flames} from './flames.js';export {exhaust} from './smoke.js';export {Scene,PerspectiveCamera,Object3D} from 'three'`},bundle:true,write:false,format:'esm',loader:{'.bin':'binary','.jpg':'dataurl','.hdr':'binary'}});
const {bang,career,characters,characterOf,backfire,spits,tuned,stock,soot,dyno,move,specs,flames,exhaust,Scene,PerspectiveCamera,Object3D}=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].contents).toString('base64'));
const chip={...stock(),ecu:10},two={...stock(),stage2:40},petrol=['zigulis','twingo','s4','audi80','passat','tt','superb','e36','e36ti','e39','cls500','m4','m5e60','g63','golf'],diesel=['bora','b6','a4','golf3','golf3t','bmw','e91','e91d','e46t','xc60','t5','e90'];
const keys={forward:false,back:false,left:false,right:false,hand:false},fresh=()=>({speed:0,slip:0,steer:0,turn:0,dir:0});
let seed=7;const random=()=>(seed=seed*16807%2147483647)/2147483647;
/** Drives legs of [forward, seconds] and lists the pops as [seconds, strength]. */
function drive(id,t,legs,fps=60){
 const c=fresh(),spec=tuned(specs[id],t),pops=[],every=Math.round(100/fps)||1;let n=0;
 for(const [forward,seconds] of legs)for(let end=n+seconds*100;n<end;n++){move(c,.01,{...keys,forward},0,0,spec);if(n%every===0){const p=backfire(c.engine,spec,t,random);if(p)pops.push([n/100,p])}}
 return pops;
}
test('The EG6 also fires at the limiter with either chip, once per cut',()=>{
 for(const fps of [20,50,100]){
  assert.deepEqual(drive('civic',stock(),[[true,6]],fps),[]);
  for(const raksturs of ['hardcut','liesmas']){
   const pops=drive('civic',{...chip,raksturs},[[true,6]],fps);
   assert.ok(pops.length>=2&&pops.every(([at],i)=>!i||at-pops[i-1][0]>.049));
  }
 }
});
test('A chipped petrol car pops a few times after lifting off, and only then',t=>{
 for(const id of petrol)for(const tune of [chip,two]){
  const pops=drive(id,tune,[[true,6],[false,4]]);
  assert.ok(pops.length>=1&&pops.length<=4,id+' '+pops.length);
  assert.ok(pops.every(([at,p])=>at>=6&&at<8.2&&p>.1&&p<=1)&&pops[0][0]<6.35,id+' '+JSON.stringify(pops));
  t.diagnostic(id+' '+pops.map(([at,p])=>(at-6).toFixed(2)+' s '+p.toFixed(2)).join(', '));
 }
});
test('The higher the revs, the more often it pops and the longer it lasts',t=>{
 for(const id of petrol)for(const tune of [chip,two]){
  const spec=tuned(specs[id],tune),cut=spec.engine.limiter.cut;
  /** Two seconds of full throttle ending at this engine speed, then the revs fall. */
  const lift=rpm=>{const e={time:0,throttle:1,rpm},at=[];for(let n=0;n<600;n++){e.time=n/100;if(n>200){e.throttle=Math.max(0,1-(n-200)/10);e.rpm=Math.max(900,rpm-1100*(n-200)/100)}if(backfire(e,spec,tune,random))at.push(n/100)}return at};
  const list=[1,.87,.735,.6,.48].map(k=>lift(cut*k));assert.deepEqual(list.map(l=>l.length),[4,3,2,1,0],id);
  const span=k=>{let s=0;for(let i=0;i<40;i++){const l=lift(cut*k);s+=l.at(-1)-l[0]}return s/40};const [long,short]=[span(1),span(.735)];assert.ok(long>short*2);
  if(id==='s4'&&tune===chip)t.diagnostic('s4 '+[6800,6000,5000,4000].map(r=>r+' rpm: '+lift(r).length).join(', ')+'; '+long.toFixed(2)+' and '+short.toFixed(2)+' s');
 }
});
test('The shots come slower and slower as the revs fall',t=>{
 for(const id of petrol){
  const spec=tuned(specs[id],chip),cut=spec.engine.limiter.cut,mean=[0,0,0];let n=0;
  for(let k=0;k<30;k++){const e={time:0,throttle:1,rpm:cut},at=[];for(let i=0;i<400;i++){e.time=i/100;if(i>200){e.throttle=0;e.rpm=Math.max(900,cut-1500*(i-200)/100)}if(backfire(e,spec,chip,random))at.push(i/100)}
   const gaps=at.slice(1).map((x,i)=>x-at[i]);assert.ok(gaps.length===3&&gaps.every((g,i)=>!i||g>gaps[i-1]),id+' '+gaps);gaps.forEach((g,i)=>mean[i]+=g);n++}
  if(id==='s4')t.diagnostic('s4 '+mean.map(g=>(g/n).toFixed(2)).join(', ')+' s between them');
 }
});
test('None without a chip, in a diesel, after a short stab or in gentle driving',()=>{
 for(const id of petrol)assert.equal(drive(id,{...stock(),turbo:true,lielsprauslas:true,izputejs:true},[[true,6],[false,4]]).length,0,id);
 for(const id of diesel){assert.ok(!spits(specs[id],two));assert.equal(drive(id,two,[[true,6],[false,4]]).length,0,id)}
 assert.equal(drive('s4',two,Array.from({length:30},(_,i)=>[i%2===0,.25])).length,0,'stabs');
 assert.equal(drive('s4',two,[[.4,8],[false,3]]).length,0,'gentle');
 assert.equal(backfire(null,null,null),0);assert.ok(!spits(undefined,chip)&&!spits(specs.s4,null));
});
test('The frame rate does not matter',()=>{for(const fps of [20,50,100])assert.ok(drive('tt',chip,[[true,6],[false,4]],fps).length>=1,fps+' fps')});
/** Flat out for `seconds`: when 50, 100 and 150 km/h came, the fuel cuts, and how often the revs dropped. */
function sprint(spec,seconds=30){
 const c=fresh(),at={},edges=[];for(let n=0;n<seconds*100;n++){move(c,.01,{...keys,forward:true},0,0,spec);edges.push(...c.engine.events.splice(0));for(const v of [50,100,150])if(!at[v]&&c.speed*3.6>=v)at[v]=n/100}
 return {at,top:c.speed*3.6,cuts:edges.filter(e=>e[1]).length};
}
test('A diesel cuts hard only with a chip, and is as quick without the hard cut',t=>{
 for(const id of diesel){
  const plain=tuned(specs[id],stock()),a=sprint(specs[id]),b=sprint(plain),c=sprint(tuned(specs[id],chip));
  t.diagnostic(id+' 0-100 '+a.at[100]+' and '+b.at[100]+' s, top '+a.top.toFixed(1)+' and '+b.top.toFixed(1)+', cuts '+a.cuts+' '+b.cuts+' '+c.cuts);
  assert.ok(plain.engine.limiter.soft&&!tuned(specs[id],chip).engine.limiter.soft&&!tuned(specs[id],two).engine.limiter.soft&&!specs[id].engine.limiter.soft);
  assert.ok(b.cuts===0&&c.cuts>0,id);for(const v of [50,100,150])if(a.at[v])assert.ok(Math.abs(b.at[v]/a.at[v]-1)<.015,id+' '+v);
  assert.ok(Math.abs(b.top/a.top-1)<.01);
 }
});
test('A petrol car has either the flames or the hard cut, and is as quick with both',t=>{
 for(const id of petrol)for(const tune of [chip,two]){
  const hard={...tune,raksturs:'hardcut'},a=sprint(tuned(specs[id],tune)),b=sprint(tuned(specs[id],hard)),own=sprint({...tuned(specs[id],tune),engine:{...tuned(specs[id],tune).engine,limiter:specs[id].engine.limiter}});
  if(tune===chip)t.diagnostic(id+' 0-100 flames '+a.at[100]+', hard cut '+b.at[100]+', before '+own.at[100]+' s; 0-150 '+a.at[150]+', '+b.at[150]+', '+own.at[150]+'; cuts '+a.cuts+', '+b.cuts+', '+own.cuts);
  assert.ok(a.cuts===0&&b.cuts>0&&!spits(specs[id],hard),id);assert.equal(drive(id,hard,[[true,6],[false,4]]).length,0,id);
  for(const v of [50,100,...a.at[150]&&b.at[150]?[150]:[]])assert.ok(Math.abs(a.at[v]/b.at[v]-1)<(id==='golf'?.035:.03),id+' '+v+' '+a.at[v]+' '+b.at[v]);
 }
 for(const id of petrol)assert.equal(sprint(tuned(specs[id],stock())).cuts,0,id+' has no hard cut from the factory');
});
test('Gatis asks once for each car, and the answer outlives saving and every new program',()=>{
 let text=null;const load=()=>career({saved:text,save:s=>text=s,random:()=>.9});let c=load();
 for(const id of ['s4','bora']){
  const [first,second]=characters(specs[id]);assert.ok(!c.undecided(id)&&!c.decide(id,second)&&characterOf(specs[id],c.car(id))===null,'nothing to ask without a program');
  c.state.money=1e5;c.state.busy=0;assert.equal(c.remap(id).result,'ok');assert.ok(c.undecided(id)&&characterOf(specs[id],c.car(id))===first);
  assert.ok(!c.decide(id,'cits')&&c.undecided(id));const money=c.state.money;assert.ok(c.decide(id,second)&&!c.undecided(id)&&c.state.money===money,'free of charge');
  c=load();assert.ok(!c.undecided(id)&&characterOf(specs[id],c.car(id))===second,'kept');
  c.state.busy=0;assert.equal(c.remap(id).result,'ok');assert.ok(!c.undecided(id)&&characterOf(specs[id],c.car(id))===second,'not asked again');
  assert.equal(!!c.spec(id).engine.limiter.soft,second!=='hardcut');assert.ok(c.decide(id,first)&&c.spec(id).engine.limiter.soft===(first==='hardcut'?undefined:true),'a change of mind');c.decide(id,second);
 }
 text=JSON.stringify({...JSON.parse(text),cars:{s4:{ecu:9,raksturs:'gluds'},bora:{ecu:9,raksturs:'liesmas'}}});c=load();assert.ok(c.undecided('s4')&&c.undecided('bora'),'only what suits the engine');
});
test('The shot is a crack with a body: no boom, no hum, and longer than a click of popcorn',t=>{
 const rate=24000,low=(d,hz)=>{let y=0;const k=1-Math.exp(-2*Math.PI*hz/rate);return d.map(x=>y+=(x-y)*k)},power=(d,a=0,b=d.length)=>{let s=0;for(let i=a;i<b;i++)s+=d[i]*d[i];return s};
 for(let i=0;i<6;i++){
  const d=bang(rate,random),all=power(d),deep=power(low(low(d,130),130))/all,sharp=1-power(low(d,3000))/all,late=power(d,rate*.04)/all,end=power(d,rate*.2)/all;if(!i)t.diagnostic('below 130 Hz '+(deep*100).toFixed(0)+' %, after 40 ms '+(late*100).toFixed(0)+' %');
  assert.ok(d.every(Number.isFinite)&&Math.max(...d.map(Math.abs))<=1+1e-6);assert.ok(deep<.16&&sharp<.5&&late>.15&&end<.05,[deep,sharp,late,end].join());assert.ok(Math.abs(d.at(-1))<.02);
 }
});
test('Held at the lights, the soft limiter keeps the revs still',()=>{
 const hold=spec=>{const c=fresh(),rpm=[];for(let n=0;n<400;n++){move(c,.01,{...keys,hand:true,rev:1},0,0,spec);if(n>250)rpm.push(c.engine.rpm)}return [Math.min(...rpm),Math.max(...rpm)]};
 const cut=specs.bora.engine.limiter.cut,[a,b]=hold(tuned(specs.bora,stock())),[x,y]=hold(tuned(specs.bora,chip));
 assert.ok(b-a<15&&Math.abs(b-cut)<15,a+' '+b);assert.ok(y-x>60,x+' '+y);
});
test('The rolling road: beats and flames only after the chip',()=>{
 const run=(id,t)=>{const spec=tuned(specs[id],t),r=dyno(spec),edges=[];let pops=0,black=0;while(r.step(.01)){edges.push(...r.engine.events.splice(0));if(backfire(r.engine,spec,t,random))pops++;if(r.phase==='cut')black=Math.max(black,soot(r.engine,spec,t))}return {edges:edges.length,pops,black}};
 assert.equal(run('bora',stock()).edges,0);const g=run('bora',chip);assert.ok(g.edges>8&&!g.pops&&g.black>.3);assert.ok(run('bora',stock()).black<.2);
 assert.equal(run('s4',stock()).pops,0);assert.ok(run('s4',chip).pops>=2);
});
test('The flame burns at the tailpipe itself, moves and leans with the car and goes out',()=>{
 const scene=new Scene(),draw=flames(scene),[fire,dots]=scene.children,camera=new PerspectiveCamera(),c={id:'me',kind:'s4',x:camera.position.x+5,z:camera.position.z,dir:0,speed:0,bang:1},count=()=>fire.visible?fire.count:0;
 const at=()=>Array.from(fire.instanceMatrix.array.slice(12,15));
 draw(1/60,[{...c,bang:0}],camera,750);assert.equal(count(),0);
 draw(1/60,[c],camera,750);assert.ok(count()>0&&dots.visible);const [x,y,z]=at();assert.ok(Math.abs(z-c.z-2.212)<.01&&x<c.x-.37&&x>c.x-.46&&Number.isFinite(y));
 draw(1/60,[{...c,bang:0,z:c.z-3}],camera,750);assert.ok(Math.abs(at()[2]-z+3)<.01,'stays on the pipe');
 // The model of the car knows better where its pipe is: lowered, leaning, on a slope.
 const chassis=new Object3D();chassis.position.set(c.x,7,c.z);chassis.rotation.set(.1,-1,.05);chassis.updateMatrixWorld();
 draw(1/60,[{...c,bang:0}],camera,750,0,()=>chassis);const [u,v,w]=at(),local=chassis.worldToLocal(chassis.position.clone().set(u,v,w));
 assert.ok(Math.abs(local.y-.279)<.01&&Math.abs(local.z-2.212)<.01,'on the pipe of the model');
 for(let i=0;i<60;i++)draw(1/60,[{...c,bang:0}],camera,750);assert.equal(count(),0);assert.ok(!dots.visible,'sparks are gone, too');
 draw(1/60,[{...c,kind:'bora'}],camera,750);draw(1/60,[{...c,x:900}],camera,750);assert.equal(count(),0,'no diesels, nothing far away');
});

test('Each exhaust pulse starts at all fitted tips, even on a lowered car',()=>{
 for(const xs of [[-.43,-.35],[-.45,.45],[-.49,-.40,.40,.49]]){
  const scene=new Scene(),draw=exhaust(scene),camera=new PerspectiveCamera(),body=new Object3D();
  body.position.set(1,-.06,2);
  const car={id:'me',kind:'bmw',x:1,z:2,speed:0,dir:0,soot:1};
  const tips=xs.map(x=>[x,.22,2.3,.032,.032]);
  for(let i=0;i<10&&!scene.children[0].visible;i++)draw(.01,[car],camera,720,()=>tips,()=>body);
  const g=scene.children[0].geometry,p=g.attributes.position;
  assert.ok(g.drawRange.count>=xs.length);
  assert.equal(g.drawRange.count%xs.length,0);
  for(let i=g.drawRange.count-xs.length;i<g.drawRange.count;i++){
   assert.ok(Math.abs(p.getX(i)-1-xs[i%xs.length])<.01);
   assert.ok(Math.abs(p.getY(i)-.16)<.012);
  }
 }
});
