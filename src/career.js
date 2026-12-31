import {cleanStickers,stickerPrice} from './stickers.js';
import {styleOf,finishOf,validOffset} from './rim-styles.js';
import {clamp} from './height.js';
import {fuelPrice,petrolPrice,row,paintCan} from './places.js';
import {specs,roadSpecs} from './specs.js';
import {costOf,land,live,mend,remapRange,restored,stage2Range,strike,systems,worn} from './condition.js';
import {characters,characterOf,parts,tyres,remap,stage2,stock,tanks,tuned,burn,fits,wants,missing,covered,program,lighter,rides,brakeParts,INCHES,BALANCE,BARS,coilovers,dearness,priceOf} from './tuning.js';
import {gatis,pick} from './dialogue.js';
import {plateOf,newPlate,firstPlate,written} from './number-plate.js';
import {OWN,cleanColours} from './own-colours.js';
import {paintOf,mixedId,neonOf,harlequins} from './paints.js';
import {kitOf} from './kits.js';
import {plans,worth} from './lots.js';
import {given} from './boss-cars.js';
import {REWARD,caps,known,touches} from './caps.js';
import {racers,PAY} from './street-racers.js';
import {winter} from './season.js';
import {idle} from './idle.js';
// The career without any drawing: money, races won, and the state of each car.
// The pay for the errand in story.js is the first car. A new player takes one of these. Whoever began before there was a choice,
// or comes in past the story, has the Golf 3.
export const STARTERS=['zigulis','twingo','golf3'],FIRST='golf3';
export const BUS='t5'; // the van of that errand is only borrowed: it never stands in his garage
export const TOLD=2; // `story`: 0 the race in the Getz, 1 the load in the van, 2 all told
export const START=250,DIESEL=fuelPrice,PETROL=petrolPrice,CREDIT=10,REPAIR=3; // euros; per litre; litres; per lost per cent
export const RESALE={car:.5,part:.4,least:100,dear:2}; // of what the car and its parts cost new; euros; the parts of a strong car count at most this many times their plain price, so what was bought before they got dearer cannot be sold at a profit
export const TRIP=1000; // kilometres after which the trip counter starts again
export const RESPRAY=300,DERUST=6,NEON=400,WHEELS=350; // euros for a new colour; for each per cent of rust; for the tubes under the car; for a set of wheels of another size
// A plate with words of his own, and the hours when the council registers them.
export const PLATE={price:5000,open:9,close:17};
// Room for more cars than the garages by the paint shop have doors: a lift brings them up from below, see
// garage-mode.js. Euros for the first such place, how much more each further one costs, and how many garages there can be.
export const ROOM={first:1000,step:250,most:20};
export const LEVELS=10; // steps of the coilovers, up as well as down
export const CHEAT=15000; // euros for the word in cheat.js
export const DAY=1440; // seconds of driving in one day of the game
// Per cent of rust for a kilometre, and what each car already has when the player gets it. The ones in `back` cannot be
// saved: however well they are repaired, after this many seconds of the game they are rotten again, driven or not.
const RUST={dry:.4,salt:1.2,back:{b6:DAY},first:{zigulis:35,twingo:15,b6:100,t5:30,golf:45,golf3t:25,e91:20,e91d:10,e46t:15,e36:10,bora:10,xc60:5,bmw:5,audi80:20,passat:5,e39:15}};
/** While the career is being rebuilt every ordinary race is open from the first day. False: `after` counts again. */
export const ALL_OPEN=true;
/** Until then a race that used to open later pays no more than this, so that nobody starts with the money of the end. */
export const MIDDLE={prize:350,again:250,lost:40};
const TEST=100000; // euros of a career that starts further on, for trying things out
/**
 * The blacklist: bosses in this order, the last one of every town is number 1. Those with a `town` come after all of Priekule,
 * in the strongest cars there are, and are not shown before, see `townOf` and `shownTo`. A boss races only someone
 * who has beaten the one before and since then won as many ordinary races as `need` says. A boss with races of his own, those
 * with `by`, wants `need.races` different ones of them, any, and no other race counts for him. So far only Mārtiņš, Velta, Eduards, Anda, Tomass, Ēriks, E.Z and Gatis have them. The id of Mārtiņš is still `arvids`, his name before, and that of Tomass `dubults`, from when he raced together with Ēriks: saved games, records and ghosts know them by it.
 * Beating him brings two cards out of five, see `draw`. On one of them are the keys of `keys`, his car as it left the factory; the three of
 * Vaiņode have more money there. Barons alone hands over his car, `wins` with what he had done to it, and has no cards. Some open a car lot
 * as well, see lots.js. `tuned` of the others is how they gave their cars away before version 16, for the careers from then. `whom` is his name as the object of "beat".
 * Ordinary races open along the way (`after` = bosses beaten) unless ALL_OPEN, those with `night` run only
 * in the dark, and `type` 'drags' is a drag and 'drifts' a drift contest against strangers, and 'radars' a race where the speeds at the radars count, 'izkrisana' a knock-out: the last one of every lap is out, 'lideris' a duel without a course, see leader.js, 'ielas' a drag against somebody who waits beside the road, see street-racers.js: that is for the money alone and counts for no boss. Every boss has a second race too, see `seconds`, and may have `more`: all have to be won in
 * one go, in the order of `rounds`, and whoever leaves in between begins with the first again. All their money comes with the last win. `prize` is paid once, `again` for every later win, `lost` for turning up, which a boss does not pay.
 */
