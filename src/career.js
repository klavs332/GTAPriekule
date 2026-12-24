import {clamp} from './height.js';
import {bmw} from './spec-bmw.js';
import {golf} from './spec-golf.js';
import {parts,remap,stock,tanks,tuned,burn} from './tuning.js';
import {gatis,pick} from './dialogue.js';
// The career without any drawing: money, races won, and the state of each car.
const specs={bmw,golf};
export const START=250,DIESEL=1.65,CREDIT=10,REPAIR=3; // euros; per litre; litres; per lost per cent
export const DAY=1440; // seconds of driving in one day of the game
/**
 * The bosses come in this order, each opened by the one before. Night races run only in
 * the dark and open along the way (`after` = bosses beaten). `prize` is paid once,
 * `again` for every later win and `lost` for turning up.
 */
export const events=[
 {id:'eduards',boss:true,name:'Eduards',car:'BMW E91',level:'Viegls',talk:'eduards',prize:600,again:220,lost:60},
 {id:'dubults',boss:true,name:'Ēriks un Tomass',car:'BMW E91 un BMW E46',level:'Vidējs · jāapdzen abi',talk:'dubults',prize:1000,again:350,lost:90},
 {id:'klavs',boss:true,name:'Klāvs',car:'BMW E46',level:'Grūts',talk:'klavs',prize:1500,again:500,lost:120},
 {id:'gatis',boss:true,name:'Gatis',car:'Golf 4 1.9 TDI',level:'Ļoti grūts',talk:'gatis',prize:4000,again:900,lost:150},
 {id:'nakts1',name:'Pusnakts pa centru',car:'Vietējie',level:'Nakts · nelegāli',talk:'nakts',after:0,prize:350,again:250,lost:40},
 {id:'nakts2',name:'Klusā iela vairs nav klusa',car:'Vietējie',level:'Nakts · nelegāli',talk:'nakts',after:1,prize:550,again:380,lost:60},
 {id:'nakts3',name:'Pēdējais dīzelis',car:'Vietējie',level:'Nakts · nelegāli',talk:'nakts',after:3,prize:900,again:600,lost:90}
];
const ladder=events.filter(e=>e.boss);
const number=(v,low,high,other)=>typeof v==='number'&&Number.isFinite(v)?clamp(v,low,high):other;

/** `saved` is the text from storage, `save` stores a new one, `random` is for the tests. */
export function career({saved=null,save=()=>{},random=Math.random}={}){
 let old={};try{old=JSON.parse(saved)||{}}catch{}
 const s={
  money:Math.round(number(old.money,0,1e7,START)),beaten:Math.floor(number(old.beaten,0,ladder.length,0)),
  wins:{},best:{},cars:{},hour:number(old.hour,0,23.999,10),
  // Gatis: seconds until he has time again, his mood, and whether he sent someone away last.
  busy:number(old.busy,0,300,0),mood:number(old.mood,0,1,random()),refused:old.refused===true
 };
 for(const e of events){
  s.wins[e.id]=Math.floor(number(old.wins?.[e.id],0,1e6,0));
  const best=number(old.best?.[e.id],1,36000,0);if(best)s.best[e.id]=best;
 }
 for(const id in tanks){
  const o=old.cars?.[id]||{};
  s.cars[id]={turbo:o.turbo===true,sprauslas:o.sprauslas===true,ecu:Math.round(number(o.ecu,0,remap.high,0)),
   fuel:number(o.fuel,0,tanks[id],tanks[id]),shape:number(o.shape,0,100,100)};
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
   s.hour=(s.hour+dt*24/DAY)%24;s.busy=Math.max(0,s.busy-dt);changed=true;
   const t=s.cars[kind];
   if(t&&engine)t.fuel=Math.max(0,t.fuel-burn(dt,engine,c.spec(kind),t));
   if((since+=dt)>8)c.store();
  },
  /** A collision of this strength, as reported by drive(). */
  hit(kind,strength){const t=s.cars[kind];if(t&&strength>1.4)t.shape=Math.max(0,t.shape-Math.min(6,strength*.35))},
  flush(){if(changed)c.store()},
  finish(id,won,time){
   const e=events.find(e=>e.id===id),first=won&&!s.wins[id],money=won?first?e.prize:e.again:e.lost;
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
  /** 'ok', 'have' or 'money'. */
  buy(kind,part){
   const t=s.cars[kind],{price}=parts[part];
   if(!t||t[part])return 'have';if(s.money<price)return 'money';
   s.money-=price;t[part]=true;c.store();return 'ok';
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
