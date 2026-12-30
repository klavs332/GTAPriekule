// The engines of the other cars, src/nearby.js: who is heard, how loud and from where, and what a car of which only the speed is known revs.
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
const out=await build({stdin:{resolveDir:fileURLToPath(new URL('../src/',import.meta.url)),contents:`
 export * from './nearby.js';export {specs} from './specs.js';export {straight} from './engine-sound.js';export {race,races} from './rivals.js';export * from './engine-word.js';export {tuned,stock} from './tuning.js'`},
 bundle:true,write:false,format:'esm',platform:'node',loader:{'.bin':'binary','.hdr':'binary','.jpg':'dataurl'}});
const {heard,guess,voiceOf,Nearby,CABIN,RANGE,specs,straight,race,races,engineWord,readWord,tuned,stock}=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].contents).toString('base64'));
const me={x:0,z:0,dir:0,speed:30},at=(x,z,more)=>({id:'a',kind:'golf',x,z,dir:0,speed:30,...more}),dB=x=>20*Math.log10(x);

class Param{constructor(){this.goal=0}setValueAtTime(v,t){this.setTargetAtTime(v,t)}setTargetAtTime(v,t){assert.ok(Number.isFinite(v)&&Number.isFinite(t));this.goal=v}cancelScheduledValues(){}}
const node=()=>({gain:new Param(),frequency:new Param(),pan:new Param(),Q:{},connect(n){return n},disconnect(){this.gone=true}});
/** Nearby with voices that only write down what they are told. */
function set(most){
 const ctx={currentTime:1,createGain:node,createBiquadFilter:node,createStereoPanner:node},n=new Nearby(ctx,node(),most),make=n.make.bind(n);
 n.make=v=>{const s=make(v);if(!s.said){s.said=[];s.voice.mode='test';s.voice.update=(...a)=>s.said.push(a)}return s};
 return {n,ctx,step(list,car=me,dt=.016,inside=false){ctx.currentTime+=dt;n.update(dt,car,list,inside)},end(){for(const s of [...n.on.values(),...n.spare])clearTimeout(s.voice.timer)}};
}

