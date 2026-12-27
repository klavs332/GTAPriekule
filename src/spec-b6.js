import {golf} from './spec-golf.js';

// VW Passat B6 Variant 2.0 TDI with pump injectors (EA188, BMP or BKP): 140 PS, six-speed manual 02Q,
// front-wheel drive, a tired estate car. Read by src/dynamics.js and src/engine-sound.js like the other specs, SI units.
// Power, torque, size, weight and tank: https://www.auto-data.net/en/volkswagen-passat-variant-b6-2.0-tdi-8v-140hp-pde-40828
// Ratios: the 02Q table of the Audi A3 with a 2.0 TDI of the same 103 kW (letters HDV, JLU), as no table for the Passat was found:
// https://workshop-manuals.com/audi/a3_mk2/power_transmission/6-speed_manual_gearbox_02q_front-wheel_drive/technical_data/gearbox_identification/code_letters_allocation_transmission_ratios_capacities/
// The torque curve between the published points, grip, springs, brakes and drag are estimates. The factory says 10.1 s and 206 km/h, the game makes 10.3 s and 208 km/h.
const {sound}=golf,{straight}=sound;
export const b6={
 id:'b6',
 engine:{
  cylinders:4,fuel:'diesel',displacement:1.968,idle:840,
  limiter:{cut:4680,off:.045,on:.035,hold:.14},
  // 320 Nm from 1750 to 2500, 140 PS (103 kW) at 4000 rpm.
  torque:[[700,102],[1000,150],[1300,218],[1500,272],[1750,320],[2500,320],[3000,310],[3500,279],[4000,246],[4200,231],[4450,206],[4680,172],[5000,92],[5300,34]],
  // A variable turbine, worn and a little lazy.
  boost:[[800,.05],[1300,.4],[1750,1.15],[2200,1.3],[3500,1.25],[4300,1.0],[5000,.8]],
  spool:[[900,1.4],[1500,.7],[2000,.34],[3000,.17],[4500,.14]],breathe:.46,coast:1.5,
  friction:[18,14],inertia:.155,governor:70,clutch:420,pullAway:255,launch:[1550,2300]
 },
 // Fifth, sixth and reverse have a final drive of their own, 2.760. Here they are written for the 3.450 of the first four.
 gearbox:{ratios:[3.769,2.087,1.324,.977,.780,.651],reverse:3.639,final:3.45,efficiency:.94,
  time:.20,bite:.08,early:1950,lug:1150,kick:3300,open:.44},
 drive:'front',
 mass:{kg:1510,length:2.709,a:1.13,b:1.579,height:.56,track:1.552,yaw:2780},
 wheel:{radius:.316,inertia:1.1},
 tyre:{...golf.tyre,grip:.98,front:.156,rear:.134,relax:.37},
 steering:{...golf.steering,quick:8.5,torqueSteer:.014,steady:.33},
 driver:golf.driver,
 brakes:{force:18300,front:.70,hand:5900},
 // Long, tired springs under a heavy tail.
 suspension:{roll:.0104,pitch:.0060,hz:1.42,damp:.31,delay:.098,frontRoll:.53},
 // Cd 0.31 on 2.26 square metres, and a little more for the crooked panels.
 aero:{area:.715,roll:.0118,soil:.055},
 // The Golf's kind of engine, bigger and in a longer body: a deeper pipe under it, and on top the hard knock of worn
 // pump injectors and loose valve gear. The cylinders pull less evenly than they did when new.
 sound:{...sound,rest:1,level:.45*10**(3/20),exhaust:.60,even:.28,dark:3500,body:.92,rasp:.6,idleFuel:.26,
  pulse:{fall:[48,74],rise:[13,8],pump:.35},
  uneven:{force:[1,.80,.94,.74],time:[0,.014,-.005,.010],cycle:.13},
  pipe:{...sound.pipe,length:4.6,dull:760,turbo:1700,lowcut:140},
  formants:[[140,1.5,.6],[330,1.9,1.1],[790,2.1,1.35],[1450,2.5,.9],[2350,3,.5]],
  clatter:{...sound.clatter,level:3.5,pilot:.22,mech:1.25,idle:1.4,modes:[[540,7,.6],[930,11,1],[1290,13,1],[1690,15,.85],[2400,16,.5],[3200,16,.33],[4500,14,.2]]},
  turbo:{...sound.turbo,full:1.3,hz:[850,3100],level:.085},
  straight:{...straight,level:.40*10**(3/20),dark:8200,
   pulse:{fall:[38,62],rise:[8,4],pump:.35},
   uneven:{force:[1,.75,.92,.67],cycle:.16},
   pipe:{...straight.pipe,length:4.6,dull:2200,turbo:3800,lowcut:92},
   formants:[[84,1.3,1],[150,1.5,1],[260,1.8,1.25],[540,2.2,1.7],[1040,2.0,2.2],[2000,2.0,1.9]],
   clatter:{...straight.clatter,level:4.1,mech:1.4},
   turbo:{...straight.turbo,level:.135}
  }
 }
};