const PINK=mixedId('#ee6fa8'); // her colour in rivals.js, the car keeps it when it changes hands
const calendar=[
 {id:'arvids',boss:true,place:10,name:'Mārtiņš',whom:'Mārtiņu',car:'Renault Twingo',keys:'twingo',likes:'Drags',need:{races:2},type:'sprints',level:'Iesācējam',talk:'arvids',prize:400,again:160},
 {id:'velta',boss:true,place:9,name:'Velta',whom:'Veltu',car:'Honda Civic EG6',keys:'civic',paint:PINK,likes:'Apļi',need:{races:3},type:'sprints',level:'Viegls',talk:'velta',prize:500,again:180},
 {id:'eduards',boss:true,place:8,name:'Eduards',whom:'Eduardu',car:'BMW E91 330d',keys:'e91d',likes:'Radari',need:{races:3},type:'radars',level:'Vidējs',talk:'eduards',prize:600,again:220},
 {id:'anda',boss:true,name:'Anda',whom:'Andu',place:7,keys:'audi80',tuned:given('anda'),likes:'Duelis',need:{races:3},type:'sprints',car:'Audi 80 quattro',level:'Vidējs',talk:'anda',prize:800,again:280},
 {id:'dubults',boss:true,place:6,name:'Tomass',whom:'Tomasu',keys:'e46t',tuned:given('tomass'),likes:'Radari',need:{races:3},type:'radars',car:'BMW E46 Touring',level:'Vidējs',talk:'dubults',prize:1000,again:350},
 {id:'eriks',boss:true,place:5,name:'Ēriks',whom:'Ēriku',keys:'e91d',likes:'Apļi',need:{races:3},type:'aplis',car:'BMW E91 330d',level:'Vidējs',talk:'eriks',prize:1200,again:400},
 {id:'ligo',boss:true,place:4,name:'E.Z',whom:'E.Z',keys:'audi80',likes:'Grants',need:{races:3},type:'aplis',car:'Audi 80 quattro 2.2 turbo',level:'Grūts',talk:'ligo',prize:2400,again:500},
 {id:'gatis',boss:true,place:3,name:'Gatis',whom:'Gati',keys:'s4',tuned:{turbo:true,sprauslas:true,ecu:15},likes:'Sprints',need:{races:4},type:'sprints',car:'Golf 4 R32',level:'Ļoti grūts',talk:'gatis',prize:1500,again:500},
 {id:'klavs',boss:true,place:2,name:'Klāvs',whom:'Klāvu',keys:'bmw',likes:'Sprints un Apļi',need:{races:4},type:'drifts',car:'BMW E46',level:'Ļoti grūts',talk:'klavs',prize:4000,again:900},
 {id:'barons',boss:true,name:'Barons',whom:'Baronu',car:'Mercedes-Benz CLS 500',wins:'cls500',tuned:given('barons'),need:{races:3},level:'Pēdējais Priekulē',talk:'barons',prize:6000,again:1200},
 {id:'ralfs',boss:true,town:'Vaiņode',name:'Ralfs',whom:'Ralfu',car:'BMW M4',need:{races:3},type:'aplis',level:'Vaiņode · ļoti grūts',talk:'ralfs',prize:5000,again:1000},
 {id:'skaidrite',boss:true,town:'Vaiņode',name:'Skaidrīte',whom:'Skaidrīti',car:'Chevrolet Corvette C5 Z06',need:{races:3},level:'Vaiņode · ļoti grūts',talk:'skaidrite',prize:6500,again:1200},
 {id:'komandieris',boss:true,town:'Vaiņode',name:'Komandieris',whom:'Komandieri',car:'Mercedes-Benz G63 Brabus',need:{races:3},level:'Vaiņode · pēdējais',talk:'komandieris',prize:9000,again:1500},
 {id:'arvids-drags1',by:'arvids',type:'drags',name:'Drags 1',level:'Dienā un naktī',talk:'dragi',after:0,prize:250,again:170,lost:35},
 {id:'arvids-drags3',by:'arvids',type:'drags',night:true,name:'Drags 3',level:'Nakts · nelegāli',talk:'dragi',after:0,prize:300,again:190,lost:35},
 {id:'dzirnavas',by:'arvids',type:'sprints',name:'Dzirnavu līkumi',level:'Dienā un naktī',talk:'diena',after:0,prize:350,again:230,lost:40},
 {id:'parka',by:'velta',type:'izkrisana',name:'Parka kvartāls',level:'3 apļi · dienā un naktī',talk:'parka',after:0,prize:350,again:230,lost:40},
 {id:'piecas',by:'velta',type:'sprints',night:true,name:'Piecas ielas',level:'Nakts · nelegāli',talk:'nakts',after:0,prize:400,again:250,lost:40},
 {id:'kiwi',by:'velta',type:'aplis',name:'Kiwi aplis',level:'3 apļi · dienā un naktī',talk:'diena',after:0,prize:400,again:250,lost:40},
 {id:'radars1',by:'eduards',type:'radars',name:'Radaru skrējiens',level:'Dienā un naktī',talk:'radari',after:0,prize:450,again:270,lost:45},
 {id:'uguns',by:'eduards',type:'sprints',name:'Uguns līkumi',level:'Dienā un naktī',talk:'diena',after:0,prize:400,again:250,lost:40},
 {id:'drifts1',by:'eduards',type:'drifts',name:'Drifts 1',level:'Dienā un naktī',talk:'drifti',after:0,prize:350,again:210,lost:40},
 {id:'lideris1',by:'anda',type:'lideris',name:'Līdera duelis 1',level:'Divi auto, trases nav · dienā un naktī',talk:'lideris',after:0,prize:500,again:300,lost:50},
 {id:'lauku',by:'anda',type:'izkrisana',name:'Brīvības kvartāls',level:'3 apļi · dienā un naktī',talk:'izkrisana',after:0,prize:400,again:250,lost:40},
 {id:'radars3',by:'anda',type:'radars',name:'Līkumu radari',level:'Dienā un naktī',talk:'radari',after:0,prize:500,again:300,lost:50},
 {id:'drifts2',by:'anda',type:'drifts',night:true,name:'Drifts 2',level:'Nakts · nelegāli',talk:'drifti',after:0,prize:450,again:260,lost:45},
 {id:'radars4',by:'dubults',type:'radars',name:'Lidlauka skrējiens',level:'Dienā un naktī',talk:'radari',after:0,prize:550,again:320,lost:50},
 {id:'zalu',by:'dubults',type:'aplis',name:'Bānīša aplis',level:'2 apļi · dienā un naktī',talk:'diena',after:0,prize:500,again:300,lost:50},
 {id:'tomasa-drags',by:'dubults',type:'drags',name:'Drags 7',level:'Dienā un naktī',talk:'dragi',after:0,prize:500,again:280,lost:50},
 {id:'drifts4',by:'dubults',type:'drifts',night:true,name:'Drifts Vaiņode-Smilšu',level:'Nakts · nelegāli',talk:'driftiIela',after:0,prize:500,again:280,lost:50},
 {id:'dzirnavu',by:'eriks',type:'aplis',name:'Dzirnavu aplis',level:'4 apļi · dienā un naktī',talk:'diena',after:0,prize:550,again:320,lost:55},
 {id:'komandants',by:'eriks',type:'sprints',name:'Komandantstunda',level:'Dienā un naktī',talk:'diena',after:0,prize:600,again:340,lost:55},
 {id:'uzvaras',by:'eriks',type:'izkrisana',name:'Uzvaras aplis',level:'3 apļi · dienā un naktī',talk:'izkrisana',after:0,prize:550,again:320,lost:55},
 {id:'lideris2',by:'eriks',type:'lideris',name:'Līdera duelis 2',level:'Divi auto, trases nav · dienā un naktī',talk:'lideris',after:0,prize:550,again:320,lost:55},
 {id:'diena1',name:'Pirmais izaicinājums',level:'Dienā un naktī',talk:'diena',after:0,prize:250,again:200,lost:40},
 {id:'grants1',by:'ligo',type:'sprints',name:'Grants sprints',level:'Dienā un naktī',talk:'diena',after:0,prize:700,again:380,lost:60},
 {id:'garnizons',by:'ligo',type:'aplis',name:'Līgo-Garnizons',level:'2 apļi · dienā un naktī',talk:'diena',after:0,prize:700,again:380,lost:60},
 {id:'grants2',by:'ligo',type:'sprints',name:'Grants sprints 2',level:'Dienā un naktī',talk:'diena',after:0,prize:650,again:360,lost:60},
 {id:'mineralu',by:'ligo',type:'izkrisana',name:'Minerāļu grants',level:'3 apļi · dienā un naktī',talk:'izkrisana',after:0,prize:650,again:360,lost:60},
 {id:'vainode',by:'gatis',type:'sprints',name:'Vaiņodes skrējiens',level:'Dienā un naktī',talk:'diena',after:0,prize:800,again:420,lost:65},
 {id:'serviss',by:'gatis',type:'sprints',name:'Servisa ceļš',level:'Dienā un naktī',talk:'diena',after:0,prize:700,again:380,lost:65},
 {id:'varti',by:'gatis',type:'sprints',name:'Cauri vārtiem',level:'Dienā un naktī',talk:'diena',after:0,prize:750,again:400,lost:65},
 {id:'lideris3',by:'gatis',type:'lideris',name:'Līdera duelis 3',level:'Divi auto, trases nav · dienā un naktī',talk:'lideris',after:0,prize:700,again:380,lost:65},
 {id:'drifts6',by:'klavs',type:'drifts',name:'Judu drifts',level:'Dienā un naktī',talk:'driftiJudi',after:0,prize:800,again:420,lost:70},
 {id:'baznicas',by:'klavs',type:'aplis',name:'Baznīcas-Vaiņodes aplis',level:'3 apļi · dienā un naktī',talk:'diena',after:0,prize:900,again:460,lost:70},
 {id:'valnu',by:'klavs',type:'sprints',name:'Vaļņu-Dobeļa sprints',level:'Dienā un naktī',talk:'diena',after:0,prize:850,again:430,lost:70},
 {id:'paplaka',by:'klavs',type:'sprints',name:'Paplakas grants',level:'Dienā un naktī',talk:'diena',after:0,prize:800,again:420,lost:70},
 {id:'kingu',by:'klavs',type:'aplis',name:'Ap kingu apļi',level:'3 apļi · dienā un naktī',talk:'diena',after:0,prize:850,again:430,lost:70},
 {id:'gramzda',type:'aplis',winter:true,name:'Gramzdas ledus aplis',level:'3 apļi pa ledu · ziemā',talk:'diena',after:0,prize:450,again:300,lost:50},
 {id:'vecpils',type:'aplis',name:'Vecpils autokross',level:'3 apļi pa mālu, vienā Džokers',away:true,talk:'diena',after:0,prize:450,again:300,lost:50},
 {id:'diena2',name:'Dienvidu izrāviens',level:'Dienā un naktī',talk:'diena',after:2,prize:450,again:300,lost:50},
 {id:'nakts1',night:true,name:'Pusnakts sprints',level:'Nakts · nelegāli',talk:'nakts',after:1,prize:350,again:250,lost:40},
 {id:'nakts2',night:true,name:'Kluso ielu cilpa',level:'Nakts · nelegāli',talk:'nakts',after:3,prize:550,again:380,lost:60},
 {id:'nakts3',night:true,name:'Pēdējā nakts',level:'Nakts · nelegāli',talk:'nakts',after:7,prize:900,again:600,lost:90},
 {id:'drags1',type:'drags',name:'Durbes izaicinājums',level:'Drags · dienā un naktī',talk:'dragi',after:0,prize:250,again:170,lost:35},
 {id:'drags2',type:'drags',night:true,name:'Brīvības taisne',level:'Drags · nakts · nelegāli',talk:'dragi',after:1,prize:350,again:200,lost:40},
 {id:'drags3',type:'drags',name:'Dienvidu taisne',level:'Drags · dienā un naktī',talk:'dragi',after:2,prize:450,again:250,lost:50},
 {id:'drags4',type:'drags',night:true,name:'Galvaspilsētas izaicinājums',level:'Drags · nakts · nelegāli',talk:'dragi',after:3,prize:600,again:320,lost:60},
 {id:'drags5',type:'drags',name:'Pēdējā taisne',level:'Drags · dienā un naktī',talk:'dragi',after:7,prize:900,again:450,lost:80},
 {id:'radars2',type:'radars',name:'Radaru skrējiens (R)',level:'Radari · dienā un naktī · pretējā virzienā',talk:'radari',after:0,prize:350,again:230,lost:40},
 {id:'izkrit1',type:'izkrisana',name:'Pēdējais paliek ārā',level:'Izkrišana · dienā un naktī',talk:'izkrisana',after:0,prize:300,again:200,lost:40},
 {id:'drifts3',type:'drifts',name:'Līkloču duelis',level:'Drifts · dienā un naktī',talk:'drifti',after:3,prize:500,again:270,lost:50},
 {id:'drifts5',type:'drifts',name:'Lielais fināls',level:'Drifts · jāpārspēj visi trīs',talk:'drifti',after:7,prize:1000,again:480,lost:85},
 ...racers.map(({id,name,whom,ps,prize,again,by,track})=>({id,...by&&{by},type:'ielas',name:track||name,whom,ps,level:(track?name:'Ielas drags')+' · dienā un naktī',talk:'ielas',after:0,prize,again,lost:PAY.lost}))
];
export const events=calendar;
/** A race for the other season: it waits in summer, too, and whoever starts it is taken to the winter, see winterRace() in game.js. */
export const seasonal=e=>!!e.winter&&!winter;
if(ALL_OPEN)for(const e of events)if(e.after)for(const k in MIDDLE)e[k]=Math.min(e[k],MIDDLE[k]);
/** The second race of each boss. Eduards drifts, Velta, Ēriks and E.Z drive laps, Anda is followed without a course, Tomass, Gatis and Klāvs have sprints, the others run a drag. */
const seconds={arvids:['drags',200,80],velta:['aplis',250,90],eduards:['drifts',300,110],anda:['lideris',400,140],dubults:['sprints',500,170],eriks:['aplis',600,200],ligo:['aplis',600,200],
 gatis:['sprints',375,125],klavs:['sprints',750,200],barons:['drags',2500,550],ralfs:['drags',2500,500],skaidrite:['drags',3000,600],komandieris:['drags',5000,800]};
