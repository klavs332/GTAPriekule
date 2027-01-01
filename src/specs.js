import {bmw} from './spec-bmw.js';
import {golf as tdi} from './spec-golf.js';
import {r32 as golf} from './spec-r32.js';
import {e90 as saloon} from './spec-e90.js';
import {e91d as estate} from './spec-e91d.js';
import {getz} from './spec-getz.js';
import {audi80} from './spec-audi80.js';
import {passat} from './spec-passat.js';
import {b6} from './spec-b6.js';
import {s4} from './spec-s4.js';
import {tt} from './spec-tt.js';
import {a4} from './spec-a4.js';
import {m4} from './spec-m4.js';
import {m5e60} from './spec-m5e60.js';
import {e36ti} from './spec-e36ti.js';
import {e36} from './spec-e36.js';
import {g63} from './spec-g63.js';
import {superb} from './spec-superb.js';

// The same kind of engine in another car: its own pipe length, block and body, and with
// the straight pipe the same differences again. [stock, straight] go over the donor's sound.
const voice=(sound,own,loud)=>{
 const over=(a,b)=>{const r={...a};for(const k in b)r[k]=b[k]&&typeof b[k]==='object'&&!Array.isArray(b[k])?{...a[k],...b[k]}:b[k];return r};
 return {...over(sound,own),straight:over(sound.straight,loud)};
};

// Brake, tyre, suspension and intermediate torque values are game estimates.
// Wheel radii, tracks and wheelbases match the supplied geometry in vehicles.mjs.
// Volvo XC60 D4 Drive-E, 133 kW, front-wheel drive, eight-speed automatic.
const xc60={
 ...tdi,id:'xc60',
 engine:{...tdi.engine,displacement:1.969,idle:800,fuel:'diesel',
  torque:[[700,118],[1000,196],[1300,295],[1500,358],[1750,400],[2500,400],[3000,382],[3500,350],[4000,318],[4300,288],[4700,220],[5100,105]],
  boost:[[800,.08],[1300,.54],[1750,1.35],[3200,1.4],[4400,1.12],[5000,.8]],
  spool:[[800,.9],[1400,.45],[1900,.24],[3500,.13]],breathe:.54,
  friction:[19,14],inertia:.18,clutch:510,pullAway:260,launch:[1400,2100]},
 gearbox:{ratios:[5.25,3.03,1.95,1.46,1.22,1,.81,.67],reverse:4.01,final:3.075,efficiency:.91,
  time:.14,bite:.06,early:1800,lug:1150,kick:3300,open:.28},
 mass:{kg:1810,length:2.774,a:1.165,b:1.609,height:.65,track:1.616,yaw:3460},
 wheel:{radius:.37,inertia:1.66},
 tyre:{...tdi.tyre,grip:1.01,front:.158,rear:.139,relax:.39},
 steering:{...tdi.steering,quick:8.1,torqueSteer:.01,steady:.43},
 brakes:{force:22100,front:.69,hand:7200},
 suspension:{roll:.010,pitch:.0058,hz:1.57,damp:.42,delay:.095,frontRoll:.55},
 aero:{area:.91,roll:.012,soil:.049},
 // Drive-E: common rail with soft pilot injection, well wrapped, a longer pipe.
 sound:voice(tdi.sound,{rest:1,exhaust:.5,dark:3400,pipe:{length:4.4},clatter:{level:1.9,pilot:.6}},{pipe:{length:4.4,dull:2100},clatter:{level:2.35,pilot:.6}})
};

