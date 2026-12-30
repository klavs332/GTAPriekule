import {engineCore} from './engine-core.js';
// Plays an engine from loops at fixed engine speeds: neighbours are crossfaded and
// slightly retuned. The loops are either rendered from the synthesis or recordings.
//
// To use recordings, fill `samples` in the sound block of the car's spec, e.g.
//   samples:[{url:'...',rpm:850,load:0},{url:'...',rpm:2000,load:1},{url:'...',rpm:2000,load:0}, ...]
//   url   anything fetch() accepts. The game is one file, so inline them: import the
//         file and give esbuild loader:{'.mp3':'dataurl'} in tools/build.mjs
//   rpm   engine speed in the recording; it must be steady and the file must loop
//   load  0 = foot off, 1 = full throttle, anything between also works
//   gain  optional level, start/end optional loop points in seconds
// Two or more speeds for load 0 and for load 1 are enough to begin with. The whistle,
// fuel cut and boost release still come from the synthesis on top. If a file fails to
// load, the synthesis keeps running.

const RATE=32000,wait=()=>new Promise(r=>setTimeout(r));

export async function loadSamples(ctx,list){
 const layers=await Promise.all(list.map(async({url,rpm,load=1,gain=1,start=0,end=0})=>{
  const res=await fetch(url);if(!res.ok)throw new Error(url+' '+res.status);
  const data=await res.arrayBuffer();
  // The callback form is the one every Safari understands.
  const buffer=await new Promise((yes,no)=>ctx.decodeAudioData(data,yes,no));
  return {buffer,rpm,load,gain,start,end:end||buffer.duration};
 }));
 return {layers,recorded:true};
}

// The pipe answers later in the stroke the faster the engine turns, so neighbouring
// loops would partly cancel in a crossfade. One averaged work cycle of each shows how
// far to turn a loop to agree with those already placed.
const STEPS=192;
function average(wave,lap){
 const c=new Float32Array(STEPS);let power=0;
 for(let i=0;i<wave.length;i++)c[(i%lap)/lap*STEPS|0]+=wave[i];
 for(const v of c)power+=v*v;
 return c.map(v=>v/Math.sqrt(power||1));
}
function turnTo(cycle,others){
 let best=-Infinity,turn=0;
 for(let k=0;k<STEPS;k++){
  let sum=0;for(const o of others)for(let i=0;i<STEPS;i++)sum+=o[i]*cycle[(i+k)%STEPS];
  if(sum>best){best=sum;turn=k}
 }
 return turn;
}

/** Renders seamless loops in slices of a few milliseconds, so no frame is lost. */
export async function renderLayers(ctx,spec,full=true,slice=4){
 const {idle,limiter}=spec.engine,layers=[],plan=[],top=(limiter?.cut||4750)*.99;
 if(full){
  const n=7;
  for(let i=0;i<n;i++){const rpm=idle*(top/idle)**(i/(n-1));for(const load of i?[0,.2,1]:[0,1])plan.push([rpm,load])}
 }else plan.push([idle,0],[2100,.2],[2100,1]);
 let mark=performance.now();
 const run=async(core,out,from=0)=>{
  for(let at=from;at<out.length;at+=128){
   core.render(out,at,Math.min(128,out.length-at));
   if(performance.now()-mark>slice){await wait();mark=performance.now()}
  }
 };
 const loop=async(core,length,blend)=>{
  await run(core,new Float32Array(RATE*.35));core.reset();
  await run(core,new Float32Array(Math.round(RATE*.25/core.lap)*core.lap));
  const raw=new Float32Array(length+blend);await run(core,raw);
  // Tail over head: the seam falls on the same crank angle.
  for(let i=0;i<blend;i++){const k=i/blend;raw[i]=raw[i]*k+raw[length+i]*(1-k)}
  return raw.subarray(0,length);
 };
 for(const [near,load] of plan){
  const core=engineCore(RATE,spec);core.turbo=0;
  // A whole number of samples per two turns keeps all loops in step.
  core.lap=Math.round(120*RATE/near);
  const rpm=120*RATE/core.lap,cycles=Math.ceil((near<1400?2.2:1.3)*RATE/core.lap);
  Object.assign(core.want,{rpm,load,boost:load*spec.sound.turbo.full,fuel:1});
  const wave=await loop(core,cycles*core.lap,Math.round(RATE*.03)),length=wave.length,cycle=average(wave,core.lap);
  const others=layers.filter((l,i)=>l.rpm===rpm||(l.load===load&&!layers.slice(i+1).some(m=>m.load===load))).map(l=>l.cycle);
  const turn=turnTo(cycle,others),cut=Math.round(turn*core.lap/STEPS),buffer=ctx.createBuffer(1,length,RATE),data=buffer.getChannelData(0);
  data.set(wave.subarray(cut));data.set(wave.subarray(0,cut),length-cut);
  layers.push({buffer,rpm,load,gain:1,start:0,end:buffer.duration,cycle:cycle.map((_,i)=>cycle[(i+turn)%STEPS])});
 }
 return {layers};
}

let hush=null; // noise for the boost release and whistle, shared by all players
function noiseBuffer(ctx){
 if(hush?.ctx===ctx)return hush.buffer;
 const buffer=ctx.createBuffer(1,RATE*3,RATE),d=buffer.getChannelData(0);
 for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
 hush={ctx,buffer};return buffer;
}

