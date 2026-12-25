import {clamp} from './height.js';
import {fuelPrice,petrolPrice} from './places.js';
import {specs} from './specs.js';
import {parts,remap,stage2,stock,tanks,tuned,burn,fits,missing,covered,program} from './tuning.js';
import {gatis,pick} from './dialogue.js';
import {paintOf} from './paints.js';
// The career without any drawing: money, races won, and the state of each car.
export const FIRST='t5'; // the car everyone starts with
export const FREE=['bora','s4']; // stand in everyone's garage as well, no boss drives them
export const START=250,DIESEL=fuelPrice,PETROL=petrolPrice,CREDIT=10,REPAIR=3; // euros; per litre; litres; per lost per cent
export const RESPRAY=300,DERUST=6; // euros for a new colour; for each per cent of rust
// Per cent of rust for a kilometre, and what each car already has when the player gets it.
const RUST={dry:.4,salt:1.2,first:{t5:30,classic:55,golf:45,e91:20,e46t:15,bora:10,xc60:5,bmw:5}};
const TEST=100000; // euros of a career that starts further on, for trying things out
export const DAY=1440; // seconds of driving in one day of the game
/**
 * The blacklist: bosses in this order, the last one is number 1. A boss races only someone
 * who has beaten the one before and since then done what `need` says: ordinary races won
 * and points for shaking off the police. Beating him wins his own car, `wins`; `tuned` is
 * what he had done to it. `whom` is his name as the object of "beat".
 * Ordinary races open along the way (`after` = bosses beaten), those with `night` run only
 * in the dark. Every boss has a second race too, see `seconds`: both have to be won, in any
 * order. `prize` is paid once, `again` for every later win, `lost` for turning up.
 */
export const events=[
 {id:'arvids',boss:true,name:'Arvīds',whom:'Arvīdu',car:'Sarkanais',wins:'classic',need:{races:1,points:100},level:'Iesācējam',talk:'arvids',prize:400,again:160,lost:50},
 {id:'velta',boss:true,name:'Velta',whom:'Veltu',car:'Volvo XC60 D4',wins:'xc60',need:{races:1,points:150},level:'Viegls',talk:'velta',prize:500,again:180,lost:60},
 {id:'eduards',boss:true,name:'Eduards',whom:'Eduardu',car:'BMW E91',wins:'e91',need:{races:2,points:200},level:'Viegls',talk:'eduards',prize:600,again:220,lost:60},
 {id:'dubults',boss:true,name:'Ēriks un Tomass',whom:'Ēriku un Tomasu',wins:'e46t',need:{races:2,points:300},car:'BMW E91 un melns BMW E46 universālis',level:'Vidējs · jāpārspēj abi',talk:'dubults',prize:1000,again:350,lost:90},
 {id:'klavs',boss:true,name:'Klāvs',whom:'Klāvu',wins:'bmw',need:{races:3,points:400},car:'BMW E46',level:'Grūts',talk:'klavs',prize:1500,again:500,lost:120},
 {id:'gatis',boss:true,name:'Gatis',whom:'Gati',wins:'golf',tuned:{turbo:true,sprauslas:true,ecu:15},need:{races:3,points:500},car:'Golf 4 1.9 TDI',level:'Ļoti grūts',talk:'gatis',prize:4000,again:900,lost:150},
 {id:'barons',boss:true,name:'Barons',whom:'Baronu',car:'Mercedes-Benz CLS 500',wins:'cls500',need:{races:3,points:700},level:'Pēdējais',talk:'barons',prize:6000,again:1200,lost:200},
 {id:'diena1',name:'Maizes brauciens',level:'Dienā un naktī',talk:'diena',after:0,prize:250,again:200,lost:40},
 {id:'diena2',name:'Pa apli un ārā',level:'Dienā un naktī',talk:'diena',after:2,prize:450,again:300,lost:50},
 {id:'nakts1',night:true,name:'Pusnakts pa centru',level:'Nakts · nelegāli',talk:'nakts',after:1,prize:350,again:250,lost:40},
 {id:'nakts2',night:true,name:'Klusā iela vairs nav klusa',level:'Nakts · nelegāli',talk:'nakts',after:3,prize:550,again:380,lost:60},
 {id:'nakts3',night:true,name:'Pēdējais dīzelis',level:'Nakts · nelegāli',talk:'nakts',after:5,prize:900,again:600,lost:90}
];
/** The second race of each boss. Those with a BMW drift, the others run a drag. */
const seconds={arvids:['drags',200,80,25],velta:['drags',250,90,30],eduards:['drifts',300,110,30],dubults:['drifts',500,170,45],
 klavs:['drifts',750,250,60],gatis:['drags',1500,400,75],barons:['drags',2500,550,100]};
