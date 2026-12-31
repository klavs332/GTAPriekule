// The engines of the other cars: opponents, friends, the police and the cars that pass by. The nearest ones get
// an engine voice of their own (engine-sound.js) that comes from where the car is, dull from afar and clear up close.
// One that closes in from behind is heard before it can be seen, louder and louder.
import {roadSpecs as specs} from './specs.js';
import {EngineVoice,SimClock,voiced,piped,blower} from './engine-sound.js';
import {calm} from './turbo-balance.js';
import {pick} from './device.js';
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));

/** Sends a level or a pitch towards `value`, like setTargetAtTime. Every call wakes the sound thread, so changes under
 *  half a percent or `slack`, which nobody hears, are left out. */
export function glide(param,value,t,tau,slack=1e-4){
 const last=param.aim;
 if(value===last||value&&last!==undefined&&Math.abs(value-last)<=Math.max(slack,Math.abs(last)*.005))return;
 param.aim=value;param.setTargetAtTime(value,t,tau);
}

export const RANGE=120; // metres
const FADE=80,HALF=12,AIR=340,LOUD=1.9; // where the end of the range begins to fade, metres that halve the level, speed of sound, and the level against the player's own engine that lets one be heard over it
// From straight behind there is no side to tell the car by, and the player's own engine covers it. So it carries
// further from there, and the own engine steps back for one that follows closely.
const BEHIND={loud:.7,half:12,steep:.2,clear:14},ASIDE=.4;
// The driver's seat has closed windows: the others are quieter and duller in there, and the own engine never steps back for them.
export const CABIN={level:.22,hz:1600},OPEN={level:1,hz:20000};
const SPARE=4; // silent voices kept for the next car of the same kind

/** How `car` hears the engine of `o`: distance, level 0..3, low-pass in Hz, side -1..1, pitch (Doppler),
 *  and 0..1 how closely it follows. */
export function heard(car,o){
 const x=o.x-car.x,z=o.z-car.z,d=Math.hypot(x,z),n=Math.max(d,.01),ux=x/n,uz=z/n;
 const ahead=ux*Math.sin(car.dir)-uz*Math.cos(car.dir),right=ux*Math.cos(car.dir)+uz*Math.sin(car.dir);
 const toward=(c,s)=>s*c.speed*(ux*Math.sin(c.dir)-uz*Math.cos(c.dir));
 const near=clamp(d/4); // side by side the direction means little
 const behind=Math.max(0,-ahead)*near,closing=toward(car,1)+toward(o,-1); // m/s
 return {distance:d,behind,
  level:LOUD*(1+BEHIND.loud*behind)/(1+(d/(HALF+BEHIND.half*behind))**(1.2+BEHIND.steep*behind))*clamp((RANGE-d)/(RANGE-FADE)),
  hz:900+13000/(1+(d/(14+BEHIND.clear*behind))**1.5),
  follows:behind*clamp((60-d)/35)*clamp(1+closing/8), // not one that was just passed
  side:clamp(right*near*.85,-1,1),
  pitch:clamp((AIR+toward(car,1))/(AIR-toward(o,-1)),.75,1.35)};
}

const FAR=220; // metres, a shot carries further than an engine
/** How `car` hears a shot from the exhaust of `o`: level against one of the own car, low-pass in Hz, side, and seconds until it arrives. */
export function shotFrom(car,o){
 const {distance:d,side}=heard(car,o);
 return {level:1.5/(1+(d/22)**1.3)*clamp((FAR-d)/60),hz:900+13000/(1+(d/30)**1.5),side,late:d/AIR};
}

