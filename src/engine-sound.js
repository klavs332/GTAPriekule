import {engineCore,engineTimeline} from './engine-core.js';
import {LayerPlayer,renderLayers,loadSamples} from './engine-layers.js';
// Engine voice of one car. Three ways to make the sound, best first:
//  1. recordings, if the car's spec lists them (sound.samples)
//  2. the synthesis live in an AudioWorklet
//  3. the same synthesis rendered to loops, where there is no worklet
//     (plain http:// from another machine, old browsers)

/** True with the straight pipe bought and on the car; `klusais` means the old one is back on. */
export const piped=t=>!!t?.izputejs&&!t.klusais;
/** True with either turbo of the workshop on the car. */
export const blower=t=>!!(t?.turbo||t?.hibrids);
/** The same car with parts that change its voice: `straight` (the pipe), `kompresors`, `turbina` (a turbo on an engine
 *  that left the factory without one) and `konuss` (the open air filter).
 *  Null when its spec knows no such sound. The same parts give the same object. */
const made=new Map();
export function voiced(spec,...parts){
 if(parts.some(p=>!spec.sound[p]))return null;
 if(!made.has(spec))made.set(spec,{});
 const own=made.get(spec),key=parts.join();
 if(!own[key]){
  const {straight,kompresors,turbina,konuss,sadale,...sound}=spec.sound;
  for(const p of parts)for(const [k,v] of Object.entries(spec.sound[p]))sound[k]=v&&typeof v==='object'&&!Array.isArray(v)?{...sound[k],...v}:v;
  // Over an open exhaust a compressor or a turbo has to be louder to be heard as well as before.
  if(parts.includes('straight'))for(const k of ['whine','turbo','valve'])if(sound[k]?.open)sound[k]={...sound[k],level:sound[k].level*sound[k].open};
  // The open pipe does not smooth out the idle of a bigger camshaft.
  if(parts.includes('sadale'))for(const k of ['idleFuel','uneven'])if(sadale[k])sound[k]=typeof sadale[k]==='object'?{...sound[k],...sadale[k]}:sadale[k];
  // Without the filter box everything on the inlet side is louder too: `louder` says how many times.
  if(sound.louder){for(const [k,n] of Object.entries(sound.louder))if(sound[k]!==undefined)sound[k]=typeof sound[k]==='object'?{...sound[k],level:sound[k].level*n}:sound[k]*n;delete sound.louder}
  own[key]={...spec,sound};
 }
 return own[key];
}
export const straight=spec=>voiced(spec,'straight');

/** Simulation time to audio time. Physics comes in bursts, sound must not. */
export class SimClock{
 constructor(){this.offset=null;this.frame=.016}
 sync(sim,now,dt){
  this.frame+=(Math.min(.1,dt)-this.frame)*.05;
  const goal=now+.03+this.frame-sim,off=goal-this.offset;
  // Follow slowly; jump only after a pause or a long stall.
  if(this.offset===null||Math.abs(off)>.12)this.offset=goal;else this.offset+=off*(1-Math.exp(-dt/.6));
 }
 at(sim){return sim+this.offset}
}

// Runs inside the worklet, as text: nothing from this module is visible there.
function processor(core,timeline){
 registerProcessor('diesel',class extends AudioWorkletProcessor{
  constructor(options){
   super();const T=options.processorOptions.sound.turbo,level=T.level;
   this.line=timeline(core(sampleRate,options.processorOptions));this.on=true;
   this.port.onmessage=({data})=>{
    if(data.on!==undefined)this.on=data.on;
    if(data.end)this.over=true;
    if(data.loud){T.level=level*data.loud;T.boosted=data.loud;T.calm=data.calm||1} // the core reads them anew for every block
    if(data.point)this.line.point(data.point);
    if(data.edges)for(const e of data.edges)this.line.edge(e);
   };
  }
  process(_,[out]){if(this.on)this.line.render(out[0],out[0].length,currentTime);return !this.over}
 });
}
export const workletSource=()=>`(${processor})(${engineCore},${engineTimeline})`;

