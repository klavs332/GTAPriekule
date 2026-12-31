// Opponents of the career and of the night races: who they are, how they drive,
// and the race itself. No drawing here. They sit in real cars: every one moves by
// drive() from town.js with the same tyres, gearbox and turbo as the player.
import {blocked,closest,drive,surface,wrap} from './town.js';
import {clamp} from './height.js';
import {cornerAt} from './corners.js';
import {specs} from './specs.js';
import {balance} from './balance.js';
import {built,shod} from './boss-cars.js';
import {tuned,tyres,peak,ride} from './tuning.js';
import {routes,masterRoutes,vecpilsRoute,iceRoute} from './routes.js';
import {audi80r} from './spec-audi80.js';
import {gripOn} from './dynamics.js';
import {PACKED_ICE} from './gramzda-ice.js';
import {winter} from './season.js';
import {tree,gears,LIGHTS} from './drag.js';
import {gapAt,scrape} from './drift-tracks.js';
import {TYRES,RUBBER} from './cushion.js';
import {world,setWorld,massOf,overlap,trade,spare,sparing} from './contact.js';
import {report} from './impacts.js';
import {levelOf} from './difficulty.js';
import {field,fit,raised,rubber,twins} from './field.js';
import {racers} from './street-racers.js';
import {SKILL} from './rival-skill.js';
import {rally} from './rally.js';
import {racecraft,styleOf,tow,FIGHT} from './racecraft.js';
import {watcher,spotFor} from './rescue.js';
const G=9.81,STEP=2,TICK=.01;
const APRON=5,SHARP=90,SIDE=1,ROUNDS=200,SPARE=.4,LOOSE=.35,SLIDES=1.5; // SIDE: metres from the middle of a car to the edge of the asphalt he leaves himself, SPARE that much more on the way in and out of a bend, LOOSE the same on gravel, SLIDES at most on gravel in the middle of a road race, where he also leaves it beside another car: a quarter of the free width, or a narrow lane would leave him nothing
/** On a course through the narrow lanes, metres that he puts his inner wheels over the edge of the road in a bend, as a person does. With .7 the cars with four driven wheels end on the grass after a tight one. */
const CUT=.4;
const TYRES_OFF=2.2,TYRES_NEAR=.2; // metres from the middle of a car to a row of tyres: half a car, and in a tight bend he turns in up to .6 inside his line; and metres his room narrows per point on the way to them
const slides=room=>Math.max(.2,Math.min(SLIDES,room*.25));
// How much of the brakes he plans with on gravel, by the driven wheels. They give more than he takes: all four pull the car straight again, while driven rear wheels let the tail come round.
const GRAVEL={all:1.3,front:1.1,rear:1},driven=spec=>spec.coupling?'all':spec.drive;

const scaled=(table,k)=>table?.map(([x,y])=>[x,y*k]);
/** A copy of a car's figures with more torque, better tyres and other changes. */
function tune(base,id,{torque=1,boost=1,spool=1,grip=1,...rest}={}){
 const E=base.engine;
 return {...base,id,...rest,
  engine:{...E,torque:scaled(E.torque,torque),boost:scaled(E.boost,boost),spool:scaled(E.spool,spool),
   clutch:E.clutch*Math.max(1,torque),pullAway:E.pullAway*Math.max(1,torque**.5)},
  tyre:{...base.tyre,grip:base.tyre.grip*grip}};
}
const bases={...specs,audi80r}; // the rallycross Audi belongs to one man alone

// `pace` is the share of the tyres' grip a driver dares to use, `slip` how often and
// how badly he misjudges a corner. `bold`, 0 to 1, is how he fights for a place: how close he follows, how late
// he brakes, how fast he pulls out and whether he covers the side the player comes from. `miss` is how
// often he gets the start or a gear wrong in a drag, see gears() in drag.js. Up the list everyone drives better.
// A boss of the career has `real`: his `tune` are the parts of boss-cars.js and the engine is what they make of it. How well he
// drives against every car of the player's is in balance.js, made by tools/balance.mjs. A stranger has no car of his own:
// `livery` is the drawing on his car, see livery.js, `kit` the body kit, see kits.js. `kind` is only the one he likes best. What he comes in, and with which parts, is chosen before every race in
// field.js, so that it is as quick as the car the player brings. See lineup() below.
export const bosses={
 arvids:{name:'Mārtiņš',car:'Renault Twingo',kind:'twingo',color:'#009478',pace:.66,slip:.10,miss:.42,bold:.1,plate:'MĀRTIŅŠ',livery:'arvids',real:true,tune:built.arvids},
 velta:{name:'Velta',car:'Honda Civic EG6',kind:'civic',color:'#ee6fa8',pace:.68,slip:.09,miss:.36,bold:.15,plate:'VELTA',livery:'velta',real:true,tune:built.velta},
 barons:{name:'Barons',car:'Mercedes-Benz CLS 500',kind:'cls500',pace:.84,slip:.02,miss:.06,bold:.75,plate:'BARONS',livery:'barons',real:true,tune:built.barons},
 ralfs:{name:'Ralfs',car:'BMW M4',kind:'m4',color:'#1c2b3a',pace:.84,slip:.02,miss:.06,bold:.75,plate:'RALFS',livery:'ralfs',real:true,tune:built.ralfs},
 skaidrite:{name:'Skaidrīte',car:'Chevrolet Corvette C5 Z06',kind:'c5',color:'#6d1420',pace:.84,slip:.02,miss:.06,bold:.6,plate:'SKAIDRA',livery:'skaidrite',real:true,tune:built.skaidrite},
 komandieris:{name:'Komandieris',car:'Mercedes-Benz G63 Brabus',kind:'g63',color:'#3a4030',pace:.84,slip:.02,miss:.06,bold:.8,plate:'VAIŅODE 1',livery:'komandieris',real:true,tune:built.komandieris},
 maiznieks:{name:'Maizes Aldis',kind:'t5',pace:.75,slip:.09,bold:.2,plate:'MAIZE'},
 lauksaimnieks:{name:'Uldis no Kalētiem',kind:'passat',pace:.77,slip:.07,bold:.35,plate:'KALĒTI'},
 eduards:{name:'Eduards',car:'BMW E91 330d',kind:'e91d',kit:'m',color:'#dfe2e1',pace:.62,slip:.10,bold:.3,plate:'EDUARDS',real:true,tune:built.eduards},
 anda:{name:'Anda',car:'Audi 80 quattro',kind:'audi80',pace:.74,slip:.08,miss:.3,bold:.4,plate:'ANDA',livery:'anda',real:true,tune:built.anda},
 eriks:{name:'Ēriks',car:'BMW E91 330d',kind:'e91d',kit:'m',color:'#858b97',pace:.76,slip:.07,bold:.45,plate:'ĒRIKS',real:true,tune:built.eriks},
 tomass:{name:'Tomass',car:'BMW E46 Touring',kind:'e46t',color:'#0b0c0e',pace:.78,slip:.08,bold:.45,plate:'TOMASS',livery:'tomass',real:true,tune:built.tomass},
 klavs:{name:'Klāvs',car:'BMW E46',kind:'bmw',color:'#7d1420',pace:.795,slip:.05,bold:.7,plate:'KLĀVS',livery:'klavs',real:true,tune:built.klavs},
 gatis:{name:'Gatis',car:'VW Golf 4 R32',kind:'golf',color:'#0f1012',pace:.87,slip:.02,miss:.15,bold:.75,plate:'GATIS',livery:'gatis',real:true,tune:built.gatis},
 vietejais:{name:'Klusais no Dārza ielas',kind:'golf',color:'#24543a',pace:.78,slip:.07,bold:.35,night:true,plate:'KLUSAIS'},
 liepajnieks:{name:'Svešais no Liepājas',kind:'bmw',color:'#d8d9d4',pace:.79,slip:.06,bold:.45,night:true,plate:'LIEPĀJA'},
 vainodnieks:{name:'Vaiņodes Zibens',kind:'e91',color:'#c25a12',pace:.77,slip:.06,bold:.6,night:true,plate:'ZIBENS'},
 pensionars:{name:'Vectētiņš',kind:'golf',color:'#8a7a52',pace:.79,slip:.05,bold:.55,night:true,plate:'VECTĒVS'},
 // The race the game begins with, see story.js. It never reaches the finish.
 spainis:{name:'Gatis',car:'VW Golf 4 R32',kind:'golf',color:'#8d9498',pace:.72,slip:.03,power:{getz:.42},snow:{getz:.80},plate:'GATIS',tune:{turbo:false,sprauslas:false,ecu:0}},
 leisis:{name:'Kaimiņš no Lietuvas',kind:'bmw',color:'#e0b21c',pace:.80,slip:.04,bold:.65,night:true,plate:'KAIMIŅŠ'},
 // The master of the Līgo track. His car is what it is, whoever comes. On loose ground he drives sideways, see rally.js. He holds nothing
 // back: with 430 PS on gravel tyres only the best drivers in the best cars are level with him. Only on the easy level his tyres are worse, `rally` in difficulty.js.
 ligonis:{name:'E.Z',car:'Audi 80 quattro 2.2 turbo',kind:'audi80r',pace:.9,snow:{bmw:1},slip:.03,bold:1,rally:true,plate:'LĪGO 21',fit:'pieci cilindri · grants riepas',tune:{izputejs:true},
  ice:{studs:true}}, // what he brings to the ploughed ice
 // Strangers who only come for a drag.
 karlis:{name:'Kārlis no Bunkas',kind:'golf3t',color:'#3c5a8c',pace:.74,slip:.07,miss:.46,bold:.1,plate:'BUNKA'},
 inga:{name:'Inga no Tadaiķiem',kind:'b6',color:'#c9ccd1',pace:.75,slip:.07,miss:.43,bold:.15,night:true,plate:'INGA'},
 rihards:{name:'Rihards no Durbes',kind:'bora',color:'#1d3f73',pace:.76,slip:.06,miss:.4,bold:.2,plate:'DURBE'},
 lauma:{name:'Lauma no Liepājas',kind:'tt',color:'#8f1a1f',pace:.78,slip:.05,miss:.32,bold:.4,night:true,plate:'LAUMA'},
 vilnis:{name:'Vilnis no Vaiņodes',kind:'passat',color:'#2c4a38',pace:.78,slip:.05,miss:.27,bold:.4,plate:'VILNIS'},
 kristaps:{name:'Kristaps no Rīgas',kind:'e39',color:'#15171b',pace:.80,slip:.04,miss:.2,bold:.6,night:true,plate:'RĪGA'},
 darjus:{name:'Darjus no Skodas',kind:'s4',color:'#e3e5e6',pace:.82,slip:.03,miss:.11,bold:.8,plate:'DARJUS'},
 // Strangers who only come to drift. They stand and watch, what they score is in drift.js.
 janka:{name:'Janka no Grobiņas',kind:'e46t',color:'#d9dbd6',pace:.72,slip:.08,plate:'GROBIŅA'},
 madara:{name:'Madara no Aizputes',kind:'bmw',color:'#5b2a86',pace:.76,slip:.07,night:true,plate:'MADARA'},
 rolands:{name:'Rolands no Nīcas',kind:'e39',color:'#1f3d2f',pace:.77,slip:.06,plate:'NĪCA'},
 justs:{name:'Justs no Saldus',kind:'e91',color:'#b3261b',pace:.79,slip:.05,night:true,plate:'SALDUS'},
 marks:{name:'Marks no Ventspils',kind:'e46t',color:'#1d4f8a',pace:.80,slip:.05,plate:'VENTA'},
 sintija:{name:'Sintija no Talsiem',kind:'cls500',color:'#e6e6e2',pace:.81,slip:.04,plate:'SINTIJA'},
 // Strangers of the radars.
 ilze:{name:'Ilze no Pāvilostas',kind:'bora',color:'#c8a02a',pace:.75,slip:.07,bold:.3,plate:'ILZE'},
 ivo:{name:'Ivo no Skrundas',kind:'passat',color:'#5a1f28',pace:.77,slip:.06,bold:.45,plate:'SKRUNDA'},
 zane:{name:'Zane no Alsungas',kind:'e46t',color:'#2f6b62',pace:.76,slip:.06,bold:.4,plate:'ALSUNGA'},
 donats:{name:'Donāts no Kuldīgas',kind:'bmw',color:'#e06a12',pace:.83,slip:.03,plate:'DONĀTS'},
 // Those who wait beside the road with cars of their own, whoever comes: `street`.
 ...Object.fromEntries(racers.map(({who,name,kind,color,tune,miss,bold,plate})=>[who,{name,kind,color,tune,miss,bold,plate,pace:.78,slip:.05,street:true}]))
};
/** They race in every mode. Whoever of them comes takes the seat of one of the regulars of that race and is as good as he is, see drawn(). */
const newcomers={
 mareks:{name:'Mareks no Nīkrāces',kind:'gsx',color:'#2f7a4f',pace:.77,slip:.06,miss:.3,bold:.45,plate:'NĪKRĀCE'},
 sandra:{name:'Sandra no Vērgales',kind:'a4',color:'#a3322c',pace:.77,slip:.06,miss:.3,bold:.45,plate:'SANDRA'},
 oskars:{name:'Oskars no Rucavas',kind:'e36',color:'#e2c23a',pace:.77,slip:.06,miss:.3,bold:.45,plate:'RUCAVA'},
 baiba:{name:'Baiba no Embūtes',kind:'tt',color:'#3a6ea5',pace:.77,slip:.06,miss:.3,bold:.45,plate:'BAIBA'},
 andris:{name:'Andris no Virgas',kind:'zigulis',color:'#c9b78a',pace:.77,slip:.06,miss:.3,bold:.45,plate:'VIRGA'},
 dace:{name:'Dace no Gaviezes',kind:'golf',color:'#7a3f8f',pace:.77,slip:.06,miss:.3,bold:.45,plate:'DACE'},
 reinis:{name:'Reinis no Otaņķiem',kind:'gc8',color:'#1f4fa0',pace:.77,slip:.06,miss:.3,bold:.45,plate:'OTAŅĶI'},
 agnese:{name:'Agnese no Bārtas',kind:'e90',color:'#d4d7da',pace:.77,slip:.06,miss:.3,bold:.45,plate:'AGNESE'},
 jurgis:{name:'Jurģis no Kazdangas',kind:'passat',color:'#5b4a32',pace:.77,slip:.06,miss:.3,bold:.45,plate:'JURĢIS'},
 evita:{name:'Evita no Cīravas',kind:'bora',color:'#c4502a',pace:.77,slip:.06,miss:.3,bold:.45,plate:'EVITA'}
};
Object.assign(bosses,newcomers);
/** Who waits on which route. A sprint or laps against strangers are always four cars: the player and three of them. */
const events=[
 {id:'arvids',route:'arvids',rivals:['arvids']},
 {id:'velta',route:'velta',rivals:['velta']},
 {id:'eduards',route:'eduards',rivals:['eduards']},
 {id:'anda',route:'anda',rivals:['anda']},
 {id:'dubults',route:'dubults',rivals:['tomass']},
 {id:'eriks',route:'eriks',rivals:['eriks']},
 {id:'klavs',rivals:['klavs'],drift:true},
 {id:'gatis',route:'gatis',rivals:['gatis']},
 {id:'barons',route:'barons',rivals:['barons']},
 ...['ralfs','skaidrite','komandieris'].map(id=>({id,route:id,rivals:[id]})),
 {id:'dzirnavas',route:'dzirnavas',rivals:['maiznieks','vietejais','ilze']},
 {id:'piecas',route:'piecas',rivals:['vietejais','liepajnieks','vainodnieks'],night:true},
 {id:'kiwi',route:'kiwi',rivals:['maiznieks','lauksaimnieks','zane']},
 {id:'uguns',route:'uguns',rivals:['lauksaimnieks','vietejais','ivo']},
 {id:'zalu',route:'zalu',rivals:['maiznieks','ivo','zane']},
 {id:'grants1',route:'grants1',rivals:['vietejais','ilze','ivo']},
 {id:'garnizons',route:'garnizons',rivals:['maiznieks','lauksaimnieks','zane']},
 {id:'grants2',route:'grants2',rivals:['lauksaimnieks','maiznieks','ilze']},
 {id:'dzirnavu',route:'dzirnavu',rivals:['maiznieks','vietejais','zane']},
 {id:'komandants',route:'komandants',rivals:['lauksaimnieks','ivo','ilze']},
 {id:'diena1',route:'diena1',rivals:['maiznieks','vietejais','lauksaimnieks']},
 {id:'gramzda',track:iceRoute,rivals:['ilze','lauksaimnieks','maiznieks'],alike:true},
 {id:'vecpils',track:vecpilsRoute,rivals:['lauksaimnieks','ilze','maiznieks']},
 {id:'diena2',route:'diena2',rivals:['lauksaimnieks','maiznieks','ivo']},
 {id:'nakts1',route:'nakts1',rivals:['vietejais','liepajnieks','pensionars'],night:true},
 {id:'nakts2',route:'nakts2',rivals:['vainodnieks','pensionars','leisis'],night:true},
 {id:'nakts3',route:'nakts3',rivals:['leisis','liepajnieks','vainodnieks'],night:true},
 {id:'vainode',route:'vainode',rivals:['vilnis','rihards','darjus']},
 {id:'serviss',route:'serviss',rivals:['karlis','rolands','marks']},
 {id:'varti',route:'varti',rivals:['sintija','vilnis','rihards']},
 {id:'baznicas',route:'baznicas',rivals:['karlis','marks','rihards']},
 {id:'valnu',route:'valnu',rivals:['rolands','vilnis','darjus']},
 {id:'paplaka',route:'paplaka',rivals:['karlis','rolands','sintija']},
 {id:'kingu',route:'kingu',rivals:['marks','sintija','darjus']}
];
// The second race against a boss. `drag` is a sprint on a straight road, where each keeps to
// his lane; its figures in balance.js are under the name with a 2. `drift` is in drift.js.
const seconds=[
 {id:'arvids2',route:'arvids2',rivals:['arvids'],drag:true},
 {id:'velta2',route:'velta2',rivals:['velta']},
 {id:'eduards2',rivals:['eduards'],drift:true},
 {id:'anda2',rivals:['anda'],duel:true},
 {id:'dubults2',route:'dubults2',rivals:['tomass']},
 {id:'eriks2',route:'eriks2',rivals:['eriks']},
 {id:'klavs2',route:'klavs2',rivals:['klavs']},
 {id:'klavs3',route:'klavs3',rivals:['klavs']},
 {id:'gatis2',route:'gatis2',rivals:['gatis']},
 {id:'gatis3',route:'gatis3',rivals:['gatis']},
 {id:'barons2',route:'barons2',rivals:['barons'],drag:true},
 ...['ralfs','skaidrite','komandieris'].map(id=>({id:id+'2',route:id+'2',rivals:[id],drag:true}))
];
/** Drags against strangers, among the ordinary races. `home`: the race has the name of his town, so nobody takes his seat. */
const strangers=[
 {id:'arvids-drags1',route:'arvids-drags1',rivals:['karlis'],drag:true},
 {id:'arvids-drags3',route:'arvids-drags3',rivals:['inga'],drag:true,night:true},
 {id:'tomasa-drags',route:'tomasa-drags',rivals:['vilnis'],drag:true},
 {id:'drags1',route:'drags1',rivals:['rihards'],drag:true,home:true},
 {id:'drags2',route:'drags2',rivals:['lauma'],drag:true,night:true},
 {id:'drags3',route:'drags3',rivals:['vilnis'],drag:true},
 {id:'drags4',route:'drags4',rivals:['kristaps'],drag:true,night:true,home:true},
 {id:'drags5',route:'drags5',rivals:['darjus'],drag:true}
];
/** Drags against the people beside the road. */
const street=racers.map(({id,who})=>({id,route:id,rivals:[who],drag:true}));
/** And drift contests against them. */
const sliders=[
 {id:'drifts1',rivals:['janka'],drift:true},
 {id:'drifts2',rivals:['madara'],drift:true,night:true},
 {id:'drifts3',rivals:['rolands'],drift:true},
 {id:'drifts4',rivals:['justs'],drift:true,night:true},
 {id:'drifts5',rivals:['marks','sintija','donats'],drift:true},
 {id:'drifts6',rivals:['marks'],drift:true}
];
/** And the radars, where the sum of the speeds counts. */
const trapped=[{id:'radars1',route:'radars1',rivals:['ilze','ivo','zane']},{id:'radars2',route:'radars2',rivals:['ilze','ivo','zane']},{id:'radars3',route:'radars3',rivals:['ilze','ivo','zane']},{id:'radars4',route:'radars4',rivals:['ilze','ivo','zane']}];
/** The knock-out: `out`, the last one of every lap leaves the race. */
const knockouts=[{id:'izkrit1',route:'izkrit1',rivals:['lauksaimnieks','ilze','maiznieks'],out:true},{id:'lauku',route:'lauku',rivals:['lauksaimnieks','ilze','ivo'],out:true},{id:'parka',route:'parka',rivals:['lauksaimnieks','ilze','maiznieks'],out:true},{id:'uzvaras',route:'uzvaras',rivals:['maiznieks','ivo','zane'],out:true},{id:'mineralu',route:'mineralu',rivals:['vietejais','ivo','zane'],out:true}];
/** Follow the leader: no route at all, see leader.js. */
const duels=[{id:'lideris1',rivals:['zane'],duel:true},{id:'lideris2',rivals:['ivo'],duel:true},{id:'lideris3',rivals:['marks'],duel:true}];
events.push(...seconds,...strangers,...trapped,...knockouts,...street,...duels,...sliders,{id:'sakums',rivals:['spainis'],story:true,lead:6},...Object.entries(masterRoutes).map(([id,track])=>({id,rivals:['ligonis'],track}))); // lead: the Golf stands where film/scene02.js needs it
/** The routes of all drags. */
export const drags=events.filter(e=>e.drag).map(e=>e.route);
/** Everything that is driven on a route; drift contests and duels have none. */
export const races=events.filter(e=>!e.drift&&!e.story&&!e.track&&!e.duel);
/** The courses of everything that is won on the road, for races of the players: all but the drags. A new race of the career is among them by itself, and those of E.Z are not: the same tracks are there with their own laps. */
export const circuits=events.filter(e=>!e.drag&&!masterRoutes[e.id]&&(e.track||e.route)&&(winter||e.track!==iceRoute)).map(e=>e.track||routes[e.route]);
export const rivals=id=>{const e=events.find(e=>e.id===id);return e.rivals.map(key=>({id:key,...bosses[key],...e.track?.ground===PACKED_ICE&&bosses[key].ice}))};
// The races whose seats the newcomers share with the regulars: all but those of the bosses, of the people beside the road and of the story.
const mixed=events.filter(e=>!e.story&&!e.home&&e.rivals.every(key=>!bosses[key].tune)),fresh=Object.keys(newcomers);
/** How many seats of the race `k` go to them: every second time one more. */
const given=(k,turn)=>(mixed[k].rivals.length>1)+(k+turn)%2;
/**
 * Who comes to this race after `turn` wins: rivals(), with newcomers in some of the seats. In turn, not by luck, so that nobody is there all the time.
 * One of them has `seat`, whose place he took: he drives, shifts and drifts exactly as well.
 */