/** Revs, load and boost of a car of which only the speed is known, as an ordinary driver would have them. */
export function guess(spec){
 const {engine:E,gearbox:B,mass,wheel}=spec,cut=(E.limiter?.cut||4750),full=spec.sound.turbo.full,out={rpm:E.idle,load:0,boost:0,gear:0};
 const revs=(v,g)=>v/wheel.radius*B.ratios[g]*B.final*30/Math.PI;
 const pull=rpm=>{const T=E.torque;let i=1;while(i<T.length-1&&T[i][0]<rpm)i++;const [a,b]=[T[i-1],T[i]];return a[1]+(b[1]-a[1])*clamp((rpm-a[0])/(b[0]-a[0]))};
 let last=null,push=0,shift=0,mood=0;
 return (dt,speed)=>{
  const v=Math.abs(speed);
  if(last===null){last=v;while(out.gear<B.ratios.length-1&&revs(v,out.gear)>cut*.6)out.gear++}
  if(dt>0){push+=(clamp((v-last)/dt,-12,12)-push)*(1-Math.exp(-dt/.18));last=v}
  shift=Math.max(0,shift-dt);
  const r=Math.max(E.idle*1.5,revs(v,out.gear)),most=pull(r)*B.ratios[out.gear]*B.final/wheel.radius/mass.kg;
  // What the engine has to do: speed the car up, roll the tyres and push the air away.
  const need=v<.5&&push<.3?0:clamp((push+.15+.0004*v*v)/most);
  mood+=(need-mood)*(1-Math.exp(-dt/(need>mood?.25:1.2))); // nobody changes gear for every lift of the foot
  const up=cut*(.5+.44*mood);
  if(!shift){
   if(out.gear<B.ratios.length-1&&revs(v,out.gear)>up){out.gear++;shift=.22}
   else if(out.gear&&revs(v,out.gear-1)<up*.72){out.gear--;shift=.15}
  }
  const slip=out.gear===0&&need>.2?E.idle+(cut*.4-E.idle)*need:E.idle; // the clutch when pulling away
  const goal=clamp(Math.max(revs(v,out.gear),slip),E.idle,cut),k=t=>1-Math.exp(-dt/t);
  out.rpm+=(goal-out.rpm)*k(.07);
  out.load+=((shift?0:need)-out.load)*k(.06);
  out.boost+=(out.load*full*clamp((out.rpm-1000)/1500)-out.boost)*k(.35);
  return out;
 };
}

const TRAFFIC=['golf','getz','passat','bora'];
/** The spec whose engine is heard, with the parts that change its sound, and a name for it. */
export function voiceOf(o){
 const kind=o.kind||TRAFFIC[(o.look||0)%TRAFFIC.length],spec=specs[kind]||o.spec;
 if(!spec?.sound)return null;
 const parts=[piped(o.tune)&&'straight',o.tune?.kompresors&&'kompresors',blower(o.tune)&&'turbina',o.tune?.konuss&&'konuss'].filter(p=>p&&spec.sound[p]);
 return {key:[kind,...parts].join('+'),spec:parts.length?voiced(spec,...parts):spec,calm:calm(kind,{open:piped(o.tune),cone:!!o.tune?.konuss})};
}

