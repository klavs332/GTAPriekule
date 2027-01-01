// The gamepad without a browser: dead zones, buttons, plugging in and out, driving and a whole race.
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
const out=await build({stdin:{resolveDir:fileURLToPath(new URL('../src/',import.meta.url)),contents:`
 export * from './gamepad.js';export {nearest} from './pad-menu.js';export * from './town.js';export * from './rivals.js';
 export {restoreObjects,takeHits,advanceImpacts} from './impacts.js';`},bundle:true,write:false,format:'esm',platform:'node',loader:{'.bin':'binary','.hdr':'binary','.jpg':'dataurl'}});
const T=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].contents).toString('base64'));
const {gamepad,steering,trigger,labels,nearest,buttons}=T;
const none={forward:false,back:false,left:false,right:false,hand:false};
/** A pretend pad: press('a'), let('a'), set axes and triggers. */
function fake(o={}){
 const p={id:'Xbox 360 Controller (STANDARD GAMEPAD)',index:0,connected:true,mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0})),...o};
 p.set=(n,v)=>{p.buttons[buttons[n]]={pressed:v>.1,value:v}};return p;
}
const near=(a,b,e=1e-9)=>assert.ok(Math.abs(a-b)<=e,a+' is not '+b);

test('The dead zone hides a worn stick and the full range stays reachable',()=>{
 for(const x of [0,.05,-.12,NaN])assert.equal(steering(x),0);
 near(steering(1),1);near(steering(-1),-1);near(steering(.97),1);
 let last=0;for(let x=.14;x<=1;x+=.02){const v=steering(x);assert.ok(v>=last&&v<=1);near(steering(-x),-v);last=v}
 assert.ok(steering(.5)<.4&&steering(.5)>.1,'gentle around the middle');
 assert.equal(trigger({value:.03}),0);near(trigger({value:1}),1);near(trigger({pressed:true,value:0}),1);assert.equal(trigger(undefined),0);
});
test('Stick and triggers become a part of the wheel and the pedals, keys keep the last word',()=>{
 const p=fake(),pad=gamepad(()=>[null,p]);pad.poll();
 assert.deepEqual(pad.drive(none),{forward:0,back:0,left:0,right:0,hand:false});
 p.axes[0]=-.6;p.set('rt',.5);pad.poll();let d=pad.drive(none,10);
 assert.ok(d.left>.2&&d.left<.6&&d.right===0&&d.forward>.4&&d.forward<.8&&d.back===0);
 p.set('lt',.3);pad.poll();d=pad.drive(none,10);assert.ok(d.forward===0&&d.back>.2&&d.back<.3,'the brake beats the throttle');
 assert.ok(pad.drive(none,0).back>.45,'standing still it is the pedal for reversing');
 const keys={...none,forward:true};assert.equal(pad.drive(keys,10),keys);
 p.set('lt',0);p.set('rt',0);p.set('a',1);pad.poll();assert.equal(pad.drive(none).hand,true);
});
test('Xbox One Bluetooth on Windows: raw axes must not apply either pedal at rest',()=>{
 const p=fake({id:'Xbox Bluetooth Gamepad (Vendor: 045e Product: 02e0)',mapping:'',axes:Array(10).fill(0)});
 p.buttons.length=11;
 const pad=gamepad(()=>[p]);
 assert.ok(pad.poll().found&&!pad.busy);
 p.axes=[.11,.05,-1,-.01,.03,-1,0,0,0,1227133568];pad.poll();
 assert.ok(!pad.active&&!pad.way&&!pad.look);
 assert.deepEqual(pad.drive(none),{forward:0,back:0,left:0,right:0,hand:false});
 p.axes[0]=-1;p.axes[3]=1;p.axes[5]=0;pad.poll();
 assert.equal(pad.drive(none).left,1);near(pad.drive(none).forward,.32+.68*trigger(.5));assert.equal(pad.lookX,1);
 p.axes[2]=1;p.axes[5]=-1;p.axes[9]=-1;pad.poll();
 assert.equal(pad.way,'up');assert.equal(pad.drive(none,15).back,1);assert.equal(pad.drive(none,15).forward,0);
 p.axes[9]=1/7;p.buttons[7]={pressed:true,value:1};
 assert.ok(pad.poll().pressed.has('menu'));assert.equal(pad.way,'down');
 p.connected=false;assert.ok(pad.poll().lost);assert.equal(pad.drive(none),none);
});
test('An unplugged or sleeping pad lets go of the throttle and the wheel',()=>{
 const p=fake();let list=[p];const pad=gamepad(()=>list);
 assert.ok(pad.poll().found);p.set('rt',1);p.axes[0]=1;pad.poll();assert.ok(pad.active&&pad.drive(none,20).forward===1);
 list=[null];assert.ok(pad.poll().lost);assert.deepEqual(pad.drive(none,20),none);assert.ok(!pad.active&&!pad.busy&&pad.way==='');
 assert.ok(!pad.poll().lost,'told once');
 list=[p];p.set('rt',0);p.axes[0]=0;p.set('b',1);const back=pad.poll();assert.ok(back.found&&!back.pressed.size,'the button that wakes it does nothing else');
 p.set('b',0);pad.poll();p.set('b',1);assert.ok(pad.poll().pressed.has('b'));
 p.set('rt',1);pad.poll();p.connected=false;assert.ok(pad.poll().lost);assert.equal(pad.drive(none),none);
 p.connected=true;pad.poll();pad.sleep();assert.equal(pad.drive(none),none,'the window is behind another');assert.ok(!pad.poll().found,'and nothing new is announced after it');
 // Somebody who plays with the keys is not disturbed.
 pad.rest();p.set('rt',0);p.set('b',0);pad.poll();pad.rest();list=[];assert.ok(!pad.poll().lost);
 assert.doesNotThrow(()=>gamepad(()=>{throw Error('SecurityError')}).poll());
});
test('A button counts once, and one held while a panel closes is not the handbrake',()=>{
 const p=fake(),pad=gamepad(()=>[p]);pad.poll();p.set('a',1);
 assert.deepEqual([...pad.poll().pressed],['a']);assert.equal(pad.poll().pressed.size,0);
 pad.release();pad.poll();assert.equal(pad.drive(none).hand,false);
 p.set('a',0);pad.poll();p.set('a',1);pad.poll();assert.equal(pad.drive(none).hand,true);
});
test('The pad that is touched is used, one with unknown buttons is only reported',()=>{
 const odd=fake({mapping:'',index:0,axes:[1,1,1,1]}),p=fake({index:1}),q=fake({index:2,id:'DualSense Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)'});
 const pad=gamepad(()=>[odd]);assert.ok(pad.poll().strange);assert.ok(!pad.poll().strange&&pad.drive(none)===none);
 const two=gamepad(()=>[odd,p,q]);assert.ok(!two.poll().strange);q.set('rt',1);two.poll();assert.equal(two.id,q.id);assert.equal(two.drive(none).forward,1);
 assert.equal(labels(q.id).a,'✕');assert.equal(labels(q.id).view,'Create');assert.equal(labels(p.id).a,'A');
});
test('Rumble is silent where the browser or the pad has none',()=>{
 const p=fake(),pad=gamepad(()=>[p]);p.set('rt',1);pad.poll();pad.rumble(1);
 p.vibrationActuator={playEffect(){throw Error('no')}};pad.rumble(1);p.vibrationActuator={playEffect:()=>Promise.reject(Error('no'))};pad.rumble(1);
 let got;p.vibrationActuator={playEffect:(...a)=>{got=a}};pad.rumble(5);assert.equal(got[0],'dual-rumble');assert.equal(got[1].strongMagnitude,1);
 got=null;pad.rest();pad.rumble(1);assert.equal(got,null,'not while the keys are used');
});
test('In a panel the mark goes to what lies in that direction',()=>{
 const b=(left,top,w=100,h=40)=>({left,top,right:left+w,bottom:top+h}),grid=[b(0,0),b(120,0),b(0,60),b(120,60),b(0,120,220)];
 const go=(i,way)=>{const others=grid.filter((_,k)=>k!==i),n=nearest(grid[i],others,way);return n<0?-1:grid.indexOf(others[n])};
 assert.deepEqual(['right','down','left','up'].map(w=>go(0,w)),[1,2,-1,-1]);
 assert.deepEqual([go(3,'down'),go(3,'left'),go(3,'up'),go(4,'up')],[4,2,1,2]);
});
const fresh=(kind,o={})=>({...T.car,speed:0,slip:0,turn:0,steer:0,spin:0,kind,spec:undefined,phys:null,engine:null,body:null,...o});
test('Every car answers to a part of the pedal, in summer and on snow',()=>{
 const start=T.places[6]; // the straight of the raceway
 for(const kind of ['bmw','golf','xc60','cls500','t5'])for(const snow of [false,true]){
  const run=(input,seconds,from=0)=>{T.restoreObjects();T.spawn(start);const c=fresh(kind);c.x=T.car.x;c.z=T.car.z;c.dir=T.car.dir;c.speed=from;for(let t=0;t<seconds;t+=.01)T.drive(.01,{...none,left:0,right:0,...input},0,snow,c);return c.speed};
  const pad=v=>{const p=fake();p.set('rt',v);const g=gamepad(()=>[p]);g.poll();return g.drive(none,0).forward};
  const [light,half,full]=[.12,.5,1].map(v=>run({forward:pad(v)},4)),key=run({forward:true},4),name=kind+(snow?' on snow ':' ');
  assert.ok(light>.3,name+'moves at a light touch: '+light);assert.ok(half>light&&full>half*.98,name+[light,half,full]);
  near(full,key,1e-6);
  const slow=[0,.3,1].map(back=>run({back},.8,14)),braked=run({back:true},.8,14);
  assert.ok(slow[0]>slow[1]&&slow[1]>slow[2],name+'brakes '+slow);near(slow[2],braked,1e-6);
 }
});
test('A race can be driven from the grid to the finish with the stick and the triggers',()=>{
 T.restoreObjects();
 const r=T.race({id:'eduards',snow:false,against:'bmw',seed:7}),car=fresh('bmw',{...r.grid,spec:T.specs.bmw});
 const driver=T.pilot(car,r.route,{pace:.8,slip:.03},{snow:false,random:()=>.5,at:r.route.first});
 const p=fake(),pad=gamepad(()=>[p]);
 for(let n=0;r.state!=='done'&&n<40000;n++){
  if(r.state!=='countdown'){
   // The driver's wish as positions of the stick and the triggers. The pad turns them back into pedals.
   const w=driver.step(.01,1,r.cars.map(c=>c.car),r.time>.25),s=w.right-w.left;
   p.axes[0]=s?Math.sign(s)*(.13+.83*Math.abs(s)**(1/1.5)):0;p.set('rt',w.forward?.9:0);p.set('lt',w.back?.8:0);p.set('a',w.hand?1:0);
   pad.poll();T.drive(.01,pad.drive(none,car.speed),undefined,false,car);
  }
  r.step(.01,car);T.advanceImpacts(.01);T.takeHits();
 }
 assert.ok(r.result?.time>0,'finished: '+JSON.stringify(r.result));
});
test('On the start page A can reveal the pad and choose Play in one press',()=>{
 const p=fake();let list=[];const pad=gamepad(()=>list);
 pad.poll();list=[p];p.set('a',1);
 assert(pad.poll(true).pressed.has('a'));
 assert(!pad.poll().pressed.size);
 const driving=gamepad(()=>list);assert(!driving.poll().pressed.size);
 assert(!driving.drive(none).hand,'held since the start page');
});
