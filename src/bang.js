// One explosion in the exhaust as samples, no Web Audio here. A dry click of noise sounds like popcorn;
// what makes it a shot is the pressure wave that shakes the whole pipe, the hot gas that roars after it
// and the grumble of what is left burning on its way out.
export function bang(rate=24000,random=Math.random){
 const n=Math.round(rate*.75),out=new Float32Array(n),noise=()=>random()*2-1,TAU=2*Math.PI,size=.92+.16*random();
 // The pipe rings low: [Hz, seconds to die away, level].
 const rings=[[54,.17,1],[83,.14,.95],[127,.10,.75],[205,.065,.5],[345,.04,.32]].map(([hz,fall,level])=>({hz:hz*size*(.96+.08*random()),fall,level,turn:0}));
 // Two or three weaker bursts chase the first one, each softer and duller.
 const chase=[{at:0,force:1,fall:.030}];for(let i=0,at=0;i<2+Math.round(random());i++)chase.push({at:at+=.045+.055*random(),force:.42*.7**i*(.8+.4*random()),fall:.045+.02*random()});
 let a=0,b=0,c=0,rough=0,top=0;
 for(let i=0;i<n;i++){
  const t=i/rate,w=noise();let blast=0,tone=0;
  for(const q of chase)if(t>=q.at)blast+=q.force*Math.min(1,(t-q.at)/.0015)*Math.exp(-(t-q.at)/q.fall);
  // The roar loses its brightness as the gas cools.
  const k=1-Math.exp(-TAU*(210+2700*Math.exp(-t/.028))/rate);a+=(w-a)*k;b+=(a-b)*k;
  rough+=(noise()-rough)*(1-Math.exp(-TAU*38/rate));c+=(w-c)*(1-Math.exp(-TAU*170/rate));
  for(const r of rings){r.turn+=TAU*r.hz*(1+.55*Math.exp(-t/.022))/rate;tone+=r.level*Math.sin(r.turn)*Math.exp(-t/r.fall)}
  const tail=c*(1+9*rough)*Math.min(1,t/.03)*Math.exp(-t/.17);
  // Overdriven at first, as loud things are.
  out[i]=Math.tanh(1.5*(.85*tone*Math.min(1,t/.0012)+3.4*b*blast+1.5*tail))*Math.min(1,(n-i)/(rate*.08));
  top=Math.max(top,Math.abs(out[i]));
 }
 for(let i=0;i<n;i++)out[i]/=top;
 return out;
}
