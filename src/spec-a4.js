import {s4} from './spec-s4.js';

// A4 Avant B6 2.5 TDI quattro, six-speed 01E. Audi technical sheet, March 2003.
// Torque away from the rated points, boost, losses, mass distribution and chassis are estimates.
export const a4={
 // Use the S4 Avant's 40/60 quattro, steering and suspension.
 ...s4,id:'a4',
 engine:{
  cylinders:6,layout:'V6',fuel:'diesel',displacement:2.496,idle:800,
  limiter:{cut:4800,off:.045,on:.035,hold:.12},
  // VP44 distributor pump, variable-geometry turbo. Mild in-game tune from the factory 180 PS / 370 Nm to 195 PS / 400 Nm.
  torque:[[650,117],[800,154],[1000,209],[1200,287],[1300,328],[1400,367],[1500,390],[1700,400],[2500,400],[3000,390],[3500,372],[3800,354],[4000,342.4],[4300,307],[4600,242],[4800,186],[5050,70]],
  boost:[[800,.07],[1000,.32],[1200,.73],[1500,1.24],[1850,1.3],[3200,1.26],[4000,1.13],[4800,.82]],
  spool:[[800,1],[1200,.58],[1500,.37],[1900,.24],[3000,.15],[4500,.12]],breathe:.54,coast:1.55,
  friction:[23,16],inertia:.22,governor:95,clutch:495,pullAway:306,launch:[1450,2150]
 },
 gearbox:{ratios:[3.75,35/17,1.32,28/30,27/38,23/41],reverse:38/11,final:35/9,efficiency:.90,
  time:.20,bite:.075,early:1950,lug:1050,kick:3100,open:.25},
 mass:{kg:1645,length:2.65,a:1.07,b:1.58,height:.52,track:1.523,yaw:2950},
 // The rear holds a little more than in the S4. With the pull of the diesel at low revs the tail came out farther than in the other quattros, at 40 and 50 km/h above all.
 tyre:{...s4.tyre,balance:[.97,1.06]},
 wheel:{radius:.317,inertia:1.17}, // 235/45 R17
 brakes:{force:23100,front:.72,hand:5800},
 aero:{area:.33*2.14,roll:.0118,soil:.055},
 // 2.5 V6 TDI. Firing order 1-4-3-6-2-5, alternating banks every 120 degrees.
 // bankDelay is an estimated path difference to the common turbine, in seconds.
 sound:{
  level:.46,exhaust:.59,even:.29,idleFuel:.22,dark:2400,body:1.04,drive:[1,1.82],rasp:.32,air:380,intake:.11,release:.12,
  pulse:{fall:[56,85],rise:[19,13],pump:.30},
  uneven:{force:[1,.85,.98,.84,.96,.87],time:[0],cycle:.048,bankDelay:.0004},
  pipe:{length:4.22,speed:530,closed:.45,open:.6,dull:570,turbo:1100,lowcut:112,steepen:.38},
  formants:[[108,1.6,.64],[245,1.5,1.33],[440,1.75,1.4],[840,2,.77],[1470,2.6,.23]],
  // Distinct injector tick at idle, increasingly masked by the exhaust under load.
  clatter:{level:1.65,tail:.25,light:.73,mask:.73,mech:.34,pilot:.33,gap:9,ring:1.75,edge:.105,idle:.95,
   modes:[[445,7,.6],[820,10,.88],[1250,12,1],[1760,13,.83],[2360,14,.51],[3300,14,.27]]},
  turbo:{full:1.3,hz:[720,2750],level:.057,air:.34,tone:.15,width:.078,wake:[1100,1900],inertia:95},
  samples:null,
  straight:{
   level:.397,exhaust:1,even:.21,idleFuel:.205,dark:2700,body:.88,drive:[.9,1.97],rasp:.26,release:.085,
   pulse:{fall:[49,73],rise:[9,7],pump:.235},
   uneven:{force:[1,.82,.96,.83,.98,.85],cycle:.065,bankDelay:.00034},
   pipe:{length:4.12,hot:.129,closed:.47,open:.73,dull:920,turbo:1480,lowcut:86,steepen:.48,crest:1.1},
   formants:[[77,1.85,1.18],[155,3.2,4.2],[224,2.1,1.65],[350,3,2.65],[460,4,2.15,9],[680,2,.75],[1180,2.2,.25]],
   clatter:{level:1.54,mech:.28,mask:.81},
   // Listening references: 9xFhCL-OLUQ and 4W5gIdwthmk. The short whistle on lift passes 650 to 500 Hz.
   turbo:{level:.058,air:.3,tone:.12,coast:{low:410,span:300,level:.143}}
  }
 }
};
