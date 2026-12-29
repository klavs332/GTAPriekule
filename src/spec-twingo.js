import {getz} from './spec-getz.js';
import {audi80} from './spec-audi80.js';
import {kitBoost,kitSound} from './sound-turbina.js';

// Renault Twingo, first generation, 1.2 (C3G): 40 kW at 5300 and 90 Nm at 2800 rpm, five-speed manual, front drive.
// Size, tracks and tyres are published. The ratios are a common set of the JB1 gearbox, not confirmed for this very car.
// Grip, springs, brakes and Cd are estimates. SI units.
export const twingo={
 ...getz,id:'twingo',
 engine:{...getz.engine,displacement:1.239,idle:780,
  limiter:{cut:5900,off:.045,on:.035,hold:.10},
  torque:[[600,50],[1000,72],[1300,78],[1500,82],[2000,87],[2800,90],[3500,88],[4200,83],[4800,77.5],[5300,72],[5700,62],[5900,55],[6300,26]],
  spool:[[1000,.2],[2000,.2]],coast:1.4,friction:[9.5,7],inertia:.10,clutch:160,pullAway:80,launch:[1600,2800]},
 gearbox:{...getz.gearbox,ratios:[3.364,1.864,1.321,.967,.756],reverse:3.55,final:3.733,time:.24,early:2100,lug:1250,kick:4000},
 // With the driver.
 mass:{kg:865,length:2.340,a:.90,b:1.44,height:.55,track:1.395,yaw:1000},
 // 145/70 R13.
 wheel:{radius:.262,inertia:.5},
 tyre:{...getz.tyre,grip:.87,front:.160},
 brakes:{force:9200,front:.72,hand:3300},
 suspension:{roll:.0130,pitch:.0070,hz:1.5,damp:.30,delay:.105,frontRoll:.55},
 // Cd 0.35 on 1.95 square metres.
 aero:{area:.68,roll:.0130,soil:.055},
 turbina:kitBoost(5900),
 // The same small four as in the Getz, a little lower and duller.
 sound:{...getz.sound,level:.53,dark:2350,formants:[[98,1.3,.95],[180,1.5,1.3],[360,1.8,1.15],[720,2.1,.75],[1380,2.6,.3]],
  konuss:{cone:{...audi80.sound.konuss.cone,level:.24,modes:[[170,1.8,1],[340,2.4,1.2],[690,2.8,.9],[1400,3,.35]],hiss:[2100,.45]}},
  turbina:kitSound({turbo:.20,valve:.36,hz:[1600,5800],vent:[2300,5300]})}
};
