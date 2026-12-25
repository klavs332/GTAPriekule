import {golf} from './spec-golf.js';
import {s4} from './spec-s4.js';

// Audi 80 B4 saloon 2.3 E quattro: the five-cylinder petrol engine without a turbo, 133 PS, five-speed
// manual and a Torsen centre differential. Read by src/dynamics.js and src/engine-sound.js like the
// other specs, SI units. Power, torque, size and weight follow the published data; ratios, grip,
// springs and brakes are estimates.
export const audi80={
 id:'audi80',
 engine:{
  cylinders:5,layout:'I5',fuel:'petrol',displacement:2.309,idle:800,
  limiter:{cut:6500,off:.038,on:.032,hold:.08},
  // 186 Nm at 4000, 133 PS (98 kW) at 5500 rpm.
  torque:[[600,95],[1000,132],[1300,142.8],[1500,150],[2000,163],[3000,178],[4000,186],[4700,181],[5500,170.2],[6000,152],[6400,128],[6700,55]],
  boost:[[0,0]],spool:[[1000,.2],[2000,.2]],breathe:1,coast:1.45,
  friction:[19,12],inertia:.17,governor:100,clutch:330,pullAway:230,launch:[2600,3800]
 },
 gearbox:{ratios:[3.545,1.875,1.300,.943,.789],reverse:3.5,final:4.111,efficiency:.915,
  time:.21,bite:.06,early:2400,lug:1300,kick:4600,open:.25},
 drive:'front',
 coupling:s4.coupling,
 // With the driver.
 mass:{kg:1415,length:2.597,a:1.115,b:1.482,height:.51,track:1.447,yaw:2280},
 wheel:{radius:.305,inertia:1.05},
 tyre:{grip:1.03,balance:[.96,1.03],front:.146,rear:.128,along:.057,slide:.85,loss:.115,relax:.36},
 steering:{quick:8.8,past:1.3,castor:.72,castorHeld:.42,torqueSteer:.003,steady:.46},
 driver:{ease:.8,spin:.2,slide:3.2},
 brakes:{force:17800,front:.67,hand:5600},
 suspension:{roll:.0070,pitch:.0044,hz:1.65,damp:.40,delay:.080,frontRoll:.55},
 // Cd 0.30 on 1.99 square metres and the drag of the quattro underneath.
 aero:{area:.625,roll:.0120,soil:.053},
 // Five cylinders fire every 144 degrees: no beat of a V, but a warble of two and a half
 // pulses a turn. A hoarse growl low down that opens into a hollow howl.
 sound:{
  ...s4.sound,
  level:.58,exhaust:.70,even:.24,idleFuel:.17,dark:3000,drive:[1.05,2.2],rasp:.30,air:460,intake:.16,release:.26,
  pulse:{fall:[54,86],rise:[18,11],pump:.32},
  uneven:{force:[1,.82,.96,.78,.90],time:[0,.012,-.006,.014,-.008],cycle:.06},
  pipe:{length:4.2,speed:560,closed:.45,open:.60,dull:820,turbo:820,lowcut:54,steepen:.42},
  formants:[[82,1.3,1.1],[145,1.5,1.6],[260,1.5,1.55],[500,1.8,1.3],[980,2.1,.70]],
  // Nothing to whistle and nothing to blow off.
  turbo:{...s4.sound.turbo,level:0,air:0},valve:{...s4.sound.valve,level:0},
  // Nothing between the filter and the valves: of all of them this one howls the most.
  konuss:{cone:{level:.42,light:.07,top:6000,rise:1.05,gulp:[62,20],modes:[[185,1.7,1],[370,2.4,1.3],[750,2.8,.9],[1500,3,.35]],hiss:[2200,.5]}},
  straight:{
   ...s4.sound.straight,
   level:.50,exhaust:1,even:.14,idleFuel:.2,dark:5400,drive:[1.05,2.3],rasp:.40,release:.45,
   pulse:{fall:[46,74],rise:[11,6],pump:.34},
   uneven:{force:[1,.75,.95,.70,.88],cycle:.08},
   pipe:{closed:.5,open:.74,dull:1900,turbo:1900,lowcut:44,steepen:.95},
   formants:[[78,1.2,2.0],[140,1.4,2.5],[255,1.5,1.9],[480,1.7,1.8],[960,1.9,1.4],[1800,2.2,.65]],
   turbo:{level:0},valve:{level:0}
  }
 }
};

/**
 * The rallycross car of the boss of the Līgo track, never for sale: the same five with a large turbo and
 * short ratios, a stripped shell, long springs and gravel tyres. An estimate through and through.
 */
export const audi80r={
 ...audi80,id:'audi80r',
 engine:{...audi80.engine,displacement:2.226,idle:1050,limiter:{cut:7800,off:.038,on:.032,hold:.15},
  // 560 Nm from 3600 to 5000, some 430 PS at 6200 rpm.
  torque:[[600,130],[1000,185],[1800,270],[2500,400],[3100,520],[3600,560],[5000,560],[5600,530],[6200,487],[7000,415],[7600,345],[7900,150]],
  boost:[[1000,.1],[2000,.6],[3100,1.5],[3600,1.7],[6200,1.6],[7800,1.3]],
  spool:[[1000,.6],[2000,.35],[3000,.18],[5000,.10]],breathe:.42,friction:[24,14],inertia:.14,clutch:820,pullAway:560,launch:[3600,5200]},
 gearbox:{...audi80.gearbox,ratios:[3.0,2.05,1.52,1.19,.96],final:4.55,time:.07,early:4200,lug:2200,kick:5600},
 mass:{kg:1215,length:2.597,a:1.17,b:1.427,height:.47,track:1.53,yaw:1880},
 wheel:{radius:.318,inertia:1.15},
 tyre:{...audi80.tyre,grip:1.22,balance:[.97,1.02],on:{dry:[1,1.2,1.17],snow:[1.32,1.32,1.32,1.45]}},
 brakes:{force:20500,front:.62,hand:7600},
 suspension:{roll:.0052,pitch:.0040,hz:1.9,damp:.46,delay:.066,frontRoll:.52},
 aero:{area:.72,roll:.0125,soil:.050},
 sound:{...audi80.sound,...audi80.sound.straight,
  turbo:{...s4.sound.turbo,full:1.6,level:.30,air:.42},valve:{...s4.sound.valve,level:.85},
  uneven:{...audi80.sound.uneven,...audi80.sound.straight.uneven},pipe:{...audi80.sound.pipe,...audi80.sound.straight.pipe}}
};