export function drawn(id,turn=0){
 const all=rivals(id),k=mixed.findIndex(e=>e.id===id),n=all.length;if(k<0)return all;
 // They are dealt out like cards: this race goes on where the one before it stopped.
 let next=turn%2*5+Math.floor(turn/2)*3;for(let i=0;i<k;i++)next+=given(i,turn);
 for(let j=0;j<given(k,turn);j++){
  const seat=(k+turn+j)%n,was=all[seat],who=fresh[(next+j)%fresh.length],{name,kind,color,plate}=newcomers[who];
  all[seat]={...was,id:who,seat:was.id,name,color,plate,kind:mixed[k].drift?was.kind:kind}; // a drift needs rear-wheel drive
 }
 return all;
}
/** The strangers: whoever is neither a boss with his own car nor part of the story. */
const guest=b=>!b.tune;
/**
 * Everyone who starts in this race against the player's car as it is now, `spec`: a boss in his own car with as many parts as he needs, see risen(), the strangers in
 * cars that are about as quick, each with `kind`, `tune` and the tyres in `tune`. `turn` is how often the race has been won: after
 * every win they choose again, and some of them are others, see drawn(). With `alike` they have his driven wheels and his horsepower, too. The same figures always give the same list. In a drift contest nobody comes without rear-wheel drive. To the radars nobody brings the Civic: Gatis wanted it out.
 */
export function lineup(id,spec=specs.bmw,{snow=winter,turn=0}={}){
 const e=events.find(e=>e.id===id),all=drawn(id,turn),guests=all.filter(guest);
 const cars=e.alike?twins(id,guests.length,spec,{snow,turn}):field(id,guests.map(b=>b.kind),spec,{drag:!!e.drag,snow,turn,only:e.drift?s=>s.drive==='rear'&&!s.coupling:trapped.includes(e)?s=>s!==specs.civic:null});
 return all.map(b=>{const i=guests.indexOf(b);return b.street?owner(b,spec,snow):i<0?b.real&&!e.drift?risen(b,spec,snow,!!e.drag):b:{...b,kind:cars[i].kind,tune:cars[i].tune,equal:true}});
}
/** A boss against this very car of the player's: `tune` is never less than his own, `even` see raised() in field.js. */
const risen=(b,spec,snow,drag)=>({...b,...raised(b.kind,b.tune,spec,specs[spec.id]||spec,(tune,white)=>fitted({...b,tune},'raised',drag,1,white),{drag,snow})});
/** Somebody from beside the road in his own car, on the same kind of tyres as the player. */
const owner=(b,spec,snow)=>({...b,tune:{...b.tune,...rubber(spec,snow)},equal:true});
/** Horsepower of a stranger from lineup(), for the player to read. */
export const powerOf=b=>Math.round(peak(fit(b.kind,b.tune)).ps);
/** Somebody by his id, a stranger in what he would bring against this car as it left the factory. */
const known=(who,against,snow,drag)=>{
 if(typeof who!=='string')return who;
 const b=bosses[who];if(b.street)return owner(b,specs[against]||specs.bmw,snow);if(!guest(b))return b;
 const [c]=field(who,[b.kind],specs[against]||specs.bmw,{drag,snow});return {...b,...c,equal:true};
};
/** `power`, `snow` or `pace` against this car of the player's: from balance.js. The Getz of the story is above. */
const share=(id,what,against)=>{
 const i=['power','pace','snow'].indexOf(what),row=balance[id]?.[against];
 return row?row[i]:what==='pace'?1:bosses[id][what]?.[against]??bosses[id][what]?.bmw??1;
};
for(const id in bosses)bosses[id].id=id;
/** The car of a boss with his own parts in it, on the tyres for this race. */
function fitted(b,name,drag,grip=1,snow=winter,power=1){
 const {torque:own=1,load=0,...parts}=b.tune,{riepas,radzes}=shod(drag,snow),rubber=radzes?tyres.radzes.snow:tyres[riepas]?.dry,torque=own*power,made=tuned(bases[b.kind],{...parts,rival:true}),on=made.tyre.on,R=ride(parts),car=on?.dry?{...made,tyre:{...made.tyre,on:{...on,dry:on.dry.map((v,i)=>i>1?v:i?v/R.loose:v/R.grip*R.boss)}}}:made,kg=car.mass.kg+load; // what the suspension gives a boss, see `boss` in tuning.js
 return tune(car,name,{mass:{...car.mass,kg,yaw:car.mass.yaw*kg/car.mass.kg},torque,boost:Math.max(1,torque),grip:grip*(rubber?.[0]??1),digs:driven(car)==='rear'});
}
/** The same for a stranger from lineup(): all of it is in his `tune`. */
const lent=(b,name,grip,power)=>tune(fit(b.kind,b.tune),name,{torque:power,boost:Math.max(1,power),grip});
/** `who` is an id or an entry of lineup(), `level` the difficulty, see difficulty.js. */
export function rivalSpec(who,against='bmw',snow=winter,level){
 const b=known(who,against,snow,false),{id}=b,L=levelOf(level),{power}=L,grip=L.grip*(b.rally?L.rally[+snow]:1);if(b.real)return fitted(b,'rival-'+id,false,grip,snow,power);if(b.equal)return lent(b,'rival-'+id,grip,power);
 const k=share(id,'power',against)*power;
 const base=bases[b.kind],car=tune(base,'rival-'+id+(b.studs?'-radzes':''),{torque:k,boost:Math.max(1,k),grip});
 return b.studs?{...car,tyre:{...car.tyre,on:{snow:tyres.radzes.snow}}}:car;
}
/** The same for a drag: his own engine and tyres, other tyres on snow. What the player's parts gave him there and the boss's did not, `left`, comes back in the grip, up to all that studs give. */
export function dragSpec(who,against='bmw',snow=winter,row,level){
 const b=known(who,against,snow,true),{id}=b,L=levelOf(level);if(b.equal)return lent(b,'drag-'+id,L.grip,L.power);
 const [,dry,cold]=row||balance[id+'2']?.[against]||[1,1,1],white=Math.max(cold,Math.min(1,cold*(b.left||1)**2));return fitted(b,'drag-'+id,true,(snow?white:dry)*L.grip,snow,L.power);
}
/** What a boss brings to this race, for the player to read: {ps,tune,shod}, his tyres in `shod`. `who` is an id, for his car as it always is, or an entry of lineup(). Null for a stranger, whose car depends on the player's. `fit` says it in words for a car that is in no workshop. */
export const brings=(who,drag=false,level)=>{const b=typeof who==='string'?bosses[who]:who;return b.real||b.fit?{ps:Math.round(peak(drag?dragSpec(b,undefined,undefined,undefined,level):rivalSpec(b,undefined,undefined,level)).ps),tune:b.tune,shod:shod(drag,winter)}:null};
/** Nobody misjudges a straight. */
export const SPRINT={pace:1,slip:0},LANE=-1.75; // metres from the middle, as on the grid
const body=(kind,spec,place)=>({x:place.x,z:place.z,dir:place.dir,speed:0,steer:0,slip:0,braking:false,gas:0,km:0,turn:0,spin:0,scrub:0,locked:false,kind,spec,phys:null,engine:null,body:null});

