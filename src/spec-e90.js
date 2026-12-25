import {bmw} from './spec-bmw.js';

// BMW E90 335d (M57 TU2 with two turbos in a row), remapped. The factory gives 286 PS and
// 580 Nm; this one has the usual remap for the car: about 380 PS and 760 Nm.
export const e90={
 ...bmw,id:'e90',
 engine:{...bmw.engine,displacement:2.993,idle:750,
  limiter:{cut:4900,off:.045,on:.035,hold:.12},
  // The small turbo is awake almost at once, the big one carries the rest.
  torque:[[700,190],[1000,340],[1300,535],[1600,695],[1800,750],[2000,757],[2300,760],[2600,755],[3000,730],[3400,700],[3800,665],[4200,630],[4400,600],[4700,520],[4900,455],[5100,300],[5400,100]],
  boost:[[700,.1],[1100,.75],[1500,1.45],[1900,1.8],[3500,1.75],[4300,1.55],[5000,1.25]],
  spool:[[800,.75],[1300,.36],[1800,.22],[3000,.14],[4500,.11]],breathe:.52,
  friction:[25,17],inertia:.24,clutch:900,pullAway:360,launch:[1400,2100]},
 // ZF 6HP26 automatic, the only gearbox the 335d was sold with.
 gearbox:{ratios:[4.17,2.34,1.52,1.14,.87,.69],reverse:3.40,final:2.81,efficiency:.92,
  time:.13,bite:.06,early:1750,lug:1050,kick:3300,open:.16},
 mass:{kg:1655,length:2.76,a:1.36,b:1.40,height:.50,track:1.506,yaw:2950},
 wheel:{radius:.322,inertia:1.35},
 // Wide 255 tyres behind the 225 in front.
 tyre:{...bmw.tyre,grip:1.09,balance:[.96,1.09]},
 brakes:{force:23200,front:.64,hand:7000},
 suspension:{roll:.0058,pitch:.0038,hz:1.85,damp:.45,delay:.07,frontRoll:.58},
 aero:{area:.60,roll:.0115,soil:.055}
};
