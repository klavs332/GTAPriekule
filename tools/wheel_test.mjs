// Steering wheel, pedals, shifter and the manual gearbox, with pretend USB devices.
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {gamepad} from '../src/gamepad.js';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
const out=await build({stdin:{resolveDir:fileURLToPath(new URL('../src/',import.meta.url)),contents:`
 export * from './wheel.js';export * from './ffb.js';export * from './feel.js';export * from './gearbox.js';export * from './dynamics.js';export {specs} from './specs.js';export {tuned} from './tuning.js'`},bundle:true,write:false,format:'esm',platform:'node',loader:{'.bin':'binary'}});
const {ffb,feel,MOST,wheel,gearbox,move,fits,specs,tuned}=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].contents).toString('base64'));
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
test('A USB handbrake starting at zero works with a gamepad and keys without stealing steering',()=>{
 const {w,list,wait}=rig(),hand=device('USB handbrake',[0]),pad=device('Xbox',[.7,0,0,0]);
 pad.mapping='standard';pad.index=2;hand.index=3;list.push(pad,hand);
 const controller=gamepad(()=>list);controller.poll();push(pad,7);controller.poll();
 wait(50);w.teach('hand');wait(50);hand.axes[0]=1;wait();assert.equal(w.task?.phase,1);
 hand.axes[0]=0;wait();assert.ok(w.bound('hand')&&!w.on);
 const input=controller.drive(none,20),keys={...none,forward:true,left:true};
 assert.ok(input.right>0&&input.forward>0);
 for(const other of [input,keys]){
  hand.axes[0]=.8;wait(50);assert.deepEqual(w.drive(20,false,other),{...other,hand:true});assert.ok(!w.on);
  hand.axes[0]=0;wait(50);assert.deepEqual(w.drive(20,false,other),other);
 }
 hand.axes[0]=1;wait(50);list.pop();wait(50);assert.deepEqual(w.drive(20,false,input),input);
});
test('A separate lever at half travel and a button on the wheel can both stop the rear wheels',()=>{
 const hand=device('USB lever',[0]),r=rig({saved:JSON.stringify({hand:{d:hand.id,a:0,rest:1,full:-1}})});
 r.list.push(hand);r.wait(50);assert.equal(r.w.drive(20,false,none).hand,false,'silent at startup');
 hand.axes[0]=1;r.wait(50);hand.axes[0]=0;r.wait(50);assert.equal(r.w.drive(20,false,none).hand,true);
 const {base,w,wait}=taught();w.teach('hand');push(base,9);wait(50);assert.ok(w.bound('hand'));
 base.axes[0]=.5;wait(50);assert.ok(w.drive(20,false).hand);near(w.drive(20,false).wheel,.5);
 push(base,9,0);wait(50);assert.ok(!w.drive(20,false).hand);
 assert.ok(w.drive(20,false,{...none,hand:true}).hand,'space beside the wheel');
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
 assert.equal(gearbox().want(car,spec,1).gear,null);
});
const none={forward:0,back:0,left:0,right:0,hand:false};
const fresh=()=>({speed:0,slip:0,steer:0,turn:0,spin:0,dir:0});
const go=(c,k,input,seconds)=>{for(let t=0;t<seconds;t+=.01)c.dir+=move(c,.01,{...none,...(typeof input==='function'?input(c):input)},0,0,specs[k]);return c};
test('MOZA clutch takes over on its own and lets the engine rev with automatic shifts',()=>{
 const {w,base}=taught();w.rest();w.poll(0);
 base.axes[6]=0;assert.ok(w.poll(16).took);near(w.drive(0,false).clutch,.5);
 base.axes[6]=base.axes[2]=1;w.poll(32);
 const c=go(fresh(),'golf',w.drive(0,false),2);
 assert.ok(Math.abs(c.speed)<.1&&c.engine.rpm>3000);
 base.axes[6]=-1;w.poll(48);go(c,'golf',w.drive(0,false),2);assert.ok(c.speed>3);
 base.axes[6]=1;w.poll(64);go(c,'golf',w.drive(c.speed,false),4);
 assert.equal(c.engine.gear,0);
});
test('Unplugging a separate clutch while driving pauses wheel input',()=>{
 const pedal=device('MOZA Pedals',[1]);
 const {w,list}=rig({saved:JSON.stringify({clutch:{d:pedal.id,a:0,rest:1,full:-1}})});
 list.push(pedal);w.poll(0);pedal.axes[0]=-1;w.poll(16);
 assert.equal(w.drive(0,true).clutch,1);
 list.pop();assert.ok(w.poll(32).lost);assert.ok(!w.on);
});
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
test('First goes in while the car still rolls backwards, and the gas then drives it forwards',()=>{
 for(const k in specs){
  const spec=specs[k],c=go(fresh(),k,{forward:1,gear:-1},8),box=gearbox({manual:true}),v=c.speed;assert.ok(v<-5,k+' reverses '+v);
  box.want(c,spec);box.want(c,spec,-1);assert.equal(box.want(c,spec,-1).gear,-1);
  assert.equal(box.want(c,spec,1).gear,0);const first=box.want(c,spec,1);assert.ok(first.gear===1&&!first.refused,k+' takes first at '+v);
  let most=0;go(c,k,()=>{most=Math.max(most,c.engine.rpm);return {forward:1,gear:1}},4);
  assert.ok(c.speed>1&&c.engine.gear===0&&!c.engine.free,k+' drives off '+c.speed);assert.ok(most<spec.engine.limiter.cut+351,k+' '+most);
  const spun=Object.assign(go(fresh(),k,{forward:1,gear:3},8),{speed:-25});go(spun,k,()=>{assert.ok(Number.isFinite(spun.speed)&&spun.engine.rpm<spec.engine.limiter.cut+351,k+' thrown round');return {gear:1}},3);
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
test('The BMWs have six gears, and both the lever and the automatic reach sixth',()=>{
 for(const k of ['bmw','e46t','e91']){
  assert.equal(specs[k].gearbox.ratios.length,6,k);
  const c=go(fresh(),k,{forward:1},22),fifth=go(c,k,{forward:.5,gear:5},2).engine.rpm,v=c.speed;
  go(c,k,{forward:.5,gear:6},1);assert.equal(c.engine.gear,5,k);assert.ok(!c.engine.free&&c.engine.rpm<fifth*.9&&c.speed>v*.95,k+' sixth calms the engine '+fifth+' '+c.engine.rpm);
  // Lightly on the pedal the automatic takes sixth and stays there.
  let changes=0,last=5;for(let t=0;t<15;t+=.1){go(c,k,{forward:.4},.1);if(c.engine.gear!==last){changes++;last=c.engine.gear}}
  assert.ok(last===5&&changes<=2,k+' automatic, gear '+(last+1)+', '+changes+' changes');
  assert.equal(go(fresh(),k,{forward:1},60).engine.gear,5,k+' flat out');
 }
});
test('Turning the wheel at rest turns only the front wheels, also after braking',()=>{
 for(const k of ['golf','bmw','s4']){
  const c=go(fresh(),k,{wheel:1},2);
  near(c.steer,.61,.001);assert.equal(c.speed,0,k);assert.equal(c.dir,0,k);
  go(c,k,{forward:1,gear:1,wheel:1},1.5);assert.ok(c.dir>0,k);
  go(c,k,{back:1,gear:1,wheel:.8},3);assert.equal(c.speed,0,k);
  const dir=c.dir;
  go(c,k,{wheel:-1},2);
  near(c.steer,-.61,.001);assert.equal(c.speed,0,k);assert.equal(c.dir,dir,k);
  go(c,k,{wheel:-1,back:1},1.5);assert.ok(c.speed<0&&c.dir>dir,k);
 }
});
test('The wheel sets the angle of the front wheels directly',()=>{
 const slow=go(fresh(),'golf',{forward:.5,wheel:.5,right:.5},1.5);near(slow.steer,.305,.01);assert.ok(slow.turn>.05);
 const c=go(fresh(),'golf',{forward:1},8);go(c,'golf',{wheel:.05,right:.05},1);near(c.steer,.0305,.003);assert.ok(c.turn>0);
 assert.ok(Object.values(go(c,'golf',{wheel:1,right:1},3)).every(v=>typeof v!=='number'||Number.isFinite(v)));
});
test('With a real wheel and rear-wheel drive a slide can be caught, but the tail still comes out and a doughnut still turns',()=>{
 const rear=Object.keys(specs).filter(k=>specs[k].drive==='rear');assert.ok(rear.length>7);let slides=0,revs=0,dry=0;
 for(const k of rear)for(const snow of [false,true])for(const kmh of [45,70,100])for(const x of [.15,.35,.8]){
  // Hands that see the tail a quarter of a second late and turn at most 600 degrees a second, the foot flat on the floor.
  const c=fresh(),seen=[];c.speed=kmh/3.6;let at=0,most=0,caught=false;
  for(let t=0;t<6;t+=.01){
   seen.push(c.slip);const s=seen[Math.max(0,seen.length-26)];caught||=Math.abs(s)>.14;
   at+=Math.max(-.013,Math.min(.013,Math.max(-1,Math.min(1,caught?s/.61:x))-at));
   c.dir+=move(c,.01,{...none,forward:1,wheel:at},0,0,specs[k],snow);most=Math.max(most,Math.abs(c.slip));
   if(!snow&&Math.abs(c.slip)>.17){dry++;revs+=c.engine.rpm/specs[k].engine.limiter.cut}
   assert.ok(most<1.3&&c.speed>0,k+' spins at '+kmh+' km/h, wheel '+x+(snow?', snow':''));
  }
  if(most>.3)slides++;
 }
 assert.ok(slides>30,'the tail comes out '+slides);
 assert.ok(revs/dry>.88,'flat out in a slide the engine keeps its revs '+(revs/dry).toFixed(3));
 for(const k of rear){const c=fresh();c.speed=2;for(let t=0;t<6;t+=.01)c.dir+=move(c,.01,{...none,forward:1,wheel:.95},0,0,specs[k]);assert.ok(c.dir>5,k+' doughnut '+c.dir.toFixed(1))}
});
test('Rolling back from a bump, first gear still takes the car forward',()=>{
 for(const k in specs){const c=fresh();c.speed=-3;go(c,k,{forward:1,gear:1},3);assert.ok(c.speed>1&&!c.engine.free,k+' '+c.speed)}
});
// --- force feedback: a pretend HID wheel that understands the reports it is sent
const u=n=>0x0f0000|n,field=(usages,size,min,max,o={})=>({usages:[].concat(usages),isRange:false,isArray:false,isConstant:false,reportSize:size,reportCount:1,logicalMinimum:min,logicalMaximum:max,unitExponent:0,unitFactorTimeExponent:0,...o});
const pick=(usages,o={})=>field(usages,8,1,usages.length,{isArray:true,...o}),pad=n=>({usages:[],isConstant:true,reportSize:n,reportCount:1,logicalMinimum:0,logicalMaximum:0}),report=(reportId,...items)=>({reportId,items});
const types=[0x26,0x27,0x30,0x31,0x32,0x33,0x34,0x40,0x41,0x42,0x43].map(u);
/** As Windows shows a MOZA: one collection, no names of reports, lists back to front, switches of one bit with the
 * range 0 to 0 and a switch for every command. `listed`: a wheel that takes its commands from a list. */
function hidWheel({way=1,free=true,signed=true,listed=false}={}){
 const log=[],listeners={};let axis=0,level=0,running=false,gain=0,awake=false,aimed=false;
 const d={vendorId:0x346e,productId:5,opened:false,log,get axis(){return axis},get level(){return level},get running(){return running},
  // Like a real wheel it does not move without the gain of the effect, a direction and its motor switched on.
  collections:[{usagePage:1,usage:4,children:[],inputReports:[],outputReports:[
   report(1,field(u(0x22),8,1,40),pick(types.toReversed()),field(u(0x50),16,0,32767,{unitExponent:-3,unitFactorTimeExponent:1}),field(u(0x54),16,0,32767),field(u(0x52),8,0,255),field(u(0x53),8,1,8),
    field(0x010030,1,0,0),field(0x010031,1,0,0),field(u(0x56),1,0,0),pad(5),field(0x0a0001,16,0,35999),field(0x0a0002,16,0,35999)),
   report(4,field(u(0x22),8,1,40),field(u(0x70),16,0,32767),field(u(0x6f),16,-32767,32767),field(u(0x71),16,0,35999),field(u(0x72),16,0,32767)),
   report(5,field(u(0x22),8,1,40),field(u(0x70),16,signed?-32767:0,32767)),
   report(10,field(u(0x22),8,1,40),pick([0x7b,0x7a,0x79].map(u)),field(u(0x7c),8,0,255)),
   report(11,field(u(0x22),8,1,40)),report(12,...(listed?[pick([0x9c,0x9b,0x9a,0x99,0x98,0x97].map(u))]:[0x97,0x98,0x99,0x9a,0x9b,0x9c].map(n=>field(u(n),1,0,0)))),report(13,field(u(0x7e),8,0,255))],
   featureReports:[report(17,pick(types),field(0x01003b,16,0,511)),report(18,field(u(0x22),8,1,40),pick([0x8e,0x8d,0x8c].map(u)),field(u(0xac),16,0,65535))]}],
  async open(){d.opened=true},async close(){d.opened=false},
  async sendReport(id,data){
   log.push([id,...data]);
   if(id===1){gain=data[6]/255;aimed=!!(data[8]&4)&&data[1]===1}
   if(id===5)level=new DataView(data.buffer).getInt16(1,true)/32767;
   if(id===10)running=data[1]===1;
   if(id===12){const does=listed?data[0]:Math.log2(data[0])+1;assert.ok(does>=1&&does<=6,'a command was given');if(does===3||does===4)running=false;if(does===1)awake=true;if(does===2||does===4)awake=false}
   if(id===5||id===10){if(running&&free&&awake&&aimed)axis+=level*gain*way*.2}
  },
  async sendFeatureReport(id,data){log.push([id,...data])},
  async receiveFeatureReport(id){return new DataView(Uint8Array.of(id,3,1,0,1).buffer)}};
 const hid={addEventListener:(n,f)=>listeners[n]=f,requestDevice:async()=>[d],getDevices:async()=>[d],unplug:()=>listeners.disconnect({device:d})};
 return {d,hid};
}
const soon=()=>new Promise(r=>setTimeout(r,5)),quick=async()=>{};
test('Force feedback starts a constant force that ends by itself, and finds out which way it pushes',async()=>{
 for(const way of [1,-1])for(const listed of [false,true]){
  const {d,hid}=hidWheel({way,listed});let text=null;const f=ffb({hid,turned:()=>d.axis,save:t=>text=t,wait:quick});
  await f.connect();assert.equal(f.state,'on');assert.equal(f.way,way);
  assert.deepEqual(d.log.filter(l=>l[0]===12).map(l=>l[1]),listed?[4,3,1]:[8,4,1],'reset, stop all, enable');
  assert.deepEqual(d.log.find(l=>l[0]===17).slice(0,2),[17,1],'a constant force');
  const e=d.log.find(l=>l[0]===1);assert.equal(e[1],3,'the block the wheel gave');assert.equal(e[2],1);assert.equal(e[3]|e[4]<<8,2000,'two seconds at most');
  assert.equal(e[7],255,'gain');assert.equal(e[9],4,'direction is given');near(e[10]|e[11]<<8,9000,2);
  assert.ok(!d.running&&d.level===0,'quiet after the check');
  f.push(1000,.5);await soon();assert.ok(d.running);near(d.level,.5*.4*way,.001);
  const n=d.log.length;f.push(1016,.5);await soon();assert.equal(d.log.length,n,'nothing new, nothing sent');
  f.push(1900,.5);await soon();assert.deepEqual(d.log.at(-1).slice(0,3),[10,3,1],'started again before it ends');
  f.push(1916,9);await soon();near(Math.abs(d.level),.4,.001);f.push(1932,NaN);await soon();assert.equal(d.level,0);
  f.push(1948,1);await soon();f.rest();await soon();assert.ok(!d.running&&d.level===0,'lets go');
  const g=ffb({hid,turned:()=>d.axis,saved:text,wait:quick}),before=d.axis;await g.resume();assert.equal(g.state,'on');assert.equal(d.axis,before,'no push the second time');
  hid.unplug();assert.equal(g.state,'off');g.push(1,1);g.rest();
 }
});
test('A wheel shown to the game anew is never pushed the wrong way',async()=>{
 for(const way of [1,-1]){
  const {d,hid}=hidWheel({way});let f={axis:'w|0',sign:1},text=null,here=true;
  const o={hid,turned:()=>here?d.axis*f.sign:null,facing:()=>f,save:t=>text=t,wait:quick},g=ffb(o);
  await g.connect();assert.equal(g.state,'on');
  g.push(1000,1);await soon();near(d.level,.4*way,.001);
  f={axis:'w|0',sign:-1};g.push(1016,1);await soon();near(d.level,-.4*way,.001);
  here=false;g.push(1032,1);await soon();assert.ok(!d.running&&d.level===0,'forgotten: no force');here=true;
  g.push(1048,1);await soon();assert.ok(d.running);
  f={axis:'w|1',sign:1};g.push(1064,1);await soon();assert.equal(g.state,'check');assert.ok(!d.running,'another axis: no force');
  // Settings from before the axis was kept are not trusted either.
  const old=JSON.parse(text);delete old.axis;
  const h=ffb({...o,saved:JSON.stringify(old)});await h.resume();assert.equal(h.state,'check');h.push(1,1);await soon();assert.ok(!d.running);
  await h.connect();assert.equal(h.state,'on');assert.equal(h.way,way);
  const again=ffb({...o,saved:text});await again.resume();assert.equal(again.state,'on');
 }
});
test('Hands turning the wheel during the check do not decide the way',async()=>{
 const {d,hid}=hidWheel();let n=0;const f=ffb({hid,turned:()=>(n+=.01)%1,wait:quick});await f.connect();assert.equal(f.state,'still');assert.equal(f.way,0);
});
test('Logitech wheels get their own seven bytes',async()=>{
 const log=[];let axis=0;
 const d={vendorId:0x046d,productId:0xc24f,productName:'G29',opened:false,collections:[{usagePage:1,usage:4,children:[],outputReports:[report(0,field(0xff000002,8,0,255,{reportCount:7}))],featureReports:[]}],
  async open(){d.opened=true},async close(){d.opened=false},async sendReport(id,b){assert.equal(id,0);assert.equal(b.length,7);log.push([...b]);if(b[0]===0x11)axis+=(b[2]-128)/128*.2}};
 const f=ffb({hid:{addEventListener(){},requestDevice:async()=>[d],getDevices:async()=>[d]},turned:()=>axis,wait:quick});
 await f.connect();assert.equal(f.state,'on');assert.equal(log[0][0],0xf5,'its own centring off');assert.equal(log.at(-1)[0],0x13);
 f.push(1000,1);await soon();assert.deepEqual(log.at(-1),[0x11,8,Math.round(128+.4*127),0x80,0,0,0]);
 f.rest();await soon();assert.equal(log.at(-1)[0],0x13,'lets go');
 d.productId=0xc262;const g=ffb({hid:{requestDevice:async()=>[d]},turned:()=>axis,wait:quick});await g.connect();assert.equal(g.state,'unsupported');assert.equal(g.model,'G29');
});
test('ABS: no locked wheels, steering while braking, sensible distances, dry and on snow',()=>{
 // The Golf and the Bora with the 4Motion fitted have another weight and a driven rear axle.
 const cars={...specs,'golf 4motion':tuned(specs.golf,{pilnpiedzina:true}),'bora 4motion':tuned(specs.bora,{pilnpiedzina:true})};
 for(const k in cars)for(const [type,snow] of [[0,false],[1,false],[0,true]]){
  const at=(speed)=>{const c=go(fresh(),k.split(' ')[0],{},.02);c.speed=speed;return c},run=(c,input,each)=>{for(let t=0;t<30&&c.speed>.1;t+=.01){c.dir+=move(c,.01,{...none,...input},type,0,cars[k],snow);if(each(c,t)===false)break}return c};
  let far=0,locked=0,most=0;const R=cars[k].wheel.radius;
  run(at(27.78),{back:1,gear:0},c=>{far+=c.speed*.01;if(c.speed>5){most++;if(Math.min(c.phys.wf,c.phys.wr)*R<c.speed*.6)locked++}});
  assert.equal(locked,0,k+' locks '+locked+' of '+most);
  const ideal=27.78**2/(2*9.81*cars[k].tyre.grip*(snow?.46:type?.66:1));assert.ok(far>ideal*.85&&far<ideal*1.3,k+' '+type+snow+' '+far.toFixed(1)+' m, ideal '+ideal.toFixed(1));
  if(process.env.SHOW)console.log(k,type,snow,far.toFixed(1),ideal.toFixed(1));
  const c=at(20);let on=false;run(c,{back:1,right:1,gear:0},(c,t)=>{on||=c.abs;return t<1});
  if(process.env.SHOW)console.log('   turned',c.dir.toFixed(2),'slip',c.slip.toFixed(2),'abs',on);assert.ok(on,k+' ABS works');assert.ok(c.dir>(snow?.1:.2),k+' '+type+snow+' still steers '+c.dir.toFixed(2));assert.ok(Math.abs(c.slip)<.35,k+' stays straight '+c.slip.toFixed(2));
 }
});
test('Hard braking from 100 km/h keeps the tail in line throughout a turn',()=>{
 for(const k of ['golf','bmw','s4'])for(const [type,snow] of [[0,false],[1,false],[0,true]])for(const right of [0,1]){
  const c={...fresh(),speed:100/3.6},input={...none,back:1,right,left:1-right};
  let worst=0;
  for(let i=0;i<1000&&c.speed>5;i++){
   c.dir+=move(c,.01,input,type,0,specs[k],snow);
   worst=Math.max(worst,Math.abs(c.slip));
  }
  const where=k+' '+type+' snow='+snow+' right='+right;
  assert.ok(c.speed<=5,where+' slows down');
  assert.ok(c.dir*(right?1:-1)>.3,where+' follows the steering');
  assert.ok(worst<.27,where+' slip '+worst.toFixed(2));
 }
});
test('Without a known direction, a wheel or a suitable device there is no force',async()=>{
 const run=async(o,turned)=>{const {d,hid}=hidWheel(o),f=ffb({hid,turned:turned||(()=>d.axis),wait:quick});await f.connect();f.push(1,1);await soon();return [f.state,d.running]};
 assert.deepEqual(await run({free:false}),['still',false]);
 assert.deepEqual(await run({},()=>null),['wheel',false]);
 assert.deepEqual(await run({signed:false}),['unsupported',false]);
 const f=ffb({hid:undefined});assert.equal(f.state,'none');await f.connect();f.push(1,1);f.rest();
});
test('A wheel let go comes to rest in every car at every speed, also when its push is 60 ms late',()=>{
 for(const kind in specs)for(const kmh of [30,60,100,150,200])for(const hands of [0,.06])for(const lag of [4,6]){
  const c=fresh(),hand=feel(),late=[];let at=.12*Math.min(1,(70/kmh)**2),om=0,most=0;
  for(let t=0;t<8;t+=.01){
   c.speed=kmh/3.6;move(c,.01,{wheel:at,forward:.3,gear:kmh>90?5:kmh>50?3:2},0,0,specs[kind]);late.push(hand.step(.01,c,at)*MOST);const f=late.length>lag?late.shift():0;
   // A 3.9 Nm base with 450 degrees to each side.
   for(let k=0;k<10;k++){om+=(f*3.9-om*(.02+hands))/.013*.001;const rub=.006;om=Math.abs(om)<rub?0:om-Math.sign(om)*rub;at=Math.max(-1,Math.min(1,at+om*.001/7.85))}
   if(t>6)most=Math.max(most,Math.abs(at));
  }
  assert.ok(most<.07,kind+' '+kmh+' km/h, '+(most*450).toFixed()+' degrees');
 }
});
test('The wheel pulls straight in a bend, goes light past the grip and shakes on gravel',()=>{
 const at=(af,o={})=>{const h=feel(),c={speed:20,turn:0,engine:{},phys:{peak:.12,af},...o};let f;for(let i=0;i<100;i++)f=h.step(.01,c,0);return f};
 assert.ok(at(-.1)<-.5&&at(.1)>.5);assert.ok(Math.abs(at(-.6))<Math.abs(at(-.15))*.7);
 const shake=type=>{const h=feel(),c={speed:20,turn:0,engine:{},phys:{peak:.12,af:0}};let m=0;for(let i=0;i<300;i++){const f=h.step(.01,c,0,type);if(i>100)m=Math.max(m,Math.abs(f))}return m};
 assert.ok(shake(1)>4*shake(0)&&shake(0)<.02);
 // Gravel chatters, a lawn heaves slowly but harder. Neither comes near the strongest push.
 const turns=type=>{const h=feel(),c={speed:12,turn:0,engine:{},phys:{peak:.12,af:0}};let n=0,was=0;for(let i=0;i<500;i++){const f=h.step(.01,c,0,type);if(f*was<0)n++;was=f}return n};
 assert.ok(turns(1)>1.8*turns(2),turns(1)+' '+turns(2));assert.ok(shake(2)>shake(1)&&shake(2)<.2);
 const h=feel(),c={speed:0,turn:0};for(let i=0;i<100;i++)h.step(.01,c,0);assert.ok(Math.abs(h.step(.01,c,0,0,9))>.4,'a knock');
});
test('In a long drift, caught from side to side, the force does not fade away',()=>{
 // Hands turn the wheel over twice a second (there and back), for twenty seconds. The push of the tyres stays the same.
 const h=feel(),c={speed:18,slip:.4,turn:0,engine:{},phys:{peak:.12,af:0}},most=[];
 for(let t=0;t<20;t+=.01){const at=.6*Math.sin(t*2*Math.PI);c.slip=.4*Math.sin(t*2*Math.PI);c.phys.af=.2*Math.sin(t*2*Math.PI);const n=Math.floor(t/2);most[n]=Math.max(most[n]||0,Math.abs(h.step(.01,c,at)))}
 assert.ok(Math.min(...most.slice(1))>.8,most.map(v=>v.toFixed(2)).join(' '));
});
