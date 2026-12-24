import {clamp} from './height.js';
import {fuelPrice} from './places.js';
import {bmw} from './spec-bmw.js';
import {golf} from './spec-golf.js';
import {parts,remap,stock,tanks,tuned,burn} from './tuning.js';
import {gatis,pick} from './dialogue.js';
// The career without any drawing: money, races won, and the state of each car.
const specs={bmw,golf};
export const START=250,DIESEL=fuelPrice,CREDIT=10,REPAIR=3; // euros; per litre; litres; per lost per cent
export const DAY=1440; // seconds of driving in one day of the game
/**
 * The bosses come in this order, each opened by the one before. Night races run only in
 * the dark and open along the way (`after` = bosses beaten). `prize` is paid once,
 * `again` for every later win and `lost` for turning up.
 */
export const events=[
 {id:'eduards',boss:true,name:'Eduards',car:'BMW E91',level:'Viegls',talk:'eduards',prize:600,again:220,lost:60},
 {id:'dubults',boss:true,name:'Ēriks un Tomass',car:'BMW E91 un melns BMW E46 universālis',level:'Vidējs · jāapdzen abi',talk:'dubults',prize:1000,again:350,lost:90},
 {id:'klavs',boss:true,name:'Klāvs',car:'BMW E46',level:'Grūts',talk:'klavs',prize:1500,again:500,lost:120},
 {id:'gatis',boss:true,name:'Gatis',car:'Golf 4 1.9 TDI',level:'Ļoti grūts',talk:'gatis',prize:4000,again:900,lost:150},
 {id:'nakts1',name:'Pusnakts pa centru',car:'Vietējie',level:'Nakts · nelegāli',talk:'nakts',after:0,prize:350,again:250,lost:40},
 {id:'nakts2',name:'Klusā iela vairs nav klusa',car:'Vietējie',level:'Nakts · nelegāli',talk:'nakts',after:1,prize:550,again:380,lost:60},
 {id:'nakts3',name:'Pēdējais dīzelis',car:'Vietējie',level:'Nakts · nelegāli',talk:'nakts',after:3,prize:900,again:600,lost:90}
];
// A drift on snow pays one euro for this many points, `DRIFT.most` at the best. What was
// earned today counts against it, so a whole day of sliding stays below `DRIFT.day`.
export const DRIFT={points:70,most:30,day:150};
const ladder=events.filter(e=>e.boss);
const number=(v,low,high,other)=>typeof v==='number'&&Number.isFinite(v)?clamp(v,low,high):other;

const whole=(v,high)=>Number.isInteger(v)&&v>=0&&v<=high;
/** A stored dyno run {ps,nm,points:[[rpm,kw,nm]]}, or null when anything in it is off. */
function sheet(r){
 const p=r?.points;
 if(!whole(r?.ps,2000)||!whole(r.nm,5000)||!Array.isArray(p)||p.length<2||p.length>60)return null;
 if(!p.every((q,i)=>Array.isArray(q)&&q.length===3&&whole(q[0],10000)&&whole(q[1],2000)&&whole(q[2],5000)&&(!i||q[0]>p[i-1][0])))return null;
 return {ps:r.ps,nm:r.nm,points:p.map(q=>[...q])};
}