export class Nearby{
 /** `out` is where all of them go, `most` how many are heard at once. `own` is the gain of the player's engine, if it is to step back. */
 constructor(ctx,out,most=pick(2,3,5)){
  const windows=ctx.createGain(),glass=ctx.createBiquadFilter();
  glass.type='lowpass';glass.Q.value=0;glass.frequency.value=glass.frequency.aim=OPEN.hz;windows.gain.value=windows.gain.aim=OPEN.level;
  windows.connect(glass).connect(out);
  Object.assign(this,{ctx,out:windows,glass,most,own:null,on:new Map(),spare:[]});
 }
 make({key,spec,calm}){
  const i=this.spare.findIndex(v=>v.key===key);if(i>=0)return this.spare.splice(i,1)[0];
  const ctx=this.ctx,air=ctx.createBiquadFilter(),gain=ctx.createGain(),pan=ctx.createStereoPanner?.();
  air.type='lowpass';air.Q.value=.5;gain.gain.value=0;
  if(pan)air.connect(pan).connect(gain);else air.connect(gain);
  gain.connect(this.out);
  const voice=new EngineVoice(ctx,air,spec,true);voice.loud(1,calm);
  return {key,spec,air,pan,gain,voice};
 }
 drop(id){
  const v=this.on.get(id);this.on.delete(id);v.voice.toggle(false);glide(v.gain.gain,0,this.ctx.currentTime,.08);
  this.spare.push(v);
  if(this.spare.length>SPARE){const old=this.spare.shift();old.voice.close();setTimeout(()=>old.gain.disconnect(),600)}
 }
 /** Every frame: `car` is the player's, `list` everybody else in the shape of net.others(), `inside` whether he sits behind closed windows. */
 update(dt,car,list,inside=false){
  const t=this.ctx.currentTime,all=[],air=inside?CABIN:OPEN;
  glide(this.out.gain,air.level,t,.08);glide(this.glass.frequency,air.hz,t,.08);
  for(const o of list){
   if(o.ghost)continue;
   const h=heard(car,o);
   // Who is heard already stays a little longer, so that two equally far do not take turns.
   if(h.distance<RANGE)all.push({o,h,rank:h.level*(this.on.has(o.id)?1.25:1)});
  }
  all.sort((a,b)=>b.rank-a.rank);all.length=Math.min(all.length,this.most);
  const chosen=new Map();for(const a of all){const v=voiceOf(a.o);if(v)chosen.set(a.o.id,{...a,v})}
  if(this.own)glide(this.own.gain,inside?1:1-ASIDE*Math.max(0,...[...chosen.values()].map(c=>c.h.follows)),t,.25);
  for(const [id,s] of [...this.on])if(chosen.get(id)?.v.key!==s.key)this.drop(id);
  for(const [id,{o,h,v}] of chosen){
   let s=this.on.get(id);
   if(!s){
    s=this.make(v);this.on.set(id,s);s.source=null;s.guess=guess(s.spec);s.voice.toggle(true);
    s.air.frequency.setValueAtTime(s.air.frequency.aim=h.hz,t);s.pan?.pan.setValueAtTime(s.pan.pan.aim=h.side,t);
   }
   glide(s.gain.gain,h.level,t,.06);glide(s.air.frequency,h.hz,t,.06);if(s.pan)glide(s.pan.pan,h.side,t,.05,.01);
   this.drive(s,dt,o,h.pitch,t);
  }
 }
 drive(s,dt,o,pitch,t){
  const e=o.engine,fresh=s.source!==(e||o.id);
  if(fresh){
   s.source=e||o.id;s.clock=new SimClock();s.held=e?.load||0;
   s.off=1; // a voice from the shelf may have stopped in the middle of a fuel cut
   if(e)e.events.length=0;
  }
  if(!e&&o.revs)return this.follow(s,dt,o.revs,pitch,t+.04,fresh);
  if(!e){
   const g=s.guess(dt,o.speed),edges=s.off?[[t,s.off=0]]:[];
   return s.voice.update(t+.04,g.rpm*pitch,g.load,g.boost,edges);
  }
  s.clock.sync(e.time,t,dt);
  const edges=e.events.splice(0);
  if(!e.cutting)s.held=e.load;
  if(edges.length)s.off=edges[edges.length-1][1];
  else if(s.off&&!e.cutting)edges.push([e.time,s.off=0]);
  s.voice.update(s.clock.at(e.time),e.rpm*pitch,s.held,e.boost,edges.map(([at,off])=>[s.clock.at(at),off]));
 }
 /** Another player, whose revs come over the network a few times a second. The cuts of the fuel are too short for that:
  *  only whether he is on the limiter is sent, and they are beaten out here. `at` is the audio time to be written. */
 follow(s,dt,{rpm,load,cutting},pitch,at,fresh){
  const E=s.spec.engine,{off,on}=E.limiter||{off:.045,on:.035},k=time=>1-Math.exp(-dt/time),edges=[];
  if(fresh||s.rpm===undefined)Object.assign(s,{rpm,load,boost:0,beat:null});
  s.rpm+=(rpm-s.rpm)*k(.05);s.load+=(load-s.load)*k(.05);
  s.boost+=(s.load*s.spec.sound.turbo.full*clamp((s.rpm-1000)/1500)-s.boost)*k(.35);
  if(cutting){
   if(s.beat===null||s.beat<at-.2)s.beat=at; // the first one, or after a page that stood still
   for(;s.beat<=at;s.beat+=s.off?off:on)edges.push([s.beat,s.off=s.off?0:1]);
  }else{s.beat=null;if(s.off)edges.push([at,s.off=0])}
  s.voice.update(at,s.rpm*pitch,s.load,s.boost,edges);
 }
}