// C219 CLS 500, M113 4966 cm³, 225 kW, 7G-Tronic. No turbo or diesel clatter.
const cls500={
 ...bmw,id:'cls500',
 engine:{cylinders:8,layout:'V8',fuel:'petrol',displacement:4.966,idle:680,
  limiter:{cut:6150,off:.038,on:.032,hold:.08},
  torque:[[600,206],[1000,308],[1500,378],[2000,425],[2700,460],[4250,460],[4800,437],[5200,411],[5600,384],[5900,347],[6150,304],[6500,213]],
  boost:[[0,0]],breathe:1,
  friction:[27,14],inertia:.25,governor:110,clutch:615,pullAway:355,launch:[1550,2450]},
 gearbox:{ratios:[4.377,2.859,1.921,1.368,1,.82,.728],reverse:3.416,final:2.65,efficiency:.92,
  time:.16,bite:.06,early:2100,lug:1200,kick:4850,open:.21},
 mass:{kg:1810,length:2.854,a:1.37,b:1.484,height:.51,track:1.598,yaw:3540},
 wheel:{radius:.335,inertia:1.42},
 tyre:{...bmw.tyre,grip:1.07,front:.13,rear:.12},
 steering:{...bmw.steering,quick:8.6,steady:.68},
 brakes:{force:23800,front:.64,hand:7700},
 suspension:{roll:.006,pitch:.0038,hz:1.68,damp:.46,delay:.078,frontRoll:.57},
 aero:{area:.66,roll:.012,soil:.055},
 // Cross-plane V8, firing 1-5-4-2-6-3-7-8: the banks answer R L R R L R L L, never in turn.
 // That uneven beat, below the firing frequency, is the rumble. Next to no air noise.
 sound:{
  level:.60,exhaust:.74,even:.12,idleFuel:.17,dark:1500,body:1.1,drive:[1.0,1.9],rasp:.10,air:300,intake:.03,release:0,wind:.5,
  pulse:{fall:[70,112],rise:[24,15],pump:.32},
  uneven:{force:[1,.66,.97,.93,.62,1,.69,.60],time:[0,.05,0,.01,.06,0,.05,.04],cycle:.06},
  pipe:{length:4.6,speed:560,closed:.42,open:.55,dull:480,turbo:1000,lowcut:42,steepen:.3},
  formants:[[58,1.2,1.3],[98,1.4,1.7],[165,1.5,1.3],[310,1.7,.7],[620,2,.25]],
  clatter:{...bmw.sound.clatter,level:0,mech:0},
  turbo:{full:.55,hz:[800,2700],level:0,air:.5,tone:.15,width:.07},
  samples:null,
  straight:{
   level:.46,exhaust:1,even:.05,idleFuel:.19,dark:3600,drive:[1.05,2.2],rasp:.13,
   pulse:{fall:[60,96],rise:[14,8],pump:.33},
   uneven:{force:[1,.58,.96,.92,.54,1,.62,.52],cycle:.08},
   pipe:{closed:.5,open:.72,dull:1100,turbo:2200,lowcut:36,steepen:.8},
   formants:[[56,1.2,1.8],[98,1.4,2.1],[165,1.5,1.7],[310,1.7,1.2],[620,1.9,.9],[1150,2.2,.4]]
  },
  // The open air filter: how loud the engine breathes in, the notes of the pipe to it [Hz, Q, level], the
  // hiss of the air [Hz, level], and how many times louder what else sits on the inlet side gets.
  konuss:{cone:{level:.42,light:.07,top:5800,rise:1.0,gulp:[62,20],modes:[[135,1.6,1],[270,2.2,1.1],[540,2.6,.7],[1080,3,.3]],hiss:[1900,.25]},louder:{whine:1.5}},
  // The belt-driven screw compressor. Its rotor makes about 23000 rpm at 6500 of the engine
  // (3.54:1) and has `lobes` lobes, so `ratio`, its tone per turn of the crank, is 3 x 3.54.
  // `tones` are [times that tone, level]: the lobes, two overtones, and one rotor turn below
  // and above, from a rotor that is never perfectly true. They make it a growl, not a flute.
  // `light` is what is left of it off the throttle,
  // `open` how much louder it is next to the straight pipe, `top` where it is loudest.
  kompresors:{whine:{ratio:10.6,lobes:3,tones:[[1,1],[2,.28],[3,.08],[2/3,.12],[4/3,.1]],level:.085,open:2,light:.04,top:5600,rise:.9}}
 },
 // The factory kit: boost in bar, seconds to reach it, share of torque without it,
 // seconds it holds pressure through a gearchange, and its weight over the front axle.
 kompresors:{boost:[[600,.08],[1200,.28],[2000,.48],[3000,.55],[6500,.55]],spool:[[600,.12],[2000,.07],[6500,.05]],breathe:.72,coast:.12,kg:42,front:.012,yaw:70}
};

