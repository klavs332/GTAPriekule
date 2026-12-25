// The main story: carry the sacks, get paid, buy the Golf or tune the van, win
// street races, tune the Golf and beat the three bosses. Money and rules only,
// no drawing. To change the balance edit the prices and prizes here and run the tests.
export const PRICES={golf:1500,classic:900}; // the BMW is not for sale, the last boss loses it
export const PAY={first:1500,again:300,evening:200};
export const parts=[
 {id:'engine',name:'Dzinējs',detail:'Straujāk ieskrienas'},
 {id:'tyres',name:'Riepas',detail:'Labāk tur līkumā'},
 {id:'brakes',name:'Bremzes',detail:'Ātrāk apstājas'}
];
export const LEVELS=[400,800,1300]; // price of the next level
export const stock=()=>({engine:0,tyres:0,brakes:0});
export const level=t=>t.engine+t.tyres+t.brakes;

/** The state survives in one saved text; anything unreadable starts a new story. */
export function story(saved){
 const s={money:0,delivered:false,cars:['bus'],tune:{},wins:0};
 try{
  const o=JSON.parse(saved);
  if(o&&typeof o==='object'){
   if(Number.isFinite(o.money))s.money=Math.max(0,Math.round(o.money));
   s.delivered=o.delivered===true;
   s.cars=[...new Set(['bus',...(Array.isArray(o.cars)?o.cars:[]).filter(c=>['golf','classic','bmw'].includes(c))])];
   for(const c of s.cars){
    s.tune[c]=stock();
    for(const p of parts){const n=o.tune?.[c]?.[p.id];if(Number.isInteger(n))s.tune[c][p.id]=Math.min(LEVELS.length,Math.max(0,n))}
   }
   if(Number.isInteger(o.wins))s.wins=Math.min(rivals.length,Math.max(0,o.wins));
  }
 }catch{}
 const own=id=>{if(!s.cars.includes(id))s.cars.push(id);s.tune[id]??=stock()};
 own('bus');
 return Object.assign(s,{
  has:id=>s.cars.includes(id),
  text:()=>JSON.stringify({money:s.money,delivered:s.delivered,cars:s.cars,tune:s.tune,wins:s.wins}),
  deliver(){const pay=s.delivered?PAY.again:PAY.first;s.delivered=true;s.money+=pay;return pay},
  buy(id){
   if(s.has(id)||!PRICES[id]||s.money<PRICES[id])return false;
   s.money-=PRICES[id];own(id);return true;
  },
  /** Price of the next level, or 0 when the part is already the best. */
  price:(id,part)=>LEVELS[s.tune[id][part]]||0,
  upgrade(id,part){
   const cost=s.has(id)&&s.price(id,part);if(!cost||s.money<cost)return false;
   s.money-=cost;s.tune[id][part]++;return true;
  },
  /** Why this race cannot be driven yet, or ''. */
  refusal(k,kind){
   const r=rivals[k];
   if(!s.delivered)return 'Vispirms aizved maisus uz centru';
   if(k>s.wins)return 'Vispirms uzvari: '+rivals[k-1].name;
   if(!r.boss)return '';
   if(!s.has('golf'))return 'Vajag VW Golf 4';
   if(kind!=='golf'&&kind!=='bmw')return 'Pret bosu brauc ar Golfu';
   const now=level(s.tune[kind]);
   return now<r.need?'Vajag '+r.need+' tūninga līmeņus, tev ir '+now:'';
  },
  win(k){
   const r=rivals[k],first=k===s.wins,pay=first?r.prize:r.again;
   s.money+=pay;if(first){s.wins++;if(r.car)own(r.car)}
   return {pay,first};
  },
  /** One line on what to do next. */
  chapter(){
   if(!s.delivered)return 'Aizved maisus no apļa uz centru un saņem '+PAY.first+' €.';
   if(s.wins>=rivals.length)return 'Visi bosi uzvarēti. Priekule ir tava!';
   const r=rivals[s.wins];
   if(!s.has('golf'))return s.money>=PRICES.golf?'Garāžā nopērc Golfu vai tūnē busiņu.':'Krāj naudu Golfam: '+s.money+' no '+PRICES.golf+' €.';
   if(!r.boss)return 'Uzvari pirmajā sacīkstē: '+r.name+'.';
   const now=level(s.tune.golf);
   return now<r.need?'Tūnē Golfu: '+now+' no '+r.need+' līmeņiem, tad izaicini bosu '+r.name+'.':'Golfs ir gatavs. Izaicini bosu '+r.name+'!';
  }
 });
}
// `via` are places in game metres that the road is searched between. `boost` is
// the engine, `grip` the sideways hold in corners and `top` the speed limit in m/s.
// They shape the drive; `time` and `snow` are the seconds it takes in summer and winter.
// The tests drive every race: a Golf tuned to `need` wins, the same driver in a stock one loses to a boss.
export const rivals=[
 {name:'Sarkanais no apļa',place:'Aplis → centrs',kind:'classic',via:[[-292.5,28],[-146,-854.4]],boost:1.0,grip:6,top:30,time:33,snow:55,prize:600,again:300},
 {name:'Ceptuves Kukulis',place:'Centrs → stacija',kind:'golf',boss:true,need:2,via:[[-140,-853.8],[454.5,-492.8]],boost:1.45,grip:7,top:36,time:30.6,snow:57.7,prize:1200,again:400},
 {name:'Stacijas Turbo',place:'Stacija → aplis',kind:'golf',boss:true,need:5,via:[[438,-466],[-268,85.5]],boost:1.7,grip:8,top:40,time:47,snow:86.4,prize:2200,again:500},
 {name:'Bembis',place:'Trase “Līgo”',kind:'bmw',boss:true,need:8,via:'raceway',boost:1.9,grip:9,top:45,time:42,snow:75.4,prize:3000,again:700,car:'bmw'}
];
