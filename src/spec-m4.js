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
 // An even straight six: the third order (three firings a turn) carries the note, but the sixth, ninth and twelfth stand
 // close behind it. Those overtones are the metallic howl; with the third alone it hums like an organ pipe. So the pulses
 // are short, little is choked in the pipe and the resonances sit high, at 2-3 kHz, not on the firing frequency.
 // Cylinders 1-3 and 4-6 blow into a turbo each and answer in turn, 1-5-3-6-2-4: every other beat is a little weaker
 // and later, a faint growl (orders 1.5 and 4.5) well below that of a V6. No clatter.
 sound:{
  ...s4.sound,
  level:.90,exhaust:.66,even:.06,idleFuel:.155,dark:7000,body:.23,drive:[1.4,2.2],rasp:.40,air:340,intake:.09,release:.30,wind:.5,
  pulse:{fall:[40,14],rise:[5.2,3.9],pump:.22},
  uneven:{force:[1,.77,.96,.74,.98,.79],time:[0,.031,-.003,.033,-.004,.029],cycle:.05},
  pipe:{length:2.72,speed:565,closed:.15,open:.51,dull:3000,turbo:4900,lowcut:176,steepen:.55},
  formants:[[95,1.1,1.5],[560,1.1,.3],[1150,1.4,.5],[2100,1.8,3],[3100,2.4,.22]],
  turbo:{full:1.2,hz:[1100,5200],level:.15,air:.28,tone:.05,width:.16,wake:[2000,2800],rush:.45,inertia:190,revs:7.4},
  valve:{...s4.sound.valve,level:.34,fall:.45,hold:.6,hz:[2600,5600]},
  // This exhaust is fuller than the S4's, so the open filter has to breathe louder to be heard over it.
  konuss:{...s4.sound.konuss,cone:{...s4.sound.konuss.cone,level:.54}},
  straight:{
   level:.68,exhaust:1.04,even:.03,idleFuel:.17,dark:9000,body:.5,drive:[1.4,2.3],rasp:.50,release:.5,
   pulse:{fall:[40,18],rise:[4.6,3.4],pump:.27},
   uneven:{force:[1,.72,.95,.69,.97,.74],cycle:.07},
   pipe:{closed:.24,open:.62,dull:3600,turbo:5600,lowcut:110,steepen:.75},
   formants:[[90,1.1,2.4],[180,1.2,.6],[560,1.2,.6],[1150,1.5,.9],[2100,1.8,3],[3100,2.4,.4]],
   turbo:{level:.28},valve:{level:.62}
  }
 }
};
