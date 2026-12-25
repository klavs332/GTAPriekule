import {golf} from './spec-golf.js';
// Hyundai Getz 1.4 DOHC, 71 kW (97 PS) at 6000 and 125 Nm at 3200, five-speed manual, front drive.
// Only the start of the career drives it. Brakes, tyres and suspension are game estimates.
export const getz={
 ...golf,id:'getz',
 engine:{cylinders:4,fuel:'petrol',displacement:1.399,idle:780,
  limiter:{cut:6500,off:.045,on:.035,hold:.10},
  torque:[[600,58],[1000,88],[1500,104],[2000,114],[2600,121],[3200,125],[4000,124],[4700,121],[5300,118],[6000,113],[6300,106],[6500,98],[6900,50]],
  boost:[[0,0]],breathe:1,
  friction:[11,8],inertia:.10,governor:80,clutch:205,pullAway:96,launch:[1700,3000]},
 gearbox:{...golf.gearbox,ratios:[3.615,1.95,1.37,1.03,.84],reverse:3.58,final:4.06,early:2300,lug:1350,kick:4600},
 mass:{kg:1080,length:2.455,a:.96,b:1.495,height:.55,track:1.45,yaw:1480},
 wheel:{radius:.292,inertia:.72},
 tyre:{...golf.tyre,grip:.96},
 steering:{...golf.steering,torqueSteer:.008},
 brakes:{force:12200,front:.71,hand:4200},
 suspension:{roll:.0108,pitch:.0060,hz:1.6,damp:.34,delay:.09,frontRoll:.54},
 aero:{area:.81,roll:.0125,soil:.055},
 // A small petrol four behind an ordinary silencer: no whistle, no knock, a thin buzz as it revs.
 sound:{
  level:.56,exhaust:.60,even:.42,idleFuel:.15,dark:2600,body:.8,drive:[1.0,1.8],rasp:.32,air:520,intake:.13,release:0,wind:.8,
  pulse:{fall:[58,92],rise:[18,11],pump:.33},
  uneven:{force:[1,.88,.96,.83],time:[0,.014,-.006,.010],cycle:.08},
  pipe:{length:3.5,speed:540,closed:.42,open:.52,dull:800,turbo:1500,lowcut:80,steepen:.35},
  formants:[[105,1.3,.9],[190,1.5,1.3],[380,1.8,1.2],[760,2.1,.8],[1450,2.6,.35]],
  clatter:{...golf.sound.clatter,level:0,mech:.12},
  turbo:{full:.55,hz:[900,2800],level:0,air:.5,tone:.15,width:.07},
  samples:null,
  straight:{
   level:.44,exhaust:1,even:.26,idleFuel:.18,dark:6200,body:.75,drive:[1.0,2.1],rasp:.5,release:0,
   pulse:{fall:[46,76],rise:[10,6],pump:.33},
   uneven:{force:[1,.82,.94,.75],cycle:.11},
   pipe:{closed:.5,open:.72,dull:1900,turbo:2800,lowcut:62,steepen:.8},
   formants:[[95,1.3,1.2],[190,1.5,1.5],[400,1.8,1.7],[850,2.0,1.5],[1700,2.2,.9]]
  }
 }
};