export class LayerPlayer{
 constructor(ctx,out,spec,{layers,recorded},rpm=spec.engine.idle){
  this.ctx=ctx;this.spec=spec;this.power=recorded?.5:.9;this.stamp=null;this.loud=1;this.calm=1;
  const node=(value,to)=>{const g=ctx.createGain();g.gain.value=value;g.connect(to);return g};
  this.out=node(0,out);this.gate=node(1,this.out);this.anti=node(0,this.out);
  // Pulling loops run through the fuel gate; while it is shut the coasting ones step in.
  const loads=[...new Set(layers.map(l=>l.load))].sort((a,b)=>a-b),t=ctx.currentTime+.02;
  this.sources=[];
  this.groups=loads.map((load,i)=>{
   const bus=node(0,i?this.gate:this.out),fill=i?null:node(0,this.anti);
   const list=layers.filter(l=>l.load===load).sort((a,b)=>a.rpm-b.rpm).map(l=>{
    const src=ctx.createBufferSource(),gain=node(0,bus);if(fill)gain.connect(fill);
    src.buffer=l.buffer;src.loop=true;src.playbackRate.value=rpm/l.rpm; // in step from the first sample
    src.loopStart=l.start;src.loopEnd=l.end;src.connect(gain);src.start(t,l.start);this.sources.push(src);
    return {rpm:l.rpm,level:l.gain,rate:src.playbackRate,gain:gain.gain};
   });
   return {load,list,bus:bus.gain,fill:fill?.gain};
  });
  // Turbo: the numbers come from the synthesis, the sound from filtered noise.
  this.core=engineCore(RATE,spec);
  const air=(q)=>{
   const src=ctx.createBufferSource(),f=ctx.createBiquadFilter(),gain=node(0,this.out);src.buffer=noiseBuffer(ctx);src.loop=true;
   f.type='bandpass';f.Q.value=q;src.connect(f).connect(gain);src.start(t,Math.random()*2);this.sources.push(src);return {hz:f.frequency,gain:gain.gain};
  };
  const T=spec.sound.turbo;
  this.tones=(T.jet?.tones||[[1,1]]).map(([times,level])=>{
   const osc=ctx.createOscillator(),tone=node(0,this.out);osc.connect(tone);osc.start(t);this.sources.push(osc);return {times,level,hz:osc.frequency,gain:tone.gain};
  });
  this.whistle=air(1/T.width);this.sigh=air(1.2);this.roar=T.jet?air(.9):null;
  // The belt-driven compressor: its tones, geared to the crank.
  const W=spec.sound.whine;
  this.whine=W?W.tones.map(([times,level])=>{
   const o=ctx.createOscillator(),gain=node(0,this.out);o.frequency.value=W.ratio*rpm/60*times;o.connect(gain);o.start(t);this.sources.push(o);
   return {level,times:W.ratio/60*times,hz:o.frequency,gain:gain.gain};
  }):[];
  this.out.gain.setTargetAtTime(1,t,.03);
 }
 edge(time,off){
  const t=Math.max(time,this.ctx.currentTime);
  this.gate.gain.setTargetAtTime(off?0:1,t,.004);this.anti.gain.setTargetAtTime(off?1:0,t,.004);
 }
 update(at,rpm,load,boost){
  const t=Math.max(at,this.ctx.currentTime),set=(p,v,tau=.022)=>p.setTargetAtTime(v,t,tau);
  const share=(list,x,key)=>{ // neighbours of x and how far between them
   let i=0;while(i<list.length-2&&x>list[i+1][key])i++;
   const a=list[i],b=list[i+1];return [i,b?Math.min(1,Math.max(0,(x-a[key])/(b[key]-a[key]))):0];
  };
  const [g,mix]=share(this.groups,load,'load');
  this.groups.forEach((group,i)=>{
   const w=(i===g?1-mix:i===g+1?mix:0)*Math.max(1,load); // over 1: a tuned engine pulls harder
   set(group.bus,w);if(group.fill)set(group.fill,Math.max(0,1-w));
   const [k,x]=share(group.list,rpm,'rpm');
   group.list.forEach((l,j)=>{set(l.rate,rpm/l.rpm);set(l.gain,(j===k?1-x:j===k+1?x:0)**this.power*l.level)});
  });
  const c=this.core,dt=this.stamp===null?.05:Math.min(.1,Math.max(0,at-this.stamp));this.stamp=at;
  c.want.rpm=rpm;c.want.load=load;c.want.boost=boost;
  const s=c.peek(dt*RATE),T=this.spec.sound.turbo,hz=s.hz*(1+.006*(Math.random()-.5)),loud=(T.jet?Math.min(this.loud,T.jet.most/T.level):this.loud)*this.calm;
  set(this.whistle.hz,s.hz);set(this.whistle.gain,s.whistle*T.air/T.width*loud);
  for(const o of this.tones){set(o.hz,hz*o.times,.05);set(o.gain,s.whistle*T.tone*o.level*loud)}
  if(this.roar){set(this.roar.hz,s.low);set(this.roar.gain,s.whistle*s.roar*loud)}
  for(const w of this.whine){set(w.hz,rpm*w.times);set(w.gain,s.whine*w.level*this.loud)}
  set(this.sigh.hz,s.air);set(this.sigh.gain,s.sigh*1.6);
 }
 stop(){
  const t=this.ctx.currentTime,out=this.out;out.gain.cancelScheduledValues(t);out.gain.setTargetAtTime(0,t,.03);
  for(const s of this.sources)s.stop(t+.3);
  setTimeout(()=>out.disconnect(),500);
 }
}
