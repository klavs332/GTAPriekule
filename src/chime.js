// The sign that a lamp in the speedometer has come on, and when it is given. The lamps are in condition.js.
const bell=(hz,at,level=1)=>({at,length:1.5,level,parts:[[hz,1,.42],[hz*2,.34,.27],[hz*2.76,.13,.15],[hz*5.4,.05,.045]]}); // Hz, share, seconds to a third
const beep=at=>({at,length:.095,level:.62,parts:[[1760,1],[3520,.16],[5280,.07]]}); // as loud from start to end
// A warm one from the speakers of the doors: a soft start, little on top, and two strings a hair apart that make it swim.
// After the character of the gong in BMWs from the E90 on, by ear and memory: no recording, and the notes are a guess.
const warm=(hz,at=0,level=1,length=1.9)=>({at,length,level,attack:.009,parts:[[hz*.9985,.55,.5],[hz*1.0015,.55,.46],[hz*2,.3,.3],[hz*3,.1,.16],[hz*4.02,.035,.07]]});
/** To choose from, made for the game. */
export const chimes={
 gongs:{name:'Gongs',notes:[bell(587.33,0)]},
 pikstieni:{name:'Trīs pīkstieni',notes:[beep(0),beep(.17),beep(.34)]},
 dingdong:{name:'Ding-dong',notes:[bell(783.99,0,.8),bell(587.33,.3)]},
 silts:{name:'Silts gongs',notes:[warm(523.25)]},
 divi:{name:'Silts gongs divreiz',notes:[warm(523.25,0,.9,1.4),warm(523.25,.55,.9,1.4)]},
 akords:{name:'Silts divskanis',notes:[warm(659.25,0,.75),warm(523.25,.045,.75)]}
};
export const CHIME='silts';
/** The samples of one, up to 1 at the loudest. */
export function chiming(rate,kind=CHIME){
 const {notes}=chimes[kind],wave=new Float32Array(Math.ceil(Math.max(...notes.map(n=>n.at+n.length))*rate));
 for(const {at,length,level,attack=.004,parts} of notes){
  const from=Math.round(at*rate),n=Math.floor(length*rate);
  for(let i=0;i<n&&from+i<wave.length;i++){
   const t=i/rate,edge=Math.min(1,t/attack,(length-t)/.012);let x=0;
   for(const [hz,share,fade] of parts)x+=share*Math.sin(2*Math.PI*hz*t)*(fade?Math.exp(-t/fade):1);
   wave[from+i]+=x*level*edge;
  }
 }
 const top=wave.reduce((m,x)=>Math.max(m,Math.abs(x)),0),peak=Math.max(...notes.map(n=>n.level));
 return wave.map(x=>x/top*peak);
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