// E39 540i with the M62TU V8, 4398 cm³, 286 PS at 5400 rpm and 440 Nm at 3600, six-speed manual,
// final drive 2.81. Weight and drag are close to the factory's; grip, springs and brakes are estimates.
const e39={
 ...bmw,id:'e39',
 engine:{cylinders:8,layout:'V8',fuel:'petrol',displacement:4.398,idle:650,
  limiter:{cut:6100,off:.038,on:.032,hold:.08},
  torque:[[600,205],[1000,305],[1500,362],[2000,394],[2500,414],[3000,431],[3600,440],[4200,428],[4800,404],[5400,372],[5800,338],[6100,300],[6500,190]],
  boost:[[0,0]],breathe:1,
  friction:[25,14],inertia:.24,governor:110,clutch:600,pullAway:345,launch:[1600,2600]},
 gearbox:{ratios:[4.23,2.51,1.67,1.23,1,.83],reverse:3.75,final:2.81,efficiency:.92,
  time:.19,bite:.07,early:2100,lug:1150,kick:4500,open:.18},
 mass:{kg:1660,length:2.83,a:1.36,b:1.47,height:.52,track:1.514,yaw:3180},
 wheel:{radius:.323,inertia:1.4},
 tyre:{...bmw.tyre,grip:1.06,front:.133,rear:.122},
 steering:{...bmw.steering,quick:8.7,steady:.65},
 brakes:{force:22600,front:.64,hand:7000},
 suspension:{roll:.0064,pitch:.0040,hz:1.68,damp:.44,delay:.078,frontRoll:.57},
 aero:{area:.67,roll:.0118,soil:.055},
 // Firing 1-5-4-8-6-3-7-2 the banks answer L R L R R L R L, but the pipes join early, so the beat
 // under the firing frequency is weaker than in the Mercedes. Short, steep pulses in a short, open
 // pipe and little bass: a sharp, metallic V8, not a rumbling one.
 sound:voice(cls500.sound,
  {level:.34,exhaust:.68,dark:6000,rasp:.18,drive:[1.15,2.6],pulse:{fall:[44,68],rise:[10,6]},
   uneven:{force:[1,.84,.97,.82,.80,1,.85,.96],time:[0,.02,0,.02,.025,0,.02,.005]},
   pipe:{length:3.3,dull:2100,turbo:3000,lowcut:95,steepen:.9},
   konuss:{cone:{level:.38,light:.07,top:5700,rise:1.0,gulp:[62,20],modes:[[170,1.6,.8],[340,2.2,1.2],[680,2.6,.9],[1350,3,.4]],hiss:[2200,.35]}},
   formants:[[90,1.2,.4],[180,1.4,.7],[370,1.6,1.1],[780,1.8,1.6],[1600,2,1.4],[2900,2.4,.8]]},
  {level:.36,dark:9000,rasp:.22,drive:[1.2,2.8],pulse:{fall:[40,62],rise:[7,4]},
   uneven:{force:[1,.80,.96,.78,.76,1,.81,.95]},
   pipe:{length:3.3,dull:3400,turbo:5000,lowcut:76,steepen:1.5},
   formants:[[88,1.2,.7],[180,1.4,1],[370,1.6,1.4],[780,1.8,2],[1600,2,1.9],[2900,2.4,1.2]]}),
 // A belt-driven kit from the tuners: BMW never sold one. The same boost as the Mercedes has.
 kompresors:{...cls500.kompresors,kg:40}
};

// T5 2.0 TDI, 103 kW. The load puts more weight on the rear axle, high up.
const t5={
 ...tdi,id:'t5',
 engine:{...tdi.engine,displacement:1.968,idle:830,fuel:'diesel',
  limiter:{...tdi.engine.limiter,cut:4450},
  torque:[[700,116],[1000,166],[1300,238],[1500,300],[1750,340],[2500,340],[3000,320],[3500,281],[3900,247],[4200,214],[4450,174],[4800,87]],
  friction:[20,15],inertia:.2,clutch:475,pullAway:241,launch:[1450,2150]},
 gearbox:{...tdi.gearbox,ratios:[3.92,2.05,1.37,.98,.76,.63],reverse:3.68,final:4.24,time:.26,open:.46},
 mass:{kg:2850,length:3.7,a:1.89,b:1.81,height:.86,track:1.632,yaw:7600},
 wheel:{radius:.337,inertia:1.55},
 tyre:{...tdi.tyre,grip:.94,front:.17,rear:.144,relax:.49},
 steering:{...tdi.steering,quick:6.9,torqueSteer:.013,steady:.53},
 brakes:{force:32100,front:.63,hand:10400},
 suspension:{roll:.0125,pitch:.0064,hz:1.43,damp:.38,delay:.12,frontRoll:.55},
 aero:{area:1.54,roll:.014,soil:.061},
 // A van: a long pipe under the bed and more of the engine in the cab.
 sound:voice(tdi.sound,{rest:1,exhaust:.58,dark:3300,pipe:{length:5.2,dull:750},formants:[[150,1.5,.6],[340,1.9,1.1],[820,2.2,1.1],[1500,2.6,.8],[2400,3,.45]]},{pipe:{length:5.2,dull:2000},uneven:{force:[1,.84,.9,.76]}})
};

