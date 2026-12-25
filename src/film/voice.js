// The mouth of an actor, worked out from the sounds of a recorded line. `_` is silence.
// jaw, round, wide, tongue, then how much it insists on its jaw and on its lips against its neighbours
const shapes={_:[0,0,0,0,1,1],a:[.6,0,.15,0,1,1],'ā':[.78,0,.18,0,1.2,1.2],e:[.42,0,.45,.1,1,1],'ē':[.5,0,.55,.1,1.2,1.2],i:[.18,0,.7,.15,1,1],'ī':[.2,0,.8,.15,1.2,1.2],
 u:[.2,.85,0,0,1,1.2],'ū':[.22,.95,0,0,1.2,1.4],o:[.42,.6,0,0,1,1.1],j:[.14,0,.5,.3,.8,.6],r:[.22,0,.1,.6,.5,.2],l:[.22,0,.1,.9,.5,.2],n:[.16,0,.1,.9,.6,.2],
 t:[.1,0,.1,.85,.9,.2],d:[.12,0,.1,.85,.9,.2],k:[.2,0,.1,0,.4,.15],g:[.2,0,.1,0,.4,.15],s:[.05,0,.35,.35,1.3,.4],z:[.06,0,.35,.35,1.3,.4],c:[.05,0,.35,.6,1.3,.4],
 'š':[.09,.45,0,.2,1.2,.8],'ž':[.1,.45,0,.2,1.2,.8],'č':[.08,.45,0,.5,1.2,.8],'ņ':[.16,0,.35,.7,.6,.4],'ļ':[.2,0,.35,.7,.6,.4],'ķ':[.15,0,.4,.5,.6,.4],'ģ':[.15,0,.4,.5,.6,.4],
 v:[.1,0,.05,0,1,.4],f:[.1,0,.05,0,1,.4],m:[0,0,0,0,1.2,.3],b:[0,0,0,0,1.2,.3],p:[0,0,0,0,1.2,.3]};
const LEAD=.03,SOFT=.05,PRESS=.055,HOLD=.06; // the mouth is ahead of the sound; blur to the neighbours; closing time; shortest closure
const smooth=x=>x<=0?0:x>=1?1:x*x*(3-2*x);
/**
 * `speech` [{t,end,who,clip}], `spoken` {clip:[how far the jaw goes, 'a.05 l.2 ...' each sound with its second in the clip]}.
 * Returns mouth(who,t): weights 0..1 for face() of actors.js.
 */
export function mouths(speech,spoken){
 const tracks=speech.filter(l=>spoken[l.clip]).map(l=>{
  const [open,text]=spoken[l.clip],list=text.split(' ').map(p=>({s:shapes[p[0]],k:p[0],a:l.t+ +p.slice(1)}));
  list.unshift({s:shapes._,k:'_',a:l.t-.3});list.forEach((p,i)=>p.b=list[i+1]?.a??l.end+.3);
  const lips=set=>list.filter(p=>set.includes(p.k)).map(p=>{const m=(p.a+p.b)/2,h=Math.max(p.b-p.a,HOLD)/2;return [m-h,m+h]});
  return {who:l.who,open,list,from:list[0].a,to:list.at(-1).b,shut:lips('mbp'),bite:lips('vf')};
 });
 /** 1 while the lips have to be there, with a soft way in and out. */
 const touch=(list,t)=>list.reduce((v,[a,b])=>Math.max(v,Math.min(smooth((t-a)/PRESS+1),smooth((b-t)/PRESS+1))),0);
 function mouth(who,t){
  const out={jaw:0,closed:0,round:0,wide:0,bite:0,tongue:0},k=tracks.find(k=>k.who===who&&t>k.from&&t<k.to);if(!k)return out;
  let jaw=0,round=0,wide=0,tongue=0,J=0,L=0,W=0;
  for(const {s,a,b} of k.list){
   const d=Math.max(a-t-LEAD,t+LEAD-b,0)/SOFT;if(d>3)continue;
   const w=Math.exp(-d*d*1.6),j=w*s[4],l=w*s[5];jaw+=j*s[0];J+=j;round+=l*s[1];wide+=l*s[2];L+=l;tongue+=w*s[3];W+=w;
  }
  const shut=touch(k.shut,t),bite=touch(k.bite,t)*(1-shut),free=1-shut;
  out.closed=shut;out.bite=.9*bite;out.jaw=k.open*jaw/J*free*(1-.6*bite);out.round=round/L*(1-.6*shut)*(1-.6*bite);out.wide=(.6+.4*k.open)*wide/L*(1-.7*shut)*(1-.6*bite);out.tongue=tongue/W*free;
  return out;
 }
 return mouth;
}
