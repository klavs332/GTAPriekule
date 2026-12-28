import {e36} from './spec-e36.js';
import {getz} from './spec-getz.js';

// VAZ-2105 "Žigulis" with the 1.3: four in line, carburettor, five-speed manual, rear-wheel drive. The factory gives 47 kW at
// 5600 and 92 Nm at 3400 rpm. This one makes the 55 kW Gatis asked for, on a curve of the same shape, stretched by an estimate.
// Ratios, final drive, wheelbase, tracks and size are published. Grip, springs, brakes and Cd are estimates. SI units.
export const zigulis={
 ...e36,id:'zigulis',
 engine:{
  cylinders:4,fuel:'petrol',displacement:1.294,idle:850,
  limiter:{cut:6300,off:.045,on:.035,hold:.10},
  torque:[[600,52],[1000,76],[1500,90],[2000,98],[2700,104],[3400,107],[4000,106],[4600,102],[5200,97.5],[5600,93.8],[6000,85],[6300,74],[6700,36]],
  boost:[[0,0]],spool:getz.engine.spool,breathe:1,coast:1,
  friction:[11,8],inertia:.12,governor:80,clutch:180,pullAway:92,launch:[1800,3200]},
 gearbox:{...e36.gearbox,ratios:[3.67,2.10,1.36,1,.82],reverse:3.53,final:4.1,time:.27,bite:.08,early:2300,lug:1300,kick:4300,open:.45},
 // With the driver.
 mass:{kg:1070,length:2.424,a:1.12,b:1.304,height:.56,track:1.343,yaw:1420},
 // 175/70 R13.
 wheel:{radius:.283,inertia:.70},
 tyre:{...e36.tyre,grip:.88,balance:[.97,1.0]},
 brakes:{force:10800,front:.70,hand:3900},
 suspension:{roll:.0135,pitch:.0075,hz:1.35,damp:.28,delay:.115,frontRoll:.56},
 // Cd about 0.53 on 1.75 square metres: a box.
 aero:{area:.93,roll:.0135,soil:.055},
 sound:getz.sound
};
