import {e36} from './spec-e36.js';
import {getz} from './spec-getz.js';
import {audi80} from './spec-audi80.js';
import {kitBoost,kitSound} from './sound-turbina.js';

// VAZ-21011 "Žigulis", the 2101 with the 1.3: four in line, carburettor, four-speed manual, rear-wheel drive. The factory gave
// this engine 47 to 51 kW and 92 Nm at 3400 rpm. This one makes 55 kW, on a curve of the same shape, stretched by an estimate.
// Ratios, final drive, wheelbase, tracks and size are published. Grip, springs, brakes and Cd are estimates. SI units.
const breath={...audi80.sound.konuss.cone,level:.20,light:.05,top:5200,rise:.95,gulp:[74,24],modes:[[128,2.1,1.1],[262,2.6,1.35],[515,2.9,1],[1050,3,.42]],hiss:[1650,.55]};
export const zigulis={
 ...e36,id:'zigulis',
 engine:{
  cylinders:4,fuel:'petrol',displacement:1.294,idle:850,
  limiter:{cut:6300,off:.045,on:.035,hold:.10},
  torque:[[600,52],[1000,76],[1300,84.4],[1500,90],[2000,98],[2700,104],[3400,107],[4000,106],[4600,102],[5200,97.5],[5600,93.8],[6000,85],[6300,74],[6700,36]],
  boost:[[0,0]],spool:[[1000,.2],[2000,.2]],breathe:1,coast:1.4,
  friction:[11,8],inertia:.12,governor:80,clutch:180,pullAway:92,launch:[1800,3200]},
 gearbox:{...e36.gearbox,ratios:[3.67,2.10,1.36,1],reverse:3.53,final:4.1,time:.27,bite:.08,early:2300,lug:1300,kick:4300,open:.45},
 // With the driver.
 mass:{kg:1030,length:2.424,a:1.12,b:1.304,height:.56,track:1.343,yaw:1420},
 // 155 R13: narrow, with soft sides, so the front answers late and the tail lets itself be caught.
 wheel:{radius:.289,inertia:.70},
 tyre:{...e36.tyre,grip:.90,balance:[.93,1.08],front:.150},
 brakes:{force:10800,front:.70,hand:3900},
 suspension:{roll:.0135,pitch:.0075,hz:1.35,damp:.28,delay:.115,frontRoll:.56},
 // Cd about 0.53 on 1.75 square metres: a box.
 aero:{area:.93,roll:.0135,soil:.055},
 turbina:kitBoost(6300),
 // Four plain cylinders with loud tappets, behind a thin silencer. One carburettor under a tin lid: with the foot down every
 // cylinder is heard gulping its air, deep and hollow, more than from any injected car. The open filter lets it all out.
 sound:{...getz.sound,
  level:.60,exhaust:.68,even:.36,rasp:.42,dark:2900,intake:.17,
  uneven:{force:[1,.80,.94,.76],time:[0,.018,-.008,.013],cycle:.11},
  formants:[[92,1.3,1.05],[172,1.5,1.35],[345,1.8,1.15],[700,2.1,.85],[1650,2.6,.40]],
  clatter:{...getz.sound.clatter,mech:.19},
  straight:{...getz.sound.straight,level:.54},
  turbina:kitSound({turbo:.26,valve:.48,hz:[1500,5600],vent:[2200,5200]}),
  cone:breath,konuss:{cone:{...breath,level:.60}}}
};