// A drift pays, on snow and on a dry road, one euro for this many points, `DRIFT.most` at the best. What was
// earned today counts against it, so a whole day of sliding stays below `DRIFT.day`.
const KNOCK=.4; // seconds in which one crash counts once, by its hardest blow
/** What the five cards of a beaten boss are, two are drawn: his car, money, a part, a remap for nothing and double pay. */
export const CARDS=['auto','nauda','detala','gatis','dubulta'],DRAWN=2,DOUBLE=3; // DOUBLE: how many wins pay twice
const CASH={plain:.3,thick:.6,car:.5}; // of all he pays for his races, and of the price of a car the player has already
/** The parts that can be on a card. Whoever has it already gets a coupon for another car instead. */
export const PRIZES=['turbo','sprauslas','konuss','izputejs','kluci','bremzuDiski','amortizatori','stabilizatori','salons','kausi','stikli','sporta'];
/** What a coupon can be for: any of those parts, or a remap. */
const couponOf=item=>item===remap?'gatis':PRIZES.find(p=>(parts[p]||tyres[p])===item);
export const DRIFT={points:70,most:30,day:150};
// Favours: what the best result so far has brought in all, by grade 1 to 3, and what is paid for doing it again.
export const FAVOUR={first:[0,40,100,200],again:[0,5,12,25]};
export const ladder=events.filter(e=>e.boss);
// What he brings to it when it is another car, and what he says there.
const others={arvids:{trace:'arvids-drags1'}};
for(const e of ladder){
 const [type,prize,again]=seconds[e.id];
 e.second={id:e.id+'2',of:e.id,type,name:e.name,car:e.car,level:e.level,talk:e.talk,prize,again,...others[e.id]};
}
// E.Z has a third one, on the ice, Gatis a third sprint and Klāvs one after his drift.
{const more=(id,o)=>{const e=ladder.find(e=>e.id===id);e.more=[{...e.second,id:id+'3',...o}]};more('ligo',{winter:true});more('gatis');more('klavs')}
/** All races of a boss in the order they are driven, however many. */
export const rounds=boss=>[boss,boss.second,...boss.more||[]];
export const typeName=e=>e.by&&e.type==='ielas'?'Drags':({aplis:'Apļi',drags:'Drags',drifts:'Drifts',radars:'Radari',izkrisana:'Izkrišana',lideris:'Duelis',ielas:'Ielas drags'})[e.type]||'Sprints';
/** The ordinary races that belong to this boss alone. Empty for one who takes any. */
export const racesOf=boss=>events.filter(e=>e.by===boss.id);
/** Races anyone's win counts for who has none of his own. */
export const common=e=>!e.boss&&!e.by&&e.type!=='ielas';
/** Is it a drag, against whomever? */
export const isDrag=e=>e.type==='drags'||e.type==='ielas';
/** Races won by points, where more is better, and not by time. */
export const byPoints=e=>e.type==='drifts'||e.type==='radars';
const all=()=>[...calendar,...ladder.flatMap(e=>rounds(e).filter(r=>r!==e))],find=id=>all().find(e=>e.id===id);
/** Whose race this is, or undefined for an ordinary one. */
export const bossOf=e=>e.boss?e:ladder.find(b=>b.id===e.of);
/** The town whose list a boss is on, those of one town, and what whoever has beaten them all is called. */
export const townOf=e=>e.town||'Priekule',townsmen=town=>ladder.filter(e=>townOf(e)===town),kingOf=e=>({Priekule:'Priekules',Vaiņode:'Vaiņodes'})[townOf(e)]+' karalis';
/** The bosses a player with so many beaten knows of: the next town shows up when the one before is done. */
export const shownTo=beaten=>ladder.filter(e=>beaten>=ladder.indexOf(townsmen(townOf(e))[0]));
/** Number on the blacklist of his town, 1 for the last boss. `place` is a number of his own: Mārtiņš is tenth, Velta ninth, Eduards eighth, Anda seventh, Tomass sixth, Ēriks fifth, E.Z fourth, Gatis third and Klāvs second. */
export const rank=e=>{const list=townsmen(townOf(e));return e.place||list.length-list.indexOf(e)};
/** A car off a lot, lent for a short drive: euros, which do not come back, and seconds. */
export const TRIAL={price:50,seconds:60};
/** The car lots. */
export const lots=plans;
/** The lot this boss opens, undefined when he opens none, and the one that sells this car. */
export const lotOf=boss=>lots.find(l=>l.boss===boss.id),lotWith=kind=>lots.find(l=>l.cars.some(c=>c.kind===kind));
/** Who has to be beaten for this car, to win it or to buy it. Undefined for the first one. */
export const keeper=kind=>{const lot=lotWith(kind),id=lot&&(lot.cars.find(c=>c.kind===kind).after||lot.boss);return ladder.find(e=>e.wins===kind||e.id===id)};
/** Does nobody but this boss, and later a lot, have the car on his card? */
const rare=e=>!!e.keys&&lots.some(l=>l.cars.some(c=>c.after===e.id&&c.kind===e.keys));
/** Every car in the order it can be had. The borrowed van is not among them. */
export const collection=[...new Set([FIRST,...ladder.flatMap(e=>[...(e.wins?[e.wins]:rare(e)?[e.keys]:[]),...(lotOf(e)?.cars||[]).filter(c=>!c.after).map(c=>c.kind)])])];
/** What this car costs new, without anything done to it. */
export const valueOf=kind=>lotWith(kind)?.cars.find(c=>c.kind===kind&&!c.tuned).price??worth[kind];
/** Every car of the player's: the first one, the ones won and bought, without those he has `sold`. */
const garageOf=(beaten,owned,sold=[],first=FIRST)=>collection.filter(k=>!sold.includes(k)&&(k===first||owned.includes(k)||ladder.slice(0,beaten).some(e=>e.wins===k)));
/**
 * The garages of a stored career, each with {kind,nose}: `nose` when the car was driven in forwards. There were
 * six once, and any number of cars. `count` is how many he has now. When there are too many cars, the one he is `driving` keeps its place, then
 * those that stood in a garage and then the best ones.
 */
function parked(boxes,all,driving,count){
 const was=[],out=Array(count).fill(null);
 (Array.isArray(boxes)?boxes.slice(0,ROOM.most):[]).forEach((b,i)=>{if(b&&all.includes(b.kind)&&!was.some(x=>x.kind===b.kind))was.push({i,kind:b.kind,nose:b.nose===true})});
 const stay=all.length<=count?all:[...new Set([driving,...was.map(b=>b.kind),...[...all].reverse()])].filter(k=>all.includes(k)).slice(0,count);
 const put=(i,kind)=>{out[i]={kind,nose:was.find(b=>b.kind===kind)?.nose===true}};
 for(const b of was)if(b.i<count&&stay.includes(b.kind))put(b.i,b.kind);
 for(const kind of stay)if(!out.some(b=>b?.kind===kind))put(out.indexOf(null),kind);
 return out;
}
// The old red coupe is gone from the game. Whoever still has one in his save gets back what it cost.
const RED='classic',REFUND=700;
// Before version 5 E.Z was not on the list: whoever had got past Ēriks and Tomass by then has him counted as won, too.
// Before version 4 there was no Anda: whoever had got past Eduards keeps his place, and she and her car count as won.
// Before version 3 every boss gave his car, Klāvs came before Gatis and the Bora was free. Before
// version 2 the first two bosses were missing. Such a save keeps every car and every boss.
// Before version 6 Mārtiņš took any ordinary race and drove on other roads: whoever had won one may still race him, and only the old times are gone.
// Before version 7 the same goes for Velta, and before version 8 for Eduards, who wanted two. His old times would count as points now. Before version 9 it goes for Anda, who wanted two as well.
// Before version 10 Ēriks and Tomass were one boss, who wanted two: whoever had got past them has both counted as won, and their old times and drift points are gone. So are those of the drift that was on the airfield then and is on the streets now.
// Before version 13 Gatis took any three and began with a drag in his Audi: whoever had won them may still race him.
// Before version 11 Ēriks took any two ordinary races, on other roads and on the airfield: whoever had won them may still race him, and only what he drove and scored there is gone.
// Before version 14 Klāvs took any three and drove on other roads and on the airfield: whoever had won them may still race him, and what he drove there is gone.
// Before version 15 Velta gave her Volvo, which is on a lot now, and the Civic was on that lot: whoever had beaten her keeps the Volvo and has the Civic as well, as nobody sells it any more.
// Before version 16 Velta, Anda, Tomass and Gatis gave their cars to everybody who beat them: whoever did keeps them, as they were.
const VERSION=16,EIGHT=8,SEVEN=7,ANDA=3,EZ=5,PAIR=4,BEFORE=[RED,'xc60','e91','e46t','bmw','golf','cls500'];
/** {beaten,owned,red,anda,ez,klavs,golf,pair} of a stored career; `pair`: Ēriks and Tomass were beaten as one; `red`: had the red coupe; `klavs`: beaten, but Gatis comes first now; `golf`: Gatis' own, to be fitted. */
function reached(old){
 const fresh=old.version>=10||!Object.keys(old).length,was=listed(old,fresh),pair=!fresh&&was.beaten>PAIR;
 return {...was,pair,beaten:was.beaten+pair};
}
/** The same by the list as it was, before those two were parted, or as it is now if `fresh`. */
function listed(old,fresh){
 const red=[old.owned].flat().includes(RED);
 const now=old.version>=5||!Object.keys(old).length,n=Math.floor(number(old.beaten,0,now?ladder.length-!fresh:old.version===4?EIGHT:SEVEN,0));
 // `later` puts E.Z into a list that has Anda already, `past` both of them.
 const later=n=>({beaten:n>EZ?n+1:n,ez:n>EZ}),past=n=>({...later(n>ANDA?n+1:n),anda:n>ANDA});
 if(now||old.version===4||old.version===3)return {...now?{beaten:n}:old.version===4?later(n):past(n),red,owned:Array.isArray(old.owned)?collection.filter(k=>old.owned.includes(k)):[]};
 const all=Math.min(SEVEN,old.version===2||!n?n:n+2);
 return {...past(all===5?4:all),red:all>0,owned:['bora',...BEFORE.slice(1,all)],klavs:all===5,golf:old.version!==2&&all>5};
}
const parse=text=>{try{return JSON.parse(text)||{}}catch{return {}}};
/** How a car of a stored career looks, for the same moment. */
export const lookIn=(saved,kind)=>career({saved}).look(kind);
/** The cars a stored career may drive, for the moment before the career itself is there. */
export const carsIn=(saved,driving)=>career({saved,driving}).cars;
/** How far the story of the beginning has been told in a stored career. */
export const storyIn=saved=>{const old=parse(saved);return Number.isInteger(old.story)?clamp(old.story,0,TOLD):Object.keys(old).length?TOLD:0};
const number=(v,low,high,other)=>typeof v==='number'&&Number.isFinite(v)?clamp(v,low,high):other;

