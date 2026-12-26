// One explosion in the exhaust as samples, no Web Audio here. A bare click of noise sounds like popcorn and
// long low tones sound like a drum in a barrel. A shot is in between: a hard crack, then a rasping body of hot gas
// in the middle of the range that dies away within a fifth of a second, with only a little weight under it.
/** The samples at once. */
export function bang(...a){const work=banging(...a);let r;while(!(r=work.next()).done);return r.value}
/** The same a piece at a time, for the time between two frames. */
export function*banging(rate=24000,random=Math.random){
 const n=Math.round(rate*.42),out=new Float32Array(n),noise=()=>random()*2-1,TAU=2*Math.PI,size=.92+.16*random();
 // The pipe answers shortly and out of tune, so that it never hums: [Hz, seconds to die away, level].
 const rings=[[176,.036,.62],[297,.032,.72],[518,.024,.55],[883,.014,.34]].map(([hz,fall,level])=>({hz:hz*size*(.95+.10*random()),fall,level,turn:0}));
 // One or two weaker cracks chase the first one.
 const chase=[{at:0,force:1,fall:.044}];for(let i=0,at=0;i<1+Math.round(random());i++)chase.push({at:at+=.028+.030*random(),force:.46*.6**i*(.8+.4*random()),fall:.026+.012*random()});
 let a=0,b=0,rough=0,low=0,low2=0,top=0;const thin=1-Math.exp(-TAU*95/rate);
 for(let i=0;i<n;i++){
  if(i%512===511)yield;
  const t=i/rate,w=noise();let blast=0,tone=0;
  for(const q of chase)if(t>=q.at)blast+=q.force*Math.min(1,(t-q.at)/.0006)*Math.exp(-(t-q.at)/q.fall);
  // The gas loses its brightness as it cools, but never gets dull.
  const k=1-Math.exp(-TAU*(750+2700*Math.exp(-t/.030))/rate);a+=(w-a)*k;b+=(a-b)*k;
  rough+=(noise()-rough)*(1-Math.exp(-TAU*70/rate));
  for(const r of rings){r.turn+=TAU*r.hz*(1+.4*Math.exp(-t/.010))/rate;tone+=r.level*Math.sin(r.turn)*Math.exp(-t/r.fall)}
  const rasp=b*(1+7*rough)*Math.min(1,t/.015)*Math.exp(-t/.095);
  // Overdriven at first, as loud things are. What booms below the pipe is taken out twice over.
  let x=Math.tanh(1.6*(.8*tone*Math.min(1,t/.0006)+2.9*b*blast+1.3*rasp));
  low+=(x-low)*thin;x-=low;low2+=(x-low2)*thin;x-=low2;
  out[i]=x*Math.min(1,(n-i)/(rate*.06));top=Math.max(top,Math.abs(out[i]));
 }
 for(let i=0;i<n;i++)out[i]/=top;
 return out;
}
