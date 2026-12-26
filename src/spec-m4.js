import {bmw} from './spec-bmw.js';
import {s4} from './spec-s4.js';

// BMW M4 F82 from the factory: the S55, a three-litre straight six with two turbos, 431 PS and 550 Nm,
// the seven-speed M DCT and a rear axle that does all the work. Weight, size, ratios and drag follow the
// published data; grip, springs and brakes are estimates. SI units.
export const m4={
 ...bmw,id:'m4',
 engine:{
  cylinders:6,layout:'R6',fuel:'petrol',displacement:2.979,idle:780,
  limiter:{cut:7500,off:.032,on:.028,hold:.07},
  // 550 Nm from 1850 to 5500, 431 PS (317 kW) from there to 7300 rpm.
  torque:[[600,160],[1000,265],[1300,390],[1600,500],[1850,550],[5500,550],[6000,505],[6500,466],[7000,432],[7300,414],[7600,350],[7900,150]],
  // Two light single-scroll turbos close to the block.
  boost:[[1000,.12],[1400,.6],[1850,1.15],[5500,1.2],[6500,1.1],[7500,.95]],
  spool:[[1000,.6],[1500,.32],[1900,.19],[3000,.10],[5000,.08]],breathe:.60,coast:1.5,
  friction:[26,15],inertia:.17,governor:100,clutch:760,pullAway:420,launch:[1900,3000]
 },
 gearbox:{ratios:[4.806,2.593,1.701,1.277,1,.844,.671],reverse:4.172,final:3.462,efficiency:.92,
  time:.14,bite:.04,early:2200,lug:1200,kick:4700,open:.12},
 mass:{kg:1615,length:2.812,a:1.35,b:1.462,height:.48,track:1.58,yaw:2850},
 wheel:{radius:.334,inertia:1.35},
 // 255 in front, 275 behind, on the sticky tyres it came with.
 tyre:{...bmw.tyre,grip:1.19,balance:[.95,1.12]},
 steering:{...bmw.steering,quick:9.2},
 brakes:{force:25500,front:.62,hand:7000},
 suspension:{roll:.0046,pitch:.0032,hz:2.05,damp:.48,delay:.060,frontRoll:.57},
 // Cd 0.34 on 2.24 square metres.
 aero:{area:.76,roll:.0118,soil:.056},
 // Cylinders 1-3 and 4-6 blow into a turbo each and answer in turn, 1-5-3-6-2-4, so every other beat is a little weaker:
 // that growl under the even hum of the six is the S55. Short, steep pulses with the turbos right behind the
 // valves make it dry and metallic from 4000 rpm up, and it barks when the throttle shuts. No clatter.
 sound:{
  ...s4.sound,
  level:.48,exhaust:.66,even:.06,idleFuel:.13,dark:4300,body:1,drive:[1.1,2.4],rasp:.40,air:340,intake:.09,release:.30,wind:.5,
  pulse:{fall:[46,74],rise:[12,7],pump:.32},
  uneven:{force:[1,.83,.97,.81,.98,.85],time:[0,.010,-.002,.012,-.003,.009],cycle:.05},
  pipe:{length:3.7,speed:565,closed:.44,open:.62,dull:1000,turbo:1900,lowcut:60,steepen:.75},
  formants:[[88,1.3,.65],[172,1.5,.85],[330,1.7,1.45],[640,2.0,1.6],[1250,2.3,1.15],[2350,2.8,.6]],
  turbo:{full:1.2,hz:[1100,5200],level:.18,air:.28,tone:.05,width:.16,wake:[2000,2800],rush:.45,inertia:190,revs:7.4},
  valve:{...s4.sound.valve,level:.34,fall:.45,hold:.6,hz:[2600,5600]},
  straight:{
   level:.46,exhaust:1.04,even:.03,idleFuel:.16,dark:6200,drive:[1.15,2.6],rasp:.50,release:.5,
   pulse:{fall:[42,68],rise:[9,6],pump:.35},
   uneven:{force:[1,.78,.96,.75,.97,.80],cycle:.07},
   pipe:{closed:.52,open:.76,dull:1700,turbo:3000,lowcut:42,steepen:.95},
   formants:[[86,1.2,1.7],[172,1.4,1.9],[330,1.6,1.8],[640,1.8,1.8],[1250,2.1,1.35],[2350,2.6,.8]],
   turbo:{level:.32},valve:{level:.62}
  }
 }
};
