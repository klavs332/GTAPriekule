// Steering wheel, pedals, shifter and the manual gearbox, with pretend USB devices.
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
const out=await build({stdin:{resolveDir:fileURLToPath(new URL('../src/',import.meta.url)),contents:`
 export * from './wheel.js';export * from './gearbox.js';export * from './dynamics.js';export {specs} from './specs.js'`},bundle:true,write:false,format:'esm',platform:'node',loader:{'.bin':'binary'}});
const {wheel,gearbox,move,fits,specs}=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].contents).toString('base64'));
const device=(id,axes,buttons=32)=>({id,index:0,connected:true,mapping:'',axes:[...axes],buttons:Array.from({length:buttons},()=>({pressed:false,value:0}))});
const push=(p,i,v=1)=>{p.buttons[i]={pressed:!!v,value:v}},near=(a,b,e=.05)=>assert.ok(Math.abs(a-b)<=e,a+' is not '+b);
/** A base with pedals on it as a wheel reports them, all 0 until it is touched, and a separate shifter. */
function rig(o={}){
 const base=device('MOZA R3 Base (Vendor: 346e Product: 0005)',[0,0,0,0,0,0,0,0]),lever=device('MOZA HGP Shifter (Vendor: 346e Product: 001f)',[]);
 let now=0,text=null;const list=[base,lever],w=wheel({list:()=>list,save:t=>text=t,...o});
 const wait=(ms=1000)=>{let r;for(let t=0;t<ms;t+=16){now+=16;r=w.poll(now);if(r.pressed.size||r.lost)return r}return r};
 return {base,lever,list,w,wait,get text(){return text}};
}
const rest=[0,0,-1,0,0,-1,-1,0];
function taught(){
 const r=rig(),{base,lever,w,wait}=r,learn=(id,...steps)=>{let got=false;w.teach(id,()=>got=true);wait(100);for(const s of steps){s();wait()}assert.ok(got,id+' was learnt')};
 const axis=(i,v)=>()=>{base.axes[i]=v};
 // The very first movement wakes the base: every pedal jumps from 0 to where it rests.
 learn('steer',()=>{base.axes=rest.slice();base.axes[0]=.05},axis(0,1),axis(0,.02));
 learn('gas',axis(2,1),axis(2,-1));learn('brake',axis(5,.9),axis(5,-1));learn('clutch',axis(6,1),axis(6,-1));
 learn('up',()=>push(base,12));push(base,12,0);learn('down',()=>push(base,13));push(base,13,0);
 for(let n=1;n<=6;n++){learn('g'+n,()=>push(lever,n));push(lever,n,0)}
 learn('r',()=>push(lever,0));push(lever,0,0);
 return r;
}
test('Every part is learnt by moving it, also from a base that is silent at first',()=>{
 const {w,base,text}=taught(),map=JSON.parse(text);
 assert.deepEqual([map.steer.a,map.gas.a,map.brake.a,map.clutch.a,map.up.b,map.down.b],[0,2,5,6,12,13]);
 assert.equal(map.steer.rest,0);near(map.gas.rest,-1);near(map.brake.full,.9);
 base.axes[0]=-.5;base.axes[2]=0;w.poll(1e6);w.poll(1e6);near(w.value('steer'),-.5);near(w.value('gas'),.5);assert.equal(w.value('brake'),0);
 assert.deepEqual(w.names,['MOZA R3 Base','MOZA HGP Shifter']);
});
test('The settings survive a restart and broken ones are dropped',()=>{
 const {text}=taught(),again=rig({saved:text});again.base.axes=rest.slice();again.wait(50);again.base.axes[2]=1;again.wait(50);
 assert.ok(again.w.on&&again.w.known&&again.w.shifts);near(again.w.drive(10,true).forward,1,1e-6);
 for(const saved of ['','{','null','[]','{"gas":{"d":"x","a":1,"rest":1,"full":1},"up":{"b":3},"steer":7}'])assert.ok(!rig({saved}).w.known,saved);
});
test('A resting or silent wheel does not drive, a moved one does, keys and unplugging stop it',()=>{
 const {text}=taught(),r=rig({saved:text}),{w,base,wait,list}=r;
 wait(100);assert.equal(w.drive(0,false),null);assert.equal(w.value('gas'),0,'no half throttle before the pedal is touched');
 base.axes=rest.slice();wait(50);w.rest();assert.equal(w.drive(0,false),null);
 base.axes[2]=1;base.axes[0]=.5;wait(50);const d=w.drive(20,false);near(d.wheel,.5);near(d.forward,1);assert.equal(d.back,0);
 w.rest();wait(50);assert.equal(w.drive(20,false),null,'held still it does not come back by itself');
 base.axes[2]=.5;wait(50);assert.ok(w.on);list.length=0;assert.ok(wait(50).lost);assert.equal(w.drive(20,false),null);
 w.sleep();assert.ok(!wait(50).lost);
});
test('Paddles go one gear at a time, the H lever stands in a gear or between them',()=>{
 const {w,lever,base,wait}=taught();w.rest();const box=gearbox({manual:true}),spec=specs.golf,car={speed:8,phys:{}};
 assert.equal(box.want(car,spec).gear,1);
 push(base,12);assert.ok(wait(50).pressed.has('up'));assert.equal(wait(100).pressed.size,0,'once for one pull');
 assert.equal(box.want(car,spec,1,w.lever).gear,2);assert.equal(box.want(car,spec,0,w.lever).gear,2);
 push(lever,4);wait(50);assert.equal(w.lever,4);assert.equal(box.want(car,spec,0,w.lever).gear,4);
 assert.ok(!w.on,'a shifter alone leaves the steering to the keys');
 push(lever,4,0);wait(50);assert.equal(box.want(car,spec,0,w.lever).gear,0);push(lever,0);wait(50);assert.equal(box.want(car,spec,0,w.lever).gear,-1);
 const fast={speed:40,phys:car.phys},seq=gearbox({manual:true});seq.want(fast,spec);for(let i=0;i<4;i++)seq.want(fast,spec,1);
 const down=seq.want(fast,spec,-1),again=seq.want(fast,spec,-1),third=seq.want(fast,spec,-1);assert.ok([down,again,third].some(x=>x.refused),'no gear that would break the engine');
 assert.equal(gearbox().want(car,spec,1).gear,null);assert.equal(gearbox({manual:true}).want(car,null,1).gear,null,'the red car has no such gearbox');
});
const none={forward:0,back:0,left:0,right:0,hand:false};
const fresh=()=>({speed:0,slip:0,steer:0,turn:0,spin:0,dir:0});
const go=(c,k,input,seconds)=>{for(let t=0;t<seconds;t+=.01)c.dir+=move(c,.01,{...none,...(typeof input==='function'?input(c):input)},0,0,specs[k]);return c};
test('With the manual gearbox every car stays in its gear, revs in neutral, reverses and coasts',()=>{
 for(const k in specs){
  const cut=specs[k].engine.limiter.cut,c=go(fresh(),k,{forward:1,gear:1},9),top=c.speed;
  assert.equal(c.engine.gear,0,k);assert.ok(c.engine.rpm>cut*.93&&c.engine.rpm<cut+351,k+' reaches the limiter in first '+c.engine.rpm);
  go(c,k,{forward:1,gear:2},4);assert.equal(c.engine.gear,1);assert.ok(c.speed>top*1.2,k+' second is faster');
  const n=go(fresh(),k,{forward:1,gear:0},2);assert.equal(n.speed,0,k);assert.ok(n.engine.free&&n.engine.rpm>cut*.9,k+' revs freely '+n.engine.rpm);
  const r=go(fresh(),k,{forward:.7,gear:-1},3);assert.ok(r.speed<-1&&r.speed>-9,k+' reverses '+r.speed);
  assert.equal(go(fresh(),k,{back:1,gear:1},3).speed,0,k+' the brake never reverses');
  const pressed=go(fresh(),k,{forward:1,gear:1,clutch:1},2);assert.ok(Math.abs(pressed.speed)<.1,k+' stands with the clutch down');
  go(pressed,k,{forward:1,gear:1,clutch:0},2);assert.ok(pressed.speed>3,k+' and goes when it is let out');
 }
});
test('A wrong gear at speed neither breaks nor brakes: the clutch waits',()=>{
 for(const k in specs){
  const c=go(fresh(),k,{forward:1},14),v=c.speed;assert.ok(!fits(specs[k],v,1)&&!fits(specs[k],v,-1)&&fits(specs[k],v,0));
  for(const gear of [1,-1]){go(c,k,{gear},1);assert.ok(c.speed>v*.8&&c.engine.rpm<specs[k].engine.limiter.cut&&c.engine.free,k+' '+gear)}
  go(c,k,{back:1,gear:1},9);assert.equal(c.speed,0);go(c,k,{forward:1,gear:1},2);assert.ok(c.speed>2&&!c.engine.free,k+' pulls away again');
 }
});
test('Shifting by hand is about as quick as the automatic gearbox',()=>{
 const to=(k,input)=>{const c=fresh();let t=0;for(;c.speed<27.78&&t<40;t+=.01)go(c,k,input,.005);return t};
 for(const k in specs){
  const E=specs[k].engine;let gear=1;
  const own=to(k,c=>{if(c.engine&&!c.engine.shift&&c.engine.gear===gear-1&&c.engine.rpm>=E.limiter.cut-60)gear=Math.min(gear+1,specs[k].gearbox.ratios.length);return {forward:1,gear}}),auto=to(k,{forward:1});
  assert.ok(own<auto*1.25&&own>auto*.85,k+': '+own.toFixed(1)+' s by hand, '+auto.toFixed(1)+' s automatic');
 }
});
test('The wheel sets the angle of the front wheels directly',()=>{
 const slow=go(fresh(),'golf',{forward:.5,wheel:.5,right:.5},1.5);near(slow.steer,.305,.01);assert.ok(slow.turn>.05);
 const c=go(fresh(),'golf',{forward:1},8);go(c,'golf',{wheel:.05,right:.05},1);near(c.steer,.0305,.003);assert.ok(c.turn>0);
 assert.ok(Object.values(go(c,'golf',{wheel:1,right:1},3)).every(v=>typeof v!=='number'||Number.isFinite(v)));
});
test('Rolling back from a bump, first gear still takes the car forward',()=>{
 for(const k in specs){const c=fresh();c.speed=-3;go(c,k,{forward:1,gear:1},3);assert.ok(c.speed>1&&!c.engine.free,k+' '+c.speed)}
});
