import {golf} from './spec-golf.js';
import {t18} from './sound-18t.js';

// VW Passat B5.5 saloon, 1.8 T 20V (AWT): 150 PS, five-speed manual, front-wheel drive, as it left
// the factory. Read by src/dynamics.js and src/engine-sound.js like the other specs, SI units.
// Size, power, tank and ratios are the published ones (gearbox 01W, letters EZG/GFY). Published
// weights disagree, from 1350 to 1540 kg; grip, springs and brakes are estimates.
export const passat={
 id:'passat',
 engine:{
  cylinders:4,fuel:'petrol',displacement:1.781,idle:820,
  limiter:{cut:6850,off:.038,on:.032,hold:.08},
  // 210 Nm from 1750 to 4600, 150 PS (110 kW) at 5700 rpm.
  torque:[[600,85],[1000,128],[1300,162],[1500,188],[1750,210],[4600,210],[5200,198],[5700,184.3],[6200,163],[6600,138],[7000,60]],
  // One small turbo at little more than half a bar.
  boost:[[1000,.08],[1500,.4],[1750,.6],[4600,.6],[5700,.5],[6700,.4]],
  spool:[[1000,.9],[1500,.5],[1900,.28],[3000,.15],[5000,.11]],breathe:.62,coast:1.4,
  friction:[16,11],inertia:.15,governor:80,clutch:330,pullAway:205,launch:[1900,2800]
 },
 gearbox:{ratios:[3.778,2.176,1.429,1.029,.838],reverse:3.444,final:3.7,efficiency:.93,
  time:.18,bite:.06,early:2300,lug:1200,kick:4200,open:.42},
 drive:'front',
 mass:{kg:1385,length:2.703,a:1.10,b:1.603,height:.53,track:1.515,yaw:2410},
 wheel:{radius:.316,inertia:1.05},
 tyre:{grip:1.02,balance:[.97,1.0],front:.150,rear:.130,along:.055,slide:.83,loss:.125,relax:.35},
 // Four links on each front wheel: the engine hardly tugs at the steering.
 steering:{quick:8.8,past:1.3,castor:.68,castorHeld:.38,torqueSteer:.008,steady:.32},
 driver:{ease:.8,spin:.2,slide:1.8,fling:9,swing:golf.driver.swing},
 brakes:{force:17400,front:.69,hand:5600},
 // Comfortable springs: it leans and dives more than the lowered Bora.
 suspension:{roll:.0094,pitch:.0054,hz:1.5,damp:.36,delay:.09,frontRoll:.53},
 // Cd 0.28 on 2.2 square metres.
 aero:{area:.615,roll:.0115,soil:.055},
 // The same engine as the TT's with a smaller turbo, further away behind longer pipes and a saloon's silencers.
 sound:{
  ...t18,
  level:.77,rasp:.27,dark:3600,release:.15,
  turbo:{...t18.turbo,full:.6,level:.14},valve:{...t18.valve,level:.20},
  straight:{...t18.straight,level:1.18,turbo:{level:.22},valve:{level:.32}}
 }
};
