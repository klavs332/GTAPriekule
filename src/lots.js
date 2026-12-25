// What the cars that are only won, or come with the story, would cost.
export const worth={golf3:900,t5:2400,audi80:3000,xc60:3400,e46t:3800,s4:7000,cls500:9500};
// The three car lots, plain data. Beating `boss` opens a lot, and each one sells better cars than
// the one before. `tuned` is what is already fitted to a car. A car that a boss gives away is
// never for sale: career.js takes it off these lists.
export const plans=[
 {id:'placis1',boss:'arvids',cars:[
  {kind:'golf3t',price:900},
  {kind:'bora',price:1400},
  {kind:'b6',price:1700},
  {kind:'bora',price:3200,name:'sataisīta',tuned:{turbo:true,sprauslas:true,ecu:10}}]},
 {id:'placis2',boss:'eduards',cars:[
  {kind:'golf',price:2900},
  {kind:'passat',price:3200},
  {kind:'e91',price:3600},
  {kind:'e91',price:5400,name:'sataisīts',tuned:{turbo:true,sprauslas:true,ecu:10}}]},
 {id:'placis3',boss:'klavs',cars:[
  {kind:'bmw',price:6500},
  {kind:'tt',price:7600},
  {kind:'bmw',price:8200,name:'sataisīts',tuned:{turbo:true,sprauslas:true,ecu:12}},
  {kind:'e39',price:8900},
  {kind:'bmw',price:10900,name:'Stage 2',tuned:{hibrids:true,lielsprauslas:true,stage2:38}},
  {kind:'e90',price:14900},
  {kind:'superb',price:16900}]}
];