// The two tourings on the E46's running gear. E91 320d: a heavier body and a longer wheelbase.
const e91={
 ...bmw,id:'e91',engine:{...bmw.engine,cylinders:4,displacement:1.995,torque:bmw.engine.torque.map(([n,v])=>[n,v*.90])},
 mass:{kg:1600,length:2.76,a:1.39,b:1.37,height:.54,track:1.5,yaw:2950},aero:{...bmw.aero,area:.64},
 // The two-litre common-rail four (N47): two firings a turn, not the E46's three. The voice is built on the BMW six,
 // not on the Golf: balance shafts and even cylinders make a smooth, dark drone, several small injections leave a fine
 // tick high up in place of the pump injectors' knock, and the turbo is heard over it.
 sound:voice(bmw.sound,{level:.46,exhaust:.60,idleFuel:.23,dark:1900,rasp:.35,intake:.10,release:.24,pulse:{fall:[60,92],rise:[20,12]},uneven:{force:[1,.96,.98,.94],time:[0,.003,-.002,.003],cycle:.045},
  pipe:{length:4.7,dull:560,turbo:1150,lowcut:85,steepen:.4},formants:[[88,1.4,.9],[175,1.5,1.4],[370,1.7,1.7],[720,2,.9],[1500,2.6,.25]],
  clatter:{level:2.3,tail:.18,light:.6,mask:.75,mech:.45,pilot:.85,gap:13,ring:1.3,edge:.09,idle:.5,modes:[[640,6,.4],[1250,9,.55],[2100,12,.65],[2900,13,.4],[3900,13,.17]]},
  turbo:{full:1.2,hz:[1000,3000],level:.095,air:.35,tone:.2}},
  {level:.36,dark:3600,rasp:.55,pulse:{fall:[50,78],rise:[11,6]},uneven:{force:[1,.92,.97,.89],cycle:.06},pipe:{length:4.7,dull:1400,turbo:2300,lowcut:55,steepen:.8},
  formants:[[72,1.3,1.4],[140,1.5,1.5],[270,1.6,1.6],[540,1.9,2],[980,2,1.1],[1800,2.4,.5]],clatter:{level:2.7},turbo:{level:.13}})
};
// The 330d of the same estate, see spec-e91d.js. It hums like the other sixes, darker than the E46 behind a longer
// pipe with a particle filter, with finer injection and one big turbo that can be heard to wake.
const e91d={...estate,sound:voice(bmw.sound,{level:.47,exhaust:.64,dark:2600,rasp:.55,pipe:{length:4.7,dull:620},clatter:{level:1.7,pilot:.75,edge:.13},turbo:{full:1.5,hz:[760,2900],level:.115,air:.42,tone:.2}},
 {pipe:{length:4.7},clatter:{level:2.2},turbo:{full:1.5,hz:[760,2900],level:.16}})};
// Tomass has the E46 as an estate: a heavier tail, the same engine.
const e46t={...bmw,id:'e46t',mass:{...bmw.mass,kg:1600,a:1.40,b:1.325,yaw:2880}};

// Bora 1.9 TDI: the Golf's running gear under a saloon, about 130 PS from the factory. Lowered
// some 5 cm on shorter, stiffer springs, so it leans and dives less; the boot puts more weight behind.
const bora={
 ...tdi,id:'bora',engine:{...tdi.engine,torque:tdi.engine.torque.map(([n,v])=>[n,v*.87])},
 mass:{...tdi.mass,kg:1330,length:2.558,a:1.06,b:1.498,height:.50,track:1.504,yaw:2050},
 wheel:{radius:.305,inertia:.95},
 suspension:{roll:.0066,pitch:.0040,hz:1.95,damp:.42,delay:.07,frontRoll:.52},
 aero:{...tdi.aero,area:.63}
};

