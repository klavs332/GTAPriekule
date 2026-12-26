import {golf} from './spec-golf.js';
import {s4} from './spec-s4.js';

// Mercedes-AMG G 63 as a Brabus 800: the four-litre M177 V8 with both turbos between its banks, 800 PS and 1000 Nm,
// a nine-speed automatic and four driven wheels under two and a half tonnes. Power, torque, displacement, weight and
// wheelbase follow the published data; the shape of the torque curve, final drive, grip, springs and brakes are
// estimates. SI units.
export const g63={
 id:'g63',
 engine:{
  cylinders:8,layout:'V8',fuel:'petrol',displacement:3.982,idle:650,
  limiter:{cut:7000,off:.032,on:.030,hold:.07},
  // 1000 Nm at 3600, 800 PS (588 kW) at 6600 rpm.
  torque:[[600,270],[1000,410],[1300,530],[1500,610],[2000,790],[2500,910],[3000,975],[3600,1000],[5000,1000],[5600,965],[6000,925],[6600,851],[6900,770],[7100,250]],
  // Two larger turbos in the hot V: short pipes, but much air to move.
  boost:[[1000,.12],[1500,.5],[2000,1.0],[2800,1.55],[3600,1.6],[5600,1.6],[7000,1.35]],
  spool:[[1000,.7],[1500,.42],[2200,.26],[3000,.15],[5000,.10]],breathe:.50,coast:1.5,
  friction:[32,17],inertia:.28,governor:110,clutch:1350,pullAway:620,launch:[1800,2900]
 },
 gearbox:{ratios:[5.35,3.24,2.25,1.64,1.21,1,.86,.72,.60],reverse:4.80,final:3.06,efficiency:.90,
  time:.15,bite:.06,early:1900,lug:1150,kick:4300,open:.15},
 // A centre differential in the gearbox, 40 to the front and 60 to the rear, and a clutch that holds it together.
 drive:'front',
 coupling:{...s4.coupling,split:.4,bias:.35,preload:40,gain:240,time:.04,calm:1.4,
  // Held back on snow: with 1000 Nm in all four wheels at once two and a half tonnes would leave every bend.
  snow:{...golf.haldex.snow,spin:.2,slide:1.6,rev:2},
  gravel:{...s4.coupling.gravel,eager:.06,far:.45,feel:.5},
  dry:{...golf.haldex.dry,eager:.05,deep:2.6,far:.22,castor:.5}},
 // Heavy, tall and square: it leans in every bend and dives when it brakes.
 mass:{kg:2585,length:2.890,a:1.37,b:1.52,height:.72,track:1.71,yaw:5200},
 wheel:{radius:.399,inertia:3.1},
 // 305/35 R23 all round, wide but under far more weight than they like.
 tyre:{grip:1.03,balance:[.96,1.04],front:.150,rear:.132,along:.056,slide:.85,loss:.115,relax:.40},
 steering:{quick:8.0,past:1.3,castor:.74,castorHeld:.44,torqueSteer:.002,steady:.55},
 driver:{ease:.8,spin:.2,slide:3},
 brakes:{force:33500,front:.64,hand:9200},
 suspension:{roll:.0092,pitch:.0052,hz:1.62,damp:.44,delay:.088,frontRoll:.56},
 // Cd 0.54 on 3.05 square metres: a wall.
 aero:{area:1.65,roll:.0128,soil:.050},
 // A cross-plane V8, firing 1-5-4-2-6-3-7-8: the banks answer R L R R L R L L, never in turn, and that lumpy beat is
 // the rumble. The turbos take its edge off, the short side pipes give it back: deep, thick and dry, with a crackle
 // off the throttle. No clatter.
 sound:{
  ...s4.sound,
  level:.55,exhaust:.74,even:.09,idleFuel:.19,dark:2700,body:1.15,drive:[1.1,2.3],rasp:.20,air:320,intake:.05,release:.30,wind:.5,
  pulse:{fall:[62,98],rise:[19,11],pump:.33},
  uneven:{force:[1,.64,.96,.92,.60,1,.67,.58],time:[0,.045,0,.01,.055,0,.045,.035],cycle:.06},
  pipe:{length:2.9,speed:560,closed:.44,open:.60,dull:720,turbo:1350,lowcut:40,steepen:.50},
  formants:[[54,1.2,1.5],[92,1.4,1.9],[165,1.5,1.7],[330,1.8,1.2],[680,2.1,.7],[1400,2.5,.25]],
  turbo:{full:1.6,hz:[900,4000],level:.15,air:.5,tone:.06,width:.14,wake:[2100,3000],rush:.5,inertia:230,revs:6.8},
  valve:{...s4.sound.valve,level:.34,fall:.5,hz:[2000,4600]},
  konuss:{cone:{level:.56,light:.07,top:5900,rise:1.0,gulp:[62,20],modes:[[140,1.6,1],[280,2.2,1.1],[560,2.6,.7],[1120,3,.3]],hiss:[2100,.5]},louder:{turbo:1.5,valve:1.4,release:1.5}},
  straight:{
   level:.50,exhaust:1.04,even:.05,idleFuel:.20,dark:4600,drive:[1.1,2.5],rasp:.27,release:.5,
   pulse:{fall:[54,84],rise:[12,7],pump:.34},
   uneven:{force:[1,.56,.95,.90,.52,1,.60,.50],cycle:.08},
   pipe:{closed:.52,open:.75,dull:1500,turbo:2600,lowcut:34,steepen:.9},
   formants:[[52,1.2,2.4],[92,1.4,2.8],[165,1.5,2.2],[330,1.7,1.7],[680,1.9,1.3],[1400,2.2,.6]],
   turbo:{level:.28},valve:{level:.62}
  }
 }
};
