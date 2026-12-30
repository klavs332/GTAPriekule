import {bmw} from './spec-bmw.js';

// BMW E91 330d Touring from the factory: the M57 TU2 straight six of 2,993 cc, 170 kW (231 PS) at 4000 rpm and
// 500 Nm from 1750 to 3000 rpm, six-speed manual, rear-wheel drive. Power, torque, size and wheelbase follow the published
// data. The shape of the curve between those points, boost, ratios, grip, springs, brakes and drag are estimates.
export const e91d={
 ...bmw,id:'e91d',
 engine:{...bmw.engine,displacement:2.993,idle:750,
  torque:[[700,170],[1000,262],[1300,372],[1600,476],[1750,500],[2200,500],[3000,500],[3500,455],[4000,405.6],[4300,362],[4600,308],[4800,266],[5000,190],[5300,80]],
  boost:[[700,.06],[1200,.55],[1600,1.2],[1900,1.5],[3500,1.45],[4300,1.2],[5000,1.0]],
  spool:[[800,1.0],[1400,.55],[1900,.30],[3000,.16],[4500,.12]],
  clutch:650,pullAway:310},
 // With the driver: 1605 kg empty.
 mass:{kg:1680,length:2.76,a:1.38,b:1.38,height:.53,track:1.506,yaw:3080},
 wheel:{radius:.316,inertia:1.32},
 // 225/45 R17 on all four.
 tyre:{...bmw.tyre,grip:1.06},
 gearbox:{...bmw.gearbox,time:.18},
 brakes:{force:22300,front:.64,hand:6800},
 // Cd 0.31 on 2.17 square metres.
 aero:{...bmw.aero,area:.67}
};