// Golf 3 1.9 TDI from the factory, 66 kW and 202 Nm: a small turbo that wakes late, a light body
// with the driver aboard, soft tired springs and narrow 185/60 R14 tyres.
const golf3={
 ...tdi,id:'golf3',
 engine:{...tdi.engine,idle:880,limiter:{...tdi.engine.limiter,cut:4700},
  torque:[[700,68],[1000,96],[1300,134],[1600,176],[1900,202],[2400,202],[2900,193],[3400,179],[4000,158],[4200,148],[4500,126],[4700,108],[5000,52],[5300,20]],
  boost:[[800,.04],[1300,.24],[1700,.62],[2000,.85],[3500,.86],[4300,.7],[5000,.5]],
  spool:[[900,1.4],[1500,.7],[2000,.34],[3000,.18],[4500,.15]],breathe:.58,
  friction:[17,13],clutch:300,pullAway:128,launch:[1500,2200]},
 gearbox:{...tdi.gearbox,ratios:[3.78,2.12,1.36,.97,.76],reverse:3.6,final:3.24,time:.24,open:.45},
 mass:{kg:1190,length:2.475,a:.955,b:1.52,height:.54,track:1.464,yaw:1640},
 wheel:{radius:.289,inertia:.78},
 tyre:{...tdi.tyre,grip:.93,front:.165,rear:.142,relax:.38},
 steering:{...tdi.steering,quick:8.4,torqueSteer:.010,steady:.30},
 brakes:{force:12700,front:.72,hand:4500},
 suspension:{roll:.0122,pitch:.0064,hz:1.42,damp:.30,delay:.105,frontRoll:.53},
 aero:{area:.72,roll:.0125,soil:.055},
 // The older pump-injected engine, one spring in the nozzle: a harder knock, more of the valve gear and less turbo.
 // Less wrapping round it, and a small, thin-walled silencer. At idle it is held back more than the Golf 4 (`rest`).
 sound:voice(tdi.sound,{level:.49,rest:.28,exhaust:.66,even:.30,body:.86,pipe:{length:3.5,dull:820},uneven:{force:[1,.82,.93,.76],cycle:.12},
  clatter:{level:3.4,pilot:.18,mech:1.2,light:.92,idle:1.35,edge:.10},turbo:{full:.86,hz:[800,2900],level:.05}},
  {pipe:{length:3.5},clatter:{level:4,pilot:.18,mech:1.35},turbo:{level:.1}})
};

// The turquoise Golf 3 left the factory with the same 1.9 TDI, gearbox and running gear.
const golf3t={...golf3,id:'golf3t'};

// The 335d hums like the other sixes, with a shorter pipe, and its two turbos howl like a jet taking off.
// `spin`: ms the rotors take to follow, up and down. `tones`: [times the pitch, level], two close ones that beat
// slowly, the big turbo below them and an overtone. `most`: the level a tuned car stops at. `roar` and `low` [Hz]: the rush of air, asleep and awake.
const jet={most:.75,spin:[330,900],rise:1.5,light:.42,tones:[[1,1],[1.0016,.7],[.62,.75],[2,.22]],roar:1.5,low:[160,780]};
const e90={...saloon,sound:voice(bmw.sound,{level:.46,exhaust:.68,dark:2700,pipe:{length:4.4},clatter:{level:1.6},turbo:{full:1.8,hz:[420,3300],level:.42,air:.45,tone:.2,width:.12,jet}},{pipe:{length:4.4},turbo:{full:1.8,hz:[420,3300],level:.6,air:.45,tone:.2,width:.12,jet}})};

import {civic} from './spec-civic.js';
import {gc8,gsx,c5} from './spec-sports.js';
import {zigulis} from './spec-zigulis.js';
import {twingo} from './spec-twingo.js';
export const specs={gc8,gsx,c5,civic,golf,bmw,xc60,cls500,t5,e91,e91d,e46t,bora,s4,audi80,passat,b6,a4,tt,superb,e36,e36ti,e39,e90,m4,m5e60,g63,golf3,golf3t,zigulis,twingo,getz};

// Free-roam loans stay outside the car collection and race balance.
import {vespa} from './spec-vespa.js';
import {vespa70} from './spec-vespa70.js';
import {fabia} from './spec-fabia.js';
export const loanVehicles={vespa:'Vespa',vespa70:'Vespa 70cc',fabia:'Škoda Fabia'};
export const roadSpecs={...specs,vespa,vespa70,fabia};

/** The rev counter's end and where its red begins, in the cabin and on the screen. */
export function tachometer(kind){
 const {fuel,limiter}=roadSpecs[kind].engine;
 return {top:kind==='vespa70'?16000:kind==='civic'?10000:kind==='m5e60'?9000:fuel==='petrol'?8000:6000,red:limiter.cut};
}
