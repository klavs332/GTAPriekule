// A car runs into a puddle, after the way a real one sounds: the first thing is a burst of high tones as the tyres break the
// surface, then the thrown water fills in below it, and all of it sinks for a second. It is noise in six bands, each with a
// curve of its own, so there is no recording to load.
const clamp=v=>Math.min(1,Math.max(0,v));
const TIMES=[0,.03,.06,.1,.16,.24,.34,.46,.6,.8,1,1.25,1.5];
/** Middle of each band in hertz, and its level in decibels at TIMES. */
const BANDS=[
 [270,[-17,-11,-5,-1,-1,-3,-4,-4,-3,-4,-7,-10,-12]],
 [640,[3,-5,-4,0,2,2,2,1,-2,-6,-9,-12,-12]],
 [1270,[-4,-3,3,0,-2,-1,1,2,1,-2,-5,-8,-10]],
 [2550,[-11,-2,-5,-7,-7,-8,-8,-6,-7,-9,-14,-21,-32]],
 [5100,[-13,-10,-14,-15,-18,-22,-22,-18,-16,-15,-16,-23,-35]],
 [10400,[-15,-10,-18,-23,-27,-29,-28,-27,-29,-32,-37,-44,-51]]
];
const spatters=new WeakMap();
/** Two seconds of noise that is a little uneven, as water in the air is, different in either ear. */
function spatter(ctx){
 let b=spatters.get(ctx);if(b)return b;
 const rate=ctx.sampleRate,n=rate*2,step=Math.round(rate*.004);b=ctx.createBuffer(2,n,rate);
 for(let c=0;c<2;c++){const d=b.getChannelData(c);let a=1,next=1;for(let i=0;i<n;i++){if(i%step===0){a=next;next=.55+.9*Math.random()}d[i]=(Math.random()*2-1)*(a+(next-a)*(i%step)/step)}}
 spatters.set(ctx,b);return b;
}
/** `v` m/s, `deep` 0..1, `long` metres of water. `dull` is heard through closed windows. */
export function plash(ctx,out,time,v,deep,long=4,dull=false){
 const fast=clamp(v/26),hit=deep*(.22+.78*fast)*.42,lasts=(.62+.38*fast)*(.85+.04*Math.min(8,long)),src=ctx.createBufferSource();
 src.buffer=spatter(ctx);src.loop=true;let end=time;
 BANDS.forEach(([hz,levels],k)=>{
  if(dull&&k>3)return;
  // Slow wheels hardly break the water: less of the top.
  const add=-(1-fast)*Math.max(0,k-2)*3-(dull?k*4:0),f=ctx.createBiquadFilter(),g=ctx.createGain();
  f.type='bandpass';f.frequency.value=hz;f.Q.value=1.4;g.gain.setValueAtTime(0,time);
  levels.forEach((db,i)=>{const at=time+.008+TIMES[i]*(i>3?lasts:1),l=hit*10**((db+add)/20);i?g.gain.exponentialRampToValueAtTime(l,at):g.gain.linearRampToValueAtTime(l,at)});
  const stop=time+.008+1.5*lasts+.3;g.gain.exponentialRampToValueAtTime(1e-4,stop);end=Math.max(end,stop);
  src.connect(f).connect(g).connect(out);
 });
 src.start(time,Math.random()*1.9);src.stop(end+.02);
}
