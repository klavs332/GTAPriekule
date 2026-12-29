// People who wait beside the road with their own cars and may be challenged to a drag from right there. Unlike the strangers of
// the ordinary races their cars are what they are, whoever comes, and the more power one has, the more there is to win.
// Who they are and what they drive is here, where exactly they stand beside the road is in street-stand.js.
import {specs} from './specs.js';
import {tuned,peak} from './tuning.js';
/** Euros for beating him: `base` and so much for every horsepower, the first time and after that. */
export const PAY={base:100,first:2,again:1,lost:35};
/**
 * `name` and `whom`, his name as the object of "challenge". `kind`, `color` and `tune` are his car, `miss` and `bold` as in rivals.js.
 * `by`: the boss his race belongs to, and `track` its name there, see career.js.
 * `via` and `skip` are the road he waits at, see plans in routes.js. `look`: [what he wears, seed, colour of the jacket].
 */
const list=[
 {who:'raitis',by:'arvids',track:'Drags 4',name:'Raitis',whom:'Raiti',kind:'golf3',color:'#a8332b',tune:{},miss:.42,bold:.1,plate:'RAITIS',look:['jacket',2,0xb93321],
  road:'Aizputes iela centrā',about:'402 metri uz ziemeļiem',via:[[-198,-388],[-160,-1600]],skip:164},
 {who:'elina',by:'velta',track:'Drags 5',name:'Elīna',whom:'Elīnu',kind:'bora',color:'#d6d9dc',tune:{ecu:8},miss:.36,bold:.2,plate:'ELĪNA',look:['coat',7,0x475782],
  road:'Zāļu iela',about:'402 metri prom no centra',via:[[257,-887],[1063,-590]],skip:74},
 {who:'dainis',by:'eduards',track:'Drags 6',name:'Dainis',whom:'Daini',kind:'passat',color:'#2f4d3c',tune:{ecu:10},miss:.31,bold:.3,plate:'DAINIS',look:['jacket',12,0x638445],
  road:'Vaiņodes šoseja',about:'402 metri līdz Priekules zīmei',via:[[1428,159],[282,200]],skip:524},
 {who:'santa',name:'Santa',whom:'Santu',kind:'bmw',color:'#e3e4e1',tune:{},miss:.26,bold:.4,plate:'SANTA',look:['coat',17,0xd5d1ba],
  road:'Brīvības iela',about:'402 metri uz Aizputes ielas pusi',via:[[402,-1169],[-158,-1680]],skip:144},
 {who:'edzus',name:'Edžus',whom:'Edžu',kind:'tt',color:'#d9a21b',tune:{ecu:12},miss:.21,bold:.5,plate:'EDŽUS',look:['jacket',22,0xc0ad40],
  road:'Galvenā iela',about:'402 metri uz Raiņa ielu',via:[[37,-824],[974,-479]],skip:84},
 {who:'haralds',by:'gatis',track:'Drags 8',name:'Haralds',whom:'Haraldu',kind:'s4',color:'#26477c',tune:{turbo:true,sprauslas:true,ecu:15},miss:.16,bold:.6,plate:'HARALDS',look:['jacket',27,0x27323a],
  road:'Uzvaras iela',about:'402 metri uz Lietuvas pusi',via:[[-206,374],[403,886]],skip:134},
 {who:'niks',name:'Niks',whom:'Niku',kind:'m4',color:'#1d6a4a',tune:{},miss:.12,bold:.75,plate:'NIKS',look:['jacket',32,0x607590],
  road:'Aizputes iela',about:'402 metri uz pilsētu',via:[[-160,-2220],[-185,-803]],skip:294},
 {who:'viesturs',name:'Viesturs',whom:'Viesturu',kind:'g63',color:'#141518',tune:{},miss:.08,bold:.9,plate:'VIESTURS',look:['coat',37,0x3a3f44],
  road:'P135 taisne',about:'402 metri uz apli',via:[[1377,156],[282,200]],skip:194}
];
const tens=n=>Math.round(n/10)*10;
/** What a win against a car of `ps` brings, less when he has been beaten `before`. Also against the other players, see together.js. */
const stake=(ps,before=false)=>tens(PAY.base+(before?PAY.again:PAY.first)*Math.max(0,Math.min(1200,ps||0)));
/** All of them, the weakest first, each with {id,ps,prize,again}. */
export const racers=list.map((r,i)=>{
 const ps=Math.round(peak(tuned(specs[r.kind],r.tune)).ps);
 return {...r,id:'iela'+(i+1),ps,prize:stake(ps),again:stake(ps,true)};
});
export const racerOf=id=>racers.find(r=>r.id===id);
