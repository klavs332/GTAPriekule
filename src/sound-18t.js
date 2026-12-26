import {s4} from './spec-s4.js';

// The voice of the 1.8 T 20V, for every car that has one. A four whose first overtone, order 4, is nearly as loud as
// the firing note, order 2, with orders 6 and 8 close behind: hoarse and boxy, not a hum. The short cast manifold feeds
// the turbo unevenly, which leaves a burble between the firings (orders 1, 3 and 5). The numbers were fitted
// to those levels at eight engine speeds; the levels themselves are an estimate, not a recording.
export const t18={
 ...s4.sound,
 level:.88,exhaust:.68,even:.09,idleFuel:.15,dark:4000,body:1.22,drive:[1.0,1.4],rasp:.296,air:460,intake:.05,release:.20,
 pulse:{fall:[74.2,29.2],rise:[14.5,4.67],pump:.24},
 uneven:{force:[1,.674,.871,.721],time:[0,.0182,-.0161,.0182],cycle:.06},
 pipe:{length:1.6,speed:560,closed:.2,open:.2,dull:4170,turbo:1420,lowcut:90,steepen:1.1},
 formants:[[56,1,1.82],[119,1.48,.302],[384,1.42,.3],[549,2.34,.3],[1060,1.48,2.24]],
 // A small quick turbo: it spools with a breathy whistle over the engine, never louder than it.
 turbo:{full:1.05,hz:[1500,5400],level:.19,air:.30,tone:.09,width:.15,wake:[1800,2700],rush:.4,inertia:120,revs:5.5},
 // The diverter valve of one small turbo: a short pssh with a flutter or two, not the long stutter of the S4.
 valve:{...s4.sound.valve,level:.30,from:.45,fall:.20,hold:.42,beats:[11,8],hz:[1900,4300]},
 konuss:{cone:{level:.36,light:.07,top:6200,rise:.9,gulp:[62,20],modes:[[175,1.6,1],[350,2.2,1.1],[720,2.6,.6],[1450,3,.25]],hiss:[2700,.7]},louder:{turbo:1.5,valve:1.6,release:1.6}},
 // The straight pipe: the same burble with weight under it, and a hard bark at the top.
 straight:{
  level:1.31,exhaust:1,even:.18,idleFuel:.17,dark:4000,body:.841,drive:[1.15,1.4],rasp:.459,release:.32,
  pulse:{fall:[73.3,26],rise:[9.84,4.08],pump:.24},
  uneven:{force:[1,.844,.971,.626],time:[0,.022,-.0196,.0141],cycle:.06},
  pipe:{length:3.77,speed:560,closed:.2,open:.216,dull:4730,turbo:2240,lowcut:47.3,steepen:.963},
  formants:[[56,1,.618],[223,1.84,.3],[507,2.32,.5],[704,2.56,.3],[973,3.55,1.63],[1900,2.2,.5]],
  turbo:{level:.28},valve:{level:.44}
 }
};
