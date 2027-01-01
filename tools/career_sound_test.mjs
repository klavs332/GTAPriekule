// Career sounds against a fake AudioContext that checks every call the way a browser does.
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {Sound,CHIRP} from '../src/audio.js';
import {EngineVoice,workletSource,straight,voiced} from '../src/engine-sound.js';
import {LayerPlayer} from '../src/engine-layers.js';
import {bmw} from '../src/spec-bmw.js';
import {r32 as golf} from '../src/spec-r32.js';
import {specs} from '../src/specs.js';
import {schedule} from '../src/film/mix.js';
let live=[];
class Param{
 constructor(v=0){this.value=v;this.goal=v;this.calls=[]}
 note(kind,v,t){assert.ok(Number.isFinite(v)&&Number.isFinite(t)&&t>=0,kind+' '+v+' '+t);if(kind==='exp')assert.ok(v>0,'exponential ramp to zero');this.calls.push([kind,v,t]);this.goal=v}
 setValueAtTime(v,t){this.note('set',v,t)}linearRampToValueAtTime(v,t){this.note('lin',v,t)}
 exponentialRampToValueAtTime(v,t){this.note('exp',v,t)}setTargetAtTime(v,t,k){assert.ok(k>0);this.note('goal',v,t)}cancelScheduledValues(){}
}
class Node{
 constructor(ctx,kind){Object.assign(this,{ctx,kind,to:[],gain:new Param(1),frequency:new Param(440),Q:new Param(1),playbackRate:new Param(1)});
  for(const k of ['threshold','knee','ratio','release'])this[k]=new Param()}
 connect(n){assert.ok(n);this.to.push(n);return n}disconnect(){this.to=[]}
 start(t=0){assert.ok(!this.started&&Number.isFinite(t));this.started=true;this.from=t;live.push(this)}
 stop(t=0){assert.ok(this.started&&t>=this.from);this.end=t}
}
class Ctx{
 constructor(){this.currentTime=1;this.sampleRate=8000;this.state='running';this.destination=new Node(this,'out')}
 createBuffer(n,length,rate){const d=Array.from({length:n},()=>new Float32Array(length));return {duration:length/rate,getChannelData:i=>d[i]}}
 resume(){return Promise.resolve()}
}
for(const k of ['Gain','BiquadFilter','Oscillator','BufferSource','Convolver','WaveShaper','DynamicsCompressor'])Ctx.prototype['create'+k]=function(){return new Node(this,k)};
globalThis.AudioContext=Ctx;
const fresh=()=>{const s=new Sound();s.unlock();assert.ok(!s.failed&&s.ctx);live=[];return s};
const reaches=(node,goal)=>node===goal||node.to.some(n=>n instanceof Node&&reaches(n,goal));
const shots={wrench:s=>s.wrench(),pump:s=>s.pump(40),laptop:s=>s.laptop(),refuse:s=>s.refuse(),cash:s=>s.cash(),win:s=>s.win(),starter:s=>s.starter(.55)};
const axle=s=>s.snap();

test('outdoor sounds follow the hour, rain and road speed through the effects channel',()=>{
 const s=fresh(),car={kind:'getz',x:142,z:-214,speed:0,engine:{events:[],time:1,rpm:900,gear:0,load:0,boost:0}};
 const listen=(night,rain)=>{
  s.birds=0;live=[];
  s.update(.016,car,0,false,false,false,{hour:night?23:7,rain,night});
  return live.filter(n=>n.kind==='Oscillator'&&reaches(n,s.events));
 };
 const morning=listen(0,0);
 assert.ok(morning.length>=2&&morning.length<=4&&s.birds>=3&&s.birds<=9);
 assert.ok(s.rustle.gain.goal>0);
 assert.equal(listen(1,0).length,12);
 assert.equal(listen(0,1).length,0);
 car.speed=18;assert.equal(listen(0,0).length,0);assert.equal(s.rustle.gain.goal,0);
});

test('Tyres are silent on gravel, rolling or sliding, and heard on asphalt, grass and snow',()=>{
 const s=fresh(),car={kind:'getz',x:142,z:-214,speed:18,engine:{events:[],time:1,rpm:2500,gear:3,load:.3,boost:0}};
 const heard=(ground,slip)=>{s.update(.016,car,slip,ground,false);return s.road.gain.goal+s.squeal.gain.goal};
 for(const slip of [0,1]){assert.equal(heard(1,slip),0);for(const ground of [0,2,true])assert.ok(heard(ground,slip)>.1)}
});