test('A car that closes in from behind grows louder and clearer all the way',()=>{
 let last=null;for(let d=RANGE;d>=4;d-=2){const h=heard(me,at(0,d));if(last)assert.ok(h.level>last.level&&h.hz>last.hz,d+' m');last=h}
 const level=d=>dB(heard(me,at(0,d)).level);assert.ok(level(5)-level(60)>12,'at least 12 dB from 60 to 5 m: '+(level(5)-level(60)));
 assert.ok(heard(me,at(0,15)).level>heard(me,at(0,-15)).level*1.4,'behind is louder than in front');
 assert.equal(heard(me,at(0,RANGE+1)).level,0);
});
test('One that follows is heard over the own engine from 30 m, which steps back for it and comes back',()=>{
 assert.ok(heard(me,at(0,30)).level>.8*1.5,'the own engine plays at .8');
 const s=set(2),own=s.n.own=node();
 s.step([at(0,12)]);assert.ok(own.gain.goal<.65&&own.gain.goal>.5);
 s.step([at(0,-12)]);assert.equal(own.gain.goal,1,'not for one in front');
 s.step([at(0,12,{dir:Math.PI})]);assert.equal(own.gain.goal,1,'not for one that has passed the other way');
 s.step([at(0,12)]);s.step([]);assert.equal(own.gain.goal,1);s.end();
});
test("From the driver's seat no other car covers the own engine, and it does not step back",()=>{
 const s=set(2),own=s.n.own=node();
 for(const [x,z] of [[0,5],[0,8],[3,0],[0,-8]]){
  s.step([at(x,z)],me,.016,true);
  assert.equal(own.gain.goal,1);assert.equal(s.n.out.gain.goal,CABIN.level);assert.equal(s.n.glass.frequency.goal,CABIN.hz);
  const over=dB(s.n.on.get('a').gain.gain.goal*s.n.out.gain.goal/.8);assert.ok(over<0&&over>-16,x+','+z+': '+over);
 }
 s.step([at(0,8)]);assert.equal(s.n.out.gain.goal,1,'outside as before');assert.ok(own.gain.goal<.65);s.end();
});
test('It comes from its own side, whichever way the player drives',()=>{
 assert.ok(heard(me,at(6,0)).side>.8&&heard(me,at(-6,0)).side<-.8&&Math.abs(heard(me,at(0,9)).side)<1e-9);
 assert.ok(heard({...me,dir:Math.PI},at(6,0)).side<-.8);
});
test('The pitch rises while a car comes nearer and falls when it is past',()=>{
 const oncoming={dir:Math.PI};
 assert.ok(heard(me,at(0,-30,oncoming)).pitch>1.15&&heard(me,at(0,30,oncoming)).pitch<.88);
 assert.ok(Math.abs(heard(me,at(0,30)).pitch-1)<1e-9,'the same speed, the same pitch');
});
test('Only the nearest are heard, not the ghost, and a voice is used again',()=>{
 const s=set(2),near=at(0,8),mid=at(0,20,{id:'b',kind:'bmw'}),far=at(0,50,{id:'c',kind:'tt'});
 s.step([far,mid,near,at(0,5,{id:'g',ghost:true})]);assert.deepEqual([...s.n.on.keys()].sort(),['a','b']);
 const voice=s.n.on.get('a');s.step([]);assert.equal(s.n.on.size,0);assert.equal(voice.gain.gain.goal,0);
 s.step([{...near,id:'z'}]);assert.equal(s.n.on.get('z'),voice);
 for(let i=0;i<40;i++)s.step([at(0,9,{id:'n'+i,kind:Object.keys(specs)[i%18]})]);assert.ok(s.n.spare.length<=4,'the shelf does not grow');s.end();
});
test('A voice taken from the shelf in the middle of a fuel cut gets its fuel back',()=>{
 const s=set(1),e=()=>({events:[],time:1,rpm:4700,load:1,boost:1,cutting:true}),one=e();
 s.step([at(0,8,{engine:one})]);one.events.push([1.01,1]);s.step([at(0,8,{engine:one})]);
 const v=s.n.on.get('a');assert.equal(v.said.at(-1)[4].at(-1)[1],1);s.step([]);
 v.said.length=0;s.step([at(0,8,{id:'b',engine:{...e(),cutting:false}})]);assert.deepEqual(v.said[0][4].map(x=>x[1]),[0]);
 v.said.length=0;s.step([]);s.step([at(0,8,{id:'friend'})]);assert.equal(v.said[0][4][0][1],0);s.end();
});
test('The engine of a player goes through one number and the server, with the parts that change its sound',async()=>{
 const {cleanPose}=await import('../server/server.mjs'),over=(word,kind)=>readWord(cleanPose([1,2,0,5,0,0,word|3])[6],kind);
 for(const [kind,spec] of Object.entries(specs)){
  const cut=spec.engine.limiter.cut,hard=tuned(spec,{...stock(),ecu:10,raksturs:'hardcut'}),e={rpm:cut-20,load:0,throttle:1,limiting:true};
  const r=over(engineWord(e,hard,{izputejs:true,konuss:true},{shots:6,force:1}),kind);
  assert.ok(Math.abs(r.revs.rpm-e.rpm)<=25&&r.revs.cutting&&r.revs.load===1&&r.shots===2&&r.force===1,kind);
  assert.deepEqual(r.tune,{izputejs:true,kompresors:false,konuss:true});
  assert.ok(!over(engineWord(e,tuned(spec,stock()),stock()),kind).revs.cutting,kind+' has the soft limiter');
  assert.ok(!over(engineWord(e,hard,null,{paused:true}),kind).revs.cutting,'not in a menu');
  assert.equal(engineWord({...e,rpm:spec.engine.idle+20,throttle:0,limiting:false},hard,null),engineWord({...e,rpm:spec.engine.idle,throttle:0,limiting:false},hard,null),'an idling car says the same');
 }
 const old=readWord(7,'golf');assert.deepEqual(old,{popping:true});assert.equal(readWord(0xffffff,'nothing').revs,undefined);
});
test('A friend on the hard cut is heard beating at the pace of the car, and gets the fuel back',()=>{
 for(const fps of [30,60,144]){
  const s=set(1),{off,on}=specs.m4.engine.limiter,f=cutting=>at(0,8,{kind:'m4',revs:{rpm:7450,load:1,cutting}});
  s.step([f(false)]);const v=s.n.on.get('a');v.said.length=0;
  for(let i=0;i<fps;i++)s.step([f(true)],me,1/fps);
  const edges=v.said.flatMap(x=>x[4]),beats=edges.filter(x=>x[1]).length,want=1/(off+on);
  assert.ok(Math.abs(beats-want)<=2,fps+' fps: '+beats+' of '+want.toFixed(1));
  assert.ok(edges.every((x,i)=>!i||x[0]>edges[i-1][0]&&x[1]!==edges[i-1][1]));
  assert.ok(v.said.every(x=>x[1]>7300));
  v.said.length=0;s.step([f(false)]);s.step([f(false)]);assert.equal(v.off,0);assert.ok(v.said.flatMap(x=>x[4]).length<=1);
  s.step([f(true)],me,3);assert.ok(v.said.at(-1)[4].length<9,'no flood after a pause');s.end();
 }
});
test('Every car has a voice, with its straight pipe when it is fitted, also one that just passes by',()=>{
 for(const kind in specs)assert.equal(voiceOf({kind}).spec,specs[kind]);
 assert.equal(voiceOf({kind:'golf',tune:{izputejs:true}}).spec,straight(specs.golf));
 for(let look=0;look<9;look++)assert.ok(voiceOf({kind:'',look}).spec.sound);
 assert.equal(voiceOf({kind:'nothing'}),null);
});
test('The guessed revs of a friend stay within the engine and change gear without hunting',()=>{
 for(const [kind,spec] of Object.entries(specs)){
  const g=guess(spec),cut=spec.engine.limiter?.cut||4750;let gears=0,was=0,most=0;
  for(let t=0,v=0;t<40;t+=1/60){
   if(t<15)v+=Math.max(.4,4.5-v*.1)/60;else if(t<28)v+=Math.sin(t*9)*.02;else v=Math.max(0,v-5/60);
   const e=g(1/60,v);assert.ok(e.rpm>=spec.engine.idle*.99&&e.rpm<=cut*1.001&&e.load>=0&&e.load<=1&&e.boost>=0,kind);
   if(e.gear!==was){gears++;was=e.gear}most=Math.max(most,e.rpm);
  }
  assert.ok(most>cut*.6&&gears<=2*spec.gearbox.ratios.length+3,`${kind}: ${Math.round(most)} rpm, ${gears} changes`);
  assert.ok(Math.abs(g(1/60,0).rpm/spec.engine.idle-1)<.05,kind+' idles');
 }
});
test('A race: the opponents rev behind the player, and the guess is near their real engines',()=>{
 // The guess knows a car as it left the factory. Against a Golf 3 the first boss comes in one, against a quicker car he would have a tuned engine.
 const car={x:0,z:0,dir:0,speed:0,steer:0,slip:0,gas:0,km:0,turn:0,spin:0,kind:'golf3',spec:specs.golf3,phys:null,engine:null};
 const r=race({id:races[0].id,snow:false,seed:7,player:car}),s=set(2);Object.assign(car,r.grid);
 let heardOf=0,off=[],gs=new Map();
 for(let i=0;i<60*25;i++){
  r.step(1/60,car);const list=r.others();s.step(list,{...car,x:list[0].x,z:list[0].z+12,speed:0},1/60);
  for(const v of s.n.on.values())if(v.said.length){heardOf=Math.max(heardOf,v.said.at(-1)[1]);v.said.length=0}
  for(const o of list)if(o.engine){if(!gs.has(o.id))gs.set(o.id,guess(specs[o.kind]));const g=gs.get(o.id)(1/60,o.speed);if(o.speed>5)off.push(Math.abs(g.rpm/o.engine.rpm-1))}
 }
 off.sort((a,b)=>a-b);assert.ok(heardOf>2500,'revs heard: '+heardOf);assert.ok(off.length>300&&off[off.length>>1]<.3,'median error '+off[off.length>>1]);
 console.log('median error of the guess',(100*off[off.length>>1]).toFixed(0)+' %');s.end();
});
