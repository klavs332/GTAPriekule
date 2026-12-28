// The car runs through a puddle: one of three recorded splashes, never the same twice in a row.
import one from './pelkes/1.mp3';
import two from './pelkes/2.mp3';
import three from './pelkes/3.mp3';
import {asset} from './stream.js';

// Each clip with its loudest fifth of a second, dB, so that all three sound equally loud.
const CLIPS=[[one,-15.3],[two,-14.1],[three,-14]];
let loading=null,last=-1;
const load=ctx=>Promise.all(CLIPS.map(async([file])=>ctx.decodeAudioData((await asset(file)).slice().buffer)));

/** The wheels run into a puddle at `v` m/s, `deep` 0..1. Duller and quieter `inside` the car. */
export function plash(sound,v,{deep},inside=false){
 const {ctx}=sound,quiet=()=>sound.muted||sound.paused||ctx.state!=='running';
 if(!ctx||quiet())return;
 const asked=ctx.currentTime;
 (loading||=load(ctx).catch(e=>{loading=null;throw e})).then(list=>{
  if(quiet()||ctx.currentTime-asked>.25)return; // the first one came too late: that puddle is behind
  const fast=Math.min(1,v/26),source=ctx.createBufferSource(),tone=ctx.createBiquadFilter(),gain=ctx.createGain();
  let i=Math.random()*list.length|0;if(i===last)i=(i+1)%list.length;last=i;
  source.buffer=list[i];source.playbackRate.value=.94+.08*fast+.05*Math.random();
  tone.type='lowpass';tone.frequency.value=inside?1100:5000+15000*fast;
  // A little below the tyres and the rain at the same speed, so always well below the engine.
  gain.gain.value=10**((-39+6*fast-CLIPS[i][1])/20)*Math.sqrt(Math.min(1,deep))*(inside?.7:1);
  source.connect(tone).connect(gain).connect(sound.events);source.start();
 }).catch(()=>{});
}
