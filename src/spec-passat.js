import {bmw} from './spec-bmw.js';
import {golf} from './spec-golf.js';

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
 // A small petrol four behind a turbo: quiet and even, a dry rasp higher up and a soft whistle.
 sound:{
  level:.54,exhaust:.60,even:.30,idleFuel:.16,dark:2500,body:.9,drive:[1.0,1.9],rasp:.34,air:460,intake:.11,release:.24,wind:.5,
  pulse:{fall:[50,80],rise:[16,10],pump:.31},
  uneven:{force:[1,.88,.96,.85],time:[0,.008,-.003,.006],cycle:.06},
  pipe:{length:4.5,speed:550,closed:.42,open:.56,dull:700,turbo:1500,lowcut:60,steepen:.42},
  formants:[[92,1.3,.9],[160,1.5,1.3],[290,1.6,1.25],[560,1.8,.9],[1100,2.2,.45]],
  clatter:{...bmw.sound.clatter,level:0,mech:0},
  turbo:{full:.6,hz:[1300,3900],level:.07,air:.55,tone:.2,width:.07},
  samples:null,
  // The open air filter: how loud the engine breathes in, the notes of the pipe to it [Hz, Q, level], the
  // hiss of the air [Hz, level], and how many times louder what else sits on the inlet side gets.
  konuss:{cone:{level:.23,light:.07,top:6000,rise:.9,gulp:[62,20],modes:[[195,1.6,1],[390,2.2,1.1],[800,2.6,.6],[1600,3,.25]],hiss:[2800,1.2]},louder:{turbo:2,release:2}},
  // The straight pipe: a hard metallic four with the whistle on top.
  straight:{
   level:.37,exhaust:1,even:.16,idleFuel:.18,dark:5600,drive:[1.05,2.2],rasp:.46,release:.4,
   pulse:{fall:[42,68],rise:[10,6],pump:.33},
   uneven:{force:[1,.82,.94,.78],cycle:.08},
   pipe:{closed:.5,open:.73,dull:1700,turbo:3000,lowcut:42,steepen:.95},
   formants:[[86,1.2,2.0],[160,1.4,2.3],[290,1.6,1.5],[560,1.8,1.6],[1100,2.0,1.4],[1900,2.2,.7]],
   turbo:{level:.12}
  }
 }
};
