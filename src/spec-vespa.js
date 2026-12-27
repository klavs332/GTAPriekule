import {getz} from './spec-getz.js';

// Approximate classic 150 cc single with rider. Axle spacing and rolling radius
// measured on the model. The two tyre pairs in dynamics act as one tyre per axle.
export const vespa={
 id:'vespa',drive:'rear',driver:{ease:.85,spin:.14,slide:2},
 engine:{...getz.engine,cylinders:1,displacement:.15,idle:1450,
  limiter:{cut:7200,off:.045,on:.035,hold:.1},
  torque:[[900,4],[1500,6],[2500,8.5],[3800,10.6],[4800,11.3],[6000,10.4],[6900,8.3],[7400,5],[7800,2]],
  friction:[.9,1.3],inertia:.024,governor:9,clutch:17,pullAway:8,launch:[2200,3200]},
 gearbox:{...getz.gearbox,ratios:[3.8,2.38,1.65,1.21],reverse:6,final:5.1,early:3500,lug:1950,kick:5100,open:0},
 mass:{kg:185,length:1.229,a:.69,b:.539,height:.55,track:.38,yaw:58},
 wheel:{radius:.2095,inertia:.095},
 tyre:{...getz.tyre,relax:.21,loss:0},steering:{...getz.steering,torqueSteer:0,steady:.55},
 brakes:{force:1620,front:.7,hand:650},
 suspension:{roll:0,pitch:.004,hz:2.1,damp:.7,delay:.08,frontRoll:.5},
 aero:{area:.61,roll:.015,soil:.055},
 sound:{...getz.sound,level:.48,even:.12,rasp:.68,wind:1.2,
  uneven:{force:[1],time:[0],cycle:.10},pulse:{fall:[42,60],rise:[10,7],pump:.25},
  pipe:{...getz.sound.pipe,length:1.3,lowcut:115,dull:1600},
  formants:[[145,1.4,.7],[315,1.7,1.2],[680,2,1.1],[1240,2.2,.8],[2200,2.5,.4]]}
};