const REACH=60; // steps of 20 cm to either side in which he looks for asphalt
/** The middle of the road with every corner drawn out over some thirty metres. The ends stay where they are. */
function rounded(track){
 const n=track.length;let x=Float64Array.from(track,p=>p[0]),z=Float64Array.from(track,p=>p[1]),u=x.slice(),v=z.slice();
 for(let round=0;round<200;round++){
  for(let i=1;i<n-1;i++){u[i]=(x[i-1]+2*x[i]+x[i+1])/4;v[i]=(z[i-1]+2*z[i]+z[i+1])/4}
  [x,u]=[u,x];[z,v]=[v,z];
 }
 return track.map((_,i)=>[x[i],z[i]]);
}
/** Runs work that is cut into pieces, a generator, to its end at once. */
export const whole=job=>{let r;do r=job.next();while(!r.done);return r.value};
/** The line through the corners: from the outer edge of the asphalt to the inner one and out again. */
const lines=new WeakMap(),plotting=new WeakMap();
function racingLine(route){return lines.get(route)||whole(lineBits(route))}
/** The same a piece at a time: it takes a phone up to a second. Whoever asks next goes on where the last one stopped. */
export function* lineBits(route){
 while(!lines.has(route)){
  if(!plotting.has(route))plotting.set(route,plot(route));
  try{plotting.get(route).next()}catch(e){plotting.delete(route);throw e}
  yield;
 }
 plotting.delete(route);return lines.get(route);
}
function* plot(route){
 const T=route.track,n=T.length,[cx,cz,low,high,off,x,z,bend]=Array.from({length:8},()=>new Float64Array(n));
 // Where the middle of his car may be: anywhere on his own road, and on the asphalt of the rounded corner on the inside of a bend.
 const {rough}=route,dirt=i=>rough&&(rough[i]||rough[Math.max(0,i-6)]||rough[Math.min(n-1,i+6)])?1:0;
 const walls=route.walls||[],shut=(u,v)=>blocked(u,v,1.3,false,true,winter)||!!walls.length&&gapAt(walls,u,v)<TYRES_OFF; // the tyres of this race stand only while it is on
 const own=(u,v,i,more=-SIDE)=>{for(let d=0;d<=12;d++)for(const k of d?[i-d,i+d]:[i])if(k>=0&&k<n&&(T[k][0]-u)**2+(T[k][1]-v)**2<=(T[k][2]+more)**2+1)return true;return false};
 const cut=i=>route.lanes&&T[i][2]>=2?CUT:0; // in a lane itself the fences are too near
 const paved=(u,v,i)=>Math.hypot(T[i][0]-u,T[i][1]-v)<T[i][2]+8&&cornerAt(u,v,.24)&&surface({x:u,z:v}).type<=dirt(i);
 // By a roundabout the asphalt goes on past the edge of the road drawn on the map, up to the kerbs of its islands: two metres of that are his as well, where they lie beside his own.
 const sweeps=i=>{const e=T[Math.max(0,i-8)],f=T[Math.min(n-1,i+8)];return Math.abs((T[i][0]-e[0])*(f[1]-T[i][1])-(T[i][1]-e[1])*(f[0]-T[i][0]))>SHARP};
 const round=new Uint8Array(n);if(!route.loose)for(let i=0;i<n;i++)if(sweeps(i)||closest(T[i][0],T[i][1]).s?.r.circle)for(let k=Math.max(0,i-14);k<Math.min(n,i+15);k++)round[k]=1;
 const apron=(u,v,i)=>[-SIDE,SIDE].every(s=>{const a=u+cx[i]*s,b=v+cz[i]*s,q=closest(a,b);return q.s&&q.d<q.s.r.w/2+APRON&&surface({x:a,z:b}).type<=dirt(i)});
 const open=(u,v,i,inside)=>(own(u,v,i,inside?cut(i)-SIDE:-SIDE)||inside&&[-SIDE,SIDE].every(s=>own(u+cx[i]*s,v+cz[i]*s,i,0)||paved(u+cx[i]*s,v+cz[i]*s,i)))&&!shut(u,v);
 // The rays across the road start from its middle with the junctions rounded off, so that they never cross on the
 // way to the inside of a sharp corner. The bends at Līgo are round already.
 const M=route.loose?T:rounded(T);
 const less=new Float64Array(n),more=new Float64Array(n),bent=new Float64Array(n);
 for(let i=0;i<n;i++){
  const near=route.loose?4:2,a=M[Math.max(0,i-near)],b=M[Math.min(n-1,i+near)],dir=Math.atan2(b[0]-a[0],a[1]-b[1]),[u,v]=M[i];
  cx[i]=Math.cos(dir);cz[i]=Math.sin(dir);
  // Which way the road bends here: above 0 to the right.
  const e=T[Math.max(0,i-8)],f=T[Math.min(n-1,i+8)],way=(T[i][0]-e[0])*(f[1]-T[i][1])-(T[i][1]-e[1])*(f[0]-T[i][0]);
  const mid=(u-T[i][0])*cx[i]+(v-T[i][1])*cz[i];
  // Of the stretches that are open along the ray the one nearest to the middle is his.
  const reach=Math.abs(way)>30?REACH:Math.min(REACH,Math.ceil((T[i][2]+Math.abs(mid)+2)*5));let from=null,best=Infinity,real=false,mine=null,closer=Infinity;
  for(let k=-reach;k<=reach+1;k++){
   const d=k*.2,X=u+cx[i]*d,Z=v+cz[i]*d,his=k<=reach&&open(X,Z,i,(d+mid)*way>0&&Math.abs(way)>30),yes=his||k<=reach&&round[i]&&apron(X,Z,i)&&!shut(X,Z);
   if(his)mine??=d;else if(mine!==null){const to=d-.2,far=Math.max(0,mine,-to);if(far<closer){closer=far;less[i]=mine;more[i]=to}mine=null}
   if(yes){from??=d;real||=his}else if(from!==null){const to=d-.2,far=Math.max(0,from,-to);if(real&&far<best){best=far;low[i]=from;high[i]=to}from=null;real=false}
  }
  bent[i]=way;yield;
 }
 // Of that asphalt beside the road he takes as much as goes on evenly: a notch in its edge would put a kink into the line.
 for(const [edge,road,s] of [[high,more,1],[low,less,-1]]){
  const gain=edge.map((e,i)=>{let g=Infinity;for(let k=Math.max(0,i-1);k<=Math.min(n-1,i+1);k++)g=Math.min(g,Math.max(0,(edge[k]-road[k])*s));return g});
  for(let i=1;i<n;i++)gain[i]=Math.min(gain[i],gain[i-1]+.5);for(let i=n-2;i>=0;i--)gain[i]=Math.min(gain[i],gain[i+1]+.5);
  for(let i=0;i<n;i++)if((edge[i]-road[i])*s>0)edge[i]=road[i]+gain[i]*s;
 }
 for(let i=0;i<n;i++){
  // Out of a bend a car drifts wide, so only the inner edge is taken to the last inch.
  const spare=Math.min(route.loose?LOOSE:dirt(i)?slides(high[i]-low[i]):SPARE,(high[i]-low[i])/2);
  // In a lane not quite: its corners have no kerb to run over.
  const inch=T[i][2]<2?Math.min(.8,(high[i]-low[i])/2):0;
  high[i]-=bent[i]<30?spare:inch;low[i]+=bent[i]>-30?spare:inch;
 }
 // One ray that finds another piece of asphalt than those before and after it would put a kink into the line.
 for(let i=1;i<n-1;i++)if(high[i]<Math.min(low[i-1],low[i+1])||low[i]>Math.max(high[i-1],high[i+1])){low[i]=Math.max(low[i-1],low[i+1]);high[i]=Math.max(low[i],Math.min(high[i-1],high[i+1]))}
 // Past the point where two rays come together the line would turn back on itself.
 for(let i=1;i<n;i++){
  const c=cx[i-1]*cz[i]-cz[i-1]*cx[i],b=Math.hypot(M[i][0]-M[i-1][0],M[i][1]-M[i-1][1]);
  if(Math.abs(c)<.01)continue;
  const most=.8*b/Math.abs(c);for(const k of [i-1,i])if(c>0)high[k]=Math.max(low[k],Math.min(high[k],most));else low[k]=Math.min(high[k],Math.max(low[k],-most));
 }
 const put=(i,o)=>{off[i]=clamp(o,low[i],high[i]);x[i]=M[i][0]+cx[i]*off[i];z[i]=M[i][1]+cz[i]*off[i]};
 for(let i=0;i<n;i++)put(i,0);
 // How sharply the way a, b, c turns at b: one over the radius of the circle through them.
 const turn=(ax,az,bx,bz,ex,ez)=>{const p=bx-ax,q=bz-az,r=ex-bx,s=ez-bz;return 2*(p*s-q*r)/Math.max(1e-6,Math.sqrt((p*p+q*q)*(r*r+s*s)*((ex-ax)**2+(ez-az)**2)))};
 const at=(i,j,k)=>turn(x[i],z[i],x[j],z[j],x[k],z[k]);
 // Every point moves to where the way bends as much as just before and just after it, first in long strokes
 // and then finer. So the bend spreads as far as the edges let it: wide in, tight at the apex, wide out.
 for(const span of [16,8,4,2,1]){
  for(let round=0;round<ROUNDS*Math.sqrt(span);round++){for(let i=2*span;i<n-2*span;i+=span){
   const p=i-span,q=i+span,before=at(p-span,p,i),after=at(i,q,q+span),l=Math.sqrt((x[i]-x[p])**2+(z[i]-z[p])**2),r=Math.sqrt((x[q]-x[i])**2+(z[q]-z[i])**2),want=(r*before+l*after)/(l+r);
   // On the straight between its neighbours it would not bend at all; a little off it shows how much a metre does.
   const dx=x[q]-x[p],dz=z[q]-z[p],flat=((x[p]-M[i][0])*dz-(z[p]-M[i][1])*dx)/((cx[i]*dz-cz[i]*dx)||1e-9);
   const some=turn(x[p],z[p],M[i][0]+cx[i]*(flat+.1),M[i][1]+cz[i]*(flat+.1),x[q],z[q]);
   if(Math.abs(some)>1e-9)put(i,flat+.1*want/some);
  }yield}
  // The points between them follow the same curve, for the next finer round.
  if(span>1)for(let i=2*span;i<n-3*span;i+=span){const m=i+span/2,h=span/2;put(m,(9*(off[i]+off[i+span])-off[i-span]-off[i+2*span])/16);for(let k=1;k<h;k++){put(i+k,off[i]+(off[m]-off[i])*k/h);put(m+k,off[m]+(off[i+span]-off[m])*k/h)}}
 }
 if(!route.loose)yield* hurry(n,M,{cx,cz,low,high,off,x,z},turn);
 // Both sides of the car stay off the grass, and off the gravel beside asphalt.
 const type=(i,t,d)=>surface({x:x[i]+(x[i+1]-x[i])*t+cx[i]*d,z:z[i]+(z[i+1]-z[i])*t+cz[i]*d}).type;
 if(!route.loose)for(let i=1;i<n-1;i++){
  if(i%32===31)yield;
  for(let k=0;k<9;k++){
   let side=0,worst=0;for(const s of [-1,1])for(const t of T[i][2]<2?[0,.25,.5,.75]:[0,.5]){const g=type(i,t,s*(T[i][2]<2?1.8:s*bent[i]>30?.8-cut(i):.8));if(g>worst){worst=g;side=s}}
   if(!worst||worst<2&&(k>1||route.gravel||type(i,0,0)))break;
   const [by,far]=worst<2?[.12,18]:[.25,5]; // from gravel gently, or he would have to lift on a straight
   for(let m=Math.max(1,i-far+1);m<Math.min(n-1,i+far);m++)put(m,off[m]-side*by*(1+Math.cos(Math.PI*(m-i)/far))/2);
  }
 }
 for(let i=3;i<n-3;i++)bend[i]=Math.abs(at(i-3,i,i+3));
 // The same for whoever keeps his distance to the edge instead of cutting across.
 const road=new Float64Array(n);for(let i=4;i<n-4;i++){
  let most=0;for(let k=Math.max(0,i-6);k<=Math.min(n-1,i+6);k++)most=Math.max(most,bend[k]);
  road[i]=Math.max(bend[i],Math.min((1+.35*Math.min(1,most/.02))*most,Math.abs(turn(...M[i-4],...M[i],...M[i+4])))); // the middle of a junction is sharper than anybody drives it
 }
 // The bends one by one: where each begins and ends, its sharpest point and `side`, 1 when it turns to the right.
 const corners=[];
 for(let i=1;i<n-1;i++)if(bend[i]>.016){
  const from=i;let apex=i;while(i<n-1&&bend[i]>.016){if(bend[i]>bend[apex])apex=i;i++}
  const p=apex-3,q=apex+3;if(p>=0&&q<n)corners.push({from,apex,to:i,side:Math.sign((x[apex]-x[p])*(z[q]-z[apex])-(z[apex]-z[p])*(x[q]-x[apex]))||1});
 }
 // Whoever fights off this line must see the end of a row of tyres coming: before and after it his room narrows bit by bit.
 if(walls.length)for(const [from,to,by] of [[1,n,-1],[n-2,-1,1]])for(let i=from;i!==to;i-=by){
  low[i]=Math.max(low[i],off[i]+Math.min(0,low[i+by]-off[i+by]-TYRES_NEAR));high[i]=Math.min(high[i],off[i]+Math.max(0,high[i+by]-off[i+by]+TYRES_NEAR));
 }
 // Two more ways through every bend, for a fight. `tight` closes the inside from the way in to the apex, for defending and for an attack there:
 // slower, but nobody gets past on that side. `wide` stays outside, turns in late and is early on the throttle: to go round somebody or to cut back behind him.
 const ways={};if(!route.loose)for(const name of ['tight','wide']){
  const o=off.slice(),X=x.slice(),Z=z.slice(),lo=low.slice(),hi=high.slice(),curve=bend.slice();
  const place=(i,d)=>{o[i]=clamp(d,lo[i],hi[i]);X[i]=M[i][0]+cx[i]*o[i];Z[i]=M[i][1]+cz[i]*o[i]};
  for(let c=0;c<corners.length;c++){
   const {from,apex,to,side}=corners[c],a=Math.max(3,from-30,c?corners[c-1].to:0),b=Math.min(n-4,to+24,c+1<corners.length?corners[c+1].from:n);if(b-a<8)continue;
   const until=name==='tight'?apex:Math.round((from+apex)/2),into=Math.min(from,a+18);
   let least=Infinity,most=-Infinity;for(let i=a;i<=b;i++){least=Math.min(least,off[i]);most=Math.max(most,off[i])}
   for(let i=a+1;i<=until;i++){
    const t=clamp((i-a)/Math.max(1,into-a),0,1),room=(high[i]-low[i])*(1-t)+Math.min(LANES[name],high[i]-low[i])*t;
    // Where a side street opens the road is much wider: no further out than the racing line goes in this bend.
    if((side>0)===(name==='tight'))lo[i]=Math.max(low[i],Math.min(high[i]-room,most));else hi[i]=Math.min(high[i],Math.max(low[i]+room,least));
   }
   for(let i=a;i<=b;i++)place(i,o[i]);
   for(const span of [8,4,2,1]){
    if((b-a)<4*span)continue;
    const last=a+Math.floor((b-a)/span)*span;
    for(let round=0;round<12*Math.sqrt(span);round++)for(let i=a+span;i<=last-span;i+=span){
     const p=i-span,q=i+span,P=Math.max(0,p-span),Q=Math.min(n-1,q+span),before=turn(X[P],Z[P],X[p],Z[p],X[i],Z[i]),after=turn(X[i],Z[i],X[q],Z[q],X[Q],Z[Q]),l=Math.hypot(X[i]-X[p],Z[i]-Z[p]),r=Math.hypot(X[q]-X[i],Z[q]-Z[i]),want=(r*before+l*after)/(l+r);
     const dx=X[q]-X[p],dz=Z[q]-Z[p],flat=((X[p]-M[i][0])*dz-(Z[p]-M[i][1])*dx)/((cx[i]*dz-cz[i]*dx)||1e-9),some=turn(X[p],Z[p],M[i][0]+cx[i]*(flat+.1),M[i][1]+cz[i]*(flat+.1),X[q],Z[q]);
     if(Math.abs(some)>1e-9)place(i,flat+.1*want/some);
    }
    if(span>1)for(let i=a;i<last;i+=span)for(let k=1;k<span;k++)place(i+k,o[i]+(o[i+span]-o[i])*k/span);
    yield;
   }
  }
  for(let i=3;i<n-3;i++)curve[i]=Math.abs(turn(X[i-3],Z[i-3],X[i],Z[i],X[i+3],Z[i+3]));
  ways[name]={x:X,z:Z,off:o,bend:curve};
 }
 lines.set(route,{x,z,bend,road,low,high,cx,cz,off,corners,ways});
}
/** The evenest line is not always the quickest: round a roundabout or a tight corner a shorter arc and a straighter way out gain more than they cost.
 * So at every bend he tries small changes, and keeps those that save time to an ordinary car: `side`, `gas` and `brake` in m/s². */
