// A car runs into a puddle: the slap of the tyres and a sheet of water to either side, once for the front wheels and once
// for the rear ones. Worked out from the noise that audio.js keeps, so there is no recording to load.
const clamp=v=>Math.min(1,Math.max(0,v)),rand=(a,b)=>a+Math.random()*(b-a);
function rush(ctx,out,noise,t,{type='bandpass',from,to,q=.7,rise=.008,hold=0,fall,level,pan=0}){
 const s=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain(),end=t+rise+hold+fall,side=pan&&ctx.createStereoPanner?.();
 s.buffer=noise;s.loop=true;f.type=type;f.Q.value=q;
 f.frequency.setValueAtTime(from,t);f.frequency.exponentialRampToValueAtTime(to,end);
 g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(level,t+rise);g.gain.setValueAtTime(level,t+rise+hold);g.gain.exponentialRampToValueAtTime(.0001,end);
 s.connect(f).connect(g);
 if(side){side.pan.value=pan;g.connect(side).connect(out)}else g.connect(out);
 s.start(t,rand(0,2));s.stop(end+.02);
}
/** `v` m/s, `deep` 0..1, `long` metres of water. `dull` is heard through closed windows. */
export function plash(ctx,out,noise,time,v,deep,long,dull=false){
 const fast=clamp(v/26),hit=Math.max(.02,deep*(.14+.86*fast**1.2)),high=dull?.45:1;
 for(const [at,share] of [[0,1],[Math.min(.5,2.6/v),.5]]){
  const t=time+at,k=hit*share;
  rush(ctx,out,noise,t,{type:'lowpass',from:520,to:180,fall:.13,level:.75*k});
  for(const pan of [-.55,.55])rush(ctx,out,noise,t+rand(0,.012),{from:(1500+1500*fast)*high,to:750*high,q:.5,rise:.02,hold:Math.min(.25,long/v*.4),fall:.28+.3*fast,level:.62*k,pan});
  if(!dull)rush(ctx,out,noise,t+.03,{type:'highpass',from:4200,to:6500,rise:.04,fall:.3+.35*fast,level:.16*k});
 }
}
