import {golf} from './spec-golf.js';
import {s4} from './spec-s4.js';

// Škoda Superb III 2.0 TSI 4x4, the car of the State Police, with a workshop's bigger turbo: 400 PS where the
// factory gives 280, seven-speed double clutch and four driven wheels. Read by src/dynamics.js and
// src/engine-sound.js like the other specs, SI units. Size, tank and drag follow the published data of the
// 280 PS car; the torque curve, ratios, grip, springs and brakes are estimates.
export const superb={
 id:'superb',
 engine:{
  cylinders:4,layout:'I4',fuel:'petrol',displacement:1.984,idle:780,
  limiter:{cut:6900,off:.030,on:.038,hold:.06},
  // 540 Nm from 2700 to 4900, 400 PS (294 kW) at 6000 rpm.
  torque:[[600,130],[1000,190],[1300,238],[1500,270],[2000,400],[2400,500],[2700,540],[4900,540],[5500,508],[6000,468.2],[6400,430],[6700,390],[6900,340],[7100,120]],
  boost:[[1000,.08],[1500,.45],[2000,1.0],[2700,1.65],[4900,1.65],[6000,1.4],[6900,1.1]],
  spool:[[1000,.8],[1500,.5],[2000,.30],[3000,.14],[5000,.10]],breathe:.46,coast:1.4,
  friction:[19,11],inertia:.16,governor:110,clutch:760,pullAway:440,launch:[2700,3900]
 },
 gearbox:{ratios:[3.40,2.15,1.47,1.09,.85,.69,.57],reverse:3.2,final:4.06,efficiency:.92,
  time:.14,bite:.05,early:2100,lug:1250,kick:4600,open:.22}, // two clutches: the shortest pause of all
 drive:'front',
 // The electronic clutch to the rear axle is quicker than the Golf's and keeps the car straight: it is made for chasing.
 coupling:{...golf.haldex,gain:1500,most:3400,time:.05,calm:1.1},
 // With two officers' gear in the boot and the bar on the roof.
 mass:{kg:1735,length:2.841,a:1.24,b:1.601,height:.52,track:1.584,yaw:3300},
 wheel:{radius:.334,inertia:1.4},
 tyre:{grip:1.13,balance:[.97,1.03],front:.138,rear:.120,along:.054,slide:.86,loss:.108,relax:.32},
 steering:{quick:9.4,past:1.3,castor:.74,castorHeld:.44,torqueSteer:.003,steady:.50},
 driver:{ease:.8,spin:.2,slide:3},
 brakes:{force:25200,front:.67,hand:6900},
 suspension:{roll:.0052,pitch:.0036,hz:1.85,damp:.46,delay:.068,frontRoll:.55},
 // Cd 0.28 on 2.27 square metres, and what the bar on the roof adds.
 aero:{area:.69,roll:.0115,soil:.053},
 // A modern direct-injected four: smooth and deep, more air than whistle.
 sound:{
  ...s4.sound,
  level:.62,exhaust:.72,even:.38,idleFuel:.18,dark:2700,drive:[1.0,2.0],rasp:.22,air:430,intake:.12,release:.50,
  pulse:{fall:[54,84],rise:[17,10],pump:.33},
  uneven:{force:[1,.93,.98,.90],time:[0,.005,-.002,.004],cycle:.05},
  pipe:{length:4.7,speed:565,closed:.43,open:.58,dull:760,turbo:1700,lowcut:52,steepen:.46},
  formants:[[78,1.3,1.3],[138,1.5,1.55],[250,1.6,1.3],[480,1.8,1.0],[980,2.1,.48]],
  turbo:{full:1.65,hz:[1100,4100],level:.11,air:.72,tone:.15,width:.09},
  konuss:{cone:{level:.3,light:.07,top:6000,rise:.9,gulp:[62,20],modes:[[150,1.6,1],[300,2.2,1.1],[610,2.6,.6],[1250,3,.2]],hiss:[2500,1.0]},louder:{turbo:1.8,valve:1.4,release:1.7}},
  straight:{
   level:.60,exhaust:1,even:.22,idleFuel:.2,dark:5200,drive:[1.05,2.25],rasp:.38,release:.6,
   pulse:{fall:[44,70],rise:[10,6],pump:.33},
   uneven:{force:[1,.87,.97,.82],cycle:.07},
   pipe:{closed:.5,open:.73,dull:1700,turbo:2900,lowcut:46,steepen:.9},
   formants:[[74,1.2,2.1],[138,1.4,2.3],[250,1.5,1.8],[480,1.7,1.6],[980,1.9,1.2],[1800,2.2,.5]],
   turbo:{level:.17}
  }
 }
};
