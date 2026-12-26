import {golf} from './spec-golf.js';
import {s4} from './spec-s4.js';
import {t18} from './sound-18t.js';

// Audi TT 8N quattro with the five-valve turbo four bored and stroked from 1.8 to 1.9 litres: 230 PS,
// six-speed manual, quattro. Read by src/dynamics.js and
// src/engine-sound.js like the other specs, SI units. Weight, size, ratios and drag follow the
// published data of the 225 PS car; the torque curve, grip, springs and brakes are estimates.
export const tt={
 id:'tt',
 engine:{
  cylinders:4,layout:'I4',fuel:'petrol',displacement:1.9,idle:830,
  limiter:{cut:6800,off:.038,on:.032,hold:.08},
  // 320 Nm from 2300 to 4700, 230 PS (169 kW) at 5900 rpm.
  torque:[[600,100],[1000,145],[1300,175],[1500,195],[1900,262],[2300,320],[4700,320],[5300,297],[5900,273.7],[6300,238],[6600,198],[6800,155],[7000,70]],
  // One larger turbo: a clear pause low down, then it comes at once.
  boost:[[1000,.05],[1500,.3],[1900,.7],[2300,1.05],[4700,1.05],[5900,.85],[6800,.7]],
  spool:[[1000,.9],[1500,.6],[1900,.38],[3000,.17],[5000,.11]],breathe:.50,coast:1.4,
  friction:[18,11],inertia:.16,governor:100,clutch:460,pullAway:300,launch:[2600,3800]
 },
 // The factory box has two final drives. Fifth and sixth are recalculated for the first one.
 gearbox:{ratios:[3.417,2.105,1.429,1.088,.859,.713],reverse:3.3,final:3.944,efficiency:.915,
  time:.20,bite:.06,early:2500,lug:1350,kick:4700,open:.25},
 drive:'front',
 // The real one has a Haldex. In the game every quattro is permanent, 40 to the front and 60 to the rear like the S4.
 coupling:s4.coupling,
 // With the driver, as registered.
 mass:{kg:1470,length:2.422,a:.98,b:1.442,height:.49,track:1.516,yaw:2120},
 wheel:{radius:.317,inertia:1.2},
 tyre:{grip:1.09,balance:[.97,1.02],front:.144,rear:.124,along:.054,slide:.85,loss:.115,relax:.32},
 steering:{quick:9.8,past:1.3,castor:.72,castorHeld:.42,torqueSteer:.006,steady:.44},
 driver:{ease:.8,spin:.2,slide:3.2},
 brakes:{force:20300,front:.67,hand:5900},
 suspension:{roll:.0052,pitch:.0036,hz:1.95,damp:.44,delay:.066,frontRoll:.54},
 // Cd 0.34 on 1.99 square metres.
 aero:{area:.677,roll:.0118,soil:.053},
 sound:t18
};