const HURRY={side:7.6,gas:3.6,brake:8,top:40,tries:1000,swing:3,before:22,after:34};
function* hurry(n,M,{cx,cz,low,high,off,x,z},turn){
 let dice=1;const random=()=>(dice=dice*16807%2147483647)/2147483647,v=new Float64Array(n),k=new Float64Array(n),curve=i=>i<3||i>n-4?0:turn(x[i-3],z[i-3],x[i],z[i],x[i+3],z[i+3]),K=i=>Math.max(Math.abs(k[i]),Math.abs(k[i-1]),Math.abs(k[i+1]||0));
 const time=(a,b)=>{
  for(let i=a;i<=b;i++)v[i]=Math.min(HURRY.top,Math.sqrt(HURRY.side/Math.max(1e-4,K(i))));
  const step=i=>Math.sqrt((x[i]-x[i-1])**2+(z[i]-z[i-1])**2);
  for(let i=b-1;i>=a;i--)v[i]=Math.min(v[i],Math.sqrt(v[i+1]**2+2*HURRY.brake*step(i+1)));
  let t=0;for(let i=a+1;i<=b;i++){const d=step(i),u=v[i-1]**2,busy=Math.min(1,u*K(i-1)/HURRY.side);v[i]=Math.min(v[i],Math.sqrt(u+2*HURRY.gas*Math.sqrt(1-busy*busy)*d));t+=2*d/(v[i]+v[i-1])+HURRY.swing*Math.abs(k[i]-k[Math.max(0,i-3)])*v[i]/10}
  return t-v[b]*.12;
 };
 for(let i=0;i<n;i++)k[i]=curve(i);
 for(let i=4;i<n-4;i++)if(Math.abs(k[i])>.03){
  let to=i;for(let q=i;q<Math.min(n-4,i+60)&&q<to+12;q++)if(Math.abs(k[q])>.03)to=q;
  const a=Math.max(4,i-HURRY.before),b=Math.min(n-5,to+HURRY.after);let best=time(a,b);
  for(let t=0;t<HURRY.tries;t++){
   const c=i-14+random()*(to-i+34),w=4+random()*12,h=(random()-.5)*(t<HURRY.tries/2?2:.7),p=Math.max(a+1,Math.ceil(c-2*w)),q=Math.min(b-1,Math.floor(c+2*w));if(q<=p)continue;
   const old=off.slice(p,q+1);
   for(let m=p;m<=q;m++){const o=clamp(off[m]+h*Math.exp(-(((m-c)/w)**2)),low[m],high[m]);off[m]=o;x[m]=M[m][0]+cx[m]*o;z[m]=M[m][1]+cz[m]*o}
   const from=Math.max(a,p-3),end=Math.min(b,q+3);for(let m=from;m<=end;m++)k[m]=curve(m);
   const now=time(a,b);
   if(now<best-1e-4)best=now;
   else{for(let m=p;m<=q;m++){const o=old[m-p];off[m]=o;x[m]=M[m][0]+cx[m]*o;z[m]=M[m][1]+cz[m]*o}for(let m=from;m<=end;m++)k[m]=curve(m)}
   if(t%60===59)yield;
  }
  i=to+1;
 }
}
/** Metres of the road the two fighting lines keep to on the way into a bend. */
const LANES={tight:1.5,wide:1.4};
/** What his tyres hold on the road of this race. */
const holds=(spec,route,snow,rough=route.loose)=>rough?gripOn(spec.tyre,route.ground??1,snow):spec.tyre.grip*(snow?.46:1);
/**
 * Comeback: an opponent drives by how the player does. `push` begins a car's length behind him and grows to 1 when he is far behind, and down to -1 when he
 * is far ahead, so that a slower player is not left alone. He gets it in his engine and his tyres, so his speed still comes
 * from the physics. Side by side there is none: there he is as good as his driving. A boss and a stranger get the same.
 */
export const COMEBACK={behind:[3,35],ahead:[8,45],rate:1,home:40}; // metres where it begins and where it is all there, below 0 on the other side of the player, change a second, metres to the finish in which it fades
/** With the Joker in different laps the cars drive apart, and nobody holds up anybody: without this many metres the strangers would win far more often. */
const APART=18;
/** On the loose tracks nobody gets a tow and one mistake costs a lot, so there more of it is needed: `full`: the share of a duel's help he gets when he is behind, on clay, `wait`: times what he holds back when he is ahead, never more than `most`. */
const LOOSE_HELP={full:.55,wait:2.4,most:.4};
export function pushOf(lead,left){
 const {behind:[a,b],ahead:[c,d],home}=COMEBACK;
 return (lead<-a?clamp((-lead-a)/(b-a),0,1):-clamp((lead-c)/(d-c),0,1))*clamp(left/home,0,1);
}
/** His own spec with the engine and the tyres of that moment. Every opponent has his own copy, see tune(). */
export function strengthen(spec){
 const E=spec.engine,T=spec.tyre,torque=E.torque.map(q=>q[1]),{clutch}=E,{grip}=T;let was=[1,1];
 return (power,hold)=>{
  if(Math.abs(power-was[0])<.002&&Math.abs(hold-was[1])<.001)return;was=[power,hold];
  E.torque.forEach((q,i)=>q[1]=torque[i]*power);E.clutch=clutch*Math.max(1,power);T.grip=grip*hold;
 };
}
/** How he drives in a drag. The names are explained at SKILL in rival-skill.js. */
const PLAIN={dry:{look:[4,.45,.004],feed:.0022,damp:.05,tail:.4,past:1,loose:.11,hang:.35,early:.12,wide:.3,full:.8},
 snow:{look:[4,.50,.004],feed:.004,damp:.14,tail:.5,past:1.4,loose:.12,spin:1.1,hang:.35,early:.12,wide:0,full:.8}};
/** The same on a loose track, by the season and the driven wheels, found the same way on Vecpils, Līgo and the ice. Beside the figures of SKILL:
 * `slope` and `cap`: how much of his pace he dares there, `spin`: the turning on snow at which he lifts, `lift`: how much slower when carried
 * wide, `edge`: by how many metres, `haldex`: share and brake of a car with front drive that the rear wheels join. */