test('Words and noises of an acted scene are loud all the way to the loudspeaker',()=>{
 const s=fresh(),loud=(node,goal)=>node===goal?1:Math.max(0,...node.to.map(n=>(node.kind==='Gain'?node.gain.goal||node.gain.value:1)*loud(n,goal)));
 s.update(0,{speed:0,kind:'getz'},0,false,false);live=[];
 schedule(s.ctx,s.film(),{a:{duration:2},b:{duration:1}},{length:9,view:()=>({left:0}),crowd:()=>1,cues:[{t:1,clip:'b',gain:.5,at:'dash'}],speech:[{t:2,clip:'a',who:'gatis'}]},0,s.ctx.currentTime);
 assert.equal(live.length,2);for(const n of live)assert.ok(loud(n,s.ctx.destination)>.2,'silent: '+loud(n,s.ctx.destination));
 for(const c of s.channels.balsis)c.gain.value=c.gain.goal=0;assert.equal(loud(live[1],s.ctx.destination),0,'the player sets the voices');assert.ok(loud(live[0],s.ctx.destination)>.2);
});
test('The axle cracks aloud and is still again',()=>{const s=fresh();s.update(0,{speed:9,kind:'getz'},0,false,false);axle(s);assert.ok(live.length>8);for(const n of live)assert.ok(reaches(n,s.bus)&&n.end<s.ctx.currentTime+2)});
test('Workshop sounds play with a panel open, end by themselves and obey the mute button',()=>{
 for(const [name,play] of Object.entries(shots)){
  const s=fresh();s.update(0,{speed:0,kind:'golf'},0,false,true);
  assert.equal(s.bus.gain.goal,0,'the road and the engine are shut in a panel');assert.ok(s.ui.gain.goal>0);
  play(s);assert.ok(live.length,name);
  for(const n of live)assert.ok(reaches(n,s.ui)&&!reaches(n,s.bus)&&n.end<s.ctx.currentTime+4,name);
  s.setMuted(true);assert.equal(s.ui.gain.goal,0);const n=live.length;play(s);assert.equal(live.length,n,name+' while muted');
 }
 const silent=new Sound();for(const play of Object.values(shots))play(silent);
 silent.countdown(3);silent.siren({distance:5,on:true});silent.siren({on:false});silent.rollers(5);silent.rollers(null);silent.tune(null);
});
test('The chime of a new lamp goes with the effects, ends by itself and is silent when muted or paused',()=>{
 const s=fresh(),count=()=>{live=[];s.chime();return live.length};s.paused=false;
 assert.equal(count(),1);assert.ok(reaches(live[0],s.events)&&live[0].end<s.ctx.currentTime+2.5);
 s.paused=true;assert.equal(count(),0);s.paused=false;s.setMuted(true);assert.equal(count(),0);new Sound().chime();
});
test('The radar and its detector go past the limiter of the engine, the rest steps back for a moment, and both obey the mute button',()=>{
 for(const play of [s=>s.shutter(),s=>s.detector(),s=>s.detector(5)]){
  const s=fresh();play(s);assert.ok(live.length);
  for(const n of live)assert.ok(reaches(n,s.alarm)&&!reaches(n,s.rest)&&reaches(n,s.master)&&n.end<s.ctx.currentTime+1);
  assert.ok(reaches(s.diesel,s.rest)&&reaches(s.ui,s.rest));
  const steps=s.rest.gain.calls;assert.ok(steps[0][1]<.6&&steps.at(-1)[1]===1&&steps.at(-1)[2]<s.ctx.currentTime+.5,'and comes back');
  s.setMuted(true);assert.equal(s.alarm.gain.goal,0);const n=live.length;play(s);assert.equal(live.length,n);new Sound().shutter();new Sound().detector();
 }
 const s=fresh();s.detector(5);const [n]=live;assert.equal(live.length,1);assert.equal(new Set(n.frequency.calls.map(c=>c[1])).size,2,'two notes in turns');assert.ok(Math.abs(n.end-n.from-5*CHIRP)<1e-9);
});
test('The volume slider turns everything down, also when it was set before the first sound',()=>{
 const s=new Sound();s.setLevel(.5);s.unlock();assert.equal(s.master.gain.value,.25);
 assert.ok(reaches(s.bus,s.master)&&reaches(s.ui,s.master)&&reaches(s.master,s.ctx.destination));
 s.setLevel(1);assert.equal(s.master.gain.goal,1);s.setLevel(7);assert.equal(s.level,1);
 live=[];s.sample();assert.ok(live.length&&live.every(n=>reaches(n,s.ui)));live=[];s.setMuted(true);s.sample();assert.equal(live.length,0);new Sound().sample();
});
test('Every kind of sound goes through its own slider and no other, set before or after the first sound',()=>{
 live=[];const s=new Sound();s.setChannel('motors',.5);s.unlock();const loops=live;live=[];assert.equal(s.channels.motors[0].gain.value,.25);
 const own=(node,name)=>{for(const k in s.channels)assert.equal(s.channels[k].some(c=>reaches(node,c)),k===name,name+' and '+k)};
 own(s.diesel,'motors');
 const breeze=loops.find(n=>n.playbackRate===s.rustle.rate);
 assert.ok(breeze&&loops.length>=4);
 for(const n of loops)own(n,n===breeze?'efekti':'cels');
 own(s.events,'efekti');own(s.tools,'efekti');own(s.police,'policija');own(s.alarm,'policija');own(s.actors,'balsis');own(s.guide,'balsis');
 for(const k in s.channels){s.setChannel(k,1.5);for(const c of s.channels[k]){assert.equal(c.gain.goal,2.25);assert.ok(reaches(c,s.master))}s.setChannel(k,9);assert.equal(s.mix[k],1.5)}
 s.paused=false;s.siren({distance:5,on:true});own(live[0],'policija');live=[];s.win();for(const n of live)own(n,'efekti');
 for(const [k,to] of [['efekti','efekti'],['policija','policija'],['balsis','balsis']]){live=[];s.sample(k);own(live[0],to)}
});
test('A shot in the exhaust is over within a second, louder and brighter through the straight pipe, and silent when muted or paused',()=>{
 const s=fresh(),count=(hit,open)=>{live=[];s.pop(hit,open);return live.length};s.paused=false;
 const sound=(hit,open)=>{assert.equal(count(hit,open),1);const [f]=live[0].to,[g]=f.to;return [f.frequency.value,g.gain.goal]};
 const [loud,dull,weak]=[sound(1,true),sound(1,false),sound(.4,true)];assert.ok(loud.every((x,i)=>x>dull[i]&&x>weak[i]));s.pop(1,true);
 for(const n of live)assert.ok(n.end<s.ctx.currentTime+1&&reaches(n,s.diesel));
 assert.equal(count(0,true),0);s.paused=true;assert.equal(count(1,true),0);s.paused=false;s.setMuted(true);assert.equal(count(1,true),0);new Sound().pop(1,true);
});
test('A shot of another car goes with the engines, fades and dulls with the distance and arrives later',()=>{
 const s=fresh(),car={x:0,z:0,dir:0,speed:0};s.paused=false;
 const at=(d,open=true)=>{live=[];s.shot(car,{x:0,z:-d,dir:0,speed:0},.8,open);if(!live.length)return null;const [f]=live[0].to,[g]=f.to;assert.ok(reaches(live[0],s.nearby.out)&&!reaches(live[0],s.diesel));return {hz:f.frequency.value,level:g.gain.goal,from:live[0].from}};
 const list=[5,30,80,150].map(d=>at(d));for(let i=1;i<list.length;i++)assert.ok(list[i].level<list[i-1].level&&list[i].hz<=list[i-1].hz&&list[i].from>list[i-1].from);
 assert.ok(list[1].level>.35&&at(30,false).level<list[1].level);assert.equal(at(230),null);
 s.paused=true;assert.equal(at(5),null);
});
test('The pump runs by the litres and never over 2.5 seconds',()=>{
 const length=l=>{const s=fresh();s.pump(l);return Math.max(...live.map(n=>n.end))-1};
 assert.ok(length(5)<length(20)&&length(20)<length(40)&&length(500)<2.7&&length(Infinity)<2.7);
});
test('Start beeps come once each, the last is higher, and a pause queues nothing',()=>{
 const s=fresh(),pitch=()=>live.splice(0).map(n=>n.frequency.goal);
 for(let i=0;i<5;i++)s.countdown(null);assert.deepEqual(pitch(),[]);
 for(const n of [3,3,2,2,1])s.countdown(n);const beeps=pitch();assert.equal(beeps.length,3);
 s.countdown(0);s.countdown(0);assert.ok(Math.max(...pitch())>beeps[0]*1.9);
 s.countdown(null);s.countdown(3);assert.equal(pitch().length,1,'a new race counts again');
 s.countdown(null);s.countdown(0);assert.equal(pitch().length,0,'no GO without a count');
});
test('Siren and rollers are one lasting voice each, follow their input and stop',()=>{
 const s=fresh();s.siren({distance:20,on:true});const near=s.running.siren.gain.gain.goal,n=live.length;
 for(let i=0;i<50;i++)s.siren({distance:200,on:true});
 assert.ok(live.length===n&&s.running.siren.gain.gain.goal<near/4&&live.some(x=>reaches(x,s.bus))&&live.every(x=>!reaches(x,s.ui)&&!x.end));
 s.siren({on:false});s.siren({on:false});assert.ok(live.every(x=>x.end)&&!s.running.siren);
 s.siren({distance:9,on:true});assert.ok(live.length===2*n);
 live=[];s.rollers(0);const low=s.running.rollers.pitch.goal;s.rollers(40);assert.ok(s.running.rollers.pitch.goal>low*3&&live.length===2);
 s.rollers(null);assert.ok(live.every(x=>x.end));
});
test('The whistle grows with the tune in both engine players and not for a stock car',async()=>{
 const s=fresh();s.tune({turbo:false,sprauslas:true,ecu:0});assert.equal(s.loud,1);s.tune(null);assert.equal(s.loud,1);
 s.tune({turbo:true,ecu:0});const part=s.loud;s.tune({turbo:true,ecu:15});assert.ok(part>1&&s.loud>part&&20*Math.log10(s.loud)<4.2);
 const one=s.loud;s.tune({hibrids:true,stage2:30},.51);const two=s.loud;s.tune({hibrids:true,stage2:45},.66);assert.ok(two>one&&s.loud>two&&20*Math.log10(s.loud)<6.1);
 // Loops: the gain of the whistle.
 const whistle=loud=>{const ctx=new Ctx(),buffer=ctx.createBuffer(1,800,8000),layers=[0,1].flatMap(load=>[800,4000].map(rpm=>({buffer,rpm,load,gain:1,start:0,end:.1})));
  const p=new LayerPlayer(ctx,new Node(ctx,'Gain'),bmw,{layers});if(loud)p.loud=loud;for(let i=0;i<40;i++)p.update(1+i*.05,3500,1,1.2);return p.whistle.gain.goal};
 assert.ok(Math.abs(whistle(1.6)/whistle()-1.6)<1e-6&&whistle()===whistle(1));
 // Worklet: the very text that is sent there, run here.
 let Made;globalThis.registerProcessor=(_,c)=>Made=c;globalThis.AudioWorkletProcessor=class{port={}};globalThis.sampleRate=8000;globalThis.currentTime=0;
 (0,eval)(workletSource());
 const render=loud=>{const node=new Made({processorOptions:structuredClone({id:'bmw',engine:{idle:760,cylinders:6},sound:bmw.sound})}),all=[];
  if(loud)node.port.onmessage({data:{loud}});node.port.onmessage({data:{point:[0,3500,1,1.2]}});
  for(let i=0;i<60;i++){globalThis.currentTime=i*128/8000;const out=[new Float32Array(128)];node.process(null,[out]);all.push(...out[0])}return all};
 const plain=render();assert.deepEqual(render(1),plain,'stock is untouched');assert.notDeepEqual(render(1.6),plain);assert.ok(render(1.6).every(Number.isFinite));
 // A voice made later still learns the level.
 const ctx=new Ctx(),v=new EngineVoice(ctx,new Node(ctx,'Gain'),bmw),sent=[];v.node={port:{postMessage:m=>sent.push(m)}};v.loud(1.3);v.loud(1.3);assert.deepEqual(sent,[{loud:1.3}]);
 v.loud(1.3,.6);v.loud(1.3,.6);assert.deepEqual(sent[1],{loud:1.3,calm:.6});assert.equal(sent.length,2);
 v.node=null;v.mode='done';assert.equal(bmw.sound.turbo.level,.085,'the spec is not changed');
});
test('The straight pipe is a second voice of each car, heard only while it is fitted',()=>{
 const s=fresh(),car=kind=>({kind,speed:0,gas:0,engine:{events:[],time:1,rpm:900,gear:0,load:0,boost:0}}),on=()=>Object.keys(s.voices).filter(k=>s.voices[k].on),step=kind=>s.update(.016,car(kind),0,false,false);
 const pipe={izputejs:true,klusais:false};
 s.tune(null);step('golf');assert.deepEqual(on(),['golf']);assert.equal(s.voices.golf.spec,golf,'the stock sound is the old one');
 s.tune(pipe);step('golf');assert.deepEqual(on(),['golf+']);assert.equal(s.voices['golf+'].spec,straight(golf));
 s.tune({...pipe,turbo:true});assert.equal(s.voices['golf+'].level,s.loud,'the turbo is heard through it');
 s.tune({...pipe,klusais:true});step('golf');assert.deepEqual(on(),['golf']);
 s.tune(pipe);step('bmw');assert.deepEqual(on(),['bmw+']);assert.equal(s.voices['bmw+'].spec,straight(bmw));
 step('golf');assert.deepEqual(on(),['golf+']);assert.equal(Object.keys(s.voices).length,3,'voices are made once');
 for(const v of Object.values(s.voices))clearTimeout(v.timer);
 assert.ok(voiced(bmw,'kompresors')===null&&!('straight' in straight(golf).sound)&&straight(golf).sound.pipe.length===golf.sound.pipe.length&&straight(golf).engine===golf.engine);
});
test('The supercharger joins the V8 in both engine players and follows revs and throttle',()=>{
 const s=fresh(),car=kind=>({kind,speed:0,gas:0,engine:{events:[],time:1,rpm:900,gear:0,load:0,boost:0}}),on=()=>Object.keys(s.voices).filter(k=>s.voices[k].on),step=kind=>s.update(.016,car(kind),0,false,false),v8=specs.cls500;
 s.tune(null);step('cls500');assert.deepEqual(on(),['cls500']);
 s.tune({sadale:true},.06);step('m5e60');assert.deepEqual(on(),['m5e60c']);assert.ok(s.voices.m5e60c.spec.sound.idleFuel<specs.m5e60.sound.idleFuel,'the bigger cam chops at idle');
 s.tune({sadale:true,izputejs:true},.06);step('m5e60');assert.deepEqual(on(),['m5e60c+']);assert.equal(s.voices['m5e60c+'].spec.sound.idleFuel,specs.m5e60.sound.sadale.idleFuel,'through the open pipe as well');
 s.tune({kompresors:true},.38);step('cls500');assert.deepEqual(on(),['cls500k']);assert.ok(s.voices.cls500k.spec.sound.whine&&!v8.sound.whine);
 s.tune({kompresors:true,izputejs:true},.38);step('cls500');assert.deepEqual(on(),['cls500+k']);
 step('golf');assert.deepEqual(on(),['golf+'],'no compressor on any other car');
 for(const v of Object.values(s.voices))clearTimeout(v.timer);
 // Loops: its tones geared to the crank.
 const ctx=new Ctx(),buffer=ctx.createBuffer(1,800,8000),layers=[0,1].flatMap(load=>[800,6000].map(rpm=>({buffer,rpm,load,gain:1,start:0,end:.1}))),spec=voiced(v8,'kompresors'),W=spec.sound.whine;
 const play=(rpm,load)=>{const p=new LayerPlayer(ctx,new Node(ctx,'Gain'),spec,{layers});for(let i=0;i<40;i++)p.update(1+i*.05,rpm,load,.55*load);return p.whine.map(w=>[w.hz.goal,w.gain.goal])};
 const low=play(2000,1),high=play(5000,1),lift=play(5000,0);
 assert.ok(Math.abs(high[0][0]-5000/60*W.ratio)<1e-6&&Math.abs(high[1][0]/high[0][0]-2)<1e-9&&high[0][1]>low[0][1]*2&&high[0][1]>lift[0][1]*8);
 assert.equal(new LayerPlayer(ctx,new Node(ctx,'Gain'),v8,{layers}).whine.length,0);
});
test('A turbo fitted to the E36, which has none from the factory, whistles and blows off',()=>{
 const s=fresh(),on=()=>Object.keys(s.voices).filter(k=>s.voices[k].on),step=kind=>s.update(.016,{kind,speed:0,gas:0,engine:{events:[],time:1,rpm:900,gear:0,load:0,boost:0}},0,false,false),e36=specs.e36;
 s.tune({});step('e36');assert.deepEqual(on(),['e36']);
 for(const part of ['turbo','hibrids']){s.tune({[part]:true});step('e36');assert.deepEqual(on(),['e36b'])}
 s.tune({hibrids:true,izputejs:true,konuss:true});step('e36');assert.deepEqual(on(),['e36+bi']);step('bmw');assert.deepEqual(on(),['bmw+'],'a car with a turbo of its own keeps its voice');
 for(const v of Object.values(s.voices))clearTimeout(v.timer);
 const stock=e36.sound,fan=voiced(e36,'turbina').sound,open=voiced(e36,'straight','turbina').sound;
 assert.ok(!stock.turbo.level&&!stock.valve.level&&fan.turbo.level&&fan.valve.level&&open.turbo.level>fan.turbo.level&&open.valve.level>fan.valve.level);
});
test('The open air filter is heard on petrol cars only, together with the other parts',()=>{
 const s=fresh(),on=()=>Object.keys(s.voices).filter(k=>s.voices[k].on),step=kind=>s.update(.016,{kind,speed:0,gas:0,engine:{events:[],time:1,rpm:900,gear:0,load:0,boost:0}},0,false,false);
 s.tune({konuss:true});for(const id of ['golf','twingo','s4','audi80','passat','tt','superb','e36','e36ti','e39','cls500','m4','m5e60','g63']){step(id);assert.deepEqual(on(),[id+'i']);assert.ok(s.voices[id+'i'].spec.sound.cone&&!specs[id].sound.cone,id)}
 for(const id of ['bora','b6','a4','golf3','golf3t','bmw','e91','e91d','e46t','xc60','t5','e90']){step(id);assert.deepEqual(on(),[id])}
 s.tune({konuss:true,kompresors:true,izputejs:true});step('cls500');assert.deepEqual(on(),['cls500+ki']);
 assert.ok(voiced(specs.tt,'konuss').sound.turbo.level>specs.tt.sound.turbo.level&&voiced(specs.tt,'straight','konuss').sound.turbo.level>straight(specs.tt).sound.turbo.level,'the turbo whistles louder');
 for(const v of Object.values(s.voices))clearTimeout(v.timer);
});
test('More power is heard: the engine is told of more than the factory load',()=>{
 const s=fresh(),seen=[];s.tune(null,0);const e={events:[],time:1,rpm:3000,gear:2,load:1,boost:1},go=()=>{s.update(.016,{kind:'bmw',speed:0,gas:1,engine:e},0,false,false);const v=s.voices.bmw;v.update=(at,rpm,load)=>seen.push(load)};
 go();go();s.tune({ecu:15},.15);go();s.tune({turbo:true,sprauslas:true,ecu:15},.27);go();
 assert.ok(seen[0]===1&&seen[1]>1.05&&seen[2]>seen[1]&&seen[2]<1.3);for(const v of Object.values(s.voices))clearTimeout(v.timer);
});