const whole=(v,high)=>Number.isInteger(v)&&v>=0&&v<=high;
/** Stored cards of which not all have been drawn, or null. */
const dealt=d=>Array.isArray(d?.order)&&d.order.length===CARDS.length&&CARDS.every(id=>d.order.includes(id))&&Array.isArray(d.got)&&d.got.length<DRAWN&&d.got.every(i=>whole(i,CARDS.length-1))?{order:[...d.order],got:[...d.got]}:null;
/** A stored dyno run {ps,nm,points:[[rpm,kw,nm]]}, or null when anything in it is off. */
function sheet(r){
 const p=r?.points;
 if(!whole(r?.ps,2000)||!whole(r.nm,5000)||!Array.isArray(p)||p.length<2||p.length>60)return null;
 if(!p.every((q,i)=>Array.isArray(q)&&q.length===3&&whole(q[0],10000)&&whole(q[1],2000)&&whole(q[2],5000)&&(!i||q[0]>p[i-1][0])))return null;
 return {ps:r.ps,nm:r.nm,points:p.map(q=>[...q])};
}

/**
 * The text of a new career. 0 is the real beginning; the rest is for testing: 1 to 13 stand
 * right before that boss with everything he asks for done, one more has beaten them all.
 */
export function fresh(from=0){
 if(!from)return JSON.stringify(career().state);
 const beaten=clamp(from-1,0,ladder.length),won=ladder.slice(0,beaten),next=ladder[beaten]?.need;
 return JSON.stringify(career({saved:JSON.stringify({version:15,money:TEST,beaten,races:next?.races,
  wins:Object.fromEntries([...won.flatMap(rounds),...ladder.slice(0,beaten+1).flatMap(racesOf)].map(e=>[e.id,1]))})}).state);
}

/** Euros that everything put into a car costs new, its parts `times` their plain price. */
const workIn=(t,kind,times=1)=>Object.entries({...parts,...tyres}).reduce((sum,[id,{price,only}])=>sum+(t[id]===true?price*(only?1:times):0),0)+((t.stage2?stage2.price:t.ecu?remap.price:0)+(t.gaiss?coilovers.price:0))*times+(t.neons?NEON:0)+(t.diski||t.dizains?WHEELS:0)+t.buferiir.reduce((sum,id)=>sum+kitOf(kind,id).price,0);

/** `saved` is the text from storage, `save` stores a new one, `driving` is the car he sits in, `random` is for the tests.
 *  `later` puts off what is stored now and then while he drives, so that no frame waits for it. The first of a new game is stored at once. */