const TRACK={
 dry:{
  front:{look:[3.9499,.4592,.003],feed:.0045,damp:.09,tail:.2921,past:.2613,loose:.0704,hang:.306,early:.0619,wide:.4673,full:.57,slope:.2368,share:.88,narrow:.0462,knee:33.1284,over:.5531,brake:.4843,used:.99,lift:.3634,edge:.1712,part:.5636,least:.6224,turned:[.8281,.1964],slid:[1.7452,.182]},
  rear:{look:[5.282,.6225,.0044],feed:.0054,damp:.2239,tail:.356,past:.3324,loose:.1686,hang:.3038,early:.1287,wide:.171,full:.6974,slope:.4743,share:1.0133,narrow:0,knee:62.4222,over:.4251,brake:.6663,used:.99,lift:.1195,edge:.2551,part:.4647,least:.5311,turned:[1.038,.2867],slid:[1.0861,.5167]},
  all:{look:[2.1837,.4334,.004],feed:.003,damp:.0591,tail:.4,past:.5163,loose:.1199,hang:.2336,early:.1107,wide:.1764,full:.531,slope:.4754,share:.9917,narrow:.0515,knee:25.9838,over:.6952,brake:.8744,used:.92,lift:.2338,edge:.2091,part:1.5261,least:.5582,turned:[1.2276,.1492],slid:[1.2671,.1123],haldex:[.88,.658]}
 },
 snow:{
  front:{look:[4.5252,.4826,.0076],feed:.0076,damp:.1914,tail:.3282,past:.3639,loose:.1393,spin:.563,hang:.3009,early:.1259,wide:.0613,full:.8225,cap:.7646,share:1.1276,narrow:.0332,knee:22.2984,over:.6489,brake:.4095,used:.7909,lift:.1891,edge:.3461,part:.4432,least:.4789,turned:[.8449,.1658],slid:[.8067,.3582]},
  rear:{look:[3.0508,.7644,.0037],feed:.0121,damp:.3299,tail:.3894,past:.6057,loose:.3167,spin:.8601,hang:.1898,early:.0835,wide:.0389,full:1.1377,cap:.8569,share:1.0474,narrow:.0521,knee:38,over:.6189,brake:.5784,used:.99,lift:.2256,edge:.2954,part:.9002,least:.4469,turned:[.5226,.3895],slid:[.979,.2294]},
  all:{look:[3.2601,.5,.0027],feed:.0045,damp:.158,tail:.4208,past:.8542,loose:.12,spin:1.0141,hang:.3474,early:.1046,wide:.074,full:.8,cap:.8252,share:1,narrow:.0523,knee:47.1391,over:.4643,brake:.7409,used:.7339,lift:.3158,edge:.3898,part:1.0379,least:.8949,turned:[1.3333,0],slid:[1,.25],haldex:[.7893]}
 }
};
const heavyOf=spec=>clamp((spec.mass.kg-1500)/1000,0,1); // a van or a G63 sways and pushes wide
/** The share of the grip a driver with this `pace` uses: to four fifths all of what he dares, and at BEST the most this car can be driven with. */
const skill=(pace,top)=>Math.min(pace,.8+(Math.min(pace,1)-.8)*(top-.8)/(BEST-.8));
/** How fast each point may be taken, looking back from the corners to brake in time. */
function limits(route,line,spec,driver,snow,random){
 // Past four fifths of the grip more courage mostly ends on the grass, so the boldest gain only a little there.
 const keen=route.lanes&&!spec.coupling; // on a course through the lanes two driven wheels dare more on the gravel; four would slide off it
 const n=line.x.length,v=new Float64Array(n),pulls=spec.drive==='front',calm=route.loose,K=(calm?TRACK:SKILL)[snow?'snow':'dry'][driven(spec)],dare=calm?snow?Math.min(driver.pace,.84)*K.cap/.84:Math.min(driver.pace,.8+(driver.pace-.8)*K.slope):skill(driver.pace,K.top),dares=Math.min(driver.pace,.8+(Math.min(driver.pace,.86)-.8)*.4)*(1-.15*heavyOf(spec)),on=rough=>holds(spec,route,snow,rough)*(rough&&!snow&&!calm?dares*(keen?pulls?1.1:1.05:1):dare)*(rough&&!snow&&!calm?spec.drive==='front'?.88:1:K.share*(calm&&spec.coupling&&pulls?K.haldex[0]:1)),mu=on(route.loose); // front drive pushes wide, on dry asphalt less so with the rear wheels driven as well
 const {rough}=route,soft=rough&&on(true),under=i=>rough?.[i]?soft:mu; // where the ground changes on the way, every point has its own
 const {knee,over}=K; // m/s from which a bend is a fast sweep, and how much of the rest he dares
 let miss=1,inside=false;
 for(let i=0;i<n;i++){
  const k=Math.max(line.bend[i],i+1<n?line.bend[i+1]:0,i?line.bend[i-1]:0),corner=k>.012;
  // One small misjudgement a corner, mostly to the careful side.
  if(corner&&!inside)miss=1-driver.slip*(random()*1.5-.25);
  inside=corner;
  // In a fast sweep there is no time to correct anything, so there he leaves himself more.
  // On gravel that begins sooner: a car that slides there at 110 km/h is on the grass before it grips again.
  const fast=Math.sqrt(under(i)*G/Math.max(k,.0008)),dirty=rough?.[i]&&!snow,from=dirty?keen?36:24:knee;
  // On a narrow road there is no room for an error either, the less the faster he is.
  const tight=calm||!line.high||(rough?.[i]&&!snow)?0:clamp((5-line.high[i]+line.low[i])/4,0,1)*clamp((fast-10)/15,0,1);
  v[i]=Math.min(62,fast>from?from+(fast-from)*(dirty?keen?.7:.4:over):fast)*(corner?miss:1)*(1-K.narrow*tight);
 }
 // Tyres that already corner have less left for braking.
 // On the brakes even a careful driver dares more than in a bend: in a straight line the car holds itself. A player stops a Golf with .8 g. A heavy one (the G63) sways, so it gets more room.
 const firmly=loose=>loose?(route.loose?K.brake*(spec.coupling&&spec.drive==='front'?K.haldex[1]:1):GRAVEL[driven(spec)])+.05*(driver.bold||0):K.brake*(1-.3*heavyOf(spec));
 const brake=(mu,loose)=>snow?mu*dare**-.5*G*K.brake:mu*dare**(loose?-.5:-.75)*G*firmly(loose),firm=brake(mu,route.loose),crumbly=rough&&brake(soft,true);
 for(let i=n-2;i>=0;i--){
  const used=Math.min(K.used,v[i+1]**2*line.bend[i]/(under(i)*G)*(calm?1:!snow&&rough?.[i]?keen&&pulls?2:4:K.trail));
  v[i]=Math.min(v[i],Math.sqrt(v[i+1]**2+2*(rough?.[i]?crumbly:firm)*Math.sqrt(1-used*used)*STEP));
 }
 return v;
}

/**
 * How bold he is today, against this car of the player's. A stranger's car is as good as his, so in summer he goes KEEN of the way
 * from his own `pace` to BEST, what the tyres give to the best of drivers: with equal cars a slower driver is no opponent.
 * In a duel that is 0: the one in front has to keep the inside shut, and faster than now he comes there too late.
 * A boss holds back as balance.js says while he is still to be beaten. That table knows the player's car only as it left the factory, so with the parts
 * the player adds (`even`) he drives more like a stranger, whose car is as good as the player's: EVEN is the share of the way at which that begins, so that nobody far stronger gets
 * any harder, and `keen` the same as KEEN, a little less, as he is met once and not every day. In a duel he never gets bolder by it.
 * On snow the grip decides and that would be far too much: there he only makes up for the time his parts did not give him (`left`), and never more than an equal would dare. Once he has been (`again`), he drives as well as he can.
 */
const BEST=.95,KEEN=.85,EVEN={from:.3,keen:.7};
export const driverOf=(b,against,snow,level,again=false,keen=KEEN)=>{
 const L=levelOf(level),better=k=>b.pace+Math.max(0,BEST-b.pace)*k,equal=better(EVEN.keen),table=b.pace*share(b.id,snow?'snow':'pace',against),own=guest(bosses[b.id])?better(keen):snow?keen?Math.max(table,Math.min(equal,table*(b.left||1))):table:table+((keen?equal:Math.min(table,equal))-table)*clamp(((b.even||0)-EVEN.from)/(1-EVEN.from),0,1),best=again&&bosses[b.id]?.real;
 return {rally:b.rally,bold:b.bold&&b.bold+(1-b.bold)*(L.fight||0),pace:(best?Math.max(BEST,own):own)*L.pace,slip:b.slip*L.slip*(best?.5:1)};
};
export {FIGHT}; // how they fight for a place, see racecraft.js
/** What an opponent sees of the car in front of him. `brake`: the share of his grip he counts on, `ahead`: seconds before the braking point of the other one he reckons with it,
 * `guess`: how hard he then expects him to brake (share of the grip), `least`: m/s2 he trusts himself to brake harder than him. */
