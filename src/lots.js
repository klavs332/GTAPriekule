// What the cars that are only won, or come with the story, would cost.
export const worth={cls500:9500};
// The three car lots, plain data. Beating `boss` opens a lot, and each one sells better cars than
// the one before. `tuned` is what is already fitted to a car, `paint` its colour from paints.js. They
// stand on the lot, one in each of the `bays` of places.js, see `standing`. The last lot still has room for more. `after` is
// the boss whose own car it is: only his card brings it for nothing, and it is for sale once he is beaten and that card was not drawn.
// Such a car is on the list at the counter alone, there is no bay for it.
export const plans=[
 {id:'placis1',boss:'arvids',cars:[
  {kind:'zigulis',price:450},
  {kind:'twingo',price:600},
  {kind:'golf3',price:850},
  {kind:'golf3t',price:900},
  {kind:'bora',price:1400},
  {kind:'b6',price:1700},
  {kind:'b6',price:2050,name:'čipots',paint:'zals',tuned:{ecu:10}},
  {kind:'golf3t',price:2200,name:'sataisīts',paint:'dzeltens',tuned:{turbo:true,sprauslas:true,ecu:10}},
  {kind:'bora',price:3200,name:'sataisīta',paint:'sarkans',tuned:{turbo:true,sprauslas:true,ecu:10}},
  {kind:'b6',price:3500,name:'sataisīts',paint:'melns',tuned:{turbo:true,sprauslas:true,ecu:10}},
  {kind:'civic',price:4900,after:'velta'}]},
 {id:'placis2',boss:'eduards',cars:[
  {kind:'passat',price:2200},
  {kind:'golf',price:2900},
  {kind:'audi80',price:3000,after:'anda'},
  {kind:'xc60',price:3400},
  {kind:'e91',price:3600},
  {kind:'e46t',price:3800,after:'dubults'},
  {kind:'passat',price:3900,name:'sataisīts',paint:'zals',tuned:{turbo:true,sprauslas:true,ecu:10}},
  {kind:'golf',price:4500,name:'sataisīts',paint:'zils',tuned:{turbo:true,sprauslas:true,ecu:10}},
  {kind:'golf',price:4700,name:'4Motion',paint:'oranzs',tuned:{pilnpiedzina:true}},
  {kind:'e36',price:5200},
  {kind:'e91',price:5400,name:'sataisīts',paint:'balts',tuned:{turbo:true,sprauslas:true,ecu:10}},
  {kind:'a4',price:5900},
  {kind:'bmw',price:6500},
  {kind:'tt',price:7600},
  {kind:'e91d',price:7900},
  {kind:'bmw',price:8200,name:'sataisīts',paint:'sarkans',tuned:{turbo:true,sprauslas:true,ecu:12}},
  {kind:'bmw',price:10900,name:'Stage 2',paint:'dzeltens',tuned:{hibrids:true,lielsprauslas:true,stage2:38}}]},
 {id:'placis3',boss:'gatis',cars:[
  {kind:'s4',price:7000,after:'gatis'},
  {kind:'e39',price:8900},
  {kind:'gsx',price:11500},
  {kind:'gc8',price:13900},
  {kind:'e90',price:14900},
  {kind:'superb',price:16900},
  {kind:'m5e60',price:19900},
  {kind:'m4',price:21900},
  {kind:'c5',price:25900},
  {kind:'g63',price:34900}]}
];
/** Which cars stand on the lot when there is no room for all: one of every kind first, then the cheapest others. */
export const standing=(all,room)=>{
 const cars=all.filter(c=>!c.after);
 const first=cars.filter((c,i)=>cars.findIndex(o=>o.kind===c.kind)===i),there=[...first,...cars.filter(c=>!first.includes(c))].slice(0,room);
 return cars.filter(c=>there.includes(c));
};