export function career({saved=null,save=()=>{},driving=null,random=Math.random,later=globalThis.document?idle:work=>work()}={}){
 const old=parse(saved),{beaten,owned,red,anda,ez,klavs,golf,pair}=reached(old);
 // No two cars of his have the same number plate. Those that are stored come first.
 const taken=new Set([old.fabia,...Object.values(old.cars||{}).map(o=>o?.numurs)].filter(plateOf));
 const plateFor=(kind,stored)=>{const plate=plateOf(stored)||firstPlate(kind,taken);taken.add(plate);return plate};
 const volvo=beaten>1&&!(old.version>=15),had=kind=>[old.owned,old.sold].flat().includes(kind);
 if(volvo&&!had('xc60'))owned.push('xc60');
 const theirs=old.version>=16?[]:ladder.slice(0,beaten).filter(e=>rare(e)&&![old.sold].flat().includes(e.keys));
 for(const {keys} of theirs)if(!owned.includes(keys))owned.push(keys);
 const s={version:VERSION,story:storyIn(saved),first:STARTERS.includes(old.first)?old.first:FIRST, // the car the story paid with
  money:Math.round(number(old.money,0,1e7,START))+(red?REFUND+(old.classic?.izputejs===true?parts.izputejs.price:0)+(old.classic?.neons===true?NEON:0):0)+(old.cars?.golf?.pilnpiedzina===true?parts.pilnpiedzina.price:0),beaten,owned, // the Golf R32 has the 4Motion from the factory: who had bought it gets the money back, once, as the part is not stored again
  sold:Array.isArray(old.sold)?collection.filter(k=>old.sold.includes(k)&&!owned.includes(k)):[],
  built:Math.floor(number(old.built,0,ROOM.most-row.count,0)), // garages paid for, beside the four everyone has
  // Towards the next boss, and the boss whose cards still wait. `kartis`: how they lie and which have been drawn, from the first one on.
  races:Math.floor(number(old.races,0,1e6,0)),
  pass:old.version<6&&!beaten&&old.races>=1?'arvids':old.version<7&&beaten===1&&old.races>=1?'velta':old.version<8&&beaten===2&&old.races>=2?'eduards':old.version<9&&beaten===3&&old.races>=2?'anda':old.version<10&&beaten===PAIR&&old.races>=2?'dubults':old.version===10&&beaten===PAIR+1&&old.races>=2?'eriks':old.version<12&&beaten===EZ+1&&old.races>=2?'ligo':old.version<13&&beaten===EZ+2&&old.races>=3?'gatis':old.version<14&&beaten===EZ+3&&old.races>=3?'klavs':ladder.some(e=>e.id===old.pass)?old.pass:null, // the boss who races him without asking for anything more
 prize:ladder.some(e=>e.id===old.prize)?old.prize:null,
  krasas:cleanColours(old.krasas), // mixed in the paint shop and kept, for all his cars and their stickers
  kartis:dealt(old.kartis),
  kuponi:Object.fromEntries([...PRIZES,'gatis'].map(id=>[id,old.kuponi?.[id]]).filter(([,n])=>whole(n,99)&&n)), // one free part or remap each
  dubulta:whole(old.dubulta,99)?old.dubulta:0, // so many wins still pay twice
  films:Array.isArray(old.films)?[...new Set(old.films)].filter(f=>typeof f==='string'&&/^[a-z0-9-]{1,40}$/.test(f)).slice(0,60):[], // acted scenes he has seen, worth nothing
  wins:{},best:{},cars:{},hour:number(old.hour,0,23.999,10),
  // Gatis: seconds until he has time again, his mood, and whether he sent someone away last.
  drift:number(old.drift,0,DRIFT.day,0), // euros earned by drifting today
  korki:known(old.korki), // the caps he has collected, see caps.js
  favours:{}, // the best grade of each errand that pays
  busy:number(old.busy,0,300,0),mood:number(old.mood,0,1,random()),refused:old.refused===true,
  fabia:plateFor('fabia',old.fabia), // the number plate of the Fabia everybody may drive
  nobraukums:Object.fromEntries(Object.keys(roadSpecs).map(k=>[k,old.nobraukums?.[k]]).filter(([,o])=>Array.isArray(o)).map(([k,o])=>[k,[number(o[0],0,1e7,0),number(o[1],0,TRIP,0)]])), // of each car he has ever driven, sold and borrowed ones too: [all its kilometres, its trip counter]
  remonts:old.remonts===true // he has been told once where faults are repaired
 };
 for(const e of all()){
  s.wins[e.id]=Math.floor(number(old.wins?.[e.id],0,1e6,0));
  const best=old.version<6&&bossOf(e)?.id==='arvids'||old.version<7&&bossOf(e)?.id==='velta'||old.version<8&&e.id==='eduards'||old.version<9&&bossOf(e)?.id==='anda'||old.version<10&&(bossOf(e)?.id==='dubults'||e.id==='drifts4')||old.version<11&&bossOf(e)?.id==='eriks'||old.version<12&&bossOf(e)?.id==='ligo'||old.version<13&&bossOf(e)?.id==='gatis'||old.version<14&&bossOf(e)?.id==='klavs'?0:number(old.best?.[e.id],1,byPoints(e)?1e6:36000,0);if(best)s.best[e.id]=best;
 }
 for(const [id,n] of Object.entries(old.favours||{}).slice(0,20))if(whole(n,3)&&n)s.favours[id]=n;
 if(anda)for(const id of ['anda','anda2'])s.wins[id]=Math.max(1,s.wins[id]);
 if(ez||old.version<12&&beaten>EZ+1)for(const id of ['ligo','ligo2','ligo3'])s.wins[id]=Math.max(1,s.wins[id]);
 // His old course is the last one now, and its time goes along.
 if(old.version<13){if(beaten>EZ+2)for(const id of ['gatis','gatis2','gatis3'])s.wins[id]=Math.max(1,s.wins[id]);const best=number(old.best?.gatis,1,36000,0);if(best)s.best.gatis3=best}
 if(pair)for(const id of ['eriks','eriks2'])s.wins[id]=Math.max(1,s.wins[id]);
 if(klavs||old.version<14&&beaten>EZ+3)for(const id of ['klavs','klavs2','klavs3'])s.wins[id]=Math.max(1,s.wins[id]);
 /** The state of a car as it was stored, or of one that has just arrived. */
 function build(id,o={}){
  // `krasa` is an id from paints.js, null for the factory colour. `bezrusas`: cut out once, the rust never comes back.
  // Saves from before that are known by less rust than the car came with.
  const first=RUST.first[id]||0,rusa=number(o.rusa,0,100,first),bezrusas=!RUST.back[id]&&(o.bezrusas===true||rusa<first);
  // `neons`: the tubes are paid for. `neonkrasa` is an id from paints.js, null while they are off.
  // `gaiss`: the coilovers are fitted (they were air suspension at first, and saves keep the name), `augstums` is its level, 0 as from the factory.
  // `buferi`: the kit from kits.js that is on, null with the factory bumpers. `buferiir`: all that are paid for.
  // `diski`: inches the wheels are bigger or smaller than the factory ones.
  // `uzlimes`: the stickers in one word, see stickers.js, '' without any.
  // `numurs`: the number plate. The borrowed van keeps that of its firm.
  const buferiir=Array.isArray(o.buferiir)?[...new Set(o.buferiir)].filter(k=>kitOf(id,k)):[];
  const air=o.gaiss===true,body={numurs:id===BUS?null:plateFor(id,o.numurs),buferi:buferiir.includes(o.buferi)?o.buferi:null,buferiir,dizains:styleOf(o.dizains)?.id||null,diskukrasa:finishOf(o.diskukrasa)?.id||null,iznesums:validOffset(o.iznesums)?o.iznesums:0,aizmugure:validOffset(o.aizmugure)?o.aizmugure:validOffset(o.iznesums)?o.iznesums:0,diski:Number.isInteger(o.diski)&&Math.abs(o.diski)<=INCHES?o.diski:0,gaiss:air,augstums:air&&Number.isInteger(o.augstums)&&Math.abs(o.augstums)<=LEVELS?o.augstums:0,krasa:paintOf(o.krasa)?o.krasa:null,rusa:bezrusas?0:rusa,bezrusas,neons:o.neons===true,neonkrasa:o.neons===true&&neonOf(o.neonkrasa)?o.neonkrasa:null,uzlimes:cleanStickers(o.uzlimes)};
  const t={turbo:fits(id,'turbo')&&o.turbo===true,sprauslas:fits(id,'sprauslas')&&o.sprauslas===true,ecu:Math.round(number(o.ecu,0,remap.high,0)),
   sadale:fits(id,'sadale')&&o.sadale===true,izputejs:o.izputejs===true,konuss:o.konuss===true,kompresors:fits(id,'kompresors')&&o.kompresors===true,klusais:o.klusais===true,pilnpiedzina:fits(id,'pilnpiedzina')&&o.pilnpiedzina===true,blokets:fits(id,'blokets')&&(!wants(id,'blokets')||o.pilnpiedzina===true)&&o.blokets===true,
   straujupite:o.straujupite===true&&o.fuel>0,fuel:number(o.fuel,0,tanks[id],tanks[id]),shape:number(o.shape,0,100,100),stavoklis:restored(o.stavoklis),run:sheet(o.run),hibrids:fits(id,'hibrids')&&o.hibrids===true,lielsprauslas:o.lielsprauslas===true,stage2:0,
   raksturs:characters(specs[id]).includes(o.raksturs)?o.raksturs:null};
  for(const p of [...lighter,...rides,...brakeParts])t[p]=fits(id,p)&&o[p]===true;
  t.balanss=o.balanss===true;t.balansa=t.balanss&&Number.isInteger(o.balansa)&&Math.abs(o.balansa)<=BALANCE?o.balansa:0;
  t.sanslide=t.stabilizatori&&Number.isInteger(o.sanslide)&&Math.abs(o.sanslide)<=BARS?o.sanslide:0;
  // Only a summer set that is his can be on the car.
  for(const set in tyres)t[set]=o[set]===true;
  t.riepas=tyres[o.riepas]?.dry&&t[o.riepas]?o.riepas:null;
  // A Stage 2 counts only with its parts, and there is never a Stage 1 beside it.
  if(!missing(id,t).length&&Number.isInteger(o.stage2)&&o.stage2>=stage2.low&&o.stage2<=stage2.high){t.stage2=o.stage2;t.ecu=0}
  return Object.assign(t,body);
 }
 for(const id in tanks)s.cars[id]=build(id,old.cars?.[id]||{});
 // The van was his once. It is gone, and what he had put into it is paid back in full, once: from now on there is nothing in it.
 const van=s.cars[BUS];s.money+=workIn(van,BUS)+(van.krasa?RESPRAY:0);s.cars[BUS]=build(BUS);
 // The garages by the paint shop, four and those he has `built`: only a car that has one can be driven, the others wait outside
 // until another is sold or one more is built. A garage stays with its car while that one is out. What the car is like is in `cars`.
 const every=()=>garageOf(s.beaten,s.owned,s.sold,s.first);
 if(!every().length)s.sold=[];
 s.boxes=parked(old.boxes,every(),driving,row.count+s.built);
 /** A car without a garage takes the first free one. */
 const house=()=>{for(const kind of c.waiting){const i=s.boxes.indexOf(null);if(i<0)return;s.boxes[i]={kind,nose:false}}};
 /** A new car comes with everything that was put into it. */
 const deliver=(kind,parts,paint)=>{
  const t=s.cars[kind];if(t&&paint)t.krasa=paint;
  if(t&&parts)for(const k in parts)if(k==='ecu')t.ecu=t.stage2?0:Math.max(t.ecu,parts.ecu);else if(k==='stage2'||fits(kind,k))t[k]=parts[k];
 };
 const own=kind=>{if(!s.owned.includes(kind))s.owned.push(kind);s.sold=s.sold.filter(k=>k!==kind)};
 /** One coupon less, if there is one. */
 const spend=id=>{if(s.kuponi[id]&&!--s.kuponi[id])delete s.kuponi[id]};
 if(golf)deliver('golf',ladder.find(e=>e.id==='gatis').tuned);
 // Also when his car came into the game only after he was beaten.
 for(const e of [...theirs,...ladder.slice(0,s.beaten).filter(e=>e.wins)]){const kind=e.wins||e.keys;if(!old.cars?.[kind])deliver(kind,e.tuned,e.paint)}
 if(volvo&&!had('civic'))s.cars.civic.krasa=PINK;
 // The races won in a row against the next boss. Not stored: closing the game is leaving, too.
 // `money` is what they bring, paid out only when he is beaten: until then a win is not counted in `wins` either.
 const NONE={boss:null,won:0,money:0};let bout=NONE;const fought=boss=>bout.boss===boss?bout.won:0;
 let knock={left:0,worst:0};const felt=new WeakSet();
 let canTaken=false;
 let since=0,changed=!!saved&&(!plateOf(old.fabia)||Object.keys(tanks).some(id=>id!==BUS&&!plateOf(old.cars?.[id]?.numurs))),kept=!!saved; // kept: something is stored already
 /** Seconds pass for the cars whose rust comes back. Those of the player's that are rotten through again just now. */
 function age(dt){
  const through=[];
  for(const kind in RUST.back){
   const t=s.cars[kind];if(!t||t.rusa>=100)continue;
   t.rusa+=dt*100/RUST.back[kind];if(t.rusa>99.999){t.rusa=100;if(every().includes(kind))through.push(kind)}
  }
  return through;
 }
 // The car lent by a lot, {kind,car}. It is never in `s`, so nothing of it is stored and nothing that happens to it stays.
 let loan=null;const at=kind=>loan?.kind===kind?loan.car:s.cars[kind];
 let off=null,lent=null,other={}; // the car that goes without its studs, the one that has some lent, and what it is then: everything else is read from the car itself
 const c={state:s,
  store(){since=0;changed=false;kept=true;save(JSON.stringify(s))},
  /** This car, or null for one that takes no part in the career. */
  car:kind=>at(kind)||null,
  spec(kind){const t=c.fitted(kind);return t?worn(tuned(specs[kind],t,t.fuel<=0),t.stavoklis):null},
  /** The car as it goes now: for a race he may leave his studded tyres off (`unshod`), and to the ice of E.Z he gets some (`lendStuds`). What is his stays as it is, and nothing of it is saved. */
  fitted(kind){
   const t=at(kind),on=lent===kind||off!==kind&&!!t?.radzes;if(!t||on===!!t.radzes)return t||null;
   if(Object.getPrototypeOf(other)!==t||other.radzes!==on)other=Object.create(t,{radzes:{value:on}});return other;
  },
  unshod(kind){off=kind||null},lendStuds(kind){lent=kind||null},
  /** Number plate, colour, rust, neon, height and body kit of this car, as makeCar takes them: no `color` for the factory one, no `neon` without light. */
  look(kind){const t=c.car(kind),p=paintOf(t?.krasa),n=neonOf(t?.neonkrasa),plate=kind==='fabia'?s.fabia:t?.numurs;return {...(plate?{plate}:{}),...(p?{color:p.color}:{}),...(p?.livery?{livery:p.livery}:{}),...(n?{neon:n.color}:{}),...(t?.augstums?{height:t.augstums}:{}),...(t?.iznesums?{offset:t.iznesums}:{}),...(t&&t.aizmugure!==t.iznesums?{rearOffset:t.aizmugure}:{}),...(t?.diskukrasa?{rimColor:t.diskukrasa}:{}),...(t?.dizains?{rimStyle:t.dizains}:{}),...(t?.diski?{rims:t.diski}:{}),...(t?.buferi?{kit:t.buferi}:{}),...(t?.uzlimes?{stickers:t.uzlimes}:{}),rust:(t?.rusa||0)/100}},
  /** Metres on the road. Salt eats three times as fast, but never a car that has been repaired. */
  corrode(kind,metres,salt){const t=c.car(kind);if(t&&!t.bezrusas&&!RUST.back[kind])t.rusa=Math.min(100,t.rusa+metres/1000*(salt?RUST.salt:RUST.dry))},
  /** Is this one of the cars whose rust comes back within a day? */
  rustsBack:kind=>!!RUST.back[kind],
  rustCost(kind){const rust=c.car(kind)?.rusa||0;return rust>0?Math.max(1,Math.round(rust))*DERUST:0},
  derust(kind){
   const cost=c.rustCost(kind);if(cost<=0)return 'have';if(s.money<cost)return 'money';
   s.money-=cost;Object.assign(c.car(kind),{rusa:0,bezrusas:!RUST.back[kind]});c.store();return 'ok';
  },
  /** Free random paint outside Pulveris. Leave enough room to turn around before the can returns. */
  get canTaken(){return canTaken},
  driveThroughCan(car){
   const {x,z,kind}=car,d2=(x-paintCan.x)**2+(z-paintCan.z)**2;
   if(d2>4**2){canTaken=false;return null}
   if(canTaken||!touches(car,paintCan.x,paintCan.z,.53)||!c.has(kind))return null;
   const t=c.car(kind),choices=harlequins.filter(p=>p.id!==t.krasa),paint=choices[Math.floor(random()*choices.length)];
   canTaken=true;t.krasa=paint.id;c.store();
   return paint;
  },
  /** A new colour by its id, or null for the factory one. */
  /** Does the council work at this hour? */
  get registry(){return s.hour>=PLATE.open&&s.hour<PLATE.close},
  /** What stands in the way of this plate on this car: 'none', 'have', 'taken' by another car of his, 'shut', 'money' or null. */
  plateBar(kind,text){
   const plate=plateOf(written(text));
   if(!plate||!c.owns(kind))return 'none';
   if(c.look(kind).plate===plate)return 'have';
   if(s.fabia===plate||c.cars.concat(c.waiting).some(k=>k!==kind&&s.cars[k].numurs===plate))return 'taken';
   return !c.registry?'shut':s.money<PLATE.price?'money':null;
  },
  /** Registers it: 'ok' or what stands in the way. */
  register(kind,text){
   const bar=c.plateBar(kind,text);if(bar)return bar;
   const plate=written(text);taken.add(plate);
   // A car he does not own yet may have drawn the same one.
   for(const k in s.cars)if(k!==kind&&s.cars[k].numurs===plate)s.cars[k].numurs=newPlate(taken);
   s.money-=PLATE.price;s.cars[kind].numurs=plate;c.store();return 'ok';
  },
  respray(kind,id){
   const t=c.car(kind);if(!t||id!==null&&!paintOf(id))return 'none';
   if(t.krasa===id)return 'have';if(s.money<RESPRAY)return 'money';
   s.money-=RESPRAY;t.krasa=id;c.store();return 'ok';
  },
  /** Is there a coupon for this item? */
  coupon:item=>!!s.kuponi[couponOf(item)],
  /** Euros for `item`, one of parts, tyres, remap, stage2 or coilovers, on this car. Nothing while there is a coupon for it. */
  cost:(kind,item)=>s.kuponi[couponOf(item)]?0:priceOf(specs[kind],item),
  /** Fits the coilovers. From then on the height is changed in the turbo workshop, free of charge. */
  fitAir(kind){
   const t=c.car(kind);if(!t)return 'none';if(t.gaiss)return 'have';const price=c.cost(kind,coilovers);if(s.money<price)return 'money';
   s.money-=price;t.gaiss=true;c.store();return 'ok';
  },
  /** Sets its level, kept within what it can do. Null for a car without it. */
  raise(kind,level){
   const t=c.car(kind);if(!t?.gaiss||!Number.isFinite(level))return null;
   level=Math.max(-LEVELS,Math.min(LEVELS,Math.round(level)))||0;
   if(level!==t.augstums){t.augstums=level;c.store()}
   return level;
  },
  /** The brake balance in percentage points, plus to the front: what it is now, or null without the part. */
  balance(kind,points){
   const t=c.car(kind);if(!t?.balanss||!Number.isFinite(points))return null;
   points=Math.max(-BALANCE,Math.min(BALANCE,Math.round(points)))||0;
   if(points!==t.balansa){t.balansa=points;c.store()}
   return points;
  },
  /** Which end the anti-roll bars let slide first, plus the front: what it is now, or null without the part. */
  bars(kind,points){
   const t=c.car(kind);if(!t?.stabilizatori||!Number.isFinite(points))return null;
   points=Math.max(-BARS,Math.min(BARS,Math.round(points)))||0;
   if(points!==t.sanslide){t.sanslide=points;c.store()}
   return points;
  },
  /** Wheels of another size, in inches over the factory ones. The factory set waits at the shop and goes back on for nothing. */
  rims(kind,level,style=null,color=null,offset=0,rearOffset=offset){
   const t=c.car(kind);if(!t||!Number.isInteger(level)||Math.abs(level)>INCHES)return 'none';
   if(!validOffset(offset)||!validOffset(rearOffset)||style!==null&&!styleOf(style)||color!==null&&!finishOf(color))return 'none';
   const same=t.diski===level&&t.dizains===style;
   if(same&&t.diskukrasa===color&&t.iznesums===offset&&t.aizmugure===rearOffset)return 'have';
   const price=!same&&(level||style)?WHEELS:0;
   if(s.money<price)return 'money';
   s.money-=price;t.diski=level;t.dizains=style;t.diskukrasa=color;t.iznesums=offset;t.aizmugure=rearOffset;c.store();return 'ok';
  },
  /** Euros for these bumpers on this car: nothing for the factory ones and for a kit he has already paid for. */
  kitPrice:(kind,id)=>c.car(kind)?.buferiir.includes(id)?0:kitOf(kind,id)?.price||0,
  /** Puts on a kit by its id, or null for the factory bumpers. Each kit is paid for once, then it waits at the shop. */
  dress(kind,id){
   const t=c.car(kind);if(!t||id!==null&&!kitOf(kind,id))return 'none';
   if(t.buferi===id)return 'have';const cost=c.kitPrice(kind,id);if(s.money<cost)return 'money';
   if(id&&!t.buferiir.includes(id))t.buferiir.push(id);
   s.money-=cost;t.buferi=id;c.store();return 'ok';
  },
  /** Puts on these stickers in place of the ones that are there. Only new ones cost something. */
  stick(kind,word){
   const t=c.car(kind);if(!t)return 'none';word=cleanStickers(word);
   if(t.uzlimes===word)return 'have';const cost=stickerPrice(t.uzlimes,word);if(s.money<cost)return 'money';
   s.money-=cost;t.uzlimes=word;c.store();return 'ok';
  },
  /** The colours he keeps for later: {list,keep(color),drop(color)}, see own-colours.js. They cost nothing. The newest one is first. */
  colours:{
   get list(){return s.krasas},
   keep(color){if(s.krasas.length<OWN){s.krasas=cleanColours([color,...s.krasas]);c.store()}},
   drop(color){s.krasas=s.krasas.filter(x=>x!==color);c.store()}
  },
  /** Light under the car by its id, or null to switch it off. The tubes cost once, every other colour is free. */
  light(kind,id){
   const t=c.car(kind);if(!t||id!==null&&!neonOf(id)||id===null&&!t.neons)return 'none';
   if(t.neonkrasa===id)return 'have';
   if(!t.neons){if(s.money<NEON)return 'money';s.money-=NEON;t.neons=true}
   t.neonkrasa=id;c.store();return 'ok';
  },
  /** May this car be driven? Only one that stands in a garage. */
  has:kind=>c.boxOf(kind)>=0,
  /** Is it his at all, in a garage or waiting for one? */
  owns:kind=>every().includes(kind),
  /** The cars in the garages, and those that wait for one of them to be sold. */
  get cars(){return every().filter(c.has)},
  get waiting(){return every().filter(k=>!c.has(k))},
  get full(){return !s.boxes.includes(null)},
  /** The garage of this car, -1 without one. */
  boxOf:kind=>s.boxes.findIndex(b=>!!b&&b.kind===kind),
  /** Euros for one more garage, null when there can be no more. */
  get roomPrice(){return s.boxes.length<ROOM.most?ROOM.first+ROOM.step*s.built:null},
  /** Builds it: 'ok', 'full' or 'money'. The car `next` moves in, or whichever has waited first. */
  addRoom(next=null){
   const price=c.roomPrice;if(price===null)return 'full';if(s.money<price)return 'money';
   s.money-=price;s.built++;s.boxes.push(c.waiting.includes(next)?{kind:next,nose:false}:null);house();c.store();return 'ok';
  },
  /** Puts a car of the player's into garage `i`, which must be free or its own. */
  park(kind,i,nose=false){
   if(!(i>=0&&i<s.boxes.length)||!c.has(kind)||s.boxes[i]&&s.boxes[i].kind!==kind)return false;
   const from=c.boxOf(kind);if(from>=0)s.boxes[from]=null;
   s.boxes[i]={kind,nose};c.store();return true;
  },
  /** Euros for this car as it is now: half of its price, some of what the parts cost, less the work it needs. */
  resale(kind){
   const t=c.car(kind);if(!t)return 0;
   return Math.max(RESALE.least,Math.round((valueOf(kind)*RESALE.car+workIn(t,kind,Math.min(RESALE.dear,dearness(specs[kind])))*RESALE.part-c.rustCost(kind)-c.repairCost(kind)-c.mendCost(kind))/10)*10);
  },
  /** The last car stays. */
  get sellable(){return every().length>1},
  /**
   * Sells a car with everything that is in it: the euros paid, or 0. Its garage goes to `next`, a car that
   * waits for one, or to whichever has waited first.
   */
  sell(kind,next=null){
   if(!c.sellable||!c.owns(kind))return 0;
   const paid=c.resale(kind),i=c.boxOf(kind);
   s.money+=paid;s.owned=s.owned.filter(k=>k!==kind);s.sold.push(kind);
   s.cars[kind]=build(kind,{numurs:newPlate(taken)}); // bought again it gets another number
   if(i>=0)s.boxes[i]=c.waiting.includes(next)?{kind:next,nose:false}:null;
   house();c.store();return paid;
  },
  /** Euros to get back a sold car that no lot sells, or the very first one. Null for any other. */
  backFor:kind=>s.sold.includes(kind)&&(kind===s.first||!lotWith(kind))?valueOf(kind):null,
  /** 'ok', 'none', 'full' or 'money'. */
  buyBack(kind){
   const price=c.backFor(kind);if(price===null)return 'none';if(c.full)return 'full';if(s.money<price)return 'money';
   s.money-=price;own(kind);house();c.store();return 'ok';
  },
  /** Is the first car still to be chosen? */
  get choosing(){return s.story<TOLD},
  /** Takes one of the STARTERS as the first car, before the story is over. True when it is his. */
  begin(kind){
   if(!c.choosing||!STARTERS.includes(kind))return false;
   const was=s.first;s.first=kind;s.sold=s.sold.filter(k=>k!==kind);
   const i=was===kind||every().includes(was)?-1:s.boxes.findIndex(b=>b?.kind===was);
   if(i>=0)s.boxes[i]=null;
   if(c.boxOf(kind)<0){const free=i>=0?i:s.boxes.indexOf(null);if(free>=0)s.boxes[free]={kind,nose:false}}
   c.store();return true;
  },
  /** The story has come this far. It never goes back. */
  tell(n){s.story=Math.max(s.story,n);c.store()},
  /** An acted scene has been shown. It pays nothing and moves nothing on. */
  saw(name){if(!s.films.includes(name)){s.films.push(name);c.store()}},
  seen:name=>s.films.includes(name),
  /** Has the boss who keeps this lot shut been beaten? */
  lotOpen:lot=>ladder.findIndex(e=>e.id===lot.boss)<s.beaten,
  /** Is this one for sale on its lot? The car of a boss only when he is beaten and his cards are drawn, or when the player has sold it. */
  sells:offer=>!offer.after||s.sold.includes(offer.kind)||s.prize!==offer.after&&ladder.findIndex(e=>e.id===offer.after)<s.beaten,
  /** Lends a car off a lot for a short drive: 'ok', 'have', 'closed' or 'money'. It goes back with giveBack(). */
  lend(lot,offer){
   if(!c.lotOpen(lot)||!c.sells(offer))return 'closed';if(c.owns(offer.kind))return 'have';if(s.money<TRIAL.price)return 'money';
   s.money-=TRIAL.price;loan={kind:offer.kind,car:build(offer.kind,{...offer.tuned,krasa:offer.paint,rusa:s.cars[offer.kind].rusa,numurs:s.cars[offer.kind].numurs})};c.store();return 'ok';
  },
  /** The kind of the car that is lent to him now, or null. */
  get lent(){return loan?.kind||null},
  giveBack(){loan=null},
  /** Buys a car off a lot: 'ok', 'have', 'closed', 'money' or 'full'. With all garages taken, `instead` is the one given in part payment. */
  buyCar(lot,offer,instead=null){
   if(!c.lotOpen(lot)||!c.sells(offer))return 'closed';if(c.owns(offer.kind))return 'have';
   const swap=c.full&&c.has(instead);
   if(s.money+(swap?c.resale(instead):0)<offer.price)return 'money';if(c.full&&!swap)return 'full';
   own(offer.kind);if(swap)c.sell(instead,offer.kind);
   s.money-=offer.price;deliver(offer.kind,offer.tuned);if(offer.paint)s.cars[offer.kind].krasa=offer.paint;house();c.store();return 'ok';
  },
  open(id){const e=find(id),i=ladder.indexOf(bossOf(e));return i>=0?i<s.beaten||i===s.beaten&&c.ready:ALL_OPEN||s.beaten>=e.after},
  /** Is this race won? Against the next boss only what has been won since the fight began counts. */
  won(id){const boss=bossOf(find(id));return boss&&boss===c.next()?rounds(boss).findIndex(e=>e.id===id)<fought(boss):s.wins[id]>0},
  /** The race against this boss that is to be driven now. A beaten one races in any order. */
  round:boss=>ladder.indexOf(boss)<s.beaten?rounds(boss).find(e=>!s.wins[e.id])||boss:rounds(boss)[fought(boss)],
  /** The race that has to be driven instead of this one, because the races of a boss have an order. Null when this one may be. */
  before(id){const boss=bossOf(find(id));if(!boss||ladder.indexOf(boss)<s.beaten)return null;const now=c.round(boss);return now.id===id?null:now},
  /** The boss with whom he is in the middle of a fight, something won and something left, or null. */
  get fight(){return bout.won?bout.boss:null},
  /** That fight as it is taken over a reload, {boss,won}, or null: to the race on the ice the page loads in another season. */
  get pause(){return bout.won?{boss:bout.boss.id,won:bout.won}:null},
  /** Goes on with it on the other side. */
  resume(o){
   const boss=c.next(),list=boss&&rounds(boss),n=o?.won;if(!c.ready||o?.boss!==boss.id||!whole(n,list.length-1))return;
   bout={boss,won:n,money:list.slice(0,n).reduce((sum,e)=>sum+(s.wins[e.id]?e.again:e.prize),0)};
  },
  /** The euros that wait until this boss is beaten. */
  get purse(){return bout.money},
  /** He drives off between two races of a boss: the next time it begins with the first one. Returns that boss, null when there was no fight. */
  walkOff(){const boss=c.fight;bout=NONE;return boss},
  /** Has the next boss heard enough of the player? */
  get ready(){const e=c.next();return !!e&&c.asks(e).left===0},
  /** What this boss wants: `have` won of the `need` he asks for, `left` to go, and `of` how many there are when they are his own. */
  asks(boss){
   const own=racesOf(boss),need=boss.need.races,i=ladder.indexOf(boss),have=own.length?own.filter(e=>s.wins[e.id]).length:i<s.beaten?need:i>s.beaten?0:Math.min(s.races,need);
   return {have,need,of:own.length||null,left:i<s.beaten||s.pass===boss.id?0:Math.max(0,need-have)};
  },
  get done(){return s.beaten===ladder.length},
  next:()=>ladder[s.beaten]||null,
  /** Time, fuel and wear while driving. Returns the cars that have just rusted through again. */
  step(dt,kind,engine,speed=0){
   s.hour+=dt*24/DAY;if(s.hour>=24){s.hour%=24;s.drift=0}
   s.busy=Math.max(0,s.busy-dt);changed=true;
   const t=at(kind);
   if(t&&engine){const now=c.spec(kind);t.fuel=Math.max(0,t.fuel-burn(dt,engine,now,t));if(!t.fuel)t.straujupite=false;live(t.stavoklis,dt,engine,specs[kind],now,speed)}
   knock.left-=dt;
   const through=age(dt);if(through.length||!kept&&since+dt>8)c.store();else if((since+=dt)>8){since=0;later(()=>{if(changed)c.store()})}
   return through;
  },
  /** Waits until this hour, as `step` does without driving. */
  wait(hour){const through=age((hour-s.hour+24)%24/24*DAY);s.hour=hour;c.store();return through},
  /** A collision of this strength, as reported by drive(). */
  hit(kind,strength){const t=at(kind);if(t&&strength>1.4)t.shape=Math.max(0,t.shape-Math.min(6,strength*.35))},
  /** The blows of this step in the space of the car, see condition.js. The list is emptied by the picture later, so each is remembered. */
  hurt(kind,blows,leap){
   const t=at(kind);if(!t)return false;
   let any=false;
   if(leap&&!felt.has(leap)){felt.add(leap);any=land(t.stavoklis,leap)}
   if(!blows?.length)return any;
   for(const b of blows){
    if(felt.has(b))continue;felt.add(b);
    if(knock.left>0&&b.speed<=knock.worst)continue;
    if(strike(t.stavoklis,b)){any=true;knock={left:KNOCK,worst:b.speed}}
   }
   return any;
  },
  /** Euros for one system of condition.js, or for all of them. */
  mendCost:(kind,id)=>s.cars[kind]?(id?[id]:Object.keys(systems)).reduce((sum,x)=>sum+costOf(s.cars[kind].stavoklis,x),0):0,
  /** What Svilpe takes for it: the full price, or half of the money from a driver who has less than that. */
  mendPrice(kind,id){const cost=c.mendCost(kind,id);return cost<=s.money?cost:Math.floor(s.money/2)},
  /** Repairs as much as is paid for: 'ok', 'part', 'have' or 'money'. */
  mend(kind,id){
   const cost=c.mendCost(kind,id),paid=c.mendPrice(kind,id);if(cost<=0)return 'have';if(paid<1)return 'money';
   s.money-=paid;for(const x of id?[id]:Object.keys(systems))mend(s.cars[kind].stavoklis,x,paid/cost);
   c.store();return paid<cost?'part':'ok';
  },
  /** The counters of this car: {total,trip} in kilometres. A car lent by a lot has only a trip, and it begins with nothing. */
  mileage(kind){const [total,trip]=loan?.kind===kind?[0,0]:s.nobraukums[kind]||[0,0];return {total,trip}},
  /** It has gone `km` further and its trip counter shows `trip`. */
  travel(kind,km,trip){if(loan?.kind===kind||!Object.hasOwn(roadSpecs,kind))return;s.nobraukums[kind]=[c.mileage(kind).total+km,trip];changed=true},
  flush(){if(changed)c.store()},
  /** `time` is the seconds of a race, or the points of a drift contest or of the radars. */
  finish(id,won,time){
   const e=find(id),boss=bossOf(e),live=!!boss&&boss===c.next(),first=won&&!s.wins[id],worth=first?e.prize:e.again;let money=won?live?0:worth:time&&!boss?e.lost:0; // standing still on the grid pays nothing, and neither does losing to a boss
   let unlocked=[],car=null,lot=null,left=null,beat=false,double=null;
   // The fights with the bosses do not count for it: Barons alone would pay thousands more.
   if(won&&!boss&&s.dubulta){money*=2;double=--s.dubulta}
   if(boss!==c.fight)c.walkOff();
   const record=won&&(!s.best[id]||(byPoints(e)?time>s.best[id]:time<s.best[id]));
   if(won){
    s.story=TOLD; // whoever wins races has begun without it
    const before=events.filter(x=>c.open(x.id));
    if(!live)s.wins[id]++;if(record)s.best[id]=time;
    if(!boss){if(common(e))s.races++}
    else if(live){
     // Every win leaves the next race, and only the last one beats him.
     const list=rounds(boss),n=fought(boss);if(list[n].id===id)bout={boss,won:n+1,money:bout.money+worth};
     left=list[fought(boss)]||null;
     if(!left){
      money=bout.money;for(const r of list)s.wins[r.id]++;bout=NONE;
      // The next one may have been beaten already, when the order was another.
      do s.beaten++;while(ladder[s.beaten]&&rounds(ladder[s.beaten]).every(r=>s.wins[r.id]));
      beat=true;s.races=0;s.prize=boss.id;s.kartis=null;lot=lotOf(boss)||null;
      if(boss.wins){car=boss.wins;own(car);deliver(car,boss.tuned,boss.paint)}
     }
    }
    unlocked=events.filter(x=>c.open(x.id)&&!before.includes(x));
   }
   house();s.money+=money;c.store();return {money,first,record,unlocked,car,lot,left,beat,double,champion:beat&&rank(boss)===1};
  },
  /** The boss whose cards wait to be drawn, or whose car waits to be handed over; null for none. */
  get prize(){return ladder.find(e=>e.id===s.prize)||null},
  /** What has been drawn already, [{i,id}]: the page may have been closed after the first one. */
  get hand(){return (s.kartis?.got||[]).map(i=>({i,id:s.kartis.order[i]}))},
  /** Takes over the car of a boss who has no cards. */
  accept(){if(c.prize?.wins){s.prize=null;c.store()}},
  /**
   * Turns over card `i` of five and gives what is on it. A part is for the car `kind`. {card,left,rest}: `left` cards may still be
   * drawn, and after the last one `rest` tells what was on the others, by their place. Null when there is nothing to draw.
   * The first one is stored with the order of all, so that closing the page deals no new ones.
   */
  draw(i,kind){
   const e=c.prize;if(!e||e.wins||!whole(i,CARDS.length-1))return null;
   if(!s.kartis){const order=[...CARDS];for(let n=order.length;n>1;){const k=Math.floor(random()*n--);[order[n],order[k]]=[order[k],order[n]]}s.kartis={order,got:[]}}
   const {order,got}=s.kartis;if(got.includes(i))return null;
   const card=prizeOn(e,order[i],kind);got.push(i);
   if(card.car){own(card.car);s.cars[card.car]=build(card.car,{numurs:s.cars[card.car].numurs});deliver(card.car,null,e.paint);house()}
   else if(card.coupon)s.kuponi[card.coupon]=Math.min(99,(s.kuponi[card.coupon]||0)+1);
   else if(card.part){const t=s.cars[card.kind];t[card.part]=true;if(tyres[card.part])t.riepas=card.part}
   else if(card.double)s.dubulta=Math.min(99,s.dubulta+card.double);
   else s.money+=card.money;
   const left=DRAWN-got.length,rest=left?null:order.map((id,k)=>got.includes(k)?null:prizeOn(e,id,kind));
   if(!left)s.prize=s.kartis=null;
   c.store();return {card,left,rest};
  },
  /** He has driven through a cap: how many he has now, `first` and `all` of them, and the euros. Null for one he had. */
  collect(i){
   if(!caps[i]||s.korki.includes(i))return null;
   s.korki.push(i);s.money+=REWARD;c.store();
   const n=s.korki.length;return {n,of:caps.length,money:REWARD,first:n===1,all:n===caps.length};
  },
  /** 'ok', 'have', 'money', or 'none' for a part that does not go on this car. */
  buy(kind,part){
   const t=c.car(kind),needs=wants(kind,part);
   if(!fits(kind,part)||needs&&!t?.[needs])return 'none';if(!t||covered(t,part))return 'have';const price=c.cost(kind,parts[part]);if(s.money<price)return 'money';
   s.money-=price;spend(part);t[part]=true;c.store();return 'ok';
  },
  /** Swaps the straight pipe and the quiet one, free of charge. Whether the loud one is on. */
  swapPipe(kind){
   const t=c.car(kind);if(!t?.izputejs)return false;
   t.klusais=!t.klusais;c.store();return !t.klusais;
  },
  /** A set of tyres for this car, fitted at once: 'ok', 'have', 'money', or 'none' for a car without a tune. */
  buyTyres(kind,set){
   const t=s.cars[kind],{dry}=tyres[set];if(!t)return 'none';if(t[set])return 'have';const price=c.cost(kind,tyres[set]);if(s.money<price)return 'money';
   s.money-=price;spend(set);t[set]=true;if(dry)t.riepas=set;c.store();return 'ok';
  },
  /** Fits a summer set from the shelf, null for the factory one, free of charge. Has anything changed? */
  wearTyres(kind,set=null){
   const t=s.cars[kind];if(!t||t.riepas===set||set&&!(tyres[set]?.dry&&t[set]))return false;
   t.riepas=set;c.store();return true;
  },
  /**
   * Gatis decides. Sometimes he has no time and takes no money; that never happens twice
   * in a row. The result depends on luck, his mood and the car, and replaces the last one. The state of
   * the engine sets the most he can get, and a sick one he sends away before any of that.
   */
  remap(kind){
   const t=s.cars[kind];
   if(!t)return {result:'none'};
   if(!remapRange(t.stavoklis))return {result:'sick',say:pick(gatis.sick,random)};
   // With a coupon he always has time.
   const free=!!s.kuponi.gatis;if(s.busy>0&&!free)return {result:'busy',say:pick(gatis.still,random)};
   const price=c.cost(kind,remap);if(s.money<price)return {result:'money'};
   if(!free&&!s.refused&&random()<.25){
    s.refused=true;s.busy=45+random()*45;s.mood=random();c.store();
    return {result:'busy',say:pick(gatis.busy,random)};
   }
   const range=remapRange(t.stavoklis);
   const luck=clamp(random()*.7+s.mood*.36+t.shape/100*.1-.1,0,1);
   const n=range.low+Math.min(range.high-range.low,Math.floor(luck*(range.high-range.low+1))),before=program(t);
   s.money-=price;spend('gatis');t.ecu=n;t.stage2=0;s.refused=false;s.mood=random();c.store();
   return {result:'ok',n,before,say:gatis.remap(n)};
  },
  /**
   * Stage 2, for a car with both big parts. Every figure from 30 to 45 per cent is as likely as
   * any other, whatever the mood or the last result. It replaces the program that was there.
   */
  stage2Price(kind){return c.cost(kind,stage2)+missing(kind,s.cars[kind]).reduce((sum,id)=>sum+c.cost(kind,parts[id]),0)},
  stage2(kind,withParts=false){
   const t=s.cars[kind],need=missing(kind,t);
   if(!t||need.length&&!(kind==='civic'&&withParts))return {result:'none'};
   const price=c.stage2Price(kind);
   const range=stage2Range(t.stavoklis);if(!range)return {result:'sick',say:pick(gatis.sick,random)};
   if(s.busy>0)return {result:'busy',say:pick(gatis.still,random)};
   if(s.money<price)return {result:'money'};
   const n=Math.min(range.high,range.low+Math.floor(random()*(range.high-range.low+1))),before=program(t);
   s.money-=price;for(const id of need)t[id]=true;
   t.stage2=n;t.ecu=0;c.store();
   return {result:'ok',n,before,say:pick(gatis.stage2(n),random)};
  },
  /** Does Gatis still have to ask what this program should do at the red line? Once for each car. */
  undecided:kind=>!!characterOf(specs[kind],s.cars[kind])&&!s.cars[kind].raksturs,
  /** The answer, or a change of mind later: it costs nothing and outlives every new program. */
  decide(kind,what){
   const t=s.cars[kind];if(!t||!program(t)||t.raksturs===what||!characters(specs[kind]).includes(what))return false;
   t.raksturs=what;c.store();return true;
  },
  /** Euros for a litre of what this car drinks. */
  price:kind=>specs[kind]?.engine.fuel==='petrol'?PETROL:DIESEL,
  /** Full tank only. The driver accepts neither credit nor a partial payment. */
  tankerOffer(kind){
   const t=s.cars[kind];
   if(!t||loan||!c.has(kind))return {result:'none'};
   const litres=tanks[kind]-t.fuel;
   if(litres<.05)return {result:'have'};
   const cost=Math.max(1,Math.round(litres*c.price(kind)*.8));
   return {result:s.money>=cost?'ok':'money',litres,cost};
  },
  fillFromTanker(kind){
   const offer=c.tankerOffer(kind);
   if(offer.result==='ok'){
    const t=s.cars[kind];
    s.money-=offer.cost;t.fuel=tanks[kind];t.straujupite=true;c.store();
   }
   return offer;
  },
  /** Fills up, or as far as the money goes. An empty purse and tank get a little on tick. */
  fuelOffer(kind,litres=Infinity){
   const t=s.cars[kind];if(!t)return {result:'none'};
   const each=c.price(kind),room=tanks[kind]-t.fuel;if(room<.05)return {result:'have'};
   if(s.money<each){
    if(t.fuel>=CREDIT)return {result:'money'};
    const got=Math.min(room,CREDIT);return {result:'credit',litres:got,cost:0};
   }
   const got=Math.min(room,litres,s.money/each),cost=Math.min(s.money,Math.round(got*each));
   return {result:'ok',litres:got,cost};
  },
  refuel(kind,litres){
   const offer=c.fuelOffer(kind,litres);
   if(offer.litres){s.cars[kind].straujupite=false;s.cars[kind].fuel+=offer.litres;s.money-=offer.cost;c.store()}
   return offer;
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
  /** The stake of a drag against another player: `n` euros out of the purse or into it, never more than there is. Returns what has changed. */
  bet(n){const d=Math.max(-s.money,n);s.money+=d;c.store();return d},
  /** An errand done with this grade, 1 to 3. A better one than ever before adds what is missing to its full pay. */
  favour(id,grade){
   const best=s.favours[id]||0,pay=Math.max(FAVOUR.again[grade],FAVOUR.first[grade]-FAVOUR.first[best]);
   s.favours[id]=Math.max(best,grade);s.money+=pay;c.store();return pay;
  },
  /** Caught by the police: a tenth of the purse, 40 to 300 euros, half as much again for every level, never more than there is. */
  fine(level=1){
   const cost=Math.min(s.money,Math.round(clamp(s.money*.1,40,300)*(.5+.5*clamp(level,1,5))));s.money-=cost;c.store();return cost;
  },
  /** The cheat word, see cheat.js: money for nothing, as often as he likes, up to what a saved game can hold. */
  cheat(){const got=Math.max(0,Math.min(CHEAT,1e7-s.money));s.money+=got;c.store();return got},
  /** Pulled out of a pond: this much, but never more than there is. */
  tow(price){const cost=Math.min(s.money,price);s.money-=cost;c.store();return cost},
  repairCost:kind=>s.cars[kind]?Math.round((100-s.cars[kind].shape)*REPAIR):0,
  repair(kind){
   const cost=c.repairCost(kind);if(!cost)return 'have';if(s.money<cost)return 'money';
   s.money-=cost;s.cars[kind].shape=100;c.store();return 'ok';
  }
 };
 /** What the card `id` of this boss brings now: {id} and `car`, `money`, `part` on the car `kind`, `coupon` or `double`. `have`: the car he has already. */
 function prizeOn(e,id,kind){
  const cash=share=>Math.round(rounds(e).reduce((sum,x)=>sum+x.prize,0)*share/50)*50;
  if(id==='auto')return !e.keys?{id,money:cash(CASH.thick)}:c.owns(e.keys)?{id,money:Math.round(valueOf(e.keys)*CASH.car/50)*50,have:e.keys}:{id,car:e.keys};
  if(id==='nauda')return {id,money:cash(CASH.plain)};
  if(id==='gatis')return {id,coupon:'gatis'};
  if(id==='dubulta')return {id,double:DOUBLE};
  const mine=c.owns(kind)?kind:c.cars[0],t=s.cars[mine],part=pick(PRIZES.filter(p=>tyres[p]||fits(mine,p)),random);
  return (tyres[part]?t[part]:covered(t,part))?{id,part,kind:mine,coupon:part}:{id,part,kind:mine};
 }
 return c;
}