const modules=new WeakMap();
/** True once the worklet code is loaded in this context, false if it cannot be. */
function worklet(ctx){
 if(!modules.has(ctx))modules.set(ctx,(async()=>{
  if(!ctx.audioWorklet||!globalThis.AudioWorkletNode)return false;
  const code=workletSource(),blob=URL.createObjectURL(new Blob([code],{type:'text/javascript'}));
  // Chrome refuses the blob on file://, where a data: address works.
  try{
   for(const url of [blob,'data:text/javascript;charset=utf-8,'+encodeURIComponent(code)]){
    const ok=await Promise.race([ctx.audioWorklet.addModule(url).then(()=>true,()=>false),new Promise(r=>setTimeout(r,3000,null))]);
    if(ok)return true;
    if(ok===null)return false; // no answer at all: do not wait again
   }
  }finally{URL.revokeObjectURL(blob)}
  return false;
 })());
 return modules.get(ctx);
}

export class EngineVoice{
 /** `light`: where there is no worklet, a few loops are enough for a car that is not the player's. */
 constructor(ctx,out,spec,light=false){
  this.light=light;this.ctx=ctx;this.spec=spec;this.on=false;this.mode='starting';this.last=null;this.level=1;this.calm=1;
  this.gain=ctx.createGain();this.gain.gain.value=0;this.gain.connect(out);
  this.ready=this.start();
 }
 async start(){
  const list=this.spec.sound.samples;
  if(list?.length)loadSamples(this.ctx,list).then(set=>{this.play(set);this.drop();this.mode='samples'}).catch(e=>console.warn('Engine samples:',e.message));
  if(await worklet(this.ctx)){
   if(this.mode!=='starting')return;
   try{
    const {id,engine,sound}=this.spec;
    const node=new AudioWorkletNode(this.ctx,'diesel',{numberOfInputs:0,outputChannelCount:[1],processorOptions:{id,engine:{idle:engine.idle,cylinders:engine.cylinders},sound:{...sound,samples:null}}});
    node.onprocessorerror=()=>{if(this.node){this.drop();this.loops()}};
    node.connect(this.gain);this.node=node;this.mode='worklet';
    if(!this.on)node.port.postMessage({on:false});
    if(this.level!==1||this.calm!==1)node.port.postMessage(this.volume());
    if(this.last)node.port.postMessage({point:this.last});
    return;
   }catch{ /* fall through to the loops */ }
  }
  if(this.mode==='starting')await this.loops();
 }
 // First a few loops to have an engine at once, then the full set.
 async loops(){
  this.mode='loops';
  for(const full of this.light?[false]:[false,true]){
   const set=await renderLayers(this.ctx,this.spec,full);
   if(this.mode!=='loops')return;
   this.play(set);
  }
 }
 play(set){
  this.set=set;const old=this.player;
  this.player=this.on?new LayerPlayer(this.ctx,this.gain,this.spec,set,this.last?.[1]):null;
  if(this.player){this.player.loud=this.level;this.player.calm=this.calm}
  if(this.player&&this.last)this.player.update(...this.last);
  old?.stop();
 }
 drop(){this.node?.disconnect();this.node?.port.postMessage({on:false,end:true});this.node=null}
 /** Never needed again. */
 close(){this.toggle(false);clearTimeout(this.timer);this.mode='closed';this.drop();this.player?.stop();this.player=null;setTimeout(()=>this.gain.disconnect(),600)}
 volume(){return this.calm===1?{loud:this.level}:{loud:this.level,calm:this.calm}}
 /** Turbo whistle and compressor whine against the stock car, 1 = as it left the factory. `calm` turns down the
  *  whistle alone, see turbo-balance.js. */
 loud(level,calm=this.calm){
  if(level===this.level&&calm===this.calm)return;
  this.level=level;this.calm=calm;this.node?.port.postMessage(this.volume());if(this.player){this.player.loud=level;this.player.calm=calm}
 }
 /** Fades in or out; a silent voice costs nothing. */
 toggle(on){
  if(on===this.on)return;
  this.on=on;const t=this.ctx.currentTime;clearTimeout(this.timer);
  this.gain.gain.cancelScheduledValues(t);this.gain.gain.setTargetAtTime(on?1:0,t,.05);
  if(on){this.node?.port.postMessage({on:true});if(this.set&&!this.player)this.play(this.set)}
  else this.timer=setTimeout(()=>{this.node?.port.postMessage({on:false});this.player?.stop();this.player=null},400);
 }
 /** State of car.engine for audio time `at`, and the fuel-cut edges before it. */
 update(at,rpm,load,boost,edges){
  this.last=[at,rpm,load,boost];
  if(this.node)this.node.port.postMessage({point:this.last,edges});
  else if(this.player){for(const [t,off] of edges)this.player.edge(t,off);this.player.update(at,rpm,load,boost)}
 }
}