const EYES={brake:.9,ahead:.45,guess:.85,least:.5};
/** One driver. Reads the road, answers with the same pedals and wheel as a player. */
function pilot(car,route,driver,{snow,random,at,lane=null,level=null,style=null,standing}){
 const line=racingLine(route),spec=car.spec,pulls=spec.drive==='front',v=limits(route,line,spec,driver,snow,random),n=line.x.length;
 // With `level` he can come back: `best` is how he drives with all of it.
 // Two driven rear wheels on snow need more grip to come back than four.
 const chase=level&&(snow?{...level.chase,power:level.full.power*.6,grip:level.full.grip*(driven(spec)==='rear'?.7:.35)}:route.loose?{...level.chase,power:level.full.power*LOOSE_HELP.full,grip:level.full.grip*LOOSE_HELP.full}:level.chase),waits=level?route.loose?Math.min(LOOSE_HELP.most,level.wait*LOOSE_HELP.wait):level.wait:0,best=chase&&limits(route,line,{...spec,tyre:{...spec.tyre,grip:spec.tyre.grip*(1+chase.grip)}},{...driver,pace:driver.pace*(1+chase.pace)+(chase.best||0)*Math.max(0,BEST-driver.pace),slip:driver.slip*(1-chase.calm)},snow,()=>.5),make=chase&&strengthen(spec);let push=0;
 const pick=i=>push>0?v[i]+(best[i]-v[i])*push:v[i];
 const heavy=heavyOf(car.spec);
 const input={forward:false,back:false,left:0,right:0,hand:false,racing:true,firm:!route.loose&&lane===null},bold=driver.bold||0,easy=!route.loose&&lane===null,track=route.loose&&lane===null,ROAD=easy?SKILL[snow?'snow':'dry'][driven(spec)]:track?TRACK[snow?'snow':'dry'][driven(spec)]:PLAIN[snow?'snow':'dry']; // `racing`: no doughnuts, `firm`: the ABS of the player, see dynamics.js
 let i=at,bias=null,fresh=true,stuck=0,reverse=0,phase=random()*9,gas=true,turn=0;
 const trouble=watcher(route,line,at);
 // With a `style` he fights for his place.
 const sideways=driver.rally&&track&&spec.coupling?rally(car,line,snow):null;
  const craft=style&&bold&&lane===null?racecraft({line,limit:pick,driver,style,snow,random,standing}):null;
 // Off his line he has to take the bends as the road goes, so he brakes for those.
 const held=craft&&limits(route,{x:line.x,bend:line.road,low:line.low,high:line.high},spec,driver,snow,()=>1/6);
 const ways=craft&&line.ways.tight?Object.fromEntries(Object.entries(line.ways).map(([k,w])=>[k,limits(route,{...w,low:line.low,high:line.high},spec,driver,snow,()=>1/6)])):null;
 /** On the inside he brakes for the tighter bend from the start, on the outside he is as fast as he has got over to that line. */
 const reach=(i,bias)=>{
  const free=pick(i);if(!held)return free;const way=ways&&craft.way;
  if(way){const there=way==='tight'?1:clamp(Math.abs(bias)/Math.max(.4,Math.abs(line.ways[way].off[i]-line.off[i])),0,1);return free+(ways[way][i]*free/v[i]-free)*there}
  const own=held[i]*free/v[i];return own<free?free+(own-free)*craft.cost(bias):free};
 return {input,get index(){return i},get push(){return push},
  /** What he is doing about the others: see racecraft(), or null. */
  get move(){return craft?.move||null},get craft(){return craft},
  /** Every step, with where he should be between -1 and 1. */
  help(dt,want){
   if(!chase)return;
   push+=clamp(want-push,-dt*COMEBACK.rate,dt*COMEBACK.rate);
   const hold=waits*(1-.4*bold);
   make(1+(push>0?chase.power*push:hold*push),1+chase.grip*Math.max(0,push));
  },
  /** `pace` multiplies his corner speed; `near` lists cars he must not drive into, the player first. */
  step(dt,pace,near,go){
   const K=easy&&!snow&&route.rough?.[i]&&driven(spec)==='front'?TRACK.dry.front:ROAD; // on a stretch of gravel as on a clay track: four driven wheels gained nothing by it
   sparing(car,dt);
   if(go&&trouble.step(dt,car,i,snow)){
    // What the player does with R: he stands on the course again, and for a while nobody hits him.
    const spot=spotFor(route,line,i,near,{again:trouble.again,lane,snow});
    if(spot){
     const {x,z,dir}=spot;Object.assign(car,{x,z,dir,speed:0,slip:0,turn:0,spin:0,steer:0,phys:null});spare(car);
     i=spot.i;bias=null;fresh=true;gas=true;stuck=reverse=turn=0;trouble.placed(i);
    }
   }
   if(go&&trouble.brakes){Object.assign(input,{forward:car.speed<0,back:car.speed>0,left:0,right:0,hand:false});return input}
   const f=Math.sin(car.dir),g=-Math.cos(car.dir),speed=Math.abs(car.speed);
   let best=Infinity;
   for(let k=Math.max(0,i-3),end=Math.min(n-1,i+8);k<=end;k++){const d=(line.x[k]-car.x)**2+(line.z[k]-car.z)**2;if(d<best){best=d;i=k}}
   bias??=(car.x-line.x[i])*line.cx[i]+(car.z-line.z[i])*line.cz[i];
   if(!go){Object.assign(input,{forward:false,back:car.speed>1.5,left:0,right:0,hand:speed<=1.5});return input}
   input.hand=false;
   // Pull out to pass a slower car, on the side with more room.
   let wish=0,follow=Infinity,parked=false; // `parked`: the one in front of him does not drive at all
   for(const o of near){
    const dx=o.x-car.x,dz=o.z-car.z,along=dx*f+dz*g,side=dx*-g+dz*f;
    if(along<-2||along>9+speed*.8||Math.abs(side)>2.6)continue;
    const j=Math.min(n-1,i+Math.round(Math.max(0,along)/STEP)),mine=line.off[j]+bias,room=side>0?mine-line.low[j]:line.high[j]-mine;
    wish=(side>0?-1:1)*(room>.8?1:-1)*(2.3-.25*bold-Math.min(2,Math.abs(side)));
    // Somebody brakes hard in front of him: he sees how fast he is coming, not only how near he is.
    const left=along-5+.3*bold,closing=speed-o.speed;
    if(along>3.5&&(along<7+speed*.35||closing>4&&closing*closing/12>left)&&Math.abs(side)<1.75)parked||=Math.abs(o.speed)<1,follow=Math.min(follow,Math.max(0,o.speed)+Math.min(left*(.8+.2*bold),Math.sqrt(12*Math.max(0,left))));
    // He sees the other one braking, and knows the bend before which he is about to. Harder than him he can hardly brake, so he takes the speed off in time. Not when he will be past his bumper by then.
    if(craft&&along>3.5&&closing>.5&&Math.abs(side)<2.2){
     const grip=holds(spec,route,snow,route.rough?.[i]||route.loose)*G,soon=pick(Math.min(n-1,j+Math.round(o.speed*EYES.ahead/STEP)))<o.speed-1.5,brakes=Math.max(-Math.min(0,o.phys?.ax||0),soon?grip*EYES.guess:0);
     const more=2*clamp(grip*EYES.brake-brakes,EYES.least,6),aside=o.speed*Math.sin(o.dir+(o.slip||0)-car.dir)-car.speed*Math.sin(car.slip||0),then=side+aside*clamp(left/closing,0,.8);
     if(Math.abs(then)<1.9)follow=Math.min(follow,Math.max(0,o.speed)+Math.sqrt(more*Math.max(0,left-.5)));
    }
   }
   // Somebody is coming up behind: a bold one covers that side. Not once the other is beside him, that would be a shove.
   if(!craft&&!wish&&bold&&near.length&&speed>8){
    const o=near[0],dx=o.x-car.x,dz=o.z-car.z,along=dx*f+dz*g,side=dx*-g+dz*f;
    if(along<-6&&along>-16&&Math.abs(side)<4&&o.speed>car.speed-2)wish=clamp(side*.8,-1.5,1.5)*bold;
   }
   // From the grid he goes straight on and joins the line as he gathers speed.
   // Beside somebody on a straight he looks further ahead and steers calmly, or the tail begins to swing.
   const calmly=!!craft?.beside&&line.bend[i]<.006&&line.bend[Math.min(n-1,i+15)]<.006,ahead=(K.look[0]+speed*K.look[1]+speed*speed*K.look[2])*(calmly?1.5:1),j=Math.min(n-1,i+Math.round(ahead/STEP));
   if(lane!==null)wish=lane-line.off[j]; // his lane there, where he looks: the line itself may cross the road on the way
   const race=craft&&craft.aim(dt,car,i,j,near,bias);if(craft&&race!==null)wish=race;
   // Door to door the lines of two cars come together on the way out of a corner: he leaves the other one room as long as he has road.
   if(craft&&!snow&&!route.loose)for(const o of near){
    const dx=o.x-car.x,dz=o.z-car.z,along=dx*f+dz*g,side=dx*-g+dz*f,h=wrap(o.dir-car.dir),gap=Math.abs(side)+Math.sign(side)*Math.sin(h)*Math.abs(o.speed)*.35;
    if(Math.abs(along)<4.8&&Math.abs(side)>1.2&&gap<2.6){const now=(car.x-line.x[i])*line.cx[i]+(car.z-line.z[i])*line.cz[i],away=now-Math.sign(side)*(2.6-gap)*1;wish=side>0?Math.min(wish,Math.max(away,line.low[i]-line.off[i])):Math.max(wish,Math.min(away,line.high[i]-line.off[i]))}
   }
   // On gravel the car goes on sliding outwards: he keeps further from the edge and steers back at once.
   const soft=!!route.rough?.[i],edge=slides(line.high[j]-line.low[j]);if(craft&&soft)wish=clamp(wish,Math.min(0,line.low[j]+edge-line.off[j]),Math.max(0,line.high[j]-edge-line.off[j]));
   const move=craft?.move||null,yields=craft?craft.yields:1;
   // Off the line with no bend near he does not hurry back to it: a jerk of the wheel costs more than a metre of road. `settles`: 0 on the way into a bend and in it, 1 with two seconds of road before the next one.
   while(turn<line.corners.length&&line.corners[turn].to<i+2)turn++;
   const settles=route.loose||soft||snow||lane!==null?0:clamp((((line.corners[turn]?.from??n)-i)*STEP/Math.max(6,speed)-.7)/1.4,0,1);
   const quick=craft?.beside&&(wish-bias)*craft.beside>0?.9:move==='room'?clamp(Math.abs(wish-bias)*2,.5,snow?2:2.6):(1.8+.9*bold)*(craft&&input.back&&speed>15?.6:1)*(Math.abs(wish)<Math.abs(bias)&&wish*bias>=0?1-.65*settles:1),rate=fresh?Math.min(quick,speed*.12):quick;if(Math.abs(wish-bias)<.15)fresh=false;
   bias+=clamp(wish-bias,-dt*rate,dt*rate);phase+=dt;
   // Whoever is carried wide aims further in. On snow that would only turn the car round.
   const beside=(car.x-line.x[i])*line.cx[i]+(car.z-line.z[i])*line.cz[i]-bias,wide=soft&&!snow?clamp(beside,-3,3):snow||calmly?0:clamp(beside*K.wide,-1,1)*(1-settles)-clamp(beside*.5,-2,2)*settles;
   const shift=clamp(line.off[j]+bias-wide+Math.sin(phase*.7)*driver.slip*1.6*(1-Math.max(0,push)*(chase?.calm||0)),fresh?Math.min(line.low[j],line.off[j]+bias):line.low[j],fresh?Math.max(line.high[j],line.off[j]+bias):line.high[j])-line.off[j]; // in a lane the grid reaches onto the verge, and he comes off it slowly
   const tx=line.x[j]+line.cx[j]*shift,tz=line.z[j]+line.cz[j]*shift;
   const d=Math.max(2,Math.hypot(tx-car.x,tz-car.z)),angle=wrap(Math.atan2(tx-car.x,car.z-tz)-car.dir);
   if(reverse>0){
    reverse-=dt;const s=clamp(-angle*2,-1,1);
    Object.assign(input,{forward:false,back:true,left:Math.max(0,-s),right:Math.max(0,s)});return input;
   }
   // Aim along the circle through the target from where the car is really going, a little
   // more lock with speed because the front slides out. When the tail steps out, or the
   // car turns faster than the circle asks, he steers against it.
   // In a hairpin at walking pace the nose always points inside of where the car goes: that is no slide (`swing`).
   const L=spec.mass.length,tail=speed>3?car.slip:0,bend=2*Math.sin(clamp(angle-tail,-1.4,1.4))/d,swing=tail-(easy?clamp(bend*L/2,-.25,.25)*clamp((9-speed)/4,0,1):0),angleWanted=Math.atan(bend*L)+bend*speed*speed*K.feed+swing*K.tail-(speed>3?clamp((car.turn-bend*speed)*(K.damp+(snow||route.loose?0:.006)*Math.max(0,speed-25)),-.25,.25):0);
   const mu=holds(spec,route,snow,route.rough?.[i]||route.loose),lock=Math.min(.61,L*mu*G/Math.max(1,speed*speed)+spec.tyre.front*K.past*spec.steering.past);
   const s=clamp(angleWanted/lock,-1,1);
   input.left=s<-.02?-s:0;input.right=s>.02?s:0;
   // Too far out in a bend: off the throttle until the car is back, or the way out of it ends on the grass. On dry asphalt only when the
   // edge of the road is near: beside his line with metres of road to spare he loses nothing.
   const across=line.off[i]+beside+bias,room=bend>0?across-line.low[i]:line.high[i]-across,tight=route.loose||route.rough?.[i]||snow?1:clamp((1+2*heavy-room)/(1+heavy),0,1);
   const out=lane===null&&Math.abs(bend)>.01?clamp(-Math.sign(bend)*beside-(track?K.edge:route.loose?.3:.1),0,1)*tight:0;
   const free=Math.min(reach(i,bias),reach(Math.min(n-1,i+1+Math.round(speed*K.early/STEP)),bias))*pace*yields*(push<0?1+waits*(1-.4*bold)*push:1)*(move==='dive'?1+.03*bold:1),less=free*(1-(track?K.lift:route.loose?.4:.5)*out);
   // Too far out he lifts. He only brakes when he is too fast for the bend itself.
   const goal=Math.min(route.loose||snow?less:Math.max(less,Math.min(free,speed)),follow,Math.abs(angle)>1?5:99);
   // Lifting calms a rear-driven car. A front-driven one is pulled straight by the throttle. With the power of the comeback he lifts sooner, or the tail swings from side to side.
   // Sliding on gravel with all four wheels driven he lifts: with the throttle down they only push the car further out.
   const loose=Math.abs(easy?swing:car.slip)>(!snow&&push>0&&!pulls?K.loose-.05*push:K.loose)&&speed>4,skids=soft&&!snow&&spec.coupling&&Math.abs(car.slip)>.14,wild=loose&&!pulls||skids&&speed>6||snow&&!easy&&Math.abs(car.spin)>K.spin+random()*.6&&speed>1.5||pulls&&Math.abs(s)>K.full&&speed>6;
   // A sliding car is left to roll, but not when it is much too fast for what comes: ABS leaves it some steering.
   input.back=car.speed>goal+(snow?.9:.7)&&car.speed>1.5&&(Math.abs(car.slip)<(speed>18?pulls?.025:.05:.11)&&!(pulls&&speed>18&&Math.abs(car.turn-bend*speed)>.16)||car.speed>goal+3&&Math.abs(car.slip)<.22);
   // On asphalt he presses the pedal as far as he needs it, as with the trigger of a gamepad: all of it in a straight line, less as he turns in and none when the tail begins to come round, unless he is far too fast.
   const over=car.speed-goal;
   if(easy)input.back=over>ROAD.press[0]&&car.speed>1.5&&Math.abs(car.slip)<.3?Math.min(clamp(.2+over*ROAD.press[1],0,1),speed>12?clamp(1-(Math.abs(car.slip)-ROAD.soft[0]-clamp((over-1.5)*.03,0,.25))/ROAD.soft[1],0,1):1):0;
   gas=car.speed<goal-(gas?0:K.hang)&&!wild||pulls&&loose&&!skids&&car.speed<goal+5;input.forward=gas&&!input.back;
   // The foot is no switch: near the speed he wants, with the wheel far round or the tail stepping out he gives only a part of the throttle.
   // Only when he has come to a stand after the start, on a hill perhaps, he needs all of it.
   if((easy||track)&&gas&&!input.back)input.forward=Math.max(car.speed<3&&i>at+15?1:.05,(push<0?1+1.5*waits*push:1)*clamp((easy?goal-car.speed:Math.max(0,goal-car.speed))*K.part+K.least,0,1)*(1-K.turned[1]*Math.max(0,Math.abs(s)-K.turned[0]))*clamp(1-(Math.abs(easy?swing:car.slip)-K.slid[0])/K.slid[1],0,1));
   // On loose ground E.Z drives as in a rally, see rally.js. From the grid and at a crawl like everybody.
   if(sideways&&speed>6&&car.speed>0)sideways.step(dt,input,{i,bend,goal,mu,close:follow<99});
   if(speed<.8&&(goal>2||parked)){
    if((stuck+=dt)>1.6){stuck=0;reverse=1.3} // when that does not help either, see rescue.js
   }else stuck=0;
   return input;
  }};
}

/** Where the arch of the start stands: a few metres before the front row, so that everybody on the grid sees it. */
/** The gate `k` of a road, for the arrow, the gate and the small map, or null after the last one. */
export function gateOf(road,k){
 const g=road.gates[k];if(!g)return null;
 // At Līgo a real arch stands over the line, and the start is under another.
 const last=k===road.gates.length-1,open=!!road.joker,line=road.laps>1&&(k+1)%(road.gates.length/road.laps)===0;
 return {at:[g.x,g.z],dir:g.dir,last,radar:g.radar,kind:last?'finish':line?'lap':'gate',half:g.half,open,start:k||open?null:lineOf(road)};
}
export const lineOf=road=>{const i=road.first+3,[x,z,half]=road.track[i];return {at:[x,z],dir:road.heading(i),half}};
const free=(c,x,z)=>[-1.12,0,1.12].every(d=>!blocked(x+d*Math.sin(c.dir),z-d*Math.cos(c.dir),.88,false,true,winter));
/** How much of a blow is left between the player and an opponent of the computer. Between players it stays whole (group-contact.js). */
const SOFT=.5;
/** Like bump(), for the player and an opponent, whoever runs into the other: the one that is hit takes SOFT of the shove, and both take SOFT of the spin. */
export function nudge(a,b){
 const o=overlap(a,b);if(!o)return 0;
 const was=[a,b].map(c=>[...world(c),c.turn]),toward=([x,z])=>x*o.nx+z*o.nz,struck=toward(was[0])>-toward(was[1])?b:a,hit=bump(a,b);
 if(hit)[a,b].forEach((c,i)=>{
  const [x,z,turn]=was[i];c.turn=turn+(c.turn-turn)*SOFT;
  if(c===struck){const [u,v]=world(c);setWorld(c,x+(u-x)*SOFT,z+(v-z)*SOFT)}
 });
 return hit;
}
/** Two cars touching: they part and trade momentum and spin at the point of contact. */
export function bump(a,b){
 const o=overlap(a,b);if(!o)return 0;
 if(a.spared||b.spared){for(const c of [a,b])if(c.spared)c.spared.touch=true;return 0} // just put back on the course
 const {nx,nz}=o,over=Math.min(.12,o.over),ma=massOf(a),mb=massOf(b),share=mb/(ma+mb),turned=[a.dir,b.dir];
 // Nobody is pushed into a wall: what one cannot give, the other does.
 const ax=a.x-nx*over*share,az=a.z-nz*over*share,bx=b.x+nx*over*(1-share),bz=b.z+nz*over*(1-share);
 if(free(a,ax,az)){a.x=ax;a.z=az}
 if(free(b,bx,bz)){b.x=bx;b.z=bz}
 const mine=a.blows?a:b.blows?b:null,way=mine&&mine.dir+(mine.slip||0)+(mine.speed<0?Math.PI:0),hit=trade(a,b,o);
 [a,b].forEach((c,i)=>{if(c.dir!==turned[i]&&!free(c,c.x,c.z))c.dir=turned[i]});
 if(mine&&hit>1.8)report({kind:'car',x:o.x,z:o.z,dx:Math.sin(way),dz:-Math.cos(way),speed:hit});
 return hit;
}

