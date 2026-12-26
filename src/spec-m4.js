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
 // Fitted to recordings of BMW straight sixes, order by order. The third order (three firings a turn) carries the note. The
 // sixth is almost as loud at 2400-3000 rpm, where it falls on the 270 Hz note of the exhaust, and 10 dB weaker above
 // 4000: that change with the revs is what a real six sounds like, a fixed row of overtones is a synthesizer.
 // Cylinders 1-3 and 4-6 blow into a turbo each and answer in turn, 1-5-3-6-2-4: every other beat is weaker and later,
 // the growl (orders 1.5 and 4.5, some 16 dB under the note). No clatter.
 sound:{
  ...s4.sound,
  level:.76,exhaust:.66,even:.06,idleFuel:.155,dark:8570,body:.219,drive:[1.4,1.2],rasp:.496,air:340,intake:.09,release:.30,wind:.5,
  pulse:{fall:[40,20.9],rise:[5.2,4.67],pump:.22},
  uneven:{force:[1,.6,.96,.6,.98,.842],time:[0,.024,-.003,.04,-.004,.0293],cycle:.05},
  pipe:{length:3.58,speed:565,closed:.226,open:.395,dull:3230,turbo:3590,lowcut:180,steepen:.873},
  formants:[[72.9,2.6,1.47],[108,1.48,.982],[264,1.42,2.21],[563,1.47,.674],[2270,.943,.935],[3610,1.27,1.2]],
  turbo:{full:1.2,hz:[1100,5200],level:.15,air:.28,tone:.05,width:.16,wake:[2000,2800],rush:.45,inertia:190,revs:7.4},
  valve:{...s4.sound.valve,level:.34,fall:.45,hold:.6,hz:[2600,5600]},
  // This exhaust is fuller than the S4's, so the open filter has to breathe louder to be heard over it.
  konuss:{...s4.sound.konuss,cone:{...s4.sound.konuss.cone,level:.45}},
  straight:{
   level:.685,exhaust:1.16,even:.03,idleFuel:.248,dark:9000,body:.256,drive:[1.8,1.54],rasp:.431,release:.5,
   pulse:{fall:[30,20.9],rise:[5.2,5.53],pump:.245},
   uneven:{force:[1,.6,.96,.6,.98,.842],time:[0,.0369,-.003,.0353,-.004,.0268],cycle:.05},
   pipe:{length:3.58,speed:565,closed:.125,open:.35,dull:2390,turbo:2310,lowcut:180,steepen:1},
   formants:[[74.1,3.83,1.43],[101,1.33,.996],[266,1.3,2.21],[611,1.49,.686],[3290,1.04,.934],[4470,.937,1.2]],
   turbo:{level:.28},valve:{level:.62}
  }
 }
};
