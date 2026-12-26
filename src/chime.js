// The sign that a lamp in the speedometer has come on, and when it is given. The lamps are in condition.js.
// After the gong of BMWs from the E90 on: three pure tones run up into a chord of D major, swim together and die away.
// The figures are measured, the samples are made here. {hz, from: seconds, level: share}
const tones=[{hz:366,from:0,level:.68},{hz:441,from:.035,level:.93},{hz:593,from:.07,level:1}];
const FADE=.4,SWELL={hz:3.63,depth:.31,top:.133},LENGTH=1.95; // seconds to a third; the slow waves, the first at its height after `top`
/** The samples of the chime, up to 1 at the loudest. */
export function chiming(rate){
 const wave=new Float32Array(Math.ceil(LENGTH*rate));
 for(let i=0;i<wave.length;i++){
  const t=i/rate,all=Math.exp(-t/FADE)*(1+SWELL.depth*Math.cos(2*Math.PI*SWELL.hz*(t-SWELL.top)))*Math.min(1,(LENGTH-t)/.12);
  for(const {hz,from,level} of tones)if(t>from)wave[i]+=all*level*Math.min(1,(t-from)/.012)*Math.sin(2*Math.PI*hz*(t-from));
 }
 const top=wave.reduce((m,x)=>Math.max(m,Math.abs(x)),0);
 return wave.map(x=>x/top);
}

/** Milliseconds: faults this close together are one event and the first crunch is over, no second sign so soon after,
 *  and how long a lamp must be out before it is news again: one on the brink comes and goes. */
const GATHER=400,QUIET=2500,OUT=20000;
/** Asked at every paint with the lit lamps {id,bad}: true once when it is time for the sign. */
export function warner(){
 let car=null,heard=new Map(),due=0,quiet=0;
 return (kind,list,now)=>{
  const fresh=kind!==car;if(fresh){car=kind;heard=new Map();due=0} // what is wrong with another car is no news
  let news=false;
  for(const {id,bad} of list){
   const h=heard.get(id);
   if(!h||bad&&!h.bad){news=true;heard.set(id,{bad,at:now})}else h.at=now;
  }
  for(const [id,h] of heard)if(now-h.at>OUT)heard.delete(id);
  if(news&&!fresh&&!due&&now>=quiet)due=now+GATHER;
  if(!due||now<due)return false;
  due=0;quiet=now+QUIET;return true;
 };
}