// Whoever is this many metres off the leg before his gate and back on the road past it has missed it. He is looked for on so many points of that road.
const MISS={away:22,beyond:200};
/** Position of one car along the route. Checkpoints count only in their order. `over`: the point of the route past
 * the gate where he is while that gate is missed and still waits for him, or null. */
function tracker(route){
 let T=route.track,gates=route.gates;
 const s={i:route.first,gate:0,time:null,away:0,over:null,
  /** Goes on along another route, the same as this one so far. */
  turn(other){route=other;T=route.track;gates=route.gates;s.over=null},
  /** The next gate counts as passed. */
  wave(){s.gate++;s.over=null},
  update(x,z){
   if(s.gate>=gates.length)return '';
   const g=gates[s.gate],from=s.gate?gates[s.gate-1].i:0,to=Math.min(T.length-1,g.i+12);
   // Usually he is near the last place. Far off the road the whole leg is searched.
   const wide=s.away>25,a=Math.max(from-6,0,wide?0:s.i-8),b=wide?to:Math.min(to,s.i+25);
   let best=Infinity,at=s.i;
   for(let k=a;k<=b;k++){const d=(T[k][0]-x)**2+(T[k][1]-z)**2;if(d<best){best=d;at=k}}
   s.i=at;s.away=Math.sqrt(best);
   const along=(x-g.x)*Math.sin(g.dir)-(z-g.z)*Math.cos(g.dir),side=Math.abs((x-g.x)*Math.cos(g.dir)+(z-g.z)*Math.sin(g.dir));
   if(along>=0&&along<14&&side<g.half+10){s.gate++;s.over=null;return s.gate===gates.length?'finish':'gate'}
   if(s.over!==null&&s.i<g.i&&s.away<=MISS.away)s.over=null;
   else if(s.over!==null||s.away>MISS.away)look(g,from,x,z);
   return '';
  },
  get metres(){
   const next=gates[s.gate];if(!next)return route.length;
   return clamp((Math.min(s.i,next.i)-route.first)*STEP,s.gate?(gates[s.gate-1].i-route.first)*STEP:0,route.length);
  }};
 function look(g,from,x,z){
  const fresh=s.over===null,a=fresh?g.i:Math.max(g.i,s.over-25),b=Math.min(T.length-1,fresh?g.i+MISS.beyond:s.over+25,g.i+MISS.beyond);
  let near=fresh?(g.half+3)**2:Infinity,on=null;
  for(let k=a;k<=b;k++){const d=(T[k][0]-x)**2+(T[k][1]-z)**2;if(d<near){near=d;on=k}}
  // Near the leg before the gate he has yet to come to it, also where the route runs back beside itself.
  if(fresh&&on!==null)for(let k=from;k<=g.i;k++)if((T[k][0]-x)**2+(T[k][1]-z)**2<MISS.away**2)return;
  s.over=on;
 }
 return s;
}
/** The gates of a route that end a lap, one for each of them. */
export const lapLines=r=>{const lap=i=>r.lapAt(r.length-(i-r.first)*STEP);return r.laps?r.gates.filter((g,k)=>k===r.gates.length-1||lap(g.i)>lap(g.i-1)):[]};
/** The laps of one car in seconds. `over(t)`: he crosses the line `t` seconds after the start. `best` is null before the first one. */
export function stopwatch(began=0){
 const s={laps:[],over(t){s.laps.push(t-began);began=t},get best(){return s.laps.length?Math.min(...s.laps):null}};return s;
}
/** Seconds before the start in which they bring up the revs, as the player may do. */
const REVS=1.2;
/** Opponents keep to the route by themselves, so their place on it is enough. */
function follow(car,road,driver,options){
 const him=pilot(car,road,driver,options),end=road.gates.at(-1);
 const past=g=>him.index>=g.i-3&&(car.x-g.x)*Math.sin(g.dir)-(car.z-g.z)*Math.cos(g.dir)>=0,lines=lapLines(road);
 return {pilot:him,
  /** Has he come over the line of lap `k`, counted from 0? */
  lapped:k=>k<lines.length&&past(lines[k]),track:{time:null,get metres(){return clamp((him.index-road.first)*STEP,0,road.length)},
  get over(){return him.index>=road.last-3&&(car.x-end.x)*Math.sin(end.dir)-(car.z-end.z)*Math.cos(end.dir)>=0}}};
}
// The knock-out: when nobody has come round for this many seconds the last one is out where he is, and
// an opponent who is out is gone once he is this many metres from the player.
export const OUT={wait:20,gone:60};
// The radars: whoever comes home after the first one loses this many points a second, after a moment of grace.
export const LATE={points:5,grace:1,wait:60}; // wait: seconds the others are given once the player is home
/** The radar detector, like the real ones in steps: 0 for silence, then 1 to 3 as the radar comes near. It wakes three and
 * a half seconds before the radar and 300 m at most, so that one near the start does not make it scream all the way there.
 * `on`: it has already begun for this radar, and does not stop when he brakes. */
export const warning=(left,speed,on=false)=>left>300||!on&&left>speed*3.5?0:left<Math.max(35,speed)?3:left<Math.max(80,speed*2.1)?2:1;
/** One driver's radars. `hits` are his speeds in km/h, null where he has not been or has missed it. */
function catcher(road,car){
 const list=road.radars,along=(r,c)=>(c.x-r.x)*Math.sin(r.dir)-(c.z-r.z)*Math.cos(r.dir),was=list.map(r=>along(r,car));
 const s={hits:list.map(()=>null),sum:0,
  /** After every step, with his place on the route. The number of the radar that has just caught him, or -1. */
  update(c,i){
   let hit=-1;
   list.forEach((r,k)=>{
    const a=along(r,c),from=was[k];was[k]=a;
    if(from>=0||a<0||a-from>5||s.hits[k]!==null||Math.abs(i-r.i)>25||Math.abs((c.x-r.x)*Math.cos(r.dir)+(c.z-r.z)*Math.sin(r.dir))>=r.half+10)return;
    const v=s.hits[k]=Math.round(Math.abs(c.speed)*3.6);s.sum+=Math.round(v*r.worth);hit=k;
   });
   return hit;
  }};
 return s;
}
const dice=seed=>()=>{seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296};

/**
 * A race. Put the player on `grid` and call step(.01,player) after the player's own
 * drive(). The player stands still while `state` is 'countdown'. step() returns how
 * hard the player touched another car, in m/s. The race is 'done' when the player
 * finishes or runs out of time, whatever the others do. Only with radars it is 'home' first, until the others are there too. `again`: the player has won it before, see driverOf(). `level` is the difficulty, `entries` who starts, from lineup(), `signal` other lights for a drag, see sharedTree() in drag.js, `crowd` cars that are not of this race's making, [{x,z}]. `sprint` is his 0-100 km/h, null until he has done it, `top` his highest speed in m/s.
 */