// A drift on snow pays one euro for this many points, `DRIFT.most` at the best. What was
// earned today counts against it, so a whole day of sliding stays below `DRIFT.day`.
const GIFT=12; // per cent of the remap that comes as a prize
export const DRIFT={points:70,most:30,day:150};
export const ladder=events.filter(e=>e.boss);
for(const e of ladder){
 const [type,prize,again,lost]=seconds[e.id];
 e.second={id:e.id+'2',of:e.id,type,name:e.name,car:e.car,level:e.level,talk:e.talk,prize,again,lost};
}
/** Both races of a boss, the course through the town first. */
export const rounds=boss=>[boss,boss.second];
export const typeName=e=>({drags:'Drags',drifts:'Drifts'})[e.type]||'Aplis';
const all=[...events,...ladder.map(e=>e.second)],find=id=>all.find(e=>e.id===id);
/** Whose race this is, or undefined for an ordinary one. */
export const bossOf=e=>e.boss?e:ladder.find(b=>b.id===e.of);
/** Number on the blacklist, 1 for the last boss. */
export const rank=e=>ladder.length-ladder.indexOf(e);
/** Who has to be beaten for this car, or undefined for the first one. */
export const keeper=kind=>ladder.find(e=>e.wins===kind);
const garageOf=beaten=>[FIRST,...FREE,...ladder.slice(0,beaten).map(e=>e.wins)];
// The first two bosses were added later. A save from before, without a version, has them
// behind it as soon as it has beaten anyone.
const VERSION=2,ADDED=2;
const reached=old=>{const n=number(old.beaten,0,ladder.length,0);return Math.min(ladder.length,Math.floor(old.version===VERSION||!n?n:n+ADDED))};
const parse=text=>{try{return JSON.parse(text)||{}}catch{return {}}};
/** How a car of a stored career looks, for the same moment. */
export const lookIn=(saved,kind)=>career({saved}).look(kind);
/** The cars a stored career may drive, for the moment before the career itself is there. */
export const carsIn=saved=>garageOf(reached(parse(saved)));
const number=(v,low,high,other)=>typeof v==='number'&&Number.isFinite(v)?clamp(v,low,high):other;

const whole=(v,high)=>Number.isInteger(v)&&v>=0&&v<=high;
/** A stored dyno run {ps,nm,points:[[rpm,kw,nm]]}, or null when anything in it is off. */
function sheet(r){
 const p=r?.points;
 if(!whole(r?.ps,2000)||!whole(r.nm,5000)||!Array.isArray(p)||p.length<2||p.length>60)return null;
 if(!p.every((q,i)=>Array.isArray(q)&&q.length===3&&whole(q[0],10000)&&whole(q[1],2000)&&whole(q[2],5000)&&(!i||q[0]>p[i-1][0])))return null;
 return {ps:r.ps,nm:r.nm,points:p.map(q=>[...q])};
}

/**
 * The text of a new career. 0 is the real beginning; the rest is for testing: 1 to 7 stand
 * right before that boss with everything he asks for done, 8 has beaten them all.
 */