test('The Getz engine cuts out, each rollover contact sounds once and the next car can be heard',()=>{
 const s=fresh(),car={kind:'getz',speed:14,gas:0,engine:{events:[],time:1,rpm:2200,gear:2,load:0,boost:0}};
 s.tune(null);s.update(.016,car,0,1,false,true);assert.equal(s.diesel.gain.goal,0);
 for(const stage of [undefined,1,2,3]){
  live=[];s.rollover({strength:.68,stage});
  assert.ok(live.length>0&&live.every(n=>reaches(n,s.bus)&&n.end<s.ctx.currentTime+3));
 }
 s.update(.016,{...car,kind:'golf'},0,1,false);assert.equal(s.diesel.gain.goal,.8);
 live=[];s.setMuted(true);s.rollover({strength:1,stage:2});
 s.setMuted(false);s.paused=true;s.rollover({strength:1,stage:3});assert.equal(live.length,0);
 for(const v of Object.values(s.voices))clearTimeout(v.timer);
});

test('Police transmissions replace one another on the police channel without cutting off speech',async()=>{
 const s=fresh();
 s.ctx.decodeAudioData=async data=>data;
 s.say(new Uint8Array([0]));s.radio(new Uint8Array([1]));s.radio(new Uint8Array([2]));
 await new Promise(resolve=>setImmediate(resolve));
 assert.equal(live.length,2);
 const radio=live.find(n=>reaches(n,s.police)),actor=live.find(n=>reaches(n,s.actors));
 assert.equal(new Uint8Array(radio.buffer)[0],2);
 s.radio(null);assert.equal(radio.end,0);assert.equal(actor.end,undefined);
});

test('Engine previews play a complete pull with finite levels and quiet ends',async()=>{
 const {voices,cammed,audition}=await import('../src/engine-preview.js');
 for(const spec of [...voices,cammed]){
  let n=0,power=0,last;
  for(const block of audition(spec,32000)){
   for(const v of block){power+=v*v;n++}
   last=block.at(-1);
  }
  assert.equal(n,spec===cammed?446400:368000);assert.ok(power/n>.005&&power/n<.25,spec.id);assert.ok(Math.abs(last)<.02);
 }
});