export function race({id,route=events.find(e=>e.id===id)?.track||id,again=false,snow=winter,player=null,against=player?.kind||'bmw',seed=Math.random()*1e9|0,level,signal=null,crowd=()=>[],entries=lineup(id,player?.spec||specs[against],{snow})}){
 let road=typeof route==='string'?routes[route]:route;const random=dice(seed),names=entries,{story,drag:pair,lead=0,out:last}=events.find(e=>e.id===id)||{},drag=!!pair,plain=drag||!!story||names.some(b=>b.rally),fights=!plain,places=road.grid(names.length+1).map((p,k)=>k?{...p,x:p.x+lead*Math.sin(p.dir),z:p.z-lead*Math.cos(p.dir)}:p);
 // On his own track E.Z starts first, and the player has to find a way past him.
 if(road===masterRoutes.ligo2)places.unshift(road.grid(3)[2]);
 // Where the Joker may be left out for a penalty, each takes it in a lap of his own.
 const ways=names.map(()=>road.joker?.penalty?road.joker.routes[Math.floor(random()*road.laps)]:road);
 const cars=names.map((b,k)=>{
  const car=body(b.kind,drag?dragSpec(b,against,snow,undefined,level):rivalSpec(b,against,snow,level),places[k+1]),road=ways[k];
  return {id:b.id,name:b.name,real:b.real,kind:b.kind,color:b.color,plate:b.plate,livery:b.livery,kit:b.kit,tune:b.tune,car,road,...follow(car,road,drag?SPRINT:driverOf(b,against,snow,level,again&&!road.loose),{snow,random,at:road.first-Math.floor((k+1)/2)*4,lane:drag?LANE:null,level:plain?null:levelOf(level),style:fights?styleOf(b.id):null,standing:()=>standing(k)}),watch:stopwatch(),react:.04+random()*.16,bold:b.bold||0,
   gears:drag?gears(car,Math.min(.8,b.miss*levelOf(level).miss),random):null};
 });
 // With radars the sum of the speeds wins, and the race goes on until everybody is home.
 const traps=road.radars?.length?new Map([[null,catcher(road,places[0])],...cars.map(c=>[c,catcher(road,c.car)])]):null;
 const me=tracker(road),knock=last?knockout():null,lights=drag?signal||tree(random):null,watch=stopwatch();let wrongFor=0,after=0,rest=0,jokers=0,extra=0;
 const ranks=()=>[{me:true,name:'Tu',at:me.time??Infinity,far:me.metres},...cars.map(c=>({name:c.name,at:c.track.time??Infinity,far:c.track.metres,joker:!!road.joker?.penalty&&c.pilot.index>=c.road.gates.find((g,i)=>road.joker.lapOf(i)===c.road.joker.lap).i}))]
  .sort((a,b)=>a.at===b.at?b.far-a.far:a.at-b.at);
 /** With radars the points count: how far ahead he is on those both have passed, and what the clock would take, as if in metres. */
 const ahead=(c,lead)=>{
  const his=traps.get(c).hits,mine=traps.get(null).hits;let sum=0;
  road.radars.forEach((r,k)=>{if(his[k]!==null&&mine[k]!==null)sum+=(his[k]-mine[k])*r.worth});
  return (sum+lead*LATE.points/25)*.6;
 };
 /** Who is still in. Every entry: `laps` done, and the lap `out` in which he was the last one. */
 function knockout(){
  const all=[null,...cars].map(c=>({c,name:c?c.name:'Tu',me:!c,laps:0,out:null})),size=(road.last-road.first)/road.laps;let since=0;
  // Past the plane of the line, for the player as his gates say it.
  const over=o=>{
   if(o.me)return me.gate>=(o.laps+1)*road.gates.length/road.laps;
   const i=road.first+(o.laps+1)*size,[x,z]=road.track[i],a=road.heading(i),car=o.c.car;
   return o.c.pilot.index>=i-3&&(car.x-x)*Math.sin(a)-(car.z-z)*Math.cos(a)>=0;
  };
  const far=o=>o.me?me.metres:o.c.track.metres,k={all,just:null,
   get alive(){return all.filter(o=>o.out===null).sort((a,b)=>b.laps-a.laps||far(b)-far(a)||a.me-b.me)},
   /** The lap that is being decided. */
   get lap(){return all.filter(o=>o.out!==null).length+1},
   /** Seconds the last one still has to reach the line, or null while others are on their way too. */
   get grace(){const n=k.lap;return k.alive.filter(o=>o.laps<n).length===1?Math.max(0,OUT.wait-(s.time-since)):null},
   /** True when it is over for the player: he is out or the only one left. */
   step(){
    const drop=o=>{o.out=k.lap;k.just=o};
    for(const o of k.alive)if(o.out===null&&o.laps<road.laps&&over(o)){
     o.laps++;const n=k.lap;
     // The last lap is over for the other one as soon as the player has won it.
     if(o.me&&n===road.laps&&o.laps===n&&k.alive.every(q=>q===o||q.laps<n)){for(const q of k.alive)if(q!==o)drop(q);break}
     if(o.laps===n&&k.alive.every(q=>q.laps>=n))drop(o);else if(o.laps===n)since=s.time;
    }
    // Nobody has come round for a while, though somebody has before: the very last one is out where he is.
    const left=k.alive;if(left.length>1&&left[0].laps>=k.lap&&s.time-since>=OUT.wait)drop(left.at(-1));
    return all[0].out!==null||k.alive.length===1;
   }};
  return k;
 }
 const s={id,drag,lights,foul:false,get route(){return road},grid:places[0],state:'countdown',count:3,time:0,wrong:false,place:1,result:null,sprint:null,top:0,flash:null,cars,gateIndex:0,gates:road.gates.length,
  /** The laps the player has done, in seconds, without the penalty for a Joker. */
  laps:watch.laps,get bestLap(){return watch.best},
  /** The next checkpoint, for the arrow, the gate and the small map. */
/** Still on the handbrake at the lights. */
  get armed(){return !!lights&&s.state!=='done'&&!lights.launched},
  get gate(){return s.state==='done'||s.state==='home'?null:gateOf(road,me.gate)},
  get left(){return road.length-me.metres},
  /** The gate he has driven past beside its flags and has to go back to: {gate,at}, points of the route, or null. */
  get missed(){return s.state==='run'&&me.over!==null?{gate:road.gates[me.gate].i,at:me.over}:null},
  /** On a track with a Joker: {done,now,penalty}, whether he has been round it, whether this lap is his last chance for it, and the seconds that will be added to his time. Else null. */
  get joker(){return road.joker?{done:jokers>0,now:!jokers&&road.joker.lap>0&&road.lapAt(s.left)===road.laps,penalty:penalty()}:null},
  /** Everyone, the leader first. */
  get field(){return knock?ranks().filter(o=>knock.all.find(q=>q.name===o.name).out===null):ranks()},
  /** In a knock-out: {last,grace,just,left,list}, or null. `last`: the player is the last one still in and half of the lap is behind him, `just` who
   * dropped out last, `left` metres to the line, `list` everyone, those who are out at the end. */
  get knock(){
   if(!knock)return null;
   const alive=knock.alive,size=road.length/road.laps,left=size*Math.min(road.laps,knock.all[0].laps+1)-me.metres;
   return {last:alive.length>1&&alive.at(-1).me&&(left<=size/2||knock.grace!==null),grace:knock.grace,just:knock.just,left,
    list:[...alive,...knock.all.filter(o=>o.out!==null).sort((a,b)=>b.out-a.out)].map(({name,me,out})=>({name,me,out}))};
  },
  /** With radars: everyone with his points, the best first, or null. `late` is what the clock has taken from them. */
  get table(){
   if(!traps)return null;
   const times=[me.time,...cars.map(c=>c.track.time)],first=Math.min(...times.filter(t=>t!==null));
   return [{me:true,name:'Tu',time:me.time,far:me.metres,trap:traps.get(null)},...cars.map(c=>({me:false,name:c.name,time:c.track.time,far:c.track.metres,trap:traps.get(c)}))]
    .map(({trap,...o})=>{const late=Number.isFinite(first)?Math.min(trap.sum,Math.round(Math.max(0,(o.time??s.time)-first-LATE.grace)*LATE.points)):0;return {...o,hits:trap.hits,late,points:trap.sum-late}})
    .sort((a,b)=>b.points-a.points||(a.time??Infinity)-(b.time??Infinity)||b.far-a.far);
  },
  /** The next radar ahead of the player: {no,of,left}, or null. */
  get radar(){
   if(!traps||s.state!=='run'&&s.state!=='countdown')return null;
   const at=me.metres/STEP+road.first,k=road.radars.findIndex((r,k)=>traps.get(null).hits[k]===null&&r.i>=at);
   return k<0?null:{no:k+1,of:road.radars.length,left:(road.radars[k].i-at)*STEP};
  },
  /** The player is home and does not want to wait: the others drive on in no time. */
  skip(){if(s.state!=='home')return;const away={...body('bmw',specs.bmw,{x:1e5,z:1e5,dir:0})};while(s.state==='home')s.step(.01,away)},
  /** A free spot on the course near the last progress, never past the next checkpoint. */
  back(player){
   // Never past a radar he has yet to meet: standing on it would count as no speed at all.
   const missed=traps&&road.radars.find((r,k)=>traps.get(null).hits[k]===null&&Math.abs(r.i-me.i)<=25),next=Math.min(road.gates[me.gate]?.i??road.last,missed?missed.i-2:Infinity);
   for(let d=0;d<20;d++){
    const i=clamp(Math.min(me.i,next-3)-d*3,0,road.track.length-1),[x,z,half]=road.track[i],dir=road.heading(i);
    for(const side of [Math.min(half-1.1,1.5),0]){
     const X=x+Math.cos(dir)*side,Z=z+Math.sin(dir)*side;
     if(free({dir},X,Z)&&cars.every(c=>Math.hypot(c.car.x-X,c.car.z-Z)>6)&&crowd().every(c=>Math.hypot(c.x-X,c.z-Z)>6))return [X,Z,dir];
    }
   }
   const [x,z]=road.track[me.i];return [x,z,road.heading(me.i)];
  },
  /** `hand`: does the player hold the handbrake? Only the lights of a drag ask. */
  step(dt,player,struck=0,hand){
   if(lights){
    const green=lights.step(dt,hand);
    if(s.state==='countdown'){
     s.count=lights.left;if(green)s.state='run';
     if(lights.early>=LIGHTS.most){s.foul='start';finish();return 0}
    }
   }
   if(s.state==='countdown'){
    if(!lights){s.count=Math.max(0,s.count-dt);if(s.count<1e-9){s.count=0;s.state='run'}}
    // In a drag he already stands on the handbrake and picks his revs.
    for(const c of cars)if(drag)drive(dt,c.gears.hold(lights.light!=='wait'),0,snow,c.car);else{const input=c.pilot.step(dt,1,[],false);if(s.count<REVS)drive(dt,Object.assign(input,{hand:true,forward:true,back:false}),0,snow,c.car)}
    return 0;
   }
   const hit=roll(dt,player);
   if(s.state==='done')return hit;
   s.time+=dt;
   if(traps)for(const c of cars)if(c.track.time===null||c.pilot.index<=road.last+2)traps.get(c).update(c.car,c.pilot.index);
   if(s.state==='home'){
    s.place=1+s.table.findIndex(o=>o.me);
    if(cars.every(c=>c.track.time!==null)||s.time-me.time>LATE.wait)finish();
    return hit;
   }
   // From a standstill to 100 km/h: the clock runs from the moment his car moves, not from green.
   s.top=Math.max(s.top,player.speed);
   if(Math.abs(player.speed)<.05)rest=s.time;
   else if(s.sprint===null&&player.speed*3.6>=100)s.sprint=s.time-rest;
   // Whoever turns off to the Joker sooner than the route says goes over to the one that has it in this lap. A second time it is only the longer way.
   // Where it is the shorter one it costs a penalty then, and whoever drives past it in the last lap goes on without.
   const loop=road.joker?.lapOf(me.gate);
   if(loop&&loop!==road.joker.lap){if(road.joker.on(player.x,player.z)){if(jokers){me.wave();if(road.joker.penalty)extra++}else{road=road.joker.routes[loop-1];me.turn(road)}}}
   else if(loop&&road.joker.none&&road.joker.off(player.x,player.z)){road=road.joker.none;me.turn(road)}
   const passed=me.update(player.x,player.z);s.gateIndex=me.gate;
   if(passed&&lapLines(road).includes(road.gates[me.gate-1]))watch.over(s.time);
   if(passed&&road.joker?.lap&&road.joker.lapOf(me.gate-1)===road.joker.lap)jokers++;
   if(traps){
    const mine=traps.get(null),k=mine.update(player,me.i);
    // What the others had here, as far as they have been past.
    if(k>=0)s.flash={no:k+1,speed:mine.hits[k],worth:road.radars[k].worth,points:Math.round(mine.hits[k]*road.radars[k].worth),others:cars.map(c=>({name:c.name,speed:traps.get(c).hits[k]})).filter(o=>o.speed!==null)};
   }
   const [vx,vz]=world(player),a=road.heading(me.i);
   wrongFor=vx*vx+vz*vz>9&&vx*Math.sin(a)-vz*Math.cos(a)<-.35*Math.hypot(vx,vz)&&me.away<25&&me.over===null&&!road.joker?.on(player.x,player.z)?wrongFor+dt:0;s.wrong=wrongFor>1.2;
   // Whoever crosses into the other lane of a drag right in front of the other car has lost.
   // Sliding over with nobody behind harms no one.
   if(drag&&me.away<8){const [u,v]=road.track[me.i];if((player.x-u)*Math.cos(a)+(player.z-v)*Math.sin(a)<-.9&&cars.some(c=>me.metres>c.track.metres&&me.metres-c.track.metres<40)){s.foul='lane';finish();return hit}}
   if(knock){
    if(knock.step()){if(knock.all[0].out===null)me.time=s.time;finish();return hit}
    s.place=1+knock.alive.findIndex(o=>o.me);if(s.time>Math.max(240,road.length/8))finish();
    return hit;
   }
   if(passed==='finish'){me.time=s.time+penalty();if(traps&&cars.some(c=>c.track.time===null)){s.state='home';s.wrong=false}else finish();return hit}
   s.place=traps?1+s.table.findIndex(o=>o.me):1+cars.filter(c=>c.track.time!==null||c.track.metres>me.metres).length;
   // Everybody else is home: the player gets another while.
   if(cars.length&&cars.every(c=>c.track.time!==null))after+=dt;
   if(after>60||s.time>Math.max(240,road.length/8))finish();
   return hit;
  },
  /** Opponents in the shape of net.others(), and what their exhaust needs. */
  others:()=>cars.filter(c=>!c.gone).map(({id,name,kind,color,plate,livery,kit,tune,car:c})=>({id:'rival-'+id,name,kind,color,plate,livery,kit,x:c.x,z:c.z,dir:c.dir,speed:c.speed,steer:c.steer,slip:c.slip,braking:c.braking,hand:c.locked,spin:c.spin,gas:c.gas,spared:!!c.spared,
   engine:c.engine,spec:c.spec,tune,real:c}))
 };
 /** Seconds for the Joker: left out, or taken once too often. It is only left out once he has driven past it. */
 function penalty(){return (road.joker?.penalty||0)*(extra+(road.joker?.lap===0?1:0))}
 /** What is at stake for an opponent, see racecraft(). With radars a place on the road is worth only half. */
 function standing(k){
  const c=cars[k],far=c.track.metres,others=cars.filter(o=>o!==c&&!o.gone&&!(knock&&knock.all.find(q=>q.c===o).out!==null)),of=others.length+2;
  const place=1+others.filter(o=>o.track.time!==null||o.track.metres>far).length+(me.time!==null||me.metres>far);
  const left=road.length-far,lap=road.laps>1?left%(road.length/road.laps):null,trap=traps?road.radars.find(q=>(q.i-road.first)*STEP>far):null;
  return {place,of,left,danger:!!knock&&place===of,stakes:traps?.5:1,lap,last:lap!==null&&left<road.length/road.laps,out:!!knock,trap:trap?(trap.i-road.first)*STEP-far:Infinity};
 }
 /** The tyres beside the way, as in a drift contest. */
 function rub(c){const near=road.walls.filter(w=>Math.abs(w.x-c.x)<8&&Math.abs(w.z-c.z)<8);return near.length?scrape(near,c,TYRES,RUBBER):0}
 function roll(dt,player){
  let hit=road.walls?rub(player):0;
  // Everyone feels the hole in the air behind another car, the player as well. drive() takes it once.
  if(fights)player.tow=tow(player,cars.filter(c=>!c.gone).map(c=>c.car));
  for(const c of cars){
   const {car,track}=c,home=track.time!==null;
   if(c.gone)continue;
   if(knock&&knock.all.find(o=>o.c===c).out!==null){
    // Out: he stops where he is, and is gone as soon as nobody is there to see it.
    if(Math.hypot(car.x-player.x,car.z-player.z)>OUT.gone){c.gone=true;continue}
    const input=c.pilot.step(dt,.6,[],false);if(Math.abs(car.speed)>=.01||!input.hand)drive(dt,input,undefined,snow,car);
    continue;
   }
   // In a drag, in the story and at Līgo there is no comeback, only a little sympathy: up to 4 % slower when well ahead and 2 % quicker when behind, the bold ones 4 %.
   const lead=track.metres-me.metres;
   if(!plain)c.pilot.help(dt,home||me.time!==null?0:pushOf(traps?ahead(c,lead)+45:road.joker?.penalty?lead+APART:lead,road.length-Math.max(me.metres,track.metres)));
   const pace=home?.6:!plain?1:lead>40?1-Math.min(.04,(lead-40)/3000)*(1-.8*c.bold):1+Math.min(.02,Math.max(0,-lead-60)/6000)*(1+c.bold);
   const near=[player];for(const o of cars)if(o!==c&&!o.gone)near.push(o.car);
   const off=s.time>=c.react;let input=c.pilot.step(dt,pace,near,off&&!(home&&c.pilot.index>=road.last+20));
   if(!off&&!c.gears&&!home)Object.assign(input,{hand:true,forward:true,back:false}); // the revs are up already
   if(c.gears&&!home)input=!off?c.gears.hold(true):Object.assign(input,c.gears.step(dt),input.back&&car.speed<1?{gear:null}:null);
   else if(c.gears)input.gear=null; // past the finish the gearbox may slow him down by itself
   if(Math.abs(car.speed)<.01&&input.hand&&!input.forward&&input.rev==null)continue; // parked after the race
   if(fights)car.tow=tow(car,near);
   drive(dt,input,undefined,snow,car);if(road.walls)rub(car);
   if(s.state!=='done'&&c.lapped(c.watch.laps.length))c.watch.over(s.time);
   if(!home&&track.over)track.time=s.time;
  }
  for(let i=0;i<cars.length;i++){
   if(cars[i].gone)continue;
   hit=Math.max(hit,nudge(player,cars[i].car));
   for(let j=0;j<i;j++)if(!cars[j].gone)bump(cars[j].car,cars[i].car);
  }
  return hit;
 }
 /** The best lap he has really driven, or null. */
 function bestOf(o){return o.me?watch.best:cars.find(c=>c.name===o.name).watch.best}
 function finish(){
  s.state='done';s.wrong=false;
  if(traps){
   // Whoever never came home is behind everyone who did.
   const order=s.table.sort((a,b)=>(a.time===null)-(b.time===null));s.place=1+order.findIndex(o=>o.me);
   const mine=order[s.place-1];s.result={won:me.time!==null&&s.place===1,place:s.place,time:me.time,points:me.time===null?0:mine.points,late:mine.late,hits:mine.hits,order};return;
  }
  if(knock){
   const {list}=s.knock,mine=knock.all[0];s.place=1+list.findIndex(o=>o.me);
   s.result={won:me.time!==null,place:s.place,time:me.time,out:mine.out,laps:mine.laps,order:list.map(o=>({...o,time:o.me?me.time:null,lap:bestOf(o)}))};return;
  }
  // Whoever is still driving gets the time his pace promises, behind the player.
  const order=[{me:true,name:'Tu',time:me.time},...cars.map(c=>({me:false,name:c.name,time:c.track.time??(me.time===null?null:Math.max(s.time+.1,s.time*road.length/Math.max(50,c.track.metres)))}))]
   .map(o=>({...o,lap:bestOf(o)})).sort((a,b)=>(a.time??Infinity)-(b.time??Infinity)||a.me-b.me);
  s.place=1+order.findIndex(o=>o.me);
  s.result={won:me.time!==null&&s.place===1,place:s.place,time:me.time,order,penalty:penalty()};
 }
 return s;
}
export {pilot,racingLine,limits,tune,bases,body,follow};