export function fresh(from=0){
 if(!from)return JSON.stringify(career().state);
 const beaten=clamp(from-1,0,ladder.length),won=ladder.slice(0,beaten),next=ladder[beaten]?.need;
 return JSON.stringify(career({saved:JSON.stringify({version:VERSION,money:TEST,beaten,races:next?.races,points:next?.points,
  wins:Object.fromEntries(won.flatMap(rounds).map(e=>[e.id,1])),
  cars:Object.fromEntries(won.filter(e=>e.tuned).map(e=>[e.wins,e.tuned]))})}).state);
}

/** `saved` is the text from storage, `save` stores a new one, `random` is for the tests. */
export function career({saved=null,save=()=>{},random=Math.random}={}){
 const old=parse(saved),earlier=old.version!==VERSION;
 const s={version:VERSION,
  money:Math.round(number(old.money,0,1e7,START)),beaten:reached(old),
  // Towards the next boss, and the boss whose two closed prizes still wait.
  races:Math.floor(number(old.races,0,1e6,0)),points:Math.floor(number(old.points,0,1e7,0)),prize:ladder.some(e=>e.id===old.prize)?old.prize:null,
  wins:{},best:{},cars:{},hour:number(old.hour,0,23.999,10),
  // Gatis: seconds until he has time again, his mood, and whether he sent someone away last.
  drift:number(old.drift,0,DRIFT.day,0), // euros earned by drifting today
  busy:number(old.busy,0,300,0),mood:number(old.mood,0,1,random()),refused:old.refused===true
 };
 for(const e of all){
  s.wins[e.id]=Math.floor(number(old.wins?.[e.id],0,1e6,0));
  const best=number(old.best?.[e.id],1,e.type==='drifts'?1e6:36000,0);if(best)s.best[e.id]=best;
 }
 for(const id in tanks){
  const o=old.cars?.[id]||{};
  s.cars[id]={turbo:o.turbo===true,sprauslas:o.sprauslas===true,ecu:Math.round(number(o.ecu,0,remap.high,0)),
   izputejs:o.izputejs===true,kompresors:fits(id,'kompresors')&&o.kompresors===true,klusais:o.klusais===true,pilnpiedzina:fits(id,'pilnpiedzina')&&o.pilnpiedzina===true,
   fuel:number(o.fuel,0,tanks[id],tanks[id]),shape:number(o.shape,0,100,100),run:sheet(o.run),hibrids:fits(id,'hibrids')&&o.hibrids===true,lielsprauslas:o.lielsprauslas===true,stage2:0};
  // A Stage 2 counts only with its parts, and there is never a Stage 1 beside it.
  const t=s.cars[id];if(!missing(id,t).length&&Number.isInteger(o.stage2)&&o.stage2>=stage2.low&&o.stage2<=stage2.high){t.stage2=o.stage2;t.ecu=0}
 }
 // The red coupe has no tank and no wear, only its exhaust and its body.
 s.classic={izputejs:old.classic?.izputejs===true,klusais:old.classic?.klusais===true};
 // `krasa` is an id from paints.js, null for the factory colour.
 for(const id of ['classic',...Object.keys(tanks)]){
  const t=s.cars[id]||s[id],o=(s.cars[id]?old.cars?.[id]:old[id])||{};
  t.krasa=paintOf(o.krasa)?o.krasa:null;t.rusa=number(o.rusa,0,100,RUST.first[id]||0);
 }
 /** The boss's own car comes with everything he had put into it. */
 const deliver=e=>{const t=s.cars[e.wins];if(t&&e.tuned)for(const k in e.tuned)t[k]=k==='ecu'?t.stage2?0:Math.max(t.ecu,e.tuned.ecu):e.tuned[k]};
 if(earlier)ladder.slice(0,s.beaten).forEach(deliver);
 let since=0,changed=false;
 const c={state:s,
  store(){since=0;changed=false;save(JSON.stringify(s))},
  /** This car, or null for one that takes no part in the career. */
  car:kind=>s.cars[kind]||null,
  /** What is fitted to this car, the red coupe included. */
  fitted:kind=>s.cars[kind]||(kind==='classic'?s.classic:null),
  spec(kind){const t=s.cars[kind];return t?tuned(specs[kind],t,t.fuel<=0):null},
  /** Colour and rust of this car, as makeCar takes them: no `color` for the factory one. */
  look(kind){const t=c.fitted(kind),p=paintOf(t?.krasa);return {...(p?{color:p.color}:{}),rust:(t?.rusa||0)/100}},
  /** Metres on the road. Salt eats three times as fast. */
  corrode(kind,metres,salt){const t=c.fitted(kind);if(t)t.rusa=Math.min(100,t.rusa+metres/1000*(salt?RUST.salt:RUST.dry))},
  rustCost:kind=>Math.ceil((c.fitted(kind)?.rusa||0)-.5)*DERUST||0,
  derust(kind){
   const cost=c.rustCost(kind);if(cost<=0)return 'have';if(s.money<cost)return 'money';
   s.money-=cost;c.fitted(kind).rusa=0;c.store();return 'ok';
  },
  /** A new colour by its id, or null for the factory one. */
  respray(kind,id){
   const t=c.fitted(kind);if(!t||id!==null&&!paintOf(id))return 'none';
   if(t.krasa===id)return 'have';if(s.money<RESPRAY)return 'money';
   s.money-=RESPRAY;t.krasa=id;c.store();return 'ok';
  },
  /** May this car be driven? */
  has:kind=>garageOf(s.beaten).includes(kind),
  get cars(){return garageOf(s.beaten)},
  open(id){const e=find(id),i=ladder.indexOf(bossOf(e));return i>=0?i<s.beaten||i===s.beaten&&c.ready:s.beaten>=e.after},
  /** The race against this boss that still has to be won, the first one when none is left. */
  round:boss=>rounds(boss).find(e=>!s.wins[e.id])||boss,
  /** Has the next boss heard enough of the player? */
  get ready(){const n=c.next()?.need;return !!n&&s.races>=n.races&&s.points>=n.points},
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
  /** `time` is the seconds of a race, or the points of a drift contest. */
  finish(id,won,time){
   const e=find(id),boss=bossOf(e),first=won&&!s.wins[id],money=won?first?e.prize:e.again:time?e.lost:0; // standing still on the grid pays nothing
   let unlocked=[],car=null,left=null;
   const record=won&&(!s.best[id]||(e.type==='drifts'?time>s.best[id]:time<s.best[id]));
   if(won){
    const before=events.filter(x=>c.open(x.id));
    s.wins[id]++;if(record)s.best[id]=time;
    if(!boss)s.races++;
    else if(ladder.indexOf(boss)===s.beaten){
     // The first win against him leaves the other race.
     left=rounds(boss).find(r=>!s.wins[r.id])||null;
     if(!left){s.beaten++;s.races=s.points=0;s.prize=boss.id;car=boss.wins;deliver(boss)}
    }
    unlocked=events.filter(x=>c.open(x.id)&&!before.includes(x));
   }
   s.money+=money;c.store();return {money,first,record,unlocked,car,left,champion:!!car&&c.done};
  },
  /** Got away from the police: points, more for a higher level and a longer chase. */
  escaped({level=1,time=0}={}){
   const before=c.ready,points=Math.round(clamp(level,1,5)*80+clamp(time,0,95)*.6);
   s.points+=points;c.store();return {points,opened:!before&&c.ready?c.next():null};
  },
  /**
   * One of the two closed prizes of the last boss: money in one, a part in the other. Which
   * is which is decided here. {cards:[left,right],got}, or null when nothing waits.
   */
  choose(i){
   const e=ladder.find(e=>e.id===s.prize);if(!e)return null;
   const cards=[{money:200+100*ladder.indexOf(e)},gift(e)||{money:400+100*ladder.indexOf(e)}];if(random()<.5)cards.reverse();
   const got=cards[i?1:0];s.prize=null;
   if(got.part==='ecu')s.cars[got.kind].ecu=got.n;else if(got.part)s.cars[got.kind][got.part]=true;else s.money+=got.money;
   c.store();return {cards,got};
  },
  /** 'ok', 'have', 'money', or 'none' for a part that does not go on this car. */
  buy(kind,part){
   const t=c.fitted(kind),{price}=parts[part];
   if(!fits(kind,part))return 'none';if(!t||covered(t,part))return 'have';if(s.money<price)return 'money';
   s.money-=price;t[part]=true;c.store();return 'ok';
  },
  /** Swaps the straight pipe and the quiet one, free of charge. Whether the loud one is on. */
  swapPipe(kind){
   const t=c.fitted(kind);if(!t?.izputejs)return false;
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
   const n=remap.low+Math.min(remap.high-remap.low,Math.floor(luck*(remap.high-remap.low+1))),before=program(t);
   s.money-=remap.price;t.ecu=n;t.stage2=0;s.refused=false;s.mood=random();c.store();
   return {result:'ok',n,before,say:gatis.remap(n)};
  },
  /**
   * Stage 2, for a car with both big parts. Every figure from 30 to 45 per cent is as likely as
   * any other, whatever the mood or the last result. It replaces the program that was there.
   */
  stage2(kind){
   const t=s.cars[kind];
   if(!t||missing(kind,t).length)return {result:'none'};
   if(s.busy>0)return {result:'busy',say:pick(gatis.still,random)};
   if(s.money<stage2.price)return {result:'money'};
   const n=Math.min(stage2.high,stage2.low+Math.floor(random()*(stage2.high-stage2.low+1))),before=program(t);
   s.money-=stage2.price;t.stage2=n;t.ecu=0;c.store();
   return {result:'ok',n,before,say:pick(gatis.stage2(n),random)};
  },
  /** Euros for a litre of what this car drinks. */
  price:kind=>specs[kind]?.engine.fuel==='petrol'?PETROL:DIESEL,
  /** Fills up, or as far as the money goes. An empty purse and tank get a little on tick. */
  refuel(kind,litres=Infinity){
   const t=s.cars[kind];if(!t)return {result:'none'};
   const each=c.price(kind),room=tanks[kind]-t.fuel;if(room<.05)return {result:'have'};
   if(s.money<each){
    if(t.fuel>=CREDIT)return {result:'money'};
    const got=Math.min(room,CREDIT);t.fuel+=got;c.store();return {result:'credit',litres:got,cost:0};
   }
   const got=Math.min(room,litres,s.money/each),cost=Math.min(s.money,Math.round(got*each));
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
  /** Caught by the police: a tenth of the purse, 40 to 300 euros, half as much again for every level, never more than there is. */
  fine(level=1){
   const cost=Math.min(s.money,Math.round(clamp(s.money*.1,40,300)*(.5+.5*clamp(level,1,5))));s.money-=cost;c.store();return cost;
  },
  repairCost:kind=>s.cars[kind]?Math.round((100-s.cars[kind].shape)*REPAIR):0,
  repair(kind){
   const cost=c.repairCost(kind);if(!cost)return 'have';if(s.money<cost)return 'money';
   s.money-=cost;s.cars[kind].shape=100;c.store();return 'ok';
  }
 };
 /** A part the player lacks: first for the car just won, then for the others. */
 function gift(e){
  for(const kind of [e.wins,...c.cars.filter(k=>k!==e.wins)]){
   const t=s.cars[kind];if(!t)continue;
   for(const part of ['sprauslas','turbo'])if(fits(kind,part)&&!covered(t,part))return {kind,part};
   if(program(t)<GIFT)return {kind,part:'ecu',n:GIFT};
  }
  return null;
 }
 return c;
}