/** `saved` is the text from storage, `save` stores a new one, `random` is for the tests. */
export function career({saved=null,save=()=>{},random=Math.random}={}){
 let old={};try{old=JSON.parse(saved)||{}}catch{}
 const s={
  money:Math.round(number(old.money,0,1e7,START)),beaten:Math.floor(number(old.beaten,0,ladder.length,0)),
  wins:{},best:{},cars:{},hour:number(old.hour,0,23.999,10),
  // Gatis: seconds until he has time again, his mood, and whether he sent someone away last.
  drift:number(old.drift,0,DRIFT.day,0), // euros earned by drifting today
  busy:number(old.busy,0,300,0),mood:number(old.mood,0,1,random()),refused:old.refused===true
 };
 for(const e of events){
  s.wins[e.id]=Math.floor(number(old.wins?.[e.id],0,1e6,0));
  const best=number(old.best?.[e.id],1,36000,0);if(best)s.best[e.id]=best;
 }
 for(const id in tanks){
  const o=old.cars?.[id]||{};
  s.cars[id]={turbo:o.turbo===true,sprauslas:o.sprauslas===true,ecu:Math.round(number(o.ecu,0,remap.high,0)),
   izputejs:id===parts.izputejs.only&&o.izputejs===true,klusais:o.klusais===true,
   fuel:number(o.fuel,0,tanks[id],tanks[id]),shape:number(o.shape,0,100,100),run:sheet(o.run)};
 }
 let since=0,changed=false;
 const c={state:s,
  store(){since=0;changed=false;save(JSON.stringify(s))},
  /** This car, or null for one that takes no part in the career. */
  car:kind=>s.cars[kind]||null,
  spec(kind){const t=s.cars[kind];return t?tuned(specs[kind],t,t.fuel<=0):null},
  open(id){const e=events.find(e=>e.id===id);return e.boss?ladder.indexOf(e)<=s.beaten:s.beaten>=e.after},
  get done(){return s.beaten===ladder.length},
  next:()=>ladder[s.beaten]||null,
  /** Time, fuel and wear while driving. */
  step(dt,kind,engine){
   s.hour+=dt*24/DAY;if(s.hour>=24){s.hour%=24;s.drift=0}
   s.busy=Math.max(0,s.busy-dt);changed=true;
   const t=s.cars[kind];
   if(t&&engine)t.fuel=Math.max(0,t.fuel-burn(dt,engine,c.spec(kind),t));
   if((since+=dt)>8)c.store();
  },
  /** A collision of this strength, as reported by drive(). */
  hit(kind,strength){const t=s.cars[kind];if(t&&strength>1.4)t.shape=Math.max(0,t.shape-Math.min(6,strength*.35))},
  flush(){if(changed)c.store()},
  finish(id,won,time){
   const e=events.find(e=>e.id===id),first=won&&!s.wins[id],money=won?first?e.prize:e.again:time?e.lost:0; // standing still on the grid pays nothing
   let unlocked=[];
   const record=won&&(!s.best[id]||time<s.best[id]);
   if(won){
    const before=events.filter(x=>c.open(x.id));
    s.wins[id]++;if(record)s.best[id]=time;
    if(e.boss&&ladder.indexOf(e)===s.beaten)s.beaten++;
    unlocked=events.filter(x=>c.open(x.id)&&!before.includes(x));
   }
   s.money+=money;c.store();return {money,first,record,unlocked,champion:first&&id==='gatis'};
  },
  /** 'ok', 'have', 'money', or 'none' for a part that does not go on this car. */
  buy(kind,part){
   const t=s.cars[kind],{price,only}=parts[part];
   if(only&&only!==kind)return 'none';if(!t||t[part])return 'have';if(s.money<price)return 'money';
   s.money-=price;t[part]=true;c.store();return 'ok';
  },
  /** Swaps the straight pipe and the quiet one, free of charge. Whether the loud one is on. */
  swapPipe(kind){
   const t=s.cars[kind];if(!t?.izputejs)return false;
   t.klusais=!t.klusais;c.store();return !t.klusais;
  },
  /**
   * Gatis decides. Sometimes he has no time and takes no money; that never happens twice
   * in a row. The result depends on luck, his mood and the car, and replaces the last one.
   */
  remap(kind){
   const t=s.cars[kind];
   if(!t)return {result:'none'};
   if(s.busy>0)return {result:'busy',say:pick(gatis.still,random)};
   if(s.money<remap.price)return {result:'money'};
   if(!s.refused&&random()<.25){
    s.refused=true;s.busy=45+random()*45;s.mood=random();c.store();
    return {result:'busy',say:pick(gatis.busy,random)};
   }
   const luck=clamp(random()*.7+s.mood*.36+t.shape/100*.1-.1,0,1);
   const n=remap.low+Math.min(remap.high-remap.low,Math.floor(luck*(remap.high-remap.low+1))),before=t.ecu;
   s.money-=remap.price;t.ecu=n;s.refused=false;s.mood=random();c.store();
   return {result:'ok',n,before,say:gatis.remap(n)};
  },
  /** Fills up, or as far as the money goes. An empty purse and tank get a little on tick. */
  refuel(kind,litres=Infinity){
   const t=s.cars[kind];if(!t)return {result:'none'};
   const room=tanks[kind]-t.fuel;if(room<.05)return {result:'have'};
   if(s.money<DIESEL){
    if(t.fuel>=CREDIT)return {result:'money'};
    const got=Math.min(room,CREDIT);t.fuel+=got;c.store();return {result:'credit',litres:got,cost:0};
   }
   const got=Math.min(room,litres,s.money/DIESEL),cost=Math.min(s.money,Math.round(got*DIESEL));
   t.fuel+=got;s.money-=cost;c.store();return {result:'ok',litres:got,cost};
  },
  /** Keeps a completed dyno run of this car for the next comparison. */
  measured(kind,run){
   const t=s.cars[kind];if(!t||run.points.length<2)return;
   const every=(run.points.length-1)/39,pick=run.points.length<=40?run.points:Array.from({length:40},(_,i)=>run.points[Math.round(i*every)]);
   t.run=sheet({ps:Math.round(run.ps),nm:Math.round(run.nm),points:pick.map(q=>q.map(Math.round))});c.store();
  },
  /** Euros for a finished drift with this many points; whole euros, 0 for other cars. */
  drift(kind,points){
   if(!s.cars[kind]||!(points>0))return 0;
   const pay=Math.floor(Math.min(DRIFT.most,points/DRIFT.points)*(1-s.drift/DRIFT.day));
   if(pay<1)return 0;
   s.money+=pay;s.drift+=pay;c.store();return pay;
  },
  /** Caught by the police: a tenth of the purse, 40 to 300 euros, never more than there is. */
  fine(){
   const cost=Math.min(s.money,Math.round(clamp(s.money*.1,40,300)));s.money-=cost;c.store();return cost;
  },
  repairCost:kind=>s.cars[kind]?Math.round((100-s.cars[kind].shape)*REPAIR):0,
  repair(kind){
   const cost=c.repairCost(kind);if(!cost)return 'have';if(s.money<cost)return 'money';
   s.money-=cost;s.cars[kind].shape=100;c.store();return 'ok';
  }
 };
 return c;
}
